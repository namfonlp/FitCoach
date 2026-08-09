import { useMemo, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { MetricPicker, STATUS_COLOR } from '@/components/metric-views';
import {
  Badge,
  Body,
  Button,
  Caption,
  Card,
  Chip,
  Divider,
  EmptyState,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { metricContextOf, metricsOf, userById } from '@/data/selectors';
import { useContentText, useLang, useT } from '@/i18n';
import { daysBetween, formatDate } from '@/lib/date';
import {
  HEADLINE_METRICS,
  STATUS_LABEL_KEY,
  formatMetric,
  metricStatus,
  metricValue,
} from '@/lib/metrics';
import { useMetrics } from '@/lib/use-metrics';
import { useApp } from '@/state/app-context';
import { colors, font, radius, spacing } from '@/theme';
import type { BodyMetric, MetricKey } from '@/types';

export default function CompareScreen() {
  const { memberId } = useLocalSearchParams<{ memberId: string }>();
  const { db } = useApp();
  const router = useRouter();

  const id = String(memberId);
  const member = userById(db, id);
  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const allDefs = useMetrics();
  const records = useMemo(() => metricsOf(db, id), [db, id]);

  const [leftId, setLeftId] = useState(() => records[0]?.id ?? '');
  const [rightId, setRightId] = useState(() => records[records.length - 1]?.id ?? '');
  const [selected, setSelected] = useState<MetricKey[]>(HEADLINE_METRICS);

  if (!member) {
    return (
      <Screen>
        <EmptyState title={t('history.notFoundMember')} />
      </Screen>
    );
  }

  if (records.length < 2) {
    return (
      <Screen title={t('compare.plainTitle')} onBack={router.back}>
        <EmptyState
          title={t('compare.needTwo')}
          hint={t('compare.needTwoHint')}
        />
      </Screen>
    );
  }

  const left = records.find((r) => r.id === leftId) ?? records[0];
  const right = records.find((r) => r.id === rightId) ?? records[records.length - 1];
  const gapDays = Math.abs(daysBetween(left.date, right.date));

  const toggle = (key: MetricKey) =>
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const rows = allDefs.filter((d) => selected.includes(d.key));

  return (
    <Screen title={t('compare.title', { name: text(member.nicknameKey, member.nickname) })} onBack={router.back}>
      <SectionHeader title={t('compare.selectFirst')} />
      <DateStrip records={records} activeId={left.id} onSelect={setLeftId} />

      <SectionHeader title={t('compare.selectSecond')} />
      <DateStrip records={records} activeId={right.id} onSelect={setRightId} />

      <Card tone="accent">
        <Row justify="space-between">
          <View style={{ gap: 2 }}>
            <Caption>{t('compare.rangeLabel')}</Caption>
            <Body style={font.h3}>
              {formatDate(left.date, lang)} → {formatDate(right.date, lang)}
            </Body>
          </View>
          <Badge label={t('compare.gapDays', { n: gapDays })} color={colors.accent} />
        </Row>
      </Card>

      {left.photoUri || right.photoUri ? (
        <>
          <SectionHeader title={t('compare.photos')} />
          <Row gap={spacing.sm} align="flex-start">
            <ComparePhoto label={formatDate(left.date, lang)} uri={left.photoUri} />
            <ComparePhoto label={formatDate(right.date, lang)} uri={right.photoUri} />
          </Row>
        </>
      ) : null}

      <SectionHeader
        title={t('compare.topics', { n: selected.length })}
        action={
          <Button
            label={
              selected.length === allDefs.length
                ? t('compare.clearAll')
                : t('compare.selectAll')
            }
            size="sm"
            variant="ghost"
            onPress={() =>
              setSelected(
                selected.length === allDefs.length ? [] : allDefs.map((d) => d.key),
              )
            }
          />
        }
      />
      <Card>
        <MetricPicker selected={selected} onToggle={toggle} />
      </Card>

      {rows.length === 0 ? (
        <EmptyState title={t('compare.noTopics')} hint={t('compare.noTopicsHint')} />
      ) : (
        <Card style={{ gap: spacing.md }}>
          <Row justify="space-between">
            <Caption>{t('compare.colItem')}</Caption>
            <Row gap={spacing.md}>
              <Caption style={{ width: 54, textAlign: 'right' }}>
                {formatDate(left.date, lang)}
              </Caption>
              <Caption style={{ width: 54, textAlign: 'right' }}>
                {formatDate(right.date, lang)}
              </Caption>
              <Caption style={{ width: 52, textAlign: 'right' }}>{t('compare.colDiff')}</Caption>
            </Row>
          </Row>
          <Divider />

          {rows.map((def) => {
            const leftContext = metricContextOf(db, id, left);
            const rightContext = metricContextOf(db, id, right);
            const a = metricValue(left, def.key, leftContext.heightCm);
            const b = metricValue(right, def.key, rightContext.heightCm);
            const delta = a !== null && b !== null ? b - a : null;
            const improved =
              delta === null ? false : def.betterWhen === 'lower' ? delta <= 0 : delta >= 0;
            const status = metricStatus(def.key, b, rightContext);

            return (
              <View key={def.key} style={{ gap: 4 }}>
                <Row justify="space-between">
                  <Row gap={spacing.sm} style={{ flex: 1 }}>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: def.color,
                      }}
                    />
                    <Body dim numberOfLines={1} style={{ flex: 1 }}>
                      {def.short}
                    </Body>
                  </Row>
                  <Row gap={spacing.md}>
                    <Body dim style={{ width: 54, textAlign: 'right' }}>
                      {formatMetric(a, def.key)}
                    </Body>
                    <Body style={{ width: 54, textAlign: 'right' }}>
                      {formatMetric(b, def.key)}
                    </Body>
                    <Body
                      style={{
                        width: 52,
                        textAlign: 'right',
                        color:
                          delta === null
                            ? colors.textFaint
                            : improved
                              ? colors.green
                              : colors.red,
                      }}
                    >
                      {delta === null
                        ? '—'
                        : `${delta > 0 ? '+' : delta < 0 ? '−' : '±'}${Math.abs(delta).toFixed(def.decimals)}`}
                    </Body>
                  </Row>
                </Row>
                {status !== 'unknown' ? (
                  <Caption style={{ color: STATUS_COLOR[status] }}>
                    {t('compare.secondStatus', {
                      status: t(STATUS_LABEL_KEY[status]),
                      hint: def.hint,
                    })}
                  </Caption>
                ) : null}
              </View>
            );
          })}
        </Card>
      )}

      <Button
        label={t('compare.viewSecond')}
        variant="outline"
        onPress={() => router.push({ pathname: '/weigh-in/[id]', params: { id: right.id } })}
      />
    </Screen>
  );
}

/** Horizontally scrolling row of every weigh-in date. */
function DateStrip({
  records,
  activeId,
  onSelect,
}: {
  records: BodyMetric[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const lang = useLang();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}
    >
      {records
        .slice()
        .reverse()
        .map((r) => (
          <Chip
            key={r.id}
            label={`${formatDate(r.date, lang)} · ${r.weightKg.toFixed(1)}`}
            selected={r.id === activeId}
            onPress={() => onSelect(r.id)}
          />
        ))}
    </ScrollView>
  );
}

function ComparePhoto({ label, uri }: { label: string; uri?: string }) {
  const t = useT();
  return (
    <View style={{ flex: 1, gap: spacing.xs }}>
      <Caption>{label}</Caption>
      {uri ? (
        <Image
          source={{ uri }}
          style={{
            width: '100%',
            height: 220,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceAlt,
          }}
          resizeMode="contain"
        />
      ) : (
        <View
          style={{
            height: 220,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Caption>{t('compare.noPhoto')}</Caption>
        </View>
      )}
    </View>
  );
}
