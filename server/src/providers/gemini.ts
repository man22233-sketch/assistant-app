import { Provider, postJson } from './types';

export const gemini = (key: string, model: string): Provider => ({
  name: 'gemini',
  async chat(messages, system, image) {
    const contents: any[] = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    if (image) {
      contents[contents.length - 1].parts.push({ inlineData: { mimeType: image.mime, data: image.data } });
    }
    const r = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { 'x-goog-api-key': key },
      { systemInstruction: { parts: [{ text: system }] }, contents }
    );
    return (r.candidates[0].content.parts as any[]).map((p) => p.text ?? '').join('');
  },
});
