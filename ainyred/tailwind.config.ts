import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          950: "#061A3A",
          900: "#0A2A5E",
          800: "#0D3B7C",
          700: "#1350A6",
          600: "#1D64C8",
          500: "#2F80ED",
          400: "#5B9BF5",
          300: "#93BEF9",
          200: "#C7DDFB",
          100: "#E3EEFD",
          50: "#F0F6FE"
        },
        canvas: "#F2F6FC",
        ink: "#0F172A",
        muted: "#64748B",
        line: "#E2E8F0",
        satellite: "#2563EB",
        cyan: {
          300: "#67E8F9",
          400: "#22D3EE",
          500: "#06B6D4"
        },
        success: { DEFAULT: "#16A34A", soft: "#DCFCE7", ink: "#14532D" },
        warning: { DEFAULT: "#EAB308", soft: "#FEF9C3", ink: "#713F12" },
        danger: { DEFAULT: "#DC2626", soft: "#FEE2E2", ink: "#7F1D1D" },
        unverified: "#94A3B8",
        premium: "#CA8A04",
        navy: {
          950: "#050B1C",
          900: "#081226",
          850: "#0B1830",
          800: "#0E1F3D"
        }
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif"
        ]
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
        "3xl": "20px"
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.12)",
        lift: "0 16px 40px -16px rgba(6, 26, 58, 0.35)",
        insetline: "inset 0 0 0 1px rgba(226, 232, 240, 0.9)"
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        },
        "toast-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" }
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" }
        },
        pulseRing: {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" }
        },
        "alert-pop": {
          "0%": { transform: "scale(0.9)", opacity: "0" },
          "60%": { transform: "scale(1.03)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" }
        }
      },
      animation: {
        "fade-in": "fade-in 220ms ease-out",
        "toast-in": "toast-in 220ms ease-out",
        pulseRing: "pulseRing 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "alert-pop": "alert-pop 260ms ease-out"
      }
    }
  },
  plugins: []
};

export default config;
