import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DatePicker, FUTURE_PRESETS } from '@/components/date-picker';
import { ExerciseEditor } from '@/components/exercise-editor';
import {
  Body,
  Button,
  Caption,
  Card,
  Chip,
  EmptyState,
  Field,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { api } from '@/data/api';
import { userById } from '@/data/selectors';
import { useT, type TranslationKey } from '@/i18n';
import { addDays, todayISO } from '@/lib/date';
import { HOMEWORK_TITLE_KEYS } from '@/lib/exercise-library';
import { useApp } from '@/state/app-context';
import { spacing } from '@/theme';
import type { ExerciseItem } from '@/types';

export default function AssignScreen() {
  const { memberId } = useLocalSearchParams<{ memberId: string }>();
  const { db, apply } = useApp();
  const router = useRouter();

  const id = String(memberId);
  const member = userById(db, id);

  const t = useT();
  const [titleKey, setTitleKey] = useState<TranslationKey | undefined>();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState(addDays(todayISO(), 1));
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [saving, setSaving] = useState(false);

  if (!member) {
    return (
      <Screen>
        <EmptyState title={t('history.notFoundMember')} />
      </Screen>
    );
  }

  const save = async () => {
    if (!title.trim()) {
      Alert.alert(t('assign.errNoTitle'), t('assign.errNoTitleBody'));
      return;
    }
    if (exercises.length === 0) {
      Alert.alert(t('assign.errNoExercises'), t('assign.errNoExercisesBody'));
      return;
    }

    setSaving(true);
    await apply(
      api.createAssignment({
        memberId: id,
        title: title.trim(),
        titleKey,
        note: note.trim() || undefined,
        assignedAt: todayISO(),
        dueDate,
        exercises,
        status: 'pending',
      }),
    );
    setSaving(false);
    router.back();
  };

  return (
    <Screen
      title={t('assign.title', { name: member.nickname })}
      onBack={router.back}
      footer={<Button label={t('assign.submit')} onPress={save} loading={saving} />}
    >
      <Card tone="accent">
        <Body>{t('assign.sendTo', { name: member.name })}</Body>
        <Caption>{t('assign.seeImmediately')}</Caption>
      </Card>

      <Field
        label={t('assign.titleLabel')}
        value={title}
        onChangeText={(v) => { setTitle(v); setTitleKey(undefined); }}
        placeholder={t('assign.titlePlaceholder')}
      />
      <Row gap={spacing.sm} wrap>
        {HOMEWORK_TITLE_KEYS.map((key) => (
          <Chip
            key={key}
            label={t(key)}
            selected={titleKey === key}
            onPress={() => { setTitleKey(key); setTitle(t(key)); }}
          />
        ))}
      </Row>

      <DatePicker
        label={t('assign.dueDate')}
        value={dueDate}
        onChange={setDueDate}
        presets={FUTURE_PRESETS}
      />

      <Field
        label={t('assign.noteLabel')}
        value={note}
        onChangeText={setNote}
        placeholder={t('assign.notePlaceholder')}
        multiline
      />

      <SectionHeader title={t('assign.exercises', { n: exercises.length })} />
      <View>
        <ExerciseEditor exercises={exercises} onChange={setExercises} />
      </View>
    </Screen>
  );
}
