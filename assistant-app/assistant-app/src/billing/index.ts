import { Platform } from 'react-native';
import Purchases, { PurchasesPackage } from 'react-native-purchases';

let ready = false;

// معرّف المستخدم في RevenueCat = معرّف الجهاز نفسه، فيطابقه الخادم عند التحقق
export async function initBilling(deviceId: string) {
  if (ready) return;
  const apiKey = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_RC_IOS_KEY : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;
  if (!apiKey) return; // بلا مفتاح تبقى الباقة المجانية فقط
  Purchases.configure({ apiKey, appUserID: deviceId });
  ready = true;
}

export const getPackages = async (): Promise<PurchasesPackage[]> =>
  ready ? (await Purchases.getOfferings()).current?.availablePackages ?? [] : [];

const isPro = (info: { entitlements: { active: Record<string, unknown> } }) => !!info.entitlements.active['pro'];

export async function buy(pkg: PurchasesPackage) {
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return isPro(customerInfo);
}
export async function restore() {
  return isPro(await Purchases.restorePurchases());
}
