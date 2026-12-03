const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { createApp } = require('../server');

const previousSecret = process.env.SESSION_SECRET;
const previousNodeEnv = process.env.NODE_ENV;
process.env.SESSION_SECRET = randomBytes(32).toString('hex');
process.env.NODE_ENV = 'test';
after(() => {
  if (previousSecret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = previousSecret;
  if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previousNodeEnv;
});

const correctAnswer = { lessonId: 3, answerId: 'verify-original-message' };
const emptyProgress = {
  completedLessons: [], currentLesson: 1, totalLessons: 3, completionPercentage: 0,
};

async function setup(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'musaed-progress-'));
  const dbPath = path.join(directory, 'test.sqlite');
  const cwd = path.resolve(__dirname, '..');
  for (const command of ['migrate', 'seed']) {
    execFileSync(process.execPath, ['scripts/database.js', command, dbPath], {
      cwd, env: { ...process.env, NODE_ENV: 'test', MUSAED_SEED_PASSWORD: 'disposable-test-password' },
    });
  }
  const app = createApp({ dbPath });
  const db = app.locals.db;
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
    for (const file of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, file));
    fs.rmdirSync(directory);
  });
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function request(route, body, cookie, extraHeaders = {}) {
    const headers = { 'Content-Type': 'application/json', ...extraHeaders };
    if (cookie) headers.Cookie = cookie;
    const response = await fetch(base + route, {
      method: body === undefined ? 'GET' : 'POST', headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: response.status, headers: response.headers, data };
  }
  async function register(email) {
    const response = await request('/auth/register', { email, password: 'sample-password' });
    assert.equal(response.status, 201);
    return {
      id: Number(response.data.user.id),
      cookie: response.headers.get('set-cookie').split(';')[0],
    };
  }
  const rows = userId => db.prepare('SELECT * FROM user_progress WHERE user_id = ? ORDER BY lesson_id').all(userId);
  return { db, request, register, rows, base };
}

function assertArabicError(response, status) {
  assert.equal(response.status, status);
  assert.deepEqual(Object.keys(response.data), ['error']);
  assert.match(response.data.error, /[\u0600-\u06ff]/u);
  assert.doesNotMatch(response.data.error, /\?/u);
}

test('both progress routes reject absent and forged cookie sessions', async t => {
  const { request } = await setup(t);
  for (const cookie of [undefined, 'musaed.sid=s%3Aforged.invalid']) {
    assertArabicError(await request('/progress', undefined, cookie), 401);
    assertArabicError(await request('/progress/complete', correctAnswer, cookie), 401);
  }
});

test('new accounts start with zero progress and wrong answers never write', async t => {
  const { request, register, rows } = await setup(t);
  const user = await register('beginner@example.com');
  const initial = await request('/progress', undefined, user.cookie);
  assert.equal(initial.status, 200);
  assert.deepEqual(initial.data, emptyProgress);
  assert.equal(initial.headers.get('cache-control'), 'no-store');
  const wrong = await request('/progress/complete', { lessonId: 3, answerId: 'trust-ai' }, user.cookie);
  assert.equal(wrong.status, 200);
  assert.deepEqual(Object.keys(wrong.data).sort(), ['completedLessons', 'completionPercentage', 'feedback', 'success']);
  assert.equal(wrong.data.success, false);
  assert.match(wrong.data.feedback, /[\u0600-\u06ff]/u);
  assert.deepEqual(wrong.data.completedLessons, []);
  assert.equal(wrong.data.completionPercentage, 0);
  assert.deepEqual(rows(user.id), []);
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, emptyProgress);
});

test('correct answers are graded server-side and repeated passes preserve the first completion', async t => {
  const { db, request, register, rows } = await setup(t);
  const user = await register('repeat@example.com');
  const first = await request('/progress/complete', correctAnswer, user.cookie);
  assert.equal(first.status, 200);
  assert.deepEqual(first.data, {
    success: true, feedback: 'إجابة صحيحة! تحقق دائماً من المصدر الأصلي.',
    completedLessons: [3], completionPercentage: 33,
  });
  assert.equal(rows(user.id).length, 1);
  assert.equal(rows(user.id)[0].score, 100);
  assert.equal(rows(user.id)[0].completed, 1);
  assert.ok(rows(user.id)[0].completed_at);
  db.prepare('UPDATE user_progress SET completed_at = ? WHERE user_id = ?').run('2020-01-01 00:00:00', user.id);
  const before = rows(user.id);
  const repeat = await request('/progress/complete', correctAnswer, user.cookie);
  assert.equal(repeat.status, 200);
  assert.deepEqual(repeat.data, first.data);
  assert.deepEqual(rows(user.id), before);
  const wrong = await request('/progress/complete', { lessonId: 3, answerId: 'wrong' }, user.cookie);
  assert.equal(wrong.status, 200);
  assert.equal(wrong.data.success, false);
  assert.deepEqual(wrong.data.completedLessons, [3]);
  assert.deepEqual(rows(user.id), before);
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, {
    completedLessons: [3], currentLesson: 1, totalLessons: 3, completionPercentage: 33,
  });
});

