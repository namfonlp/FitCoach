import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DatePicker, PAST_PRESETS } from '@/components/date-picker';
import { ProgramDaysEditor } from '@/components/program-days-editor';
import {
  Body,
  Button,
  Caption,
  Card,
  EmptyState,
  Field,
  Row,
  Screen,
  Stepper,
} from '@/components/ui';
import { api, newId } from '@/data/api';
import { profileOf, programOf, userById } from '@/data/selectors';
import { useContentText, useT } from '@/i18n';
import { todayISO } from '@/lib/date';
import { useApp } from '@/state/app-context';
import { spacing } from '@/theme';
import type { Program, ProgramDay, ProgramTemplate } from '@/types';

export default function ProgramEditorScreen() {
  const { memberId } = useLocalSearchParams<{ memberId: string }>();
  const { db, apply } = useApp();
  const router = useRouter();
  const t = useT();
  const text = useContentText();

  const id = String(memberId);
  const member = userById(db, id);
  const profile = profileOf(db, id);
  const existing = programOf(db, id);

  const [name, setName] = useState(
    existing
      ? text(existing.nameKey, existing.name, { name: member?.nickname ?? '' })
      : t('program.defaultName', { name: member?.nickname ?? '' }),
  );
  const [goal, setGoal] = useState(
    text(existing?.goalKey ?? profile?.goalKey, existing?.goal ?? profile?.goal ?? ''),
  );
  const [weeks, setWeeks] = useState(existing?.weeks ?? 8);
  const [startDate, setStartDate] = useState(existing?.startDate ?? todayISO());
  const [days, setDays] = useState<ProgramDay[]>(existing?.days ?? []);
  const [saving, setSaving] = useState(false);

  if (!member) {
    return (
      <Screen>
        <EmptyState title={t('history.notFoundMember')} />
      </Screen>
    );
  }

  const validate = (): boolean => {
    if (!name.trim()) {
      Alert.alert(t('program.errNoName'));
      return false;
    }
    if (days.length === 0) {
      Alert.alert(t('program.errNoDays'), t('program.errNoDaysBody'));
      return false;
    }
    return true;
  };

  const save = async () => {
    if (!validate()) return;

    const program: Program = {
      id: existing?.id ?? newId('pg'),
      memberId: id,
      name: name.trim(),
      // The coach has written their own wording — drop the template key.
      nameKey: undefined,
      goal: goal.trim(),
      goalKey: undefined,
      weeks,
      startDate,
      days: [...days].sort((a, b) => a.weekday - b.weekday),
      active: true,
    };

    setSaving(true);
    await apply(api.saveProgram(program));
    setSaving(false);
    router.back();
  };

  /** Lifts this member's plan into the shared template library. */
  const saveAsTemplate = async () => {
    if (!validate()) return;

    const template: ProgramTemplate = {
      id: newId('tpl'),
      name: name.trim(),
      goal: goal.trim(),
      weeks,
      createdAt: todayISO(),
      days: [...days]
        .sort((a, b) => a.weekday - b.weekday)
        .map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => ({ ...ex, id: newId('ex') })),
        })),
    };
    await apply(api.saveTemplate(template));
    Alert.alert(t('record.savedTitle'), t('templates.savedFromProgram'));
  };

  return (
    <Screen
      title={t('program.title', { name: member.nickname })}
      onBack={router.back}
      footer={<Button label={t('program.submit')} onPress={save} loading={saving} />}
    >
      <Card tone="accent">
        <Body>{member.name}</Body>
        <Caption>{existing ? t('program.editing') : t('program.creating')}</Caption>
      </Card>

      <Field
        label={t('program.nameLabel')}
        value={name}
        onChangeText={setName}
        placeholder={t('program.namePlaceholder')}
      />
      <Field
        label={t('program.goalLabel')}
        value={goal}
        onChangeText={setGoal}
        placeholder={t('program.goalPlaceholder')}
        multiline
      />

      <Row gap={spacing.md} align="flex-end">
        <Stepper
          label={t('program.duration')}
          value={weeks}
          onChange={setWeeks}
          min={1}
          max={52}
          suffix={t('common.weeks')}
        />
      </Row>

      <DatePicker
        label={t('program.startDate')}
        value={startDate}
        onChange={setStartDate}
        presets={PAST_PRESETS}
      />

      <ProgramDaysEditor days={days} onChange={setDays} />

      <View style={{ marginTop: spacing.sm }}>
        <Button
          label={t('templates.saveFromProgram')}
          variant="outline"
          onPress={saveAsTemplate}
        />
      </View>
    </Screen>
  );
}
