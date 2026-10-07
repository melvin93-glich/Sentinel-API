import { useState } from "react"
import { motion } from "framer-motion"
import { AlertTriangle, Check, Copy, KeyRound, Plus, RotateCw, SlidersHorizontal, X } from "lucide-react"
import { Card, CardHeader } from "../components/Card"
import Badge from "../components/Badge"
import { useApi } from "../hooks/useApi"
import api, { getErrorMessage } from "../services/api"

const defaults = { profile: 1, data: 5, login: 10, transfer: 50, honeypot: 1 }

export default function ApiManagementPage() {
  const { data, reload } = useApi("/api/clients", { clients: [] })
  const [form, setForm] = useState({ name: "", base_url: "", bucket_size: 120, refill_rate: 2 })
  const [visibleKey, setVisibleKey] = useState("")
  const [error, setError] = useState("")
  const [creating, setCreating] = useState(false)
  const [confirmClient, setConfirmClient] = useState(null)
  const [rotating, setRotating] = useState(false)

  const create = async (event) => {
    event.preventDefault()
    setError("")
    setCreating(true)
    try {
      const { data: response } = await api.post("/api/clients", {
        name: form.name,
        base_url: form.base_url,
        rate_limit: { bucket_size: Number(form.bucket_size), refill_rate: Number(form.refill_rate) },
        endpoint_costs: defaults,
      })
      setVisibleKey(response.api_key)
      setForm({ name: "", base_url: "", bucket_size: 120, refill_rate: 2 })
      reload()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setCreating(false)
    }
  }

  const handleRotateConfirm = async () => {
    if (!confirmClient) return
    setRotating(true)
    try {
      const { data: response } = await api.post(`/api/clients/${confirmClient.id}/rotate`)
      setVisibleKey(response.api_key)
      setConfirmClient(null)
      reload()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setRotating(false)
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(visibleKey)
  }

  return (
    <div className="space-y-6">
      <div className="pt-2 sm:pt-4">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="font-mono text-[11px] font-semibold uppercase tracking-[.18em] text-[#A85B18] mb-1"
        >
          Credential control
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl text-[#1A1A1A]"
        >
          API management
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-2 text-sm text-[#66574D]"
        >
          Issue isolated client credentials and tune edge budgets visually.
        </motion.p>
      </div>

      {visibleKey && (
        <div className="rounded-xl border border-success/30 bg-success/[.08] p-4 shadow-glow">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-success">
                <Check size={16} /> Copy this key now
              </p>
              <p className="mt-2 break-all rounded-lg border border-success/20 bg-canvas/70 p-3 font-mono text-xs text-ink">{visibleKey}</p>
              <p className="mt-2 text-xs text-muted">It will not be shown again after this screen closes.</p>
            </div>
            <button onClick={copy} className="rounded-lg border border-success/30 p-2 text-success hover:bg-success/10" title="Copy API key">
              <Copy size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Key Regeneration */}
      {confirmClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-rise">
          <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between text-warning">
              <div className="flex items-center gap-2 text-base font-semibold">
                <AlertTriangle size={18} /> Regenerate API Key
              </div>
              <button onClick={() => setConfirmClient(null)} className="text-muted hover:text-ink">
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-sm text-muted leading-relaxed">
              Are you sure you want to regenerate the API key for <strong className="text-ink">{confirmClient.name}</strong>?
            </p>
            <p className="mt-2 text-xs text-danger">
              The existing key (<code className="font-mono">{confirmClient.key_preview}</code>) will be immediately revoked.
            </p>

            <div className="mt-6 flex justify-end gap-3 font-mono text-xs">
              <button onClick={() => setConfirmClient(null)} className="rounded-lg border border-line px-4 py-2 text-muted hover:text-ink">
                Cancel
              </button>
              <button
                disabled={rotating}
                onClick={handleRotateConfirm}
                className="flex items-center gap-2 rounded-lg bg-danger px-4 py-2 font-semibold text-white hover:bg-danger/80 disabled:opacity-50"
              >
                <RotateCw size={14} className={rotating ? "animate-spin" : ""} />
                {rotating ? "Regenerating..." : "Regenerate Key"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,.75fr)]">
        <Card>
          <CardHeader eyebrow="Issued clients" title={`${data.clients.length} API clients`} />
          <div className="divide-y divide-line/70">
            {data.clients.map((client) => (
              <div key={client.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{client.name}</p>
                    <Badge value={client.status} />
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-muted">{client.key_preview} · {client.base_url || "no base URL"}</p>
                  <p className="mt-2 text-[11px] text-muted">
                    Bucket {client.rate_limit.bucket_size} · refill {client.rate_limit.refill_rate}/s
                  </p>
                </div>
                <button
                  onClick={() => setConfirmClient(client)}
                  className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-muted transition hover:border-accent/40 hover:text-ink"
                >
                  <RotateCw size={14} /> Regenerate Key
                </button>
              </div>
            ))}
            {!data.clients.length && <p className="px-5 py-12 text-center text-sm text-muted">Create your first API client to issue a live key.</p>}
          </div>
        </Card>

        <Card>
          <CardHeader eyebrow="New integration" title="Register an API" />
          <form onSubmit={create} className="space-y-4 p-5">
            <label className="block text-xs text-muted">
              API name
              <input
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Northstar Payments"
                className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-accent/60"
              />
            </label>
            <label className="block text-xs text-muted">
              Base URL <span className="text-muted/60">optional</span>
              <input
                value={form.base_url}
                onChange={(event) => setForm({ ...form, base_url: event.target.value })}
                placeholder="https://api.example.com"
                className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm outline-none focus:border-accent/60"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-muted">
                Bucket size
                <input
                  type="number"
                  min="10"
                  value={form.bucket_size}
                  onChange={(event) => setForm({ ...form, bucket_size: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 font-mono text-sm outline-none focus:border-accent/60"
                />
              </label>
              <label className="text-xs text-muted">
                Refill / sec
                <input
                  type="number"
                  min="0"
                  value={form.refill_rate}
                  onChange={(event) => setForm({ ...form, refill_rate: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 font-mono text-sm outline-none focus:border-accent/60"
                />
              </label>
            </div>
            <div className="rounded-lg border border-line bg-canvas/50 p-3">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.1em] text-muted">
                <SlidersHorizontal size={12} /> Endpoint costs
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {Object.entries(defaults).map(([route, cost]) => (
                  <span key={route} className="font-mono text-[10px] text-muted">
                    {route} <b className="text-accent">{cost}</b>
                  </span>
                ))}
              </div>
            </div>
            {error && <p className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">{error}</p>}
            <button disabled={creating} className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-[#061326] hover:bg-[#78b2ff] disabled:opacity-60">
              <Plus size={16} /> {creating ? "Issuing…" : "Issue API key"}
            </button>
          </form>
        </Card>
      </div>
    </div>
  )
}
