import { describe, expect, it } from "vitest";
import { errorMessage } from "./errors.ts";

describe("errorMessage", () => {
  it.each([
    ["an error", new Error("boom"), "boom"],
    ["a thrown string", "boom", "boom"],
    ["a cause", new Error("outer", { cause: new Error("inner") }), "outer (inner)"],
    [
      "nested causes, skipping the middle",
      new Error("outer", { cause: new TypeError("fetch failed", { cause: new Error("read ECONNRESET") }) }),
      "outer (read ECONNRESET)",
    ],
    ["a cause that isn't an error", new Error("outer", { cause: "inner" }), "outer (inner)"],
  ])("handles %s", (_, error, expected) => {
    expect(errorMessage(error)).toBe(expected);
  });
});
