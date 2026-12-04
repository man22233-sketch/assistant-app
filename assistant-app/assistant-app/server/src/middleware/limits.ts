import { NextFunction, Request, Response } from 'express';
import { isPaid } from '../billing';
import { tryConsume } from '../db';

const today = () => new Date().toISOString().slice(0, 10);

export async function limits(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.header('x-device-id') ?? '';
    if (!/^[0-9a-f-]{20,64}$/i.test(id)) return res.status(401).json({ error: 'جهاز غير معروف' });

    const paid = await isPaid(id);
    const max = Number(paid ? process.env.PAID_DAILY_LIMIT ?? 500 : process.env.FREE_DAILY_LIMIT ?? 20);

    if (!tryConsume(id, today(), max)) {
      return res.status(429).json({
        error: paid ? 'وصلت إلى الحد اليومي. يتجدد غداً.' : 'انتهى حدك اليومي المجاني. رقِّ اشتراكك للمتابعة.',
        code: paid ? 'LIMIT_PAID' : 'LIMIT',
      });
    }
    next();
  } catch (e) {
    next(e);
  }
}
