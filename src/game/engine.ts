import {
  canRecordStageWin,
  signSave,
  validateEconomyDelta,
  verifyAndHealSave,
  writeVerifiedCheckpoint,
} from './antiCheat';
import { audio } from './audio';
import {
  drawBiomeSkyBackdrop,
  drawBiomeWeatherParticles,
  getBiomeForStage,
} from './biomes';
import { createGiantEvent, updateGiantEvent } from './giantComedy';
import { getLevelById, LEVELS } from './levels';
import { expandWorldMap25x } from './mapExpander';
import {
  AIR_CONTROL,
  aabbOverlap,
  clamp,
  computeJumpVelocity,
  COYOTE_TIME,
  damp,
  GRAVITY,
  JUMP_BUFFER_TIME,
  MAX_FALL_SPEED,
  MOVE_SPEED,
  resolveVerticalPlatform,
  TRAP_SPEED_SCALE,
} from './physics';
import {
  applyResetAndShuffle,
  createDefaultSave,
  getActualLevelId,
  isBetterRecord,
  LEGACY_SAVE_STORAGE_KEY,
  migrateSave,
  SAVE_STORAGE_KEY,
  sanitizeNickname,
  type PersistedSave,
} from './progression';
import { renderGameWorld } from './renderer';
import { getPet3DDef, isPet3DId, type PetCharacterId } from './pet3dCatalog';
import {
  computeStageStars,
  CYCLE_DURATION_MS,
  DAILY_ALL_QUESTS_CHEST_COINS,
  DAILY_ALL_QUESTS_CHEST_DIAMONDS,
  DAILY_ALL_QUESTS_CHEST_POWERUP,
  DEFAULT_FREE_CHARS,
  DIAMOND_EXCHANGE_AMOUNT,
  DIAMOND_EXCHANGE_COINS,
  GACHA_SPIN_COST,
  GACHA_TEN_COST,
  getActiveDailyQuests,
  getDailyLoginRewardsForCycle,
  getDailyQuestProgress,
  getTodayDateKey,
  isMilestoneStageNumber,
  KILL_EFFECTS,
  MILESTONE_BANNER_TEXT,
  MILESTONE_CLEAR_DIAMONDS,
  pickCycleQuestIds,
  POWER_UPS,
  rollGachaSliceWithPity,
  SHOP_SKINS,
  SKIP_STAGE_COST,
  TRAIL_EFFECTS,
  type DailyQuestId,
  type GachaSlice,
  type KillEffectId,
  type PowerUpId,
  type TrailEffectId,
} from './shopCatalog';
import { pickStageClearRoast, pickTaunt } from './taunts';
import { checkEntityHazardCollisions, getTrapModule } from './trapLibrary';
import type {
  CharacterId,
  GameHudSnapshot,
  GamePhase,
  InputSnapshot,
  Particle,
  Pet3DSyncState,
  Player,
  TrailPoint,
  WorldState,
} from './types';
import { PLAYER_DRAW_SCALE, WORLD_H, WORLD_W } from './types';

const MAX_TRAIL = 10;

const MAX_PARTICLES = 280;

function loadSave(): { save: PersistedSave; tampered: boolean } {
  try {
    const rawV2 = localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Record<string, unknown>;
      const rawHadSig = typeof parsed?.sig === 'string';
      const migrated = migrateSave(parsed, LEVELS.length);
      const checked = verifyAndHealSave(migrated, rawHadSig);
      if (checked.tampered) {
        saveProgress(checked.save);
      }
      return checked;
    }
    const rawLegacy = localStorage.getItem(LEGACY_SAVE_STORAGE_KEY);
    if (rawLegacy) {
      const migrated = signSave(migrateSave(JSON.parse(rawLegacy), LEVELS.length));
      saveProgress(migrated);
      return { save: migrated, tampered: false };
    }
  } catch {
    // ignore storage errors
  }
  const fresh = signSave(createDefaultSave(LEVELS.length));
  return { save: fresh, tampered: false };
}

function saveProgress(data: PersistedSave): void {
  try {
    const signed = signSave(data);
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(signed));
    writeVerifiedCheckpoint(signed);
  } catch {
    // ignore quota errors
  }
}

