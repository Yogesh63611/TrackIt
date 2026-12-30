import { STATUSES, STATUS_STYLES } from '../utils/constants'

/** Horizontal bar chart of applications per status (plain markup, labelled for screen readers). */
export default function StatusChart({ byStatus, total }) {
  return (
    <ul className="space-y-4" aria-label="Applications by status">
      {STATUSES.map((s) => {
        const count = byStatus[s] || 0
        const pct = total ? Math.round((count / total) * 100) : 0
        return (
          <li key={s}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[s].dot}`} />{s}
              </span>
              <span className="tabular-nums text-slate-500"><span className="font-semibold text-slate-900">{count}</span> · {pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${s}: ${count} of ${total}`}>
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: STATUS_STYLES[s].hex }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
