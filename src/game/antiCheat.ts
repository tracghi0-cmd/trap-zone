import type { PersistedSave } from './progression';

const SIG_SALT = 'TZ_NGUOI_CHOI_AN_TOAN_2026_#9A7';
const VERIFIED_CHECKPOINT_KEY = 'trap_zone_verified_cp_v1';
const MIN_STAGE_CLEAR_SEC = 0.8;
const PUSH_RATE_LIMIT_MS = 2500;

export interface VerifiedCheckpoint {
  unlockedLevel: number;
  bestClearedLevel: number;
  bestDeathsForRecord: number;
  totalDeaths: number;
  shuffleCount: number;
  sig: string;
}

/** Deterministic FNV-1a signature over critical progression fields to detect casual JSON edits. */
export function computeSaveSignature(save: {
  unlockedLevel: number;
  bestClearedLevel: number;
  bestDeathsForRecord: number;
  totalDeaths: number;
  shuffleCount: number;
}): string {
  const payload = `${SIG_SALT}|${Math.floor(save.unlockedLevel)}|${Math.floor(save.bestClearedLevel)}|${Math.floor(save.bestDeathsForRecord)}|${Math.floor(save.totalDeaths)}|${Math.floor(save.shuffleCount)}`;
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(36).toUpperCase();
}

export function signSave(save: PersistedSave): PersistedSave {
  return {
    ...save,
    sig: computeSaveSignature(save),
  };
}

export function readVerifiedCheckpoint(): VerifiedCheckpoint | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(VERIFIED_CHECKPOINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VerifiedCheckpoint>;
    if (
      typeof parsed.unlockedLevel !== 'number' ||
      typeof parsed.bestClearedLevel !== 'number' ||
      typeof parsed.bestDeathsForRecord !== 'number' ||
      typeof parsed.totalDeaths !== 'number' ||
      typeof parsed.shuffleCount !== 'number' ||
      typeof parsed.sig !== 'string'
    ) {
      return null;
    }
    const expected = computeSaveSignature({
      unlockedLevel: parsed.unlockedLevel,
      bestClearedLevel: parsed.bestClearedLevel,
      bestDeathsForRecord: parsed.bestDeathsForRecord,
      totalDeaths: parsed.totalDeaths,
      shuffleCount: parsed.shuffleCount,
    });
    if (parsed.sig !== expected) return null;
    return {
      unlockedLevel: Math.max(1, Math.min(200, Math.floor(parsed.unlockedLevel))),
      bestClearedLevel: Math.max(0, Math.min(200, Math.floor(parsed.bestClearedLevel))),
      bestDeathsForRecord: Math.max(0, Math.min(999999, Math.floor(parsed.bestDeathsForRecord))),
      totalDeaths: Math.max(0, Math.min(999999, Math.floor(parsed.totalDeaths))),
      shuffleCount: Math.max(0, Math.min(999999, Math.floor(parsed.shuffleCount))),
      sig: parsed.sig,
    };
  } catch {
    return null;
  }
}

export function writeVerifiedCheckpoint(save: PersistedSave): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const cp: VerifiedCheckpoint = {
      unlockedLevel: Math.max(1, Math.min(200, Math.floor(save.unlockedLevel))),
      bestClearedLevel: Math.max(0, Math.min(200, Math.floor(save.bestClearedLevel))),
      bestDeathsForRecord: Math.max(0, Math.min(999999, Math.floor(save.bestDeathsForRecord))),
      totalDeaths: Math.max(0, Math.min(999999, Math.floor(save.totalDeaths))),
      shuffleCount: Math.max(0, Math.min(999999, Math.floor(save.shuffleCount))),
      sig: computeSaveSignature(save),
    };
    window.localStorage.setItem(VERIFIED_CHECKPOINT_KEY, JSON.stringify(cp));
  } catch {
    // ignore storage errors
  }
}

/**
 * Verifies local save integrity against checksum & checkpoint.
 * Automatically restores the last valid checkpoint when tampering (e.g. level skipping) is detected,
 * while migrating legacy unsigned saves cleanly without punishing existing legitimate players.
 */
