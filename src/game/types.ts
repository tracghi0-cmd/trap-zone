import type { PetCharacterId } from './pet3dCatalog';

export const WORLD_W = 1920;
export const WORLD_H = 1080;
/** Draw-only sprite scales (do NOT apply to physics hitboxes) */
export const PLAYER_DRAW_SCALE = 1.95;
export const BOSS_DRAW_SCALE = 0.6;

export type CharacterId =
  | 'blob'
  | 'duck'
  | 'potato'
  | 'uncle'
  | 'poop'
  | 'emerald_poop'
  | 'chicken'
  | 'white_chicken'
  | 'supercar_chicken'
  | 'zombie_cute'
  | 'pumpkin_smug'
  | 'ghost_tongue'
  | 'golden_armor_chicken'
  | 'spaceship_chicken'
  | 'shadow_ninja'
  | 'chibi_demon'
  | 'mythic_gold_chicken'
  | 'mythic_space_car'
  | 'festival_dragon'
  | PetCharacterId;

export interface Pet3DSyncState {
  active: boolean;
  petId: PetCharacterId | null;
  /** Screen CSS pixel center-bottom coordinates relative to game canvas */
  screenX: number;
  screenY: number;
  /** Nominal rendered pixel height matching 78 * PLAYER_DRAW_SCALE * sizeScale * scale */
  pixelSize: number;
  facing: number;
  vx: number;
  vy: number;
  onGround: boolean;
  airTime: number;
  scaleX: number;
  scaleY: number;
  gravityDir: 1 | -1;
  dead: boolean;
  time: number;
  walkDist: number;
  flushSwirl: number;
}

export type GamePhase = 'title' | 'playing' | 'paused' | 'dead' | 'stageclear' | 'victory';

export type LevelDifficulty = 'easy' | 'medium' | 'hard' | 'extreme';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  tagline: string;
  accent: string;
  secondary: string;
  soundType:
    | 'blob'
    | 'duck'
    | 'potato'
    | 'uncle'
    | 'poop'
    | 'chicken'
    | 'white_chicken'
    | 'supercar_chicken'
    | 'zombie_cute'
    | 'pumpkin_smug'
    | 'ghost_tongue';
  rarity?: 'free' | 'vip' | 'mythic' | 'event';
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Platform extends Rect {
  id: string;
  kind?: 'solid' | 'collapse' | 'invisible' | 'moving' | 'ceiling' | 'safe_sign';
  color?: string;
  topColor?: string;
  /** Collapse behavior */
  collapseDelay?: number;
  collapseTimer?: number;
  collapsing?: boolean;
  collapsed?: boolean;
  vy?: number;
  /** Base position for shake/reset */
  baseX: number;
  baseY: number;
  /** Visibility reveal alpha for invisible platforms */
  revealAlpha?: number;
  /** Optional text printed on platform */
  label?: string;
  /** Move bounds */
  moveAmpY?: number;
  moveSpeed?: number;
  phase?: number;
}

export interface Spike extends Rect {
  id: string;
  dir: 'up' | 'down' | 'left' | 'right';
  hidden?: boolean;
  emerging?: boolean;
  emerged?: boolean;
  triggerX?: number;
  triggerRange?: number;
  /** 0 = tucked underground, 1 = fully extended */
  extend: number;
  delay?: number;
  timer?: number;
  baseY: number;
}

export interface Coin extends Rect {
  id: string;
  collected: boolean;
  trollInflate?: boolean;
  isDiamond?: boolean;
  /** Deterministic index (0..6) for once-only collectible stage diamonds */
  stageDiamondIdx?: number;
  /** True if player already claimed this diamond on a prior run */
  diamondAlreadyClaimed?: boolean;
  value?: number;
  bobPhase: number;
}

export interface CheckpointFlag {
  x: number;
  y: number;
  activated: boolean;
  wavePhase: number;
}

export interface StreetLamp {
  x: number;
  y: number;
  kind: 'lamp' | 'torch';
  height?: number;
}

export interface PowerUpCrate extends Rect {
  id: string;
  kind: 'shield' | 'magnet' | 'triple_jump';
  collected: boolean;
  bobPhase: number;
}

export interface ActiveKillEffectVfx {
  kind: 'roast_chicken' | 'troll_fireworks' | 'vip_tombstone' | 'soul_ghost';
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
}

export interface SignBoard {
  x: number;
  y: number;
  text: string;
  subText?: string;
  arrowDir?: 'down' | 'up' | 'left' | 'right';
  color?: string;
}

