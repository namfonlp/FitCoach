import { Alert } from 'react-native';

import {
  composeBirthDate,
  type MemberFormValues,
} from '@/components/member-form';
import { api } from '@/data/api';
import type { Translate } from '@/i18n';
import type { Database } from '@/types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Shared validation + write path for the member profile form, used by both the
 * member editing themselves and the coach editing them. Returns false and
 * shows the reason when something does not check out.
 */
export async function saveMemberForm({
  memberId,
  values,
  yearOffset,
  t,
  apply,
  /** Membership fields and the coach's note are only written by the coach. */
  asCoach,
}: {
  memberId: string;
  values: MemberFormValues;
  yearOffset: number;
  t: Translate;
  apply: (op: Promise<Database>) => Promise<void>;
  asCoach: boolean;
}): Promise<boolean> {
  if (!values.name.trim() || !values.nickname.trim()) {
    Alert.alert(t('addMember.errName'), t('addMember.errNameBody'));
    return false;
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    Alert.alert(t('addMember.errEmail'), t('addMember.errEmailBody'));
    return false;
  }
  if (await api.emailTaken(values.email, memberId)) {
    Alert.alert(t('addMember.errEmailTaken'), t('addMember.errEmailTakenBody'));
    return false;
  }

  const birthDate = composeBirthDate(values, yearOffset);
  if (!birthDate) {
    Alert.alert(t('profile.errBirth'), t('profile.errBirthBody'));
    return false;
  }

  const heightCm = Number(values.height);
  if (!heightCm || heightCm < 80 || heightCm > 250) {
    Alert.alert(t('profile.errHeight'), t('profile.errHeightBody'));
    return false;
  }

  if (asCoach && values.expiresAt && values.expiresAt <= values.joinedAt) {
    Alert.alert(t('membership.errExpireBeforeStart'));
    return false;
  }

  await apply(
    api.updateUser(memberId, {
      name: values.name.trim(),
      nameKey: undefined,
      nickname: values.nickname.trim(),
      nicknameKey: undefined,
      email: values.email.trim().toLowerCase(),
      photoUri: values.photoUri,
    }),
  );

  await apply(
    api.updateProfile(memberId, {
      gender: values.gender,
      birthDate,
      heightCm,
      phone: values.phone.trim(),
      goal: values.goal.trim(),
      // Once it is their own wording, the demo translation key no longer applies.
      goalKey: undefined,
      ...(asCoach
        ? {
            coachNote: values.coachNote.trim(),
            coachNoteKey: undefined,
            status: values.status,
            joinedAt: values.joinedAt,
            expiresAt: values.expiresAt || undefined,
          }
        : {}),
    }),
  );

  return true;
}
