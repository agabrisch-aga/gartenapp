import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#FAF7EF",
        "paper-deep": "#F0EADF",
        forest: "#103B32",
        "forest-soft": "#285548",
        sage: "#E5EDDA",
        "sage-light": "#F0F4E8",
        terracotta: "#A64429",
        "terracotta-dark": "#84331D",
        "terracotta-light": "#F4E4DC",
        gold: "#E8B95F",
        ink: "#132F28",
        muted: "#615849",
        line: "#D7CDBB",
        white: "#FFFCF6",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-source-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        DEFAULT: "10px",
      },
    },
  },
  plugins: [],
};

export default config;
