import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";

export function today() {
  return format(new Date(), "yyyy-MM-dd");
}

export function formatDate(value: string) {
  return format(parseISO(value), "dd.MM.yyyy", { locale: de });
}
