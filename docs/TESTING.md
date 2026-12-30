# TrackIt – Testing Report

All results below come from test runs that were actually executed on 29 and 30 Dec 2026
(Windows 11, Node v26.13.1, Mongoose 9.13.7, MongoDB Atlas free cluster, Microsoft Edge via Playwright).
Nothing here is marked as passed unless it ran and passed.

## 1. How to run

| Suite | Location | Command | Needs |
|---|---|---|---|
| Backend API tests (39) | `server/tests/api.test.js` | `cd server && npm test` | `server/.env` with a valid `MONGODB_URI`. Uses a **separate** database `trackit_test`, dropped afterwards. |
| Browser end-to-end tests (42 steps) | `e2e/browser.test.mjs` | `cd e2e && npm install && npm test` | Backend on :5000, frontend on :5173, Microsoft Edge installed, and an **empty** database. The full 42-step run (including the two empty-state steps) is only possible against an empty database; against a database that already has records those two steps are skipped, so fewer steps run. Start the API against a scratch database, e.g. `MONGODB_DB=trackit_e2e`. It tags its records `E2E …` and deletes them at the end. |
| Client build and lint | `client/` | `npm run build && npm run lint` | Nothing external |

## 2. Test environment

| Item | Value |
|---|---|
| OS | Windows 11 Home |
| Node.js / npm | v26.13.1 / 11.20.0 |
| Server libraries | Express 5.x, Mongoose 9.13.7 (MongoDB driver 7.9.1) |
| Database | MongoDB Atlas free (M0) cluster, reached over the internet from an allow-listed IP |
| Browser | Microsoft Edge (Chromium), headless, driven by `playwright-core` |
| Viewports | 1366×800 (desktop), 768×1024 (tablet), 375×812 (mobile) |

The backend suite uses database `trackit_test` (dropped afterwards). Browser runs before the Phase 7 redesign used
the real `trackit` database (cleaned up afterwards); later runs, including the 30 Dec 2026 run, used the throwaway
database `trackit_e2e`.

## 3. Results summary

| Suite | Executed | Passed | Failed |
|---|---|---|---|
| Backend API (`node --test`) | 39 | **39** | 0 |
| Browser E2E (Playwright/Edge) | 42 | **42** | 0 |
| Client production build (`vite build`) | – | **Succeeds** | – |
| Client lint (`oxlint`) | – | 0 errors | 1 warning (`useFetch.js`: dependency list passed as a variable, which is intentional) |

How many times each suite was run:
- **Backend suite:** 4 runs, all on 29 Dec 2026 (UTC), all with 0 failures.
  - Phase 6: 2 runs. The first run's output was filtered and displayed only `fail 0` (the test total was not shown);
    the second reported 39 tests / 39 pass / 0 fail.
  - Phase 7: 1 run (after the `db.js` change): 39 tests / 39 pass / 0 fail.
  - Phase 8: 1 run (after the BOM cleanup described below): 39 tests / 39 pass / 0 fail.
- **Browser suite:** 9 runs in total: 8 on 29 Dec 2026 (UTC) and 1 on 30 Dec 2026.
  - Phase 6: 5 runs. The first four had failures, all caused by defects in the **test script**, not the app (see §6).
  - Phase 7: 3 runs. The first caught a real mobile layout regression (below); the other two passed 42/42.
  - 30 Dec 2026: 1 run, after the Phase 8 cleanup (see the note below): 42 passed, 0 failed, 0 skipped.
  - The table above reports the most recent run of each suite.