export function verifyAndHealSave(
  save: PersistedSave,
  rawHadSig: boolean
): { save: PersistedSave; tampered: boolean } {
  const cp = readVerifiedCheckpoint();
  let tampered = false;

  const expectedSig = computeSaveSignature(save);
  const sigMismatch = rawHadSig && save.sig !== expectedSig;

  // Logical bounds check: cannot unlock further than cleared count + 1
  const maxUnlockedByCleared = Math.max(1, Math.min(200, save.clearedLevels.length + 1));
  const impossibleUnlock = save.unlockedLevel > maxUnlockedByCleared;

  // Check against signed checkpoint if present (allows Reset & Shuffle preserving best record!)
  const jumpAboveCheckpoint =
    cp !== null &&
    (save.unlockedLevel > cp.unlockedLevel + 1 ||
      save.bestClearedLevel > cp.bestClearedLevel + 1);

  if (sigMismatch || impossibleUnlock || jumpAboveCheckpoint) {
    tampered = true;
    const safeUnlocked = cp
      ? Math.min(cp.unlockedLevel, maxUnlockedByCleared)
      : maxUnlockedByCleared;
    const safeBest = cp
      ? Math.min(save.bestClearedLevel, cp.bestClearedLevel)
      : Math.min(save.bestClearedLevel, save.clearedLevels.length);
    const healed: PersistedSave = {
      ...save,
      unlockedLevel: Math.max(1, safeUnlocked),
      currentLevel: Math.max(1, Math.min(Math.max(1, safeUnlocked), save.currentLevel)),
      bestClearedLevel: Math.max(0, safeBest),
      bestDeathsForRecord: cp ? cp.bestDeathsForRecord : save.bestDeathsForRecord,
    };
    return { save: signSave(healed), tampered: true };
  }

  // Legacy unsigned save or valid signed save: refresh signature & checkpoint safely
  const signed = signSave(save);
  writeVerifiedCheckpoint(signed);
  return { save: signed, tampered: false };
}

/** Validates that a stage clear happened organically (sequential +1 unlock & elapsed >= 0.8s). */
export function canRecordStageWin(
  levelId: number,
  unlockedLevel: number,
  elapsedSec: number
): boolean {
  if (!Number.isInteger(levelId) || levelId < 1 || levelId > 200) return false;
  if (levelId > unlockedLevel) return false;
  if (!Number.isFinite(elapsedSec) || elapsedSec < MIN_STAGE_CLEAR_SEC) return false;
  return true;
}

/** Rate limiter preventing rapid Firestore write spam (min 2.5s interval). */
class PushRateLimiter {
  private lastPushAt = 0;

  public canPushNow(): boolean {
    const now = Date.now();
    if (now - this.lastPushAt < PUSH_RATE_LIMIT_MS) {
      return false;
    }
    this.lastPushAt = now;
    return true;
  }

  public remainingMs(): number {
    return Math.max(0, PUSH_RATE_LIMIT_MS - (Date.now() - this.lastPushAt));
  }
}

export const firebasePushLimiter = new PushRateLimiter();

export const MAX_COIN_BALANCE = 9_999_999;
export const MAX_DIAMOND_BALANCE = 999_999;
export const MAX_SINGLE_COIN_GAIN = 2_000;
export const MAX_SINGLE_DIAMOND_GAIN = 25;

export interface EconomyDeltaResult {
  ok: boolean;
  safeDelta: number;
  nextBalance: number;
  reason?: string;
}

/**
 * Validates every coin or diamond transaction (positive gain or negative spend):
 * - Rejects NaN, Infinity, non-numeric, or absurd single-tick spikes
 * - Never allows balances to drop below 0 or exceed economy bounds
 */
export function validateEconomyDelta(
  kind: 'coins' | 'diamonds',
  currentBalance: number,
  rawDelta: number,
  opts?: { allowLargeSpend?: boolean }
): EconomyDeltaResult {
  const maxBalance = kind === 'coins' ? MAX_COIN_BALANCE : MAX_DIAMOND_BALANCE;
  const maxGain = kind === 'coins' ? MAX_SINGLE_COIN_GAIN : MAX_SINGLE_DIAMOND_GAIN;

  if (!Number.isFinite(currentBalance) || !Number.isFinite(rawDelta)) {
    const safeCur = Number.isFinite(currentBalance)
      ? Math.max(0, Math.min(maxBalance, Math.floor(currentBalance)))
      : 0;
    return { ok: false, safeDelta: 0, nextBalance: safeCur, reason: 'invalid_number' };
  }

  const safeCur = Math.max(0, Math.min(maxBalance, Math.floor(currentBalance)));
  const intDelta = Math.trunc(rawDelta);

  if (intDelta === 0) {
    return { ok: true, safeDelta: 0, nextBalance: safeCur };
  }

  if (intDelta > 0) {
    if (intDelta > maxGain) {
      return { ok: false, safeDelta: 0, nextBalance: safeCur, reason: 'gain_exceeds_cap' };
    }
    const nextBalance = Math.min(maxBalance, safeCur + intDelta);
    return { ok: true, safeDelta: nextBalance - safeCur, nextBalance };
  }

  // Negative spend
  const spend = Math.abs(intDelta);
  if (!opts?.allowLargeSpend && spend > safeCur) {
    return { ok: false, safeDelta: 0, nextBalance: safeCur, reason: 'insufficient_balance' };
  }
  const nextBalance = Math.max(0, safeCur - spend);
  return { ok: true, safeDelta: nextBalance - safeCur, nextBalance };
}

