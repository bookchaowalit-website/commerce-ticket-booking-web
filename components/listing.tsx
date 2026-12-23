import { Poster, StageScene } from "@/components/art";
import { baht, formatDay, isOpen, lowestPrice, nextDate, options, searchShows, type Show } from "@/lib/concerts";

type Filter = { q: string; city: string; genre: string };

export function Listing({ shows, now, filter, onFilter }: { shows: Show[]; now: string; filter: Filter; onFilter: (filter: Filter) => void }) {
  const found = searchShows(shows, filter);
  const first = shows[0];
  const datesLeft = (show: Show) => show.dates.filter((day) => isOpen(show, day, now)).length;
  return (
    <>
      <section className="hero"><div className="wrap">
        <div className="hero-text">
          <h1>คืนนี้อยากไปยืนหน้าเวทีไหน</h1>
          <p>เลือกงาน เลือกที่นั่งจากผัง แล้วรับตั๋วในเครื่องได้เลย</p>
          <a className="button go" href={`#event-${first.id}`}>จอง {first.name} {formatDay(nextDate(first, now), true)}</a>
        </div>
        <StageScene />
      </div></section>
      <div className="wrap">
        <div className="find" role="search">
          <label>ค้นหา<input id="q" type="search" placeholder="ชื่อวง หรือสถานที่" value={filter.q} onChange={(e) => onFilter({ ...filter, q: e.target.value })} /></label>
          {([["city", "จังหวัด"], ["genre", "แนวเพลง"]] as const).map(([key, label]) => (
            <label key={key}>{label}
              <select id={key} value={filter[key]} onChange={(e) => onFilter({ ...filter, [key]: e.target.value })}>
                <option value="">ทั้งหมด</option>
                {options(shows, key).map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          ))}
        </div>
        <p className="sr" role="status">พบ {found.length} งาน</p>
        {found.length ? (
          <ul className="shows">
            {found.map((show) => (
              <li key={show.id}><a href={`#event-${show.id}`}>
                <Poster art={show.art} name={show.name} />
                <h2>{show.name}</h2>
                <p>{show.tagline}</p>
                <p className="soft">{formatDay(nextDate(show, now))}{datesLeft(show) > 1 ? ` (${datesLeft(show)} รอบ)` : ""}<br />{show.venue} {show.city}</p>
                <p><strong>เริ่ม {baht(lowestPrice(show))}</strong></p>
              </a></li>
            ))}
          </ul>
        ) : (
          <div className="empty"><h2>ไม่พบงานที่ตรงกับที่ค้นหา</h2><button type="button" onClick={() => onFilter({ q: "", city: "", genre: "" })}>ล้างตัวกรอง</button></div>
        )}
      </div>
    </>
  );
}