> **Browser suite re-run after the Phase 8 cleanup (30 Dec 2026).** The last browser run before the Phase 8
> whitespace-only cleanup (a UTF-8 byte-order mark removed from 18 files, including `e2e/browser.test.mjs`, several
> `client/` and `server/` files) and the later `e2e/package.json` script edit was on 29 Dec 2026 (42/42, completed at
> 16:24:08 UTC). The suite was then re-run against the current project files on **30 Dec 2026** (started 08:31:50,
> finished 08:32:28, local clock time).
>
> - **Command:** `npm test` in `e2e/` (runs `node browser.test.mjs`), exit code 0.
> - **Setup:** backend started with `MONGODB_DB=trackit_e2e` (log: `MongoDB connected: trackit_e2e`) and the Vite dev
>   server on :5173; baseline of 0 records, so both empty-state steps ran. The real `trackit` database was not used.
> - **Result:** **42 passed, 0 failed, 0 skipped.** 0 unexpected console errors; 10 expected console error lines from
>   the deliberate failure tests. API responses seen by the browser: GET 200 ×66, POST 201 ×4, POST 409 ×1, PUT 200 ×2,
>   GET 404 ×2, GET 400 ×2, GET 503 ×2, DELETE 200 ×1, DELETE 500 ×1.
> - **Artifacts:** 10 screenshots written to `e2e/artifacts/` (git-ignored); the README images in `screenshots/` were
>   not touched.
> - **Cleanup:** the suite's own cleanup step left 0 records in `trackit_e2e`. That scratch database was left in place
>   (empty) and not dropped.

- After the 29 Dec runs the real `trackit` database contained 0 records, and `trackit_test`, `trackit_e2e` and
  `trackit_demo` no longer existed. The 30 Dec run re-created `trackit_e2e` (now empty). The real `trackit` database
  was not connected to during the 30 Dec run, so its record count was not re-checked.

### Re-test after the Phase 7 UI refinement

After the UI redesign both suites were run again, the browser suite against a throwaway database
(`MONGODB_DB=trackit_e2e`, later `trackit_demo`) so the real `trackit` database was not written to.

| Suite | Executed | Passed | Failed |
|---|---|---|---|
| Backend API | 39 | 39 | 0 |
| Browser E2E | 42 | 42 | 0 (after fixing the regression below) |

**Regression found and fixed:** the first post-redesign browser run failed one step (41/42):
"Mobile (375px) … no horizontal scroll" – the redesigned dashboard overflowed horizontally at 375 px.
Cause: the dashboard's single-column grid sized itself to its longest unwrapped text, so long
company/position names pushed the page wider than the screen. Fix: `grid-cols-1` and `min-w-0` on the grid
children. Verified with a targeted check using long names (`scrollWidth == clientWidth` on `/` and
`/applications`) and by re-running the full suite (42/42). Unexpected browser console errors: 0.
The two temporary databases were dropped afterwards; the real `trackit` database contained 0 records.

## 4. Backend API tests (`server/tests/api.test.js`)

