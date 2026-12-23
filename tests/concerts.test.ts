import { describe, expect, it } from "vitest";
import {
  FEE, MAX_SEATS, bangkokNow, bestSeats, contactProblem, createTicket, formatDay, lowestPrice, nextDate, orderTotal,
  parseTickets, searchShows, seatIn, seatLabel, seatRows, seatsLeft, showsOn, ticketCode, type Show,
} from "@/lib/concerts";

const shows = showsOn("2027-01-01");
const show = shows.find((s) => s.id === "fah-lang-fon") as Show;
const date = show.dates[0];
const zone = (key: string) => show.zones.find((z) => z.key === key)!;
const seats = (key: string) => seatRows(show, date, zone(key)).flatMap((r) => r.seats);
const open = seats("c").filter((s) => !s.taken).map((s) => s.id);

describe("shows", () => {
  it("lists the soonest show first", () => {
    const days = shows.map((s) => nextDate(s, "2027-01-01"));
    expect(days).toEqual([...days].sort());
    expect(shows[0].id).toBe("jazz-trok");
  });

  it("brings a finished run back later on the same weekday, so the demo always has shows", () => {
    for (const today of ["2027-02-22", "2028-07-01", "2031-12-31"]) {
      for (const later of showsOn(today)) {
        expect(nextDate(later, today) >= today).toBe(true);
        const original = shows.find((s) => s.id === later.id)!;
        expect(later.dates.map((d) => new Date(d).getUTCDay())).toEqual(original.dates.map((d) => new Date(d).getUTCDay()));
      }
    }
  });

  it("skips dates that have passed inside a run", () => {
    const jazz = showsOn("2027-01-16").find((s) => s.id === "jazz-trok")!;
    expect(jazz.dates[0]).toBe("2027-01-15");
    expect(nextDate(jazz, "2027-01-16")).toBe("2027-01-16");
  });

  it("closes a date when its show starts", () => {
    expect(nextDate(show, "2027-02-20T18:59")).toBe("2027-02-20");
    expect(nextDate(show, "2027-02-20T19:00")).toBe("2027-02-21");
    const piano = (now: string) => showsOn(now).find((s) => s.id === "piano-khuen")!.dates;
    expect(piano("2027-02-06T19:29")).toEqual(["2027-02-06"]);
    expect(piano("2027-02-06T23:55")).toEqual(["2027-08-07"]);
  });

  it("uses the time in Thailand", () => {
    expect(bangkokNow(new Date("2027-01-14T17:05:00Z"))).toBe("2027-01-15T00:05");
    expect(formatDay("2027-01-15")).toContain("2570");
    expect(formatDay("2027-01-15", true)).not.toContain("2570");
  });

  it("searches by text, city and genre together", () => {
    const none = { q: "", city: "", genre: "" };
    expect(searchShows(shows, none)).toHaveLength(6);
    expect(searchShows(shows, { ...none, q: " ภูเก็ต " }).map((s) => s.id)).toEqual(["talay-kluen"]);
    expect(searchShows(shows, { ...none, city: "กรุงเทพฯ" })).toHaveLength(2);
    expect(searchShows(shows, { ...none, city: "กรุงเทพฯ", genre: "แจ๊ส" }).map((s) => s.id)).toEqual(["jazz-trok"]);
    expect(searchShows(shows, { ...none, q: "ไม่มี" })).toEqual([]);
  });

  it("knows the lowest price", () => {
    expect(lowestPrice(show)).toBe(1200);
  });
});

describe("seats", () => {
  it("gives everyone the same map, with some seats taken", () => {
    expect(seats("c")).toHaveLength(9 * 14);
    expect(open.length).toBeGreaterThan(0);
    expect(open.length).toBeLessThan(9 * 14);
    expect(seatsLeft(show, date, zone("c"))).toBe(open.length);
    expect(seatRows(show, date, zone("s"))).toEqual([]);
  });

  it("finds neighbouring seats near the stage and the middle, or says there are none", () => {
    const row = (states: string) => ({ seats: [...states].map((c, i) => ({ id: `${i + 1}`, taken: c === "x" })) });
    expect(bestSeats([row("....xxxx"), row("x......x")], 2)).toEqual(["3", "4"]);
    expect(bestSeats([row("..xx...."), row("........")], 2)).toEqual(["5", "6"]);
    expect(bestSeats([row("x.x.x.x.")], 2)).toBeNull();
    expect(bestSeats([row("xxxxxx..xxxxxx"), row("xx..xxxxxxxxxx")], 2)).toEqual(["3", "4"]); // not across the aisle
  });
});

