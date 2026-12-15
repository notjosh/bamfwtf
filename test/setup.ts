import { expect } from "vitest";

// temporal objects keep their values in internal slots, so toEqual would treat any two as equal
expect.addEqualityTesters([
  (a, b) => {
    if (a instanceof Temporal.PlainDate && b instanceof Temporal.PlainDate) {
      return a.equals(b);
    }
    if (a instanceof Temporal.Instant && b instanceof Temporal.Instant) {
      return a.equals(b);
    }
    return undefined;
  },
]);
