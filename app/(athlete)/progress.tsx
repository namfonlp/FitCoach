import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { LineChart, Sparkline } from '@/components/chart';
import { ComparisonTable, MetricGrid, formatDelta } from '@/components/domain';
import {
  Badge,
  Body,
  Button,
  Caption,
  Card,
  Chip,
  Divider,
  EmptyState,
  ProgressBar,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import {
  BASELINE_FIRST,
  SummarySettings,
  baselineMetric,
} from '@/components/summary-settings';
import { complianceOf, metricsOf, profileOf } from '@/data/selectors';
import { useLang, useT } from '@/i18n';
import { age, daysBetween, formatDate, todayISO } from '@/lib/date';
import {
  bmiCategory,
  metricChange,
  metricValue,
} from '@/lib/metrics';
import { useMetricByKey, useMetrics } from '@/lib/use-metrics';
import { useApp } from '@/state/app-context';
import { useBodyTarget, useSummaryPrefs } from '@/state/use-summary-prefs';
import { colors, font, spacing } from '@/theme';
import type { MetricKey } from '@/types';

type Range = '1m' | '3m' | 'all';

const RANGE_DAYS: Record<Range, number> = {
  '1m': 30,
  '3m': 90,
  all: Number.MAX_SAFE_INTEGER,
};

export default function ProgressScreen() {
  const { db, session } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const defs = useMetrics();
  const byKey = useMetricByKey();
  const memberId = session?.id ?? '';

  const [metricKey, setMetricKey] = useState<MetricKey>('weightKg');
  const [range, setRange] = useState<Range>('all');
  const [editing, setEditing] = useState(false);

  const profile = profileOf(db, memberId);
  const all = useMemo(() => metricsOf(db, memberId), [db, memberId]);
  const compliance = complianceOf(db, memberId);
  const { selectedMetrics, compareBaseline, setMetrics, setBaseline } =
    useSummaryPrefs(memberId);
  const baseline = baselineMetric(all, compareBaseline);
  const { targetContext } = useBodyTarget(memberId);

  // The chart keeps its own range picker; the comparison table follows the
  // baseline chosen under Choose readings.
  const windowDays = RANGE_DAYS[range];
  const metrics = useMemo(
    () => all.filter((m) => -daysBetween(todayISO(), m.date) <= windowDays),
    [all, windowDays],
  );

  const ranges: Array<{ value: Range; label: string }> = [
    { value: '1m', label: t('progress.range1m') },
    { value: '3m', label: t('progress.range3m') },
    { value: 'all', label: t('progress.rangeAll') },
  ];

  if (all.length === 0) {
    return (
      <Screen>
        <EmptyState title={t('progress.noData')} hint={t('progress.noDataHint')} />
      </Screen>
    );
  }

  const def = byKey[metricKey];
  const points = metrics
    .map((m) => ({
      label: formatDate(m.date, lang),
      value: metricValue(m, metricKey, profile?.heightCm),
    }))
    .filter((p): p is { label: string; value: number } => p.value !== null);

  const change = metricChange(metrics, metricKey, profile?.heightCm);
  const latest = all[all.length - 1];
  const bmi = profile ? metricValue(latest, 'bmi', profile.heightCm) : null;
  const realAge = profile ? age(profile.birthDate) : null;

  return (
    <Screen>
      <Caption>
        {t('progress.lastRecord', { date: formatDate(latest.date, lang), n: all.length })}
      </Caption>

      <Row gap={spacing.sm}>
        <Button
          label={t('progress.historyButton')}
          size="sm"
          variant="outline"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/history/[memberId]', params: { memberId } })}
        />
        <Button
          label={t('progress.compareButton')}
          size="sm"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/compare/[memberId]', params: { memberId } })}
        />
      </Row>

      <SectionHeader
        title={t('progress.summary')}
        action={
          <Button
            label={editing ? t('summary.done') : t('summary.customise')}
            size="sm"
            variant="ghost"
            onPress={() => setEditing((v) => !v)}
          />
        }
      />

      {editing ? (
        <SummarySettings
          metrics={all}
          selectedMetrics={selectedMetrics}
          compareBaseline={compareBaseline}
          onChangeMetrics={setMetrics}
          onChangeBaseline={setBaseline}
          onDone={() => setEditing(false)}
        />
      ) : null}

      <MetricGrid
        metrics={all}
        heightCm={profile?.heightCm}
        selected={metricKey}
        onSelect={setMetricKey}
        only={selectedMetrics}
        baseline={baseline}
        targetContext={targetContext}
      />
      {baseline && baseline !== latest ? (
        <Caption>
          {compareBaseline === BASELINE_FIRST
            ? t('summary.comparedToFirst', { date: formatDate(baseline.date, lang) })
            : t('summary.comparedTo', { date: formatDate(baseline.date, lang) })}
        </Caption>
      ) : null}

      <Row gap={spacing.sm} wrap>
        {bmi !== null ? (
          <Badge
            label={t('progress.bmiBadge', { label: t(bmiCategory(bmi).labelKey) })}
            color={bmiCategory(bmi).color}
          />
        ) : null}
        {realAge !== null && latest.bodyAge !== undefined ? (
          <Badge
            label={
              latest.bodyAge <= realAge
                ? t('progress.bodyAgeLower', { n: realAge - latest.bodyAge })
                : t('progress.bodyAgeHigher', { n: latest.bodyAge - realAge })
            }
            color={latest.bodyAge <= realAge ? colors.green : colors.orange}
          />
        ) : null}
      </Row>

      <SectionHeader title={t('progress.chart')} />
      <Row gap={spacing.sm} wrap>
        {defs.map((m) => (
          <Chip
            key={m.key}
            label={m.short}
            color={m.color}
            selected={metricKey === m.key}
            onPress={() => setMetricKey(m.key)}
          />
        ))}
      </Row>
      <Row gap={spacing.sm}>
        {ranges.map((r) => (
          <Chip
            key={r.value}
            label={r.label}
            selected={range === r.value}
            onPress={() => setRange(r.value)}
          />
        ))}
      </Row>

      <Card>
        <Row justify="space-between">
          <Body style={font.h3}>{def.label}</Body>
          {change ? (
            <Body
              style={{
                ...font.label,
                color: change.improved ? colors.green : colors.red,
              }}
            >
              {formatDelta(change.delta, def.decimals)} {def.unit}
            </Body>
          ) : null}
        </Row>
        <Caption>{def.hint}</Caption>
        {points.length === 0 ? (
          <EmptyState title={t('progress.noRangeData')} hint={t('progress.noRangeDataHint')} />
        ) : (
          <LineChart
            points={points}
            color={def.color}
            decimals={def.decimals}
            unit={def.unit}
          />
        )}
      </Card>

      <SectionHeader title={t('progress.allAtOnce')} />
      <Card style={{ gap: spacing.md }}>
        {/* Every row covers the same span, so the dates are stated once. */}
        <Row justify="space-between" gap={spacing.sm}>
          <Caption style={{ flex: 1 }}>
            {t('progress.allAtOncePeriod', {
              from: formatDate(all[0].date, lang),
              to: formatDate(latest.date, lang),
              n: all.length,
            })}
          </Caption>
          <Row gap={spacing.md}>
            <Caption style={{ width: 62, textAlign: 'right' }}>
              {t('progress.colLatest')}
            </Caption>
            <Caption style={{ width: 52, textAlign: 'right' }}>{t('compare.colDiff')}</Caption>
          </Row>
        </Row>
        <Divider />

        {defs.map((m) => {
          const values = all
            .map((entry) => metricValue(entry, m.key, profile?.heightCm))
            .filter((v): v is number => v !== null);
          const c = metricChange(all, m.key, profile?.heightCm);
          return (
            <Row key={m.key} justify="space-between" gap={spacing.md}>
              <Row gap={spacing.sm} style={{ flex: 1 }}>
                <View
                  style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }}
                />
                <Body dim numberOfLines={1}>
                  {m.short}
                </Body>
              </Row>
              <Sparkline values={values} color={m.color} />
              <Body style={{ ...font.label, width: 62, textAlign: 'right' }}>
                {values.length > 0 ? values[values.length - 1].toFixed(m.decimals) : '—'}
              </Body>
              <Body
                style={{
                  ...font.caption,
                  width: 52,
                  textAlign: 'right',
                  color: !c ? colors.textFaint : c.improved ? colors.green : colors.red,
                }}
              >
                {c ? formatDelta(c.delta, m.decimals) : '—'}
              </Body>
            </Row>
          );
        })}
      </Card>

      <SectionHeader title={t('progress.compareStart')} />
      <Card>
        <ComparisonTable metrics={all} heightCm={profile?.heightCm} baseline={baseline} />
      </Card>

      <SectionHeader title={t('progress.discipline')} />
      <Card style={{ gap: spacing.md }}>
        <Row justify="space-between">
          <Body dim>{t('progress.complianceLabel')}</Body>
          <Body style={font.h3}>{Math.round(compliance.rate * 100)}%</Body>
        </Row>
        <ProgressBar
          value={compliance.rate}
          color={compliance.rate >= 0.8 ? colors.green : colors.yellow}
        />
        <Row gap={spacing.sm} wrap>
          <Badge label={t('member.badgeDone', { n: compliance.done })} color={colors.green} />
          <Badge label={t('member.badgeMissed', { n: compliance.missed })} color={colors.red} />
          <Badge label={t('member.badgePending', { n: compliance.pending })} color={colors.blue} />
        </Row>
      </Card>
    </Screen>
  );
}
