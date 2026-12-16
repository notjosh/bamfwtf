import { errorMessage } from "../lib/errors.ts";
import { ParseError, parseProcessedThrough } from "../lib/parse.ts";
import type { Entry } from "../lib/schemas.ts";
import { collapseEntries, makeEntry, readHistory, writeHistory } from "../lib/store.ts";
import { fetchSnapshot, listSnapshots, snapshotUrl, timestampToInstant } from "../lib/wayback.ts";

const timestamps = await listSnapshots();
console.log(`found ${timestamps.length} wayback snapshots`);

const waybackEntries: Entry[] = [];
let failures = 0;
let withoutDate = 0;

for (const [i, timestamp] of timestamps.entries()) {
  const label = `[${i + 1}/${timestamps.length}] ${timestamp}`;
  let html: string;
  try {
    html = await fetchSnapshot(timestamp);
  } catch (error) {
    failures++;
    console.warn(`${label} fetch failed: ${errorMessage(error)}`);
    continue;
  }

  try {
    const date = parseProcessedThrough(html);
    waybackEntries.push(makeEntry(date, timestampToInstant(timestamp), "wayback", snapshotUrl(timestamp)));
    console.log(`${label} ${date}`);
  } catch (error) {
    if (!(error instanceof ParseError) && !(error instanceof RangeError)) {
      throw error;
    }
    withoutDate++;
    console.log(`${label} skipped: ${error.message}`);
  }
}

const history = await readHistory();
const scraped = history?.entries.filter((entry) => entry.source === "scrape") ?? [];
const entries = collapseEntries([...waybackEntries, ...scraped]);

// before the first scrape, the newest snapshot is the last time anything confirmed the date
const updatedAt = history?.updatedAt ?? entries.at(-1)?.recordedAt;
if (!updatedAt) {
  throw new Error("No snapshots had a date, nothing to write");
}
await writeHistory(entries, Temporal.Instant.from(updatedAt));

console.log(`wrote ${entries.length} entries (${waybackEntries.length} snapshots parsed, ${withoutDate} without a date)`);

if (failures > 0) {
  console.error(`${failures} snapshots failed to download, re-run to retry, cached ones are skipped`);
  process.exitCode = 1;
}
