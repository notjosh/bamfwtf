# bamfwtf

Tracks how far behind BAMF is on marking citizenship tests ("Leben in Deutschland" and the Einbürgerungstest).

BAMF's [Einbürgerung page](https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Einbuergerung/einbuergerung-node.html) says which exam date it has marked up to.

New data is fetched (via GitHub actions) daily-ish, unless they start CAPTCHA-ing for some reason in future. Older history comes from the Wayback Machine, back to 2023 (when they started publishing the dates).

## API

`/api/current.json`:

```json
{
  "entry": {
    "date": "2026-10-19",
    "recordedAt": "2026-12-15T18:48:39Z",
    "lag": 57,
    "source": "scrape"
  },
  "updatedAt": "2026-12-15T18:48:39Z"
}
```

`/api/history.json` lists every change, oldest first, as `{ "updatedAt": "...", "entries": [...] }`. It's the same file as `data/history.json`, and `current.json` is its last entry.

- `date`: tests sat on or before this date have been marked.
- `recordedAt`: when the date first appeared. For `wayback` entries it's the snapshot time, so the real change may be earlier.
- `lag`: days between the two.
- `updatedAt`: when the scraper last confirmed the current entry, at least daily.

Schemas are in `src/lib/schemas.ts`.

## Development

```sh
mise install && pnpm install
mise run check     # type-check
mise run test
mise run dev       # the site, at localhost:5173
mise run scrape    # update data/ from the live page
mise run backfill  # rebuild Wayback history (cached, safe to re-run)
```

## When the scraper breaks

A failed run (probably) means the parser couldn't find a date.

1. `mise run fixture` saves the live page to `test/fixtures/`.
2. Add it to `src/lib/parse.test.ts` with the date the page shows.
3. Fix `src/lib/parse.ts` until `mise run test` passes.
