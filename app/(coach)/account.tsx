import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppVersion } from '@/components/app-version';
import { LanguageToggle } from '@/components/language-toggle';
import {
  Avatar,
  Body,
  Button,
  Caption,
  Card,
  Divider,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { memberUsers } from '@/data/selectors';
import { useContentText, useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { font, spacing } from '@/theme';

export default function CoachAccountScreen() {
  const { db, session, signOut, resetDemoData } = useApp();
  const router = useRouter();
  const t = useT();
  const text = useContentText();

  const confirmReset = () => {
    Alert.alert(t('coachAccount.resetTitle'), t('coachAccount.resetBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('coachAccount.resetAction'),
        style: 'destructive',
        onPress: async () => {
          await resetDemoData();
          router.replace('/login');
        },
      },
    ]);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <Screen>
      <Card>
        <Row gap={spacing.md}>
          <Avatar
            name={text(session?.nicknameKey, session?.nickname ?? '?')}
            index={5}
            size={56}
            photoUri={session?.photoUri}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Body style={font.h3}>{text(session?.nameKey, session?.name ?? '')}</Body>
            <Caption>{session?.email}</Caption>
            <Caption>{t('coachAccount.subtitle', { n: memberUsers(db).length })}</Caption>
          </View>
        </Row>
      </Card>

      <SectionHeader title={t('common.language')} />
      <Card>
        <LanguageToggle />
      </Card>

      <SectionHeader title={t('coachAccount.aboutData')} />
      <Card style={{ gap: spacing.md }}>
        <Body dim>{t('coachAccount.storedLocally')}</Body>
        <Divider />
        <Caption>{t('coachAccount.swapNote')}</Caption>
      </Card>

      <SectionHeader title={t('coachAccount.management')} />
      <View style={{ gap: spacing.md }}>
        <Button label={t('coachAccount.resetDemo')} variant="outline" onPress={confirmReset} />
        <Button label={t('common.signOut')} variant="danger" onPress={handleSignOut} />
      </View>

      <AppVersion />
    </Screen>
  );
}
