import type { Locale } from '../../config/site';
import type { Freetour } from '../../lib/app/freetours';
import { getAppUrl } from '../../lib/app/routes';
import { observeSession } from '../../lib/firebase/session';
import { createSubscriptionScope } from '../../lib/firebase/subscription-scope';
import { subscribeTrip } from '../../lib/firebase/trips';
import { renderFreetourMap } from '../maps/freetour';
import { renderFreetourPlace } from './freetour-place-render';
import { renderFreetourPlayer } from './freetour-player-render';
import { mountFreetourSpeechPlayers } from './freetour-speech-player';
import {
  ensureFirebaseReady,
  getPageTranslator,
  redirectHome,
  syncTripNavigation,
  syncTripShell,
} from './shared';

const AUDIO_REPOSITORY_BASE =
  'https://raw.githubusercontent.com/jalonsomerchan/travel-plan/main/public/audio/freetours';

function readFreetours() {
  const source = document.querySelector<HTMLScriptElement>('[data-freetours]');

  if (!source?.textContent) return [];

  try {
    return JSON.parse(source.textContent) as Freetour[];
  } catch {
    return [];
  }
}

function interpolate(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template
  );
}

export function mountTripFreetourPage({ locale }: { locale: Locale }) {
  const tripId = new URL(window.location.href).searchParams.get('trip') ?? '';
  const t = getPageTranslator(locale);
  const freetours = readFreetours();
  const content = document.querySelector<HTMLElement>('[data-freetour-content]');
  const empty = document.querySelector<HTMLElement>('[data-freetour-empty]');
  const unavailable = document.querySelector<HTMLElement>('[data-freetour-unavailable]');
  const title = document.querySelector<HTMLElement>('[data-freetour-title]');
  const summary = document.querySelector<HTMLElement>('[data-freetour-summary]');
  const introduction = document.querySelector<HTMLElement>('[data-freetour-introduction]');
  const introductionPlayer = document.querySelector<HTMLElement>(
    '[data-freetour-introduction-player]'
  );
  const count = document.querySelector<HTMLElement>('[data-freetour-count]');
  const switcher = document.querySelector<HTMLElement>('[data-freetour-switcher]');
  const select = document.querySelector<HTMLSelectElement>('[data-freetour-select]');
  const assignedCount = document.querySelector<HTMLElement>('[data-freetour-assigned-count]');
  const places = document.querySelector<HTMLElement>('[data-freetour-places]');
  const status = document.querySelector<HTMLElement>('[data-freetour-status]');
  const mapCanvas = document.querySelector<HTMLElement>('[data-freetour-map]');
  const subscriptions = createSubscriptionScope();
  let currentFreetourId = '';
  let mapController: ReturnType<typeof renderFreetourMap> | null = null;
  let speechController: ReturnType<typeof mountFreetourSpeechPlayers> | null = null;

  if (!tripId || !ensureFirebaseReady(locale)) return;

  syncTripNavigation(locale, tripId);
  document.querySelectorAll<HTMLAnchorElement>('[data-freetour-assign]').forEach((link) => {
    link.href = getAppUrl(locale, 'trip-edit', { trip: tripId });
  });

  const showState = (state: 'content' | 'empty' | 'unavailable') => {
    if (content) content.hidden = state !== 'content';
    if (empty) empty.hidden = state !== 'empty';
    if (unavailable) unavailable.hidden = state !== 'unavailable';
  };

  const findPlace = (placeId: string | undefined) =>
    freetours
      .find((freetour) => freetour.id === currentFreetourId)
      ?.places.find((place) => place.id === placeId);

  const renderFreetour = (freetour: Freetour) => {
    showState('content');
    speechController?.remove();
    if (title) title.textContent = freetour.title;
    if (summary) summary.textContent = freetour.summary;
    const introductionTrack = {
      id: `freetour-introduction-${freetour.id}`,
      title: t('freetours.introductionTitle'),
      audioGuide: freetour.introduction,
    };
    if (introduction) introduction.textContent = freetour.introduction;
    if (introductionPlayer) {
      introductionPlayer.innerHTML = renderFreetourPlayer({
        id: introductionTrack.id,
        title: introductionTrack.title,
        locale,
        audioUrl: `${AUDIO_REPOSITORY_BASE}/${encodeURIComponent(locale)}/${encodeURIComponent(freetour.id)}/introduction.mp3`,
      });
    }
    if (count)
      count.textContent = interpolate(t('freetours.stopCount'), { count: freetour.places.length });
    if (select) select.value = freetour.id;
    if (places) {
      places.innerHTML = freetour.places
        .map((place) => renderFreetourPlace(place, locale, freetour.id))
        .join('');
    }
    if (content) {
      speechController = mountFreetourSpeechPlayers({
        container: content,
        locale,
        tracks: [introductionTrack, ...freetour.places],
        onStatus: (message) => {
          if (status) status.textContent = message;
        },
      });
    }
    if (status) status.textContent = '';
    mapController?.remove();
    if (mapCanvas) {
      mapCanvas.innerHTML = '';
      mapController = renderFreetourMap(freetour, mapCanvas, locale);
    }
    currentFreetourId = freetour.id;
  };

  const syncFreetourSwitcher = (assignedFreetours: Freetour[]) => {
    if (switcher) switcher.hidden = assignedFreetours.length < 2;
    if (assignedCount) {
      assignedCount.textContent = interpolate(t('freetours.assignedCount'), {
        count: assignedFreetours.length,
      });
    }
    if (!select) return;
    select.replaceChildren(
      ...assignedFreetours.map(
        (freetour) => new Option(`${freetour.city} · ${freetour.title}`, freetour.id)
      )
    );
    select.value = currentFreetourId;
  };

  select?.addEventListener('change', () => {
    const freetour = freetours.find((item) => item.id === select.value);
    if (freetour) renderFreetour(freetour);
  });

  places?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const mapButton = target.closest<HTMLButtonElement>('[data-freetour-view-map]');

    if (mapButton) {
      const place = findPlace(mapButton.dataset.freetourViewMap);
      if (!place || !mapController?.focusPlace(place.id)) return;
      mapCanvas?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      requestAnimationFrame(() => mapCanvas?.focus({ preventScroll: true }));
      if (status)
        status.textContent = interpolate(t('freetours.mapFocused'), { title: place.title });
      return;
    }
  });

  window.addEventListener(
    'pagehide',
    () => {
      subscriptions.clear();
      speechController?.remove();
      mapController?.remove();
    },
    { once: true }
  );

  observeSession((user) => {
    subscriptions.clear();
    if (!user) return redirectHome(locale);

    subscriptions.add(
      subscribeTrip(tripId, (trip) => {
        if (!trip) return;

        syncTripShell(locale, trip);
        const assignedFreetours = trip.freetourIds
          .map((assignedId) => freetours.find((item) => item.id === assignedId))
          .filter((freetour): freetour is Freetour => Boolean(freetour));

        if (trip.freetourIds.length === 0) {
          speechController?.reset();
          showState('empty');
          if (switcher) switcher.hidden = true;
          currentFreetourId = '';
          return;
        }

        if (assignedFreetours.length === 0) {
          speechController?.reset();
          showState('unavailable');
          if (switcher) switcher.hidden = true;
          currentFreetourId = '';
          return;
        }

        syncFreetourSwitcher(assignedFreetours);
        const selectedFreetour =
          assignedFreetours.find((freetour) => freetour.id === currentFreetourId) ??
          assignedFreetours[0];
        if (selectedFreetour.id !== currentFreetourId) renderFreetour(selectedFreetour);
      })
    );
  });
}
