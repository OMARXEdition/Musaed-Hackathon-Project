const session = require('express-session');
const SqliteSessionStore = require('../services/sqliteSessionStore');

function createSessionMiddleware(db) {
  let sessions;
  return (req, res, next) => {
    if (!sessions) {
      if (!process.env.SESSION_SECRET) {
        return res.status(503).json({ error: 'خدمة الحسابات غير متاحة الآن.' });
      }
      sessions = session({
        name: 'musaed.sid',
        secret: process.env.SESSION_SECRET,
        store: new SqliteSessionStore(db),
        resave: false,
        saveUninitialized: false,
        cookie: {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 7 * 86400000,
        },
      });
    }
    sessions(req, res, next);
  };
}

module.exports = { createSessionMiddleware };
