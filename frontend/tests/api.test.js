import { test } from 'node:test';
import assert from 'node:assert/strict';
import { completeSafetyQuiz, evaluatePrompt, getLesson, sendChat } from '../src/services/api.js';

test('chat surfaces provider failures instead of returning a demo reply', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'خدمة الذكاء الاصطناعي غير متاحة الآن.' }, { status: 503 }));
  await assert.rejects(sendChat(1, 'رسالة', ''), error => error.status === 503 && error.message.includes('غير متاحة'));
});

test('safety submission sends the answer to the server with cookies and no client user ID or grade', async t => {
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, options };
    return Response.json({ success: false, feedback: 'حاول مجددًا', completedLessons: [], completionPercentage: 0 });
  });
  const result = await completeSafetyQuiz('trust-summary');
  assert.equal(result.success, false);
  assert.equal(sent.url, '/api/progress/complete');
  assert.equal(sent.options.credentials, 'include');
  assert.deepEqual(JSON.parse(sent.options.body), { lessonId: 3, answerId: 'trust-summary' });
});

test('chat and evaluation use the documented lesson context and propagate server results', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body), credentials: options.credentials });
    return Response.json(url.endsWith('/chat') ? { reply: 'رد المساعد' } : { success: false, score: 60 });
  });
  assert.equal((await sendChat(2, 'طلب واضح', 'رسالة الموعد')).reply, 'رد المساعد');
  assert.equal((await evaluatePrompt(2, 'طلب واضح', 'رسالة الموعد')).success, false);
  assert.deepEqual(calls, [
    { url: '/api/chat', body: { lessonId: 2, message: 'طلب واضح', context: 'رسالة الموعد' }, credentials: 'include' },
    { url: '/api/evaluate', body: { lessonId: 2, prompt: 'طلب واضح', context: 'رسالة الموعد' }, credentials: 'include' },
  ]);
});

test('missing evaluation produces an unavailable error rather than successful completion', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('Not Found', { status: 404 }));
  await assert.rejects(evaluatePrompt(1, 'طلب', 'مثال'), error => error.status === 404 && error.message.includes('لم يتم تسجيل إكمال الدرس'));
});

test('lesson detail loads from the API and aborted navigation is preserved', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, '/api/lessons/3');
    return Response.json({ id: 3, instructions: 'شرح طويل\n\nفقرة ثانية' });
  });
  assert.equal((await getLesson(3)).instructions, 'شرح طويل\n\nفقرة ثانية');
  t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('Aborted', 'AbortError'); });
  await assert.rejects(getLesson(1), { name: 'AbortError' });
});
