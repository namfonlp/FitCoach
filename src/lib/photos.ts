import { Directory, File, Paths } from 'expo-file-system';

export const SCALE_PHOTO_DIR = 'scale-photos';
export const AVATAR_DIR = 'avatars';

const OWNED_DIRS = [SCALE_PHOTO_DIR, AVATAR_DIR];

/**
 * Copies a picked image out of the OS cache into the app's document directory.
 * Cache URIs can be reclaimed by the system at any time, which would leave a
 * saved record pointing at a missing file.
 */
export function persistPhoto(sourceUri: string, folder = SCALE_PHOTO_DIR): string {
  const dir = new Directory(Paths.document, folder);
  if (!dir.exists) dir.create({ intermediates: true });

  const extension = sourceUri.split('.').pop()?.split('?')[0] || 'jpg';
  const name = `${folder}-${Date.now()}.${extension.length > 4 ? 'jpg' : extension}`;
  const destination = new File(dir, name);

  new File(sourceUri).copy(destination);
  return destination.uri;
}

/** Removes a photo the app owns. URIs from elsewhere are left alone. */
export function deletePhoto(uri?: string): void {
  if (!uri || !OWNED_DIRS.some((d) => uri.includes(d))) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // A missing file is already the state we want.
  }
}
