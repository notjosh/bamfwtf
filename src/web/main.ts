import historyJson from "../../data/history.json" with { type: "json" };
import { formatDate } from "../lib/dates.ts";
import { estimate } from "../lib/estimate.ts";
import { type Entry, HistorySchema } from "../lib/schemas.ts";
import { renderChart } from "./chart.ts";
import { faviconHref } from "./favicon.ts";
import faviconTemplate from "./favicon.svg?raw";

// for browsers that don't ship Temporal yet
if (!("Temporal" in globalThis)) {
  await import("temporal-polyfill/global");
}

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const el = document.getElementById(id);
  if (!(el instanceof type)) {
    throw new Error(`Missing #${id}`);
  }
  return el;
}

function readMine(): Temporal.PlainDate | undefined {
  const match = /mine=(\d{4})[-/](\d{2})[-/](\d{2})/.exec(location.hash);
  if (!match) {
    return undefined;
  }
  const [, year, month, day] = match.map(Number);
  try {
    return Temporal.PlainDate.from({ year, month, day }, { overflow: "reject" });
  } catch {
    return undefined;
  }
}

/**
 * shows one of the three answers in the page. we use `invisible` so the page doesn't jump
 */
function show(answer: "mine-date" | "mine-marked" | "mine-soon", icon: string): void {
  favicon.href = faviconHref(faviconTemplate, icon);
  for (const id of ["mine-date", "mine-marked", "mine-soon"]) {
    element(id, HTMLSpanElement).hidden = id !== answer;
  }
  const isDate = answer === "mine-date";
  element("mine-label", HTMLParagraphElement).classList.toggle("invisible", answer === "mine-marked");
  element("mine-around", HTMLSpanElement).hidden = !isDate;
  element("mine-days", HTMLParagraphElement).classList.toggle("invisible", !isDate);
}

function renderMine(latest: Entry): void {
  const mine = readMine();
  // also clears the input when the hash goes away some other way, e.g. the back button
  element("mine", HTMLInputElement).value = mine?.toString() ?? "";
  element("mine-result", HTMLDivElement).classList.toggle("invisible", !mine);
  if (!mine) {
    favicon.href = defaultFavicon;
    return;
  }

  const outcome = estimate(latest, mine);
  if (outcome.status === "marked") {
    show("mine-marked", "✓");
    return;
  }

  const days = Temporal.Now.plainDateISO("Europe/Berlin").until(outcome.date).days;
  if (days <= 0) {
    show("mine-soon", "0");
    return;
  }

  element("mine-date", HTMLSpanElement).textContent = formatDate(outcome.date);
  element("mine-days-badge", HTMLSpanElement).textContent = String(days);
  element("mine-day", HTMLSpanElement).hidden = days !== 1;
  element("mine-days-unit", HTMLSpanElement).hidden = days === 1;
  show("mine-date", String(days));
}

const { entries } = HistorySchema.parse(historyJson);
const latest = entries.at(-1);
if (!latest) {
  throw new Error("history.json has no entries");
}
const favicon = element("favicon", HTMLLinkElement);
const defaultFavicon = favicon.href;

renderMine(latest);
window.addEventListener("hashchange", () => renderMine(latest));
element("mine", HTMLInputElement).addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement) {
    location.hash = event.target.value ? `mine=${event.target.value}` : "";
  }
});

renderChart(element("chart", HTMLElement), entries);
