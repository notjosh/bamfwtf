import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import * as z from "zod";
import { http } from "./http.ts";
import { PAGE_URL } from "./parse.ts";

const CACHE_DIR = new URL("../../.cache/wayback/", import.meta.url);
const REQUEST_GAP_MS = 4_000;

const CdxResponseSchema = z.tuple([z.tuple([z.literal("timestamp")])], z.tuple([z.string().regex(/^\d{14}$/)]));

export async function listSnapshots(): Promise<string[]> {
  const params = new URLSearchParams({
    url: PAGE_URL.replace(/^https?:\/\//, ""),
    output: "json",
    fl: "timestamp",
    filter: "statuscode:200",
    collapse: "digest",
  });
  const [, ...rows] = CdxResponseSchema.parse(await http.get(`https://web.archive.org/cdx/search/cdx?${params}`).json());
  return rows.map(([timestamp]) => timestamp);
}

/** wayback timestamps are ISO 8601 basic format without the T (i.e. `20230525172327`) */
export function timestampToInstant(timestamp: string): Temporal.Instant {
  return Temporal.Instant.from(`${timestamp.slice(0, 8)}T${timestamp.slice(8)}Z`);
}

export function snapshotUrl(timestamp: string): string {
  return `https://web.archive.org/web/${timestamp}/${PAGE_URL}`;
}

let lastRequestAt = 0;

export async function fetchSnapshot(timestamp: string): Promise<string> {
  const cacheFile = new URL(`${timestamp}.html`, CACHE_DIR);
  if (existsSync(cacheFile)) {
    return readFile(cacheFile, "utf8");
  }

  const wait = lastRequestAt + REQUEST_GAP_MS - Date.now();
  if (wait > 0) {
    await sleep(wait);
  }
  lastRequestAt = Date.now();

  // `id_` returns the archived HTML as-is, without wayback's toolbar and link rewriting
  const html = await http.get(`https://web.archive.org/web/${timestamp}id_/${PAGE_URL}`).text();
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(cacheFile, html);
  return html;
}
