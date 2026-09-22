import { Activity, Bot, ChartNoAxesCombined, ChevronLeft, Crosshair, Gauge, KeyRound, LogOut, Settings, Shield, Siren, Waves } from "lucide-react"

const navigation = [
  ["overview", "Overview", Gauge], ["traffic", "Live traffic", Activity], ["simulator", "Attack simulator", Crosshair],
  ["threats", "Threat analysis", ChartNoAxesCombined], ["analyst", "AI analyst", Bot], ["apis", "API management", KeyRound], ["settings", "Settings", Settings]
]

export default function AppShell({ active, onNavigate, connected, user, onLogout, children }) {
  return <div className="app-grid min-h-screen bg-canvas text-ink">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line/80 bg-[#0c0f15]/95 p-4 backdrop-blur-xl lg:flex lg:flex-col">
      <div className="flex items-center gap-3 px-2 pb-7 pt-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg border border-accent/35 bg-accent/10 text-accent"><Shield size={17} /></div>
        <div><p className="font-semibold tracking-tight">SentinelAPI</p><p className="font-mono text-[9px] uppercase tracking-[.18em] text-muted">Security gateway</p></div>
      </div>
      <nav className="space-y-1">
        {navigation.map(([id, label, Icon]) => <button key={id} onClick={() => onNavigate(id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${active === id ? "bg-accent/10 text-ink shadow-[inset_2px_0_0_#5ea0ff]" : "text-muted hover:bg-white/[.035] hover:text-ink"}`}><Icon size={16} strokeWidth={1.8} />{label}</button>)}
      </nav>
      <div className="mt-auto border-t border-line/70 pt-4">
        <div className="flex items-center gap-2 px-3 py-2"><span className={`h-2 w-2 rounded-full ${connected ? "bg-success shadow-[0_0_10px_#56d98e]" : "bg-muted"}`} /><span className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">{connected ? "Stream connected" : "Reconnecting"}</span></div>
        <div className="mt-2 flex items-center justify-between rounded-lg bg-white/[.025] px-3 py-2"><span className="max-w-[140px] truncate text-xs text-muted">{user?.email}</span><button onClick={onLogout} className="text-muted hover:text-ink" title="Log out"><LogOut size={15} /></button></div>
      </div>
    </aside>
    <main className="min-h-screen lg:pl-64"><header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line/70 bg-canvas/80 px-5 backdrop-blur-xl lg:px-8"><div className="flex items-center gap-2 lg:hidden"><Shield className="text-accent" size={19}/><span className="font-semibold">SentinelAPI</span></div><div className="hidden items-center gap-2 text-xs text-muted lg:flex"><Waves size={14} className="text-cyan"/><span>Edge telemetry</span><span className="text-line">/</span><span className="font-mono text-[10px] text-ink">us-east-demo-01</span></div><div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5"><span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-success animate-pulse" : "bg-warning"}`} /><span className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">{connected ? "Live" : "Offline"}</span></div></header><div className="mx-auto max-w-[1680px] p-5 sm:p-7 lg:p-8">{children}</div></main>
  </div>
}
