export const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function isValidApiKey(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  const length = value.trim().length;
  return length >= 10 && length <= 200;
}

export function isSupportedImageType(type: string) {
  return (SUPPORTED_IMAGE_TYPES as readonly string[]).includes(type);
}

export function isValidImageSize(size: number) {
  return size > 0 && size <= MAX_IMAGE_SIZE_BYTES;
}

export function extractAnalysisText(content: unknown): string | null {
  if (typeof content === "string") {
    return content.trim() || null;
  }

  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        if (typeof part === "object" && part !== null && "type" in part && "text" in part) {
          const candidate = part as { type?: unknown; text?: unknown };
          return candidate.type === "text" && typeof candidate.text === "string"
            ? candidate.text
            : "";
        }
        return "";
      })
      .filter((part) => part.length > 0)
      .join("\n")
      .trim();
    return text || null;
  }

  return null;
}
