import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { FEE, baht, contactProblem, formatDay, orderTotal, seatLabel, type Contact, type Seat, type Show } from "@/lib/concerts";

const METHODS = [["qr", "พร้อมเพย์"], ["card", "บัตรเครดิตหรือเดบิต"], ["shop", "จ่ายที่เคาน์เตอร์ร้านสะดวกซื้อ"]] as const;
const FIELDS = [
  { key: "name", label: "ชื่อ-นามสกุล", type: "text", autoComplete: "name" },
  { key: "email", label: "อีเมล", type: "email", autoComplete: "email" },
  { key: "tel", label: "เบอร์มือถือ", type: "tel", autoComplete: "tel" },
] as const;

type Props = {
  show: Show; date: string; seats: Seat[]; until: number; contact: Contact;
  onContact: (contact: Contact) => void; onExpire: () => void; onPay: () => void;
};

export function Checkout({ show, date, seats, until, contact, onContact, onExpire, onPay }: Props) {
  const [now, setNow] = useState(() => Date.now());
  const [method, setMethod] = useState<string>("qr");
  const [problem, setProblem] = useState<ReturnType<typeof contactProblem>>(null);
  const tick = useEffectEvent(() => { if (Date.now() >= until) onExpire(); else setNow(Date.now()); });
  useEffect(() => {
    const timer = setInterval(() => tick(), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, Math.ceil((until - now) / 1000));
  const total = orderTotal(seats);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = contactProblem(contact);
    setProblem(found);
    if (found) return event.currentTarget.querySelector<HTMLInputElement>(`#${found.field}`)?.focus();
    if (Date.now() >= until) return onExpire();
    onPay();
  };

  return (
    <div className="wrap">
      <div className="page-head"><a className="back" href={`#event-${show.id}`}>กลับไปแก้ที่นั่ง</a><h1>ยืนยันการจอง</h1></div>
      <div className="pay">
        <form onSubmit={submit} noValidate>
          {FIELDS.map(({ key, label, type, autoComplete }) => (
            <label key={key}>{label}
              <input id={key} type={type} autoComplete={autoComplete} value={contact[key]} aria-invalid={problem?.field === key || undefined} aria-describedby={problem?.field === key ? "problem" : undefined}
                onChange={(e) => onContact({ ...contact, [key]: e.target.value })} />
            </label>
          ))}
          <fieldset>
            <legend>วิธีชำระเงิน</legend>
            {METHODS.map(([value, label]) => <label key={value} className="method"><input type="radio" name="method" value={value} checked={method === value} onChange={() => setMethod(value)} />{label}</label>)}
          </fieldset>
          <p id="problem" className="error" role="alert">{problem?.text}</p>
          <button className="go" type="submit">จำลองการจ่าย {baht(total)}</button>
          <p className="soft">ขั้นตอนนี้เป็นการจำลอง ไม่ตัดเงินและไม่ขอเลขบัตร อีเมลกับเบอร์มือถือจะไม่ถูกบันทึกหรือส่งไปไหน</p>
        </form>
        <aside className="summary" aria-label="สรุปการจอง">
          <p className="clock">กันที่นั่งไว้อีก {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} นาที</p>
          <h2>{show.name}</h2>
          <p>{formatDay(date)} เวลา {show.time} น.<br />{show.venue} {show.city}</p>
          <ul>
            {seats.map((seat) => <li key={seat.zone + seat.id}><span>{seatLabel(seat)}</span><span>{baht(seat.price)}</span></li>)}
            <li><span>ค่าบริการ {seats.length} x {FEE}</span><span>{baht(seats.length * FEE)}</span></li>
            <li className="total"><span>รวม</span><span>{baht(total)}</span></li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
