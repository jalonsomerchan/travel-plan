import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import { addMapTools } from '../maps/leaflet-map-tools';
import { getPageTranslator } from './shared';

interface SearchResult {
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
}

interface PickerContext {
  root: HTMLElement;
  map: L.Map;
  marker: L.CircleMarker;
  queryInput: HTMLInputElement;
  results: HTMLElement;
  summary: HTMLElement;
  nameInput: HTMLInputElement;
  latInput: HTMLInputElement;
  lngInput: HTMLInputElement;
  clearButton: HTMLButtonElement;
  searchButton: HTMLButtonElement;
  currentButton: HTMLButtonElement | null;
  searchResults: SearchResult[];
  activeResultIndex: number;
  searchRequestId: number;
  searchAbortController: AbortController | null;
  searchDebounceId: number | null;
  resolveRequestId: number;
  resolveAbortController: AbortController | null;
}

const pickerContexts = new WeakMap<HTMLElement, PickerContext>();

function setSummary(context: PickerContext, html: string) {
  context.summary.innerHTML = html;
}

function setInitialMessages(context: PickerContext) {
  context.root.dataset.initialResults = context.results.textContent?.trim() ?? '';
  context.root.dataset.initialSummary = context.summary.textContent?.trim() ?? '';
}

function setResultsExpanded(context: PickerContext, expanded: boolean) {
  context.queryInput.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  context.results.hidden = !expanded;
}

function refreshPickerMap(context: PickerContext) {
  requestAnimationFrame(() => context.map.invalidateSize());
  window.setTimeout(() => context.map.invalidateSize(), 120);
  window.setTimeout(() => context.map.invalidateSize(), 320);
}

function clearDebounce(context: PickerContext) {
  if (context.searchDebounceId !== null) {
    window.clearTimeout(context.searchDebounceId);
    context.searchDebounceId = null;
  }
}

function abortInFlightSearch(context: PickerContext) {
  context.searchAbortController?.abort();
  context.searchAbortController = null;
}

function abortInFlightResolve(context: PickerContext) {
  context.resolveAbortController?.abort();
  context.resolveAbortController = null;
}

function resetResultsState(context: PickerContext, message?: string) {
  context.searchResults = [];
  context.activeResultIndex = -1;
  context.queryInput.removeAttribute('aria-activedescendant');
  context.results.innerHTML = message ?? context.root.dataset.initialResults ?? '';
  setResultsExpanded(context, false);
}

function showResultsMessage(context: PickerContext, message: string) {
  context.searchResults = [];
  context.activeResultIndex = -1;
  context.queryInput.removeAttribute('aria-activedescendant');
  context.results.textContent = message;
  setResultsExpanded(context, true);
}

function applySelection(
  context: PickerContext,
  selection: { name: string; lat: number; lng: number } | null,
) {
  if (!selection) {
    context.nameInput.value = '';
    context.latInput.value = '';
    context.lngInput.value = '';
    context.marker.setStyle({ opacity: 0, fillOpacity: 0 });
    context.clearButton.hidden = true;
    context.root.dataset.hasSelection = 'false';
    setSummary(context, context.root.dataset.initialSummary ?? '');
    return;
  }

  context.nameInput.value = selection.name;
  context.latInput.value = String(selection.lat);
  context.lngInput.value = String(selection.lng);
  context.queryInput.value = selection.name;
  context.marker.setLatLng([selection.lat, selection.lng]);
  context.marker.setStyle({ opacity: 1, fillOpacity: 0.85 });
  context.map.setView([selection.lat, selection.lng], 14);
  context.clearButton.hidden = false;
  context.root.dataset.hasSelection = 'true';
  setSummary(
    context,
    `<strong>${escapeHtml(context.root.dataset.selectedLabel ?? 'Selected')}:</strong> ${escapeHtml(selection.name)}`,
  );
}

function clearSelectionData(context: PickerContext) {
  context.nameInput.value = '';
  context.latInput.value = '';
  context.lngInput.value = '';
  context.marker.setStyle({ opacity: 0, fillOpacity: 0 });
  context.clearButton.hidden = true;
  context.root.dataset.hasSelection = 'false';
  setSummary(context, context.root.dataset.initialSummary ?? '');
}

