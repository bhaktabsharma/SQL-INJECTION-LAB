import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Professional security-console palette — deep slate/navy, not black.
        surface: {
          950: "#0d1420", // page background
          900: "#131c2b", // panel background
          800: "#1b2637", // card background
          700: "#26334a", // hover / raised
          600: "#374763", // borders
        },
        ink: {
          100: "#e8edf5", // primary text
          300: "#aab8cc", // secondary text
          500: "#6f7f97", // muted text
        },
        signal: {
          teal: "#4fc3b0",   // primary accent (links, active states)
          blue: "#5b8def",   // info / in-progress
          amber: "#e2a13c",  // caution / hints / difficulty mid-tier
          red: "#e0616b",    // errors / failed attempts only
          green: "#5cb87a",  // success / completion
        },
        difficulty: {
          beginner: "#5cb87a",
          intermediate: "#5b8def",
          advanced: "#e2a13c",
          expert: "#e0616b",
          pro: "#b17ce0",
        },
      },
      fontFamily: {
        sans: ["'Inter'", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "'Fira Code'", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
