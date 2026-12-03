const path = require('path');
const Database = require('better-sqlite3');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'musaed.db');
const db = new Database(dbPath);

// Why: Enforce foreign key integrity and WAL mode for safer concurrent reads/writes in SQLite.
db.pragma('foreign_keys = ON');
if (dbPath !== ':memory:') {
  db.pragma('journal_mode = WAL');
}

// Why: Three-table MVP v1.1 schema (users, lessons, user_progress) with UNIQUE(user_id, lesson_id)
// to prevent duplicate progress records on repeated prompt evaluations.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT DEFAULT '',
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('chat', 'prompt', 'quiz')),
    objective TEXT NOT NULL,
    instructions TEXT NOT NULL,
    example TEXT NOT NULL,
    hint TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, lesson_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
  );
`);

// Why: Seed the 3 core MVP lessons idempotently so /api/chat and /api/evaluate are lesson-aware
// even before Ammar's lesson endpoints are merged.
const insertLesson = db.prepare(`
  INSERT OR IGNORE INTO lessons (id, title, description, type, objective, instructions, example, hint)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const DEFAULT_LESSONS = [
  [
    1,
    'التعرف على الذكاء الاصطناعي',
    'تعلم كيف تطرح سؤالاً على الذكاء الاصطناعي',
    'chat',
    'طرح سؤال واضح لشرح رسالة يومية بلغة بسيطة',
    'اطلب من الذكاء الاصطناعي شرح الرسالة',
    'لديك موعد يوم الأحد الساعة العاشرة صباحاً',
    'اطلب شرح الرسالة بلغة بسيطة',
  ],
  [
    2,
    'كتابة الأوامر وتحسينها',
    'تعلم كيف تكتب تعليمات واضحة',
    'prompt',
    'كتابة تعليمات محددة تتضمن الأسلوب والغرض لتوليد رد مناسب',
    'اكتب أمراً واضحاً للذكاء الاصطناعي لكتابة رد على الرسالة',
    'لديك موعد يوم الأحد الساعة العاشرة صباحاً',
    'حدد في طلبك: هل الرد قصير أم رسمي؟',
  ],
  [
    3,
    'الاستخدام الآمن',
    'تعلم كيف تتحقق من إجابات الذكاء الاصطناعي',
    'quiz',
    'تجنب مشاركة المعلومات الحساسة والتحقق من المصادر الأصلية',
    'اختر التصرف الآمن عند التعامل مع الذكاء الاصطناعي',
    'رسالة تطلب رقم الهوية أو كلمة المرور',
    'لا تشارك بياناتك الشخصية مع أي أداة ذكاء اصطناعي',
  ],
];

for (const lesson of DEFAULT_LESSONS) {
  insertLesson.run(...lesson);
}

module.exports = db;
