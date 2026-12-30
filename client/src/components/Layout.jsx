import { useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { Briefcase, LayoutDashboard, ListChecks, Menu, Plus, X } from 'lucide-react'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/applications', label: 'Applications', icon: ListChecks, end: true },
  { to: '/applications/new', label: 'Add Application', icon: Plus },
]

function Brand({ onNavigate }) {
  return (
    <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 text-white">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 shadow-sm"><Briefcase className="h-5 w-5" /></span>
      <span className="text-lg font-semibold tracking-tight">TrackIt</span>
    </Link>
  )
}

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      <div className="px-6 py-5"><Brand onNavigate={onNavigate} /></div>
      <p className="px-6 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-indigo-600 text-white shadow-sm' : 'hover:bg-slate-800 hover:text-white'}`}>
            <Icon className="h-5 w-5" />{label}
          </NavLink>
        ))}
      </nav>
      <p className="border-t border-slate-800 px-6 py-4 text-xs text-slate-500">Job Application Tracker</p>
    </div>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block"><SidebarContent /></aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 shadow-xl">
            <SidebarContent onNavigate={() => setOpen(false)} />
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-1.5 hover:bg-slate-100"><Menu className="h-6 w-6" /></button>
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white"><Briefcase className="h-4 w-4" /></span>
          <span className="font-semibold tracking-tight">TrackIt</span>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><Outlet /></main>
      </div>
    </div>
  )
}
