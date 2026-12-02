import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Activity, CircleStop, Play, SlidersHorizontal } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import { useApi } from "../hooks/useApi"
import api, { getErrorMessage } from "../services/api"

export default function SimulatorPage({ event }) {
  const { data: scenarioData } = useApi("/api/simulations/scenarios", { scenarios: [] })
  const { data: clients } = useApi("/api/clients", { clients: [] })
  const { data: history, reload } = useApi("/api/simulations", { simulations: [] })
  const [selected, setSelected] = useState("normal")
  const [intensity, setIntensity] = useState(4)
  const [apiKey, setApiKey] = useState("")
  const [run, setRun] = useState(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (event?.name === "simulation_status") {
      setRun((current) => (current?.simulation_id === event.payload.simulation_id ? event.payload : current))
      reload()
    }
  }, [event?.receivedAt])

  const start = async () => {
    setError("")
    setLoading(true)
    try {
      const { data } = await api.post("/api/simulations/start", { scenario: selected, intensity, api_key: apiKey })
      setRun(data.simulation)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  const stop = async () => {
    if (!run) return
    await api.post(`/api/simulations/${run.simulation_id}/stop`)
    setRun({ ...run, status: "stopping" })
  }

  return (
    <div className="space-y-6">
      {/* Header Load-in Sequence */}
      <div className="pt-2 sm:pt-4">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-[#A85B18] mb-1"
        >
          Controlled testing
        </motion.p>
        
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl text-[#1A1A1A]"
        >
          Attack simulator
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-2 text-sm text-[#66574D] max-w-xl"
        >
          A safe way to test how SentinelAPI responds to attack patterns, without using real traffic. Results appear live in the Overview and Live Traffic pages.
        </motion.p>
      </div>

      {/* Grid Content Stagger */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,.7fr)]"
      >
        <Card>
          <CardHeader
            eyebrow="01 · Scenario"
            title="Choose a traffic pattern"
            description="Every scenario exercises the same API pipeline that production requests use."
          />
          <div className="grid gap-3 p-5 md:grid-cols-2">
            {scenarioData.scenarios.map((scenario) => (
              <button
                key={scenario.id}
                onClick={() => setSelected(scenario.id)}
                className={`rounded-xl border p-4 text-left transition-all duration-300 ${
                  selected === scenario.id
                    ? "border-[#A85B18] bg-[#F2E6C9] shadow-sm"
                    : "border-[#E4D5B7] bg-[#FAFAFA] hover:border-[#A85B18]/50 hover:bg-[#F2E6C9]/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#1A1A1A]">{scenario.label}</p>
                  <span className={`h-2.5 w-2.5 rounded-full ${selected === scenario.id ? "bg-[#A85B18]" : "bg-[#E4D5B7]"}`} />
                </div>
                <p className="mt-2 text-xs leading-5 text-[#66574D]">{scenario.description}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-[#A85B18]" />
            <h2 className="text-sm font-semibold text-[#1A1A1A]">Run configuration</h2>
          </div>
          <label className="mt-6 block font-mono text-[10px] uppercase tracking-[.12em] text-[#66574D]">
            Intensity <span className="float-right font-bold text-[#A85B18]">{intensity}/10</span>
            <input
              type="range"
              min="1"
              max="10"
              value={intensity}
              onChange={(event) => setIntensity(Number(event.target.value))}
              className="mt-3 w-full accent-[#A85B18]"
            />
          </label>
          <label className="mt-6 block font-mono text-[10px] uppercase tracking-[.12em] text-[#66574D]">
            API key
            <input
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              type="password"
              placeholder="sk_live_…"
              className="mt-3 w-full rounded-lg border border-[#E4D5B7] bg-[#FAFAFA] px-3 py-2.5 font-mono text-xs text-[#1A1A1A] outline-none focus:border-[#A85B18]"
            />
          </label>
          <p className="mt-2 text-[11px] leading-4 text-[#66574D]">
            Paste a key you copied from API Management. It is held only in this browser and the active simulation memory.
          </p>
          {error && <p className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">{error}</p>}
          <button
            onClick={run?.status === "running" ? stop : start}
            disabled={loading || (!run && !apiKey)}
            className={`mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
              run?.status === "running"
                ? "border border-danger/35 bg-danger/10 text-danger hover:bg-danger/20"
                : "bg-[#A85B18] text-[#FFFFFF] hover:bg-[#3D1F0B]"
            }`}
          >
            {run?.status === "running" ? (
              <>
                <CircleStop size={16} /> Stop simulation
              </>
            ) : (
              <>
                <Play size={16} /> Launch local test
              </>
            )}
          </button>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card>
          <CardHeader eyebrow="Runtime" title="Simulation activity" action={run && <Badge value={run.status === "running" ? "active" : run.status} />} />
          <div className="divide-y divide-line/70">
            {run && (
              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/10 text-accent">
                    <Activity size={15} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#1A1A1A]">{run.scenario.replaceAll("_", " ")}</p>
                    <p className="font-mono text-[10px] text-muted">{run.simulation_id}</p>
                  </div>
                </div>
                <p className="font-mono text-xs font-semibold text-[#1A1A1A]">{run.request_count || 0} requests</p>
              </div>
            )}
            {history.simulations.slice(0, 5).map((item) => (
              <div key={item.simulation_id} className="flex items-center justify-between px-5 py-3">
                <span className="font-mono text-xs font-medium text-[#1A1A1A]">{item.scenario.replaceAll("_", " ")}</span>
                <Badge value={item.status} />
              </div>
            ))}
            {!run && !history.simulations.length && <p className="px-5 py-10 text-center text-sm text-[#66574D]">No local scenarios have run yet.</p>}
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
