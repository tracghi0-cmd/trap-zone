import {
  consumeRedirectAuthResult,
  FIREBASE_CONFIG,
  FIREBASE_TIMEOUT_MS,
  formatAuthErrorVi,
  formatFirestoreErrorVi,
  getFirebaseBundle,
  handleFirestoreError,
  isFirebaseConfigured,
  isMobileOrIosBrowser,
  OperationType,
  withTimeout,
  type SimpleAuthUser,
} from '../firebase';
import { sanitizeNickname } from './progression';
import type { CharacterId } from './types';

export { FIREBASE_CONFIG, isFirebaseConfigured };

/** Khóa bộ nhớ đệm BXH & mã người chơi riêng của dự án TRAP ZONE mới. */
export const LEADERBOARD_CACHE_KEY = 'trap_zone_leaderboard_cache_v3';
export const PLAYER_DOC_ID_KEY = 'trap_zone_player_doc_id_v1';
export const LEADERBOARD_TARGET_SIZE = 100;

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  bestLevel: number;
  totalDeaths: number;
  selectedChar: CharacterId;
  updatedAtMs: number;
  isCurrentPlayer?: boolean;
  isCloud?: boolean;
  isMock?: boolean;
}

export type LeaderboardMode = 'online' | 'fallback';

export interface PushScoreResult {
  ok: boolean;
  status: 'online' | 'error';
  error?: string;
  docId?: string;
}

export interface SignInResult {
  user: SimpleAuthUser | null;
  redirected: boolean;
  error: string | null;
}

export type RankTier = {
  label: string;
  badgeColor: string;
  borderColor: string;
  textColor: string;
};

const VALID_CHARS: CharacterId[] = [
  'blob',
  'duck',
  'potato',
  'uncle',
  'poop',
  'chicken',
  'white_chicken',
  'supercar_chicken',
  'zombie_cute',
  'pumpkin_smug',
  'ghost_tongue',
];

function sanitizeChar(value: unknown): CharacterId {
  return VALID_CHARS.includes(value as CharacterId) ? (value as CharacterId) : 'blob';
}

function sanitizeDocId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `p_${Date.now().toString(36)}`;
}

/**
 * Tạo hoặc đọc mã định danh ổn định của thiết bị để người chơi nhập biệt danh
 * là lưu ngay lên Firestore mà không đè điểm của người chơi khác trùng tên.
 */
export function getOrCreatePlayerDocId(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = window.localStorage.getItem(PLAYER_DOC_ID_KEY);
      if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
        return existing;
      }
      const rand = Math.random().toString(36).slice(2, 10);
      const generated = sanitizeDocId(`p_${Date.now().toString(36)}_${rand}`);
      window.localStorage.setItem(PLAYER_DOC_ID_KEY, generated);
      return generated;
    }
  } catch {
    // ignore storage access errors
  }
  return sanitizeDocId(`p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`);
}

export function readCachedLeaderboard(): LeaderboardEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(LEADERBOARD_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: LeaderboardEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      if (
        typeof item.id !== 'string' ||
        typeof item.nickname !== 'string' ||
        typeof item.bestLevel !== 'number' ||
        typeof item.totalDeaths !== 'number'
      ) {
        continue;
      }
      out.push({
        id: item.id,
        nickname: sanitizeNickname(item.nickname) || 'NgườiChơi',
        bestLevel: Math.max(0, Math.min(200, Math.floor(item.bestLevel))),
        totalDeaths: Math.max(0, Math.min(999999, Math.floor(item.totalDeaths))),
        selectedChar: sanitizeChar(item.selectedChar),
        updatedAtMs: typeof item.updatedAtMs === 'number' ? item.updatedAtMs : Date.now(),
        isCloud: Boolean(item.isCloud),
      });
    }
    return out.slice(0, LEADERBOARD_TARGET_SIZE);
  } catch {
    return [];
  }
}

export function writeCachedLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const compact = entries.slice(0, LEADERBOARD_TARGET_SIZE).map((e) => ({
      id: e.id,
      nickname: sanitizeNickname(e.nickname) || 'NgườiChơi',
      bestLevel: Math.max(0, Math.min(200, Math.floor(e.bestLevel))),
      totalDeaths: Math.max(0, Math.min(999999, Math.floor(e.totalDeaths))),
      selectedChar: sanitizeChar(e.selectedChar),
      updatedAtMs: e.updatedAtMs || Date.now(),
      isCloud: Boolean(e.isCloud),
    }));
    window.localStorage.setItem(LEADERBOARD_CACHE_KEY, JSON.stringify(compact));
  } catch {
    // ignore storage quota/sandbox errors
  }
}

