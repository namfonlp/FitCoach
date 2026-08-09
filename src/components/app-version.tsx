import Constants from 'expo-constants';

import { Body, Caption, Card, Row, SectionHeader } from '@/components/ui';
import { useT } from '@/i18n';
import { font } from '@/theme';

/**
 * App version, read from `app.json` at build time rather than hard-coded, so
 * it cannot drift from what was actually shipped.
 */
export function AppVersion() {
  const t = useT();
  const version = Constants.expoConfig?.version ?? '—';
  const sdk = Constants.expoConfig?.sdkVersion;

  return (
    <>
      <SectionHeader title={t('about.section')} />
      <Card>
        <Row justify="space-between">
          <Body dim>{t('app.name')}</Body>
          <Body style={font.label}>{t('about.version', { version })}</Body>
        </Row>
        {sdk ? <Caption>{t('about.sdk', { sdk })}</Caption> : null}
      </Card>
    </>
  );
}