async function runSearch(query: string, locale: Locale, signal?: AbortSignal) {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '5');
  url.searchParams.set('accept-language', locale);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Search failed: ${response.status}`);
  }

  return (await response.json()) as SearchResult[];
}

async function runReverseSearch(lat: number, lng: number, locale: Locale, signal?: AbortSignal) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('zoom', '14');
  url.searchParams.set('accept-language', locale);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Reverse search failed: ${response.status}`);
  }

  return (await response.json()) as SearchResult;
}

function getResultId(context: PickerContext, index: number) {
  return `${context.root.dataset.resultsId ?? 'location-results'}-${index}`;
}

function updateActiveResult(context: PickerContext, nextIndex: number) {
  if (context.searchResults.length === 0) {
    context.activeResultIndex = -1;
    context.queryInput.removeAttribute('aria-activedescendant');
    return;
  }

  const boundedIndex = Math.max(0, Math.min(context.searchResults.length - 1, nextIndex));
  context.activeResultIndex = boundedIndex;

  context.results.querySelectorAll<HTMLButtonElement>('[data-location-result-index]').forEach((button) => {
    const isActive = Number(button.dataset.locationResultIndex) === boundedIndex;
    button.dataset.active = isActive ? 'true' : 'false';
    button.setAttribute('aria-selected', isActive ? 'true' : 'false');

    if (isActive) {
      button.scrollIntoView({ block: 'nearest' });
      context.queryInput.setAttribute('aria-activedescendant', button.id);
    }
  });
}

function applySearchResult(context: PickerContext, result: SearchResult) {
  abortInFlightResolve(context);
  applySelection(context, {
    name: result.display_name,
    lat: Number(result.lat),
    lng: Number(result.lon),
  });
  resetResultsState(context, context.root.dataset.initialResults ?? '');
}

function getResultCopy(result: SearchResult) {
  const parts = result.display_name.split(',').map((part) => part.trim()).filter(Boolean);
  const title = result.name?.trim() || parts.shift() || result.display_name;
  const meta = parts.join(', ');

  return { title, meta };
}

function renderSearchResults(context: PickerContext, results: SearchResult[]) {
  context.searchResults = results;
  context.activeResultIndex = results.length > 0 ? 0 : -1;

  if (results.length === 0) {
    context.queryInput.removeAttribute('aria-activedescendant');
    context.results.textContent = context.root.dataset.noResultsLabel ?? 'No results';
    setResultsExpanded(context, true);
    return;
  }

  context.results.innerHTML = results
    .map((result, index) => {
      const { title, meta } = getResultCopy(result);

      return `
        <button
          aria-selected="${index === 0 ? 'true' : 'false'}"
          class="location-result-button"
          data-active="${index === 0 ? 'true' : 'false'}"
          data-location-result-index="${index}"
          id="${getResultId(context, index)}"
          role="option"
          type="button"
        >
          <span class="location-result-title">${escapeHtml(title)}</span>
          ${meta ? `<span class="location-result-meta">${escapeHtml(meta)}</span>` : ''}
        </button>
      `;
    })
    .join('');

  context.results.querySelectorAll<HTMLButtonElement>('[data-location-result-index]').forEach((button) => {
    button.addEventListener('click', () => {
      const result = results[Number(button.dataset.locationResultIndex ?? 0)];

      if (result) {
        applySearchResult(context, result);
      }
    });
  });

  updateActiveResult(context, 0);
  setResultsExpanded(context, true);
}

async function resolveCoordinateName(
  context: PickerContext,
  lat: number,
  lng: number,
  fallbackName: string,
) {
  abortInFlightResolve(context);
  context.resolveRequestId += 1;
  const requestId = context.resolveRequestId;
  const abortController = new AbortController();
  context.resolveAbortController = abortController;
  const locale = document.documentElement.lang as Locale;

  applySelection(context, { name: fallbackName, lat, lng });
  setSummary(context, escapeHtml(context.root.dataset.resolvingLabel ?? fallbackName));

  try {
    const result = await runReverseSearch(lat, lng, locale, abortController.signal);

    if (requestId !== context.resolveRequestId || !result.display_name) {
      return;
    }

    applySelection(context, { name: result.display_name, lat, lng });
  } catch (error) {
    if ((error as Error).name !== 'AbortError') {
      applySelection(context, { name: fallbackName, lat, lng });
    }
  } finally {
    if (context.resolveAbortController === abortController) {
      context.resolveAbortController = null;
    }
  }
}

