const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const net = require('node:net');
const { mkdtempSync, readdirSync, rmdirSync, unlinkSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const express = require('express');
const Database = require('better-sqlite3');
const lessons = require('../data/lessons.json');

test('lesson endpoints read public fields from a disposable seeded SQLite database', async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'musaed-lessons-test-'));
  const dbPath = path.join(directory, 'test.sqlite');
  let db;
  let server;
  t.after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (db) db.close();
    for (const file of readdirSync(directory)) unlinkSync(path.join(directory, file));
    rmdirSync(directory);
  });

  for (const command of ['migrate', 'seed']) {
    const result = spawnSync(process.execPath, [
      path.join(__dirname, '../scripts/database.js'), command, dbPath,
    ], {
      encoding: 'utf8',
      env: { ...process.env, NODE_ENV: 'development', MUSAED_SEED_PASSWORD: 'disposable-test-password' },
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
  }

  db = new Database(dbPath, { fileMustExist: true });
  db.exec("ALTER TABLE lessons ADD COLUMN correct_answer_id TEXT DEFAULT 'private-answer'");
  const app = express();
  app.locals.db = db;
  app.use('/api', require('../routes/lessons'));
  server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/lessons`;

  await t.test('list returns all three lessons in ID order with only summary fields', async () => {
    const response = await fetch(baseUrl);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), lessons.map(({ id, title, description, type }) => ({
      id, title, description, type,
    })));
  });

  await t.test('detail preserves seeded Arabic content and excludes internal answer data', async () => {
    for (const lesson of lessons) {
      const response = await fetch(`${baseUrl}/${lesson.id}`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), lesson);
    }
  });

  await t.test('unknown and invalid IDs return the Arabic 404 JSON error', async () => {
    for (const id of ['999', 'invalid', '1%20OR%201=1', '1.0', '01']) {
      const response = await fetch(`${baseUrl}/${id}`);
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { error: 'الدرس غير موجود.' });
    }
  });

  await t.test('server startup supplies the configured SQLite connection to both routes', async () => {
    const portProbe = net.createServer();
    await new Promise((resolve) => portProbe.listen(0, '127.0.0.1', resolve));
    const port = portProbe.address().port;
    await new Promise((resolve) => portProbe.close(resolve));
    const child = spawn(process.execPath, [path.join(__dirname, '../server.js')], {
      env: { ...process.env, DATABASE_PATH: dbPath, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Server startup timed out')), 5000);
        child.once('error', (error) => { clearTimeout(timer); reject(error); });
        child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Server exited: ${code}`)); });
        child.stdout.on('data', (data) => {
          if (data.toString().includes('Backend running on port')) {
            clearTimeout(timer);
            resolve();
          }
        });
      });
      const serverUrl = `http://127.0.0.1:${port}/api/lessons`;
      const listResponse = await fetch(serverUrl);
      assert.equal(listResponse.status, 200);
      assert.deepEqual((await listResponse.json()).map(({ id }) => id), [1, 2, 3]);
      const detailResponse = await fetch(`${serverUrl}/1`);
      assert.equal(detailResponse.status, 200);
      assert.deepEqual(await detailResponse.json(), lessons[0]);
      const missingResponse = await fetch(`${serverUrl}/999`);
      assert.equal(missingResponse.status, 404);
      assert.deepEqual(await missingResponse.json(), { error: 'الدرس غير موجود.' });
    } finally {
      if (child.exitCode === null) {
        const exited = once(child, 'exit');
        child.kill();
        await exited;
      }
    }
  });

  await t.test('both endpoints reflect database changes rather than the JSON catalog', async () => {
    const title = 'عنوان محدث من قاعدة البيانات';
    db.prepare('UPDATE lessons SET title = ? WHERE id = 1').run(title);
    const listResponse = await fetch(baseUrl);
    assert.equal(listResponse.status, 200);
    assert.equal((await listResponse.json())[0].title, title);
    const detailResponse = await fetch(`${baseUrl}/1`);
    assert.equal(detailResponse.status, 200);
    assert.equal((await detailResponse.json()).title, title);
  });
});
