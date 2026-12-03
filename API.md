# Musaed — API Contract

Version: 1.1

## 1. General Rules

- Base URL: `/api`
- Request format: JSON
- Response format: JSON
- User-facing messages must be in Arabic.
- All provider credentials must remain on the backend.
- Authentication is required for AI interactions and user progress endpoints.
- User identity must be determined from the authenticated session, not from a user ID supplied by the frontend.
- Agree on contract changes with the team before implementation.
- Only the health endpoint is currently implemented. Other endpoints are proposed contracts.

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

- Validate email and password.
- Prevent duplicate email registration.
- Hash passwords before database storage.
- Never return passwords or password hashes.
- Establish an authenticated session after successful registration.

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

Establish a secure authenticated session.

### POST /api/auth/logout

Terminate the authenticated session.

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

- Score must be between 0 and 100.
- Evaluate clarity, context and relevance to the lesson objective.
- Provide supportive educational feedback.
- The backend determines whether the user passes.
- Save successful lesson completion to the database.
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

- Validate the answer on the backend.
- Save progress only when the completion condition is satisfied.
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
