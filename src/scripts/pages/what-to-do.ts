import type { User } from 'firebase/auth';
import type { Locale } from '../../config/site';
import {
  defaultTodayDataState,
  defaultTodayLocationState,
  isLocationImprecise,
  type TodayDataState,
  type TodayLocationState,
} from '../../lib/app/global-today';
import type { PlanRecord, TripRecord } from '../../lib/app/models';
import { getFirebasePublicConfig } from '../../lib/firebase/config';
import { subscribeTripPlans } from '../../lib/firebase/plans';
import { observeSession } from '../../lib/firebase/session';
import { createSubscriptionScope } from '../../lib/firebase/subscription-scope';
import { subscribeUserTrips } from '../../lib/firebase/trips';
import { ensureFirebaseReady, redirectHome } from './shared';
import { renderWhatToDoPage, renderWhatToDoTripsError } from './what-to-do-render';

function logTripsPermissionError(user: User | null) {
  const config = getFirebasePublicConfig();

  console.error('subscribeUserTrips.whatToDo.debug', {
    projectId: config.projectId,
    authDomain: config.authDomain,
    uid: user?.uid ?? null,
    email: user?.email ?? null,
  });
}

export function mountWhatToDoPage({ locale }: { locale: Locale }) {
  const locationButton = document.querySelector<HTMLButtonElement>(
    '[data-what-to-do-location-action]'
  );
  const subscriptions = createSubscriptionScope();
  const planSubscriptions = createSubscriptionScope();
  let trips: TripRecord[] = [];
  let plansByTrip: Record<string, PlanRecord[]> = {};
  let locationState: TodayLocationState = { ...defaultTodayLocationState };
  let dataState: TodayDataState = { ...defaultTodayDataState };

  if (!ensureFirebaseReady(locale)) {
    return;
  }

  const sync = () => {
    renderWhatToDoPage(locale, trips, plansByTrip, locationState, dataState);
  };

  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      locationState = { status: 'unsupported', location: null };
      sync();
      return;
    }

    locationState = { status: 'locating', location: locationState.location };
    sync();

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
        };

        locationState = {
          status: isLocationImprecise(position.coords.accuracy) ? 'imprecise' : 'ready',
          location,
        };
        sync();
      },
      (error) => {
        locationState = {
          status:
            error.code === error.PERMISSION_DENIED
              ? 'denied'
              : error.code === error.TIMEOUT
                ? 'timeout'
                : 'unavailable',
          location: null,
        };
        sync();
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 }
    );
  };

  locationButton?.addEventListener('click', requestLocation);

  const resetState = () => {
    trips = [];
    plansByTrip = {};
    dataState = { ...defaultTodayDataState, tripsLoaded: true };
    planSubscriptions.clear();
  };

  const clearSubscriptions = () => {
    subscriptions.clear();
    planSubscriptions.clear();
  };

  window.addEventListener('pagehide', clearSubscriptions, { once: true });

  observeSession((user) => {
    clearSubscriptions();
    resetState();

    if (!user) {
      redirectHome(locale);
      return;
    }

    dataState = { ...defaultTodayDataState };
    sync();

    subscriptions.add(
      subscribeUserTrips(
        user.uid,
        (items) => {
          trips = items;
          plansByTrip = {};
          planSubscriptions.clear();
          dataState = {
            tripsLoaded: true,
            loadingTripIds: items.map((trip) => trip.id),
          };
          sync();

          items.forEach((trip) => {
            planSubscriptions.add(
              subscribeTripPlans(trip.id, (plans) => {
                plansByTrip[trip.id] = plans;
                dataState = {
                  tripsLoaded: true,
                  loadingTripIds: dataState.loadingTripIds.filter((itemId) => itemId !== trip.id),
                };
                sync();
              })
            );
          });
        },
        () => {
          logTripsPermissionError(user);
          resetState();
          sync();
          renderWhatToDoTripsError(locale);
        }
      )
    );
  });
}
