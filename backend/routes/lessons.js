const router = require('express').Router();

router.get('/lessons', (req, res) => {
  const summaries = req.app.locals.db.prepare(
    'SELECT id, title, description, type FROM lessons ORDER BY id'
  ).all();
  res.json(summaries);
});

router.get('/lessons/:id', (req, res) => {
  const lessonId = Number(req.params.id);
  if (!Number.isSafeInteger(lessonId) || String(lessonId) !== req.params.id) {
    return res.status(404).json({ error: 'الدرس غير موجود.' });
  }
  const lesson = req.app.locals.db.prepare(`
    SELECT id, title, description, type, objective, instructions, example, hint
    FROM lessons WHERE id = ?
  `).get(lessonId);
  if (!lesson) {
    return res.status(404).json({ error: 'الدرس غير موجود.' });
  }

  res.json(lesson);
});

module.exports = router;
