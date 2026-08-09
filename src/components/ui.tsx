import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {
  KeyboardTypeOptions,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { avatarPalette, colors, font, radius, spacing } from '@/theme';

// ---------------------------------------------------------------- layout ----

export function Screen({
  children,
  scroll = true,
  padded = true,
  footer,
  title,
  onBack,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Pinned above the safe area — used for primary "save" actions. */
  footer?: ReactNode;
  /**
   * Renders an in-app header. Pushed screens use this instead of the native
   * stack header, which does not honour the status-bar inset under Expo Go.
   */
  title?: string;
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const padding = padded ? spacing.lg : 0;
  const body = scroll ? (
    <ScrollView
      style={s.flex}
      contentContainerStyle={{
        padding,
        paddingBottom: padding + 32,
        gap: spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[s.flex, { padding, gap: spacing.lg }]}>{children}</View>
  );

  return (
    <View style={s.screen}>
      {title !== undefined ? (
        <View style={{ paddingTop: insets.top }}>
          <Row gap={spacing.xs} style={s.header}>
            {onBack ? (
              <Pressable onPress={onBack} hitSlop={12} style={s.backButton}>
                <Text style={s.backChevron}>‹</Text>
              </Pressable>
            ) : null}
            <Text style={[font.h3, { color: colors.text, flex: 1 }]} numberOfLines={1}>
              {title}
            </Text>
          </Row>
        </View>
      ) : null}
      {body}
      {footer ? (
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  tone = 'surface',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tone?: 'surface' | 'alt' | 'accent';
}) {
  const toneStyle =
    tone === 'accent'
      ? { backgroundColor: colors.accentDim, borderColor: colors.accent }
      : tone === 'alt'
        ? { backgroundColor: colors.surfaceAlt, borderColor: colors.border }
        : { backgroundColor: colors.surface, borderColor: colors.borderSoft };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [s.card, toneStyle, pressed && s.pressed, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, toneStyle, style]}>{children}</View>;
}

export function Row({
  children,
  gap = spacing.md,
  align = 'center',
  justify = 'flex-start',
  wrap = false,
  style,
}: {
  children: ReactNode;
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          gap,
          alignItems: align,
          justifyContent: justify,
          flexWrap: wrap ? 'wrap' : 'nowrap',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Divider() {
  return <View style={s.divider} />;
}

// ------------------------------------------------------------------ text ----

export function H1({ children }: { children: ReactNode }) {
  return <Text style={[font.h1, s.text]}>{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  return <Text style={[font.h2, s.text]}>{children}</Text>;
}

export function H3({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[font.h3, s.text, style]}>{children}</Text>;
}

export function Body({
  children,
  dim,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  dim?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[font.body, { color: dim ? colors.textDim : colors.text }, style]}
    >
      {children}
    </Text>
  );
}

export function Caption({
  children,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[font.caption, { color: colors.textFaint }, style]}
    >
      {children}
    </Text>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <Row justify="space-between" style={{ marginBottom: -spacing.sm }}>
      <Text style={[font.label, { color: colors.textDim, letterSpacing: 0.4 }]}>
        {title.toUpperCase()}
      </Text>
      {action}
    </Row>
  );
}

// --------------------------------------------------------------- controls ---

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = {
    primary: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
    outline: { bg: 'transparent', fg: colors.text, border: colors.border },
    ghost: { bg: colors.surfaceAlt, fg: colors.text, border: 'transparent' },
    danger: { bg: 'transparent', fg: colors.red, border: colors.red },
  }[variant];

  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={inactive ? undefined : onPress}
      style={({ pressed }) => [
        s.button,
        size === 'sm' && s.buttonSm,
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && !inactive && s.pressed,
        inactive && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} size="small" />
      ) : (
        <Text
          style={[
            size === 'sm' ? font.label : font.h3,
            { color: palette.fg, textAlign: 'center' },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  const tint = color ?? colors.accent;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        selected
          ? { backgroundColor: tint, borderColor: tint }
          : { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        pressed && s.pressed,
      ]}
    >
      <Text
        style={[
          font.label,
          { color: selected ? colors.onAccent : colors.textDim },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.segmented}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[s.segment, active && s.segmentActive]}
          >
            <Text
              style={[
                font.label,
                { color: active ? colors.onAccent : colors.textDim },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  suffix,
  multiline,
  autoCapitalize,
  secureTextEntry,
  hint,
  accessory,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  suffix?: string;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences';
  secureTextEntry?: boolean;
  hint?: string;
  /** Rendered on the label row, right-aligned — used for live status chips. */
  accessory?: ReactNode;
}) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Row justify="space-between" gap={spacing.sm}>
        <Text style={[font.label, { color: colors.textDim }]}>{label}</Text>
        {accessory}
      </Row>
      <View style={[s.input, multiline && { minHeight: 88, alignItems: 'flex-start' }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={autoCapitalize ?? 'sentences'}
          secureTextEntry={secureTextEntry}
          style={[s.inputText, multiline && { height: 72, textAlignVertical: 'top' }]}
        />
        {suffix ? <Text style={[font.label, { color: colors.textFaint }]}>{suffix}</Text> : null}
      </View>
      {hint ? <Caption>{hint}</Caption> : null}
    </View>
  );
}

/** A stepper for small integers (sets, reps, intensity) — faster than typing. */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <View style={{ gap: spacing.xs, flex: 1 }}>
      <Text style={[font.label, { color: colors.textDim }]}>{label}</Text>
      <Row gap={spacing.sm} justify="space-between" style={s.stepper}>
        <Pressable onPress={() => onChange(clamp(value - step))} style={s.stepperButton}>
          <Text style={s.stepperSign}>−</Text>
        </Pressable>
        <Text style={[font.h3, { color: colors.text }]}>
          {value}
          {suffix ? <Text style={[font.caption, { color: colors.textFaint }]}> {suffix}</Text> : null}
        </Text>
        <Pressable onPress={() => onChange(clamp(value + step))} style={s.stepperButton}>
          <Text style={s.stepperSign}>+</Text>
        </Pressable>
      </Row>
    </View>
  );
}

// ---------------------------------------------------------------- display ---

export function Avatar({
  name,
  index = 0,
  size = 44,
  photoUri,
}: {
  name: string;
  index?: number;
  size?: number;
  /** When set, the picture replaces the coloured initial. */
  photoUri?: string;
}) {
  const bg = avatarPalette[index % avatarPalette.length];
  const shape = {
    width: size,
    height: size,
    borderRadius: size / 2,
  } as const;

  if (photoUri) {
    return <Image source={{ uri: photoUri }} style={[shape, { backgroundColor: bg }]} />;
  }

  return (
    <View
      style={{
        ...shape,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.4, fontWeight: '800', color: colors.onAccent }}>
        {name.trim().charAt(0)}
      </Text>
    </View>
  );
}

export function Badge({
  label,
  color = colors.textDim,
  filled,
}: {
  label: string;
  color?: string;
  filled?: boolean;
}) {
  return (
    <View
      style={[
        s.badge,
        filled
          ? { backgroundColor: color, borderColor: color }
          : { borderColor: color, backgroundColor: 'transparent' },
      ]}
    >
      <Text style={[font.caption, { color: filled ? colors.onAccent : color }]}>{label}</Text>
    </View>
  );
}

export function StatTile({
  label,
  value,
  unit,
  delta,
  target,
  color = colors.text,
  onPress,
}: {
  label: string;
  value: string;
  unit?: string;
  /** Pre-formatted change text plus whether it counts as an improvement. */
  delta?: { text: string; improved: boolean } | null;
  /** Pre-formatted "should be" figure for the member's target build. */
  target?: string | null;
  color?: string;
  onPress?: () => void;
}) {
  return (
    <Card style={s.tile} tone="alt" onPress={onPress}>
      <Text style={[font.caption, { color: colors.textDim }]} numberOfLines={1}>
        {label}
      </Text>
      <Row gap={4} align="baseline">
        <Text style={{ fontSize: 22, fontWeight: '800', color }}>{value}</Text>
        {unit ? <Text style={[font.caption, { color: colors.textFaint }]}>{unit}</Text> : null}
      </Row>
      {delta ? (
        <Text
          style={[font.caption, { color: delta.improved ? colors.green : colors.red }]}
          numberOfLines={1}
        >
          {delta.text}
        </Text>
      ) : (
        <Text style={[font.caption, { color: colors.textFaint }]}>—</Text>
      )}
      {target ? (
        <Text style={[font.caption, { color: colors.accent }]} numberOfLines={1}>
          {target}
        </Text>
      ) : null}
    </Card>
  );
}

export function ProgressBar({
  value,
  color = colors.accent,
  height = 8,
}: {
  /** 0-1. */
  value: number;
  color?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.surfaceAlt }}>
      <View
        style={{
          width: `${pct * 100}%`,
          height,
          borderRadius: height,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <Card style={{ alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xl }}>
      <Body dim>{title}</Body>
      {hint ? <Caption style={{ textAlign: 'center' }}>{hint}</Caption> : null}
    </Card>
  );
}

export function Loading() {
  return (
    <View style={[s.screen, { alignItems: 'center', justifyContent: 'center' }]}>
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  text: { color: colors.text },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  pressed: { opacity: 0.65 },
  divider: { height: 1, backgroundColor: colors.borderSoft },
  header: {
    height: 52,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bg,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    color: colors.accent,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  button: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSm: { paddingVertical: 9, paddingHorizontal: spacing.lg },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.accent },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  inputText: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 10,
  },
  stepper: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    height: 48,
  },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  stepperSign: { color: colors.accent, fontSize: 20, fontWeight: '700', lineHeight: 22 },
  badge: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  tile: {
    flex: 1,
    minWidth: 96,
    padding: spacing.md,
    gap: 2,
  },
});
