import { describe, expect, it } from "vitest";
import { fillPlaceholders } from "./template.ts";

describe("fillPlaceholders", () => {
  it("fills every placeholder", () => {
    expect(fillPlaceholders("{{lag}} days, up to {{date}}", { lag: "57", date: "19 October 2026" })).toBe(
      "57 days, up to 19 October 2026",
    );
  });

  it("throws on a placeholder without a value", () => {
    expect(() => fillPlaceholders("{{lga}} days", { lag: "57" })).toThrow("No value for {{lga}}");
  });

  it("ignores inherited properties", () => {
    expect(() => fillPlaceholders("{{toString}}", {})).toThrow();
  });
});
