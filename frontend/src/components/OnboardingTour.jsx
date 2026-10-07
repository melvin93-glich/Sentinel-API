import React from "react"
import { Joyride, STATUS } from "react-joyride"

const TOUR_STEPS = [
  {
    target: "#tour-sidebar-nav",
    content: "Welcome to SentinelAPI! Use this sidebar to navigate between Live Command Center, Traffic Streams, Attack Simulator, Threat Topology, and API Client Management.",
    disableBeacon: true,
  },
  {
    target: "#tour-stat-tiles",
    content: "Real-Time Telemetry: Track total ingress volume, enforced rate limits & blocks, active threats, and edge risk levels.",
  },
  {
    target: "#tour-client-budgets",
    content: "Token Bucket Rate Limiting: Monitor live client token balances and refill rates in real-time.",
  },
  {
    target: "#tour-incidents-table",
    content: "Security Alerts: High-risk anomalies trigger open incidents. Operators can run one-click Gemini AI threat investigations.",
  },
  {
    target: "#tour-ai-assistant",
    content: "Sentinel AI Assistant: Click this floating assistant button anytime to ask questions about SentinelAPI features, rules, or security concepts!",
  },
]

export default function OnboardingTour({ run, onFinish }) {
  const handleJoyrideCallback = (data) => {
    const { status } = data
    if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status)) {
      localStorage.setItem("sentinel_tour_seen", "true")
      if (onFinish) onFinish()
    }
  }

  return (
    <Joyride
      steps={TOUR_STEPS}
      run={run}
      continuous
      showSkipButton
      showProgress
      callback={handleJoyrideCallback}
      styles={{
        options: {
          arrowColor: "#3D1F0B",
          backgroundColor: "#3D1F0B",
          overlayColor: "rgba(30, 15, 5, 0.65)",
          primaryColor: "#A85B18",
          textColor: "#FFFFFF",
          zIndex: 10000,
        },
        tooltip: {
          borderRadius: "16px",
          border: "1px solid #522D16",
          boxShadow: "0 20px 30px -5px rgba(61, 31, 11, 0.4)",
          padding: "20px",
          fontSize: "13px",
        },
        tooltipContainer: {
          textAlign: "left",
        },
        buttonNext: {
          backgroundColor: "#A85B18",
          color: "#FFFFFF",
          borderRadius: "8px",
          fontWeight: "600",
          fontSize: "12px",
          padding: "8px 16px",
          outline: "none",
        },
        buttonBack: {
          color: "#E6D6B8",
          marginRight: "10px",
          fontSize: "12px",
        },
        buttonSkip: {
          color: "#D98324",
          fontSize: "12px",
        },
      }}
    />
  )
}
