const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const aiService = require('../services/aiService');

const originalFetch = global.fetch;
const originalApiKey = process.env.AI_API_KEY;
const originalProvider = process.env.AI_PROVIDER;

const sampleLesson = {
  id: 2,
  title: 'كتابة الأوامر وتحسينها',
  objective: 'كتابة تعليمات واضحة',
};

describe('AI Service', () => {
  afterEach(() => {
    global.fetch = originalFetch;
    process.env.AI_API_KEY = originalApiKey;
    process.env.AI_PROVIDER = originalProvider;
  });

  it('extractJson handles markdown-wrapped JSON', () => {
    const parsed = aiService.extractJson('```json\n{"reply":"مرحباً","learningTip":"نصيحة"}\n```');
    assert.equal(parsed.reply, 'مرحباً');
    assert.equal(parsed.learningTip, 'نصيحة');
  });

  it('clampScore bounds values to [0, 100]', () => {
    assert.equal(aiService.clampScore(150), 100);
    assert.equal(aiService.clampScore(-20), 0);
    assert.equal(aiService.clampScore(87.6), 88);
    assert.equal(aiService.clampScore('bad'), 0);
  });

  it('rejects empty message with 400', async () => {
    await assert.rejects(
      () => aiService.chat({ lesson: sampleLesson, message: '   ' }),
      (err) => err.statusCode === 400 && err.code === 'INVALID_INPUT'
    );
  });

  it('throws AI_NOT_CONFIGURED (503) when AI_API_KEY is missing', async () => {
    delete process.env.AI_API_KEY;
    await assert.rejects(
      () => aiService.chat({ lesson: sampleLesson, message: 'اشرح الرسالة' }),
      (err) => err.statusCode === 503 && err.code === 'AI_NOT_CONFIGURED'
    );
  });

  it('returns lesson-aware chat response from Gemini', async () => {
    process.env.AI_API_KEY = 'fake-key';
    process.env.AI_PROVIDER = 'gemini';

    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    reply: 'موعدك يوم الأحد الساعة العاشرة صباحاً.',
                    learningTip: 'استخدام تعليمات واضحة يساعدك في الحصول على إجابة أفضل.',
                    suggestedActions: ['اكتب رداً على الرسالة', 'اشرحها بطريقة أبسط'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const result = await aiService.chat({
      lesson: sampleLesson,
      message: 'اشرح لي الرسالة بلغة بسيطة',
      context: 'لديك موعد يوم الأحد',
    });

    assert.equal(result.reply, 'موعدك يوم الأحد الساعة العاشرة صباحاً.');
    assert.ok(result.learningTip);
    assert.deepEqual(result.suggestedActions, ['اكتب رداً على الرسالة', 'اشرحها بطريقة أبسط']);
  });
});
