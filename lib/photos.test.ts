import { describe, expect, it } from "vitest";
import { isValidPhotoSize, MAX_PHOTO_SIZE_BYTES } from "./photos";

describe("isValidPhotoSize", () => {
  it("akzeptiert Bilder bis 2 MB", () => {
    expect(isValidPhotoSize(1)).toBe(true);
    expect(isValidPhotoSize(MAX_PHOTO_SIZE_BYTES)).toBe(true);
  });

  it("lehnt leere und zu große Bilder ab", () => {
    expect(isValidPhotoSize(0)).toBe(false);
    expect(isValidPhotoSize(MAX_PHOTO_SIZE_BYTES + 1)).toBe(false);
  });
});
