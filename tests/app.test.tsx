// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { HOLD_MS, STORAGE_KEY } from "@/lib/concerts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const $ = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
const all = (selector: string) => [...host.querySelectorAll<HTMLButtonElement>(selector)];
const button = (text: string) => all("button").find((b) => b.textContent!.includes(text))!;
const press = (el: Element) => act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); });
const settle = () => act(() => { window.dispatchEvent(new Event("hashchange")); });
const visit = (hash: string) => { window.location.hash = hash; settle(); };
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
const openSeats = () => all(".seat:not(:disabled)");
const submit = () => act(() => { $("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
function type(selector: string, value: string) {
  const el = $<HTMLInputElement>(selector);
  const select = el.tagName === "SELECT";
  act(() => {
    const proto = select ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event(select ? "change" : "input", { bubbles: true }));
  });
}
function fillContact() {
  type("#name", "Mina");
  type("#email", "mina@example.com");
  type("#tel", "0815550123");
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-01-10T05:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  localStorage.setItem(STORAGE_KEY, "[]"); // an explicit empty list makes the store reload for each test
  window.location.hash = "";
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<Home />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("listing", () => {
  it("filters shows and clears the filter from the empty state", () => {
    expect(all(".shows li")).toHaveLength(6);
    type("#genre", "แจ๊ส");
    expect($(".shows").textContent).toContain("แจ๊สในตรอก");
    expect(all(".shows li")).toHaveLength(1);
    type("#q", "ไม่มีวงนี้");
    expect($(".empty").textContent).toContain("ไม่พบงาน");
    press(button("ล้างตัวกรอง"));
    expect(all(".shows li")).toHaveLength(6);
  });
});

describe("listing dates", () => {
  it("counts only the dates that can still be booked", () => {
    expect($(".shows").textContent).toContain("(3 รอบ)");
    vi.setSystemTime(new Date("2027-01-16T05:00:00Z"));
    act(() => { vi.advanceTimersByTime(60_000); });
    expect($(".shows li").textContent).toContain("(2 รอบ)");
  });
});

describe("booking", () => {
  it("goes from seats through checkout to a saved ticket, then cancels it", () => {
    visit("event-fah-lang-fon");
    const before = openSeats().length;
    press(button("2 ที่"));
    expect($(".order-bar").textContent).toContain("2 ใบ");
    press(button("ไปชำระเงิน"));
    settle();
    expect($(".clock").textContent).toContain("10:00");
    submit();
    expect($("#problem").textContent).toBe("กรอกชื่อผู้จอง");
    expect(document.activeElement).toBe($("#name"));
    fillContact();
    press($("[value=card]"));
    submit();
    settle();
    expect($(".success").textContent).toContain("จองสำเร็จ");
    expect($(".ticket").textContent).toContain("Mina");
    expect($(".qr path").getAttribute("d")!.length).toBeGreaterThan(100);
    expect(saved()).toHaveLength(1);
    const kept = localStorage.getItem(STORAGE_KEY)!;
    expect(kept).not.toContain("mina@example.com");
    const from = (value: string) => { localStorage.setItem(STORAGE_KEY, value); act(() => { window.dispatchEvent(new Event("storage")); }); };
    from("[]"); // cancelled in another tab
    expect(host.querySelector(".success")).toBeNull();
    from(kept);

    visit("event-fah-lang-fon");
    expect(openSeats()).toHaveLength(before - 2);
    press(openSeats()[0]);
    press(button("ไปชำระเงิน"));
    settle();
    expect($<HTMLInputElement>("#name").value).toBe(""); // the next buyer starts with an empty form
    visit("tickets");
    press(button("ยกเลิกการจอง"));
    expect(saved()).toHaveLength(1);
    const held = new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, cancelable: true });
    act(() => { button("กดอีกครั้ง").dispatchEvent(held); });
    expect(held.defaultPrevented).toBe(true); // holding Enter down cannot confirm
    press(button("กดอีกครั้ง"));
    expect(saved()).toEqual([]);
    expect($(".empty").textContent).toContain("ยังไม่มีตั๋ว");
  });

  it("stops at six tickets and lets a picked seat go again", () => {
    visit("event-fah-lang-fon");
    for (let i = 0; i < 7; i++) press(openSeats()[i]);
    expect($(".warning").textContent).toContain("สูงสุด 6 ใบ");
    expect(all(".seat[aria-pressed=true]")).toHaveLength(6);
    press(openSeats()[0]);
    expect(all(".seat[aria-pressed=true]")).toHaveLength(5);
    expect($(".warning").textContent).toBe("");
  });

  it("counts standing tickets and starts over for another date or show", () => {
    visit("event-jazz-trok");
    press($("[aria-label='เพิ่มจำนวน']"));
    press($("[aria-label='เพิ่มจำนวน']"));
    press($("[aria-label='ลดจำนวน']"));
    expect($("output").textContent).toBe("1");
    press(button("โต๊ะนั่งชั้นลอย"));
    expect(openSeats().length).toBeGreaterThan(0);
    press(all(".pick button")[1]);
    expect($(".order-bar").textContent).toContain("ยังไม่ได้เลือกบัตร");
    press(openSeats()[0]);
    visit("event-lam-sing");
    expect($(".order-bar").textContent).toContain("ยังไม่ได้เลือกบัตร");
    visit("event-jazz-trok");
    expect($(".order-bar").textContent).toContain("ยังไม่ได้เลือกบัตร");
  });

  it("releases the seats when the hold runs out", () => {
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    press(button("ไปชำระเงิน"));
    settle();
    act(() => { vi.advanceTimersByTime(61_000); });
    expect($(".clock").textContent).toContain("8:59");
    act(() => { vi.advanceTimersByTime(HOLD_MS); });
    settle();
    expect($(".warning").textContent).toContain("หมดเวลา");
    expect($(".order-bar").textContent).toContain("ยังไม่ได้เลือกบัตร");
  });

  it("sends the buyer back when another tab took the seats", () => {
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    const ids = all(".seat[aria-pressed=true]").map((s) => s.getAttribute("aria-label")!.split(" ")[1]);
    press(button("ไปชำระเงิน"));
    settle();
    fillContact();
    const seats = ids.map((id) => ({ zone: "c", zoneName: "กลาง", price: 2550, id }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ code: "NW-THERE2", show: "fah-lang-fon", name: "x", venue: "x", date: "2027-02-20", time: "19:00", buyer: "x", seats, total: 1 }]));
    submit();
    settle();
    expect(saved()).toHaveLength(1);
    expect($(".warning").textContent).toContain("เพิ่งถูกจองไป");
  });

  const other = (ids: string[], date = "2027-02-20") => localStorage.setItem(STORAGE_KEY, JSON.stringify([{
    code: "NW-THERE2", show: "fah-lang-fon", name: "x", venue: "x", date, time: "19:00", buyer: "x", total: 1,
    seats: ids.map((id) => ({ zone: "c", zoneName: "กลาง", price: 2550, id })),
  }]));
  const pickedIds = () => all(".seat[aria-pressed=true]").map((s) => s.getAttribute("aria-label")!.split(" ")[1]);

  it("checks the seats again once it is this tab's turn, and ignores a second press meanwhile", () => {
    const waiting: (() => void)[] = [];
    Object.defineProperty(navigator, "locks", { configurable: true, value: { request: (_: string, work: () => void) => { waiting.push(work); return new Promise(() => {}); } } });
    try {
      visit("event-fah-lang-fon");
      press(button("2 ที่"));
      const ids = pickedIds();
      press(button("ไปชำระเงิน"));
      settle();
      fillContact();
      submit();
      submit();
      expect(waiting).toHaveLength(1);
      other(ids);
      act(() => waiting[0]());
      settle();
      expect(saved().map((t: { code: string }) => t.code)).toEqual(["NW-THERE2"]);
      expect($(".warning").textContent).toContain("เพิ่งถูกจองไป");
    } finally {
      Reflect.deleteProperty(navigator, "locks");
    }
  });

  it("drops a payment still waiting for its turn when the buyer goes back", () => {
    const waiting: (() => void)[] = [];
    Object.defineProperty(navigator, "locks", { configurable: true, value: { request: (_: string, work: () => void) => { waiting.push(work); return new Promise(() => {}); } } });
    try {
      visit("event-fah-lang-fon");
      press(button("2 ที่"));
      press(button("ไปชำระเงิน"));
      settle();
      fillContact();
      submit();
      window.location.hash = "event-fah-lang-fon"; // its turn comes before the page has re-rendered
      act(() => waiting[0]());
      settle();
      expect(saved()).toEqual([]);
      press(all(".seat[aria-pressed=true]")[0]);
      expect(saved()).toEqual([]);
      expect(pickedIds()).toHaveLength(1);
    } finally {
      Reflect.deleteProperty(navigator, "locks");
    }
  });

  it("drops only the seat another tab booked", () => {
    visit("event-fah-lang-fon");
    press(button("3 ที่"));
    const ids = pickedIds();
    other([ids[0]]);
    act(() => { window.dispatchEvent(new Event("storage")); });
    expect(pickedIds()).toEqual(ids.slice(1));
    expect($(".order-bar").textContent).toContain("2 ใบ");
    expect($(".warning").textContent).toContain("เพิ่งถูกจองไป");
  });

  it("says why a seat was dropped, over an older warning", () => {
    visit("event-fah-lang-fon");
    for (let i = 0; i < 7; i++) press(openSeats()[i]);
    expect($(".warning").textContent).toContain("สูงสุด 6 ใบ");
    other([pickedIds()[0]]);
    act(() => { window.dispatchEvent(new Event("storage")); });
    expect($(".warning").textContent).toContain("เพิ่งถูกจองไป");
    press(button("4 ที่"));
    press(button("ฝั่งซ้าย"));
    press(button("3 ที่"));
    expect($(".warning").textContent).toContain("สูงสุด 6 ใบ");
  });

  it("still books when the browser refuses the lock", async () => {
    Object.defineProperty(navigator, "locks", { configurable: true, value: { request: () => Promise.reject(new Error("refused")) } });
    try {
      visit("event-fah-lang-fon");
      press(button("2 ที่"));
      press(button("ไปชำระเงิน"));
      settle();
      fillContact();
      await act(async () => { $("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
      settle();
      expect(saved()).toHaveLength(1);
      expect($(".success").textContent).toContain("จองสำเร็จ");
    } finally {
      Reflect.deleteProperty(navigator, "locks");
    }
  });

  it("does not bring a dropped seat back when the other tab cancels", () => {
    visit("event-fah-lang-fon");
    press(button("3 ที่"));
    const ids = pickedIds();
    other([ids[0]]);
    act(() => { window.dispatchEvent(new Event("storage")); });
    localStorage.setItem(STORAGE_KEY, "[]");
    act(() => { window.dispatchEvent(new Event("storage")); });
    expect(pickedIds()).toEqual(ids.slice(1));
  });

  it("keeps the picks when the same date is pressed again, and other zones when seats are found together", () => {
    visit("event-fah-lang-fon");
    press(button("4 ที่"));
    press($(".pick [aria-pressed=true]"));
    expect(pickedIds()).toHaveLength(4);
    press(button("ฝั่งซ้าย"));
    press(button("3 ที่"));
    expect($(".warning").textContent).toContain("สูงสุด 6 ใบ");
    expect($(".order-bar").textContent).toContain("4 ใบ");
    press(button("2 ที่"));
    expect($(".order-bar").textContent).toContain("6 ใบ");
    expect($(".order-bar").textContent).toContain("กลาง");
  });

  it("keeps the hold running after going back to the seats", () => {
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    press(button("ไปชำระเงิน"));
    settle();
    visit("event-fah-lang-fon");
    expect(pickedIds()).toHaveLength(2);
    // A sleeping computer: the clock moved on, but no timer has run yet.
    vi.setSystemTime(Date.now() + HOLD_MS);
    press(button("ไปชำระเงิน"));
    settle();
    expect(window.location.hash).toBe("#event-fah-lang-fon");
    expect(pickedIds()).toEqual([]);
    expect($(".warning").textContent).toContain("หมดเวลา");
  });

  it("does not sell a show that started while the page was open", () => {
    vi.setSystemTime(new Date("2027-02-20T11:55:00Z")); // 18:55 in Thailand
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    press(button("ไปชำระเงิน"));
    settle();
    fillContact();
    vi.setSystemTime(new Date("2027-02-20T12:01:00Z"));
    submit();
    settle();
    expect(saved()).toEqual([]);
    expect($(".warning").textContent).toContain("ผ่านไปแล้ว");
    expect($(".pick [aria-pressed=true]").textContent).toContain("21");
  });

  it("moves to the next date when the show starts", () => {
    vi.setSystemTime(new Date("2027-02-20T11:59:30Z"));
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    act(() => { vi.advanceTimersByTime(60_000); });
    expect($(".pick [aria-pressed=true]").textContent).toContain("21");
    expect($(".order-bar").textContent).toContain("ผ่านไปแล้ว");
    expect(pickedIds()).toEqual([]);
  });

  it("leaves the checkout when another tab books a held seat", () => {
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    const ids = pickedIds();
    press(button("ไปชำระเงิน"));
    settle();
    other([ids[0]]);
    act(() => { window.dispatchEvent(new Event("storage")); });
    act(() => { vi.advanceTimersByTime(1000); });
    settle();
    expect(window.location.hash).toBe("#event-fah-lang-fon");
    expect(pickedIds()).toEqual([ids[1]]);
    expect($(".warning").textContent).toContain("เพิ่งถูกจองไป");
  });

  it("leaves the checkout as soon as the show starts", () => {
    vi.setSystemTime(new Date("2027-02-20T11:59:30Z"));
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    press(button("ไปชำระเงิน"));
    settle();
    act(() => { vi.advanceTimersByTime(31_000); });
    settle();
    expect(window.location.hash).toBe("#event-fah-lang-fon");
    expect($(".warning").textContent).toContain("ผ่านไปแล้ว");
  });

  it("starts a new hold after every held seat was booked elsewhere", () => {
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    const ids = pickedIds();
    press(button("ไปชำระเงิน"));
    settle();
    act(() => { vi.advanceTimersByTime(HOLD_MS - 5000); });
    other(ids);
    visit("event-fah-lang-fon");
    expect(pickedIds()).toEqual([]);
    press(button("2 ที่"));
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(pickedIds()).toHaveLength(2);
  });

  it("does not open the checkout without a hold", () => {
    visit("event-fah-lang-fon");
    press(button("2 ที่"));
    press(button("ไปชำระเงิน"));
    settle();
    visit("event-fah-lang-fon");
    press(button("21 ก.พ."));
    press(button("2 ที่"));
    visit("checkout"); // the browser's Forward button
    expect(host.querySelector("form .go")).toBeNull();
    expect(all(".shows li")).toHaveLength(6);
  });

  it("shows the listing for a checkout link with nothing picked", () => {
    visit("checkout");
    expect(all(".shows li")).toHaveLength(6);
  });
});
