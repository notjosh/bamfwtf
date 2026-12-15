import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CurrentSchema, EntrySchema, HistorySchema } from "./schemas.ts";

const entry = {
  date: "2026-10-19",
  recordedAt: "2026-12-15T17:17:00Z",
  lag: 57,
  source: "scrape",
};

describe("EntrySchema", () => {
  it("accepts a valid entry", () => {
    assert.deepEqual(EntrySchema.parse(entry), entry);
  });

  it("rejects a lag that does not match the dates", () => {
    assert.throws(() => EntrySchema.parse({ ...entry, lag: 50 }));
  });

  it("rejects malformed dates", () => {
    assert.throws(() => EntrySchema.parse({ ...entry, date: "19.10.2026" }));
    assert.throws(() => EntrySchema.parse({ ...entry, recordedAt: "2026-12-15" }));
  });

  it("rejects fractional seconds", () => {
    assert.throws(() => EntrySchema.parse({ ...entry, recordedAt: "2026-12-15T17:17:00.123Z" }));
  });

  it("rejects unknown sources", () => {
    assert.throws(() => EntrySchema.parse({ ...entry, source: "guess" }));
  });
});

describe("HistorySchema", () => {
  it("rejects entries out of recordedAt order", () => {
    const earlier = { date: "2026-10-12", recordedAt: "2026-12-08T12:00:00Z", lag: 57, source: "scrape" };
    assert.doesNotThrow(() => HistorySchema.parse({ entries: [earlier, entry] }));
    assert.throws(() => HistorySchema.parse({ entries: [entry, earlier] }));
  });
});

describe("CurrentSchema", () => {
  it("wraps an entry with updatedAt", () => {
    assert.doesNotThrow(() => CurrentSchema.parse({ entry, updatedAt: "2026-12-15T18:00:00Z" }));
    assert.throws(() => CurrentSchema.parse({ entry }));
    assert.throws(() => CurrentSchema.parse({ ...entry, updatedAt: "2026-12-15T18:00:00Z" }));
  });
});
