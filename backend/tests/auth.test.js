const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { createApp } = require('../server');

test('email/password registration, persistent cookie sessions, and logout', async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'musaed-auth-'));
  const dbPath = path.join(directory, 'auth.sqlite');
  let app = createApp({ dbPath });
  let server = app.listen(0);
  const base = () => `http://127.0.0.1:${server.address().port}`;
  const request = (route, options) => fetch(`${base()}${route}`, options);
  const post = (route, body, cookie, headers = {}) => request(route, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
    body: JSON.stringify(body),
  });
  t.after(() => { server.closeAllConnections(); server.close(); app.locals.db.close(); rmSync(directory, { recursive: true, force: true }); });

  const invalid = await post('/api/auth/register', { email: 'bad', password: 'short' });
  assert.equal(invalid.status, 400);
  assert.equal(typeof (await invalid.json()).error, 'string');

  const registered = await post('/api/auth/register', {
    email: '  TEST@Example.com  ', password: 'ExamplePassword123!', username: 'ignored',
  });
  assert.equal(registered.status, 201);
  const registration = await registered.json();
  assert.equal(registration.user.email, 'test@example.com');
  assert.equal(typeof registration.user.id, 'string');
  assert.equal(typeof registration.message, 'string');
  assert.equal('password_hash' in registration.user, false);
  assert.equal('token' in registration, false);
  const setCookie = registered.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  const cookie = setCookie.split(';')[0];
  assert.equal((await request('/api/auth/me')).status, 401);
  const me = await request('/api/auth/me', { headers: { cookie } });
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), registration.user);

  const duplicate = await post('/api/auth/register', { email: 'test@example.com', password: 'ExamplePassword123!' });
  assert.equal(duplicate.status, 409);
  assert.equal(typeof (await duplicate.json()).error, 'string');

  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  app.locals.db.close();
  app = createApp({ dbPath });
  server = app.listen(0);
  const resumed = await request('/api/auth/me', { headers: { cookie } });
  assert.equal(resumed.status, 200);
  assert.deepEqual(await resumed.json(), registration.user);

  const logout = await post('/api/auth/logout', {}, cookie);
  assert.equal(logout.status, 200);
  assert.equal(typeof (await logout.json()).message, 'string');
  assert.equal((await request('/api/auth/me', { headers: { cookie } })).status, 401);

  const badLogin = await post('/api/auth/login', { email: 'TEST@example.com', password: 'wrong' });
  assert.equal(badLogin.status, 401);
  assert.equal(typeof (await badLogin.json()).error, 'string');
  const blockedOrigin = await post('/api/auth/login',
    { email: 'test@example.com', password: 'ExamplePassword123!' }, null,
    { origin: 'https://other.example' });
  assert.equal(blockedOrigin.status, 403);
  const allowedOrigin = await post('/api/auth/login',
    { email: 'test@example.com', password: 'ExamplePassword123!' }, null,
    { origin: 'http://localhost:5173' });
  assert.equal(allowedOrigin.status, 200);
  assert.equal(allowedOrigin.headers.get('access-control-allow-credentials'), 'true');
  const login = await post('/api/auth/login', { email: 'TEST@example.com', password: 'ExamplePassword123!' });
  assert.equal(login.status, 200);
  assert.deepEqual((await login.json()).user, registration.user);
  assert.match(login.headers.get('set-cookie'), /HttpOnly/i);
  const loginCookie = login.headers.get('set-cookie').split(';')[0];
  app.locals.db.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = ?')
    .run(Date.now() - 1, registration.user.id);
  assert.equal((await request('/api/auth/me', { headers: { cookie: loginCookie } })).status, 401);

  const previousEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const productionLogin = await post('/api/auth/login',
      { email: 'test@example.com', password: 'ExamplePassword123!' });
    assert.equal(productionLogin.status, 200);
    assert.match(productionLogin.headers.get('set-cookie'), /Secure/i);
  } finally {
    if (previousEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv;
  }
});
