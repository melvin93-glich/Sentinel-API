import { useEffect, useState } from "react"
import { createSocket } from "../services/socket"

const eventNames = ["request_scored", "risk_level_changed", "incident_created", "simulation_status", "honeypot_triggered"]

export function useRealtime(token) {
  const [event, setEvent] = useState(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!token) return undefined
    const socket = createSocket(token)
    socket.on("connect", () => setConnected(true))
    socket.on("disconnect", () => setConnected(false))
    eventNames.forEach((name) => socket.on(name, (payload) => setEvent({ name, payload, receivedAt: Date.now() })))
    return () => socket.disconnect()
  }, [token])

  return { event, connected }
}
