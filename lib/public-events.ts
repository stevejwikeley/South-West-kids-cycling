import type { SupabaseClient } from "@supabase/supabase-js";
import { eventDisc } from "./mock-data.ts";
import { parseDisciplines, parseRegions, regionsToMatch } from "./event-filters.ts";
import type { Database, EventRow } from "./supabase/types";

// The public contract of /api/v1/events. Other sites build against this:
// adding a field is fine, renaming or removing one needs a v2.
export interface PublicEvent {
  id: string;
  title: string;
  date: string;
  discipline: { id: string; label: string };
  venue: string;
  postcode: string | null;
  region: string;
  status: string;
  ages: string[];
  kidsOnly: boolean;
  bookingStatus: string;
  bookingUrl: string | null;
  organiserUrl: string;
  url: string;
}

export type PublicEventRow = Pick<
  EventRow,
  | "id"
  | "title"
  | "discipline"
  | "status"
  | "start_datetime"
  | "venue_name"
  | "postcode"
  | "region"
  | "age_categories"
  | "kids_only"
  | "booking_status"
  | "booking_link"
  | "organiser_url"
>;

// Listed explicitly, never "*": events rows also hold organisers' names and
// contact details, which must not reach this feed.
const COLUMNS =
  "id,title,discipline,status,start_datetime,venue_name,postcode,region,age_categories,kids_only,booking_status,booking_link,organiser_url";

// Always production, as with the .ics feed: consumers store these links.
const SITE = "https://www.southwestkidscycling.uk";

export function toPublicEvent(row: PublicEventRow): PublicEvent {
  return {
    id: row.id,
    title: row.title,
    date: row.start_datetime.slice(0, 10),
    discipline: { id: row.discipline, label: eventDisc(row.discipline).label },
    venue: row.venue_name,
    postcode: row.postcode,
    region: row.region,
    status: row.status,
    ages: row.age_categories,
    kidsOnly: row.kids_only,
    bookingStatus: row.booking_status,
    bookingUrl: row.booking_link,
    organiserUrl: row.organiser_url,
    url: `${SITE}/events/${row.id}`,
  };
}

// Throws on a database error, so a failure can't be mistaken for an empty
// calendar. `today` is YYYY-MM-DD.
export async function loadPublicEvents(
  supabase: SupabaseClient<Database>,
  params: URLSearchParams,
  today: string
): Promise<PublicEvent[]> {
  const disciplines = parseDisciplines(params);
  const regions = parseRegions(params);

  let query = supabase
    .from("events")
    .select(COLUMNS)
    .eq("approved", true)
    .eq("kind", "race")
    .neq("status", "cancelled")
    .gte("start_datetime", today);
  if (disciplines.length) query = query.in("discipline", disciplines);
  if (regions.length) query = query.in("region", regionsToMatch(regions));

  const { data, error } = await query.order("start_datetime", { ascending: true });
  if (error) throw error;
  return (data as PublicEventRow[]).map(toPublicEvent);
}
