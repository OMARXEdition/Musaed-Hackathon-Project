const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../data/db');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production');
  }
  return 'musaed-dev-secret-change-me';
}

function createAuthError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name || '',
    email: row.email,
    created_at: row.created_at,
  };
}

function validateCredentials(email, password) {
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw createAuthError('يرجى إدخال بريد إلكتروني صحيح', 400);
  }
  if (!password || typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw createAuthError(`كلمة المرور يجب أن تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل`, 400);
  }
}

async function registerUser({ name = '', email, password }) {
  validateCredentials(email, password);

  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = typeof name === 'string' ? name.trim() : '';

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    throw createAuthError('هذا البريد الإلكتروني مسجل مسبقاً', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(cleanName, normalizedEmail, passwordHash);

  const created = db
    .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
    .get(result.lastInsertRowid);

  const user = sanitizeUser(created);
  const token = signToken(user);
  return { user, token };
}

async function loginUser({ email, password }) {
  validateCredentials(email, password);

  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?')
    .get(normalizedEmail);

  if (!row) {
    throw createAuthError('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);
  }

  const isMatch = await bcrypt.compare(password, row.password_hash);
  if (!isMatch) {
    throw createAuthError('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);
  }

  const user = sanitizeUser(row);
  const token = signToken(user);
  return { user, token };
}

function getUserById(userId) {
  const row = db
    .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
    .get(userId);
  return row ? sanitizeUser(row) : null;
}

module.exports = {
  registerUser,
  loginUser,
  getUserById,
  getJwtSecret,
};
