# 01 — Business process (As-Is / To-Be)

Box Office คือเดโมแผนผังที่นั่งหนึ่งรอบ (4 แถว แถวละ 8 ที่) ให้ผู้เยี่ยมชมเลือกที่นั่ง ใส่ชื่อ แล้วเก็บ stub การจองไว้ใน localStorage ของเบราว์เซอร์เท่านั้น ไม่มีการชำระเงินหรือการจองร่วมกัน และมี `/api/mcp` แบบ stateless อ่านได้เฉพาะแผนที่ที่เขียนไว้ในโค้ด

Last reviewed: 2026-11-28 · commit `59c62f5`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart LR
  PUSH["push to main"] --> CI["CI: shared Node workflow + security scan"]
  PUSH -->|"Vercel Git link builds main, production updates when the build succeeds, verified 2026-11-28"| VERCEL["Vercel project"]
  VERCEL -->|"production = main HEAD 035fa8c, latest deploy via Vercel Git, verified 2026-11-28"| SITE["live site"]
  SITE --> PAGE["app/page.tsx client page"]
  PAGE --> LOAD{"localStorage ticket-booking-v2 readable and valid?"}
  LOAD -->|"no, bad JSON or blocked"| NONE["no bookings, fixed map only"]
  LOAD -->|yes| STUBS["booking stubs, wrong-shape entries dropped"]
  STUBS --> MAP["seatsWithBookings: booked seats marked taken"]
  NONE --> MAP
  MAP --> PICK["visitor picks or unpicks open seats"]
  PICK --> FORM{"name entered and at least one seat chosen?"}
  FORM -->|no| HELP["button disabled, help text names what is missing"]
  FORM -->|yes| BOOK{"createBooking: every seat open in this render?"}
  BOOK -->|"taken or unknown seat"| REFUSE["null, nothing saved"]
  BOOK -->|yes| WRITE["bookingStore.update saves the stub"]
  WRITE --> RECENT["last 4 stubs listed, seats now unavailable"]
  WRITE -->|"storage blocked or full"| MEM["kept in memory for this visit only"]
  PAGE -. "error, only if NEXT_PUBLIC_SENTRY_DSN set" .-> SENTRY["Sentry, errors only: beforeSend drops request, user, breadcrumbs, extra, stack vars and URL queries"]
  MCPCALL["MCP client POST /api/mcp"] --> MCP{"JSON-RPC method"}
  MCP -->|"initialize, tools/list"| INIT["server info or tool list"]
  MCP -->|"tools/call: get_seat_map or get_row"| FIXED["answers from fixed INITIAL_SEATS, never visitor bookings"]
  MCP -->|"unknown tool or method, bad JSON"| RPCERR["JSON-RPC error, HTTP 400"]
```

Sources: `app/page.tsx`, `lib/ticket-booking.ts`, `lib/local-store.ts`, `app/api/mcp/route.ts`, `lib/sentry.ts`, `PRODUCT.md`, `README.md`

ข้อเท็จจริงสำคัญจากโค้ด:

- ไม่มี server เก็บการจอง: ผู้เยี่ยมชมสองคนจองที่นั่งเดียวกันได้ (`PRODUCT.md`)
- ไม่มีการยกเลิกหรือแก้ stub
- การตรวจที่นั่งใช้ข้อมูลของรอบ render นี้: ถ้าอีกแท็บจองที่นั่งเดียวกันหลัง render `bookingStore.update` ยังบันทึกซ้ำได้ (ไม่ตรวจซ้ำข้ามแท็บ)
- `/more-projects` redirect ไปเว็บหลักที่ `next.config.ts`; MCP route ไม่มี tool ที่จองได้
- ข้อยกเว้นของ "อยู่ในเบราว์เซอร์เท่านั้น": ถ้าตั้ง `NEXT_PUBLIC_SENTRY_DSN` รายงานข้อผิดพลาดที่ผ่าน `scrubEvent` ใน `lib/sentry.ts` จะถูกส่งไป Sentry; ไม่ส่ง tracing หรือ replay

## To-Be

ไม่มี To-Be ที่เขียนไว้ สำหรับกระบวนการของแอป (`PRODUCT.md` ระบุเฉพาะสิ่งที่ไม่ทำ และเป้าหมาย deploy ผ่าน Vercel Git ซึ่งทำแล้ว ดูตาราง Gap)

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | push ไป main ไม่ deploy (Vercel link ชี้ repo เดิม deploy ด้วย CLI) → Vercel Git เชื่อม repo นี้ push แล้ว deploy | done | owner | `PRODUCT.md` §Live URL and deploy state (owner action D9, เขียนไว้ 2026-10-23); Vercel API 2026-11-28: project `bookchaowalit-ticket-booking-frontend` Git link → `bookchaowalit-website/commerce-ticket-booking-web`, production branch `main` |
| G2 | ไม่มี To-Be ของกระบวนการ (ฟีเจอร์ใหม่ เช่น เก็บข้อมูลฝั่ง server) → owner กำหนดหรือยืนยันว่าคงเป็นเดโมในเบราว์เซอร์ | decide | owner | ไม่มีใน `PRODUCT.md` ส่วน What does not work |

## Open questions

- เรื่อง deploy ไม่มีคำถามค้าง: Vercel Git link ชี้ repo นี้ branch `main` (ตรวจ 2026-11-28) production = main HEAD 035fa8c
