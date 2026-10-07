import { motion } from "framer-motion"

const styles = {
  ALLOW: "border-[#A5D6A7] bg-[#E8F5E9] text-[#1B5E20]",
  RATE_LIMIT: "border-[#D98324] bg-[#D98324] text-[#1A1A1A] font-bold",
  HIGH: "border-[#A85B18] bg-[#A85B18] text-[#FFFFFF] font-bold",
  CRITICAL: "border-[#C23B22] bg-[#C23B22] text-[#FFFFFF] font-bold shadow-[0_0_12px_rgba(194,59,34,0.3)]",
  BLOCK: "border-[#C23B22] bg-[#C23B22] text-[#FFFFFF] font-bold",
  THROTTLE_CHALLENGE: "border-[#D98324] bg-[#D98324] text-[#1A1A1A] font-bold",
  active: "border-[#A5D6A7] bg-[#E8F5E9] text-[#1B5E20]",
  revoked: "border-[#3D1F0B] bg-[#3D1F0B] text-[#FFFFFF]",
  open: "border-[#C23B22] bg-[#FFEBEE] text-[#C23B22] font-bold",
  acknowledged: "border-[#D98324] bg-[#FFF8E1] text-[#B76E00] font-bold",
  resolved: "border-[#A5D6A7] bg-[#E8F5E9] text-[#1B5E20]",
}

export default function Badge({ value, compact = false }) {
  const label = String(value || "ALLOW").replaceAll("_", " ")
  const badgeStyle = styles[value] || "border-[#E4D5B7] bg-[#F5ECD7] text-[#1A1A1A]"

  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={`inline-flex items-center rounded-full border ${
        compact ? "px-2" : "px-2.5"
      } py-1 font-mono text-[10px] font-semibold uppercase tracking-[.08em] transition-all duration-300 ${badgeStyle}`}
    >
      {label}
    </motion.span>
  )
}
