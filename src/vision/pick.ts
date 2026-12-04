import * as ImagePicker from 'expo-image-picker';

export type Picked = { mime: string; data: string };

// جودة 0.5 تكفي للتحليل وتقلل حجم الرفع واستهلاك البيانات
export async function pickImage(source: 'camera' | 'library'): Promise<Picked | null> {
  const perm = source === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;

  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.5 };
  const r = source === 'camera'
    ? await ImagePicker.launchCameraAsync(opts)
    : await ImagePicker.launchImageLibraryAsync(opts);

  const a = r.canceled ? undefined : r.assets[0];
  if (!a?.base64) return null;
  return { mime: a.mimeType ?? 'image/jpeg', data: a.base64 };
}
