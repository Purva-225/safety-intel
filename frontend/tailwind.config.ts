import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        base: "#0a0a12",
        panel: "#12121f",
        panel2: "#191926",
        line: "#262636",
        ink: "#e7e7f0",
        muted: "#8d8da8",
        violet: "#7c5cff",
        violetdim: "#3a2f6b",
        safe: "#2dd4a7",
        warn: "#f5b13d",
        crit: "#ff4d5e",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(124,92,255,0.25), 0 8px 40px rgba(124,92,255,0.12)",
        critglow: "0 0 0 1px rgba(255,77,94,0.4), 0 0 30px rgba(255,77,94,0.25)",
      },
      keyframes: {
        pulseRing: {
          "0%": { boxShadow: "0 0 0 0 rgba(255,77,94,0.5)" },
          "70%": { boxShadow: "0 0 0 14px rgba(255,77,94,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(255,77,94,0)" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(400%)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        pulseRing: "pulseRing 1.6s infinite",
        scan: "scan 3s linear infinite",
        fadeUp: "fadeUp 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;
