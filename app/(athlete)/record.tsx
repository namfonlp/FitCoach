import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { DatePicker, PAST_PRESETS } from '@/components/date-picker';
import { formatDelta } from '@/components/domain';
import { StatusChip } from '@/components/metric-views';
import { PhotoPicker } from '@/components/photo-picker';
import {
  Body,
  Button,
  Caption,
  Card,
  Chip,
  Divider,
  EmptyState,
  Field,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Stepper,
} from '@/components/ui';
import { api } from '@/data/api';
import {
  latestMetricOf,
  metricContextOf,
  metricsOf,
  profileOf,
  workoutsOf,
} from '@/data/selectors';
import { useContentText, useLang, useT, type TranslationKey } from '@/i18n';
import { formatDate, todayISO } from '@/lib/date';
import { WORKOUT_TYPE_KEYS } from '@/lib/exercise-library';
import {
  GROUP_LABEL_KEY,
  METRICS,
  deriveMetric,
  formatMetric,
  metricStatus,
  metricValue,
  type MetricGroup,
} from '@/lib/metrics';
import { useMetrics } from '@/lib/use-metrics';
import { useApp } from '@/state/app-context';
import { colors, font, radius, spacing } from '@/theme';
import type { BodyMetric, MetricKey } from '@/types';

type Tab = 'body' | 'workout';

const GROUP_ORDER: MetricGroup[] = ['core', 'muscle', 'water', 'other'];
const INTENSITY_KEYS: TranslationKey[] = [
  'intensity.1',
  'intensity.2',
  'intensity.3',
  'intensity.4',
  'intensity.5',
];

/** Parses a decimal that may have been typed with a comma; blank means unset. */
function num(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const parsed = Number(value.replace(',', '.').trim());
  return Number.isFinite(parsed) ? parsed : undefined;
}

export default function RecordScreen() {
  const { session } = useApp();
  const t = useT();
  const memberId = session?.id ?? '';
  const [tab, setTab] = useState<Tab>('body');

  return (
    <Screen>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'body', label: t('record.tabBody') },
          { value: 'workout', label: t('record.tabWorkout') },
        ]}
      />
      {tab === 'body' ? (
        <BodyMetricForm memberId={memberId} />
      ) : (
        <WorkoutForm memberId={memberId} />
      )}
    </Screen>
  );
}

type Draft = Partial<Record<MetricKey, string>>;

