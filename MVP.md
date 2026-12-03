# Musaed — MVP Requirements

Version: 1.1

## 1. Project Vision

Musaed is an Arabic-first interactive educational platform designed to help beginners overcome their fear of artificial intelligence through guided, practical learning experiences inspired by video game tutorials.

## 2. Main Objective

Enable users to communicate with AI confidently, effectively, safely, and independently.

## 3. Target Audience

- Children and young learners.
- Elderly people.
- Arabic-speaking users.
- Users with limited technical or AI experience.

## 4. Core User Journey

1. Open the landing page.
2. Register a new account or log in to an existing account.
3. Access the user dashboard.
4. Start or resume the guided tutorial.
5. Complete Mission 1: Understanding AI.
6. Complete Mission 2: Writing and Improving Prompts.
7. Complete Mission 3: AI Safety and Critical Thinking.
8. View the completion screen.
9. Save learning progress to the database.

## 5. Essential Features (P0)

### 5.1 Authentication

- User registration using email and password.
- User login using email and password.
- Registration and login forms collect only email and password; no username field is required for the MVP.
- Email and password validation.
- Duplicate email prevention.
- Secure password hashing.
- Secure session management.
- Persistent server-side sessions identified by secure HTTP-only cookies; no bearer token is stored in the browser.
- Protected user dashboard and user-specific endpoints.
- Logout functionality.
- User-friendly Arabic authentication error messages.

### 5.2 User Dashboard

- Display available learning missions.
- Display completed and remaining missions.
- Retrieve learning progress from the database.
- Allow users to start or resume their learning journey.

### 5.3 Learning Experience

- Guided interactive learning missions.
- Live AI integration.
- Ready-to-use examples.
- Message explanation.
- Reply generation and modification.
- Interactive hints.
- Educational feedback after each mission.
- AI safety and privacy exercises.
- Mission progress tracking.
- Copy response functionality.
- Completion screen.
- Loading, error and retry states.

### 5.4 User Interface

- Arabic-first responsive interface.
- RTL support.
- Accessible typography and navigation.
- Beginner-friendly design.
- Mobile and desktop compatibility.
- Consistent and reusable UI components.

### 5.5 Database Integration

- SQLite is the MVP database for accounts, lessons, server-side sessions, and progress. Deployment must provide persistent storage for the database file and serve the frontend and API from the same site.
- Store registered user accounts.
- Store email addresses with a unique constraint.
- Store secure password hashes instead of plain-text passwords.
- Store user learning progress.
- Retrieve user progress after login.
- Associate each progress record with its authenticated user.
- Prevent unauthorized access to other users' data.

## 6. Mission Structure

Every mission must contain:

- Title.
- Learning objective.
- Simple instructions.
- Practical example.
- User interaction.
- Hints when needed.
- Educational feedback.
- Completion condition.

### Mission 1: Understanding AI

Teach the user how to interact with AI by explaining an everyday Arabic message.

The user should understand how to ask AI questions and provide relevant context.

### Mission 2: Writing and Improving Prompts

Teach the user how to provide clear instructions, generate a reply and improve the response.

The user should understand how additional instructions affect AI responses.

### Mission 3: AI Safety and Critical Thinking

Teach the user to identify AI mistakes, verify important information and avoid sharing sensitive personal information.

The user should understand that AI is not always correct.

### Lesson IDs and completion

- Lesson `1` is Understanding AI (`chat`), lesson `2` is Writing and Improving Prompts (`prompt`), and lesson `3` is AI Safety and Critical Thinking (`quiz`). IDs are stable across the API and database.
- Lessons `1` and `2` are completed only when the authenticated user passes `POST /api/evaluate` with a backend-validated score of at least `70` out of `100`. A chat reply alone does not complete a lesson.
- Lesson `3` is completed only when the backend validates the correct safety-quiz answer through `POST /api/progress/complete`. The example correct answer ID is `verify-original-message`.
- Passing a lesson writes one progress record for that authenticated user and lesson. Repeated passes do not create duplicate records. The completion screen appears after all three lessons are completed.

## 7. Optional Features (P1)

- Personalized onboarding.
- AI companion character.
- XP and gamification.
- Independent final challenge.
- Expense organization.
- Voice interaction.
- Before-and-after confidence assessment.
- Forgot password functionality.
- Email verification.
- Google authentication.

Optional features must not delay essential MVP functionality.

## 8. Non-Functional Requirements

### Security

- Never store plain-text passwords.
- Use an established authentication library and secure password hashing.
- Store API keys and database credentials exclusively on the backend.
- Use environment variables for secrets.
- Validate user input on the backend.
- Protect authenticated endpoints.
- Prevent unauthorized access to user data.
- Use parameterized database queries or an ORM.
- Use HTTPS in the deployed application.

### Privacy

- Collect only necessary user information.
- Do not store sensitive AI conversation data unnecessarily.
- Warn users against sharing passwords and private information with AI.
- Do not expose user credentials to AI services.
- Use fictional examples during the tutorial.

### Usability

- Mobile and desktop responsiveness.
- Accessible typography and navigation.
- Beginner-friendly Arabic language.
- Clear loading, success and error messages.

### Maintainability

- Reusable frontend components.
- Clear frontend and backend separation.
- Consistent REST API contracts.
- Organized database models.
- Clear project documentation.

## 9. Out of Scope

- Complex user profiles.
- Advanced role-based permission systems.
- Payment systems.
- AI tool marketplace.
- Free API key distribution.
- Social features.
- Admin dashboard.
- Full conversation history.
- Advanced analytics.
- Complex personalization engines.

## 10. Definition of Done

The MVP is complete when:

- A new user can register using an email and password.
- Registered users can log in and log out.
- User credentials are stored securely in the database.
- Unauthorized users cannot access protected resources.
- All three core missions can be completed.
- Message explanation and reply generation use real AI.
- Users receive educational feedback after each mission.
- Learning progress is saved to the database.
- Returning users can resume their learning journey.
- Users learn essential AI safety principles.
- The website works on mobile and desktop.
- API errors are handled appropriately.
- No API keys or database credentials are exposed to the frontend.
- A first-time user can complete the experience without assistance from the development team.

## 11. Development Rules

- Follow MVP.md, API.md, DESIGN.md and AGENTS.md.
- Prioritize P0 requirements before P1 requirements.
- Do not introduce new dependencies unnecessarily.
- Do not modify shared API contracts without team approval.
- Do not expose secrets or API credentials.
- Do not implement out-of-scope features.
- Use reusable components and services.
- Prioritize a complete working user journey over additional functionality.
