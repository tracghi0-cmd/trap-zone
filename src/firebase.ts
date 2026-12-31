import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import rawConfig from '../firebase-applet-config.json';

/**
 * CẤU HÌNH FIREBASE CLOUD FIRESTORE & ĐĂNG NHẬP ẨN DANH NGẦM (TRAP ZONE)
 * ----------------------------------------------------------------------
 * Sử dụng `signInAnonymously(auth)` chạy ngầm kết hợp Biệt danh (Nickname):
 * - Không popup, không redirect, không lỗi Authorized domains trên Safari iPhone.
 * - Mọi thao tác đều bọc `try-catch` và `withTimeout(..., 5000)` để không bao giờ treo/trắng màn hình.
 */
export const FIREBASE_TIMEOUT_MS = 5000;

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
    isAnonymous?: boolean | null;
  };
}

export interface SimpleAuthUser {
  uid: string;
  isAnonymous: boolean;
}

export interface FirebaseBundle {
  ready: boolean;
  app: FirebaseApp | null;
  db: Firestore | null;
  auth: Auth | null;
}

const EMPTY_BUNDLE: FirebaseBundle = {
  ready: false,
  app: null,
  db: null,
  auth: null,
};

let bundlePromise: Promise<FirebaseBundle> | null = null;
let cachedBundle: FirebaseBundle = EMPTY_BUNDLE;
let lastFailedAt = 0;
const RETRY_COOLDOWN_MS = 4000;
let anonSignInPromise: Promise<SimpleAuthUser | null> | null = null;

/**
 * Chuyển mã lỗi Firestore sang thông báo ngắn gọn tiếng Việt dễ kiểm tra.
 */
export function formatFirestoreErrorVi(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (msg.includes('Timeout')) {
    return 'Quá thời gian chờ 5 giây khi ghi/đọc Firestore.';
  }
  if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
    return 'Bị từ chối quyền ghi Firestore (permission-denied).';
  }
  if (code === 'unavailable' || msg.includes('offline')) {
    return 'Không thể kết nối máy chủ Firestore (mất mạng / offline).';
  }
  if (code === 'resource-exhausted' || msg.includes('Quota exceeded')) {
    return 'Đã hết hạn mức ghi/đọc Firestore miễn phí hôm nay.';
  }
  if (code === 'failed-precondition') {
    return 'Thiếu chỉ mục Firestore (failed-precondition).';
  }
  if (code) {
    return `Lỗi Firestore (${code}).`;
  }
  return `Lỗi Firestore: ${msg.slice(0, 100)}`;
}

/**
 * Bọc bất kỳ Promise nào với giới hạn thời gian chờ tối đa (mặc định 5000ms).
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
 * Lazy-loads and initializes Firebase inside timeout(5s) + try-catch so importing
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
      try {
        auth = authMod.getAuth(app);
      } catch (authErr) {
        console.warn('Firebase Auth init fallback mode:', authErr);
        auth = null;
      }

      const bundle: FirebaseBundle = {
        ready: Boolean(db),
        app,
        db,
        auth,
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
    console.warn('Firebase init timed out (>5s) — using localStorage fallback:', err);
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
      isAnonymous: Boolean(u.isAnonymous),
    };
  } catch {
    return null;
  }
}

/**
 * Đăng nhập Ẩn danh ngầm (`signInAnonymously`) để cấp `uid` duy nhất cho thiết bị.
 * An toàn tuyệt đối: bọc `try-catch` + timeout 5 giây; nếu Anonymous Auth chưa được
 * bật trong Firebase Console hoặc mất mạng thì trả về `null` để fallback mượt mà.
 */
export async function ensureAnonymousUser(): Promise<SimpleAuthUser | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  const existing = getCachedAuthUser();
  if (existing) return existing;
  if (anonSignInPromise) {
    try {
      return await withTimeout(anonSignInPromise, FIREBASE_TIMEOUT_MS, 'anon-pending');
    } catch {
      return null;
    }
  }

  const task = (async (): Promise<SimpleAuthUser | null> => {
    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.auth) return null;
      if (bundle.auth.currentUser) {
        return {
          uid: bundle.auth.currentUser.uid,
          isAnonymous: Boolean(bundle.auth.currentUser.isAnonymous),
        };
      }
      const authMod = await withTimeout(
        import('firebase/auth'),
        FIREBASE_TIMEOUT_MS,
        'anon-auth-import'
      );
      const cred = await withTimeout(
        authMod.signInAnonymously(bundle.auth),
        FIREBASE_TIMEOUT_MS,
        'signInAnonymously'
      );
      if (!cred.user) return null;
      return {
        uid: cred.user.uid,
        isAnonymous: Boolean(cred.user.isAnonymous),
      };
    } catch (err) {
      console.warn('Silent anonymous auth fallback (check Console Anonymous provider):', err);
      return null;
    } finally {
      anonSignInPromise = null;
    }
  })();

  anonSignInPromise = task;
  return task;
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
            isAnonymous: Boolean(user.isAnonymous),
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
      isAnonymous: currentUser?.isAnonymous,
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
