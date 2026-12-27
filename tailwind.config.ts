import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F4F6F2",
        "paper-deep": "#E9EEE6",
        forest: "#173F35",
        "forest-soft": "#426859",
        sage: "#DCE8D5",
        "sage-light": "#EDF3E8",
        terracotta: "#B85C3E",
        "terracotta-dark": "#954229",
        "terracotta-light": "#F5E7E1",
        gold: "#D9AE5F",
        ink: "#193229",
        muted: "#64736A",
        line: "#DCE3D8",
        white: "#FFFFFF",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["Georgia", "Times New Roman", "serif"],
      },
      borderRadius: {
        DEFAULT: "12px",
      },
    },
  },
  plugins: [],
};

export default config;
