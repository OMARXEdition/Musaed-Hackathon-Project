const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-secret-key';

const db = require('../data/db');
const authRoutes = require('../routes/auth');
const progressRoutes = require('../routes/progress');

let server;
let baseUrl;
let tokenUser1;
let tokenUser2;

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

describe('User Progress API', () => {
  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use('/api/progress', progressRoutes);

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const u1 = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'User1', email: 'u1@example.com', password: 'password1' },
    });
    tokenUser1 = u1.data.token;

    const u2 = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'User2', email: 'u2@example.com', password: 'password2' },
    });
    tokenUser2 = u2.data.token;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('blocks unauthenticated access to /api/progress', async () => {
    const res = await request('/api/progress');
    assert.equal(res.status, 401);
  });

  it('saves and retrieves lesson progress per authenticated user', async () => {
    const save1 = await request('/api/progress', {
      method: 'POST',
      token: tokenUser1,
      body: { lessonId: 1, completed: true, score: 90 },
    });
    assert.equal(save1.status, 200);
    assert.deepEqual(save1.data.completedLessons, [1]);
    assert.equal(save1.data.currentLesson, 2);
    assert.equal(save1.data.completionPercentage, 33);

    const u2Progress = await request('/api/progress', { token: tokenUser2 });
    assert.equal(u2Progress.status, 200);
    assert.deepEqual(u2Progress.data.completedLessons, []);
    assert.equal(u2Progress.data.completionPercentage, 0);
  });

  it('rejects invalid lessonId with 400', async () => {
    const badLesson = await request('/api/progress', {
      method: 'POST',
      token: tokenUser1,
      body: { lessonId: 0, completed: true, score: 50 },
    });
    assert.equal(badLesson.status, 400);
  });
});
