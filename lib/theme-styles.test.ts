import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

const css = readSource("app/globals.css");
const tailwindConfig = readSource("tailwind.config.ts");

function themeBlock(selector: string) {
  const start = css.indexOf(selector);
  if (start < 0) {
    throw new Error(`Theme-Block fehlt: ${selector}`);
  }
  return css.slice(start, css.indexOf("}", start));
}

describe("Theme-Stile", () => {
  it("definiert für jedes Theme Typografie und Layout-Tokens", () => {
    const tokens = [
      "--body",
      "--font-sans",
      "--sidebar",
      "--gap",
      "--panel-radius",
      "--panel-padding",
      "--hero-radius",
      "--app-padding",
    ];

    for (const selector of [":root", '[data-theme="editorial"]', '[data-theme="fokus"]']) {
      const block = themeBlock(selector);
      for (const token of tokens) {
        expect(block, `${selector} ${token}`).toContain(token);
      }
    }

    expect(themeBlock(":root")).toContain("--sidebar: 232px");
    expect(themeBlock('[data-theme="editorial"]')).toContain("--body: Georgia");
    expect(themeBlock('[data-theme="fokus"]')).toContain("--sidebar: 200px");
  });

  it("verdrahtet die Tokens mit den gemeinsamen UI- und Layout-Komponenten", () => {
    const components = [
      "components/ui/panel.tsx",
      "components/ui/button.tsx",
      "components/ui/form-controls.tsx",
      "components/layout/sidebar.tsx",
      "components/layout/header.tsx",
      "components/providers/auth-gate.tsx",
      "components/garden/dashboard.tsx",
    ].map(readSource).join("\n");

    for (const token of [
      "rounded-panel",
      "rounded-control",
      "rounded-hero",
      "p-theme-panel",
      "p-theme-app",
      "gap-theme-section",
      "w-sidebar",
      "min-h-header",
      "min-h-hero",
    ]) {
      expect(components).toContain(token);
    }

    expect(tailwindConfig).toContain('"theme-app": "var(--app-padding)"');
    expect(tailwindConfig).toContain('panel: "var(--panel-radius)"');
    expect(tailwindConfig).toContain('sidebar: "var(--sidebar)"');
  });
});
