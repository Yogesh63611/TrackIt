import { AlertTriangle, Inbox, Loader2, WifiOff } from 'lucide-react'

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  const offline = error?.status === 0
  const Icon = offline ? WifiOff : AlertTriangle
  const title = offline ? 'Connection problem' : error?.status === 503 ? 'Service unavailable' : 'Something went wrong'
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-6 py-10 text-center" role="alert">
      <span className="rounded-full bg-rose-100 p-3"><Icon className="h-6 w-6 text-rose-600" /></span>
      <h3 className="font-semibold text-rose-900">{title}</h3>
      <p className="text-sm text-rose-800">{error?.message || 'Unexpected error'}</p>
      {onRetry && <button onClick={onRetry} className="btn btn-danger mt-1">Try again</button>}
    </div>
  )
}

/** `icon` lets each context (nothing yet / no search results) use a fitting symbol. */
export function EmptyState({ title, message, action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div className="rounded-full bg-indigo-50 p-4"><Icon className="h-8 w-8 text-indigo-500" /></div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {message && <p className="max-w-sm text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
