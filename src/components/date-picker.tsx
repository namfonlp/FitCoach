import { Pressable, View } from 'react-native';

import { Body, Caption, Chip, Row } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { addDays, formatDateWithWeekday, todayISO } from '@/lib/date';
import { colors, font, radius, spacing } from '@/theme';

/** Offsets in days from today; the wording is derived from the offset. */
export const FUTURE_PRESETS = [0, 1, 3, 7];
export const PAST_PRESETS = [0, -1, -3, -7];

/**
 * Date input without a native picker: quick presets plus one-day arrows. Faster
 * than a calendar for the near-term dates this app deals in.
 */
export function DatePicker({
  label,
  value,
  onChange,
  presets = FUTURE_PRESETS,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  presets?: number[];
}) {
  const t = useT();
  const lang = useLang();

  const presetLabel = (offset: number): string => {
    if (offset === 0) return t('date.today');
    if (offset === 1) return t('date.tomorrow');
    if (offset === -1) return t('date.yesterday');
    if (offset > 1) return t('date.inDays', { n: offset });
    return t('date.daysAgo', { n: Math.abs(offset) });
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Body dim style={font.label}>
        {label}
      </Body>

      <Row justify="space-between" style={s()}>
        <Pressable onPress={() => onChange(addDays(value, -1))} hitSlop={8} style={arrow}>
          <Body style={{ color: colors.accent, fontSize: 18 }}>‹</Body>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Body style={font.h3}>{formatDateWithWeekday(value, lang)}</Body>
          <Caption>{value}</Caption>
        </View>
        <Pressable onPress={() => onChange(addDays(value, 1))} hitSlop={8} style={arrow}>
          <Body style={{ color: colors.accent, fontSize: 18 }}>›</Body>
        </Pressable>
      </Row>

      <Row gap={spacing.sm} wrap>
        {presets.map((offset) => {
          const iso = addDays(todayISO(), offset);
          return (
            <Chip
              key={offset}
              label={presetLabel(offset)}
              selected={value === iso}
              onPress={() => onChange(iso)}
            />
          );
        })}
      </Row>
    </View>
  );
}

const s = () => ({
  backgroundColor: colors.surfaceAlt,
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: radius.md,
  paddingHorizontal: spacing.md,
  paddingVertical: spacing.sm,
});

const arrow = {
  width: 36,
  height: 36,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
