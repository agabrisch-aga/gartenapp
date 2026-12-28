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
        subtle: "rgb(var(--subtle) / <alpha-value>)",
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
      spacing: {
        "theme-gap": "var(--gap)",
        "theme-section": "var(--section-gap)",
        "theme-section-desktop": "var(--section-gap-desktop)",
        "theme-panel": "var(--panel-padding)",
        "theme-panel-desktop": "var(--panel-padding-desktop)",
        "theme-control-x": "var(--control-x)",
        "theme-control-y": "var(--control-y)",
        "theme-button-x": "var(--button-x)",
        "theme-season": "var(--season-padding)",
        "theme-hero": "var(--hero-padding)",
        "theme-hero-desktop": "var(--hero-padding-desktop)",
        "theme-app": "var(--app-padding)",
        "theme-app-desktop": "var(--app-padding-desktop)",
        "theme-app-wide": "var(--app-padding-wide)",
        "theme-gutter": "var(--gutter)",
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
        panel: "var(--panel-radius)",
        control: "var(--control-radius)",
        hero: "var(--hero-radius)",
      },
      minHeight: {
        header: "var(--header-height)",
        hero: "var(--hero-min-height)",
      },
      width: {
        sidebar: "var(--sidebar)",
      },
    },
  },
  plugins: [],
};

export default config;
