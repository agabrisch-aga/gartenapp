import { describe, expect, it } from "vitest";
import { extractPlaceName, parseCoordinates } from "./geocode";

describe("parseCoordinates", () => {
  it("liest direkte Koordinaten", () => {
    expect(parseCoordinates("49.0069, 8.4037")).toEqual({ lat: 49.0069, lon: 8.4037 });
  });

  it("liest Maps-Links mit @-Koordinaten", () => {
    expect(
      parseCoordinates("https://www.google.com/maps/@49.0069,8.4037,15z"),
    ).toEqual({ lat: 49.0069, lon: 8.4037 });
  });

  it("liest Maps-Links mit ll-Parameter", () => {
    expect(parseCoordinates("https://maps.google.com/?ll=49.0069,8.4037")).toEqual({
      lat: 49.0069,
      lon: 8.4037,
    });
  });

  it("liest geo-URIs", () => {
    expect(parseCoordinates("geo:49.0069,8.4037")).toEqual({ lat: 49.0069, lon: 8.4037 });
  });

  it("lehnt ungültige Koordinaten ab", () => {
    expect(parseCoordinates("100,200")).toBeNull();
  });
});

describe("extractPlaceName", () => {
  it("liest Ortsnamen aus Maps-q-Parametern", () => {
    expect(extractPlaceName("https://www.google.com/maps?q=Karlsruhe")).toBe("Karlsruhe");
  });

  it("liefert null für normale Adressen", () => {
    expect(extractPlaceName("Karlsruhe")).toBeNull();
  });
});
