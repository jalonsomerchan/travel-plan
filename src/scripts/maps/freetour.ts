import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import type { Freetour, FreetourPlace } from '../../lib/app/freetours';
import { getPageTranslator } from '../pages/shared';
import { addMapTools } from './leaflet-map-tools';

interface UserPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  heading: number | null;
}

function createNumberedMarker(place: FreetourPlace) {
  return L.divIcon({
    className: 'freetour-marker',
    html: `<span aria-hidden="true" class="freetour-marker__pin">${place.order}</span>`,
    iconAnchor: [20, 40],
    iconSize: [40, 40],
    popupAnchor: [0, -38],
  });
}

function createUserMarker() {
  return L.divIcon({
    className: 'freetour-user-marker',
    html: `
      <span class="freetour-user-marker__accuracy" aria-hidden="true"></span>
      <span class="freetour-user-marker__direction" aria-hidden="true">
        <svg viewBox="0 0 40 40"><path d="M20 3 32 34 20 28 8 34 20 3Z" fill="currentColor" stroke="white" stroke-width="2.5" stroke-linejoin="round" /></svg>
      </span>
      <span class="freetour-user-marker__dot" aria-hidden="true"></span>`,
    iconAnchor: [30, 30],
    iconSize: [60, 60],
  });
}

function openPlace(placeId: string) {
  const details = document.querySelector<HTMLDetailsElement>(`[data-freetour-place="${CSS.escape(placeId)}"]`);
  if (!details) return;
  details.open = true;
  details.scrollIntoView({ behavior: 'smooth', block: 'center' });
  details.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
}

function distanceInMetres(from: L.LatLng, to: L.LatLng) {
  return Math.round(from.distanceTo(to));
}

function formatDistance(metres: number, locale: Locale) {
  if (metres < 1000) return `${metres} m`;
  return `${(metres / 1000).toLocaleString(locale === 'es' ? 'es-ES' : 'en-GB', {
    maximumFractionDigits: 1,
  })} km`;
}

