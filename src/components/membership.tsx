import { View } from 'react-native';

import { Badge, Body, Caption, Card, Divider, Row } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { formatDate, formatDateLong } from '@/lib/date';
import {
  MEMBERSHIP_COLOR,
  MEMBERSHIP_LABEL_KEY,
  daysLeft,
  membershipDays,
  membershipState,
} from '@/lib/membership';
import { colors, font, spacing } from '@/theme';
import type { MemberProfile } from '@/types';

/** Compact state pill for list rows and headers. */
export function MembershipBadge({ profile }: { profile?: MemberProfile }) {
  const t = useT();
  const state = membershipState(profile);
  return (
    <Badge label={t(MEMBERSHIP_LABEL_KEY[state])} color={MEMBERSHIP_COLOR[state]} />
  );
}

/** Start date, end date and how long is left — the same card for both roles. */
export function MembershipCard({ profile }: { profile?: MemberProfile }) {
  const t = useT();
  const lang = useLang();

  const state = membershipState(profile);
  const left = daysLeft(profile);
  const days = membershipDays(profile);

  return (
    <Card style={{ gap: spacing.md }}>
      <Row justify="space-between">
        <Caption>{t('membership.statusLabel')}</Caption>
        <Body style={{ ...font.h3, color: MEMBERSHIP_COLOR[state] }}>
          {t(MEMBERSHIP_LABEL_KEY[state])}
        </Body>
      </Row>

      <Divider />

      <Row justify="space-between">
        <Caption>{t('membership.startDate')}</Caption>
        <Body style={font.label}>
          {profile ? formatDateLong(profile.joinedAt, lang) : '—'}
        </Body>
      </Row>

      <Row justify="space-between">
        <Caption>{t('membership.expireDate')}</Caption>
        <Body style={font.label}>
          {profile?.expiresAt ? formatDateLong(profile.expiresAt, lang) : t('membership.noExpiry')}
        </Body>
      </Row>

      <View style={{ gap: 2 }}>
        {left !== null ? (
          <Caption style={{ color: MEMBERSHIP_COLOR[state] }}>
            {left >= 0
              ? t('membership.daysLeft', { n: left })
              : t('membership.daysOver', { n: Math.abs(left) })}
          </Caption>
        ) : null}
        {days !== null ? <Caption>{t('membership.memberFor', { n: days })}</Caption> : null}
      </View>
    </Card>
  );
}

/** Warning strip shown to the member when their membership needs attention. */
export function MembershipBanner({ profile }: { profile?: MemberProfile }) {
  const t = useT();
  const state = membershipState(profile);
  if (state === 'active') return null;

  const left = daysLeft(profile) ?? 0;
  const message =
    state === 'inactive'
      ? t('membership.inactiveBanner')
      : state === 'expired'
        ? t('membership.expiredBanner', { n: Math.abs(left) })
        : t('membership.expiringBanner', { n: left });

  return (
    <Card style={{ borderColor: MEMBERSHIP_COLOR[state] }}>
      <Row gap={spacing.sm}>
        <Badge
          label={t(MEMBERSHIP_LABEL_KEY[state])}
          color={MEMBERSHIP_COLOR[state]}
          filled={state !== 'inactive'}
        />
        <Body style={{ flex: 1, color: colors.text }} dim>
          {message}
        </Body>
      </Row>
    </Card>
  );
}
