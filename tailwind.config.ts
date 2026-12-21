import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#f4f1e8",
        "paper-deep": "#e9e4d8",
        forest: "#173f35",
        "forest-soft": "#285548",
        sage: "#a8b5a2",
        "sage-light": "#e7ebdd",
        terracotta: "#c96f4a",
        "terracotta-dark": "#a55335",
        "terracotta-light": "#f8e9df",
        gold: "#d9a441",
        ink: "#20302b",
        muted: "#6f7972",
        line: "#d8d2c4",
        white: "#fffdf8",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
