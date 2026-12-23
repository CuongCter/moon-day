import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

function connect() {
  if (!Object.values(config).every(Boolean)) return null;
  const app = initializeApp(config);
  const auth = getAuth(app);
  auth.languageCode = 'vi';
  // Bộ nhớ đệm mặc định chỉ nằm trong RAM: không để lại dữ liệu sức khỏe trên máy dùng chung.
  const db = getFirestore(app);
  if (env.DEV && env.VITE_USE_EMULATOR === 'true') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return { auth, db };
}

/** null khi chưa điền cấu hình Firebase. */
export const firebase = connect();
