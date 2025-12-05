# AI Development Quiz App (Backend)

This repository implements the backend for the "AI Development Quiz App" coding challenge.

Highlights
- RESTful API (Express + TypeScript)
- SQLite persistence using Prisma ORM
- Asynchronous notification system implemented as a persistent background job worker (polling style)
- Mock email service (no real emails sent)
- Seeded data: 2 quizzes with 5+ questions each (rich text using Markdown)
- Unit tests (Jest) covering scoring, feedback and notification flow

What you'll find
- API endpoints for quiz management, attempts, users, and notifications
- Background worker that processes notification jobs and updates notification status
- Basic input validation and error handling
- Project designed with separation of concerns and clear service layers

Quickstart (development)
1. Prerequisites:
   - Node.js 18+
   - npm

2. Install
   npm install

3. Generate Prisma client & migrate (creates SQLite DB `dev.db`)
   npx prisma migrate dev --name init --preview-feature
   OR
   npx prisma db push

4. Seed data
   npm run seed

5. Start the server (also starts the notification worker in-process)
   npm run dev

6. Run tests
   npm test

API Overview (major endpoints)
- GET /api/quizzes
  - Returns list of quizzes (id, title, description)
- GET /api/quizzes/:id
  - Returns quiz details including questions and options (option correctness hidden)
- POST /api/quizzes
  - Create a new quiz (supports rich text content)
- POST /api/attempts/start
  - Start a quiz attempt; returns attempt id and questions (without correct answers)
- POST /api/attempts/:attemptId/submit
  - Submit answers for an attempt; returns scoring, breakdown, feedback, and triggers async notification
- GET /api/users/:userId/attempts
  - Get all attempts for a user
- GET /api/attempts/:attemptId
  - Get detailed attempt results (includes per-question correctness and explanations)
- GET /api/users/:userId/stats
  - Get aggregate stats for a user (total attempts, average score)

Design notes
- Asynchronous notifications: when a quiz is submitted, a Notification record is created with status `pending`. A background worker polls the DB for pending notifications and calls the mock email service. The worker implements retries with exponential backoff and logs/fails gracefully; quiz submission will not fail if the email worker is down.
- SQLite + Prisma chosen for simplicity and type-safe DB access; worker persistence is implemented in DB to ensure notifications survive restarts.
- Rich text: questions and explanations use Markdown strings so future UI can render rich content.

Files in this proposal include source, Prisma schema, seed, tests, and configs. See the code files below for implementation details.