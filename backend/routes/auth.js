const router = require('express').Router;
const auth = require('../services/auth');

const cookieName = 'musaed_session';
const responseUser = (user) => ({ id: String(user.id), email: user.email });
function readCookie(req) {
  const raw = req.headers.cookie || '';
  const entry = raw.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`));
  return entry ? entry.slice(cookieName.length + 1) : null;
}

function cookieOptions() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: auth.sessionLifetimeMs };
}

function requireAuth(db) {
  return (req, res, next) => {
    const user = auth.sessionUser(db, readCookie(req));
    if (!user) return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    req.user = user;
    next();
  };
}

function createAuthRouter(db, frontendOrigin) {
  const route = router();
  route.use((req, res, next) => {
    const origin = req.get('origin');
    if (req.method !== 'GET' && origin && origin !== frontendOrigin &&
        origin !== `${req.protocol}://${req.get('host')}`) {
      return res.status(403).json({ error: 'مصدر الطلب غير مسموح.' });
    }
    next();
  });
  route.post('/register', (req, res) => {
    const email = auth.normalizeEmail(req.body?.email);
    const password = req.body?.password;
    if (!email || !auth.validPassword(password)) {
      return res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح وكلمة مرور من 8 إلى 72 حرفًا.' });
    }
    try {
      const user = auth.register(db, email, password);
      const token = auth.newSession(db, user.id);
      res.cookie(cookieName, token, cookieOptions());
      return res.status(201).json({ message: 'تم إنشاء الحساب بنجاح', user: responseUser(user) });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'البريد الإلكتروني مسجل بالفعل.' });
      }
      return res.status(500).json({ error: 'تعذر إنشاء الحساب الآن.' });
    }
  });
  route.post('/login', (req, res) => {
    const email = auth.normalizeEmail(req.body?.email);
    const password = req.body?.password;
    if (!email || typeof password !== 'string') {
      return res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
    }
    const user = auth.login(db, email, password);
    if (!user) return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
    const token = auth.newSession(db, user.id);
    res.cookie(cookieName, token, cookieOptions());
    return res.json({ message: 'تم تسجيل الدخول بنجاح', user: responseUser(user) });
  });
  route.post('/logout', (req, res) => {
    auth.deleteSession(db, readCookie(req));
    res.clearCookie(cookieName, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
    return res.json({ message: 'تم تسجيل الخروج بنجاح' });
  });
  route.get('/me', requireAuth(db), (req, res) => res.json(responseUser(req.user)));
  return route;
}

module.exports = { createAuthRouter, requireAuth };
