import React, { useState, useEffect } from "react"
import { Activity, BookOpen, Bot, ChartNoAxesCombined, Crosshair, Gauge, KeyRound, LogOut, Settings, Shield, Waves } from "lucide-react"
import AiAssistantWidget from "./AiAssistantWidget"



const navigation = [
  ["overview", "Overview", Gauge],
  ["traffic", "Live traffic", Activity],
  ["simulator", "Attack simulator", Crosshair],
  ["threats", "Threat analysis", ChartNoAxesCombined],
  ["analyst", "AI analyst", Bot],
  ["apis", "API management", KeyRound],
  ["settings", "Settings", Settings]
]

export default function AppShell({ active, onNavigate, connected, user, onLogout, children }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A] antialiased">
      {/* Sidebar Navigation - Deep Cocoa (#3D1F0B) with White Text */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#522D16] bg-[#3D1F0B] p-6 lg:flex lg:flex-col text-[#FFFFFF]">
        <div className="flex items-center space-x-3 pb-8 pt-1">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#A85B18] text-[#FFFFFF] shadow-sm">
            <Shield size={18} />
          </div>
          <div>
            <p className="font-semibold tracking-tight text-[#FFFFFF] text-sm">SentinelAPI</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#D98324]">Security Gateway</p>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1" id="tour-sidebar-nav">
          {navigation.map(([id, label, Icon]) => {
            const isActive = active === id
            return (
              <button
                key={id}
                id={`tour-nav-${id}`}
                onClick={() => onNavigate(id)}
                className={`flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
                  isActive
                    ? "bg-[#A85B18] text-[#FFFFFF] shadow-sm font-semibold"
                    : "text-[#E6D6B8] hover:bg-[#522D16] hover:text-[#FFFFFF]"
                }`}
              >
                <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        {/* Help link */}
        <button
          onClick={() => onNavigate("help")}
          className={`mt-4 flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
            active === "help"
              ? "bg-[#A85B18] text-[#FFFFFF] shadow-sm font-semibold"
              : "text-[#E6D6B8] hover:bg-[#522D16] hover:text-[#FFFFFF]"
          }`}
        >
          <BookOpen size={16} strokeWidth={active === "help" ? 2.2 : 1.8} />
          <span>Getting Started</span>
        </button>

        <div className="mt-auto border-t border-[#522D16] pt-4 space-y-3">
          <div className="flex items-center gap-2.5 px-3 py-1.5 font-mono text-[10px] text-[#E6D6B8]">
            <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" : "bg-[#D98324]"}`} />
            <span className="uppercase tracking-widest">{connected ? "Stream connected" : "Reconnecting"}</span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#2D1607] border border-[#522D16] px-3.5 py-2.5">
            <span className="max-w-[130px] truncate font-mono text-xs text-[#F2E6C9] font-medium">{user?.email || "operator"}</span>
            <button
              onClick={onLogout}
              className="text-[#D98324] hover:text-[#FFFFFF] transition-colors p-1 rounded-md"
              title="Log out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="min-h-screen lg:pl-64">
        {/* Floating Top Navbar */}
        <header
          className={`sticky top-0 z-20 flex h-16 items-center justify-between px-6 lg:px-10 transition-all duration-400 ${
            scrolled
              ? "bg-[#F2E6C9]/90 border-b border-[#E4D5B7] shadow-sm backdrop-blur-md"
              : "bg-[#FAFAFA]/70 border-b border-transparent"
          }`}
          style={{ transitionTimingFunction: "cubic-bezier(.22, 1, .36, 1)" }}
        >
          <div className="flex items-center gap-2 lg:hidden">
            <Shield className="text-[#3D1F0B]" size={20} />
            <span className="font-semibold text-[#1A1A1A]">SentinelAPI</span>
          </div>

          <div className="hidden items-center gap-2 text-xs font-mono lg:flex">
            <Waves size={14} className="text-[#A85B18]" />
            <span className="text-[#66574D] font-medium">Edge Telemetry</span>
            <span className="text-[#D6C4A5]">/</span>
            <span className="text-[#3D1F0B] font-semibold">us-east-demo-01</span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#E4D5B7] bg-[#F2E6C9] px-3.5 py-1.5 shadow-sm">
            <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-600 animate-pulse" : "bg-[#D98324]"}`} />
            <span className="font-mono text-[10px] uppercase tracking-widest font-semibold text-[#1A1A1A]">
              {connected ? "Live Stream" : "Offline"}
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-6 sm:p-8 lg:p-10">{children}</div>
      </main>

      <AiAssistantWidget />
    </div>
  )
}


