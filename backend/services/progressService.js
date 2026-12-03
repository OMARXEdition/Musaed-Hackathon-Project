const db = require('../data/db');

function createProgressError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function getLessonById(lessonId) {
  const parsedId = Number(lessonId);
  if (!Number.isInteger(parsedId) || parsedId < 1) {
    return null;
  }
  return db.prepare('SELECT * FROM lessons WHERE id = ?').get(parsedId) || null;
}

function getTotalLessonsCount() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM lessons').get();
  return row ? row.count : 0;
}

function getUserProgress(userId) {
  const rows = db
    .prepare(
      'SELECT lesson_id, completed, score, completed_at FROM user_progress WHERE user_id = ? ORDER BY lesson_id ASC'
    )
    .all(userId);

  const completedLessons = rows.filter((r) => Boolean(r.completed)).map((r) => r.lesson_id);
  const totalLessons = getTotalLessonsCount() || 3;
  const completionPercentage = Math.round((completedLessons.length / totalLessons) * 100);
  const nextUncompleted = Array.from({ length: totalLessons }, (_, i) => i + 1).find(
    (id) => !completedLessons.includes(id)
  );

  return {
    completedLessons,
    currentLesson: nextUncompleted || totalLessons,
    totalLessons,
    completionPercentage,
  };
}

// Why: Idempotent upsert via ON CONFLICT(user_id, lesson_id) guarantees repeated successful
// evaluations never create duplicate rows and always preserve the user's highest score.
function saveLessonProgress(userId, { lessonId, completed = true, score = 0 }) {
  const parsedLessonId = Number(lessonId);
  if (!Number.isInteger(parsedLessonId) || parsedLessonId < 1) {
    throw createProgressError('رقم الدرس غير صالح', 400);
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const completedInt = completed ? 1 : 0;

  db.prepare(`
    INSERT INTO user_progress (user_id, lesson_id, completed, score, completed_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, lesson_id) DO UPDATE SET
      completed = MAX(user_progress.completed, excluded.completed),
      score = MAX(user_progress.score, excluded.score),
      completed_at = CURRENT_TIMESTAMP
  `).run(userId, parsedLessonId, completedInt, clampedScore);

  return getUserProgress(userId);
}

module.exports = {
  getLessonById,
  getTotalLessonsCount,
  getUserProgress,
  saveLessonProgress,
};
