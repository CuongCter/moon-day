import { addDays, diffDays, type DateStr } from './dates';

export interface Period {
  start: DateStr;
  /** null khi chưa ghi ngày kết thúc. */
  end: DateStr | null;
}

export interface Settings {
  nickname: string;
  cycleLength: number;
  periodLength: number;
}

export type Phase = 'period' | 'follicular' | 'fertile' | 'ovulation' | 'luteal' | 'late';

export interface Prediction {
  start: DateStr;
  end: DateStr;
  ovulation: DateStr;
  fertileStart: DateStr;
  fertileEnd: DateStr;
}

export interface CycleSummary {
  /** Kỳ gần nhất đã ghi. */
  last: Period;
  cycleLength: number;
  periodLength: number;
  /** Số chu kỳ hoàn chỉnh dùng để tính trung bình; 0 nghĩa là đang dùng số trong cài đặt. */
  sampleSize: number;
  /** Sai số ± ngày, suy từ độ chênh giữa các chu kỳ gần đây. */
  margin: number;
  irregular: boolean;
  /** Trung bình nằm ngoài 21–35 ngày. */
  unusualLength: boolean;
  /** Hôm nay là ngày thứ mấy của chu kỳ, tính từ 1. */
  cycleDay: number;
  next: Prediction;
  daysUntilNext: number;
  daysLate: number;
  phase: Phase;
  /** Kỳ gần nhất chưa ghi ngày kết thúc và vẫn có thể đang diễn ra. */
  canMarkEnd: boolean;
}

export const DEFAULT_SETTINGS: Settings = { nickname: '', cycleLength: 28, periodLength: 5 };
export const LIMITS = { cycle: [15, 60], period: [1, 14] } as const;

const LUTEAL_DAYS = 14;
const RECENT = 6;
// Quá số ngày này so với thường lệ thì có lẽ là quên ghi, không phải kỳ còn kéo dài.
const END_GRACE_DAYS = 3;
const [MIN_CYCLE, MAX_CYCLE] = LIMITS.cycle;
const MAX_PERIOD = LIMITS.period[1];

const average = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
const byStart = (a: Period, b: Period) => a.start.localeCompare(b.start);
// Khoảng cách quá dài thường là do quên ghi một kỳ, nên không đưa vào trung bình.
const isUsableGap = (gap: number) => gap >= MIN_CYCLE && gap <= MAX_CYCLE;

function predict(start: DateStr, periodLength: number): Prediction {
  const ovulation = addDays(start, -LUTEAL_DAYS);
  return {
    start,
    end: addDays(start, periodLength - 1),
    ovulation,
    fertileStart: addDays(ovulation, -5),
    fertileEnd: addDays(ovulation, 1),
  };
}

export function averagePeriodLength(periods: Period[], settings: Settings): number {
  const lengths = [...periods]
    .sort(byStart)
    .flatMap((p) => (p.end ? [diffDays(p.start, p.end) + 1] : []))
    .slice(-RECENT);
  return lengths.length ? average(lengths) : settings.periodLength;
}

/** Ngày cuối của một kỳ; nếu chưa ghi thì ước tính theo độ dài thường gặp. */
export const effectiveEnd = (p: Period, periodLength: number): DateStr =>
  p.end ?? addDays(p.start, periodLength - 1);

