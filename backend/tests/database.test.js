const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readdirSync, rmdirSync, unlinkSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const lessons = require('../data/lessons.json');

test('migration and repeated development seeding preserve data and enforce constraints', (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'musaed-db-test-'));
  const dbPath = path.join(directory, 'test.sqlite');
  t.after(() => {
    for (const file of readdirSync(directory)) unlinkSync(path.join(directory, file));
    rmdirSync(directory);
  });

  const seedPassword = 'disposable-test-password';
  const cli = path.join(__dirname, '../scripts/database.js');
  function run(command, environment = {}) {
    const result = spawnSync(process.execPath, [cli, command, dbPath], {
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'development',
        MUSAED_SEED_PASSWORD: seedPassword,
        ...environment,
      },
    });
    assert.ifError(result.error);
    return result;
  }

  for (const command of ['migrate', 'migrate', 'seed', 'seed']) {
    const result = run(command);
    assert.equal(result.status, 0, result.stderr);
  }
  assert.notEqual(run('seed', { NODE_ENV: 'production' }).status, 0);

  const Database = require('better-sqlite3');
  const bcrypt = require('bcryptjs');
  const db = new Database(dbPath, { fileMustExist: true });
  try {
    db.pragma('foreign_keys = ON');
    assert.equal(db.pragma('user_version', { simple: true }), 1);
    assert.deepEqual(db.prepare('SELECT * FROM lessons ORDER BY id').all(), lessons);

    const users = db.prepare('SELECT id, email, password_hash FROM users').all();
    assert.equal(users.length, 1);
    const [user] = users;
    assert.equal(user.email, 'demo@musaed.invalid');
    assert.notEqual(user.password_hash, seedPassword);
    assert.ok(bcrypt.compareSync(seedPassword, user.password_hash));

    const progress = db.prepare(
      'SELECT user_id, lesson_id, completed, score FROM user_progress'
    ).all();
    assert.deepEqual(progress, [
      { user_id: user.id, lesson_id: 1, completed: 1, score: 100 },
    ]);

    const insertUser = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
    assert.throws(
      () => insertUser.run(user.email, user.password_hash),
      { code: 'SQLITE_CONSTRAINT_UNIQUE' }
    );
    assert.throws(
      () => insertUser.run('  NEW@musaed.invalid  ', user.password_hash),
      { code: 'SQLITE_CONSTRAINT_CHECK' }
    );

    const insertProgress = db.prepare(
      'INSERT INTO user_progress (user_id, lesson_id, completed, score) VALUES (?, ?, 1, 100)'
    );
    assert.throws(() => insertProgress.run(user.id, 1), { code: 'SQLITE_CONSTRAINT_UNIQUE' });
    assert.throws(() => insertProgress.run(user.id + 1, 1), { code: 'SQLITE_CONSTRAINT_FOREIGNKEY' });
    assert.throws(() => insertProgress.run(user.id, 999), { code: 'SQLITE_CONSTRAINT_FOREIGNKEY' });
  } finally {
    db.close();
  }
});
