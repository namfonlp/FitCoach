import { useMemo } from 'react';
import { Alert, Image, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { formatDelta } from '@/components/domain';
import { MetricDetailList, StatusChip } from '@/components/metric-views';
import { PhotoPicker } from '@/components/photo-picker';
import {
  Body,
  Button,
  Caption,
  Card,
  Divider,
  EmptyState,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { api } from '@/data/api';
import { metricContextOf, metricsOf, userById } from '@/data/selectors';
import { useContentText, useLang, useT } from '@/i18n';
import { daysBetween, formatDateLong, todayISO } from '@/lib/date';
import { bmiCategory, metricStatus, metricValue } from '@/lib/metrics';
import { useApp } from '@/state/app-context';
import { colors, font, radius, spacing } from '@/theme';

export default function WeighInDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, session, apply } = useApp();
  const router = useRouter();

  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const metric = db.metrics.find((m) => m.id === String(id));

  const siblings = useMemo(
    () => (metric ? metricsOf(db, metric.memberId) : []),
    [db, metric],
  );

  if (!metric) {
    return (
      <Screen>
        <EmptyState title={t('weighIn.notFound')} />
      </Screen>
    );
  }

  const index = siblings.findIndex((m) => m.id === metric.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const member = userById(db, metric.memberId);
  const context = metricContextOf(db, metric.memberId, metric);
  const isOwner = session?.id === metric.memberId;
  const canEdit = isOwner || session?.role === 'coach';

  const weightDelta = previous ? metric.weightKg - previous.weightKg : null;

  // Lightest weigh-in within 30 days of this one, like the scale app shows.
  const best30 = siblings
    .filter((m) => {
      const gap = daysBetween(m.date, metric.date);
      return gap >= 0 && gap <= 30;
    })
    .reduce<number | null>((lo, m) => (lo === null ? m.weightKg : Math.min(lo, m.weightKg)), null);

  const bmi = metricValue(metric, 'bmi', context.heightCm);

  const confirmDelete = () => {
    Alert.alert(t('weighIn.deleteTitle'), t('weighIn.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await apply(api.deleteMetric(metric.id));
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen
      title={
        session?.role === 'coach'
          ? t('weighIn.titleForMember', { name: text(member?.nicknameKey, member?.nickname ?? '') })
          : t('weighIn.title')
      }
      onBack={router.back}
    >
      <Card>
        <Row justify="space-between" align="flex-start">
          <View style={{ gap: 2 }}>
            <Row gap={spacing.sm} align="baseline">
              <Body style={{ fontSize: 34, fontWeight: '800', color: colors.text }}>
                {metric.weightKg.toFixed(1)}
              </Body>
              <Caption>{t('common.kg')}</Caption>
            </Row>
            <Caption>
              {formatDateLong(metric.date, lang)}
              {metric.time ? ` · ${metric.time}` : ''}
            </Caption>
          </View>
          <StatusChip status={metricStatus('weightKg', metric.weightKg, context)} />
        </Row>

        <Divider />

        <Row justify="space-between">
          <Caption>{t('weighIn.vsPrevious')}</Caption>
          {weightDelta === null ? (
            <Caption>{t('weighIn.firstTime')}</Caption>
          ) : (
            <Body
              style={{
                ...font.label,
                color: weightDelta <= 0 ? colors.green : colors.orange,
              }}
            >
              {formatDelta(weightDelta, 1)} {t('common.kg')}
            </Body>
          )}
        </Row>
        <Row justify="space-between">
          <Caption>{t('weighIn.best30')}</Caption>
          <Body style={font.label}>
              {best30 === null ? '—' : `${best30.toFixed(1)} ${t('common.kg')}`}
            </Body>
        </Row>
        {bmi !== null ? (
          <Row justify="space-between">
            <Caption>{t('weighIn.bmiLabel')}</Caption>
            <Body style={{ ...font.label, color: bmiCategory(bmi).color }}>
              {t(bmiCategory(bmi).labelKey)}
            </Body>
          </Row>
        ) : null}
      </Card>

      {metric.note ? (
        <Card tone="alt">
          <Caption>{t('weighIn.note')}</Caption>
          <Body>{metric.note}</Body>
        </Card>
      ) : null}

      <SectionHeader title={t('weighIn.photoSection')} />
      {isOwner ? (
        <PhotoPicker
          uri={metric.photoUri}
          label=""
          onChange={(uri) => apply(api.updateMetric(metric.id, { photoUri: uri }))}
        />
      ) : metric.photoUri ? (
        <Image
          source={{ uri: metric.photoUri }}
          style={{
            width: '100%',
            height: 260,
            borderRadius: radius.md,
            backgroundColor: colors.surfaceAlt,
          }}
          resizeMode="contain"
        />
      ) : (
        <EmptyState title={t('weighIn.noPhotoFromMember')} />
      )}

      <SectionHeader title={t('weighIn.allValues')} />
      <Caption>{t('weighIn.deltaHint')}</Caption>
      <MetricDetailList metric={metric} context={context} previous={previous} />

      <Caption>{t('weighIn.disclaimer')}</Caption>

      {canEdit ? (
        <Button label={t('weighIn.deleteButton')} variant="danger" onPress={confirmDelete} />
      ) : null}
    </Screen>
  );
}