export class TrollPlatformerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: GameHudSnapshot) => void;
  private onScoreSync?: (save: PersistedSave) => void;
  private onAntiCheatAlert?: (message: string) => void;
  private onPet3DSync?: (state: Pet3DSyncState) => void;
  private pet3DOverlayActive = false;

  private rafId = 0;
  private lastTime = 0;
  private hudThrottleTimer = 0;

  private phase: GamePhase = 'title';
  /** Display stage number (1..200) inside the current shuffled levelOrder */
  private levelId = 1;
  private save: PersistedSave;
  private stageDeaths = 0;
  private elapsedSec = 0;
  private autoRun = true;
  private tauntText = '';
  private lastDeathCause = '';
  private inputBlocked = false;
  private securityLocked = false;

  private state: WorldState;
  private particles: Particle[] = [];
  private particleCursor = 0;
  private trail: TrailPoint[] = [];
  private trailCursor = 0;
  private trailEmitTimer = 0;
  private winCombo = 0;
  private slowMoTimer = 0;
  private pendingStageClear = false;
  private clearRoastText = '';
  private stageClearAutoTimer = 0;
  private checkpointStageReached = 0;
  private lastClearStars: 0 | 1 | 2 | 3 = 0;
  private lastStageCoins = 0;
  private lastStageDiamonds = 0;
  private feverNextStage = false;
  private emeraldSparkTimer = 0;

  private input: InputSnapshot = {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  };
  private keys = new Set<string>();
  private backHoldUntil = 0;
  private resizeObserver: ResizeObserver | null = null;
  private jumpReleaseTimer: number | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: GameHudSnapshot) => void,
    onScoreSync?: (save: PersistedSave) => void,
    onAntiCheatAlert?: (message: string) => void,
    onPet3DSync?: (state: Pet3DSyncState) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.onScoreSync = onScoreSync;
    this.onAntiCheatAlert = onAntiCheatAlert;
    this.onPet3DSync = onPet3DSync;

    const loaded = loadSave();
    this.save = loaded.save;
    if (loaded.tampered) {
      this.onAntiCheatAlert?.(
        'Anti-Cheat phát hiện dữ liệu lưu bất thường và đã khôi phục mốc hợp lệ gần nhất.'
      );
    }
    this.levelId = clamp(this.save.currentLevel || 1, 1, LEVELS.length);
    audio.muted = this.save.muted;

    // Pre-allocate zero-GC particle ring buffer
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 6,
        color: '#fff',
        life: 0,
        maxLife: 1,
        rot: 0,
        vrot: 0,
        gravity: 900,
        shape: 'rect',
      });
    }
    for (let i = 0; i < MAX_TRAIL; i++) {
      this.trail.push({
        active: false,
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        facing: 1,
        alpha: 0,
        color: '#38BDF8',
      });
    }

    this.state = this.createWorld(this.getActualLevel(), true);
    this.handleResize();
    this.bindEvents();
    this.syncBodyState();
    this.emitHud();

    // Check URL autostart param safely
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const stageParam = Number(params.get('stage') || String(this.levelId));
        const safeStage = clamp(isNaN(stageParam) ? this.levelId : stageParam, 1, LEVELS.length);
        if (safeStage > this.save.unlockedLevel) {
          this.save.unlockedLevel = safeStage;
        }
        this.startGame(safeStage);
      }
    } catch {
      // ignore invalid URL search params
    }

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private getActualLevel(displayStage = this.levelId): number {
    return getActualLevelId(this.save.levelOrder, displayStage);
  }

  private createWorld(levelId: number, isTitleMode = false): WorldState {
    const spec = getLevelById(levelId);
    const player: Player = {
      x: spec.spawnX,
      y: spec.spawnY,
      w: 58,
      h: 78,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 2,
      maxJumps: 2,
      scaleX: 1,
      scaleY: 1,
      inflateScale: 1,
      inflating: false,
      inflateTimer: 0,
      walkDist: 0,
      dead: false,
      deathCause: '',
      expression: 'derp',
      airTime: 0,
      blinkTimer: 2,
      wonStage: false,
      fireworkSurvivedTimer: 0,
      fatness: 0,
      slipping: false,
      slipTimer: 0,
      chiliRocket: false,
      chiliTimer: 0,
      fartBlast: false,
      fartTimer: 0,
      dizzyTimer: 0,
      shrunk: false,
      inBubble: false,
      bubbleTimer: 0,
      sleepTimer: 0,
      flushSwirl: 0,
    };

    const world: WorldState = {
      levelId: spec.id,
      time: 0,
      gravityDir: 1,
      cameraFlipDeg: 0,
      targetCameraFlipDeg: 0,
      cameraMirrorX: 1,
      targetCameraMirrorX: 1,
      lagFrozen: false,
      lagTimer: 0,
      lagTriggered: false,
      lagMashCount: 0,
      lagCleared: false,
      shakeTrauma: 0,
      hitstopTimer: 0,
      flashAlpha: 0,
      fakeSkipVisible: false,
      fakeSkipDismissed: false,
      fakeSkipTriggered: false,
      fireworkTrapActive: false,
      fireworkTrapTimer: 0,
      fireworkRockets: [],
      backWallWarning: false,
      platforms: [],
      spikes: [],
      coins: [],
      signs: [],
      skyChunks: [],
      evilClone: null,
      fallingHud: null,
      goal: { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 },
      player,
      spawnX: spec.spawnX,
      spawnY: spec.spawnY,
      worldMinX: 0,
      worldMaxX: WORLD_W,
      cameraX: 0,
      autoRun: this.autoRun,
      palette: spec.palette,
      bannerHint: '',
      bannerTimer: 0,
      statusMessage: '',
      props: [],
      skyHand: null,
      dog: null,
      blackoutActive: false,
      blackoutTriggered: false,
      blackoutTimer: 0,
      blackoutText: '',
      lowBatteryActive: false,
      lowBatteryTriggered: false,
      lowBatteryTimer: 0,
      runawayJumpActive: false,
      runawayJumpTimer: 0,
      runawayJumpX: 50,
      runawayJumpY: 86,
      decoyDoor: null,
      fatMode: false,
      iceMode: false,
      discoMode: false,
      foamSpikes: false,
      reversedRun: false,
      comicPopup: null,
      giantEvent: createGiantEvent(spec.id),
      checkpoint: null,
      streetLamps: [],
      powerUpCrates: [],
      isMilestoneStage: false,
      milestoneBannerTimer: 0,
      shieldActive: this.feverNextStage && !isTitleMode,
      shieldInvulnTimer: 0,
      magnetTimer: 0,
      tripleJumpActive: false,
      feverActive: this.feverNextStage && !isTitleMode,
      stageCoinsEarned: 0,
      activeKillVfx: null,
    };

    spec.setup(world);
    const trap = getTrapModule(spec.trapId);
    trap.onInit?.(world);
    const claimedArr = this.save.collectedDiamondsByStage[this.levelId] ?? [];
    expandWorldMap25x(
      world,
      this.levelId,
      !isTitleMode && this.checkpointStageReached === this.levelId,
      isTitleMode,
      new Set(claimedArr)
    );
    return world;
  }

  private ensureTodayQuests(): boolean {
    const now = Date.now();
    if (!Number.isFinite(this.save.cycleResetAtMs) || this.save.cycleResetAtMs <= 0) {
      this.save.cycleResetAtMs = now + CYCLE_DURATION_MS;
      return false;
    }
    if (now >= this.save.cycleResetAtMs) {
      const elapsedCycles = Math.max(
        1,
        Math.floor((now - this.save.cycleResetAtMs) / CYCLE_DURATION_MS) + 1
      );
      this.save.cycleIndex = Math.min(999999, (this.save.cycleIndex ?? 0) + elapsedCycles);
      this.save.cycleResetAtMs = now + CYCLE_DURATION_MS;
      // Rotate & shuffle 13 fresh quests for the new 15-hour cycle
      this.save.activeQuestIds = pickCycleQuestIds(this.save.cycleIndex);
      this.save.dailyQuests = {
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
      };
      // If a full 7-day login streak was completed, rotate into the next reward set
      if (this.save.dailyLogin.streak >= 7) {
        this.save.loginCycleIndex = (this.save.loginCycleIndex ?? 0) + 1;
        this.save.dailyLogin.streak = 0;
      }
      saveProgress(this.save);
      return true;
    }
    return false;
  }

  /** Called by DailyModal live timer when the 15:00:00 countdown hits 00:00:00. */
  public refreshCycleIfExpired(): void {
    if (this.ensureTodayQuests()) {
      this.emitHud();
    }
  }

  private applyCoinDelta(delta: number, allowLargeSpend = false): number {
    const res = validateEconomyDelta('coins', this.save.coins, delta, { allowLargeSpend });
    this.save.coins = res.nextBalance;
    return res.safeDelta;
  }

  private applyDiamondDelta(delta: number, allowLargeSpend = false): number {
    const res = validateEconomyDelta('diamonds', this.save.diamonds, delta, { allowLargeSpend });
    this.save.diamonds = res.nextBalance;
    return res.safeDelta;
  }

  public setPet3DOverlayActive(active: boolean): void {
    this.pet3DOverlayActive = active;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      if (this.canvas.parentElement) {
        this.resizeObserver.observe(this.canvas.parentElement);
      }
    }
    window.addEventListener('resize', this.handleResize);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    if (this.jumpReleaseTimer !== null) {
      window.clearTimeout(this.jumpReleaseTimer);
      this.jumpReleaseTimer = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    // Giới hạn DPR <= 2 giúp mượt mà trên điện thoại cấu hình yếu
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.input.jumpHeld = false;
    this.input.leftHeld = false;
    this.input.rightHeld = false;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.onBlur();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.inputBlocked) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    audio.unlock();
    const code = e.code;
    const repeat = e.repeat;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'KeyM' && !repeat) {
      this.toggleMute();
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && !repeat) {
      if (this.phase === 'playing') {
        this.pauseGame();
        return;
      } else if (this.phase === 'paused') {
        this.resumeGame();
        return;
      }
    }

    if (code === 'KeyR' && !repeat && (this.phase === 'playing' || this.phase === 'dead' || this.phase === 'paused')) {
      this.restartLevel();
      return;
    }

    if (!repeat && (code === 'Space' || code === 'Enter')) {
      if (this.phase === 'title') {
        this.startGame(this.levelId);
        return;
      }
      if (this.phase === 'dead') {
        this.restartLevel();
        return;
      }
      if (this.phase === 'stageclear') {
        this.nextLevel();
        return;
      }
      if (this.phase === 'victory') {
        this.startGame(1);
        return;
      }
    }

    if (!repeat && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) {
      this.input.jumpJustPressed = true;
    }
    this.keys.add(code);
    this.syncHeldKeys();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    this.syncHeldKeys();
  };

  private syncHeldKeys(): void {
    this.input.jumpHeld = this.keys.has('Space') || this.keys.has('ArrowUp') || this.keys.has('KeyW');
    this.input.leftHeld = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    this.input.rightHeld = this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  // Public interactive controls called by React UI
  public triggerJumpInput(): void {
    audio.unlock();
    if (this.phase === 'playing') {
      this.input.jumpJustPressed = true;
      this.input.jumpHeld = true;
      // Auto release held state slightly later for tap
      if (this.jumpReleaseTimer !== null) {
        window.clearTimeout(this.jumpReleaseTimer);
      }
      this.jumpReleaseTimer = window.setTimeout(() => {
        this.jumpReleaseTimer = null;
        if (!this.keys.has('Space') && !this.keys.has('ArrowUp') && !this.keys.has('KeyW')) {
          this.input.jumpHeld = false;
        }
      }, 120);
    }
  }

  public setTouchLeft(held: boolean): void {
    audio.unlock();
    if (held) this.keys.add('TouchLeft');
    else this.keys.delete('TouchLeft');
    this.input.leftHeld = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.keys.has('TouchLeft');
  }

  public setTouchRight(held: boolean): void {
    audio.unlock();
    if (held) this.keys.add('TouchRight');
    else this.keys.delete('TouchRight');
    this.input.rightHeld = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.keys.has('TouchRight');
  }

  public triggerTurnAroundBurst(): void {
    audio.unlock();
    this.backHoldUntil = this.state.time + 2.2;
    this.state.player.facing = -1;
  }

  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys.clear();
      this.input.jumpHeld = false;
      this.input.leftHeld = false;
      this.input.rightHeld = false;
    }
  }

  public setSecurityLocked(locked: boolean): void {
    this.securityLocked = locked;
    if (locked) {
      this.onBlur();
    }
  }

  public setPlayerName(rawName: string): void {
    const cleaned = sanitizeNickname(rawName);
    if (!cleaned) return;
    this.save.playerName = cleaned;
    saveProgress(this.save);
    this.onScoreSync?.(this.save);
    this.emitHud();
  }

  public selectCharacter(id: CharacterId): void {
    if (!DEFAULT_FREE_CHARS.includes(id) && !this.save.ownedSkins.includes(id)) {
      return;
    }
    audio.unlock();
    this.save.selectedChar = id;
    saveProgress(this.save);
    audio.playJump(id, false);
    this.onScoreSync?.(this.save);
    this.emitHud();
  }

  public buySkin(id: CharacterId): boolean {
    if (isPet3DId(id)) {
      return this.buyPet3D(id);
    }
    const item = SHOP_SKINS.find((s) => s.id === id && s.shopSold);
    if (!item) return false;
    if (this.save.ownedSkins.includes(id)) {
      this.selectCharacter(id);
      return true;
    }
    if (this.save.coins < item.price) return false;
    this.save.coins -= item.price;
    this.save.ownedSkins.push(id);
    this.save.selectedChar = id;
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return true;
  }

  public buyPet3D(id: PetCharacterId): boolean {
    const def = getPet3DDef(id);
    if (!def) return false;
    if (this.save.ownedSkins.includes(id)) {
      this.selectCharacter(id);
      return true;
    }
    if (this.save.diamonds < def.diamondPrice) return false;
    this.save.diamonds -= def.diamondPrice;
    this.save.ownedSkins.push(id);
    this.save.selectedChar = id;
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return true;
  }

  public exchangeCoinsForDiamonds(packs: number): { ok: boolean; gained?: number; reason?: string } {
    const safePacks = Math.max(1, Math.floor(packs));
    const cost = DIAMOND_EXCHANGE_COINS * safePacks;
    if (this.save.coins < cost) {
      const missing = cost - this.save.coins;
      return {
        ok: false,
        reason: `Chưa đủ Xu! Cần thêm ${missing.toLocaleString('vi-VN')} Xu.`,
      };
    }
    const gained = DIAMOND_EXCHANGE_AMOUNT * safePacks;
    const coinRes = validateEconomyDelta('coins', this.save.coins, -cost, { allowLargeSpend: true });
    if (!coinRes.ok) {
      return { ok: false, reason: 'Giao dịch Xu không hợp lệ.' };
    }
    this.save.coins = coinRes.nextBalance;
    this.applyDiamondDelta(gained);
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return { ok: true, gained };
  }

  public buyPowerUp(id: PowerUpId): boolean {
    const item = POWER_UPS.find((p) => p.id === id);
    if (!item || this.save.coins < item.price) return false;
    this.save.coins -= item.price;
    this.save.powerups[id] = (this.save.powerups[id] ?? 0) + 1;
    saveProgress(this.save);
    audio.playCoin();
    this.emitHud();
    return true;
  }

  public activatePowerUp(id: PowerUpId): boolean {
    if (this.phase !== 'playing') return false;
    const owned = this.save.powerups[id] ?? 0;
    if (owned <= 0) return false;
    if (id === 'shield' && this.state.shieldActive) return false;
    if (id === 'triple_jump' && this.state.tripleJumpActive) return false;

    this.save.powerups[id] = owned - 1;
    this.ensureTodayQuests();
    if (id === 'shield') {
      this.state.shieldActive = true;
      this.save.dailyQuests.shieldsUsed = (this.save.dailyQuests.shieldsUsed ?? 0) + 1;
      this.state.comicPopup = {
        text: '🛡️ KHIÊN CHỐNG BẪY!',
        x: this.state.player.x + 28,
        y: this.state.player.y - 44,
        timer: 1.4,
        color: '#38BDF8',
      };
    } else if (id === 'magnet') {
      this.state.magnetTimer = 15;
      this.save.dailyQuests.magnetsUsed = (this.save.dailyQuests.magnetsUsed ?? 0) + 1;
      this.state.comicPopup = {
        text: '🧲 NAM CHÂM 15 GIÂY!',
        x: this.state.player.x + 28,
        y: this.state.player.y - 44,
        timer: 1.4,
        color: '#FB7185',
      };
    } else if (id === 'triple_jump') {
      this.state.tripleJumpActive = true;
      this.save.dailyQuests.tripleJumpsUsed = (this.save.dailyQuests.tripleJumpsUsed ?? 0) + 1;
      this.state.player.maxJumps = 3;
      this.state.player.jumpsLeft = Math.max(this.state.player.jumpsLeft, 3);
      this.state.comicPopup = {
        text: '🪶 NHẢY 3 LẦN!',
        x: this.state.player.x + 28,
        y: this.state.player.y - 44,
        timer: 1.4,
        color: '#FDE047',
      };
    }
    audio.playVictory();
    saveProgress(this.save);
    this.emitHud();
    return true;
  }

  public buyKillEffect(id: KillEffectId): boolean {
    const item = KILL_EFFECTS.find((k) => k.id === id);
    if (!item) return false;
    if (this.save.ownedKillEffects.includes(id)) {
      this.save.equippedKillEffect = id;
      saveProgress(this.save);
      this.emitHud();
      return true;
    }
    if (this.save.coins < item.price) return false;
    this.save.coins -= item.price;
    this.save.ownedKillEffects.push(id);
    this.save.equippedKillEffect = id;
    saveProgress(this.save);
    audio.playVictory();
    this.emitHud();
    return true;
  }

  public equipKillEffect(id: KillEffectId): void {
    if (!this.save.ownedKillEffects.includes(id)) return;
    this.save.equippedKillEffect = id;
    saveProgress(this.save);
    this.emitHud();
  }

  public buyTrail(id: TrailEffectId): boolean {
    const item = TRAIL_EFFECTS.find((t) => t.id === id);
    if (!item) return false;
    if (this.save.ownedTrails.includes(id)) {
      this.save.equippedTrail = id;
      saveProgress(this.save);
      this.emitHud();
      return true;
    }
    if (this.save.coins < item.price) return false;
    this.save.coins -= item.price;
    this.save.ownedTrails.push(id);
    this.save.equippedTrail = id;
    saveProgress(this.save);
    audio.playVictory();
    this.emitHud();
    return true;
  }

  public equipTrail(id: TrailEffectId): void {
    if (!this.save.ownedTrails.includes(id)) return;
    this.save.equippedTrail = id;
    saveProgress(this.save);
    this.emitHud();
  }

  public spinGacha(count: 1 | 10): GachaSlice[] | null {
    const cost = count === 10 ? GACHA_TEN_COST : GACHA_SPIN_COST;
    if (this.save.coins < cost) return null;

    // 1. ALWAYS deduct exact spin cost FIRST and sync immediately so Xu can never mistakenly add up.
    this.applyCoinDelta(-cost, true);
    this.ensureTodayQuests();
    this.emitHud();

    // 2. Roll rewards with persisted Smart Pity / Rate Limiter (~1 in 30 spins avg = ~3.3% diamonds).
    //    Duplicate Kill FX or Skins convert cleanly into Shield or Magnet power-ups!
    const results: GachaSlice[] = [];
    for (let i = 0; i < count; i++) {
      const { slice: rolled, nextDiamondPity } = rollGachaSliceWithPity(
        Math.random,
        this.save.gachaDiamondPity ?? 0
      );
      this.save.gachaDiamondPity = nextDiamondPity;
      this.save.gachaSpins += 1;
      this.save.dailyQuests.gachaSpinsToday = (this.save.dailyQuests.gachaSpinsToday ?? 0) + 1;

      if (rolled.kind === 'coins' && rolled.amount) {
        this.applyCoinDelta(rolled.amount);
        results.push(rolled);
      } else if (rolled.kind === 'diamonds' && rolled.amount) {
        this.applyDiamondDelta(rolled.amount);
        results.push(rolled);
      } else if (rolled.kind === 'powerup' && rolled.powerUp) {
        this.save.powerups[rolled.powerUp] = (this.save.powerups[rolled.powerUp] ?? 0) + 1;
        results.push(rolled);
      } else if (rolled.kind === 'kill_fx' && rolled.killFx) {
        if (!this.save.ownedKillEffects.includes(rolled.killFx)) {
          this.save.ownedKillEffects.push(rolled.killFx);
          results.push(rolled);
        } else {
          const fallbackPu: PowerUpId = Math.random() < 0.5 ? 'shield' : 'magnet';
          this.save.powerups[fallbackPu] = (this.save.powerups[fallbackPu] ?? 0) + 1;
          results.push({
            ...rolled,
            kind: 'powerup',
            powerUp: fallbackPu,
            emoji: fallbackPu === 'shield' ? '🛡️' : '🧲',
            label: fallbackPu === 'shield' ? 'Trùng → +1 Khiên' : 'Trùng → +1 Nam Châm',
            convertedFromDuplicate: true,
            originalLabel: rolled.label,
          });
        }
      } else if (rolled.kind === 'skin' && rolled.skinId) {
        if (!this.save.ownedSkins.includes(rolled.skinId)) {
          this.save.ownedSkins.push(rolled.skinId);
          results.push(rolled);
        } else {
          const fallbackPu: PowerUpId = Math.random() < 0.5 ? 'shield' : 'magnet';
          this.save.powerups[fallbackPu] = (this.save.powerups[fallbackPu] ?? 0) + 1;
          results.push({
            ...rolled,
            kind: 'powerup',
            powerUp: fallbackPu,
            emoji: fallbackPu === 'shield' ? '🛡️' : '🧲',
            label: fallbackPu === 'shield' ? 'Trùng → +1 Khiên' : 'Trùng → +1 Nam Châm',
            convertedFromDuplicate: true,
            originalLabel: rolled.label,
          });
        }
      } else {
        results.push(rolled);
      }
    }
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return results;
  }

  /** Skip current stage immediately for 50,000 Xu (available inside Death/Retry modal). */
  public skipCurrentStage(): { ok: boolean; reason?: string } {
    if (this.save.coins < SKIP_STAGE_COST) {
      const missing = SKIP_STAGE_COST - this.save.coins;
      return {
        ok: false,
        reason: `Chưa đủ Xu! Cần thêm ${missing.toLocaleString('vi-VN')} Xu.`,
      };
    }

    this.save.coins = Math.max(0, this.save.coins - SKIP_STAGE_COST);
    this.checkpointStageReached = 0;

    if (!this.save.clearedLevels.includes(this.levelId)) {
      this.save.clearedLevels.push(this.levelId);
      this.save.clearedLevels.sort((a, b) => a - b);
    }

    const nextStage = Math.min(LEVELS.length, Math.min(this.save.unlockedLevel + 1, this.levelId + 1));
    if (nextStage > this.save.unlockedLevel) {
      this.save.unlockedLevel = nextStage;
    }
    this.save.currentLevel = nextStage;

    const allowedBest = Math.min(this.levelId, this.save.bestClearedLevel + 1);
    if (
      isBetterRecord(
        allowedBest,
        this.save.totalDeaths,
        this.save.bestClearedLevel,
        this.save.bestDeathsForRecord
      )
    ) {
      this.save.bestClearedLevel = allowedBest;
      this.save.bestDeathsForRecord = this.save.totalDeaths;
    }

    saveProgress(this.save);
    this.onScoreSync?.(this.save);
    audio.playVictory();

    if (this.levelId >= LEVELS.length) {
      this.phase = 'victory';
      this.syncBodyState();
      this.emitHud();
    } else {
      this.startGame(this.levelId + 1);
    }
    return { ok: true };
  }

  public claimDailyLogin(): { ok: boolean; rewardLabel?: string } {
    this.ensureTodayQuests();
    const curCycle = this.save.cycleIndex ?? 0;
    const lastCycle = this.save.dailyLogin.lastClaimCycleIndex ?? -1;
    if (lastCycle === curCycle) {
      return { ok: false };
    }
    const rewards = getDailyLoginRewardsForCycle(this.save.loginCycleIndex ?? 0);
    const nextDay = Math.min(7, (this.save.dailyLogin.streak % 7) + 1);
    const reward = rewards[nextDay - 1] ?? rewards[0];
    this.applyCoinDelta(reward.coins);
    if (reward.diamonds && reward.diamonds > 0) {
      this.applyDiamondDelta(reward.diamonds);
    }
    if (reward.powerUp) {
      this.save.powerups[reward.powerUp] = (this.save.powerups[reward.powerUp] ?? 0) + 1;
    }
    if (reward.skinId && !this.save.ownedSkins.includes(reward.skinId)) {
      this.save.ownedSkins.push(reward.skinId);
    }
    this.save.dailyLogin = {
      streak: nextDay,
      lastClaimDate: getTodayDateKey(),
      lastClaimCycleIndex: curCycle,
    };
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return { ok: true, rewardLabel: reward.label };
  }

  public claimDailyQuest(questId: DailyQuestId): boolean {
    this.ensureTodayQuests();
    const activeQuests = getActiveDailyQuests(this.save.activeQuestIds);
    const def = activeQuests.find((q) => q.id === questId);
    if (!def) return false;
    if (this.save.dailyQuests.claimed.includes(questId)) return false;

    const prog = getDailyQuestProgress(this.save.dailyQuests, def.metric);
    if (prog < def.target) return false;

    this.applyCoinDelta(def.rewardCoins);
    if (def.rewardDiamonds && def.rewardDiamonds > 0) {
      this.applyDiamondDelta(def.rewardDiamonds);
    }
    if (def.rewardPowerUp) {
      this.save.powerups[def.rewardPowerUp] = (this.save.powerups[def.rewardPowerUp] ?? 0) + 1;
    }
    this.save.dailyQuests.claimed.push(questId);
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return true;
  }

  public claimDailyQuestChest(): boolean {
    this.ensureTodayQuests();
    if (this.save.dailyQuests.chestClaimed) return false;
    const activeQuests = getActiveDailyQuests(this.save.activeQuestIds);
    const allDone = activeQuests.every(
      (q) =>
        this.save.dailyQuests.claimed.includes(q.id) ||
        getDailyQuestProgress(this.save.dailyQuests, q.metric) >= q.target
    );
    if (!allDone) return false;
    this.save.dailyQuests.chestClaimed = true;
    this.applyDiamondDelta(DAILY_ALL_QUESTS_CHEST_DIAMONDS);
    this.applyCoinDelta(DAILY_ALL_QUESTS_CHEST_COINS);
    this.save.powerups[DAILY_ALL_QUESTS_CHEST_POWERUP] =
      (this.save.powerups[DAILY_ALL_QUESTS_CHEST_POWERUP] ?? 0) + 1;
    saveProgress(this.save);
    audio.playVictory();
    this.onScoreSync?.(this.save);
    this.emitHud();
    return true;
  }

  public startGame(levelId?: number, unlockAudio = true): void {
    if (unlockAudio) audio.unlock();
    const requested = typeof levelId === 'number' ? levelId : this.save.currentLevel || 1;
    const clampedStage = clamp(requested, 1, this.save.unlockedLevel);
    if (clampedStage !== this.levelId) {
      this.checkpointStageReached = 0;
    }
    this.levelId = clampedStage;
    this.save.currentLevel = clampedStage;
    this.ensureTodayQuests();
    saveProgress(this.save);
    this.stageDeaths = 0;
    this.elapsedSec = 0;
    this.backHoldUntil = 0;
    this.clearRoastText = '';
    this.lastClearStars = 0;
    this.lastStageCoins = 0;
    this.lastStageDiamonds = 0;
    this.stageClearAutoTimer = 0;
    this.keys.clear();
    this.input.jumpJustPressed = false;
    this.input.jumpHeld = false;
    this.input.leftHeld = false;
    this.input.rightHeld = false;
    this.phase = 'playing';
    this.state = this.createWorld(this.getActualLevel(this.levelId), false);
    this.clearParticles();
    this.syncBodyState();
    this.emitHud();
  }

  public restartLevel(): void {
    audio.unlock();
    this.backHoldUntil = 0;
    this.clearRoastText = '';
    this.stageClearAutoTimer = 0;
    this.input.jumpJustPressed = false;
    this.phase = 'playing';
    this.state = this.createWorld(this.getActualLevel(this.levelId), false);
    this.clearParticles();
    this.syncBodyState();
    this.emitHud();
  }

  public resetAndShuffleMaps(startImmediately = false): void {
    audio.unlock();
    this.save = applyResetAndShuffle(this.save);
    saveProgress(this.save);
    this.levelId = 1;
    this.checkpointStageReached = 0;
    this.feverNextStage = false;
    this.stageDeaths = 0;
    this.winCombo = 0;
    this.slowMoTimer = 0;
    this.pendingStageClear = false;
    this.clearRoastText = '';
    this.lastClearStars = 0;
    this.lastStageCoins = 0;
    this.lastStageDiamonds = 0;
    this.stageClearAutoTimer = 0;
    this.elapsedSec = 0;
    this.backHoldUntil = 0;
    this.keys.clear();
    this.input.jumpJustPressed = false;
    this.input.jumpHeld = false;
    this.input.leftHeld = false;
    this.input.rightHeld = false;
    const nextPhase = startImmediately ? 'playing' : this.phase === 'title' ? 'title' : 'playing';
    this.phase = nextPhase;
    this.state = this.createWorld(this.getActualLevel(1), nextPhase === 'title');
    this.clearParticles();
    this.syncBodyState();
    this.emitHud();
  }

  public nextLevel(): void {
    if (this.levelId >= LEVELS.length) {
      this.startGame(1);
    } else {
      const next = Math.min(LEVELS.length, this.levelId + 1);
      if (next > this.save.unlockedLevel) {
        this.save.unlockedLevel = next;
        saveProgress(this.save);
      }
      this.startGame(next);
    }
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.syncBodyState();
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.syncBodyState();
    this.emitHud();
  }

  public goTitle(): void {
    this.phase = 'title';
    this.save.currentLevel = this.levelId;
    saveProgress(this.save);
    this.state = this.createWorld(this.getActualLevel(this.levelId), true);
    this.clearParticles();
    this.syncBodyState();
    this.emitHud();
  }

  public toggleMute(): void {
    this.save.muted = !this.save.muted;
    audio.muted = this.save.muted;
    saveProgress(this.save);
    this.emitHud();
  }

  public toggleAutoRun(): void {
    this.autoRun = !this.autoRun;
    this.state.autoRun = this.autoRun;
    this.emitHud();
  }

  public triggerFakeSkipTrap(): void {
    if (this.phase !== 'playing') return;
    this.state.fakeSkipTriggered = true;
    this.state.fakeSkipVisible = false;
    this.killPlayer('fake_skip');
  }

  public dodgeRunawayJumpButton(): void {
    if (!this.state.runawayJumpActive || this.state.runawayJumpTimer <= 0) return;
    audio.playHonk();
    this.state.runawayJumpX = 16 + Math.random() * 68;
    this.state.runawayJumpY = 24 + Math.random() * 54;
    this.emitHud();
  }

  public handleUiTrollAction(action: string, value?: string | number): void {
    if (this.phase !== 'playing') return;
    const m = (this.state.meta = this.state.meta ?? {});
    const ui = m.uiTroll;
    switch (action) {
      case 'ad_fake_close':
        this.killPlayer('fake_ad');
        break;
      case 'ad_real_close':
        if (ui) ui.dismissed = true;
        audio.playSlotTick();
        this.emitHud();
        break;
      case 'fake_win_click':
        this.killPlayer('fake_win');
        break;
      case 'slider_bridge':
        m.sliderBridgeVal = typeof value === 'number' ? clamp(value, 0, 100) : 0;
        if (ui) ui.sliderVal = m.sliderBridgeVal;
        this.emitHud();
        break;
      case 'captcha_pick':
        if (value === 'duck') {
          if (ui) ui.dismissed = true;
          audio.playVictory();
          this.state.comicPopup = { text: 'Đúng rồi! Bạn không phải gà!', x: this.state.player.x + 60, y: 420, timer: 1.4, color: '#4ADE80' };
          this.emitHud();
        } else {
          this.killPlayer('captcha');
        }
        break;
      case 'mom_obey':
        this.killPlayer('mom_call');
        break;
      case 'mom_5min':
        if (ui) ui.dismissed = true;
        audio.playLaugh();
        this.emitHud();
        break;
      case 'fake_mute_click':
        this.killPlayer('fake_mute');
        break;
      case 'fake_restart_click':
        this.killPlayer('fake_restart');
        break;
      case 'password_digit': {
        const d = String(value ?? '');
        const next = ((m.passwordInput ?? '') + d).slice(0, 4);
        m.passwordInput = next;
        if (ui) ui.password = next;
        if (next === '1234') {
          m.flagA = true;
          if (ui) ui.dismissed = true;
          audio.playVictory();
          this.state.comicPopup = { text: 'MỞ KHÓA RỒI!', x: this.state.goal.x, y: this.state.goal.y - 40, timer: 1.5, color: '#4ADE80' };
        } else if (next.length >= 4) {
          m.passwordInput = '';
          if (ui) ui.password = '';
          this.killPlayer('password');
        } else {
          audio.playSlotTick();
        }
        this.emitHud();
        break;
      }
      case 'boss_fix_bug': {
        const boss = m.devBoss;
        if (!boss || boss.defeated) return;
        boss.hp = Math.max(0, boss.hp - 1);
        boss.hurtTimer = 0.45;
        boss.fixBtnX = 18 + Math.random() * 64;
        boss.fixBtnY = 26 + Math.random() * 44;
        this.state.shakeTrauma = 0.75;
        audio.playBonk();
        if (boss.hp <= 0) {
          boss.defeated = true;
          boss.fixBtnActive = false;
          if (ui) ui.dismissed = true;
          this.spawnExplosion(boss.x, boss.y, 180);
          audio.playVictory();
          this.state.comicPopup = { text: 'ĐÃ FIX XONG BUG! VÔ CỬA!', x: 960, y: 380, timer: 2.4, color: '#4ADE80' };
        }
        this.emitHud();
        break;
      }
      default:
        break;
    }
  }

  private syncBodyState(): void {
    if (typeof document === 'undefined') return;
    const mapped =
      this.phase === 'dead' || this.phase === 'stageclear' || this.phase === 'victory'
        ? 'gameover'
        : this.phase;
    document.body.dataset.state = mapped;
  }

  private emitHud(): void {
    this.ensureTodayQuests();
    const actualId = this.getActualLevel(this.levelId);
    const curCycle = this.save.cycleIndex ?? 0;
    const canClaimDaily = (this.save.dailyLogin.lastClaimCycleIndex ?? -1) !== curCycle;
    const activeQuests = getActiveDailyQuests(this.save.activeQuestIds);
    const questReadyCount = activeQuests.filter((q) => {
      if (this.save.dailyQuests.claimed.includes(q.id)) return false;
      const cur = getDailyQuestProgress(this.save.dailyQuests, q.metric);
      return cur >= q.target;
    }).length;
    const allQuestsDone = activeQuests.every(
      (q) =>
        this.save.dailyQuests.claimed.includes(q.id) ||
        getDailyQuestProgress(this.save.dailyQuests, q.metric) >= q.target
    );
    const chestReady = allQuestsDone && !this.save.dailyQuests.chestClaimed ? 1 : 0;
    this.onHudChange({
      phase: this.phase,
      levelId: this.levelId,
      actualLevelId: actualId,
      difficulty: getLevelById(actualId).difficulty ?? 'easy',
      totalLevels: LEVELS.length,
      deaths: this.save.totalDeaths,
      stageDeaths: this.stageDeaths,
      playerName: this.save.playerName,
      unlockedLevel: this.save.unlockedLevel,
      currentLevel: this.save.currentLevel,
      bestClearedLevel: this.save.bestClearedLevel,
      bestDeathsForRecord: this.save.bestDeathsForRecord,
      shuffleCount: this.save.shuffleCount,
      clearedLevels: [...this.save.clearedLevels],
      selectedChar: this.save.selectedChar,
      muted: this.save.muted,
      autoRun: this.autoRun,
      elapsedSec: Math.floor(this.elapsedSec),
      tauntText: this.tauntText,
      deathCause: this.lastDeathCause,
      fakeSkipVisible: this.state.fakeSkipVisible,
      lagFrozen: this.state.lagFrozen,
      showBackHint: actualId === 11,
      fallingHudDetached: Boolean(this.state.fallingHud?.triggered) || actualId === 71,
      fireworkDodgeSec: this.state.fireworkTrapActive ? Math.max(0, this.state.fireworkTrapTimer) : 0,
      runawayJumpActive: this.state.runawayJumpActive,
      runawayJumpTired: this.state.runawayJumpActive && this.state.runawayJumpTimer <= 0,
      runawayJumpX: this.state.runawayJumpX,
      runawayJumpY: this.state.runawayJumpY,
      giantScrambleTimer: this.state.giantEvent?.controlScrambleTimer ?? 0,
      giantScrambleX: this.state.giantEvent?.controlScrambleX ?? 64,
      giantScrambleY: this.state.giantEvent?.controlScrambleY ?? 66,
      winCombo: this.winCombo,
      slowMoActive: this.slowMoTimer > 0,
      clearRoastText: this.clearRoastText,
      uiTroll: this.state.meta?.uiTroll ? { ...this.state.meta.uiTroll } : undefined,
      coins: this.save.coins,
      diamonds: this.save.diamonds,
      stageCoinsEarned: this.lastStageCoins || (this.state.stageCoinsEarned ?? 0),
      lastStageDiamonds: this.lastStageDiamonds,
      ownedSkins: [...this.save.ownedSkins],
      ownedKillEffects: [...this.save.ownedKillEffects],
      ownedTrails: [...this.save.ownedTrails],
      equippedKillEffect: this.save.equippedKillEffect,
      equippedTrail: this.save.equippedTrail,
      powerups: { ...this.save.powerups },
      shieldActive: Boolean(this.state.shieldActive),
      magnetTimer: this.state.magnetTimer ?? 0,
      tripleJumpActive: Boolean(this.state.tripleJumpActive),
      feverActive: Boolean(this.state.feverActive),
      isMilestoneStage: Boolean(this.state.isMilestoneStage),
      milestoneBannerActive: (this.state.milestoneBannerTimer ?? 0) > 0,
      milestoneBannerText: MILESTONE_BANNER_TEXT,
      checkpointReached: Boolean(this.state.checkpoint?.activated),
      lastClearStars: this.lastClearStars,
      stageStars: { ...this.save.stageStars },
      dailyLogin: { ...this.save.dailyLogin },
      dailyQuests: {
        ...this.save.dailyQuests,
        claimed: [...this.save.dailyQuests.claimed],
      },
      activeQuestIds: [...(this.save.activeQuestIds ?? [])],
      cycleResetAtMs: this.save.cycleResetAtMs,
      cycleIndex: this.save.cycleIndex,
      loginCycleIndex: this.save.loginCycleIndex,
      gachaSpins: this.save.gachaSpins,
      gachaDiamondPity: this.save.gachaDiamondPity ?? 0,
      milestoneDiamondsClaimed: [...(this.save.milestoneDiamondsClaimed ?? [])],
      canClaimDailyLogin: canClaimDaily,
      claimableQuestCount: questReadyCount + chestReady,
    });
  }

  private clearParticles(): void {
    for (const p of this.particles) p.active = false;
    for (const t of this.trail) t.active = false;
    this.slowMoTimer = 0;
    this.pendingStageClear = false;
  }

  private spawnParticle(opts: Partial<Particle> & { x: number; y: number }): void {
    const pt = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    pt.active = true;
    pt.x = opts.x;
    pt.y = opts.y;
    pt.vx = opts.vx ?? 0;
    pt.vy = opts.vy ?? 0;
    pt.size = opts.size ?? 8;
    pt.color = opts.color ?? '#FFFFFF';
    pt.maxLife = opts.maxLife ?? 0.6;
    pt.life = pt.maxLife;
    pt.rot = opts.rot ?? Math.random() * Math.PI * 2;
    pt.vrot = opts.vrot ?? (Math.random() - 0.5) * 12;
    pt.gravity = opts.gravity ?? 900;
    pt.shape = opts.shape ?? 'rect';
  }

  private spawnDust(x: number, y: number, count = 6): void {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 28,
        y: y - 4,
        vx: (Math.random() - 0.5) * 210,
        vy: -40 - Math.random() * 140,
        size: 8 + Math.random() * 8,
        color: '#FFFDF7',
        maxLife: 0.35 + Math.random() * 0.2,
        gravity: 280,
        shape: 'circle',
      });
    }
  }

  private spawnExplosion(x: number, y: number, count = 135): void {
    const palette = ['#FF4D6D', '#FFD43B', '#4ADE80', '#38BDF8', '#A855F7', '#FF922B', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 180 + Math.random() * 780;
      const shapes: Particle['shape'][] = ['rect', 'circle', 'tri'];
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 240,
        size: 8 + Math.random() * 14,
        color: palette[i % palette.length],
        maxLife: 0.8 + Math.random() * 0.9,
        gravity: 1350,
        shape: shapes[i % shapes.length],
      });
    }
  }

  private spawnJumpRing(x: number, y: number): void {
    this.spawnParticle({
      x,
      y,
      size: 26,
      color: '#FFFFFF',
      maxLife: 0.28,
      gravity: 0,
      shape: 'ring',
    });
  }

  private killPlayer = (cause: string): void => {
    const p = this.state.player;
    if (p.dead || this.phase !== 'playing') return;

    // Brief post-shield invulnerability protects player right after shield shatter
    if ((this.state.shieldInvulnTimer ?? 0) > 0) {
      if (cause === 'void') {
        p.y = 660;
        p.vy = -880;
      }
      return;
    }

    // Active Trap-Block Shield absorbs 1 fatal trap hit & pushes/bounces safely!
    if (this.state.shieldActive) {
      this.state.shieldActive = false;
      this.state.shieldInvulnTimer = 1.35;
      this.state.shakeTrauma = 0.55;
      this.state.flashAlpha = 0.45;
      if (cause === 'void') {
        p.y = 640;
        p.vy = -960;
      } else {
        p.vy = -520 * this.state.gravityDir;
      }
      this.state.comicPopup = {
        text: '🛡️ KHIÊN ĐÃ CHẶN BẪY!',
        x: p.x + p.w / 2,
        y: p.y - 54,
        timer: 1.5,
        color: '#38BDF8',
      };
      this.spawnExplosion(p.x + p.w / 2, p.y + p.h / 2, 52);
      audio.playVictory();
      this.emitHud();
      return;
    }

    p.dead = true;
    p.deathCause = cause;
    p.expression = 'dead';
    this.lastDeathCause = cause;

    this.save.totalDeaths += 1;
    this.stageDeaths += 1;
    this.ensureTodayQuests();
    this.save.dailyQuests.deathsTaken += 1;
    this.winCombo = 0; // Mất mạng sẽ đặt lại chuỗi Combo qua màn
    this.feverNextStage = false;
    this.state.feverActive = false;
    this.slowMoTimer = 0;
    this.pendingStageClear = false;
    saveProgress(this.save);

    // Custom equipped Kill Effect VFX
    if (this.save.equippedKillEffect !== 'default') {
      this.state.activeKillVfx = {
        kind: this.save.equippedKillEffect,
        x: p.x + p.w / 2,
        y: p.y + p.h / 2,
        timer: 1.5,
        maxTimer: 1.5,
      };
    } else {
      this.state.activeKillVfx = null;
    }

    this.tauntText = pickTaunt(cause);
    this.state.hitstopTimer = 0.05;
    this.state.shakeTrauma = 1.0;
    this.state.flashAlpha = 0.72;
    this.state.fakeSkipVisible = false;

    this.spawnExplosion(p.x + p.w / 2, p.y + p.h / 2, 165);
    audio.playDeath();

    this.phase = 'dead';
    this.syncBodyState();
    this.emitHud();
  };

  private winStage = (): void => {
    if (this.phase !== 'playing' || this.pendingStageClear || this.securityLocked) return;
    // Anti-Cheat: chỉ chấp nhận tăng từng bước +1 khi chạm cửa đích hợp lệ với thời gian >= 0.8s
    if (!canRecordStageWin(this.levelId, this.save.unlockedLevel, this.elapsedSec)) {
      this.onAntiCheatAlert?.(
        'Phát hiện thời gian qua màn bất thường — điểm không được gửi lên Bảng Xếp Hạng.'
      );
      this.restartLevel();
      return;
    }
    this.state.player.wonStage = true;
    this.state.player.expression = 'celebrate';
    this.state.fakeSkipVisible = false;
    this.winCombo += 1;
    this.checkpointStageReached = 0;

    // 3-Star Speed Rating (<10s = 3★, <18s = 2★, else 1★)
    const stars = computeStageStars(this.elapsedSec);
    this.lastClearStars = stars;
    const prevStars = this.save.stageStars[this.levelId] ?? 0;
    if (stars > prevStars) {
      this.save.stageStars[this.levelId] = stars;
    }
    this.lastStageCoins = this.state.stageCoinsEarned ?? 0;

    // Daily quest progress (tracks organic no-skip clears & max combo!)
    this.ensureTodayQuests();
    this.save.dailyQuests.stagesCleared += 1;
    this.save.dailyQuests.noSkipStagesCleared = (this.save.dailyQuests.noSkipStagesCleared ?? 0) + 1;
    this.save.dailyQuests.maxComboReached = Math.max(
      this.save.dailyQuests.maxComboReached ?? 0,
      this.winCombo
    );
    if (stars === 3) {
      this.save.dailyQuests.threeStarClears = (this.save.dailyQuests.threeStarClears ?? 0) + 1;
    }

    // Fever Mode: 3 consecutive clears without dying grants golden aura, 2x coins & 1 free Shield!
    if (this.winCombo >= 3) {
      this.save.dailyQuests.combo3Reached = Math.max(this.save.dailyQuests.combo3Reached ?? 0, 1);
      this.feverNextStage = true;
      this.state.feverActive = true;
    }

    // Preserve any diamonds picked up directly inside this stage, plus fixed milestone bonus once!
    const isFirstClear = !this.save.clearedLevels.includes(this.levelId);
    if (isFirstClear) {
      this.save.clearedLevels.push(this.levelId);
      this.save.clearedLevels.sort((a, b) => a - b);
    }
    if (
      isMilestoneStageNumber(this.levelId) &&
      !this.save.milestoneDiamondsClaimed.includes(this.levelId)
    ) {
      this.save.milestoneDiamondsClaimed.push(this.levelId);
      this.save.milestoneDiamondsClaimed.sort((a, b) => a - b);
      const gained = this.applyDiamondDelta(MILESTONE_CLEAR_DIAMONDS);
      this.lastStageDiamonds += gained;
      this.state.milestoneBannerTimer = 4.2;
      this.state.comicPopup = {
        text: MILESTONE_BANNER_TEXT,
        x: this.state.player.x + this.state.player.w / 2,
        y: this.state.player.y - 72,
        timer: 3.2,
        color: '#22D3EE',
      };
    }

    // Unlock only the next sequential display stage (+1) & save auto-resume cursor
    const nextStage = Math.min(LEVELS.length, Math.min(this.save.unlockedLevel + 1, this.levelId + 1));
    if (nextStage > this.save.unlockedLevel) {
      this.save.unlockedLevel = nextStage;
    }
    this.save.currentLevel = nextStage;

    // Update personal leaderboard best record (only +1 max step above previous record)
    const allowedBest = Math.min(this.levelId, this.save.bestClearedLevel + 1);
    if (
      isBetterRecord(
        allowedBest,
        this.save.totalDeaths,
        this.save.bestClearedLevel,
        this.save.bestDeathsForRecord
      )
    ) {
      this.save.bestClearedLevel = allowedBest;
      this.save.bestDeathsForRecord = this.save.totalDeaths;
    }

    saveProgress(this.save);
    this.onScoreSync?.(this.save);

    // Bung pháo giấy rực rỡ + âm thanh tấu hài ngay khi chạm cửa đích
    this.spawnExplosion(this.state.goal.x + this.state.goal.w / 2, this.state.goal.y + 40, 145);
    this.spawnExplosion(this.state.player.x + this.state.player.w / 2, this.state.player.y + 20, 48);
    audio.playVictory();

    if (this.levelId >= LEVELS.length) {
      // Màn 200 phá đảo: giữ slow-mo và màn vinh danh Huyền Thoại
      this.pendingStageClear = true;
      this.slowMoTimer = 0.3;
      this.emitHud();
      return;
    }

    // Các màn 1–199: chữ cà khịa + đánh giá 1-3★ nổi 1.05s rồi TỰ ĐỘNG chuyển thẳng màn kế tiếp!
    this.clearRoastText = pickStageClearRoast(this.elapsedSec, this.stageDeaths);
    this.pendingStageClear = false;
    this.slowMoTimer = 0.16;
    this.stageClearAutoTimer = 1.05;
    this.phase = 'stageclear';
    this.syncBodyState();
    this.emitHud();
  };

  private finalizeStageClear(): void {
    this.pendingStageClear = false;
    this.slowMoTimer = 0;
    this.phase = 'victory';
    this.syncBodyState();
    this.emitHud();
  }

  private loop = (now: number): void => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    try {
      if (!this.securityLocked) {
        this.tick(dt);
      }
      this.draw();
    } catch {
      // Silently recover frame errors without exposing internal diagnostics to console
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private tick(rawDt: number): void {
    const s = this.state;

    // Slow-motion 0.3s mượt mà ngay khoảnh khắc vừa chạm cửa qua màn
    if (this.pendingStageClear && this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      const slowDt = rawDt * 0.28;
      s.time += slowDt;
      this.updateParticles(slowDt);
      this.updateTrail(slowDt);
      if (this.slowMoTimer <= 0) {
        this.finalizeStageClear();
      }
      return;
    }

    const dt = rawDt;
    s.time += dt;

    // Decay screen flash, shake, lightning & kill VFX even during hitstop/death
    s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.8);
    s.shakeTrauma = Math.max(0, s.shakeTrauma - dt * 2.1);
    if (s.meta?.trafficLight && (s.meta.trafficLight.lightningTimer ?? 0) > 0) {
      s.meta.trafficLight.lightningTimer = Math.max(0, (s.meta.trafficLight.lightningTimer ?? 0) - dt);
    }
    if (s.activeKillVfx && s.activeKillVfx.timer > 0) {
      s.activeKillVfx.timer = Math.max(0, s.activeKillVfx.timer - dt);
    }

    // Smooth camera rotation/mirror transitions
    s.cameraFlipDeg = damp(s.cameraFlipDeg, s.targetCameraFlipDeg, 7.5, dt);
    s.cameraMirrorX = damp(s.cameraMirrorX, s.targetCameraMirrorX, 8.5, dt);

    // Always update particles & motion trail
    this.updateParticles(dt);
    this.updateTrail(dt);

    if (this.phase === 'title') {
      // Gentle playful idling bounce on left starting cliff beside signboard
      s.player.x = 135;
      s.player.y = 820 - s.player.h - Math.abs(Math.sin(s.time * 4.2)) * 26;
      s.player.walkDist += dt * 120;
      s.player.scaleX = 1 + Math.sin(s.time * 8.4) * 0.05;
      s.player.scaleY = 1 - Math.sin(s.time * 8.4) * 0.05;
      return;
    }

    if (this.phase === 'stageclear') {
      // Hiệu ứng chữ cà khịa nổi + pháo giấy đúng 0.8s rồi tự động chuyển màn!
      const pDt = this.slowMoTimer > 0 ? rawDt * 0.35 : rawDt;
      if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      this.stageClearAutoTimer -= rawDt;
      s.time += pDt;
      s.flashAlpha = Math.max(0, s.flashAlpha - rawDt * 2.8);
      s.shakeTrauma = Math.max(0, s.shakeTrauma - rawDt * 2.1);
      s.cameraFlipDeg = damp(s.cameraFlipDeg, 0, 8, rawDt);
      this.updateParticles(pDt);
      this.updateTrail(pDt);
      if (this.stageClearAutoTimer <= 0) {
        this.nextLevel();
      }
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Hitstop freeze
    if (s.hitstopTimer > 0) {
      s.hitstopTimer -= dt;
      return;
    }

    this.elapsedSec += dt;
    if (s.bannerTimer > 0) {
      s.bannerTimer -= dt;
    }
    if (s.comicPopup) {
      s.comicPopup.timer -= dt;
      s.comicPopup.y -= 18 * dt;
      if (s.comicPopup.timer <= 0) s.comicPopup = null;
    }
    if (s.player.dizzyTimer > 0) {
      s.player.dizzyTimer = Math.max(0, s.player.dizzyTimer - dt);
    }
    if ((s.shieldInvulnTimer ?? 0) > 0) {
      s.shieldInvulnTimer = Math.max(0, (s.shieldInvulnTimer ?? 0) - dt);
    }
    if ((s.magnetTimer ?? 0) > 0) {
      s.magnetTimer = Math.max(0, (s.magnetTimer ?? 0) - dt);
    }
    if ((s.milestoneBannerTimer ?? 0) > 0) {
      s.milestoneBannerTimer = Math.max(0, (s.milestoneBannerTimer ?? 0) - dt);
    }

    if (this.inputBlocked) {
      return;
    }

    const spec = getLevelById(this.getActualLevel(this.levelId));
    const trap = getTrapModule(spec.trapId);

    // Cập nhật bẫy ở tốc độ 70% để người chơi kịp phản xạ né
    trap.onUpdate?.(s, dt * TRAP_SPEED_SCALE, this.input);

    // Pause motion during Stage 12 lag, Stage 22 blackout, or Stage 25 low battery
    if (s.lagFrozen || s.lowBatteryActive) {
      this.input.jumpJustPressed = false;
      this.hudThrottleTimer += dt;
      if (this.hudThrottleTimer > 0.12) {
        this.hudThrottleTimer = 0;
        this.emitHud();
      }
      return;
    }

    this.updatePlayer(dt, trap.onLand?.bind(trap), trap.onJump?.bind(trap));

    // Cập nhật Nhóm 2: Người Khổng Lồ Tấu Hài & Bẫy Mùi Hương (cảnh báo bóng đen chuẩn 1.0s)
    if (s.giantEvent) {
      updateGiantEvent(s, dt, {
        killPlayer: this.killPlayer,
        spawnBurst: (x, y, color, count) => {
          for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 120 + Math.random() * 340;
            this.spawnParticle({
              x,
              y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 120,
              size: 8,
              color,
              maxLife: 0.55,
              gravity: 900,
              shape: 'circle',
            });
          }
        },
      });
    }

    // Check hazards & goal
    if (
      !checkEntityHazardCollisions(s, {
        killPlayer: this.killPlayer,
        winStage: this.winStage,
        spawnBurst: (x, y, color, count) => {
          for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 120 + Math.random() * 340;
            this.spawnParticle({
              x,
              y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 120,
              size: 8,
              color,
              maxLife: 0.55,
              gravity: 900,
              shape: 'circle',
            });
          }
        },
        setBanner: (text, dur = 1.8) => {
          s.bannerHint = text;
          s.bannerTimer = dur;
        },
      })
    ) {
      // Check Goal Touch
      const g = s.goal;
      if (aabbOverlap(s.player, { x: g.x, y: g.y - 16, w: g.w, h: g.h + 16 })) {
        if (trap.onGoalTouch) {
          const outcome = trap.onGoalTouch(s);
          if (outcome === 'win') this.winStage();
          else if (outcome === 'die') this.killPlayer(g.isToilet ? 'toilet' : 'monster');
        } else {
          this.winStage();
        }
      }
    }

    // Activate Checkpoint Flag when player passes it
    if (s.checkpoint && !s.checkpoint.activated && s.player.x + s.player.w > s.checkpoint.x) {
      s.checkpoint.activated = true;
      this.checkpointStageReached = this.levelId;
      audio.playVictory();
      this.spawnExplosion(s.checkpoint.x, s.checkpoint.y - 80, 40);
      s.comicPopup = {
        text: '🚩 ĐÃ LƯU CHECKPOINT!',
        x: s.checkpoint.x,
        y: s.checkpoint.y - 160,
        timer: 1.8,
        color: '#4ADE80',
      };
    }

    // Magnet pull & collectible coin / once-only stage diamond pickup (2x coin value during Fever Mode!)
    const pxCenter = s.player.x + s.player.w / 2;
    const pyCenter = s.player.y + s.player.h / 2;
    const magnetOn = (s.magnetTimer ?? 0) > 0;
    let coinsDelta = 0;
    let diamondsPicked = 0;
    for (const coin of s.coins) {
      if (coin.collected) continue;
      const isExtended = coin.id.startsWith('ec_');
      const isStageDiamond = coin.id.startsWith('sd_') && coin.isDiamond;
      if (magnetOn && (isExtended || (isStageDiamond && coin.diamondAlreadyClaimed))) {
        const dx = pxCenter - (coin.x + coin.w / 2);
        const dy = pyCenter - (coin.y + coin.h / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > 8 && dist < 540) {
          const pull = 780 * dt;
          coin.x += (dx / dist) * pull;
          coin.y += (dy / dist) * pull;
        }
      }
      if ((isExtended || isStageDiamond) && aabbOverlap(s.player, coin)) {
        coin.collected = true;
        if (isStageDiamond && typeof coin.stageDiamondIdx === 'number') {
          const stageArr = this.save.collectedDiamondsByStage[this.levelId] ?? [];
          if (!stageArr.includes(coin.stageDiamondIdx)) {
            stageArr.push(coin.stageDiamondIdx);
            stageArr.sort((a, b) => a - b);
            this.save.collectedDiamondsByStage[this.levelId] = stageArr;
            const gainedDia = this.applyDiamondDelta(1);
            diamondsPicked += gainedDia;
            this.lastStageDiamonds += gainedDia;
            s.comicPopup = {
              text: '+1 💎',
              x: coin.x + coin.w / 2,
              y: coin.y - 16,
              timer: 1.25,
              color: '#38BDF8',
            };
            this.spawnExplosion(coin.x + coin.w / 2, coin.y + coin.h / 2, 48);
          } else {
            // Anti-inflation: replaying an already-claimed stage diamond awards regular coins ONLY
            const gain = s.feverActive ? 10 : 5;
            coinsDelta += gain;
            s.comicPopup = {
              text: `+${gain} Xu`,
              x: coin.x + coin.w / 2,
              y: coin.y - 14,
              timer: 0.9,
              color: '#FDE047',
            };
          }
        } else {
          const baseVal = coin.value ?? 1;
          const gain = s.feverActive ? baseVal * 2 : baseVal;
          coinsDelta += gain;
        }
        this.spawnParticle({
          x: coin.x + coin.w / 2,
          y: coin.y + coin.h / 2,
          vy: -140,
          size: isStageDiamond ? 16 : 10,
          color: isStageDiamond ? '#38BDF8' : '#FFE169',
          maxLife: 0.45,
          gravity: 150,
          shape: 'circle',
        });
      }
    }
    if (coinsDelta > 0) {
      this.applyCoinDelta(coinsDelta);
      this.state.stageCoinsEarned = (this.state.stageCoinsEarned ?? 0) + coinsDelta;
      this.ensureTodayQuests();
      this.save.dailyQuests.coinsCollected += coinsDelta;
      audio.playCoin();
    }
    if (diamondsPicked > 0) {
      saveProgress(this.save);
      audio.playVictory();
      this.onScoreSync?.(this.save);
      this.emitHud();
    }

    // In-world random Power-Up Crate pickup (Shield / Magnet / Triple Jump)
    if (s.powerUpCrates && s.powerUpCrates.length > 0) {
      for (const crate of s.powerUpCrates) {
        if (crate.collected) continue;
        if (aabbOverlap(s.player, crate)) {
          crate.collected = true;
          this.ensureTodayQuests();
          let label = '';
          let color = '#38BDF8';
          if (crate.kind === 'shield') {
            if (s.shieldActive) {
              this.save.powerups.shield = (this.save.powerups.shield ?? 0) + 1;
              label = '+1 🛡️ DỰ TRỮ!';
            } else {
              s.shieldActive = true;
              this.save.dailyQuests.shieldsUsed = (this.save.dailyQuests.shieldsUsed ?? 0) + 1;
              label = '🛡️ KHIÊN CHỐNG BẪY!';
            }
            color = '#38BDF8';
          } else if (crate.kind === 'magnet') {
            s.magnetTimer = 15;
            this.save.dailyQuests.magnetsUsed = (this.save.dailyQuests.magnetsUsed ?? 0) + 1;
            label = '🧲 NAM CHÂM 15S!';
            color = '#FB7185';
          } else {
            if (s.tripleJumpActive) {
              this.save.powerups.triple_jump = (this.save.powerups.triple_jump ?? 0) + 1;
              label = '+1 🪶 DỰ TRỮ!';
            } else {
              s.tripleJumpActive = true;
              s.player.maxJumps = 3;
              s.player.jumpsLeft = Math.max(s.player.jumpsLeft, 3);
              this.save.dailyQuests.tripleJumpsUsed = (this.save.dailyQuests.tripleJumpsUsed ?? 0) + 1;
              label = '🪶 NHẢY 3 LẦN!';
            }
            color = '#FDE047';
          }
          s.comicPopup = {
            text: label,
            x: crate.x + crate.w / 2,
            y: crate.y - 24,
            timer: 1.5,
            color,
          };
          this.spawnExplosion(crate.x + crate.w / 2, crate.y + crate.h / 2, 120);
          audio.playVictory();
          saveProgress(this.save);
        }
      }
    }

    // Consume single-frame edge trigger
    this.input.jumpJustPressed = false;

    // Smooth Follow Camera across 2.5x expanded map with directional look-ahead
    const lookAhead = s.player.facing * 220;
    const maxCamX = Math.max(s.worldMinX, s.worldMaxX - WORLD_W);
    const targetCam = clamp(s.player.x + s.player.w / 2 + lookAhead - WORLD_W / 2, s.worldMinX, maxCamX);
    s.cameraX = damp(s.cameraX, targetCam, 6.8, dt);

    // Throttled HUD updates
    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.14) {
      this.hudThrottleTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(
    dt: number,
    onLand?: (state: WorldState, plat: WorldState['platforms'][0]) => void,
    onJump?: (state: WorldState) => void
  ): void {
    const s = this.state;
    const p = s.player;

    // Horizontal velocity: Auto-runner forward unless overridden by Left/Right or turn-around burst
    const forceLeft = this.input.leftHeld || s.time < this.backHoldUntil;
    const forceRight = this.input.rightHeld;

    let moveDir = 0;
    if (s.reversedRun) {
      if (forceLeft) moveDir = 1;
      else if (forceRight) moveDir = -1;
      else if (s.autoRun) moveDir = this.elapsedSec < 0.25 ? 0 : -1;
    } else if (forceLeft) {
      moveDir = -1;
    } else if (forceRight) {
      moveDir = 1;
    } else if (s.autoRun) {
      // Brief 0.25s reaction beat after spawn, and auto-brake to a safe standstill during Red light in the arena!
      const isRedLight = s.meta?.trafficLight?.color === 'red' && s.player.x > 0;
      moveDir =
        this.elapsedSec < 0.25 || isRedLight || (s.fireworkTrapActive && s.fireworkTrapTimer > 0)
          ? 0
          : 1;
    }

    // Allow player to walk slightly easier during firework dodge
    if (s.fireworkTrapActive && s.fireworkTrapTimer > 0 && !forceLeft && !forceRight) {
      moveDir = 0;
    }

    const fatSlow = p.fatness > 0 ? Math.max(0.32, 1 - p.fatness * 0.42) : 1;
    const speedBoost = s.meta?.speedMult ?? 1;
    const targetVx = moveDir * MOVE_SPEED * fatSlow * speedBoost * (p.inflating ? 0.35 : 1);
    const grip = s.iceMode ? 2.4 : p.onGround ? 18 : AIR_CONTROL;
    if (!p.slipping && !p.fartBlast && p.sleepTimer <= 0) {
      p.vx = damp(p.vx, targetVx, grip, dt);
    }

    // Hiệu ứng trượt thật khi sàn nghiêng (tiltDeg ±20°)
    const tiltDeg = s.meta?.tiltDeg ?? 0;
    if (Math.abs(tiltDeg) > 1.5 && !p.wonStage) {
      const tiltRad = (tiltDeg * Math.PI) / 180;
      const slideFactor = p.onGround ? 1 : 0.35;
      p.vx = clamp(p.vx + Math.sin(tiltRad) * 980 * slideFactor * dt, -760, 760);
    }

    if (moveDir !== 0 && !p.slipping) p.facing = moveDir > 0 ? 1 : -1;

    // Coyote time & jump buffer
    if (p.onGround) {
      p.coyoteTimer = COYOTE_TIME;
      p.jumpsLeft = p.maxJumps;
      p.airTime = 0;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      p.airTime += dt;
    }

    if (this.input.jumpJustPressed) {
      p.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    // Execute Jump or Double Jump (shrunk weakens jump, fatness reduces slightly)
    const jumpScale = p.shrunk ? 0.62 : p.fatness > 0 ? Math.max(0.68, 1 - p.fatness * 0.22) : 1;
    if (p.jumpBufferTimer > 0 && p.sleepTimer <= 0 && !p.inBubble) {
      if (p.coyoteTimer > 0) {
        p.vy = computeJumpVelocity(false, s.gravityDir) * jumpScale;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = p.maxJumps - 1;
        p.scaleX = 0.72;
        p.scaleY = 1.32;
        this.spawnDust(p.x + p.w / 2, p.y + p.h, 5);
        audio.playJump(this.save.selectedChar, false);
        onJump?.(s);
      } else if (p.jumpsLeft > 0) {
        p.vy = computeJumpVelocity(true, s.gravityDir) * jumpScale;
        p.jumpBufferTimer = 0;
        p.jumpsLeft -= 1;
        // Gà Lái Siêu Xe tự đổi màu vàng ↔ đỏ luân phiên mỗi cú nhảy đúp!
        p.carColorPhase = ((p.carColorPhase ?? 0) + 1) % 2;
        p.scaleX = 0.76;
        p.scaleY = 1.28;
        this.spawnJumpRing(p.x + p.w / 2, p.y + p.h);
        audio.playJump(this.save.selectedChar, true);
        onJump?.(s);
      }
    }

    // Decrement spring launch grace timer so spring pads keep full arc even when Jump is released
    if (s.meta?.springGraceTimer && s.meta.springGraceTimer > 0) {
      s.meta.springGraceTimer = Math.max(0, s.meta.springGraceTimer - dt);
    }

    // Variable jump height cut when releasing jump early while rising (skipped during spring launches!)
    const inSpringArc = (s.meta?.springGraceTimer ?? 0) > 0;
    if (!this.input.jumpHeld && !inSpringArc) {
      if (s.gravityDir === 1 && p.vy < -280) {
        p.vy *= 0.86;
      } else if (s.gravityDir === -1 && p.vy > 280) {
        p.vy *= 0.86;
      }
    }

    // Integrate gravity & motion (heavy gravity / moon zero-g modifiers)
    const gravMult = s.meta?.heavyGravity ? 2.5 : s.meta?.moonZeroG ? 0.14 : 1;
    p.vy = clamp(p.vy + GRAVITY * gravMult * s.gravityDir * dt, -MAX_FALL_SPEED, MAX_FALL_SPEED);
    p.x += p.vx * dt;
    p.walkDist += Math.abs(p.vx * dt);

    // Clamp world horizontal bounds
    p.x = clamp(p.x, s.worldMinX + 8, s.worldMaxX - p.w - 8);

    const prevY = p.y;
    const nextY = p.y + p.vy * dt;
    const wasOnGround = p.onGround;
    p.onGround = false;

    // Platform vertical collisions
    for (const plat of s.platforms) {
      if (plat.collapsed) continue;
      const overlapX = p.x + p.w - 6 > plat.x && p.x + 6 < plat.x + plat.w;
      if (!overlapX) continue;
      const res = resolveVerticalPlatform(prevY, nextY, p.h, p.vy, plat, s.gravityDir);
      if (res.landed) {
        p.y = res.y;
        p.vy = res.vy;
        p.onGround = true;
        if (!wasOnGround) {
          p.scaleX = 1.32;
          p.scaleY = 0.72;
          this.spawnDust(p.x + p.w / 2, s.gravityDir === 1 ? p.y + p.h : p.y, 7);
          audio.playLand();
        }
        onLand?.(s, plat);
        // Reveal invisible platform permanently when stood on
        if (plat.kind === 'invisible') {
          plat.revealAlpha = 0.92;
        }
        break;
      } else if (res.hitCeiling) {
        p.y = res.y;
        p.vy = res.vy;
      }
    }

    if (!p.onGround) {
      p.y = nextY;
    }

    // Damp squash-stretch back to (1, 1)
    p.scaleX = damp(p.scaleX, 1, 15, dt);
    p.scaleY = damp(p.scaleY, 1, 15, dt);

    // Dynamic expression
    if (!p.inflating) {
      p.expression = p.airTime > 0.22 ? 'scared' : 'derp';
    }

    // Out-of-bounds death (void pit or flying off into space!)
    if (s.gravityDir === 1 && p.y > WORLD_H + 120) {
      this.killPlayer('void');
    } else if (s.gravityDir === -1 && p.y < -220) {
      this.killPlayer('gravity');
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
    }
  }

  private updateTrail(dt: number): void {
    for (const t of this.trail) {
      if (!t.active) continue;
      t.alpha -= dt * 3.8;
      if (t.alpha <= 0) t.active = false;
    }
    if (this.phase !== 'playing' || this.state.player.dead) return;
    const p = this.state.player;
    const equippedTrail = this.save.equippedTrail;
    const isSupercar =
      this.save.selectedChar === 'supercar_chicken' ||
      this.save.selectedChar === 'mythic_space_car' ||
      this.save.selectedChar === 'spaceship_chicken';
    const isEmeraldPoop = this.save.selectedChar === 'emerald_poop';
    if (isEmeraldPoop && (!p.onGround || Math.abs(p.vx) > 35)) {
      this.emeraldSparkTimer -= dt;
      if (this.emeraldSparkTimer <= 0) {
        this.emeraldSparkTimer = !p.onGround ? 0.04 : 0.065;
        this.spawnParticle({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 44,
          y: p.y + p.h - 14 - Math.random() * 54,
          vx: -p.facing * (45 + Math.random() * 65) + (Math.random() - 0.5) * 35,
          vy: -60 - Math.random() * 85,
          size: 7 + Math.random() * 7,
          color: Math.random() < 0.5 ? '#10B981' : Math.random() < 0.5 ? '#22D3EE' : '#A7F3D0',
          maxLife: 0.45 + Math.random() * 0.25,
          gravity: 160,
          shape: 'star',
          vrot: (Math.random() - 0.5) * 9,
        });
      }
    }
    const shouldEmit =
      !p.onGround ||
      Math.abs(p.vx) > 400 ||
      isSupercar ||
      isEmeraldPoop ||
      this.state.feverActive ||
      equippedTrail !== 'default';
    if (!shouldEmit) return;
    this.trailEmitTimer -= dt;
    if (this.trailEmitTimer <= 0) {
      this.trailEmitTimer = isSupercar || isEmeraldPoop || this.state.feverActive ? 0.03 : 0.045;
      const tp = this.trail[this.trailCursor];
      this.trailCursor = (this.trailCursor + 1) % MAX_TRAIL;
      tp.active = true;
      tp.x = p.x + p.w / 2;
      tp.y = p.y + p.h;
      tp.scaleX = p.scaleX;
      tp.scaleY = p.scaleY;
      tp.facing = p.facing;
      tp.alpha = isSupercar || isEmeraldPoop || this.state.feverActive ? 0.65 : 0.48;

      if (this.state.feverActive) {
        tp.color = Math.floor(this.state.time * 18) % 2 === 0 ? '#FEF08A' : '#F97316';
      } else if (isEmeraldPoop) {
        tp.color = Math.floor(this.state.time * 18) % 2 === 0 ? '#10B981' : '#22D3EE';
      } else if (equippedTrail === 'rainbow_neon') {
        const hue = Math.floor((this.state.time * 240) % 360);
        tp.color = `hsl(${hue}, 95%, 60%)`;
      } else if (equippedTrail === 'flame_trail') {
        tp.color = Math.floor(this.state.time * 16) % 2 === 0 ? '#F97316' : '#FDE047';
      } else if (equippedTrail === 'smoke_puff') {
        tp.color = '#E2E8F0';
      } else if (equippedTrail === 'star_dust') {
        tp.color = '#38BDF8';
      } else if (isSupercar) {
        tp.color = (p.carColorPhase ?? 0) % 2 === 1 ? '#38BDF8' : '#FFE169';
      } else {
        tp.color = '#A855F7';
      }
    }
  }

  private draw(): void {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const biome = getBiomeForStage(this.levelId);
    drawBiomeSkyBackdrop(ctx, biome, this.state.time, cw, ch);

    // Tách biệt hoàn toàn tọa độ logic gốc (1920x1080) khỏi tỷ lệ vẽ hiển thị (scaleX === scaleY):
    // - Màn hình dọc: scale = canvas.width / WORLD_W, neo sàn chơi chính nằm gọn ngay phía trên cụm nút ← → NHẢY
    // - Màn hình ngang: giữ trọn khung 1920x1080 căn giữa
    const isPortrait = ch > cw;
    const scale = isPortrait ? cw / WORLD_W : Math.min(cw / WORLD_W, ch / WORLD_H);
    const ox = (cw - WORLD_W * scale) / 2;
    let oy = (ch - WORLD_H * scale) / 2;
    if (isPortrait) {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = rect.width > 0 ? cw / rect.width : Math.min(window.devicePixelRatio || 1, 2);
      const cssH = rect.height > 0 ? rect.height : ch / dpr;
      // Chừa đúng chiều cao cụm nút điều khiển dưới (← → NHẢY + safe-area) để sàn chơi nằm gọn ngay phía trên
      const controlsReserveCss = clamp(cssH * 0.088, 66, 86);
      oy = Math.max(0, ch - controlsReserveCss * dpr - WORLD_H * scale);
    }

    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    const activePet = isPet3DId(this.save.selectedChar);
    const hidePlayerSprite = activePet && this.pet3DOverlayActive && !this.state.player.dead;

    renderGameWorld(
      ctx,
      this.state,
      this.particles,
      this.save.selectedChar,
      this.save.totalDeaths,
      this.phase === 'title',
      this.trail,
      WORLD_W / 2,
      this.levelId,
      hidePlayerSprite
    );

    ctx.restore();

    // Project 3D pet coordinates to CSS viewport pixels matching the exact 2D camera transform
    if (this.onPet3DSync) {
      if (activePet && this.pet3DOverlayActive && !this.state.player.dead) {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = rect.width > 0 ? cw / rect.width : Math.min(window.devicePixelRatio || 1, 2);
        const p = this.state.player;
        const sizeScale = p.inflateScale * (p.shrunk ? 0.56 : 1);
        const fatStretchX = 1 + p.fatness * 0.42;
        const zScale = this.state.meta?.zoomScale ?? 1;
        const totalRotRad = ((this.state.cameraFlipDeg + (this.state.meta?.tiltDeg ?? 0)) * Math.PI) / 180;
        const mirrorX = this.state.cameraMirrorX;

        const worldPx = p.x + p.w / 2;
        const worldPy = p.y + p.h;
        let lx: number;
        let ly: number;
        if (this.state.meta?.zoomFollowPlayer && zScale > 1.05) {
          lx = 0;
          ly = 0;
        } else {
          lx = (worldPx - WORLD_W / 2 - this.state.cameraX) * mirrorX * zScale;
          ly = (worldPy - WORLD_H / 2) * zScale;
        }
        const cosR = Math.cos(totalRotRad);
        const sinR = Math.sin(totalRotRad);
        const rx = lx * cosR - ly * sinR + WORLD_W / 2;
        const ry = lx * sinR + ly * cosR + WORLD_H / 2;

        const screenX = rect.left + (ox + rx * scale) / dpr;
        const screenY = rect.top + (oy + ry * scale) / dpr;
        const pixelSize = 78 * PLAYER_DRAW_SCALE * sizeScale * zScale * (scale / dpr);

        this.onPet3DSync({
          active: true,
          petId: this.save.selectedChar as PetCharacterId,
          screenX,
          screenY,
          pixelSize,
          facing: p.facing * (mirrorX < 0 ? -1 : 1),
          vx: p.vx,
          vy: p.vy,
          onGround: p.onGround,
          airTime: p.airTime,
          scaleX: p.scaleX * fatStretchX,
          scaleY: p.scaleY,
          gravityDir: this.state.gravityDir,
          dead: p.dead,
          time: this.state.time,
          walkDist: p.walkDist,
          flushSwirl: p.flushSwirl,
        });
      } else {
        this.onPet3DSync({
          active: false,
          petId: null,
          screenX: 0,
          screenY: 0,
          pixelSize: 0,
          facing: 1,
          vx: 0,
          vy: 0,
          onGround: true,
          airTime: 0,
          scaleX: 1,
          scaleY: 1,
          gravityDir: 1,
          dead: false,
          time: this.state.time,
          walkDist: 0,
          flushSwirl: 0,
        });
      }
    }

    // Screen-space atmospheric weather particles (rain, snow, fireflies, leaves, birds, volcano embers)
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBiomeWeatherParticles(ctx, biome, this.state.time, cw, ch);
    ctx.restore();
  }
}
