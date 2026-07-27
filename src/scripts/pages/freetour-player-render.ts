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
    <svg aria-hidden="true" class="h-6 w-6 group-data-[state=playing]:hidden" viewBox="0 0 24 24">
      <path d="M8.25 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />
    </svg>
    <svg aria-hidden="true" class="hidden h-6 w-6 group-data-[state=playing]:block" viewBox="0 0 24 24">
      <path d="M7.25 5.5h3.5v13h-3.5v-13Zm6 0h3.5v13h-3.5v-13Z" fill="currentColor" />
    </svg>`;
}

function renderSkipIcon(direction: 'back' | 'forward') {
  const rotate = direction === 'back' ? '' : 'rotate-180';
  return `
    <svg aria-hidden="true" class="h-5 w-5 ${rotate}" viewBox="0 0 24 24">
      <path d="M11 7 6 12l5 5v-3.2c3.4 0 5.8 1.1 7.5 3.5-.7-4.4-3.2-7-7.5-7V7Z" fill="currentColor" />
      <text x="8.8" y="13.8" font-size="5" font-weight="800" fill="currentColor">10</text>
    </svg>`;
}

export function renderFreetourPlayer({ id, title, locale, audioUrl }: PlayerMarkupOptions) {
  const t = getPageTranslator(locale);
  const playLabel = interpolate(t('freetours.player.playLabel'), { title });
  const seekLabel = interpolate(t('freetours.player.seekLabel'), { title });
  const unavailable = locale === 'es' ? 'Audio no disponible' : 'Audio unavailable';
  const loading = locale === 'es' ? 'Cargando audio…' : 'Loading audio…';
  const backLabel = locale === 'es' ? 'Retroceder 10 segundos' : 'Rewind 10 seconds';
  const forwardLabel = locale === 'es' ? 'Avanzar 10 segundos' : 'Forward 10 seconds';

  if (!audioUrl) {
    return `<p class="mt-4 rounded-xl border border-dashed border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-text-soft)]">${unavailable}</p>`;
  }

  return `
    <section
      class="group mt-5 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm"
      data-freetour-player="${escapeHtml(id)}"
      data-state="loading"
    >
      <audio data-freetour-player-audio preload="metadata" src="${escapeHtml(audioUrl)}"></audio>

      <div class="flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface-soft)] px-4 py-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-sm">
          <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24">
            <path d="M9 18V5l10-2v13.2A3.5 3.5 0 1 1 17 13V7.1l-6 1.2v7.9A3.5 3.5 0 1 1 9 13V6.6" fill="currentColor" />
          </svg>
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-black text-[var(--color-text)]">${escapeHtml(title)}</p>
          <p aria-live="polite" class="mt-0.5 text-xs font-semibold text-[var(--color-text-soft)]" data-freetour-player-status>${loading}</p>
        </div>
        <button
          aria-label="${escapeHtml(t('freetours.player.speedLabel').replace('{speed}', '1'))}"
          class="min-h-9 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-black text-[var(--color-text)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          data-freetour-player-speed
          type="button"
        >1×</button>
      </div>

      <div class="p-4">
        <div class="flex items-center gap-3">
          <button aria-label="${backLabel}" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]" data-freetour-player-skip="-10" type="button">
            ${renderSkipIcon('back')}
          </button>
          <button
            aria-label="${escapeHtml(playLabel)}"
            aria-pressed="false"
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-md transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            data-freetour-player-toggle
            disabled
            type="button"
          >${renderPlayIcon()}</button>
          <button aria-label="${forwardLabel}" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]" data-freetour-player-skip="10" type="button">
            ${renderSkipIcon('forward')}
          </button>

          <div class="min-w-0 flex-1">
            <label class="sr-only" for="freetour-progress-${escapeHtml(id)}">${escapeHtml(seekLabel)}</label>
            <input
              aria-valuetext="0:00"
              class="h-2 w-full cursor-pointer accent-[var(--color-primary)]"
              data-freetour-player-progress
              id="freetour-progress-${escapeHtml(id)}"
              max="1000"
              min="0"
              step="1"
              type="range"
              value="0"
            />
            <div aria-hidden="true" class="mt-1 flex justify-between text-[11px] font-bold tabular-nums text-[var(--color-text-soft)]">
              <span data-freetour-player-elapsed>0:00</span>
              <span data-freetour-player-duration>--:--</span>
            </div>
          </div>
        </div>
      </div>
    </section>`;
}
