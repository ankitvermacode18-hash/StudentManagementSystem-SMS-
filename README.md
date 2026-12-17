<<<<<<< HEAD
# CampusFlow — Smart Student Management System

A complete, production-quality **MERN stack** (MongoDB, Express, React, Node.js) web application for running campus academics end to end. Students get a personal academic workspace; teachers get a full faculty console to manage students, attendance, assignments, results, subjects and fees — all backed by a real REST API and MongoDB database.

---

## Features

### Student portal (`/student/*`)

| Page | What it does |
| --- | --- |
| **Dashboard** | Greeting, attendance/SGPA/fee/assignment summary cards, attendance trend chart, SGPA trend chart, pending assignments, latest results and fee status. |
| **Attendance** | Overall attendance %, per-subject breakdown, monthly attendance trend chart, and a filterable record table with pagination. |
| **Results** | CGPA, latest SGPA and earned credits, SGPA bar chart across semesters, grade scale legend, semester tabs with marks, grades and grade points. |
| **Assignments** | Status tabs (All / Pending / Submitted / Graded / Overdue), search, assignment cards, detail modal with submit / update submission, and graded feedback view. |
| **Fees** | Total / paid / pending summary, semester-wise fee cards with payment history and receipt numbers. |
| **Subjects** | Enrolled subjects for the current semester with faculty details and credits. |
| **Profile** | Academic summary (enrollment no., department, semester, section, batch, class teacher) and editable personal / contact details. |

### Teacher (faculty) portal (`/teacher/*`)

| Page | What it does |
| --- | --- |
| **Dashboard** | Class strength, attendance and performance overview, attendance trend chart, performance distribution chart, pending grading tasks, recent assignments and quick actions. |
| **Students** | Search, department/semester/section filters, paginated table, add / edit / delete students, and a detailed student profile page with attendance and semester-wise results. |
| **Attendance** | Mark attendance for a subject and date (unmarked students default to present, bulk present/absent), history with inline editing, and per-student subject summary. |
| **Assignments** | Create / edit / close / delete assignments for your subjects, with deadline validation and submission counts. |
| **Submissions** | Per-assignment stats, status tabs (All / Not submitted / Submitted / Late / Graded), search and grading modal with marks and feedback. |
| **Results** | Select subject, academic year and max marks; enter marks per student with live grade preview; publish (create or update) results; delete individual results. |
| **Subjects** | Manage the subjects you teach (create, edit, delete when unused). |
| **Fees** | Fee stats, filters, create / edit / delete fee records, record full or partial payments (method, transaction ID, date), and view payment history. |
| **Profile** | View professional details and teaching subjects; update contact and professional information. |

### Platform

- **Authentication & authorization** — JWT stored in an `httpOnly` cookie (Bearer header also supported), bcrypt password hashing, role-based route guards (`student` / `teacher`) on both API and client, plus ownership checks (teachers can only modify subjects, attendance, results and assignments for their own subjects).
- **Validation** — `express-validator` rules on every write endpoint with structured field-level error responses rendered inline in forms.
- **Security hardening** — Helmet, CORS allowlist, request rate limiting, body size limits, sanitized query helpers.
- **Real-time derived data** — attendance percentages, grades, grade points, SGPA and CGPA, fee status and submission status are all computed from stored records, never hard-coded.
- **Polished UI** — Responsive Tailwind CSS design, dark sidebar, toast notifications, loading skeletons, empty/error states, modals, confirm dialogs and Recharts visualizations.

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Recharts, Axios, Lucide icons |
| **Backend** | Node.js, Express 4, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `morgan` |
| **Database** | MongoDB (local or Atlas) |

---

## Project structure

```
SMS/
├── backend/
│   ├── app.js                  # Express app (middleware + route mounting)
│   ├── server.js               # HTTP server bootstrap
│   ├── config/db.js            # MongoDB connection
│   ├── models/                 # User, Student, Teacher, Subject, Semester,
│   │                           # Attendance, Result, Assignment, Submission, Fee
│   ├── validators/             # express-validator rule sets per resource
│   ├── middleware/             # auth (JWT), role guard, validate, error handler, rate limiters
│   ├── services/               # business logic (dashboard, attendance, results, fees, ...)
│   ├── controllers/            # thin HTTP handlers
│   ├── routes/                 # /api/* routers
│   ├── utils/                  # ApiError, asyncHandler, grades, helpers, constants, seed.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.jsx             # Routes + providers
    │   ├── main.jsx            # React entry
    │   ├── services/           # Axios API wrappers
    │   ├── context/            # AuthContext, ToastContext
    │   ├── hooks/              # useAuth, useToast
    │   ├── layouts/            # AuthLayout, DashboardLayout
    │   ├── routes/             # ProtectedRoute, PublicOnlyRoute
    │   ├── components/         # UI kit, charts, StatCard
    │   ├── pages/              # auth, student/*, teacher/*
    │   └── utils/              # format, constants, grades
    ├── vite.config.js          # Dev server proxy /api -> http://localhost:5000
    └── package.json
```

