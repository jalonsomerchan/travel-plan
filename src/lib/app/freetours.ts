import type { Locale } from '../../config/site';
import antwerpHistoricCentre from '../../data/freetours/antwerp-historic-centre.json';
import luxembourgHistoricCentre from '../../data/freetours/luxembourg-historic-centre.json';
import lilleHistoricCentre from '../../data/freetours/lille-historic-centre.json';
import amsterdamCanalsAndFreedom from '../../data/freetours/amsterdam-canals-and-freedom.json';
import brusselsHistoricCentre from '../../data/freetours/brussels-historic-centre.json';
import brusselsMarollesArtNouveau from '../../data/freetours/brussels-marolles-art-nouveau.json';
import brugesHistoricCentre from '../../data/freetours/bruges-historic-centre.json';
import ghentHistoricCentre from '../../data/freetours/ghent-historic-centre.json';

export interface FreetourNarration {
  id: string;
  title: string;
  audioGuide: string;
}

export interface FreetourPlace extends FreetourNarration {
  order: number;
  description: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface Freetour {
  id: string;
  version: number;
  city: string;
  countryCode: string;
  title: string;
  summary: string;
  introduction: string;
  center: {
    latitude: number;
    longitude: number;
  };
  places: FreetourPlace[];
  sources: string[];
}

type LocalizedText = Record<string, string>;

interface FreetourSource {
  id: string;
  version: number;
  city: LocalizedText;
  countryCode: string;
  title: LocalizedText;
  summary: LocalizedText;
  introduction: LocalizedText;
  center: Freetour['center'];
  places: Array<{
    id: string;
    order: number;
    title: LocalizedText;
    description: LocalizedText;
    audioGuide: LocalizedText;
    coordinates: FreetourPlace['coordinates'];
  }>;
  sources: string[];
}

const freetourSources: FreetourSource[] = [
  brugesHistoricCentre,
  brusselsHistoricCentre,
  brusselsMarollesArtNouveau,
  amsterdamCanalsAndFreedom,
  ghentHistoricCentre,
  antwerpHistoricCentre,
  luxembourgHistoricCentre,
  lilleHistoricCentre,
];

function getLocalizedText(value: LocalizedText, locale: Locale) {
  return value[locale] ?? value.es ?? Object.values(value)[0] ?? '';
}

function localizeFreetour(source: FreetourSource, locale: Locale): Freetour {
  return {
    id: source.id,
    version: source.version,
    city: getLocalizedText(source.city, locale),
    countryCode: source.countryCode,
    title: getLocalizedText(source.title, locale),
    summary: getLocalizedText(source.summary, locale),
    introduction: getLocalizedText(source.introduction, locale),
    center: source.center,
    places: [...source.places]
      .sort((left, right) => left.order - right.order)
      .map((place) => ({
        id: place.id,
        order: place.order,
        title: getLocalizedText(place.title, locale),
        description: getLocalizedText(place.description, locale),
        audioGuide: getLocalizedText(place.audioGuide, locale),
        coordinates: place.coordinates,
      })),
    sources: source.sources,
  };
}

export function getFreetours(locale: Locale) {
  return freetourSources.map((freetour) => localizeFreetour(freetour, locale));
}

export function getFreetour(id: string | undefined, locale: Locale) {
  if (!id) {
    return null;
  }

  const source = freetourSources.find((freetour) => freetour.id === id);

  return source ? localizeFreetour(source, locale) : null;
}
