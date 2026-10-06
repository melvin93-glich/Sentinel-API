import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Filter, Search } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[.17em] text-accent">Edge observability</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Live traffic</h1>
          <p className="mt-2 text-sm text-muted">Every request, scored, paginated, and streamed in real-time.</p>
        </div>
        <button onClick={reload} className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted hover:text-ink">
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
                className="w-32 bg-transparent text-xs outline-none placeholder:text-muted/70"
              />
            </div>
          }
        />

        {error && <p className="mx-5 mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">{error}</p>}

        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead className="border-y border-line/70 bg-canvas/45 font-mono text-[10px] uppercase tracking-[.12em] text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">Endpoint</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Risk</th>
                <th className="px-5 py-3 text-right font-medium">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/55">
              {records.map((record) => (
                <tr key={record.id || record.request_id} className="transition hover:bg-white/[.025]">
                  <td className="px-5 py-3.5 font-mono text-[11px] text-muted">
                    {record.timestamp ? new Date(record.timestamp).toLocaleTimeString([], { hour12: false }) : "now"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="mr-2 rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[9px] text-accent">
                      {record.method}
                    </span>
                    <span className="font-mono text-xs text-ink">/api/{record.endpoint}</span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">{record.client_name}</td>
                  <td className={`px-4 py-3.5 font-mono text-xs ${record.status_code >= 400 ? "text-danger" : "text-success"}`}>
                    {record.status_code}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`font-mono text-xs ${record.risk_score > 60 ? "text-danger" : record.risk_score > 30 ? "text-warning" : "text-muted"}`}>
                      {String(record.risk_score).padStart(2, "0")}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Badge value={record.risk_level || record.decision} />
                  </td>
                </tr>
              ))}

              {!records.length && (
                <tr>
                  <td colSpan="6" className="px-5 py-16 text-center">
                    <Filter className="mx-auto text-muted" size={18} />
                    <p className="mt-3 text-sm text-muted">No matching request telemetry yet.</p>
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
