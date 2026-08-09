import { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';

import {
  MemberFormFields,
  composeBirthDate,
  emptyMemberForm,
  yearOffsetFor,
  type MemberFormValues,
} from '@/components/member-form';
import { Button, Caption, Screen } from '@/components/ui';
import { api } from '@/data/api';
import { memberUsers } from '@/data/selectors';
import { useLang, useT } from '@/i18n';
import { useApp } from '@/state/app-context';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AddMemberScreen() {
  const { db, apply } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const yearOffset = yearOffsetFor(lang);

  const [values, setValues] = useState<MemberFormValues>(emptyMemberForm);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!values.name.trim() || !values.nickname.trim()) {
      Alert.alert(t('addMember.errName'), t('addMember.errNameBody'));
      return;
    }
    if (!EMAIL_PATTERN.test(values.email.trim())) {
      Alert.alert(t('addMember.errEmail'), t('addMember.errEmailBody'));
      return;
    }
    if (await api.emailTaken(values.email)) {
      Alert.alert(t('addMember.errEmailTaken'), t('addMember.errEmailTakenBody'));
      return;
    }

    const birthDate = composeBirthDate(values, yearOffset);
    if (!birthDate) {
      Alert.alert(t('profile.errBirth'), t('profile.errBirthBody'));
      return;
    }

    const heightCm = Number(values.height);
    if (!heightCm || heightCm < 80 || heightCm > 250) {
      Alert.alert(t('addMember.errHeight'), t('profile.errHeightBody'));
      return;
    }

    setSaving(true);
    await apply(
      api.createMember({
        name: values.name,
        nickname: values.nickname,
        email: values.email,
        photoUri: values.photoUri,
        gender: values.gender,
        birthDate,
        heightCm,
        phone: values.phone,
        goal: values.goal,
        coachNote: values.coachNote,
        status: values.status,
        joinedAt: values.joinedAt,
        expiresAt: values.expiresAt || undefined,
      }),
    );
    setSaving(false);
    Alert.alert(
      t('addMember.addedTitle'),
      t('addMember.addedBody', {
        name: values.nickname.trim(),
        email: values.email.trim().toLowerCase(),
      }),
    );
    router.back();
  };

  return (
    <Screen
      title={t('addMember.title')}
      onBack={router.back}
      footer={<Button label={t('addMember.submit')} onPress={save} loading={saving} />}
    >
      <Caption>{t('addMember.intro')}</Caption>

      <MemberFormFields
        values={values}
        onChange={setValues}
        avatarIndex={memberUsers(db).length}
        asCoach
      />
    </Screen>
  );
}
