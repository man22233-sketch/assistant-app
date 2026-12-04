export type Msg = { role: 'user' | 'assistant'; content: string };
export type Img = { mime: string; data: string }; // base64 بدون بادئة data:

export interface Provider {
  name: string;
  chat(messages: Msg[], system: string, image?: Img): Promise<string>;
}

export async function postJson(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<any>;
}
