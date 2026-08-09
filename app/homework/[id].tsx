import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ExerciseList, StatusBadge } from '@/components/domain';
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
} from '@/components/ui';
import { api } from '@/data/api';
import { assignmentById, latestMetricOf, userById } from '@/data/selectors';
import { useContentText, useLang, useT, type TranslationKey } from '@/i18n';
import { formatDateLong, relativeDayLabel, todayISO } from '@/lib/date';
import { useApp } from '@/state/app-context';
import { colors, font, spacing } from '@/theme';

const DIFFICULTY_KEYS: TranslationKey[] = [
  'difficulty.1',
  'difficulty.2',
  'difficulty.3',
  'difficulty.4',
  'difficulty.5',
];

export default function HomeworkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, session, apply } = useApp();
  const router = useRouter();

  const t = useT();
  const lang = useLang();
  const text = useContentText();
  const assignment = assignmentById(db, String(id));
  const [feedback, setFeedback] = useState(assignment?.memberFeedback ?? '');
  const [difficulty, setDifficulty] = useState(assignment?.difficulty ?? 3);
  const [busy, setBusy] = useState(false);

  if (!assignment) {
    return (
      <Screen>
        <EmptyState title={t('homework.notFound')} />
      </Screen>
    );
  }

  const member = userById(db, assignment.memberId);
  const isOwner = session?.id === assignment.memberId;
  const isCoach = session?.role === 'coach';

  const complete = async () => {
    setBusy(true);
    await apply(
      api.updateAssignment(assignment.id, {
        status: 'done',
        completedAt: todayISO(),
        memberFeedback: feedback.trim() || undefined,
        memberFeedbackKey: undefined,
        difficulty,
      }),
    );
    setBusy(false);
    router.back();
  };

  const reopen = async () => {
    setBusy(true);
    await apply(
      api.updateAssignment(assignment.id, {
        status: 'pending',
        completedAt: undefined,
      }),
    );
    setBusy(false);
  };

  const confirmDelete = () => {
    Alert.alert(t('homework.deleteTitle'), t('homework.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await apply(api.deleteAssignment(assignment.id));
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen
      title={t('homework.title')}
      onBack={router.back}
      footer={
        isOwner && assignment.status !== 'done' ? (
          <Button label={t('homework.markDone')} onPress={complete} loading={busy} />
        ) : undefined
      }
    >
      <Card>
        <Row justify="space-between" align="flex-start" gap={spacing.sm}>
          <View style={{ flex: 1, gap: 2 }}>
            {isCoach && member ? <Caption>{member.name}</Caption> : null}
            <Body style={font.h2}>{text(assignment.titleKey, assignment.title)}</Body>
          </View>
          <StatusBadge assignment={assignment} />
        </Row>
        <Divider />
        <Caption>{t('homework.due', { date: formatDateLong(assignment.dueDate, lang) })}</Caption>
        <Caption>{relativeDayLabel(assignment.dueDate, t)}</Caption>
        {assignment.completedAt ? (
          <Caption>
            {t('homework.completedOn', { date: formatDateLong(assignment.completedAt, lang) })}
          </Caption>
        ) : null}
      </Card>

      {assignment.note ? (
        <Card tone="accent">
          <Caption>{t('homework.coachAdvice')}</Caption>
          <Body>{text(assignment.noteKey, assignment.note)}</Body>
        </Card>
      ) : null}

      <SectionHeader title={t('homework.exercises', { n: assignment.exercises.length })} />
      <Card>
        <ExerciseList
          exercises={assignment.exercises}
          bodyWeightKg={latestMetricOf(db, assignment.memberId)?.weightKg}
        />
      </Card>

      {isOwner && assignment.status !== 'done' ? (
        <>
          <SectionHeader title={t('homework.afterDone')} />
          <Card style={{ gap: spacing.md }}>
            <Caption>{t('homework.howHard')}</Caption>
            <Row gap={spacing.sm} wrap>
              {DIFFICULTY_KEYS.map((key, i) => (
                <Chip
                  key={key}
                  label={t(key)}
                  selected={difficulty === i + 1}
                  onPress={() => setDifficulty(i + 1)}
                />
              ))}
            </Row>
            <Field
              label={t('homework.feedbackLabel')}
              value={feedback}
              onChangeText={setFeedback}
              placeholder={t('homework.feedbackPlaceholder')}
              multiline
            />
          </Card>
        </>
      ) : null}

      {assignment.status === 'done' && (assignment.memberFeedback || assignment.difficulty) ? (
        <>
          <SectionHeader title={t('homework.memberFeedback')} />
          <Card>
            {assignment.difficulty ? (
              <Row gap={spacing.sm}>
                <Caption>{t('homework.difficultyLabel')}</Caption>
                <Body style={{ ...font.label, color: colors.accent }}>
                  {t(DIFFICULTY_KEYS[assignment.difficulty - 1])}
                </Body>
              </Row>
            ) : null}
            {assignment.memberFeedback ? <Body dim>{text(assignment.memberFeedbackKey, assignment.memberFeedback)}</Body> : null}
          </Card>
        </>
      ) : null}

      {isCoach ? (
        <View style={{ gap: spacing.md }}>
          {assignment.status === 'done' ? (
            <Button
              label={t('homework.reopen')}
              variant="outline"
              onPress={reopen}
              loading={busy}
            />
          ) : null}
          <Button label={t('homework.deleteButton')} variant="danger" onPress={confirmDelete} />
        </View>
      ) : null}
    </Screen>
  );
}
