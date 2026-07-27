import type { Locale } from '../../config/site';
import type { FreetourNarration } from '../../lib/app/freetours';
import { getPageTranslator } from './shared';

interface PlayerOptions {
  container: HTMLElement;
  locale: Locale;
  tracks: FreetourNarration[];
  onStatus?: (message: string) => void;
}

const playbackRates = [1, 1.25, 1.5, 2];

type PlayerState = 'loading' | 'idle' | 'playing' | 'paused' | 'finished' | 'error';

function interpolate(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '--:--';
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, '0')}`;
}

function getPlayerRoot(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('[data-freetour-player]') : null;
}

function getAudio(root: HTMLElement) {
  return root.querySelector<HTMLAudioElement>('[data-freetour-player-audio]');
}

function setControlsDisabled(root: HTMLElement, disabled: boolean) {
  root
    .querySelectorAll<HTMLButtonElement | HTMLInputElement>(
      '[data-freetour-player-toggle], [data-freetour-player-skip], [data-freetour-player-speed], [data-freetour-player-progress]'
    )
    .forEach((control) => {
      control.disabled = disabled;
    });
}

export function mountFreetourSpeechPlayers({ container, locale, tracks, onStatus }: PlayerOptions) {
  const t = getPageTranslator(locale);
  const trackById = new Map(tracks.map((track) => [track.id, track]));
  const roots = Array.from(container.querySelectorAll<HTMLElement>('[data-freetour-player]'));
  let activeAudio: HTMLAudioElement | null = null;

  const setState = (root: HTMLElement, state: PlayerState) => {
    const track = trackById.get(root.dataset.freetourPlayer ?? '');
    const toggle = root.querySelector<HTMLButtonElement>('[data-freetour-player-toggle]');
    const status = root.querySelector<HTMLElement>('[data-freetour-player-status-text]');
    if (!track) return;

    const labels: Record<PlayerState, string> = {
      loading: locale === 'es' ? 'Preparando la audioguía…' : 'Preparing audio guide…',
      idle: t('freetours.player.ready'),
      playing: t('freetours.player.playing'),
      paused: t('freetours.player.paused'),
      finished: t('freetours.player.finished'),
      error: locale === 'es' ? 'No se pudo cargar el audio' : 'Audio could not be loaded',
    };

    root.dataset.state = state;
    if (status) status.textContent = labels[state];
    setControlsDisabled(root, state === 'loading' || state === 'error');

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
  };

  const syncSpeedButtons = (root: HTMLElement, audio: HTMLAudioElement) => {
    root.querySelectorAll<HTMLButtonElement>('[data-freetour-player-speed]').forEach((button) => {
      const isActive = Number(button.dataset.rate) === audio.playbackRate;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  };

  const syncProgress = (root: HTMLElement) => {
    const audio = getAudio(root);
    const range = root.querySelector<HTMLInputElement>('[data-freetour-player-progress]');
    const elapsed = root.querySelector<HTMLElement>('[data-freetour-player-elapsed]');
    const duration = root.querySelector<HTMLElement>('[data-freetour-player-duration]');
    const remaining = root.querySelector<HTMLElement>('[data-freetour-player-remaining]');
    const percentage = root.querySelector<HTMLElement>('[data-freetour-player-percent]');
    if (!audio) return;

    const hasDuration = Number.isFinite(audio.duration) && audio.duration > 0;
    const ratio = hasDuration ? Math.min(1, Math.max(0, audio.currentTime / audio.duration)) : 0;
    const percent = Math.round(ratio * 100);

    root.style.setProperty('--player-progress', `${percent}%`);
    if (range) {
      range.value = String(Math.round(ratio * 1000));
      range.setAttribute(
        'aria-valuetext',
        `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`
      );
    }
    if (elapsed) elapsed.textContent = formatTime(audio.currentTime);
    if (duration) duration.textContent = formatTime(audio.duration);
    if (remaining) remaining.textContent = hasDuration ? `−${formatTime(audio.duration - audio.currentTime)}` : '--:--';
    if (percentage) percentage.textContent = `${percent}%`;
  };

  const pauseOthers = (audio: HTMLAudioElement) => {
    roots.forEach((root) => {
      const other = getAudio(root);
      if (!other || other === audio || other.paused) return;
      other.pause();
      setState(root, 'paused');
    });
  };

  const togglePlayback = async (root: HTMLElement) => {
    const audio = getAudio(root);
    const track = trackById.get(root.dataset.freetourPlayer ?? '');
    if (!audio || !track) return;

    if (!audio.paused) {
      audio.pause();
      setState(root, 'paused');
      onStatus?.(interpolate(t('freetours.paused'), { title: track.title }));
      return;
    }

    try {
      pauseOthers(audio);
      if (audio.ended) audio.currentTime = 0;
      activeAudio = audio;
      await audio.play();
      setState(root, 'playing');
      onStatus?.(interpolate(t('freetours.playing'), { title: track.title }));
    } catch {
      setState(root, 'error');
    }
  };

  const retryAudio = (root: HTMLElement) => {
    const audio = getAudio(root);
    if (!audio) return;
    setState(root, 'loading');
    audio.load();
  };

  const handleClick = (event: Event) => {
    const target = event.target as HTMLElement;
    const root = getPlayerRoot(target);
    if (!root) return;

    if (target.closest('[data-freetour-player-toggle]')) {
      void togglePlayback(root);
      return;
    }

    if (target.closest('[data-freetour-player-retry]')) {
      retryAudio(root);
      return;
    }

    const skip = target.closest<HTMLButtonElement>('[data-freetour-player-skip]');
    if (skip) {
      const audio = getAudio(root);
      if (!audio) return;
      const destination = audio.currentTime + Number(skip.dataset.freetourPlayerSkip || 0);
      audio.currentTime = Math.max(0, Math.min(audio.duration || Infinity, destination));
      syncProgress(root);
      return;
    }

    const speed = target.closest<HTMLButtonElement>('[data-freetour-player-speed]');
    if (speed) {
      const audio = getAudio(root);
      const requestedRate = Number(speed.dataset.rate);
      if (!audio || !playbackRates.includes(requestedRate)) return;
      audio.playbackRate = requestedRate;
      syncSpeedButtons(root, audio);
    }
  };

  const handleInput = (event: Event) => {
    const range = event.target;
    const root = getPlayerRoot(range);
    if (!(range instanceof HTMLInputElement) || !root) return;
    const audio = getAudio(root);
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = (Number(range.value) / 1000) * audio.duration;
    syncProgress(root);
  };

  roots.forEach((root) => {
    const audio = getAudio(root);
    const track = trackById.get(root.dataset.freetourPlayer ?? '');
    if (!audio || !track) return;

    setState(root, 'loading');
    audio.playbackRate = 1;
    syncSpeedButtons(root, audio);

    audio.addEventListener('loadedmetadata', () => {
      syncProgress(root);
      setState(root, 'idle');
    });
    audio.addEventListener('canplay', () => {
      if (root.dataset.state === 'loading') setState(root, 'idle');
    });
    audio.addEventListener('timeupdate', () => syncProgress(root));
    audio.addEventListener('durationchange', () => syncProgress(root));
    audio.addEventListener('play', () => setState(root, 'playing'));
    audio.addEventListener('pause', () => {
      if (!audio.ended && root.dataset.state !== 'error') {
        setState(root, audio.currentTime > 0 ? 'paused' : 'idle');
      }
    });
    audio.addEventListener('ended', () => {
      syncProgress(root);
      setState(root, 'finished');
      onStatus?.(interpolate(t('freetours.finished'), { title: track.title }));
      if (activeAudio === audio) activeAudio = null;
    });
    audio.addEventListener('error', () => setState(root, 'error'));

    if (audio.readyState >= 1) {
      syncProgress(root);
      setState(root, 'idle');
    }
  });

  container.addEventListener('click', handleClick);
  container.addEventListener('input', handleInput);

  return {
    reset() {
      roots.forEach((root) => {
        const audio = getAudio(root);
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
        audio.playbackRate = 1;
        syncSpeedButtons(root, audio);
        syncProgress(root);
        setState(root, audio.error ? 'error' : 'idle');
      });
      activeAudio = null;
    },
    remove() {
      roots.forEach((root) => getAudio(root)?.pause());
      container.removeEventListener('click', handleClick);
      container.removeEventListener('input', handleInput);
      activeAudio = null;
    },
  };
}
