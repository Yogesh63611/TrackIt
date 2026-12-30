/**
 * Seeds REALISTIC FICTIONAL demo data through the API, captures the README screenshots, then deletes the demo data.
 * Run it ONLY against a throwaway database, e.g. start the backend with MONGODB_DB=trackit_demo.
 * Companies below are invented for demonstration and are not real organisations.
 */
import { chromium } from 'playwright-core'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const APP = 'http://localhost:5173'
const API = 'http://localhost:5000/api/applications'
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'screenshots')

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const at = (offset, h, m = 0) => { const d = new Date(Date.now() + offset * 86400000); d.setHours(h, m, 0, 0); return d.toISOString() }

const demo = [
  { companyName: 'Northwind Labs', position: 'Software Developer Intern', location: 'Bengaluru', jobType: 'Internship', applicationDate: day(-3), status: 'Interview Scheduled', interviewDate: at(2, 11, 0), jobDescription: 'Work with the platform team on REST APIs and React dashboards. Stack: Node.js, MongoDB, React.', notes: 'Technical round with the engineering manager. Revise Express middleware and MongoDB indexing.' },
  { companyName: 'Bluepeak Systems', position: 'Frontend Engineer', location: 'Remote', jobType: 'Full-time', applicationDate: day(-5), status: 'Applied', jobDescription: 'Build accessible UI components for an enterprise analytics product.', notes: 'Referred by a senior from college. Follow up if no reply by next Friday.' },
  { companyName: 'Lumen Analytics', position: 'Data Analyst Intern', location: 'Pune', jobType: 'Internship', applicationDate: day(-9), status: 'Interview Scheduled', interviewDate: at(5, 15, 30), notes: 'HR screening done. Next: case study presentation.' },
  { companyName: 'Cobalt Cloud', position: 'Backend Developer', location: 'Hyderabad', jobType: 'Full-time', applicationDate: day(-12), status: 'Selected', notes: 'Offer received. Joining date to be confirmed.' },
  { companyName: 'Fernwood Health', position: 'Full Stack Developer', location: 'Remote', jobType: 'Contract', applicationDate: day(-14), status: 'Rejected', notes: 'Went with a candidate with more healthcare-domain experience.' },
  { companyName: 'Quillstream', position: 'MERN Stack Intern', location: 'Mumbai', jobType: 'Internship', applicationDate: day(-16), status: 'Applied', jobDescription: 'Support the product team in building features end to end.' },
  { companyName: 'Orbitron Robotics', position: 'Software Engineer', location: 'Chennai', jobType: 'Full-time', applicationDate: day(-20), status: 'Rejected', notes: 'Failed the second coding round - revise graph problems.' },
  { companyName: 'Harborview Tech', position: 'QA Automation Intern', location: 'Gurugram', jobType: 'Internship', applicationDate: day(-22), status: 'Applied' },
  { companyName: 'Tessellate AI', position: 'Junior Web Developer', location: 'Remote', jobType: 'Part-time', applicationDate: day(-25), status: 'Selected', notes: 'Accepted. 20 hours a week, starts next month.' },
  { companyName: 'Kestrel Logistics', position: 'Application Support Engineer', location: 'Kolkata', jobType: 'Full-time', applicationDate: day(-28), status: 'Rejected' },
  { companyName: 'Pixelforge Studios', position: 'UI Developer Intern', location: 'Bengaluru', jobType: 'Internship', applicationDate: day(-30), status: 'Applied', notes: 'Portfolio submitted along with the application.' },
  { companyName: 'Maple & Pine Retail', position: 'Software Developer', location: 'Noida', jobType: 'Full-time', applicationDate: day(-34), status: 'Interview Scheduled', interviewDate: at(8, 10, 0), notes: 'Panel interview, bring ID proof.' },
]

const res = await fetch(API)
if ((await res.json()).count !== 0) { console.error('Refusing to run: target database is not empty. Use a throwaway database.'); process.exit(1) }

const ids = []
for (const d of demo) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
  if (r.status !== 201) { console.error('seed failed', d.companyName, r.status, await r.text()); process.exit(1) }
  ids.push((await r.json()).data._id)
}
console.log(`Seeded ${ids.length} demo records`)

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const consoleErrors = []
const shot = async (page, name, { full = false } = {}) => {
  await page.waitForTimeout(500)
  if (!full) { // grow the viewport to the content height so the fixed sidebar fills the picture
    const h = await page.evaluate(() => document.documentElement.scrollHeight)
    await page.setViewportSize({ width: 1440, height: Math.max(820, h) })
    await page.waitForTimeout(150)
  }
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full })
  console.log('captured', name)
}

try {
  const desktop = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  desktop.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))

  await desktop.goto(APP); await desktop.getByText('Recent applications').waitFor()
  await shot(desktop, '01-dashboard')

  await desktop.goto(`${APP}/applications`); await desktop.locator('tbody tr').first().waitFor()
  await shot(desktop, '02-applications-list')

  await desktop.goto(`${APP}/applications/new`)
  await desktop.getByLabel(/Company name/).fill('Aurora Software')
  await desktop.getByLabel(/Job position/).fill('Software Developer Intern')
  await desktop.getByLabel(/Location/).fill('Bengaluru')
  await desktop.getByLabel(/Job type/).selectOption('Internship')
  await desktop.getByLabel(/^Status/).selectOption('Interview Scheduled')
  await desktop.getByLabel(/Job description/).fill('Join the product engineering team to build and ship features across a React front end and Node.js services.')
  await desktop.getByRole('button', { name: 'Add application' }).click() // triggers the validation message for the interview date
  await desktop.getByText('Interview date is required when status is Interview Scheduled').first().waitFor()
  await shot(desktop, '03-add-application-validation')

  await desktop.goto(`${APP}/applications`)
  await desktop.getByRole('link', { name: 'Edit Northwind Labs' }).click()
  await desktop.getByRole('heading', { name: 'Edit application' }).waitFor()
  await desktop.waitForFunction(() => document.querySelector('input')?.value === 'Northwind Labs')
  await shot(desktop, '04-edit-application')

  await desktop.goto(`${APP}/applications`); await desktop.locator('tbody tr').first().waitFor()
  await desktop.getByLabel('Filter by status').selectOption('Applied')
  await desktop.getByLabel('Search applications').fill('intern')
  await desktop.waitForFunction(() => document.querySelectorAll('tbody tr').length === 3)
  await shot(desktop, '05-search-and-filter')

  await desktop.goto(`${APP}/applications`); await desktop.locator('tbody tr').first().waitFor()
  await desktop.getByRole('button', { name: 'Delete Kestrel Logistics' }).click()
  await desktop.getByRole('alertdialog').waitFor()
  await shot(desktop, '06-delete-confirmation')

  const mobile = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage()
  mobile.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
  await mobile.goto(APP); await mobile.getByText('Recent applications').waitFor()
  await shot(mobile, '07-mobile-dashboard', { full: true })
  await mobile.goto(`${APP}/applications`); await mobile.locator('ul li').first().waitFor()
  await shot(mobile, '08-mobile-applications', { full: true })
  await mobile.getByRole('button', { name: 'Open menu' }).click()
  await shot(mobile, '09-mobile-menu')
} finally {
  await browser.close()
  for (const id of ids) await fetch(`${API}/${id}`, { method: 'DELETE' })
  console.log('Demo records deleted; remaining:', (await (await fetch(API)).json()).count)
}
console.log('Browser console errors during capture:', consoleErrors.length)
consoleErrors.forEach((e) => console.log('  ' + e))
