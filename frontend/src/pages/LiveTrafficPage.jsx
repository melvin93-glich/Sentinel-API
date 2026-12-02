import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Filter, Search } from "lucide-react"
import { motion } from "framer-motion"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import { InfoTip, TIPS } from "../components/Tooltip"
import { useApi } from "../hooks/useApi"


export default function LiveTrafficPage({ event }) {
  const [page, setPage] = useState(1)
  const { data, setData, reload, error } = useApi(`/api/requests?page=${page}&limit=20`, { requests: [], pagination: { page: 1, limit: 20, total: 0, pages: 1 } })
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (event?.name === "request_scored" && page === 1) {
      setData((current) => ({
        ...current,
        requests: [event.payload, ...current.requests].slice(0, 20),
        pagination: {
          ...current.pagination,
          total: (current.pagination?.total || 0) + 1
        }
      }))
    }
  }, [event?.receivedAt, page])

  const records = useMemo(
    () => data.requests.filter((record) => `${record.endpoint} ${record.client_name} ${record.decision}`.toLowerCase().includes(query.toLowerCase())),
    [data.requests, query]
  )

  const pagination = data.pagination || { page: 1, limit: 20, total: data.requests.length, pages: 1 }

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2 sm:pt-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-[#A85B18] mb-1">Edge observability</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl text-[#1A1A1A]">Live traffic</h1>
          <p className="mt-2 text-sm text-[#66574D] max-w-xl">A real-time feed of every request hitting your API, with a risk score and what action was taken automatically. New rows appear as traffic arrives.</p>
        </div>
        <button onClick={reload} className="rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-[#1A1A1A] hover:bg-[#E4D5B7]/50 transition-colors">
          Refresh history
        </button>
      </div>

      <Card>
        <CardHeader
          eyebrow="Streaming log"
          title={`${pagination.total} total requests`}
          description="Sensitive request payloads and raw API keys are never stored."
          action={
            <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-1.5">
              <Search size={13} className="text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter traffic"
                className="w-32 bg-transparent text-xs outline-none placeholder:text-muted/70 text-[#1A1A1A]"
              />
            </div>
          }
        />

        {error && <p className="mx-5 mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">{error}</p>}

        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead className="border-y border-[#E4D5B7] bg-[#F2E6C9] font-mono text-xs uppercase tracking-[.12em] text-[#3D1F0B]">
              <tr>
                <th className="px-5 py-3.5 font-bold whitespace-nowrap min-w-[125px]">Timestamp</th>
                <th className="px-4 py-3.5 font-bold whitespace-nowrap">
                  <span className="flex items-center gap-0">Endpoint <InfoTip text={TIPS.endpoint} /></span>
                </th>
                <th className="px-4 py-3.5 font-bold whitespace-nowrap">
                  <span className="flex items-center gap-0">Client <InfoTip text={TIPS.client} /></span>
                </th>
                <th className="px-4 py-3.5 font-bold whitespace-nowrap">
                  <span className="flex items-center gap-0">Status <InfoTip text={TIPS.status_code} /></span>
                </th>
                <th className="px-4 py-3.5 font-bold whitespace-nowrap">
                  <span className="flex items-center gap-0">Risk <InfoTip text={TIPS.risk_score} /></span>
                </th>
                <th className="px-5 py-3.5 text-right font-bold whitespace-nowrap">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/55">
              {records.map((record) => (
                <motion.tr
                  key={record.id || record.request_id}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="transition hover:bg-[#F2E6C9]/40"
                >
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#1A1A1A] whitespace-nowrap min-w-[125px]">
                    {record.timestamp ? new Date(record.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) : "now"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="mr-2 rounded border border-[#E4D5B7] bg-[#F2E6C9] px-2 py-0.5 font-mono text-[10px] font-bold text-[#A85B18]">
                      {record.method}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#1A1A1A]">/api/{record.endpoint}</span>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-[#1A1A1A]">{record.client_name}</td>
                  <td className={`px-4 py-3.5 font-mono text-xs font-bold ${record.status_code >= 400 ? "text-danger" : "text-success"}`}>
                    {record.status_code}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`font-mono text-xs font-bold ${record.risk_score > 60 ? "text-danger" : record.risk_score > 30 ? "text-warning" : "text-[#1A1A1A]"}`}>
                      {String(record.risk_score).padStart(2, "0")}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Badge value={record.risk_level || record.decision} />
                  </td>
                </motion.tr>
              ))}


              {!records.length && (
                <tr>
                  <td colSpan="6" className="px-5 py-16 text-center">
                    <Filter className="mx-auto text-[#A85B18]/40" size={22} />
                    <p className="mt-3 text-sm font-semibold text-[#1A1A1A]">
                      {query ? "No requests match your search" : "No traffic yet"}
                    </p>
                    <p className="mt-1 text-xs text-[#66574D] max-w-xs mx-auto">
                      {query
                        ? "Try a different search term — you can filter by endpoint, client name, or decision."
                        : "This is where every API request will appear in real time, with its risk score and the action SentinelAPI took. Send a test request or use the Attack Simulator to see it in action."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between border-t border-line/70 px-5 py-3.5 text-xs text-muted font-mono">
          <div>
            Page {pagination.page} of {pagination.pages || 1} ({pagination.total} records)
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs hover:text-ink disabled:opacity-40"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <button
              disabled={page >= (pagination.pages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs hover:text-ink disabled:opacity-40"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </Card>
    </div>
  )
}