export interface SkyChunk extends Rect {
  id: string;
  baseY: number;
  vy: number;
  state: 'idle' | 'warning' | 'falling' | 'landed';
  warnTimer: number;
  triggerX: number;
  color: string;
}

export interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  homing: boolean;
  life: number;
  color: string;
}

export interface EvilClone {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  active: boolean;
  triggered: boolean;
  triggerX: number;
  walkDist: number;
  facing: number;
  onGround: boolean;
}

export interface FallingHudTrap {
  active: boolean;
  triggered: boolean;
  triggerX: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  warnTimer: number;
  fallen: boolean;
  rot: number;
}

export interface WorldHazardProp {
  id: string;
  kind:
    | 'puddle'
    | 'banana'
    | 'chili'
    | 'bean'
    | 'pizza'
    | 'pillow'
    | 'potion_shrink'
    | 'bubble'
    | 'spring'
    | 'magnet'
    | 'fan'
    | 'toll'
    | 'glass_wall'
    | 'gift_anvil'
    | 'fake_win_pad'
    | 'laser_dot'
    | 'disco_orb'
    | 'reverse_orb';
  x: number;
  y: number;
  w: number;
  h: number;
  used?: boolean;
  active?: boolean;
  timer?: number;
  vy?: number;
  vx?: number;
  baseY?: number;
  label?: string;
}

export interface SkyHandTrap {
  active: boolean;
  triggered: boolean;
  triggerX: number;
  x: number;
  y: number;
  phase: 'idle' | 'descend' | 'flick' | 'done';
  timer: number;
  kind: 'hand' | 'boot' | 'cat_paw';
}

export interface BarkingDog {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  barkTimer: number;
  triggered: boolean;
  triggerX: number;
  walkDist: number;
}

export interface GoalDoor {
  x: number;
  y: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  /** Stage 3: runs away */
  runsAway?: boolean;
  runCount?: number;
  maxRuns?: number;
  running?: boolean;
  vx?: number;
  legPhase?: number;
  /** Stage 15 & 50: monster jaws */
  isMonster?: boolean;
  monsterOpen?: number;
  monsterActive?: boolean;
  /** Hidden rear door (Stage 11) */
  isSecretBack?: boolean;
  /** Win podium that triggers fireworks (Stage 10) */
  triggersFireworkTrap?: boolean;
  crownYOffset?: number;
  /** Stage 17: turns into flushing toilet */
  morphsToToilet?: boolean;
  isToilet?: boolean;
  toiletFlushTimer?: number;
  /** Stage 23: opens into brick wall */
  isBrickWall?: boolean;
  brickRevealed?: boolean;
  /** Stage 39: bounces up and down */
  bounces?: boolean;
  /** Stage 45: drops from above */
  dropsDown?: boolean;
  dropped?: boolean;
  vy?: number;
}

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  maxJumps: number;
  scaleX: number;
  scaleY: number;
  inflateScale: number;
  inflating: boolean;
  inflateTimer: number;
  walkDist: number;
  dead: boolean;
  deathCause: string;
  expression: 'derp' | 'scared' | 'smug' | 'dead' | 'celebrate';
  airTime: number;
  blinkTimer: number;
  wonStage: boolean;
  fireworkSurvivedTimer: number;
  /** Comedy reaction modifiers */
  fatness: number; // 0..1.6 grows wider and heavier
  slipping: boolean;
  slipTimer: number;
  chiliRocket: boolean;
  chiliTimer: number;
  fartBlast: boolean;
  fartTimer: number;
  dizzyTimer: number;
  shrunk: boolean;
  inBubble: boolean;
  bubbleTimer: number;
  sleepTimer: number;
  flushSwirl: number;
  /** Màu siêu xe cho Gà Lái Siêu Xe (đổi vàng/đỏ mỗi cú nhảy đúp) */
  carColorPhase?: number;
}

export interface TrailPoint {
  active: boolean;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  gravity: number;
  shape: 'rect' | 'circle' | 'tri' | 'star' | 'ring';
}

