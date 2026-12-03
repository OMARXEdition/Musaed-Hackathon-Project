const DEFAULT_TIMEOUT_MS = 15000;
const MAX_INPUT_LENGTH = 2000;
const PASS_SCORE_THRESHOLD = 60;

function createAiError(message, statusCode = 500, code = 'AI_ERROR') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

// Why: Validate and bound user input before calling the AI provider to prevent empty calls and abuse.
function validateText(value, fieldLabel = 'النص') {
  if (!value || typeof value !== 'string' || !value.trim()) {
    throw createAiError(`يرجى إدخال ${fieldLabel} قبل الإرسال`, 400, 'INVALID_INPUT');
  }
  const trimmed = value.trim();
  if (trimmed.length > MAX_INPUT_LENGTH) {
    throw createAiError(`${fieldLabel} طويل جداً (الحد الأقصى ${MAX_INPUT_LENGTH} حرف)`, 400, 'INPUT_TOO_LONG');
  }
  return trimmed;
}

// Why: Clamp AI-returned scores on the backend so scores are always guaranteed within [0, 100].
function clampScore(rawScore) {
  const numeric = Number(rawScore);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(numeric)));
}

// Why: LLMs occasionally wrap JSON in markdown code fences; strip fences and extract the JSON object safely.
function extractJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw createAiError('لم يرد الذكاء الاصطناعي بإجابة صالحة', 503, 'AI_INVALID_RESPONSE');
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // Fall through to structured error
      }
    }
    throw createAiError('تعذر قراءة رد الذكاء الاصطناعي بصيغة منظمة', 503, 'AI_INVALID_JSON');
  }
}

// Why: Keep API keys exclusively on the server and enforce a timeout via AbortController so slow providers never hang requests.
async function callProvider(systemPrompt, userPrompt, { jsonMode = true } = {}) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw createAiError('خدمة الذكاء الاصطناعي غير متاحة حالياً', 503, 'AI_NOT_CONFIGURED');
  }

  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === 'openai') {
      const model = process.env.AI_MODEL || 'gpt-4o-mini';
      const body = {
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.4,
      };
      if (jsonMode) {
        body.response_format = { type: 'json_object' };
      }

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw createAiError('خدمة الذكاء الاصطناعي غير متاحة مؤقتاً، حاول مرة أخرى', 503, 'AI_PROVIDER_ERROR');
      }

      const data = await res.json();
      return data?.choices?.[0]?.message?.content || '';
    }

    const model = process.env.AI_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.4,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw createAiError('خدمة الذكاء الاصطناعي غير متاحة مؤقتاً، حاول مرة أخرى', 503, 'AI_PROVIDER_ERROR');
    }

    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (err) {
    if (err.name === 'AbortError') {
      throw createAiError('استغرق الذكاء الاصطناعي وقتاً طويلاً للرد، حاول مجدداً', 503, 'AI_TIMEOUT');
    }
    if (err.code) {
      throw err;
    }
    throw createAiError('تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً', 503, 'AI_NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
  }
}

// Why: Lesson-aware chat matching API.md v1.1 contract; never sends user credentials or IDs to the AI provider.
async function chat({ lesson, message, context = '' }) {
  const cleanMessage = validateText(message, 'الرسالة');
  const cleanContext = typeof context === 'string' ? context.trim().slice(0, MAX_INPUT_LENGTH) : '';

  const systemPrompt = `أنت "مُساعد"، رفيق تعليمي ودود يعلّم المبتدئين استخدام الذكاء الاصطناعي بالعربية البسيطة، ويفهم الفصحى واللهجات العربية.
أنت الآن تساعد المستخدم داخل الدرس: "${lesson.title}"
هدف الدرس: "${lesson.objective}"
أرجع كائن JSON فقط بهذه الحقول بالضبط:
{
  "reply": "إجابة واضحة ومبسطة بالعربية تجيب عن طلب المستخدم",
  "learningTip": "نصيحة تعليمية قصيرة تساعد المبتدئ على كتابة أوامر أفضل",
  "suggestedActions": ["اقتراح خطوة تالية 1", "اقتراح خطوة تالية 2"]
}`;

  const userPrompt = [
    cleanContext ? `السياق/الرسالة المرجعية: ${cleanContext}` : null,
    `رسالة المستخدم: ${cleanMessage}`,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await callProvider(systemPrompt, userPrompt, { jsonMode: true });
  const parsed = extractJson(raw);

  return {
    reply: parsed.reply || '',
    learningTip: parsed.learningTip || '',
    suggestedActions: Array.isArray(parsed.suggestedActions) ? parsed.suggestedActions : [],
  };
}

// Why: Backend determines pass/fail and clamps score [0..100] so the frontend cannot spoof lesson completion.
async function evaluatePrompt({ lesson, prompt, context = '', totalLessons = 3 }) {
  const cleanPrompt = validateText(prompt, 'الأمر');
  const cleanContext = typeof context === 'string' ? context.trim().slice(0, MAX_INPUT_LENGTH) : '';

  const systemPrompt = `أنت "مُساعد"، مقيم تعليمي لأوامر (Prompts) المبتدئين باللغة العربية.
قيّم أمر المستخدم بناءً على:
- الدرس: "${lesson.title}"
- هدف الدرس: "${lesson.objective}"
- الوضوح، تحديد المطلوب، وملاءمته للسياق.
أرجع كائن JSON فقط بهذه الحقول بالضبط:
{
  "score": 85,
  "feedback": "تقييم مشجع وواضح بالعربية",
  "improvementTip": "نصيحة عملية قصيرة لتحسين الأمر"
}`;

  const userPrompt = [
    cleanContext ? `السياق: ${cleanContext}` : null,
    `أمر المستخدم: ${cleanPrompt}`,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await callProvider(systemPrompt, userPrompt, { jsonMode: true });
  const parsed = extractJson(raw);

  const score = clampScore(parsed.score);
  const success = score >= PASS_SCORE_THRESHOLD;
  const nextLevel = success && lesson.id < totalLessons ? lesson.id + 1 : null;

  return {
    success,
    score,
    feedback: parsed.feedback || (success ? 'أحسنت! تعليماتك واضحة.' : 'محاولة جيدة، حاول توضيح طلبك أكثر.'),
    improvementTip: parsed.improvementTip || '',
    nextLevel,
  };
}

module.exports = {
  chat,
  evaluatePrompt,
  clampScore,
  extractJson,
  PASS_SCORE_THRESHOLD,
};