export function upsertLocalLeaderboardEntry(entry: {
  id: string;
  nickname: string;
  bestLevel: number;
  totalDeaths: number;
  selectedChar: CharacterId;
}): void {
  try {
    const cleanName = sanitizeNickname(entry.nickname) || 'NgườiChơi';
    const cleanLevel = Math.max(0, Math.min(200, Math.floor(entry.bestLevel)));
    const cleanDeaths = Math.max(0, Math.min(999999, Math.floor(entry.totalDeaths)));
    const current = readCachedLeaderboard();
    const idx = current.findIndex((row) => row.id === entry.id);
    if (idx >= 0) {
      const prev = current[idx];
      const shouldImprove =
        cleanLevel > prev.bestLevel ||
        (cleanLevel === prev.bestLevel && cleanDeaths < prev.totalDeaths);
      current[idx] = {
        ...prev,
        nickname: cleanName,
        bestLevel: shouldImprove ? cleanLevel : prev.bestLevel,
        totalDeaths: shouldImprove ? cleanDeaths : prev.totalDeaths,
        selectedChar: sanitizeChar(entry.selectedChar),
        updatedAtMs: Date.now(),
      };
    } else {
      current.push({
        id: entry.id,
        nickname: cleanName,
        bestLevel: cleanLevel,
        totalDeaths: cleanDeaths,
        selectedChar: sanitizeChar(entry.selectedChar),
        updatedAtMs: Date.now(),
        isCloud: false,
      });
    }
    writeCachedLeaderboard(sortLeaderboardEntries(current));
  } catch {
    // ignore localStorage errors
  }
}

/**
 * Xếp loại khung Rank kiểu Liên Quân Mobile dựa trên màn cao nhất đã vượt qua.
 */
export function getRankTier(bestLevel: number): RankTier {
  if (bestLevel >= 180) {
    return {
      label: 'Thách Đấu',
      badgeColor: 'from-[#FDE047] via-[#F97316] to-[#EF4444]',
      borderColor: '#FACC15',
      textColor: '#FEF08A',
    };
  }
  if (bestLevel >= 120) {
    return {
      label: 'Cao Thủ',
      badgeColor: 'from-[#C084FC] via-[#EC4899] to-[#F43F5E]',
      borderColor: '#E879F9',
      textColor: '#F5D0FE',
    };
  }
  if (bestLevel >= 60) {
    return {
      label: 'Kim Cương',
      badgeColor: 'from-[#38BDF8] via-[#6366F1] to-[#818CF8]',
      borderColor: '#38BDF8',
      textColor: '#BAE6FD',
    };
  }
  if (bestLevel >= 20) {
    return {
      label: 'Vàng',
      badgeColor: 'from-[#FDE047] to-[#D97706]',
      borderColor: '#FBBF24',
      textColor: '#FEF08A',
    };
  }
  return {
    label: 'Bạc',
    badgeColor: 'from-[#CBD5E1] to-[#64748B]',
    borderColor: '#94A3B8',
    textColor: '#E2E8F0',
  };
}