export interface WorldState {
  levelId: number;
  time: number;
  gravityDir: 1 | -1;
  cameraFlipDeg: number;
  targetCameraFlipDeg: number;
  cameraMirrorX: number;
  targetCameraMirrorX: number;
  lagFrozen: boolean;
  lagTimer: number;
  lagTriggered: boolean;
  lagMashCount: number;
  lagCleared: boolean;
  shakeTrauma: number;
  hitstopTimer: number;
  flashAlpha: number;
  fakeSkipVisible: boolean;
  fakeSkipDismissed: boolean;
  fakeSkipTriggered: boolean;
  fireworkTrapActive: boolean;
  fireworkTrapTimer: number;
  fireworkRockets: FireworkRocket[];
  backWallWarning: boolean;
  platforms: Platform[];
  spikes: Spike[];
  coins: Coin[];
  signs: SignBoard[];
  skyChunks: SkyChunk[];
  evilClone: EvilClone | null;
  fallingHud: FallingHudTrap | null;
  goal: GoalDoor;
  player: Player;
  spawnX: number;
  spawnY: number;
  worldMinX: number;
  worldMaxX: number;
  cameraX: number;
  autoRun: boolean;
  palette: LevelPalette;
  bannerHint: string;
  bannerTimer: number;
  statusMessage: string;
  /** New comedy trap systems (Levels 16-50) */
  props: WorldHazardProp[];
  skyHand: SkyHandTrap | null;
  dog: BarkingDog | null;
  blackoutActive: boolean;
  blackoutTriggered: boolean;
  blackoutTimer: number;
  blackoutText: string;
  lowBatteryActive: boolean;
  lowBatteryTriggered: boolean;
  lowBatteryTimer: number;
  runawayJumpActive: boolean;
  runawayJumpTimer: number;
  runawayJumpX: number;
  runawayJumpY: number;
  decoyDoor: { x: number; y: number; w: number; h: number; revealed: boolean; kind: 'brick' | 'boom' } | null;
  fatMode: boolean;
  iceMode: boolean;
  discoMode: boolean;
  foamSpikes: boolean;
  reversedRun: boolean;
  comicPopup: { text: string; x: number; y: number; timer: number; color: string } | null;
  /** Extended physics/UI/psychology systems (Levels 51-100) */
  meta?: TrollMetaState;
  /** Group 2: Người Khổng Lồ Tấu Hài & Bẫy Mùi Hương */
  giantEvent?: GiantEventState;
  /** 2.5x expanded map features: checkpoint, street lamps, milestone treasure event, active power-ups & VFX */
  checkpoint?: CheckpointFlag | null;
  streetLamps?: StreetLamp[];
  powerUpCrates?: PowerUpCrate[];
  isMilestoneStage?: boolean;
  milestoneBannerTimer?: number;
  shieldActive?: boolean;
  shieldInvulnTimer?: number;
  magnetTimer?: number;
  tripleJumpActive?: boolean;
  feverActive?: boolean;
  stageCoinsEarned?: number;
  activeKillVfx?: ActiveKillEffectVfx | null;
}

export type GiantVariant = 'uncle_beer' | 'baby_diaper' | 'belly_runner' | 'fart_statue';

export type GiantPhysicsTwist =
  | 'floor_tilt'
  | 'moon_gravity'
  | 'heavy_gravity'
  | 'flip_180'
  | 'reverse_controls'
  | 'giant_snatch_bridge'
  | 'giant_blow_door';

export interface GiantDropItem {
  id: string;
  kind: 'poop' | 'mine';
  x: number;
  y: number;
  targetY: number;
  w: number;
  h: number;
  vy: number;
  /** Đếm ngược bóng đen cảnh báo trên đất (bắt đầu từ 1.0 giây) */
  warnTimer: number;
  falling: boolean;
  landed: boolean;
  life: number;
  smokePhase: number;
  hitCooldown: number;
}

export interface GiantShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  hit: boolean;
}

export interface GiantEventState {
  variant: GiantVariant;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  facing: 1 | -1;
  phase: 'idle' | 'telegraph' | 'action' | 'cooldown';
  timer: number;
  cycleInterval: number;
  cycleCount: number;
  dropCount: number;
  drops: GiantDropItem[];
  shockwaves: GiantShockwave[];
  /** Vị trí cảnh báo tâm mục tiêu (1s trước khi thả/ngồi/thổi) */
  warnX: number;
  warnY: number;
  warnActive: boolean;
  warnProgress: number;
  /** Hiệu ứng khói xanh xì hơi đẩy lùi */
  windActive: boolean;
  windTimer: number;
  windDir: -1 | 1;
  /** Độ rặn đỏ mặt 0..1 */
  strainLevel: number;
  /** Độ phồng/rung người */
  squish: number;
  /** Đếm ngược 3.0s choáng & dịch chuyển nút Nhảy chính */
  controlScrambleTimer: number;
  controlScrambleHopTimer: number;
  controlScrambleX: number;
  controlScrambleY: number;
  seed: number;
  /** Nâng cấp bẫy bẻ cong vật lý & tương tác thật (chống lặp màu nền) */
  physicsTwist?: GiantPhysicsTwist;
  twistActive?: boolean;
  twistTimer?: number;
  twistCooldown?: number;
  twistTriggerCount?: number;
  twistDir?: 1 | -1;
  /** Bàn tay khổng lồ rút/nhấc cầu */
  snatchPlatIndex?: number;
  snatchBaseY?: number;
  snatchProgress?: number;
  snatchPhase?: 'idle' | 'warn' | 'lift' | 'hold' | 'return';
  /** Người khổng lồ thổi dịch cửa đích */
  doorBlowCount?: number;
  doorBlowMax?: number;
  doorBlowAnim?: number;
  doorBlowFromX?: number;
  doorBlowFromY?: number;
  doorBlowToX?: number;
  doorBlowToY?: number;
  /** Nhắc chữ góc nghiêng/trọng lực nổi trên canvas */
  twistWarningText?: string;
}

