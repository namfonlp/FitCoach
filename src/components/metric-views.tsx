import { View } from 'react-native';

import {
  Badge,
  Body,
  Caption,
  Card,
  Chip,
  Divider,
  Row,
  SectionHeader,
} from '@/components/ui';
import { useT } from '@/i18n';
import {
  GROUP_LABEL_KEY,
  STATUS_LABEL_KEY,
  formatMetric,
  metricStatus,
  metricValue,
  type MetricContext,
  type MetricGroup,
  type MetricStatus,
} from '@/lib/metrics';
import { useMetricByKey, useMetrics } from '@/lib/use-metrics';
import { colors, font, spacing } from '@/theme';
import type { BodyMetric, MetricKey } from '@/types';

const GROUP_ORDER: MetricGroup[] = ['core', 'muscle', 'water', 'other'];

const STATUS_COLOR: Record<MetricStatus, string> = {
  low: colors.blue,
  healthy: colors.green,
  perfect: colors.accent,
  high: colors.orange,
  veryHigh: colors.red,
  unknown: colors.textFaint,
};

export function StatusChip({ status }: { status: MetricStatus }) {
  const t = useT();
  if (status === 'unknown') return null;
  return <Badge label={t(STATUS_LABEL_KEY[status])} color={STATUS_COLOR[status]} />;
}

export { STATUS_COLOR };

/** One reading: name on the left, value and status on the right. */
export function MetricRow({
  metricKey,
  value,
  status,
  compareValue,
}: {
  metricKey: MetricKey;
  value: number | null;
  status: MetricStatus;
  /** When given, the difference against it is shown under the value. */
  compareValue?: number | null;
}) {
  const def = useMetricByKey()[metricKey];
  const delta =
    value !== null && compareValue !== null && compareValue !== undefined
      ? value - compareValue
      : null;
  const improved =
    delta === null ? false : def.betterWhen === 'lower' ? delta <= 0 : delta >= 0;

  return (
    <Row justify="space-between" gap={spacing.sm} align="flex-start">
      <Row gap={spacing.sm} style={{ flex: 1 }} align="flex-start">
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: def.color,
            marginTop: 7,
          }}
        />
        <View style={{ flex: 1, gap: 1 }}>
          <Body numberOfLines={2}>{def.label}</Body>
          {def.unit ? <Caption>{def.unit}</Caption> : null}
        </View>
      </Row>

      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        <Body style={{ ...font.h3, color: colors.text }}>{formatMetric(value, metricKey)}</Body>
        {delta !== null ? (
          <Caption style={{ color: improved ? colors.green : colors.red }}>
            {delta > 0 ? '+' : delta < 0 ? '−' : '±'}
            {Math.abs(delta).toFixed(def.decimals)}
          </Caption>
        ) : null}
        <StatusChip status={status} />
      </View>
    </Row>
  );
}

/**
 * The full readout for one weigh-in, grouped the way the scale app groups it.
 * Pass `previous` to show how each figure moved since the weigh-in before.
 */
export function MetricDetailList({
  metric,
  context,
  previous,
  only,
}: {
  metric: BodyMetric;
  context: MetricContext;
  previous?: BodyMetric;
  /** Limit to these readings; omit to show all seventeen. */
  only?: MetricKey[];
}) {
  const t = useT();
  const defs = useMetrics();

  const groups = GROUP_ORDER.map((group) => ({
    group,
    defs: defs.filter((d) => d.group === group && (!only || only.includes(d.key))),
  })).filter((g) => g.defs.length > 0);

  return (
    <View style={{ gap: spacing.lg }}>
      {groups.map(({ group, defs: groupDefs }) => (
        <View key={group} style={{ gap: spacing.md }}>
          <SectionHeader title={t(GROUP_LABEL_KEY[group])} />
          <Card style={{ gap: spacing.md }}>
            {groupDefs.map((def, i) => {
              const value = metricValue(metric, def.key, context.heightCm);
              return (
                <View key={def.key} style={{ gap: spacing.md }}>
                  {i > 0 ? <Divider /> : null}
                  <MetricRow
                    metricKey={def.key}
                    value={value}
                    status={metricStatus(def.key, value, {
                      ...context,
                      weightKg: metric.weightKg,
                    })}
                    compareValue={
                      previous ? metricValue(previous, def.key, context.heightCm) : undefined
                    }
                  />
                </View>
              );
            })}
          </Card>
        </View>
      ))}
    </View>
  );
}

/** Chip grid for choosing which readings a comparison should cover. */
export function MetricPicker({
  selected,
  onToggle,
}: {
  selected: MetricKey[];
  onToggle: (key: MetricKey) => void;
}) {
  const t = useT();
  const defs = useMetrics();

  return (
    <View style={{ gap: spacing.md }}>
      {GROUP_ORDER.map((group) => (
        <View key={group} style={{ gap: spacing.sm }}>
          <Caption>{t(GROUP_LABEL_KEY[group])}</Caption>
          <Row gap={spacing.sm} wrap>
            {defs
              .filter((d) => d.group === group)
              .map((def) => (
                <Chip
                  key={def.key}
                  label={def.short}
                  color={def.color}
                  selected={selected.includes(def.key)}
                  onPress={() => onToggle(def.key)}
                />
              ))}
          </Row>
        </View>
      ))}
    </View>
  );
}
