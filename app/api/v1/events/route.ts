import type { NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { loadPublicEvents } from "@/lib/public-events";

// Public JSON feed of upcoming races for other sites to render themselves
// (the Mid Devon youth site is the first). Same data as the public calendar,
// so no key, and any origin may read it. See README, "Events API".
const CORS = { "Access-Control-Allow-Origin": "*" };

export async function GET(request: NextRequest) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const events = await loadPublicEvents(createPublicClient(), request.nextUrl.searchParams, today);
    // Cached at the CDN only, so a browser never holds an older copy on top.
    return Response.json(
      { events },
      { headers: { ...CORS, "Cache-Control": "public, max-age=0, s-maxage=300" } }
    );
  } catch (error) {
    console.error("/api/v1/events failed", error);
    return Response.json(
      { error: "Failed to load events" },
      { status: 500, headers: { ...CORS, "Cache-Control": "no-store" } }
    );
  }
}
