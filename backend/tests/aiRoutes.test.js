const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-secret-key';

const db = require('../data/db');
const authRoutes = require('../routes/auth');
const aiRoutes = require('../routes/ai');

const originalFetch = global.fetch;
const originalApiKey = process.env.AI_API_KEY;

let server;
let baseUrl;
let token;
let userId;

async function callApi(path, { method = 'POST', body, authToken } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await originalFetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('AI Routes (/api/chat & /api/evaluate)', () => {
  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use('/api', aiRoutes);

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const reg = await callApi('/api/auth/register', {
      body: { name: 'Moh', email: 'aiuser@example.com', password: 'password123' },
    });
    token = reg.data.token;
    userId = reg.data.user.id;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.AI_API_KEY = originalApiKey;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('requires authentication for /api/chat and /api/evaluate', async () => {
    const chatRes = await callApi('/api/chat', { body: { lessonId: 1, message: 'مرحباً' } });
    assert.equal(chatRes.status, 401);

    const evalRes = await callApi('/api/evaluate', { body: { lessonId: 2, prompt: 'اكتب رداً' } });
    assert.equal(evalRes.status, 401);
  });

  it('returns 404 when lessonId does not exist', async () => {
    const res = await callApi('/api/chat', {
      authToken: token,
      body: { lessonId: 999, message: 'مرحباً' },
    });
    assert.equal(res.status, 404);
  });

  it('returns 503 when AI provider fails', async () => {
    process.env.AI_API_KEY = 'fake-key';
    global.fetch = async () => ({ ok: false, status: 500 });

    const res = await callApi('/api/chat', {
      authToken: token,
      body: { lessonId: 1, message: 'اشرح الرسالة' },
    });
    assert.equal(res.status, 503);
    assert.ok(res.data.error);
  });

  it('evaluates prompt, clamps score, and writes progress idempotently on pass', async () => {
    process.env.AI_API_KEY = 'fake-key';
    process.env.AI_PROVIDER = 'gemini';

    // First pass: AI returns out-of-bounds score 130 -> should clamp to 100
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    score: 130,
                    feedback: 'أحسنت! تعليماتك واضحة ومحددة.',
                    improvementTip: 'يمكنك إضافة تاريخ الموعد.',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const firstEval = await callApi('/api/evaluate', {
      authToken: token,
      body: { lessonId: 2, prompt: 'اكتب رداً قصيراً ورسمياً لتأكيد حضوري' },
    });

    assert.equal(firstEval.status, 200);
    assert.equal(firstEval.data.success, true);
    assert.equal(firstEval.data.score, 100);
    assert.equal(firstEval.data.nextLevel, 3);

    // Second pass with lower passing score (75): must keep 1 row and preserve max score (100)
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    score: 75,
                    feedback: 'جيد.',
                    improvementTip: 'أضف تفاصيل أكثر.',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const secondEval = await callApi('/api/evaluate', {
      authToken: token,
      body: { lessonId: 2, prompt: 'اكتب رداً لتأكيد الموعد' },
    });

    assert.equal(secondEval.status, 200);
    assert.equal(secondEval.data.success, true);
    assert.equal(secondEval.data.score, 75);

    const rows = db
      .prepare('SELECT lesson_id, completed, score FROM user_progress WHERE user_id = ? AND lesson_id = 2')
      .all(userId);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].completed, 1);
    assert.equal(rows[0].score, 100);
  });

  it('returns success=false and nextLevel=null when score is below threshold', async () => {
    process.env.AI_API_KEY = 'fake-key';
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    score: 40,
                    feedback: 'حاول توضيح المطلوب أكثر.',
                    improvementTip: 'اذكر الهدف من الرد.',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const res = await callApi('/api/evaluate', {
      authToken: token,
      body: { lessonId: 1, prompt: 'رد' },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, false);
    assert.equal(res.data.score, 40);
    assert.equal(res.data.nextLevel, null);

    const rows = db
      .prepare('SELECT * FROM user_progress WHERE user_id = ? AND lesson_id = 1')
      .all(userId);
    assert.equal(rows.length, 0);
  });
});
