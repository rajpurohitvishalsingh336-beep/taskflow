# TaskFlow Testing & Quality Verification

## 1. Automated Backend Test Suite

Executed via `npm --prefix server test` (`node --test tests/*.test.js`):

- **Test Files**:
  - `server/tests/api.test.js`: Validator unit tests, JWT sign/verify, ObjectId validation, regex escaping, `/api/health` and `503 DB_UNAVAILABLE` behavior when MongoDB is disconnected, and structured `404 NOT_FOUND` responses.
  - `server/tests/workflows.test.js`: Full Express controller/middleware/route integration tests using an in-memory Mongoose model stub (because Docker Engine / local `mongod` was offline during the automated run).
- **Verified Results (9/9 passing, 0 failed, 0 skipped)**:
  1. `validateRegisterInput` validation & normalization
  2. `validateLoginInput` email & password enforcement
  3. `validateTaskInput` create & partial update rules
  4. `isValidObjectId`, `escapeRegex`, and JWT `signToken` / `verifyToken`
  5. `/api/health` (`503`) and `/api/*` (`503 DB_UNAVAILABLE`) when MongoDB is disconnected
  6. Unknown API route `404 NOT_FOUND`
  7. Auth workflow: register (`201`, no `passwordHash` leaked), duplicate email (`409`), wrong password (`401`), valid login (`200`), and `/api/auth/me` (`200`)
  8. Security & ownership isolation: missing token (`401`), malformed JWT (`401`), invalid ObjectId (`400`), cross-user `GET` / `PUT` / `DELETE` (`403 FORBIDDEN`)
  9. Task CRUD, search filter, overdue/total stats calculation, `completedAt` lifecycle, and post-delete `404`

---

## 2. Frontend Production Build Verification

Executed via `npm --prefix client run build` (`vite build`):
- Transformed `1673` modules cleanly.
- Output:
  - `dist/index.html` (`0.47 kB`)
  - `dist/assets/index-CmtyjYFF.css` (`25.65 kB`, Tailwind CSS v3.4.17)
  - `dist/assets/index-B_Jma0U4.js` (`320.14 kB`)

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