function createPickerContext(root: HTMLElement) {
  const mapElement = root.querySelector<HTMLElement>('[data-location-map]');
  const queryInput = root.querySelector<HTMLInputElement>('[data-location-query]');
  const results = root.querySelector<HTMLElement>('[data-location-search-results]');
  const summary = root.querySelector<HTMLElement>('[data-location-selected-summary]');
  const nameInput = root.querySelector<HTMLInputElement>('[data-location-name]');
  const latInput = root.querySelector<HTMLInputElement>('[data-location-lat]');
  const lngInput = root.querySelector<HTMLInputElement>('[data-location-lng]');
  const clearButton = root.querySelector<HTMLButtonElement>('[data-location-clear-button]');
  const searchButton = root.querySelector<HTMLButtonElement>('[data-location-search-button]');
  const currentButton = root.querySelector<HTMLButtonElement>('[data-location-current-button]');

  if (
    !mapElement ||
    !queryInput ||
    !results ||
    !summary ||
    !nameInput ||
    !latInput ||
    !lngInput ||
    !clearButton ||
    !searchButton
  ) {
    return null;
  }

  const map = L.map(mapElement, {
    zoomControl: true,
    scrollWheelZoom: false,
  }).setView([40.4168, -3.7038], 5);

  const locale = document.documentElement.lang as Locale;
  addMapTools(map, getPageTranslator(locale));

  const marker = L.circleMarker([0, 0], {
    radius: 9,
    color: '#2563eb',
    fillColor: '#34d399',
    fillOpacity: 0,
    opacity: 0,
    weight: 3,
  }).addTo(map);

  const context: PickerContext = {
    root,
    map,
    marker,
    queryInput,
    results,
    summary,
    nameInput,
    latInput,
    lngInput,
    clearButton,
    searchButton,
    currentButton,
    searchResults: [],
    activeResultIndex: -1,
    searchRequestId: 0,
    searchAbortController: null,
    searchDebounceId: null,
    resolveRequestId: 0,
    resolveAbortController: null,
  };

  setInitialMessages(context);
  setResultsExpanded(context, false);

  map.on('click', (event) => {
    resetResultsState(context, context.root.dataset.initialResults ?? '');
    void resolveCoordinateName(
      context,
      event.latlng.lat,
      event.latlng.lng,
      root.dataset.unnamedLabel ?? 'Pinned location',
    );
  });

  const existingLat = Number(latInput.value);
  const existingLng = Number(lngInput.value);
  if (!Number.isNaN(existingLat) && !Number.isNaN(existingLng) && nameInput.value) {
    applySelection(context, {
      name: nameInput.value,
      lat: existingLat,
      lng: existingLng,
    });
  }

  refreshPickerMap(context);

  return context;
}

async function executeSearch(context: PickerContext) {
  const query = context.queryInput.value.trim();

  clearDebounce(context);
  abortInFlightSearch(context);

  if (query.length < 2) {
    if (query) {
      showResultsMessage(context, context.root.dataset.emptyQueryLabel ?? 'Write a location to search');
    } else {
      resetResultsState(context, context.root.dataset.initialResults ?? '');
    }
    return;
  }

  context.searchRequestId += 1;
  const requestId = context.searchRequestId;
  const abortController = new AbortController();
  context.searchAbortController = abortController;
  context.results.textContent = context.root.dataset.searchingLabel ?? 'Searching...';
  setResultsExpanded(context, true);

  try {
    const results = await runSearch(
      query,
      document.documentElement.lang as Locale,
      abortController.signal,
    );

    if (requestId !== context.searchRequestId) {
      return;
    }

    renderSearchResults(context, results);
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      return;
    }

    showResultsMessage(context, context.root.dataset.searchErrorLabel ?? 'Search error');
  } finally {
    if (context.searchAbortController === abortController) {
      context.searchAbortController = null;
    }
  }
}

