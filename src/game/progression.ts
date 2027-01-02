import { LEVELS } from './levels';
import {
  buildGroupLookup,
  buildInterleavedLevelOrder,
  type TrapGroup6,
} from './levelVariety';
import {
  ALL_CHARACTER_IDS,
  CYCLE_DURATION_MS,
  DAILY_ACTIVE_QUEST_COUNT,
  DAILY_QUEST_POOL,
  getTodayDateKey,
  MILESTONE_STAGES,
  pickCycleQuestIds,
  STARTING_DIAMONDS,
  type DailyQuestId,
  type KillEffectId,
  type PowerUpId,
  type TrailEffectId,
} from './shopCatalog';
import type { CharacterId } from './types';

export const TOTAL_LEVELS = 200;
const GROUP_LOOKUP = buildGroupLookup(LEVELS);
const getGroupOf = (id: number): TrapGroup6 => GROUP_LOOKUP.get(id) ?? 'terrain';

/** Deterministic seeded RNG for stable default interleaved 200-stage order. */
function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function isSequentialOrder(order: readonly number[]): boolean {
  for (let i = 0; i < order.length; i++) {
    if (order[i] !== i + 1) return false;
  }
  return true;
}

function hasAdjacentSameGroup(order: readonly number[]): boolean {
  for (let i = 1; i < order.length; i++) {
    if (getGroupOf(order[i]) === getGroupOf(order[i - 1])) return true;
  }
  return false;
}
export const MIN_NICKNAME_LENGTH = 2;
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
  /** Optional anti-tamper signature for local progression integrity. */
  sig?: string;
  /** Persistent economy, cosmetics, power-ups, stars & daily quests */
  coins: number;
  diamonds: number;
  ownedSkins: CharacterId[];
  ownedKillEffects: KillEffectId[];
  ownedTrails: TrailEffectId[];
  equippedKillEffect: KillEffectId;
  equippedTrail: TrailEffectId;
  powerups: Record<PowerUpId, number>;
  stageStars: Record<number, number>;
  dailyLogin: { streak: number; lastClaimDate: string; lastClaimCycleIndex?: number };
  dailyQuests: {
    date: string;
    coinsCollected: number;
    stagesCleared: number;
    noSkipStagesCleared: number;
    deathsTaken: number;
    shieldsUsed: number;
    magnetsUsed: number;
    tripleJumpsUsed: number;
    gachaSpinsToday: number;
    combo3Reached: number;
    maxComboReached: number;
    threeStarClears: number;
    chestClaimed: boolean;
    claimed: string[];
  };
  gachaSpins: number;
  /** Consecutive non-diamond spins persisted to enforce ~1/30 smart pity rate limiter */
  gachaDiamondPity: number;
  /** Timestamp (ms) when the current 15-hour quest & login cycle automatically resets */
  cycleResetAtMs: number;
  /** Monotonic 15-hour cycle counter used to shuffle quests & unlock next daily login */
  cycleIndex: number;
  /** Tracks which rotating 7-day login reward set is active */
  loginCycleIndex: number;
  /** Active 13 quest IDs rotated for this 15-hour cycle */
  activeQuestIds: DailyQuestId[];
  /** Per-stage indices (0..6) of collectible diamonds already claimed once */
  collectedDiamondsByStage: Record<number, number[]>;
  /** Fixed milestone stages [10,20,50,80,100,150] whose +10 KC bonus was already claimed */
  milestoneDiamondsClaimed: number[];
}

const VALID_CHARS = new Set<CharacterId>(ALL_CHARACTER_IDS);
const VALID_KILL_FX = new Set<KillEffectId>([
  'default',
  'roast_chicken',
  'troll_fireworks',
  'vip_tombstone',
  'soul_ghost',
]);
const VALID_TRAILS = new Set<TrailEffectId>([
  'default',
  'smoke_puff',
  'flame_trail',
  'rainbow_neon',
  'star_dust',
]);

