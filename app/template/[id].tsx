import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ProgramDaysEditor } from '@/components/program-days-editor';
import {
  Avatar,
  Badge,
  Body,
  Button,
  Caption,
  Card,
  EmptyState,
  Field,
  Row,
  Screen,
  SectionHeader,
  Stepper,
} from '@/components/ui';
import { api, newId } from '@/data/api';
import { memberUsers, programOf } from '@/data/selectors';
import { useContentText, useT } from '@/i18n';
import { todayISO } from '@/lib/date';
import { useApp } from '@/state/app-context';
import { colors, font, spacing } from '@/theme';
import type { ProgramDay, ProgramTemplate } from '@/types';

export default function TemplateEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, apply } = useApp();
  const router = useRouter();
  const t = useT();
  const text = useContentText();

  const templateId = String(id);
  const isNew = templateId === 'new';
  const existing = isNew ? undefined : db.templates?.find((x) => x.id === templateId);

  const [name, setName] = useState(text(existing?.nameKey, existing?.name ?? ''));
  const [goal, setGoal] = useState(text(existing?.goalKey, existing?.goal ?? ''));
  const [weeks, setWeeks] = useState(existing?.weeks ?? 8);
  const [days, setDays] = useState<ProgramDay[]>(existing?.days ?? []);
  const [picked, setPicked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);

  if (!isNew && !existing) {
    return (
      <Screen title={t('templates.editTitle')} onBack={router.back}>
        <EmptyState title={t('templates.notFound')} />
      </Screen>
    );
  }

  const members = memberUsers(db);

  const build = (): ProgramTemplate => ({
    id: existing?.id ?? newId('tpl'),
    name: name.trim(),
    // Once the coach edits the wording it is theirs, not the seed's.
    nameKey: undefined,
    goal: goal.trim(),
    goalKey: undefined,
    weeks,
    createdAt: existing?.createdAt ?? todayISO(),
    days: [...days].sort((a, b) => a.weekday - b.weekday),
  });

  const validate = (): boolean => {
    if (!name.trim()) {
      Alert.alert(t('templates.errNoName'));
      return false;
    }
    if (days.length === 0) {
      Alert.alert(t('templates.errNoDays'), t('templates.errNoDaysBody'));
      return false;
    }
    return true;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    await apply(api.saveTemplate(build()));
    setSaving(false);
    router.back();
  };

  const assign = async () => {
    if (picked.length === 0) {
      Alert.alert(t('templates.assignNobody'));
      return;
    }
    if (!validate()) return;

    setAssigning(true);
    // Save first so a brand-new template exists before it is handed out.
    const template = build();
    await apply(api.saveTemplate(template));
    await apply(api.assignTemplate(template.id, picked));
    setAssigning(false);
    setPicked([]);
    Alert.alert(
      t('templates.assignedTitle'),
      t('templates.assignedBody', { n: picked.length }),
    );
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert(t('templates.deleteTitle'), t('templates.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await apply(api.deleteTemplate(existing.id));
          router.back();
        },
      },
    ]);
  };

  const toggle = (memberId: string) =>
    setPicked((prev) =>
      prev.includes(memberId) ? prev.filter((x) => x !== memberId) : [...prev, memberId],
    );

  return (
    <Screen
      title={isNew ? t('templates.newTitle') : t('templates.editTitle')}
      onBack={router.back}
      footer={<Button label={t('templates.save')} onPress={save} loading={saving} />}
    >
      <Field
        label={t('templates.nameLabel')}
        value={name}
        onChangeText={setName}
        placeholder={t('templates.namePlaceholder')}
      />
      <Field
        label={t('templates.goalLabel')}
        value={goal}
        onChangeText={setGoal}
        placeholder={t('templates.goalPlaceholder')}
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

      <ProgramDaysEditor days={days} onChange={setDays} />

      <SectionHeader title={t('templates.assignSection')} />
      <Caption>{t('templates.assignHint')}</Caption>

      <View style={{ gap: spacing.sm }}>
        {members.map((member) => {
          const on = picked.includes(member.id);
          const current = programOf(db, member.id);
          return (
            <Card
              key={member.id}
              tone={on ? 'accent' : 'alt'}
              onPress={() => toggle(member.id)}
            >
              <Row gap={spacing.md}>
                <Avatar name={member.nickname} index={member.avatarIndex} size={36} photoUri={member.photoUri} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Body style={font.h3}>{member.nickname}</Body>
                  <Caption>{member.name}</Caption>
                </View>
                {current ? (
                  <Badge label={t('templates.hasProgram')} color={colors.textDim} />
                ) : null}
                {on ? <Badge label="✓" color={colors.accent} filled /> : null}
              </Row>
            </Card>
          );
        })}
      </View>

      <Button
        label={t('templates.assignButton', { n: picked.length })}
        variant="outline"
        onPress={assign}
        loading={assigning}
        disabled={picked.length === 0}
      />

      {existing ? (
        <Button label={t('templates.delete')} variant="danger" onPress={confirmDelete} />
      ) : null}
    </Screen>
  );
}
