import { useState } from 'react';
import { saveErrorMessage } from '../lib/store';

/** Chạy một thao tác lưu, giữ trạng thái đang lưu và lời báo lỗi. */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<void>, onDone?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone?.();
    } catch (e) {
      setError(saveErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}
