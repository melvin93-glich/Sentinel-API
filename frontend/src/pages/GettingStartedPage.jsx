import { motion } from "framer-motion"
import { BookOpen, Key, Eye, Search, ShieldCheck, Zap, AlertTriangle, HelpCircle, ChevronRight, CheckCircle2 } from "lucide-react"
import { Card, CardHeader } from "../components/Card"

const EASE = [0.22, 1, 0.36, 1]

const glossary = [
  {
    term: "Risk Score",
    definition:
      "A number from 0 to 100 that shows how suspicious a request looks. 0 means completely normal traffic, 100 means very likely an attack. SentinelAPI calculates this automatically for every single request.",
    icon: <AlertTriangle size={16} className="text-[#D98324]" />,
  },
  {
    term: "Endpoint",
    definition:
      "The specific feature or address of your API being accessed — for example '/api/login' or '/api/data'. Think of it like a specific door into your system.",
    icon: <ChevronRight size={16} className="text-[#A85B18]" />,
  },
  {
    term: "API Key",
    definition:
      "A secret password that lets an application connect to your API. Each client (app or service) gets their own unique key so you can track and control them separately.",
    icon: <Key size={16} className="text-[#A85B18]" />,
  },
  {
    term: "Rate Limiting",
    definition:
      "Automatically slowing down a client that is sending requests too fast. They can keep going, just at a controlled pace — like a traffic light for API requests.",
    icon: <Zap size={16} className="text-[#D98324]" />,
  },
  {
    term: "Incident",
    definition:
      "A recorded security event that SentinelAPI flagged as worth investigating — for example, many suspicious requests from the same source in a short time.",
    icon: <AlertTriangle size={16} className="text-[#C23B22]" />,
  },
  {
    term: "Decision: ALLOW",
    definition:
      "The request looked normal and was let through without any restrictions.",
    icon: <CheckCircle2 size={16} className="text-[#2E7D32]" />,
  },
  {
    term: "Decision: RATE LIMIT",
    definition:
      "The client was sending requests too fast — SentinelAPI slowed them down automatically but didn't block them.",
    icon: <Zap size={16} className="text-[#D98324]" />,
  },
  {
    term: "Decision: HIGH",
    definition:
      "The request showed suspicious patterns — it was flagged and may have been restricted to protect your API.",
    icon: <AlertTriangle size={16} className="text-[#A85B18]" />,
  },
  {
    term: "Decision: CRITICAL",
    definition:
      "The request looked very dangerous — SentinelAPI blocked it immediately before it could reach your system.",
    icon: <ShieldCheck size={16} className="text-[#C23B22]" />,
  },
]

const tasks = [
  {
    title: "Create your first API key",
    steps: [
      "Go to API Management in the left sidebar.",
      "Fill in the client name (e.g. 'My Mobile App') and click Create Client.",
      "Copy the API key that appears — this is the only time you'll see it.",
      "Paste the key into your application's configuration.",
    ],
  },
  {
    title: "Read the Overview page",
    steps: [
      "The four tiles at the top show your key numbers: requests per second, how many were blocked, active threats, and current risk level.",
      "The chart below shows request volume over time — spikes may indicate attacks.",
      "The Incident Queue on the right lists any flagged events that need your attention.",
      "Green = everything is fine. Amber/Red = something needs a look.",
    ],
  },
  {
    title: "Investigate an incident",
    steps: [
      "Go to Threat Analysis or AI Analyst in the sidebar.",
      "Find the incident in the list and click 'Run AI Investigation'.",
      "SentinelAPI's AI will read all the context and generate a plain-English report explaining what happened.",
      "The AI can only read data — it cannot change settings or take actions on its own.",
    ],
  },
  {
    title: "Test your setup safely",
    steps: [
      "Go to Attack Simulator in the sidebar.",
      "Select a scenario (e.g. 'Burst', 'Credential Stuffing') and enter your API key.",
      "Click Launch Local Test — this sends safe, fake traffic only to your own system.",
      "Watch the Overview and Live Traffic pages to see how SentinelAPI responds.",
    ],
  },
]

