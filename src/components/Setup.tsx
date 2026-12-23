import type { FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { DEFAULT_SETTINGS, validatePeriod } from '../lib/cycle';
import { todayStr } from '../lib/dates';
import type { Store } from '../lib/store';
import { Field, SettingsFields, readSettings } from './fields';
import { useSave } from './useSave';

export function Setup({ store, user, onSignOut }: { store: Store; user: User; onSignOut: () => void }) {
  const { busy, error, setError, run } = useSave();
  const today = todayStr();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const settings = readSettings(form);
    const first = { start: String(form.get('start')), end: null };
    const problem = validatePeriod(first, [], settings.periodLength, today);
    if (problem) return setError(problem);
    void run(() => store.setup(settings, first));
  }

  return (
    <main className="setup">
      <h1>Bắt đầu với kỳ gần nhất</h1>
      <p>Chưa nhớ chính xác cũng không sao. Mọi con số đều sửa được sau này.</p>
      <form onSubmit={submit}>
        <Field label="Kỳ gần nhất bắt đầu ngày">
          <input name="start" type="date" required max={today} />
        </Field>
        <SettingsFields value={{ ...DEFAULT_SETTINGS, nickname: (user.displayName ?? '').slice(0, 40) }} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Xem chu kỳ của tôi'}</button>
      </form>
      <p className="fine">
        Dữ liệu được lưu theo tài khoản Google của bạn. Người quản lý dự án Firebase của web này về mặt kỹ thuật có thể xem được dữ liệu.
      </p>
      <button className="link" onClick={onSignOut}>Đăng xuất</button>
    </main>
  );
}
