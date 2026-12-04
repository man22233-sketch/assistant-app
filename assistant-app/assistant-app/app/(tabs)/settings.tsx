import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, hit, radius, space } from '../../src/theme';
import { t } from '../../src/i18n/ar';
import { getSetting, setSetting } from '../../src/db/repos';
import { authenticate, canUseBiometrics } from '../../src/security/lock';

function ToggleRow({ label, k, beforeChange }: { label: string; k: string; beforeChange?: (v: boolean) => Promise<boolean> }) {
  const [on, setOn] = useState(false);
  useEffect(() => { getSetting(k, '0').then((v) => setOn(v === '1')); }, [k]);
  return (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Switch
        value={on}
        onValueChange={async (v) => {
          if (beforeChange && !(await beforeChange(v))) return;
          setOn(v);
          setSetting(k, v ? '1' : '0');
        }}
        trackColor={{ true: colors.primary, false: colors.line }}
      />
    </View>
  );
}

// نتحقق من الهوية عند التفعيل والإيقاف حتى لا يُلغي القفلَ من أمسك الهاتف مفتوحاً
async function guardBiometric(v: boolean) {
  if (v && !(await canUseBiometrics())) { Alert.alert(t.lock.notAvailable); return false; }
  return authenticate(t.lock.confirm);
}

export default function Settings() {
  const router = useRouter();
  return (
    <View style={s.root}>
      <View style={s.group}>
        <ToggleRow label={t.settings.voiceReply} k="voice_reply" />
        <ToggleRow label={t.settings.biometric} k="biometric_lock" beforeChange={guardBiometric} />
        <Pressable style={s.row} onPress={() => router.push('/paywall')}>
          <Text style={s.label}>{t.settings.plan}</Text>
          <Ionicons name="chevron-back" size={20} color={colors.muted} />
        </Pressable>
      </View>
      <Text style={s.note}>{t.settings.privacy}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: space.lg, gap: space.lg },
  group: { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line },
  row: { minHeight: hit + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, gap: space.md },
  label: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.ink, textAlign: 'left' },
  note: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center' },
});
