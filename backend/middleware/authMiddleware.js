const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../services/authService');

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'يرجى تسجيل الدخول للمتابعة' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = { id: payload.id, email: payload.email };
    return next();
  } catch {
    return res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً' });
  }
}

module.exports = { requireAuth };
