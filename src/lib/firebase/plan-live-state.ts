import type { PlanRecord } from '../app/models';
import {
  clearCachedTripPlans,
  getCachedTripPlans,
  setCachedTripPlans,
} from './shared-data-cache';

type PlanSubscriber = (plans: PlanRecord[]) => void;

const tripPlanSubscribers = new Map<string, Set<PlanSubscriber>>();

function sortPlans(plans: PlanRecord[]) {
  return [...plans].sort((left, right) =>
    `${left.date ?? '9999-99-99'}${left.time ?? '99:99'}`.localeCompare(
      `${right.date ?? '9999-99-99'}${right.time ?? '99:99'}`,
    ),
  );
}

export function subscribeToPublishedTripPlans(tripId: string, callback: PlanSubscriber) {
  const subscribers = tripPlanSubscribers.get(tripId) ?? new Set();

  subscribers.add(callback);
  tripPlanSubscribers.set(tripId, subscribers);

  return () => {
    subscribers.delete(callback);

    if (subscribers.size === 0) {
      tripPlanSubscribers.delete(tripId);
    }
  };
}

export function publishTripPlans(tripId: string, plans: PlanRecord[]) {
  const sortedPlans = sortPlans(plans);

  setCachedTripPlans(tripId, sortedPlans);
  tripPlanSubscribers.get(tripId)?.forEach((callback) => callback(sortedPlans));

  return sortedPlans;
}

export function upsertCachedPlan(tripId: string, plan: PlanRecord) {
  const cachedPlans = getCachedTripPlans(tripId);

  if (!cachedPlans) {
    return null;
  }

  const nextPlans = cachedPlans.some((cachedPlan) => cachedPlan.id === plan.id)
    ? cachedPlans.map((cachedPlan) => (cachedPlan.id === plan.id ? plan : cachedPlan))
    : [...cachedPlans, plan];

  return publishTripPlans(tripId, nextPlans);
}

export function removeCachedPlan(tripId: string, planId: string) {
  const cachedPlans = getCachedTripPlans(tripId);

  if (!cachedPlans) {
    return null;
  }

  return publishTripPlans(
    tripId,
    cachedPlans.filter((plan) => plan.id !== planId),
  );
}

export function rollbackOptimisticPlans(
  tripId: string,
  previousPlans: PlanRecord[] | null,
  optimisticPlans: PlanRecord[] | null,
) {
  if (!optimisticPlans || getCachedTripPlans(tripId) !== optimisticPlans) {
    return;
  }

  if (previousPlans) {
    publishTripPlans(tripId, previousPlans);
    return;
  }

  clearCachedTripPlans(tripId);
}
