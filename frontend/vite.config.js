import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
  plugins: [react()],
  build: {
    // Recharts is intentionally isolated in a vendor chunk; its minified
    // size is expected to exceed Vite's conservative default warning threshold.
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["recharts", "@xyflow/react"],
          motion: ["framer-motion"],
          network: ["axios", "socket.io-client"],
          icons: ["lucide-react"],
        },
      },
    },
  },
})
