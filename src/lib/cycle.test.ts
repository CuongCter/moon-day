import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS as S, markDays, summarize, validatePeriod, type Period } from './cycle';
import { addDays, monthGrid, todayStr } from './dates';

const p = (start: string, end: string | null = null): Period => ({ start, end });

describe('dates', () => {
  it('qua năm mới và năm nhuận', () => {
    expect(addDays('2026-12-23', 28)).toBe('2027-01-20');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
  it('hôm nay theo giờ máy, không lệch sang UTC', () => {
    expect(todayStr(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    expect(todayStr(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
  it('lưới tháng bắt đầu từ thứ hai', () => {
    const g = monthGrid(2026, 12); // 1/12/2026 là thứ ba
    expect(g.slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(g.at(-1)).toBe('2026-12-31');
  });
});

describe('summarize', () => {
  it('chưa có dữ liệu thì trả null', () => expect(summarize([], S, '2026-12-23')).toBeNull());

  it('một kỳ: dùng số trong cài đặt', () => {
    const r = summarize([p('2026-12-10')], S, '2026-12-23')!;
    expect(r.next).toEqual({
      start: '2027-01-07', end: '2027-01-11', ovulation: '2026-12-24',
      fertileStart: '2026-12-19', fertileEnd: '2026-12-25',
    });
    expect(r).toMatchObject({ cycleDay: 14, daysUntilNext: 15, sampleSize: 0, phase: 'fertile' });
  });

  it('các giai đoạn trong chu kỳ 28 ngày', () => {
    const at = (n: number) => summarize([p('2026-01-01')], S, addDays('2026-01-01', n - 1))!.phase;
    expect([1, 5, 6, 9, 10, 15, 16, 17, 29, 30].map(at)).toEqual([
      'period', 'period', 'follicular', 'follicular', 'fertile', 'ovulation', 'fertile', 'luteal', 'luteal', 'late',
    ]);
  });

  it('trung bình, sai số và chu kỳ không đều', () => {
    const r = summarize([p('2026-03-06'), p('2026-01-01'), p('2026-01-29')], S, '2026-03-10')!; // 28, 36
    expect(r).toMatchObject({ cycleLength: 32, sampleSize: 2, margin: 4, irregular: true });
  });

  it('bỏ khoảng trống do quên ghi', () => {
    const r = summarize([p('2026-01-01'), p('2026-01-31'), p('2026-05-01')], S, '2026-05-02')!;
    expect(r).toMatchObject({ cycleLength: 30, sampleSize: 1 });
  });

  it('chỉ lấy 6 chu kỳ gần nhất', () => {
    const starts = [50, 28, 28, 28, 28, 28, 28].reduce((a, g) => [...a, addDays(a.at(-1)!, g)], ['2025-01-01']);
    expect(summarize(starts.map((s) => p(s)), S, starts.at(-1)!)!.cycleLength).toBe(28);
  });

  it('trễ kinh', () => {
    expect(summarize([p('2026-01-01')], S, '2026-02-01')).toMatchObject({ daysLate: 3, phase: 'late' });
  });

  it('chỉ cho ghi ngày cuối khi kỳ còn mở', () => {
    expect(summarize([p('2026-01-01')], S, '2026-01-07')!.canMarkEnd).toBe(true);
    expect(summarize([p('2026-01-01', '2026-01-04')], S, '2026-01-05')!.canMarkEnd).toBe(false);
    expect(summarize([p('2026-01-01')], S, '2026-01-08')!.canMarkEnd).toBe(true);
    expect(summarize([p('2026-01-01')], S, '2026-01-09')!.canMarkEnd).toBe(false);
  });
});

describe('markDays', () => {
  it('đánh dấu kỳ thật, dự đoán và rụng trứng', () => {
    const m = markDays([p('2026-01-01', '2026-01-04')], S, '2026-01-10');
    expect(m.get('2026-01-04')?.period).toBe('actual');
    expect(m.get('2026-01-05')?.period).toBeUndefined();
    expect(m.get('2026-01-15')).toMatchObject({ ovulation: true, fertile: true });
    expect(m.get('2026-01-29')?.period).toBe('predicted');
    expect(m.get('2026-02-26')?.period).toBe('predicted');
  });
  it('đang trễ thì không dự đoán các kỳ xa hơn', () => {
    const m = markDays([p('2026-01-01')], S, '2026-02-03');
    expect(m.get('2026-01-29')?.period).toBe('predicted');
    expect(m.get('2026-02-26')).toBeUndefined();
  });
});

describe('validatePeriod', () => {
  const today = '2026-12-23';
  it('nhận kỳ hợp lệ, kể cả sát kỳ khác', () => {
    expect(validatePeriod(p('2026-12-20'), [], 5, today)).toBeNull();
    expect(validatePeriod(p('2026-12-06'), [p('2026-12-01', '2026-12-05')], 5, today)).toBeNull();
  });
  it.each([
    [p('')], [p('2026-12-24')], [p('2026-12-10', '2026-12-09')], [p('2026-12-20', '2026-12-24')],
    [p('2026-12-01', '2026-12-15')], [p('2026-11-30')],
  ])('từ chối %o', (bad) => {
    expect(validatePeriod(bad, [p('2026-12-01', '2026-12-05')], 5, today)).toBeTypeOf('string');
  });
  it('báo đúng lý do khi trùng', () => {
    expect(validatePeriod(p('2026-12-04'), [p('2026-12-01', '2026-12-05')], 5, today)).toMatch('trùng');
  });
});
