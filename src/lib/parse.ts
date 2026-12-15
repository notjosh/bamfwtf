import { selectAll } from "css-select";
import { textContent } from "domutils";
import { parseDocument } from "htmlparser2";

export const PAGE_URL =
  "https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Einbuergerung/einbuergerung-node.html";

export class ParseError extends Error {
  override name = "ParseError";
}

/**
 * matches on paragraph text rather than markup, which hasn't always been consistent
 */
export function parseProcessedThrough(html: string): Temporal.PlainDate {
  const text = selectAll("p", parseDocument(html))
    .map((paragraph) => textContent(paragraph).replace(/\s+/g, " ").trim())
    .find((paragraphText) => paragraphText.includes("Prüfungsdatum"));

  if (text === undefined) {
    throw new ParseError("No paragraph mentioning Prüfungsdatum found");
  }

  const match = /(\d{2})\.(\d{2})\.(\d{4})/.exec(text);
  if (!match) {
    throw new ParseError(`No date found in: ${text}`);
  }

  const [, day, month, year] = match.map(Number);
  try {
    return Temporal.PlainDate.from({ year, month, day }, { overflow: "reject" });
  } catch {
    throw new ParseError(`Invalid date in: ${text}`);
  }
}
