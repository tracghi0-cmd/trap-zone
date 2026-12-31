import type { LevelPalette, LevelSpec, Platform, Spike, WorldState } from './types';

const PALETTES: Record<string, LevelPalette> = {
  sunny: { skyTop: '#38BDF8', skyBottom: '#BAE6FD', hillFar: '#60D394', hillMid: '#34C759', hillNear: '#1FA958', platFront: '#9A633C', platSide: '#6F4326', platTop: '#52D95E', sunColor: '#FFE066' },
  sunset: { skyTop: '#FF7B54', skyBottom: '#FFD59E', hillFar: '#C06C84', hillMid: '#8C4E70', hillNear: '#59334D', platFront: '#8A5A44', platSide: '#5B3A29', platTop: '#FFCC33', sunColor: '#FFF3B0' },
  mint: { skyTop: '#34D399', skyBottom: '#CCFBF1', hillFar: '#2DD4BF', hillMid: '#14B8A6', hillNear: '#0D9488', platFront: '#8C6239', platSide: '#5E4023', platTop: '#A3E635', sunColor: '#FEF08A' },
  berry: { skyTop: '#F472B6', skyBottom: '#FDE68A', hillFar: '#C084FC', hillMid: '#9333EA', hillNear: '#6B21A8', platFront: '#9D4EDD', platSide: '#6A2C91', platTop: '#FFE169', sunColor: '#FFFFFF' },
  ice: { skyTop: '#3B82F6', skyBottom: '#DBEAFE', hillFar: '#93C5FD', hillMid: '#60A5FA', hillNear: '#3B82F6', platFront: '#64748B', platSide: '#334155', platTop: '#7DD3FC', sunColor: '#FEF9C3' },
  lava: { skyTop: '#DC2626', skyBottom: '#FED7AA', hillFar: '#991B1B', hillMid: '#7F1D1D', hillNear: '#450A0A', platFront: '#57534E', platSide: '#292524', platTop: '#F97316', sunColor: '#FDE047' },
  cosmic: { skyTop: '#1E1B4B', skyBottom: '#4338CA', hillFar: '#312E81', hillMid: '#3730A3', hillNear: '#4C1D95', platFront: '#475569', platSide: '#1E293B', platTop: '#38BDF8', sunColor: '#E0E7FF' },
};

const PAL_KEYS = Object.keys(PALETTES);
const pickPal = (n: number): LevelPalette => PALETTES[PAL_KEYS[n % PAL_KEYS.length]];

function mkPlat(id: string, x: number, y: number, w: number, h: number, kind: Platform['kind'] = 'solid', extra: Partial<Platform> = {}): Platform {
  return { id, x, y, w, h, baseX: x, baseY: y, kind, ...extra };
}

function mkSpikes(prefix: string, x: number, y: number, count: number, dir: Spike['dir'] = 'up', hidden = false): Spike[] {
  const arr: Spike[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      id: `${prefix}_${i}`,
      x: x + i * 50,
      y,
      w: 50,
      h: 50,
      dir,
      hidden,
      extend: hidden ? 0 : 1,
      baseY: y,
    });
  }
  return arr;
}

const mkSpec = (id: number, trapId: string, setup: (s: WorldState) => void, spawnX = 165, spawnY = 740, pal?: LevelPalette): LevelSpec => ({
  id,
  title: `Màn ${id}`,
  shortName: `${id}`,
  trapId,
  spawnX,
  spawnY,
  palette: pal ?? pickPal(id),
  setup,
});

