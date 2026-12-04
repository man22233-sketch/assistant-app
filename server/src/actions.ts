// يطلب النموذج من الخادم إجراءات عبر كتل <action>{...}</action> في نهاية رده.
// هذا يعمل مع أي مزود دون اعتماد صيغة استدعاء الأدوات الخاصة به.
// كل كتلة تُتحقق هنا بصرامة، وما لا يطابق المخطط يُهمل ولا يصل إلى التطبيق.
export type Action =
  | { type: 'create_task'; title: string; due?: string; priority: 0 | 1 | 2; remind: boolean }
  | { type: 'create_reminder'; title: string; at: string; repeat?: 'daily' | 'weekly' };

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const DAY = 86_400_000;

// يشترط فرق التوقيت صراحة، فلا يفسّر الخادم وقتاً بلا منطقة بتوقيته هو
function instant(v: unknown, now: number, allowPast: boolean): string | null {
  if (typeof v !== 'string' || !ISO_RE.test(v)) return null;
  const t = Date.parse(v);
  if (Number.isNaN(t)) return null;
  if (t > now + 5 * 365 * DAY) return null;
  if (t < now - (allowPast ? 365 * DAY : 60_000)) return null;
  return new Date(t).toISOString();
}

function cleanTitle(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length >= 1 && t.length <= 200 ? t : null;
}

function validate(raw: any, now: number): Action | null {
  if (!raw || typeof raw !== 'object') return null;
  const title = cleanTitle(raw.title);
  if (!title) return null;

  if (raw.type === 'create_reminder') {
    const at = instant(raw.at, now, false);
    if (!at) return null;
    if (raw.repeat === undefined || raw.repeat === null) return { type: 'create_reminder', title, at };
    if (raw.repeat !== 'daily' && raw.repeat !== 'weekly') return null; // لا نحوّل تكراراً مجهولاً إلى مرة واحدة
    return { type: 'create_reminder', title, at, repeat: raw.repeat };
  }

  if (raw.type === 'create_task') {
    let due: string | undefined;
    if (raw.due !== undefined && raw.due !== null) {
      const d = instant(raw.due, now, true);
      if (!d) return null;
      due = d;
    }
    const priority = raw.priority ?? 0;
    if (priority !== 0 && priority !== 1 && priority !== 2) return null;
    return { type: 'create_task', title, ...(due ? { due } : {}), priority, remind: raw.remind === true && !!due };
  }
  return null;
}

export function extractActions(text: string, now: number): { reply: string; actions: Action[] } {
  const re = /<action>([\s\S]*?)<\/action>/g; // جديد في كل استدعاء لتفادي lastIndex المشترك
  const actions: Action[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && actions.length < 5) {
    const body = m[1].trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    try {
      const a = validate(JSON.parse(body), now);
      if (a) actions.push(a);
    } catch { /* كتلة معطوبة: تُهمل */ }
  }
  const reply = text
    .replace(/<action>[\s\S]*?<\/action>/g, '')
    .replace(/<action>[\s\S]*$/, '') // كتلة مبتورة بسبب انقطاع الرد
    .trim();
  return { reply, actions };
}
