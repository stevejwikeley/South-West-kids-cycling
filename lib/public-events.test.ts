import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { loadPublicEvents, toPublicEvent, type PublicEventRow } from "./public-events.ts";
import type { Database } from "./supabase/types.ts";

const row = (over: Partial<PublicEventRow> = {}): PublicEventRow => ({
  id: "11111111-1111-4111-8111-111111111111",
  title: "Example youth cyclocross",
  discipline: "cx",
  status: "confirmed",
  start_datetime: "2027-01-10T00:00:00+00:00",
  venue_name: "Example Park",
  postcode: "EX1 1AA",
  region: "devon",
  age_categories: ["u8", "u10"],
  kids_only: true,
  booking_status: "open",
  booking_link: "https://example.org/enter",
  organiser_url: "https://example.org",
  ...over,
});

// A real client with only the network replaced, so the assertions cover the
// request the database would actually receive.
function stubClient(body: unknown, status = 200) {
  const urls: URL[] = [];
  const supabase = createClient<Database>("http://db.test", "anon", {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      fetch: async (input) => {
        urls.push(new URL(String(input)));
        return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
      },
    },
  });
  return { supabase, urls };
}

const load = (supabase: ReturnType<typeof stubClient>["supabase"], query = "") =>
  loadPublicEvents(supabase, new URLSearchParams(query), "2027-01-01");

test("maps a row to exactly the public fields", () => {
  // Cast mimics a row that carries private columns the mapper must not pass on.
  const withPrivate = { ...row(), organiser_contact: "Sam 07700 900000", source_detail: "x" } as PublicEventRow;
  assert.deepEqual(toPublicEvent(withPrivate), {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Example youth cyclocross",
    date: "2027-01-10",
    discipline: { id: "cx", label: "Cyclocross" },
    venue: "Example Park",
    postcode: "EX1 1AA",
    region: "devon",
    status: "confirmed",
    ages: ["u8", "u10"],
    kidsOnly: true,
    bookingStatus: "open",
    bookingUrl: "https://example.org/enter",
    organiserUrl: "https://example.org",
    url: "https://www.southwestkidscycling.uk/events/11111111-1111-4111-8111-111111111111",
  });
});

test("keeps missing postcode and booking link as null", () => {
  const e = toPublicEvent(row({ postcode: null, booking_link: null }));
  assert.equal(e.postcode, null);
  assert.equal(e.bookingUrl, null);
});

test("labels a discipline this code does not know yet", () => {
  const e = toPublicEvent(row({ discipline: "bike_polo" as PublicEventRow["discipline"] }));
  assert.deepEqual(e.discipline, { id: "bike_polo", label: "Bike Polo" });
});

test("asks only for approved, uncancelled, upcoming races, soonest first and unlimited", async () => {
  const { supabase, urls } = stubClient([row()]);
  assert.equal((await load(supabase)).length, 1);
  const q = urls[0].searchParams;
  assert.equal(q.get("approved"), "eq.true");
  assert.equal(q.get("kind"), "eq.race");
  assert.equal(q.get("status"), "neq.cancelled");
  assert.equal(q.get("start_datetime"), "gte.2027-01-01");
  assert.match(q.get("order") ?? "", /^start_datetime\.asc/);
  assert.equal(q.get("limit"), null);
  assert.equal(q.get("discipline"), null);
  assert.equal(q.get("region"), null);
  assert.doesNotMatch(q.get("select") ?? "", /\*|organiser_contact|organiser_name|source_|approved/);
});

test("applies discipline and region filters, widening devon to both", async () => {
  const { supabase, urls } = stubClient([]);
  await load(supabase, "discipline=cx,nonsense&region=devon");
  assert.equal(urls[0].searchParams.get("discipline"), "in.(cx)");
  assert.equal(urls[0].searchParams.get("region"), "in.(devon,both)");
});

test("no matches is an empty list", async () => {
  assert.deepEqual(await load(stubClient([]).supabase), []);
});

test("a database error throws instead of looking like no races", async () => {
  await assert.rejects(load(stubClient({ message: "boom", code: "XX000" }, 400).supabase));
});