export const LEVELS_51_TO_100: LevelSpec[] = [
  // 51: Trọng lực ngang
  mkSpec(51, 'horizontal_gravity', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 740, 260),
      mkPlat('p2', 940, 820, 920, 260),
      mkPlat('wall', 1820, 260, 80, 560),
    ];
    s.spikes = mkSpikes('sp', 1120, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 52: SUPERHOT thời gian dừng
  mkSpec(52, 'time_freeze_step', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'ms1', kind: 'missile', x: 1680, y: 720, w: 72, h: 42, vx: -580, vy: 0, active: true },
        { id: 'ms2', kind: 'missile', x: 2220, y: 660, w: 72, h: 42, vx: -620, vy: 0, active: true },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 53: Sàn nảy vô cực
  mkSpec(53, 'trampoline_floor', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('ceil', 540, 110, 680, 52, 'ceiling'),
    ];
    s.spikes = mkSpikes('csp', 620, 162, 10, 'down');
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.mint),

  // 54: Nặng 10 tấn
  mkSpec(54, 'super_heavy_jump', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('c1', 500, 820, 240, 58, 'collapse'),
      mkPlat('c2', 810, 820, 240, 58, 'collapse'),
      mkPlat('c3', 1120, 820, 240, 58, 'collapse'),
      mkPlat('end', 1420, 820, 440, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.lava),

  // 55: Mất trọng lực vũ trụ
  mkSpec(55, 'moon_zero_g', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 1820, 260),
      mkPlat('ceil', 420, 100, 960, 52, 'ceiling'),
    ];
    s.spikes = mkSpikes('csp', 460, 152, 16, 'down');
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 56: Dây thun trói chân
  mkSpec(56, 'rubber_band_leash', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1020, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 57: Thế giới bập bênh
  mkSpec(57, 'tilt_seesaw_world', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 880, 260),
      mkPlat('p2', 1100, 820, 760, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 58: Hòn đá Indiana Jones lăn đuổi
  mkSpec(58, 'giant_boulder_chase', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'bld', kind: 'boulder', x: 120, y: 660, w: 160, h: 160, vx: 520, vy: 0, active: false, triggered: false, triggerX: 460 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.lava),

  // 59: Vòng lặp cổng dịch chuyển
  mkSpec(59, 'portal_loop_fall', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1120, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 60: Thang cuốn chạy ngược
  mkSpec(60, 'stairs_to_hell', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('s1', 640, 710, 220, 44),
      mkPlat('s2', 1020, 620, 220, 44),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.ice),

  // 61: Lag xuyên sàn ngẫu nhiên
  mkSpec(61, 'ghost_phase_shift', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 460, 260),
      mkPlat('thin', 540, 820, 800, 38),
      mkPlat('end', 1380, 820, 480, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 62: Vùng cấm bay (có bệ lò xo bí mật phóng qua gai mà không bị đập!)
  mkSpec(62, 'anti_jump_zone', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 860, 770, 3);
    s.props = [
      { id: 'sp62_bypass', kind: 'spring', x: 720, y: 780, w: 92, h: 42, label: 'anti_jump_bypass' },
    ];
    s.meta = { antiJumpZone: { x: 640, y: 200, w: 460, h: 620 }, timerA: 0 };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 63: Thu nhỏ màn hình như tivi cũ
  mkSpec(63, 'shrinking_world_zoom', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 820, 260),
      mkPlat('p2', 1020, 820, 840, 260),
    ];
    s.spikes = mkSpikes('sp', 1280, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunny),

  // 64: Sàn lượng tử (nhảy để đảo xanh/đỏ — nới rộng bệ & thu hẹp hố để dễ qua hơn!)
  mkSpec(64, 'quantum_platforms', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('qA_1', 480, 785, 260, 46),
      mkPlat('qB_1', 760, 735, 260, 46),
      mkPlat('qA_2', 1040, 770, 280, 46),
      mkPlat('end', 1340, 820, 520, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.ice),

  // 65: Gió bão thổi ngược
  mkSpec(65, 'sideways_rain_push', (s) => {
    s.platforms = [
      mkPlat('p1', 120, 820, 610, 260),
      mkPlat('p2', 860, 820, 1000, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 240, 740, PALETTES.ice),

  // 66: Quảng cáo giả chen ngang
  mkSpec(66, 'fake_ad_popup', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 940, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunny),

  // 67: Chiến thắng giả "QUA MÀN 67"
  mkSpec(67, 'fake_win_modal', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.mint),

  // 68: Màn hình xanh BSOD
  mkSpec(68, 'fake_settings_crash', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1020, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.ice),

  // 69: Thanh âm lượng là cây cầu
  mkSpec(69, 'ui_slider_bridge', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('slider_b', 460, 820, 340, 48, 'solid', { label: 'CẦU ÂM LƯỢNG' }),
      mkPlat('end', 1240, 820, 620, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.mint),

  // 70: CAPTCHA Con Vịt
  mkSpec(70, 'fake_captcha_popup', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 71: Đầu lâu HUD rời góc trái đi săn!
  mkSpec(71, 'hud_cursor_magnet', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'skull_h', kind: 'alarm', x: 240, y: 120, w: 58, h: 58, vx: 0, vy: 0, active: true },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 220, 740, PALETTES.sunset),

  // 72: Tin nhắn giả "Mẹ gọi ăn cơm"
  mkSpec(72, 'fake_mouse_freeze', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 860, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunny),

  // 73: Thanh cập nhật 99%
  mkSpec(73, 'fake_update_bar', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 940, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.ice),

  // 74: Đảo ngược chữ & hướng chạy
  mkSpec(74, 'reverse_hud_text', (s) => {
    s.platforms = [mkPlat('floor', 120, 820, 1740, 260)];
    s.spikes = mkSpikes('sp', 820, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 360, 740, PALETTES.cosmic),

  // 75: Bức tường "MÀN 75" trượt ngang
  mkSpec(75, 'moving_death_wall', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.lava),

  // 76: Cảnh báo "ồn quá bấm tắt tiếng" giả
  mkSpec(76, 'fake_mute_trap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1020, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 77: Nút "CHƠI LẠI" khổng lồ nằm giữa sân
  mkSpec(77, 'fake_restart_button', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 78: Mất Wi-Fi giả (sàn vô hình đi qua được!)
  mkSpec(78, 'fake_wifi_disconnect', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 520, 260),
      mkPlat('inv', 560, 820, 720, 56, 'invisible', { revealAlpha: 0 }),
      mkPlat('end', 1280, 820, 580, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.ice),

  // 79: Khóa cửa mật khẩu 1234
  mkSpec(79, 'typing_password_gate', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.mint),

  // 80: Màn hình chạy chữ kết thúc phim giả
  mkSpec(80, 'credit_roll_trap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 940, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 81: Con muỗi vo ve
  mkSpec(81, 'mosquito_slap', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('ceil', 500, 480, 760, 46, 'ceiling'),
    ];
    s.spikes = mkSpikes('csp', 540, 526, 12, 'down');
    s.meta = {
      hazards: [
        { id: 'moz', kind: 'mosquito', x: 1600, y: 650, w: 46, h: 36, vx: -420, vy: 0, active: true, baseY: 650, phase: 0 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.mint),

  // 82 (Hiển thị Màn 161): Đèn Giao Thông Troll (2 bệ đỡ lơ lửng + đứng im khi đỏ an toàn 100%)
  mkSpec(82, 'traffic_light_cop', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('step', 560, 680, 240, 44),
      mkPlat('step', 960, 600, 260, 44),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunny),

  // 83: Xi măng mới đổ + quả tạ rơi
  mkSpec(83, 'wet_cement_trap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'cem', kind: 'puddle', x: 640, y: 806, w: 280, h: 28, label: 'cement' }];
    s.meta = {
      hazards: [
        { id: 'anv', kind: 'anvil_drop', x: 740, y: 120, w: 86, h: 72, vx: 0, vy: 0, active: false, triggered: false },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 84: Rương báu Mimic đá bay ngược!
  mkSpec(84, 'fake_treasure_chest', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'ch1', kind: 'chest', x: 860, y: 744, w: 82, h: 76, vx: 0, vy: 0, active: true },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 85: Dép tổ ong mẹ ném
  mkSpec(85, 'grandma_slipper', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'sl1', kind: 'slipper', x: 1920, y: 730, w: 78, h: 46, vx: -720, vy: 0, active: false, triggered: false, triggerX: 360 },
        { id: 'sl2', kind: 'slipper', x: 1920, y: 660, w: 78, h: 46, vx: -800, vy: 0, active: false, triggered: false, triggerX: 920 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 86: Đĩa bay bắt cóc
  mkSpec(86, 'ufo_abduction', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'ufo', kind: 'ufo', x: 900, y: 120, w: 180, h: 74, vx: 0, vy: 0, active: true, baseY: 900 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 87: Đàn Piano rơi
  mkSpec(87, 'falling_piano', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'pia', kind: 'piano', x: 980, y: -140, w: 138, h: 120, vx: 0, vy: 0, active: false, triggered: false, triggerX: 700 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 88: Đồng hồ báo thức 6h sáng đuổi theo
  mkSpec(88, 'alarm_clock_bomb', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'alm', kind: 'alarm', x: 80, y: 740, w: 72, h: 72, vx: 420, vy: 0, active: false, triggered: false },
      ],
    };
    s.spikes = mkSpikes('sp', 860, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 220, 740, PALETTES.lava),

  // 89: Tổ ong vò vẽ
  mkSpec(89, 'angry_bee_hive', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'b1', kind: 'bee', x: 820, y: 240, w: 40, h: 32, vx: 0, vy: 0, active: false },
        { id: 'b2', kind: 'bee', x: 880, y: 260, w: 40, h: 32, vx: 0, vy: 0, active: false },
        { id: 'b3', kind: 'bee', x: 850, y: 290, w: 40, h: 32, vx: 0, vy: 0, active: false },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunny),

  // 90: Ảo ảnh sa mạc (2 cửa đầu tan biến!)
  mkSpec(90, 'mirage_goal_water', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      mirageDoors: [
        { x: 740, y: 675, w: 112, h: 145, faded: false },
        { x: 1180, y: 675, w: 112, h: 145, faded: false },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 91: Mưa vỏ chuối
  mkSpec(91, 'banana_rain', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'bn0', kind: 'banana', x: 640, y: 760, w: 56, h: 52 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunny),

  // 92: Hoán đổi ninja
  mkSpec(92, 'ninja_smoke_swap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 860, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 93: Siêu zoom cận mặt
  mkSpec(93, 'ghost_camera_zoom', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 840, 260),
      mkPlat('p2', 1020, 820, 840, 260),
    ];
    s.spikes = mkSpikes('sp', 1240, 770, 2);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 94: Biển báo lễ phép phản bội
  mkSpec(94, 'polite_sign_betray', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 710, 260),
      mkPlat('p2', 900, 820, 960, 260),
    ];
    s.signs = [{ x: 460, y: 820, text: 'Mời đi phải', subText: 'An toàn lắm!', arrowDir: 'right', color: '#4ADE80' }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.mint),

  // 95: Máy đánh bạc quay bẫy
  mkSpec(95, 'slot_machine_floor', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = [
      ...mkSpikes('sp1', 640, 770, 2),
      ...mkSpikes('sp2', 1120, 770, 2),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.berry),

  // 96: Cửa tí hon — người khổng lồ
  mkSpec(96, 'tiny_door_giant_player', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'pot', kind: 'potion_shrink', x: 960, y: 740, w: 58, h: 68 }];
    s.goal = { x: 1640, y: 750, w: 56, h: 70, baseX: 1640, baseY: 750 };
  }, 165, 740, PALETTES.mint),

  // 97: Sàn là dung nham!
  mkSpec(97, 'floor_is_lava', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('st1', 420, 680, 180, 42),
      mkPlat('st2', 760, 650, 180, 42),
      mkPlat('st3', 1100, 680, 180, 42),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 620, PALETTES.lava),

  // 98: Hố đen vũ trụ
  mkSpec(98, 'black_hole_goal', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 880, 770, 2);
    s.goal = { x: 1580, y: 675, w: 112, h: 145, baseX: 1580, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),

  // 99: Dejavu siêu tốc!
  mkSpec(99, 'dejavu_speedrun', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.props = [{ id: 'pud', kind: 'puddle', x: 580, y: 808, w: 160, h: 24 }];
    s.decoyDoor = { x: 1200, y: 675, w: 112, h: 145, revealed: false, kind: 'brick' };
    s.meta = {
      hazards: [
        { id: 'sl99', kind: 'slipper', x: 1920, y: 680, w: 78, h: 46, vx: -860, vy: 0, active: false, triggered: false },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.sunset),

  // 100: ĐẠI CHIẾN ÔNG DEV TROLL (FINAL BOSS!)
  mkSpec(100, 'boss_dev_finale', (s) => {
    s.platforms = [
      mkPlat('floor', 40, 820, 1820, 260),
      mkPlat('bstep', 500, 690, 280, 44),
      mkPlat('bstep2', 960, 660, 280, 44),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }, 165, 740, PALETTES.cosmic),
];
