const router = require('express').Router();
const lessons = require('../data/lessons.json');

router.get('/lessons', (req, res) => {
  const summaries = lessons.map(({ id, title, description, type }) => ({
    id,
    title,
    description,
    type,
  }));
  res.json(summaries);
});

router.get('/lessons/:id', (req, res) => {
  const lesson = lessons.find(({ id }) => String(id) === req.params.id);
  if (!lesson) {
    return res.status(404).json({ error: 'الدرس غير موجود.' });
  }

  res.json(lesson);
});

module.exports = router;
