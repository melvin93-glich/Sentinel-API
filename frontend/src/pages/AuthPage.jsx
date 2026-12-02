import { useState } from "react"
import { ArrowRight, LockKeyhole, ShieldCheck, CheckCircle2 } from "lucide-react"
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
    <main className="app-grid grid min-h-screen place-items-center bg-[#FAFAFA] p-5 text-[#1A1A1A]">
      <section className="w-full max-w-[440px] animate-rise">
        <div className="mb-7 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#3D1F0B] text-[#FFFFFF] shadow-sm">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 className="font-semibold tracking-tight text-xl text-[#1A1A1A]">SentinelAPI</h1>
            <p className="font-mono text-[10px] uppercase tracking-[.18em] text-[#A85B18] font-semibold">Security Command Center</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E4D5B7] bg-[#F2E6C9] shadow-xl text-[#1A1A1A]">
          <div className="border-b border-[#E4D5B7]/80 p-6">
            <p className="font-mono text-[10px] uppercase tracking-[.18em] font-semibold text-[#A85B18]">
              {mode === "forgot" ? "Account Recovery" : mode === "reset" ? "Reset Credentials" : "Secure Access"}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1A1A1A]">
              {mode === "login"
                ? "Welcome back."
                : mode === "signup"
                ? "Create your workspace."
                : mode === "forgot"
                ? "Forgot password?"
                : "Set new password"}
            </h2>
            <p className="mt-2 text-sm text-[#66574D]">
              {mode === "login"
                ? "Sign in to monitor your API edge."
                : mode === "signup"
                ? "Start protecting your demo API in minutes."
                : mode === "forgot"
                ? "Enter your work email to request password-reset instructions."
                : "Provide your reset token and new password."}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4 p-6">
            {successMsg && (
              <p className="flex items-center gap-2 rounded-xl border border-[#2E7D32] bg-[#E8F5E9] px-3.5 py-2.5 text-xs text-[#1B5E20] font-medium">
                <CheckCircle2 size={15} /> {successMsg}
              </p>
            )}

            {(mode === "login" || mode === "signup" || mode === "forgot") && (
              <label className="block text-xs font-semibold text-[#3D1F0B]">
                Work email
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className={`mt-2 w-full rounded-xl border bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#1A1A1A] outline-none transition ${
                    form.email && !isEmailValid ? "border-[#C23B22] focus:border-[#C23B22]" : "border-[#E4D5B7] focus:border-[#A85B18]"
                  }`}
                  required
                />
                {getInlineEmailError() && <p className="mt-1 text-[11px] font-mono text-[#C23B22]">{getInlineEmailError()}</p>}
              </label>
            )}

            {(mode === "login" || mode === "signup") && (
              <label className="block text-xs font-semibold text-[#3D1F0B]">
                <div className="flex items-center justify-between">
                  <span>Password</span>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot")
                        setError("")
                      }}
                      className="text-[11px] font-mono text-[#A85B18] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  className={`mt-2 w-full rounded-xl border bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#1A1A1A] outline-none transition ${
                    mode === "signup" && form.password && !isPasswordValid ? "border-[#C23B22] focus:border-[#C23B22]" : "border-[#E4D5B7] focus:border-[#A85B18]"
                  }`}
                  required
                />
                {getInlinePasswordError() && <p className="mt-1 text-[11px] font-mono text-[#C23B22]">{getInlinePasswordError()}</p>}
              </label>
            )}

            {mode === "reset" && (
              <>
                <label className="block text-xs font-semibold text-[#3D1F0B]">
                  Reset Token
                  <input
                    type="text"
                    value={form.reset_token}
                    onChange={(event) => setForm({ ...form, reset_token: event.target.value })}
                    placeholder="Paste 32-character reset token"
                    className="mt-2 w-full rounded-xl border border-[#E4D5B7] bg-[#FAFAFA] px-3.5 py-2.5 font-mono text-xs text-[#1A1A1A] outline-none transition focus:border-[#A85B18]"
                    required
                  />
                </label>
                <label className="block text-xs font-semibold text-[#3D1F0B]">
                  New Password (10+ characters)
                  <input
                    type="password"
                    value={form.new_password}
                    onChange={(event) => setForm({ ...form, new_password: event.target.value })}
                    className={`mt-2 w-full rounded-xl border bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#1A1A1A] outline-none transition ${
                      form.new_password && !isNewPasswordValid ? "border-[#C23B22] focus:border-[#C23B22]" : "border-[#E4D5B7] focus:border-[#A85B18]"
                    }`}
                    required
                  />
                  {form.new_password && !isNewPasswordValid && (
                    <p className="mt-1 text-[11px] font-mono text-[#C23B22]">New password must be at least 10 characters.</p>
                  )}
                </label>
              </>
            )}

            {error && <p className="rounded-xl border border-[#C23B22] bg-[#FFEBEE] px-3.5 py-2.5 text-xs text-[#C23B22] font-semibold">{error}</p>}

            <button
              disabled={loading || (mode === "signup" && (!isEmailValid || !isPasswordValid))}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A85B18] hover:bg-[#8F4C13] px-4 py-3 text-sm font-semibold text-[#FFFFFF] shadow-md transition disabled:opacity-60"
            >
              {loading
                ? "Processing…"
                : mode === "login"
                ? "Enter Command Center"
                : mode === "signup"
                ? "Create Workspace"
                : mode === "forgot"
                ? "Request Reset Instructions"
                : "Update Password"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="flex items-center justify-between border-t border-[#E4D5B7]/80 px-6 py-4 text-xs text-[#66574D]">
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
              className="font-semibold text-[#A85B18] hover:underline"
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-[#66574D]">
          <LockKeyhole size={14} className="text-[#A85B18]" />
          <span>For the seeded demo, use the prefilled credentials.</span>
        </div>
      </section>
    </main>
  )
}