---

## Getting started

### Prerequisites

- **Node.js** 18 or newer (tested on Node 24)
- **npm** 9 or newer
- **MongoDB** 6+ running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # adjust values if needed
npm run seed              # loads demo teachers, students, subjects, attendance, results, fees...
npm run dev               # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Open **http://localhost:5173** and sign in with one of the demo accounts below, or create a new student account from the register page.

### Production build

```bash
cd frontend
npm run build             # outputs frontend/dist
npm run preview           # serves the production build on http://localhost:4173 (proxies /api)
```

---

## Environment variables (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | API server port |
| `NODE_ENV` | `development` | Environment mode |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/sms` | MongoDB connection string |
| `JWT_SECRET` | — | Secret used to sign JWTs (use a long random string in production) |
| `JWT_EXPIRES_IN` | `7d` | JWT lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |

---

## Demo accounts

All seeded users share the same password per role:

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| Teacher | Dr. Ananya Sharma | `ananya.sharma@campus.edu` | `Teacher@123` |
| Teacher | Prof. Rajesh Verma | `rajesh.verma@campus.edu` | `Teacher@123` |
| Teacher | Dr. Meera Iyer | `meera.iyer@campus.edu` | `Teacher@123` |
| Student | Aarav Mehta | `aarav.mehta@campus.edu` | `Student@123` |
| Student | Diya Patel | `diya.patel@campus.edu` | `Student@123` |
| Student | Riya Bansal | `riya.bansal@campus.edu` | `Student@123` |

The login page has one-click **Student demo** and **Teacher demo** buttons that fill these credentials. The full seed includes 14 CSE semester-5 students (`firstname.lastname@campus.edu`, enrollment numbers `CSE2024001`–`CSE2024014`).

**What the seed creates**

- 3 teachers and 14 students (CSE, semester 5, section A, batch 2024–2028)
- 6 current subjects (`CSE501`–`CSE506`) assigned to teachers, plus 10 past-semester subjects
- Published results for semesters 3 and 4 (with an intentional backlog case for a realistic demo)
- Attendance records across current subjects (not for today, so teachers can mark today's sheet)
- 7 assignments (active and closed) with a mix of submitted, late, graded and unsubmitted work
- Fee records for semesters 3, 4 and 5 (paid, partial and pending examples)
- Semester master data (1–8) for academic year 2026–2027

Re-run `npm run seed` at any time to reset the database to this pristine state (it clears and recreates all collections).

---

## API overview

- **Base URL:** `http://localhost:5000/api`
- **Auth:** JWT in the `token` httpOnly cookie (set by login/register). `Authorization: Bearer <token>` is also accepted.
- **Success envelope:** `{ "success": true, "message": "...", "data": ..., "meta": { ... } }`
- **Error envelope:** `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }`
- **Pagination meta:** `{ page, limit, total, totalPages, hasNextPage, hasPrevPage }` (send `?page=1&limit=10`)
- **Health check:** `GET /api/health`

### Auth — `/api/auth`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/register` | Public | Register a student account |
| POST | `/login` | Public | Log in (student or teacher) |
| POST | `/logout` | Public | Clear auth cookie |
| GET | `/me` | Authenticated | Current user + role profile |

### Students — `/api/students`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/me/dashboard` | Student | Student dashboard data |
| PUT | `/me` | Student | Update own personal details |
| GET | `/` | Teacher | List students (search, department, semester, section, pagination) |
| POST | `/` | Teacher | Create a student (also creates the login user) |
| GET | `/:id` | Teacher | Student detail |
| PUT | `/:id` | Teacher | Update student |
| DELETE | `/:id` | Teacher | Delete student and linked records |

### Teachers — `/api/teachers`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/me/dashboard` | Teacher | Teacher dashboard data |
| GET | `/me/students` | Teacher | Students enrolled in the teacher's subjects |
| PUT | `/me` | Teacher | Update own profile |
| GET | `/` | Authenticated | List teachers |
| GET | `/:id` | Authenticated | Teacher detail |

### Subjects — `/api/subjects`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Authenticated | Role-aware subject list (students: current semester; teachers: their subjects) |
| POST | `/` | Teacher | Create a subject (assigned to self) |
| GET | `/:id` | Authenticated | Subject detail |
| PUT | `/:id` | Teacher (owner) | Update subject |
| DELETE | `/:id` | Teacher (owner) | Delete subject (blocked if attendance/results/assignments exist) |

