import { differenceInCalendarDays, parseISO } from "date-fns";
import { today } from "./dates";

export type SeedStatus = "expired" | "soon" | "ok" | "unknown";

export function getSeedStatus(expiry: string | null, currentDate = today()): SeedStatus {
  if (!expiry) {
    return "unknown";
  }

  const days = differenceInCalendarDays(parseISO(expiry), parseISO(currentDate));

  if (days < 0) {
    return "expired";
  }

  if (days <= 30) {
    return "soon";
  }

  return "ok";
}
