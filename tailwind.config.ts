import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "rgb(var(--paper) / <alpha-value>)",
        "paper-deep": "rgb(var(--paper-deep) / <alpha-value>)",
        forest: "rgb(var(--forest) / <alpha-value>)",
        "forest-soft": "rgb(var(--forest-soft) / <alpha-value>)",
        sage: "rgb(var(--sage) / <alpha-value>)",
        "sage-light": "rgb(var(--sage-light) / <alpha-value>)",
        terracotta: "rgb(var(--clay) / <alpha-value>)",
        "terracotta-dark": "rgb(var(--clay-hover) / <alpha-value>)",
        "terracotta-light": "rgb(var(--clay-light) / <alpha-value>)",
        gold: "rgb(var(--gold) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        white: "rgb(var(--surface) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["Georgia", "Times New Roman", "serif"],
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
      },
    },
  },
  plugins: [],
};

export default config;
