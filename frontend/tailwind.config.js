/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        darkest: "#3D1F0B",
        cocoa: "#3D1F0B",
        primary: "#A85B18",
        caramel: "#A85B18",
        accent: "#D98324",
        amber: "#D98324",
        light: "#F2E6C9",
        cream: "#F2E6C9",
        canvas: "#FAFAFA",
        surface: "#F2E6C9",
        panel: "#F5ECD7",
        line: "#E4D5B7",
        ink: "#1A1A1A",
        muted: "#66574D",
        "text-dark": "#1A1A1A",
        "text-light": "#FFFFFF",
        danger: "#C23B22",
        warning: "#D98324",
        success: "#2E7D32"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "SFMono-Regular", "Consolas", "monospace"]
      },
      boxShadow: {
        truffle: "0 4px 20px rgba(61, 31, 11, 0.08)",
        lift: "0 12px 32px rgba(61, 31, 11, 0.12)",
        critical: "0 0 20px rgba(194, 59, 34, 0.25)"
      },
      transitionTimingFunction: {
        custom: "cubic-bezier(.22, 1, .36, 1)"
      }
    }
  },
  plugins: []
}
