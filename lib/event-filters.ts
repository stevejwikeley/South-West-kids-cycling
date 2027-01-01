import { EVENT_DISCIPLINES } from "./mock-data.ts";
import type { DisciplineType, RegionType } from "./supabase/types";

// The ?discipline= / ?region= rules shared by /calendar.ics and
// /api/v1/events. Unknown values are dropped rather than erroring, so a
// stale or mistyped filter degrades to "no filter on that dimension".

// Derived from EVENT_DISCIPLINES rather than hand-copied, so this can't
// silently drift from the disciplines the rest of the site already knows
// about the way it did before: this set was missing "coaching" — a value
// already live in the discipline_type enum — so ?discipline=coaching had
// its only filter term dropped and returned every race on the calendar
// instead of an empty feed. EVENT_DISCIPLINES is still hand-maintained
// against the live enum (see lib/supabase/types.ts), but now there is only
// one place to update, not two.
const DISCIPLINE_VALUES = new Set<DisciplineType>(EVENT_DISCIPLINES.map((d) => d.id));
const REGION_VALUES = new Set<RegionType>(["devon", "cornwall", "somerset", "bristol", "both"]);

function listParam(params: URLSearchParams, name: string): string[] {
  return (params.get(name) ?? "").split(",").map((s) => s.trim());
}

export function parseDisciplines(params: URLSearchParams): DisciplineType[] {
  return listParam(params, "discipline").filter((s): s is DisciplineType => DISCIPLINE_VALUES.has(s as DisciplineType));
}

export function parseRegions(params: URLSearchParams): RegionType[] {
  return listParam(params, "region").filter((s): s is RegionType => REGION_VALUES.has(s as RegionType));
}

// "both" means Devon & Cornwall, so an event stored that way belongs in
// either of those feeds — the same widening the calendar and embed views
// already do (components/CalendarPage.tsx, app/embed/page.tsx). Without it a
// ?region=devon subscriber silently loses every cross-county event.
export function regionsToMatch(regions: RegionType[]): RegionType[] {
  const wanted = new Set<RegionType>(regions);
  if (wanted.has("devon") || wanted.has("cornwall")) wanted.add("both");
  return [...wanted];
}
