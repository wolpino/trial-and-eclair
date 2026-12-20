import type { User } from "../api/client";

const BLOCKED_SUBSCRIPTION = new Set<User["subscription_status"]>([
  "expired",
  "cancelled",
]);

export function hasDeveloperAccess(user: User): boolean {
  if (user.role !== "developer") {
    return false;
  }
  if (BLOCKED_SUBSCRIPTION.has(user.subscription_status)) {
    return false;
  }
  if (user.subscription_status === "trial" && user.trial_ends_at) {
    return new Date(user.trial_ends_at) > new Date();
  }
  return true;
}

export function canStartDeveloperTrial(user: User): boolean {
  if (hasDeveloperAccess(user)) {
    return false;
  }
  if (BLOCKED_SUBSCRIPTION.has(user.subscription_status)) {
    return false;
  }
  return user.trial_ends_at === null;
}

/**
 * Where signing in lands (decision 006): the kitchen on wide screens; on a
 * phone, developers get the kitchen and cooks the recipe box.
 */
export function defaultRouteForUser(user: User, phone: boolean): string {
  return phone && !hasDeveloperAccess(user) ? "/box" : "/kitchen";
}

/** Cards a guest can keep before the sign-up card (decision 002). */
export const GUEST_CARD_LIMIT = 5;

export function isGuest(user: User | null): boolean {
  return user?.is_guest === true;
}
