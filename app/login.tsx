import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';

import { LanguageToggle } from '@/components/language-toggle';
import {
  Avatar,
  Badge,
  Body,
  Button,
  Caption,
  Card,
  Field,
  H1,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { DEMO_PASSWORD } from '@/data/seed';
import { memberUsers, profileOf } from '@/data/selectors';
import { useContentText, useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { colors, font, spacing } from '@/theme';

export default function LoginScreen() {
  const { db, signIn } = useApp();
  const router = useRouter();
  const t = useT();
  const text = useContentText();

  const [email, setEmail] = useState('coach@fitcoach.app');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const coach = db.users.find((u) => u.role === 'coach');
  const members = memberUsers(db);

  const submit = async (withEmail = email) => {
    setBusy(true);
    setError(null);
    try {
      await signIn(withEmail, password || DEMO_PASSWORD);
      router.replace('/');
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      setError(
        code === 'NO_SUCH_EMAIL'
          ? t('login.errorNoEmail')
          : code === 'PASSWORD_REQUIRED'
            ? t('login.errorNoPassword')
            : code === 'ACCOUNT_INACTIVE'
              ? t('login.errorInactive')
              : t('login.errorFailed'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen>
        <View style={{ gap: spacing.xs, paddingTop: spacing.xxl }}>
          <Row justify="space-between">
            <Row gap={spacing.sm}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Body style={{ color: colors.onAccent, fontSize: 20, fontWeight: '800' }}>F</Body>
              </View>
              <H1>{t('app.name')}</H1>
            </Row>
            <LanguageToggle />
          </Row>
          <Body dim>{t('app.tagline')}</Body>
        </View>

        <Card style={{ gap: spacing.lg }}>
          <Field
            label={t('login.email')}
            value={email}
            onChangeText={setEmail}
            placeholder={t('login.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Field
            label={t('login.password')}
            value={password}
            onChangeText={setPassword}
            placeholder={t('login.passwordPlaceholder')}
            secureTextEntry
            autoCapitalize="none"
            hint={t('login.demoHint', { password: DEMO_PASSWORD })}
          />
          {error ? <Body style={{ color: colors.red, ...font.label }}>{error}</Body> : null}
          <Button label={t('login.submit')} onPress={() => submit()} loading={busy} />
        </Card>

        <SectionHeader title={t('login.demoAccounts')} />
        <Caption>{t('login.tapToSignIn')}</Caption>

        {coach ? (
          <Card tone="accent" onPress={() => submit(coach.email)}>
            <Row gap={spacing.md}>
              <Avatar name={text(coach.nicknameKey, coach.nickname)} index={5} photoUri={coach.photoUri} />
              <View style={{ flex: 1, gap: 2 }}>
                <Body style={font.h3}>{text(coach.nameKey, coach.name)}</Body>
                <Caption>{t('login.coachSubtitle')}</Caption>
              </View>
            </Row>
          </Card>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          {members.map((m) => {
            // Switched-off accounts stay tappable so the reason is shown,
            // rather than looking like the app simply ignored the tap.
            const off = profileOf(db, m.id)?.status === 'inactive';
            return (
              <Card key={m.id} tone="alt" onPress={() => submit(m.email)}>
                <Row gap={spacing.md}>
                  <Avatar
                    name={m.nickname}
                    index={m.avatarIndex}
                    size={36}
                    photoUri={m.photoUri}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Body dim={off}>{m.name}</Body>
                    <Caption>{m.email}</Caption>
                  </View>
                  {off ? (
                    <Badge label={t('login.inactiveBadge')} color={colors.textDim} />
                  ) : null}
                </Row>
              </Card>
            );
          })}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
