import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1440px",
      },
    },
    extend: {
      colors: {
        background: "#F3F3F5",
        foreground: "#1a1c1d",
        primary: {
          DEFAULT: "#2563EB",
          foreground: "#FFFFFF",
          soft: "#EFF6FF",
          container: "#1D4ED8",
        },
        surface: {
          DEFAULT: "#ffffff",
          muted: "#eeeef0",
          container: "#F3F3F5",
        },
        sidebar: {
          DEFAULT: "#f9f9fb",
          border: "transparent",
        },
        text: {
          DEFAULT: "#1a1c1d",
          muted: "#656464",
        },
        success: {
          DEFAULT: "#22C55E",
          soft: "#DCFCE7",
        },
        warning: {
          DEFAULT: "#F59E0B",
          soft: "#FEF3C7",
        },
        danger: {
          DEFAULT: "#EF4444",
          soft: "#FEE2E2",
        },
        border: {
          DEFAULT: "rgba(26,28,29,0.12)",
          subtle: "rgba(26,28,29,0.07)",
        },
      },
      borderRadius: {
        lg: "1rem",
        xl: "1.5rem",
        "2xl": "2rem",
        "3xl": "2.5rem",
      },
      boxShadow: {
        card: "0 4px 60px rgba(26,28,29,0.05)",
        header: "0 8px 40px rgba(26,28,29,0.04)",
        ambient: "0 2px 60px rgba(26,28,29,0.06)",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "var(--font-inter)", "ui-sans-serif", "sans-serif"],
        display: ["var(--font-jakarta)", "ui-sans-serif", "sans-serif"],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateX(-50%) translateY(16px)" },
          "100%": { opacity: "1", transform: "translateX(-50%) translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.3s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
