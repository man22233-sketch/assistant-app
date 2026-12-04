import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import type { Img, Provider } from '../src/providers/types';

let lastImage: Img | undefined;
let lastSystem = '';
const fake: Provider = {
  name: 'fake',
  async chat(m, s, img) {
    lastImage = img; lastSystem = s;
    if (m[m.length - 1].content.includes('ذكرني')) {
      const at = new Date(Date.now() + 3_600_000).toISOString();
      return `تمام، سأذكرك.\n<action>{"type":"create_reminder","title":"الدواء","at":"${at}"}</action>`;
    }
    return 'مرحباً';
  },
};
const broken: Provider = { name: 'broken', async chat() { throw new Error('secret upstream detail'); } };

const listen = (providers: Map<string, Provider>) =>
  new Promise<{ server: Server; base: string }>((resolve) => {
    const server = createApp(providers).listen(0, () =>
      resolve({ server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` })
    );
  });

const newId = () => crypto.randomUUID();
const hi = { messages: [{ role: 'user', content: 'مرحبا' }] };
const post = (base: string, body: unknown, id: string | null = newId(), raw = false) =>
  fetch(`${base}/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(id ? { 'x-device-id': id } : {}) },
    body: raw ? (body as string) : JSON.stringify(body),
  });

describe('API', () => {
  let ctx: { server: Server; base: string };
  beforeAll(async () => { ctx = await listen(new Map([['fake', fake]])); });
  afterAll(() => ctx.server.close());

  it('health', async () => {
    const r = await fetch(`${ctx.base}/health`);
    expect(await r.json()).toEqual({ ok: true });
  });

  it('يرفض الطلب بلا معرّف جهاز أو بمعرّف غير صالح', async () => {
    expect((await post(ctx.base, hi, null)).status).toBe(401);
    expect((await post(ctx.base, hi, 'abc')).status).toBe(401);
  });

  it('يرد من المزود', async () => {
    const r = await post(ctx.base, hi);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ reply: 'مرحباً', provider: 'fake', actions: [] });
  });

  it('يرفض الرسائل غير الصالحة', async () => {
    expect((await post(ctx.base, { messages: [] })).status).toBe(400);
    expect((await post(ctx.base, { messages: [{ role: 'assistant', content: 'x' }] })).status).toBe(400);
  });

  it('يرفض الصور بصيغة غير مسموحة ويمرر الصحيحة للمزود', async () => {
    expect((await post(ctx.base, { ...hi, image: { mime: 'application/pdf', data: 'AAAA' } })).status).toBe(400);
    const image = { mime: 'image/png', data: 'AAAA' };
    expect((await post(ctx.base, { ...hi, image })).status).toBe(200);
    expect(lastImage).toEqual(image);
  });

  it('JSON معطوب يعطي 400', async () => {
    expect((await post(ctx.base, '{oops', newId(), true)).status).toBe(400);
  });

  it('يطبق الحد اليومي لكل جهاز على حدة', async () => {
    const id = newId();
    expect((await post(ctx.base, hi, id)).status).toBe(200);
    expect((await post(ctx.base, hi, id)).status).toBe(200);
    const third = await post(ctx.base, hi, id);
    expect(third.status).toBe(429);
    expect((await third.json()).code).toBe('LIMIT');
    expect((await post(ctx.base, hi, newId())).status).toBe(200); // جهاز آخر غير متأثر
  });
});

describe('أخطاء المزود', () => {
  it('502 برسالة عامة دون تسريب التفاصيل', async () => {
    const { server, base } = await listen(new Map([['broken', broken]]));
    const r = await post(base, hi);
    const text = await r.text();
    expect(r.status).toBe(502);
    expect(text).not.toContain('secret upstream detail');
    server.close();
  });

  it('503 عند عدم وجود مزود مفعّل', async () => {
    const { server, base } = await listen(new Map());
    expect((await post(base, hi)).status).toBe(503);
    server.close();
  });
});

describe('الإجراءات عبر /chat', () => {
  it('تعيد الإجراء المتحقق منه وتحذف الكتلة من الرد وتمرر وقت المستخدم للنموذج', async () => {
    const { server, base } = await listen(new Map([['fake', fake]]));
    // الساعة بتوقيت +03:00 تساوي الآن فعلياً
    const clientNow = new Date(Date.now() + 3 * 3_600_000).toISOString().replace(/\.\d{3}Z$/, '+03:00');
    const r = await post(base, { messages: [{ role: 'user', content: 'ذكرني بالدواء' }], clientNow, tz: 'Asia/Riyadh' });
    const j = await r.json();
    expect(j.reply).toBe('تمام، سأذكرك.');
    expect(j.actions).toHaveLength(1);
    expect(j.actions[0]).toMatchObject({ type: 'create_reminder', title: 'الدواء' });
    expect(lastSystem).toContain('Asia/Riyadh');
    expect(lastSystem).toContain(clientNow);
    server.close();
  });

  it('يرفض رسالة محتواها ليس نصاً', async () => {
    const { server, base } = await listen(new Map([['fake', fake]]));
    expect((await post(base, { messages: [{ role: 'user', content: { x: 1 } }] })).status).toBe(400);
    server.close();
  });
});
