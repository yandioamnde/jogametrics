/* Google Gemini (a Google AI Studio key) as the other AI provider, next to Anthropic.
   GEMINI_API_KEY switches it on and takes precedence; GEMINI_MODEL picks the model.
   Same rules as for Anthropic: the key stays on the server, and the server builds every prompt. */
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';

export const aiProvider = env => (env.GEMINI_API_KEY ? 'google' : env.ANTHROPIC_API_KEY ? 'anthropic' : '');
export const geminiModel = env => env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const fail = (message, code = 502) => Object.assign(new Error(message), { code });

/* returns { text, model } */
export async function askGemini({ env, system, parts, schema, thinking, timeout, fetchImpl = fetch }) {
  const model = geminiModel(env);
  const generationConfig = {
    maxOutputTokens: 16000,
    ...(thinking && /^gemini-3/.test(model) ? { thinkingConfig: { thinkingLevel: thinking } } : {}), // older models reject this field
    ...(schema ? { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } } } : {}),
  };
  const r = await fetchImpl(API + encodeURIComponent(model) + ':generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts }], generationConfig }),
    signal: AbortSignal.timeout(timeout),
  });
  if (!r.ok) {
    const why = await r.json().then(j => String(j.error?.status || '').slice(0, 40)).catch(() => '');
    throw fail(`model request failed ${r.status} ${why}`.trim(), r.status === 429 ? 503 : 502);
  }
  const j = await r.json();
  const c = (j.candidates || [])[0];
  if (j.promptFeedback?.blockReason || !c) throw fail('refused');
  if (c.finishReason === 'MAX_TOKENS') throw fail('truncated');
  if (c.finishReason && c.finishReason !== 'STOP') throw fail('refused ' + String(c.finishReason).slice(0, 40));
  const text = (c.content?.parts || []).filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('\n').trim();
  if (!text) throw fail('empty reply');
  return { text, model: String(j.modelVersion || model).slice(0, 60) };
}
