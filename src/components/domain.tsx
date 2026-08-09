/**
 * Feature-level building blocks shared by the coach and member screens.
 */
import { View } from 'react-native';

import { Sparkline } from '@/components/chart';
import { MembershipBadge } from '@/components/membership';
import {
  Avatar,
  Badge,
  Body,
  Caption,
  Card,
  Divider,
  ProgressBar,
  Row,
  StatTile,
} from '@/components/ui';
import { isOverdue, type MemberSummary } from '@/data/selectors';
import { useContentText, useLang, useT, type Translate } from '@/i18n';
import { targetMetricValue, type TargetContext } from '@/lib/body-level';
import { exerciseCalories, exercisesCalories, exercisesMinutes } from '@/lib/calories';
import { formatDate, relativeDayLabel } from '@/lib/date';
import {
  DEFAULT_DASHBOARD_METRICS,
  METRICS,
  formatMetric,
  localizeMetric,
  metricValue,
} from '@/lib/metrics';
import { useMetrics } from '@/lib/use-metrics';
import { colors, font, spacing } from '@/theme';
import type { Assignment, BodyMetric, ExerciseItem, MetricKey } from '@/types';

export function StatusBadge({ assignment }: { assignment: Assignment }) {
  const t = useT();
  if (assignment.status === 'done') {
    return <Badge label={t('homework.statusDone')} color={colors.green} />;
  }
  if (assignment.status === 'missed') {
    return <Badge label={t('homework.statusMissed')} color={colors.red} />;
  }
  if (isOverdue(assignment)) {
    return <Badge label={t('homework.statusOverdue')} color={colors.orange} />;
  }
  return <Badge label={t('homework.statusPending')} color={colors.blue} />;
}

/**
 * One line per exercise: name on the left, the prescription on the right.
 * Passing `bodyWeightKg` turns on the energy estimate per exercise and a
 * total for the whole list.
 */
export function ExerciseList({
  exercises,
  bodyWeightKg,
}: {
  exercises: ExerciseItem[];
  bodyWeightKg?: number;
}) {
  const t = useT();
  const text = useContentText();

  if (exercises.length === 0) {
    return <Caption>{t('homework.noExercises')}</Caption>;
  }

  const total = exercisesCalories(exercises, bodyWeightKg);

  return (
    <View style={{ gap: spacing.sm }}>
      {exercises.map((ex, i) => {
        const kcal = exerciseCalories(ex, bodyWeightKg);
        return (
          <View key={ex.id} style={{ gap: spacing.xs }}>
            {i > 0 ? <Divider /> : null}
            <Row justify="space-between" gap={spacing.sm}>
              <View style={{ flex: 1, gap: 2 }}>
                <Body numberOfLines={2}>{text(ex.nameKey, ex.name)}</Body>
                {ex.note ? <Caption>{text(ex.noteKey, ex.note)}</Caption> : null}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Body dim style={font.label}>
                  {describeExercise(ex, t)}
                </Body>
                {kcal !== null ? (
                  <Caption style={{ color: colors.gold }}>
                    {t('exercise.kcal', { n: kcal })}
                  </Caption>
                ) : null}
              </View>
            </Row>
          </View>
        );
      })}

      {total !== null ? (
        <>
          <Divider />
          <Row justify="space-between">
            <Body style={font.label}>{t('exercise.dayTotal')}</Body>
            <Body style={{ ...font.label, color: colors.gold }}>
              {t('exercise.dayTotalValue', {
                kcal: total,
                minutes: exercisesMinutes(exercises),
              })}
            </Body>
          </Row>
        </>
      ) : null}
    </View>
  );
}

export function describeExercise(ex: ExerciseItem, t: Translate): string {
  const parts: string[] = [];
  if (ex.durationMin) parts.push(t('exercise.durationValue', { n: ex.durationMin }));
  else parts.push(`${ex.sets} × ${ex.reps}`);
  if (ex.weightKg) parts.push(`${ex.weightKg} ${t('common.kg')}`);
  return parts.join(' · ');
}

