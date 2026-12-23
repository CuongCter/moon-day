import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { averagePeriodLength, markDays, summarize, type CycleSummary, type Period, type Settings } from '../lib/cycle';
import { addDays, diffDays, formatFull, formatShort, todayStr, weekdayName } from '../lib/dates';
import type { Store } from '../lib/store';
import { Calendar } from './Calendar';
import { CycleDial } from './CycleDial';
import { PeriodDialog } from './PeriodDialog';
import { SettingsDialog } from './SettingsDialog';
import { useSave } from './useSave';

const PHASE_TEXT: Record<CycleSummary['phase'], string> = {
  period: 'Đang trong kỳ. Nghỉ ngơi và giữ ấm nhé.',
  follicular: 'Giai đoạn nang trứng, cơ thể đang hồi lại sau kỳ.',
  fertile: 'Đang trong những ngày dễ thụ thai.',
  ovulation: 'Hôm nay là ngày rụng trứng ước tính.',
  luteal: 'Giai đoạn hoàng thể, có thể hơi mệt hoặc dễ xúc động.',
  late: 'Lệch vài ngày là chuyện thường gặp.',
};

function headline(s: CycleSummary): string {
  if (s.phase === 'period') return `Ngày thứ ${s.cycleDay} của kỳ`;
  if (s.daysLate > 0) return `Trễ ${s.daysLate} ngày so với dự đoán`;
  if (s.daysUntilNext === 0) return 'Kỳ mới dự kiến hôm nay';
  return `Còn ${s.daysUntilNext} ngày đến kỳ tới`;
}