function queueSearch(context: PickerContext) {
  clearDebounce(context);
  context.searchDebounceId = window.setTimeout(() => {
    void executeSearch(context);
  }, 220);
}

function handleQueryKeydown(context: PickerContext, event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    if (context.searchResults.length > 0) {
      event.preventDefault();
      updateActiveResult(context, context.activeResultIndex + 1);
      setResultsExpanded(context, true);
      return;
    }

    void executeSearch(context);
    return;
  }

  if (event.key === 'ArrowUp' && context.searchResults.length > 0) {
    event.preventDefault();
    updateActiveResult(context, context.activeResultIndex - 1);
    setResultsExpanded(context, true);
    return;
  }

  if (event.key === 'Enter') {
    if (context.searchResults.length > 0 && context.activeResultIndex >= 0) {
      event.preventDefault();
      const result = context.searchResults[context.activeResultIndex];

      if (result) {
        applySearchResult(context, result);
      }

      return;
    }

    event.preventDefault();
    void executeSearch(context);
    return;
  }

  if (event.key === 'Escape') {
    resetResultsState(context, context.root.dataset.initialResults ?? '');
  }
}

export function initLocationPickers() {
  document.querySelectorAll<HTMLElement>('[data-location-picker]').forEach((root) => {
    const existingContext = pickerContexts.get(root);

    if (existingContext) {
      const existingLat = Number(existingContext.latInput.value);
      const existingLng = Number(existingContext.lngInput.value);

      clearDebounce(existingContext);
      abortInFlightSearch(existingContext);
      abortInFlightResolve(existingContext);

      if (!Number.isNaN(existingLat) && !Number.isNaN(existingLng) && existingContext.nameInput.value) {
        applySelection(existingContext, {
          name: existingContext.nameInput.value,
          lat: existingLat,
          lng: existingLng,
        });
      } else {
        resetResultsState(existingContext, root.dataset.initialResults ?? '');
        applySelection(existingContext, null);
      }

      refreshPickerMap(existingContext);
      return;
    }

    const context = createPickerContext(root);

    if (!context) {
      return;
    }

    pickerContexts.set(root, context);

    context.searchButton.addEventListener('click', () => {
      void executeSearch(context);
    });

    context.queryInput.addEventListener('input', () => {
      if (!context.queryInput.value.trim()) {
        clearDebounce(context);
        abortInFlightSearch(context);
        abortInFlightResolve(context);
        resetResultsState(context, root.dataset.initialResults ?? '');
        applySelection(context, null);
        return;
      }

      if (context.nameInput.value && context.queryInput.value.trim() !== context.nameInput.value) {
        abortInFlightResolve(context);
        clearSelectionData(context);
      }

      queueSearch(context);
    });

    context.queryInput.addEventListener('keydown', (event) => {
      handleQueryKeydown(context, event);
    });

    context.queryInput.addEventListener('focus', () => {
      if (context.searchResults.length > 0) {
        setResultsExpanded(context, true);
      }
    });

    context.clearButton.addEventListener('click', () => {
      clearDebounce(context);
      abortInFlightSearch(context);
      abortInFlightResolve(context);
      context.queryInput.value = '';
      resetResultsState(context, root.dataset.initialResults ?? '');
      applySelection(context, null);
    });

    context.currentButton?.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showResultsMessage(context, context.root.dataset.searchErrorLabel ?? 'Search error');
        return;
      }

      context.currentButton.disabled = true;
      navigator.geolocation.getCurrentPosition(
        (position) => {
          context.currentButton?.removeAttribute('disabled');
          const { latitude, longitude } = position.coords;

          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            showResultsMessage(context, context.root.dataset.searchErrorLabel ?? 'Search error');
            return;
          }

          resetResultsState(context, context.root.dataset.initialResults ?? '');
          void resolveCoordinateName(
            context,
            latitude,
            longitude,
            context.root.dataset.currentLocationLabel ?? context.root.dataset.unnamedLabel ?? 'Current location',
          );
        },
        () => {
          context.currentButton?.removeAttribute('disabled');
          showResultsMessage(context, context.root.dataset.searchErrorLabel ?? 'Search error');
        },
        { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 },
      );
    });

    root.dataset.ready = 'true';
  });
}