export function AssignmentCard({
  assignment,
  memberName,
  onPress,
}: {
  assignment: Assignment;
  /** Shown on the coach's cross-team lists. */
  memberName?: string;
  onPress?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const late = isOverdue(assignment);

  return (
    <Card onPress={onPress} tone={late ? 'alt' : 'surface'}>
      <Row justify="space-between" align="flex-start" gap={spacing.sm}>
        <View style={{ flex: 1, gap: 2 }}>
          {memberName ? <Caption>{memberName}</Caption> : null}
          <Body style={font.h3} numberOfLines={2}>
            {text(assignment.titleKey, assignment.title)}
          </Body>
        </View>
        <StatusBadge assignment={assignment} />
      </Row>

      <Row gap={spacing.sm} wrap>
        <Caption>
          {t('homework.dueLine', {
            date: formatDate(assignment.dueDate, lang),
            relative: relativeDayLabel(assignment.dueDate, t),
          })}
        </Caption>
      </Row>

      <Caption>
        {t('homework.exerciseCount', {
          n: assignment.exercises.length,
          names: assignment.exercises.map((e) => text(e.nameKey, e.name)).join(', '),
        })}
      </Caption>
    </Card>
  );
}

export function MemberRow({
  summary,
  onPress,
}: {
  summary: MemberSummary;
  onPress: () => void;
}) {
  const t = useT();
  const { user, latest, weightChange, compliance, overdueCount, daysSinceActivity } = summary;
  const weights = summary.metrics.map((m) => m.weightKg);

  return (
    <Card onPress={onPress}>
      <Row gap={spacing.md} align="center">
        <Avatar name={user.nickname} index={user.avatarIndex} photoUri={user.photoUri} />
        <View style={{ flex: 1, gap: 2 }}>
          <Row gap={spacing.sm}>
            <Body style={{ ...font.h3, flexShrink: 1 }} numberOfLines={1}>
              {user.nickname}
            </Body>
            <MembershipBadge profile={summary.profile} />
          </Row>
          <Caption>{user.name}</Caption>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Sparkline
            values={weights}
            color={weightChange?.improved ? colors.green : colors.orange}
          />
          <Caption>
            {latest ? `${latest.weightKg.toFixed(1)} ${t('common.kg')}` : t('team.notWeighed')}
          </Caption>
        </View>
      </Row>

      <Row gap={spacing.sm} wrap>
        {weightChange ? (
          <Badge
            label={t('team.weightBadge', { delta: formatDelta(weightChange.delta, 1) })}
            color={weightChange.improved ? colors.green : colors.orange}
          />
        ) : null}
        {summary.fatChange ? (
          <Badge
            label={t('team.fatBadge', { delta: formatDelta(summary.fatChange.delta, 1) })}
            color={summary.fatChange.improved ? colors.green : colors.orange}
          />
        ) : null}
        {overdueCount > 0 ? (
          <Badge label={t('team.overdueBadge', { n: overdueCount })} color={colors.red} />
        ) : null}
      </Row>

      <View style={{ gap: spacing.xs }}>
        <Row justify="space-between">
          <Caption>{t('team.compliance', { n: Math.round(compliance.rate * 100) })}</Caption>
          <Caption>
            {daysSinceActivity === null
              ? t('team.noActivity')
              : daysSinceActivity <= 0
                ? t('team.activityToday')
                : t('team.activityAgo', { n: daysSinceActivity })}
          </Caption>
        </Row>
        <ProgressBar
          value={compliance.rate}
          color={compliance.rate >= 0.8 ? colors.green : compliance.rate >= 0.5 ? colors.yellow : colors.red}
          height={6}
        />
      </View>
    </Card>
  );
}

export function formatDelta(delta: number, decimals = 1): string {
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '±';
  return `${sign}${Math.abs(delta).toFixed(decimals)}`;
}

/**
 * The "compare against where I started" grid — one tile per body measurement,
 * each showing today's value and the change since the first record.
 */
export function MetricGrid({
  metrics,
  heightCm,
  selected,
  onSelect,
  only = DEFAULT_DASHBOARD_METRICS,
  baseline,
  targetContext,
}: {
  metrics: BodyMetric[];
  heightCm?: number;
  selected?: MetricKey;
  onSelect?: (key: MetricKey) => void;
  /** Which readings get a tile; all seventeen would not fit on a phone. */
  only?: MetricKey[];
  /** What the latest reading is measured against; defaults to the first one. */
  baseline?: BodyMetric;
  /** Supply to print what each reading should be at the member's target. */
  targetContext?: TargetContext;
}) {
  const t = useT();
  const defs = useMetrics();
  const latest = metrics[metrics.length - 1];
  const first = baseline ?? metrics[0];

  return (
    <Row gap={spacing.sm} wrap align="stretch">
      {only
        .map((key) => defs.find((d) => d.key === key))
        .filter((d): d is NonNullable<typeof d> => Boolean(d))
        .map((def) => {
          const current = latest ? metricValue(latest, def.key, heightCm) : null;
          const start = first ? metricValue(first, def.key, heightCm) : null;
          const delta =
            current !== null && start !== null && first !== latest ? current - start : null;
          const improved =
            delta === null ? false : def.betterWhen === 'lower' ? delta <= 0 : delta >= 0;

          const goal = targetContext ? targetMetricValue(def.key, targetContext) : null;

          return (
            <View key={def.key} style={{ flexBasis: '31%', flexGrow: 1 }}>
              <StatTile
                label={def.short}
                value={formatMetric(current, def.key)}
                unit={def.unit}
                color={selected === def.key ? def.color : colors.text}
                delta={
                  delta === null
                    ? null
                    : { text: `${formatDelta(delta, def.decimals)} ${def.unit}`.trim(), improved }
                }
                target={
                  goal === null
                    ? null
                    : t('summary.target', {
                        value: `${formatMetric(goal, def.key)} ${def.unit}`.trim(),
                      })
                }
                onPress={onSelect ? () => onSelect(def.key) : undefined}
              />
            </View>
          );
        })}
    </Row>
  );
}

/** Side-by-side table: first recorded value vs. the latest one. */
export function ComparisonTable({
  metrics,
  heightCm,
  baseline,
}: {
  metrics: BodyMetric[];
  heightCm?: number;
  /** The "before" column; defaults to the very first reading. */
  baseline?: BodyMetric;
}) {
  const t = useT();
  const lang = useLang();
  const defs = useMetrics();

  const latest = metrics[metrics.length - 1];
  const first = baseline ?? metrics[0];

  if (metrics.length < 2 || !first || !latest || first === latest) {
    return <Caption>{t('compare.needTwo')}</Caption>;
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <Row justify="space-between">
        <Caption>{t('compare.colItem')}</Caption>
        <Row gap={spacing.lg}>
          <Caption>{formatDate(first.date, lang)}</Caption>
          <Caption>{formatDate(latest.date, lang)}</Caption>
          <Caption>{t('compare.colDiff')}</Caption>
        </Row>
      </Row>
      <Divider />
      {defs.map((def) => {
        const a = metricValue(first, def.key, heightCm);
        const b = metricValue(latest, def.key, heightCm);
        const delta = a !== null && b !== null ? b - a : null;
        const improved =
          delta === null ? false : def.betterWhen === 'lower' ? delta <= 0 : delta >= 0;

        return (
          <Row key={def.key} justify="space-between">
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
            <Row gap={spacing.lg}>
              <Body dim style={{ width: 46, textAlign: 'right' }}>
                {formatMetric(a, def.key)}
              </Body>
              <Body style={{ width: 46, textAlign: 'right' }}>{formatMetric(b, def.key)}</Body>
              <Body
                style={{
                  width: 58,
                  textAlign: 'right',
                  color: delta === null ? colors.textFaint : improved ? colors.green : colors.red,
                }}
              >
                {delta === null ? '—' : formatDelta(delta, def.decimals)}
              </Body>
            </Row>
          </Row>
        );
      })}
    </View>
  );
}

/** Non-hook variant for the rare caller that only has a `Translate`. */
export function metricShort(key: MetricKey, t: Translate): string {
  const def = METRICS.find((m) => m.key === key);
  return def ? localizeMetric(def, t).short : key;
}
