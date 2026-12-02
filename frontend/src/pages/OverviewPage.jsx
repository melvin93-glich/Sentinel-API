import { useEffect } from "react"
import { motion } from "framer-motion"
import { ShieldAlert, Zap } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import StatTile from "../components/StatTile"
import TextReveal from "../components/TextReveal"
import ImageReveal from "../components/ImageReveal"
import RequestRateChart from "../charts/RequestRateChart"
import { InfoTip, TIPS } from "../components/Tooltip"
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
    <div className="space-y-8">
      {/* Hero Headline & Page Load Sequence */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2 sm:pt-4">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="editorial-header"
          >
            01 — SECURITY POSTURE
          </motion.p>
          
          <TextReveal delay={0.1}>
            <h1 className="page-title mt-1 text-[#1A1A1A]">Live Command Center</h1>
          </TextReveal>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 text-sm text-[#66574D] max-w-xl"
          >
            Your security summary — see how many requests came in, how many were blocked, and whether anything needs your attention. All numbers update in real time.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-full border border-[#E4D5B7] bg-[#F2E6C9] px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest text-[#3D1F0B] font-semibold shadow-sm"
        >
          Last 60 minutes
        </motion.div>
      </div>

      {error && <p className="rounded-xl border border-[#D98324] bg-[#FFF8E1] p-4 text-xs font-mono text-[#A85B18]">{error}</p>}

      {/* Huge Stat Tiles */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        id="tour-stat-tiles"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatTile label="Requests / sec" value={stats.requests_per_second.toFixed(2)} detail={`${stats.requests_last_hour.toLocaleString()} requests observed`} tone="accent" tip={TIPS.risk_score_short} />
        <StatTile label="Enforced decisions" value={stats.blocked + stats.limited} detail={`${stats.blocked} blocked · ${stats.limited} limited`} trend={stats.blocked ? 18 : -4} tip="Total requests that were either blocked or rate-limited in the last hour." />
        <StatTile label="Active threats" value={stats.active_threats} detail="Open, high-confidence incidents" tone={stats.active_threats ? "critical" : "default"} tip={TIPS.incident} />
        <StatTile label="Current risk" value={stats.current_risk} detail="Latest edge policy decision" tone={stats.current_risk === "CRITICAL" ? "critical" : "default"} tip={TIPS.high} />
      </motion.div>

      {/* Token Bucket Rate-Limit Capacity Indicators */}
      {budgets.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card id="tour-client-budgets">
            <CardHeader eyebrow="02 — EDGE TOKEN BUCKETS" title="Client Rate-Limit Capacity" description="Live token balance across API clients before rate-limiting triggers." />
            <div className="grid gap-4 p-6 sm:grid-cols-2 xl:grid-cols-3">
              {budgets.map((b) => {
                const barColor = b.percent > 50 ? "bg-[#2E7D32]" : b.percent > 20 ? "bg-[#D98324]" : "bg-[#C23B22]"
                const textColor = b.percent > 50 ? "text-[#1B5E20]" : b.percent > 20 ? "text-[#B76E00]" : "text-[#C23B22]"
                return (
                  <div key={b.client_id} className="rounded-xl border border-[#E4D5B7] bg-[#F5ECD7] p-4">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-semibold text-[#1A1A1A] truncate">{b.client_name}</span>
                      <span className={`flex items-center gap-1 font-bold ${textColor}`}>
                        <Zap size={13} />
                        {b.remaining} / {b.capacity}
                      </span>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E4D5B7]/60">
                      <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${Math.max(0, Math.min(100, b.percent))}%` }} />
                    </div>
                    <div className="mt-2.5 flex justify-between font-mono text-[10px] text-[#66574D]">
                      <span>Refill: {b.refill_rate}/sec</span>
                      <span>{b.percent}% available</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Main Data Visuals Grid */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,.8fr)]">
        <ImageReveal delay={0.15}>
          <Card>
            <CardHeader eyebrow="03 — THROUGHPUT" title="Request Rate" description="Ingress volume and enforced blocks by minute." action={<span className="font-mono text-[10px] text-[#A85B18] font-semibold">LIVE FEED</span>} />
            <div className="p-6">
              {timeline.length ? (
                <RequestRateChart data={timeline} />
              ) : (
                <div className="grid h-[265px] place-items-center text-center">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#A85B18]">WAITING FOR TELEMETRY</p>
                    <p className="mt-2 text-xs text-[#66574D]">Run a simulation or make a demo API request.</p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </ImageReveal>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card id="tour-incidents-table">
            <CardHeader eyebrow="04 — INCIDENT QUEUE" title="Recent Incidents" action={<button className="text-xs font-semibold text-[#A85B18] hover:text-[#3D1F0B]">View all</button>} />
            <div className="divide-y divide-[#E4D5B7]/60">
              {incidents.length ? (
                incidents.map((incident) => (
                  <div key={incident.id} className="group px-6 py-4 hover:bg-[#F5ECD7]/80 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold leading-5 text-[#1A1A1A]">{incident.title}</p>
                      <Badge value={incident.severity} />
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#66574D]">
                      <span>{incident.client_name}</span>
                      <span>{new Date(incident.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-6 py-12 text-center">
                  <ShieldAlert className="mx-auto text-[#A85B18]/60" size={24} />
                  <p className="mt-3 text-xs font-mono text-[#66574D]">No open incidents</p>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-4 md:grid-cols-3"
      >
        {[
          ["Policy engine", "Deterministic risk decisions", "v2026.09"],
          ["Detection model", "Isolation Forest enrichment", "PER-USER ML"],
          ["Agent boundary", "Read-only AI investigation", "ACTIVE"],
        ].map(([title, detail, tag]) => (
          <div key={title} className="flex items-center justify-between rounded-xl border border-[#E4D5B7] bg-[#F2E6C9] px-5 py-4 shadow-sm">
            <div>
              <p className="text-xs font-semibold text-[#1A1A1A]">{title}</p>
              <p className="mt-0.5 text-[11px] text-[#66574D]">{detail}</p>
            </div>
            <span className="font-mono text-[10px] font-bold tracking-widest text-[#3D1F0B]">{tag}</span>
          </div>
        ))}
      </motion.div>
    </div>
  )
}
