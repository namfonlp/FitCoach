import { ScrollView, View } from 'react-native';

import { MetricPicker } from '@/components/metric-views';
import { Body, Button, Caption, Card, Chip, Divider, Row } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { formatDate } from '@/lib/date';
import { DEFAULT_DASHBOARD_METRICS } from '@/lib/metrics';
import { spacing } from '@/theme';
import type { BodyMetric, MetricKey } from '@/types';

/** `'first'` tracks whichever weigh-in is oldest; anything else is a date. */
export const BASELINE_FIRST = 'first';

/** Resolves the stored preference to the record the deltas measure against. */
export function baselineMetric(
  metrics: BodyMetric[],
  compareBaseline?: string,
): BodyMetric | undefined {
  if (!compareBaseline || compareBaseline === BASELINE_FIRST) return metrics[0];
  return metrics.find((m) => m.date === compareBaseline) ?? metrics[0];
}

/**
 * Lets a member choose which readings appear on the summary cards and which
 * earlier weigh-in the change is measured from.
 */
export function SummarySettings({
  metrics,
  selectedMetrics,
  compareBaseline,
  onChangeMetrics,
  onChangeBaseline,
  onDone,
}: {
  metrics: BodyMetric[];
  selectedMetrics: MetricKey[];
  compareBaseline: string;
  onChangeMetrics: (keys: MetricKey[]) => void;
  onChangeBaseline: (value: string) => void;
  onDone: () => void;
}) {
  const t = useT();
  const lang = useLang();

  const toggle = (key: MetricKey) => {
    const next = selectedMetrics.includes(key)
      ? selectedMetrics.filter((k) => k !== key)
      : [...selectedMetrics, key];
    // An empty grid would just look broken; keep at least one tile.
    if (next.length === 0) return;
    onChangeMetrics(next);
  };

  // The latest reading cannot be compared against itself.
  const baselineChoices = metrics.slice(0, -1);

  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        <Body>{t('summary.pickMetrics')}</Body>
        <Caption>{t('summary.pickMetricsHint')}</Caption>
      </View>
      <MetricPicker selected={selectedMetrics} onToggle={toggle} />

      <Divider />

      <View style={{ gap: spacing.sm }}>
        <Body>{t('summary.compareWith')}</Body>
        <Caption>{t('summary.compareHint')}</Caption>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}
        >
          <Chip
            label={t('summary.compareFirst')}
            selected={compareBaseline === BASELINE_FIRST}
            onPress={() => onChangeBaseline(BASELINE_FIRST)}
          />
          {baselineChoices
            .slice()
            .reverse()
            .map((m) => (
              <Chip
                key={m.id}
                label={`${formatDate(m.date, lang)} · ${m.weightKg.toFixed(1)}`}
                selected={compareBaseline === m.date}
                onPress={() => onChangeBaseline(m.date)}
              />
            ))}
        </ScrollView>
      </View>

      <Row gap={spacing.sm}>
        <Button
          label={t('summary.reset')}
          size="sm"
          variant="outline"
          style={{ flex: 1 }}
          onPress={() => {
            onChangeMetrics(DEFAULT_DASHBOARD_METRICS);
            onChangeBaseline(BASELINE_FIRST);
          }}
        />
        <Button label={t('summary.done')} size="sm" style={{ flex: 1 }} onPress={onDone} />
      </Row>
    </Card>
  );
}
