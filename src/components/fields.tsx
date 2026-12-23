import type { ReactNode } from 'react';
import { LIMITS, type Settings } from '../lib/cycle';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

/** Ba ô cài đặt dùng chung cho lần thiết lập đầu và hộp thoại cài đặt. */
export function SettingsFields({ value }: { value: Settings }) {
  const [minC, maxC] = LIMITS.cycle;
  const [minP, maxP] = LIMITS.period;
  return (
    <>
      <Field label="Tên gọi">
        <input name="nickname" defaultValue={value.nickname} maxLength={40} autoComplete="nickname" />
      </Field>
      <div className="pair">
        <Field label="Chu kỳ (ngày)" hint="Tính từ ngày đầu kỳ này đến ngày đầu kỳ sau">
          <input name="cycleLength" type="number" inputMode="numeric" required min={minC} max={maxC} defaultValue={value.cycleLength} />
        </Field>
        <Field label="Hành kinh (ngày)" hint="Số ngày thường kéo dài">
          <input name="periodLength" type="number" inputMode="numeric" required min={minP} max={maxP} defaultValue={value.periodLength} />
        </Field>
      </div>
    </>
  );
}

export function readSettings(form: FormData): Settings {
  return {
    nickname: String(form.get('nickname') ?? '').trim(),
    cycleLength: Number(form.get('cycleLength')),
    periodLength: Number(form.get('periodLength')),
  };
}
