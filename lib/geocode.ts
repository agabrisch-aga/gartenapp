export type Coordinates = {
  lat: number;
  lon: number;
};

function parsePair(value: string): Coordinates | null {
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) {
    return null;
  }

  const lat = Number(match[1]);
  const lon = Number(match[2]);

  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return null;
  }

  return { lat, lon };
}

export function isUrlInput(input: string) {
  return /^(https?:\/\/|www\.|geo:|maps\.google)/i.test(input.trim());
}

function normalizeUrl(input: string) {
  return /^https?:\/\//i.test(input) ? input : `https://${input}`;
}

export function parseCoordinates(input: string): Coordinates | null {
  const value = input.trim();
  const direct = parsePair(value);
  if (direct) {
    return direct;
  }

  const geo = value.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (geo) {
    return parsePair(`${geo[1]},${geo[2]}`);
  }

  const at = value.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (at) {
    return parsePair(`${at[1]},${at[2]}`);
  }

  if (isUrlInput(value)) {
    try {
      const url = new URL(normalizeUrl(value));
      for (const key of ["q", "ll", "query"]) {
        const param = url.searchParams.get(key);
        if (param) {
          const parsed = parsePair(param);
          if (parsed) {
            return parsed;
          }
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function extractPlaceName(input: string): string | null {
  if (!isUrlInput(input)) {
    return null;
  }

  try {
    const url = new URL(normalizeUrl(input.trim()));
    const place = url.searchParams.get("q") ?? url.searchParams.get("query");

    if (place && !parsePair(place)) {
      return place;
    }
  } catch {
    return null;
  }

  return null;
}
