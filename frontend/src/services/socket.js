import { io } from "socket.io-client"

export const createSocket = (token) => io(import.meta.env.VITE_API_URL || "http://127.0.0.1:5000", {
  auth: { token },
  transports: ["websocket", "polling"],
  reconnectionDelayMax: 5000
})
