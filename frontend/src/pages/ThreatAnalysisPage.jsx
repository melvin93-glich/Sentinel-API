import { useEffect, useMemo, useState } from "react"
import { Background, Controls, ReactFlow } from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { Bot, Cpu, Sparkles, X, ShieldCheck } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import { InfoTip, TIPS } from "../components/Tooltip"
import { useApi } from "../hooks/useApi"
import api from "../services/api"

const colors = ["#56d98e", "#ffbd59", "#ff8a5b", "#ff5b6e"]

export default function ThreatAnalysisPage({ event }) {
  const { data, reload } = useApi("/api/threat-analysis", { distribution: [], attack_types: [], suspicious_clients: [], honeypots: [], graph_events: [] })
  const { data: incidentData } = useApi("/api/incidents?limit=6", { incidents: [] })
  
  const [selectedIncident, setSelectedIncident] = useState(null)
  const [investigation, setInvestigation] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (event?.name === "incident_created" || event?.name === "honeypot_triggered") reload()
  }, [event?.receivedAt])

  const graph = useMemo(() => {
    const clientIds = [...new Map(data.graph_events.map((item) => [item.client_id, item])).values()].slice(0, 4)
    const endpoints = [...new Set(data.graph_events.map((item) => item.endpoint))].slice(0, 5)
    const nodes = clientIds
      .map((item, index) => ({
        id: `c-${item.client_id}`,
        position: { x: 30, y: index * 92 + 30 },
        data: { label: item.client_name },
        style: { background: "#151924", color: "#eef3ff", border: "1px solid #ff5b6e", borderRadius: 8, fontSize: 11, padding: 9 },
      }))
      .concat(
        endpoints.map((endpoint, index) => ({
          id: `e-${endpoint}`,
          position: { x: 310, y: index * 72 + 35 },
          data: { label: `/api/${endpoint}` },
          style: {
            background: endpoint === "honeypot" ? "#381a24" : "#10131a",
            color: "#eef3ff",
            border: "1px solid #303849",
            borderRadius: 8,
            fontSize: 11,
            padding: 9,
          },
        }))
      )
    const edges = data.graph_events.slice(0, 14).map((item, index) => ({
      id: `edge-${index}`,
      source: `c-${item.client_id}`,
      target: `e-${item.endpoint}`,
      animated: item.risk_level === "CRITICAL",
      style: { stroke: item.risk_level === "CRITICAL" ? "#ff5b6e" : "#5ea0ff" },
    }))
    return { nodes, edges }
  }, [data.graph_events])

  const handleInvestigate = async (incident) => {
    setSelectedIncident(incident)
    setLoading(true)
    setInvestigation(null)
    try {
      const res = await api.post(`/api/incidents/${incident.id}/investigate`)
      setInvestigation(res.data.investigation)
    } catch (err) {
      setInvestigation({
        model: "gemini-3.6-flash",
        report: `### Error\nFailed to complete investigation: ${err.message}`,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 animate-rise">
      <div className="pt-2 sm:pt-4">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-[#A85B18] mb-1">Detection intelligence</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl text-[#1A1A1A]">Threat analysis</h1>
        <p className="mt-2 text-sm text-[#66574D] max-w-xl">A breakdown of suspicious activity patterns, so you can see what kinds of threats are being detected — and investigate any incident with AI assistance.</p>
      </div>

      {/* Investigation Modal / Panel */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-rise overflow-y-auto">
          <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="font-semibold text-ink text-base">{selectedIncident.title}</h3>
                  <p className="font-mono text-xs text-muted">{selectedIncident.client_name} · Risk Score: {selectedIncident.risk_score}</p>
                </div>
              </div>
              <button onClick={() => setSelectedIncident(null)} className="rounded-lg p-1 text-muted hover:bg-canvas hover:text-ink">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {loading ? (
                <div className="py-20 text-center space-y-3">
                  <Sparkles className="mx-auto text-accent animate-spin" size={28} />
                  <p className="font-mono text-xs text-muted">Generating Gemini security analysis report...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border border-accent/20 bg-accent/[.05] p-3 text-xs font-mono">
                    <div className="flex items-center gap-2 text-accent">
                      <Cpu size={14} />
                      <span>Model: {investigation?.model || "gemini-2.5-flash"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-success">
                      <ShieldCheck size={14} />
                      <span>Read-only Boundary Enforced</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-canvas/60 p-5 font-sans text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {investigation?.report || "No investigation output available."}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-line/70 pt-4 flex justify-end">
              <button onClick={() => setSelectedIncident(null)} className="rounded-lg border border-line bg-canvas px-4 py-2 font-mono text-xs text-muted hover:text-ink">
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incident Investigation Queue Bar */}
      {incidentData.incidents.length > 0 && (
        <Card>
          <CardHeader eyebrow="Incident Investigation Queue" title="Trigger Gemini AI Incident Analysis" description="Select an active incident below to run an AI read-only security investigation report." />
          <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {incidentData.incidents.map((incident) => (
              <div key={incident.id} className="flex flex-col justify-between rounded-xl border border-line bg-canvas/60 p-4 transition hover:border-accent/40">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-ink">{incident.title}</p>
                    <Badge value={incident.severity} />
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-muted">{incident.client_name} · Score {incident.risk_score}</p>
                </div>
                <button
                  onClick={() => handleInvestigate(incident)}
                  className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 py-1.5 font-mono text-xs text-accent hover:bg-accent/20"
                >
                  <Sparkles size={13} /> Run AI Investigation
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            eyebrow="Risk profile"
            title="Decision distribution"
            description={<span className="flex items-center gap-1">What happened to your recent requests<InfoTip text={TIPS.decision_distribution} position="bottom" /></span>}
          />
          <div className="flex h-[250px] items-center p-4">
            <ResponsiveContainer width="52%" height="100%">
              <PieChart>
                <Pie data={data.distribution} dataKey="count" nameKey="level" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {data.distribution.map((entry, index) => (
                    <Cell key={entry.level} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {data.distribution.map((item, index) => (
                <div key={item.level} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: colors[index % colors.length] }} />
                  <span className="min-w-24 font-medium text-[#1A1A1A]">{item.level}</span>
                  <span className="font-mono font-bold text-[#1A1A1A] text-sm">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="Attack taxonomy" title="Observed signals" />
          <div className="space-y-1 p-5">
            {data.attack_types.map((item, index) => (
              <div key={item.type} className="flex items-center gap-3 py-2">
                <span className="w-32 truncate font-mono text-xs font-semibold text-[#1A1A1A]">{item.type.replaceAll("_", " ")}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E4D5B7]/40">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, item.count * 10)}%`, opacity: 1 }} />
                </div>
                <span className="w-8 text-right font-mono text-xs font-bold text-[#1A1A1A]">{item.count}</span>
              </div>
            ))}
            {!data.attack_types.length && (
              <div className="py-16 text-center">
                <p className="text-sm font-semibold text-[#1A1A1A]">No attack signals yet</p>
                <p className="mt-1 text-xs text-[#66574D] max-w-xs mx-auto">This chart will fill in as SentinelAPI detects suspicious patterns like burst traffic, failed logins, or honeypot access.</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
        <Card>
          <CardHeader eyebrow="Correlation map" title="Flagged request relationships" description="Client → endpoint connections for high-risk events." />
          <div className="h-[360px] bg-canvas/30">
            <ReactFlow nodes={graph.nodes} edges={graph.edges} fitView proOptions={{ hideAttribution: true }}>
              <Background color="#252b39" gap={18} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        </Card>

        <Card>
          <CardHeader
            eyebrow="Suspicious clients"
            title="Highest average risk"
            description={<span className="flex items-center gap-1">Clients with the highest average risk scores<InfoTip text={TIPS.avg_risk} position="bottom" /></span>}
          />
          <div className="divide-y divide-line/70">
            {data.suspicious_clients.map((client) => (
              <div key={client.client_id} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-sm font-medium">{client.client_name}</p>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    {client.requests} requests · {client.blocked} blocked
                  </p>
                </div>
                <span className={`font-mono text-sm ${client.avg_risk > 60 ? "text-danger" : "text-warning"}`}>{client.avg_risk}</span>
              </div>
            ))}
            {!data.suspicious_clients.length && (
              <div className="px-5 py-16 text-center">
                <p className="text-sm font-semibold text-[#1A1A1A]">No suspicious clients yet</p>
                <p className="mt-1 text-xs text-[#66574D]">Clients with consistently high risk scores will appear here once traffic is detected.</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader eyebrow="Honeypot timeline" title="Decoy endpoint activity" />
        <div className="divide-y divide-line/70">
          {data.honeypots.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-5 py-3.5">
              <div>
                <span className="font-mono text-xs text-danger">{item.endpoint}</span>
                <p className="mt-1 text-[11px] text-muted">Client {item.client_id}</p>
              </div>
              <span className="font-mono text-[10px] text-muted">{new Date(item.timestamp).toLocaleString()}</span>
            </div>
          ))}
          {!data.honeypots.length && (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-semibold text-[#1A1A1A]">No honeypot activity — that&apos;s good</p>
              <p className="mt-1 text-xs text-[#66574D] max-w-xs mx-auto">Honeypots are hidden trap endpoints. If any client accesses one, it appears here as a strong signal of probing or scanning behaviour.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
