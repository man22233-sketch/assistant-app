import { useEffect } from 'react';
import { I18nManager } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { getDb } from '../src/db';
import { deviceId } from '../src/llm/client';
import { initBilling } from '../src/billing';
import { setupNotifications } from '../src/notifications';
import { LockGate } from '../src/security/LockGate';

// الواجهة من اليمين لليسار. التغيير يظهر بعد إعادة تشغيل التطبيق أول مرة.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_700Bold,
  });

  useEffect(() => {
    // تهيئة قاعدة البيانات قبل عرض أي شاشة
    setupNotifications().catch(() => {});
    getDb()
      .then(async () => { await initBilling(await deviceId()); })
      .catch(() => {})
      .finally(() => { if (loaded) SplashScreen.hideAsync(); });
  }, [loaded]);

  if (!loaded) return null;
  return (
    <LockGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
      </Stack>
    </LockGate>
  );
}
