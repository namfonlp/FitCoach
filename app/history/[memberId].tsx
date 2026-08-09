import { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { formatDelta } from '@/components/domain';
import { StatusChip } from '@/components/metric-views';
import {
  Body,
  Button,
  Caption,
  Card,
  Chip,
  EmptyState,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { metricContextOf, metricsOf, userById } from '@/data/selectors';
import { useContentText, useLang, useT } from '@/i18n';
import { formatDate } from '@/lib/date';
import { formatMetric, metricStatus, metricValue } from '@/lib/metrics';
import { useApp } from '@/state/app-context';
import { colors, font, radius, spacing } from '@/theme';

type Filter = 'all' | 'withPhoto';

export default function HistoryScreen() {
  const { memberId } = useLocalSearchParams<{ memberId: string }>();
  const { db } = useApp();
  const router = useRouter();

  const id = String(memberId);
  const member = userById(db, id);
  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const [filter, setFilter] = useState<Filter>('all');

  // Newest first — the list reads like a logbook.
  const all = useMemo(() => metricsOf(db, id).slice().reverse(), [db, id]);
  const visible = filter === 'withPhoto' ? all.filter((m) => m.photoUri) : all;
  const photoCount = all.filter((m) => m.photoUri).length;

  if (!member) {
    return (
      <Screen>
        <EmptyState title={t('history.notFoundMember')} />
      </Screen>
    );
  }

  return (
    <Screen title={t('history.title', { name: text(member.nicknameKey, member.nickname) })} onBack={router.back}>
      <Button
        label={t('history.compareButton')}
        onPress={() =>
          router.push({ pathname: '/compare/[memberId]', params: { memberId: id } })
        }
        variant="outline"
      />

      <Row gap={spacing.sm}>
        <Chip
          label={t('history.filterAll', { n: all.length })}
          selected={filter === 'all'}
          onPress={() => setFilter('all')}
        />
        <Chip
          label={t('history.filterPhoto', { n: photoCount })}
          selected={filter === 'withPhoto'}
          onPress={() => setFilter('withPhoto')}
        />
      </Row>

      <SectionHeader title={t('history.list', { n: visible.length })} />

      {visible.length === 0 ? (
        <EmptyState
          title={filter === 'withPhoto' ? t('history.emptyPhoto') : t('history.emptyAll')}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {visible.map((metric) => {
            // Compare against the next-older entry in the full list, not the
            // filtered one, so the delta is always against the real previous.
            const positionInAll = all.findIndex((m) => m.id === metric.id);
            const older = all[positionInAll + 1];
            const delta = older ? metric.weightKg - older.weightKg : null;
            const context = metricContextOf(db, id, metric);

            return (
              <Card
                key={metric.id}
                onPress={() =>
                  router.push({ pathname: '/weigh-in/[id]', params: { id: metric.id } })
                }
              >
                <Row gap={spacing.md} align="flex-start">
                  {metric.photoUri ? (
                    <Image
                      source={{ uri: metric.photoUri }}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: radius.sm,
                        backgroundColor: colors.surfaceAlt,
                      }}
                    />
                  ) : null}

                  <View style={{ flex: 1, gap: 3 }}>
                    <Body style={font.h3}>
                      {formatDate(metric.date, lang)}
                      {metric.time ? ` · ${metric.time}` : ''}
                    </Body>
                    <Caption>
                      {t('history.summaryLine', {
                        fat: formatMetric(metric.bodyFatPct ?? null, 'bodyFatPct'),
                        muscle: formatMetric(
                          metric.skeletalMusclePct ?? null,
                          'skeletalMusclePct',
                        ),
                        bmi: formatMetric(metricValue(metric, 'bmi', context.heightCm), 'bmi'),
                      })}
                    </Caption>
                    {metric.note ? <Caption>{metric.note}</Caption> : null}
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 3 }}>
                    <Body style={font.h3}>{metric.weightKg.toFixed(1)}</Body>
                    <Caption>{t('common.kg')}</Caption>
                    {delta !== null ? (
                      <Caption style={{ color: delta <= 0 ? colors.green : colors.orange }}>
                        {formatDelta(delta, 1)}
                      </Caption>
                    ) : null}
                    <StatusChip status={metricStatus('weightKg', metric.weightKg, context)} />
                  </View>
                </Row>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
