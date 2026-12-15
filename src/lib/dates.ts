export function berlinDate(instant: Temporal.Instant): Temporal.PlainDate {
  return instant.toZonedDateTimeISO("Europe/Berlin").toPlainDate();
}

export function lagDays(date: Temporal.PlainDate, recordedAt: Temporal.Instant): number {
  return date.until(berlinDate(recordedAt), { largestUnit: "days" }).days;
}
