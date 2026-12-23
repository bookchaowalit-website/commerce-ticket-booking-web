# หน้าเวที (ticket booking): product truth

> Replaced the one-show "Box Office" seat map on 2026-12-23 (owner request). Checked against the code on that date.

## What it is

A client-only concert booking demo in Thai: six made-up shows, zones and seat maps, a simulated checkout and tickets kept in this browser's localStorage. No real payment, event backend or remote reservation.

## Who it is for

A portfolio visitor who wants to try a full booking flow.

## What works today

1. Search shows by text, province and genre.
2. Pick a date, a zone, and seats on a map (or standing tickets by number), at most six; or let the page find 2 to 4 seats side by side.
3. Booking for a date closes when the show starts (Thai time). A ten-minute hold in the page that starts at checkout and keeps running if you go back; when it runs out the seats are released.
4. A simulated payment (no card number is asked for, nothing is charged). Name, email and phone are checked for shape; only the name is saved, on the ticket.
5. Tickets with a scannable QR of the ticket code, and cancelling a ticket (press twice).
6. Seats booked in this browser stay unavailable after a reload and in other tabs; bookings from several tabs are saved one at a time (Web Locks; without them, two tabs paying at the same instant can both succeed). Saved values of the wrong shape are ignored.
7. `/api/mcp` answers JSON-RPC with `list_concerts` and `get_seat_map` over the sample shows only (the server never sees visitor tickets); unknown tools and methods get JSON-RPC errors.
8. Front-end and server errors go to Sentry (errors only, personal data stripped) when `NEXT_PUBLIC_SENTRY_DSN` is set.

## What does not work (and must not be claimed)

- No real payment, confirmation email, organiser side or check-in: nothing reads the QR code.
- No shared reservation: tickets and holds exist only in the visitor's browser, so two visitors can book the same seat.
- Artists, venues, prices and pre-sold seats are made up. A finished run comes back 26 weeks later.
- Stubs saved by the old Box Office demo are not shown.

## Live URL and deploy state

- Live: https://ticket-booking.bookchaowalit.com (HTTP 200 on 2026-10-23).
- The Vercel project `bookchaowalit-ticket-booking-frontend` is Git-linked to this repository with production branch
  `main`, so a push to `main` starts a production deploy (production updates once the build succeeds) (verified 2026-11-28 via the Vercel API). Production was at `main` HEAD 035fa8c
  on that date (last deploy made via Vercel Git). CI and the Vercel deploy run separately. `NEXT_PUBLIC_SENTRY_DSN` is
  already set on the Vercel project (Sentry project `commerce-ticket-booking-web`, org `personal-yu0`).

## Boundaries

- Browser-only apart from the stateless `/api/mcp` route.
