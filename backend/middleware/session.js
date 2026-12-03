const express = require('express');
const session = require('express-session');
const SqliteSessionStore = require('../services/sqliteSessionStore');

const sessionCookieName = 'musaed.sid';

function getSessionCookie() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' };
}

function createSessionMiddleware(db, frontendOrigin) {
  const router = express.Router();
  const allowedOrigins = new Set([frontendOrigin]);
  if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://127.0.0.1:5173');
  }
  let sessions;
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin');
    if (req.method === 'POST' && (
      req.get('sec-fetch-site') === 'cross-site' ||
      (origin && !allowedOrigins.has(origin) && origin !== req.protocol + '://' + req.get('host'))
    )) return res.status(403).json({ error: 'هذا الطلب غير مسموح.' });
    next();
  });
  router.use(express.json({ limit: '8kb' }));
  router.use((req, res, next) => {
    if (!sessions) {
      if (!process.env.SESSION_SECRET) return res.status(503).json({ error: 'خدمة الحسابات غير متاحة الآن.' });
      sessions = session({
        name: sessionCookieName, secret: process.env.SESSION_SECRET, store: new SqliteSessionStore(db),
        resave: false, saveUninitialized: false, cookie: { ...getSessionCookie(), maxAge: 7 * 86400000 },
      });
    }
    sessions(req, res, next);
  });
  return router;
}

module.exports = { createSessionMiddleware, sessionCookieName, getSessionCookie };
