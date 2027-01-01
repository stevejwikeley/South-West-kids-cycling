# Public events API implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve every upcoming public race as JSON at `GET /api/v1/events`.

**Architecture:** Filter parsing moves out of `/calendar.ics` into a shared pure module. A second module runs the query with an explicit column list and maps rows to the public shape. The route only adds HTTP concerns: CORS, caching and errors.

**Tech stack:** Next.js 16.3 route handler, supabase-js, `node --test`, Playwright.

**Spec:** [public-events-api-design.md](../specs/2027-01-01-public-events-api-design.md), Part 1. The Mid Devon Races page (Part 2) gets its own plan in `middevoncc-youth` once this is live.

## Global constraints

- No key; `Access-Control-Allow-Origin: *`.
- Races only: approved, not cancelled, dated today or later, soonest first, no count limit.
- Unknown filter values are ignored; Devon or Cornwall also matches `both`.
- Organiser name and contact, source details and approval data are never selected or returned.
- Success is cached for 5 minutes; a failure is a 500 JSON error with `no-store`.
- What `/calendar.ics` returns must not change.

## Review focus

- Every filter value is invalid: behaves as unfiltered, like `/calendar.ics`.
- Spaces or empty entries in a list (`cx, ,xc`): valid values still apply.
- A discipline newer than the code: still returned, with a readable label.
- No matching races: 200 with an empty list, not an error.
- Database error: throws, so it is never reported as "no races".

### Task 1: Shared filters

**Files:** create `lib/event-filters.ts`, `lib/event-filters.test.ts`; modify `app/calendar.ics/route.ts`.

**Produces:** `parseDisciplines(params: URLSearchParams): DisciplineType[]`, `parseRegions(params: URLSearchParams): RegionType[]`, `regionsToMatch(regions: RegionType[]): RegionType[]`.

- [x] Write tests for valid, invalid, spaced and missing values, and `both` widening. Run `npm run test:unit`; expect module not found.
- [x] Move the existing logic and its comments across; import it in `/calendar.ics`. Run again; expect pass.

### Task 2: Query, public shape and route

**Files:** create `lib/public-events.ts`, `lib/public-events.test.ts`, `app/api/v1/events/route.ts`, `e2e/events-api.spec.ts`; modify `README.md`, `public/llms.txt`.

**Consumes:** Task 1's three functions.
**Produces:** `toPublicEvent(row: PublicEventRow): PublicEvent`, `loadPublicEvents(supabase: SupabaseClient<Database>, params: URLSearchParams, today: string): Promise<PublicEvent[]>`.

- [x] Write unit tests using a real supabase-js client with a stubbed `fetch`: query filters, selected columns, exact output shape, empty result, error throws. Run; expect module not found.
- [x] Implement the module. Run; expect pass.
- [x] Add the route and the end-to-end test: status, headers, upcoming races only, exact field names, filters.
- [x] Document the endpoint in the README and `llms.txt`.
- [x] Run `npx next typegen && npx tsc --noEmit`, `npm run test:unit`, `npm run lint`, `npm run build`, and the API, subscribe and training end-to-end tests. Compare `/calendar.ics` output with production.
