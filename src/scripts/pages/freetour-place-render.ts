import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import type { FreetourPlace } from '../../lib/app/freetours';
import { getGoogleMapsDirectionsUrl } from '../../lib/app/location-links';
import { renderFreetourPlayer } from './freetour-player-render';
import { getPageTranslator } from './shared';

const AUDIO_REPOSITORY_BASE =
  'https://raw.githubusercontent.com/jalonsomerchan/travel-plan/main/public/audio/freetours';

function interpolate(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template
  );
}

export function renderFreetourPlace(place: FreetourPlace, locale: Locale, freetourId: string) {
  const t = getPageTranslator(locale);
  const directionsLabel = interpolate(t('freetours.directionsLabel'), { title: place.title });
  const directionsUrl = getGoogleMapsDirectionsUrl(
    place.coordinates.latitude,
    place.coordinates.longitude
  );
  const audioUrl = `${AUDIO_REPOSITORY_BASE}/${encodeURIComponent(locale)}/${encodeURIComponent(freetourId)}/${encodeURIComponent(place.id)}.mp3`;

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
        ${renderFreetourPlayer({ id: place.id, title: place.title, locale, audioUrl })}
      </div>
    </details>`;
}
