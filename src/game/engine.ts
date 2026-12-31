import { audio } from './audio';
import { createGiantEvent, updateGiantEvent } from './giantComedy';
import { getLevelById, LEVELS } from './levels';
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
import { pickStageClearRoast, pickTaunt } from './taunts';
import { checkEntityHazardCollisions, getTrapModule } from './trapLibrary';
import type {
  CharacterId,
  GameHudSnapshot,
  GamePhase,
  InputSnapshot,
  Particle,
  Player,
  TrailPoint,
  WorldState,
} from './types';
import { WORLD_H, WORLD_W } from './types';

const MAX_TRAIL = 10;

const MAX_PARTICLES = 280;

function loadSave(): PersistedSave {
  try {
    const rawV2 = localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV2) {
      return migrateSave(JSON.parse(rawV2), LEVELS.length);
    }
    const rawLegacy = localStorage.getItem(LEGACY_SAVE_STORAGE_KEY);
    if (rawLegacy) {
      const migrated = migrateSave(JSON.parse(rawLegacy), LEVELS.length);
      saveProgress(migrated);
      return migrated;
    }
  } catch {
    // ignore storage errors
  }
  return createDefaultSave(LEVELS.length);
}

function saveProgress(data: PersistedSave): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export class TrollPlatformerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: GameHudSnapshot) => void;
  private onScoreSync?: (save: PersistedSave) => void;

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
  private portraitCamX = 0;
  private portraitCamInit = false;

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
  private lastLoopErrorAt = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: GameHudSnapshot) => void,
    onScoreSync?: (save: PersistedSave) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.onScoreSync = onScoreSync;

    this.save = loadSave();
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

    this.state = this.createWorld(this.getActualLevel());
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

  private createWorld(levelId: number): WorldState {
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
    };

    spec.setup(world);
    const trap = getTrapModule(spec.trapId);
    trap.onInit?.(world);
    return world;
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

  public setPlayerName(rawName: string): void {
    const cleaned = sanitizeNickname(rawName);
    if (!cleaned) return;
    this.save.playerName = cleaned;
    saveProgress(this.save);
    this.onScoreSync?.(this.save);
    this.emitHud();
  }

  public selectCharacter(id: CharacterId): void {
    audio.unlock();
    this.save.selectedChar = id;
    saveProgress(this.save);
    audio.playJump(id, false);
    this.onScoreSync?.(this.save);
    this.emitHud();
  }

  public startGame(levelId?: number, unlockAudio = true): void {
    if (unlockAudio) audio.unlock();
    const requested = typeof levelId === 'number' ? levelId : this.save.currentLevel || 1;
    const clampedStage = clamp(requested, 1, this.save.unlockedLevel);
    this.levelId = clampedStage;
    this.save.currentLevel = clampedStage;
    saveProgress(this.save);
    this.stageDeaths = 0;
    this.elapsedSec = 0;
    this.backHoldUntil = 0;
    this.clearRoastText = '';
    this.stageClearAutoTimer = 0;
    this.portraitCamInit = false;
    this.keys.clear();
    this.input.jumpJustPressed = false;
    this.input.jumpHeld = false;
    this.input.leftHeld = false;
    this.input.rightHeld = false;
    this.state = this.createWorld(this.getActualLevel(this.levelId));
    this.clearParticles();
    this.phase = 'playing';
    this.syncBodyState();
    this.emitHud();
  }

  public restartLevel(): void {
    audio.unlock();
    this.backHoldUntil = 0;
    this.clearRoastText = '';
    this.stageClearAutoTimer = 0;
    this.portraitCamInit = false;
    this.input.jumpJustPressed = false;
    this.state = this.createWorld(this.getActualLevel(this.levelId));
    this.clearParticles();
    this.phase = 'playing';
    this.syncBodyState();
    this.emitHud();
  }

  public resetAndShuffleMaps(startImmediately = false): void {
    audio.unlock();
    this.save = applyResetAndShuffle(this.save);
    saveProgress(this.save);
    this.levelId = 1;
    this.stageDeaths = 0;
    this.winCombo = 0;
    this.slowMoTimer = 0;
    this.pendingStageClear = false;
    this.clearRoastText = '';
    this.stageClearAutoTimer = 0;
    this.portraitCamInit = false;
    this.elapsedSec = 0;
    this.backHoldUntil = 0;
    this.keys.clear();
    this.input.jumpJustPressed = false;
    this.input.jumpHeld = false;
    this.input.leftHeld = false;
    this.input.rightHeld = false;
    this.state = this.createWorld(this.getActualLevel(1));
    this.clearParticles();
    this.phase = startImmediately ? 'playing' : this.phase === 'title' ? 'title' : 'playing';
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
    this.state = this.createWorld(this.getActualLevel(this.levelId));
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
    const actualId = this.getActualLevel(this.levelId);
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
    p.dead = true;
    p.deathCause = cause;
    p.expression = 'dead';
    this.lastDeathCause = cause;

    this.save.totalDeaths += 1;
    this.stageDeaths += 1;
    this.winCombo = 0; // Mất mạng sẽ đặt lại chuỗi Combo qua màn
    this.slowMoTimer = 0;
    this.pendingStageClear = false;
    saveProgress(this.save);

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
    if (this.phase !== 'playing' || this.pendingStageClear) return;
    this.state.player.wonStage = true;
    this.state.player.expression = 'celebrate';
    this.state.fakeSkipVisible = false;
    this.winCombo += 1;

    if (!this.save.clearedLevels.includes(this.levelId)) {
      this.save.clearedLevels.push(this.levelId);
      this.save.clearedLevels.sort((a, b) => a - b);
    }

    // Unlock the next sequential display stage & save auto-resume cursor
    const nextStage = Math.min(LEVELS.length, this.levelId + 1);
    if (nextStage > this.save.unlockedLevel) {
      this.save.unlockedLevel = nextStage;
    }
    this.save.currentLevel = nextStage;

    // Update personal leaderboard best record (higher stage wins, ties broken by fewer deaths)
    if (
      isBetterRecord(
        this.levelId,
        this.save.totalDeaths,
        this.save.bestClearedLevel,
        this.save.bestDeathsForRecord
      )
    ) {
      this.save.bestClearedLevel = this.levelId;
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

    // Các màn 1–199: chữ cà khịa nổi đúng 0.8s rồi TỰ ĐỘNG chuyển thẳng màn kế tiếp!
    this.clearRoastText = pickStageClearRoast(this.elapsedSec, this.stageDeaths);
    this.pendingStageClear = false;
    this.slowMoTimer = 0.16;
    this.stageClearAutoTimer = 0.8;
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
      this.tick(dt);
      this.draw();
    } catch (err) {
      if (now - this.lastLoopErrorAt > 2000) {
        this.lastLoopErrorAt = now;
        console.warn('Game frame error recovered safely:', err);
      }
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

    // Decay screen flash & shake even during hitstop/death
    s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.8);
    s.shakeTrauma = Math.max(0, s.shakeTrauma - dt * 2.1);

    // Smooth camera rotation/mirror transitions
    s.cameraFlipDeg = damp(s.cameraFlipDeg, s.targetCameraFlipDeg, 7.5, dt);
    s.cameraMirrorX = damp(s.cameraMirrorX, s.targetCameraMirrorX, 8.5, dt);

    // Always update particles & motion trail
    this.updateParticles(dt);
    this.updateTrail(dt);

    if (this.phase === 'title') {
      // Gentle playful idling bounce on left starting cliff beside signboard
      s.player.x = 135;
      s.player.y = 742 - Math.abs(Math.sin(s.time * 4.2)) * 26;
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

    // Consume single-frame edge trigger
    this.input.jumpJustPressed = false;

    // Follow camera smoothly when world extends left (Stage 11 secret door)
    const targetCam =
      s.worldMinX < 0
        ? clamp(s.player.x - WORLD_W * 0.42, s.worldMinX, 0)
        : 0;
    s.cameraX = damp(s.cameraX, targetCam, 7, dt);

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
      // Brief 0.25s reaction beat after spawn, then crisp auto-run forward
      moveDir = this.elapsedSec < 0.25 || (s.fireworkTrapActive && s.fireworkTrapTimer > 0) ? 0 : 1;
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
    const isSupercar = this.save.selectedChar === 'supercar_chicken';
    const shouldEmit = !p.onGround || Math.abs(p.vx) > 420 || isSupercar;
    if (!shouldEmit) return;
    this.trailEmitTimer -= dt;
    if (this.trailEmitTimer <= 0) {
      this.trailEmitTimer = isSupercar ? 0.032 : 0.045;
      const tp = this.trail[this.trailCursor];
      this.trailCursor = (this.trailCursor + 1) % MAX_TRAIL;
      tp.active = true;
      tp.x = p.x + p.w / 2;
      tp.y = p.y + p.h;
      tp.scaleX = p.scaleX;
      tp.scaleY = p.scaleY;
      tp.facing = p.facing;
      tp.alpha = isSupercar ? 0.62 : 0.44;
      tp.color = isSupercar
        ? (p.carColorPhase ?? 0) % 2 === 1
          ? '#38BDF8'
          : '#FFE169'
        : '#A855F7';
    }
  }

  private draw(): void {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const outerGrad = ctx.createLinearGradient(0, 0, 0, ch);
    outerGrad.addColorStop(0, this.state.palette.skyTop);
    outerGrad.addColorStop(0.75, this.state.palette.skyBottom);
    outerGrad.addColorStop(1, this.state.palette.hillNear);
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, cw, ch);

    // Responsive Portrait 4:5 (Zoom đồng đều 1.5x–1.92x, KHÔNG kéo giãn/méo hình/lệch hitbox) & Landscape rộng
    const aspect = cw / Math.max(1, ch);
    const isPortraitPlay = aspect < 0.95 && this.phase !== 'title';
    const isLandscapeWide = aspect > WORLD_W / WORLD_H;

    let scale: number;
    let ox: number;
    let oy: number;
    let viewCenterX = WORLD_W / 2;

    if (isPortraitPlay) {
      // Khung chơi dọc 4:5 chiếm ~75%–80% vùng giữa, nằm gọn giữa HUD trên và nút bấm dưới
      const frameH = Math.min(ch * 0.78, cw * 1.25);
      const frameTop = clamp(ch * 0.08 + (ch * 0.78 - frameH) * 0.45, ch * 0.055, Math.max(0, ch - frameH - ch * 0.095));

      const baseFitW = cw / WORLD_W;
      const fitH = frameH / WORLD_H;
      scale = clamp(fitH, baseFitW * 1.5, baseFitW * 1.92);

      const visW = cw / scale;
      const p = this.state.player;
      const lookAhead = p.facing === 1 ? visW * 0.16 : -visW * 0.12;
      const minX = this.state.worldMinX;
      const maxX = Math.max(minX, this.state.worldMaxX - visW);
      const targetViewX = clamp(p.x + p.w / 2 + lookAhead - visW / 2, minX, maxX);

      if (!this.portraitCamInit || Math.abs(targetViewX - this.portraitCamX) > 640) {
        this.portraitCamX = targetViewX;
        this.portraitCamInit = true;
      } else {
        this.portraitCamX += (targetViewX - this.portraitCamX) * 0.16;
      }

      ox = -(this.portraitCamX - this.state.cameraX) * scale;
      oy = frameTop + frameH / 2 - 560 * scale;
      viewCenterX = this.portraitCamX + visW / 2 - this.state.cameraX;

      // Vẽ khung nền mềm nhẹ tách biệt nhẹ vùng HUD trên/dưới với khung 4:5
      ctx.fillStyle = 'rgba(12, 18, 34, 0.22)';
      ctx.fillRect(0, 0, cw, frameTop);
      ctx.fillRect(0, frameTop + frameH, cw, Math.max(0, ch - (frameTop + frameH)));

      ctx.beginPath();
      ctx.rect(0, frameTop, cw, frameH);
      ctx.clip();

      // Nền trời tràn đầy khung 4:5 để không hở viền khi camera phóng to
      ctx.fillStyle = outerGrad;
      ctx.fillRect(0, frameTop, cw, frameH);
    } else {
      scale = isLandscapeWide ? ch / WORLD_H : Math.min(cw / WORLD_W, ch / WORLD_H);
      ox = (cw - WORLD_W * scale) / 2;
      oy = (ch - WORLD_H * scale) / 2;
      if (!isLandscapeWide) {
        ctx.beginPath();
        ctx.rect(ox, oy, WORLD_W * scale, WORLD_H * scale);
        ctx.clip();
      }
    }

    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    renderGameWorld(
      ctx,
      this.state,
      this.particles,
      this.save.selectedChar,
      this.save.totalDeaths,
      this.phase === 'title',
      this.trail,
      viewCenterX
    );

    ctx.restore();

    // Đường sáng tinh tế viền trên/dưới khung chơi 4:5 trên điện thoại dọc
    if (isPortraitPlay) {
      const frameH = Math.min(ch * 0.78, cw * 1.25);
      const frameTop = clamp(ch * 0.08 + (ch * 0.78 - frameH) * 0.45, ch * 0.055, Math.max(0, ch - frameH - ch * 0.095));
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(0, frameTop, cw, 2);
      ctx.fillRect(0, frameTop + frameH - 2, cw, 2);
      ctx.restore();
    }
  }
}
