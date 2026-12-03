const { randomBytes, createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;

function openAuthDatabase(dbPath) {
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  const version = db.pragma('user_version', { simple: true });
  if (version === 0) {
    db.exec(readFileSync(path.join(__dirname, '../data/migrations/001-initial.sql'), 'utf8'));
    db.pragma('user_version = 1');
  } else if (version !== 1) {
    db.close();
    throw new Error(`Unsupported database schema version: ${version}`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS admin_users (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE
  )`);
  return db;
}

function normalizeEmail(email) {
  if (typeof email !== 'string') return null;
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) && normalized.length <= 254 ? normalized : null;
}

function validPassword(password) {
  return typeof password === 'string' && Buffer.byteLength(password, 'utf8') >= 8 &&
    Buffer.byteLength(password, 'utf8') <= 72;
}

function publicUser(user) {
  return { id: user.id, email: user.email };
}

function register(db, email, password) {
  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, hash);
  return { id: Number(result.lastInsertRowid), email };
}

function login(db, email, password) {
  const user = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return null;
  return publicUser(user);
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function newSession(db, userId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(tokenHash(token), userId, Date.now() + sessionLifetimeMs);
  return token;
}

function sessionUser(db, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const user = db.prepare(`SELECT users.id, users.email FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?`).get(tokenHash(token), Date.now());
  return user ? publicUser(user) : null;
}

function deleteSession(db, token) {
  if (typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
  }
}

module.exports = { openAuthDatabase, normalizeEmail, validPassword, register, login,
  newSession, sessionUser, deleteSession, sessionLifetimeMs };
