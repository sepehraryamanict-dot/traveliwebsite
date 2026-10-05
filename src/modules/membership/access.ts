export function subscriptionGrantsAccess(subscription: { status: string; expiresAt: Date | null; graceUntil: Date | null }, now: Date) {
  if (subscription.status === 'ACTIVE') return !subscription.expiresAt || subscription.expiresAt.getTime() > now.getTime();
  if (subscription.status === 'PAST_DUE') return !!subscription.graceUntil && subscription.graceUntil.getTime() > now.getTime();
  return false;
}
