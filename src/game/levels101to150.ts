import type { LevelPalette, LevelSpec, Platform, Spike, WorldState } from './types';

const PALETTES: LevelPalette[] = [
  { skyTop: '#38BDF8', skyBottom: '#BAE6FD', hillFar: '#60D394', hillMid: '#34C759', hillNear: '#1FA958', platFront: '#9A633C', platSide: '#6F4326', platTop: '#52D95E', sunColor: '#FFE066' },
  { skyTop: '#34D399', skyBottom: '#CCFBF1', hillFar: '#2DD4BF', hillMid: '#14B8A6', hillNear: '#0D9488', platFront: '#8C6239', platSide: '#5E4023', platTop: '#A3E635', sunColor: '#FEF08A' },
  { skyTop: '#FF7B54', skyBottom: '#FFD59E', hillFar: '#C06C84', hillMid: '#8C4E70', hillNear: '#59334D', platFront: '#8A5A44', platSide: '#5B3A29', platTop: '#FFCC33', sunColor: '#FFF3B0' },
  { skyTop: '#60A5FA', skyBottom: '#DBEAFE', hillFar: '#93C5FD', hillMid: '#60A5FA', hillNear: '#3B82F6', platFront: '#8C6239', platSide: '#5E4023', platTop: '#52D95E', sunColor: '#FEF9C3' },
];

const pickPal = (n: number): LevelPalette => PALETTES[n % PALETTES.length];

function mkPlat(id: string, x: number, y: number, w: number, h: number, kind: Platform['kind'] = 'solid', extra: Partial<Platform> = {}): Platform {
  return { id, x, y, w, h, baseX: x, baseY: y, kind, ...extra };
}

function mkSpikes(prefix: string, x: number, y: number, count: number, hidden = true): Spike[] {
  const arr: Spike[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({ id: `${prefix}_${i}`, x: x + i * 50, y, w: 50, h: 50, dir: 'up', hidden, extend: hidden ? 0 : 1, baseY: y });
  }
  return arr;
}

const mkSpec = (id: number, trapId: string, setup: (s: WorldState) => void, spawnX = 165, spawnY = 740): LevelSpec => ({
  id,
  title: `Màn ${id}`,
  shortName: `${id}`,
  trapId,
  spawnX,
  spawnY,
  palette: pickPal(id),
  setup,
});

