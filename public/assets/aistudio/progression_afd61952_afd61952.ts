import type { CharacterId } from './types';

export const TOTAL_LEVELS = 200;
export const MAX_NICKNAME_LENGTH = 10;
export const SAVE_STORAGE_KEY = 'nhay_di_cung_save_v2';
export const LEGACY_SAVE_STORAGE_KEY = 'nhay_di_cung_save_v1';

export interface PersistedSave {
  playerName: string;
  selectedChar: CharacterId;
  /** Permutation of level IDs [1..200]. Index (displayStage - 1) -> actual level spec ID. */
  levelOrder: number[];
  /** Highest sequential display stage currently unlocked (1..200). */
  unlockedLevel: number;
  /** Stage the player is currently on / will resume into (1..200). */
  currentLevel: number;
  /** Total deaths in current run (resets to 0 on Reset & Shuffle). */
  totalDeaths: number;
  /** Personal record highest stage cleared (preserved across Reset for Leaderboard). */
  bestClearedLevel: number;
  /** Death count achieved at personal record (preserved across Reset for Leaderboard). */
  bestDeathsForRecord: number;
  /** Display stages cleared in current run. */
  clearedLevels: number[];
  muted: boolean;
  /** Counts how many times player shuffled maps. */
  shuffleCount: number;
}

const VALID_CHARS = new Set<CharacterId>(['blob', 'duck', 'potato', 'uncle', 'poop', 'chicken']);

export function createDefaultLevelOrder(count = TOTAL_LEVELS): number[] {
  return Array.from({ length: count }, (_, i) => i + 1);
}

export function isValidLevelOrder(order: unknown, count = TOTAL_LEVELS): order is number[] {
  if (!Array.isArray(order) || order.length !== count) return false;
  const seen = new Uint8Array(count + 1);
  for (let i = 0; i < count; i++) {
    const v = order[i];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > count) return false;
    if (seen[v] === 1) return false;
    seen[v] = 1;
  }
  return true;
}

/** Fisher-Yates unbiased shuffle over [1..count]. */
export function shuffleLevelOrder(
  count = TOTAL_LEVELS,
  rng: () => number = Math.random
): number[] {
  const arr = createDefaultLevelOrder(count);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function getActualLevelId(levelOrder: number[], displayStage: number): number {
  const safeIdx = Math.max(0, Math.min(levelOrder.length - 1, Math.floor(displayStage) - 1));
  return levelOrder[safeIdx] ?? 1;
}

export function sanitizeNickname(raw: string): string {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  // Slice by Unicode code points so Vietnamese accented chars are never broken
  return Array.from(normalized).slice(0, MAX_NICKNAME_LENGTH).join('');
}

export function validateNickname(raw: string): { ok: boolean; value: string; error?: string } {
  const cleaned = sanitizeNickname(raw);
  if (!cleaned) {
    return {
      ok: false,
      value: '',
      error: 'Vui lòng nhập biệt danh trước khi vào chơi!',
    };
  }
  if (Array.from(cleaned).length > MAX_NICKNAME_LENGTH) {
    return {
      ok: false,
      value: Array.from(cleaned).slice(0, MAX_NICKNAME_LENGTH).join(''),
      error: `Biệt danh tối đa ${MAX_NICKNAME_LENGTH} ký tự thôi nhé!`,
    };
  }
  return { ok: true, value: cleaned };
}

export function createDefaultSave(count = TOTAL_LEVELS): PersistedSave {
  return {
    playerName: '',
    selectedChar: 'blob',
    levelOrder: createDefaultLevelOrder(count),
    unlockedLevel: 1,
    currentLevel: 1,
    totalDeaths: 0,
    bestClearedLevel: 0,
    bestDeathsForRecord: 0,
    clearedLevels: [],
    muted: false,
    shuffleCount: 0,
  };
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

/**
 * Safely hydrates a saved object (including legacy v1 saves) into a valid v2 PersistedSave.
 */
export function migrateSave(raw: unknown, count = TOTAL_LEVELS): PersistedSave {
  const base = createDefaultSave(count);
  if (!raw || typeof raw !== 'object') return base;
  const p = raw as Record<string, unknown>;

  const playerName = typeof p.playerName === 'string' ? sanitizeNickname(p.playerName) : '';
  const selectedChar =
    typeof p.selectedChar === 'string' && VALID_CHARS.has(p.selectedChar as CharacterId)
      ? (p.selectedChar as CharacterId)
      : 'blob';
  const levelOrder = isValidLevelOrder(p.levelOrder, count)
    ? [...p.levelOrder]
    : createDefaultLevelOrder(count);

  const legacyDeaths = clampInt(p.deaths, 0, 999999, 0);
  const totalDeaths = clampInt(p.totalDeaths, 0, 999999, legacyDeaths);
  const bestClearedLevel = clampInt(p.bestClearedLevel, 0, count, 0);
  const bestDeathsForRecord = clampInt(p.bestDeathsForRecord, 0, 999999, totalDeaths);

  const defaultUnlocked = Math.max(1, Math.min(count, bestClearedLevel + 1));
  const unlockedLevel = clampInt(p.unlockedLevel, 1, count, defaultUnlocked);
  const currentLevel = clampInt(p.currentLevel, 1, unlockedLevel, unlockedLevel);

  const clearedRaw = Array.isArray(p.clearedLevels) ? p.clearedLevels : [];
  const clearedSet = new Set<number>();
  for (const item of clearedRaw) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 1 && item <= count) {
      clearedSet.add(item);
    }
  }
  const clearedLevels = Array.from(clearedSet).sort((a, b) => a - b);

  return {
    playerName,
    selectedChar,
    levelOrder,
    unlockedLevel,
    currentLevel,
    totalDeaths,
    bestClearedLevel,
    bestDeathsForRecord,
    clearedLevels,
    muted: Boolean(p.muted),
    shuffleCount: clampInt(p.shuffleCount, 0, 999999, 0),
  };
}

/**
 * Reset & Shuffle:
 * - Generates a fresh Fisher-Yates shuffled order for all 200 stages
 * - Resets currentLevel/unlockedLevel back to 1, clearedLevels to [], totalDeaths to 0
 * - Keeps playerName, selectedChar, muted, and leaderboard personal best record!
 */
export function applyResetAndShuffle(
  prev: PersistedSave,
  rng: () => number = Math.random
): PersistedSave {
  const newOrder = shuffleLevelOrder(TOTAL_LEVELS, rng);
  return {
    ...prev,
    levelOrder: newOrder,
    unlockedLevel: 1,
    currentLevel: 1,
    totalDeaths: 0,
    clearedLevels: [],
    shuffleCount: (prev.shuffleCount ?? 0) + 1,
  };
}

/**
 * Checks whether a display stage win improves the player's personal leaderboard record
 * (higher stage cleared wins; ties broken by fewer total deaths).
 */
export function isBetterRecord(
  candidateLevel: number,
  candidateDeaths: number,
  currentBestLevel: number,
  currentBestDeaths: number
): boolean {
  if (candidateLevel > currentBestLevel) return true;
  if (candidateLevel === currentBestLevel && candidateDeaths < currentBestDeaths) return true;
  return false;
}

export type StageCellState = 'cleared' | 'current' | 'locked';

export function getStageCellState(stageNum: number, unlockedLevel: number): StageCellState {
  if (stageNum < unlockedLevel) return 'cleared';
  if (stageNum === unlockedLevel) return 'current';
  return 'locked';
}
