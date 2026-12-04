import { Provider } from './types';
import { anthropic } from './anthropic';
import { openai } from './openai';
import { gemini } from './gemini';

// المزودون المفعّلون = من لديهم مفتاح في البيئة
export function loadProviders(): Map<string, Provider> {
  const e = process.env;
  const map = new Map<string, Provider>();
  if (e.ANTHROPIC_API_KEY) map.set('anthropic', anthropic(e.ANTHROPIC_API_KEY, e.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5'));
  if (e.OPENAI_API_KEY) map.set('openai', openai(e.OPENAI_API_KEY, e.OPENAI_MODEL ?? 'gpt-4o'));
  if (e.GEMINI_API_KEY) map.set('gemini', gemini(e.GEMINI_API_KEY, e.GEMINI_MODEL ?? 'gemini-2.0-flash'));
  return map;
}

export const systemPrompt = () =>
  `أنت مساعد شخصي ذكي يعمل على هاتف المستخدم. أجب بلغة المستخدم، وبالعربية افتراضياً، بإيجاز ووضوح لأن الشاشة صغيرة. ` +
  `إن طُلب منك تذكير أو مهمة فاذكر ما فهمته من الوقت والعنوان بوضوح. التاريخ اليوم: ${new Date().toISOString().slice(0, 10)}.`;
