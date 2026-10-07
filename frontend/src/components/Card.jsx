import { motion } from "framer-motion"

export function Card({ children, className = "", hover = true, id, cursorLabel = "INSPECT", ...props }) {
  return (
    <motion.section
      id={id}
      data-cursor={cursorLabel}
      whileHover={hover ? { y: -4, boxShadow: "0 16px 36px rgba(61, 31, 11, 0.14)" } : undefined}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl border border-[#E4D5B7] bg-[#F2E6C9] text-[#1A1A1A] shadow-sm transition-all group ${className}`}
      {...props}
    >
      {children}
    </motion.section>
  )
}

export function CardHeader({ eyebrow, title, action, description }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#E4D5B7]/80 px-6 py-4.5">
      <div>
        {eyebrow && <p className="mb-1 editorial-header text-[#A85B18]">{eyebrow}</p>}
        <h2 className="text-sm font-semibold tracking-tight text-[#1A1A1A]">{title}</h2>
        {description && <p className="mt-1 text-xs text-[#66574D]">{description}</p>}
      </div>
      {action}
    </div>
  )
}
