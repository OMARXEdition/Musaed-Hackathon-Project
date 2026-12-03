const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { promisify } = require('node:util');
const SqliteSessionStore = require('../services/sqliteSessionStore');

function createAuthRouter(db, frontendOrigin) {
  const router = express.Router();
  const cookieName = 'musaed.sid';
  const cookie = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' };
  let sessions;

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin');
    if (req.method === 'POST' && (
      req.get('sec-fetch-site') === 'cross-site' ||
      (origin && origin !== frontendOrigin && origin !== req.protocol + '://' + req.get('host'))
    )) return res.status(403).json({ error: 'هذا الطلب غير مسموح.' });
    next();
  });

  router.use(express.json({ limit: '8kb' }));
  router.use((req, res, next) => {
    if (!sessions) {
      if (!process.env.SESSION_SECRET) return res.status(503).json({ error: 'خدمة الحسابات غير متاحة الآن.' });
      sessions = session({
        name: cookieName, secret: process.env.SESSION_SECRET, store: new SqliteSessionStore(db),
        resave: false, saveUninitialized: false, cookie: { ...cookie, maxAge: 7 * 86400000 },
      });
    }
    sessions(req, res, next);
  });

  const attempts = new Map();
  const windowMs = 15 * 60000;
  setInterval(() => {
    for (const [ip, entry] of attempts) if (entry.until <= Date.now()) attempts.delete(ip);
  }, windowMs).unref();

  function validate(req, res, next) {
    const ip = req.ip;
    let entry = attempts.get(ip);
    if (!entry || entry.until <= Date.now()) {
      entry = { count: 0, until: Date.now() + windowMs };
      attempts.set(ip, entry);
    }
    if (++entry.count > 30) return res.status(429).json({ error: 'محاولات كثيرة. حاول لاحقًا.' });
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || !password ||
        Object.keys(req.body).some(key => key !== 'email' && key !== 'password')) {
      return res.status(400).json({ error: 'أدخل بريدًا إلكترونيًا صالحًا وكلمة مرور.' });
    }
    req.body.email = email.trim().toLowerCase();
    next();
  }

  async function signIn(req, id) {
    await promisify(req.session.regenerate).call(req.session);
    req.session.userId = id;
    await promisify(req.session.save).call(req.session);
  }

  router.post('/register', validate, async (req, res) => {
    const { email, password } = req.body;
    if (password.length < 8 || bcrypt.truncates(password)) {
      return res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل وألا تتجاوز ٧٢ بايت.' });
    }
    const hash = await bcrypt.hash(password, 10);
    let id;
    try {
      id = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, hash).lastInsertRowid;
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'البريد الإلكتروني مسجل مسبقًا.' });
      throw err;
    }
    await signIn(req, id);
    res.status(201).json({ message: 'تم إنشاء الحساب بنجاح', user: { id: String(id), email } });
  });

  router.post('/login', validate, async (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
    if (!user || bcrypt.truncates(password) || !await bcrypt.compare(password, user.password_hash)) {
      return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
    }
    await signIn(req, user.id);
    res.json({ message: 'تم تسجيل الدخول بنجاح', user: { id: String(user.id), email } });
  });

  router.get('/me', (req, res) => {
    const user = req.session.userId && db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.session.userId);
    if (!user) return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    res.json({ id: String(user.id), email: user.email });
  });

  router.post('/logout', async (req, res) => {
    await promisify(req.session.destroy).call(req.session);
    res.clearCookie(cookieName, cookie);
    res.json({ message: 'تم تسجيل الخروج بنجاح' });
  });

  router.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(400).json({ error: 'بيانات الطلب غير صالحة.' });
    }
    res.status(500).json({ error: 'تعذر إكمال طلب الحساب.' });
  });

  return router;
}

module.exports = { createAuthRouter };
