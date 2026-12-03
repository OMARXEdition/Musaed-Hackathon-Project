const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { createApp } = require('../server');
const { createAdmin } = require('../scripts/createAdmin');

test('admin dashboard rejects unauthorized users, protects email data, and checks permissions on every request', async t => {
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  const app = createApp({ dbPath: ':memory:' });
  const db = app.locals.db;
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function request(route, body, cookie) {
    const response = await fetch(base + route, {
      method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0], cache: response.headers.get('cache-control') };
  }
  assert.equal((await request('/admin/dashboard')).status, 401);
  assert.equal((await request('/admin/dashboard', null, 'musaed.sid=forged')).status, 401);
  const regular = await request('/auth/register', { email: 'learner@example.com', password: 'sample-password' });
  assert.equal(regular.status, 201);
  const denied = await request('/admin/dashboard?userId=2&isAdmin=true', null, regular.cookie);
  assert.equal(denied.status, 403);
  assert.deepEqual(Object.keys(denied.data), ['error']);
  const elevated = await request('/auth/register', { email: 'forged@example.com', password: 'sample-password', role: 'admin' });
  assert.equal(elevated.status, 400);
  const adminId = createAdmin(db, 'admin@example.com', 'unique-admin-password');
  assert.throws(() => createAdmin(db, 'learner@example.com', 'unique-admin-password'), /already exists/);
  assert.notEqual(db.prepare('SELECT password_hash FROM users WHERE id = ?').get(adminId).password_hash, 'unique-admin-password');
  const admin = await request('/auth/login', { email: 'admin@example.com', password: 'unique-admin-password' });
  assert.equal(admin.status, 200);
  const dashboard = await request('/admin/dashboard', null, admin.cookie);
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.cache, 'no-store');
  assert.deepEqual(dashboard.data, { totalUsers: 2, users: [
    { id: String(regular.data.user.id), email: 'learner@example.com' },
    { id: String(adminId), email: 'admin@example.com' },
  ] });
  db.prepare('DELETE FROM admin_users WHERE user_id = ?').run(adminId);
  assert.equal((await request('/admin/dashboard', null, admin.cookie)).status, 403);
  db.prepare('INSERT INTO admin_users (user_id) VALUES (?)').run(adminId);
  await request('/auth/logout', {}, admin.cookie);
  assert.equal((await request('/admin/dashboard', null, admin.cookie)).status, 401);
});
