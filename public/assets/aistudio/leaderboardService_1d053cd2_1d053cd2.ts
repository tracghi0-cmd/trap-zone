import {
  FIREBASE_CONFIG,
  getFirebaseBundle,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  type SimpleAuthUser,
} from '../firebase';
import { sanitizeNickname } from './progression';
import type { CharacterId } from './types';

export { FIREBASE_CONFIG, isFirebaseConfigured };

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

/**
 * 24 cao thủ mẫu chân thực cho chế độ dự phòng thông minh
 * (tự động kích hoạt khi chưa cấu hình API Key, mất mạng hoặc chưa đủ người chơi thật).
 */
export const MOCK_MASTERS: LeaderboardEntry[] = [
  { id: 'm1', nickname: 'ThầnNhảy', bestLevel: 200, totalDeaths: 41, selectedChar: 'chicken', updatedAtMs: 1735500000000, isMock: true },
  { id: 'm2', nickname: 'VuaBấtTử', bestLevel: 200, totalDeaths: 68, selectedChar: 'duck', updatedAtMs: 1735499000000, isMock: true },
  { id: 'm3', nickname: 'SưPhụTroll', bestLevel: 200, totalDeaths: 95, selectedChar: 'uncle', updatedAtMs: 1735498000000, isMock: true },
  { id: 'm4', nickname: 'ThánhNé', bestLevel: 196, totalDeaths: 112, selectedChar: 'blob', updatedAtMs: 1735497000000, isMock: true },
  { id: 'm5', nickname: 'LươnChúa', bestLevel: 185, totalDeaths: 148, selectedChar: 'poop', updatedAtMs: 1735496000000, isMock: true },
  { id: 'm6', nickname: 'BéNgáoPRO', bestLevel: 172, totalDeaths: 164, selectedChar: 'duck', updatedAtMs: 1735495000000, isMock: true },
  { id: 'm7', nickname: 'BấtDiệt', bestLevel: 158, totalDeaths: 129, selectedChar: 'potato', updatedAtMs: 1735494000000, isMock: true },
  { id: 'm8', nickname: 'KẻBấtBại', bestLevel: 149, totalDeaths: 183, selectedChar: 'chicken', updatedAtMs: 1735493000000, isMock: true },
  { id: 'm9', nickname: 'AnhBảy', bestLevel: 136, totalDeaths: 142, selectedChar: 'uncle', updatedAtMs: 1735492000000, isMock: true },
  { id: 'm10', nickname: 'MèoBéo', bestLevel: 124, totalDeaths: 176, selectedChar: 'blob', updatedAtMs: 1735491000000, isMock: true },
  { id: 'm11', nickname: 'HủyDiệt', bestLevel: 111, totalDeaths: 158, selectedChar: 'poop', updatedAtMs: 1735490000000, isMock: true },
  { id: 'm12', nickname: 'TèoĐậpĐá', bestLevel: 100, totalDeaths: 199, selectedChar: 'potato', updatedAtMs: 1735489000000, isMock: true },
  { id: 'm13', nickname: 'GàThét99', bestLevel: 94, totalDeaths: 133, selectedChar: 'chicken', updatedAtMs: 1735488000000, isMock: true },
  { id: 'm14', nickname: 'CậuVàng', bestLevel: 82, totalDeaths: 145, selectedChar: 'duck', updatedAtMs: 1735487000000, isMock: true },
  { id: 'm15', nickname: 'NúpLùm', bestLevel: 71, totalDeaths: 92, selectedChar: 'uncle', updatedAtMs: 1735486000000, isMock: true },
  { id: 'm16', nickname: 'BánhBao', bestLevel: 64, totalDeaths: 88, selectedChar: 'blob', updatedAtMs: 1735485000000, isMock: true },
  { id: 'm17', nickname: 'VịtQuạc', bestLevel: 53, totalDeaths: 74, selectedChar: 'duck', updatedAtMs: 1735484000000, isMock: true },
  { id: 'm18', nickname: 'CụcMỡ', bestLevel: 44, totalDeaths: 63, selectedChar: 'blob', updatedAtMs: 1735483000000, isMock: true },
  { id: 'm19', nickname: 'GấuBự', bestLevel: 35, totalDeaths: 58, selectedChar: 'potato', updatedAtMs: 1735482000000, isMock: true },
  { id: 'm20', nickname: 'ỐcSênPro', bestLevel: 26, totalDeaths: 49, selectedChar: 'poop', updatedAtMs: 1735481000000, isMock: true },
  { id: 'm21', nickname: 'QuạĐen', bestLevel: 18, totalDeaths: 37, selectedChar: 'chicken', updatedAtMs: 1735480000000, isMock: true },
  { id: 'm22', nickname: 'BơBơ', bestLevel: 12, totalDeaths: 24, selectedChar: 'blob', updatedAtMs: 1735479000000, isMock: true },
  { id: 'm23', nickname: 'CáMậpCon', bestLevel: 7, totalDeaths: 19, selectedChar: 'duck', updatedAtMs: 1735478000000, isMock: true },
  { id: 'm24', nickname: 'TânBinh', bestLevel: 3, totalDeaths: 11, selectedChar: 'potato', updatedAtMs: 1735477000000, isMock: true },
];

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
 * Kết hợp dữ liệu Cloud thật + điểm hiện tại của người chơi + dữ liệu mẫu dự phòng (khi chưa đủ 20 người thật).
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
  mockEntries: LeaderboardEntry[] = MOCK_MASTERS
): { entries: LeaderboardEntry[]; mode: LeaderboardMode } {
  const hasRealCloud = cloudEntries.length > 0;
  const combined: LeaderboardEntry[] = [];
  const currentUid = localPlayer?.uid || null;

  let playerMatchedInCloud = false;
  for (const row of cloudEntries) {
    const isMe = Boolean(currentUid && row.id === currentUid);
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
        isCloud: true,
      });
    } else {
      combined.push({ ...row, isCurrentPlayer: false, isCloud: true });
    }
  }

  // Luôn lấp đầy bằng 24 cao thủ mẫu nếu dữ liệu online còn ít để bảng luôn sôi động
  if (combined.length < 20) {
    combined.push(...mockEntries);
  }

  // Đảm bảo điểm thật của người chơi hiện tại luôn xuất hiện trên bảng
  if (localPlayer && localPlayer.nickname && !playerMatchedInCloud) {
    combined.push({
      id: currentUid || '__local_player__',
      nickname: sanitizeNickname(localPlayer.nickname),
      bestLevel: Math.max(0, Math.min(200, Math.floor(localPlayer.bestLevel))),
      totalDeaths: Math.max(0, Math.floor(localPlayer.totalDeaths)),
      selectedChar: localPlayer.selectedChar,
      updatedAtMs: Date.now(),
      isCurrentPlayer: true,
      isCloud: false,
    });
  }

  return {
    entries: sortLeaderboardEntries(combined),
    mode: hasRealCloud ? 'online' : 'fallback',
  };
}

