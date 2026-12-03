const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-secret-key';

const db = require('../data/db');
const authRoutes = require('../routes/auth');

let server;
let baseUrl;

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('Auth & SQLite Integration', () => {
  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('registers a new user with hashed password and returns JWT', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Mohammed', email: 'Moh@Example.com', password: 'secret123' },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.user.email, 'moh@example.com');
    assert.equal(res.data.user.name, 'Mohammed');
    assert.ok(res.data.token);
    assert.equal(res.data.user.password_hash, undefined);

    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('moh@example.com');
    assert.ok(row);
    assert.notEqual(row.password_hash, 'secret123');
    assert.ok(row.password_hash.startsWith('$2'));
  });

  it('rejects duplicate email registration with 409', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Other', email: 'moh@example.com', password: 'secret123' },
    });

    assert.equal(res.status, 409);
    assert.ok(res.data.error);
  });

  it('rejects invalid email or short password with 400', async () => {
    const badEmail = await request('/api/auth/register', {
      method: 'POST',
      body: { email: 'not-an-email', password: 'secret123' },
    });
    assert.equal(badEmail.status, 400);

    const shortPass = await request('/api/auth/register', {
      method: 'POST',
      body: { email: 'valid@example.com', password: '123' },
    });
    assert.equal(shortPass.status, 400);
  });

  it('logs in registered user and accesses protected /api/auth/me', async () => {
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'moh@example.com', password: 'secret123' },
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.data.token);

    const meRes = await request('/api/auth/me', {
      token: loginRes.data.token,
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.email, 'moh@example.com');
  });

  it('rejects wrong password and unauthorized /api/auth/me', async () => {
    const badLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'moh@example.com', password: 'wrongpassword' },
    });
    assert.equal(badLogin.status, 401);

    const unauthMe = await request('/api/auth/me');
    assert.equal(unauthMe.status, 401);
  });

  it('logs out cleanly', async () => {
    const res = await request('/api/auth/logout', { method: 'POST' });
    assert.equal(res.status, 200);
    assert.ok(res.data.message);
  });
});
