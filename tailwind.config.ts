import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#070707",
          900: "#0A0A0A",
          850: "#0F0F0F",
          800: "#141414",
          700: "#1C1C1C",
          600: "#262626",
          500: "#333333",
        },
        gold: {
          200: "#F7E3A1",
          300: "#F0C75E",
          400: "#E9B94D",
          500: "#D4A017",
          600: "#B8860B",
          700: "#8C6508",
        },
        royal: {
          400: "#E31B3B",
          500: "#C8102E",
          600: "#A50D26",
          700: "#7E0A1C",
        },
        ivory: "#F5F1E8",
        stone2: "#9C9488",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        gold: "0 0 0 1px rgba(212,160,23,0.35), 0 8px 30px rgba(0,0,0,0.5)",
        card: "0 10px 40px rgba(0,0,0,0.45)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        fadeUp: "fadeUp 0.6s ease both",
        shimmer: "shimmer 2.6s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
