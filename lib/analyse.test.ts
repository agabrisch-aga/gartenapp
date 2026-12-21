import { describe, expect, it } from "vitest";
import {
  extractAnalysisText,
  isValidApiKey,
  isValidImageSize,
  isSupportedImageType,
  MAX_IMAGE_SIZE_BYTES,
} from "./analyse";

describe("isValidApiKey", () => {
  it("akzeptiert einen gültigen Key", () => {
    expect(isValidApiKey("test-key-1234567890")).toBe(true);
  });

  it("lehnt zu kurze oder nicht-textuelle Keys ab", () => {
    expect(isValidApiKey("short")).toBe(false);
    expect(isValidApiKey(null)).toBe(false);
  });
});

describe("Bild-Validierung", () => {
  it("akzeptiert unterstützte Bildtypen", () => {
    expect(isSupportedImageType("image/jpeg")).toBe(true);
    expect(isSupportedImageType("image/png")).toBe(true);
    expect(isSupportedImageType("image/webp")).toBe(true);
    expect(isSupportedImageType("image/gif")).toBe(false);
  });

  it("begrenzt die Bildgröße auf 5 MB", () => {
    expect(isValidImageSize(1)).toBe(true);
    expect(isValidImageSize(MAX_IMAGE_SIZE_BYTES)).toBe(true);
    expect(isValidImageSize(0)).toBe(false);
    expect(isValidImageSize(MAX_IMAGE_SIZE_BYTES + 1)).toBe(false);
  });
});

describe("extractAnalysisText", () => {
  it("extrahiert Text aus String- und Chunk-Antworten", () => {
    expect(extractAnalysisText("Analyse")).toBe("Analyse");
    expect(
      extractAnalysisText([
        { type: "text", text: "Pflanzenart" },
        { type: "image", source: "ignored" },
        { type: "text", text: "Empfehlungen" },
      ]),
    ).toBe("Pflanzenart\nEmpfehlungen");
  });

  it("liefert null für leere oder unbekannte Antworten", () => {
    expect(extractAnalysisText(" ")).toBeNull();
    expect(extractAnalysisText(null)).toBeNull();
    expect(extractAnalysisText([{ type: "image" }])).toBeNull();
  });
});
