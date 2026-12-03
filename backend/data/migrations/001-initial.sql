CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (
    email <> '' AND email = lower(trim(email, char(9, 10, 11, 12, 13, 32)))
  ),
  password_hash TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lessons (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('chat', 'prompt', 'quiz')),
  objective TEXT NOT NULL,
  instructions TEXT NOT NULL,
  example TEXT NOT NULL,
  hint TEXT NOT NULL
);

CREATE TABLE user_progress (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  score INTEGER NOT NULL DEFAULT 0 CHECK (typeof(score) = 'integer' AND score BETWEEN 0 AND 100),
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, lesson_id)
);
