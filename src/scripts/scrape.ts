import { appendFile } from "node:fs/promises";
import { berlinDate } from "../lib/dates.ts";
import { errorMessage } from "../lib/errors.ts";
import { http } from "../lib/http.ts";
import { PAGE_URL, parseProcessedThrough } from "../lib/parse.ts";
import { makeEntry, readHistory, writeHistory } from "../lib/store.ts";

const now = Temporal.Now.instant();

let html: string;
try {
  html = await http.get(PAGE_URL).text();
} catch (error) {
  console.error(`gave up: ${errorMessage(error)}`);
  process.exit(1);
}
const date = parseProcessedThrough(html);

const history = await readHistory();
const entries = history?.entries ?? [];
const previous = entries.at(-1);
const changed = previous?.date !== date.toString();
const heartbeatDue = !history || !berlinDate(Temporal.Instant.from(history.updatedAt)).equals(berlinDate(now));

if (changed && previous && Temporal.PlainDate.compare(date, previous.date) < 0) {
  console.warn(`processing date moved backwards: ${previous.date} -> ${date}`);
}

let message = `no change, still ${date}`;
if (changed) {
  message = `data: ${previous?.date ?? "none"} -> ${date}`;
} else if (heartbeatDue) {
  message = `data: heartbeat, still ${date}`;
}
console.log(message);

if (changed || heartbeatDue) {
  await writeHistory(changed ? [...entries, makeEntry(date, now, "scrape")] : entries, now);
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `changed=true\nmessage=${message}\n`);
  }
}
