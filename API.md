# Musaed — API Contract

Version: 1.2

## 1. General Rules

- Base URL: `/api`
- Request format: JSON
- Response format: JSON
- User-facing messages must be in Arabic.
- All provider credentials must remain on the backend.
- Authentication is required for AI interactions and user progress endpoints.
- User identity must be determined from the authenticated session, not from a user ID supplied by the frontend.
- Agree on contract changes with the team before implementation.
- On `main`, `/api/health`, both lesson read routes, and a basic `/api/chat` are implemented. The current chat route is not authenticated and returns only `{ "reply": "..." }`; it must be aligned with this contract before frontend integration. Auth, evaluation, and progress endpoints are not yet implemented.

### Confirmed MVP decisions

- Registration and login accept email and password only. There is no username field.
- Use SQLite for MVP accounts, lessons, persistent server-side sessions, and progress. The deployed database file requires persistent storage.
- Use an opaque session ID in an HTTP-only cookie. Set `Secure` in production and `SameSite=Lax`; expire and invalidate sessions server-side. Do not use browser-stored bearer tokens. Serve the frontend and API from the same site for the MVP (the Vite proxy is same-origin locally). The frontend sends cookies with `credentials: 'include'`; if origins differ, configure credentialed CORS for the exact frontend origin and CSRF protection. A cross-site deployment needs a separate cookie review before implementation.
- Lesson IDs are fixed: `1` Understanding AI (`chat`), `2` Writing and Improving Prompts (`prompt`), `3` AI Safety and Critical Thinking (`quiz`).
- Ammar owns the shared progress-writing service. Muhamed's evaluation handler calls it after a passing evaluation; Ammar's safety-quiz handler calls the same service after a correct answer. Neither handler accepts a user ID from the client.

## 2. Health Check

### GET /api/health

Check whether the backend is running.

Response — 200 OK:

```json
{
  "message": "Backend is working!"
}
```

## 3. Authentication

### POST /api/auth/register

Register a new user.

Request:

```json
{
  "email": "user@example.com",
  "password": "ExamplePassword123!"
}
```

Response — 201 Created:

```json
{
  "message": "تم إنشاء الحساب بنجاح",
  "user": {
    "id": "user-uuid",
    "email": "user@example.com"
  }
}
```

Requirements:

- Accept only `email` and `password` as account fields for the MVP.
- Validate email and password.
- Prevent duplicate email registration.
- Hash passwords before database storage.
- Never return passwords or password hashes.
- Establish an authenticated session after successful registration.
- Set the HTTP-only session cookie on success; do not return a bearer token.

### POST /api/auth/login

Authenticate an existing user.

Request:

```json
{
  "email": "user@example.com",
  "password": "ExamplePassword123!"
}
```

Response — 200 OK:

```json
{
  "message": "تم تسجيل الدخول بنجاح",
  "user": {
    "id": "user-uuid",
    "email": "user@example.com"
  }
}
```

Establish a secure authenticated session and set the HTTP-only session cookie. Do not return a bearer token.

### POST /api/auth/logout

Terminate the authenticated session.

Invalidate the server-side session and clear its cookie.

Response — 200 OK:

```json
{
  "message": "تم تسجيل الخروج بنجاح"
}
```

### GET /api/auth/me

Return the currently authenticated user.

Response — 200 OK:

```json
{
  "id": "user-uuid",
  "email": "user@example.com"
}
```

Return 401 Unauthorized if the user is not authenticated.

## 4. Lessons

The lesson read endpoints on `feature/lessons-sqlite` read the SQLite `lessons` table. The JSON catalog at `backend/data/lessons.json` remains the repeatable development seed source. No endpoint URL or response field has changed.

### Local setup and Postman requests

Run from `backend/` after installing the existing dependencies:

```sh
npm run db:migrate -- data/musaed.sqlite
npm run db:seed -- data/musaed.sqlite
npm start
```

Before running the development seed, set `MUSAED_SEED_PASSWORD` in your shell to a local test password of 12 to 72 UTF-8 bytes. The seed also creates a demo account and sample progress; use it only on a development database. Do not commit the password. Re-running the seed refreshes the lesson content without duplicating lessons.

The server uses `DATABASE_PATH`, then `DB_PATH`, or defaults to `backend/data/musaed.sqlite`. If using a custom database path, pass that same path to both migration and seed commands. Run migration and seed before startup. Database files are local, ignored by Git, and must be populated separately on each deployment with persistent storage.