export interface MovingHazard {
  id: string;
  kind:
    | 'boulder'
    | 'missile'
    | 'slipper'
    | 'piano'
    | 'alarm'
    | 'mosquito'
    | 'bee'
    | 'chest'
    | 'ufo'
    | 'blackhole_debris'
    | 'anvil_drop';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  active: boolean;
  triggered?: boolean;
  triggerX?: number;
  rot?: number;
  hp?: number;
  baseY?: number;
  phase?: number;
}

export interface MirageDoor {
  x: number;
  y: number;
  w: number;
  h: number;
  faded: boolean;
}

export interface DevBossState {
  active: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  hurtTimer: number;
  fixBtnX: number;
  fixBtnY: number;
  fixBtnActive: boolean;
  defeated: boolean;
}

export interface TrollMetaState {
  // Physics modifiers
  horizontalGravity?: boolean;
  superhotMode?: boolean;
  trampolineFloor?: boolean;
  heavyGravity?: boolean;
  moonZeroG?: boolean;
  rubberBand?: { triggered: boolean; anchorX: number; timer: number };
  tiltWorld?: boolean;
  tiltDeg?: number;
  portalLoopDone?: boolean;
  conveyorPush?: number;
  ghostPhase?: { timer: number; active: boolean };
  antiJumpZone?: Rect;
  zoomScale?: number;
  targetZoomScale?: number;
  quantumToggle?: boolean;
  quantumPhase?: 0 | 1;
  windForce?: number;
  speedMult?: number;
  lavaFloor?: boolean;
  lavaTouchTimer?: number;
  cementSlowTimer?: number;
  blackHole?: { x: number; y: number; active: boolean; pull: number };
  cameraPanX?: number;
  zoomFollowPlayer?: boolean;
  slotState?: { timer: number; spinning: boolean; result: 'spike' | 'heart' | 'none'; reels: string[] };
  trafficLight?: {
    color: 'green' | 'yellow' | 'red';
    timer: number;
    grace: number;
    duration?: number;
    nearDoorTrollDone?: boolean;
    isNearDoorTroll?: boolean;
    lightningTimer?: number;
    lightningX?: number;
    lightningY?: number;
    violatedInput?: boolean;
    lastBeepSec?: number;
  };
  mirageDoors?: MirageDoor[];
  ninjaSwapped?: boolean;
  tinyDoorGiant?: boolean;
  // Moving hazards list
  hazards?: MovingHazard[];
  // Dev boss (Stage 100)
  devBoss?: DevBossState;
  // Moving HUD wall (Stage 75)
  hudWall?: { x: number; w: number; h: number; active: boolean };
  // UI-breaking fake overlays
  uiTroll?: UiTrollSnapshot;
  // Internal timers / flags
  timerA?: number;
  springGraceTimer?: number;
  flagA?: boolean;
  flagB?: boolean;
  sliderBridgeVal?: number; // 0..100 for Stage 69
  passwordInput?: string; // Stage 79
  creditOffset?: number; // Stage 80
  mirageSignFlipped?: boolean; // Stage 94
}

export type UiTrollKind =
  | 'none'
  | 'fake_ad'
  | 'fake_win'
  | 'bsod'
  | 'slider_bridge'
  | 'captcha'
  | 'mom_call'
  | 'fake_update'
  | 'fake_mute'
  | 'fake_restart_btn'
  | 'fake_wifi'
  | 'password_gate'
  | 'credits'
  | 'dev_boss_bar'
  | 'reverse_hud'
  | 'slot_banner'
  | 'traffic_badge';

export interface UiTrollSnapshot {
  kind: UiTrollKind;
  title?: string;
  subtitle?: string;
  timer?: number;
  progress?: number;
  dismissed?: boolean;
  sliderVal?: number;
  password?: string;
  bossHp?: number;
  bossMaxHp?: number;
  light?: 'green' | 'yellow' | 'red';
  lightTimer?: number;
  reels?: string[];
  fixBtnX?: number;
  fixBtnY?: number;
  fixBtnActive?: boolean;
}

