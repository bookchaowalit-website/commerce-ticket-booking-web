# หน้าเวที (concert ticket booking demo)

A Thai concert booking site with sample shows: search, pick a date, a zone and seats on a map, go through a simulated payment and get a ticket with a QR code, kept in this browser. Demo data only; no real payment or shared reservation.

Live: https://ticket-booking.bookchaowalit.com (Vercel project Git-linked to `main`, a push to `main` starts a deploy; see `PRODUCT.md`).

## What it does not do

- No real payment, email, accounts, organiser side or check-in. Tickets are not shared between visitors or devices.

## Run

```bash
npm ci
npm run dev
```

## Checks

```bash
npm test           # Vitest: booking rules, the whole booking flow, local store, MCP route, server render, Sentry scrubbing
npm run lint
npm run typecheck
npm run build
```

CI (`.github/workflows/ci.yml`) runs the shared Node workflow (with a line-coverage gate) and the shared security
scan on every push and PR to `main`.

## Code map

- `lib/concerts.ts`: the sample shows, seat availability, booking rules (`createTicket`), ticket parsing and the localStorage store. Finished runs come back 26 weeks later, so the demo always has shows.
- `app/page.tsx`: picks the view from the URL hash (`#event-<id>`, `#checkout`, `#tickets`) and holds the order.
- `components/`: `listing`, `show-page`, `checkout`, `tickets`, `qr` (QR code as one SVG path) and `art` (the drawings).
- `lib/local-store.ts`: small localStorage store for `useSyncExternalStore` (hydration-safe, works when storage is blocked).
- `app/api/mcp/route.ts`: stateless JSON-RPC endpoint with `list_concerts` and `get_seat_map` over the sample shows.
- `lib/sentry.ts` + `instrumentation*.ts`: error reporting to Sentry, errors only, personal data stripped; off when `NEXT_PUBLIC_SENTRY_DSN` is unset.
- `/more-projects` redirects (308) to https://bookchaowalit.com/ (`next.config.ts`).
