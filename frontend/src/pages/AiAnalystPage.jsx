import { useState } from "react"
import { motion } from "framer-motion"
import { Bot, Check, CircleDashed, Sparkles, ShieldCheck, Cpu } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import { useApi } from "../hooks/useApi"
import api from "../services/api"

const steps = ["Reading incident context", "Checking request history", "Reviewing session activity", "Querying gemini-2.5-flash agent"]

export default function AiAnalystPage() {
  const { data } = useApi("/api/incidents?limit=20", { incidents: [] })
  const [selected, setSelected] = useState(null)
  const [step, setStep] = useState(-1)
  const [investigation, setInvestigation] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const investigate = async (incident) => {
    setSelected(incident)
    setStep(0)
    setInvestigation(null)
    setIsAnalyzing(true)

    // Visual step progression
    const timer1 = setTimeout(() => setStep(1), 300)
    const timer2 = setTimeout(() => setStep(2), 600)
    const timer3 = setTimeout(() => setStep(3), 900)

    try {
      const res = await api.post(`/api/incidents/${incident.id}/investigate`)
      setInvestigation(res.data.investigation)
    } catch (err) {
      setInvestigation({
        model: "gemini-2.5-flash",
        report: `### Error\nFailed to complete investigation: ${err.message}`,
        provider: "error"
      })
    } finally {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
      setStep(steps.length)
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2 sm:pt-4">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-[#A85B18] mb-1"
          >
            Read-only investigation
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl text-[#1A1A1A]"
          >
            AI security analyst
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 text-sm text-[#66574D] max-w-xl"
          >
            Select any flagged incident and get an AI-generated investigation report in plain language. The AI can only read data — it cannot change settings or take action.
          </motion.p>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center gap-2 rounded-full border border-[#E4D5B7] bg-[#F2E6C9] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[.1em] text-[#3D1F0B] font-semibold"
        >
          <Sparkles size={12} className="text-[#A85B18]" /> Model: gemini-2.5-flash
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="grid gap-5 xl:grid-cols-[minmax(320px,.65fr)_minmax(0,1.35fr)]"
      >
        <Card>
          <CardHeader eyebrow="Incident queue" title="Select an incident"/>
          <div className="max-h-[570px] divide-y divide-line/70 overflow-auto scrollbar-thin">
            {data.incidents.map((incident) => (
              <button
                key={incident.id}
                onClick={() => investigate(incident)}
                className={`w-full px-5 py-4 text-left transition hover:bg-white/[.025] ${selected?.id === incident.id ? "bg-accent/[.06]" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-5">{incident.title}</p>
                  <Badge value={incident.severity}/>
                </div>
                <p className="mt-2 font-mono text-[10px] text-muted">{incident.client_name} · score {incident.risk_score}</p>
              </button>
            ))}
            {!data.incidents.length && <p className="px-5 py-14 text-center text-sm text-muted">No incidents need review.</p>}
          </div>
        </Card>

        <Card className="min-h-[440px]">
          <CardHeader eyebrow="Investigation output" title={selected ? selected.title : "Choose an incident"}/>
          {!selected && (
            <div className="grid h-[350px] place-items-center text-center">
              <div>
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-line bg-surface text-muted">
                  <Bot size={21}/>
                </span>
                <p className="mt-4 text-sm text-muted">Select an incident to prepare an investigation.</p>
              </div>
            </div>
          )}

          {selected && (
            <div className="p-5">
              {step < steps.length ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted">Querying Gemini 2.5 Flash security analyst...</p>
                  {steps.map((item, index) => (
                    <div key={item} className={`flex items-center gap-3 rounded-lg border px-3 py-3 transition ${index <= step ? "border-accent/25 bg-accent/[.06]" : "border-line bg-canvas/30 opacity-50"}`}>
                      {index < step ? <Check size={16} className="text-success"/> : <CircleDashed size={16} className={index === step ? "animate-spin text-accent" : "text-muted"}/>}
                      <span className="font-mono text-xs">{item}...</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between rounded-lg border border-accent/20 bg-accent/[.05] p-3 text-xs font-mono">
                    <div className="flex items-center gap-2 text-accent">
                      <Cpu size={14}/>
                      <span>Agent: {investigation?.model || "gemini-2.5-flash"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-success">
                      <ShieldCheck size={14}/>
                      <span>Read-only boundary enforced</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-canvas/60 p-5 text-sm leading-relaxed overflow-x-auto font-sans prose prose-invert max-w-none">
                    <div className="whitespace-pre-wrap font-sans text-slate-200">
                      {investigation?.report || "No investigation output available."}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-line bg-canvas/50 p-3">
                      <p className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">Target client</p>
                      <p className="mt-1 text-sm">{selected.client_name}</p>
                    </div>
                    <div className="rounded-lg border border-line bg-canvas/50 p-3">
                      <p className="font-mono text-[10px] uppercase tracking-[.12em] text-muted">Enforcement status</p>
                      <p className="mt-1 text-sm text-success">Deterministic Gateway Active</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  )
}