const CORE_MOCK_NAMES: string[] = [
  'ThầnNhảy', 'VuaBấtTử', 'SưPhụTroll', 'ThánhNé', 'LươnChúa',
  'BéNgáoPRO', 'BấtDiệt', 'KẻBấtBại', 'AnhBảy', 'MèoBéo',
  'HủyDiệt', 'TèoĐậpĐá', 'GàThét99', 'CậuVàng', 'NúpLùm',
  'BánhBao', 'VịtQuạc', 'CụcMỡ', 'GấuBự', 'ỐcSênPro',
  'QuạĐen', 'BơBơ', 'CáMậpCon', 'TânBinh', 'SóiĐêm',
  'ChúBa', 'TrùmCuối', 'TíHonPro', 'CúMèo', 'RắnXanh',
  'TômHùm', 'KhỉVàng', 'ChanhMuối', 'TràSữa', 'BúnBò',
  'PhởGà', 'XôiGấc', 'BánhMì', 'KẹoBông', 'MítTơ',
  'SócNâu', 'HổCon', 'VoiCon', 'ChimSẻ', 'RùaBay',
  'ẾchXanh', 'HeoHồng', 'CừuBông', 'NgựaVằn', 'CáHeo',
  'MựcNướng', 'CuaĐá', 'ỐcBươu', 'HươuCao', 'GàCon',
  'VịtBầu', 'ChóMực', 'MèoMun', 'ThỏNgọc', 'BáoĐen',
  'ĐạiBàng', 'SưTử', 'HàMã', 'TêGiác', 'CáSấu',
  'BồCâu', 'CòTrắng', 'HạcGiấy', 'ĐomĐóm', 'BướmXinh',
  'KiếnLửa', 'OngMật', 'Chuồn2K', 'BọRùa', 'DếMèn',
  'SaoBăng', 'MâyTrắng', 'GióBấc', 'MưaRào', 'NắngHè',
  'SấmChớp', 'TiaNắng', 'BãoTáp', 'HảiÂu', 'ĐảoXa',
  'SóngThần', 'CátVàng', 'ĐáCuội', 'RừngXanh', 'SuốiMơ',
  'LáPhong', 'HoaMai', 'HoaĐào', 'SenHồng', 'CúcVàng',
  'TreLàng', 'TrúcXinh', 'DừaXanh', 'BưởiTơ', 'CamSành',
];

/**
 * Danh sách 100 cao thủ mẫu tiếng Việt chân thực cho chế độ dự phòng thông minh
 * (tự động lấp đầy bảng Top 100 khi dữ liệu thật từ Firestore còn ít, mất mạng hoặc timeout > 5s).
 */
export const MOCK_MASTERS: LeaderboardEntry[] = CORE_MOCK_NAMES.map((nickname, i) => {
  const bestLevel =
    i < 3
      ? 200
      : Math.max(1, Math.round(198 - ((i - 3) * 197) / (CORE_MOCK_NAMES.length - 4)));
  const totalDeaths =
    i === 0
      ? 28
      : i === 1
        ? 45
        : i === 2
          ? 64
          : Math.max(4, Math.floor(20 + bestLevel * 0.72 + (i % 7) * 9));
  return {
    id: `m${i + 1}`,
    nickname: sanitizeNickname(nickname) || `CaoThủ${i + 1}`,
    bestLevel,
    totalDeaths,
    selectedChar: VALID_CHARS[i % VALID_CHARS.length],
    updatedAtMs: 1735500000000 - i * 60000,
    isMock: true,
  };
});

/**
 * Quy tắc xếp hạng nghiêm ngặt:
 * 1. Màn cao nhất đạt được (giảm dần)
 * 2. Tổng số lần chết (tăng dần — qua nhiều màn mà chết ít nhất đứng Top 1!)
 * 3. Tên người chơi (A-Z) để giữ thứ tự ổn định.
 */
export function sortLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.bestLevel !== a.bestLevel) return b.bestLevel - a.bestLevel;
    if (a.totalDeaths !== b.totalDeaths) return a.totalDeaths - b.totalDeaths;
    return a.nickname.localeCompare(b.nickname, 'vi');
  });
}

/**
 * Kết hợp dữ liệu Cloud thật (hoặc cache localStorage) + điểm hiện tại của người chơi + dữ liệu mẫu
 * để luôn hiển thị đủ Top 100 người chơi.
 */
