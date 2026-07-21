import type { Locale } from '../../config/site';
import {
  getAccommodationInputFromForm,
  getAccommodationLocationLabel,
} from '../../lib/app/accommodation';
import { setButtonBusy, setMessage } from '../../lib/app/dom';
import type { TripRecord } from '../../lib/app/models';
import { getTripLocationInputFromForm, getTripLocationValidationKey } from '../../lib/app/trip-location';
import { getAppUrl } from '../../lib/app/routes';
import { validateTripDateRange } from '../../lib/app/trip-date-range';
import { observeSession } from '../../lib/firebase/session';
import { getTripOnce } from '../../lib/firebase/trip-reads';
import { deleteTrip, updateTrip } from '../../lib/firebase/trips';
import {
  ensureFirebaseReady,
  formatTripDateRange,
  getPageTranslator,
  syncTripParentNavigation,
  syncTripNavigation,
  syncTripShell,
} from './shared';
import { initLocationPickers } from './plan-location-picker';

export function mountTripEditPage({ locale }: { locale: Locale }) {
  const tripId = new URL(window.location.href).searchParams.get('trip') ?? '';
  const form = document.querySelector<HTMLFormElement>('#trip-form');
  const message = document.querySelector<HTMLElement>('#trip-form-message');
  const context = document.querySelector<HTMLElement>('[data-trip-context]');
  const backLink = document.querySelector<HTMLAnchorElement>('#trip-edit-back-link');
  const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
  const deleteButton = document.querySelector<HTMLButtonElement>('[data-trip-delete-button]');
  const t = getPageTranslator(locale);
  let currentTrip: TripRecord | null = null;
  if (!tripId || !form) return;
  if (!ensureFirebaseReady(locale)) return;
  syncTripNavigation(locale, tripId);
  if (backLink) backLink.href = getAppUrl(locale, 'trip', { trip: tripId });
  initLocationPickers();

  const syncTripForm = (trip: TripRecord) => {
    syncTripShell(locale, trip);
    if (context) context.textContent = `${trip.name} · ${formatTripDateRange(locale, trip)}`;
    (form.elements.namedItem('name') as HTMLInputElement).value = trip.name;
    (form.elements.namedItem('location') as HTMLInputElement).value = trip.location;
    (form.elements.namedItem('locationLat') as HTMLInputElement).value =
      typeof trip.locationLat === 'number' ? String(trip.locationLat) : '';
    (form.elements.namedItem('locationLng') as HTMLInputElement).value =
      typeof trip.locationLng === 'number' ? String(trip.locationLng) : '';
    (form.elements.namedItem('locationQuery') as HTMLInputElement).value = trip.location;
    (form.elements.namedItem('startDate') as HTMLInputElement).value = trip.startDate;
    (form.elements.namedItem('endDate') as HTMLInputElement).value = trip.endDate;
    (form.elements.namedItem('status') as HTMLSelectElement).value = trip.status;
    (form.elements.namedItem('accommodationName') as HTMLInputElement).value =
      trip.accommodation?.name ?? '';
    (form.elements.namedItem('accommodationAccessDetails') as HTMLTextAreaElement).value =
      trip.accommodation?.accessDetails ?? '';
    (form.elements.namedItem('accommodationLocationName') as HTMLInputElement).value =
      trip.accommodation?.locationName ?? '';
    (form.elements.namedItem('accommodationLocationLat') as HTMLInputElement).value =
      typeof trip.accommodation?.locationLat === 'number' ? String(trip.accommodation.locationLat) : '';
    (form.elements.namedItem('accommodationLocationLng') as HTMLInputElement).value =
      typeof trip.accommodation?.locationLng === 'number' ? String(trip.accommodation.locationLng) : '';
    (form.elements.namedItem('accommodationLocationQuery') as HTMLInputElement).value =
      trip.accommodation ? getAccommodationLocationLabel(trip.accommodation) : '';
    initLocationPickers();
  };

  observeSession((user) => {
    if (!user) {
      window.location.href = locale === 'es' ? '/' : `/${locale}/`;
      return;
    }

    void getTripOnce(tripId).then((trip) => {
      if (trip) {
        currentTrip = trip;
        syncTripForm(trip);
        if (trip.parentTripId) {
          void getTripOnce(trip.parentTripId)
            .then((parentTrip) =>
              syncTripParentNavigation(
                locale,
                parentTrip ? { id: parentTrip.id, name: parentTrip.name } : null,
                getAppUrl(locale, 'trip', { trip: trip.id }),
              ),
            )
            .catch(() => {
              syncTripParentNavigation(locale, null, getAppUrl(locale, 'trip', { trip: trip.id }));
            });
        } else {
          syncTripParentNavigation(locale, null, getAppUrl(locale, 'trip', { trip: trip.id }));
        }
      }
    });
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!currentTrip) {
      return;
    }
    const data = new FormData(form);
    const startDate = String(data.get('startDate') ?? '');
    const endDate = String(data.get('endDate') ?? '');
    const dateRangeValidation = validateTripDateRange(startDate, endDate);
    const locationValidationKey = getTripLocationValidationKey(form);

    if (!dateRangeValidation.valid) {
      setMessage(message, t(dateRangeValidation.errorKey ?? 'trip.form.dateRangeError'), 'danger');
      return;
    }

    if (locationValidationKey) {
      setMessage(message, t(locationValidationKey), 'danger');
      return;
    }

    setButtonBusy(button, true, t('trip.form.save'), t('common.saving'));
    try {
      const tripLocation = getTripLocationInputFromForm(form);
      await updateTrip(tripId, {
        name: String(data.get('name') ?? ''),
        location: tripLocation.location,
        locationLat: tripLocation.locationLat,
        locationLng: tripLocation.locationLng,
        startDate,
        endDate,
        status: String(data.get('status') ?? 'idea') as TripRecord['status'],
        accommodation: getAccommodationInputFromForm(form),
        parentTripId: currentTrip?.parentTripId,
      });
      window.location.href = getAppUrl(locale, 'trip', { trip: tripId });
      return;
    } catch (error) {
      setMessage(message, error instanceof Error ? error.message : t('trip.form.error'), 'danger');
    } finally {
      setButtonBusy(button, false, t('trip.form.save'), t('common.saving'));
    }
  });

  deleteButton?.addEventListener('click', async () => {
    if (!window.confirm(t('tripEdit.deleteConfirm'))) {
      return;
    }

    setButtonBusy(deleteButton, true, t('tripEdit.deleteAction'), t('tripEdit.deleteBusy'));

    try {
      await deleteTrip(tripId);
      window.location.href = getAppUrl(locale, 'dashboard');
      return;
    } catch (error) {
      setMessage(message, error instanceof Error ? error.message : t('tripEdit.deleteError'), 'danger');
    } finally {
      setButtonBusy(deleteButton, false, t('tripEdit.deleteAction'), t('tripEdit.deleteBusy'));
    }
  });
}