### Attendance — `/api/attendance`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/me` | Student | Own attendance records and summary |
| GET | `/summary/:studentId` | Teacher / owner student | Attendance summary for a student |
| GET | `/class?subjectId&date` | Teacher (owner) | Class attendance sheet for a subject and date |
| GET | `/subject-stats?subjectId` | Teacher (owner) | Per-student attendance percentages |
| POST | `/mark` | Teacher (owner) | Bulk mark/upsert attendance for a subject and date |
| GET | `/` | Teacher | Attendance history (filters + pagination) |
| PUT | `/:id` | Teacher (owner) | Update a single attendance record |

### Results — `/api/results`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/me` | Student | Own results grouped by semester with SGPA/CGPA |
| GET | `/student/:studentId` | Teacher | A student's results grouped by semester |
| GET | `/subject?subjectId` | Teacher (owner) | Subject result sheet (class students + published results) |
| POST | `/upload` | Teacher (owner) | Publish results (create or update per student) |
| PUT | `/:id` | Teacher (owner) | Update a result |
| DELETE | `/:id` | Teacher (owner) | Delete a published result |

### Assignments — `/api/assignments`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Authenticated | Role-aware list with submission state (teacher: own assignments; student: class assignments) |
| POST | `/` | Teacher (owner of subject) | Create assignment |
| GET | `/:id` | Authenticated | Assignment detail |
| PUT | `/:id` | Teacher (owner) | Update assignment |
| DELETE | `/:id` | Teacher (owner) | Delete assignment (cascades submissions) |

### Submissions — `/api/submissions`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/me` | Student | Own submissions |
| POST | `/` | Student | Submit or update a submission |
| GET | `/assignment/:assignmentId` | Teacher (owner) | All students with submission state for an assignment |
| PUT | `/:id/grade` | Teacher (owner) | Grade a submission (marks + feedback) |

### Fees — `/api/fees`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/me` | Student | Own fee records with payment history |
| GET | `/stats` | Teacher | Fee collection statistics |
| GET | `/` | Teacher | List fee records (search, status, semester, pagination) |
| POST | `/` | Teacher | Create fee record |
| PUT | `/:id` | Teacher | Update total amount / due date |
| DELETE | `/:id` | Teacher | Delete fee record (blocked if payments exist) |
| POST | `/:id/payments` | Teacher | Record a (partial) payment with method, transaction ID and date |

### Semesters — `/api/semesters`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Authenticated | List semesters |
| POST | `/` | Teacher | Create semester |
| PUT | `/:id` | Teacher | Update semester |
| DELETE | `/:id` | Teacher | Delete semester |

---

## Academic rules

### Grading scale

| Percentage | Grade | Grade points | Description |
| --- | --- | --- | --- |
| ≥ 90 | O | 10 | Outstanding |
| 80 – 89.99 | A+ | 9 | Excellent |
| 70 – 79.99 | A | 8 | Very Good |
| 60 – 69.99 | B+ | 7 | Good |
| 50 – 59.99 | B | 6 | Above Average |
| 40 – 49.99 | C | 5 | Average |
| < 40 | F | 0 | Fail |

- **SGPA** = Σ(grade point × credits) ÷ Σ(credits) for the semester, rounded to 2 decimals.
- **CGPA** = Σ(grade point × credits) ÷ Σ(credits) across all published semesters, rounded to 2 decimals.
- Percentage = `marksObtained / maxMarks × 100`.

### Other derived states

- **Attendance %** = present records ÷ total records × 100 per subject and overall.
- **Fee status** — `pending` (no payments), `partial` (paid < total), `paid` (paid ≥ total).
- **Submission status** — `submitted`, `late` (submitted after due date), `graded`; the UI derives `pending`, `overdue` and `not submitted` for display.

---

## Scripts

### Backend (`backend/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start API with nodemon |
| `npm start` | Start API with Node |
| `npm run seed` | Reset and re-seed the database with demo data |

### Frontend (`frontend/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 5173 (proxies `/api` to port 5000) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Serve the production build on port 4173 (proxies `/api` to port 5000) |

---

## Notes

- This is a single-institution demo: there is no separate admin role — teachers manage students, subjects, attendance, results and fees, while students have read/self-service access to their own data.
- `.env` files, `node_modules/` and build output are git-ignored; only `.env.example` is tracked.
- For production, set a strong `JWT_SECRET`, serve the frontend over HTTPS, set `CLIENT_URL` to the deployed origin, and use `NODE_ENV=production` with a managed MongoDB instance.
=======
# studentManagementSystem
this is about to manage all activity of college students
<br>
author_ name - Ankit Verma
<br>
created_by- Ankit Verma

>>>>>>> 8e0ee851dfdbd0c20ad4be5c6e08d9836169a485
