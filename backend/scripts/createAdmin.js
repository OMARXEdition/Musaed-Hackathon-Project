require('dotenv').config();
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { openAuthDatabase, normalizeEmail, validPassword } = require('../services/auth');

function createAdmin(db, email, password) {
  email = normalizeEmail(email);
  if (!email || !validPassword(password)) throw new Error('Provide a valid ADMIN_EMAIL and ADMIN_PASSWORD (8–72 bytes).');
  // Existing accounts must never be silently promoted or have their passwords replaced.
  return db.transaction(() => {
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) throw new Error('Account already exists. Choose a new admin email.');
    const { lastInsertRowid } = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
      .run(email, bcrypt.hashSync(password, 12));
    db.prepare('INSERT INTO admin_users (user_id) VALUES (?)').run(lastInsertRowid);
    return Number(lastInsertRowid);
  })();
}

if (require.main === module) {
  const db = openAuthDatabase(process.env.DATABASE_PATH || process.env.DB_PATH || path.join(__dirname, '../data/musaed.sqlite'));
  try {
    createAdmin(db, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    console.log('Admin account created. Sign in with the supplied credentials.');
  } finally { db.close(); }
}

module.exports = { createAdmin };
