import { describe, expect, it } from "vitest";
import { CurrentSchema, EntrySchema, HistorySchema } from "./schemas.ts";

const entry = {
  date: "2026-10-19",
  recordedAt: "2026-12-15T17:17:00Z",
  lag: 57,
  source: "scrape",
};

describe("EntrySchema", () => {
  it("accepts a valid entry", () => {
    expect(EntrySchema.parse(entry)).toEqual(entry);
  });

  it.each([
    ["a lag that doesn't match the dates", { lag: 50 }],
    ["a non-ISO date", { date: "19.10.2026" }],
    ["a recordedAt without a time", { recordedAt: "2026-12-15" }],
    ["fractional seconds", { recordedAt: "2026-12-15T17:17:00.123Z" }],
    ["an unknown source", { source: "guess" }],
  ])("rejects %s", (_, override) => {
    expect(() => EntrySchema.parse({ ...entry, ...override })).toThrow();
  });
});

describe("HistorySchema", () => {
  const updatedAt = "2026-12-15T18:00:00Z";

  it("rejects entries out of recordedAt order", () => {
    const earlier = { date: "2026-10-12", recordedAt: "2026-12-08T12:00:00Z", lag: 57, source: "scrape" };
    expect(() => HistorySchema.parse({ updatedAt, entries: [earlier, entry] })).not.toThrow();
    expect(() => HistorySchema.parse({ updatedAt, entries: [entry, earlier] })).toThrow();
  });

  it("requires updatedAt", () => {
    expect(() => HistorySchema.parse({ entries: [entry] })).toThrow();
  });
});

describe("CurrentSchema", () => {
  it("wraps an entry with updatedAt", () => {
    expect(() => CurrentSchema.parse({ entry, updatedAt: "2026-12-15T18:00:00Z" })).not.toThrow();
    expect(() => CurrentSchema.parse({ entry })).toThrow();
    expect(() => CurrentSchema.parse({ ...entry, updatedAt: "2026-12-15T18:00:00Z" })).toThrow();
  });
});
