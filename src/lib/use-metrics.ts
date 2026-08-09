import { useMemo } from 'react';

import { useT } from '@/i18n';
import { localizeAll, type LocalizedMetric } from '@/lib/metrics';
import type { MetricKey } from '@/types';

/**
 * The hook half of `metrics.ts`. Kept separate because `metrics.ts` is also
 * used by the seed data and the Node smoke test, which cannot pull in React.
 */

/** All seventeen readings, worded for the active language. */
export function useMetrics(): LocalizedMetric[] {
  const t = useT();
  return useMemo(() => localizeAll(t), [t]);
}

export function useMetricByKey(): Record<MetricKey, LocalizedMetric> {
  const metrics = useMetrics();
  return useMemo(
    () =>
      metrics.reduce(
        (acc, m) => ({ ...acc, [m.key]: m }),
        {} as Record<MetricKey, LocalizedMetric>,
      ),
    [metrics],
  );
}