export default function GettingStartedPage({ onNavigate }) {
  return (
    <div className="space-y-10 max-w-4xl">
      {/* Header */}
      <div className="pt-2 sm:pt-4">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-[#A85B18] mb-1"
        >
          Reference guide
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="mt-1 text-3xl font-semibold tracking-tight text-[#1A1A1A]"
        >
          Getting Started
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          className="mt-2 text-sm text-[#66574D] max-w-2xl"
        >
          Everything you need to understand and use SentinelAPI — no prior security knowledge required.
        </motion.p>
      </div>

      {/* What is SentinelAPI */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
      >
        <Card>
          <CardHeader eyebrow="What is SentinelAPI?" title="Your automatic API security guard" />
          <div className="p-6 space-y-4 text-sm leading-relaxed text-[#1A1A1A]">
            <p>
              <strong>SentinelAPI sits in front of your API</strong> and inspects every incoming request before it reaches your system.
              It automatically calculates a risk score for each request and decides whether to allow it, slow it down, or block it entirely — all in real time, without any manual work from you.
            </p>
            <p>
              Think of it like a security guard at the entrance of a building who checks every visitor, flags suspicious ones, and keeps a log of everything that happens.
            </p>
            <p>
              When something suspicious is detected, SentinelAPI raises an incident that you can investigate — and its built-in AI analyst can explain exactly what happened in plain language.
            </p>
            <div className="grid gap-3 pt-2 sm:grid-cols-3">
              {[
                { icon: <ShieldCheck size={20} className="text-[#2E7D32]" />, label: "Automatic protection", detail: "Blocks threats without any manual rules" },
                { icon: <Eye size={20} className="text-[#A85B18]" />, label: "Full visibility", detail: "See every request and every decision" },
                { icon: <Search size={20} className="text-[#A85B18]" />, label: "AI investigation", detail: "Plain-language reports on any incident" },
              ].map(({ icon, label, detail }) => (
                <div key={label} className="flex items-start gap-3 rounded-xl border border-[#E4D5B7] bg-[#F5ECD7] p-4">
                  <span className="mt-0.5">{icon}</span>
                  <div>
                    <p className="text-xs font-semibold text-[#1A1A1A]">{label}</p>
                    <p className="mt-0.5 text-[11px] text-[#66574D]">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Glossary */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
      >
        <Card>
          <CardHeader eyebrow="Glossary" title="Key terms explained" description="Every term you'll see in the dashboard — in plain English." />
          <div className="divide-y divide-[#E4D5B7]/70">
            {glossary.map(({ term, definition, icon }) => (
              <div key={term} className="flex items-start gap-4 px-6 py-4">
                <span className="mt-0.5 shrink-0">{icon}</span>
                <div>
                  <p className="text-sm font-semibold text-[#1A1A1A]">{term}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#66574D]">{definition}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Common Tasks */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
      >
        <Card>
          <CardHeader eyebrow="Common tasks" title="How to do the most important things" />
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            {tasks.map(({ title, steps }, i) => (
              <div key={title} className="rounded-xl border border-[#E4D5B7] bg-[#F5ECD7] p-5">
                <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[.15em] text-[#A85B18]">
                  Task {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">{title}</h3>
                <ol className="space-y-2">
                  {steps.map((step, j) => (
                    <li key={j} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#66574D]">
                      <span className="mt-0.5 shrink-0 grid h-4 w-4 place-items-center rounded-full bg-[#A85B18] font-mono text-[9px] font-bold text-white">
                        {j + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Navigation links */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.4, ease: EASE }}
        className="rounded-2xl border border-[#E4D5B7] bg-[#F2E6C9] p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <BookOpen size={18} className="text-[#A85B18]" />
          <p className="font-semibold text-sm text-[#1A1A1A]">Ready to explore?</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Go to Overview", page: "overview", detail: "Your security summary dashboard" },
            { label: "Live Traffic", page: "traffic", detail: "See every request in real time" },
            { label: "AI Analyst", page: "analyst", detail: "Investigate any incident" },
          ].map(({ label, page, detail }) => (
            <button
              key={page}
              onClick={() => onNavigate?.(page)}
              className="flex items-center justify-between rounded-xl border border-[#E4D5B7] bg-[#FAFAFA] px-4 py-3 text-left hover:bg-[#F5ECD7] hover:border-[#A85B18]/50 transition-all duration-200 group"
            >
              <div>
                <p className="text-xs font-semibold text-[#1A1A1A]">{label}</p>
                <p className="mt-0.5 text-[11px] text-[#66574D]">{detail}</p>
              </div>
              <ChevronRight size={14} className="text-[#A85B18] group-hover:translate-x-1 transition-transform" />
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