With the default port `5000`, use these Postman requests:

| Method | URL | Expected result |
| --- | --- | --- |
| GET | `http://localhost:5000/api/lessons` | `200` and three lesson summaries in ID order |
| GET | `http://localhost:5000/api/lessons/1` | `200` and the AI introduction lesson |
| GET | `http://localhost:5000/api/lessons/2` | `200` and the prompt-writing lesson |
| GET | `http://localhost:5000/api/lessons/3` | `200` and the AI safety lesson |
| GET | `http://localhost:5000/api/lessons/999` | `404` and an Arabic JSON error |

Both lesson read endpoints are public: no authentication, request body, or custom headers are required. When `PORT` is configured, replace `5000` with that port. The frontend can use relative `/api/lessons` URLs through the existing Vite proxy.

### GET /api/lessons

Return lesson summaries ordered by numeric `id` ascending. Each object contains only `id` (integer), `title`, `description`, and `type` (strings). Fixed seed IDs and types are `1` / `chat`, `2` / `prompt`, and `3` / `quiz`. An empty table returns `200` with `[]`.

Response ? 200 OK (current seeded content):

```json
[
  {
    "id": 1,
    "title": "التعرف على الذكاء الاصطناعي",
    "description": "تعلّم كيف تطرح سؤالًا على الذكاء الاصطناعي.",
    "type": "chat"
  },
  {
    "id": 2,
    "title": "كتابة الأوامر وتحسينها",
    "description": "تعلّم كيف تكتب تعليمات واضحة وتحسّن الرد الذي تحصل عليه.",
    "type": "prompt"
  },
  {
    "id": 3,
    "title": "الاستخدام الآمن",
    "description": "تعلّم كيف تتحقق من إجابات الذكاء الاصطناعي وتحمي معلوماتك الخاصة.",
    "type": "quiz"
  }
]
```

### GET /api/lessons/:id

Return a single lesson object containing the same summary fields plus `objective`, `instructions`, `example`, and `hint` (all strings). Select only public fields; internal quiz answers must never be returned.

The expanded Arabic content is approximately 350 words per lesson. `instructions` is plain text with section labels, single newlines, and blank lines between sections. Preserve line breaks in the lesson page, for example with CSS `white-space: pre-wrap` on the text container. Display it as text with right-to-left direction. The other fields remain plain strings; there is no new `content` field or sections array.

Response ? 200 OK for `/api/lessons/1` (current seeded content):

