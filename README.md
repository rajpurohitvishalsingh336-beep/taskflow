# TaskFlow — Smart Task Management System

## 1. Project Overview
**TaskFlow** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) task management SaaS application built for the **Frigga Cloud Labs** technical hiring assessment. It enables users to securely manage personal or engineering tasks, track completion analytics on a live dashboard, prioritize workloads (`High`, `Medium`, `Low`), monitor overdue deadlines, and filter/sort tasks seamlessly across desktop and mobile devices.

---

## 2. Problem Statement
Managing multiple daily tasks across priorities and deadlines without clear status tracking leads to missed due dates, duplicated effort, and poor visibility into actual progress. TaskFlow solves this by providing:
- User-scoped, JWT-authenticated workspaces so each user's tasks stay private.
- Real-time productivity KPIs (total, completed, pending, in progress, high-priority, overdue, and completion rate).
- Instant search, priority/status/overdue filtering, due-date sorting, and separated active vs. completed views.

---

## 3. Features
- **Authentication & Security**: User registration, login, `bcryptjs` password hashing (12 salt rounds), JWT Bearer protection, protected client routes, profile & password updates, and strict task ownership enforcement (`403 Forbidden` on cross-user access).
- **Dashboard Analytics**: Cards for Total Tasks, Completed Tasks, Completion Percentage (with progress bar), Pending Tasks, In Progress Tasks, High Priority Tasks, and an Overdue Attention panel.
- **Complete Task CRUD**: Create, read details (with `createdAt`/`updatedAt` timestamps), edit, quick status toggle, and delete with confirmation modal.
- **Search, Filter & Sort**: Search across title/description/category (regex-escaped), filter by priority/status/overdue, sort by due date/priority/created date, and separate Active vs. Completed task sections.
- **Responsive UI (10 Pages)**: Landing, Register, Login, Dashboard, All Tasks, Create Task, Edit Task, Task Details, Profile & Settings, and 404 Error Page.

---

## 4. Technologies Used
- **Frontend**: React 18, Vite 6, Tailwind CSS 3.4, React Router 7, Axios, Lucide React
- **Backend**: Node.js, Express.js 4, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`
- **Database**: MongoDB 7, Mongoose 8
- **Testing & Tooling**: Node Test Runner (`node --test`), Supertest, Postman, Docker Compose, Git/GitHub
- **IDEs & AI Assistants**: Google Antigravity App (`2.42.0.0`) + VS Code (`1.151.1`) with official **`frigga.code0@2.3.5` (`CodeZero AI IDE`)**

---

## 5. System Architecture

```mermaid
flowchart LR
  Client["React + Vite Client (Tailwind, Router, Axios)"]
  AuthMW["JWT Auth Middleware & DB Readiness Guard"]
  Controllers["Express Controllers (Auth & Tasks)"]
  Validators["Strict Validators & Error Middleware"]
  DB[("MongoDB (Users & Tasks Collections)")]

  Client -- "REST JSON + Bearer JWT" --> AuthMW
  AuthMW --> Validators
  Validators --> Controllers
  Controllers -- "Mongoose ODM" --> DB
```

---

## 6. Folder Structure

```text
taskflow/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/       # Badge, ConfirmModal, EmptyState, LoadingSpinner, ProtectedRoute, StatCard, TaskCard, TaskForm
│   │   ├── context/          # AuthContext
│   │   ├── hooks/            # useTasks (AbortController + request sequencing)
│   │   ├── layouts/          # DashboardLayout (responsive sidebar + header)
│   │   ├── pages/            # 10 pages (Landing, Register, Login, Dashboard, Tasks, Create, Edit, Details, Settings, 404)
│   │   ├── services/         # api.js, authService.js, taskService.js
│   │   ├── utils/            # dateUtils.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── config/               # db.js
│   ├── controllers/          # authController.js, taskController.js
│   ├── middleware/           # authMiddleware.js, dbCheckMiddleware.js, errorMiddleware.js
│   ├── models/               # User.js, Task.js
│   ├── routes/               # authRoutes.js, taskRoutes.js
│   ├── tests/                # api.test.js, workflows.test.js
│   ├── utils/                # AppError.js, asyncHandler.js, token.js, validators.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs/
│   ├── CODE0_USAGE.md
│   ├── TESTING.md
│   └── TaskFlow.postman_collection.json
├── screenshots/
├── docker-compose.yml
├── package.json
├── .gitignore
└── README.md
```

---

## 7. Installation Instructions

```bash
git clone https://github.com/rajpurohitvishalsingh336-beep/taskflow.git
cd taskflow
npm run install:all
```

---

## 8. Environment Variable Setup

Create `server/.env` from `server/.env.example` (never commit `.env` files):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Optional `client/.env` (uses Vite `/api` proxy by default):

```env
VITE_API_URL=/api
```

---

## 9. How to Run Frontend and Backend

1. **Start MongoDB** (Docker Compose or local MongoDB):
   ```bash
   docker compose up -d
   ```
2. **Start Backend API** (`http://localhost:5000`):
   ```bash
   npm run server
   ```