export function summarize(periods: Period[], settings: Settings, today: DateStr): CycleSummary | null {
  const sorted = periods.filter((p) => p.start <= today).sort(byStart);
  const last = sorted.at(-1);
  if (!last) return null;

  const gaps = sorted
    .slice(1)
    .map((p, i) => diffDays(sorted[i]!.start, p.start))
    .filter(isUsableGap)
    .slice(-RECENT);

  const cycleLength = gaps.length ? average(gaps) : settings.cycleLength;
  const periodLength = averagePeriodLength(sorted, settings);
  const spread = gaps.length > 1 ? Math.max(...gaps) - Math.min(...gaps) : 0;

  const next = predict(addDays(last.start, cycleLength), periodLength);
  const cycleDay = diffDays(last.start, today) + 1;
  const daysUntilNext = diffDays(today, next.start);

  let phase: Phase;
  if (today <= effectiveEnd(last, periodLength)) phase = 'period';
  else if (daysUntilNext < 0) phase = 'late';
  else if (today === next.ovulation) phase = 'ovulation';
  else if (today >= next.fertileStart && today <= next.fertileEnd) phase = 'fertile';
  else if (today < next.fertileStart) phase = 'follicular';
  else phase = 'luteal';

  return {
    last,
    cycleLength,
    periodLength,
    sampleSize: gaps.length,
    margin: Math.min(Math.ceil(spread / 2), 7),
    irregular: spread > 7,
    unusualLength: cycleLength < 21 || cycleLength > 35,
    cycleDay,
    next,
    daysUntilNext,
    daysLate: Math.max(0, -daysUntilNext),
    phase,
    canMarkEnd: last.end === null && cycleDay <= Math.min(periodLength + END_GRACE_DAYS, MAX_PERIOD),
  };
}

export interface DayMark {
  period?: 'actual' | 'predicted';
  fertile?: boolean;
  ovulation?: boolean;
}

/** Đánh dấu cho lịch: các kỳ đã ghi, cùng dự đoán cho `ahead` kỳ sắp tới. */
export function markDays(
  periods: Period[],
  settings: Settings,
  today: DateStr,
  ahead = 6,
): Map<DateStr, DayMark> {
  const marks = new Map<DateStr, DayMark>();
  const summary = summarize(periods, settings, today);
  if (!summary) return marks;

  const put = (from: DateStr, to: DateStr, mark: DayMark) => {
    for (let d = from; d <= to; d = addDays(d, 1)) marks.set(d, { ...marks.get(d), ...mark });
  };
  const putFertile = (p: Prediction, cycleStart: DateStr) => {
    // Không để cửa sổ thụ thai tràn về chu kỳ trước khi chu kỳ rất ngắn.
    put(p.fertileStart < cycleStart ? cycleStart : p.fertileStart, p.fertileEnd, { fertile: true });
    if (p.ovulation >= cycleStart) put(p.ovulation, p.ovulation, { ovulation: true });
  };

  // Khi đang trễ, mốc của các kỳ sau không còn đáng tin nên chỉ giữ kỳ đang chờ.
  const count = summary.daysLate > 0 ? 1 : ahead;
  let cycleStart = summary.last.start;
  for (let i = 0; i < count; i++) {
    const p = predict(addDays(cycleStart, summary.cycleLength), summary.periodLength);
    put(p.start, p.end, { period: 'predicted' });
    putFertile(p, cycleStart);
    cycleStart = p.start;
  }

  const sorted = periods.filter((p) => p.start <= today).sort(byStart);
  sorted.forEach((p, i) => {
    put(p.start, effectiveEnd(p, summary.periodLength), { period: 'actual' });
    const following = sorted[i + 1];
    if (following && isUsableGap(diffDays(p.start, following.start))) {
      putFertile(predict(following.start, summary.periodLength), p.start);
    }
  });
  return marks;
}

/** Trả về lời báo lỗi, hoặc null nếu kỳ này hợp lệ. `others` không gồm kỳ đang sửa. */
export function validatePeriod(
  p: Period,
  others: Period[],
  periodLength: number,
  today: DateStr,
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.start)) return 'Chọn ngày bắt đầu.';
  if (p.start > today) return 'Ngày bắt đầu không thể ở tương lai.';
  if (p.end) {
    if (p.end < p.start) return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
    if (p.end > today) return 'Ngày kết thúc không thể ở tương lai. Nếu chưa hết kinh, để trống ô này.';
    if (diffDays(p.start, p.end) + 1 > MAX_PERIOD)
      return `Một kỳ dài tối đa ${MAX_PERIOD} ngày. Kiểm tra lại hai ngày đã chọn.`;
  }
  const end = effectiveEnd(p, periodLength);
  const clash = others.find((o) => p.start <= effectiveEnd(o, periodLength) && o.start <= end);
  if (clash) return 'Khoảng ngày này trùng với một kỳ đã ghi. Sửa kỳ đó trong lịch sử.';
  return null;
}
