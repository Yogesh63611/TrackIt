import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownUp, Briefcase, CalendarClock, MapPin, Pencil, Plus, Search, SearchX, Trash2 } from 'lucide-react'
import { deleteApplication, getApplications } from '../services/api'
import useFetch from '../hooks/useFetch'
import useDebounce from '../hooks/useDebounce'
import { useToast } from '../components/Toast'
import { ErrorState, EmptyState } from '../components/Feedback'
import { ListSkeleton } from '../components/Skeleton'
import PageHeader from '../components/PageHeader'
import Avatar from '../components/Avatar'
import StatusBadge from '../components/StatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { STATUSES } from '../utils/constants'
import { formatDate, formatDateTime, isFuture } from '../utils/dates'

function Interview({ iso }) {
  if (!iso) return <span className="text-slate-400">—</span>
  const upcoming = isFuture(iso)
  return (
    <span className={`inline-flex items-center gap-1.5 ${upcoming ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
      <CalendarClock className="h-4 w-4" />{formatDateTime(iso)}
    </span>
  )
}

export default function Applications() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [sort, setSort] = useState('desc')
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const debouncedSearch = useDebounce(search)
  const { data: applications, loading, error, reload } = useFetch(
    () => getApplications({ search: debouncedSearch.trim() || undefined, status: status === 'All' ? undefined : status, sort }),
    [debouncedSearch, status, sort],
  )

  const filtersActive = Boolean(debouncedSearch.trim()) || status !== 'All'

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await deleteApplication(toDelete._id)
      toast(`Deleted application at ${toDelete.companyName}`)
      setToDelete(null)
      reload()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const clearFilters = () => { setSearch(''); setStatus('All') }

  const rowActions = (a) => (
    <div className="flex items-center justify-end gap-1">
      <Link to={`/applications/${a._id}/edit`} aria-label={`Edit ${a.companyName}`} className="icon-btn hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></Link>
      <button onClick={() => setToDelete(a)} aria-label={`Delete ${a.companyName}`} className="icon-btn hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
    </div>
  )

  return (
    <div className="space-y-5">
      <PageHeader title="Applications" subtitle="Search, filter and manage every application."
        action={<Link to="/applications/new" className="btn btn-primary"><Plus className="h-4 w-4" />Add application</Link>} />

      <div className="card flex flex-col gap-3 p-3 sm:p-4 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company, position or location…" aria-label="Search applications"
            className="input pl-9" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="input md:w-48">
          <option value="All">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => setSort((s) => (s === 'desc' ? 'asc' : 'desc'))} className="btn btn-secondary">
          <ArrowDownUp className="h-4 w-4" />{sort === 'desc' ? 'Newest first' : 'Oldest first'}
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <ListSkeleton />
          : error ? <div className="p-6"><ErrorState error={error} onRetry={reload} /></div>
          : applications.length === 0 ? (
            filtersActive ? (
              <EmptyState icon={SearchX} title="No matching applications" message="Nothing matches your search or filter. Try a different term or status."
                action={<button onClick={clearFilters} className="btn btn-secondary">Clear filters</button>} />
            ) : (
              <EmptyState icon={Briefcase} title="No applications yet" message="Add your first application to start tracking."
                action={<Link to="/applications/new" className="btn btn-primary">Add application</Link>} />
            )
          ) : (
            <>
              {/* Desktop table */}
              <table className="hidden w-full text-left text-sm md:table">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Company / Role</th>
                    <th className="px-5 py-3 font-medium">Applied</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Interview</th>
                    <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((a) => (
                    <tr key={a._id} className="transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={a.companyName} />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">{a.companyName}</p>
                            <p className="text-xs text-slate-500">{a.position} · {a.jobType}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><MapPin className="h-3 w-3" />{a.location}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{formatDate(a.applicationDate)}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={a.status} /></td>
                      <td className="whitespace-nowrap px-5 py-3.5"><Interview iso={a.interviewDate} /></td>
                      <td className="px-5 py-3.5">{rowActions(a)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Mobile cards */}
              <ul className="divide-y divide-slate-100 md:hidden">
                {applications.map((a) => (
                  <li key={a._id} className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={a.companyName} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{a.companyName}</p>
                        <p className="text-xs text-slate-500">{a.position} · {a.jobType}</p>
                      </div>
                      {rowActions(a)}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <StatusBadge status={a.status} />
                      <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" />{a.location}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                      <span>Applied {formatDate(a.applicationDate)}</span>
                      {a.interviewDate && <span className="text-xs"><Interview iso={a.interviewDate} /></span>}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
      </div>
      {!loading && !error && applications.length > 0 && (
        <p className="text-xs text-slate-500">{applications.length} application{applications.length === 1 ? '' : 's'}</p>
      )}

      <ConfirmDialog open={Boolean(toDelete)} busy={deleting}
        title="Delete this application?"
        message={toDelete ? `"${toDelete.position}" at ${toDelete.companyName} will be permanently removed. This cannot be undone.` : ''}
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  )
}
