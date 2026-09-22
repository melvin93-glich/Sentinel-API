/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#090b10",
        surface: "#10131a",
        panel: "#151924",
        line: "#252b39",
        ink: "#eef3ff",
        muted: "#8d96a9",
        accent: "#5ea0ff",
        cyan: "#46d9e8",
        danger: "#ff5b6e",
        warning: "#ffbd59",
        success: "#56d98e"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "SFMono-Regular", "Consolas", "monospace"]
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(94,160,255,.18), 0 18px 50px rgba(0,0,0,.28)",
        critical: "0 0 28px rgba(255,91,110,.22)"
      },
      keyframes: {
        pulseRisk: { "0%, 100%": { opacity: "0.55" }, "50%": { opacity: "1" } },
        scan: { "0%": { transform: "translateX(-110%)" }, "100%": { transform: "translateX(220%)" } },
        rise: { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } }
      },
      animation: {
        "pulse-risk": "pulseRisk 1.5s ease-in-out infinite",
        scan: "scan 3.8s linear infinite",
        rise: "rise .35s ease-out both"
      }
    }
  },
  plugins: []
}
