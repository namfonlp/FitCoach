import { Pressable, Text, View } from 'react-native';

import { Chip, Row } from '@/components/ui';
import { useI18n, type Lang } from '@/i18n';
import { colors, radius, spacing } from '@/theme';

/** Two chips: ไทย / English. Used where there is room for words. */
export function LanguageToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <Row gap={spacing.xs}>
      <Chip
        label={t('common.languageThai')}
        selected={lang === 'th'}
        onPress={() => setLang('th')}
      />
      <Chip
        label={t('common.languageEnglish')}
        selected={lang === 'en'}
        onPress={() => setLang('en')}
      />
    </Row>
  );
}

const CODES: Array<{ value: Lang; code: string }> = [
  { value: 'th', code: 'TH' },
  { value: 'en', code: 'EN' },
];

/**
 * `TH` / `EN` side by side, the active one filled in. Compact enough for the
 * header bar, and tapping a code picks that language directly — no guessing
 * what a single toggle button would switch to.
 */
export function LangCodeToggle() {
  const { lang, setLang } = useI18n();

  return (
    <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
      {CODES.map(({ value, code }) => {
        const active = lang === value;
        return (
          <Pressable
            key={value}
            onPress={() => setLang(value)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              {
                minWidth: 38,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: radius.pill,
                borderWidth: 1,
                alignItems: 'center',
                backgroundColor: active ? colors.accent : 'transparent',
                borderColor: active ? colors.accent : colors.border,
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                letterSpacing: 0.5,
                color: active ? colors.onAccent : colors.textDim,
              }}
            >
              {code}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
