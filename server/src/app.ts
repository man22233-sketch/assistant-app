import express, { NextFunction, Request, Response } from 'express';
import { Provider } from './providers/types';
import { limits } from './middleware/limits';
import { chatRoute } from './routes/chat';

export function createApp(providers: Map<string, Provider>) {
  const app = express();
  app.use(express.json({ limit: '8mb' })); // يتسع لصورة مضغوطة بصيغة base64

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use(limits, chatRoute(providers));

  // JSON معطوب أو حجم زائد أو خطأ غير متوقع: رد موحد دون تسريب تفاصيل داخلية
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err?.status && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({
      error: status === 413 ? 'حجم الطلب كبير جداً' : status === 500 ? 'خطأ في الخادم' : 'طلب غير صالح',
    });
  });
  return app;
}
