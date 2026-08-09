import { Alert, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { colors, radius } from '@/theme';

/**
 * Sign out from the header. It asks first — the icon sits next to controls
 * people tap often, and a stray hit would otherwise drop them at the login
 * screen with no explanation.
 */
export function LogoutButton() {
  const { signOut } = useApp();
  const router = useRouter();
  const t = useT();

  const confirm = () => {
    Alert.alert(t('signOut.confirmTitle'), t('signOut.confirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.signOut'),
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <Pressable
      onPress={confirm}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t('common.signOut')}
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
      <Ionicons name="log-out-outline" size={21} color={colors.red} />
    </Pressable>
  );
}