| # | Test case | Expected | Actual |
|---|---|---|---|
| 1 | GET /api/health | 200 | Pass |
| 2 | Unknown route | 404 JSON `success:false` | Pass |
| 3 | Malformed JSON body | 400, message "Malformed JSON in request body", no stack trace | Pass |
| 4 | POST valid application | 201, `_id`, default status Applied, timestamps | Pass |
| 5 | POST with padded text | Whitespace trimmed | Pass |
| 6 | POST empty body | 400, errors for the 5 required fields | Pass |
| 7 | POST company name 1 char | 400 | Pass |
| 8 | POST invalid status | 400 | Pass |
| 9 | POST invalid job type | 400 | Pass |
| 10 | POST invalid date string | 400 | Pass |
| 11 | POST future application date | 400 | Pass |
| 12 | POST interview date before application date | 400 | Pass |
| 13 | POST "Interview Scheduled" without interview date | 400 on `interviewDate` | Pass |
| 14 | POST notes > 1000 chars | 400 | Pass |
| 15 | POST duplicate (case-insensitive, same day) | 409 | Pass |
| 16 | POST same company/position, different day | 201 | Pass |
| 17 | POST with `_id` / unknown field (mass assignment) | Ignored, new `_id` generated | Pass |
| 18 | GET list | 200, `count` equals `data.length` | Pass |
| 19 | Default sort | Newest application date first | Pass |
| 20 | `sort=asc` | Oldest first | Pass |
| 21 | `sort=sideways` | 400 | Pass |
| 22 | Filter `status=Selected` | Only Selected records | Pass |
| 23 | Filter `status=Nope` | 400 | Pass |
| 24 | Search "zeta" (case-insensitive, company) | 1 match | Pass |
| 25 | Search by position and by location | 1 match each | Pass |
| 26 | Search + status combined | 0 when they do not overlap | Pass |
| 27 | Search `(.*[` (regex characters) | 200, 0 results, no error | Pass |
| 28 | GET by id | 200, correct record | Pass |
| 29 | GET malformed id (`123`) | 400 | Pass |
| 30 | GET well-formed missing id | 404 | Pass |
| 31 | GET /stats | Totals add up, `recent` ≤ 5, 4 status keys | Pass |
| 32 | PUT partial update | 200 and persisted on re-GET | Pass |
| 33 | PUT clears interview date while status still Interview Scheduled | 400 | Pass |
| 34 | PUT invalid value | 400, record unchanged | Pass |
| 35 | PUT that collides with another record | 409 | Pass |
| 36 | PUT malformed id / missing id | 400 / 404 | Pass |
| 37 | DELETE, then GET, then DELETE again | 200, 404, 404 | Pass |
| 38 | DELETE malformed id | 400 | Pass |
| 39 | Database connection down (mongoose disconnected) | 503, "Database unavailable…", server stays up | Pass |

Also verified manually earlier (not part of the saved suite):
- Starting the server with the placeholder `MONGODB_URI` exits with code 1 and a clear message.
- Connection to Atlas failed with `SSL alert 80` until the machine's IP was added to Atlas Network Access;
  after that it connected. This was an Atlas configuration issue, not an application defect.
- Data persisted across a real backend restart (create → stop server → start server → GET returned the record).

## 5. Browser end-to-end tests (`e2e/browser.test.mjs`)

All steps ran against the real UI, the real Express API and MongoDB Atlas.

| Area | Test cases (all passed) |
|---|---|
| Empty states | Dashboard and Applications page show "No applications yet" with an Add button when the DB is empty |
| Live data | Browser receives `GET /api/applications/stats` → 200 through the Vite proxy; DB records match UI (no mock data) |
| Navigation | Sidebar links (Dashboard / Applications / Add Application); "View all"; recent-item links; 404 page with back link |
| Form validation | Empty submit shows required-field errors and sends **no** request; typing clears an error; Interview Scheduled requires a date; application date input capped at today; interview-before-application error on edit |
| Create | 4 applications (one per status) created through the form; success toast, redirect, appear in list; verified in MongoDB via direct API call |
| Duplicate | Second identical create returns 409, error shown, user stays on the form |
| Dashboard | Total = 4 and 1 per status; status bars; recent list; upcoming interview shown |
| View | Table shows company, role, type, location, date, status badge, interview time |
| Search | By company, location, position; case-insensitive; debounced requests carry `search=`; no-results state; "Clear filters" restores |
| Filter | Each of the 4 statuses returns only that status |
| Sort | Newest-first and oldest-first order verified by row order |
| Edit | Form pre-filled (incl. date and datetime-local values); change status/location persisted in UI and DB; clearing interview date persisted as `null` |
| Bad IDs | Unknown ID → "This application no longer exists."; malformed ID → API error message shown |
| Delete | Dialog appears; Cancel keeps the record; Esc keeps the record; Confirm removes it from UI and DB with toast |
| Persistence | Page reload shows the same data; deleted record stays deleted |
| Loading / errors | Spinner shown while the API is slow (3 s delay injected); network failure → error state and "Try again" recovers; injected 503 → friendly message; injected 500 on delete → error toast and row kept |
| Responsive | 375 px: sidebar hidden, hamburger drawer navigates and closes, card list replaces table, no horizontal scroll (list, dashboard, form), delete dialog fits; 768 px: table renders without overflow |
| Cleanup | All `E2E` records deleted; DB back to 0 records |

