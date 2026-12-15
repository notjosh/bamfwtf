import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { lagDays } from "./dates.ts";
import { type Entry, type History, HistorySchema } from "./schemas.ts";

const HISTORY_FILE = new URL("../../data/history.json", import.meta.url);

export async function readHistory(): Promise<History | undefined> {
  if (!existsSync(HISTORY_FILE)) {
    return undefined;
  }
  return HistorySchema.parse(JSON.parse(await readFile(HISTORY_FILE, "utf8")));
}

export async function writeHistory(entries: Entry[], updatedAt: Temporal.Instant): Promise<void> {
  const history = HistorySchema.parse({ updatedAt: toTimestamp(updatedAt), entries });
  await mkdir(new URL(".", HISTORY_FILE), { recursive: true });
  await writeFile(HISTORY_FILE, `${JSON.stringify(history, null, 2)}\n`);
}

function toTimestamp(instant: Temporal.Instant): string {
  return instant.toString({ smallestUnit: "second" });
}

export function makeEntry(
  date: Temporal.PlainDate,
  recordedAt: Temporal.Instant,
  source: Entry["source"],
  snapshot?: string,
): Entry {
  const lag = lagDays(date, recordedAt);
  if (lag < 0) {
    throw new RangeError(`date ${date} is after the recording date ${recordedAt}`);
  }
  return { date: date.toString(), recordedAt: toTimestamp(recordedAt), lag, source, snapshot };
}

/** sorts by `recordedAt` and drops repeats of an unchanged date, keeping the earliest recording */
export function collapseEntries(entries: Entry[]): Entry[] {
  const sorted = entries.toSorted((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  return sorted.filter((entry, i) => i === 0 || entry.date !== sorted[i - 1].date);
}
