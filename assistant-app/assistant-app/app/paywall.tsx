import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { PurchasesPackage } from 'react-native-purchases';
import { colors, fonts, hit, radius, space } from '../src/theme';
import { t } from '../src/i18n/ar';
import { buy, getPackages, restore } from '../src/billing';

export default function Paywall() {
  const router = useRouter();
  const [pkgs, setPkgs] = useState<PurchasesPackage[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    getPackages().then(setPkgs).catch(() => { setPkgs([]); setMsg(t.paywall.loadError); });
  }, []);

  const onBuy = async (p: PurchasesPackage) => {
    setBusy(true); setMsg(null);
    try { if (await buy(p)) router.back(); }
    catch (e: any) { if (!e?.userCancelled) setMsg(t.paywall.buyError); }
    finally { setBusy(false); }
  };
  const onRestore = async () => {
    setBusy(true); setMsg(null);
    try { if (await restore()) router.back(); else setMsg(t.paywall.nothingToRestore); }
    catch { setMsg(t.paywall.buyError); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content}>
      <Text style={s.title}>{t.paywall.title}</Text>
      {t.paywall.features.map((f) => <Text key={f} style={s.feature}>{f}</Text>)}

      {pkgs === null ? <ActivityIndicator color={colors.primary} style={{ marginTop: space.xl }} /> : null}
      {pkgs?.length === 0 && !msg ? <Text style={s.muted}>{t.paywall.none}</Text> : null}
      {pkgs?.map((p) => (
        <Pressable key={p.identifier} style={s.plan} onPress={() => onBuy(p)} disabled={busy}>
          <Text style={s.planName}>{p.product.title}</Text>
          <Text style={s.planPrice}>{p.product.priceString}</Text>
        </Pressable>
      ))}

      {msg ? <Text style={s.error}>{msg}</Text> : null}
      <Pressable style={s.link} onPress={onRestore} disabled={busy}><Text style={s.linkText}>{t.paywall.restore}</Text></Pressable>
      <Pressable style={s.link} onPress={() => router.back()}><Text style={s.linkText}>{t.paywall.close}</Text></Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingTop: 64, gap: space.md },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink, textAlign: 'left' },
  feature: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: colors.ink, textAlign: 'left' },
  muted: { fontFamily: fonts.regular, color: colors.muted, textAlign: 'center' },
  plan: { minHeight: hit + 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, borderRadius: radius.card, backgroundColor: colors.primary, marginTop: space.sm },
  planName: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.onPrimary, textAlign: 'left' },
  planPrice: { fontFamily: fonts.bold, fontSize: 16, color: colors.onPrimary },
  error: { fontFamily: fonts.medium, color: colors.urgent, textAlign: 'center' },
  link: { height: hit, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: fonts.medium, fontSize: 15, color: colors.muted },
});
