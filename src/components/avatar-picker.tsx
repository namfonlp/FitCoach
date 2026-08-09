import { useState } from 'react';
import { Alert, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { Avatar, Body, Caption, Row } from '@/components/ui';
import { useT } from '@/i18n';
import { AVATAR_DIR, deletePhoto, persistPhoto } from '@/lib/photos';
import { colors, font, radius, spacing } from '@/theme';

/**
 * Round profile picture with pick / remove actions. Shows the coloured initial
 * until a picture is chosen, which is the same fallback the rest of the app
 * uses for members who never set one.
 */
export function AvatarPicker({
  name,
  avatarIndex,
  photoUri,
  onChange,
  size = 72,
}: {
  name: string;
  avatarIndex: number;
  photoUri?: string;
  onChange: (uri?: string) => void;
  size?: number;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);

  const pick = async (source: 'camera' | 'library') => {
    setBusy(true);
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('photo.permTitle'),
          source === 'camera' ? t('photo.permCamera') : t('photo.permLibrary'),
        );
        return;
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.7,
        allowsEditing: true,
        aspect: [1, 1],
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || result.assets.length === 0) return;

      const stored = persistPhoto(result.assets[0].uri, AVATAR_DIR);
      deletePhoto(photoUri); // replace, don't accumulate orphans
      onChange(stored);
    } catch (e) {
      Alert.alert(t('photo.failTitle'), e instanceof Error ? e.message : t('photo.failBody'));
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    deletePhoto(photoUri);
    onChange(undefined);
  };

  return (
    <Row gap={spacing.lg}>
      <Avatar name={name || '?'} index={avatarIndex} size={size} photoUri={photoUri} />
      <Row gap={spacing.sm} wrap style={{ flex: 1 }}>
        <Pressable onPress={() => pick('library')} disabled={busy} style={action}>
          <Body style={{ ...font.label, color: colors.accent }}>
            {photoUri ? t('photo.change') : t('avatar.choose')}
          </Body>
        </Pressable>
        <Pressable onPress={() => pick('camera')} disabled={busy} style={action}>
          <Body style={{ ...font.label, color: colors.accent }}>{t('photo.take')}</Body>
        </Pressable>
        {photoUri ? (
          <Pressable onPress={remove} style={action}>
            <Body style={{ ...font.label, color: colors.red }}>{t('photo.remove')}</Body>
          </Pressable>
        ) : (
          <Caption>{t('avatar.hint')}</Caption>
        )}
      </Row>
    </Row>
  );
}

const action = {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: radius.pill,
  paddingVertical: 8,
  paddingHorizontal: spacing.md,
  backgroundColor: colors.surface,
};
