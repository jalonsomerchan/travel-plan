import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import type { Freetour, FreetourPlace } from '../../lib/app/freetours';
import { getPageTranslator } from '../pages/shared';
import { addMapTools } from './leaflet-map-tools';

function createNumberedMarker(place: FreetourPlace) {
  return L.divIcon({
    className: 'freetour-marker',
    html: `<span aria-hidden="true" style="align-items:center;background:var(--color-primary);border:3px solid var(--color-surface-raised);border-radius:999px;box-shadow:var(--shadow-sm);color:var(--color-primary-contrast);display:flex;font-size:.82rem;font-weight:900;height:36px;justify-content:center;width:36px;">${place.order}</span>`,
    iconAnchor: [18, 36],
    iconSize: [36, 36],
    popupAnchor: [0, -34],
  });
}

function openPlace(placeId: string) {
  const details = document.querySelector<HTMLDetailsElement>(`[data-freetour-place="${CSS.escape(placeId)}"]`);

  if (!details) {
    return;
  }

  details.open = true;
  details.scrollIntoView({ behavior: 'smooth', block: 'center' });
  details.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
}

export function renderFreetourMap(freetour: Freetour, mapCanvas: HTMLElement, locale: Locale) {
  const map = L.map(mapCanvas, { scrollWheelZoom: false }).setView(
    [freetour.center.latitude, freetour.center.longitude],
    14,
  );
  addMapTools(map, getPageTranslator(locale));
  const bounds = L.latLngBounds([]);
  const markers = new Map<string, L.Marker>();
  const route = freetour.places.map((place) => {
    const latLng = L.latLng(place.coordinates.latitude, place.coordinates.longitude);
    bounds.extend(latLng);
    const marker = L.marker(latLng, {
      icon: createNumberedMarker(place),
      keyboard: true,
      title: `${place.order}. ${place.title}`,
    })
      .bindTooltip(`${place.order}. ${escapeHtml(place.title)}`, {
        direction: 'top',
        offset: [0, -30],
      })
      .on('click', () => openPlace(place.id))
      .addTo(map);
    markers.set(place.id, marker);
    return latLng;
  });

  L.polyline(route, { color: '#2563eb', opacity: 0.8, weight: 4 }).addTo(map);

  requestAnimationFrame(() => {
    map.invalidateSize();
    map.fitBounds(bounds.pad(0.12), { maxZoom: 16, padding: [28, 28] });
  });

  return {
    focusPlace(placeId: string) {
      const marker = markers.get(placeId);

      if (!marker) {
        return false;
      }

      map.setView(marker.getLatLng(), 17, { animate: true });
      marker.openTooltip();
      return true;
    },
    remove() {
      map.remove();
    },
  };
}
