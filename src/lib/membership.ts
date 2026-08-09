import type { TranslationKey } from '@/i18n/th';
import { daysBetween, todayISO } from '@/lib/date';
import { colors } from '@/theme';
import type { MemberProfile } from '@/types';

/**
 * What to show about someone's membership. `inactive` is the coach's own
 * switch; the other three are worked out from the end date, so a membership
 * that lapses reports itself without anyone having to remember to flip it.
 */
export type MembershipState = 'active' | 'expiring' | 'expired' | 'inactive';

/** How close to the end date counts as "expiring soon". */
export const EXPIRING_SOON_DAYS = 14;

export const MEMBERSHIP_LABEL_KEY: Record<MembershipState, TranslationKey> = {
  active: 'membership.active',
  expiring: 'membership.expiring',
  expired: 'membership.expired',
  inactive: 'membership.inactive',
};

export const MEMBERSHIP_COLOR: Record<MembershipState, string> = {
  active: colors.green,
  expiring: colors.yellow,
  expired: colors.red,
  inactive: colors.textDim,
};

/** Days left on the membership; negative once past, null when open-ended. */
export function daysLeft(profile?: MemberProfile, from = todayISO()): number | null {
  if (!profile?.expiresAt) return null;
  return daysBetween(from, profile.expiresAt);
}

export function membershipState(
  profile?: MemberProfile,
  from = todayISO(),
): MembershipState {
  if (profile?.status === 'inactive') return 'inactive';

  const left = daysLeft(profile, from);
  if (left === null) return 'active';
  if (left < 0) return 'expired';
  if (left <= EXPIRING_SOON_DAYS) return 'expiring';
  return 'active';
}

/** True when the membership needs the coach's attention. */
export function needsRenewal(profile?: MemberProfile): boolean {
  const state = membershipState(profile);
  return state === 'expiring' || state === 'expired';
}

/**
 * Whether the membership is currently usable. A lapsed date counts as inactive
 * even when the coach has not switched the member off by hand.
 */
export function isActiveMember(profile?: MemberProfile): boolean {
  const state = membershipState(profile);
  return state === 'active' || state === 'expiring';
}

/** Whole days the membership has been running, for the "member since" line. */
export function membershipDays(profile?: MemberProfile, from = todayISO()): number | null {
  if (!profile) return null;
  return Math.max(0, -daysBetween(from, profile.joinedAt));
}
