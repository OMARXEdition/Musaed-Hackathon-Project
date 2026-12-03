# API contract
Base URL: /api. JSON responses. Only health is implemented; the following lesson and AI endpoints are proposed contracts for the team to implement.

- GET /api/health -> {"message":"Backend is working!"}
- GET /api/lessons -> [{"id":1,"title":"First prompt","description":"Ask AI a question"}]
- GET /api/lessons/:id -> one lesson object
- POST /api/chat: {"message":"Hello"} -> {"reply":"Hello!"}
- POST /api/evaluate: {"lessonId":1,"prompt":"Explain gravity simply"} -> {"success":true,"score":90,"feedback":"Clear prompt!","nextLevel":2}
- Errors: appropriate HTTP status and {"error":"Short explanation"}.

Agree on changes with the team before implementation. Keep provider credentials on the backend.
