const lessonIds = [1, 2, 3];

function validateUserId(userId) {
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Invalid user ID.');
}

function createProgressService(db) {
  function getProgress(userId) {
    validateUserId(userId);
    const completedLessons = db.prepare(`
      SELECT lesson_id FROM user_progress
      WHERE user_id = ? AND completed = 1 AND lesson_id IN (1, 2, 3)
      ORDER BY lesson_id
    `).all(userId).map(row => row.lesson_id);
    return {
      completedLessons,
      currentLesson: lessonIds.find(id => !completedLessons.includes(id)) ?? null,
      totalLessons: lessonIds.length,
      completionPercentage: Math.round(completedLessons.length / lessonIds.length * 100),
    };
  }

  // Bind once to the existing connection; both quiz and evaluator use this operation.
  function completeLesson(userId, lessonId, score) {
    validateUserId(userId);
    if (!lessonIds.includes(lessonId)) throw new Error('Invalid lesson ID.');
    if (!Number.isInteger(score) || score < 0 || score > 100 ||
        (lessonId === 3 ? score !== 100 : score < 70)) {
      throw new Error('A valid passing score is required.');
    }
    const completion = db.prepare(`
      INSERT INTO user_progress (user_id, lesson_id, completed, score)
      VALUES (?, ?, 1, ?)
      ON CONFLICT(user_id, lesson_id) DO UPDATE SET
        completed = 1,
        score = MAX(user_progress.score, excluded.score),
        completed_at = CASE WHEN user_progress.completed = 1
          THEN user_progress.completed_at ELSE excluded.completed_at END
      RETURNING user_id, lesson_id, completed, score, completed_at
    `).get(userId, lessonId, score);
    if (!completion) throw new Error('Lesson completion was not saved.');
    return completion;
  }

  return { getProgress, completeLesson };
}

module.exports = { createProgressService };
