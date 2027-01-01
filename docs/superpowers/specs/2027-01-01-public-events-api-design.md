# Public events API and native Mid Devon races page

Date: 2027-01-01. Status: approved.

## Why

The Mid Devon youth site (`middevoncc-youth`, `/youth/races`) shows races in an iframe of `/embed?limit=30`. It scrolls inside its own frame, doesn't use the club's design, and drops races past the 30th (33 were upcoming on 2027-01-01). The club site should list every upcoming race natively and stay up to date by itself.

## Approaches

1. **Public JSON feed (proposed).** Clean fields, a stable contract, reusable by other clubs. Needs a change in both repos.
2. **Parse the existing `/calendar.ics`.** No calendar change, but no age groups or booking status, includes past races, and descriptions can contain organisers' contact details.
3. **Read the calendar's database directly.** Ties the club site to the calendar's tables, so a schema change could break it.

## Part 1: the feed (this repo)

`GET /api/v1/events`, public, no key, readable from any origin (CORS `*`).

Returns every approved race dated today or later that isn't cancelled, soonest first, with no count limit.

Filters use the calendar feed's names: `?discipline=cx,xc` and `?region=devon,cornwall`. As in that feed, unknown values are ignored and Devon or Cornwall also matches events stored as `both`. The parsing is shared with `/calendar.ics`, not copied.

```json
{
  "events": [
    {
      "id": "uuid",
      "title": "Example youth cyclocross",
      "date": "2027-01-10",
      "discipline": { "id": "cx", "label": "Cyclocross" },
      "venue": "Example Park",
      "postcode": "EX1 1AA",
      "region": "devon",
      "status": "confirmed",
      "ages": ["u8", "u10", "u12"],
      "kidsOnly": true,
      "bookingStatus": "open",
      "bookingUrl": "https://example.org/enter",
      "organiserUrl": "https://example.org",
      "url": "https://www.southwestkidscycling.uk/events/uuid"
    }
  ]
}
```

- `status` is `confirmed` or `provisional`; `bookingStatus` is `open` or `planned`. `postcode` and `bookingUrl` can be null.
- Fields are picked one by one, never by passing the database row through. Organiser name and contact, source details and approval data are never returned.
- Cached for 5 minutes. A database failure returns a 500 with a JSON error and is not cached, so clients never mistake a failure for "no races".
- Fields may be added to v1. Removing or changing one means v2.

## Part 2: the Races page (`middevoncc-youth`)

`/youth/races` replaces the iframe with a list rendered on the server:

```
January 2027
  Sun 10   Example youth cyclocross
           Example Park · Cyclocross · U8, U10, U12
           Book ->
  Sat 23   Another race            Date to be confirmed
           Another venue · XC · U10, U12
           Organiser's website ->
```

- Grouped by month, in the club's own styles, working at 360 px.
- "Book" appears when booking is open and there is a booking link; otherwise "Organiser's website".
- Provisional races say "Date to be confirmed".
- Refreshed about every 15 minutes, with a short request timeout.
- The response is validated. One bad event is skipped, not fatal. Only https links are shown.
- If the feed fails, the last good list stays, without races that have passed. With no good list, the page says races couldn't be loaded and links to the calendar. No upcoming races has its own message.
- The credit and link to South West Kids Cycling stay.
- Remove the `.races-embed` style and replace the iframe tests.

## Not included

- Any change to `/embed` or to what `/calendar.ics` returns.
- Club training sessions, API keys, writing events, or usage logging for the new feed.
- The monthly newsletter. Its design could use this feed instead of `/calendar.ics`, but that is a separate change.

## Testing

- **Feed:** cancelled, past, unapproved and training events are excluded; filters work, including `both`; organiser contact never appears; failure returns a 500. `/calendar.ics` behaves as before.
- **Races page:** month grouping, the right link and label, skipped bad events, non-https links, feed down, no races, 360 px.

## Order

1. Ship the feed to production from a fresh branch off `main`, and document it in the README.
2. Build the Races page in a separate worktree off the latest `middevoncc-youth` `main`. The main folder there is on an old branch with uncommitted work, so leave it alone.

## Left to the builder

- The club site uses Next's `cacheComponents`, so `export const revalidate` isn't available. Choose the caching method from the installed Next docs, and prove the "last good list stays" behaviour on a production build.
- File layout and component names.
