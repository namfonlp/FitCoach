import { Pressable, View } from 'react-native';

import { ExerciseEditor } from '@/components/exercise-editor';
import {
  Body,
  Button,
  Caption,
  Card,
  Chip,
  Divider,
  EmptyState,
  Row,
  SectionHeader,
} from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { weekdaysShort } from '@/lib/date';
import { FOCUS_KEYS } from '@/lib/exercise-library';
import { colors, font, spacing } from '@/theme';
import type { ExerciseItem, ProgramDay } from '@/types';

/**
 * The weekly plan builder, shared by the per-member program editor and the
 * template editor — the two screens describe the same thing.
 */
export function ProgramDaysEditor({
  days,
  onChange,
}: {
  days: ProgramDay[];
  onChange: (next: ProgramDay[]) => void;
}) {
  const t = useT();
  const lang = useLang();

  const patchDay = (index: number, changes: Partial<ProgramDay>) => {
    onChange(days.map((d, i) => (i === index ? { ...d, ...changes } : d)));
  };

  const addDay = () => {
    // Default to the first weekday that has no session yet.
    const used = new Set(days.map((d) => d.weekday));
    const free = [1, 3, 5, 2, 4, 6, 0].find((w) => !used.has(w)) ?? 1;
    onChange([
      ...days,
      { weekday: free, focusKey: FOCUS_KEYS[0], focus: t(FOCUS_KEYS[0]), exercises: [] },
    ]);
  };

  const removeDay = (index: number) => {
    onChange(days.filter((_, i) => i !== index));
  };

  return (
    <>
      <SectionHeader
        title={t('program.daysSection', { n: days.length })}
        action={<Button label={t('program.addDay')} size="sm" variant="ghost" onPress={addDay} />}
      />

      {days.length === 0 ? (
        <EmptyState title={t('program.noDays')} hint={t('program.noDaysHint')} />
      ) : (
        <View style={{ gap: spacing.lg }}>
          {days.map((day, index) => (
            <Card key={`day-${index}`} style={{ gap: spacing.md }}>
              <Row justify="space-between">
                <Body style={font.h3}>{t('program.dayNumber', { n: index + 1 })}</Body>
                <Pressable onPress={() => removeDay(index)} hitSlop={8}>
                  <Body style={{ ...font.label, color: colors.red }}>
                    {t('program.removeDay')}
                  </Body>
                </Pressable>
              </Row>

              <Caption>{t('program.chooseDay')}</Caption>
              <Row gap={spacing.xs} wrap>
                {weekdaysShort(lang).map((label, weekday) => (
                  <Chip
                    key={label}
                    label={label}
                    selected={day.weekday === weekday}
                    onPress={() => patchDay(index, { weekday })}
                  />
                ))}
              </Row>

              <Caption>{t('program.focusLabel')}</Caption>
              <Row gap={spacing.sm} wrap>
                {FOCUS_KEYS.map((focusKey) => (
                  <Chip
                    key={focusKey}
                    label={t(focusKey)}
                    selected={day.focusKey === focusKey}
                    onPress={() => patchDay(index, { focusKey, focus: t(focusKey) })}
                  />
                ))}
              </Row>

              <Divider />
              <ExerciseEditor
                exercises={day.exercises}
                onChange={(exercises: ExerciseItem[]) => patchDay(index, { exercises })}
              />
            </Card>
          ))}
        </View>
      )}
    </>
  );
}
