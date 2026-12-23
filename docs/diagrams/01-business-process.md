# 01 — Business process (As-Is / To-Be)

หน้าเวทีคือเดโมจองบัตรคอนเสิร์ต: เลือกงาน รอบ โซน ที่นั่ง จำลองการจ่าย แล้วเก็บตั๋วไว้ใน localStorage ของเบราว์เซอร์เท่านั้น ไม่มีการเก็บเงินหรือการจองร่วมกัน และมี `/api/mcp` แบบ stateless อ่านได้เฉพาะงานตัวอย่างที่เขียนไว้ในโค้ด

Last reviewed: 2026-12-23

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart LR
  PUSH["push to main"] --> CI["CI: shared Node workflow + security scan"]
  PUSH -->|"Vercel Git link builds main"| SITE["live site"]
  SITE --> LIST["listing: search, province, genre"]
  LIST --> SHOW["show page: date, zone, seats, at most 6"]
  SHOW -->|"starts a 10-minute hold in the page"| CHECK["checkout: contact details, simulated payment"]
  CHECK -->|"hold runs out"| SHOW
  CHECK --> SAVE{"createTicket: seats still open in the saved tickets?"}
  SAVE -->|no| SHOW
  SAVE -->|yes| STORE["localStorage naweti-tickets, or memory when storage is blocked"]
  STORE --> MINE["my tickets: QR code, cancel"]
  SITE -. "error, only if NEXT_PUBLIC_SENTRY_DSN set" .-> SENTRY["Sentry, errors only, personal data stripped"]
  MCPCALL["MCP client POST /api/mcp"] --> MCP["list_concerts, get_seat_map: sample shows only"]
```

Sources: `app/page.tsx`, `components/`, `lib/concerts.ts`, `lib/local-store.ts`, `app/api/mcp/route.ts`, `lib/sentry.ts`, `PRODUCT.md`

ข้อเท็จจริงสำคัญจากโค้ด:

- ไม่มี server เก็บการจอง: ผู้เยี่ยมชมสองคนจองที่นั่งเดียวกันได้ (`PRODUCT.md`)
- แท็บอื่นในเบราว์เซอร์เดียวกันจองซ้ำไม่ได้: ตรวจกับตั๋วที่บันทึกไว้แล้วบันทึกทีละแท็บ (Web Locks) ตอนกดจ่าย
- อีเมลกับเบอร์มือถือใช้ตรวจรูปแบบเท่านั้น ไม่บันทึกและไม่ส่ง
- `/more-projects` redirect ไปเว็บหลักที่ `next.config.ts`; MCP route ไม่มี tool ที่จองได้

## To-Be

ไม่มี To-Be ที่เขียนไว้ สำหรับกระบวนการของแอป (`PRODUCT.md` ระบุเฉพาะสิ่งที่ไม่ทำ และเป้าหมาย deploy ผ่าน Vercel Git ซึ่งทำแล้ว ดูตาราง Gap)

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | push ไป main ไม่ deploy (Vercel link ชี้ repo เดิม deploy ด้วย CLI) → Vercel Git เชื่อม repo นี้ push แล้ว deploy | done | owner | `PRODUCT.md` §Live URL and deploy state (owner action D9, เขียนไว้ 2026-10-23); Vercel API 2026-11-28: project `bookchaowalit-ticket-booking-frontend` Git link → `bookchaowalit-website/commerce-ticket-booking-web`, production branch `main` |
| G2 | ไม่มี To-Be ของกระบวนการ (ฟีเจอร์ใหม่ เช่น เก็บข้อมูลฝั่ง server) → owner กำหนดหรือยืนยันว่าคงเป็นเดโมในเบราว์เซอร์ | decide | owner | ไม่มีใน `PRODUCT.md` ส่วน What does not work |

## Open questions

- เรื่อง deploy ไม่มีคำถามค้าง: Vercel Git link ชี้ repo นี้ branch `main` (ตรวจ 2026-11-28) production = main HEAD 035fa8c
