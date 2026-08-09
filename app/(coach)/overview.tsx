import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AssignmentCard, formatDelta } from '@/components/domain';
import {
  Avatar,
  Body,
  Caption,
  Card,
  Chip,
  EmptyState,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import {
  teamOpenAssignments,
  teamSummaries,
  type MemberSummary,
} from '@/data/selectors';
import { useContentText, useT } from '@/i18n';
import { daysBetween, todayISO } from '@/lib/date';
import {
  metricChange,
  type MetricChange,
} from '@/lib/metrics';
import { useMetricByKey, useMetrics } from '@/lib/use-metrics';
import { useApp } from '@/state/app-context';
import { colors, font, spacing } from '@/theme';
import type { MetricKey } from '@/types';

export default function OverviewScreen() {
  const { db } = useApp();
  const router = useRouter();
  const t = useT();
  const text = useContentText();
  const defs = useMetrics();
  const byKey = useMetricByKey();
  const [metricKey, setMetricKey] = useState<MetricKey>('bodyFatPct');

  const summaries = useMemo(() => teamSummaries(db), [db]);
  const def = byKey[metricKey];

  /** Every member's change in the selected metric, best improvement first. */
  const ranking = useMemo(() => {
    const rows: Array<{ summary: MemberSummary; change: MetricChange }> = [];
    summaries.forEach((summary) => {
      // A member needs at least two weigh-ins before a change means anything.
      if (summary.metrics.length < 2) return;
      const change = metricChange(summary.metrics, metricKey, summary.profile?.heightCm);
      if (change) rows.push({ summary, change });
    });

    return rows.sort((a, b) => {
      const aScore = def.betterWhen === 'lower' ? a.change.delta : -a.change.delta;
      const bScore = def.betterWhen === 'lower' ? b.change.delta : -b.change.delta;
      return aScore - bScore;
    });
  }, [summaries, metricKey, def]);

  const widest = Math.max(...ranking.map((r) => Math.abs(r.change.delta)), 0.001);

  const workoutsThisWeek = db.workouts.filter(
    (w) => daysBetween(todayISO(), w.date) > -7,
  ).length;
  const avgCompliance =
    summaries.length === 0
      ? 0
      : summaries.reduce((n, s) => n + s.compliance.rate, 0) / summaries.length;

  const openWork = teamOpenAssignments(db).slice(0, 6);

  return (
    <Screen>
      <Row gap={spacing.sm}>
        <Card tone="alt" style={{ flex: 1, gap: 2 }}>
          <Caption>{t('overview.workoutsThisWeek')}</Caption>
          <Body style={{ ...font.h2, color: colors.accent }}>{workoutsThisWeek}</Body>
        </Card>
        <Card tone="alt" style={{ flex: 1, gap: 2 }}>
          <Caption>{t('overview.avgCompliance')}</Caption>
          <Body
            style={{
              ...font.h2,
              color: avgCompliance >= 0.8 ? colors.green : colors.yellow,
            }}
          >
            {Math.round(avgCompliance * 100)}%
          </Body>
        </Card>
      </Row>

      <SectionHeader title={t('overview.compareChanges')} />
      <Caption>{def.hint}</Caption>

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

      {ranking.length === 0 ? (
        <EmptyState title={t('overview.notEnoughData')} />
      ) : (
        <Card style={{ gap: spacing.md }}>
          {ranking.map(({ summary, change }) => {
            const improved = change.improved;
            const width = `${Math.max(6, (Math.abs(change.delta) / widest) * 100)}%` as const;
            return (
              <View key={summary.user.id} style={{ gap: spacing.xs }}>
                <Row gap={spacing.sm}>
                  <Avatar
                    name={summary.user.nickname}
                    index={summary.user.avatarIndex}
                    size={28}
                    photoUri={summary.user.photoUri}
                  />
                  <Body style={{ flex: 1 }} numberOfLines={1}>
                    {summary.user.nickname}
                  </Body>
                  <Body
                    style={{
                      ...font.label,
                      color: improved ? colors.green : colors.red,
                    }}
                  >
                    {formatDelta(change.delta, def.decimals)} {def.unit}
                  </Body>
                  <Body dim style={{ ...font.caption, width: 52, textAlign: 'right' }}>
                    {change.latest.toFixed(def.decimals)}
                  </Body>
                </Row>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt }}>
                  <View
                    style={{
                      width,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: improved ? colors.green : colors.red,
                    }}
                  />
                </View>
              </View>
            );
          })}
          <Caption>{t('overview.rankingHint')}</Caption>
        </Card>
      )}

      <SectionHeader title={t('overview.openHomework')} />
      {openWork.length === 0 ? (
        <EmptyState title={t('overview.allDone')} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {openWork.map(({ assignment, user }) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              memberName={text(user.nicknameKey, user.nickname)}
              onPress={() => router.push({ pathname: '/homework/[id]', params: { id: assignment.id } })}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