/** Validates coin/diamond integrity right before pushing progress to Firebase Firestore. */
export function validateEconomyForSync(payload: {
  totalCoins?: number;
  diamonds?: number;
  totalStars?: number;
  bestLevel: number;
}): {
  ok: boolean;
  sanitizedCoins: number;
  sanitizedDiamonds: number;
  sanitizedStars: number;
  reason?: string;
} {
  const rawCoins = payload.totalCoins ?? 0;
  const rawDiamonds = payload.diamonds ?? 0;
  const rawStars = payload.totalStars ?? 0;

  if (
    !Number.isFinite(rawCoins) ||
    !Number.isFinite(rawDiamonds) ||
    !Number.isFinite(rawStars) ||
    rawCoins < 0 ||
    rawDiamonds < 0 ||
    rawStars < 0
  ) {
    return {
      ok: false,
      sanitizedCoins: 0,
      sanitizedDiamonds: 0,
      sanitizedStars: 0,
      reason: 'negative_or_nonfinite',
    };
  }

  const sanitizedCoins = Math.max(0, Math.min(MAX_COIN_BALANCE, Math.floor(rawCoins)));
  const sanitizedDiamonds = Math.max(0, Math.min(MAX_DIAMOND_BALANCE, Math.floor(rawDiamonds)));
  const sanitizedStars = Math.max(0, Math.min(600, Math.floor(rawStars)));

  if (rawCoins > MAX_COIN_BALANCE || rawDiamonds > MAX_DIAMOND_BALANCE || rawStars > 600) {
    return {
      ok: false,
      sanitizedCoins,
      sanitizedDiamonds,
      sanitizedStars,
      reason: 'balance_overflow',
    };
  }

  return { ok: true, sanitizedCoins, sanitizedDiamonds, sanitizedStars };
}

/** Detects standalone desktop browsers only (never mobile UAs, narrow screens, or embedded Preview iframes). */
export function isDesktopEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return false;
  // Inside embedded Preview iframes, outerWidth reflects the host browser while innerWidth reflects the iframe
  try {
    if (window.self !== window.top) return false;
  } catch {
    return false;
  }
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const isTouchDevice = (navigator.maxTouchPoints ?? 0) > 1 && coarsePointer;
  if (isTouchDevice) return false;
  return window.innerWidth >= 1024 && window.innerHeight >= 560;
}

/**
 * Installs desktop anti-inspection locks:
 * - Disables context menu (right-click) on desktop
 * - Blocks F12, Ctrl+Shift+I/J/C, Ctrl+U (and Cmd+Option equivalents on macOS)
 * - Detects docked DevTools on standalone desktop browsers only and auto-unlocks when closed
 */
export function startAntiTamperGuard(onDevToolsChange: (locked: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isMobileUa = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
  if (isMobileUa) return () => {};

  const onContextMenu = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    e.preventDefault();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key?.toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    if (
      key === 'F12' ||
      (ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
      (ctrlOrMeta && key === 'U')
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  document.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown, true);

  let lastLocked = false;
  let consecutiveHits = 0;
  const checkDevTools = () => {
    if (!isDesktopEnvironment()) {
      consecutiveHits = 0;
      if (lastLocked) {
        lastLocked = false;
        onDevToolsChange(false);
      }
      return;
    }
    const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
    const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
    // Threshold 240px + 2 consecutive polls prevents false locks during browser resize/toolbar toggles
    const looksOpen = widthDiff > 240 || heightDiff > 240;
    if (looksOpen) {
      consecutiveHits += 1;
      if (consecutiveHits >= 2 && !lastLocked) {
        lastLocked = true;
        onDevToolsChange(true);
      }
    } else {
      consecutiveHits = 0;
      if (lastLocked) {
        lastLocked = false;
        onDevToolsChange(false);
      }
    }
  };

  const timer = window.setInterval(checkDevTools, 700);

  return () => {
    window.clearInterval(timer);
    document.removeEventListener('contextmenu', onContextMenu);
    window.removeEventListener('keydown', onKeyDown, true);
  };
}
