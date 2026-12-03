# Database Design — Musaed (Mohammed's Scope & API v1.1 Alignment)

This document defines the database schema, relationships, constraints, and data-access rules for **Musaed**, with a focus on **Mohammed's assigned endpoints** (`POST /api/chat` and `POST /api/evaluate` + saving progress on pass) and coordination with **Ammar** (`users`, `lessons`, `user_progress`).

---

## 1. Entity-Relationship Overview

```text
users (1) ────────< (N) user_progress (N) >──────── (1) lessons
```

- A **User** can have zero or more **UserProgress** records (at most one per lesson).
- A **Lesson** can have zero or more **UserProgress** records across different users.
- **No AI conversation logs or sensitive prompts** are stored in the database (per `MVP.md` Privacy requirements).

---

## 2. Tables & Columns (Standard SQL — SQLite / PostgreSQL Compatible)

### 2.1 `users` (Owned by Ammar, Referenced by Mohammed)
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` / `UUID` | `PRIMARY KEY` | Authenticated user identifier |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Stored lowercase, trimmed |
| `password_hash` | `TEXT` | `NOT NULL` | Salted bcrypt hash (never returned in API) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Account creation timestamp |

### 2.2 `lessons` (Owned by Ammar, Read by Mohammed)
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Lesson ID (`1`, `2`, `3`) |
| `title` | `TEXT` | `NOT NULL` | Arabic lesson title |
| `description` | `TEXT` | `NOT NULL` | Short Arabic description |
| `type` | `TEXT` | `NOT NULL` | `'chat'`, `'prompt'`, or `'quiz'` |
| `objective` | `TEXT` | `NOT NULL` | Used by `/api/evaluate` to grade prompts |
| `instructions` | `TEXT` | `NOT NULL` | Step-by-step guidance |
| `example` | `TEXT` | `NOT NULL` | Default context/example message |
| `hint` | `TEXT` | `NOT NULL` | Beginner hint |

### 2.3 `user_progress` (Shared: Written by Mohammed on `/api/evaluate` pass, Read/Completed by Ammar)
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY` | Record ID |
| `user_id` | `INTEGER` / `UUID` | `NOT NULL, REFERENCES users(id) ON DELETE CASCADE` | Always taken from authenticated session (`req.user.id`) |
| `lesson_id` | `INTEGER` | `NOT NULL, REFERENCES lessons(id) ON DELETE CASCADE` | Lesson completed |
| `completed` | `BOOLEAN` / `INTEGER` | `NOT NULL DEFAULT 0` | `1` / `true` when passed |
| `score` | `INTEGER` | `NOT NULL DEFAULT 0, CHECK (score >= 0 AND score <= 100)` | Evaluation score (0–100) |
| `completed_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Last completion timestamp |
| — | — | `UNIQUE (user_id, lesson_id)` | Prevents duplicate rows on repeated submissions |

---

## 3. SQL Schema Definition

```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  UNIQUE (user_id, lesson_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);
```

---

## 4. How Mohammed's Endpoints Use the Database

### `POST /api/chat`
1. Requires authenticated session (`req.user.id`).
2. Reads `lessonId` from `lessons` to validate the lesson exists (`404` if not) and fetch `objective` / `example` context if needed.
3. Calls AI provider **without** sending `user_id` or `email` to the AI service.
4. Returns `{ reply, learningTip, suggestedActions }`.

### `POST /api/evaluate`
1. Requires authenticated session (`req.user.id`).
2. Reads `lessonId` from `lessons` (`404` if not found) to get `objective` and `type`.
3. Calls AI provider to evaluate `prompt` against `objective` and `context`, returning `{ success, score, feedback, improvementTip, nextLevel }`.
4. **If `success === true`**, executes parameterized upsert into `user_progress`:
   ```sql
   INSERT INTO user_progress (user_id, lesson_id, completed, score, completed_at)
   VALUES (?, ?, 1, ?, CURRENT_TIMESTAMP)
   ON CONFLICT (user_id, lesson_id) DO UPDATE SET
     completed = 1,
     score = MAX(user_progress.score, excluded.score),
     completed_at = CURRENT_TIMESTAMP;
   ```
5. Returns `nextLevel: null` if `success === false` or if there is no next lesson.

---

## 5. Comparison & Conflict Matrix (Current Branch vs. Team Proposal v1.1)

Use this checklist when the frontend and team leader finalize `API.md`:

| Item | Current Local State (`mohammed` branch) | Team Proposal (`API.md v1.1`) | Action Needed Once Approved |
| :--- | :--- | :--- | :--- |
| **Auth & Progress Routes** | Implemented in `routes/auth.js` & `routes/progress.js` | Assigned to **Ammar** (Mohammed owns `/api/chat` & `/api/evaluate`) | Keep only if team needs them, or remove/hand over to Ammar to avoid merge conflicts |
| **`user_progress` Column Name** | `mission_id` in `backend/data/db.js` | `lesson_id` + `lessons` table | Rename `mission_id` → `lesson_id` and add `lessons` table |
| **Session Mechanism** | JWT (`Authorization: Bearer`) | HTTP-only session cookies | Align middleware with Ammar & Abdullah |
| **Database Engine** | SQLite (`better-sqlite3`) | Checklist mentions confirming PostgreSQL | Keep SQLite for MVP speed or swap driver if PostgreSQL is confirmed |
| **`/api/chat` & `/api/evaluate`** | Logic ready in `services/aiService.js` | Required endpoints for **Mohammed** | Add `routes/ai.js` + `controllers/aiController.js` matching exact v1.1 JSON fields and saving `user_progress` on pass |
