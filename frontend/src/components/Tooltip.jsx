import { useState, useRef, useEffect } from "react"
import { HelpCircle } from "lucide-react"

/**
 * Tooltip — shows a plain-English explanation on hover/focus/tap.
 * Usage: <Tooltip text="Explanation"><span>Label</span></Tooltip>
 */
export default function Tooltip({ children, text, position = "top" }) {
  const [visible, setVisible] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!visible) return
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setVisible(false)
    }
    document.addEventListener("pointerdown", handler)
    return () => document.removeEventListener("pointerdown", handler)
  }, [visible])

  const arrowUp = (
    <span className="absolute left-1/2 -translate-x-1/2 top-full h-0 w-0 border-l-[5px] border-r-[5px] border-t-[5px] border-l-transparent border-r-transparent border-t-[#3D1F0B]" />
  )
  const arrowDown = (
    <span className="absolute left-1/2 -translate-x-1/2 bottom-full h-0 w-0 border-l-[5px] border-r-[5px] border-b-[5px] border-l-transparent border-r-transparent border-b-[#3D1F0B]" />
  )

  const posClasses = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2.5",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2.5",
    left: "right-full top-1/2 -translate-y-1/2 mr-2.5",
    right: "left-full top-1/2 -translate-y-1/2 ml-2.5",
  }[position] ?? "bottom-full left-1/2 -translate-x-1/2 mb-2.5"

  return (
    <span
      ref={ref}
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      onClick={() => setVisible((v) => !v)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-[9999] w-56 rounded-xl border border-[#522D16] bg-[#3D1F0B] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#F2E6C9] shadow-2xl ${posClasses}`}
          style={{ whiteSpace: "normal" }}
        >
          {text}
          {position === "top" && arrowUp}
          {position === "bottom" && arrowDown}
        </span>
      )}
    </span>
  )
}

/**
 * InfoTip — standalone (?) icon with tooltip.
 * Drop next to any technical label: <InfoTip text="..." />
 */
export function InfoTip({ text, position = "top" }) {
  return (
    <Tooltip text={text} position={position}>
      <button
        type="button"
        aria-label="More information"
        className="ml-1 inline-flex items-center text-[#A85B18]/50 hover:text-[#A85B18] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85B18] rounded-full transition-colors duration-200"
        tabIndex={0}
      >
        <HelpCircle size={13} strokeWidth={2} />
      </button>
    </Tooltip>
  )
}

/**
 * Central glossary — one source of truth for all tooltip text.
 * Import anywhere: import { TIPS } from "../components/Tooltip"
 */
export const TIPS = {
  risk_score:
    "A 0–100 number showing how suspicious a request looks. 0 = completely normal, 100 = highly suspicious. SentinelAPI calculates this automatically.",
  risk_score_short: "0–100 suspicion score. Higher means more suspicious.",
  rate_limit:
    "This client is sending requests too fast. SentinelAPI is automatically slowing them down — they can keep going, just at a safer pace.",
  allow:
    "This request looked normal and was let through with no restrictions.",
  high:
    "This request showed suspicious patterns and was flagged. SentinelAPI may have restricted it to protect your API.",
  critical:
    "This request looked very dangerous. SentinelAPI blocked it immediately before it could reach your system.",
  block:
    "Completely blocked — this request was not allowed to reach your API at all.",
  decision_distribution:
    "A pie-chart summary of what happened to all recent requests: allowed, slowed down, flagged, or blocked — all at a glance.",
  burst:
    "An unusual spike of requests from one source in a very short time — like someone hammering a door. SentinelAPI detects and slows this down automatically.",
  endpoint:
    "The specific address or feature of your API being accessed — like '/api/login'. Think of it as a particular door into your system.",
  api_key:
    "A secret password that lets an application connect to your API. Each client gets their own unique key so you can track and control them separately.",
  incident:
    "A recorded security event worth investigating — for example, repeated suspicious requests from the same source.",
  token_bucket:
    "Each client gets a 'bucket' of request tokens that refill over time. When the bucket runs out, requests are slowed until it refills. This prevents overload.",
  honeypot:
    "A hidden trap endpoint that real users would never access. If anything hits it, it's a strong sign they're probing your API for weaknesses.",
  isolation_forest:
    "A machine-learning model that learns what normal traffic looks like, then flags anything unusual. It gets smarter as it sees more data.",
  client:
    "An application or service connecting to your API. Each one is tracked separately with its own key, so you know exactly who is doing what.",
  status_code:
    "A 3-digit number your server sends back. 200 = success, 4xx = the request had a problem, 5xx = your server had a problem.",
  avg_risk:
    "The average suspicion score across all requests from this client. A high average means this client consistently shows suspicious behaviour.",
}
