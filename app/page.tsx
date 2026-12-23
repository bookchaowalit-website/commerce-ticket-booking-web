"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Checkout } from "@/components/checkout";
import { Listing } from "@/components/listing";
import { ShowPage } from "@/components/show-page";
import { Tickets } from "@/components/tickets";
import { BASE_DAY, HOLD_MS, bangkokDay, createTicket, nextDate, showsOn, ticketStore, type Contact, type Seat } from "@/lib/concerts";

const onHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};
const never = () => () => {};

type Order = { show: string; date: string; seats: Seat[]; until: number };
const EMPTY: Order = { show: "", date: "", seats: [], until: 0 };

export default function Home() {
  // The server renders the listing for BASE_DAY; the visitor's hash and the real day apply after hydration.
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => "");
  const today = useSyncExternalStore(never, () => bangkokDay(), () => BASE_DAY);
  const tickets = useSyncExternalStore(ticketStore.subscribe, ticketStore.getSnapshot, ticketStore.getServerSnapshot);
  const [order, setOrder] = useState<Order>(EMPTY);
  const [filter, setFilter] = useState({ q: "", city: "", genre: "" });
  const [contact, setContact] = useState<Contact>({ name: "", email: "", tel: "" });
  const [notice, setNotice] = useState("");
  const [booked, setBooked] = useState("");
  const main = useRef<HTMLElement>(null);
  const shown = useRef(hash);

  useEffect(() => {
    if (shown.current === hash) return;
    shown.current = hash;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [hash]);

  const shows = showsOn(today);
  const show = shows.find((item) => `event-${item.id}` === hash);
  const ordered = shows.find((item) => item.id === order.show);
  const go = (to: string) => { window.location.hash = to; };

  // A selection belongs to one show and date: opening another show starts a new one.
  const current: Order = show && (order.show !== show.id || !show.dates.includes(order.date))
    ? { ...EMPTY, show: show.id, date: nextDate(show, today) } : order;

  const backToSeats = (text: string) => {
    setNotice(text);
    setOrder({ ...order, seats: [], until: 0 });
    go(`event-${order.show}`);
  };
  const pay = () => {
    const ticket = ordered && createTicket(ordered, order.date, order.seats, contact.name, ticketStore.getSnapshot());
    if (!ticket) return backToSeats("ที่นั่งที่เลือกเพิ่งถูกจองไป เลือกใหม่ได้เลย");
    ticketStore.update((saved) => [...saved, ticket]);
    setOrder(EMPTY);
    setBooked(ticket.code);
    go("tickets");
  };

  let view;
  if (show) {
    view = <ShowPage key={show.id} show={show} date={current.date} seats={current.seats} tickets={tickets} today={today} notice={notice}
      onDate={(date) => { setNotice(""); setOrder({ ...EMPTY, show: show.id, date }); }}
      onSeats={(seats) => { setNotice(""); setOrder({ ...current, seats }); }}
      onNext={() => { setOrder({ ...current, until: current.until > Date.now() ? current.until : Date.now() + HOLD_MS }); go("checkout"); }} />;
  } else if (hash === "checkout" && ordered && order.seats.length) {
    view = <Checkout show={ordered} date={order.date} seats={order.seats} until={order.until} contact={contact} onContact={setContact}
      onExpire={() => backToSeats("หมดเวลากันที่นั่งแล้ว เลือกใหม่ได้เลย")} onPay={pay} />;
  } else if (hash === "tickets") {
    view = <Tickets tickets={tickets} booked={booked}
      onCancel={(code) => { setBooked(""); ticketStore.update((saved) => saved.filter((ticket) => ticket.code !== code)); }} />;
  } else {
    view = <Listing shows={shows} today={today} filter={filter} onFilter={setFilter} />;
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
