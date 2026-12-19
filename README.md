# InternHub — Full-Stack MERN Application (Assignment 3)

Live Demo (Assignment 2 — PHP/MySQL): https://internhub.infy.click/

## Context
Students usually find internships through many different places: company career pages, LinkedIn posts, university notices, society pages, and WhatsApp groups. Organisations have the opposite problem: receiving applications by email in different formats and tracking candidates in spreadsheets. **InternHub** centralizes internship discovery and application tracking across all three assignments, evolving from a frontend SPA (Assignment 1) to PHP/PDO + MySQL (Assignment 2) and now a full-stack **MERN** application (Assignment 3).

## Repository Stages & Links
- **Assignment 1:** Frontend SPA baseline (retain via branch/tag/folder in GitHub)
- **Assignment 2 (PHP/MySQL):** https://internhub.infy.click/
- **Assignment 3 (MERN — Client):** https://webassign3-two.vercel.app/
- **Assignment 3 (MERN — API):** https://webassign3-two.vercel.app/api
- **Assignment 3 (API Health):** https://webassign3-two.vercel.app/api/health

## Assigned Project Idea & Rule
- **Idea:** InternHub — Internship Listing & Application Management Platform
- **Additional Rule / Data Variant:** *(Add your instructor-assigned idea # and variant rule here before final submission)*

## PHP/MySQL to MongoDB Mapping
| MySQL (Assignment 2) | MongoDB Collection (Assignment 3) | Notes |
| :--- | :--- | :--- |
| `users` (`id`, `name`, `email`, `role`) | `users` (`_id`, `name`, `email`, `passwordHash`, `role`, `semester`, `skills`, `timestamps`) | Passwords hashed with `bcryptjs`; unique lowercase `email`. |
| `internships` (`id`, `owner_id`, `title`, `company`, `location`, `compensation`, `min_semester`, `required_skill`, `description`) | `internships` (`_id`, `ownerId`, `title`, `company`, `location`, `type`, `minSemester`, `requiredSkills[]`, `duration`, `description`, `timestamps`) | Normalizes `type` (`Paid`/`Unpaid`) and array `requiredSkills`. |
| `applications` | `applications` (`_id`, `internshipId`, `studentId`, `status`, `note`, `timestamps`) | Unique compound index on `(internshipId, studentId)`; cascade deleted when internship is removed. |
| PHP Sessions | `sessions` (via `connect-mongo`) | Persistent MongoDB-backed `httpOnly` cookie sessions (`internhub.sid`). |

## New Features Beyond Assignment 2
- **Skill-Match & Semester Eligibility Indicator:** Computes matched vs. missing skills, percentage progress bar, and semester eligibility for every listing (for students) and for every incoming applicant (for organizations/admins).
- **Live Summary Dashboard & Quick Skill Filters:** Aggregates open roles, paid ratio, average skill match, application counts, and top in-demand skill chips via `GET /api/internships/summary`.
- **Role-Aware Profile & Application Workflow:** Students can update their semester and skills (`PATCH /api/auth/me`) to recalculate matches live, apply with a custom note, or withdraw applications; organizations can shortlist/reject/reset candidates only for their own listings; admins oversee all listings and applications.

## REST API Endpoints
Base path: `/api`

| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API health check | `200` |
| `GET` | `/` | Public | JSON index of endpoints | `200` |
| `POST` | `/auth/register` | Public | Register as `student` or `org` (hashes password, starts session) | `201`, `409`, `422` |
| `POST` | `/auth/login` | Public | Authenticate & regenerate session | `200`, `401`, `422` |
| `POST` | `/auth/logout` | Public | Destroy session & clear cookie | `200` |
| `GET` | `/auth/me` | Public | Return current session user or `null` | `200` |
| `PATCH` | `/auth/me` | Auth | Update name, semester, and skills | `200`, `401`, `422` |
| `GET` | `/internships/summary` | Public / Auth | Summary KPIs, top skills, and user application stats | `200` |
| `GET` | `/internships` | Public / Auth | Filter & sort (`?q=&type=&eligibleOnly=&sort=newest\|match\|semester`) | `200` |
| `GET` | `/internships/:id` | Public / Auth | Fetch single enriched internship | `200`, `400`, `404` |
| `POST` | `/internships` | `org`, `admin` | Create internship (Zod + Mongoose validated) | `201`, `401`, `403`, `422` |
| `PUT` | `/internships/:id` | Owner `org`, `admin` | Update internship with full validation | `200`, `400`, `401`, `403`, `404`, `422` |
| `DELETE` | `/internships/:id` | Owner `org`, `admin` | Delete internship & cascade-delete its applications | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/applications` | `student` | Apply to an internship with optional note | `201`, `401`, `403`, `404`, `409`, `422` |
| `GET` | `/applications/mine` | Auth | Role-scoped applications (`?status=all\|applied\|shortlisted\|rejected`) | `200`, `401` |
| `PATCH` | `/applications/:id/status` | Owner `org`, `admin` | Set status (`applied`, `shortlisted`, `rejected`) | `200`, `400`, `401`, `403`, `404`, `422` |
| `DELETE` | `/applications/:id` | Owner `student` | Withdraw own application | `200`, `400`, `401`, `403`, `404` |

## Demo Seed Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Student | `student@internhub.local` | `StudentPass123!` |
| Student 2 | `sara@internhub.local` | `StudentPass123!` |
| Org (TechCloud) | `hr@internhub.local` | `OrgPass123!` |
| Org (Finova Labs) | `talent@finova.local` | `OrgPass123!` |
| Admin | `admin@internhub.local` | `AdminPass123!` |

## Local Setup & Run
### Prerequisites
- Node.js 20+ (tested on Node 24)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env      # Fill in MONGODB_URI, SESSION_SECRET, CLIENT_ORIGIN
npm install
npm run seed              # Idempotently seeds 5 users, 6 internships, 2 applications
npm run dev               # Runs on http://localhost:5000 (node --watch)
```

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev               # Runs on http://localhost:5173
```

### 3. Tests & Production Build
```bash
cd server && npm test     # Runs Vitest + Supertest + MongoMemoryServer suite
cd client && npm run lint # Runs oxlint
cd client && npm run build
```

## Cloud Deployment Guide
### Deployed: Vercel Services (Client + Express API) + MongoDB Atlas (DB)
This project uses `vercel.json` (`services` mode — Beta on all Vercel plans) to deploy both the Vite React frontend (`client`) and Express REST API (`internhub-api`) on the **same origin** with **no credit card required**:
- **`client`** (`client/`): Built with Vite (`dist/`), SPA fallback to `/index.html`.
- **`internhub-api`** (`server/`): Express 5 serverless wrapper (`src/vercelHandler.js`) connecting to MongoDB Atlas with `connect-mongo` session persistence.
- **Public Rewrites:** `/api` and `/api/*` → `internhub-api`; `/*` → `client`.
- **Required Vercel Environment Variables:** `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET`.
- **MongoDB Atlas:** Allow Network Access (`0.0.0.0/0` for serverless egress).

> **Same-origin cookie advantage:** Because both client and API live at `https://webassign3-two.vercel.app`, `httpOnly` + `secure` + `sameSite: 'lax'` session cookies work reliably across all browsers (including Safari and Incognito).

### Alternative: Render (API) + Vercel (Client)
1. **Backend (Render):** Use the included `render.yaml` Blueprint (Root Directory `server`, Build `npm install`, Start `npm start`, Health Check `/api/health`). Set `NODE_ENV=production`, `CROSS_ORIGIN_COOKIES=true`, `MONGODB_URI`, `SESSION_SECRET`, and `CLIENT_ORIGIN`.
2. **Frontend (Vercel):** Set Root Directory to `client` and `VITE_API_URL=https://<your-render-api>.onrender.com/api`.

## Screenshots
- Add screenshots of:
  1. Browse, summary KPIs & skill-match view (desktop & mobile)
  2. Organization create/edit listing form
  3. Student application modal, status tracker & profile editor
  4. Automated API test runner output (`vitest run`)

## AI Assistance Disclosure
- **AI Tools Utilized:** Gemini / Antigravity
- **Areas of Assistance:**
  - **Frontend & Layout:** Responsive CSS layout, reusable React components (`SummaryCards`, `InternshipCard`, `AuthModal`, `ApplyModal`, `Alert`), accessible states, and profile/skill-match UI.
  - **Backend & Security:** Express 5 `app.js` setup, `connect-mongo` session store, Zod validation, `helmet` + CORS + rate limiting, RBAC/ownership checks, cascade delete, and Vitest/Supertest test suite.
  - **Deployment Prep:** `render.yaml`, `client/vercel.json`, `.env.example` cleanup, and documentation.
- **Verification:** Reviewed, tested locally via automated tests and live browser walkthrough, and understood for class demonstration and live changes.
