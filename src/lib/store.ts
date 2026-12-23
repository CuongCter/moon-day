import {
  collection, deleteDoc, doc, getDocs, onSnapshot, setDoc, writeBatch, type Firestore,
} from 'firebase/firestore';
import type { Period, Settings } from './cycle';

export interface UserData {
  /** null khi người dùng chưa thiết lập lần đầu. */
  settings: Settings | null;
  periods: Period[];
}

export type Store = ReturnType<typeof createStore>;

export function createStore(db: Firestore, uid: string) {
  const userRef = doc(db, 'users', uid);
  const periodsRef = collection(userRef, 'periods');
  // Mã tài liệu là ngày bắt đầu, nên không thể ghi trùng một kỳ hai lần.
  const periodRef = (start: string) => doc(periodsRef, start);

  // Khi mất mạng, Firestore chờ vô hạn; báo lỗi ngay để người dùng biết là chưa lưu.
  const online = async (write: () => Promise<void>) => {
    if (!navigator.onLine) throw new Error('offline');
    await write();
  };

  return {
    subscribe(onData: (data: UserData) => void, onError: (e: Error) => void) {
      let settings: Settings | null | undefined;
      let periods: Period[] | undefined;
      const emit = () => {
        if (settings !== undefined && periods) onData({ settings, periods });
      };
      const stops = [
        onSnapshot(userRef, (s) => {
          settings = s.exists() ? (s.data() as Settings) : null;
          emit();
        }, onError),
        onSnapshot(periodsRef, (s) => {
          periods = s.docs.map((d) => d.data() as Period);
          emit();
        }, onError),
      ];
      return () => stops.forEach((stop) => stop());
    },

    saveSettings: (settings: Settings) => online(() => setDoc(userRef, settings)),

    setup: (settings: Settings, first: Period) =>
      online(() => writeBatch(db).set(periodRef(first.start), first).set(userRef, settings).commit()),

    savePeriod: (period: Period, previousStart?: string) =>
      online(() => {
        const batch = writeBatch(db);
        if (previousStart && previousStart !== period.start) batch.delete(periodRef(previousStart));
        return batch.set(periodRef(period.start), period).commit();
      }),

    deletePeriod: (start: string) => online(() => deleteDoc(periodRef(start))),

    deleteAll: () =>
      online(async () => {
        const docs = (await getDocs(periodsRef)).docs;
        // Mỗi lô ghi của Firestore tối đa 500 thao tác.
        for (let i = 0; i < docs.length; i += 400) {
          const batch = writeBatch(db);
          docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
        await deleteDoc(userRef);
      }),
  };
}

export function loadErrorMessage(e: Error): string {
  console.error('Không tải được dữ liệu Firestore:', e);
  const code = (e as { code?: string }).code ?? 'unknown';
  if (code === 'permission-denied')
    return 'Firestore từ chối quyền đọc. Người quản lý web cần Publish nội dung file firestore.rules trong mục Firestore > Rules.';
  return `Kiểm tra kết nối mạng rồi tải lại trang. Mã lỗi: ${code}.`;
}

export function saveErrorMessage(e: unknown): string {
  if (e instanceof Error && e.message === 'offline')
    return 'Đang mất mạng nên chưa lưu được. Kết nối lại rồi thử lần nữa.';
  if ((e as { code?: string })?.code === 'permission-denied')
    return 'Tài khoản này chưa được phép lưu dữ liệu. Đăng xuất rồi đăng nhập lại.';
  return 'Chưa lưu được. Thử lại sau ít phút.';
}
