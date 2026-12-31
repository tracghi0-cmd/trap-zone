import type { FirebaseApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import rawConfig from '../firebase-applet-config.json';

/**
 * CẤU HÌNH FIREBASE CLOUD FIRESTORE (Bảng Xếp Hạng Online Toàn Cầu)
 * -----------------------------------------------------------------
 * Cấu hình được nạp an toàn từ `firebase-applet-config.json` do AI Studio cấp phát.
 * Toàn bộ module Firebase được tải lười (lazy dynamic import) và bọc trong `try-catch`:
 * nếu mất mạng, lỗi cấu hình, bị chặn cookie/storage trong iframe hoặc thiếu API Key,
 * game vẫn chạy 100% mượt mà trên giao diện 2.5D và dùng `localStorage` + dữ liệu mẫu dự phòng,
 * tuyệt đối không bao giờ gây lỗi trắng màn hình.
 */
const safeRaw = (rawConfig && typeof rawConfig === 'object' ? rawConfig : {}) as Partial<{
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}>;

export const FIREBASE_CONFIG = {
  apiKey: safeRaw.apiKey || '',
  authDomain: safeRaw.authDomain || '',
  projectId: safeRaw.projectId || '',
  storageBucket: safeRaw.storageBucket || '',
  messagingSenderId: safeRaw.messagingSenderId || '',
  appId: safeRaw.appId || '',
  firestoreDatabaseId: safeRaw.firestoreDatabaseId || '(default)',
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface SimpleAuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
}

export interface FirebaseBundle {
  ready: boolean;
  app: FirebaseApp | null;
  db: Firestore | null;
  auth: Auth | null;
  googleProvider: GoogleAuthProvider | null;
}

const EMPTY_BUNDLE: FirebaseBundle = {
  ready: false,
  app: null,
  db: null,
  auth: null,
  googleProvider: null,
};

let bundlePromise: Promise<FirebaseBundle> | null = null;
let cachedBundle: FirebaseBundle = EMPTY_BUNDLE;

export function isFirebaseConfigured(): boolean {
  try {
    return Boolean(
      FIREBASE_CONFIG.apiKey &&
        !FIREBASE_CONFIG.apiKey.includes('YOUR_') &&
        FIREBASE_CONFIG.projectId
    );
  } catch {
    return false;
  }
}

/**
 * Lazy-loads and initializes Firebase inside try-catch so importing this module
 * can NEVER crash React rendering or cause a white screen.
 */
export async function getFirebaseBundle(): Promise<FirebaseBundle> {
  if (!isFirebaseConfigured()) {
    return EMPTY_BUNDLE;
  }
  if (bundlePromise) {
    return bundlePromise;
  }

  bundlePromise = (async (): Promise<FirebaseBundle> => {
    try {
      const [appMod, firestoreMod, authMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore'),
        import('firebase/auth'),
      ]);

      const app =
        appMod.getApps().length > 0
          ? appMod.getApp()
          : appMod.initializeApp(FIREBASE_CONFIG);

      let db: Firestore | null = null;
      try {
        db = firestoreMod.initializeFirestore(
          app,
          { experimentalAutoDetectLongPolling: true },
          FIREBASE_CONFIG.firestoreDatabaseId
        );
      } catch {
        try {
          db = firestoreMod.getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
        } catch (dbErr) {
          console.warn('Firestore init fallback mode:', dbErr);
          db = null;
        }
      }

      let auth: Auth | null = null;
      let googleProvider: GoogleAuthProvider | null = null;
      try {
        auth = authMod.getAuth(app);
        googleProvider = new authMod.GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: 'select_account' });
      } catch (authErr) {
        console.warn('Firebase Auth init fallback mode:', authErr);
        auth = null;
        googleProvider = null;
      }

      const bundle: FirebaseBundle = {
        ready: Boolean(db),
        app,
        db,
        auth,
        googleProvider,
      };
      cachedBundle = bundle;
      return bundle;
    } catch (err) {
      console.warn('Firebase disabled — running in safe localStorage fallback mode:', err);
      cachedBundle = EMPTY_BUNDLE;
      return EMPTY_BUNDLE;
    }
  })();

  return bundlePromise;
}

export function getCachedAuthUser(): SimpleAuthUser | null {
  try {
    const u = cachedBundle.auth?.currentUser;
    if (!u) return null;
    return {
      uid: u.uid,
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

export function subscribeAuthState(
  onUser: (user: SimpleAuthUser | null) => void
): () => void {
  let cancelled = false;
  let unsub: (() => void) | null = null;

  void (async () => {
    try {
      const bundle = await getFirebaseBundle();
      if (cancelled || !bundle.auth) {
        if (!cancelled) onUser(null);
        return;
      }
      const authMod = await import('firebase/auth');
      if (cancelled) return;
      unsub = authMod.onAuthStateChanged(
        bundle.auth,
        (user) => {
          if (cancelled) return;
          if (!user) {
            onUser(null);
            return;
          }
          onUser({
            uid: user.uid,
            email: user.email,
            emailVerified: Boolean(user.emailVerified),
          });
        },
        (err) => {
          console.warn('Auth listener fallback:', err);
          if (!cancelled) onUser(null);
        }
      );
    } catch (err) {
      console.warn('subscribeAuthState fallback:', err);
      if (!cancelled) onUser(null);
    }
  })();

  return () => {
    cancelled = true;
    try {
      unsub?.();
    } catch {
      // ignore cleanup errors
    }
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const currentUser = (() => {
    try {
      return cachedBundle.auth?.currentUser ?? null;
    } catch {
      return null;
    }
  })();

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore fallback (safe):', JSON.stringify(errInfo));
  return errInfo;
}

export async function testConnection(): Promise<boolean> {
  try {
    const bundle = await getFirebaseBundle();
    if (!bundle.db) return false;
    const { doc, getDocFromServer } = await import('firebase/firestore');
    await getDocFromServer(doc(bundle.db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase appears offline — using safe local fallback.');
      return false;
    }
    return true;
  }
}
