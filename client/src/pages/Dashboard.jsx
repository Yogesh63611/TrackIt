import { Link } from 'react-router-dom'
import { Briefcase, CalendarClock, CheckCircle2, Plus, Send, XCircle } from 'lucide-react'
import { getStats } from '../services/api'
import useFetch from '../hooks/useFetch'
import { ErrorState, EmptyState } from '../components/Feedback'
import { DashboardSkeleton } from '../components/Skeleton'
import PageHeader from '../components/PageHeader'
import Avatar from '../components/Avatar'
import StatusBadge from '../components/StatusBadge'
import StatusChart from '../components/StatusChart'
import { formatDate, formatDateTime, relativeDay } from '../utils/dates'

function StatCard({ label, value, icon: Icon, tone, className = '' }) {
  return (
    <div className={`card p-4 sm:p-5 ${className}`}>
      <span className={`inline-flex rounded-lg p-2 ${tone}`}><Icon className="h-5 w-5" /></span>
      <p data-testid={`stat-${label}`} className="mt-4 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <p className="mt-0.5 text-sm text-slate-500">{label}</p>
    </div>
  )
}

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(getStats)

  if (loading) return <DashboardSkeleton />
  if (error) return <ErrorState error={error} onRetry={reload} />

  const { total, byStatus, recent, upcomingInterviews } = data

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Your job search at a glance."
        action={<Link to="/applications/new" className="btn btn-primary"><Plus className="h-4 w-4" />Add application</Link>} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        <StatCard label="Total applications" value={total} icon={Briefcase} tone="bg-slate-100 text-slate-600" className="col-span-2 sm:col-span-1" />
        <StatCard label="Applied" value={byStatus.Applied} icon={Send} tone="bg-blue-50 text-blue-600" />
        <StatCard label="Interview scheduled" value={byStatus['Interview Scheduled']} icon={CalendarClock} tone="bg-amber-50 text-amber-600" />
        <StatCard label="Selected" value={byStatus.Selected} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
        <StatCard label="Rejected" value={byStatus.Rejected} icon={XCircle} tone="bg-rose-50 text-rose-600" />
      </div>

      {total === 0 ? (
        <div className="card">
          <EmptyState icon={Briefcase} title="No applications yet" message="Add your first application to start tracking your progress."
            action={<Link to="/applications/new" className="btn btn-primary">Add application</Link>} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6">
            <section className="card p-5">
              <h2 className="mb-5 font-semibold">Status breakdown</h2>
              <StatusChart byStatus={byStatus} total={total} />
            </section>

            <section className="card p-5">
              <h2 className="mb-4 font-semibold">Upcoming interviews</h2>
              {upcomingInterviews.length === 0 ? (
                <p className="text-sm text-slate-500">No upcoming interviews.</p>
              ) : (
                <ul className="space-y-3">
                  {upcomingInterviews.map((a) => (
                    <li key={a._id}>
                      <Link to={`/applications/${a._id}/edit`} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-amber-300 hover:bg-amber-50/40">
                        <span className="rounded-lg bg-amber-50 p-2 text-amber-600"><CalendarClock className="h-4 w-4" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-medium">{a.companyName}</span>
                            <span className="shrink-0 text-xs font-medium text-amber-700">{relativeDay(a.interviewDate)}</span>
                          </span>
                          <span className="block truncate text-xs text-slate-500">{a.position}</span>
                          <span className="block text-xs text-slate-500">{formatDateTime(a.interviewDate)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card min-w-0 self-start lg:col-span-2">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="font-semibold">Recent applications</h2>
              <Link to="/applications" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View all</Link>
            </div>
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {recent.map((a) => (
                <li key={a._id}>
                  <Link to={`/applications/${a._id}/edit`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50">
                    <Avatar name={a.companyName} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.position}</p>
                      <p className="truncate text-xs text-slate-500">{a.companyName} · {a.location}</p>
                      <p className="text-xs text-slate-400">{formatDate(a.applicationDate)}</p>
                      <div className="mt-1.5 sm:hidden"><StatusBadge status={a.status} /></div>
                    </div>
                    <div className="hidden sm:block"><StatusBadge status={a.status} /></div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}
