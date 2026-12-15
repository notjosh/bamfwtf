import * as z from "zod";
import { lagDays } from "./dates.ts";

const Timestamp = z.iso.datetime({ precision: 0 });

export const EntrySchema = z
  .object({
    date: z.iso.date(),
    recordedAt: Timestamp,
    lag: z.int().nonnegative(), // days, fwiw
    source: z.enum(["scrape", "wayback"]),
    snapshot: z.url().optional(),
  })
  .refine(
    (entry) => entry.lag === lagDays(Temporal.PlainDate.from(entry.date), Temporal.Instant.from(entry.recordedAt)),
    { message: "lag does not match date and recordedAt", path: ["lag"] },
  );

export const HistorySchema = z.object({
  updatedAt: Timestamp,
  entries: z
    .array(EntrySchema)
    .refine((entries) => entries.every((entry, i) => i === 0 || entries[i - 1].recordedAt <= entry.recordedAt), {
      message: "entries must be sorted by recordedAt",
    }),
});

export const CurrentSchema = z.object({
  entry: EntrySchema,
  updatedAt: Timestamp,
});

export type Entry = z.infer<typeof EntrySchema>;
export type History = z.infer<typeof HistorySchema>;
export type Current = z.infer<typeof CurrentSchema>;
