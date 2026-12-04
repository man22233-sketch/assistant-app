import { Router } from 'express';
import { Provider, Msg, Img } from '../providers/types';
import { systemPrompt, timeContext } from '../prompt';
import { extractActions } from '../actions';

const validMsg = (m: any): m is Msg =>
  m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.length <= 20_000;

export function chatRoute(providers: Map<string, Provider>) {
  const r = Router();

  r.post('/chat', async (req, res) => {
    const { messages, image, provider, clientNow, tz } = req.body as {
      messages?: Msg[]; image?: Img; provider?: string; clientNow?: unknown; tz?: unknown;
    };

    if (!Array.isArray(messages) || !messages.length || !messages.every(validMsg) || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'رسائل غير صالحة' });
    }
    if (image && (!/^image\/(jpeg|png|webp|gif)$/.test(image.mime) || typeof image.data !== 'string')) {
      return res.status(400).json({ error: 'صورة غير صالحة' });
    }

    const p = providers.get(provider ?? process.env.DEFAULT_PROVIDER ?? 'anthropic') ?? [...providers.values()][0];
    if (!p) return res.status(503).json({ error: 'لا يوجد مزود مفعّل على الخادم' });

    try {
      const raw = await p.chat(messages.slice(-30), systemPrompt(timeContext(clientNow, tz)), image);
      const { reply, actions } = extractActions(raw, Date.now());
      if (!reply && !actions.length) throw new Error('empty reply');
      res.json({ reply: reply || 'تم.', provider: p.name, actions });
    } catch (e) {
      console.error(p.name, (e as Error).message); // لا نُرجع تفاصيل المزود للعميل
      res.status(502).json({ error: 'تعذر الحصول على رد من النموذج' });
    }
  });

  return r;
}