export interface LevelPalette {
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  platFront: string;
  platSide: string;
  platTop: string;
  sunColor: string;
}

export interface LevelSpec {
  id: number;
  title: string;
  shortName: string;
  trapId: string;
  difficulty?: LevelDifficulty;
  spawnX: number;
  spawnY: number;
  palette: LevelPalette;
  setup: (state: WorldState) => void;
}

export interface TrapModule {
  id: string;
  name: string;
  category: 'floor' | 'spike' | 'goal' | 'item' | 'ui' | 'camera' | 'physics' | 'entity' | 'meta';
  /** Called once when level initializes */
  onInit?: (state: WorldState) => void;
  /** Called every simulation tick while playing */
  onUpdate?: (state: WorldState, dt: number, input: InputSnapshot) => void;
  /** Optional hook when player jumps */
  onJump?: (state: WorldState) => void;
  /** Optional hook when player lands on a platform */
  onLand?: (state: WorldState, platform: Platform) => void;
  /** Optional hook when player touches the goal door */
  onGoalTouch?: (state: WorldState) => 'win' | 'die' | 'ignore';
}

export interface InputSnapshot {
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  leftHeld: boolean;
  rightHeld: boolean;
  backClickTriggered: boolean;
}

export interface GameHudSnapshot {
  phase: GamePhase;
  /** Display stage number (1..200) shown to the player */
  levelId: number;
  /** Underlying real level ID mapped through the shuffled levelOrder */
  actualLevelId?: number;
  difficulty: LevelDifficulty;
  totalLevels: number;
  deaths: number;
  stageDeaths: number;
  playerName: string;
  unlockedLevel: number;
  currentLevel: number;
  bestClearedLevel: number;
  bestDeathsForRecord: number;
  shuffleCount: number;
  clearedLevels: number[];
  selectedChar: CharacterId;
  muted: boolean;
  autoRun: boolean;
  elapsedSec: number;
  tauntText: string;
  deathCause: string;
  fakeSkipVisible: boolean;
  lagFrozen: boolean;
  showBackHint: boolean;
  fallingHudDetached: boolean;
  fireworkDodgeSec: number;
  runawayJumpActive: boolean;
  runawayJumpTired: boolean;
  runawayJumpX: number;
  runawayJumpY: number;
  giantScrambleTimer?: number;
  giantScrambleX?: number;
  giantScrambleY?: number;
  winCombo?: number;
  slowMoActive?: boolean;
  clearRoastText?: string;
  uiTroll?: UiTrollSnapshot;
  /** Economy, stars, inventory, quests, Fever Mode & cosmetics */
  coins?: number;
  diamonds?: number;
  stageCoinsEarned?: number;
  totalStars?: number;
  stageStars?: Record<number, number>;
  lastClearStars?: 0 | 1 | 2 | 3;
  lastStageCoins?: number;
  lastStageDiamonds?: number;
  ownedSkins?: CharacterId[];
  ownedKillEffects?: string[];
  ownedTrails?: string[];
  equippedKillEffect?: string;
  equippedTrail?: string;
  powerups?: { shield: number; magnet: number; triple_jump: number };
  shieldActive?: boolean;
  magnetSec?: number;
  magnetTimer?: number;
  tripleJumpActive?: boolean;
  feverActive?: boolean;
  isMilestoneStage?: boolean;
  milestoneBannerSec?: number;
  milestoneBannerActive?: boolean;
  dailyLogin?: { streak: number; lastClaimDate: string; lastClaimCycleIndex?: number };
  dailyLoginStreak?: number;
  dailyLoginClaimedToday?: boolean;
  canClaimDailyLogin?: boolean;
  claimableQuestCount?: number;
  dailyQuests?: {
    date: string;
    coinsCollected: number;
    stagesCleared: number;
    noSkipStagesCleared?: number;
    deathsTaken: number;
    shieldsUsed?: number;
    magnetsUsed?: number;
    tripleJumpsUsed?: number;
    gachaSpinsToday?: number;
    combo3Reached?: number;
    maxComboReached?: number;
    threeStarClears?: number;
    chestClaimed?: boolean;
    claimed: string[];
  };
  activeQuestIds?: string[];
  cycleResetAtMs?: number;
  cycleIndex?: number;
  loginCycleIndex?: number;
  gachaSpins?: number;
  gachaDiamondPity?: number;
  milestoneDiamondsClaimed?: number[];
  milestoneBannerText?: string;
  checkpointReached?: boolean;
}
