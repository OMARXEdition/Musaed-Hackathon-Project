const progressService = require('../services/progressService');

function getProgress(req, res) {
  try {
    const progress = progressService.getUserProgress(req.user.id);
    return res.status(200).json(progress);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err.statusCode ? err.message : 'تعذر تحميل التقدم';
    return res.status(status).json({ error: message });
  }
}

function saveProgress(req, res) {
  try {
    const { lessonId, missionId, completed, score } = req.body || {};
    const progress = progressService.saveLessonProgress(req.user.id, {
      lessonId: lessonId ?? missionId,
      completed,
      score,
    });
    return res.status(200).json(progress);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err.statusCode ? err.message : 'تعذر حفظ التقدم';
    return res.status(status).json({ error: message });
  }
}

module.exports = {
  getProgress,
  saveProgress,
};