function BodyMetricForm({ memberId }: { memberId: string }) {
  const { db, apply } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const defs = useMetrics();

  const profile = profileOf(db, memberId);
  const previous = latestMetricOf(db, memberId);
  const history = useMemo(() => metricsOf(db, memberId).slice().reverse(), [db, memberId]);

  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Seed the form from the last weigh-in so only the changed figures get typed.
  const [draft, setDraft] = useState<Draft>(() => {
    const seed: Draft = {};
    if (previous) {
      METRICS.forEach((def) => {
        if (def.autoFilled) return;
        const v = metricValue(previous, def.key, profile?.heightCm);
        if (v !== null) seed[def.key] = v.toFixed(def.decimals);
      });
    }
    return seed;
  });

  const set = (key: MetricKey, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const weightKg = num(draft.weightKg);

  /** What the record would look like if saved right now. */
  const preview = useMemo(() => {
    if (weightKg === undefined) return null;
    const base: BodyMetric = { id: 'preview', memberId, date, weightKg };
    METRICS.forEach((def) => {
      if (def.key === 'weightKg') return;
      const v = num(draft[def.key]);
      if (v !== undefined) (base as Record<string, unknown>)[def.key] = v;
    });
    return deriveMetric(base, metricContextOf(db, memberId, base));
  }, [draft, weightKg, memberId, date, db]);

  const context = metricContextOf(db, memberId, preview ?? undefined);

  const save = async () => {
    if (weightKg === undefined) {
      Alert.alert(t('record.errNoWeight'), t('record.errNoWeightBody'));
      return;
    }
    if (!preview) return;

    setSaving(true);
    const { id: _ignored, ...rest } = preview;
    await apply(
      api.addMetric({
        ...rest,
        memberId,
        date,
        time: time.trim() || undefined,
        photoUri,
        note: note.trim() || undefined,
      }),
    );
    setSaving(false);
    setNote('');
    setTime('');
    setPhotoUri(undefined);
    Alert.alert(
      t('record.savedTitle'),
      t('record.savedBody', { date: formatDate(date, lang) }),
    );
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <DatePicker
        label={t('record.weighDate')}
        value={date}
        onChange={setDate}
        presets={PAST_PRESETS}
      />

      <PhotoPicker uri={photoUri} onChange={setPhotoUri} />

      <SectionHeader title={t('record.scaleValues')} />
      <Caption>{t('record.fillHint')}</Caption>

      {GROUP_ORDER.map((group) => (
        <View key={group} style={{ gap: spacing.md }}>
          <Caption>{t(GROUP_LABEL_KEY[group])}</Caption>
          <Card style={{ gap: spacing.lg }}>
            {defs
              .filter((d) => d.group === group)
              .map((def) => {
                const typed = draft[def.key] ?? '';
                const computed = preview
                  ? metricValue(preview, def.key, profile?.heightCm)
                  : null;
                const shown = num(typed) ?? computed;

                return (
                  <Field
                    key={def.key}
                    label={def.label}
                    value={typed}
                    onChangeText={(v) => set(def.key, v)}
                    keyboardType="decimal-pad"
                    suffix={def.unit || undefined}
                    placeholder={
                      def.autoFilled && computed !== null
                        ? t('record.autoPlaceholder', {
                            value: formatMetric(computed, def.key),
                          })
                        : t('record.optionalPlaceholder')
                    }
                    accessory={<StatusChip status={metricStatus(def.key, shown, context)} />}
                  />
                );
              })}
          </Card>
        </View>
      ))}

      <Card style={{ gap: spacing.lg }}>
        <Field
          label={t('record.timeLabel')}
          value={time}
          onChangeText={setTime}
          placeholder={t('record.timePlaceholder')}
          hint={t('record.timeHint')}
        />
        <Field
          label={t('record.noteLabel')}
          value={note}
          onChangeText={setNote}
          placeholder={t('record.notePlaceholder')}
          multiline
        />
      </Card>

      <Button label={t('record.saveBody')} onPress={save} loading={saving} />

      <SectionHeader
        title={t('record.history', { n: history.length })}
        action={
          <Button
            label={t('record.viewAll')}
            size="sm"
            variant="ghost"
            onPress={() =>
              router.push({ pathname: '/history/[memberId]', params: { memberId } })
            }
          />
        }
      />
      {history.length === 0 ? (
        <EmptyState title={t('record.noHistory')} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {history.slice(0, 5).map((m, i) => (
            <HistoryRow
              key={m.id}
              metric={m}
              older={history[i + 1]}
              onPress={() => router.push({ pathname: '/weigh-in/[id]', params: { id: m.id } })}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function HistoryRow({
  metric,
  older,
  onPress,
}: {
  metric: BodyMetric;
  older?: BodyMetric;
  onPress: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const delta = older ? metric.weightKg - older.weightKg : null;

  return (
    <Card onPress={onPress} tone="alt">
      <Row gap={spacing.md}>
        {metric.photoUri ? (
          <Image
            source={{ uri: metric.photoUri }}
            style={{
              width: 46,
              height: 46,
              borderRadius: radius.sm,
              backgroundColor: colors.surface,
            }}
          />
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Body>
            {formatDate(metric.date, lang)}
            {metric.time ? ` · ${metric.time}` : ''}
          </Body>
          <Caption>
            {t('record.summaryLine', {
              fat: formatMetric(metric.bodyFatPct ?? null, 'bodyFatPct'),
              muscle: formatMetric(metric.skeletalMusclePct ?? null, 'skeletalMusclePct'),
            })}
          </Caption>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Body style={font.label}>
            {metric.weightKg.toFixed(1)} {t('common.kg')}
          </Body>
          {delta !== null ? (
            <Caption style={{ color: delta <= 0 ? colors.green : colors.orange }}>
              {formatDelta(delta, 1)}
            </Caption>
          ) : null}
        </View>
      </Row>
    </Card>
  );
}

function WorkoutForm({ memberId }: { memberId: string }) {
  const { db, apply } = useApp();
  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const history = workoutsOf(db, memberId);

  const [date, setDate] = useState(todayISO());
  const [typeKey, setTypeKey] = useState<TranslationKey>(WORKOUT_TYPE_KEYS[0]);
  const [duration, setDuration] = useState(45);
  const [intensity, setIntensity] = useState(3);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Rough MET-style estimate; the member can ignore it if their watch disagrees.
  const estimatedCalories = Math.round(duration * (5 + intensity * 1.6));

  const save = async () => {
    setSaving(true);
    await apply(
      api.addWorkout({
        memberId,
        date,
        typeKey,
        type: t(typeKey),
        durationMin: duration,
        intensity,
        calories: estimatedCalories,
        note: note.trim() || undefined,
      }),
    );
    setSaving(false);
    setNote('');
    Alert.alert(
      t('record.savedTitle'),
      t('record.workoutSavedBody', { type: t(typeKey), n: duration }),
    );
  };

  const confirmDelete = (id: string) => {
    Alert.alert(t('record.deleteTitle'), t('record.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => apply(api.deleteWorkout(id)),
      },
    ]);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <DatePicker
        label={t('record.workoutDate')}
        value={date}
        onChange={setDate}
        presets={PAST_PRESETS}
      />

      <Card style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.sm }}>
          <Body dim style={font.label}>
            {t('record.workoutType')}
          </Body>
          <Row gap={spacing.sm} wrap>
            {WORKOUT_TYPE_KEYS.map((key) => (
              <Chip
                key={key}
                label={t(key)}
                selected={typeKey === key}
                onPress={() => setTypeKey(key)}
              />
            ))}
          </Row>
        </View>

        <Stepper
          label={t('record.duration')}
          value={duration}
          onChange={setDuration}
          min={5}
          max={240}
          step={5}
          suffix={t('common.minutes')}
        />

        <View style={{ gap: spacing.sm }}>
          <Body dim style={font.label}>
            {t('record.intensity')}
          </Body>
          <Row gap={spacing.sm} wrap>
            {INTENSITY_KEYS.map((key, i) => (
              <Chip
                key={key}
                label={t(key)}
                selected={intensity === i + 1}
                onPress={() => setIntensity(i + 1)}
              />
            ))}
          </Row>
        </View>

        <Row justify="space-between">
          <Caption>{t('record.estCalories')}</Caption>
          <Body style={{ ...font.label, color: colors.accent }}>
            {estimatedCalories} {t('common.kcal')}
          </Body>
        </Row>

        <Field
          label={t('record.noteLabel')}
          value={note}
          onChangeText={setNote}
          placeholder={t('record.workoutNotePlaceholder')}
          multiline
        />
      </Card>

      <Button label={t('record.saveWorkout')} onPress={save} loading={saving} />

      <SectionHeader title={t('record.workoutHistory', { n: history.length })} />
      {history.length === 0 ? (
        <EmptyState title={t('record.noWorkoutHistory')} />
      ) : (
        <Card style={{ gap: spacing.sm }}>
          {history.slice(0, 12).map((w, i) => (
            <View key={w.id} style={{ gap: spacing.sm }}>
              {i > 0 ? <Divider /> : null}
              <Row justify="space-between">
                <View style={{ gap: 2, flex: 1 }}>
                  <Body>{text(w.typeKey, w.type)}</Body>
                  <Caption>
                    {formatDate(w.date, lang)} · {t(INTENSITY_KEYS[w.intensity - 1])}
                  </Caption>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Body style={font.label}>
                    {w.durationMin} {t('common.minutes')}
                  </Body>
                  {w.calories ? (
                    <Caption>
                      {w.calories} {t('common.kcal')}
                    </Caption>
                  ) : null}
                </View>
                <Pressable onPress={() => confirmDelete(w.id)} hitSlop={8}>
                  <Body style={{ ...font.caption, color: colors.textFaint }}>
                    {t('common.delete')}
                  </Body>
                </Pressable>
              </Row>
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}
