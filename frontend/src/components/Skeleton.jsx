import { motion } from "framer-motion"

export function Skeleton({ className = "" }) {
  return (
    <motion.div
      animate={{ opacity: [0.35, 0.75, 0.35] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
      className={`rounded-lg bg-surface/80 border border-line/40 ${className}`}
    />
  )
}

export function SkeletonCard() {
  return (
    <div className="panel rounded-xl p-5 space-y-4">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  )
}
