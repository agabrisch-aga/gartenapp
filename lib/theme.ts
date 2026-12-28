export const themes = [
  {
    id: "klar",
    label: "Klar & modern",
    description: "Helle Karten, klare Navigation und frische Grüntöne.",
    color: "#173f35",
  },
  {
    id: "editorial",
    label: "Warm & editorial",
    description: "Cremefarbene Flächen, Serifenschrift und botanische Akzente.",
    color: "#263e32",
  },
  {
    id: "fokus",
    label: "Fokussiert & kompakt",
    description: "Ruhige Flächen, kompakte Abstände und kräftige Grüntöne.",
    color: "#102e27",
  },
] as const;

export type ThemeId = (typeof themes)[number]["id"];

export const defaultTheme: ThemeId = "klar";
export const themeStorageKey = "garten-theme";

export const themeColors: Record<ThemeId, string> = {
  klar: "#173f35",
  editorial: "#263e32",
  fokus: "#102e27",
};

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && themes.some((theme) => theme.id === value);
}

export function parseTheme(value: unknown): ThemeId {
  return isThemeId(value) ? value : defaultTheme;
}