export function mergeLeaderboardEntries(
  cloudEntries: LeaderboardEntry[],
  localPlayer: {
    uid?: string | null;
    nickname: string;
    bestLevel: number;
    totalDeaths: number;
    selectedChar: CharacterId;
  } | null,
  mockEntries: LeaderboardEntry[] = MOCK_MASTERS,
  onlineConnected: boolean = cloudEntries.some((row) => row.isCloud)
): { entries: LeaderboardEntry[]; mode: LeaderboardMode } {
  const deviceDocId = getOrCreatePlayerDocId();
  const currentUid = localPlayer?.uid || null;
  const localId = currentUid || deviceDocId;
  const combined: LeaderboardEntry[] = [];
  const usedIds = new Set<string>();

  let playerMatched = false;
  for (const row of cloudEntries) {
    const isMe = Boolean(
      (currentUid && row.id === currentUid) ||
        row.id === deviceDocId ||
        row.id === '__local_player__'
    );
    if (isMe) {
      if (playerMatched) continue;
      playerMatched = true;
      const myName = localPlayer?.nickname ? sanitizeNickname(localPlayer.nickname) : row.nickname;
      const myLvl = localPlayer ? Math.max(0, Math.min(200, Math.floor(localPlayer.bestLevel))) : row.bestLevel;
      const myDeaths = localPlayer ? Math.max(0, Math.min(999999, Math.floor(localPlayer.totalDeaths))) : row.totalDeaths;
      combined.push({
        ...row,
        nickname: myName || row.nickname,
        bestLevel: Math.max(row.bestLevel, myLvl),
        totalDeaths:
          myLvl > row.bestLevel
            ? myDeaths
            : myLvl === row.bestLevel
              ? Math.min(row.totalDeaths, myDeaths)
              : row.totalDeaths,
        selectedChar: localPlayer?.selectedChar ?? row.selectedChar,
        isCurrentPlayer: true,
        isCloud: Boolean(row.isCloud),
      });
    } else {
      combined.push({ ...row, isCurrentPlayer: false });
    }
    usedIds.add(row.id);
  }

  // Đảm bảo điểm thật của người chơi hiện tại luôn xuất hiện trên bảng
  if (localPlayer && localPlayer.nickname && !playerMatched) {
    combined.push({
      id: localId,
      nickname: sanitizeNickname(localPlayer.nickname),
      bestLevel: Math.max(0, Math.min(200, Math.floor(localPlayer.bestLevel))),
      totalDeaths: Math.max(0, Math.floor(localPlayer.totalDeaths)),
      selectedChar: localPlayer.selectedChar,
      updatedAtMs: Date.now(),
      isCurrentPlayer: true,
      isCloud: false,
    });
    usedIds.add(localId);
  }

  // Lấp đầy đủ Top 100 người chơi bằng danh sách mẫu nếu dữ liệu thật chưa đủ 100 người
  if (combined.length < LEADERBOARD_TARGET_SIZE) {
    for (const m of mockEntries) {
      if (combined.length >= LEADERBOARD_TARGET_SIZE) break;
      if (usedIds.has(m.id)) continue;
      combined.push(m);
      usedIds.add(m.id);
    }
  }

  return {
    entries: sortLeaderboardEntries(combined).slice(0, LEADERBOARD_TARGET_SIZE),
    mode: onlineConnected ? 'online' : 'fallback',
  };
}

