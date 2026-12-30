import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { JOB_TYPES, STATUSES } from '../utils/constants'
import { toDateInput, toDateTimeInput, todayInput } from '../utils/dates'

const empty = {
  companyName: '', position: '', jobDescription: '', applicationDate: todayInput(),
  status: 'Applied', location: '', jobType: 'Full-time', interviewDate: '', notes: '',
}

const fromApplication = (a) => ({
  companyName: a.companyName, position: a.position, jobDescription: a.jobDescription || '',
  applicationDate: toDateInput(a.applicationDate), status: a.status, location: a.location,
  jobType: a.jobType, interviewDate: toDateTimeInput(a.interviewDate), notes: a.notes || '',
})

// Client-side checks mirror the server rules for instant feedback; the server remains the source of truth.
function validate(v) {
  const e = {}
  if (v.companyName.trim().length < 2) e.companyName = 'Company name is required (min 2 characters)'
  if (v.position.trim().length < 2) e.position = 'Job position is required (min 2 characters)'
  if (!v.location.trim()) e.location = 'Location is required'
  if (!v.applicationDate) e.applicationDate = 'Application date is required'
  else if (v.applicationDate > todayInput()) e.applicationDate = 'Application date cannot be in the future'
  if (v.status === 'Interview Scheduled' && !v.interviewDate) e.interviewDate = 'Interview date is required when status is Interview Scheduled'
  if (v.interviewDate && v.applicationDate && v.interviewDate.slice(0, 10) < v.applicationDate) {
    e.interviewDate = 'Interview date cannot be before the application date'
  }
  if (v.jobDescription.length > 2000) e.jobDescription = 'Job description cannot exceed 2000 characters'
  if (v.notes.length > 1000) e.notes = 'Notes cannot exceed 1000 characters'
  return e
}

const inputCls = (err) => `input ${err ? 'input-error' : ''}`

/** The label wraps only its own text and control, so the accessible name stays clean; hints/errors sit below. */
function Field({ label, error, hint, required, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}{required && <span className="text-rose-500"> *</span>}
        </span>
        {children}
      </label>
      {error
        ? <p className="mt-1.5 text-xs text-rose-600" role="alert">{error}</p>
        : hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

function Section({ title, description, children }) {
  return (
    <fieldset className="grid gap-x-8 gap-y-5 border-b border-slate-100 p-5 last:border-0 sm:p-6 lg:grid-cols-3">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2">{children}</div>
    </fieldset>
  )
}

/** Shared by Add and Edit. `serverErrors` are field errors returned by the API after submit. */
export default function ApplicationForm({ initial, onSubmit, submitting, serverErrors = {}, submitLabel }) {
  const [values, setValues] = useState(initial ? fromApplication(initial) : empty)
  const [clientErrors, setClientErrors] = useState({})
  const errors = { ...serverErrors, ...clientErrors }

  const set = (name) => (e) => {
    setValues((v) => ({ ...v, [name]: e.target.value }))
    setClientErrors((c) => ({ ...c, [name]: undefined }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validate(values)
    setClientErrors(found)
    if (Object.keys(found).length) return
    onSubmit({
      ...values,
      companyName: values.companyName.trim(),
      position: values.position.trim(),
      location: values.location.trim(),
      // datetime-local has no time zone; convert to an absolute instant. Empty clears the interview.
      interviewDate: values.interviewDate ? new Date(values.interviewDate).toISOString() : null,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      <Section title="Role" description="Who you applied to and for what.">
        <Field label="Company name" required error={errors.companyName}>
          <input className={inputCls(errors.companyName)} value={values.companyName} onChange={set('companyName')} maxLength={100} placeholder="e.g. Northwind Labs" />
        </Field>
        <Field label="Job position" required error={errors.position}>
          <input className={inputCls(errors.position)} value={values.position} onChange={set('position')} maxLength={100} placeholder="e.g. Software Developer Intern" />
        </Field>
        <Field label="Location" required error={errors.location}>
          <input className={inputCls(errors.location)} value={values.location} onChange={set('location')} maxLength={100} placeholder="e.g. Remote, Bengaluru" />
        </Field>
        <Field label="Job type" required error={errors.jobType}>
          <select className={inputCls(errors.jobType)} value={values.jobType} onChange={set('jobType')}>
            {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </Section>

      <Section title="Progress" description="Where the application stands and any interview.">
        <Field label="Application date" required error={errors.applicationDate}>
          <input type="date" max={todayInput()} className={inputCls(errors.applicationDate)} value={values.applicationDate} onChange={set('applicationDate')} />
        </Field>
        <Field label="Status" error={errors.status}>
          <select className={inputCls(errors.status)} value={values.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Interview date & time" required={values.status === 'Interview Scheduled'} error={errors.interviewDate}
          hint="Required when the status is Interview Scheduled." className="sm:col-span-2">
          <input type="datetime-local" className={inputCls(errors.interviewDate)} value={values.interviewDate} onChange={set('interviewDate')} />
        </Field>
      </Section>

      <Section title="Details" description="Context you will want to remember later.">
        <Field label="Job description" error={errors.jobDescription} hint={`${values.jobDescription.length}/2000`} className="sm:col-span-2">
          <textarea rows={4} className={inputCls(errors.jobDescription)} value={values.jobDescription} onChange={set('jobDescription')} maxLength={2000} placeholder="Paste the role description or key requirements" />
        </Field>
        <Field label="Notes" error={errors.notes} hint={`${values.notes.length}/1000`} className="sm:col-span-2">
          <textarea rows={3} className={inputCls(errors.notes)} value={values.notes} onChange={set('notes')} maxLength={1000} placeholder="Contacts, follow-up reminders, referral…" />
        </Field>
      </Section>

      <div className="flex flex-col-reverse gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <Link to="/applications" className="btn btn-secondary">Cancel</Link>
        <button type="submit" disabled={submitting} className="btn btn-primary">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}{submitLabel}
        </button>
      </div>
    </form>
  )
}