export const LEVELS_101_TO_150: LevelSpec[] = [
  // 101: Tấm thảm xanh êm ái cuộn mất dưới chân
  mkSpec(101, 'trust_relax_flat', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 760, 260),
      mkPlat('mid_rug', 800, 820, 340, 62),
      mkPlat('p2', 1140, 820, 720, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 102: Mũi tên "AN TOÀN" -> cửa tụt hố
  mkSpec(102, 'kind_arrow_pit', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.signs = [{ x: 460, y: 820, text: 'AN TOÀN →', arrowDir: 'right', color: '#4ADE80' }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 103: 3 xu thật, xu thứ 4 nổ bùm!
  mkSpec(103, 'free_gold_parade', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.coins = [
      { id: 'c1', x: 520, y: 740, w: 46, h: 46, collected: false, trollInflate: false, bobPhase: 0 },
      { id: 'c2', x: 740, y: 740, w: 46, h: 46, collected: false, trollInflate: false, bobPhase: 1 },
      { id: 'c3', x: 960, y: 740, w: 46, h: 46, collected: false, trollInflate: false, bobPhase: 2 },
      { id: 'c4', x: 1200, y: 740, w: 46, h: 46, collected: false, trollInflate: true, bobPhase: 3 },
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 104: Cầu gỗ rớt domino sau lưng
  mkSpec(104, 'calm_bridge_drop', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('dom_1', 480, 820, 190, 56),
      mkPlat('dom_2', 690, 820, 190, 56),
      mkPlat('dom_3', 900, 820, 190, 56),
      mkPlat('dom_4', 1110, 820, 190, 56),
      mkPlat('end', 1320, 820, 540, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 105: Cửa ngáp ngủ trưa
  mkSpec(105, 'sleepy_door_yawn', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 106: Bệ thứ 2 hiền lành tuột xuống hố
  mkSpec(106, 'polite_step_tilt', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 460, 260),
      mkPlat('ok_step', 600, 740, 220, 54),
      mkPlat('drop_step', 940, 700, 240, 54),
      mkPlat('end', 1300, 820, 560, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 107: Bệ trắng kẹo bông lún xuyên!
  mkSpec(107, 'soft_cloud_floor', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 620, 260),
      mkPlat('soft_mid', 720, 820, 340, 52, 'solid', { color: '#FFFFFF', topColor: '#FDE68A' }),
      mkPlat('end', 1120, 820, 740, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 108: Nhảy cao ăn xu đập thanh xà vô hình
  mkSpec(108, 'twin_safe_coins', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.coins = [
      { id: 'c1', x: 780, y: 560, w: 48, h: 48, collected: false, trollInflate: false, bobPhase: 0 },
      { id: 'c2', x: 960, y: 560, w: 48, h: 48, collected: false, trollInflate: false, bobPhase: 1 },
    ];
    s.spikes = mkSpikes('sp', 860, 770, 2, true);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 109: Thảm xanh hóa băng chuyền siêu tốc
  mkSpec(109, 'smooth_speed_carpet', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 1780, 260),
    ];
    s.spikes = mkSpikes('sp', 1180, 770, 2, false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 110: Cửa thu nhỏ bằng nắp chai
  mkSpec(110, 'steady_goal_shrink', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 111: Sàn giữa trượt lệch phải
  mkSpec(111, 'peaceful_sun_drop', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 580, 260),
      mkPlat('slide_mid', 700, 820, 340, 62),
      mkPlat('end', 1180, 820, 680, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 112: Cờ checkpoint giả đá ngược
  mkSpec(112, 'quiet_checkpoint_lie', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.signs = [{ x: 820, y: 820, text: 'CHECKPOINT', subText: 'Đã lưu?', arrowDir: 'down', color: '#4ADE80' }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 113: Bình thuốc giả khiến quay xe
  mkSpec(113, 'healing_heart_bait', (s) => {
    s.platforms = [mkPlat('floor', 120, 820, 1740, 260)];
    s.props = [{ id: 'pot', kind: 'potion_shrink', x: 760, y: 740, w: 58, h: 68 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 260),
  // 114: Thảm đỏ CHÀO MỪNG kéo trượt
  mkSpec(114, 'welcome_mat_trip', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 1280, 260),
      mkPlat('p2', 1460, 820, 400, 260),
    ];
    s.props = [{ id: 'mat', kind: 'puddle', x: 900, y: 808, w: 200, h: 24 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 115: Hộp quà bất ngờ rơi tạ
  mkSpec(115, 'gift_box_surprise', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'gf', kind: 'gift_anvil', x: 860, y: -120, w: 84, h: 72, active: false, vy: 0 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 116: Thảm đỏ VIP tách gai ẩn
  mkSpec(116, 'VIP_red_carpet', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = [
      ...mkSpikes('sp1', 720, 770, 2, true),
      ...mkSpikes('sp2', 1180, 770, 2, true),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 117: Chó hiền giả vờ nằm ngủ
  mkSpec(117, 'friendly_dog_betray', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.dog = { active: true, x: 960, y: 748, w: 80, h: 72, vx: -520, barkTimer: 0, triggered: false, triggerX: 850, walkDist: 0 };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 118: Đồng xu nam châm kéo ngược
  mkSpec(118, 'bonus_coin_magnet', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.coins = [{ id: 'cm', x: 820, y: 720, w: 50, h: 50, collected: false, trollInflate: false, bobPhase: 0 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 119: Cà phê năng lượng 3x
  mkSpec(119, 'coffee_turbo_crash', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'cf', kind: 'bean', x: 640, y: 740, w: 62, h: 52 }];
    s.spikes = mkSpikes('sp', 1200, 770, 2, false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 120: Bung dù bay siêu chậm
  mkSpec(120, 'umbrella_float_trap', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 620, 260),
      mkPlat('p2', 860, 820, 1000, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 121: Thang nâng phóng lên trời
  mkSpec(121, 'free_elevator_up', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 600, 260),
      mkPlat('elev_up', 700, 820, 200, 52),
      mkPlat('end', 1080, 820, 780, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 122: Ghế êm ngủ gật giữa đường
  mkSpec(122, 'nice_bench_nap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'pil', kind: 'pillow', x: 760, y: 760, w: 80, h: 52 }];
    s.spikes = mkSpikes('sp', 1080, 770, 2, true);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 123: Cúp vàng hóa bóng bay đẩy ngược
  mkSpec(123, 'trophy_decoy_bonk', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'trp', kind: 'pizza', x: 1180, y: 740, w: 72, h: 66 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 124: Băng rôn sắt cản đường
  mkSpec(124, 'congrats_banner_drop', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = { hudWall: { x: 1620, w: 180, h: 160, active: false } };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 125: Rơi lên trời ngầm
  mkSpec(125, 'delayed_gravity_flip', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('ceil', 760, 120, 760, 48, 'ceiling'),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 126: Lật gương lén
  mkSpec(126, 'delayed_mirror_screen', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1240, 770, 2, false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 127: Moonwalk bất ngờ
  mkSpec(127, 'delayed_reverse_run', (s) => {
    s.platforms = [mkPlat('floor', 120, 820, 1740, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 128: Sàn liền mạch tách đôi
  mkSpec(128, 'sneaky_floor_split', (s) => {
    s.platforms = [
      mkPlat('sp_l', 40, 820, 800, 260),
      mkPlat('sp_r', 840, 820, 1020, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 129: Cửa né nhẹ 320px
  mkSpec(129, 'door_steps_aside', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1860, 260)];
    s.goal = { x: 1400, y: 675, w: 112, h: 145, baseX: 1400, baseY: 675 };
  }),
  // 130: Mất cú nhảy đúp
  mkSpec(130, 'double_jump_steal', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 620, 260),
      mkPlat('p2', 820, 820, 1040, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 131: Đất cứng biến thành lò xo
  mkSpec(131, 'heavy_landing_bounce', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 600, 260),
      mkPlat('bounce_end', 760, 820, 560, 260),
      mkPlat('end', 1360, 820, 500, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 132: Trần rơi êm
  mkSpec(132, 'ceiling_drop_quiet', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('q_ceil', 900, 120, 420, 120, 'ceiling'),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 133: Băng ngụy trang đất nâu
  mkSpec(133, 'stealth_ice_patch', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 940, 260),
      mkPlat('p2', 1120, 820, 740, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 134: Teo nhỏ bất ngờ
  mkSpec(134, 'stealth_tiny_scale', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('step', 1020, 680, 240, 48),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 135: Béo đột ngột gần đích
  mkSpec(135, 'stealth_fat_steps', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1240, 770, 2, false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 136: Lag 99% sát cửa đích
  mkSpec(136, 'fake_lag_late', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 137: Cửa hoán đổi sang trái
  mkSpec(137, 'silent_goal_swap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 138: Quảng cáo phút 90
  mkSpec(138, 'late_fake_ad', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 139: BSOD bất thình lình
  mkSpec(139, 'late_fake_bsod', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1120, 770, 2, false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 140: Sập nguồn lén + gai mọc
  mkSpec(140, 'late_fake_battery', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1200, 770, 2, true);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 141: Cúp điện lén + gai mọc
  mkSpec(141, 'late_blackout_giggle', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1080, 770, 2, true);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 142: Mất Wi-Fi giữa hố
  mkSpec(142, 'late_wifi_fake_pit', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 760, 260),
      mkPlat('p2', 960, 820, 900, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 143: Bảng đếm chết rơi bất ngờ
  mkSpec(143, 'silent_hud_drop', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.fallingHud = { active: true, triggered: false, triggerX: 620, x: 780, y: -120, w: 190, h: 86, vy: 0, warnTimer: 0, fallen: false, rot: 0 };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 144: Quà skip muộn
  mkSpec(144, 'late_fake_skip_bait', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 145: Mẹ nhắn giữa chừng
  mkSpec(145, 'late_mom_text', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 620, 260),
      mkPlat('p2', 820, 760, 280, 52),
      mkPlat('end', 1240, 820, 620, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 146: Nút nhảy trốn muộn
  mkSpec(146, 'sneaky_runaway_jump', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1120, 770, 2, false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 147 (Hiển thị Màn 42): Đèn Giao Thông Troll (2 bệ đỡ lơ lửng + đứng im khi đỏ an toàn 100%)
  mkSpec(147, 'sneaky_traffic_red', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('step', 560, 680, 240, 44),
      mkPlat('step', 960, 600, 260, 44),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 148: Cửa hóa bồn cầu phút chót
  mkSpec(148, 'sneaky_door_toilet', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675, morphsToToilet: true, isToilet: false, toiletFlushTimer: 0 };
  }),
  // 149: Cửa quái vật lén phút chót
  mkSpec(149, 'sneaky_monster_mouth', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('step', 1120, 660, 200, 46),
    ];
    s.goal = { x: 1500, y: 625, w: 160, h: 195, baseX: 1500, baseY: 625, isMonster: true, monsterOpen: 0, monsterActive: false };
  }),
  // 150: ĐẠI CÚ LỪA MÀN 150 (yên bình giả -> fake win -> bước thêm tí nữa!)
  mkSpec(150, 'final_twist_150', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1860, 260)];
    s.goal = { x: 1500, y: 675, w: 112, h: 145, baseX: 1500, baseY: 675 };
  }),
];
