import type { Locale } from '../../config/site';
import type { FreetourPlace } from '../../lib/app/freetours';
import { createFreetourPlayerView, type FreetourPlayerState } from './freetour-speech-player-view';
import { getPageTranslator } from './shared';

interface PlayerOptions {
  container: HTMLElement;
  locale: Locale;
  places: FreetourPlace[];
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

export function mountFreetourSpeechPlayers({ container, locale, places, onStatus }: PlayerOptions) {
  const t = getPageTranslator(locale);
  const placeById = new Map(places.map((place) => [place.id, place]));
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const view = createFreetourPlayerView(locale);
  let sequence = 0;
  let active: { place: FreetourPlace; root: HTMLElement; token: number } | null = null;

  const getPlace = (root: HTMLElement) => placeById.get(root.dataset.freetourPlayer ?? '');
  const getRate = (root: HTMLElement) => Number(root.dataset.rate || 1);
  const getPosition = (root: HTMLElement) => Number(root.dataset.position || 0);

  const cancelActive = (nextState: FreetourPlayerState) => {
    if (!active) return;
    sequence += 1;
    window.speechSynthesis.cancel();
    view.setState(active.root, active.place, nextState);
    active = null;
  };

  const startPlayback = (root: HTMLElement, place: FreetourPlace) => {
    if (!supported) {
      view.setState(root, place, 'unsupported');
      onStatus?.(t('freetours.unsupported'));
      return;
    }

    if (active) cancelActive('paused');
    let position = getPosition(root);
    if (root.dataset.state === 'finished' || position >= place.audioGuide.length) position = 0;

    const token = ++sequence;
    const utterance = new SpeechSynthesisUtterance(place.audioGuide.slice(position));
    utterance.lang = locale === 'es' ? 'es-ES' : 'en-US';
    utterance.rate = getRate(root);
    active = { place, root, token };

    utterance.addEventListener('boundary', (event) => {
      if (active?.token !== token) return;
      view.syncProgress(root, place, position + event.charIndex);
    });
    utterance.addEventListener('end', () => {
      if (active?.token !== token) return;
      view.syncProgress(root, place, place.audioGuide.length);
      view.setState(root, place, 'finished');
      onStatus?.(interpolate(t('freetours.finished'), { title: place.title }));
      active = null;
    });
    utterance.addEventListener('error', () => {
      if (active?.token !== token) return;
      view.setState(root, place, 'unsupported');
      onStatus?.(t('freetours.unsupported'));
      active = null;
    });

    view.setState(root, place, 'playing');
    onStatus?.(interpolate(t('freetours.playing'), { title: place.title }));
    window.speechSynthesis.speak(utterance);
  };

  const handleToggle = (root: HTMLElement, place: FreetourPlace) => {
    if (active?.root === root && root.dataset.state === 'playing') {
      window.speechSynthesis.pause();
      view.setState(root, place, 'paused');
      onStatus?.(interpolate(t('freetours.paused'), { title: place.title }));
      return;
    }

    if (active?.root === root && root.dataset.state === 'paused') {
      window.speechSynthesis.resume();
      view.setState(root, place, 'playing');
      onStatus?.(interpolate(t('freetours.playing'), { title: place.title }));
      return;
    }

    startPlayback(root, place);
  };

  const handleSpeed = (root: HTMLElement, place: FreetourPlace) => {
    const currentRate = getRate(root);
    const nextRate = playbackRates[(playbackRates.indexOf(currentRate) + 1) % playbackRates.length];
    const wasPlaying = active?.root === root && root.dataset.state === 'playing';

    if (active?.root === root) cancelActive('paused');
    view.syncSpeed(root, nextRate);
    view.syncProgress(root, place, getPosition(root));
    if (wasPlaying) startPlayback(root, place);
  };

  const handleClick = (event: Event) => {
    const target = event.target as HTMLElement;
    const root = getPlayerRoot(target);
    const place = root ? getPlace(root) : undefined;
    if (!root || !place) return;

    if (target.closest('[data-freetour-player-toggle]')) handleToggle(root, place);
    if (target.closest('[data-freetour-player-speed]')) handleSpeed(root, place);
  };

  const handleInput = (event: Event) => {
    const range = event.target;
    const root = getPlayerRoot(range);
    const place = root ? getPlace(root) : undefined;
    if (!(range instanceof HTMLInputElement) || !root || !place) return;
    const position = getWordBoundary(
      place.audioGuide,
      (Number(range.value) / 1000) * place.audioGuide.length
    );
    view.syncProgress(root, place, position);
  };

  const handleChange = (event: Event) => {
    const range = event.target;
    const root = getPlayerRoot(range);
    const place = root ? getPlace(root) : undefined;
    if (!(range instanceof HTMLInputElement) || !root || !place) return;
    const wasPlaying = active?.root === root && root.dataset.state === 'playing';
    if (active?.root === root) cancelActive('paused');
    if (wasPlaying) startPlayback(root, place);
    else view.setState(root, place, getPosition(root) > 0 ? 'paused' : 'idle');
  };

  container.querySelectorAll<HTMLElement>('[data-freetour-player]').forEach((root) => {
    const place = getPlace(root);
    if (!place) return;
    root.dataset.rate = '1';
    view.syncProgress(root, place, 0);
    view.setState(root, place, supported ? 'idle' : 'unsupported');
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
        const place = getPlace(root);
        if (!place) return;
        view.syncProgress(root, place, 0);
        view.setState(root, place, supported ? 'idle' : 'unsupported');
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
