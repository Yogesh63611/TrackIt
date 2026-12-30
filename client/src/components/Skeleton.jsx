const Bar = ({ className = '' }) => <div className={`animate-pulse rounded bg-slate-200 ${className}`} />

/** Placeholder shapes shown while data loads, so the layout does not jump when it arrives. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading dashboard…</span>
      <Bar className="h-8 w-48" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`card space-y-4 p-5 ${i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}>
            <Bar className="h-9 w-9" /><Bar className="h-7 w-14" /><Bar className="h-4 w-24" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card space-y-4 p-5"><Bar className="h-5 w-32" /><Bar className="h-3 w-full" /><Bar className="h-3 w-full" /><Bar className="h-3 w-full" /></div>
        <div className="card space-y-4 p-5 lg:col-span-2"><Bar className="h-5 w-40" /><Bar className="h-10 w-full" /><Bar className="h-10 w-full" /><Bar className="h-10 w-full" /></div>
      </div>
    </div>
  )
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-slate-100" role="status">
      <span className="sr-only">Loading applications…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-5">
          <Bar className="h-10 w-10 shrink-0" />
          <div className="flex-1 space-y-2"><Bar className="h-4 w-1/3" /><Bar className="h-3 w-1/2" /></div>
          <Bar className="hidden h-6 w-28 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}
