export function berlinDate(instant: Temporal.Instant): Temporal.PlainDate {
  return instant.toZonedDateTimeISO("Europe/Berlin").toPlainDate();
}

export function lagDays(date: Temporal.PlainDate, recordedAt: Temporal.Instant): number {
  return date.until(berlinDate(recordedAt), { largestUnit: "days" }).days;
}

export function formatDate(date: Temporal.PlainDate): string {
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
