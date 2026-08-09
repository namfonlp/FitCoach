import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { describeExercise } from '@/components/domain';
import {
  Body,
  Caption,
  Card,
  Chip,
  Divider,
  Field,
  Row,
  Stepper,
} from '@/components/ui';
import { newId } from '@/data/api';
import { useContentText, useT } from '@/i18n';
import { EXERCISE_LIBRARY, type ExercisePreset } from '@/lib/exercise-library';
import { colors, font, spacing } from '@/theme';
import type { ExerciseItem } from '@/types';

/**
 * Builds the exercise list for a homework item or a program day. Tapping a
 * preset appends it; tapping a row expands the sets/reps/weight controls.
 */
export function ExerciseEditor({
  exercises,
  onChange,
}: {
  exercises: ExerciseItem[];
  onChange: (next: ExerciseItem[]) => void;
}) {
  const t = useT();
  const text = useContentText();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');

  const add = (base: Omit<ExerciseItem, 'id'>) => {
    const item = { ...base, id: newId('ex') };
    onChange([...exercises, item]);
    setExpandedId(item.id);
  };

  /** Library items keep their key so the name follows the app language. */
  const addPreset = (preset: ExercisePreset) => {
    const { key, noteKey, ...rest } = preset;
    add({
      ...rest,
      nameKey: key,
      name: t(key),
      noteKey,
      note: noteKey ? t(noteKey) : undefined,
    });
  };

  const patch = (id: string, changes: Partial<ExerciseItem>) => {
    onChange(exercises.map((e) => (e.id === id ? { ...e, ...changes } : e)));
  };

  const remove = (id: string) => {
    onChange(exercises.filter((e) => e.id !== id));
  };

  const addCustom = () => {
    const name = customName.trim();
    if (!name) return;
    add({ name, sets: 3, reps: 12 });
    setCustomName('');
  };

  return (
    <View style={{ gap: spacing.md }}>
      {exercises.length === 0 ? (
        <Caption>{t('exercise.editorEmpty')}</Caption>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {exercises.map((ex) => {
            const open = expandedId === ex.id;
            return (
              <Card key={ex.id} tone="alt" style={{ gap: spacing.sm }}>
                <Pressable onPress={() => setExpandedId(open ? null : ex.id)}>
                  <Row justify="space-between" gap={spacing.sm}>
                    <Body style={{ flex: 1 }} numberOfLines={2}>
                      {text(ex.nameKey, ex.name)}
                    </Body>
                    <Body dim style={font.label}>
                      {describeExercise(ex, t)}
                    </Body>
                  </Row>
                </Pressable>

                {open ? (
                  <>
                    <Divider />
                    <Row gap={spacing.sm} align="flex-end">
                      <Stepper
                        label={t('exercise.sets')}
                        value={ex.sets}
                        onChange={(v) => patch(ex.id, { sets: v })}
                        min={1}
                        max={10}
                      />
                      <Stepper
                        label={t('exercise.reps')}
                        value={ex.reps}
                        onChange={(v) => patch(ex.id, { reps: v })}
                        min={1}
                        max={100}
                      />
                    </Row>
                    <Row gap={spacing.sm} align="flex-end">
                      <Stepper
                        label={t('exercise.weight')}
                        value={ex.weightKg ?? 0}
                        onChange={(v) => patch(ex.id, { weightKg: v === 0 ? undefined : v })}
                        min={0}
                        max={300}
                        step={2.5}
                      />
                      <Stepper
                        label={t('exercise.duration')}
                        value={ex.durationMin ?? 0}
                        onChange={(v) => patch(ex.id, { durationMin: v === 0 ? undefined : v })}
                        min={0}
                        max={120}
                        step={5}
                      />
                    </Row>
                    <Field
                      label={t('exercise.note')}
                      value={ex.note ?? ''}
                      onChangeText={(v) =>
                        patch(ex.id, { note: v || undefined, noteKey: undefined })
                      }
                      placeholder={t('exercise.notePlaceholder')}
                    />
                    <Pressable onPress={() => remove(ex.id)} style={{ paddingVertical: 6 }}>
                      <Body style={{ ...font.label, color: colors.red }}>
                        {t('exercise.remove')}
                      </Body>
                    </Pressable>
                  </>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}

      <Caption>{t('exercise.library')}</Caption>
      <Row gap={spacing.sm} wrap>
        {EXERCISE_LIBRARY.map((preset) => (
          <Chip key={preset.key} label={t(preset.key)} onPress={() => addPreset(preset)} />
        ))}
      </Row>

      <Row gap={spacing.sm} align="flex-end">
        <View style={{ flex: 1 }}>
          <Field
            label={t('exercise.custom')}
            value={customName}
            onChangeText={setCustomName}
            placeholder={t('exercise.customPlaceholder')}
          />
        </View>
        <Chip label={t('common.add')} selected onPress={addCustom} />
      </Row>
    </View>
  );
}
