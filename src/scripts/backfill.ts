import { ParseError, parseProcessedThrough } from "../lib/parse.ts";
import type { Entry } from "../lib/schemas.ts";
import { collapseEntries, makeEntry, readCurrent, readHistory, writeCurrent, writeHistory } from "../lib/store.ts";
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
    console.warn(`${label} fetch failed: ${error}`);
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
const scraped = history.entries.filter((entry) => entry.source === "scrape");
history.entries = collapseEntries([...waybackEntries, ...scraped]);
await writeHistory(history);

const current = await readCurrent();
const latest = history.entries.at(-1);
if (current && latest) {
  await writeCurrent(latest, Temporal.Instant.from(current.updatedAt));
}

console.log(`wrote ${history.entries.length} entries (${waybackEntries.length} snapshots parsed, ${withoutDate} without a date)`);

if (failures > 0) {
  console.error(`${failures} snapshots failed to download, re-run to retry, cached ones are skipped`);
  process.exitCode = 1;
}
