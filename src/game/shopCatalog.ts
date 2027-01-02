import { PET_3D_IDS } from './pet3dCatalog';
import type { CharacterId } from './types';

export type PowerUpId = 'shield' | 'magnet' | 'triple_jump';
export type KillEffectId =
  | 'default'
  | 'roast_chicken'
  | 'troll_fireworks'
  | 'vip_tombstone'
  | 'soul_ghost';
export type TrailEffectId = 'default' | 'smoke_puff' | 'flame_trail' | 'rainbow_neon' | 'star_dust';
export type PlayerTitleId = 'rookie' | 'trap_king' | 'speedster' | 'rich' | 'god';

export interface ShopSkinItem {
  id: CharacterId;
  name: string;
  desc: string;
  price: number;
  rarity: 'vip' | 'mythic' | 'event';
  auraColor: string;
  shopSold: boolean;
}

export interface PowerUpItem {
  id: PowerUpId;
  name: string;
  emoji: string;
  desc: string;
  price: number;
  accent: string;
}

export interface KillEffectItem {
  id: KillEffectId;
  name: string;
  emoji: string;
  desc: string;
  price: number;
  accent: string;
}

export interface TrailEffectItem {
  id: TrailEffectId;
  name: string;
  emoji: string;
  desc: string;
  price: number;
  color: string;
}

