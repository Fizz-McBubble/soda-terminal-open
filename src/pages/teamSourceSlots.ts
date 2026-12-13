import { currentReviewedTeamSourceSlotGroups } from '../gameDataPacks/reviewedTeamSourceDirections'

// Account-independent source slots. The browser build evaluates this same
// projection once. The family rules and active team stay live in the worker.
export const reviewedTeamSourceSlots = currentReviewedTeamSourceSlotGroups()
