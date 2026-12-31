import type { FirebaseApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import rawConfig from '../firebase-applet-config.json';

/**
 * CẤU HÌNH FIREBASE CLOUD FIRESTORE MỚI (TRAP ZONE — Bảng Xếp Hạng Online)
 * ------------------------------------------------------------------------
 * Nạp cấu hình dự án Firebase mới từ `firebase-applet-config.json`.
 * Toàn bộ tác vụ Firebase đều được nạp lười (lazy dynamic import), bọc trong
 * `withTimeout(..., 5000)` (giới hạn chờ 5 giây để đảm bảo kịp ghi dữ liệu)
 * và `try-catch`: nếu quá thời gian, mất mạng, bị chặn cookie/storage trong iframe
 * hoặc lỗi cấu hình, game lập tức dùng `localStorage` + dữ liệu dự phòng và
 * không bao giờ treo/trắng màn hình.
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
const RETRY_COOLDOWN_MS = 4000;

/**
 * Phát hiện trình duyệt di động (đặc biệt Safari iPhone / iPadOS) để dùng
 * `signInWithRedirect` thay vì `signInWithPopup` vốn hay bị chặn popup.
 */
export function isMobileOrIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = /Android|webOS|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  return isIos || isMobile;
}

/**
 * Chuyển mã lỗi Firebase Auth sang thông báo tiếng Việt dễ hiểu cho người chơi.
 */
export function formatAuthErrorVi(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Trình duyệt đang chặn cửa sổ bật lên (popup). Hãy thử lại hoặc cho phép popup.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Tên miền này chưa được cấp phép trong Firebase Auth (Authorized domains).';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Phương thức đăng nhập Google chưa được bật trong Firebase Console.';
  }
  if (code === 'auth/network-request-failed' || msg.includes('Timeout')) {
    return 'Lỗi mạng hoặc quá thời gian chờ (5 giây) khi kết nối Google.';
  }
  if (code === 'auth/web-storage-unsupported' || code === 'auth/missing-initial-state') {
    return 'Trình duyệt đang chặn cookie/bộ nhớ phiên khi chuyển hướng đăng nhập (hãy tắt chặn cookie hoặc mở ngoài khung nhúng).';
  }
  if (code) {
    return `Đăng nhập Google thất bại (${code}).`;
  }
  return `Đăng nhập Google thất bại: ${msg.slice(0, 120)}`;
}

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
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

/**
 * Thu nhận kết quả sau khi trình duyệt di động (Safari iPhone) chuyển hướng
 * quay lại từ `signInWithRedirect`.
 */
export async function consumeRedirectAuthResult(): Promise<{
  user: SimpleAuthUser | null;
  error: string | null;
}> {
  try {
    const bundle = await getFirebaseBundle();
    if (!bundle.auth) return { user: null, error: null };
    const authMod = await withTimeout(
      import('firebase/auth'),
      FIREBASE_TIMEOUT_MS,
      'getRedirectResult-import'
    );
    const result = await withTimeout(
      authMod.getRedirectResult(bundle.auth),
      FIREBASE_TIMEOUT_MS,
      'getRedirectResult'
    );
    if (!result || !result.user) {
      return { user: null, error: null };
    }
    return {
      user: {
        uid: result.user.uid,
        email: result.user.email,
        emailVerified: Boolean(result.user.emailVerified),
      },
      error: null,
    };
  } catch (err) {
    console.warn('Google redirect result error:', err);
    return { user: null, error: formatAuthErrorVi(err) };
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
