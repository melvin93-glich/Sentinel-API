import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Plus, Minus, BrainCircuit, LockKeyhole } from "lucide-react"
import { useApi } from "../hooks/useApi"
import api, { getErrorMessage } from "../services/api"

function NumberedAccordionItem({ number, title, subtitle, isOpen, onToggle, children }) {
  return (
    <div className="border-b border-[#E4D5B7] py-4 transition-colors">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between py-2 text-left group focus:outline-none"
      >
        <div className="flex items-center space-x-6">
          <span className="font-mono text-sm font-semibold text-[#A85B18] group-hover:text-[#3D1F0B] transition-colors">
            {number}
          </span>
          <div>
            <h3 className="text-base font-semibold tracking-tight text-[#1A1A1A] group-hover:text-[#A85B18] transition-colors">
              {title}
            </h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#66574D]">{subtitle}</p>}
          </div>
        </div>
        <div className="p-2 text-[#A85B18] group-hover:text-[#3D1F0B] transition-colors">
          {isOpen ? <Minus size={18} /> : <Plus size={18} />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-4 pb-2 pl-12">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function SettingsPage() {
  const { data } = useApi("/api/settings", { thresholds: [], honeypots: [], token_budget: { endpoint_costs: {} }, ai_provider: {} })
  const { data: model, reload } = useApi("/api/ml/status", { trained: false, metadata: null })
  const [openItems, setOpenItems] = useState({ "001": true, "002": true })
  const [training, setTraining] = useState(false)
  const [message, setMessage] = useState("")

  const toggleItem = (id) => {
    setOpenItems(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const train = async () => {
    setTraining(true)
    setMessage("")
    try {
      await api.post("/api/ml/train", { source: "synthetic" })
      setMessage("Isolation Forest trained with deterministic synthetic bootstrap data.")
      reload()
    } catch (error) {
      setMessage(getErrorMessage(error))
    } finally {
      setTraining(false)
    }
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="pt-2 sm:pt-4">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="editorial-header"
        >
          05 — POLICY & CONTROL PLANE
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="page-title mt-2 text-[#1A1A1A]"
        >
          Settings
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-2 text-sm text-[#66574D]"
        >
          Transparent control-plane policy, sensor status, and model readiness.
        </motion.p>
      </div>

      <div className="bg-[#F2E6C9] rounded-2xl border border-[#E4D5B7] p-6 md:p-8 shadow-sm">
        <NumberedAccordionItem
          number="001"
          title="RISK THRESHOLDS & POLICY"
          subtitle="Fixed bands governing deterministic edge policy"
          isOpen={openItems["001"]}
          onToggle={() => toggleItem("001")}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.thresholds.map((t) => (
              <div key={t.label} className="p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7]">
                <div className="flex justify-between items-center font-mono text-xs">
                  <span className="font-semibold text-[#1A1A1A]">{t.label}</span>
                  <span className="font-bold text-[#A85B18]">{t.range}</span>
                </div>
                <p className="mt-2 text-xs text-[#66574D]">{t.action}</p>
              </div>
            ))}
          </div>
        </NumberedAccordionItem>

        <NumberedAccordionItem
          number="002"
          title="EDGE TOKEN BUCKET & ENDPOINTS"
          subtitle="Client rate-limit capacities and cost mappings"
          isOpen={openItems["002"]}
          onToggle={() => toggleItem("002")}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 max-w-md">
              <div className="p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7]">
                <p className="font-mono text-[10px] uppercase text-[#66574D]">Default Capacity</p>
                <p className="metric-number text-3xl font-bold mt-1 text-[#1A1A1A]">{data.token_budget.bucket_size || "—"}</p>
              </div>
              <div className="p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7]">
                <p className="font-mono text-[10px] uppercase text-[#66574D]">Refill Rate / sec</p>
                <p className="metric-number text-3xl font-bold mt-1 text-[#1A1A1A]">{data.token_budget.refill_rate || "—"}</p>
              </div>
            </div>

            <div className="pt-2">
              <p className="font-mono text-xs font-semibold text-[#A85B18] uppercase tracking-wider mb-2">Endpoint Cost Rules</p>
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {Object.entries(data.token_budget.endpoint_costs || {}).map(([endpoint, cost]) => (
                  <div key={endpoint} className="flex justify-between items-center px-3 py-2 rounded-lg border border-[#E4D5B7] bg-[#F5ECD7] font-mono text-xs">
                    <span className="text-[#66574D]">/api/{endpoint}</span>
                    <span className="font-semibold text-[#3D1F0B]">{cost} tokens</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </NumberedAccordionItem>

        <NumberedAccordionItem
          number="003"
          title="HONEYPOT DECOYS & CONTROLS"
          subtitle="Deceptive decoy paths triggering high risk signals"
          isOpen={openItems["003"]}
          onToggle={() => toggleItem("003")}
        >
          <div className="space-y-3">
            {data.honeypots.map((h) => (
              <div key={h.path} className="flex items-center justify-between p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7]">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1A1A1A]">{h.path}</p>
                  <p className="text-xs text-[#66574D] mt-0.5">Scanners accessing this path are flagged instantly.</p>
                </div>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold font-mono bg-[#E8F5E9] text-[#1B5E20]">
                  ACTIVE
                </span>
              </div>
            ))}
          </div>
        </NumberedAccordionItem>

        <NumberedAccordionItem
          number="004"
          title="ANOMALY DETECTION (ISOLATION FOREST)"
          subtitle="Machine learning anomaly score enrichment model"
          isOpen={openItems["004"]}
          onToggle={() => toggleItem("004")}
        >
          <div className="p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-[#3D1F0B] text-[#FFFFFF]">
                <BrainCircuit size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1A1A1A]">{model.trained ? "Local Isolation Forest Active" : "Rule-Only Mode"}</p>
                <p className="text-xs text-[#66574D] mt-0.5">
                  {model.trained ? `${model.metadata?.sample_count || 0} sample windows · schema v${model.feature_schema_version}` : "Train a local model using synthetic bootstrap data."}
                </p>
              </div>
            </div>
            <button
              onClick={train}
              disabled={training}
              className="px-4 py-2 bg-[#A85B18] text-[#FFFFFF] hover:bg-[#8F4C13] rounded-lg font-mono text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
            >
              {training ? "Training model…" : "Train synthetic bootstrap model"}
            </button>
          </div>
          {message && <p className="mt-3 text-xs font-mono text-[#3D1F0B] bg-[#F5ECD7] p-3 rounded-lg border border-[#E4D5B7]">{message}</p>}
        </NumberedAccordionItem>

        <NumberedAccordionItem
          number="005"
          title="AI PROVIDER & PRODUCT GUIDANCE"
          subtitle="Gemini threat analysis boundaries and interactive walkthrough"
          isOpen={openItems["005"]}
          onToggle={() => toggleItem("005")}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7]">
              <div className="flex items-center space-x-3">
                <LockKeyhole size={18} className="text-[#A85B18]" />
                <div>
                  <p className="text-sm font-semibold text-[#1A1A1A]">Gemini 3.6 Flash</p>
                  <p className="text-xs text-[#66574D] mt-0.5">Read-only investigation co-pilot</p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7] flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#1A1A1A]">Interactive Tour</p>
                <p className="text-xs text-[#66574D] mt-0.5">Replay guided onboarding</p>
              </div>
              <button
                onClick={() => window.dispatchEvent(new Event("sentinel:start_tour"))}
                className="px-3 py-1.5 bg-[#A85B18] hover:bg-[#8F4C13] text-[#FFFFFF] font-mono text-xs font-semibold rounded-lg transition-colors"
              >
                Replay Tour
              </button>
            </div>
          </div>
        </NumberedAccordionItem>
      </div>
    </div>
  )
}
