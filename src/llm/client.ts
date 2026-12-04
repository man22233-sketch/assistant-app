import { API_URL } from '../config';
import { getSetting, setSetting } from '../db/repos';
import { uid } from '../db';

export type ChatMsg = { role: 'user' | 'assistant'; content: string };
export type Image = { mime: string; data: string };

// معرّف الجهاز المجهول لحدود الاستخدام (المرحلة 4: يُربط بالإيصال)
async function deviceId() {
  let id = await getSetting('device_id', '');
  if (!id) { id = uid(); await setSetting('device_id', id); }
  return id;
}

export async function askAssistant(history: ChatMsg[], image?: Image): Promise<string> {
  const provider = await getSetting('provider', ''); // فارغ = الافتراضي في الخادم
  const res = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-id': await deviceId() },
    body: JSON.stringify({ messages: history.slice(-30), image, provider: provider || undefined }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'تعذر الحصول على رد. تحقق من الاتصال وحاول مرة أخرى.');
  return json.reply as string;
}
