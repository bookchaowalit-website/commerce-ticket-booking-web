"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { Checkout } from "@/components/checkout";
import { Listing } from "@/components/listing";
import { ShowPage } from "@/components/show-page";
import { Tickets } from "@/components/tickets";
import { BASE_DAY, HOLD_MS, bangkokNow, createTicket, inTurn, isOpen, nextDate, openSeats, showsOn, ticketStore, type Contact, type Seat } from "@/lib/concerts";

const onHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};
const everyMinute = (listener: () => void) => {
  const timer = setInterval(listener, 60_000);
  return () => clearInterval(timer);
};

type Order = { show: string; date: string; seats: Seat[]; until: number; notice: string };
const EMPTY: Order = { show: "", date: "", seats: [], until: 0, notice: "" };
const NO_CONTACT: Contact = { name: "", email: "", tel: "" };
const HOLD_OVER = "หมดเวลากันที่นั่งแล้ว เลือกใหม่ได้เลย";
const DATE_OVER = "รอบที่เลือกผ่านไปแล้ว เลือกรอบใหม่ได้เลย";
const SEATS_GONE = "ที่นั่งบางส่วนที่เลือกเพิ่งถูกจองไป เอาออกให้แล้ว";

export default function Home() {
  // The server renders the listing for BASE_DAY; the visitor's hash and the real time apply after hydration.
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => "");
  const now = useSyncExternalStore(everyMinute, () => bangkokNow(), () => BASE_DAY);
  const tickets = useSyncExternalStore(ticketStore.subscribe, ticketStore.getSnapshot, ticketStore.getServerSnapshot);
  const [order, setOrder] = useState<Order>(EMPTY);
  const [filter, setFilter] = useState({ q: "", city: "", genre: "" });
  const [contact, setContact] = useState<Contact>(NO_CONTACT);
  const [booked, setBooked] = useState("");
  const main = useRef<HTMLElement>(null);
  const shown = useRef(hash);
  const paying = useRef<object | null>(null); // the payment waiting for its turn; leaving the checkout drops it

  useEffect(() => {
    if (shown.current === hash) return;
    shown.current = hash;
    paying.current = null;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [hash]);

  const shows = showsOn(now);
  const show = shows.find((item) => `event-${item.id}` === hash);
  const ordered = shows.find((item) => item.id === order.show);
  const go = (to: string) => { window.location.hash = to; };

  // A selection belongs to one show and a date that is still open: anything else starts a new one.
  let current = order;
  if (show && (order.show !== show.id || !show.dates.includes(order.date) || !isOpen(show, order.date, now))) {
    current = { ...EMPTY, show: show.id, date: nextDate(show, now), notice: order.show === show.id && order.seats.length ? DATE_OVER : "" };
    setOrder(current);
  } else if (show) {
    // Another tab may have booked some of the picked seats: drop only those, for good.
    const seats = openSeats(show, order.date, order.seats, tickets);
    if (seats.length < order.seats.length) {
      current = { ...order, seats, until: seats.length ? order.until : 0, notice: SEATS_GONE };
      setOrder(current);
    }
  }

  const isOver = (until: number) => until > 0 && Date.now() >= until;
  const release = (notice: string) => {
    const time = bangkokNow();
    const again = showsOn(time).find((item) => item.id === order.show);
    if (again) setOrder({ ...EMPTY, show: again.id, date: isOpen(again, order.date, time) ? order.date : nextDate(again, time), notice });
    if (window.location.hash === "#checkout") go(`event-${order.show}`);
  };
  // The hold runs on every view, so leaving the checkout does not stop it.
  const checkHold = useEffectEvent(() => {
    if (isOver(order.until)) release(HOLD_OVER);
    else if (ordered && !isOpen(ordered, order.date, bangkokNow())) release(DATE_OVER);
    else if (hash === "checkout" && ordered && openSeats(ordered, order.date, order.seats, tickets).length < order.seats.length) go(`event-${order.show}`);
  });
  useEffect(() => {
    if (!order.until) return;
    const timer = setInterval(() => checkHold(), 1000);
    return () => clearInterval(timer);
  }, [order.until]);

  const pay = () => {
    if (paying.current) return;
    const attempt = {};
    paying.current = attempt;
    inTurn(() => {
      if (paying.current !== attempt || window.location.hash !== "#checkout") return;
      paying.current = null;
      if (isOver(order.until)) return release(HOLD_OVER);
      if (ordered && !isOpen(ordered, order.date, bangkokNow())) return release(DATE_OVER);
      const ticket = ordered && createTicket(ordered, order.date, order.seats, contact.name, ticketStore.getSnapshot());
      if (!ticket) return go(`event-${order.show}`); // the show page drops the seats that are gone and says so
      ticketStore.update((saved) => [...saved, ticket]);
      setOrder(EMPTY);
      setContact(NO_CONTACT);
      setBooked(ticket.code);
      go("tickets");
    });
  };

  let view;
  if (show) {
    view = <ShowPage key={show.id} show={show} date={current.date} seats={current.seats} tickets={tickets} now={now} notice={current.notice}
      onDate={(date) => { if (date !== current.date) setOrder({ ...EMPTY, show: show.id, date }); }}
      onSeats={(seats) => setOrder({ ...current, seats, until: seats.length ? current.until : 0, notice: "" })}
      onNext={() => {
        if (isOver(current.until)) return release(HOLD_OVER);
        setOrder({ ...current, until: current.until || Date.now() + HOLD_MS, notice: "" });
        go("checkout");
      }} />;
  } else if (hash === "checkout" && ordered && order.seats.length && order.until) {
    view = <Checkout show={ordered} date={order.date} seats={order.seats} until={order.until} contact={contact} onContact={setContact} onPay={pay} />;
  } else if (hash === "tickets") {
    view = <Tickets tickets={tickets} booked={tickets.some((ticket) => ticket.code === booked) ? booked : ""}
      onCancel={(code) => { setBooked(""); inTurn(() => ticketStore.update((saved) => saved.filter((ticket) => ticket.code !== code))); }} />;
  } else {
    view = <Listing shows={shows} now={now} filter={filter} onFilter={setFilter} />;
  }

  return (
    <>
      <a className="skip" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus(); }}>ข้ามไปเนื้อหา</a>
      <header className="top-bar"><div className="wrap">
        <a className="logo" href="#home">หน้าเวที</a>
        <a className="button my-tickets" href="#tickets" onClick={() => setBooked("")}>ตั๋วของฉัน</a>
      </div></header>
      <main id="main" ref={main} tabIndex={-1}>{view}</main>
      <footer className="foot"><div className="wrap">
        <p>เว็บตัวอย่าง ศิลปิน สถานที่ และราคาเป็นข้อมูลสมมติ ไม่มีการเก็บเงินจริง ตั๋วเก็บไว้ในเบราว์เซอร์นี้เท่านั้น</p>
        <nav aria-label="ลิงก์ของเว็บไซต์">
          <a href="https://bookchaowalit.com/">Bookchaowalit</a>
          <a href="https://github.com/bookchaowalit-website/commerce-ticket-booking-web">Source</a>
          <a href="https://bookchaowalit.com/privacy">Privacy</a>
          <a href="https://monitor.bookchaowalit.com/">Status</a>
        </nav>
      </div></footer>
    </>
  );
}
