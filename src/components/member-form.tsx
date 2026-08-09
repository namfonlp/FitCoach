import { View } from 'react-native';

import { AvatarPicker } from '@/components/avatar-picker';
import { DatePicker, PAST_PRESETS } from '@/components/date-picker';
import { Body, Button, Card, Chip, Field, Row, SectionHeader } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { addDays, parseISO, todayISO } from '@/lib/date';
import { font, spacing } from '@/theme';
import type { Gender, MemberProfile, MemberStatus, User } from '@/types';

/** Handy lengths for a membership term, in days from today. */
const EXPIRY_PRESETS = [30, 90, 180, 365];

/**
 * Everything a member record holds, as plain strings. Kept flat so the same
 * field set can back the add screen, the member's own profile and the coach's
 * edit screen without three copies of the markup.
 */
export type MemberFormValues = {
  name: string;
  nickname: string;
  email: string;
  photoUri?: string;
  gender: Gender;
  day: string;
  month: string;
  year: string;
  height: string;
  phone: string;
  goal: string;
  coachNote: string;
  status: MemberStatus;
  /** Membership start; `expiresAt` empty means open-ended. */
  joinedAt: string;
  expiresAt: string;
};

/** Buddhist era for Thai, common era for English. */
export function yearOffsetFor(lang: 'th' | 'en'): number {
  return lang === 'th' ? 543 : 0;
}

export function emptyMemberForm(): MemberFormValues {
  return {
    name: '',
    nickname: '',
    email: '',
    gender: 'female',
    day: '',
    month: '',
    year: '',
    height: '',
    phone: '',
    goal: '',
    coachNote: '',
    status: 'active',
    joinedAt: todayISO(),
    expiresAt: addDays(todayISO(), 365),
  };
}

export function memberFormFrom(
  user: User,
  profile: MemberProfile | undefined,
  goalText: string,
  coachNoteText: string,
  yearOffset: number,
): MemberFormValues {
  const birth = profile ? parseISO(profile.birthDate) : null;
  return {
    name: user.name,
    nickname: user.nickname,
    email: user.email,
    photoUri: user.photoUri,
    gender: profile?.gender ?? 'female',
    day: birth ? String(birth.getDate()) : '',
    month: birth ? String(birth.getMonth() + 1) : '',
    year: birth ? String(birth.getFullYear() + yearOffset) : '',
    height: profile ? String(profile.heightCm) : '',
    phone: profile?.phone ?? '',
    goal: goalText,
    coachNote: coachNoteText,
    status: profile?.status ?? 'active',
    joinedAt: profile?.joinedAt ?? todayISO(),
    expiresAt: profile?.expiresAt ?? '',
  };
}

/** Turns the day/month/year fields into `YYYY-MM-DD`, or null if unusable. */
export function composeBirthDate(values: MemberFormValues, yearOffset: number): string | null {
  const d = Number(values.day);
  const m = Number(values.month);
  const y = Number(values.year) - yearOffset;
  if (!d || !m || !y || d < 1 || d > 31 || m < 1 || m > 12 || y < 1900) return null;
  return `${y}-${`${m}`.padStart(2, '0')}-${`${d}`.padStart(2, '0')}`;
}