**Console and network:** 0 unexpected browser console errors or page errors. The 10 console error lines
recorded are the browser's own "Failed to load resource" logs for requests the tests deliberately made fail
(409 duplicate, 404/400 bad IDs, aborted/503/500 injected failures).
API statuses observed by the browser: GET 200 ×67, POST 201 ×4, POST 409 ×1, PUT 200 ×2, GET 404 ×2,
GET 400 ×2, GET 503 ×2 (injected), DELETE 200 ×1, DELETE 500 ×1 (injected).

Screenshots from E2E runs are written to `e2e/artifacts/` (git-ignored) because they contain "E2E …" placeholder
records. The README screenshots in `/screenshots` are produced separately by `e2e/capture-screenshots.mjs`
from fictional demo data in a throwaway database.

## 6. Bugs and defects found while testing

**Phase 6 (before the redesign):** no defects in the application's behaviour were found by the suites. The failures
encountered were in the test code itself:

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | "Sidebar navigation" and "Mobile sidebar hidden" steps failed | Playwright selector `Add Application` also matched the page's own "Add application" button (substring, case-insensitive) | Use `exact: true` |
| 2 | "Clearing interview date" step failed ("not cleared") | Test race: it read the DB before the PUT finished, because the previous toast was still on screen. Verified separately that `PUT {interviewDate:null}` returns `null` | Wait for the redirect instead of the toast |
| 3 | "Loading state" step failed after an edit to the script | My PowerShell edit rewrote the file with the wrong encoding and corrupted the `…` character in the expected text | Restored the character; verified no other source file is affected |

**Phase 7 (after the redesign):** one real application defect was introduced by the redesign and caught by the
browser suite: horizontal overflow of the mobile dashboard at 375 px (details and fix in §3). During visual review of
the new screenshots three further cosmetic issues were found and fixed: truncated upcoming-interview text, an avatar
showing "M&" for "Maple & Pine Retail" (now "MP"), and over-truncated recent-application rows on mobile.

## 7. Security checks performed

| Check | Result |
|---|---|
| `server/.env` ignored by git | Yes (`.gitignore` line 4) |
| `.env` tracked in git | No |
| Git history | No commits existed when checked on 30 Dec 2026 (re-check with `git log -p` after the first commit) |
| `npm audit` (server, client, e2e) | Run on 30 Dec 2026: 0 vulnerabilities in each |
| Real Atlas username/host in any file other than `server/.env` | None found |
| Mongo/env strings in client source | None (the browser only calls `/api`) |
| API error bodies | Generic messages only; no stack traces (asserted in test #3) |
| Regex injection in search | Escaped (test #27) |
| Mass assignment | Whitelisted fields only (test #17) |

## 8. Not tested / limitations of this testing

**Not implemented, therefore not tested:** rate limiting / request throttling (the API has none), authentication.
**Not run:** no Firefox/Safari runs; no CI runs. Code0 generated no code changes in this project (its three sessions
were read-only reviews), so there is nothing from Code0 that needed testing.

- Only Microsoft Edge (Chromium) was used; Firefox and Safari were not tested.
- No automated accessibility audit, load/performance test, or authentication tests (the app has no login).
- "Database down" was tested by disconnecting Mongoose in the backend suite and by injecting 503/aborted
  responses in the browser. A real mid-session loss of Atlas connectivity was not simulated.
- Backend tests call the real Atlas cluster, so they need internet access and an allow-listed IP.
- The E2E script needs an empty database for its two empty-state steps; with existing data it skips
  those two steps and uses the data present (it only deletes records it created). The reported 42/42 was
  obtained against an empty database.
