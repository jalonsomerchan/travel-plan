import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Locale } from '../../config/site';
import {
  getAccommodationInputFromForm,
  getAccommodationLocationLabel,
  hasAccommodationLocation,
} from '../../lib/app/accommodation';
import { escapeHtml, setButtonBusy, setMessage } from '../../lib/app/dom';
import { formatDateRange } from '../../lib/app/format';
import {
  getGoogleMapsDirectionsUrl,
  getGoogleMapsPlaceUrl,
  getGoogleMapsPlaceUrlFromCoordinates,
} from '../../lib/app/location-links';
import type { TripRecord } from '../../lib/app/models';
import { getAppUrl } from '../../lib/app/routes';
import { observeSession } from '../../lib/firebase/session';
import { getTripOnce } from '../../lib/firebase/trip-reads';
import { updateTrip } from '../../lib/firebase/trips';
import { addMapLayerSelector } from '../maps/layers';
import { addCurrentLocationControl } from '../maps/location';
import {
  ensureFirebaseReady,
  getPageTranslator,
  redirectHome,
  syncTripNavigation,
  syncAccommodationShell,
} from './shared';
import { initLocationPickers } from './plan-location-picker';

function renderAccommodationView(locale: Locale, trip: TripRecord) {
  const target = document.querySelector<HTMLElement>('[data-accommodation-view]');
  const t = getPageTranslator(locale);

  if (!target) {
    return;
  }

  if (!trip.accommodation) {
    target.innerHTML = `
      <article class="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-soft)] px-5 py-8 text-center text-sm text-[var(--color-text-soft)]">
        ${escapeHtml(t('accommodation.emptyDescription'))}
      </article>
    `;
    return;
  }

  target.innerHTML = `
    <article class="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-6 shadow-[var(--shadow-xs)]">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-primary)]">${escapeHtml(
            trip.name
          )}</p>
          <h2 class="mt-2 text-2xl font-black">${escapeHtml(trip.accommodation.name)}</h2>
          <p class="mt-2 text-sm text-[var(--color-text-soft)]">${escapeHtml(
            formatDateRange(trip.startDate, trip.endDate, locale)
          )}</p>
        </div>
      </div>
      <dl class="mt-6 grid gap-4">
        <div>
          <dt class="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-text-soft)]">${escapeHtml(
            t('accommodation.form.location')
          )}</dt>
          <dd class="mt-1 text-base text-[var(--color-text)]">${escapeHtml(
            getAccommodationLocationLabel(trip.accommodation)
          )}</dd>
        </div>
        ${
          trip.accommodation.accessDetails
            ? `
              <div>
                <dt class="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-text-soft)]">${escapeHtml(
                  t('accommodation.form.accessDetails')
                )}</dt>
                <dd class="mt-1 whitespace-pre-wrap text-base text-[var(--color-text)]">${escapeHtml(trip.accommodation.accessDetails)}</dd>
              </div>
            `
            : ''
        }
        ${
          hasAccommodationLocation(trip.accommodation)
            ? `
              <div class="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-soft)]">
                <div
                  aria-label="${escapeHtml(t('accommodation.mapLabel'))}"
                  class="accommodation-map-canvas w-full"
                  data-accommodation-map
                  role="region"
                ></div>
              </div>
              <div class="flex flex-wrap gap-3">
                <a class="app-card-link" data-variant="secondary" href="${escapeHtml(getGoogleMapsPlaceUrlFromCoordinates(trip.accommodation.locationLat, trip.accommodation.locationLng))}" rel="noreferrer" target="_blank">${escapeHtml(t('accommodation.openGoogleMaps'))}</a>
                <a class="app-card-link" data-variant="primary" href="${escapeHtml(getGoogleMapsDirectionsUrl(trip.accommodation.locationLat, trip.accommodation.locationLng))}" rel="noreferrer" target="_blank">${escapeHtml(t('plan.location.getDirections'))}</a>
              </div>
            `
            : ''
        }
      </dl>
    </article>
  `;

  const mapTarget = target.querySelector<HTMLElement>('[data-accommodation-map]');

  if (mapTarget && hasAccommodationLocation(trip.accommodation)) {
    const map = L.map(mapTarget, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView([trip.accommodation.locationLat, trip.accommodation.locationLng], 15);

    L.control
      .zoom({
        position: 'topleft',
        zoomInTitle: t('map.zoom.in'),
        zoomOutTitle: t('map.zoom.out'),
      })
      .addTo(map);

    addCurrentLocationControl(map, t, { centerOnLocation: true });
    addMapLayerSelector(map, t);

    L.circleMarker([trip.accommodation.locationLat, trip.accommodation.locationLng], {
      radius: 10,
      color: '#0f766e',
      fillColor: '#34d399',
      fillOpacity: 0.92,
      weight: 3,
    })
      .bindPopup(escapeHtml(trip.accommodation.name))
      .addTo(map);

    setTimeout(() => map.invalidateSize(), 0);
  }
}

export function mountTripAccommodationPage({ locale }: { locale: Locale }) {
  const tripId = new URL(window.location.href).searchParams.get('trip') ?? '';
  const form = document.querySelector<HTMLFormElement>('#accommodation-form');
  const message = document.querySelector<HTMLElement>('#accommodation-form-message');
  const context = document.querySelector<HTMLElement>('[data-accommodation-context]');
  const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
  const mapsLink = document.querySelector<HTMLAnchorElement>('#trip-accommodation-maps-link');
  const t = getPageTranslator(locale);
  let currentTrip: TripRecord | null = null;

  if (!tripId || !form) {
    return;
  }

  if (!ensureFirebaseReady(locale)) {
    return;
  }

  syncTripNavigation(locale, tripId);

  if (mapsLink) {
    mapsLink.hidden = true;
  }

  initLocationPickers();

  const syncAccommodationForm = (trip: TripRecord) => {
    currentTrip = trip;
    syncAccommodationShell(locale, trip);
    renderAccommodationView(locale, trip);

    if (context) {
      context.textContent = `${trip.name} · ${formatDateRange(trip.startDate, trip.endDate, locale)}`;
    }

    (form.elements.namedItem('accommodationName') as HTMLInputElement).value =
      trip.accommodation?.name ?? '';
    (form.elements.namedItem('accommodationAccessDetails') as HTMLTextAreaElement).value =
      trip.accommodation?.accessDetails ?? '';
    (form.elements.namedItem('accommodationLocationName') as HTMLInputElement).value =
      trip.accommodation?.locationName ?? '';
    (form.elements.namedItem('accommodationLocationLat') as HTMLInputElement).value =
      typeof trip.accommodation?.locationLat === 'number'
        ? String(trip.accommodation.locationLat)
        : '';
    (form.elements.namedItem('accommodationLocationLng') as HTMLInputElement).value =
      typeof trip.accommodation?.locationLng === 'number'
        ? String(trip.accommodation.locationLng)
        : '';
    (form.elements.namedItem('accommodationLocationQuery') as HTMLInputElement).value =
      trip.accommodation ? getAccommodationLocationLabel(trip.accommodation) : '';
    initLocationPickers();

    if (mapsLink) {
      const mapUrl = hasAccommodationLocation(trip.accommodation)
        ? getGoogleMapsPlaceUrlFromCoordinates(
            trip.accommodation.locationLat,
            trip.accommodation.locationLng
          )
        : trip.accommodation?.locationName
          ? getGoogleMapsPlaceUrl(trip.accommodation.locationName)
          : '';

      mapsLink.href = mapUrl || getAppUrl(locale, 'trip-accommodation', { trip: tripId });
      mapsLink.hidden = !mapUrl;
      mapsLink.target = mapUrl ? '_blank' : '';
      mapsLink.rel = mapUrl ? 'noreferrer' : '';
    }
  };

  observeSession((user) => {
    currentTrip = null;

    if (!user) {
      redirectHome(locale);
      return;
    }

    void getTripOnce(tripId).then((trip) => {
      if (trip) {
        syncAccommodationForm(trip);
      }
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!currentTrip) {
      return;
    }

    setButtonBusy(button, true, t('accommodation.form.save'), t('common.saving'));

    try {
      await updateTrip(tripId, {
        name: currentTrip.name,
        location: currentTrip.location,
        locationLat: currentTrip.locationLat,
        locationLng: currentTrip.locationLng,
        startDate: currentTrip.startDate,
        endDate: currentTrip.endDate,
        status: currentTrip.status,
        freetourIds: currentTrip.freetourIds,
        accommodation: getAccommodationInputFromForm(form),
        parentTripId: currentTrip.parentTripId,
      });
      setMessage(message, t('accommodation.form.saved'), 'success');
    } catch (error) {
      setMessage(
        message,
        error instanceof Error ? error.message : t('accommodation.form.error'),
        'danger'
      );
    } finally {
      setButtonBusy(button, false, t('accommodation.form.save'), t('common.saving'));
    }
  });
}
