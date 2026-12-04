// التحقق من الاشتراك عبر RevenueCat، وهو يتحقق من إيصالات Apple وGoogle نيابة عنا.
// الاستحقاق (entitlement) المطلوب اسمه: pro
const cache = new Map<string, { paid: boolean; at: number }>();
const TTL = 5 * 60_000;

export async function isPaid(id: string): Promise<boolean> {
  const key = process.env.RC_SECRET_KEY;
  if (!key) return false;

  const c = cache.get(id);
  if (c && Date.now() - c.at < TTL) return c.paid;

  try {
    const r = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(id)}`, {
      headers: { authorization: `Bearer ${key}` },
    });
    if (!r.ok) throw new Error(String(r.status));
    const j: any = await r.json();
    const e = j.subscriber?.entitlements?.pro;
    const paid = !!e && (e.expires_date === null || new Date(e.expires_date).getTime() > Date.now());
    cache.set(id, { paid, at: Date.now() });
    return paid;
  } catch (err) {
    console.error('billing check failed:', (err as Error).message);
    return c?.paid ?? false; // عند الفشل نعتمد آخر حالة معروفة، وإلا الباقة المجانية
  }
}
