import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import { getPageTranslator } from './shared';

interface PlayerMarkupOptions {
  id: string;
  title: string;
  locale: Locale;
  audioUrl?: string;
}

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

function renderHtml5Audio(audioUrl: string | undefined, title: string, playLabel: string) {
  if (!audioUrl) return '';

  return `
    <div class="freetour-player__recording">
      <p class="freetour-player__recording-label">MP3 · ${escapeHtml(title)}</p>
      <audio aria-label="${escapeHtml(playLabel)}" controls preload="metadata" src="${escapeHtml(audioUrl)}">
        Tu navegador no admite audio HTML5.
      </audio>
    </div>`;
}

export function renderFreetourPlayer({ id, title, locale, audioUrl }: PlayerMarkupOptions) {
  const t = getPageTranslator(locale);
  const playLabel = interpolate(t('freetours.player.playLabel'), { title });
  const seekLabel = interpolate(t('freetours.player.seekLabel'), { title });

  return `
    <section class="freetour-player" data-freetour-player="${escapeHtml(id)}" data-state="idle">
      <div class="freetour-player__header">
        <div>
          <p class="freetour-player__title">${escapeHtml(t('freetours.player.title'))}</p>
          <p aria-live="polite" class="freetour-player__status" data-freetour-player-status>${escapeHtml(t('freetours.player.ready'))}</p>
        </div>
        <button aria-label="${escapeHtml(t('freetours.player.speedLabel').replace('{speed}', '1'))}" class="freetour-player__speed" data-freetour-player-speed title="${escapeHtml(t('freetours.player.speedHelp'))}" type="button">1×</button>
      </div>
      <div class="freetour-player__controls">
        <button aria-label="${escapeHtml(playLabel)}" aria-pressed="false" class="freetour-player__toggle" data-freetour-player-toggle="${escapeHtml(id)}" type="button">
          ${renderPlayIcon()}
        </button>
        <div class="freetour-player__timeline">
          <label class="sr-only" for="freetour-progress-${escapeHtml(id)}">${escapeHtml(seekLabel)}</label>
          <input aria-valuetext="0:00" class="freetour-player__range" data-freetour-player-progress id="freetour-progress-${escapeHtml(id)}" max="1000" min="0" step="1" type="range" value="0" />
          <div aria-hidden="true" class="freetour-player__times">
            <span data-freetour-player-elapsed>0:00</span>
            <span data-freetour-player-duration>--:--</span>
          </div>
        </div>
      </div>
      ${renderHtml5Audio(audioUrl, title, playLabel)}
    </section>`;
}
