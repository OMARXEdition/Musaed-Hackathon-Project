const router = require('express').Router();
const lessons = require('../data/lessons.json');

router.get('/lessons', (req, res) => res.json(lessons));

module.exports = router;
