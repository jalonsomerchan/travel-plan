import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import type { FreetourPlace } from '../../lib/app/freetours';
import { getGoogleMapsDirectionsUrl } from '../../lib/app/location-links';
import { getPageTranslator } from './shared';

function interpolate(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template
  );
}

function renderPlayIcon() {
  return `
    <svg aria-hidden="true" class="freetour-player__icon freetour-player__icon--play" viewBox="0 0 24 24">
      <path d="M8.25 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />
    </svg>
    <svg aria-hidden="true" class="freetour-player__icon freetour-player__icon--pause" viewBox="0 0 24 24">
      <path d="M7.25 5.5h3.5v13h-3.5v-13Zm6 0h3.5v13h-3.5v-13Z" fill="currentColor" />
    </svg>`;
}

export function renderFreetourPlace(place: FreetourPlace, locale: Locale) {
  const t = getPageTranslator(locale);
  const directionsLabel = interpolate(t('freetours.directionsLabel'), { title: place.title });
  const playLabel = interpolate(t('freetours.player.playLabel'), { title: place.title });
  const seekLabel = interpolate(t('freetours.player.seekLabel'), { title: place.title });
  const directionsUrl = getGoogleMapsDirectionsUrl(
    place.coordinates.latitude,
    place.coordinates.longitude
  );

  return `
    <details class="group overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-soft)]" data-freetour-place="${escapeHtml(place.id)}">
      <summary class="flex min-h-16 cursor-pointer list-none items-center gap-3 px-4 py-3 transition hover:bg-[var(--color-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-primary)] md:px-5">
        <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-sm font-black text-[var(--color-primary-contrast)]">${place.order}</span>
        <span class="min-w-0 flex-1 font-black text-[var(--color-text)]">${escapeHtml(place.title)}</span>
        <span class="text-xl text-[var(--color-text-soft)] transition group-open:rotate-180" aria-hidden="true">⌄</span>
      </summary>
      <div class="border-t border-[var(--color-border)] px-4 py-5 md:px-5">
        <p class="text-sm leading-relaxed text-[var(--color-text-muted)]">${escapeHtml(place.description)}</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <button class="app-card-link" data-freetour-view-map="${escapeHtml(place.id)}" data-variant="secondary" type="button">${escapeHtml(t('freetours.viewOnMap'))}</button>
          <a aria-label="${escapeHtml(directionsLabel)}" class="app-card-link" data-variant="secondary" href="${escapeHtml(directionsUrl)}" rel="noopener noreferrer" target="_blank">${escapeHtml(t('freetours.directions'))}</a>
        </div>
        <h4 class="mt-6 text-xs font-black uppercase tracking-[0.14em] text-[var(--color-text-soft)]">${escapeHtml(t('freetours.narration'))}</h4>
        <p class="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--color-text-muted)]">${escapeHtml(place.audioGuide)}</p>
        <section class="freetour-player" data-freetour-player="${escapeHtml(place.id)}" data-state="idle">
          <div class="freetour-player__header">
            <div>
              <p class="freetour-player__title">${escapeHtml(t('freetours.player.title'))}</p>
              <p aria-live="polite" class="freetour-player__status" data-freetour-player-status>${escapeHtml(t('freetours.player.ready'))}</p>
            </div>
            <button aria-label="${escapeHtml(t('freetours.player.speedLabel').replace('{speed}', '1'))}" class="freetour-player__speed" data-freetour-player-speed title="${escapeHtml(t('freetours.player.speedHelp'))}" type="button">1×</button>
          </div>
          <div class="freetour-player__controls">
            <button aria-label="${escapeHtml(playLabel)}" aria-pressed="false" class="freetour-player__toggle" data-freetour-player-toggle="${escapeHtml(place.id)}" type="button">
              ${renderPlayIcon()}
            </button>
            <div class="freetour-player__timeline">
              <label class="sr-only" for="freetour-progress-${escapeHtml(place.id)}">${escapeHtml(seekLabel)}</label>
              <input aria-valuetext="0:00" class="freetour-player__range" data-freetour-player-progress id="freetour-progress-${escapeHtml(place.id)}" max="1000" min="0" step="1" type="range" value="0" />
              <div aria-hidden="true" class="freetour-player__times">
                <span data-freetour-player-elapsed>0:00</span>
                <span data-freetour-player-duration>--:--</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </details>`;
}
