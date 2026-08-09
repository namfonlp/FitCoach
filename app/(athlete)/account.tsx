import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppVersion } from '@/components/app-version';
import { BodyStatusCard } from '@/components/body-status';
import { LanguageToggle } from '@/components/language-toggle';
import { MembershipCard } from '@/components/membership';
import {
  MemberFormFields,
  emptyMemberForm,
  memberFormFrom,
  yearOffsetFor,
  type MemberFormValues,
} from '@/components/member-form';
import {
  Body,
  Button,
  Caption,
  Card,
  Divider,
  Row,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { latestMetricOf, profileOf } from '@/data/selectors';
import { useContentText, useLang, useT } from '@/i18n';
import { bodyLevelFromFatPct } from '@/lib/body-level';
import { age, formatDateLong } from '@/lib/date';
import { metricValue } from '@/lib/metrics';
import { useApp } from '@/state/app-context';
import { saveMemberForm } from '@/state/save-member';
import { useBodyTarget } from '@/state/use-summary-prefs';
import { useSyncedForm } from '@/state/use-synced-form';
import { font, spacing } from '@/theme';

export default function AthleteAccountScreen() {
  const { db, session, apply, signOut } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const text = useContentText();

  const memberId = session?.id ?? '';
  const profile = profileOf(db, memberId);
  const yearOffset = yearOffsetFor(lang);

  const latest = latestMetricOf(db, memberId);
  const bmi = latest ? metricValue(latest, 'bmi', profile?.heightCm) : null;
  const {
    level: targetLevel,
    targetContext,
    setLevel: setTargetLevel,
  } = useBodyTarget(memberId);

  // Rebuilt from the database on every render, so a change made by the coach —
  // or by this member on another screen — lands here too.
  const stored: MemberFormValues = session
    ? memberFormFrom(
        session,
        profile,
        text(profile?.goalKey, profile?.goal ?? ''),
        text(profile?.coachNoteKey, profile?.coachNote ?? ''),
        yearOffset,
      )
    : emptyMemberForm();
  const [values, setValues] = useSyncedForm(stored);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const ok = await saveMemberForm({
      memberId,
      values,
      yearOffset,
      t,
      apply,
      asCoach: false,
    });
    setSaving(false);
    if (ok) Alert.alert(t('record.savedTitle'), t('profile.savedBody'));
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <Screen footer={<Button label={t('profile.save')} onPress={save} loading={saving} />}>
      <Card>
        <Row gap={spacing.md}>
          <View style={{ flex: 1, gap: 2 }}>
            <Body style={font.h3}>{values.name}</Body>
            <Caption>{values.email}</Caption>
            {profile ? (
              <Caption>
                {t('profile.startedOn', {
                  age: age(profile.birthDate),
                  date: formatDateLong(profile.joinedAt, lang),
                })}
              </Caption>
            ) : null}
          </View>
        </Row>
      </Card>

      <SectionHeader title={t('membership.section')} />
      <MembershipCard profile={profile} />

      <SectionHeader title={t('level.section')} />
      <BodyStatusCard
        bmi={bmi}
        bodyFatPct={latest?.bodyFatPct}
        fatLevel={
          latest?.bodyFatPct !== undefined
            ? bodyLevelFromFatPct(latest.bodyFatPct, profile?.gender)
            : undefined
        }
        weightKg={latest?.weightKg}
        heightCm={profile?.heightCm}
        target={targetLevel}
        targetContext={targetContext}
        onChangeTarget={setTargetLevel}
      />

      <SectionHeader title={t('common.language')} />
      <Card>
        <LanguageToggle />
      </Card>

      {profile?.coachNote ? (
        <Card tone="accent">
          <Caption>{t('profile.coachNote')}</Caption>
          <Body>{text(profile.coachNoteKey, profile.coachNote)}</Body>
        </Card>
      ) : null}

      <MemberFormFields
        values={values}
        onChange={setValues}
        avatarIndex={session?.avatarIndex ?? 0}
      />

      <SectionHeader title={t('profile.accountSection')} />
      <Card style={{ gap: spacing.md }}>
        <Caption>{t('profile.dataNote')}</Caption>
        <Divider />
        <Button label={t('common.signOut')} variant="danger" onPress={handleSignOut} />
      </Card>

      <AppVersion />
    </Screen>
  );
}
