import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs, useRouter } from 'expo-router';

import { LangCodeToggle } from '@/components/language-toggle';
import { LogoutButton } from '@/components/logout-button';
import { RefreshButton } from '@/components/refresh-button';
import { Body, Button, Card, H2, Row, Screen } from '@/components/ui';
import { profileOf } from '@/data/selectors';
import { useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { colors, spacing } from '@/theme';

export default function AthleteLayout() {
  const { db, session, signOut } = useApp();
  const router = useRouter();
  const t = useT();

  if (!session) return <Redirect href="/login" />;
  if (session.role !== 'member') return <Redirect href="/team" />;

  // Covers the case where the coach switches the account off while it is
  // still signed in — sign-in is blocked too, over in `api.signIn`.
  if (profileOf(db, session.id)?.status === 'inactive') {
    return (
      <Screen>
        <Card style={{ gap: spacing.md, marginTop: spacing.xxl }}>
          <H2>{t('login.blockedTitle')}</H2>
          <Body dim>{t('login.blockedBody')}</Body>
          <Button
            label={t('common.signOut')}
            variant="danger"
            onPress={async () => {
              await signOut();
              router.replace('/login');
            }}
          />
        </Card>
      </Screen>
    );
  }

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
        name="home"
        options={{
          title: t('tab.home'),
          tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="record"
        options={{
          title: t('tab.record'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="add-circle" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t('tab.progress'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="trending-up" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('tab.profile'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