test('two accounts cannot read or select each other\'s progress', async t => {
  const { request, register, rows } = await setup(t);
  const first = await register('first@example.com');
  const second = await register('second@example.com');
  assert.equal((await request('/progress/complete', correctAnswer, first.cookie)).status, 200);
  assert.deepEqual((await request(`/progress?userId=${first.id}`, undefined, second.cookie)).data, emptyProgress);
  assertArabicError(await request('/progress/complete', { ...correctAnswer, userId: first.id }, second.cookie), 400);
  assert.equal((await request('/progress/complete', correctAnswer, second.cookie)).status, 200);
  assert.deepEqual(rows(first.id).map(row => row.lesson_id), [3]);
  assert.deepEqual(rows(second.id).map(row => row.lesson_id), [3]);
  assert.notEqual(rows(first.id)[0].user_id, rows(second.id)[0].user_id);
});

test('quiz rejects malformed requests, other lessons, and client-supplied grades', async t => {
  const { request, register, rows } = await setup(t);
  const user = await register('validation@example.com');
  for (const body of [null, [], {}, { lessonId: 3 }, { answerId: 'verify-original-message' },
    { ...correctAnswer, lessonId: 1 }, { ...correctAnswer, lessonId: 2 },
    { ...correctAnswer, lessonId: 4 }, { ...correctAnswer, lessonId: '3' },
    { ...correctAnswer, answerId: '' }, { ...correctAnswer, answerId: '   ' },
    { ...correctAnswer, answerId: 1 }, { ...correctAnswer, answerId: {} },
    { ...correctAnswer, score: 100 }, { ...correctAnswer, user_id: user.id }]) {
    assertArabicError(await request('/progress/complete', body, user.cookie), 400);
  }
  assert.deepEqual(rows(user.id), []);
});

test('shared completion service preserves highest scores and reports the first incomplete lesson', async t => {
  const { db, request, register, rows } = await setup(t);
  const { createProgressService } = require('../services/progress');
  const { completeLesson } = createProgressService(db);
  const user = await register('evaluator@example.com');
  const first = completeLesson(user.id, 2, 80);
  assert.equal(first.user_id, user.id);
  assert.equal(first.lesson_id, 2);
  assert.equal(first.score, 80);
  db.prepare('UPDATE user_progress SET completed_at = ? WHERE user_id = ?').run('2020-01-01 00:00:00', user.id);
  assert.equal(completeLesson(user.id, 2, 70).score, 80);
  assert.equal(completeLesson(user.id, 2, 95).score, 95);
  assert.equal(rows(user.id)[0].completed_at, '2020-01-01 00:00:00');
  assert.equal((await request('/progress/complete', correctAnswer, user.cookie)).status, 200);
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, {
    completedLessons: [2, 3], currentLesson: 1, totalLessons: 3, completionPercentage: 67,
  });
  completeLesson(user.id, 1, 70);
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, {
    completedLessons: [1, 2, 3], currentLesson: null, totalLessons: 3, completionPercentage: 100,
  });
  assert.equal(rows(user.id).length, 3);
});

test('shared service validates passing scores and IDs and propagates database errors', async t => {
  const { db, register, rows } = await setup(t);
  const { completeLesson } = require('../services/progress').createProgressService(db);
  const user = await register('service-validation@example.com');
  for (const args of [[0, 1, 80], ['1', 1, 80], [user.id, 0, 80], [user.id, 4, 80],
    [user.id, 1, -1], [user.id, 1, 101], [user.id, 1, 80.5], [user.id, 1, '80'],
    [user.id, 1, NaN], [user.id, 1, 69], [user.id, 3, 99]]) {
    assert.throws(() => completeLesson(...args));
  }
  assert.throws(() => completeLesson(user.id + 9999, 1, 80), { code: 'SQLITE_CONSTRAINT_FOREIGNKEY' });
  assert.deepEqual(rows(user.id), []);
});

