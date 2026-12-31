import {
  FIREBASE_CONFIG,
  FIREBASE_TIMEOUT_MS,
  getFirebaseBundle,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  withTimeout,
  type SimpleAuthUser,
} from '../firebase';
import { sanitizeNickname } from './progression';
import type { CharacterId } from './types';

export { FIREBASE_CONFIG, isFirebaseConfigured };

/** Khóa bộ nhớ đệm BXH mới (tách biệt hoàn toàn khỏi dự án Firebase cũ). */
export const LEADERBOARD_CACHE_KEY = 'trap_zone_leaderboard_cache_v3';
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
 * (tự động lấp đầy bảng Top 100 khi dữ liệu thật từ Firestore còn ít, mất mạng hoặc timeout > 2s).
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
  const hasRealCloud = onlineConnected && cloudEntries.length > 0;
  const combined: LeaderboardEntry[] = [];
  const usedIds = new Set<string>();
  const currentUid = localPlayer?.uid || null;
  const localId = currentUid || '__local_player__';

  let playerMatchedInCloud = false;
  for (const row of cloudEntries) {
    const isMe = Boolean(
      (currentUid && row.id === currentUid) || row.id === '__local_player__'
    );
    if (isMe) {
      playerMatchedInCloud = true;
      combined.push({
        ...row,
        nickname: localPlayer?.nickname || row.nickname,
        bestLevel: Math.max(row.bestLevel, localPlayer?.bestLevel ?? 0),
        totalDeaths:
          localPlayer && localPlayer.bestLevel > row.bestLevel
            ? localPlayer.totalDeaths
            : localPlayer && localPlayer.bestLevel === row.bestLevel
              ? Math.min(row.totalDeaths, localPlayer.totalDeaths)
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
  if (localPlayer && localPlayer.nickname && !playerMatchedInCloud) {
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
    mode: hasRealCloud ? 'online' : 'fallback',
  };
}

export class LeaderboardService {
  /**
   * Lắng nghe Bảng Xếp Hạng từ Firebase Firestore với:
   * - Phản hồi ngay bằng dữ liệu cache `localStorage` (nếu có).
   * - Timeout cứng 2 giây + try-catch toàn phần để không bao giờ treo luồng chính.
   */
  public static subscribe(
    onUpdate: (cloudEntries: LeaderboardEntry[], connected: boolean) => void
  ): () => void {
    let cancelled = false;
    let respondedFromCloud = false;

    const cachedRows = readCachedLeaderboard();
    onUpdate(cachedRows, false);

    if (!isFirebaseConfigured()) {
      return () => {
        cancelled = true;
      };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return () => {
        cancelled = true;
      };
    }

    const fallbackTimer = setTimeout(() => {
      if (cancelled || respondedFromCloud) return;
      onUpdate(readCachedLeaderboard(), false);
    }, FIREBASE_TIMEOUT_MS);

    void (async () => {
      try {
        const bundle = await getFirebaseBundle();
        if (cancelled || !bundle.db) {
          clearTimeout(fallbackTimer);
          if (!cancelled) onUpdate(readCachedLeaderboard(), false);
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

        const colPath = 'leaderboard';
        const q = query(
          collection(bundle.db, colPath),
          where('bestLevel', '>=', 0),
          where('bestLevel', '<=', 200),
          orderBy('bestLevel', 'desc'),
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
          const updatedAt = data.updatedAt?.toMillis?.() ?? Date.now();
          if (
            typeof data.nickname === 'string' &&
            typeof data.bestLevel === 'number' &&
            typeof data.totalDeaths === 'number'
          ) {
            rows.push({
              id: snap.id,
              nickname: sanitizeNickname(data.nickname),
              bestLevel: Math.max(0, Math.min(200, Math.floor(data.bestLevel))),
              totalDeaths: Math.max(0, Math.floor(data.totalDeaths)),
              selectedChar: sanitizeChar(data.selectedChar),
              updatedAtMs: updatedAt,
              isCloud: true,
            });
          }
        });
        writeCachedLeaderboard(rows);
        onUpdate(rows, true);
      } catch (err) {
        clearTimeout(fallbackTimer);
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('Timeout') && !msg.includes('unavailable') && !msg.includes('offline')) {
          handleFirestoreError(err, OperationType.LIST, 'leaderboard');
        }
        if (!cancelled) onUpdate(readCachedLeaderboard(), false);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
    };
  }

  /**
   * Đẩy điểm lên Firebase Firestore (giới hạn timeout 2 giây + try-catch + luôn lưu localStorage trước).
   */
  public static async pushScore(payload: {
    nickname: string;
    bestLevel: number;
    totalDeaths: number;
    selectedChar: CharacterId;
  }): Promise<boolean> {
    const cleanName = sanitizeNickname(payload.nickname) || 'NgườiChơi';
    const cleanLevel = Math.max(0, Math.min(200, Math.floor(payload.bestLevel)));
    const cleanDeaths = Math.max(0, Math.min(999999, Math.floor(payload.totalDeaths)));
    const cleanChar = sanitizeChar(payload.selectedChar);

    upsertLocalLeaderboardEntry({
      id: '__local_player__',
      nickname: cleanName,
      bestLevel: cleanLevel,
      totalDeaths: cleanDeaths,
      selectedChar: cleanChar,
    });

    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.db || !bundle.auth?.currentUser || !bundle.auth.currentUser.emailVerified) {
        return false;
      }

      const { doc, getDoc, serverTimestamp, setDoc, updateDoc } = await withTimeout(
        import('firebase/firestore'),
        FIREBASE_TIMEOUT_MS,
        'pushScore-import'
      );

      const uid = bundle.auth.currentUser.uid;
      upsertLocalLeaderboardEntry({
        id: uid,
        nickname: cleanName,
        bestLevel: cleanLevel,
        totalDeaths: cleanDeaths,
        selectedChar: cleanChar,
      });

      const path = `leaderboard/${uid}`;
      const ref = doc(bundle.db, 'leaderboard', uid);

      try {
        const snap = await withTimeout(getDoc(ref), FIREBASE_TIMEOUT_MS, 'pushScore-getDoc');
        if (!snap.exists()) {
          await withTimeout(
            setDoc(ref, {
              ownerUid: uid,
              nickname: cleanName,
              bestLevel: cleanLevel,
              totalDeaths: cleanDeaths,
              selectedChar: cleanChar,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
            FIREBASE_TIMEOUT_MS,
            'pushScore-setDoc'
          );
        } else {
          const existing = snap.data();
          const prevLevel = typeof existing.bestLevel === 'number' ? existing.bestLevel : 0;
          const prevDeaths = typeof existing.totalDeaths === 'number' ? existing.totalDeaths : 999999;
          const shouldImprove =
            cleanLevel > prevLevel ||
            (cleanLevel === prevLevel && cleanDeaths < prevDeaths);
          await withTimeout(
            updateDoc(ref, {
              nickname: cleanName,
              bestLevel: shouldImprove ? cleanLevel : prevLevel,
              totalDeaths: shouldImprove ? cleanDeaths : prevDeaths,
              selectedChar: cleanChar,
              updatedAt: serverTimestamp(),
            }),
            FIREBASE_TIMEOUT_MS,
            'pushScore-updateDoc'
          );
        }
        return true;
      } catch (writeErr) {
        handleFirestoreError(writeErr, OperationType.WRITE, path);
        return false;
      }
    } catch (err) {
      console.warn('Leaderboard pushScore fallback (>2s or error):', err);
      return false;
    }
  }

  public static async signInGoogle(): Promise<SimpleAuthUser | null> {
    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.auth || !bundle.googleProvider) return null;
      const { signInWithPopup } = await withTimeout(
        import('firebase/auth'),
        FIREBASE_TIMEOUT_MS,
        'signIn-import'
      );
      const res = await signInWithPopup(bundle.auth, bundle.googleProvider);
      if (!res.user) return null;
      return {
        uid: res.user.uid,
        email: res.user.email,
        emailVerified: Boolean(res.user.emailVerified),
      };
    } catch (err) {
      console.warn('Google sign-in cancelled or blocked:', err);
      return null;
    }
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
