import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { berlinDate } from "../lib/dates.ts";
import { errorMessage } from "../lib/errors.ts";
import { http } from "../lib/http.ts";
import { PAGE_URL, parseProcessedThrough } from "../lib/parse.ts";
import { fetchSnapshot } from "../lib/wayback.ts";

const { positionals } = parseArgs({ allowPositionals: true });
const [timestamp] = positionals;

if (timestamp !== undefined && !/^\d{14}$/.test(timestamp)) {
  console.error("usage: mise run fixture [wayback-timestamp, i.e. 20230525172327]");
  process.exit(1);
}

const html = timestamp ? await fetchSnapshot(timestamp) : await http.get(PAGE_URL).text();
const name = timestamp ? `wayback-${timestamp}.html` : `live-${berlinDate(Temporal.Now.instant())}.html`;

await writeFile(new URL(`../../test/fixtures/${name}`, import.meta.url), html);
console.log(`saved test/fixtures/${name}`);

try {
  console.log(`parser returns ${parseProcessedThrough(html)}, check it against the page, then add it to src/lib/parse.test.ts`);
} catch (error) {
  console.log(`parser fails (${errorMessage(error)}), add the expected date to src/lib/parse.test.ts and fix src/lib/parse.ts`);
}
