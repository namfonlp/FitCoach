import { useState } from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  MemberFormFields,
  emptyMemberForm,
  memberFormFrom,
  yearOffsetFor,
  type MemberFormValues,
} from '@/components/member-form';
import { Button, Caption, EmptyState, Screen } from '@/components/ui';
import { profileOf, userById } from '@/data/selectors';
import { useContentText, useLang, useT } from '@/i18n';
import { useApp } from '@/state/app-context';
import { saveMemberForm } from '@/state/save-member';
import { useSyncedForm } from '@/state/use-synced-form';

/** The coach's view of the same form, with the trainer's note unlocked. */
export default function EditMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, apply } = useApp();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const text = useContentText();

  const memberId = String(id);
  const user = userById(db, memberId);
  const profile = profileOf(db, memberId);
  const yearOffset = yearOffsetFor(lang);

  // Re-read on every render so the form follows the stored record.
  const stored: MemberFormValues = user
    ? memberFormFrom(
        user,
        profile,
        text(profile?.goalKey, profile?.goal ?? ''),
        text(profile?.coachNoteKey, profile?.coachNote ?? ''),
        yearOffset,
      )
    : emptyMemberForm();
  const [values, setValues] = useSyncedForm(stored);
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <Screen title={t('editMember.button')} onBack={router.back}>
        <EmptyState title={t('history.notFoundMember')} />
      </Screen>
    );
  }

  const save = async () => {
    setSaving(true);
    const ok = await saveMemberForm({
      memberId,
      values,
      yearOffset,
      t,
      apply,
      asCoach: true,
    });
    setSaving(false);
    if (!ok) return;

    Alert.alert(
      t('record.savedTitle'),
      t('editMember.saved', { name: values.nickname.trim() }),
    );
    router.back();
  };

  return (
    <Screen
      title={t('editMember.title', { name: user.nickname })}
      onBack={router.back}
      footer={<Button label={t('editMember.save')} onPress={save} loading={saving} />}
    >
      <Caption>{t('editMember.intro')}</Caption>

      <MemberFormFields
        values={values}
        onChange={setValues}
        avatarIndex={user.avatarIndex}
        asCoach
      />
    </Screen>
  );
}
