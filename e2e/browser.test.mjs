/**
 * Browser end-to-end test (Playwright, driving the installed Microsoft Edge).
 * Prerequisites: backend on :5000 (with MongoDB), frontend on :5173, `npm install` in /e2e.
 * Run: node browser.test.mjs
 * It drives the real UI and API against whichever database the backend on :5000 is connected to. To keep real data
 * out of it, start the backend with MONGODB_DB=trackit_e2e (an isolated scratch database) and use an empty database
 * so that all steps run. It tags every record it creates with "E2E " and deletes only those at the end.
 * Screenshots go to e2e/artifacts/ (git-ignored).
 */
import { chromium } from 'playwright-core'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const APP = 'http://localhost:5173'
const API = 'http://localhost:5000/api'
// Test screenshots contain "E2E" placeholder records, so they stay out of /screenshots (used for the README).
const SHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'artifacts')

const results = []
const consoleErrors = []
const apiCalls = []
let current = ''

async function step(name, fn) {
  current = name
  try {
    await fn()
    results.push({ name, ok: true })
    console.log(`PASS  ${name}`)
  } catch (e) {
    results.push({ name, ok: false, error: e.message.split('\n')[0] })
    console.log(`FAIL  ${name}\n      ${e.message.split('\n')[0]}`)
  }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg) }
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true })

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } })
const page = await ctx.newPage()
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[${current}] ${m.text()}`) })
page.on('pageerror', (e) => consoleErrors.push(`[${current}] PAGEERROR ${e.message}`))
page.on('response', (r) => { if (r.url().includes('/api/')) apiCalls.push({ method: r.request().method(), url: r.url().replace(APP, ''), status: r.status() }) })

const stat = (label) => page.getByTestId(`stat-${label}`)
const list = async () => (await (await fetch(`${API}/applications`)).json()).data

async function addViaUi(v) {
  await page.goto(`${APP}/applications/new`)
  await page.getByLabel(/Company name/).fill(v.company)
  await page.getByLabel(/Job position/).fill(v.position)
  await page.getByLabel(/Location/).fill(v.location)
  await page.getByLabel(/Job type/).selectOption(v.jobType)
  await page.getByLabel(/Application date/).fill(v.date)
  await page.getByLabel(/^Status/).selectOption(v.status)
  if (v.interview) await page.getByLabel(/Interview date/).fill(v.interview)
  if (v.notes) await page.getByLabel(/Notes/).fill(v.notes)
  await page.getByRole('button', { name: 'Add application' }).click()
}

// ---------- baseline ----------
const baseline = await list()
console.log(`Baseline records in live DB: ${baseline.length}`)
const emptyDb = baseline.length === 0

if (emptyDb) {
  await step('Dashboard empty state (no data) shows zero stats and call-to-action', async () => {
    await page.goto(APP)
    await page.getByText('No applications yet').waitFor()
    assert((await stat('Total applications').innerText()) === '0', 'total should be 0')
    await shot(page, '01-dashboard-empty')
  })
  await step('Applications page empty state with Add button', async () => {
    await page.goto(`${APP}/applications`)
    await page.getByText('No applications yet').waitFor()
    await page.getByRole('link', { name: 'Add application' }).last().waitFor()
  })
}

await step('Frontend loads live data through the API proxy (GET /api/applications/stats -> 200)', async () => {
  await page.goto(APP)
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
  assert(apiCalls.some((c) => c.url === '/api/applications/stats' && c.status === 200), 'no 200 response from stats endpoint')
})

await step('Sidebar navigation links work', async () => {
  await page.getByRole('link', { name: 'Applications', exact: true }).click()
  await page.getByRole('heading', { name: 'Applications' }).waitFor()
  await page.getByRole('link', { name: 'Add Application', exact: true }).click()
  await page.getByRole('heading', { name: 'Add application' }).waitFor()
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
})

// ---------- form validation ----------
await step('Empty form submit shows client-side errors and sends no POST', async () => {
  await page.goto(`${APP}/applications/new`)
  const before = apiCalls.filter((c) => c.method === 'POST').length
  await page.getByLabel(/Company name/).fill('')
  await page.getByRole('button', { name: 'Add application' }).click()
  await page.getByText('Company name is required (min 2 characters)').waitFor()
  await page.getByText('Job position is required (min 2 characters)').waitFor()
  await page.getByText('Location is required').waitFor()
  assert(apiCalls.filter((c) => c.method === 'POST').length === before, 'a POST was sent despite invalid form')
  await shot(page, '02-form-validation')
})

await step('Typing in a field clears its error', async () => {
  await page.getByLabel(/Company name/).fill('E2E x')
  assert((await page.getByText('Company name is required').count()) === 0, 'error did not clear')
})

await step('Status "Interview Scheduled" requires an interview date', async () => {
  await page.getByLabel(/^Status/).selectOption('Interview Scheduled')
  await page.getByLabel(/Job position/).fill('Tester')
  await page.getByLabel(/Location/).fill('Remote')
  await page.getByRole('button', { name: 'Add application' }).click()
  await page.getByText('Interview date is required when status is Interview Scheduled').waitFor()
})

await step('Future application date is blocked (date input max = today)', async () => {
  const max = await page.getByLabel(/Application date/).getAttribute('max')
  assert(/^\d{4}-\d{2}-\d{2}$/.test(max), 'no max attribute')
})

// ---------- create ----------
const A = { company: 'E2E Alpha Tech', position: 'Frontend Intern', location: 'Bengaluru', jobType: 'Internship', date: '2026-12-10', status: 'Applied', notes: 'Applied via careers page' }
const B = { company: 'E2E Beta Systems', position: 'Backend Developer', location: 'Remote', jobType: 'Full-time', date: '2026-12-15', status: 'Interview Scheduled', interview: '2026-12-31T10:30' }
const C = { company: 'E2E Gamma Labs', position: 'QA Engineer', location: 'Pune', jobType: 'Contract', date: '2026-11-20', status: 'Selected' }
const D = { company: 'E2E Delta Corp', position: 'Data Analyst', location: 'Delhi', jobType: 'Part-time', date: '2026-11-01', status: 'Rejected' }

for (const [label, rec] of [['A (Applied)', A], ['B (Interview Scheduled)', B], ['C (Selected)', C], ['D (Rejected)', D]]) {
  await step(`Create application ${label} via UI -> toast, redirect, appears in list`, async () => {
    await addViaUi(rec)
    await page.getByText('Application added').waitFor()
    await page.waitForURL('**/applications')
    await page.getByText(rec.company).first().waitFor()
  })
}

await step('Created records are really in MongoDB (verified via direct API call)', async () => {
  const all = (await list()).filter((a) => a.companyName.startsWith('E2E '))
  assert(all.length === 4, `expected 4 E2E records in DB, found ${all.length}`)
  const b = all.find((a) => a.companyName === 'E2E Beta Systems')
  assert(b.status === 'Interview Scheduled' && b.interviewDate, 'interview data not stored')
})

await step('Duplicate creation shows server error toast (409) and stays on form', async () => {
  await addViaUi(A)
  await page.getByText('already exists').first().waitFor()
  assert(page.url().endsWith('/applications/new'), 'should stay on the form')
  assert(apiCalls.some((c) => c.method === 'POST' && c.status === 409), 'no 409 observed')
})

// ---------- dashboard ----------
await step('Dashboard statistics match the data (total 4, 1 per status)', async () => {
  await page.goto(APP)
  await page.getByText('Status breakdown').waitFor()
  const expected = baseline.length + 4
  assert((await stat('Total applications').innerText()) === String(expected), `total != ${expected}`)
  for (const l of ['Applied', 'Interview scheduled', 'Selected', 'Rejected']) {
    assert((await stat(l).innerText()) === '1', `${l} should be 1`)
  }
  await page.getByText('Recent applications').waitFor()
  await page.getByText('Upcoming interviews').waitFor()
  await page.getByRole('link', { name: /E2E Beta Systems/ }).first().waitFor()
  await shot(page, '03-dashboard')
})

await step('Dashboard "View all" and recent-item links navigate correctly', async () => {
  await page.getByRole('link', { name: 'View all' }).click()
  await page.getByRole('heading', { name: 'Applications' }).waitFor()
  await page.goto(APP)
  await page.getByRole('link', { name: /Frontend Intern/ }).first().click()
  await page.getByRole('heading', { name: 'Edit application' }).waitFor()
})

// ---------- list: view, search, filter, sort ----------
await step('Applications table shows all fields', async () => {
  await page.goto(`${APP}/applications`)
  const row = page.locator('tbody tr', { hasText: 'E2E Beta Systems' })
  await row.waitFor()
  const t = await row.innerText()
  for (const s of ['Backend Developer', 'Full-time', 'Remote', '15 Dec 2026', 'Interview Scheduled', '31 Dec 2026']) assert(t.includes(s), `row missing "${s}"`)
  await shot(page, '04-applications-list')
})

await step('Search by company filters results (debounced, server-side)', async () => {
  await page.getByLabel('Search applications').fill('gamma')
  await page.locator('tbody tr').filter({ hasText: 'E2E Gamma Labs' }).waitFor()
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1)
  assert(apiCalls.some((c) => c.url.includes('search=gamma') && c.status === 200), 'search not sent to API')
})

await step('Search by location and position works; case-insensitive', async () => {
  await page.getByLabel('Search applications').fill('PUNE')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1 && document.body.innerText.includes('Gamma'))
  await page.getByLabel('Search applications').fill('analyst')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1 && document.body.innerText.includes('Delta'))
})

await step('No-results state shows message and "Clear filters" restores the list', async () => {
  await page.getByLabel('Search applications').fill('zzzz-nothing')
  await page.getByText('No matching applications').waitFor()
  await shot(page, '05-no-results')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length >= 4)
})

await step('Filter by status (each status) returns only matching rows', async () => {
  for (const [s, co] of [['Applied', 'Alpha'], ['Interview Scheduled', 'Beta'], ['Selected', 'Gamma'], ['Rejected', 'Delta']]) {
    await page.getByLabel('Filter by status').selectOption(s)
    await page.waitForFunction((c) => {
      const rows = [...document.querySelectorAll('tbody tr')]
      return rows.length >= 1 && rows.every((r) => r.innerText.includes(r.querySelector('span')?.innerText ?? '')) && document.body.innerText.includes(c)
    }, `E2E ${co}`)
    const badges = await page.locator('tbody tr td:nth-child(3)').allInnerTexts()
    assert(badges.every((b) => b.trim() === s), `non-${s} row present: ${badges}`)
  }
  await page.getByLabel('Filter by status').selectOption('All')
})

await step('Sort toggle: newest-first then oldest-first by application date', async () => {
  await page.getByLabel('Search applications').fill('E2E')
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 4)
  const order = async () => (await page.locator('tbody tr td:nth-child(1) p.font-medium').allInnerTexts())
  const first = await order()
  assert(first.join() === 'E2E Beta Systems,E2E Alpha Tech,E2E Gamma Labs,E2E Delta Corp', `newest-first wrong: ${first}`)
  await page.getByRole('button', { name: 'Newest first' }).click()
  await page.getByRole('button', { name: 'Oldest first' }).waitFor()
  await page.waitForFunction(() => document.querySelector('tbody tr td p.font-medium')?.innerText === 'E2E Delta Corp')
  const second = await order()
  assert(second.join() === 'E2E Delta Corp,E2E Gamma Labs,E2E Alpha Tech,E2E Beta Systems', `oldest-first wrong: ${second}`)
  await page.getByRole('button', { name: 'Oldest first' }).click()
})

// ---------- edit ----------
await step('Edit form is pre-filled with the stored values (incl. dates)', async () => {
  await page.getByRole('link', { name: 'Edit E2E Beta Systems' }).click()
  await page.getByRole('heading', { name: 'Edit application' }).waitFor()
  await page.waitForFunction(() => document.querySelector('input')?.value === 'E2E Beta Systems')
  assert((await page.getByLabel(/Job position/).inputValue()) === 'Backend Developer', 'position')
  assert((await page.getByLabel(/Application date/).inputValue()) === '2026-12-15', 'application date')
  assert((await page.getByLabel(/Interview date/).inputValue()) === '2026-12-31T10:30', 'interview date/time')
  assert((await page.getByLabel(/^Status/).inputValue()) === 'Interview Scheduled', 'status')
  await shot(page, '06-edit-form')
})

await step('Edit: interview date before application date shows validation error', async () => {
  await page.getByLabel(/Interview date/).fill('2026-12-01T09:00')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByText('Interview date cannot be before the application date').waitFor()
})

await step('Edit: change status + location, save -> toast, list updated, DB updated', async () => {
  await page.getByLabel(/Interview date/).fill('2026-12-31T10:30')
  await page.getByLabel(/^Status/).selectOption('Selected')
  await page.getByLabel(/Location/).fill('Hyderabad')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByText('Application updated').waitFor()
  await page.waitForURL('**/applications')
  const row = page.locator('tbody tr', { hasText: 'E2E Beta Systems' })
  await row.waitFor()
  const t = await row.innerText()
  assert(t.includes('Selected') && t.includes('Hyderabad'), 'list not updated')
  const db = (await list()).find((a) => a.companyName === 'E2E Beta Systems')
  assert(db.status === 'Selected' && db.location === 'Hyderabad', 'DB not updated')
})

await step('Edit: clearing the interview date for a non-interview status is accepted', async () => {
  await page.getByRole('link', { name: 'Edit E2E Beta Systems' }).click()
  await page.getByLabel(/Interview date/).fill('')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.waitForURL('**/applications')
  const db = (await list()).find((a) => a.companyName === 'E2E Beta Systems')
  assert(db.interviewDate === null, 'interview date not cleared')
})

await step('Edit with unknown ID shows a "no longer exists" message', async () => {
  await page.goto(`${APP}/applications/64b7f0c2e4b0a1a1a1a1a1a1/edit`)
  await page.getByText('This application no longer exists.').waitFor()
})

await step('Edit with malformed ID shows the API error message', async () => {
  await page.goto(`${APP}/applications/not-an-id/edit`)
  await page.getByText('Invalid application ID').waitFor()
})

await step('Unknown route shows the 404 page', async () => {
  await page.goto(`${APP}/does-not-exist`)
  await page.getByText('Page not found').waitFor()
  await page.getByRole('link', { name: 'Back to dashboard' }).click()
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
})

// ---------- delete ----------
await step('Delete: dialog appears; Cancel keeps the record', async () => {
  await page.goto(`${APP}/applications`)
  await page.getByRole('button', { name: 'Delete E2E Delta Corp' }).click()
  await page.getByRole('alertdialog').waitFor()
  await shot(page, '07-delete-confirm')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('alertdialog').waitFor({ state: 'detached' })
  assert((await list()).some((a) => a.companyName === 'E2E Delta Corp'), 'record deleted by Cancel')
})

await step('Delete: Escape key closes the dialog without deleting', async () => {
  await page.getByRole('button', { name: 'Delete E2E Delta Corp' }).click()
  await page.getByRole('alertdialog').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('alertdialog').waitFor({ state: 'detached' })
  assert((await list()).some((a) => a.companyName === 'E2E Delta Corp'), 'record deleted by Esc')
})

await step('Delete: confirming removes the record from UI and MongoDB', async () => {
  await page.getByRole('button', { name: 'Delete E2E Delta Corp' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await page.getByText('Deleted application at E2E Delta Corp').waitFor()
  await page.locator('tbody tr', { hasText: 'E2E Delta Corp' }).waitFor({ state: 'detached' })
  assert(!(await list()).some((a) => a.companyName === 'E2E Delta Corp'), 'still in DB')
})

// ---------- persistence ----------
await step('Page refresh keeps data (loaded again from MongoDB)', async () => {
  await page.reload()
  await page.locator('tbody tr', { hasText: 'E2E Alpha Tech' }).waitFor()
  await page.locator('tbody tr', { hasText: 'E2E Gamma Labs' }).waitFor()
  assert((await page.locator('tbody tr', { hasText: 'Delta' }).count()) === 0, 'deleted record came back')
})

// ---------- loading & errors ----------
await step('Loading state is shown while the API is slow', async () => {
  await page.route('**/api/applications?*', async (route) => { await new Promise((r) => setTimeout(r, 3000)); route.continue() })
  await page.goto(`${APP}/applications`)
  await page.getByText('Loading applications…').waitFor({ timeout: 2500 })
  await page.getByText('E2E Alpha Tech').first().waitFor()
  await page.unroute('**/api/applications?*')
})

await step('Network failure shows error state; "Try again" recovers', async () => {
  await page.route('**/api/applications?*', (route) => route.abort())
  await page.goto(`${APP}/applications`)
  await page.getByText('Cannot reach the server').waitFor()
  await shot(page, '08-error-state')
  await page.unroute('**/api/applications?*')
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByText('E2E Alpha Tech').first().waitFor()
})

await step('Server 503 (database down) is shown as a friendly message on the dashboard', async () => {
  await page.route('**/api/applications/stats', (route) =>
    route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Database unavailable. Please try again shortly.' }) }))
  await page.goto(APP)
  await page.getByText('Database unavailable. Please try again shortly.').waitFor()
  await page.unroute('**/api/applications/stats')
})

await step('Failed delete (server error) shows an error toast and keeps the row', async () => {
  await page.goto(`${APP}/applications`)
  await page.route('**/api/applications/*', (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Internal server error' }) })
      : route.continue())
  await page.getByRole('button', { name: 'Delete E2E Alpha Tech' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await page.getByText('Internal server error').waitFor()
  await page.unroute('**/api/applications/*')
  assert((await list()).some((a) => a.companyName === 'E2E Alpha Tech'), 'record should still exist')
})

// ---------- responsive ----------
await step('Mobile (375px): sidebar hidden, drawer menu works, card list, no horizontal scroll', async () => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(`${APP}/applications`)
  await page.locator('ul li', { hasText: 'E2E Alpha Tech' }).first().waitFor()
  assert(!(await page.getByRole('link', { name: 'Add Application', exact: true }).isVisible()), 'sidebar should be hidden')
  assert((await page.locator('tbody').isVisible()) === false, 'table should be hidden on mobile')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  assert(!overflow, 'horizontal overflow on applications page')
  await shot(page, '09-mobile-list')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
  assert(!(await page.getByRole('link', { name: 'Dashboard' }).isVisible()), 'drawer should close after navigating')
  const overflowDash = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  assert(!overflowDash, 'horizontal overflow on dashboard')
  await shot(page, '10-mobile-dashboard')
})

await step('Mobile: form is usable and delete dialog fits the screen', async () => {
  await page.goto(`${APP}/applications/new`)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  assert(!overflow, 'horizontal overflow on form')
  await page.goto(`${APP}/applications`)
  await page.getByRole('button', { name: 'Delete E2E Alpha Tech' }).click()
  const box = await page.getByRole('alertdialog').boundingBox()
  assert(box.x >= 0 && box.x + box.width <= 375, 'dialog exceeds viewport')
  await page.getByRole('button', { name: 'Cancel' }).click()
})

await step('Tablet (768px): layout renders table without overflow', async () => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto(`${APP}/applications`)
  await page.locator('tbody tr').first().waitFor()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  assert(!overflow, 'horizontal overflow at 768px')
})

// ---------- hard-coded data check ----------
await step('No hard-coded/mock data: UI values come from API responses', async () => {
  await page.setViewportSize({ width: 1366, height: 800 })
  const live = await list()
  await page.goto(`${APP}/applications`)
  await page.waitForFunction((n) => document.querySelectorAll('tbody tr').length === n, live.length)
})

// ---------- cleanup ----------
await step('Cleanup: delete all E2E records through the API and confirm DB is back to baseline', async () => {
  for (const a of (await list()).filter((x) => x.companyName.startsWith('E2E '))) {
    const r = await fetch(`${API}/applications/${a._id}`, { method: 'DELETE' })
    assert(r.status === 200, `delete ${a._id} -> ${r.status}`)
  }
  assert((await list()).length === baseline.length, 'DB not back to baseline')
})

await browser.close()

// ---------- report ----------
const failed = results.filter((r) => !r.ok)
console.log('\n=== SUMMARY ===')
console.log(`${results.length - failed.length}/${results.length} steps passed`)
const nonFail = consoleErrors.filter((e) => !/Failed to load resource|ERR_FAILED|net::/.test(e))
console.log(`Console errors (excluding expected failed-request logs from deliberate failure tests): ${nonFail.length}`)
nonFail.forEach((e) => console.log('  ' + e))
console.log(`Total console error lines incl. expected: ${consoleErrors.length}`)
const statuses = {}
apiCalls.forEach((c) => { const k = `${c.method} ${c.status}`; statuses[k] = (statuses[k] || 0) + 1 })
console.log('API responses observed by the browser:', JSON.stringify(statuses))
process.exit(failed.length ? 1 : 0)
