import { describe, expect, it } from "vitest";
import { estimate } from "./estimate.ts";
import { makeEntry } from "./store.ts";

const date = (iso: string) => Temporal.PlainDate.from(iso);

// 57 days behind, recorded 15 Dec 2026
const latest = makeEntry(date("2026-10-19"), Temporal.Instant.from("2026-12-15T12:00:00Z"), "scrape");

describe("estimate", () => {
  it.each(["2026-10-19", "2026-09-01"])("says %s is already marked", (mine) => {
    expect(estimate(latest, date(mine))).toEqual({ status: "marked" });
  });

  it("adds the latest lag to the test date", () => {
    expect(estimate(latest, date("2026-11-18"))).toEqual({ status: "pending", date: date("2027-01-14") });
  });
});
