import { getTodayItems, type TodayPlanItem, type TodayUserLocation } from './global-today';
import type { PlanRecord, TripRecord } from './models';

export const nearbyPlanLimit = 5;

export function getNearestOpenPlans(
  trips: TripRecord[],
  plansByTrip: Record<string, PlanRecord[]>,
  location: TodayUserLocation | null
): TodayPlanItem[] {
  if (!location) {
    return [];
  }

  return getTodayItems(trips, plansByTrip, location)
    .items.filter((item) => typeof item.distanceKm === 'number')
    .slice(0, nearbyPlanLimit);
}
