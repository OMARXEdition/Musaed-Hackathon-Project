const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { createApp } = require('../server');

test('development accepts localhost and configured tunnel origins, while production and cross-site checks stay restrictive', async t => {
  const previous = { NODE_ENV: process.env.NODE_ENV, FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN, SESSION_SECRET: process.env.SESSION_SECRET };
  t.after(() => { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } });
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  process.env.FRONTEND_ORIGIN = 'https://demo.ngrok-free.dev';
  for (const mode of ['development', 'production']) {
    process.env.NODE_ENV = mode;
    const app = createApp({ dbPath: ':memory:' });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173', process.env.FRONTEND_ORIGIN, 'https://untrusted.example']) {
        const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, {
          method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'missing@example.invalid', password: 'test-password' }),
        });
        const allowed = origin === process.env.FRONTEND_ORIGIN || (mode === 'development' && origin.startsWith('http://'));
        assert.equal(response.status, allowed ? 401 : 403, `${mode}: ${origin}`);
      }
      const crossSite = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/logout`, {
        method: 'POST', headers: { Origin: process.env.FRONTEND_ORIGIN, 'Sec-Fetch-Site': 'cross-site' },
      });
      assert.equal(crossSite.status, 403);
    } finally {
      await new Promise(resolve => server.close(resolve));
      app.locals.db.close();
    }
  }
});
