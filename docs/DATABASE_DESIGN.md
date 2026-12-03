# Database Design — Musaed MVP

Version: 1.2. This is the agreed schema direction, not an implementation report. No database code is integrated on `main` yet.

## Database decision

Use SQLite for the hackathon MVP. It supports the three fixed lessons, accounts, persistent server-side sessions, and per-user progress without a separate database service. The deployment must provide a persistent writable volume for the database file; an ephemeral serverless filesystem is not suitable. Never commit the database file or credentials.

## Tables

### `users`

| Column | Type | Rule |
| --- | --- | --- |
| `id` | INTEGER | Primary key |
| `email` | TEXT | Required, unique after trim and lowercase normalization |
| `password_hash` | TEXT | Required; never return or log it |
| `created_at` | DATETIME | Required |

There is no username field in the MVP registration or login contract.

### `lessons`

| ID | Type | Mission |
| --- | --- | --- |
| `1` | `chat` | Understanding AI |
| `2` | `prompt` | Writing and Improving Prompts |
| `3` | `quiz` | AI Safety and Critical Thinking |

Store the Arabic title, description, objective, instructions, example, and hint for each lesson. These IDs are stable in the database, API, and frontend.

### `user_progress`

| Column | Type | Rule |
| --- | --- | --- |
| `user_id` | INTEGER | Required foreign key to `users.id` |
| `lesson_id` | INTEGER | Required foreign key to `lessons.id` |
| `score` | INTEGER | Required, between `0` and `100` |
| `completed_at` | DATETIME | Required, first successful completion time |

The pair `(user_id, lesson_id)` is unique. A row represents a completed lesson; do not create pending rows. Enable SQLite foreign-key enforcement on every connection. Repeated passes keep one row, preserve the first completion time, and may raise the stored score.

### Sessions

Use a persistent SQLite-backed store compatible with the selected established session library. The browser receives only an opaque session ID in an HTTP-only cookie. Sessions must expire, survive a server restart until expiry, and be invalidated on logout. Do not use an in-memory production session store or browser-stored bearer token. The session library may own its table schema.

## Completion and write ownership

| Lesson | Passing condition | Progress write |
| --- | --- | --- |
| `1` | `POST /api/evaluate` returns a backend-validated score of at least `70` for a clear explanation request | Muhamed's handler calls Ammar's shared progress service |
| `2` | `POST /api/evaluate` returns a backend-validated score of at least `70` for a clear reply-generation prompt | Muhamed's handler calls the same service |
| `3` | `POST /api/progress/complete` validates the correct safety-quiz answer | Ammar's handler calls the same service with score `100` |

Ammar owns the single progress-writing service and schema. It derives `user_id` from the authenticated session, validates the lesson ID, and uses a parameterized upsert. The evaluator never writes SQL directly. A handler returns success only after the progress write succeeds. `GET /api/progress` reads only the authenticated user's records.

Do not store AI conversation logs or sensitive prompts. Never send user IDs, email addresses, or credentials to the AI provider.

## Integration checks

- Registration and login store normalized email and a secure password hash; duplicate emails fail.
- A server restart preserves valid sessions; logout invalidates them.
- An unauthenticated request cannot read or write progress.
- Evaluation scores `69` and `70` produce different completion outcomes; only `70` passes.
- Repeating a successful evaluation or quiz answer leaves one progress row per user and lesson.
- A wrong safety answer leaves progress unchanged.
- Progress reads for one account never include another account's records.