export function MemberFormFields({
  values,
  onChange,
  avatarIndex,
  /**
   * Membership dates, the on/off switch and the trainer's note are the
   * trainer's business; members see them read-only elsewhere.
   */
  asCoach = false,
}: {
  values: MemberFormValues;
  onChange: (next: MemberFormValues) => void;
  avatarIndex: number;
  asCoach?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const set = <K extends keyof MemberFormValues>(key: K, value: MemberFormValues[K]) =>
    onChange({ ...values, [key]: value });

  return (
    <>
      <SectionHeader title={t('avatar.section')} />
      <Card>
        <AvatarPicker
          name={values.nickname || values.name}
          avatarIndex={avatarIndex}
          photoUri={values.photoUri}
          onChange={(uri) => set('photoUri', uri)}
        />
      </Card>

      <SectionHeader title={t('profile.personalInfo')} />
      <Card style={{ gap: spacing.lg }}>
        <Field
          label={t('addMember.name')}
          value={values.name}
          onChangeText={(v) => set('name', v)}
          placeholder={t('addMember.namePlaceholder')}
        />
        <Field
          label={t('profile.nickname')}
          value={values.nickname}
          onChangeText={(v) => set('nickname', v)}
          placeholder={t('addMember.nicknamePlaceholder')}
        />
        <Field
          label={t('addMember.email')}
          value={values.email}
          onChangeText={(v) => set('email', v)}
          placeholder={t('addMember.emailPlaceholder')}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <View style={{ gap: spacing.sm }}>
          <Body dim style={font.label}>
            {t('profile.gender')}
          </Body>
          <Row gap={spacing.sm}>
            <Chip
              label={t('profile.female')}
              selected={values.gender === 'female'}
              onPress={() => set('gender', 'female')}
            />
            <Chip
              label={t('profile.male')}
              selected={values.gender === 'male'}
              onPress={() => set('gender', 'male')}
            />
          </Row>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Body dim style={font.label}>
            {t('profile.birthDate')}
          </Body>
          <Row gap={spacing.sm}>
            <View style={{ flex: 1 }}>
              <Field
                label={t('profile.day')}
                value={values.day}
                onChangeText={(v) => set('day', v)}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label={t('profile.month')}
                value={values.month}
                onChangeText={(v) => set('month', v)}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1.4 }}>
              <Field
                label={t('profile.year')}
                value={values.year}
                onChangeText={(v) => set('year', v)}
                keyboardType="number-pad"
              />
            </View>
          </Row>
        </View>

        <Field
          label={t('profile.height')}
          value={values.height}
          onChangeText={(v) => set('height', v)}
          keyboardType="number-pad"
          suffix="cm"
          hint={t('profile.heightHint')}
        />
        <Field
          label={t('profile.phone')}
          value={values.phone}
          onChangeText={(v) => set('phone', v)}
          keyboardType="phone-pad"
        />
        <Field
          label={t('profile.myGoal')}
          value={values.goal}
          onChangeText={(v) => set('goal', v)}
          placeholder={t('profile.goalPlaceholder')}
          multiline
        />
        {asCoach ? (
          <Field
            label={t('member.coachNote')}
            value={values.coachNote}
            onChangeText={(v) => set('coachNote', v)}
            placeholder={t('assign.notePlaceholder')}
            multiline
          />
        ) : null}
      </Card>

      {asCoach ? (
        <>
          <SectionHeader title={t('membership.section')} />
          <Card style={{ gap: spacing.lg }}>
            <View style={{ gap: spacing.sm }}>
              <Body dim style={font.label}>
                {t('membership.statusLabel')}
              </Body>
              <Row gap={spacing.sm}>
                <Chip
                  label={t('membership.active')}
                  selected={values.status === 'active'}
                  onPress={() => set('status', 'active')}
                />
                <Chip
                  label={t('membership.inactive')}
                  selected={values.status === 'inactive'}
                  onPress={() => set('status', 'inactive')}
                />
              </Row>
            </View>

            <DatePicker
              label={t('membership.startDate')}
              value={values.joinedAt}
              onChange={(v) => set('joinedAt', v)}
              presets={PAST_PRESETS}
            />

            {values.expiresAt ? (
              <>
                <DatePicker
                  label={t('membership.expireDate')}
                  value={values.expiresAt}
                  onChange={(v) => set('expiresAt', v)}
                  presets={EXPIRY_PRESETS}
                />
                <Button
                  label={t('membership.clearExpiry')}
                  size="sm"
                  variant="outline"
                  onPress={() => set('expiresAt', '')}
                />
              </>
            ) : (
              <View style={{ gap: spacing.sm }}>
                <Body dim style={font.label}>
                  {t('membership.expireDate')}
                </Body>
                <Body>{t('membership.noExpiry')}</Body>
                <Button
                  label={t('membership.setExpiry')}
                  size="sm"
                  variant="outline"
                  onPress={() => set('expiresAt', addDays(todayISO(), 365))}
                />
              </View>
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}
