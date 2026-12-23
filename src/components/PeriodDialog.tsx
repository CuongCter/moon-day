import { useState, type FormEvent } from 'react';
import { validatePeriod, type Period } from '../lib/cycle';
import type { Store } from '../lib/store';
import { Dialog } from './Dialog';
import { Field } from './fields';
import { useSave } from './useSave';

interface Props {
  store: Store;
  periods: Period[];
  periodLength: number;
  today: string;
  /** Kỳ đang sửa; bỏ trống khi thêm kỳ mới. */
  editing?: Period;
  onClose: () => void;
}

export function PeriodDialog({ store, periods, periodLength, today, editing, onClose }: Props) {
  const { busy, error, setError, run } = useSave();
  const [confirming, setConfirming] = useState(false);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const period: Period = { start: String(form.get('start')), end: String(form.get('end')) || null };
    const others = periods.filter((p) => p.start !== editing?.start);
    const problem = validatePeriod(period, others, periodLength, today);
    if (problem) return setError(problem);
    void run(() => store.savePeriod(period, editing?.start), onClose);
  }

  return (
    <Dialog title={editing ? 'Sửa kỳ kinh' : 'Thêm kỳ kinh'} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Ngày bắt đầu">
          <input name="start" type="date" required max={today} defaultValue={editing?.start ?? today} />
        </Field>
        <Field label="Ngày kết thúc" hint="Để trống nếu chưa hết hoặc không nhớ">
          <input name="end" type="date" max={today} defaultValue={editing?.end ?? ''} />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu kỳ kinh'}</button>
          <button type="button" className="btn quiet" onClick={onClose}>Đóng</button>
        </div>
      </form>
      {editing && (
        <button className="link danger" disabled={busy}
          onClick={() => (confirming ? run(() => store.deletePeriod(editing.start), onClose) : setConfirming(true))}>
          {confirming ? 'Bấm lần nữa để xóa kỳ này' : 'Xóa kỳ này'}
        </button>
      )}
    </Dialog>
  );
}
