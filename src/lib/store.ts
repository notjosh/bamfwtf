import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import type * as z from "zod";
import { lagDays } from "./dates.ts";
import { type Current, CurrentSchema, type Entry, type History, HistorySchema } from "./schemas.ts";

const API_DIR = new URL("../../public/api/", import.meta.url);
const HISTORY_FILE = new URL("history.json", API_DIR);
const CURRENT_FILE = new URL("current.json", API_DIR);

async function readJson<T>(file: URL, schema: z.ZodType<T>): Promise<T | undefined> {
  if (!existsSync(file)) {
    return undefined;
  }
  return schema.parse(JSON.parse(await readFile(file, "utf8")));
}

async function writeJson<T>(file: URL, schema: z.ZodType<T>, data: T): Promise<void> {
  await mkdir(API_DIR, { recursive: true });
  await writeFile(file, `${JSON.stringify(schema.parse(data), null, 2)}\n`);
}

export async function readHistory(): Promise<History> {
  return (await readJson(HISTORY_FILE, HistorySchema)) ?? { entries: [] };
}

export async function writeHistory(history: History): Promise<void> {
  await writeJson(HISTORY_FILE, HistorySchema, history);
}

export async function readCurrent(): Promise<Current | undefined> {
  return readJson(CURRENT_FILE, CurrentSchema);
}

export async function writeCurrent(entry: Entry, updatedAt: Temporal.Instant): Promise<void> {
  await writeJson(CURRENT_FILE, CurrentSchema, { entry, updatedAt: toTimestamp(updatedAt) });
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

/** Sorts by recordedAt and drops repeats of an unchanged date, keeping the earliest recording. */
export function collapseEntries(entries: Entry[]): Entry[] {
  const sorted = entries.toSorted((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  return sorted.filter((entry, i) => i === 0 || entry.date !== sorted[i - 1].date);
}
