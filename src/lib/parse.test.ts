import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { ParseError, parseProcessedThrough } from "./parse.ts";

const FIXTURES = new URL("../../test/fixtures/", import.meta.url);

/**
 * `expected: null` means the page has no date.
 */
const fixtures: { file: string; expected: string | null; note: string }[] = [
  { file: "wayback-20221006135945.html", expected: null, note: "before BAMF published the date" },
  { file: "wayback-20230525172327.html", expected: "2022-12-27", note: "plain text, 'werden ... ausgewertet'" },
  { file: "wayback-20230822061255.html", expected: "2023-06-12", note: "'werden ... ausgewertet', date in <strong>" },
  { file: "wayback-20240617234522.html", expected: "2024-05-09", note: "space before <strong>" },
  { file: "wayback-20241224170436.html", expected: "2024-11-06", note: "'wertet das Bundesamt', space inside <strong>" },
  { file: "live-2026-12-15.html", expected: "2026-10-19", note: "'wertet das Bundesamt', date in <strong>" },
];

describe("parseProcessedThrough fixtures", () => {
  for (const { file, expected, note } of fixtures) {
    it(`${file} (${note})`, async () => {
      const html = await readFile(new URL(file, FIXTURES), "utf8");
      if (expected === null) {
        assert.throws(() => parseProcessedThrough(html), ParseError);
      } else {
        assert.equal(parseProcessedThrough(html).toString(), expected);
      }
    });
  }
});

describe("parseProcessedThrough markup variants", () => {
  const cases: [string, string][] = [
    ["<p>Aktuell werden Tests bis Prüfungsdatum 27.12.2022 ausgewertet.</p>", "2022-12-27"],
    ["<p>Aktuell werden Tests bis Prüfungsdatum <strong>12.06.2023</strong> ausgewertet.</p>", "2023-06-12"],
    ["<p>Aktuell wertet das Bundesamt Tests bis Prüfungsdatum<strong> 06.11.2024</strong> aus.</p>", "2024-11-06"],
    ["<p>Prüfungsdatum\n  <strong>\n 19.10.2026 </strong></p>", "2026-10-19"],
  ];

  for (const [html, expected] of cases) {
    it(JSON.stringify(html), () => {
      assert.equal(parseProcessedThrough(html).toString(), expected);
    });
  }

  it("uses the first paragraph that mentions Prüfungsdatum", () => {
    const html = "<p>Prüfungsdatum 01.02.2025</p><p>Prüfungsdatum 03.04.2025</p>";
    assert.equal(parseProcessedThrough(html).toString(), "2025-02-01");
  });

  it("rejects impossible dates", () => {
    assert.throws(() => parseProcessedThrough("<p>Prüfungsdatum 31.02.2025</p>"), ParseError);
  });

  it("rejects a paragraph without a date", () => {
    assert.throws(() => parseProcessedThrough("<p>Prüfungsdatum folgt</p>"), ParseError);
  });
});
