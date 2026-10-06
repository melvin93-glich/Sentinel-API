import { useEffect } from "react"
import { ShieldAlert, Zap } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import StatTile from "../components/StatTile"
import RequestRateChart from "../charts/RequestRateChart"
import { useApi } from "../hooks/useApi"

const blank = {
  stats: { requests_last_hour: 0, requests_per_second: 0, blocked: 0, limited: 0, active_threats: 0, current_risk: "ALLOW" },
  timeline: [],
  recent_incidents: [],
  client_budgets: [],
}

export default function OverviewPage({ event }) {
  const { data, reload, error } = useApi("/api/dashboard/overview", blank)

  useEffect(() => {
    if (event?.name === "request_scored" || event?.name === "incident_created") reload()
  }, [event?.receivedAt])

  const { stats, timeline, recent_incidents: incidents, client_budgets: budgets = [] } = data

  return (
    <div className="space-y-7 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[.17em] text-accent">Security posture</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Live command center</h1>
          <p className="mt-2 text-sm text-muted">A real-time view of every decision at your API edge.</p>
        </div>
        <div className="rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-[10px] uppercase tracking-[.12em] text-muted">
          Last 60 minutes
        </div>
      </div>

      {error && <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Requests / sec" value={stats.requests_per_second.toFixed(2)} detail={`${stats.requests_last_hour.toLocaleString()} requests observed`} tone="accent" />
        <StatTile label="Enforced decisions" value={stats.blocked + stats.limited} detail={`${stats.blocked} blocked · ${stats.limited} limited`} trend={stats.blocked ? 18 : -4} />
        <StatTile label="Active threats" value={stats.active_threats} detail="Open, high-confidence incidents" tone={stats.active_threats ? "critical" : "default"} />
        <StatTile label="Current risk" value={stats.current_risk} detail="Latest edge policy decision" tone={stats.current_risk === "CRITICAL" ? "critical" : "default"} />
      </div>

      {/* Token Bucket Rate-Limit Capacity Indicators */}
      {budgets.length > 0 && (
        <Card>
          <CardHeader eyebrow="Edge Token Buckets" title="Client Rate-Limit Capacity" description="Live token balance across API clients before rate-limiting triggers." />
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {budgets.map((b) => {
              const tone = b.percent > 50 ? "bg-success text-success" : b.percent > 20 ? "bg-warning text-warning" : "bg-danger text-danger"
              return (
                <div key={b.client_id} className="rounded-xl border border-line bg-canvas/60 p-4">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-semibold text-ink truncate">{b.client_name}</span>
                    <span className={`flex items-center gap-1 font-bold ${tone.split(" ")[1]}`}>
                      <Zap size={12} />
                      {b.remaining} / {b.capacity}
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface border border-line/40">
                    <div className={`h-full rounded-full transition-all duration-500 ${tone.split(" ")[0]}`} style={{ width: `${Math.max(0, Math.min(100, b.percent))}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-muted">
                    <span>Refill: {b.refill_rate}/sec</span>
                    <span>{b.percent}% available</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(330px,.8fr)]">
        <Card>
          <CardHeader eyebrow="Throughput" title="Request rate" description="Ingress volume and enforced blocks by minute." action={<span className="font-mono text-[10px] text-muted">LIVE FEED</span>} />
          <div className="p-5">
            {timeline.length ? (
              <RequestRateChart data={timeline} />
            ) : (
              <div className="grid h-[265px] place-items-center text-center">
                <div>
                  <p className="font-mono text-xs text-muted">WAITING FOR TELEMETRY</p>
                  <p className="mt-2 text-xs text-muted/70">Run a simulation or make a demo API request.</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Incident queue" title="Recent incidents" action={<button className="text-xs text-accent hover:text-ink">View all</button>} />
          <div className="divide-y divide-line/70">
            {incidents.length ? (
              incidents.map((incident) => (
                <div key={incident.id} className="group px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium leading-5 text-ink">{incident.title}</p>
                    <Badge value={incident.severity} />
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-muted">
                    <span>{incident.client_name}</span>
                    <span>{new Date(incident.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-5 py-10 text-center">
                <ShieldAlert className="mx-auto text-muted" size={20} />
                <p className="mt-3 text-sm text-muted">No open incidents</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Policy engine", "Deterministic risk decisions", "v2026.09"],
          ["Detection model", "Isolation Forest enrichment", "PER-USER ML"],
          ["Agent boundary", "Read-only AI investigation", "ACTIVE"],
        ].map(([title, detail, tag]) => (
          <div key={title} className="flex items-center justify-between rounded-xl border border-line/80 bg-surface/60 px-4 py-3">
            <div>
              <p className="text-xs font-medium">{title}</p>
              <p className="mt-1 text-[11px] text-muted">{detail}</p>
            </div>
            <span className="font-mono text-[9px] tracking-[.1em] text-accent">{tag}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