export class LeaderboardService {
  /**
   * Lắng nghe Bảng Xếp Hạng theo thời gian thực từ Firebase Firestore (lazy import + try-catch toàn phần).
   * Tự động fallback sang dữ liệu mẫu nếu offline, thiếu cấu hình hoặc lỗi quyền đọc.
   */
  public static subscribe(
    onUpdate: (cloudEntries: LeaderboardEntry[], connected: boolean) => void
  ): () => void {
    let cancelled = false;
    let unsub: (() => void) | null = null;

    if (!isFirebaseConfigured()) {
      onUpdate([], false);
      return () => {};
    }

    void (async () => {
      try {
        const bundle = await getFirebaseBundle();
        if (cancelled || !bundle.db) {
          if (!cancelled) onUpdate([], false);
          return;
        }
        const { collection, limit, onSnapshot, orderBy, query, where } = await import(
          'firebase/firestore'
        );
        if (cancelled) return;

        const colPath = 'leaderboard';
        const q = query(
          collection(bundle.db, colPath),
          where('bestLevel', '>=', 0),
          where('bestLevel', '<=', 200),
          orderBy('bestLevel', 'desc'),
          limit(100)
        );

        unsub = onSnapshot(
          q,
          (snapshot) => {
            if (cancelled) return;
            try {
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
                    selectedChar: data.selectedChar ?? 'blob',
                    updatedAtMs: updatedAt,
                    isCloud: true,
                  });
                }
              });
              onUpdate(rows, true);
            } catch (parseErr) {
              console.warn('Leaderboard snapshot parse fallback:', parseErr);
              onUpdate([], false);
            }
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, colPath);
            if (!cancelled) onUpdate([], false);
          }
        );
      } catch (err) {
        console.warn('Leaderboard subscribe fallback:', err);
        if (!cancelled) onUpdate([], false);
      }
    })();

    return () => {
      cancelled = true;
      try {
        unsub?.();
      } catch {
        // ignore unsubscribe errors
      }
    };
  }

  /**
   * Đẩy điểm lên Firebase Firestore (tự động gọi mỗi khi qua màn hoặc đổi tên khi đã đăng nhập Google).
   */
  public static async pushScore(payload: {
    nickname: string;
    bestLevel: number;
    totalDeaths: number;
    selectedChar: CharacterId;
  }): Promise<boolean> {
    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.db || !bundle.auth?.currentUser || !bundle.auth.currentUser.emailVerified) {
        return false;
      }

      const { doc, getDoc, serverTimestamp, setDoc, updateDoc } = await import(
        'firebase/firestore'
      );

      const uid = bundle.auth.currentUser.uid;
      const path = `leaderboard/${uid}`;
      const ref = doc(bundle.db, 'leaderboard', uid);
      const cleanName = sanitizeNickname(payload.nickname) || 'NgườiChơi';
      const cleanLevel = Math.max(0, Math.min(200, Math.floor(payload.bestLevel)));
      const cleanDeaths = Math.max(0, Math.min(999999, Math.floor(payload.totalDeaths)));

      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ownerUid: uid,
            nickname: cleanName,
            bestLevel: cleanLevel,
            totalDeaths: cleanDeaths,
            selectedChar: payload.selectedChar,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existing = snap.data();
          const prevLevel = typeof existing.bestLevel === 'number' ? existing.bestLevel : 0;
          const prevDeaths = typeof existing.totalDeaths === 'number' ? existing.totalDeaths : 999999;
          const shouldImprove =
            cleanLevel > prevLevel ||
            (cleanLevel === prevLevel && cleanDeaths < prevDeaths);
          await updateDoc(ref, {
            nickname: cleanName,
            bestLevel: shouldImprove ? cleanLevel : prevLevel,
            totalDeaths: shouldImprove ? cleanDeaths : prevDeaths,
            selectedChar: payload.selectedChar,
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      } catch (writeErr) {
        handleFirestoreError(writeErr, OperationType.WRITE, path);
        return false;
      }
    } catch (err) {
      console.warn('Leaderboard pushScore fallback:', err);
      return false;
    }
  }

  public static async signInGoogle(): Promise<SimpleAuthUser | null> {
    try {
      const bundle = await getFirebaseBundle();
      if (!bundle.auth || !bundle.googleProvider) return null;
      const { signInWithPopup } = await import('firebase/auth');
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
      const { signOut } = await import('firebase/auth');
      await signOut(bundle.auth);
    } catch (err) {
      console.warn('Sign-out error:', err);
    }
  }
}
