import { useState } from "react";
import { Qr } from "@/components/qr";
import { baht, formatDay, seatLabel, type Ticket } from "@/lib/concerts";

export function Tickets({ tickets, booked, onCancel }: { tickets: Ticket[]; booked: string; onCancel: (code: string) => void }) {
  const [asking, setAsking] = useState("");
  const sorted = [...tickets].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="wrap page">
      <h1>ตั๋วของฉัน</h1>
      {booked ? <p className="success" role="status">จองสำเร็จ รหัส {booked}</p> : null}
      {sorted.length ? sorted.map((ticket) => (
        <article className="ticket" key={ticket.code}>
          <div>
            <h2>{ticket.name}</h2>
            <p>{ticket.venue}</p>
            <dl>
              <div><dt>วันที่</dt><dd>{formatDay(ticket.date)}</dd></div>
              <div><dt>เวลา</dt><dd>{ticket.time} น.</dd></div>
              <div><dt>ผู้จอง</dt><dd>{ticket.buyer}</dd></div>
              <div><dt>ยอดรวม</dt><dd>{baht(ticket.total)}</dd></div>
              <div><dt>บัตร {ticket.seats.length} ใบ</dt><dd>{ticket.seats.map(seatLabel).join(", ")}</dd></div>
            </dl>
            <button type="button" onKeyDown={(event) => { if (event.repeat) event.preventDefault(); }} onClick={() => (asking === ticket.code ? onCancel(ticket.code) : setAsking(ticket.code))}>
              {asking === ticket.code ? "กดอีกครั้งเพื่อยืนยันยกเลิก" : "ยกเลิกการจอง"}
            </button>
          </div>
          <div className="stub"><Qr text={ticket.code} /><strong>{ticket.code}</strong><span>ตั๋วตัวอย่าง</span></div>
        </article>
      )) : (
        <div className="empty"><p>ยังไม่มีตั๋ว จองงานแรกแล้วตั๋วจะมาอยู่ตรงนี้</p><a className="button go" href="#home">ดูงานทั้งหมด</a></div>
      )}
    </div>
  );
}
