import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { berlinDate, formatDate } from "./src/lib/dates.ts";
import type { Current } from "./src/lib/schemas.ts";
import { readHistory } from "./src/lib/store.ts";
import { fillPlaceholders } from "./src/lib/template.ts";
import { faviconHref, faviconSvg } from "./src/web/favicon.ts";

async function latest() {
  const history = await readHistory();
  const entry = history?.entries.at(-1);
  if (!history || !entry) {
    throw new Error("data/history.json is missing or empty, run `mise run scrape` first");
  }
  const current: Current = { entry, updatedAt: history.updatedAt };
  return { history, current };
}

const FAVICON_TEMPLATE = readFileSync(new URL("./src/web/favicon.svg", import.meta.url), "utf8");

// a fixed font, so the png looks the same on every machine (and skips scanning system fonts)
const ICON_FONT = fileURLToPath(import.meta.resolve("@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf"));

function iconPng(label: string, size: number, rounded: boolean): Buffer {
  return new Resvg(faviconSvg(FAVICON_TEMPLATE, label, { rounded }), {
    fitTo: { mode: "width", value: size },
    font: { loadSystemFonts: false, fontFiles: [ICON_FONT], defaultFontFamily: "Inter", sansSerifFamily: "Inter" },
  })
    .render()
    .asPng();
}

// files published next to index.html, served by the dev server and emitted by the build
async function assets(): Promise<Map<string, string | Buffer>> {
  const { history, current } = await latest();
  const lag = String(current.entry.lag);
  return new Map<string, string | Buffer>([
    ["api/current.json", JSON.stringify(current)],
    ["api/history.json", JSON.stringify(history)],
    // svg favicons aren't supported in safari
    ["favicon.png", iconPng(lag, 64, true)],
    ["apple-touch-icon.png", iconPng(lag, 180, false)],
  ]);
}

// bakes the latest numbers into index.html, and publishes the assets above
function staticData(): Plugin {
  return {
    name: "static-data",
    async transformIndexHtml(html) {
      const { current } = await latest();
      const lag = String(current.entry.lag);
      return fillPlaceholders(html, {
        lag,
        date: formatDate(Temporal.PlainDate.from(current.entry.date)),
        recordedAt: formatDate(berlinDate(Temporal.Instant.from(current.entry.recordedAt))),
        updatedAt: formatDate(berlinDate(Temporal.Instant.from(current.updatedAt))),
        faviconSvg: faviconHref(FAVICON_TEMPLATE, lag),
        logo: faviconSvg(FAVICON_TEMPLATE, lag),
      });
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url ?? "/", "http://localhost").pathname;
        // skip the work for module requests etc
        if (!/\.(json|png)$/.test(path)) {
          next();
          return;
        }
        const source = (await assets()).get(path.slice(1));
        if (source === undefined) {
          next();
          return;
        }
        res.setHeader("content-type", path.endsWith(".png") ? "image/png" : "application/json");
        res.end(source);
      });
    },
    async generateBundle() {
      for (const [fileName, source] of await assets()) {
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}

export default defineConfig({
  root: "src/web",
  base: "./",
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
  },
  // not a single page app, so unknown paths should 404 rather than fall back to index.html
  appType: "mpa",
  plugins: [tailwindcss(), staticData()],
  test: {
    // the site's root is src/web, but tests live across src/
    root: ".",
    include: ["src/**/*.test.ts"],
    setupFiles: ["test/setup.ts"],
  },
});
