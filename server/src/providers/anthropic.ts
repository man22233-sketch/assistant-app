import { Provider, postJson } from './types';

export const anthropic = (key: string, model: string): Provider => ({
  name: 'anthropic',
  async chat(messages, system, image) {
    const msgs: any[] = messages.map((m) => ({ role: m.role, content: m.content }));
    if (image) {
      const last = msgs[msgs.length - 1]; // آخر رسالة للمستخدم
      last.content = [
        { type: 'image', source: { type: 'base64', media_type: image.mime, data: image.data } },
        { type: 'text', text: last.content },
      ];
    }
    const r = await postJson(
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      { model, max_tokens: 1024, system, messages: msgs }
    );
    return (r.content as any[]).filter((b) => b.type === 'text').map((b) => b.text).join('');
  },
});
