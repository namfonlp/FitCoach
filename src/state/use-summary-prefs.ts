import { BASELINE_FIRST } from '@/components/summary-settings';
import { api } from '@/data/api';
import { profileOf } from '@/data/selectors';
import { age } from '@/lib/date';
import type { BodyLevel, TargetContext } from '@/lib/body-level';
import { DEFAULT_DASHBOARD_METRICS } from '@/lib/metrics';
import { useApp } from '@/state/app-context';
import type { MetricKey } from '@/types';

/**
 * The member's own choices for the summary grid — which readings show and what
 * the change is measured from. Stored on their profile so both their screens
 * and the coach's view of them agree.
 */
export function useSummaryPrefs(memberId: string) {
  const { db, apply } = useApp();
  const profile = profileOf(db, memberId);

  const selectedMetrics: MetricKey[] = profile?.dashboardMetrics?.length
    ? profile.dashboardMetrics
    : DEFAULT_DASHBOARD_METRICS;

  const compareBaseline = profile?.compareBaseline ?? BASELINE_FIRST;

  return {
    selectedMetrics,
    compareBaseline,
    setMetrics: (keys: MetricKey[]) =>
      apply(api.updateProfile(memberId, { dashboardMetrics: keys })),
    setBaseline: (value: string) =>
      apply(api.updateProfile(memberId, { compareBaseline: value })),
  };
}

/**
 * The build the member is aiming for, plus everything the target formulas need
 * about them. Defaults to "just right" until they pick something else.
 */
export function useBodyTarget(memberId: string) {
  const { db, apply } = useApp();
  const profile = profileOf(db, memberId);
  const level: BodyLevel = profile?.targetLevel ?? 'normal';

  const targetContext: TargetContext = {
    level,
    gender: profile?.gender,
    heightCm: profile?.heightCm,
    age: profile ? age(profile.birthDate) : undefined,
  };

  return {
    level,
    targetContext,
    setLevel: (next: BodyLevel) =>
      apply(api.updateProfile(memberId, { targetLevel: next })),
  };
}
