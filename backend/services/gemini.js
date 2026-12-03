const GENERATE_CONTENT_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const REQUEST_TIMEOUT_MS = 10000;

async function getChatReply(message, { lessonId, context } = {}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY is missing');

  const response = await fetch(GENERATE_CONTENT_URL, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: 'أجب باللغة العربية البسيطة والمناسبة للمبتدئين. استخدم جملًا قصيرة ومثالًا عند الحاجة.' }],
      },
      contents: [{ role: 'user', parts: [{ text: [
        lessonId === 2 ? 'الدرس: كتابة وتحسين الطلبات.' : 'الدرس: التعرف على الذكاء الاصطناعي.',
        context ? `السياق: ${context}` : '',
        `سؤال المتعلم: ${message}`,
      ].filter(Boolean).join('\n') }] }],
      generationConfig: { maxOutputTokens: 600 },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error('Gemini request failed');

  const { candidates } = await response.json();
  const parts = candidates?.[0]?.content?.parts ?? [];
  const reply = parts
    .filter(part => !part.thought && typeof part.text === 'string')
    .map(part => part.text)
    .join('\n')
    .trim();

  if (!reply) throw new Error('Gemini returned no reply');
  return reply;
}

module.exports = { getChatReply };
