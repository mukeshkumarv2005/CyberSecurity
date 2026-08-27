/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          darkest: "#0a0f1d", // Deep slate background
          darker: "#121829",  // Card background
          dark: "#1e293b",    // Border/Interactive elements
          green: "#10b981",   // Low risk / Normal (emerald)
          yellow: "#f59e0b",  // Medium risk / Suspicious (amber)
          orange: "#f97316",  // High risk (orange)
          red: "#ef4444",     // Critical risk (rose/red)
          neon: "#00ffcc",    // System highlight
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'neon-green': '0 0 10px rgba(16, 185, 129, 0.2)',
        'neon-yellow': '0 0 10px rgba(245, 158, 11, 0.2)',
        'neon-orange': '0 0 10px rgba(249, 115, 22, 0.2)',
        'neon-red': '0 0 10px rgba(239, 68, 68, 0.2)',
        'neon-glow': '0 0 15px rgba(0, 255, 204, 0.3)',
      }
    },
  },
  plugins: [],
}
