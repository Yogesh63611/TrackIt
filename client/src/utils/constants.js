export const STATUSES = ['Applied', 'Interview Scheduled', 'Selected', 'Rejected']
export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract']

// One colour per status, reused by badges, stat cards and charts so meaning stays consistent.
export const STATUS_STYLES = {
  Applied: { badge: 'bg-blue-50 text-blue-700 ring-blue-600/20', dot: 'bg-blue-500', hex: '#3b82f6' },
  'Interview Scheduled': { badge: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500', hex: '#f59e0b' },
  Selected: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500', hex: '#10b981' },
  Rejected: { badge: 'bg-rose-50 text-rose-700 ring-rose-600/20', dot: 'bg-rose-500', hex: '#f43f5e' },
}
