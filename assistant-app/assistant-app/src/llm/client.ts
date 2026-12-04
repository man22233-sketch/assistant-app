import { API_URL } from '../config';
import { getSetting, setSetting } from '../db/repos';
import { uid } from '../db';
import type { Action } from '../assistant/actions';
import { localIso, timeZone } from '../assistant/time';

export type ChatMsg = { role: 'user' | 'assistant'; content: string };
export type Image = { mime: string; data: string };

// معرّف الجهاز المجهول لحدود الاستخدام ولربط الاشتراك
export async function deviceId() {
  let id = await getSetting('device_id', '');
  if (!id) { id = uid(); await setSetting('device_id', id); }
  return id;
}

export async function askAssistant(
  history: ChatMsg[],
  image?: Image
): Promise<{ reply: string; actions: Action[] }> {
  const provider = await getSetting('provider', ''); // فارغ = الافتراضي في الخادم
  const res = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-id': await deviceId() },
    body: JSON.stringify({
      messages: history.slice(-30),
      image,
      provider: provider || undefined,
      clientNow: localIso(new Date()),
      tz: timeZone(),
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(json.error ?? 'تعذر الحصول على رد. تحقق من الاتصال وحاول مرة أخرى.'), {
      code: json.code as string | undefined,
    });
  }
  return { reply: json.reply as string, actions: (json.actions ?? []) as Action[] };
}
