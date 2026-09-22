import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { Card } from "./Card"

export default function StatTile({ label, value, suffix = "", detail, tone = "default", trend }) {
  const toneClass = tone === "critical" ? "border-danger/30 shadow-critical" : tone === "accent" ? "border-accent/25 shadow-glow" : ""
  return <Card className={`relative overflow-hidden p-5 ${toneClass}`}>
    {tone === "critical" && <div className="absolute inset-x-0 top-0 h-px bg-danger/70 animate-pulse-risk" />}
    <p className="font-mono text-[10px] uppercase tracking-[.14em] text-muted">{label}</p>
    <div className="mt-3 flex items-end justify-between gap-3">
      <p className="metric-number text-3xl font-semibold leading-none sm:text-[2.15rem]">{value}<span className="ml-1 text-base tracking-normal text-muted">{suffix}</span></p>
      {trend !== undefined && <span className={`flex items-center gap-0.5 font-mono text-[10px] ${trend >= 0 ? "text-danger" : "text-success"}`}>{trend >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(trend)}%</span>}
    </div>
    <p className="mt-3 text-xs text-muted">{detail}</p>
  </Card>
}
