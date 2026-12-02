import { useEffect, useState } from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { animate } from "framer-motion"
import { Card } from "./Card"
import { InfoTip } from "./Tooltip"

export default function StatTile({ label, value, suffix = "", detail, tone = "default", trend, tip }) {
  const numericVal = typeof value === "number" ? value : parseFloat(value)
  const isNumber = !isNaN(numericVal)
  const [displayVal, setDisplayVal] = useState(isNumber ? numericVal : value)

  useEffect(() => {
    if (!isNumber) {
      setDisplayVal(value)
      return
    }
    const controls = animate(displayVal, numericVal, {
      duration: 1.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayVal(Number.isInteger(numericVal) ? Math.round(latest) : parseFloat(latest.toFixed(2)))
      }
    })
    return () => controls.stop()
  }, [value])

  return (
    <Card cursorLabel="STAT" className="relative overflow-hidden p-6 transition-all duration-500">
      {tone === "critical" && <div className="absolute inset-x-0 top-0 h-1.5 bg-[#C23B22]" />}

      {/* Huge stat number */}
      <div className="flex items-baseline justify-between gap-3">
        <span className="metric-number font-bold text-[#1A1A1A] tracking-tight">
          {isNumber ? displayVal : value}
          {suffix && <span className="ml-1 text-2xl font-normal text-[#66574D]">{suffix}</span>}
        </span>
        {trend !== undefined && (
          <span className={`flex items-center gap-0.5 font-mono text-xs font-semibold ${trend >= 0 ? "text-[#C23B22]" : "text-[#2E7D32]"}`}>
            {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>

      {/* Label row with optional InfoTip */}
      <div className="mt-3">
        <p className="flex items-center font-mono text-xs font-semibold uppercase tracking-wider text-[#A85B18]">
          {label}
          {tip && <InfoTip text={tip} position="top" />}
        </p>
        <p className="mt-1 text-xs text-[#66574D]">{detail}</p>
      </div>
    </Card>
  )
}