export const DEFAULT_FREE_CHARS: CharacterId[] = [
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

export const ALL_CHARACTER_IDS: CharacterId[] = [
  ...DEFAULT_FREE_CHARS,
  'emerald_poop',
  'golden_armor_chicken',
  'spaceship_chicken',
  'shadow_ninja',
  'chibi_demon',
  'mythic_gold_chicken',
  'mythic_space_car',
  'festival_dragon',
  ...PET_3D_IDS,
];

export const SHOP_SKINS: ShopSkinItem[] = [
  {
    id: 'emerald_poop',
    name: 'Cứt Premium',
    desc: 'Phiên bản xanh ngọc bích phát sáng, đội vương miện và rải hạt pha lê!',
    price: 350,
    rarity: 'vip',
    auraColor: '#10B981',
    shopSold: true,
  },
  {
    id: 'golden_armor_chicken',
    name: 'Gà Hoàng Kim Giáp Vàng',
    desc: 'Giáp vàng chói lọi kèm hào quang vương giả.',
    price: 600,
    rarity: 'vip',
    auraColor: '#FACC15',
    shopSold: true,
  },
  {
    id: 'spaceship_chicken',
    name: 'Gà Phi Thuyền Vũ Trụ',
    desc: 'Lướt đĩa bay neon xanh ngọc xuyên mọi bẫy.',
    price: 750,
    rarity: 'vip',
    auraColor: '#38BDF8',
    shopSold: true,
  },
  {
    id: 'shadow_ninja',
    name: 'Ninja Bóng Đêm',
    desc: 'Khăn choàng đỏ rực, lao nhanh như bóng ma.',
    price: 500,
    rarity: 'vip',
    auraColor: '#EF4444',
    shopSold: true,
  },
  {
    id: 'chibi_demon',
    name: 'Quỷ Vương Chibi',
    desc: 'Sừng vàng ma mị, hào quang lửa tím ngầu đét.',
    price: 650,
    rarity: 'vip',
    auraColor: '#A855F7',
    shopSold: true,
  },
  {
    id: 'mythic_gold_chicken',
    name: 'Gà Vàng Hoàng Kim',
    desc: 'Skin Thần Thoại độc quyền từ Vòng Quay Nhân Phẩm!',
    price: 0,
    rarity: 'mythic',
    auraColor: '#FDE047',
    shopSold: false,
  },
  {
    id: 'mythic_space_car',
    name: 'Siêu Xe Vũ Trụ',
    desc: 'Skin Thần Thoại độc quyền từ Vòng Quay Nhân Phẩm!',
    price: 0,
    rarity: 'mythic',
    auraColor: '#EC4899',
    shopSold: false,
  },
  {
    id: 'festival_dragon',
    name: 'Rồng Lửa Lễ Hội',
    desc: 'Quà điểm danh Ngày 7 — không bán trong Shop!',
    price: 0,
    rarity: 'event',
    auraColor: '#FB923C',
    shopSold: false,
  },
];

export const POWER_UPS: PowerUpItem[] = [
  {
    id: 'shield',
    name: 'Khiên Chống Bẫy',
    emoji: '🛡️',
    desc: 'Chặn đứng 1 lần chạm bẫy chết người & phá tan bẫy đó.',
    price: 100,
    accent: '#38BDF8',
  },
  {
    id: 'magnet',
    name: 'Nam Châm Hút Xu',
    emoji: '🧲',
    desc: 'Tự động hút toàn bộ Xu & Kim cương quanh người trong 15s.',
    price: 80,
    accent: '#EF4444',
  },
  {
    id: 'triple_jump',
    name: 'Đôi Cánh Nhảy Ba',
    emoji: '🪶',
    desc: 'Cho phép nhảy 3 lần liên tiếp trên không (Triple Jump) cả màn.',
    price: 120,
    accent: '#FACC15',
  },
];

export const KILL_EFFECTS: KillEffectItem[] = [
  {
    id: 'default',
    name: 'Nổ Đồ Chơi Gốc',
    emoji: '💥',
    desc: 'Hiệu ứng pháo giấy hoạt hình mặc định.',
    price: 0,
    accent: '#94A3B8',
  },
  {
    id: 'roast_chicken',
    name: 'Đùi Gà Quay',
    emoji: '🍗',
    desc: 'Bay màu liền nổ tung thành cơn mưa đùi gà quay thơm phức!',
    price: 220,
    accent: '#F97316',
  },
  {
    id: 'troll_fireworks',
    name: 'Pháo Hoa Bựa',
    emoji: '🎆',
    desc: 'Chết mà vẫn rực rỡ với pháo hoa LED 7 màu tung trời!',
    price: 260,
    accent: '#EC4899',
  },
  {
    id: 'vip_tombstone',
    name: 'Bia Mộ VIP',
    emoji: '🪦',
    desc: 'Dựng bia đá dát vàng ghi dấu pha bay màu huyền thoại.',
    price: 300,
    accent: '#FACC15',
  },
  {
    id: 'soul_ghost',
    name: 'Hồn Ma Bay Trời',
    emoji: '👻',
    desc: 'Thả hồn ma cute cười đểu bay lơ lửng lên tận mây xanh.',
    price: 280,
    accent: '#38BDF8',
  },
];

export const TRAIL_EFFECTS: TrailEffectItem[] = [
  {
    id: 'default',
    name: 'Ánh Tím Cơ Bản',
    emoji: '✨',
    desc: 'Vệt sáng gọn nhẹ mặc định.',
    price: 0,
    color: '#A855F7',
  },
  {
    id: 'smoke_puff',
    name: 'Khói Bụi Tốc Độ',
    emoji: '💨',
    desc: 'Chạy tới đâu nhả khói trắng mũm mĩm tới đó.',
    price: 150,
    color: '#E2E8F0',
  },
  {
    id: 'flame_trail',
    name: 'Vệt Lửa Rực Cháy',
    emoji: '🔥',
    desc: 'Đốt cháy đường chạy bằng vệt lửa vàng cam cực ngầu.',
    price: 240,
    color: '#F97316',
  },
  {
    id: 'rainbow_neon',
    name: 'Cầu Vồng LED 7 Màu',
    emoji: '🌈',
    desc: 'Phát sáng đổi màu liên tục chuẩn chất TRAP ZONE.',
    price: 320,
    color: '#EC4899',
  },
  {
    id: 'star_dust',
    name: 'Bụi Sao Vũ Trụ',
    emoji: '⭐',
    desc: 'Rải ánh sao lấp lánh xanh ngọc phía sau bước chân.',
    price: 290,
    color: '#38BDF8',
  },
];

export interface GachaSlice {
  id: string;
  label: string;
  emoji: string;
  color: string;
  weight: number;
  kind: 'coins' | 'diamonds' | 'powerup' | 'kill_fx' | 'skin';
  amount?: number;
  powerUp?: PowerUpId;
  killFx?: KillEffectId;
  skinId?: CharacterId;
  rarity: 'common' | 'rare' | 'epic' | 'mythic';
  /** Set at roll time when a duplicate Skin/Kill FX converts into Shield or Magnet */
  convertedFromDuplicate?: boolean;
  originalLabel?: string;
}

export const GACHA_SPIN_COST = 50;
export const GACHA_TEN_COST = 450;
export const SKIP_STAGE_COST = 50000;
export const STARTING_DIAMONDS = 100;
export const DIAMOND_EXCHANGE_COINS = 20000;
export const DIAMOND_EXCHANGE_AMOUNT = 3;

export const DAILY_ALL_QUESTS_CHEST_DIAMONDS = 10;
export const DAILY_ALL_QUESTS_CHEST_COINS = 500;
export const DAILY_ALL_QUESTS_CHEST_POWERUP: PowerUpId = 'shield';
export const DAILY_ACTIVE_QUEST_COUNT = 13;

export const MILESTONE_STAGES: readonly number[] = [10, 20, 50, 80, 100, 150];
export const MILESTONE_CLEAR_DIAMONDS = 10;
export const MILESTONE_BANNER_TEXT = '💎 MỐC VÀNG CHINH PHỤC: +10 KIM CƯƠNG!';

export function isMilestoneStageNumber(stage: number): boolean {
  return MILESTONE_STAGES.includes(Math.floor(stage));
}

export const CYCLE_DURATION_MS = 15 * 60 * 60 * 1000; // 15 tiếng
export const GACHA_PITY_TARGET_AVG = 30;
export const GACHA_PITY_HARD_CAP = 36;

export function formatCountdownMs(ms: number): string {
  const safeSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safeSec / 3600);
  const m = Math.floor((safeSec % 3600) / 60);
  const s = safeSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GACHA_SLICES: GachaSlice[] = [
  { id: 'c30', label: '30 Xu', emoji: '🪙', color: '#475569', weight: 20, kind: 'coins', amount: 30, rarity: 'common' },
  { id: 'magnet', label: 'Nam Châm', emoji: '🧲', color: '#EF4444', weight: 19, kind: 'powerup', powerUp: 'magnet', rarity: 'common' },
  { id: 'd5a', label: '5 Kim Cương', emoji: '💎', color: '#0284C7', weight: 2, kind: 'diamonds', amount: 5, rarity: 'rare' },
  { id: 'shield', label: 'Khiên Bẫy', emoji: '🛡️', color: '#0EA5E9', weight: 18, kind: 'powerup', powerUp: 'shield', rarity: 'rare' },
  { id: 'wings', label: 'Cánh Nhảy Ba', emoji: '🪶', color: '#10B981', weight: 16, kind: 'powerup', powerUp: 'triple_jump', rarity: 'rare' },
  { id: 'c100', label: '100 Xu', emoji: '💰', color: '#F59E0B', weight: 13, kind: 'coins', amount: 100, rarity: 'rare' },
  { id: 'fx_roast', label: 'Đùi Gà Quay', emoji: '🍗', color: '#EA580C', weight: 6, kind: 'kill_fx', killFx: 'roast_chicken', rarity: 'epic' },
  { id: 'd5b', label: '5 Kim Cương', emoji: '💠', color: '#6366F1', weight: 1, kind: 'diamonds', amount: 5, rarity: 'epic' },
  { id: 'mythic', label: 'Skin Thần Thoại', emoji: '👑', color: '#EC4899', weight: 5, kind: 'skin', skinId: 'mythic_gold_chicken', rarity: 'mythic' },
];

function computeDiamondDropChance(pityCount: number): number {
  const p = Math.max(0, Math.floor(pityCount));
  // Anti-inflation cooldown prevents back-to-back diamond bursts
  if (p < 18) return 0.004;
  // Balanced base rate in main window so average lands right at 1 in 30 spins (~3.33%)
  if (p < 32) return 0.032;
  if (p < GACHA_PITY_HARD_CAP) {
    const t = (p - 32) / Math.max(1, GACHA_PITY_HARD_CAP - 32);
    return 0.12 + t * 0.35;
  }
  // Soft guarantee prevents extreme drought
  return 1.0;
}

export function rollGachaSliceWithPity(
  rng: () => number = Math.random,
  diamondPity = 0
): { slice: GachaSlice; nextDiamondPity: number } {
  const safePity = Math.max(0, Math.floor(diamondPity));
  const diamondSlices = GACHA_SLICES.filter((s) => s.kind === 'diamonds');
  const nonDiamondSlices = GACHA_SLICES.filter((s) => s.kind !== 'diamonds');

  const hitDiamond = rng() < computeDiamondDropChance(safePity);
  if (hitDiamond && diamondSlices.length > 0) {
    const chosen = rng() < 0.7 ? diamondSlices[0] : (diamondSlices[1] ?? diamondSlices[0]);
    return { slice: chosen, nextDiamondPity: 0 };
  }

  const total = nonDiamondSlices.reduce((sum, s) => sum + s.weight, 0);
  let pick = rng() * total;
  let chosen = nonDiamondSlices[0];
  for (const sl of nonDiamondSlices) {
    pick -= sl.weight;
    if (pick <= 0) {
      chosen = sl;
      break;
    }
  }
  if (chosen.id === 'mythic') {
    const skinId: CharacterId = rng() < 0.5 ? 'mythic_gold_chicken' : 'mythic_space_car';
    return {
      slice: {
        ...chosen,
        skinId,
        label: skinId === 'mythic_gold_chicken' ? 'Gà Vàng Hoàng Kim' : 'Siêu Xe Vũ Trụ',
      },
      nextDiamondPity: safePity + 1,
    };
  }
  return { slice: chosen, nextDiamondPity: safePity + 1 };
}

export function rollGachaSlice(rng: () => number = Math.random): GachaSlice {
  return rollGachaSliceWithPity(rng, 22).slice;
}

export interface DailyRewardDay {
  day: number;
  label: string;
  emoji: string;
  coins: number;
  diamonds?: number;
  powerUp?: PowerUpId;
  skinId?: CharacterId;
}

export const DAILY_LOGIN_REWARDS: DailyRewardDay[] = [
  { day: 1, label: '50 Xu', emoji: '🪙', coins: 50 },
  { day: 2, label: '80 Xu', emoji: '🪙', coins: 80 },
  { day: 3, label: '120 Xu + 🧲', emoji: '🧲', coins: 120, powerUp: 'magnet' },
  { day: 4, label: '160 Xu', emoji: '💰', coins: 160 },
  { day: 5, label: '220 Xu + 🛡️', emoji: '🛡️', coins: 220, powerUp: 'shield' },
  { day: 6, label: '300 Xu + 🪶', emoji: '🪶', coins: 300, powerUp: 'triple_jump' },
  { day: 7, label: 'Rồng Lửa + 500 Xu', emoji: '🐉', coins: 500, skinId: 'festival_dragon' },
];

export const DAILY_LOGIN_REWARD_SETS: DailyRewardDay[][] = [
  DAILY_LOGIN_REWARDS,
  [
    { day: 1, label: '60 Xu', emoji: '🪙', coins: 60 },
    { day: 2, label: '100 Xu + 🧲', emoji: '🧲', coins: 100, powerUp: 'magnet' },
    { day: 3, label: '140 Xu', emoji: '💰', coins: 140 },
    { day: 4, label: '180 Xu + 🛡️', emoji: '🛡️', coins: 180, powerUp: 'shield' },
    { day: 5, label: '250 Xu', emoji: '🪙', coins: 250 },
    { day: 6, label: '320 Xu + 🪶', emoji: '🪶', coins: 320, powerUp: 'triple_jump' },
    { day: 7, label: '500 Xu + 5 💎', emoji: '💎', coins: 500, diamonds: 5, powerUp: 'shield' },
  ],
  [
    { day: 1, label: '70 Xu', emoji: '🪙', coins: 70 },
    { day: 2, label: '110 Xu', emoji: '💰', coins: 110 },
    { day: 3, label: '150 Xu + 🛡️', emoji: '🛡️', coins: 150, powerUp: 'shield' },
    { day: 4, label: '200 Xu + 🧲', emoji: '🧲', coins: 200, powerUp: 'magnet' },
    { day: 5, label: '260 Xu + 🪶', emoji: '🪶', coins: 260, powerUp: 'triple_jump' },
    { day: 6, label: '350 Xu', emoji: '💰', coins: 350 },
    { day: 7, label: '600 Xu + 5 💎', emoji: '👑', coins: 600, diamonds: 5, powerUp: 'triple_jump' },
  ],
];

export function getDailyLoginRewardsForCycle(loginCycleIndex = 0): DailyRewardDay[] {
  const idx = Math.abs(Math.floor(loginCycleIndex)) % DAILY_LOGIN_REWARD_SETS.length;
  return DAILY_LOGIN_REWARD_SETS[idx] ?? DAILY_LOGIN_REWARDS;
}

export type DailyQuestMetric =
  | 'coinsCollected'
  | 'stagesCleared'
  | 'noSkipStagesCleared'
  | 'deathsTaken'
  | 'shieldsUsed'
  | 'magnetsUsed'
  | 'tripleJumpsUsed'
  | 'gachaSpinsToday'
  | 'combo3Reached'
  | 'maxComboReached'
  | 'threeStarClears';

export type DailyQuestId =
  | 'clear_15_noskip'
  | 'combo_10'
  | 'collect_1500'
  | 'stars_3_x5'
  | 'collect_150'
  | 'collect_500'
  | 'collect_900'
  | 'clear_3'
  | 'clear_8'
  | 'die_10'
  | 'die_25'
  | 'die_40'
  | 'use_shield_1'
  | 'use_shield_2'
  | 'use_magnet_1'
  | 'use_magnet_2'
  | 'use_wings_1'
  | 'use_wings_2'
  | 'gacha_1'
  | 'gacha_4'
  | 'combo_3'
  | 'combo_6'
  | 'stars_3_x2';

export interface DailyQuestDef {
  id: DailyQuestId;
  metric: DailyQuestMetric;
  title: string;
  target: number;
  rewardCoins: number;
  rewardDiamonds?: number;
  rewardPowerUp?: PowerUpId;
  rewardLabel: string;
  emoji: string;
  /** Pin high-skill diamond quests into every 15h rotation */
  pinnedDiamond?: boolean;
}

export const DAILY_QUEST_POOL: DailyQuestDef[] = [
  // 4 high-difficulty skill quests rewarding Diamonds
  {
    id: 'clear_15_noskip',
    metric: 'noSkipStagesCleared',
    title: 'Vượt qua 15 màn không bỏ qua',
    target: 15,
    rewardCoins: 350,
    rewardDiamonds: 2,
    rewardLabel: '+350 Xu · +2 💎',
    emoji: '🏆',
    pinnedDiamond: true,
  },
  {
    id: 'combo_10',
    metric: 'maxComboReached',
    title: 'Đạt chuỗi Combo x10',
    target: 10,
    rewardCoins: 300,
    rewardDiamonds: 3,
    rewardLabel: '+300 Xu · +3 💎',
    emoji: '🔥',
    pinnedDiamond: true,
  },
  {
    id: 'collect_1500',
    metric: 'coinsCollected',
    title: 'Thu thập đủ 1.500 Xu',
    target: 1500,
    rewardCoins: 400,
    rewardDiamonds: 3,
    rewardLabel: '+400 Xu · +3 💎',
    emoji: '💎',
    pinnedDiamond: true,
  },
  {
    id: 'stars_3_x5',
    metric: 'threeStarClears',
    title: 'Hoàn thành 5 màn đạt chuẩn 3 Sao',
    target: 5,
    rewardCoins: 350,
    rewardDiamonds: 2,
    rewardLabel: '+350 Xu · +2 💎',
    emoji: '⭐',
    pinnedDiamond: true,
  },
  // Extended rotating pool of regular quests
  {
    id: 'collect_150',
    metric: 'coinsCollected',
    title: 'Nhặt đủ 150 Xu trong chu kỳ',
    target: 150,
    rewardCoins: 100,
    rewardLabel: '+100 Xu',
    emoji: '🪙',
  },
  {
    id: 'collect_500',
    metric: 'coinsCollected',
    title: 'Nhặt đủ 500 Xu trong chu kỳ',
    target: 500,
    rewardCoins: 240,
    rewardPowerUp: 'shield',
    rewardLabel: '+240 Xu · 1 Khiên',
    emoji: '💰',
  },
  {
    id: 'collect_900',
    metric: 'coinsCollected',
    title: 'Tích lũy 900 Xu thử thách',
    target: 900,
    rewardCoins: 300,
    rewardPowerUp: 'magnet',
    rewardLabel: '+300 Xu · 1 Nam Châm',
    emoji: '💵',
  },
  {
    id: 'clear_3',
    metric: 'stagesCleared',
    title: 'Vượt qua 3 màn chơi',
    target: 3,
    rewardCoins: 110,
    rewardLabel: '+110 Xu',
    emoji: '🏁',
  },
  {
    id: 'clear_8',
    metric: 'stagesCleared',
    title: 'Vượt qua 8 màn chơi',
    target: 8,
    rewardCoins: 240,
    rewardPowerUp: 'triple_jump',
    rewardLabel: '+240 Xu · 1 Cánh',
    emoji: '🚩',
  },
  {
    id: 'die_10',
    metric: 'deathsTaken',
    title: 'Chết 10 lần nhận quà an ủi',
    target: 10,
    rewardCoins: 80,
    rewardPowerUp: 'magnet',
    rewardLabel: '+80 Xu · 1 Nam Châm',
    emoji: '💀',
  },
  {
    id: 'die_25',
    metric: 'deathsTaken',
    title: 'Chết 25 lần vẫn kiên trì',
    target: 25,
    rewardCoins: 180,
    rewardPowerUp: 'shield',
    rewardLabel: '+180 Xu · 1 Khiên',
    emoji: '☠️',
  },
  {
    id: 'die_40',
    metric: 'deathsTaken',
    title: 'Chịu khó cày bẫy 40 lần',
    target: 40,
    rewardCoins: 250,
    rewardPowerUp: 'triple_jump',
    rewardLabel: '+250 Xu · 1 Cánh',
    emoji: '🫠',
  },
  {
    id: 'use_shield_1',
    metric: 'shieldsUsed',
    title: 'Dùng 1 Khiên Chống Bẫy',
    target: 1,
    rewardCoins: 90,
    rewardLabel: '+90 Xu',
    emoji: '🛡️',
  },
  {
    id: 'use_shield_2',
    metric: 'shieldsUsed',
    title: 'Dùng 2 Khiên Chống Bẫy',
    target: 2,
    rewardCoins: 180,
    rewardLabel: '+180 Xu',
    emoji: '🔰',
  },
  {
    id: 'use_magnet_1',
    metric: 'magnetsUsed',
    title: 'Dùng 1 Nam Châm Hút Xu',
    target: 1,
    rewardCoins: 90,
    rewardLabel: '+90 Xu',
    emoji: '🧲',
  },
  {
    id: 'use_magnet_2',
    metric: 'magnetsUsed',
    title: 'Dùng 2 Nam Châm Hút Xu',
    target: 2,
    rewardCoins: 180,
    rewardLabel: '+180 Xu',
    emoji: '⚡',
  },
  {
    id: 'use_wings_1',
    metric: 'tripleJumpsUsed',
    title: 'Dùng 1 Đôi Cánh Nhảy Ba',
    target: 1,
    rewardCoins: 110,
    rewardLabel: '+110 Xu',
    emoji: '🪶',
  },
  {
    id: 'use_wings_2',
    metric: 'tripleJumpsUsed',
    title: 'Dùng 2 Đôi Cánh Nhảy Ba',
    target: 2,
    rewardCoins: 200,
    rewardLabel: '+200 Xu',
    emoji: '🪽',
  },
  {
    id: 'gacha_1',
    metric: 'gachaSpinsToday',
    title: 'Quay Vòng Quay 1 lần',
    target: 1,
    rewardCoins: 70,
    rewardLabel: '+70 Xu',
    emoji: '🎰',
  },
  {
    id: 'gacha_4',
    metric: 'gachaSpinsToday',
    title: 'Quay Vòng Quay 4 lần',
    target: 4,
    rewardCoins: 200,
    rewardPowerUp: 'shield',
    rewardLabel: '+200 Xu · 1 Khiên',
    emoji: '🎲',
  },
  {
    id: 'combo_3',
    metric: 'combo3Reached',
    title: 'Đạt chuỗi Combo x3',
    target: 1,
    rewardCoins: 180,
    rewardPowerUp: 'magnet',
    rewardLabel: '+180 Xu · 1 Nam Châm',
    emoji: '✨',
  },
  {
    id: 'combo_6',
    metric: 'maxComboReached',
    title: 'Đạt chuỗi Combo x6',
    target: 6,
    rewardCoins: 260,
    rewardPowerUp: 'shield',
    rewardLabel: '+260 Xu · 1 Khiên',
    emoji: '💥',
  },
  {
    id: 'stars_3_x2',
    metric: 'threeStarClears',
    title: 'Đạt 3 Sao ở 2 màn chơi',
    target: 2,
    rewardCoins: 220,
    rewardPowerUp: 'triple_jump',
    rewardLabel: '+220 Xu · 1 Cánh',
    emoji: '🌟',
  },
];

/** Default 13-quest slice kept for compatibility */
export const DAILY_QUEST_DEFS: DailyQuestDef[] = DAILY_QUEST_POOL.slice(0, DAILY_ACTIVE_QUEST_COUNT);

function makeCycleRng(seed: number): () => number {
  let s = (seed * 2654435761 + 1013904223) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** Deterministically rotates & shuffles 13 daily quests for each 15-hour cycle. */
export function pickCycleQuestIds(cycleIndex: number): DailyQuestId[] {
  const rng = makeCycleRng(cycleIndex + 17);
  const pinned = DAILY_QUEST_POOL.filter((q) => q.pinnedDiamond).map((q) => q.id);
  const pool = DAILY_QUEST_POOL.filter((q) => !q.pinnedDiamond).map((q) => q.id);
  const pickedExtras = shuffleWithRng(pool, rng).slice(0, DAILY_ACTIVE_QUEST_COUNT - pinned.length);
  return shuffleWithRng([...pinned, ...pickedExtras], rng);
}

const QUEST_MAP = new Map<string, DailyQuestDef>(DAILY_QUEST_POOL.map((q) => [q.id, q]));

export function getActiveDailyQuests(activeIds?: readonly string[]): DailyQuestDef[] {
  if (Array.isArray(activeIds) && activeIds.length > 0) {
    const list: DailyQuestDef[] = [];
    const seen = new Set<string>();
    for (const id of activeIds) {
      const def = QUEST_MAP.get(id);
      if (def && !seen.has(def.id)) {
        seen.add(def.id);
        list.push(def);
      }
    }
    if (list.length === DAILY_ACTIVE_QUEST_COUNT) return list;
  }
  return pickCycleQuestIds(0)
    .map((id) => QUEST_MAP.get(id))
    .filter((q): q is DailyQuestDef => Boolean(q));
}

export interface DailyQuestProgressState {
  coinsCollected?: number;
  stagesCleared?: number;
  noSkipStagesCleared?: number;
  deathsTaken?: number;
  shieldsUsed?: number;
  magnetsUsed?: number;
  tripleJumpsUsed?: number;
  gachaSpinsToday?: number;
  combo3Reached?: number;
  maxComboReached?: number;
  threeStarClears?: number;
}

export function getDailyQuestProgress(
  quests: DailyQuestProgressState,
  metric: DailyQuestMetric
): number {
  const val = quests[metric];
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, val) : 0;
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 3-Star Speed Rating tuned for 2.5x expanded map length: <10s = 3★, <18s = 2★, else 1★. */
export function computeStageStars(elapsedSec: number): 1 | 2 | 3 {
  if (elapsedSec < 10) return 3;
  if (elapsedSec < 18) return 2;
  return 1;
}

export function sumTotalStars(stageStars: Record<number, number> | undefined): number {
  if (!stageStars) return 0;
  let total = 0;
  for (const val of Object.values(stageStars)) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      total += Math.max(0, Math.min(3, Math.floor(val)));
    }
  }
  return total;
}

