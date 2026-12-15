import * as Plot from "@observablehq/plot";
import { berlinDate, formatDate } from "../lib/dates.ts";
import type { Entry } from "../lib/schemas.ts";

interface Point {
  recordedAt: Date;
  lag: number;
  label: string;
}

/** the chart's copy lives on the figure in `index.html`, as `data-title`, `data-x-label` and `data-y-label` */
function copy(container: HTMLElement, key: string): string {
  const text = container.dataset[key];
  if (text === undefined) {
    throw new Error(`#${container.id} is missing its ${key} data attribute`);
  }
  return text;
}

export function renderChart(container: HTMLElement, entries: Entry[]): void {
  const title = copy(container, "title");
  const xLabel = copy(container, "xLabel");
  const yLabel = copy(container, "yLabel");

  const points: Point[] = entries.map((entry) => ({
    recordedAt: new Date(entry.recordedAt),
    lag: entry.lag,
    label: `${entry.lag} days behind on ${formatDate(berlinDate(Temporal.Instant.from(entry.recordedAt)))}`,
  }));
  const latest = points.slice(-1);

  let renderedWidth = 0;
  const draw = () => {
    const width = container.clientWidth;
    if (width === renderedWidth) {
      return;
    }
    renderedWidth = width;

    container.replaceChildren(
      Plot.plot({
        title,
        width,
        height: 260,
        // just enough room for the top tick label, so the title sits close
        marginTop: 10,
        marginLeft: 48,
        marginRight: 40,
        marginBottom: 40,
        ariaLabel: `${title}: ${yLabel} since ${formatDate(berlinDate(Temporal.Instant.from(entries[0].recordedAt)))}, currently ${latest[0].lag}`,
        style: "--plot-background: var(--color-background); background: transparent; font: inherit; font-size: 12px;",
        x: { type: "utc", label: xLabel, labelAnchor: "center", labelArrow: "none", ticks: 4 },
        y: { label: yLabel, labelAnchor: "center", labelArrow: "none", ticks: 3, nice: true, zero: true },
        marks: [
          Plot.gridY({ ticks: 3, stroke: "var(--color-border)", strokeOpacity: 1 }),
          Plot.lineY(points, { x: "recordedAt", y: "lag", stroke: "var(--color-primary)", strokeWidth: 2 }),
          Plot.dot(latest, { x: "recordedAt", y: "lag", r: 4, fill: "var(--color-primary)", stroke: "var(--color-background)", strokeWidth: 2 }),
          Plot.text(latest, { x: "recordedAt", y: "lag", text: "lag", dx: 10, textAnchor: "start", fill: "var(--color-muted-foreground)" }),
          Plot.tip(points, Plot.pointerX({ x: "recordedAt", y: "lag", title: "label", stroke: "var(--color-border)" })),
        ],
      }),
    );
  };

  draw();
  new ResizeObserver(draw).observe(container);
}
