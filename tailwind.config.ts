import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        amoled: "#050505",
        surface: {
          DEFAULT: "#0c0d10",
          elevated: "#121419",
          glass: "rgba(255, 255, 255, 0.045)",
          hover: "rgba(255, 255, 255, 0.08)",
        },
        mint: {
          DEFAULT: "#2EE59D",
          dim: "rgba(46, 229, 157, 0.14)",
          glow: "rgba(46, 229, 157, 0.38)",
        },
        danger: "#FF5D73",
        gold: "#FFC24D",
        sky: "#38BDF8",
        coral: "#FF5C8A",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        glass: "inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 0 rgba(255,255,255,0.03), 0 16px 40px -16px rgba(0,0,0,0.85)",
        "glass-hover": "inset 0 1px 0 rgba(255,255,255,0.22), 0 20px 48px -16px rgba(0,0,0,0.9), 0 0 0 1px rgba(46,229,157,0.18)",
        mint: "0 0 24px rgba(46, 229, 157, 0.25)",
      },
      animation: {
        shimmer: "shimmer 1.8s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "fade-up": "fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "pulse-dot": "pulseDot 2s ease-in-out infinite",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.18)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
