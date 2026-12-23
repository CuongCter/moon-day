import { useState, type FormEvent } from 'react';
import type { Settings } from '../lib/cycle';
import type { Store } from '../lib/store';
import { Dialog } from './Dialog';
import { SettingsFields, readSettings } from './fields';
import { useSave } from './useSave';

interface Props {
  store: Store;
  settings: Settings;
  email: string | null;
  onSignOut: () => void;
  onClose: () => void;
}

export function SettingsDialog({ store, settings, email, onSignOut, onClose }: Props) {
  const { busy, error, run } = useSave();
  const [confirming, setConfirming] = useState(false);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = readSettings(new FormData(e.currentTarget));
    void run(() => store.saveSettings(next), onClose);
  }

  return (
    <Dialog title="Cài đặt" onClose={onClose}>
      <form onSubmit={submit}>
        <SettingsFields value={settings} />
        <p className="fine">Khi có đủ lịch sử, Moon Day dùng số trung bình thật thay cho hai con số này.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu cài đặt'}</button>
          <button type="button" className="btn quiet" onClick={onClose}>Đóng</button>
        </div>
      </form>
      <hr />
      {email && <p className="fine">Đang đăng nhập: {email}</p>}
      <button className="link" onClick={onSignOut}>Đăng xuất</button>
      {confirming ? (
        <div className="confirm">
          <p>Toàn bộ lịch sử và cài đặt sẽ mất hẳn, không khôi phục được.</p>
          <div className="row">
            <button className="btn primary" disabled={busy} onClick={() => run(store.deleteAll)}>Xóa toàn bộ</button>
            <button className="btn quiet" onClick={() => setConfirming(false)}>Giữ lại</button>
          </div>
        </div>
      ) : (
        <button className="link danger" onClick={() => setConfirming(true)}>Xóa toàn bộ dữ liệu</button>
      )}
    </Dialog>
  );
}
