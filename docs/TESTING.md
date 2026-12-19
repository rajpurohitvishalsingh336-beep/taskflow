# TaskFlow Testing & Quality Verification

## 1. Automated Backend Test Suite

Executed via `npm --prefix server test` (`node --test tests/*.test.js`):

- **Test Files**:
  - [api.test.js](file:///C:/Users/rpvis/.gemini/antigravity/scratch/taskflow/server/tests/api.test.js): Validator edge cases (`body: null`, arrays, unknown fields, `2026-02-30` rollover, consecutive-dot emails), Mongoose `validateSync()` & `toJSON()` checks, 24-hex ObjectId checks, deterministic `503 DB_UNAVAILABLE` test, `400 INVALID_JSON`, `413 PAYLOAD_TOO_LARGE`, and query-safe `404 NOT_FOUND`.
  - [workflows.test.js](file:///C:/Users/rpvis/.gemini/antigravity/scratch/taskflow/server/tests/workflows.test.js): End-to-end Express controller/middleware/route integration suite using an in-memory Mongoose model stub (because Docker Engine / local `mongod` was offline during the automated run).
- **Verified Results (10/10 passing, 0 failed, 0 skipped, `3098.94ms`)**:
  1. `Validators: validateRegisterInput rejects invalid fields, non-objects, and bad emails`
  2. `Validators: validateLoginInput and validateProfileUpdateInput enforce strict rules`
  3. `Validators: validateTaskInput checks unknown fields, strict ISO dates, and partial category`
  4. `Mongoose Models: schema validation and passwordHash stripping work without DB`
  5. `Utils: isValidObjectId enforces 24-hex strings, escapeRegex, and JWT sign/verify`
  6. `API Error Handling: deterministic 503 DB_UNAVAILABLE when MongoDB is disconnected`
  7. `API Error Handling: malformed JSON (400), oversized payload (413), and clean 404 without query echo`
  8. `Auth workflow: register, mixed-case duplicate rejection, login, and profile password change`
  9. `Security workflow: expired/deleted-user JWT, malformed auth headers, and cross-user isolation`
  10. `Task CRUD, filters, completedAt transitions, and edge-case error handling`

---

## 2. Frontend Production Build & UI Verification

- **Production Build (`npm --prefix client run build`)**:
  - Transformed `1673` modules cleanly in `2.71s`.
  - `dist/index.html` (`0.47 kB`), `dist/assets/index-CmtyjYFF.css` (`25.65 kB`), `dist/assets/index-eAavuO87.js` (`321.11 kB`).
- **Browser UI Verification (`http://127.0.0.1:4173`)**:
  - Verified Landing (`/`), Login (`/login`), Register (`/register`), and 404 (`/nonexistent-route`) routes render with Tailwind CSS styling and zero console/page errors.

---

## 3. Postman API Verification Collection

Import [TaskFlow.postman_collection.json](./TaskFlow.postman_collection.json) into Postman to run end-to-end verification against a live MongoDB instance (`docker compose up -d`):

1. **Health Check** (`GET /api/health`) — verify `200` and `"database": "connected"`.
2. **User Registration** (`POST /api/auth/register`) — verify `201` and JWT token returned.
3. **Login** (`POST /api/auth/login`) — automatically saves `{{token}}` collection variable.
4. **Current Profile** (`GET /api/auth/me`) — verify authenticated profile without `passwordHash`.
5. **Create Task** (`POST /api/tasks`) — automatically saves `{{taskId}}`.
6. **Read / Search / Filter / Sort** (`GET /api/tasks?priority=High&sortBy=dueDate&order=asc`).
7. **Get Task Details** (`GET /api/tasks/{{taskId}}`).
8. **Update Task** (`PUT /api/tasks/{{taskId}}`).
9. **Delete Task** (`DELETE /api/tasks/{{taskId}}`).
10. **Unauthorized Access** (`GET /api/tasks` without Authorization header) — verify `401`.
11. **MongoDB Failure Simulation** — run `docker compose stop mongodb`, call `GET /api/tasks`, verify `503 DB_UNAVAILABLE`, then run `docker compose start mongodb`.
