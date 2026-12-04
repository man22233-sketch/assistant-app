import * as LocalAuthentication from 'expo-local-authentication';

export async function canUseBiometrics() {
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}

// رمز الجهاز مسموح كبديل حتى لا يُحبس المستخدم إذا تعذرت البصمة
export async function authenticate(reason: string) {
  const r = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: 'إلغاء',
    fallbackLabel: 'استخدم رمز الجهاز',
  });
  return r.success;
}