```json
{
  "id": 1,
  "title": "التعرف على الذكاء الاصطناعي",
  "description": "تعلّم كيف تطرح سؤالًا على الذكاء الاصطناعي.",
  "type": "chat",
  "objective": "تعرّف على دور الذكاء الاصطناعي في مساعدتك على فهم النصوص، وتدرّب على طرح سؤال واضح مع إرفاق الرسالة الأصلية، ثم راجع الإجابة للتأكد من أنها تحافظ على المعلومات المهمة.",
  "instructions": "ما الذكاء الاصطناعي؟\nالذكاء الاصطناعي تقنية تستطيع مساعدتك في مهام مثل شرح رسالة، وتلخيص نص، واقتراح أفكار. عندما تكتب له طلبًا، فإنه يولّد إجابة اعتمادًا على ما تعلّمه والمعلومات التي تضعها في المحادثة. قد تكون الإجابة مفيدة، لكنها قد تحتوي على خطأ أو تفاصيل لم تذكرها. لذلك تعامل معه كمساعد، وراجع ما يكتبه.\n\nمتى نستفيد منه؟\nتخيّل أنك استلمت رسالة فيها موعد ولم تفهمها جيدًا. يمكنك أن تطلب شرح الكلمات الصعبة أو استخراج اليوم والساعة. كلما أوضحت ما تحتاج إليه، أصبح من الأسهل أن تحصل على إجابة مناسبة. لا يفترض المساعد أنه يعرف الرسالة الموجودة عندك، لذا أرفق النص الذي تريد فهمه بعد إزالة أي معلومات خاصة.\n\nالخطوة الأولى: اقرأ الرسالة\nاقرأ المثال وحدد المعلومات الأساسية: ما الحدث؟ وفي أي يوم؟ وفي أي ساعة؟ لا تحتاج إلى فهم كل كلمة قبل أن تسأل، لكن حاول أن تحدد الجزء الذي يسبب لك الحيرة.\n\nالخطوة الثانية: اكتب طلبًا واضحًا\nابدأ بفعل يصف ما تريده، مثل «اشرح» أو «لخّص». ثم أرفق الرسالة وحدد شكل الإجابة: «اشرح هذه الرسالة بلغة بسيطة في جملة واحدة، واذكر يوم الموعد وساعته: لديك موعد يوم الأحد الساعة العاشرة صباحًا». هذا أوضح من كتابة «لم أفهم» دون إرفاق الرسالة.\n\nالخطوة الثالثة: راجع الإجابة\nقارن الشرح بالرسالة الأصلية. هل بقي اليوم هو الأحد؟ وهل بقيت الساعة العاشرة صباحًا؟ إذا أضاف المساعد مكانًا أو تاريخًا غير موجود، اطلب منه الالتزام بالنص وعدم تخمين التفاصيل. وإذا بقيت كلمة غير واضحة، اسأل عنها مباشرة.\n\nجرّب بنفسك\nاكتب طلبك لشرح رسالة الموعد، ثم حسّنه إذا كانت الإجابة طويلة أو صعبة. يمكنك أن تقول: «استخدم كلمات أبسط». قبل إنهاء النشاط، تأكد أنك تستطيع ذكر اليوم والساعة بنفسك وشرح سبب أهمية إرفاق النص الأصلي.",
  "example": "لديك موعد يوم الأحد الساعة العاشرة صباحًا.",
  "hint": "استخدم هذه الصيغة: «اشرح [النص] بلغة بسيطة، وركّز على [المعلومة المطلوبة]، واكتب الإجابة في [الطول المناسب]». إذا لم تحصل على ما تحتاج إليه، وضّح الجزء الصعب في سؤال متابعة. لا تضف اسمك أو رقم هاتفك إلى التدريب، وراجع اليوم والساعة في النص الأصلي."
}
```

Response ? 404 Not Found for an unknown lesson ID or an invalid ID representation, such as `invalid`, `01`, or `1.0`:

```json
{
  "error": "الدرس غير موجود."
}
```

Reading a lesson does not mark it completed. Lesson `3` details provide the safety lesson text; these read endpoints do not return quiz choices or an answer key. Completion remains the responsibility of the separately documented evaluation and progress endpoints.

## 5. AI Interaction

### POST /api/chat

Send a message to the AI assistant within a lesson.

Authentication required.

Request:

```json
{
  "lessonId": 1,
  "message": "اشرح لي الرسالة بلغة بسيطة",
  "context": "لديك موعد يوم الأحد الساعة العاشرة صباحاً"
}
```

Response — 200 OK:

```json
{
  "reply": "موعدك يوم الأحد الساعة العاشرة صباحاً.",
  "learningTip": "استخدام تعليمات واضحة يساعدك في الحصول على إجابة أفضل.",
  "suggestedActions": [
    "اكتب رداً على الرسالة",
    "اشرحها بطريقة أبسط"
  ]
}
```

Requirements:

- `lessonId` must be `1` or `2` for the MVP; lesson `3` uses the safety-quiz endpoint.
- Validate user input and lesson ID.
- Respond in beginner-friendly Arabic.
- Support Arabic dialects.
- Provide educational guidance.
- Never send user credentials to the AI provider.
- Handle provider failures and timeouts.

## 6. Prompt Evaluation

### POST /api/evaluate

Evaluate a user's prompt based on the lesson objective.

Authentication required.

Request:

```json
{
  "lessonId": 2,
  "prompt": "اكتب رداً قصيراً ورسمياً لتأكيد حضوري",
  "context": "لديك موعد يوم الأحد الساعة العاشرة صباحاً"
}
```

Response — 200 OK:

```json
{
  "success": true,
  "score": 90,
  "feedback": "أحسنت! تعليماتك واضحة ومحددة.",
  "improvementTip": "يمكنك إضافة تاريخ الموعد لجعل الرد أكثر دقة.",
  "nextLevel": 3
}
```

Requirements:

