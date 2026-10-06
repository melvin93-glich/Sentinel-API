import { useState } from "react"
import { ArrowRight, KeyRound, LockKeyhole, ShieldCheck, CheckCircle2 } from "lucide-react"
import api, { getErrorMessage } from "../services/api"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login") // "login" | "signup" | "forgot" | "reset"
  const [form, setForm] = useState({
    email: "demo@sentinel.local",
    password: "sentinel-demo-password",
    reset_token: "",
    new_password: "",
  })
  const [error, setError] = useState("")
  const [successMsg, setSuccessMsg] = useState("")
  const [loading, setLoading] = useState(false)

  // Real-time inline validation feedback
  const isEmailValid = EMAIL_REGEX.test(form.email.trim())
  const isPasswordValid = form.password.length >= 10
  const isNewPasswordValid = form.new_password.length >= 10

  const getInlineEmailError = () => {
    if (!form.email) return null
    if (!isEmailValid) return "Please enter a valid email address (e.g. name@domain.com)."
    return null
  }

  const getInlinePasswordError = () => {
    if (!form.password) return null
    if (mode === "signup" && !isPasswordValid) return "Password must contain at least 10 characters."
    return null
  }


  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError("")
    setSuccessMsg("")

    try {
      if (mode === "login" || mode === "signup") {
        const response = await api.post(`/auth/${mode}`, {
          email: form.email,
          password: form.password,
        })
        onAuthenticated(response.data)
      } else if (mode === "forgot") {
        const response = await api.post("/auth/forgot-password", { email: form.email })
        setSuccessMsg(response.data.message)
        if (response.data.reset_token) {
          setForm((f) => ({ ...f, reset_token: response.data.reset_token }))
          setMode("reset")
        }
      } else if (mode === "reset") {
        const response = await api.post("/auth/reset-password", {
          reset_token: form.reset_token,
          new_password: form.new_password,
        })
        setSuccessMsg(response.data.message)
        setMode("login")
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="app-grid grid min-h-screen place-items-center bg-canvas p-5">
      <section className="w-full max-w-[440px] animate-rise">
        <div className="mb-7 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-accent/35 bg-accent/10 text-accent">
            <ShieldCheck size={21} />
          </div>
          <div>
            <h1 className="font-semibold tracking-tight">SentinelAPI</h1>
            <p className="font-mono text-[10px] uppercase tracking-[.15em] text-muted">Security command center</p>
          </div>
        </div>

        <div className="panel overflow-hidden rounded-2xl shadow-glow">
          <div className="border-b border-line/70 p-6">
            <p className="font-mono text-[10px] uppercase tracking-[.16em] text-accent">
              {mode === "forgot" ? "Account Recovery" : mode === "reset" ? "Reset Credentials" : "Secure Access"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              {mode === "login"
                ? "Welcome back."
                : mode === "signup"
                ? "Create your workspace."
                : mode === "forgot"
                ? "Forgot password?"
                : "Set new password"}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {mode === "login"
                ? "Sign in to monitor your API edge."
                : mode === "signup"
                ? "Start protecting your demo API in minutes."
                : mode === "forgot"
                ? "Enter your work email to receive a password reset token."
                : "Provide your reset token and new password."}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4 p-6">
            {successMsg && (
              <p className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                <CheckCircle2 size={14} /> {successMsg}
              </p>
            )}

            {(mode === "login" || mode === "signup" || mode === "forgot") && (
              <label className="block text-xs font-medium text-muted">
                Work email
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className={`mt-2 w-full rounded-lg border bg-canvas px-3 py-2.5 text-sm outline-none transition ${
                    form.email && !isEmailValid ? "border-danger/60 focus:border-danger" : "border-line focus:border-accent/60"
                  }`}
                  required
                />
                {getInlineEmailError() && <p className="mt-1 text-[11px] text-danger">{getInlineEmailError()}</p>}
              </label>
            )}

            {(mode === "login" || mode === "signup") && (
              <label className="block text-xs font-medium text-muted">
                <div className="flex items-center justify-between">
                  <span>Password</span>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot")
                        setError("")
                      }}
                      className="text-[11px] text-accent hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  className={`mt-2 w-full rounded-lg border bg-canvas px-3 py-2.5 text-sm outline-none transition ${
                    mode === "signup" && form.password && !isPasswordValid ? "border-danger/60 focus:border-danger" : "border-line focus:border-accent/60"
                  }`}
                  required
                />
                {getInlinePasswordError() && <p className="mt-1 text-[11px] text-danger">{getInlinePasswordError()}</p>}
              </label>
            )}

            {mode === "reset" && (
              <>
                <label className="block text-xs font-medium text-muted">
                  Reset Token
                  <input
                    type="text"
                    value={form.reset_token}
                    onChange={(event) => setForm({ ...form, reset_token: event.target.value })}
                    placeholder="Paste 32-character reset token"
                    className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2.5 font-mono text-xs outline-none transition focus:border-accent/60"
                    required
                  />
                </label>
                <label className="block text-xs font-medium text-muted">
                  New Password (10+ characters)
                  <input
                    type="password"
                    value={form.new_password}
                    onChange={(event) => setForm({ ...form, new_password: event.target.value })}
                    className={`mt-2 w-full rounded-lg border bg-canvas px-3 py-2.5 text-sm outline-none transition ${
                      form.new_password && !isNewPasswordValid ? "border-danger/60 focus:border-danger" : "border-line focus:border-accent/60"
                    }`}
                    required
                  />
                  {form.new_password && !isNewPasswordValid && (
                    <p className="mt-1 text-[11px] text-danger">New password must be at least 10 characters.</p>
                  )}
                </label>
              </>
            )}

            {error && <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}

            <button
              disabled={loading || (mode === "signup" && (!isEmailValid || !isPasswordValid))}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-[#061326] transition hover:bg-[#78b2ff] disabled:opacity-60"
            >
              {loading
                ? "Processing…"
                : mode === "login"
                ? "Enter command center"
                : mode === "signup"
                ? "Create workspace"
                : mode === "forgot"
                ? "Generate Reset Token"
                : "Update Password"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="flex items-center justify-between border-t border-line/70 px-6 py-4 text-xs text-muted">
            <span>
              {mode === "login"
                ? "New to SentinelAPI?"
                : mode === "signup"
                ? "Already have an account?"
                : "Remember your credentials?"}
            </span>
            <button
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login")
                setError("")
                setSuccessMsg("")
              }}
              className="font-medium text-accent hover:text-ink"
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-muted">
          <LockKeyhole size={13} />
          <span>For the seeded demo, use the prefilled credentials.</span>
        </div>
      </section>
    </main>
  )
}