3. **Start Frontend Dev Server** (`http://localhost:5173`):
   ```bash
   npm run client
   ```
4. **Build Frontend for Production**:
   ```bash
   npm run build:client
   ```

---

## 10. API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/health` | Public | API & MongoDB connection health | `200`, `503` |
| `POST` | `/auth/register` | Public | Register user & issue JWT | `201`, `400`, `409`, `503` |
| `POST` | `/auth/login` | Public | Authenticate user & issue JWT | `200`, `400`, `401`, `503` |
| `GET` | `/auth/me` | Bearer JWT | Get current authenticated profile | `200`, `401`, `503` |
| `PUT` | `/auth/me` | Bearer JWT | Update name and/or password | `200`, `400`, `401`, `503` |
| `POST` | `/tasks` | Bearer JWT | Create a new task | `201`, `400`, `401`, `503` |
| `GET` | `/tasks` | Bearer JWT | List user tasks (`search`, `priority`, `status`, `category`, `overdue`, `sortBy`, `order`) + `stats` | `200`, `400`, `401`, `503` |
| `GET` | `/tasks/:id` | Bearer JWT | Get single task (owner only) | `200`, `400`, `401`, `403`, `404`, `503` |
| `PUT` | `/tasks/:id` | Bearer JWT | Update task (owner only) | `200`, `400`, `401`, `403`, `404`, `503` |
| `DELETE` | `/tasks/:id` | Bearer JWT | Delete task (owner only) | `200`, `400`, `401`, `403`, `404`, `503` |

---

## 11. Screenshots
Place captured UI and Postman verification screenshots inside `screenshots/` (for example `landing.png`, `dashboard.png`, `tasks.png`, `postman-crud.png`) after running `docker compose up -d` and launching both servers locally.

---

## 12. Testing Details
- Run the automated test suite (`10/10` passing):
  ```bash
  npm run test:server
  ```
- Import `docs/TaskFlow.postman_collection.json` into Postman to verify live MongoDB workflows (auth, CRUD, filtering, unauthorized `401`, and MongoDB outage `503`).
- Full details and test output are documented in [docs/TESTING.md](./docs/TESTING.md).

---

## 13. Known Limitations
- **Google Antigravity vs. Code0 Extension Host**: Google Antigravity App (`2.42.0.0`) does not implement the VS Code Extension Host API, so `frigga.code0` cannot execute directly inside Antigravity App. Code0 was executed in VS Code (`1.151.1`) on the exact same shared repository.
- **Database Runtime**: Live persistence requires a running MongoDB instance (`docker compose up -d` or MongoDB Atlas URI); automated workflow tests in `server/tests/workflows.test.js` use an in-memory Mongoose model stub so tests remain deterministic offline.

---

## 14. Code0 (`frigga.code0`) Development Experience

All 5 Code0 activities were executed genuinely in **VS Code `1.151.1`** using **`frigga.code0@2.3.5` (`CodeZero AI IDE`)** on this shared repository. Full prompts, findings, changes, and verifications are logged in [docs/CODE0_USAGE.md](./docs/CODE0_USAGE.md):

1. **Express.js Backend API Security & Query Review**: Audited `taskController.js`, `authController.js`, and route files (`29` tools, `63k` tokens); confirmed zero security/ownership flaws.
2. **React Components, Hooks & Auth State Bug Review**: Identified 6 race-condition, session-handling, and UX issues (`useTasks.js`, `AuthContext.jsx`, `TasksPage.jsx`, `DashboardPage.jsx`, `ConfirmModal.jsx`); fixed all 6 with `AbortController` + request sequencing, `401`-only logout, `Set`-based `updatingIds`, and mutation error banners.
3. **MongoDB Schemas, Indexing & Connection Resilience Review**: Replaced redundant `user` index with query-aligned compound/text indexes, added `dueDate` validator and `findOneAndUpdate` `completedAt` hook in `Task.js`, added case-insensitive unique email collation in `User.js`, and hardened connection pool/listener guards in `db.js`.
4. **Input Validation & Error Handling Review**: Enforced 24-hex ObjectIds, plain-object body checks, strict ISO calendar date validation, allowlisted task fields, generic `500` error masking, `400`/`413` JSON body-parser handling, and neutral `503` DB messages.
5. **Testing & Workflow Edge-Case Review**: Expanded `api.test.js` and `workflows.test.js` with profile password-change flows, `completedAt` state transitions, deterministic `503` readyState tests, expired/deleted-user JWT checks, and double-delete `404` tests (`10/10` tests passing).
