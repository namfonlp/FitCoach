import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AssignmentCard, ExerciseList, MetricGrid } from '@/components/domain';
import { MembershipBanner } from '@/components/membership';
import {
  Badge,
  Body,
  Button,
  Caption,
  Card,
  Divider,
  EmptyState,
  H2,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import {
  isOverdue,
  latestMetricOf,
  openAssignmentsOf,
  profileOf,
  programOf,
  workoutsOf,
} from '@/data/selectors';
import { useContentText, useLang, useT } from '@/i18n';
import { formatDate, formatDateLong, todayISO, weekdayOf, weekdaysLong } from '@/lib/date';
import { SummarySettings, baselineMetric } from '@/components/summary-settings';
import { useApp } from '@/state/app-context';
import { useBodyTarget, useSummaryPrefs } from '@/state/use-summary-prefs';
import { colors, font, spacing } from '@/theme';

export default function AthleteHomeScreen() {
  const { db, session } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const text = useContentText();

  const memberId = session?.id ?? '';
  const profile = profileOf(db, memberId);
  const program = programOf(db, memberId);
  const open = useMemo(() => openAssignmentsOf(db, memberId), [db, memberId]);
  const latest = latestMetricOf(db, memberId);
  const workouts = workoutsOf(db, memberId).slice(0, 3);

  const today = todayISO();
  const todaySession = program?.days.find((d) => d.weekday === weekdayOf(today));
  const overdue = open.filter(isOverdue);
  const dueToday = open.filter((a) => a.dueDate === today);
  const upcoming = open.filter((a) => !isOverdue(a) && a.dueDate !== today);

  const metrics = useMemo(
    () =>
      db.metrics.filter((m) => m.memberId === memberId).sort((a, b) => (a.date < b.date ? -1 : 1)),
    [db, memberId],
  );

  const { selectedMetrics, compareBaseline, setMetrics, setBaseline } =
    useSummaryPrefs(memberId);
  const baseline = baselineMetric(metrics, compareBaseline);
  const { targetContext } = useBodyTarget(memberId);
  const [editingSummary, setEditingSummary] = useState(false);

  return (
    <Screen>
      <View style={{ gap: spacing.xs }}>
        <Caption>{formatDateLong(today, lang)}</Caption>
        <H2>{t('home.greeting', { name: session?.nickname ?? '' })}</H2>
        {profile ? (
          <Body dim>{t('home.goalLine', { goal: text(profile.goalKey, profile.goal) })}</Body>
        ) : null}
      </View>

      <MembershipBanner profile={profile} />

      {overdue.length > 0 ? (
        <Card style={{ borderColor: colors.red }}>
          <Row gap={spacing.sm}>
            <Badge label={t('home.overdueBadge', { n: overdue.length })} color={colors.red} filled />
            <Body style={{ flex: 1 }} dim>
              {t('home.overdueText')}
            </Body>
          </Row>
        </Card>
      ) : null}

      <SectionHeader title={t('home.todayProgram')} />
      {todaySession ? (
        <Card tone="accent">
          <Row justify="space-between">
            <Body style={font.h3}>{weekdaysLong(lang)[todaySession.weekday]}</Body>
            <Badge
              label={text(todaySession.focusKey, todaySession.focus)}
              color={colors.accent}
              filled
            />
          </Row>
          <Divider />
          <ExerciseList exercises={todaySession.exercises} bodyWeightKg={latest?.weightKg} />
        </Card>
      ) : (
        <Card tone="alt">
          <Body dim>{t('home.restDay')}</Body>
          <Caption>
            {program
              ? t('home.programMeta', {
                  name: text(program.nameKey, program.name, { name: session?.nickname ?? '' }),
                  days: program.days.length,
                })
              : t('home.noProgram')}
          </Caption>
        </Card>
      )}

      <SectionHeader title={t('home.homeworkSection', { n: open.length })} />
      {open.length === 0 ? (
        <EmptyState title={t('home.noHomework')} hint={t('home.noHomeworkHint')} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {[...overdue, ...dueToday, ...upcoming].map((a) => (
            <AssignmentCard
              key={a.id}
              assignment={a}
              onPress={() => router.push({ pathname: '/homework/[id]', params: { id: a.id } })}
            />
          ))}
        </View>
      )}

      <SectionHeader
        title={t('home.latestMetrics')}
        action={
          latest ? (
            <Button
              label={editingSummary ? t('summary.done') : t('summary.customise')}
              size="sm"
              variant="ghost"
              onPress={() => setEditingSummary((v) => !v)}
            />
          ) : undefined
        }
      />
      {latest ? (
        <>
          <Caption>
            {t('home.recordedOn', { date: formatDate(latest.date, lang) })}
            {baseline && baseline !== latest
              ? ` · ${t('summary.comparedTo', { date: formatDate(baseline.date, lang) })}`
              : ''}
          </Caption>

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

          {/* Same grid the progress and coach screens use, so the readings,
              the comparison date and the target figures all agree. */}
          <MetricGrid
            metrics={metrics}
            heightCm={profile?.heightCm}
            only={selectedMetrics}
            baseline={baseline}
            targetContext={targetContext}
            onSelect={() => router.push('/progress')}
          />
        </>
      ) : (
        <EmptyState title={t('home.noMetrics')} hint={t('home.noMetricsHint')} />
      )}

      <SectionHeader title={t('home.recentWorkouts')} />
      {workouts.length === 0 ? (
        <EmptyState title={t('home.noWorkouts')} />
      ) : (
        <Card style={{ gap: spacing.sm }}>
          {workouts.map((w, i) => (
            <View key={w.id} style={{ gap: spacing.sm }}>
              {i > 0 ? <Divider /> : null}
              <Row justify="space-between">
                <View style={{ gap: 2 }}>
                  <Body>{text(w.typeKey, w.type)}</Body>
                  <Caption>{formatDate(w.date, lang)}</Caption>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Body dim style={font.label}>
                    {w.durationMin} {t('common.minutes')}
                  </Body>
                  {w.calories ? (
                    <Caption>
                      {w.calories} {t('common.kcal')}
                    </Caption>
                  ) : null}
                </View>
              </Row>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
