import { appendFile } from "node:fs/promises";
import { berlinDate } from "../lib/dates.ts";
import { http } from "../lib/http.ts";
import { PAGE_URL, parseProcessedThrough } from "../lib/parse.ts";
import { makeEntry, readCurrent, readHistory, writeCurrent, writeHistory } from "../lib/store.ts";

const now = Temporal.Now.instant();
const date = parseProcessedThrough(await http.get(PAGE_URL).text());

const history = await readHistory();
const previous = history.entries.at(-1);
const changed = previous?.date !== date.toString();
const entry = changed ? makeEntry(date, now, "scrape") : previous;

if (changed) {
  if (previous && Temporal.PlainDate.compare(date, previous.date) < 0) {
    console.warn(`processing date moved backwards: ${previous.date} -> ${date}`);
  }
  history.entries.push(entry);
  await writeHistory(history);
}

const current = await readCurrent();
const heartbeatDue = !current || !berlinDate(Temporal.Instant.from(current.updatedAt)).equals(berlinDate(now));

let message = `no change, still ${date}`;
if (changed) {
  message = `data: ${previous?.date ?? "none"} -> ${date}`;
} else if (heartbeatDue) {
  message = `data: heartbeat, still ${date}`;
}
console.log(message);

if (changed || heartbeatDue) {
  await writeCurrent(entry, now);
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `changed=true\nmessage=${message}\n`);
  }
}
