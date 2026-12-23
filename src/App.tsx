import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { firebase } from './lib/firebase';
import { createStore, loadErrorMessage, type UserData } from './lib/store';
import { SignIn } from './components/SignIn';
import { Setup } from './components/Setup';
import { Home } from './components/Home';

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => (firebase ? onAuthStateChanged(firebase.auth, setUser) : undefined), []);

  if (!firebase)
    return (
      <main className="night center">
        <h1>Chưa kết nối Firebase</h1>
        <p>Sao chép <code>.env.example</code> thành <code>.env.local</code>, điền cấu hình rồi chạy lại web. Các bước có trong <code>README.md</code>.</p>
      </main>
    );
  if (user === undefined) return <Loading />;
  if (!user) return <SignIn auth={firebase.auth} />;
  // key: đổi tài khoản thì bỏ hẳn dữ liệu của người trước.
  return <Account key={user.uid} user={user} />;
}

function Account({ user }: { user: User }) {
  const store = useMemo(() => createStore(firebase!.db, user.uid), [user.uid]);
  const [data, setData] = useState<UserData | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => store.subscribe(setData, (e) => setFailure(loadErrorMessage(e))), [store]);

  const signOut = () => void firebase!.auth.signOut();
  if (failure)
    return (
      <main className="night center">
        <h1>Chưa tải được dữ liệu</h1>
        <p>{failure}</p>
        <div className="row">
          <button className="btn light" onClick={() => location.reload()}>Tải lại trang</button>
          <button className="btn ghost-light" onClick={signOut}>Đăng xuất</button>
        </div>
      </main>
    );
  if (!data) return <Loading />;
  if (!data.settings) return <Setup store={store} user={user} onSignOut={signOut} />;
  return <Home store={store} settings={data.settings} periods={data.periods} user={user} onSignOut={signOut} />;
}

const Loading = () => <main className="night center"><p role="status">Đang mở Moon Day…</p></main>;
