import type { Locale } from '../../config/site';
import type { FreetourNarration } from '../../lib/app/freetours';
import { getPageTranslator } from './shared';

export type FreetourPlayerState = 'idle' | 'playing' | 'paused' | 'finished' | 'unsupported';

function interpolate(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template
  );
}

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  return `${minutes}:${String(safeSeconds % 60).padStart(2, '0')}`;
}

function getEstimatedDuration(text: string, rate: number) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / (2.6 * rate)));
}

export function createFreetourPlayerView(locale: Locale) {
  const t = getPageTranslator(locale);

  return {
    setState(root: HTMLElement, track: FreetourNarration, state: FreetourPlayerState) {
      const toggle = root.querySelector<HTMLButtonElement>('[data-freetour-player-toggle]');
      const status = root.querySelector<HTMLElement>('[data-freetour-player-status]');
      const statusKey = {
        idle: 'freetours.player.ready',
        playing: 'freetours.player.playing',
        paused: 'freetours.player.paused',
        finished: 'freetours.player.finished',
        unsupported: 'freetours.unsupported',
      }[state];

      root.dataset.state = state;
      if (status) status.textContent = t(statusKey);
      if (toggle) {
        toggle.setAttribute('aria-pressed', String(state === 'playing'));
        toggle.setAttribute(
          'aria-label',
          interpolate(
            t(state === 'playing' ? 'freetours.player.pauseLabel' : 'freetours.player.playLabel'),
            { title: track.title }
          )
        );
      }
    },
    syncProgress(root: HTMLElement, track: FreetourNarration, position: number) {
      const safePosition = Math.max(0, Math.min(track.audioGuide.length, position));
      const ratio = track.audioGuide.length ? safePosition / track.audioGuide.length : 0;
      const duration = getEstimatedDuration(track.audioGuide, Number(root.dataset.rate || 1));
      const elapsedText = formatTime(duration * ratio);
      const durationText = formatTime(duration);
      const range = root.querySelector<HTMLInputElement>('[data-freetour-player-progress]');
      const elapsedLabel = root.querySelector<HTMLElement>('[data-freetour-player-elapsed]');
      const durationLabel = root.querySelector<HTMLElement>('[data-freetour-player-duration]');

      root.dataset.position = String(safePosition);
      root.style.setProperty('--player-progress', `${ratio * 100}%`);
      if (range) {
        range.value = String(Math.round(ratio * 1000));
        range.setAttribute(
          'aria-valuetext',
          interpolate(t('freetours.player.timeLabel'), {
            elapsed: elapsedText,
            duration: durationText,
          })
        );
      }
      if (elapsedLabel) elapsedLabel.textContent = elapsedText;
      if (durationLabel) durationLabel.textContent = durationText;
    },
    syncSpeed(root: HTMLElement, rate: number) {
      const speed = root.querySelector<HTMLButtonElement>('[data-freetour-player-speed]');
      const speedText = String(rate).replace('.', locale === 'es' ? ',' : '.');
      root.dataset.rate = String(rate);
      if (speed) {
        speed.textContent = `${speedText}×`;
        speed.setAttribute(
          'aria-label',
          interpolate(t('freetours.player.speedLabel'), { speed: speedText })
        );
      }
    },
  };
}
