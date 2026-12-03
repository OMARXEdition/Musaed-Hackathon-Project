const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { createApp } = require('../server');

test('chat requires a session and follows the lesson API contract', async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'musaed-chat-'));
  const previousSecret = process.env.SESSION_SECRET;
  const previousKey = process.env.GEMINI_API_KEY;
  const originalFetch = global.fetch;
  process.env.SESSION_SECRET = 'disposable-test-secret-for-chat-route';
  process.env.GEMINI_API_KEY = 'disposable-test-key';
  const app = createApp({ dbPath: path.join(directory, 'chat.sqlite') });
  const server = app.listen(0);
  t.after(() => {
    server.closeAllConnections(); server.close(); app.locals.db.close();
    rmSync(directory, { recursive: true, force: true });
    global.fetch = originalFetch;
    if (previousSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previousSecret;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  });

  const sent = [];
  let providerReply = 'إجابة تعليمية';
  global.fetch = async (url, options) => {
    if (String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      sent.push(JSON.parse(options.body));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: providerReply }] } }] }), {
        status: 200, headers: { 'content-type': 'application/json' },
      });
    }
    return originalFetch(url, options);
  };
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (url, body, cookie) => originalFetch(`${base}${url}`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });

  const message = { lessonId: 1, message: 'اشرح لي الذكاء الاصطناعي', context: 'رسالة عن موعد' };
  const anonymous = await post('/api/chat', message);
  assert.equal(anonymous.status, 401);
  assert.equal(typeof (await anonymous.json()).error, 'string');

  const register = await post('/api/auth/register', { email: 'chat@example.test', password: 'TestPassword123!' });
  assert.equal(register.status, 201);
  const cookie = register.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/api/chat', { ...message, lessonId: 3 }, cookie)).status, 400);
  assert.equal((await post('/api/chat', { lessonId: 1, message: '' }, cookie)).status, 400);
  assert.equal((await post('/api/chat', { ...message, context: 5 }, cookie)).status, 400);

  const response = await post('/api/chat', message, cookie);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.reply, 'إجابة تعليمية');
  assert.equal(typeof payload.learningTip, 'string');
  assert.ok(payload.learningTip.length > 0);
  assert.ok(Array.isArray(payload.suggestedActions) && payload.suggestedActions.length > 0);
  assert.equal(sent.length, 1);
  const requestText = JSON.stringify(sent[0]);
  assert.equal(requestText.includes('chat@example.test'), false);
  assert.equal(requestText.includes('TestPassword123!'), false);
  assert.equal(requestText.includes(cookie), false);
  assert.equal(app.locals.db.prepare('SELECT COUNT(*) AS count FROM user_progress').get().count, 0);

  const secondLesson = await post('/api/chat', { lessonId: 2, message: 'اكتب طلبًا واضحًا' }, cookie);
  assert.equal(secondLesson.status, 200);
  assert.equal(typeof (await secondLesson.json()).learningTip, 'string');
  providerReply = '';
  const malformed = await post('/api/chat', message, cookie);
  assert.equal(malformed.status, 503);
  assert.equal(typeof (await malformed.json()).error, 'string');

  delete process.env.GEMINI_API_KEY;
  const unavailable = await post('/api/chat', message, cookie);
  assert.equal(unavailable.status, 503);
  assert.equal(typeof (await unavailable.json()).error, 'string');
});
