import { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup, type Auth } from 'firebase/auth';
import { Moon } from './Moon';

function signInError(code?: string): string | null {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/popup-blocked':
      return 'Trình duyệt đã chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Đang mất mạng. Kết nối lại rồi thử lần nữa.';
    case 'auth/unauthorized-domain':
      return 'Địa chỉ web này chưa được thêm vào Authorized domains trong Firebase.';
    default:
      return 'Chưa đăng nhập được. Nếu đang mở từ Zalo hay Messenger, mở lại bằng Chrome hoặc Safari.';
  }
}

export function SignIn({ auth }: { auth: Auth }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (e) {
      setError(signInError((e as { code?: string }).code));
      setBusy(false);
    }
  }

  return (
    <main className="night center">
      <svg className="signin-moon" viewBox="-90 -90 180 180" aria-hidden="true"><Moon phase={0.3} r={86} /></svg>
      <h1 className="brand-large">Moon Day</h1>
      <p>Ghi lại kỳ kinh, biết trước ngày đèn đỏ tiếp theo.</p>
      <button className="btn light" onClick={signIn} disabled={busy}>
        {busy ? 'Đang đăng nhập…' : 'Đăng nhập bằng Google'}
      </button>
      {error && <p className="error-light" role="alert">{error}</p>}
    </main>
  );
}
