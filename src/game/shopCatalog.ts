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
  'golden_armor_chicken',
  'spaceship_chicken',
  'shadow_ninja',
  'chibi_demon',
  'mythic_gold_chicken',
  'mythic_space_car',
  'festival_dragon',
];

export const SHOP_SKINS: ShopSkinItem[] = [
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
  kind: 'coins' | 'powerup' | 'kill_fx' | 'skin';
  amount?: number;
  powerUp?: PowerUpId;
  killFx?: KillEffectId;
  skinId?: CharacterId;
  rarity: 'common' | 'rare' | 'epic' | 'mythic';
}

export const GACHA_SPIN_COST = 50;
export const GACHA_TEN_COST = 450;

export const GACHA_SLICES: GachaSlice[] = [
  { id: 'c30', label: '30 Xu', emoji: '🪙', color: '#475569', weight: 28, kind: 'coins', amount: 30, rarity: 'common' },
  { id: 'magnet', label: 'Nam Châm', emoji: '🧲', color: '#EF4444', weight: 16, kind: 'powerup', powerUp: 'magnet', rarity: 'common' },
  { id: 'c100', label: '100 Xu', emoji: '💰', color: '#F59E0B', weight: 18, kind: 'coins', amount: 100, rarity: 'rare' },
  { id: 'shield', label: 'Khiên Bẫy', emoji: '🛡️', color: '#0EA5E9', weight: 14, kind: 'powerup', powerUp: 'shield', rarity: 'rare' },
  { id: 'wings', label: 'Cánh Nhảy Ba', emoji: '🪶', color: '#10B981', weight: 10, kind: 'powerup', powerUp: 'triple_jump', rarity: 'rare' },
  { id: 'fx_roast', label: 'Đùi Gà Quay', emoji: '🍗', color: '#EA580C', weight: 7, kind: 'kill_fx', killFx: 'roast_chicken', rarity: 'epic' },
  { id: 'c300', label: '300 Xu', emoji: '💎', color: '#8B5CF6', weight: 5, kind: 'coins', amount: 300, rarity: 'epic' },
  { id: 'mythic', label: 'Skin Thần Thoại', emoji: '👑', color: '#EC4899', weight: 2, kind: 'skin', skinId: 'mythic_gold_chicken', rarity: 'mythic' },
];

export function rollGachaSlice(rng: () => number = Math.random): GachaSlice {
  const total = GACHA_SLICES.reduce((sum, s) => sum + s.weight, 0);
  let pick = rng() * total;
  let chosen = GACHA_SLICES[0];
  for (const sl of GACHA_SLICES) {
    pick -= sl.weight;
    if (pick <= 0) {
      chosen = sl;
      break;
    }
  }
  // Equal 50/50 chance between the two exclusive Mythic skins!
  if (chosen.id === 'mythic') {
    const skinId: CharacterId = rng() < 0.5 ? 'mythic_gold_chicken' : 'mythic_space_car';
    return {
      ...chosen,
      skinId,
      label: skinId === 'mythic_gold_chicken' ? 'Gà Vàng Hoàng Kim' : 'Siêu Xe Vũ Trụ',
    };
  }
  return chosen;
}

export interface DailyRewardDay {
  day: number;
  label: string;
  emoji: string;
  coins: number;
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

export interface DailyQuestDef {
  id: 'collect_100' | 'clear_5' | 'die_15';
  title: string;
  target: number;
  rewardCoins: number;
  rewardPowerUp?: PowerUpId;
  rewardLabel: string;
  emoji: string;
}

export const DAILY_QUEST_DEFS: DailyQuestDef[] = [
  {
    id: 'collect_100',
    title: 'Nhặt đủ 100 Xu trong ngày',
    target: 100,
    rewardCoins: 120,
    rewardLabel: '+120 Xu',
    emoji: '💰',
  },
  {
    id: 'clear_5',
    title: 'Vượt qua 5 màn chơi',
    target: 5,
    rewardCoins: 150,
    rewardPowerUp: 'shield',
    rewardLabel: '+150 Xu · 1 Khiên',
    emoji: '🏁',
  },
  {
    id: 'die_15',
    title: 'Chết 15 lần nhận quà an ủi',
    target: 15,
    rewardCoins: 100,
    rewardPowerUp: 'magnet',
    rewardLabel: '+100 Xu · 1 Nam Châm',
    emoji: '💀',
  },
];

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
