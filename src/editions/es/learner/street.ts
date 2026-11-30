import type { StreetChatter, StreetLine, StreetMoment } from "../../../game/street/types";

export function streetLearnerContent(moments: StreetMoment[], chatter: StreetChatter[]) {
  return {
    moments: Object.fromEntries(moments.map((moment) => [moment.id, moment])),
    chatter: Object.fromEntries(chatter.map((snippet) => [snippet.id, snippet])),
  };
}

type RegionalRows = Record<string, readonly string[]>;

export function streetRegions(en: string, nat: string, twins: Pick<StreetLine, "neutral" | "spain">, rows: RegionalRows): StreetLine["regional"] {
  const regional: NonNullable<StreetLine["regional"]> = {};
  for (const variety of ["neutral", "spain"] as const) {
    const target = twins[variety];
    const row = target && rows[en + "␟" + target];
    if (row) regional[variety] = { en: row[0], lt: row[1], nat: row[2] ?? nat };
  }
  return regional;
}

/** Keep the English heard-text key and the exact regional target when attaching the Lithuanian units. */
export function localizeStreetRegions(value: unknown, rows: RegionalRows): void {
  if (!value || typeof value !== "object") return;
  const line = value as Partial<StreetLine>;
  if (typeof line.en === "string" && typeof line.lt === "string") {
    if (line.regional) line.regional = streetRegions(line.en, line.lt, line, rows);
    return;
  }
  for (const child of Object.values(value)) localizeStreetRegions(child, rows);
}