export function createDefaultLevelOrder(count = TOTAL_LEVELS): number[] {
  return buildInterleavedLevelOrder(count, getGroupOf, makeSeededRng(20261232));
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

/** Fisher-Yates shuffle balanced across all 6 trap groups with ZERO adjacent same-group levels. */
export function shuffleLevelOrder(
  count = TOTAL_LEVELS,
  rng: () => number = Math.random
): number[] {
  return buildInterleavedLevelOrder(count, getGroupOf, rng);
}

export function getActualLevelId(levelOrder: number[], displayStage: number): number {
  const safeIdx = Math.max(0, Math.min(levelOrder.length - 1, Math.floor(displayStage) - 1));
  return levelOrder[safeIdx] ?? 1;
}

const PROFANITY_TOKENS = [
  'dm',
  'dmm',
  'dkm',
  'dcm',
  'vcl',
  'vkl',
  'vl',
  'cl',
  'cc',
  'lon',
  'buoi',
  'cac',
  'dit',
  'du',
  'deo',
  'chich',
  'ngu',
  'fuck',
  'shit',
  'bitch',
  'dick',
  'cock',
  'pussy',
  'asshole',
  'nigger',
  'faggot',
  'admin',
];

function stripDiacriticsLower(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[0@]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4]/g, 'a')
    .replace(/[5$]/g, 's');
}

export function containsProfanity(raw: string): boolean {
  const norm = stripDiacriticsLower(raw).replace(/[^a-z0-9\s]/g, ' ');
  const compact = norm.replace(/\s+/g, '');
  const words = norm.split(/\s+/).filter(Boolean);
  for (const bad of PROFANITY_TOKENS) {
    if (bad.length <= 2) {
      if (words.includes(bad)) return true;
    } else if (words.includes(bad) || compact.includes(bad)) {
      return true;
    }
  }
  return false;
}

export function sanitizeNickname(raw: string): string {
  const normalized = raw.replace(/\s+/g, ' ').trim();
  // Slice by Unicode code points so Vietnamese accented chars are never broken
  return Array.from(normalized).slice(0, MAX_NICKNAME_LENGTH).join('');
}

