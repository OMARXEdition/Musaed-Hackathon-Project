const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

test('SQLite cookie sessions survive restart, rotate at login, expire and revoke at logout', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'musaed-auth-'));
  const dbPath = path.join(directory, 'auth.db');
  const cwd = path.resolve(__dirname, '..');
  execFileSync(process.execPath, ['scripts/database.js', 'migrate', dbPath], { cwd });
  const db = new Database(dbPath);
  const secret = randomBytes(32).toString('hex');
  let child;
  let base;
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode) return;
    const stopped = once(child, 'exit');
    child.kill();
    await stopped;
  }
  t.after(async () => {
    await stop();
    db.close();
    for (const file of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, file));
    fs.rmdirSync(directory);
  });
  async function start(production = false) {
    // Report the port assigned by the OS from the real server entry point.
    const bootstrap = `const net = require('node:net');
      const listen = net.Server.prototype.listen;
      net.Server.prototype.listen = function (...args) {
        this.once('listening', () => process.send(this.address().port));
        return listen.apply(this, args);
      };
      require('./server').createApp().listen(0);`;
    child = spawn(process.execPath, ['-e', bootstrap], {
      cwd, stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
      env: { ...process.env, PORT: '0', DB_PATH: dbPath, SESSION_SECRET: secret,
        FRONTEND_ORIGIN: 'http://localhost:5173', TRUST_PROXY: 'loopback',
        NODE_ENV: production ? 'production' : 'test' },
    });
    const [port] = await once(child, 'message', { signal: AbortSignal.timeout(5000) });
    base = 'http://127.0.0.1:' + port + '/api/auth';
  }
  function request(route, body, cookie, extra = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    if (cookie) headers.Cookie = cookie;
    return fetch(base + route, {
      method: route === '/me' ? 'GET' : 'POST', headers, body: JSON.stringify(body),
    });
  }
  const account = { email: '  TEST@example.COM ', password: 'sample-password' };
  const cookieOf = res => res.headers.get('set-cookie').split(';')[0];
  await start();
  assert.equal((await request('/me')).status, 401);
  assert.equal((await request('/register', { email: 'invalid', password: 'short' })).status, 400);
  assert.equal((await request('/register', account, null, { Origin: 'https://other.example' })).status, 403);
  const registered = await request('/register', account, null, { Origin: 'http://localhost:5173' });
  assert.equal(registered.status, 201);
  assert.equal(registered.headers.get('access-control-allow-credentials'), 'true');
  assert.match(registered.headers.get('set-cookie'), /HttpOnly/i);
  assert.match(registered.headers.get('set-cookie'), /SameSite=Lax/i);
  const first = cookieOf(registered);
  const row = db.prepare('SELECT * FROM users').get();
  assert.ok(await bcrypt.compare(account.password, row.password_hash));
  const user = { id: String(row.id), email: 'test@example.com' };
  assert.deepEqual(await registered.json(), { message: 'تم إنشاء الحساب بنجاح', user });
  assert.deepEqual(await (await request('/me', undefined, first)).json(), user);
  assert.equal((await request('/register', { ...account, email: user.email })).status, 409);
  assert.equal((await request('/login', { ...account, password: 'incorrect' })).status, 401);
  const login = await request('/login', account, first);
  assert.equal(login.status, 200);
  assert.deepEqual(await login.json(), { message: 'تم تسجيل الدخول بنجاح', user });
  const second = cookieOf(login);
  assert.notEqual(second, first);
  assert.equal((await request('/me', undefined, first)).status, 401);
  await stop();
  await start();
  assert.deepEqual(await (await request('/me', undefined, second)).json(), user);
  const logout = await request('/logout', {}, second);
  assert.equal(logout.status, 200);
  assert.deepEqual(await logout.json(), { message: 'تم تسجيل الخروج بنجاح' });
  assert.match(logout.headers.get('set-cookie'), /musaed\.sid=;/);
  assert.equal((await request('/me', undefined, second)).status, 401);
  await stop();
  await start(true);
  const secure = await request('/login', account, null, { 'X-Forwarded-Proto': 'https' });
  assert.match(secure.headers.get('set-cookie'), /; Secure/i);
  db.prepare('UPDATE auth_sessions SET expires = 0').run();
  assert.equal((await request('/me', undefined, cookieOf(secure))).status, 401);
});