describe("createTicket", () => {
  const picked = open.slice(0, 2).map((id) => seatIn(zone("c"), id));
  const ticket = createTicket(show, date, picked, "  Mina ", [], "NW-TEST22")!;

  it("keeps the show, the buyer and the total with the fee", () => {
    expect(ticket).toMatchObject({ code: "NW-TEST22", buyer: "Mina", date, seats: picked });
    expect(ticket.total).toBe(2 * (zone("c").price + FEE));
    expect(orderTotal(picked)).toBe(ticket.total);
    expect(seatLabel(picked[0])).toBe(`กลาง ${open[0]}`);
  });

  it("makes booked seats unavailable, also when another tab saved them first", () => {
    expect(seatsLeft(show, date, zone("c"), [ticket])).toBe(open.length - 2);
    expect(createTicket(show, date, [picked[0]], "Bob", [ticket])).toBeNull();
    expect(createTicket(show, show.dates[1], [seatIn(zone("s"), "#1")], "Bob", [ticket])).not.toBeNull();
  });

  it("counts standing tickets against what is left", () => {
    const standing = [seatIn(zone("s"), "#1"), seatIn(zone("s"), "#2")];
    const left = seatsLeft(show, date, zone("s"));
    const saved = createTicket(show, date, standing, "Mina", [])!;
    expect(seatsLeft(show, date, zone("s"), [saved])).toBe(left - 2);
    const full = Array.from({ length: Math.floor(left / 2) }, () => saved);
    expect(createTicket(show, date, standing, "Bob", full)).toBeNull();
    expect(seatLabel(standing[0])).toBe("ยืนหน้าเวที (ยืน)");
  });

  it("refuses no name, no seats, too many seats, a wrong date, and taken or unknown seats", () => {
    const taken = seats("c").find((s) => s.taken)!.id;
    expect(createTicket(show, date, picked, " ", [])).toBeNull();
    expect(createTicket(show, date, [], "Mina", [])).toBeNull();
    expect(createTicket(show, date, open.slice(0, MAX_SEATS + 1).map((id) => seatIn(zone("c"), id)), "Mina", [])).toBeNull();
    expect(createTicket(show, "2020-01-01", picked, "Mina", [])).toBeNull();
    expect(createTicket(show, date, [seatIn(zone("c"), taken)], "Mina", [])).toBeNull();
    expect(createTicket(show, date, [seatIn(zone("c"), "Z99")], "Mina", [])).toBeNull();
    expect(createTicket(show, date, [{ ...picked[0], zone: "x" }], "Mina", [])).toBeNull();
  });

  it("makes readable codes", () => {
    expect(ticketCode()).toMatch(/^NW-[A-HJ-NP-Z2-9]{6}$/);
    expect(ticketCode(new Uint8Array([0, 1, 31, 32, 255, 24]))).toBe("NW-AB9A92");
  });

  it("reads saved tickets back and drops entries of the wrong shape", () => {
    expect(parseTickets(null)).toBeNull();
    expect(parseTickets("{oops")).toBeNull();
    expect(parseTickets("{}")).toBeNull();
    const bad: unknown[] = [null, 3, { ...ticket, date: "2027-13-45" }, { ...ticket, date: "soon" }, { ...ticket, code: "x".repeat(5000) }, { ...ticket, total: null }, { ...ticket, seats: [3] }, { ...ticket, seats: "A1" }];
    expect(parseTickets(JSON.stringify([ticket, ...bad]))).toEqual([ticket]);
  });
});

describe("contactProblem", () => {
  const good = { name: "Mina", email: "mina@example.com", tel: "081-555-0123" };
  it("accepts good details and names the first bad field", () => {
    expect(contactProblem(good)).toBeNull();
    expect(contactProblem({ ...good, name: " " })?.field).toBe("name");
    expect(contactProblem({ ...good, email: "mina@" })?.field).toBe("email");
    expect(contactProblem({ ...good, tel: "12345" })?.field).toBe("tel");
  });
});
