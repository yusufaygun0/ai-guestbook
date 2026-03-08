import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        matrix: {
          green: "#00ff41",
          dim: "#003b00",
          glow: "rgba(0, 255, 65, 0.15)",
        },
      },
      boxShadow: {
        "glow-green": "0 0 20px rgba(0, 255, 65, 0.3)",
        "glow-soft": "0 0 40px rgba(0, 255, 65, 0.1)",
      },
      animation: {
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 20px rgba(0, 255, 65, 0.3)" },
          "50%": { opacity: "0.9", boxShadow: "0 0 30px rgba(0, 255, 65, 0.5)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
