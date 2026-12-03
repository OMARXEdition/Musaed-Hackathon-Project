const express = require('express');
const { createProgressService } = require('../services/progress');

function createProgressRouter(db, sessionMiddleware) {
  const router = express.Router();
  const { getProgress, completeLesson } = createProgressService(db);
  router.use(sessionMiddleware);
  router.use((req, res, next) => {
    const userId = req.session?.userId;
    const user = Number.isSafeInteger(userId) && userId > 0 &&
      db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!user) return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    res.locals.userId = user.id;
    next();
  });

  router.get('/', (req, res) => {
    res.json(getProgress(res.locals.userId));
  });

  router.post('/complete', (req, res) => {
    const body = req.body;
    if (!body || Array.isArray(body) || body.lessonId !== 3 ||
        typeof body.answerId !== 'string' || !body.answerId.trim() ||
        Object.keys(body).some(key => key !== 'lessonId' && key !== 'answerId')) {
      return res.status(400).json({ error: 'أرسل رقم الدرس ٣ ومعرّف إجابة صالحًا.' });
    }
    const success = body.answerId === 'verify-original-message';
    if (success) completeLesson(res.locals.userId, 3, 100);
    const { completedLessons, completionPercentage } = getProgress(res.locals.userId);
    res.json({
      success,
      feedback: success ? 'إجابة صحيحة! تحقق دائماً من المصدر الأصلي.' :
        'إجابة غير صحيحة. قارن التفاصيل بالرسالة الأصلية ثم حاول مرة أخرى.',
      completedLessons,
      completionPercentage,
    });
  });

  router.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(400).json({ error: 'بيانات الطلب غير صالحة.' });
    }
    res.status(500).json({ error: 'تعذر إكمال طلب التقدم. حاول مرة أخرى.' });
  });
  return router;
}

module.exports = { createProgressRouter };
