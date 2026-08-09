import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';

import { LangCodeToggle } from '@/components/language-toggle';
import { LogoutButton } from '@/components/logout-button';
import { RefreshButton } from '@/components/refresh-button';
import { Row } from '@/components/ui';
import { useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { colors, spacing } from '@/theme';

export default function CoachLayout() {
  const { session } = useApp();
  const t = useT();

  if (!session) return <Redirect href="/login" />;
  if (session.role !== 'coach') return <Redirect href="/home" />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { color: colors.text, fontSize: 17, fontWeight: '700' },
        headerShadowVisible: false,
        // The language code sits in the header so it is visible and switchable
        // from anywhere, not buried in settings.
        headerRight: () => (
          <Row gap={spacing.xs}>
            <RefreshButton />
            <LangCodeToggle />
            <LogoutButton />
          </Row>
        ),
        headerRightContainerStyle: { paddingRight: spacing.lg },
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderSoft,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="team"
        options={{
          title: t('tab.team'),
          tabBarIcon: ({ color, size }) => <Ionicons name="people" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="overview"
        options={{
          title: t('tab.overview'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="templates"
        options={{
          title: t('tab.templates'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="albums" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tab.account'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
