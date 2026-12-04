import { Router } from 'express';
import { Provider, Msg, Img } from '../providers/types';
import { systemPrompt } from '../providers';

export function chatRoute(providers: Map<string, Provider>) {
  const r = Router();

  r.post('/chat', async (req, res) => {
    const { messages, image, provider } = req.body as { messages?: Msg[]; image?: Img; provider?: string };

    if (!Array.isArray(messages) || !messages.length || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'رسائل غير صالحة' });
    }
    if (image && (!/^image\/(jpeg|png|webp|gif)$/.test(image.mime) || typeof image.data !== 'string')) {
      return res.status(400).json({ error: 'صورة غير صالحة' });
    }

    const p = providers.get(provider ?? process.env.DEFAULT_PROVIDER ?? 'anthropic') ?? [...providers.values()][0];
    if (!p) return res.status(503).json({ error: 'لا يوجد مزود مفعّل على الخادم' });

    try {
      const reply = await p.chat(messages.slice(-30), systemPrompt(), image);
      res.json({ reply, provider: p.name });
    } catch (e) {
      console.error(p.name, (e as Error).message); // لا نُرجع تفاصيل المزود للعميل
      res.status(502).json({ error: 'تعذر الحصول على رد من النموذج' });
    }
  });

  return r;
}
