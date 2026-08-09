import { useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { Body, Caption, Card, Row } from '@/components/ui';
import { useT } from '@/i18n';
import { deletePhoto, persistPhoto } from '@/lib/photos';
import { colors, font, radius, spacing } from '@/theme';

/**
 * Attaches a photo of the scale readout to a weigh-in. Offers the camera and
 * the gallery, and keeps a copy the app controls.
 */
export function PhotoPicker({
  uri,
  onChange,
  label,
}: {
  uri?: string;
  onChange: (uri?: string) => void;
  /** Pass an empty string to render without a label. */
  label?: string;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const heading = label ?? t('photo.label');

  const handle = async (source: 'camera' | 'library') => {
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
        allowsEditing: false,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled || result.assets.length === 0) return;

      const stored = persistPhoto(result.assets[0].uri);
      deletePhoto(uri); // replace, don't accumulate orphans
      onChange(stored);
    } catch (e) {
      Alert.alert(t('photo.failTitle'), e instanceof Error ? e.message : t('photo.failBody'));
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = () => {
    Alert.alert(t('photo.removeTitle'), t('photo.removeBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deletePhoto(uri);
          onChange(undefined);
        },
      },
    ]);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {heading ? (
        <Body dim style={font.label}>
          {heading}
        </Body>
      ) : null}

      {uri ? (
        <View style={{ gap: spacing.sm }}>
          <Image
            source={{ uri }}
            style={{
              width: '100%',
              height: 240,
              borderRadius: radius.md,
              backgroundColor: colors.surfaceAlt,
            }}
            resizeMode="contain"
          />
          <Row gap={spacing.sm}>
            <Pressable
              onPress={() => handle('library')}
              disabled={busy}
              style={[s.action, { flex: 1 }]}
            >
              <Body style={{ ...font.label, color: colors.accent }}>{t('photo.change')}</Body>
            </Pressable>
            <Pressable onPress={confirmRemove} style={[s.action, { flex: 1 }]}>
              <Body style={{ ...font.label, color: colors.red }}>{t('photo.remove')}</Body>
            </Pressable>
          </Row>
        </View>
      ) : (
        <Card tone="alt" style={{ gap: spacing.md, alignItems: 'center' }}>
          <Caption style={{ textAlign: 'center' }}>{t('photo.hint')}</Caption>
          <Row gap={spacing.sm}>
            <Pressable onPress={() => handle('camera')} disabled={busy} style={s.action}>
              <Body style={{ ...font.label, color: colors.accent }}>{t('photo.take')}</Body>
            </Pressable>
            <Pressable onPress={() => handle('library')} disabled={busy} style={s.action}>
              <Body style={{ ...font.label, color: colors.accent }}>{t('photo.choose')}</Body>
            </Pressable>
          </Row>
        </Card>
      )}
    </View>
  );
}

const s = {
  action: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    alignItems: 'center' as const,
    backgroundColor: colors.surface,
  },
};
