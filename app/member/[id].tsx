import { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BodyStatusCard } from '@/components/body-status';
import { LineChart } from '@/components/chart';
import { MembershipCard } from '@/components/membership';
import {
  AssignmentCard,
  ComparisonTable,
  ExerciseList,
  MetricGrid,
} from '@/components/domain';
import {
  Avatar,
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
  Segmented,
} from '@/components/ui';
import {
  BASELINE_FIRST,
  SummarySettings,
  baselineMetric,
} from '@/components/summary-settings';
import { api } from '@/data/api';
import {
  assignmentsOf,
  complianceOf,
  metricsOf,
  profileOf,
  programOf,
  userById,
  workoutsOf,
} from '@/data/selectors';
import { bodyLevelFromFatPct } from '@/lib/body-level';
import { age, formatDate, weekdaysLong } from '@/lib/date';
import { bmiCategory, metricValue } from '@/lib/metrics';
import { useMetricByKey, useMetrics } from '@/lib/use-metrics';
import { useContentText, useLang, useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { useBodyTarget, useSummaryPrefs } from '@/state/use-summary-prefs';
import { colors, font, spacing } from '@/theme';
import type { MetricKey } from '@/types';

type Tab = 'progress' | 'program' | 'homework';

export default function MemberDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, apply } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const defs = useMetrics();
  const byKey = useMetricByKey();
  const [tab, setTab] = useState<Tab>('progress');
  const [metricKey, setMetricKey] = useState<MetricKey>('weightKg');
  const [editingSummary, setEditingSummary] = useState(false);

  const memberId = String(id);
  const user = userById(db, memberId);
  const profile = profileOf(db, memberId);
  const metrics = useMemo(() => metricsOf(db, memberId), [db, memberId]);
  const assignments = useMemo(() => assignmentsOf(db, memberId), [db, memberId]);
  const program = programOf(db, memberId);
  const workouts = workoutsOf(db, memberId);
  const compliance = complianceOf(db, memberId);
  const { selectedMetrics, compareBaseline, setMetrics, setBaseline } =
    useSummaryPrefs(memberId);
  const baseline = baselineMetric(metrics, compareBaseline);
  const { level: targetLevel, targetContext, setLevel: setTargetLevel } = useBodyTarget(memberId);

  if (!user) {
    return (
      <Screen>
        <EmptyState title={t('member.notFound')} />
      </Screen>
    );
  }

  const confirmRemove = () => {
    Alert.alert(
      t('removeMember.title', { name: user.nickname }),
      t('removeMember.body'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('removeMember.confirm'),
          style: 'destructive',
          onPress: async () => {
            await apply(api.removeMember(memberId));
            router.back();
          },
        },
      ],
    );
  };

  const def = byKey[metricKey];
  const chartPoints = metrics
    .map((m) => ({
      label: formatDate(m.date, lang),
      value: metricValue(m, metricKey, profile?.heightCm),
    }))
    .filter((p): p is { label: string; value: number } => p.value !== null);

  const latest = metrics[metrics.length - 1];
  const bmi = latest && profile ? metricValue(latest, 'bmi', profile.heightCm) : null;

  return (
    <Screen title={t('member.title', { name: user.nickname })} onBack={router.back}>
      <Card>
        <Row gap={spacing.md}>
          <Avatar
            name={user.nickname}
            index={user.avatarIndex}
            size={56}
            photoUri={user.photoUri}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Body style={font.h3}>{user.name}</Body>
            <Caption>
              {profile
                ? t('member.profileLine', {
                    age: age(profile.birthDate),
                    height: profile.heightCm,
                    gender: t(profile.gender === 'male' ? 'profile.male' : 'profile.female'),
                  })
                : t('member.noProfile')}
            </Caption>
            {profile ? <Caption>{t('member.startedOn', { date: formatDate(profile.joinedAt, lang) })}</Caption> : null}
          </View>
        </Row>

        {profile ? (
          <>
            <Divider />
            <View style={{ gap: 2 }}>
              <Caption>{t('member.goal')}</Caption>
              <Body>{text(profile.goalKey, profile.goal)}</Body>
            </View>
            {profile.coachNote ? (
              <View style={{ gap: 2 }}>
                <Caption>{t('member.coachNote')}</Caption>
                <Body dim>{text(profile.coachNoteKey, profile.coachNote)}</Body>
              </View>
            ) : null}
            <Caption>{t('member.phone', { phone: profile.phone })}</Caption>
          </>
        ) : null}

        <Button
          label={t('editMember.button')}
          size="sm"
          variant="outline"
          onPress={() => router.push({ pathname: '/edit-member/[id]', params: { id: memberId } })}
        />
      </Card>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'progress', label: t('member.tabProgress') },
          { value: 'program', label: t('member.tabProgram') },
          { value: 'homework', label: t('member.tabHomework', { n: compliance.pending }) },
        ]}
      />

      {tab === 'progress' ? (
        <>
          <Row gap={spacing.sm}>
            <Button
              label={t('member.historyButton')}
              size="sm"
              variant="outline"
              style={{ flex: 1 }}
              onPress={() =>
                router.push({ pathname: '/history/[memberId]', params: { memberId } })
              }
            />
            <Button
              label={t('member.compareButton')}
              size="sm"
              style={{ flex: 1 }}
              onPress={() =>
                router.push({ pathname: '/compare/[memberId]', params: { memberId } })
              }
            />
          </Row>

          <SectionHeader title={t('membership.section')} />
          <MembershipCard profile={profile} />

          <SectionHeader title={t('level.section')} />
          <BodyStatusCard
            bmi={bmi}
            bodyFatPct={latest?.bodyFatPct}
            fatLevel={
              latest?.bodyFatPct !== undefined
                ? bodyLevelFromFatPct(latest.bodyFatPct, profile?.gender)
                : undefined
            }
            weightKg={latest?.weightKg}
            heightCm={profile?.heightCm}
            target={targetLevel}
            targetContext={targetContext}
            onChangeTarget={setTargetLevel}
          />

          <SectionHeader
            title={t('member.latestMetrics')}
            action={
              metrics.length > 0 ? (
                <Button
                  label={editingSummary ? t('summary.done') : t('summary.customise')}
                  size="sm"
                  variant="ghost"
                  onPress={() => setEditingSummary((v) => !v)}
                />
              ) : undefined
            }
          />
          {metrics.length === 0 ? (
            <EmptyState title={t('member.noMetrics')} />
          ) : (
            <>
              {editingSummary ? (
                <SummarySettings
                  metrics={metrics}
                  selectedMetrics={selectedMetrics}
                  compareBaseline={compareBaseline}
                  onChangeMetrics={setMetrics}
                  onChangeBaseline={setBaseline}
                  onDone={() => setEditingSummary(false)}
                />
              ) : null}

              <MetricGrid
                metrics={metrics}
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

              {bmi !== null ? (
                <Row gap={spacing.sm}>
                  <Caption>{t('member.bmiLabel')}</Caption>
                  <Badge label={t(bmiCategory(bmi).labelKey)} color={bmiCategory(bmi).color} />
                </Row>
              ) : null}

              <SectionHeader title={t('member.chartSection')} />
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
              <Card>
                <Body style={font.h3}>{def.label}</Body>
                <Caption>{def.hint}</Caption>
                <LineChart
                  points={chartPoints}
                  color={def.color}
                  decimals={def.decimals}
                  unit={def.unit}
                />
              </Card>

              <SectionHeader title={t('member.comparisonSection')} />
              <Card>
                <ComparisonTable metrics={metrics} heightCm={profile?.heightCm} baseline={baseline} />
              </Card>
            </>
          )}

          <SectionHeader title={t('member.discipline')} />
          <Card style={{ gap: spacing.md }}>
            <Row justify="space-between">
              <Body dim>{t('member.complianceLabel')}</Body>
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
            <Divider />
            <Caption>{t('member.totalWorkouts', { n: workouts.length })}</Caption>
          </Card>

          <Button
            label={t('removeMember.button')}
            variant="danger"
            onPress={confirmRemove}
          />
        </>
      ) : null}

      {tab === 'program' ? (
        <>
          <SectionHeader
            title={t('member.programSection')}
            action={
              <Button
                label={program ? t('common.edit') : t('common.create')}
                size="sm"
                variant="ghost"
                onPress={() =>
                  router.push({ pathname: '/program/[memberId]', params: { memberId } })
                }
              />
            }
          />
          {!program ? (
            <EmptyState title={t('member.noProgram')} hint={t('member.noProgramHint')} />
          ) : (
            <>
              <Card tone="accent">
                <Body style={font.h3}>
                  {text(program.nameKey, program.name, { name: user.nickname })}
                </Body>
                <Caption>
                  {t('member.programGoal', { goal: text(program.goalKey, program.goal) })}
                </Caption>
                <Caption>
                  {t('member.programMeta', {
                    date: formatDate(program.startDate, lang),
                    weeks: program.weeks,
                    days: program.days.length,
                  })}
                </Caption>
              </Card>

              {program.days.map((day, i) => (
                <Card key={`${day.weekday}-${i}`}>
                  <Row justify="space-between">
                    <Body style={font.h3}>{weekdaysLong(lang)[day.weekday]}</Body>
                    <Badge label={text(day.focusKey, day.focus)} color={colors.accent} />
                  </Row>
                  <Divider />
                  <ExerciseList exercises={day.exercises} bodyWeightKg={latest?.weightKg} />
                </Card>
              ))}

              {latest ? (
                <Caption>
                  {t('exercise.estimateNote', { kg: latest.weightKg.toFixed(1) })}
                </Caption>
              ) : null}
            </>
          )}
        </>
      ) : null}

      {tab === 'homework' ? (
        <>
          <SectionHeader
            title={t('member.homeworkSection', { n: assignments.length })}
            action={
              <Button
                label={t('member.assignNew')}
                size="sm"
                onPress={() =>
                  router.push({ pathname: '/assign/[memberId]', params: { memberId } })
                }
              />
            }
          />
          {assignments.length === 0 ? (
            <EmptyState title={t('member.noHomework')} />
          ) : (
            <View style={{ gap: spacing.md }}>
              {assignments.map((a) => (
                <AssignmentCard
                  key={a.id}
                  assignment={a}
                  onPress={() => router.push({ pathname: '/homework/[id]', params: { id: a.id } })}
                />
              ))}
            </View>
          )}
        </>
      ) : null}
    </Screen>
  );
}
