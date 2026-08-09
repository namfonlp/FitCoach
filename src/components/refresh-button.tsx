import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { colors, radius } from '@/theme';

/**
 * Re-reads everything from storage. The data on screen already follows every
 * change made inside the app, so this is the escape hatch: a way to be sure
 * you are looking at what is actually saved.
 *
 * A tick replaces the icon briefly afterwards, because a refresh that changes
 * nothing would otherwise look like nothing happened.
 */
export function RefreshButton() {
  const { refresh, refreshing } = useApp();
  const t = useT();
  const [justDone, setJustDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const run = async () => {
    await refresh();
    setJustDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setJustDone(false), 1500);
  };

  return (
    <Pressable
      onPress={run}
      disabled={refreshing}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t('common.refresh')}
      style={({ pressed }) => [
        {
          width: 34,
          height: 34,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
        },
        pressed && { opacity: 0.6 },
      ]}
    >
      {refreshing ? (
        <ActivityIndicator size="small" color={colors.accent} />
      ) : (
        <Ionicons
          name={justDone ? 'checkmark' : 'refresh'}
          size={20}
          color={justDone ? colors.green : colors.accent}
        />
      )}
    </Pressable>
  );
}
