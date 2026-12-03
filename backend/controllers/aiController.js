const aiService = require('../services/aiService');
const progressService = require('../services/progressService');

async function handleChat(req, res) {
  try {
    const { lessonId, message, context } = req.body || {};
    const lesson = progressService.getLessonById(lessonId);
    if (!lesson) {
      return res.status(404).json({ error: 'الدرس غير موجود' });
    }

    const result = await aiService.chat({ lesson, message, context });
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err.statusCode ? err.message : 'حدث خطأ، يرجى المحاولة مرة أخرى';
    return res.status(status).json({ error: message });
  }
}

async function handleEvaluate(req, res) {
  try {
    const { lessonId, prompt, context } = req.body || {};
    const lesson = progressService.getLessonById(lessonId);
    if (!lesson) {
      return res.status(404).json({ error: 'الدرس غير موجود' });
    }

    const totalLessons = progressService.getTotalLessonsCount();
    const evaluation = await aiService.evaluatePrompt({
      lesson,
      prompt,
      context,
      totalLessons,
    });

    // Why: Persist progress automatically on the backend when evaluation passes,
    // using req.user.id from the authenticated session so the frontend cannot spoof completion.
    if (evaluation.success) {
      progressService.saveLessonProgress(req.user.id, {
        lessonId: lesson.id,
        completed: true,
        score: evaluation.score,
      });
    }

    return res.status(200).json(evaluation);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = err.statusCode ? err.message : 'حدث خطأ، يرجى المحاولة مرة أخرى';
    return res.status(status).json({ error: message });
  }
}

module.exports = {
  handleChat,
  handleEvaluate,
};
