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

### GET /api/lessons

Return all available lessons.

Response — 200 OK:

```json
[
  {
    "id": 1,
    "title": "التعرف على الذكاء الاصطناعي",
    "description": "تعلم كيف تطرح سؤالاً على الذكاء الاصطناعي",
    "type": "chat"
  },
  {
    "id": 2,
    "title": "كتابة الأوامر وتحسينها",
    "description": "تعلم كيف تكتب تعليمات واضحة",
    "type": "prompt"
  },
  {
    "id": 3,
    "title": "الاستخدام الآمن",
    "description": "تعلم كيف تتحقق من إجابات الذكاء الاصطناعي",
    "type": "quiz"
  }
]
```

### GET /api/lessons/:id

Return details of a specific lesson.

Response — 200 OK:

```json
{
  "id": 1,
  "title": "التعرف على الذكاء الاصطناعي",
  "description": "تعلم كيف تتواصل مع الذكاء الاصطناعي",
  "type": "chat",
  "objective": "طرح سؤال واضح",
  "instructions": "اطلب من الذكاء الاصطناعي شرح الرسالة",
  "example": "لديك موعد يوم الأحد الساعة العاشرة صباحاً",
  "hint": "اطلب شرح الرسالة بلغة بسيطة"
}
```

Return 404 if the lesson does not exist.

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

- Frontend and backend must follow the same API contract.
- Frontend developers may use mock responses until backend endpoints are available.
- Do not change endpoint names or response fields without notifying the team.
- Test every endpoint before frontend integration.
- Follow MVP.md and AGENTS.md.
- Prioritize essential MVP functionality.
