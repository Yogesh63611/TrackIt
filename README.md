# TrackIt – Job Application Tracker

A full-stack **MERN** web application that helps students and job seekers keep track of every job application,
its status, interview dates and notes in one clean dashboard.

![TrackIt dashboard](screenshots/01-dashboard.png)

> Screenshots use fictional demo companies created for illustration only.

## Table of contents

1. [Problem statement and objective](#1-problem-statement-and-objective)
2. [Features](#2-features)
3. [Technology stack](#3-technology-stack)
4. [Architecture](#4-architecture)
5. [Folder structure](#5-folder-structure)
6. [Screenshots](#6-screenshots)
7. [Installation and setup](#7-installation-and-setup)
8. [Environment variables](#8-environment-variables)
9. [Running the application](#9-running-the-application)
10. [API documentation](#10-api-documentation)
11. [Database schema](#11-database-schema)
12. [Testing](#12-testing)
13. [Known limitations](#13-known-limitations)
14. [Future improvements](#14-future-improvements)
15. [AI development experience](#15-ai-development-experience)
16. [Code0 development activities](#16-code0-development-activities)

---

## 1. Problem statement and objective

**Problem.** Students and job seekers apply to many companies at once and quickly lose track of which applications
are pending, which have interviews coming up, and which need a follow-up. Spreadsheets and memory do not scale.

**Objective.** Build a web application where a user can record each application, update its status as it moves
through the hiring process, search and filter their pipeline, and see at a glance how the job search is going and
which interviews are coming up.

## 2. Features

**Dashboard**
- Total, Applied, Interview Scheduled, Selected and Rejected counts.
- Status breakdown chart.
- Upcoming interviews with a countdown ("in 2 days").
- Five most recent applications.

**Application management (full CRUD)**
- Add, view, edit and delete applications.
- Fields: company name, job position, job description, application date, status, location, job type,
  interview date and time, notes.
- Search by company, position or location (case-insensitive, server-side, debounced).
- Filter by status and sort by application date (newest or oldest first).
- Confirmation dialog before deleting.

**Validation and error handling**
- Required-field and format validation in the browser **and** on the server (the server is the source of truth).
- Business rules: no future application dates, an interview cannot precede the application,
  "Interview Scheduled" requires an interview date, duplicate detection (same company + position + day).
- Meaningful per-field error messages, invalid-ID handling (400/404), database-unavailable handling (503).

**User experience**
- Responsive SaaS-style layout with sidebar navigation (drawer menu on mobile).
- Skeleton loading states, empty states, error states with a retry button and toast notifications.

## 3. Technology stack

| Layer | Technology |
|---|---|
| Database | **MongoDB** (MongoDB Atlas) with **Mongoose** ODM |
| Backend | **Node.js** and **Express.js** 5 (`helmet`, `cors`, `morgan`, `dotenv`) |
| Frontend | **React** 19, Vite, React Router, Axios, Tailwind CSS 4, Lucide icons |
| Testing | Node.js built-in test runner (`node:test`) for the API, Playwright (driving Microsoft Edge) for the browser |

## 4. Architecture

```mermaid
flowchart LR
    B[Browser<br/>React SPA] -- "/api/* (Vite proxy in dev)" --> E[Express API]
    E --> M[Middleware<br/>helmet, cors, JSON parser,<br/>requireDb, validateObjectId]
    M --> R[Routes] --> C[Controllers] --> D[(Mongoose model<br/>Application)]
    D --> A[(MongoDB Atlas)]
    E -. errors .-> H[Central error handler]
```

**Backend (`server/`)** – layered, with one responsibility per folder:

| Folder / file | Responsibility |
|---|---|
| `config/db.js` | MongoDB connection; throws on failure so the server never runs without its database |
| `models/Application.js` | Schema, field validation, cross-field rules, indexes |
| `controllers/applicationController.js` | Business logic: CRUD, search/filter/sort, stats, duplicate check, field whitelist |
| `routes/applicationRoutes.js` | URL to controller mapping |
| `middleware/` | `ApiError` (error with status code), `validateObjectId`, `requireDb` (503 when DB is down), `errorHandler` (404 and central handler) |
| `app.js` / `server.js` | Express app assembly (testable) / process start-up |

Design decisions worth knowing:
- **Express 5** forwards errors from `async` handlers automatically, so controllers contain no try/catch.
- **Updates load the document and call `save()`** (not `findByIdAndUpdate`) so the schema's cross-field validators run.
- **Only whitelisted fields** are copied from the request body (no mass assignment).
- **Search text is regex-escaped**, so user input cannot cause regex injection or ReDoS.
- **Errors are normalised** to `{ success: false, message, errors? }`; stack traces and driver messages never reach the client.

**Frontend (`client/src/`)**

| Folder | Contents |
|---|---|
| `pages/` | `Dashboard`, `Applications`, `ApplicationFormPage` (add and edit), `NotFound` |
| `components/` | `Layout`, `ApplicationForm`, `ConfirmDialog`, `StatusBadge`, `StatusChart`, `Avatar`, `Skeleton`, `Feedback` (empty/error/spinner), `Toast`, `PageHeader` |
| `services/api.js` | Single Axios instance; converts every failure into `{ status, message, fieldErrors }` |
| `hooks/` | `useFetch` (loading/error/data, ignores stale responses), `useDebounce` |
| `utils/` | Status/job-type constants and date helpers |

Application dates are calendar days stored at UTC midnight and displayed in UTC, so they never shift by a day
across time zones. Interview times are absolute instants shown in the viewer's local time.

## 5. Folder structure

```
TrackIt/
├── client/                      React front end (Vite)
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js           Tailwind plugin + /api dev proxy
│   └── package.json
├── server/                      Express API
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/api.test.js        39 API tests
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── e2e/                         Browser tests and screenshot capture (Playwright)
│   ├── browser.test.mjs
│   ├── capture-screenshots.mjs
│   └── package.json
├── docs/
│   ├── TESTING.md               Test report
│   └── CODE0_USAGE.md           Code0 development log
├── screenshots/                 Images used in this README
├── .vscode/extensions.json      Recommends the Code0 extension
├── .gitignore
└── README.md
```

## 6. Screenshots

| | |
|---|---|
| **Dashboard** ![Dashboard](screenshots/01-dashboard.png) | **Applications list** ![Applications list](screenshots/02-applications-list.png) |
| **Add application (validation)** ![Add application](screenshots/03-add-application-validation.png) | **Edit application** ![Edit application](screenshots/04-edit-application.png) |
| **Search and filter** ![Search and filter](screenshots/05-search-and-filter.png) | **Delete confirmation** ![Delete confirmation](screenshots/06-delete-confirmation.png) |

**Mobile layout**

| Dashboard | Applications | Menu |
|---|---|---|
| ![Mobile dashboard](screenshots/07-mobile-dashboard.png) | ![Mobile applications](screenshots/08-mobile-applications.png) | ![Mobile menu](screenshots/09-mobile-menu.png) |

## 7. Installation and setup

### Prerequisites

- **Node.js and npm.** The project was developed and tested on Node.js v26.13.1 / npm 11.20.0 (Windows 11).
  Other recent Node versions are expected to work but were not tested.
- A **MongoDB Atlas** account (the free M0 tier is enough). A local MongoDB also works: use its URI instead.
- Git.

### Steps

```bash
# 1. Get the code
git clone https://github.com/AquaVenom007/TrackIt.git TrackIt
cd TrackIt

# 2. Install dependencies (two separate packages)
cd server && npm install && cd ..
cd client && npm install && cd ..
```

### Create the MongoDB Atlas database

1. In Atlas create a **free cluster**.
2. **Database Access** → add a database user with a password (read/write to any database).
3. **Network Access** → **Add Current IP Address**. Atlas rejects connections from IPs that are not listed
   (see [Troubleshooting](#troubleshooting)). Do not use `0.0.0.0/0` outside quick local experiments.
4. **Connect → Drivers** → copy the connection string.

## 8. Environment variables

Copy the template and edit it. **`server/.env` is git-ignored and must never be committed.**

```bash
# macOS / Linux / Git Bash
cp server/.env.example server/.env
```
```powershell
# Windows PowerShell
Copy-Item server\.env.example server\.env
```

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | yes | Atlas connection string. Replace `<username>`, `<password>` and `<cluster>`, **remove the `<` `>` brackets**, URL-encode special characters in the password (`@` becomes `%40`) and keep the database name `trackit` before the `?`. |
| `PORT` | no (5000) | Port for the API |
| `CLIENT_ORIGIN` | no (`http://localhost:5173`) | Browser origin allowed by CORS |
| `NODE_ENV` | no | `development` or `production` |
| `MONGODB_DB` | no | Overrides the database name in the URI, useful for throwaway test or demo databases |

Example (fake values):

```
MONGODB_URI=mongodb+srv://myuser:myPassword@cluster0.abcde.mongodb.net/trackit?retryWrites=true&w=majority
```

The front end needs no environment variables in development. It calls `/api`, which the Vite dev server proxies to
`http://localhost:5000`. To serve the API from another origin set `VITE_API_URL` when building the client.

## 9. Running the application

Open **two terminals** from the project root.

```bash
# Terminal 1 – API on http://localhost:5000
cd server
npm run dev          # nodemon; use `npm start` for plain node
```
You should see `MongoDB connected: trackit` and `TrackIt API listening on http://localhost:5000`.
Quick check: <http://localhost:5000/api/health>.

```bash
# Terminal 2 – web app on http://localhost:5173
cd client
npm run dev
```

Open <http://localhost:5173>. A production build of the client is created with `npm run build` (output in `client/dist`).

### Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `MONGODB_URI is not set` | `server/.env` is missing. Copy it from `.env.example`. |
| `querySrv EBADNAME … <cluster>` | The URI still contains placeholders. Save the real string (check the editor tab has no unsaved dot). |
| `Could not connect to any servers` or `SSL alert number 80` | Your current IP is not in Atlas **Network Access** (or the cluster is paused). Add it and wait until it shows *Active*. |
| `bad auth` | Wrong database username or password (the *database user*, not your Atlas login). |
| UI shows "Connection problem" | The API is not running on port 5000. |

## 10. API documentation

Base URL: `http://localhost:5000/api`. All bodies are JSON.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/health` | Liveness check | 200 |
| GET | `/applications` | List applications. Query: `search`, `status`, `sort` | 200 |
| GET | `/applications/stats` | Dashboard totals, recent and upcoming interviews | 200 |
| GET | `/applications/:id` | Get one application | 200 |
| POST | `/applications` | Create an application | 201 |
| PUT | `/applications/:id` | Update (send only the fields to change) | 200 |
| DELETE | `/applications/:id` | Delete an application | 200 |

**Query parameters for `GET /applications`**

| Param | Values | Notes |
|---|---|---|
| `search` | any text | Case-insensitive match on company, position or location |
| `status` | `Applied`, `Interview Scheduled`, `Selected`, `Rejected` (or `All`) | Anything else returns 400 |
| `sort` | `desc` (default, newest first) or `asc` | Sorted by application date |

**Create example**

```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Northwind Labs",
    "position": "Software Developer Intern",
    "location": "Bengaluru",
    "jobType": "Internship",
    "applicationDate": "2026-12-20",
    "status": "Interview Scheduled",
    "interviewDate": "2026-12-31T10:30:00Z",
    "notes": "Technical round with the engineering manager"
  }'
```

Response `201 Created`:

```json
{
  "success": true,
  "data": {
    "_id": "6b33da3a8cb3e7929d1a46c7",
    "companyName": "Northwind Labs",
    "position": "Software Developer Intern",
    "jobDescription": "",
    "applicationDate": "2026-12-20T00:00:00.000Z",
    "status": "Interview Scheduled",
    "location": "Bengaluru",
    "jobType": "Internship",
    "interviewDate": "2026-12-31T10:30:00.000Z",
    "notes": "Technical round with the engineering manager",
    "createdAt": "2026-12-29T10:00:00.000Z",
    "updatedAt": "2026-12-29T10:00:00.000Z"
  }
}
```

**List response:** `{ "success": true, "count": 12, "data": [ ... ] }`

**Stats response:** `{ "success": true, "data": { "total", "byStatus": { "Applied", "Interview Scheduled", "Selected", "Rejected" }, "recent": [5 newest], "upcomingInterviews": [up to 5] } }`

**Delete response:** `{ "success": true, "message": "Application deleted", "data": { "_id": "..." } }`

**Error format and status codes**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [ { "field": "companyName", "message": "Company name is required" } ]
}
```

| Code | When |
|---|---|
| 400 | Validation failed, malformed JSON, malformed ID (not 24 hex characters), invalid `status`/`sort` query |
| 404 | Application with that ID does not exist, or unknown route |
| 409 | Duplicate: same company + position + application day (case-insensitive) |
| 500 | Unexpected error (generic message; details only in server logs) |
| 503 | Database connection unavailable |

## 11. Database schema

Collection: `applications` (Mongoose model `Application`, timestamps enabled).

| Field | Type | Required | Rules |
|---|---|---|---|
| `companyName` | String | yes | trimmed, 2–100 characters |
| `position` | String | yes | trimmed, 2–100 characters |
| `jobDescription` | String | no | trimmed, max 2000, default `""` |
| `applicationDate` | Date | yes | not in the future (1 day grace for time zones) |
| `status` | String (enum) | no | `Applied` (default), `Interview Scheduled`, `Selected`, `Rejected` |
| `location` | String | yes | trimmed, max 100 |
| `jobType` | String (enum) | yes | `Full-time`, `Part-time`, `Internship`, `Contract` |
| `interviewDate` | Date | conditional | required when status is `Interview Scheduled`; cannot be before `applicationDate`; default `null` |
| `notes` | String | no | trimmed, max 1000, default `""` |
| `createdAt`, `updatedAt` | Date | auto | managed by Mongoose |

Indexes: `applicationDate` (descending) and `status`, to support the default sort and the status filter.

## 12. Testing

Full report: **[docs/TESTING.md](docs/TESTING.md)**.

| Suite | Result | Command |
|---|---|---|
| Backend API tests (39) | **39 / 39 passed** | `cd server && npm test` |
| Browser end-to-end tests (42 steps) | **42 / 42 passed** | `cd e2e && npm install && npm test` |
| Client production build and lint | build succeeds; lint has 0 errors and 1 warning | `cd client && npm run build && npm run lint` |

> **Note:** the browser suite was re-run on 30 Dec 2026 against the current project files, after the Phase 8
> whitespace/BOM cleanup and the `e2e/package.json` script edit: 42 passed, 0 failed, 0 skipped, using the isolated
> `trackit_e2e` database. See [docs/TESTING.md](docs/TESTING.md) for details.

- **Backend tests** run against your Atlas cluster but use a **separate** database, `trackit_test`, which is dropped
  afterwards. They need a valid `server/.env`.
- **Browser tests** need the backend (port 5000) and the front end (port 5173) running, and Microsoft Edge installed
  (use `channel: 'chrome'` in the script for Chrome). They create records tagged `E2E …` and delete them at the end.
  They expect an **empty** database for the empty-state steps, so run them against a scratch database, for example
  start the API with `MONGODB_DB=trackit_e2e`.
- `npm run screenshots` in `e2e/` regenerates the README images from fictional demo data and refuses to run against a
  non-empty database.

Results are from runs on Windows 11 with Node v26.13.1, Mongoose 9.13.7 and MongoDB Atlas (free tier).

## 13. Known limitations

- **No authentication or user accounts**: all data is shared by anyone who can reach the API.
- **No rate limiting**: the API does not throttle requests; a public deployment should add a limiter (for example
  `express-rate-limit`) behind a reverse proxy. Request bodies are capped at 100 kb.
- **No pagination**: the list endpoint returns every matching record (fine for personal use, not for thousands of rows).
- **Duplicate detection** only covers the same company, position and calendar day. It is an application-level check
  with no unique index behind it, so two simultaneous identical requests could both be saved.
- **No reminders or notifications**: follow-ups are tracked through notes and the interview date only.
- Tests need internet access and an Atlas-allow-listed IP; the browser tests were run only in Microsoft Edge (Chromium).
- No automated accessibility audit, load testing or CI pipeline.
- Not deployed: the project runs locally.
- Date and time pickers use the browser's native controls, so their appearance varies by browser.

## 14. Future improvements

- User accounts and per-user data (JWT authentication).
- Pagination and sorting on more columns.
- Email or browser reminders for interviews and follow-ups.
- Kanban board view with drag-and-drop between statuses.
- Export to CSV, attachments for résumés and cover letters.
- CI pipeline running the test suites, and deployment (API host plus static hosting for the client).
- Component-level unit tests for the React code.

## 15. AI development experience

This project was built with the help of AI tools, and I want to describe that honestly.

- **Claude (Claude Code, in VS Code)** was used as a development partner for planning, scaffolding, writing the
  Express/React code, writing and running the tests and drafting documentation. It ran the commands and tests in my
  environment, which is how the test counts in this README were produced. Code0 was not used for any of this work, and
  the Code0 section below does not describe Claude's work.
- **Code0 (VS Code extension)**: see the next section and [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md).

Using Code0 with GitHub Copilot, I reviewed the MERN architecture, validation and error-handling logic, and the testing
strategy of TrackIt. Since the application had already been developed using Claude Code, I used Code0 mainly as a
review and explanation tool rather than for code generation. Its responses helped me cross-check the architecture and
understand the reasoning behind some implementation decisions. I also identified areas that were not covered by the
existing tests. This experience showed me how AI tools can complement development by helping review and analyse an
existing codebase.

Things that required human judgement and verification along the way, for example: the MongoDB Atlas network
allow-list problem (a TLS `alert 80` error that was really an IP-access issue), a mobile layout regression caught by
the browser tests, and checking that no credentials were ever tracked by git.

## 16. Code0 development activities

The assessment requires using the **Code0** extension (`frigga.code0`). The activities are recorded in
**[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)**.

Code0 (version 2.3.9) was used with **GitHub Copilot as the AI provider**. Three Code0 prompts were run on 29 Dec 2026,
all of them **read-only analysis, review and explanation of the existing code**: every prompt said not to modify files,
and the session's tool calls were only file views, searches and one `git status`. **Code0 did not generate or change any
code in this project**; the application code, tests and documents were written with Claude Code (see section 15).
The prompts are quoted verbatim in the log; the log also explains where each piece of evidence comes from.

| # | Area | Task (analysis only) | Result |
|---|---|---|---|
| 1 | Architecture | Explain the MERN architecture, folder structure, React ↔ Express flow, MongoDB storage and CRUD endpoints | Explanation; consistent with the project as built |
| 2 | Validation / error handling | Review frontend validation, Mongoose validation, duplicate detection, HTTP status codes and the Express → React error flow | Review with edge cases (same-day interview-time check, no unique index, date grace); one raised concern (413 handling) appears not to be a problem, but this was read, not run, so it is unconfirmed |
| 3 | Testing | Review the API and browser test strategy, database isolation and cleanup, gaps and how to reproduce | Review; matches `docs/TESTING.md`; one wrong line reference |

> **Personal verification:** the three "Verified personally by the author" rows in `docs/CODE0_USAGE.md` are
> completed. They record which files and results the author personally inspected (the routes, controller and model
> files, and the backend and browser test results), kept separate from the source checks Claude Code did on 30 Dec
> 2026. They do not claim that every Code0 finding or edge case was independently verified.

---

*Companies, roles and notes shown in the screenshots are fictional.*
