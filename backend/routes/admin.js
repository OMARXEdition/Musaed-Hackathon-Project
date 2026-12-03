const express = require('express');

function createAdminRouter(db, sessionMiddleware) {
  const router = express.Router();
  router.use(sessionMiddleware);
  router.get('/dashboard', (req, res) => {
    try {
      const user = req.session.userId && db.prepare('SELECT id FROM users WHERE id = ?').get(req.session.userId);
      if (!user) return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
      if (!db.prepare('SELECT user_id FROM admin_users WHERE user_id = ?').get(user.id)) {
        return res.status(403).json({ error: 'هذه الصفحة متاحة للمشرفين فقط.' });
      }
      const users = db.prepare('SELECT id, email FROM users ORDER BY id').all()
        .map(user => ({ id: String(user.id), email: user.email }));
      res.json({ totalUsers: users.length, users });
    } catch {
      res.status(500).json({ error: 'تعذر تحميل لوحة الإدارة.' });
    }
  });
  return router;
}

module.exports = { createAdminRouter };
