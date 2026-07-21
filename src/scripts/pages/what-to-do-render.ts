import type { Locale } from '../../config/site';
import type { TodayDataState, TodayLocationState, TodayPlanItem } from '../../lib/app/global-today';
import { escapeHtml } from '../../lib/app/dom';
import { getNearestOpenPlans } from '../../lib/app/what-to-do';
import type { PlanRecord, TripRecord } from '../../lib/app/models';
import { getPageTranslator } from './shared';
import { renderWhatToDoPlanCard } from './what-to-do-card';

function getLocationMessage(locale: Locale, state: TodayLocationState) {
  const t = getPageTranslator(locale);

  switch (state.status) {
    case 'locating':
      return t('whatToDo.location.loading');
    case 'ready':
      return t('whatToDo.location.ready');
    case 'imprecise':
      return t('whatToDo.location.imprecise');
    case 'unsupported':
      return t('geolocation.error.unsupported');
    case 'denied':
      return t('geolocation.error.denied');
    case 'timeout':
      return t('geolocation.error.timeout');
    case 'unavailable':
      return t('geolocation.error.unavailable');
    default:
      return t('whatToDo.location.required');
  }
}

function renderLocation(locale: Locale, state: TodayLocationState) {
  const t = getPageTranslator(locale);
  const target = document.querySelector<HTMLElement>('[data-what-to-do-location-status]');
  const button = document.querySelector<HTMLButtonElement>('[data-what-to-do-location-action]');

  if (target) {
    target.textContent = getLocationMessage(locale, state);
    target.dataset.tone =
      state.status === 'ready'
        ? 'success'
        : state.status === 'imprecise'
          ? 'warning'
          : state.status === 'locating' || state.status === 'idle'
            ? 'info'
            : 'danger';
  }

  if (button) {
    button.disabled = state.status === 'locating';
    button.setAttribute('aria-busy', state.status === 'locating' ? 'true' : 'false');
    button.textContent = state.location
      ? t('whatToDo.location.update')
      : t('whatToDo.location.use');
  }
}

function renderSummary(locale: Locale, items: TodayPlanItem[], dataState: TodayDataState) {
  const t = getPageTranslator(locale);
  const target = document.querySelector<HTMLElement>('[data-what-to-do-summary]');

  if (!target) {
    return;
  }

  if (!dataState.tripsLoaded) {
    target.innerHTML = '';
    return;
  }

  const loadingLabel = dataState.loadingTripIds.length
    ? t('whatToDo.summary.loadingPlans').replace('{count}', String(dataState.loadingTripIds.length))
    : '';
  const summary = t('whatToDo.summary').replace('{count}', String(items.length));

  target.innerHTML = `
    <div class="grid gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-4 py-3 text-sm font-semibold text-[var(--color-text-muted)]">
      <p>${escapeHtml(summary)}</p>
      ${loadingLabel ? `<p class="text-xs text-[var(--color-text-soft)]">${escapeHtml(loadingLabel)}</p>` : ''}
    </div>
  `;
}

function renderEmpty(locale: Locale, key: string) {
  return `<article class="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-soft)] px-5 py-8 text-center text-sm text-[var(--color-text-soft)]">${escapeHtml(getPageTranslator(locale)(key))}</article>`;
}

function renderList(
  locale: Locale,
  trips: TripRecord[],
  items: TodayPlanItem[],
  locationState: TodayLocationState,
  dataState: TodayDataState
) {
  const target = document.querySelector<HTMLElement>('[data-what-to-do-list]');

  if (!target) {
    return;
  }

  if (!locationState.location) {
    target.innerHTML = renderEmpty(
      locale,
      locationState.status === 'locating' ? 'common.loading' : 'whatToDo.location.required'
    );
    return;
  }

  if (!dataState.tripsLoaded) {
    target.innerHTML = renderEmpty(locale, 'common.loading');
    return;
  }

  if (!trips.length) {
    target.innerHTML = renderEmpty(locale, 'whatToDo.empty.trips');
    return;
  }

  if (!items.length && dataState.loadingTripIds.length) {
    target.innerHTML = renderEmpty(locale, 'common.loading');
    return;
  }

  if (!items.length) {
    target.innerHTML = renderEmpty(locale, 'whatToDo.empty.plans');
    return;
  }

  target.innerHTML = `<ol class="grid gap-4">${items.map((item, index) => renderWhatToDoPlanCard(locale, item, index)).join('')}</ol>`;
}

export function renderWhatToDoPage(
  locale: Locale,
  trips: TripRecord[],
  plansByTrip: Record<string, PlanRecord[]>,
  locationState: TodayLocationState,
  dataState: TodayDataState
) {
  const items = getNearestOpenPlans(trips, plansByTrip, locationState.location);

  renderLocation(locale, locationState);
  renderSummary(locale, items, dataState);
  renderList(locale, trips, items, locationState, dataState);

  return items;
}

export function renderWhatToDoTripsError(locale: Locale) {
  const target = document.querySelector<HTMLElement>('[data-what-to-do-list]');

  if (target) {
    target.innerHTML = `<article class="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-5 py-8 text-center text-sm text-[var(--color-danger)]">${escapeHtml(getPageTranslator(locale)('firebase.permissionDenied'))}</article>`;
  }
}
