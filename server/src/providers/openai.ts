import { Provider, postJson } from './types';

export const openai = (key: string, model: string): Provider => ({
  name: 'openai',
  async chat(messages, system, image) {
    const msgs: any[] = [{ role: 'system', content: system }, ...messages];
    if (image) {
      const last = msgs[msgs.length - 1];
      last.content = [
        { type: 'text', text: last.content },
        { type: 'image_url', image_url: { url: `data:${image.mime};base64,${image.data}` } },
      ];
    }
    const r = await postJson(
      'https://api.openai.com/v1/chat/completions',
      { authorization: `Bearer ${key}` },
      { model, messages: msgs, max_tokens: 1024 }
    );
    return r.choices[0].message.content as string;
  },
});