- Accept `lessonId` `1` or `2` only. A successful chat response by itself never completes lesson `1`.
- Score must be an integer between 0 and 100.
- Evaluate clarity, context and relevance to the lesson objective. Lesson `1` asks the user to request a clear explanation of the example message; lesson `2` asks for a reply with clear intent and instructions.
- The backend sets `success` to `true` only for a validated score of at least `70`. A lower or invalid score fails and does not write progress.
- Provide supportive educational feedback.
- The backend determines whether the user passes.
- On a pass, Muhamed's evaluation handler calls Ammar's shared progress service to upsert `(authenticated user ID, lesson ID, score)` before returning success. A failed write must return an error rather than claim completion.
- Return `nextLevel: null` if there is no next lesson or the user has not passed.
- Repeated successful submissions must not create duplicate progress records.

## 7. User Progress

### GET /api/progress

Retrieve the authenticated user's learning progress.

Authentication required.

Response — 200 OK:

```json
{
  "completedLessons": [1, 2],
  "currentLesson": 3,
  "totalLessons": 3,
  "completionPercentage": 67
}
```

`currentLesson` is the first incomplete lesson ID; it is `null` after all three lessons are completed. `completionPercentage` is the rounded percentage of the three fixed lessons completed.

### POST /api/progress/complete

Submit an answer for the AI safety quiz.

Authentication required.

Request:

```json
{
  "lessonId": 3,
  "answerId": "verify-original-message"
}
```

Response — 200 OK:

```json
{
  "success": true,
  "feedback": "إجابة صحيحة! تحقق دائماً من المصدر الأصلي.",
  "completedLessons": [1, 2, 3],
  "completionPercentage": 100
}
```

Requirements:

- Accept only lesson `3` for this endpoint. The example correct answer ID is `verify-original-message`; the backend owns the answer key and checks it. A wrong answer does not write progress.
- Validate the answer on the backend.
- Ammar's handler calls the same shared progress service used by evaluation after a correct answer; store score `100` for this quiz pass.
- Save progress only when the completion condition is satisfied, before returning success.
- For a wrong answer, return 200 with `success: false`, an Arabic `feedback` message, and unchanged `completedLessons` and `completionPercentage`.
- Prevent duplicate progress records.
- Never accept another user's ID from the frontend.
- Only modify the authenticated user's progress.

## 8. Error Handling

All error responses must follow a consistent format.

```json
{
  "error": "حدث خطأ، يرجى المحاولة مرة أخرى"
}
```

HTTP status codes:

- 400: Invalid request or input.
- 401: Authentication required or invalid credentials.
- 403: Access forbidden.
- 404: Resource not found.
- 409: Duplicate email.
- 429: Too many requests.
- 500: Internal server error.
- 503: AI provider temporarily unavailable.

Never expose stack traces, database credentials or internal provider errors.

## 9. Security Requirements

- Store passwords as secure password hashes.
- Use an established authentication library.
- Use secure HTTP-only session cookies.
- Use HTTPS in production.
- Configure appropriate SameSite and CSRF protection.
- Keep secrets in backend environment variables.
- Validate all input on the backend.
- Apply rate limits to authentication and AI endpoints.
- Prevent unauthorized access to user progress.
- Do not log passwords or sensitive user content.

## 10. Development Rules

### Admin dashboard (feature/admin-dashboard)

`GET /api/admin/dashboard` uses the existing cookie session and checks SQLite admin membership on every request.
Success `200`: `{ "totalUsers": 2, "users": [{ "id": "1", "email": "admin@example.com" }, { "id": "2", "email": "learner@example.com" }] }`.
Accounts are returned in ID order, including administrators. Only IDs and emails are public in this response.
Missing, expired, or invalid sessions return `401` with `{ "error": "يرجى تسجيل الدخول." }`.
Signed-in non-admins return `403` with `{ "error": "هذه الصفحة متاحة للمشرفين فقط." }`.
Database read failures return `500` with an Arabic error. Responses use `Cache-Control: no-store`.
Admin privileges cannot be requested during registration. Provision a new admin locally with `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables, then run `node scripts/createAdmin.js` from `backend/`. No default admin credentials are committed. This additive contract is for team review with the admin feature.

- Frontend and backend must follow the same API contract.
- Frontend developers may use mock responses until backend endpoints are available.
- Do not change endpoint names or response fields without notifying the team.
- Test every endpoint before frontend integration.
- Follow MVP.md and AGENTS.md.
- Prioritize essential MVP functionality.
