import type { FirebaseApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import rawConfig from '../firebase-applet-config.json';

/**
 * CẤU HÌNH FIREBASE CLOUD FIRESTORE MỚI (TRAP ZONE — Bảng Xếp Hạng Online)
 * ------------------------------------------------------------------------
 * Nạp cấu hình dự án Firebase mới từ `firebase-applet-config.json`.
 * Toàn bộ tác vụ Firebase đều được nạp lười (lazy dynamic import), bọc trong
 * `withTimeout(..., 2000)` (giới hạn chờ tối đa 2 giây) và `try-catch`:
 * nếu quá 2 giây, mất mạng, bị chặn cookie/storage trong iframe hoặc lỗi cấu hình,
 * game lập tức dùng `localStorage` + dữ liệu dự phòng và không bao giờ treo/trắng màn hình.
 */
export const FIREBASE_TIMEOUT_MS = 2000;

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
let lastFailedAt = 0;
const RETRY_COOLDOWN_MS = 10000;

/**
 * Bọc bất kỳ Promise nào với giới hạn thời gian chờ tối đa (mặc định 2000ms).
 * Tự động xóa timer khi hoàn tất để tránh rò rỉ bộ nhớ.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  ms: number = FIREBASE_TIMEOUT_MS,
  label: string = 'firebase'
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(`Timeout after ${ms}ms (${label})`));
    }, ms);

    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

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
 * Lazy-loads and initializes Firebase inside timeout(2s) + try-catch so importing
 * or invoking this module can NEVER hang or crash React rendering.
 */
export async function getFirebaseBundle(): Promise<FirebaseBundle> {
  if (!isFirebaseConfigured()) {
    return EMPTY_BUNDLE;
  }
  if (cachedBundle.ready) {
    return cachedBundle;
  }
  if (lastFailedAt > 0 && Date.now() - lastFailedAt < RETRY_COOLDOWN_MS) {
    return EMPTY_BUNDLE;
  }
  if (bundlePromise) {
    try {
      return await withTimeout(bundlePromise, FIREBASE_TIMEOUT_MS, 'getFirebaseBundle');
    } catch {
      return EMPTY_BUNDLE;
    }
  }

  const initTask = (async (): Promise<FirebaseBundle> => {
    try {
      const [appMod, firestoreMod, authMod] = await withTimeout(
        Promise.all([
          import('firebase/app'),
          import('firebase/firestore'),
          import('firebase/auth'),
        ]),
        FIREBASE_TIMEOUT_MS,
        'firebase-import'
      );

      const app =
        appMod.getApps().length > 0
          ? appMod.getApp()
          : appMod.initializeApp(FIREBASE_CONFIG);

      let db: Firestore | null = null;
      try {
        try {
          firestoreMod.setLogLevel('silent');
        } catch {
          // ignore if setLogLevel is unavailable
        }
        db = firestoreMod.initializeFirestore(
          app,
          {
            experimentalForceLongPolling: true,
            experimentalAutoDetectLongPolling: false,
            ignoreUndefinedProperties: true,
          },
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
      lastFailedAt = 0;
      return bundle;
    } catch (err) {
      console.warn('Firebase disabled — running in safe localStorage fallback mode:', err);
      cachedBundle = EMPTY_BUNDLE;
      lastFailedAt = Date.now();
      return EMPTY_BUNDLE;
    } finally {
      bundlePromise = null;
    }
  })();

  bundlePromise = initTask;
  try {
    return await withTimeout(initTask, FIREBASE_TIMEOUT_MS, 'firebase-init');
  } catch (err) {
    console.warn('Firebase init timed out (>2s) — using localStorage fallback:', err);
    lastFailedAt = Date.now();
    return EMPTY_BUNDLE;
  }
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
      const authMod = await withTimeout(
        import('firebase/auth'),
        FIREBASE_TIMEOUT_MS,
        'firebase-auth-import'
      );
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
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    const bundle = await getFirebaseBundle();
    if (!bundle.db) return false;
    const { doc, getDocFromServer } = await withTimeout(
      import('firebase/firestore'),
      FIREBASE_TIMEOUT_MS,
      'testConnection-import'
    );
    await withTimeout(
      getDocFromServer(doc(bundle.db, 'test', 'connection')),
      FIREBASE_TIMEOUT_MS,
      'testConnection-doc'
    );
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      // Server was reached successfully; default-deny blocked test/connection as expected.
      return true;
    }
    return false;
  }
}
