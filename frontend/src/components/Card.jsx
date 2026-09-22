export function Card({ children, className = "" }) {
  return <section className={`panel rounded-xl ${className}`}>{children}</section>
}

export function CardHeader({ eyebrow, title, action, description }) {
  return <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
    <div>
      {eyebrow && <p className="mb-1 font-mono text-[10px] uppercase tracking-[.16em] text-accent">{eyebrow}</p>}
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 text-xs text-muted">{description}</p>}
    </div>
    {action}
  </div>
}