/** Ngày hôm nay, tự đổi khi người dùng quay lại trang sang ngày mới. */
function useToday() {
  const [today, setToday] = useState(todayStr);
  useEffect(() => {
    const update = () => setToday(todayStr());
    const timer = setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return today;
}

interface Props {
  store: Store;
  settings: Settings;
  periods: Period[];
  user: User;
  onSignOut: () => void;
}

type Open = { kind: 'add' } | { kind: 'edit'; period: Period } | { kind: 'settings' } | null;

export function Home({ store, settings, periods, user, onSignOut }: Props) {
  const today = useToday();
  const [open, setOpen] = useState<Open>(null);
  const { busy, error, run } = useSave();
  const s = useMemo(() => summarize(periods, settings, today), [periods, settings, today]);
  const marks = useMemo(() => markDays(periods, settings, today), [periods, settings, today]);
  const close = () => setOpen(null);

  return (
    <>
      <div className="night hero">
        <header className="top">
          <span className="brand">Moon Day</span>
          <button className="link light-link" onClick={() => setOpen({ kind: 'settings' })}>Cài đặt</button>
        </header>
        <main className="hero-main">
          {s && <CycleDial s={s} />}
          <div className="hero-text">
            <p className="hello">Chào {settings.nickname || 'bạn'}</p>
            <h1>{s ? headline(s) : 'Chưa có kỳ nào được ghi'}</h1>
            {s ? <HeroDetail s={s} /> : <p>Thêm kỳ gần nhất để xem dự đoán.</p>}
            <div className="row">
              {s?.canMarkEnd && (
                <button className="btn light" disabled={busy}
                  onClick={() => run(() => store.savePeriod({ ...s.last, end: today }))}>
                  Hôm nay là ngày cuối
                </button>
              )}
              {s && s.cycleDay > 14 && (
                <button className="btn light" disabled={busy}
                  onClick={() => run(() => store.savePeriod({ start: today, end: null }))}>
                  Kỳ mới bắt đầu hôm nay
                </button>
              )}
              <button className={`btn ${s ? 'ghost-light' : 'light'}`} onClick={() => setOpen({ kind: 'add' })}>
                Thêm kỳ kinh
              </button>
            </div>
            {error && <p className="error-light" role="alert">{error}</p>}
          </div>
        </main>
      </div>

      <div className="page">
        <Calendar marks={marks} today={today} />
        <div className="side">
          {s && <Averages s={s} />}
          <History periods={periods} onEdit={(period) => setOpen({ kind: 'edit', period })} />
        </div>
      </div>

      {open?.kind === 'settings' && (
        <SettingsDialog store={store} settings={settings} email={user.email} onSignOut={onSignOut} onClose={close} />
      )}
      {(open?.kind === 'add' || open?.kind === 'edit') && (
        <PeriodDialog store={store} periods={periods} today={today} onClose={close}
          periodLength={averagePeriodLength(periods, settings)}
          editing={open.kind === 'edit' ? open.period : undefined} />
      )}
    </>
  );
}

function HeroDetail({ s }: { s: CycleSummary }) {
  const { next, margin } = s;
  return (
    <>
      {s.daysLate < 7 && <p>{PHASE_TEXT[s.phase]}</p>}
      <p>
        {s.daysLate > 0 ? 'Kỳ này dự kiến từ ' : 'Kỳ tới dự kiến '}
        <strong>
          {margin > 0
            ? `${formatShort(addDays(next.start, -margin))} đến ${formatShort(addDays(next.start, margin))}`
            : `${weekdayName(next.start).toLowerCase()}, ${formatShort(next.start)}`}
        </strong>
        .{s.daysUntilNext >= 0 && next.ovulation >= addDays(s.last.start, s.cycleDay - 1) && (
          <> Rụng trứng khoảng <strong>{formatShort(next.ovulation)}</strong>.</>
        )}
      </p>
    </>
  );
}

function Averages({ s }: { s: CycleSummary }) {
  return (
    <section>
      <h2>Chu kỳ của bạn</h2>
      <p>
        Mỗi chu kỳ khoảng <strong>{s.cycleLength} ngày</strong>, hành kinh khoảng <strong>{s.periodLength} ngày</strong>.{' '}
        {s.sampleSize > 0
          ? `Tính từ ${s.sampleSize} chu kỳ gần nhất.`
          : 'Đây là số bạn đã nhập; ghi thêm một kỳ nữa để có số trung bình thật.'}
      </p>
      {s.irregular && <p className="note">Các chu kỳ gần đây chênh nhau hơn 7 ngày nên dự đoán kém chính xác hơn.</p>}
      {s.unusualLength && (
        <p className="note">Chu kỳ thường dài 21–35 ngày. Nếu bạn hay nằm ngoài khoảng này, nên hỏi bác sĩ phụ khoa.</p>
      )}
      {s.daysLate >= 7 && (
        <p className="note">Đã trễ từ một tuần. Nếu có khả năng mang thai, hãy thử thai; nếu trễ kéo dài, nên đi khám.</p>
      )}
    </section>
  );
}

function History({ periods, onEdit }: { periods: Period[]; onEdit: (p: Period) => void }) {
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => [...periods].sort((a, b) => b.start.localeCompare(a.start)), [periods]);
  const shown = all ? sorted : sorted.slice(0, 6);
  return (
    <section>
      <h2>Lịch sử</h2>
      {sorted.length === 0 && <p>Các kỳ bạn ghi sẽ nằm ở đây.</p>}
      <ul className="history">
        {shown.map((p, i) => {
          const later = sorted[i - 1];
          return (
            <li key={p.start}>
              <div>
                <strong>{formatFull(p.start)}{p.end && ` đến ${formatShort(p.end)}`}</strong>
                <small>
                  {p.end ? `Hành kinh ${diffDays(p.start, p.end) + 1} ngày` : 'Chưa ghi ngày kết thúc'}
                  {later && `, chu kỳ ${diffDays(p.start, later.start)} ngày`}
                </small>
              </div>
              <button className="link" onClick={() => onEdit(p)} aria-label={`Sửa kỳ bắt đầu ${formatFull(p.start)}`}>Sửa</button>
            </li>
          );
        })}
      </ul>
      {sorted.length > 6 && (
        <button className="link" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem tất cả ${sorted.length} kỳ`}</button>
      )}
    </section>
  );
}