export function validateNickname(raw: string): { ok: boolean; value: string; error?: string } {
  const cleaned = sanitizeNickname(raw);
  const len = Array.from(cleaned).length;
  if (!cleaned) {
    return {
      ok: false,
      value: '',
      error: 'Vui lòng nhập biệt danh trước khi vào chơi!',
    };
  }
  if (len < MIN_NICKNAME_LENGTH) {
    return {
      ok: false,
      value: cleaned,
      error: `Biệt danh phải có ít nhất ${MIN_NICKNAME_LENGTH} ký tự!`,
    };
  }
  if (len > MAX_NICKNAME_LENGTH) {
    return {
      ok: false,
      value: Array.from(cleaned).slice(0, MAX_NICKNAME_LENGTH).join(''),
      error: `Biệt danh tối đa ${MAX_NICKNAME_LENGTH} ký tự thôi nhé!`,
    };
  }
  if (containsProfanity(cleaned)) {
    return {
      ok: false,
      value: cleaned,
      error: 'Biệt danh chứa từ ngữ chưa phù hợp, hãy đổi tên khác nhé!',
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
    coins: 120,
    diamonds: STARTING_DIAMONDS,
    ownedSkins: [],
    ownedKillEffects: ['default'],
    ownedTrails: ['default'],
    equippedKillEffect: 'default',
    equippedTrail: 'default',
    powerups: { shield: 1, magnet: 1, triple_jump: 0 },
    stageStars: {},
    dailyLogin: { streak: 0, lastClaimDate: '', lastClaimCycleIndex: -1 },
    dailyQuests: {
      date: getTodayDateKey(),
      coinsCollected: 0,
      stagesCleared: 0,
      noSkipStagesCleared: 0,
      deathsTaken: 0,
      shieldsUsed: 0,
      magnetsUsed: 0,
      tripleJumpsUsed: 0,
      gachaSpinsToday: 0,
      combo3Reached: 0,
      maxComboReached: 0,
      threeStarClears: 0,
      chestClaimed: false,
      claimed: [],
    },
    gachaSpins: 0,
    gachaDiamondPity: 0,
    cycleResetAtMs: Date.now() + CYCLE_DURATION_MS,
    cycleIndex: 0,
    loginCycleIndex: 0,
    activeQuestIds: pickCycleQuestIds(0),
    collectedDiamondsByStage: {},
    milestoneDiamondsClaimed: [],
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
  const rawShuffleCount = clampInt(p.shuffleCount, 0, 999999, 0);
  const validSavedOrder = isValidLevelOrder(p.levelOrder, count) ? [...p.levelOrder] : null;
  const shouldUpgradeOrder =
    validSavedOrder !== null &&
    rawShuffleCount === 0 &&
    count === TOTAL_LEVELS &&
    (isSequentialOrder(validSavedOrder) || hasAdjacentSameGroup(validSavedOrder));
  const levelOrder =
    validSavedOrder && !shouldUpgradeOrder
      ? validSavedOrder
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

  const today = getTodayDateKey();
  const ownedSkinsRaw = Array.isArray(p.ownedSkins) ? p.ownedSkins : [];
  const ownedSkins = Array.from(
    new Set(ownedSkinsRaw.filter((x): x is CharacterId => typeof x === 'string' && VALID_CHARS.has(x as CharacterId)))
  );
  const ownedFxRaw = Array.isArray(p.ownedKillEffects) ? p.ownedKillEffects : [];
  const ownedKillEffects = Array.from(
    new Set<KillEffectId>([
      'default',
      ...ownedFxRaw.filter((x): x is KillEffectId => typeof x === 'string' && VALID_KILL_FX.has(x as KillEffectId)),
    ])
  );
  const ownedTrailsRaw = Array.isArray(p.ownedTrails) ? p.ownedTrails : [];
  const ownedTrails = Array.from(
    new Set<TrailEffectId>([
      'default',
      ...ownedTrailsRaw.filter((x): x is TrailEffectId => typeof x === 'string' && VALID_TRAILS.has(x as TrailEffectId)),
    ])
  );
  const equippedKillEffect =
    typeof p.equippedKillEffect === 'string' &&
    VALID_KILL_FX.has(p.equippedKillEffect as KillEffectId) &&
    ownedKillEffects.includes(p.equippedKillEffect as KillEffectId)
      ? (p.equippedKillEffect as KillEffectId)
      : 'default';
  const equippedTrail =
    typeof p.equippedTrail === 'string' &&
    VALID_TRAILS.has(p.equippedTrail as TrailEffectId) &&
    ownedTrails.includes(p.equippedTrail as TrailEffectId)
      ? (p.equippedTrail as TrailEffectId)
      : 'default';
  const rawPow = (p.powerups && typeof p.powerups === 'object' ? p.powerups : {}) as Record<string, unknown>;
  const powerups: Record<PowerUpId, number> = {
    shield: clampInt(rawPow.shield, 0, 999, 1),
    magnet: clampInt(rawPow.magnet, 0, 999, 1),
    triple_jump: clampInt(rawPow.triple_jump, 0, 999, 0),
  };
  const rawStars = (p.stageStars && typeof p.stageStars === 'object' ? p.stageStars : {}) as Record<string, unknown>;
  const stageStars: Record<number, number> = {};
  for (const [k, v] of Object.entries(rawStars)) {
    const sk = Number(k);
    if (Number.isInteger(sk) && sk >= 1 && sk <= count && typeof v === 'number' && Number.isFinite(v)) {
      stageStars[sk] = Math.max(1, Math.min(3, Math.floor(v)));
    }
  }
  const rawLogin = (p.dailyLogin && typeof p.dailyLogin === 'object' ? p.dailyLogin : {}) as Record<string, unknown>;
  const cycleIndex = clampInt(p.cycleIndex, 0, 999999, 0);
  const loginCycleIndex = clampInt(p.loginCycleIndex, 0, 999999, 0);
  const rawLastClaimDate = typeof rawLogin.lastClaimDate === 'string' ? rawLogin.lastClaimDate : '';
  const rawLastClaimCycle =
    typeof rawLogin.lastClaimCycleIndex === 'number' && Number.isFinite(rawLogin.lastClaimCycleIndex)
      ? Math.max(-1, Math.min(999999, Math.floor(rawLogin.lastClaimCycleIndex)))
      : rawLastClaimDate === today
        ? cycleIndex
        : -1;
  const dailyLogin = {
    streak: clampInt(rawLogin.streak, 0, 7, 0),
    lastClaimDate: rawLastClaimDate,
    lastClaimCycleIndex: rawLastClaimCycle,
  };

  const nowMs = Date.now();
  const rawReset =
    typeof p.cycleResetAtMs === 'number' && Number.isFinite(p.cycleResetAtMs)
      ? Math.floor(p.cycleResetAtMs)
      : nowMs + CYCLE_DURATION_MS;
  // Cap insane future clocks to at most 15h from now
  const cycleResetAtMs = Math.min(nowMs + CYCLE_DURATION_MS, Math.max(0, rawReset));

  const validQuestIdSet = new Set<string>(DAILY_QUEST_POOL.map((q) => q.id));
  const rawActiveIds = Array.isArray(p.activeQuestIds) ? p.activeQuestIds : [];
  const filteredActive = Array.from(
    new Set(rawActiveIds.filter((x): x is DailyQuestId => typeof x === 'string' && validQuestIdSet.has(x)))
  );
  const activeQuestIds: DailyQuestId[] =
    filteredActive.length === DAILY_ACTIVE_QUEST_COUNT
      ? filteredActive
      : pickCycleQuestIds(cycleIndex);

  const rawQ = (p.dailyQuests && typeof p.dailyQuests === 'object' ? p.dailyQuests : {}) as Record<string, unknown>;
  const hasNewCycle = typeof p.cycleResetAtMs === 'number';
  const keepQuests = hasNewCycle || rawQ.date === today;
  const dailyQuests = keepQuests
    ? {
        date: typeof rawQ.date === 'string' ? rawQ.date : today,
        coinsCollected: clampInt(rawQ.coinsCollected, 0, 999999, 0),
        stagesCleared: clampInt(rawQ.stagesCleared, 0, 9999, 0),
        noSkipStagesCleared: clampInt(rawQ.noSkipStagesCleared, 0, 9999, 0),
        deathsTaken: clampInt(rawQ.deathsTaken, 0, 999999, 0),
        shieldsUsed: clampInt(rawQ.shieldsUsed, 0, 9999, 0),
        magnetsUsed: clampInt(rawQ.magnetsUsed, 0, 9999, 0),
        tripleJumpsUsed: clampInt(rawQ.tripleJumpsUsed, 0, 9999, 0),
        gachaSpinsToday: clampInt(rawQ.gachaSpinsToday, 0, 99999, 0),
        combo3Reached: clampInt(rawQ.combo3Reached, 0, 9999, 0),
        maxComboReached: clampInt(rawQ.maxComboReached, 0, 9999, 0),
        threeStarClears: clampInt(rawQ.threeStarClears, 0, 9999, 0),
        chestClaimed: Boolean(rawQ.chestClaimed),
        claimed: Array.isArray(rawQ.claimed)
          ? rawQ.claimed.filter((x): x is string => typeof x === 'string')
          : [],
      }
    : {
        date: today,
        coinsCollected: 0,
        stagesCleared: 0,
        noSkipStagesCleared: 0,
        deathsTaken: 0,
        shieldsUsed: 0,
        magnetsUsed: 0,
        tripleJumpsUsed: 0,
        gachaSpinsToday: 0,
        combo3Reached: 0,
        maxComboReached: 0,
        threeStarClears: 0,
        chestClaimed: false,
        claimed: [],
      };

  // Validate per-stage collected diamond indices (strictly stage 1..count, index 0..11)
  const rawCollected =
    p.collectedDiamondsByStage && typeof p.collectedDiamondsByStage === 'object'
      ? (p.collectedDiamondsByStage as Record<string, unknown>)
      : {};
  const collectedDiamondsByStage: Record<number, number[]> = {};
  for (const [k, arr] of Object.entries(rawCollected)) {
    const stageNum = Number(k);
    if (!Number.isInteger(stageNum) || stageNum < 1 || stageNum > count || !Array.isArray(arr)) continue;
    const cleanIdx = Array.from(
      new Set(arr.filter((v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 11))
    ).sort((a, b) => a - b);
    if (cleanIdx.length > 0) collectedDiamondsByStage[stageNum] = cleanIdx;
  }

  // Validate claimed milestone stages (strictly inside MILESTONE_STAGES)
  const milestoneSet = new Set<number>(MILESTONE_STAGES);
  const rawMilestones = Array.isArray(p.milestoneDiamondsClaimed) ? p.milestoneDiamondsClaimed : [];
  const milestoneDiamondsClaimed = Array.from(
    new Set(
      rawMilestones.filter((v): v is number => typeof v === 'number' && Number.isInteger(v) && milestoneSet.has(v))
    )
  ).sort((a, b) => a - b);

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
    shuffleCount: rawShuffleCount,
    coins: clampInt(p.coins, 0, 9999999, 120),
    diamonds: clampInt(p.diamonds, 0, 999999, STARTING_DIAMONDS),
    ownedSkins,
    ownedKillEffects,
    ownedTrails,
    equippedKillEffect,
    equippedTrail,
    powerups,
    stageStars,
    dailyLogin,
    dailyQuests,
    gachaSpins: clampInt(p.gachaSpins, 0, 999999, 0),
    gachaDiamondPity: clampInt(p.gachaDiamondPity, 0, 999, 0),
    cycleResetAtMs,
    cycleIndex,
    loginCycleIndex,
    activeQuestIds,
    collectedDiamondsByStage,
    milestoneDiamondsClaimed,
    ...(typeof p.sig === 'string' ? { sig: p.sig } : {}),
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
    collectedDiamondsByStage: {},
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
