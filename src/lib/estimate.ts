import type { Entry } from "./schemas.ts";

type Estimate = { status: "marked" } | { status: "pending"; date: Temporal.PlainDate };

/** assumes BAMF stays as far behind as it was at the latest entry */
export function estimate(latest: Entry, mine: Temporal.PlainDate): Estimate {
  if (Temporal.PlainDate.compare(mine, latest.date) <= 0) {
    return { status: "marked" };
  }
  return { status: "pending", date: mine.add({ days: latest.lag }) };
}
