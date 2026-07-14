import type { PlanRecord, PlanStatus } from './models';

const tripPlanStatusPriority: Record<PlanStatus, number> = {
  pending: 0,
  proposed: 1,
  visited: 2,
  discarded: 2,
};

export function orderTripPlansByStatus(plans: PlanRecord[]) {
  return [...plans].sort(
    (left, right) => tripPlanStatusPriority[left.status] - tripPlanStatusPriority[right.status],
  );
}
