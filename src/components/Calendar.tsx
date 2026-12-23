import { useState } from 'react';
import type { DayMark } from '../lib/cycle';
import { formatFull, monthGrid, type DateStr } from '../lib/dates';

function describe(date: DateStr, mark: DayMark | undefined, isToday: boolean): string {
  return [
    formatFull(date),
    isToday && 'hôm nay',
    mark?.period === 'actual' && 'hành kinh',
    mark?.period === 'predicted' && 'dự đoán hành kinh',
    mark?.ovulation ? 'rụng trứng ước tính' : mark?.fertile && 'dễ thụ thai',
  ].filter(Boolean).join(', ');
}

export function Calendar({ marks, today }: { marks: Map<DateStr, DayMark>; today: DateStr }) {
  const [ty = 0, tm = 1] = today.split('-').map(Number);
  const [offset, setOffset] = useState(0);
  const index = ty * 12 + (tm - 1) + offset;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;

  return (
    <section className="calendar" aria-labelledby="cal-title">
      <header>
        <h2 id="cal-title" aria-live="polite">Tháng {month}, {year}</h2>
        <div className="cal-nav">
          {offset !== 0 && <button className="link" onClick={() => setOffset(0)}>Về hôm nay</button>}
          <button className="round" aria-label="Tháng trước" onClick={() => setOffset(offset - 1)}>‹</button>
          <button className="round" aria-label="Tháng sau" onClick={() => setOffset(offset + 1)}>›</button>
        </div>
      </header>
      <div className="week" aria-hidden="true">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <ol className="days">
        {monthGrid(year, month).map((date, i) => {
          if (!date) return <li key={i} aria-hidden="true" />;
          const m = marks.get(date);
          const cls = ['day', m?.period, m?.fertile && 'fertile', m?.ovulation && 'ovulation', date === today && 'today'];
          return (
            <li key={date} className={cls.filter(Boolean).join(' ')}>
              <span aria-hidden="true">{Number(date.slice(8))}</span>
              <span className="sr">{describe(date, m, date === today)}</span>
            </li>
          );
        })}
      </ol>
      <ul className="legend">
        <li><i className="key actual" />Hành kinh</li>
        <li><i className="key predicted" />Dự đoán</li>
        <li><i className="key fertile" />Dễ thụ thai</li>
        <li><i className="key ovulation" />Rụng trứng</li>
      </ul>
      <p className="note">
        <strong>Không dùng Moon Day để tránh thai.</strong> Ngày rụng trứng và những ngày dễ thụ thai chỉ là ước tính theo lịch,
        có thể lệch nhiều ngày. Kết quả không thay cho tư vấn y tế.
      </p>
    </section>
  );
}