export class LeaderboardService {
  /**
   * Đọc Bảng Xếp Hạng từ Firebase Firestore (`name`, `maxLevel`, `deaths`, `selectedChar`, `updatedAt`).
   * Luôn phản hồi ngay bằng cache localStorage, giới hạn chờ 5 giây và báo rõ lỗi nếu thất bại.
   */
  public static subscribe(
    onUpdate: (cloudEntries: LeaderboardEntry[], connected: boolean, error?: string | null) => void
  ): () => void {
    let cancelled = false;
    let respondedFromCloud = false;

    const cachedRows = readCachedLeaderboard();
    onUpdate(cachedRows, false, null);

    if (!isFirebaseConfigured()) {
      onUpdate(cachedRows, false, 'Chưa có cấu hình Firebase Firestore.');
      return () => {
        cancelled = true;
      };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      onUpdate(cachedRows, false, 'Thiết bị đang ngoại tuyến (không có mạng).');
      return () => {
        cancelled = true;
      };
    }

    const fallbackTimer = setTimeout(() => {
      if (cancelled || respondedFromCloud) return;
      onUpdate(readCachedLeaderboard(), false, 'Quá thời gian chờ 5 giây khi tải dữ liệu Firestore.');
    }, FIREBASE_TIMEOUT_MS);

    void (async () => {
      try {
        const bundle = await getFirebaseBundle();
        if (cancelled || !bundle.db) {
          clearTimeout(fallbackTimer);
          if (!cancelled) {
            onUpdate(readCachedLeaderboard(), false, 'Không thể khởi tạo kết nối Firebase Firestore.');
          }
          return;
        }
        const { collection, getDocs, limit, orderBy, query, where } = await withTimeout(
          import('firebase/firestore'),
          FIREBASE_TIMEOUT_MS,
          'leaderboard-firestore-import'
        );
        if (cancelled) {
          clearTimeout(fallbackTimer);
          return;
        }

        const q = query(
          collection(bundle.db, 'leaderboard'),
          where('maxLevel', '>=', 0),
          where('maxLevel', '<=', 200),
          orderBy('maxLevel', 'desc'),
          limit(LEADERBOARD_TARGET_SIZE)
        );

        const snapshot = await withTimeout(
          getDocs(q),
          FIREBASE_TIMEOUT_MS,
          'leaderboard-getDocs'
        );
        if (cancelled) {
          clearTimeout(fallbackTimer);
          return;
        }
        respondedFromCloud = true;
        clearTimeout(fallbackTimer);

        const rows: LeaderboardEntry[] = [];
        snapshot.forEach((snap) => {
          const data = snap.data();
          const rawName =
            typeof data.name === 'string'
              ? data.name
              : typeof data.nickname === 'string'
                ? data.nickname
                : '';
          const rawMaxLevel =
            typeof data.maxLevel === 'number'
              ? data.maxLevel
              : typeof data.bestLevel === 'number'
                ? data.bestLevel
                : NaN;
          const rawDeaths =
            typeof data.deaths === 'number'
              ? data.deaths
              : typeof data.totalDeaths === 'number'
                ? data.totalDeaths
                : NaN;
          const updatedAt = data.updatedAt?.toMillis?.() ?? Date.now();
          if (rawName && Number.isFinite(rawMaxLevel) && Number.isFinite(rawDeaths)) {
            rows.push({
              id: snap.id,
              nickname: sanitizeNickname(rawName) || 'NgườiChơi',
              bestLevel: Math.max(0, Math.min(200, Math.floor(rawMaxLevel))),
              totalDeaths: Math.max(0, Math.min(999999, Math.floor(rawDeaths))),
              selectedChar: sanitizeChar(data.selectedChar),
              updatedAtMs: updatedAt,
              isCloud: true,
            });
          }
        });
        writeCachedLeaderboard(rows);
        onUpdate(rows, true, null);
      } catch (err) {
        clearTimeout(fallbackTimer);
        const readable = formatFirestoreErrorVi(err);
        handleFirestoreError(err, OperationType.LIST, 'leaderboard');
        if (!cancelled) onUpdate(readCachedLeaderboard(), false, readable);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
    };
  }

  /**
   * Ghi trực tiếp hồ sơ/điểm người chơi (`name`, `maxLevel`, `deaths`, `selectedChar`, `updatedAt`)
   * lên Firebase Firestore KHÔNG bắt buộc đăng nhập Google. Timeout 5 giây + try-catch toàn phần.
   */
  public static async pushScore(payload: {
    nickname: string;
    bestLevel: number;
    totalDeaths: number;
    selectedChar: CharacterId;
  }): Promise<PushScoreResult> {
    const cleanName = sanitizeNickname(payload.nickname);
    if (!cleanName) {
      return { ok: false, status: 'error', error: 'Biệt danh trống nên chưa lưu.' };
    }
    const cleanLevel = Math.max(0, Math.min(200, Math.floor(payload.bestLevel)));
    const cleanDeaths = Math.max(0, Math.min(999999, Math.floor(payload.totalDeaths)));
    const cleanChar = sanitizeChar(payload.selectedChar);
    const deviceDocId = getOrCreatePlayerDocId();

    upsertLocalLeaderboardEntry({
      id: deviceDocId,
      nickname: cleanName,
      bestLevel: cleanLevel,
      totalDeaths: cleanDeaths,
      selectedChar: cleanChar,
    });

    if (!isFirebaseConfigured()) {
      return { ok: false, status: 'error', error: 'Chưa có cấu hình Firebase Firestore.' };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, status: 'error', error: 'Đang mất mạng — đã lưu tạm trên máy.' };
    }

    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.db) {
        return {
          ok: false,
          status: 'error',
          error: 'Không thể khởi tạo kết nối Firebase Firestore.',
        };
      }

      const { doc, getDoc, serverTimestamp, setDoc, updateDoc } = await withTimeout(
        import('firebase/firestore'),
        FIREBASE_TIMEOUT_MS,
        'pushScore-import'
      );

      // Ưu tiên UID Google nếu đã đăng nhập, ngược lại dùng mã định danh ổn định của thiết bị
      const targetDocId = sanitizeDocId(bundle.auth?.currentUser?.uid || deviceDocId);
      const path = `leaderboard/${targetDocId}`;
      const ref = doc(bundle.db, 'leaderboard', targetDocId);

      try {
        const snap = await withTimeout(getDoc(ref), FIREBASE_TIMEOUT_MS, 'pushScore-getDoc');
        if (!snap.exists()) {
          await withTimeout(
            setDoc(ref, {
              name: cleanName,
              maxLevel: cleanLevel,
              deaths: cleanDeaths,
              selectedChar: cleanChar,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
            FIREBASE_TIMEOUT_MS,
            'pushScore-setDoc'
          );
        } else {
          const existing = snap.data();
          const prevLevel =
            typeof existing.maxLevel === 'number'
              ? existing.maxLevel
              : typeof existing.bestLevel === 'number'
                ? existing.bestLevel
                : 0;
          const prevDeaths =
            typeof existing.deaths === 'number'
              ? existing.deaths
              : typeof existing.totalDeaths === 'number'
                ? existing.totalDeaths
                : 999999;
          const shouldImprove =
            cleanLevel > prevLevel ||
            (cleanLevel === prevLevel && cleanDeaths < prevDeaths);
          await withTimeout(
            updateDoc(ref, {
              name: cleanName,
              maxLevel: shouldImprove ? cleanLevel : prevLevel,
              deaths: shouldImprove ? cleanDeaths : prevDeaths,
              selectedChar: cleanChar,
              updatedAt: serverTimestamp(),
            }),
            FIREBASE_TIMEOUT_MS,
            'pushScore-updateDoc'
          );
        }
        return { ok: true, status: 'online', docId: targetDocId };
      } catch (writeErr) {
        handleFirestoreError(writeErr, OperationType.WRITE, path);
        return { ok: false, status: 'error', error: formatFirestoreErrorVi(writeErr) };
      }
    } catch (err) {
      console.warn('Leaderboard pushScore fallback (>5s or error):', err);
      return { ok: false, status: 'error', error: formatFirestoreErrorVi(err) };
    }
  }

  /**
   * Đăng nhập Google tương thích thiết bị:
   * - Safari iPhone / di động: dùng `signInWithRedirect` (tránh bị chặn popup).
   * - Máy tính: dùng `signInWithPopup` nhanh gọn.
   */
  public static async signInGoogle(): Promise<SignInResult> {
    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.auth || !bundle.googleProvider) {
        return {
          user: null,
          redirected: false,
          error: 'Dịch vụ xác thực Google chưa sẵn sàng (kiểm tra kết nối hoặc cấu hình Firebase).',
        };
      }
      const authMod = await withTimeout(
        import('firebase/auth'),
        FIREBASE_TIMEOUT_MS,
        'signIn-import'
      );

      if (isMobileOrIosBrowser()) {
        await authMod.signInWithRedirect(bundle.auth, bundle.googleProvider);
        return { user: null, redirected: true, error: null };
      }

      const res = await authMod.signInWithPopup(bundle.auth, bundle.googleProvider);
      if (!res.user) {
        return {
          user: null,
          redirected: false,
          error: 'Không nhận được thông tin tài khoản từ Google.',
        };
      }
      return {
        user: {
          uid: res.user.uid,
          email: res.user.email,
          emailVerified: Boolean(res.user.emailVerified),
        },
        redirected: false,
        error: null,
      };
    } catch (err) {
      console.warn('Google sign-in failed:', err);
      return {
        user: null,
        redirected: false,
        error: formatAuthErrorVi(err),
      };
    }
  }

  public static async consumeRedirectResult(): Promise<{
    user: SimpleAuthUser | null;
    error: string | null;
  }> {
    return consumeRedirectAuthResult();
  }

  public static async signOutUser(): Promise<void> {
    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.auth) return;
      const { signOut } = await withTimeout(
        import('firebase/auth'),
        FIREBASE_TIMEOUT_MS,
        'signOut-import'
      );
      await withTimeout(signOut(bundle.auth), FIREBASE_TIMEOUT_MS, 'signOut');
    } catch (err) {
      console.warn('Sign-out error:', err);
    }
  }
}
