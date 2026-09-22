const styles = {
  ALLOW: "border-success/25 bg-success/10 text-success",
  RATE_LIMIT: "border-warning/25 bg-warning/10 text-warning",
  HIGH: "border-danger/25 bg-danger/10 text-danger",
  CRITICAL: "border-danger/40 bg-danger/15 text-danger",
  BLOCK: "border-danger/40 bg-danger/15 text-danger",
  THROTTLE_CHALLENGE: "border-danger/25 bg-danger/10 text-danger",
  active: "border-success/25 bg-success/10 text-success",
  revoked: "border-line bg-white/[.03] text-muted",
  open: "border-danger/25 bg-danger/10 text-danger",
  acknowledged: "border-warning/25 bg-warning/10 text-warning",
  resolved: "border-success/25 bg-success/10 text-success"
}

export default function Badge({ value, compact = false }) {
  const label = String(value || "ALLOW").replaceAll("_", " ")
  return <span className={`inline-flex items-center rounded-full border ${compact ? "px-2" : "px-2.5"} py-1 font-mono text-[10px] font-medium uppercase tracking-[.08em] ${styles[value] || "border-line bg-white/[.03] text-muted"}`}>{label}</span>
}
