import { describe, expect, it } from "vitest";
import { defaultTheme, isThemeId, parseTheme, themes } from "./theme";

describe("Theme-Definitionen", () => {
  it("bietet die drei Designstudien an", () => {
    expect(themes.map((theme) => theme.id)).toEqual(["klar", "editorial", "fokus"]);
  });

  it("akzeptiert nur bekannte Theme-IDs", () => {
    expect(isThemeId("editorial")).toBe(true);
    expect(isThemeId("unbekannt")).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });

  it("verwendet bei ungültigen gespeicherten Werten das Standarddesign", () => {
    expect(parseTheme("fokus")).toBe("fokus");
    expect(parseTheme("unbekannt")).toBe(defaultTheme);
    expect(parseTheme(null)).toBe(defaultTheme);
  });
});
