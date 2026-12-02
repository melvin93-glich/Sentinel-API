import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import AppShell from "./components/AppShell"
import OnboardingTour from "./components/OnboardingTour"
import { useRealtime } from "./hooks/useRealtime"
import AuthPage from "./pages/AuthPage"
import OverviewPage from "./pages/OverviewPage"
import LiveTrafficPage from "./pages/LiveTrafficPage"
import SimulatorPage from "./pages/SimulatorPage"
import ThreatAnalysisPage from "./pages/ThreatAnalysisPage"
import AiAnalystPage from "./pages/AiAnalystPage"
import ApiManagementPage from "./pages/ApiManagementPage"
import SettingsPage from "./pages/SettingsPage"
import GettingStartedPage from "./pages/GettingStartedPage"

const pageMap = {
  overview: OverviewPage,
  traffic: LiveTrafficPage,
  simulator: SimulatorPage,
  threats: ThreatAnalysisPage,
  analyst: AiAnalystPage,
  apis: ApiManagementPage,
  settings: SettingsPage,
  help: GettingStartedPage,
}

// Enterprise Architectural Panel Transition
const panelVariants = {
  initial: {
    scaleY: 1,
    originY: 0,
  },
  animate: {
    scaleY: 0,
    originY: 0,
    transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
  },
  exit: {
    scaleY: 1,
    originY: 1,
    transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
  }
}

const progressBarVariants = {
  initial: { scaleX: 0, originX: 0 },
  animate: {
    scaleX: [0, 0.7, 1, 0],
    originX: [0, 0, 1, 1],
    transition: { duration: 0.76, ease: [0.22, 1, 0.36, 1], times: [0, 0.4, 0.6, 1] }
  }
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("sentinel_token"))
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("sentinel_user"))
    } catch {
      return null
    }
  })
  const [page, setPage] = useState(() => window.location.hash.slice(1) || "overview")
  const [runTour, setRunTour] = useState(false)
  const { event, connected } = useRealtime(token)

  useEffect(() => {
    const onHashChange = () => setPage(window.location.hash.slice(1) || "overview")
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  useEffect(() => {
    const onLogoutEvent = () => logout()
    window.addEventListener("sentinel:logout", onLogoutEvent)
    return () => window.removeEventListener("sentinel:logout", onLogoutEvent)
  }, [])

  useEffect(() => {
    const onStartTour = () => setRunTour(true)
    window.addEventListener("sentinel:start_tour", onStartTour)
    return () => window.removeEventListener("sentinel:start_tour", onStartTour)
  }, [])

  useEffect(() => {
    if (token) {
      const tourSeen = localStorage.getItem("sentinel_tour_seen")
      if (!tourSeen) {
        const timer = setTimeout(() => setRunTour(true), 800)
        return () => clearTimeout(timer)
      }
    }
  }, [token])

  const authenticate = ({ access_token, user: currentUser }) => {
    sessionStorage.setItem("sentinel_token", access_token)
    sessionStorage.setItem("sentinel_user", JSON.stringify(currentUser))
    setToken(access_token)
    setUser(currentUser)
  }

  const logout = () => {
    sessionStorage.removeItem("sentinel_token")
    sessionStorage.removeItem("sentinel_user")
    setToken(null)
    setUser(null)
  }

  const navigate = (nextPage) => {
    window.location.hash = nextPage
    setPage(nextPage)
  }

  if (!token) return <AuthPage onAuthenticated={authenticate} />

  const Page = pageMap[page] || OverviewPage

  return (
    <AppShell active={page} onNavigate={navigate} connected={connected} user={user} onLogout={logout}>
      <OnboardingTour run={runTour} onFinish={() => setRunTour(false)} />

      {/* Top Burnt Caramel Navigation Sweep Indicator */}
      <motion.div
        key={`progress-${page}`}
        variants={progressBarVariants}
        initial="initial"
        animate="animate"
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#A85B18] via-[#D98324] to-[#A85B18] z-[10000] pointer-events-none"
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial="initial"
          animate="animate"
          exit="exit"
          className="relative min-h-[calc(100vh-80px)]"
        >
          {/* Static Page Content: Zero text flash, zero double animation */}
          <div>
            <Page event={event} onNavigate={navigate} key={page} />
          </div>

          {/* Premium Deep Cocoa (#3D1F0B) Architectural Panel Wipe (Content Area Only) */}
          <motion.div
            variants={panelVariants}
            className="fixed inset-y-0 right-0 left-0 lg:left-64 z-[9999] bg-[#3D1F0B] pointer-events-none border-b-2 border-[#A85B18]/60 shadow-2xl"
          />
        </motion.div>
      </AnimatePresence>
    </AppShell>
  )
}