export interface PlayerTitleDef {
  id: PlayerTitleId;
  label: string;
  emoji: string;
  className: string;
}

export const PLAYER_TITLES: Record<PlayerTitleId, PlayerTitleDef> = {
  god: {
    id: 'god',
    label: 'Chiến Thần',
    emoji: '👑',
    className: 'border-[#FDE047] bg-gradient-to-r from-[#7C2D12] via-[#B45309] to-[#7C2D12] text-[#FEF08A]',
  },
  speedster: {
    id: 'speedster',
    label: 'Thần Tốc',
    emoji: '⚡',
    className: 'border-[#38BDF8] bg-gradient-to-r from-[#0C4A6E] via-[#0284C7] to-[#0C4A6E] text-[#E0F2FE]',
  },
  rich: {
    id: 'rich',
    label: 'Đại Gia Xu',
    emoji: '💰',
    className: 'border-[#FACC15] bg-gradient-to-r from-[#713F12] via-[#CA8A04] to-[#713F12] text-[#FEF9C3]',
  },
  trap_king: {
    id: 'trap_king',
    label: 'Vua Đạp Bẫy',
    emoji: '💀',
    className: 'border-[#F43F5E] bg-gradient-to-r from-[#4C0519] via-[#9F1239] to-[#4C0519] text-[#FFE4E6]',
  },
  rookie: {
    id: 'rookie',
    label: 'Tân Binh',
    emoji: '🌱',
    className: 'border-[#64748B] bg-[#1E293B] text-[#CBD5E1]',
  },
};

export function resolvePlayerTitle(stats: {
  bestLevel: number;
  totalDeaths: number;
  totalStars: number;
  totalCoins: number;
}): PlayerTitleId {
  if (stats.bestLevel >= 50 && stats.totalDeaths <= stats.bestLevel * 1.8) return 'god';
  if (stats.totalStars >= 30) return 'speedster';
  if (stats.totalCoins >= 1000) return 'rich';
  if (stats.totalDeaths > 100) return 'trap_king';
  return 'rookie';
}

export function getSkinAuraColor(id: CharacterId): string | null {
  const found = SHOP_SKINS.find((s) => s.id === id);
  return found?.auraColor ?? null;
}