function walkingDirectionsUrl(destination: FreetourPlace, userPosition: UserPosition | null) {
  const destinationValue = `${destination.coordinates.latitude},${destination.coordinates.longitude}`;
  const origin = userPosition ? `&origin=${userPosition.latitude},${userPosition.longitude}` : '';
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${destinationValue}&travelmode=walking`;
}

function getCompassHeading(event: DeviceOrientationEvent) {
  const iosEvent = event as DeviceOrientationEvent & { webkitCompassHeading?: number };
  if (Number.isFinite(iosEvent.webkitCompassHeading)) return iosEvent.webkitCompassHeading ?? null;
  if (Number.isFinite(event.alpha)) return event.alpha === null ? null : (360 - event.alpha) % 360;
  return null;
}

export function renderFreetourMap(freetour: Freetour, mapCanvas: HTMLElement, locale: Locale) {
  const t = getPageTranslator(locale);
  const labels = locale === 'es'
    ? {
        location: 'Mi ubicación',
        locating: 'Buscando tu ubicación…',
        denied: 'Activa la ubicación para navegar durante el recorrido.',
        follow: 'Seguir mi posición',
        direction: 'Mostrar hacia dónde miro',
        route: 'Ver ruta andando',
        details: 'Ver parada',
        next: 'Siguiente parada',
        away: 'desde tu posición',
        orientationDenied: 'No se pudo activar la orientación.',
      }
    : {
        location: 'My location',
        locating: 'Finding your location…',
        denied: 'Enable location to navigate during the tour.',
        follow: 'Follow my position',
        direction: 'Show where I am facing',
        route: 'Walking directions',
        details: 'View stop',
        next: 'Next stop',
        away: 'from your position',
        orientationDenied: 'Orientation could not be enabled.',
      };

  const map = L.map(mapCanvas, { scrollWheelZoom: false, zoomControl: true }).setView(
    [freetour.center.latitude, freetour.center.longitude],
    14,
  );
  addMapTools(map, t, { currentLocation: { centerOnLocation: false, locateOnLoad: false } });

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
        offset: [0, -34],
      })
      .on('click', () => {
        selectedPlace = place;
        marker.openTooltip();
        syncNavigationCard();
      })
      .addTo(map);
    markers.set(place.id, marker);
    return latLng;
  });

  L.polyline(route, { className: 'freetour-route-shadow', color: '#fff', opacity: 0.9, weight: 10 }).addTo(map);
  L.polyline(route, { className: 'freetour-route-line', color: '#2563eb', opacity: 0.95, weight: 5 }).addTo(map);

  let selectedPlace = freetour.places[0];
  let userPosition: UserPosition | null = null;
  let userMarker: L.Marker | null = null;
  let accuracyCircle: L.Circle | null = null;
  let watchId: number | null = null;
  let following = true;
  let heading: number | null = null;

  const navigationControl = new L.Control({ position: 'bottomleft' });
  let navigationCard: HTMLElement | null = null;
  let distanceLabel: HTMLElement | null = null;
  let locationStatus: HTMLElement | null = null;
  let routeLink: HTMLAnchorElement | null = null;
  let followButton: HTMLButtonElement | null = null;

  const syncNavigationCard = () => {
    if (!navigationCard || !selectedPlace) return;
    const title = navigationCard.querySelector<HTMLElement>('[data-freetour-nav-title]');
    const number = navigationCard.querySelector<HTMLElement>('[data-freetour-nav-number]');
    if (title) title.textContent = selectedPlace.title;
    if (number) number.textContent = String(selectedPlace.order);
    if (routeLink) routeLink.href = walkingDirectionsUrl(selectedPlace, userPosition);
    if (distanceLabel) {
      if (userPosition) {
        const metres = distanceInMetres(
          L.latLng(userPosition.latitude, userPosition.longitude),
          L.latLng(selectedPlace.coordinates.latitude, selectedPlace.coordinates.longitude),
        );
        distanceLabel.textContent = `${formatDistance(metres, locale)} ${labels.away}`;
      } else {
        distanceLabel.textContent = labels.locating;
      }
    }
  };

  const updateUserMarker = () => {
    if (!userPosition) return;
    const latLng = L.latLng(userPosition.latitude, userPosition.longitude);
    if (!userMarker) {
      userMarker = L.marker(latLng, {
        icon: createUserMarker(),
        interactive: false,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      userMarker.setLatLng(latLng);
    }
    if (!accuracyCircle) {
      accuracyCircle = L.circle(latLng, {
        className: 'freetour-user-accuracy',
        radius: userPosition.accuracy,
        interactive: false,
      }).addTo(map);
    } else {
      accuracyCircle.setLatLng(latLng).setRadius(userPosition.accuracy);
    }
    const direction = userMarker.getElement()?.querySelector<HTMLElement>('.freetour-user-marker__direction');
    const currentHeading = heading ?? userPosition.heading;
    if (direction) {
      direction.style.transform = `rotate(${currentHeading ?? 0}deg)`;
      direction.hidden = currentHeading === null;
    }
    if (following) map.setView(latLng, Math.max(map.getZoom(), 17), { animate: true });
    if (locationStatus) locationStatus.textContent = labels.location;
    syncNavigationCard();
  };

  const startLocationTracking = () => {
    if (!('geolocation' in navigator)) {
      if (locationStatus) locationStatus.textContent = labels.denied;
      return;
    }
    if (locationStatus) locationStatus.textContent = labels.locating;
    if (watchId !== null) return;
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        userPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: Number.isFinite(position.coords.heading) ? position.coords.heading : null,
        };
        updateUserMarker();
      },
      () => {
        if (locationStatus) locationStatus.textContent = labels.denied;
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
    );
  };

  const orientationHandler = (event: DeviceOrientationEvent) => {
    heading = getCompassHeading(event);
    updateUserMarker();
  };

  const enableOrientation = async (button: HTMLButtonElement) => {
    try {
      const orientation = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (orientation.requestPermission) {
        const permission = await orientation.requestPermission();
        if (permission !== 'granted') throw new Error('denied');
      }
      window.addEventListener('deviceorientation', orientationHandler, true);
      button.classList.add('is-active');
      button.setAttribute('aria-pressed', 'true');
    } catch {
      if (locationStatus) locationStatus.textContent = labels.orientationDenied;
    }
  };

  navigationControl.onAdd = () => {
    navigationCard = L.DomUtil.create('section', 'freetour-map-navigation');
    navigationCard.setAttribute('aria-label', labels.next);
    L.DomEvent.disableClickPropagation(navigationCard);
    L.DomEvent.disableScrollPropagation(navigationCard);
    navigationCard.innerHTML = `
      <div class="freetour-map-navigation__top">
        <span class="freetour-map-navigation__number" data-freetour-nav-number>${selectedPlace.order}</span>
        <div class="freetour-map-navigation__text">
          <span>${labels.next}</span>
          <strong data-freetour-nav-title>${escapeHtml(selectedPlace.title)}</strong>
          <small data-freetour-nav-distance>${labels.locating}</small>
        </div>
      </div>
      <div class="freetour-map-navigation__actions">
        <button type="button" data-freetour-follow aria-pressed="true">⌖ <span>${labels.follow}</span></button>
        <button type="button" data-freetour-orientation aria-pressed="false">➤ <span>${labels.direction}</span></button>
        <a data-freetour-route target="_blank" rel="noopener noreferrer">↗ <span>${labels.route}</span></a>
        <button type="button" data-freetour-details>☰ <span>${labels.details}</span></button>
      </div>
      <p class="freetour-map-navigation__status" data-freetour-location-status role="status" aria-live="polite">${labels.locating}</p>`;

    distanceLabel = navigationCard.querySelector('[data-freetour-nav-distance]');
    locationStatus = navigationCard.querySelector('[data-freetour-location-status]');
    routeLink = navigationCard.querySelector('[data-freetour-route]');
    followButton = navigationCard.querySelector('[data-freetour-follow]');
    const orientationButton = navigationCard.querySelector<HTMLButtonElement>('[data-freetour-orientation]');
    const detailsButton = navigationCard.querySelector<HTMLButtonElement>('[data-freetour-details]');

    followButton?.addEventListener('click', () => {
      following = !following;
      followButton?.classList.toggle('is-active', following);
      followButton?.setAttribute('aria-pressed', String(following));
      if (following && userPosition) updateUserMarker();
      else startLocationTracking();
    });
    orientationButton?.addEventListener('click', () => void enableOrientation(orientationButton));
    detailsButton?.addEventListener('click', () => openPlace(selectedPlace.id));
    syncNavigationCard();
    return navigationCard;
  };
  navigationControl.addTo(map);

  map.on('dragstart zoomstart', () => {
    following = false;
    followButton?.classList.remove('is-active');
    followButton?.setAttribute('aria-pressed', 'false');
  });

  requestAnimationFrame(() => {
    map.invalidateSize();
    map.fitBounds(bounds.pad(0.12), { maxZoom: 16, padding: [28, 28] });
    startLocationTracking();
  });

  return {
    focusPlace(placeId: string) {
      const marker = markers.get(placeId);
      const place = freetour.places.find((item) => item.id === placeId);
      if (!marker || !place) return false;
      selectedPlace = place;
      following = false;
      followButton?.classList.remove('is-active');
      map.setView(marker.getLatLng(), 17, { animate: true });
      marker.openTooltip();
      syncNavigationCard();
      return true;
    },
    remove() {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      window.removeEventListener('deviceorientation', orientationHandler, true);
      map.remove();
    },
  };
}
