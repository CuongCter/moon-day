import type { CycleSummary } from '../lib/cycle';
import { addDays, diffDays } from '../lib/dates';
import { Moon } from './Moon';

/** Trăng ở giữa, mỗi hạt quanh trăng là một ngày của chu kỳ. */
export function CycleDial({ s }: { s: CycleSummary }) {
  const { last, next, cycleDay, cycleLength } = s;
  const beads = Array.from({ length: cycleLength }, (_, i) => {
    const date = addDays(last.start, i);
    const kind =
      date <= (last.end ?? addDays(last.start, s.periodLength - 1)) ? 'period'
      : date === next.ovulation ? 'ovulation'
      : date >= next.fertileStart && date <= next.fertileEnd ? 'fertile'
      : 'plain';
    return { date, kind, day: i + 1 };
  });

  // Trăng tròn đúng ngày rụng trứng ước tính, trăng non vào ngày đầu kỳ.
  const ovDay = Math.max(2, diffDays(last.start, next.ovulation) + 1);
  const phase =
    cycleDay <= ovDay
      ? (0.5 * (cycleDay - 1)) / (ovDay - 1)
      : Math.min(1, 0.5 + (0.5 * (cycleDay - ovDay)) / Math.max(1, cycleLength + 1 - ovDay));

  return (
    <svg className="dial" viewBox="-150 -150 300 300" role="img"
      aria-label={`Ngày thứ ${cycleDay} của chu kỳ ${cycleLength} ngày`}>
      <Moon phase={phase} r={82} />
      {beads.map(({ day, kind, date }) => {
        const a = ((day - 1) / cycleLength) * 2 * Math.PI - Math.PI / 2;
        const isToday = day === cycleDay;
        return (
          <g key={date} transform={`translate(${Math.cos(a) * 126} ${Math.sin(a) * 126})`}>
            {isToday && <circle r={12} className="bead-today" />}
            <circle r={kind === 'plain' ? 3.5 : 6} className={`bead ${kind}`} />
          </g>
        );
      })}
    </svg>
  );
}
