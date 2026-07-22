import type { Locale } from '../../config/site';
import type { FreetourNarration } from '../../lib/app/freetours';
import { createFreetourPlayerView, type FreetourPlayerState } from './freetour-speech-player-view';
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

function getWordBoundary(text: string, approximatePosition: number) {
  let position = Math.max(0, Math.min(text.length, approximatePosition));

  while (position > 0 && position < text.length && !/\s/.test(text[position - 1])) {
    position -= 1;
  }

  return position;
}

function getPlayerRoot(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('[data-freetour-player]') : null;
}

export function mountFreetourSpeechPlayers({ container, locale, tracks, onStatus }: PlayerOptions) {
  const t = getPageTranslator(locale);
  const trackById = new Map(tracks.map((track) => [track.id, track]));
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const view = createFreetourPlayerView(locale);
  let sequence = 0;
  let active: { track: FreetourNarration; root: HTMLElement; token: number } | null = null;

  const getTrack = (root: HTMLElement) => trackById.get(root.dataset.freetourPlayer ?? '');
  const getRate = (root: HTMLElement) => Number(root.dataset.rate || 1);
  const getPosition = (root: HTMLElement) => Number(root.dataset.position || 0);

  const cancelActive = (nextState: FreetourPlayerState) => {
    if (!active) return;
    sequence += 1;
    window.speechSynthesis.cancel();
    view.setState(active.root, active.track, nextState);
    active = null;
  };

  const startPlayback = (root: HTMLElement, track: FreetourNarration) => {
    if (!supported) {
      view.setState(root, track, 'unsupported');
      onStatus?.(t('freetours.unsupported'));
      return;
    }

    if (active) cancelActive('paused');
    let position = getPosition(root);
    if (root.dataset.state === 'finished' || position >= track.audioGuide.length) position = 0;

    const token = ++sequence;
    const utterance = new SpeechSynthesisUtterance(track.audioGuide.slice(position));
    utterance.lang = locale === 'es' ? 'es-ES' : 'en-US';
    utterance.rate = getRate(root);
    active = { track, root, token };

    utterance.addEventListener('boundary', (event) => {
      if (active?.token !== token) return;
      view.syncProgress(root, track, position + event.charIndex);
    });
    utterance.addEventListener('end', () => {
      if (active?.token !== token) return;
      view.syncProgress(root, track, track.audioGuide.length);
      view.setState(root, track, 'finished');
      onStatus?.(interpolate(t('freetours.finished'), { title: track.title }));
      active = null;
    });
    utterance.addEventListener('error', () => {
      if (active?.token !== token) return;
      view.setState(root, track, 'unsupported');
      onStatus?.(t('freetours.unsupported'));
      active = null;
    });

    view.setState(root, track, 'playing');
    onStatus?.(interpolate(t('freetours.playing'), { title: track.title }));
    window.speechSynthesis.speak(utterance);
  };

  const handleToggle = (root: HTMLElement, track: FreetourNarration) => {
    if (active?.root === root && root.dataset.state === 'playing') {
      window.speechSynthesis.pause();
      view.setState(root, track, 'paused');
      onStatus?.(interpolate(t('freetours.paused'), { title: track.title }));
      return;
    }

    if (active?.root === root && root.dataset.state === 'paused') {
      window.speechSynthesis.resume();
      view.setState(root, track, 'playing');
      onStatus?.(interpolate(t('freetours.playing'), { title: track.title }));
      return;
    }

    startPlayback(root, track);
  };

  const handleSpeed = (root: HTMLElement, track: FreetourNarration) => {
    const currentRate = getRate(root);
    const nextRate = playbackRates[(playbackRates.indexOf(currentRate) + 1) % playbackRates.length];
    const wasPlaying = active?.root === root && root.dataset.state === 'playing';

    if (active?.root === root) cancelActive('paused');
    view.syncSpeed(root, nextRate);
    view.syncProgress(root, track, getPosition(root));
    if (wasPlaying) startPlayback(root, track);
  };

  const handleClick = (event: Event) => {
    const target = event.target as HTMLElement;
    const root = getPlayerRoot(target);
    const track = root ? getTrack(root) : undefined;
    if (!root || !track) return;

    if (target.closest('[data-freetour-player-toggle]')) handleToggle(root, track);
    if (target.closest('[data-freetour-player-speed]')) handleSpeed(root, track);
  };

  const handleInput = (event: Event) => {
    const range = event.target;
    const root = getPlayerRoot(range);
    const track = root ? getTrack(root) : undefined;
    if (!(range instanceof HTMLInputElement) || !root || !track) return;
    const position = getWordBoundary(
      track.audioGuide,
      (Number(range.value) / 1000) * track.audioGuide.length
    );
    view.syncProgress(root, track, position);
  };

  const handleChange = (event: Event) => {
    const range = event.target;
    const root = getPlayerRoot(range);
    const track = root ? getTrack(root) : undefined;
    if (!(range instanceof HTMLInputElement) || !root || !track) return;
    const wasPlaying = active?.root === root && root.dataset.state === 'playing';
    if (active?.root === root) cancelActive('paused');
    if (wasPlaying) startPlayback(root, track);
    else view.setState(root, track, getPosition(root) > 0 ? 'paused' : 'idle');
  };

  container.querySelectorAll<HTMLElement>('[data-freetour-player]').forEach((root) => {
    const track = getTrack(root);
    if (!track) return;
    root.dataset.rate = '1';
    view.syncProgress(root, track, 0);
    view.setState(root, track, supported ? 'idle' : 'unsupported');
    if (!supported) {
      root
        .querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')
        .forEach((control) => {
          control.disabled = true;
        });
    }
  });

  container.addEventListener('click', handleClick);
  container.addEventListener('input', handleInput);
  container.addEventListener('change', handleChange);

  return {
    reset() {
      cancelActive('idle');
      container.querySelectorAll<HTMLElement>('[data-freetour-player]').forEach((root) => {
        const track = getTrack(root);
        if (!track) return;
        view.syncProgress(root, track, 0);
        view.setState(root, track, supported ? 'idle' : 'unsupported');
      });
    },
    remove() {
      cancelActive('idle');
      container.removeEventListener('click', handleClick);
      container.removeEventListener('input', handleInput);
      container.removeEventListener('change', handleChange);
    },
  };
}
