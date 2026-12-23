/** Ngày theo lịch, dạng 'YYYY-MM-DD'. Không mang giờ hay múi giờ. */
export type DateStr = string;

const DAY_MS = 86_400_000;

export function toDayNumber(date: DateStr): number {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

export function fromDayNumber(day: number): DateStr {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export const addDays = (date: DateStr, n: number): DateStr => fromDayNumber(toDayNumber(date) + n);

/** Số ngày từ a đến b (dương nếu b sau a). */
export const diffDays = (a: DateStr, b: DateStr): number => toDayNumber(b) - toDayNumber(a);

/** Ngày hôm nay theo giờ của thiết bị. */
export function todayStr(now = new Date()): DateStr {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

export function formatShort(date: DateStr): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d}/${m}`;
}

export function formatFull(date: DateStr): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${d}/${m}/${y}`;
}

const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export function weekdayName(date: DateStr): string {
  return WEEKDAYS[new Date(toDayNumber(date) * DAY_MS).getUTCDay()]!;
}

/** Các ô của một tháng, tuần bắt đầu từ thứ hai; null là ô trống. month: 1–12. */
export function monthGrid(year: number, month: number): (DateStr | null)[] {
  const first = Date.UTC(year, month - 1, 1) / DAY_MS;
  const count = Date.UTC(year, month, 1) / DAY_MS - first;
  const lead = (new Date(first * DAY_MS).getUTCDay() + 6) % 7;
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => fromDayNumber(first + i)),
  ];
}
