import * as ImagePicker from 'expo-image-picker';

/**
 * Lets the technician pick an image from their library.
 *
 * NOTE: the backend expects an already-hosted `fileUrl`/`photoUrl` — there is
 * no upload endpoint yet (see docs/required-apis-gap.md). For now we return the
 * local URI so the flow works end-to-end; wiring a real upload (Cloudinary/S3)
 * is a required backend gap before go-live.
 */
export async function pickImage(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    allowsEditing: true,
  });

  if (result.canceled || !result.assets?.length) return null;
  return result.assets[0].uri;
}
