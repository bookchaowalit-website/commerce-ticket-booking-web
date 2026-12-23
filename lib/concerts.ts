// หน้าเวที: sample shows, seat availability, booking rules and the browser-local tickets.
import { browserStorage, createLocalStore } from "@/lib/local-store";

/** cols = 0 means a standing zone, and rows is then its capacity. */
export type Zone = { key: "s" | "l" | "c" | "r" | "b"; name: string; price: number; rows: number; cols: number };
export type ArtKey = "rain" | "khaen" | "sea" | "piano" | "sax" | "tape";
export type Show = {
  id: string; name: string; tagline: string; genre: string; city: string; venue: string;
  dates: string[]; time: string; zones: Zone[]; art: ArtKey; about: string;
};
export type Seat = { zone: string; zoneName: string; price: number; id: string };
export type Ticket = {
  code: string; show: string; name: string; venue: string; date: string; time: string;
  buyer: string; seats: Seat[]; total: number;
};
export type Contact = { name: string; email: string; tel: string };

export const FEE = 30;
export const MAX_SEATS = 6;
export const HOLD_MS = 10 * 60_000;
export const STORAGE_KEY = "naweti-tickets";

const zone = (key: Zone["key"], name: string, price: number, rows: number, cols: number): Zone => ({ key, name, price: Math.round(price), rows, cols });
const arena = (p: number) => [zone("s", "ยืนหน้าเวที", p, 400, 0), zone("l", "ฝั่งซ้าย", p * 0.7, 8, 10), zone("c", "กลาง", p * 0.85, 9, 14), zone("r", "ฝั่งขวา", p * 0.7, 8, 10), zone("b", "ชั้นบน", p * 0.4, 6, 14)];
const hall = (p: number) => [zone("s", "แถวหน้า", p, 4, 14), zone("l", "ฝั่งซ้าย", p * 0.6, 8, 8), zone("c", "กลาง", p * 0.8, 9, 14), zone("r", "ฝั่งขวา", p * 0.6, 8, 8), zone("b", "ระเบียง", p * 0.4, 4, 14)];
const club = (p: number) => [zone("s", "ยืนหน้าเวที", p, 180, 0), zone("b", "โต๊ะนั่งชั้นลอย", p * 1.5, 3, 12)];

/** Made-up artists, venues and prices. */
const SHOWS: Show[] = [
  { id: "fah-lang-fon", name: "ฟ้าหลังฝน", tagline: "ทัวร์ปิดอัลบั้ม กลับบ้านกัน", genre: "ป๊อปร็อก", city: "กรุงเทพฯ", venue: "ลานเมืองฮอลล์", dates: ["2027-02-20", "2027-02-21"], time: "19:00", zones: arena(3000), art: "rain", about: "วงสี่ชิ้นเล่นเพลงครบทั้งสามอัลบั้ม พร้อมเครื่องเป่าและคอรัส ความยาวราว 2 ชั่วโมงครึ่ง" },
  { id: "lam-sing", name: "ลำซิ่งอินเตอร์", tagline: "แคนไฟฟ้ากับวงเต็ม", genre: "หมอลำ", city: "ขอนแก่น", venue: "โรงสีเก่าไลฟ์", dates: ["2027-01-30"], time: "18:30", zones: club(800), art: "khaen", about: "หมอลำจังหวะเร็วกับแคนไฟฟ้า พิณ และกลองชุด เตรียมรองเท้าที่เต้นได้ทั้งคืน" },
  { id: "talay-kluen", name: "ทะเลคลื่นเบา", tagline: "ดนตรีริมหาดยามเย็น", genre: "อินดี้", city: "ภูเก็ต", venue: "สวนริมหาดทราย", dates: ["2027-03-13", "2027-03-14"], time: "16:30", zones: arena(1800), art: "sea", about: "ห้าวงอินดี้เล่นต่อกันตั้งแต่แดดร่มจนฟ้ามืด มีโซนอาหารและจุดเติมน้ำฟรี" },
  { id: "piano-khuen", name: "เปียโนคืนเดือนหงาย", tagline: "รีไซทัลเดี่ยว", genre: "คลาสสิก", city: "เชียงใหม่", venue: "หอแสดงดนตรีดอยคำ", dates: ["2027-02-06"], time: "19:30", zones: hall(1500), art: "piano", about: "เปียโนเดี่ยวสองช่วง พักครึ่ง 20 นาที งดเข้าระหว่างบรรเลง" },
  { id: "jazz-trok", name: "แจ๊สในตรอก", tagline: "ควอร์เท็ตกับแขกรับเชิญ", genre: "แจ๊ส", city: "กรุงเทพฯ", venue: "ตรอกสิบเอ็ดคลับ", dates: ["2027-01-15", "2027-01-16", "2027-01-22"], time: "20:30", zones: club(650), art: "sax", about: "แจ๊สสดใกล้ชิดวง เล่นสองเซ็ต บัตรโต๊ะรวมเครื่องดื่มหนึ่งแก้ว สำหรับผู้มีอายุ 20 ปีขึ้นไป" },
  { id: "beat-rong-rian", name: "บีตโรงเรียน", tagline: "ฮิปฮอปหกค่ายบนเวทีเดียว", genre: "ฮิปฮอป", city: "ชลบุรี", venue: "โกดังท่าเรือ 9", dates: ["2027-04-03"], time: "17:00", zones: arena(1400), art: "tape", about: "แร็ปเปอร์และดีเจจากหกค่าย ปิดท้ายด้วยรอบแบตเทิลที่ผู้ชมเป็นคนตัดสิน" },
];

