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

function renderPlayIcons() {
  return `
    <svg aria-hidden="true" class="freetour-player__play-icon freetour-player__play-icon--play" viewBox="0 0 24 24">
      <path d="M8.4 5.35v13.3a1 1 0 0 0 1.55.84l9.05-6.65a1 1 0 0 0 0-1.68L9.95 4.51a1 1 0 0 0-1.55.84Z" fill="currentColor" />
    </svg>
    <svg aria-hidden="true" class="freetour-player__play-icon freetour-player__play-icon--pause" viewBox="0 0 24 24">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    </svg>
    <svg aria-hidden="true" class="freetour-player__play-icon freetour-player__play-icon--finished" viewBox="0 0 24 24">
      <path d="m6.8 12.2 3.15 3.15 7.4-7.4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" />
    </svg>`;
}

function renderSkipIcon(direction: 'back' | 'forward') {
  const transform = direction === 'forward' ? 'transform="scale(-1 1) translate(-24 0)"' : '';
  return `
    <svg aria-hidden="true" class="freetour-player__skip-icon" viewBox="0 0 24 24">
      <g ${transform}>
        <path d="M10.7 6.2 6.3 10.6h3.15c.72-2.05 2.55-3.3 4.88-3.3a5.2 5.2 0 1 1-4.87 7.03" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" />
        <path d="M6.3 6.8v3.8h3.8" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" />
        <text x="9.25" y="14.8" fill="currentColor" font-size="5.5" font-weight="900">10</text>
      </g>
    </svg>`;
}

function renderWaveform() {
  return `
    <span class="freetour-player__wave" aria-hidden="true">
      <span></span><span></span><span></span><span></span><span></span>
    </span>`;
}

export function renderFreetourPlayer({ id, title, locale, audioUrl }: PlayerMarkupOptions) {
  const t = getPageTranslator(locale);
  const playLabel = interpolate(t('freetours.player.playLabel'), { title });
  const seekLabel = interpolate(t('freetours.player.seekLabel'), { title });
  const unavailable = locale === 'es' ? 'Audio no disponible' : 'Audio unavailable';
  const loading = locale === 'es' ? 'Preparando la audioguía…' : 'Preparing audio guide…';
  const backLabel = locale === 'es' ? 'Retroceder 10 segundos' : 'Rewind 10 seconds';
  const forwardLabel = locale === 'es' ? 'Avanzar 10 segundos' : 'Forward 10 seconds';
  const audioGuideLabel = locale === 'es' ? 'Audioguía' : 'Audio guide';
  const speedLabel = locale === 'es' ? 'Velocidad' : 'Speed';
  const remainingLabel = locale === 'es' ? 'restante' : 'remaining';
  const retryLabel = locale === 'es' ? 'Reintentar' : 'Try again';
  const listenedLabel = locale === 'es' ? 'Escuchado' : 'Listened';

  if (!audioUrl) {
    return `
      <div class="freetour-player-unavailable" role="status">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5.5h16v13H4zM8 9l8 6M16 9l-8 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" /></svg>
        <span>${unavailable}</span>
      </div>`;
  }

  const safeId = escapeHtml(id);
  const safeTitle = escapeHtml(title);

  return `
    <section
      class="freetour-player"
      data-freetour-player="${safeId}"
      data-state="loading"
      style="--player-progress: 0%"
    >
      <audio data-freetour-player-audio preload="metadata" src="${escapeHtml(audioUrl)}"></audio>

      <div class="freetour-player__glow" aria-hidden="true"></div>

      <header class="freetour-player__header">
        <div class="freetour-player__artwork" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M5.25 13v-1.25a6.75 6.75 0 0 1 13.5 0V13M5.25 13h2.5v5h-1A1.5 1.5 0 0 1 5.25 16.5V13Zm13.5 0h-2.5v5h1a1.5 1.5 0 0 0 1.5-1.5V13Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" />
          </svg>
          ${renderWaveform()}
        </div>

        <div class="freetour-player__meta">
          <span class="freetour-player__eyebrow">${audioGuideLabel}</span>
          <h4 class="freetour-player__title">${safeTitle}</h4>
          <p aria-live="polite" class="freetour-player__status" data-freetour-player-status>
            <span class="freetour-player__status-dot" aria-hidden="true"></span>
            <span data-freetour-player-status-text>${loading}</span>
          </p>
        </div>

        <div class="freetour-player__completion" title="${listenedLabel}">
          <span data-freetour-player-percent>0%</span>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m7 12 3.1 3.1L17.5 7.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" /></svg>
        </div>
      </header>

      <div class="freetour-player__body">
        <div class="freetour-player__timeline">
          <label class="sr-only" for="freetour-progress-${safeId}">${escapeHtml(seekLabel)}</label>
          <input
            aria-valuetext="0:00"
            class="freetour-player__range"
            data-freetour-player-progress
            disabled
            id="freetour-progress-${safeId}"
            max="1000"
            min="0"
            step="1"
            type="range"
            value="0"
          />
          <div class="freetour-player__times">
            <span data-freetour-player-elapsed>0:00</span>
            <span class="freetour-player__duration" data-freetour-player-duration>--:--</span>
            <span><span data-freetour-player-remaining>--:--</span> ${remainingLabel}</span>
          </div>
        </div>

        <div class="freetour-player__controls">
          <button aria-label="${backLabel}" class="freetour-player__skip" data-freetour-player-skip="-10" disabled type="button">
            ${renderSkipIcon('back')}
          </button>
          <button
            aria-label="${escapeHtml(playLabel)}"
            aria-pressed="false"
            class="freetour-player__toggle"
            data-freetour-player-toggle
            disabled
            type="button"
          >
            <span class="freetour-player__toggle-ring" aria-hidden="true"></span>
            ${renderPlayIcons()}
          </button>
          <button aria-label="${forwardLabel}" class="freetour-player__skip" data-freetour-player-skip="10" disabled type="button">
            ${renderSkipIcon('forward')}
          </button>
        </div>

        <div class="freetour-player__footer">
          <span class="freetour-player__speed-label">${speedLabel}</span>
          <div class="freetour-player__speeds" role="group" aria-label="${speedLabel}">
            ${[1, 1.25, 1.5, 2]
              .map(
                (rate) => `<button
                  aria-pressed="${rate === 1 ? 'true' : 'false'}"
                  class="freetour-player__speed${rate === 1 ? ' is-active' : ''}"
                  data-freetour-player-speed
                  data-rate="${rate}"
                  disabled
                  type="button"
                >${String(rate).replace('.', locale === 'es' ? ',' : '.')}×</button>`
              )
              .join('')}
          </div>
          <button class="freetour-player__retry" data-freetour-player-retry type="button">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18.5 8.5V4m0 0H14m4.5 0-3.2 3.2a6 6 0 1 0 1.3 6.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" /></svg>
            ${retryLabel}
          </button>
        </div>
      </div>
    </section>`;
}
