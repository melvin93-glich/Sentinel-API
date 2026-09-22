import { useEffect, useState } from "react"
import AppShell from "./components/AppShell"
import { useRealtime } from "./hooks/useRealtime"
import AuthPage from "./pages/AuthPage"
import OverviewPage from "./pages/OverviewPage"
import LiveTrafficPage from "./pages/LiveTrafficPage"
import SimulatorPage from "./pages/SimulatorPage"
import ThreatAnalysisPage from "./pages/ThreatAnalysisPage"
import AiAnalystPage from "./pages/AiAnalystPage"
import ApiManagementPage from "./pages/ApiManagementPage"
import SettingsPage from "./pages/SettingsPage"

const pageMap = { overview: OverviewPage, traffic: LiveTrafficPage, simulator: SimulatorPage, threats: ThreatAnalysisPage, analyst: AiAnalystPage, apis: ApiManagementPage, settings: SettingsPage }

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("sentinel_token"))
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem("sentinel_user")) } catch { return null } })
  const [page, setPage] = useState(() => window.location.hash.slice(1) || "overview")
  const { event, connected } = useRealtime(token)
  useEffect(() => { const onHashChange = () => setPage(window.location.hash.slice(1) || "overview"); window.addEventListener("hashchange", onHashChange); return () => window.removeEventListener("hashchange", onHashChange) }, [])
  useEffect(() => { const onLogoutEvent = () => logout(); window.addEventListener("sentinel:logout", onLogoutEvent); return () => window.removeEventListener("sentinel:logout", onLogoutEvent) }, [])
  const authenticate = ({ access_token, user: currentUser }) => { sessionStorage.setItem("sentinel_token", access_token); sessionStorage.setItem("sentinel_user", JSON.stringify(currentUser)); setToken(access_token); setUser(currentUser) }
  const logout = () => { sessionStorage.removeItem("sentinel_token"); sessionStorage.removeItem("sentinel_user"); setToken(null); setUser(null) }
  const navigate = (nextPage) => { window.location.hash = nextPage; setPage(nextPage) }
  if (!token) return <AuthPage onAuthenticated={authenticate}/>
  const Page = pageMap[page] || OverviewPage
  return <AppShell active={page} onNavigate={navigate} connected={connected} user={user} onLogout={logout}><Page event={event}/></AppShell>
}