test('a failed insert or update never reports a successful completion', async t => {
  const { db, request, register, rows } = await setup(t);
  const user = await register('write-failure@example.com');
  db.exec(`CREATE TRIGGER fail_progress_insert BEFORE INSERT ON user_progress
    BEGIN SELECT RAISE(ABORT, 'private database failure'); END`);
  const failed = await request('/progress/complete', correctAnswer, user.cookie);
  assertArabicError(failed, 500);
  assert.doesNotMatch(JSON.stringify(failed.data), /private|SQLITE|stack/i);
  assert.deepEqual(rows(user.id), []);
  db.exec('DROP TRIGGER fail_progress_insert');
  db.exec('CREATE TRIGGER ignore_progress_insert BEFORE INSERT ON user_progress BEGIN SELECT RAISE(IGNORE); END');
  assertArabicError(await request('/progress/complete', correctAnswer, user.cookie), 500);
  assert.deepEqual(rows(user.id), []);
  db.exec('DROP TRIGGER ignore_progress_insert');
  assert.equal((await request('/progress/complete', correctAnswer, user.cookie)).status, 200);
  const before = rows(user.id);
  db.exec(`CREATE TRIGGER fail_progress_update BEFORE UPDATE ON user_progress
    BEGIN SELECT RAISE(ABORT, 'private database failure'); END`);
  assertArabicError(await request('/progress/complete', correctAnswer, user.cookie), 500);
  assert.deepEqual(rows(user.id), before);
});

test('progress inherits session expiry, logout, and same-site request protection', async t => {
  const { db, request, register, rows } = await setup(t);
  const user = await register('session@example.com');
  assertArabicError(await request('/progress/complete', correctAnswer, user.cookie, { Origin: 'https://other.example' }), 403);
  assertArabicError(await request('/progress/complete', correctAnswer, user.cookie, { 'Sec-Fetch-Site': 'cross-site' }), 403);
  assert.deepEqual(rows(user.id), []);
  assert.equal((await request('/progress/complete', correctAnswer, user.cookie)).status, 200);
  assert.equal((await request('/auth/logout', {}, user.cookie)).status, 200);
  assertArabicError(await request('/progress', undefined, user.cookie), 401);
  assertArabicError(await request('/progress/complete', correctAnswer, user.cookie), 401);
  const again = await request('/auth/login', { email: 'session@example.com', password: 'sample-password' });
  const cookie = again.headers.get('set-cookie').split(';')[0];
  assert.deepEqual((await request('/progress', undefined, cookie)).data, {
    completedLessons: [3], currentLesson: 1, totalLessons: 3, completionPercentage: 33,
  });
  db.prepare('UPDATE auth_sessions SET expires = 0').run();
  assertArabicError(await request('/progress', undefined, cookie), 401);
  assertArabicError(await request('/progress/complete', correctAnswer, cookie), 401);
});

test('progress returns Arabic JSON for malformed input and read failures', async t => {
  const { db, request, register, base } = await setup(t);
  const user = await register('read-failure@example.com');
  const malformed = await fetch(base + '/progress/complete', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: user.cookie }, body: '{',
  });
  assertArabicError({ status: malformed.status, data: await malformed.json() }, 400);
  db.exec('DROP TABLE user_progress');
  assertArabicError(await request('/progress', undefined, user.cookie), 500);
});


test('progress advances through each first incomplete lesson and ignores pending rows', async t => {
  const { db, request, register } = await setup(t);
  const { completeLesson } = require('../services/progress').createProgressService(db);
  const user = await register('ordered@example.com');
  db.prepare(`INSERT INTO user_progress (user_id, lesson_id, completed, score, completed_at)
    VALUES (?, 1, 0, 0, '2000-01-01 00:00:00')`).run(user.id);
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, emptyProgress);
  const completed = completeLesson(user.id, 1, 70);
  assert.notEqual(completed.completed_at, '2000-01-01 00:00:00');
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, {
    completedLessons: [1], currentLesson: 2, totalLessons: 3, completionPercentage: 33,
  });
  completeLesson(user.id, 2, 70);
  assert.deepEqual((await request('/progress', undefined, user.cookie)).data, {
    completedLessons: [1, 2], currentLesson: 3, totalLessons: 3, completionPercentage: 67,
  });
});
