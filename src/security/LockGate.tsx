import { ReactNode, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, hit, radius, space } from '../theme';
import { t } from '../i18n/ar';
import { getSetting } from '../db/repos';
import { authenticate } from './lock';

const RELOCK_AFTER_MS = 30_000; // يُقفل التطبيق إذا غاب أكثر من 30 ثانية

export function LockGate({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState<boolean | null>(null);
  const leftAt = useRef<number | null>(null);

  const enabled = async () => (await getSetting('biometric_lock', '0')) === '1';
  const unlock = async () => { if (await authenticate(t.lock.reason)) setLocked(false); };

  useEffect(() => {
    enabled().then((on) => { setLocked(on); if (on) unlock(); });
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (st) => {
      if (st !== 'active') { leftAt.current ??= Date.now(); return; }
      const at = leftAt.current;
      leftAt.current = null;
      if (at && Date.now() - at > RELOCK_AFTER_MS && (await enabled())) { setLocked(true); unlock(); }
    });
    return () => sub.remove();
  }, []);

  if (locked === null) return null;
  return (
    <View style={{ flex: 1 }}>
      {/* المحتوى يبقى مركّباً لحفظ ما كتبه المستخدم، لكنه مخفي عن قارئات الشاشة أثناء القفل */}
      <View
        style={{ flex: 1 }}
        importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={locked}
      >
        {children}
      </View>
      {locked && (
        <View style={s.overlay}>
          <Ionicons name="lock-closed" size={44} color={colors.primary} />
          <Text style={s.title}>{t.lock.title}</Text>
          <Pressable style={s.btn} onPress={unlock}>
            <Text style={s.btnText}>{t.lock.unlock}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  btn: { height: hit, paddingHorizontal: space.xl, borderRadius: radius.input, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.bold, fontSize: 16, color: colors.onPrimary },
});
