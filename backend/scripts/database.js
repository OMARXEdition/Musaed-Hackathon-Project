const { readFileSync } = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const lessons = require('../data/lessons.json');

const schemaVersion = 1;
const seedEmail = 'demo@musaed.invalid';

function migrate(db) {
  const applyMigration = db.transaction(() => {
    const version = db.pragma('user_version', { simple: true });
    if (version === schemaVersion) return;
    if (version !== 0) throw new Error(`Unsupported database schema version: ${version}.`);

    const migrationPath = path.join(__dirname, '../data/migrations/001-initial.sql');
    db.exec(readFileSync(migrationPath, 'utf8'));
    db.pragma(`user_version = ${schemaVersion}`);
  });
  applyMigration.immediate();
}

function seed(db, password) {
  const applySeed = db.transaction(() => {
    if (db.pragma('user_version', { simple: true }) !== schemaVersion) {
      throw new Error('Run the database migration before seeding.');
    }

    const upsertLesson = db.prepare(`
      INSERT INTO lessons (id, title, description, type, objective, instructions, example, hint)
      VALUES (@id, @title, @description, @type, @objective, @instructions, @example, @hint)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        type = excluded.type,
        objective = excluded.objective,
        instructions = excluded.instructions,
        example = excluded.example,
        hint = excluded.hint
    `);
    for (const lesson of lessons) upsertLesson.run(lesson);

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(seedEmail);
    const userId = existingUser?.id ?? db.prepare(
      'INSERT INTO users (email, password_hash) VALUES (?, ?)'
    ).run(seedEmail, bcrypt.hashSync(password, 10)).lastInsertRowid;

    db.prepare(`
      INSERT INTO user_progress (user_id, lesson_id, completed, score)
      VALUES (?, 1, 1, 100)
      ON CONFLICT(user_id, lesson_id) DO NOTHING
    `).run(userId);
  });
  applySeed.immediate();
}

function run(command, dbPath) {
  if (!dbPath || !['migrate', 'seed'].includes(command)) {
    throw new Error('Usage: node scripts/database.js <migrate|seed> <database-file>');
  }

  const isSeed = command === 'seed';
  const password = process.env.MUSAED_SEED_PASSWORD ?? '';
  if (isSeed) {
    if (process.env.NODE_ENV === 'production') throw new Error('The seed is for development only.');
    const passwordBytes = Buffer.byteLength(password, 'utf8');
    if (passwordBytes < 12 || passwordBytes > 72) {
      throw new Error('Set MUSAED_SEED_PASSWORD to a test password of 12 to 72 UTF-8 bytes.');
    }
  }

  const db = new Database(dbPath, { fileMustExist: isSeed });
  try {
    db.pragma('foreign_keys = ON');
    if (isSeed) {
      seed(db, password);
      console.log('Development seed complete.');
    } else {
      migrate(db);
      console.log(`Database schema version ${schemaVersion} is ready.`);
    }
  } finally {
    db.close();
  }
}

try {
  run(process.argv[2], process.argv[3]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