/** The day the server render assumes; browsers switch to the real day after hydration. */
export const BASE_DAY = "2027-01-01";

/** The date and time in Thailand, as YYYY-MM-DDTHH:MM. */
export function bangkokNow(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
const addDays = (day: string, days: number) => new Date(utc(day).getTime() + days * 86_400_000).toISOString().slice(0, 10);

export function formatDay(day: string, short = false): string {
  return utc(day).toLocaleDateString("th-TH", { timeZone: "UTC", day: "numeric", month: "short", ...(short ? {} : { weekday: "short", year: "numeric" }) });
}

export const baht = (amount: number) => `${amount.toLocaleString("th-TH")} บาท`;

/** Booking for a date closes when the show starts. `now` is a Thai date, with or without the time. */
export const isOpen = (show: Show, day: string, now: string) => `${day}T${show.time}` > now;

/** The demo never runs out of shows: a finished run comes back 26 weeks later, on the same weekdays. Soonest first. */
export function showsOn(now: string): Show[] {
  return SHOWS.map((show) => {
    let dates = show.dates;
    while (!isOpen(show, dates[dates.length - 1], now)) dates = dates.map((day) => addDays(day, 182));
    return { ...show, dates };
  }).sort((a, b) => nextDate(a, now).localeCompare(nextDate(b, now)));
}

export const nextDate = (show: Show, now: string) => show.dates.find((day) => isOpen(show, day, now)) ?? show.dates[show.dates.length - 1];
export const lowestPrice = (show: Show) => Math.min(...show.zones.map((z) => z.price));
export const options = (shows: Show[], key: "city" | "genre") => [...new Set(shows.map((show) => show[key]))];

export function searchShows(shows: Show[], filter: { q: string; city: string; genre: string }): Show[] {
  const q = filter.q.trim().toLowerCase();
  return shows.filter((show) =>
    (!q || [show.name, show.tagline, show.venue, show.city, show.genre].join(" ").toLowerCase().includes(q)) &&
    (!filter.city || show.city === filter.city) &&
    (!filter.genre || show.genre === filter.genre));
}

/** A stable number in [0, 1) per text, so the pre-sold seats are the same for everyone. */
function noise(text: string): number {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export type SeatState = { id: string; taken: boolean };
const bookedSeats = (tickets: Ticket[], show: string, date: string, zoneKey: string) =>
  tickets.filter((t) => t.show === show && t.date === date).flatMap((t) => t.seats).filter((s) => s.zone === zoneKey).map((s) => s.id);

/** Rows of a seated zone, nearest the stage first. */
export function seatRows(show: Show, date: string, z: Zone, tickets: Ticket[] = []): { row: string; seats: SeatState[] }[] {
  if (!z.cols) return [];
  const booked = new Set(bookedSeats(tickets, show.id, date, z.key));
  return Array.from({ length: z.rows }, (_, r) => {
    const row = String.fromCharCode(65 + r);
    return { row, seats: Array.from({ length: z.cols }, (_, c) => {
      const id = `${row}${c + 1}`;
      return { id, taken: booked.has(id) || noise(`${show.id}${date}${z.key}${id}`) < 0.38 };
    }) };
  });
}

export function seatsLeft(show: Show, date: string, z: Zone, tickets: Ticket[] = []): number {
  if (z.cols) return seatRows(show, date, z, tickets).flatMap((r) => r.seats).filter((s) => !s.taken).length;
  const open = Math.floor(z.rows * (0.15 + 0.5 * noise(`${show.id}${date}${z.key}`)));
  return Math.max(0, open - bookedSeats(tickets, show.id, date, z.key).length);
}

/** Seats in front of the aisle in every row; the seat map draws its gap here too. */
export const AISLE = 7;

/** The best run of neighbouring open seats on one side of the aisle: near the stage, then near the middle. */
export function bestSeats(rows: { seats: SeatState[] }[], count: number): string[] | null {
  let best: { cost: number; ids: string[] } | null = null;
  rows.forEach(({ seats }, r) => {
    for (let c = 0; c + count <= seats.length; c++) {
      const run = seats.slice(c, c + count);
      if ((c < AISLE && c + count > AISLE) || run.some((s) => s.taken)) continue;
      const cost = r * 1.5 + Math.abs(c + (count - 1) / 2 - (seats.length - 1) / 2);
      if (!best || cost < best.cost) best = { cost, ids: run.map((s) => s.id) };
    }
  });
  return (best as { ids: string[] } | null)?.ids ?? null;
}

export const seatIn = (z: Zone, id: string): Seat => ({ zone: z.key, zoneName: z.name, price: z.price, id });
export const isStanding = (seat: Seat) => seat.id.startsWith("#");
export const seatLabel = (seat: Seat) => (isStanding(seat) ? `${seat.zoneName} (ยืน)` : `${seat.zoneName} ${seat.id}`);
export const orderTotal = (seats: Seat[]) => seats.reduce((sum, seat) => sum + seat.price + FEE, 0);

/** The first problem with the buyer's details, or null. */
export function contactProblem(contact: Contact): { field: keyof Contact; text: string } | null {
  if (!contact.name.trim()) return { field: "name", text: "กรอกชื่อผู้จอง" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) return { field: "email", text: "อีเมลไม่ถูกต้อง ตัวอย่าง name@example.com" };
  if (!/^0\d{8,9}$/.test(contact.tel.replace(/[\s-]/g, ""))) return { field: "tel", text: "เบอร์มือถือต้องขึ้นต้นด้วย 0 และมี 9 ถึง 10 หลัก" };
  return null;
}

export function ticketCode(bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(6))): string {
  return `NW-${[...bytes].map((n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("")}`;
}

/** The picked seats that can still be booked, in the order they were picked. */
export function openSeats(show: Show, date: string, seats: Seat[], tickets: Ticket[]): Seat[] {
  const byZone = new Map(show.zones.map((z) => [z.key as string, {
    standing: z.cols ? 0 : seatsLeft(show, date, z, tickets),
    ids: new Set(seatRows(show, date, z, tickets).flatMap((r) => r.seats).filter((s) => !s.taken).map((s) => s.id)),
  }]));
  return seats.filter((seat) => {
    const left = byZone.get(seat.zone);
    return Boolean(left) && (left!.ids.has(seat.id) || left!.standing-- > 0);
  });
}

/** Runs one booking step at a time across tabs, so checking the seats and saving the ticket cannot interleave.
 *  Without Web Locks (plain HTTP, very old browsers) the step runs at once: good enough for a demo that sells nothing. */
export function inTurn(work: () => void) {
  if (!navigator.locks) return work();
  let started = false;
  const once = () => { started = true; work(); };
  navigator.locks.request(STORAGE_KEY, once).catch((error: unknown) => {
    if (started) throw error;
    once(); // the browser refused the lock itself
  });
}

/** A ticket for open seats only, checked against the saved tickets. Call it and save inside `inTurn`. */
export function createTicket(show: Show, date: string, seats: Seat[], buyer: string, tickets: Ticket[], code: string = ticketCode()): Ticket | null {
  if (!buyer.trim() || !seats.length || seats.length > MAX_SEATS || !show.dates.includes(date)) return null;
  if (openSeats(show, date, seats, tickets).length < seats.length) return null;
  return { code, show: show.id, name: show.name, venue: `${show.venue} ${show.city}`, date, time: show.time, buyer: buyer.trim(), seats: [...seats], total: orderTotal(seats) };
}

const isText = (value: unknown): value is string => typeof value === "string";
const isAmount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

function isSeat(value: unknown): value is Seat {
  if (typeof value !== "object" || value === null) return false;
  const seat = value as Record<string, unknown>;
  return isText(seat.zone) && isText(seat.zoneName) && isText(seat.id) && isAmount(seat.price);
}

function isTicket(value: unknown): value is Ticket {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return isText(t.code) && /^NW-[A-HJ-NP-Z2-9]{6}$/.test(t.code) && [t.show, t.name, t.venue, t.time, t.buyer].every(isText) && isAmount(t.total) &&
    isText(t.date) && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && !Number.isNaN(utc(t.date).getTime()) &&
    Array.isArray(t.seats) && t.seats.every(isSeat);
}

/** Saved tickets, or null when nothing usable is saved; entries of the wrong shape are dropped. */
export function parseTickets(raw: string | null): Ticket[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isTicket) : null;
  } catch {
    return null;
  }
}

const NO_TICKETS: Ticket[] = [];
export const ticketStore = createLocalStore<Ticket[]>({
  key: STORAGE_KEY,
  fallback: NO_TICKETS,
  parse: parseTickets,
  serialize: (tickets) => JSON.stringify(tickets),
  getStorage: browserStorage,
});
