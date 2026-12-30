// Application dates are calendar days stored at UTC midnight, so they are shown in UTC to avoid off-by-one days.
export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—'

// Interview dates carry a time and are shown in the viewer's local time zone.
export const formatDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—'

export const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '')

// <input type="datetime-local"> wants local "YYYY-MM-DDTHH:mm".
export const toDateTimeInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export const todayInput = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** "today", "tomorrow", "in 5 days" – counted in local calendar days. */
export const relativeDay = (iso) => {
  const diff = Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86400000)
  if (diff <= 0) return 'today'
  if (diff === 1) return 'tomorrow'
  return `in ${diff} days`
}

export const isFuture = (iso) => Boolean(iso) && new Date(iso) > new Date()
