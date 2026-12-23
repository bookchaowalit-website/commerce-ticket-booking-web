import { useRef, useState } from "react";
import { Poster } from "@/components/art";
import { AISLE, MAX_SEATS, baht, bestSeats, formatDay, isOpen, orderTotal, seatIn, seatLabel, seatRows, seatsLeft, type Seat, type Show, type Ticket } from "@/lib/concerts";

type Props = {
  show: Show; date: string; seats: Seat[]; tickets: Ticket[]; now: string; notice: string;
  onDate: (date: string) => void; onSeats: (seats: Seat[]) => void; onNext: () => void;
};

export function ShowPage({ show, date, seats, tickets, now, notice, onDate, onSeats, onNext }: Props) {
  const [zoneKey, setZoneKey] = useState((show.zones.find((z) => z.key === "c") ?? show.zones[0]).key);
  const [warning, setWarning] = useState("");
  const [seen, setSeen] = useState({ notice, tickets });
  if (notice !== seen.notice || tickets !== seen.tickets) { // this news is newer than the warning on screen
    setSeen({ notice, tickets });
    setWarning("");
  }
  const picker = useRef<HTMLElement>(null);
  const zone = show.zones.find((z) => z.key === zoneKey) ?? show.zones[0];
  const rows = seatRows(show, date, zone, tickets);
  const inZone = seats.filter((s) => s.zone === zone.key);
  const message = warning || notice;

  const change = (next: Seat[], text = "") => { setWarning(text); onSeats(next); };
  const add = (id: string) => (seats.length >= MAX_SEATS ? setWarning(`เลือกได้สูงสุด ${MAX_SEATS} ใบต่อการจอง`) : change([...seats, seatIn(zone, id)]));
  const toggle = (id: string) => {
    const without = seats.filter((s) => !(s.zone === zone.key && s.id === id));
    if (without.length < seats.length) change(without);
    else add(id);
  };
  const more = () => {
    if (inZone.length >= seatsLeft(show, date, zone, tickets)) return setWarning("โซนนี้เต็มแล้ว");
    const used = new Set(inZone.map((s) => s.id));
    let n = 1;
    while (used.has(`#${n}`)) n++;
    add(`#${n}`);
  };
  const less = () => { const last = inZone[inZone.length - 1]; change(seats.filter((s) => s !== last)); };
  const together = (count: number) => {
    const others = seats.filter((s) => s.zone !== zone.key);
    if (others.length + count > MAX_SEATS) return setWarning(`เลือกได้สูงสุด ${MAX_SEATS} ใบต่อการจอง`);
    const ids = bestSeats(rows, count);
    if (ids) change([...others, ...ids.map((id) => seatIn(zone, id))]);
    else setWarning(`โซนนี้ไม่มีที่ว่างติดกัน ${count} ที่ ลองโซนอื่น`);
  };

  return (
    <>
      <section className="show-top"><div className="wrap">
        <Poster art={show.art} name={show.name} />
        <div>
          <a className="back" href="#home">กลับไปดูงานทั้งหมด</a>
          <h1>{show.name}</h1>
          <p>{show.tagline}</p>
          <p>{show.venue} {show.city} เริ่ม {show.time} น. <span className="together">(เปิดประตูก่อน 1 ชั่วโมง)</span></p>
        </div>
      </div></section>
      <div className="wrap">
        <p className="about">{show.about}</p>
        <h2>เลือกรอบ</h2>
        <div className="pick">
          {show.dates.map((day) => <button key={day} type="button" aria-pressed={day === date} disabled={!isOpen(show, day, now)} onClick={() => { setWarning(""); onDate(day); }}>{formatDay(day)}</button>)}
        </div>
        <div className="book">
          <section aria-labelledby="zones-title">
            <h2 id="zones-title">เลือกโซน</h2>
            <p className="stage">เวที</p>
            <div className="zones">
              {show.zones.map((z) => (
                <button key={z.key} type="button" data-wide={z.key === "s" || z.key === "b" || undefined} aria-pressed={z.key === zone.key}
                  onClick={(event) => { setWarning(""); setZoneKey(z.key); if (event.detail > 0 && window.innerWidth <= 900) picker.current?.scrollIntoView({ block: "start" }); }}>
                  <strong>{z.name}</strong><span>{baht(z.price)}</span><span>เหลือ {seatsLeft(show, date, z, tickets)}</span>
                </button>
              ))}
            </div>
          </section>
          <section ref={picker} aria-labelledby="seats-title">
            <h2 id="seats-title">{zone.name}</h2>
            {zone.cols ? (
              <>
                <ul className="legend" aria-label="ความหมายของสี"><li data-state="open">ว่าง</li><li data-state="picked">ที่เลือก</li><li data-state="taken">ไม่ว่าง</li></ul>
                <p className="sr">แถว A ใกล้เวทีที่สุด</p>
                <div className="seats">
                  {rows.map(({ row, seats: line }) => (
                    <div key={row} role="group" aria-label={`แถว ${row}`}>
                      <span aria-hidden="true">{row}</span>
                      {line.map((seat, i) => (
                        <button key={seat.id} type="button" className="seat" data-aisle={i === AISLE || undefined} disabled={seat.taken} onClick={() => toggle(seat.id)}
                          aria-label={seat.taken ? `ที่นั่ง ${seat.id} ไม่ว่าง` : `ที่นั่ง ${seat.id}`}
                          aria-pressed={seat.taken ? undefined : inZone.some((s) => s.id === seat.id)}>{seat.taken ? "×" : seat.id.slice(1)}</button>
                      ))}
                    </div>
                  ))}
                </div>
                <p>ให้เลือกที่ติดกันให้</p>
                <div className="pick">{[2, 3, 4].map((count) => <button key={count} type="button" onClick={() => together(count)}>{count} ที่</button>)}</div>
              </>
            ) : (
              <>
                <p className="soft">บัตรยืน ไม่ระบุตำแหน่ง ใครมาก่อนได้อยู่หน้า</p>
                <div className="quantity">
                  <button type="button" aria-label="ลดจำนวน" disabled={!inZone.length} onClick={less}>−</button>
                  <output>{inZone.length}</output>
                  <button type="button" aria-label="เพิ่มจำนวน" onClick={more}>+</button>
                  <span>ใบ</span>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
      <div className="order-bar"><div className="wrap">
        <div>
          <p className="warning" role="alert">{message}</p>
          <div aria-live="polite">
            {seats.length ? <><strong>{baht(orderTotal(seats))}</strong><p>{seats.length} ใบ: {seats.map(seatLabel).join(", ")}</p></> : <p>ยังไม่ได้เลือกบัตร (สูงสุด {MAX_SEATS} ใบ)</p>}
          </div>
        </div>
        <button type="button" className="go" disabled={!seats.length} onClick={onNext}>ไปชำระเงิน</button>
      </div></div>
    </>
  );
}
