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

export function mountFreetourSpeechPlayers({ container, locale, tracks, onStatus }: PlayerOptions) {
  const t = getPageTranslator(locale);
  const trackById = new Map(tracks.map((track) => [track.id, track]));
  const roots = Array.from(container.querySelectorAll<HTMLElement>('[data-freetour-player]'));
  let activeAudio: HTMLAudioElement | null = null;

  const setState = (root: HTMLElement, state: 'loading' | 'idle' | 'playing' | 'paused' | 'finished' | 'error') => {
    const track = trackById.get(root.dataset.freetourPlayer ?? '');
    const toggle = root.querySelector<HTMLButtonElement>('[data-freetour-player-toggle]');
    const status = root.querySelector<HTMLElement>('[data-freetour-player-status]');
    if (!track) return;

    const labels = {
      loading: locale === 'es' ? 'Cargando audio…' : 'Loading audio…',
      idle: t('freetours.player.ready'),
      playing: t('freetours.player.playing'),
      paused: t('freetours.player.paused'),
      finished: t('freetours.player.finished'),
      error: locale === 'es' ? 'No se pudo cargar el audio' : 'Audio could not be loaded',
    };

    root.dataset.state = state;
    if (status) status.textContent = labels[state];
    if (toggle) {
      toggle.disabled = state === 'loading' || state === 'error';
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

  const syncProgress = (root: HTMLElement) => {
    const audio = getAudio(root);
    const range = root.querySelector<HTMLInputElement>('[data-freetour-player-progress]');
    const elapsed = root.querySelector<HTMLElement>('[data-freetour-player-elapsed]');
    const duration = root.querySelector<HTMLElement>('[data-freetour-player-duration]');
    if (!audio) return;

    const ratio = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.currentTime / audio.duration : 0;
    if (range) {
      range.value = String(Math.round(ratio * 1000));
      range.setAttribute('aria-valuetext', `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`);
    }
    if (elapsed) elapsed.textContent = formatTime(audio.currentTime);
    if (duration) duration.textContent = formatTime(audio.duration);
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

  const handleClick = (event: Event) => {
    const target = event.target as HTMLElement;
    const root = getPlayerRoot(target);
    if (!root) return;

    if (target.closest('[data-freetour-player-toggle]')) {
      void togglePlayback(root);
      return;
    }

    const skip = target.closest<HTMLButtonElement>('[data-freetour-player-skip]');
    if (skip) {
      const audio = getAudio(root);
      if (!audio) return;
      audio.currentTime = Math.max(0, Math.min(audio.duration || Infinity, audio.currentTime + Number(skip.dataset.freetourPlayerSkip || 0)));
      syncProgress(root);
      return;
    }

    const speed = target.closest<HTMLButtonElement>('[data-freetour-player-speed]');
    if (speed) {
      const audio = getAudio(root);
      if (!audio) return;
      const next = playbackRates[(playbackRates.indexOf(audio.playbackRate) + 1) % playbackRates.length];
      audio.playbackRate = next;
      speed.textContent = `${String(next).replace('.', locale === 'es' ? ',' : '.')}×`;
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

    audio.addEventListener('loadedmetadata', () => {
      syncProgress(root);
      setState(root, 'idle');
    });
    audio.addEventListener('canplay', () => {
      if (root.dataset.state === 'loading') setState(root, 'idle');
    });
    audio.addEventListener('timeupdate', () => syncProgress(root));
    audio.addEventListener('play', () => setState(root, 'playing'));
    audio.addEventListener('pause', () => {
      if (!audio.ended && root.dataset.state !== 'error') setState(root, audio.currentTime > 0 ? 'paused' : 'idle');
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
