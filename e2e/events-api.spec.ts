import { test, expect } from "@playwright/test";

const FIELDS = [
  "ages", "bookingStatus", "bookingUrl", "date", "discipline", "id", "kidsOnly",
  "organiserUrl", "postcode", "region", "status", "title", "url", "venue",
];

test.describe("events API", () => {
  test("returns upcoming races with only the public fields", async ({ request }) => {
    const res = await request.get("/api/v1/events");
    expect(res.status()).toBe(200);
    expect(res.headers()["access-control-allow-origin"]).toBe("*");
    const { events } = await res.json();
    expect(Array.isArray(events)).toBe(true);

    const today = new Date().toISOString().slice(0, 10);
    const dates = events.map((e: { date: string }) => e.date);
    expect(dates).toEqual([...dates].sort());
    for (const e of events) {
      expect(Object.keys(e).sort()).toEqual(FIELDS);
      expect(e.date >= today).toBe(true);
      expect(e.status).not.toBe("cancelled");
    }
  });

  test("filters by discipline and region", async ({ request }) => {
    const { events } = await (await request.get("/api/v1/events?discipline=cx,nonsense&region=devon")).json();
    for (const e of events) {
      expect(e.discipline.id).toBe("cx");
      expect(["devon", "both"]).toContain(e.region);
    }
  });
});
