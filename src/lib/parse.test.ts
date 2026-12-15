import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { ParseError, parseProcessedThrough } from "./parse.ts";

const FIXTURES = new URL("../../test/fixtures/", import.meta.url);

const read = (file: string) => readFile(new URL(file, FIXTURES), "utf8");

describe("parseProcessedThrough fixtures", () => {
  it.each([
    { file: "wayback-20230525172327.html", expected: "2022-12-27", note: "plain text, 'werden ... ausgewertet'" },
    { file: "wayback-20230822061255.html", expected: "2023-06-12", note: "'werden ... ausgewertet', date in <strong>" },
    { file: "wayback-20240617234522.html", expected: "2024-05-09", note: "space before <strong>" },
    { file: "wayback-20241224170436.html", expected: "2024-11-06", note: "'wertet das Bundesamt', space inside <strong>" },
    { file: "live-2026-12-15.html", expected: "2026-10-19", note: "'wertet das Bundesamt', date in <strong>" },
  ])("$file ($note)", async ({ file, expected }) => {
    expect(parseProcessedThrough(await read(file)).toString()).toBe(expected);
  });

  it.each([{ file: "wayback-20221006135945.html", note: "before BAMF published the date" }])(
    "$file ($note) has no date",
    async ({ file }) => {
      const html = await read(file);
      expect(() => parseProcessedThrough(html)).toThrow(ParseError);
    },
  );
});

describe("parseProcessedThrough markup variants", () => {
  it.each([
    ["<p>Aktuell werden Tests bis Prüfungsdatum 27.12.2022 ausgewertet.</p>", "2022-12-27"],
    ["<p>Aktuell werden Tests bis Prüfungsdatum <strong>12.06.2023</strong> ausgewertet.</p>", "2023-06-12"],
    ["<p>Aktuell wertet das Bundesamt Tests bis Prüfungsdatum<strong> 06.11.2024</strong> aus.</p>", "2024-11-06"],
    ["<p>Prüfungsdatum\n  <strong>\n 19.10.2026 </strong></p>", "2026-10-19"],
  ])("%j", (html, expected) => {
    expect(parseProcessedThrough(html).toString()).toBe(expected);
  });

  it("uses the first paragraph that mentions Prüfungsdatum", () => {
    const html = "<p>Prüfungsdatum 01.02.2025</p><p>Prüfungsdatum 03.04.2025</p>";
    expect(parseProcessedThrough(html).toString()).toBe("2025-02-01");
  });

  it.each([
    ["an impossible date", "<p>Prüfungsdatum 31.02.2025</p>"],
    ["a paragraph without a date", "<p>Prüfungsdatum folgt</p>"],
  ])("rejects %s", (_, html) => {
    expect(() => parseProcessedThrough(html)).toThrow(ParseError);
  });
});
