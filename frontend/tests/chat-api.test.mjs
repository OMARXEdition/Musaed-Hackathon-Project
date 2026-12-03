import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('chat client sends the lesson request with the session cookie', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  const originalFetch = globalThis.fetch;
  try {
    const { sendChat } = await vite.ssrLoadModule('/src/services/api.js');
    let sent;
    globalThis.fetch = async (url, options) => {
      sent = { url, options };
      return new Response(JSON.stringify({ reply: 'رد', learningTip: 'نصيحة', suggestedActions: ['أعد المحاولة'] }), {
        status: 200, headers: { 'content-type': 'application/json' },
      });
    };
    const result = await sendChat(1, 'ما هو الذكاء الاصطناعي؟', 'درس البداية');
    assert.equal(sent.url, '/api/chat');
    assert.equal(sent.options.credentials, 'include');
    assert.deepEqual(JSON.parse(sent.options.body), {
      lessonId: 1, message: 'ما هو الذكاء الاصطناعي؟', context: 'درس البداية',
    });
    assert.equal(result.reply, 'رد');
  } finally {
    globalThis.fetch = originalFetch;
    await vite.close();
  }
});
