import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { collapseEntries, makeEntry } from "./store.ts";

const date = (iso: string) => Temporal.PlainDate.from(iso);
const instant = (iso: string) => Temporal.Instant.from(iso);

describe("makeEntry", () => {
  it("measures lag against the Berlin calendar date", () => {
    // 23:30 UTC on 14 Dec is 00:30 on 15 Dec in Berlin.
    const entry = makeEntry(date("2026-10-19"), instant("2026-12-14T23:30:00Z"), "scrape");
    assert.equal(entry.lag, 57);
  });

  it("rejects a date after the recording", () => {
    assert.throws(() => makeEntry(date("2026-12-20"), instant("2026-12-15T12:00:00Z"), "scrape"), RangeError);
  });

  it("truncates recordedAt to whole seconds", () => {
    const entry = makeEntry(date("2026-10-19"), instant("2026-12-15T18:46:09.999052002Z"), "scrape");
    assert.equal(entry.recordedAt, "2026-12-15T18:46:09Z");
  });
});

describe("collapseEntries", () => {
  it("sorts by recordedAt and keeps the earliest recording of each date", () => {
    const late = makeEntry(date("2026-10-12"), instant("2026-12-10T12:00:00Z"), "scrape");
    const early = makeEntry(date("2026-10-12"), instant("2026-12-08T12:00:00Z"), "wayback");
    const next = makeEntry(date("2026-10-19"), instant("2026-12-15T12:00:00Z"), "scrape");

    assert.deepEqual(collapseEntries([next, late, early]), [early, next]);
  });

  it("keeps a date that reappears after a different one", () => {
    const a = makeEntry(date("2026-10-12"), instant("2026-12-08T12:00:00Z"), "scrape");
    const b = makeEntry(date("2026-10-19"), instant("2026-12-09T12:00:00Z"), "scrape");
    const c = makeEntry(date("2026-10-12"), instant("2026-12-10T12:00:00Z"), "scrape");

    assert.deepEqual(collapseEntries([a, b, c]), [a, b, c]);
  });
});
