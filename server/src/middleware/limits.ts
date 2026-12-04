import { NextFunction, Request, Response } from 'express';

// عدّاد يومي في الذاكرة. المرحلة 4: استبداله بقاعدة بيانات + التحقق من الاشتراك.
const usage = new Map<string, { day: string; count: number }>();
const today = () => new Date().toISOString().slice(0, 10);

// المرحلة 4: التحقق من إيصال الاشتراك
const isPaid = (_deviceId: string) => false;

export function limits(req: Request, res: Response, next: NextFunction) {
  const id = req.header('x-device-id') ?? '';
  if (!/^[0-9a-f-]{20,64}$/i.test(id)) return res.status(401).json({ error: 'جهاز غير معروف' });
  (req as any).deviceId = id;

  if (!isPaid(id)) {
    const max = Number(process.env.FREE_DAILY_LIMIT ?? 20);
    const u = usage.get(id);
    const cur = u && u.day === today() ? u : { day: today(), count: 0 };
    if (cur.count >= max) {
      return res.status(429).json({ error: 'انتهى حدك اليومي المجاني. رقِّ اشتراكك للمتابعة.', code: 'LIMIT' });
    }
    cur.count++;
    usage.set(id, cur);
  }
  next();
}
