import { LEVEL_DIFFICULTY } from './difficulty';
import { LEVELS_51_TO_100 } from './levels51to100';
import { LEVELS_101_TO_150 } from './levels101to150';
import { LEVELS_151_TO_200 } from './levels151to200';
import { applyUniqueLevelVariant, computeUniqueVariantSlots } from './levelVariety';
import type { LevelPalette, LevelSpec, Platform, Spike, WorldState } from './types';

function mkPlat(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: Platform['kind'] = 'solid',
  extra: Partial<Platform> = {}
): Platform {
  return {
    id,
    x,
    y,
    w,
    h,
    baseX: x,
    baseY: y,
    kind,
    collapsing: false,
    collapsed: false,
    vy: 0,
    revealAlpha: kind === 'invisible' ? 0.04 : 1,
    ...extra,
  };
}

function mkSpikes(
  idPrefix: string,
  startX: number,
  y: number,
  count: number,
  dir: Spike['dir'] = 'up',
  hidden = false,
  triggerX?: number
): Spike[] {
  const arr: Spike[] = [];
  const sw = 44;
  const sh = 50;
  for (let i = 0; i < count; i++) {
    arr.push({
      id: `${idPrefix}_${i}`,
      x: startX + i * sw,
      y,
      w: sw,
      h: sh,
      dir,
      hidden,
      emerging: false,
      emerged: !hidden,
      triggerX: triggerX ?? startX - 150,
      triggerRange: 260,
      extend: hidden ? 0 : 1,
      baseY: y,
    });
  }
  return arr;
}

const PALETTES: Record<string, LevelPalette> = {
  sunny: {
    skyTop: '#4FAFFF',
    skyBottom: '#DDF4FF',
    hillFar: '#93D2FA',
    hillMid: '#68B89E',
    hillNear: '#4CA373',
    platFront: '#8C6239',
    platSide: '#6B4727',
    platTop: '#4ADE80',
    sunColor: '#FFE169',
  },
  sunset: {
    skyTop: '#FF7E5F',
    skyBottom: '#FFE4B5',
    hillFar: '#E69F87',
    hillMid: '#C96F6B',
    hillNear: '#8F4C5D',
    platFront: '#6E504B',
    platSide: '#4E3733',
    platTop: '#FBBF24',
    sunColor: '#FFF3B0',
  },
  mint: {
    skyTop: '#38B2AC',
    skyBottom: '#D5F5F0',
    hillFar: '#81E6D9',
    hillMid: '#4FD1C5',
    hillNear: '#319795',
    platFront: '#5A6778',
    platSide: '#3E4856',
    platTop: '#68D391',
    sunColor: '#FEF08A',
  },
  berry: {
    skyTop: '#FF9A9E',
    skyBottom: '#FFF1F2',
    hillFar: '#FECDD3',
    hillMid: '#F472B6',
    hillNear: '#BE185D',
    platFront: '#6D4C6E',
    platSide: '#4C334D',
    platTop: '#FDE047',
    sunColor: '#FFFFFF',
  },
  skyfall: {
    skyTop: '#3B82F6',
    skyBottom: '#DBEAFE',
    hillFar: '#93C5FD',
    hillMid: '#60A5FA',
    hillNear: '#2563EB',
    platFront: '#475569',
    platSide: '#334155',
    platTop: '#38BDF8',
    sunColor: '#FDE68A',
  },
  ice: {
    skyTop: '#67E8F9',
    skyBottom: '#ECFEFF',
    hillFar: '#A5F3FC',
    hillMid: '#22D3EE',
    hillNear: '#0891B2',
    platFront: '#64748B',
    platSide: '#334155',
    platTop: '#E0F2FE',
    sunColor: '#FFFFFF',
  },
};

const PAL_KEYS = Object.keys(PALETTES);
const pickPal = (id: number) => PALETTES[PAL_KEYS[id % PAL_KEYS.length]];

export const LEVELS: LevelSpec[] = [
  // ======================= 15 MÀN GỐC (ĐÃ ẨN GỢI Ý BẪY) =======================
  {
    id: 1,
    title: 'Màn 1',
    shortName: '1',
    trapId: 'collapse_floor',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('start', 40, 820, 440, 260, 'solid'),
        mkPlat('c1', 540, 820, 230, 62, 'collapse', { collapseDelay: 0.14 }),
        mkPlat('c2', 850, 770, 220, 62, 'collapse', { collapseDelay: 0.12 }),
        mkPlat('c3', 1150, 720, 220, 62, 'collapse', { collapseDelay: 0.12 }),
        mkPlat('end', 1460, 780, 400, 300, 'solid'),
      ];
      s.signs = [
        { x: 265, y: 820, text: 'CỨ CHẠY ĐI', subText: 'An toàn 100%*', arrowDir: 'right', color: '#FFE169' },
      ];
      s.goal = { x: 1650, y: 635, w: 112, h: 145, baseX: 1650, baseY: 635 };
    },
  },
  {
    id: 2,
    title: 'Màn 2',
    shortName: '2',
    trapId: 'surprise_spikes',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor1', 60, 820, 1780, 260, 'solid'),
        mkPlat('step', 820, 640, 240, 48, 'solid'),
      ];
      s.spikes = [
        ...mkSpikes('sp1', 560, 770, 2, 'up', true, 410),
        ...mkSpikes('sp2', 900, 770, 3, 'up', true, 760),
        ...mkSpikes('sp3', 1320, 770, 2, 'up', true, 1180),
      ];
      s.signs = [
        { x: 350, y: 820, text: 'ĐƯỜNG PHẲNG', subText: 'Chả có gì đâu', arrowDir: 'right', color: '#4ADE80' },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 3,
    title: 'Màn 3',
    shortName: '3',
    trapId: 'runaway_door',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 60, 820, 1800, 260, 'solid')];
      s.spikes = [...mkSpikes('sp', 720, 770, 2, 'up', false)];
      s.goal = {
        x: 960,
        y: 675,
        w: 112,
        h: 145,
        baseX: 960,
        baseY: 675,
        runsAway: true,
        runCount: 0,
        maxRuns: 3,
        running: false,
        vx: 0,
        legPhase: 0,
      };
    },
  },
  {
    id: 4,
    title: 'Màn 4',
    shortName: '4',
    trapId: 'inflate_coin',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 60, 820, 560, 260, 'solid'),
        mkPlat('p2', 740, 820, 460, 260, 'solid'),
        mkPlat('p3', 1320, 820, 520, 260, 'solid'),
      ];
      s.coins = [
        { id: 'c1', x: 645, y: 635, w: 64, h: 64, collected: false, trollInflate: true, bobPhase: 0 },
        { id: 'c2', x: 960, y: 710, w: 64, h: 64, collected: false, trollInflate: true, bobPhase: 1.4 },
        { id: 'c3', x: 1230, y: 620, w: 64, h: 64, collected: false, trollInflate: true, bobPhase: 2.8 },
      ];
      s.signs = [
        { x: 420, y: 820, text: 'ĂN XU ĐI!', subText: '+999 điểm?', arrowDir: 'right', color: '#FFD43B' },
      ];
      s.goal = { x: 1620, y: 675, w: 112, h: 145, baseX: 1620, baseY: 675 };
    },
  },
  {
    id: 5,
    title: 'Màn 5',
    shortName: '5',
    trapId: 'lying_sign',
    spawnX: 170,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 60, 820, 420, 260, 'solid'),
        mkPlat('inv1', 590, 740, 220, 44, 'invisible'),
        mkPlat('inv2', 900, 670, 220, 44, 'invisible'),
        mkPlat('inv3', 1200, 720, 220, 44, 'invisible'),
        mkPlat('end', 1500, 820, 360, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('pit_sp', 500, 975, 22, 'up', false)];
      s.signs = [
        { x: 410, y: 820, text: 'NHẢY Ở ĐÂY', subText: 'Đường tắt VIP', arrowDir: 'down', color: '#FF5C5C' },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 6,
    title: 'Màn 6',
    shortName: '6',
    trapId: 'reverse_gravity',
    spawnX: 170,
    spawnY: 740,
    palette: PALETTES.skyfall,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('start', 60, 820, 460, 260, 'solid'),
        mkPlat('ceil_safe', 600, 140, 640, 68, 'ceiling'),
        mkPlat('end', 1280, 820, 560, 260, 'solid'),
      ];
      s.spikes = [
        ...mkSpikes('ceil_sp', 620, 208, 2, 'down', false),
        ...mkSpikes('ceil_sp2', 1020, 208, 2, 'down', false),
      ];
      s.signs = [{ x: 380, y: 820, text: 'VÙNG LẠ', subText: 'Cẩn thận đầu', arrowDir: 'up', color: '#38BDF8' }];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 7,
    title: 'Màn 7',
    shortName: '7',
    trapId: 'falling_hud',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 60, 820, 1800, 260, 'solid')];
      s.fallingHud = {
        active: true,
        triggered: false,
        triggerX: 600,
        x: 690,
        y: 38,
        w: 230,
        h: 108,
        vy: 0,
        warnTimer: 0,
        fallen: false,
        rot: 0,
      };
      s.spikes = [...mkSpikes('sp', 1180, 770, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 8,
    title: 'Màn 8',
    shortName: '8',
    trapId: 'flip_world',
    spawnX: 170,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 60, 820, 520, 260, 'solid'),
        mkPlat('p2', 690, 760, 420, 62, 'solid'),
        mkPlat('p3', 1240, 820, 600, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('sp1', 860, 710, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 9,
    title: 'Màn 9',
    shortName: '9',
    trapId: 'fake_skip',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 60, 820, 540, 260, 'solid'),
        mkPlat('p2', 740, 740, 280, 58, 'solid'),
        mkPlat('p3', 1150, 820, 690, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('sp1', 1280, 770, 2, 'up', false)];
      s.fakeSkipVisible = true;
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 10,
    title: 'Màn 10',
    shortName: '10',
    trapId: 'firework_trap',
    spawnX: 170,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 60, 820, 1800, 260, 'solid'),
        mkPlat('dodge', 1120, 620, 220, 44, 'solid'),
      ];
      s.goal = { x: 1580, y: 675, w: 112, h: 145, baseX: 1580, baseY: 675, triggersFireworkTrap: true };
    },
  },
  {
    id: 11,
    title: 'Màn 11',
    shortName: '11',
    trapId: 'reverse_exit',
    spawnX: 470,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.worldMinX = -460;
      s.platforms = [
        mkPlat('secret_left', -460, 820, 1200, 260, 'solid'),
        mkPlat('fake_right', 1620, 820, 280, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('imposs', 740, 960, 20, 'up', false)];
      s.signs = [
        { x: 640, y: 820, text: 'NHẢY XA 999M', subText: 'Cố lên nhé →', arrowDir: 'right', color: '#FF5C5C' },
        { x: -160, y: 820, text: 'KHÔN ĐẤY!', subText: 'Cửa thật đây nè', arrowDir: 'left', color: '#4ADE80' },
      ];
      s.goal = { x: -360, y: 675, w: 112, h: 145, baseX: -360, baseY: 675, isSecretBack: true };
    },
  },
  {
    id: 12,
    title: 'Màn 12',
    shortName: '12',
    trapId: 'fake_lag',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.skyfall,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 60, 820, 660, 260, 'solid'),
        mkPlat('p2', 880, 820, 490, 260, 'solid'),
        mkPlat('p3', 1490, 820, 370, 260, 'solid'),
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 13,
    title: 'Màn 13',
    shortName: '13',
    trapId: 'falling_sky',
    spawnX: 170,
    spawnY: 740,
    palette: PALETTES.skyfall,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 60, 820, 1800, 260, 'solid')];
      s.skyChunks = [
        { id: 'k1', x: 520, y: 0, w: 160, h: 110, baseY: 0, vy: 0, state: 'idle', warnTimer: 0, triggerX: 330, color: '#60A5FA' },
        { id: 'k2', x: 840, y: 0, w: 180, h: 120, baseY: 0, vy: 0, state: 'idle', warnTimer: 0, triggerX: 640, color: '#3B82F6' },
        { id: 'k3', x: 1180, y: 0, w: 170, h: 110, baseY: 0, vy: 0, state: 'idle', warnTimer: 0, triggerX: 980, color: '#93C5FD' },
        { id: 'k4', x: 1430, y: 0, w: 130, h: 100, baseY: 0, vy: 0, state: 'idle', warnTimer: 0, triggerX: 1230, color: '#60A5FA' },
      ];
      s.goal = { x: 1660, y: 675, w: 112, h: 145, baseX: 1660, baseY: 675 };
    },
  },
  {
    id: 14,
    title: 'Màn 14',
    shortName: '14',
    trapId: 'evil_clone',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 60, 820, 1800, 260, 'solid')];
      s.evilClone = {
        x: 1580,
        y: 740,
        w: 62,
        h: 78,
        vx: -540,
        vy: 0,
        active: false,
        triggered: false,
        triggerX: 430,
        walkDist: 0,
        facing: -1,
        onGround: true,
      };
      s.spikes = [...mkSpikes('sp', 860, 770, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  {
    id: 15,
    title: 'Màn 15',
    shortName: '15',
    trapId: 'monster_door',
    spawnX: 180,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 60, 820, 1800, 260, 'solid'),
        mkPlat('boost', 1120, 660, 200, 44, 'solid'),
      ];
      s.signs = [
        { x: 1200, y: 660, text: 'NHẢY LÊN!', arrowDir: 'up', color: '#FACC15' },
      ];
      s.goal = {
        x: 1500,
        y: 625,
        w: 160,
        h: 195,
        baseX: 1500,
        baseY: 625,
        isMonster: true,
        monsterOpen: 0,
        monsterActive: false,
      };
    },
  },

  // ======================= 35 MÀN BỰA MỚI (MÀN 16 -> MÀN 50) =======================
  // 16: Vũng nước trượt chân ngã dập mặt xuống hố
  {
    id: 16,
    title: 'Màn 16',
    shortName: '16',
    trapId: 'puddle_slip',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.ice,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 1080, 260, 'solid'),
        mkPlat('p2', 1320, 820, 540, 260, 'solid'),
      ];
      s.props = [
        { id: 'pud1', kind: 'puddle', x: 520, y: 808, w: 190, h: 24 },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 17: Cánh cửa biến thành cái bồn cầu xả nước trôi mất
  {
    id: 17,
    title: 'Màn 17',
    shortName: '17',
    trapId: 'toilet_door',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1820, 260, 'solid'),
        mkPlat('step', 1200, 680, 190, 44, 'solid'),
      ];
      s.goal = { x: 1560, y: 665, w: 128, h: 155, baseX: 1560, baseY: 665, morphsToToilet: true, isToilet: false };
    },
  },
  // 18: Bàn tay khổng lồ từ trên trời thò xuống búng bay
  {
    id: 18,
    title: 'Màn 18',
    shortName: '18',
    trapId: 'giant_hand',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.skyHand = { active: true, triggered: false, triggerX: 640, x: 960, y: -120, phase: 'idle', timer: 0, kind: 'hand' };
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 19: Ớt cay xì khói tai bay lên trần đụng gai
  {
    id: 19,
    title: 'Màn 19',
    shortName: '19',
    trapId: 'chili_pepper',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1820, 260, 'solid'),
        mkPlat('ceil', 540, 120, 760, 56, 'ceiling'),
      ];
      s.spikes = [...mkSpikes('csp', 600, 176, 14, 'down', false)];
      s.props = [{ id: 'ch1', kind: 'chili', x: 760, y: 742, w: 58, h: 58 }];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 20: Nút NHẢY bỏ chạy khỏi ngón tay 4s
  {
    id: 20,
    title: 'Màn 20',
    shortName: '20',
    trapId: 'runaway_jump_btn',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.spikes = [...mkSpikes('sp', 1120, 770, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 21: Chó nhỏ chạy theo sủa làm giật mình nhảy ngược
  {
    id: 21,
    title: 'Màn 21',
    shortName: '21',
    trapId: 'barking_dog',
    spawnX: 280,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 180, 820, 1680, 260, 'solid'),
      ];
      s.dog = { active: false, triggered: false, triggerX: 600, x: 1320, y: 760, w: 72, h: 60, vx: -580, barkTimer: 0, walkDist: 0 };
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 22: Cúp điện đột ngột ("Quên đóng tiền điện")
  {
    id: 22,
    title: 'Màn 22',
    shortName: '22',
    trapId: 'blackout_spikes',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.skyfall,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.spikes = [...mkSpikes('sp', 880, 770, 3, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 23: Cửa mở ra bức tường gạch "Ngố lắm haha, mời đi lối khác"
  {
    id: 23,
    title: 'Màn 23',
    shortName: '23',
    trapId: 'brick_wall_door',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1820, 260, 'solid'),
        mkPlat('top_p', 1240, 560, 440, 52, 'solid'),
      ];
      s.decoyDoor = { x: 1200, y: 675, w: 112, h: 145, revealed: false, kind: 'brick' };
      s.goal = { x: 1520, y: 415, w: 112, h: 145, baseX: 1520, baseY: 415 };
    },
  },
  // 24: Béo phì dần theo bước đi rồi lăn xuống vực
  {
    id: 24,
    title: 'Màn 24',
    shortName: '24',
    trapId: 'growing_fat',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 1140, 260, 'solid'),
        mkPlat('p2', 1320, 820, 540, 260, 'solid'),
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 25: Giả vờ hết pin / sập nguồn đen màn hình 3s
  {
    id: 25,
    title: 'Màn 25',
    shortName: '25',
    trapId: 'fake_low_battery',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 820, 260, 'solid'),
        mkPlat('p2', 1020, 820, 840, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('sp', 1280, 770, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 26: Ăn đậu đánh rắm bay quá lố vào gai
  {
    id: 26,
    title: 'Màn 26',
    shortName: '26',
    trapId: 'fart_boost',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [{ id: 'bn1', kind: 'bean', x: 640, y: 742, w: 56, h: 56 }];
      s.spikes = [...mkSpikes('sp', 1360, 770, 3, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 27: Vỏ chuối quay xe
  {
    id: 27,
    title: 'Màn 27',
    shortName: '27',
    trapId: 'banana_peel',
    spawnX: 240,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 180, 820, 1680, 260, 'solid')];
      s.props = [
        { id: 'ba1', kind: 'banana', x: 660, y: 768, w: 62, h: 52 },
        { id: 'ba2', kind: 'banana', x: 1180, y: 768, w: 62, h: 52 },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 28: Sàn thắng giả sập bẫy
  {
    id: 28,
    title: 'Màn 28',
    shortName: '28',
    trapId: 'fake_victory_floor',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 560, 260, 'solid'),
        mkPlat('fake', 700, 820, 440, 62, 'collapse', { collapseDelay: 0.08 }),
        mkPlat('end', 1300, 740, 560, 340, 'solid'),
      ];
      s.signs = [{ x: 920, y: 820, text: 'CHIẾN THẮNG', subText: 'Đứng đây nè!', arrowDir: 'down', color: '#FFD43B' }];
      s.goal = { x: 1640, y: 595, w: 112, h: 145, baseX: 1640, baseY: 595 };
    },
  },
  // 29: Lò xo bắn lên nóc nhà đụng gai
  {
    id: 29,
    title: 'Màn 29',
    shortName: '29',
    trapId: 'spring_ceiling',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.skyfall,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1820, 260, 'solid'),
        mkPlat('ceil', 640, 120, 480, 56, 'ceiling'),
      ];
      s.spikes = [...mkSpikes('csp', 680, 176, 9, 'down', false)];
      s.props = [{ id: 'spr', kind: 'spring', x: 820, y: 778, w: 100, h: 42 }];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 30: Gối ngủ gây mê + đá lăn
  {
    id: 30,
    title: 'Màn 30',
    shortName: '30',
    trapId: 'sleepy_nap',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [
        { id: 'pil', kind: 'pillow', x: 740, y: 760, w: 96, h: 60 },
        { id: 'anv', kind: 'gift_anvil', x: 750, y: 120, w: 92, h: 86, active: false },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 31: Nam châm hút về phía gai
  {
    id: 31,
    title: 'Màn 31',
    shortName: '31',
    trapId: 'magnet_spikes',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [{ id: 'mag', kind: 'magnet', x: 980, y: 660, w: 80, h: 90 }];
      s.spikes = [...mkSpikes('sp', 880, 770, 3, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 32: Quạt máy thổi bay ngược
  {
    id: 32,
    title: 'Màn 32',
    shortName: '32',
    trapId: 'wind_fan',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.ice,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 120, 820, 1740, 260, 'solid'),
      ];
      s.props = [{ id: 'fan', kind: 'fan', x: 1460, y: 650, w: 86, h: 170, active: false }];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 33: Thuốc thu nhỏ thành con kiến
  {
    id: 33,
    title: 'Màn 33',
    shortName: '33',
    trapId: 'tiny_player',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1280, 260, 'solid'),
        mkPlat('high', 1420, 620, 440, 460, 'solid'),
      ];
      s.props = [{ id: 'pot', kind: 'potion_shrink', x: 740, y: 742, w: 58, h: 72 }];
      s.goal = { x: 1640, y: 475, w: 112, h: 145, baseX: 1640, baseY: 475 };
    },
  },
  // 34: Chiếc giày size 500 giẫm bẹp
  {
    id: 34,
    title: 'Màn 34',
    shortName: '34',
    trapId: 'giant_boot',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.skyHand = { active: true, triggered: false, triggerX: 540, x: 960, y: -150, phase: 'idle', timer: 0, kind: 'boot' };
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 35: Hai cánh cửa song sinh
  {
    id: 35,
    title: 'Màn 35',
    shortName: '35',
    trapId: 'clone_door',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.decoyDoor = { x: 1160, y: 675, w: 112, h: 145, revealed: false, kind: 'boom' };
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 36: Hộp quà thả đe sắt 100 tấn
  {
    id: 36,
    title: 'Màn 36',
    shortName: '36',
    trapId: 'confetti_anvil',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [
        { id: 'ga1', kind: 'gift_anvil', x: 640, y: 120, w: 96, h: 86, active: false },
        { id: 'ga2', kind: 'gift_anvil', x: 1140, y: 120, w: 96, h: 86, active: false },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 37: Sàn băng siêu trơn
  {
    id: 37,
    title: 'Màn 37',
    shortName: '37',
    trapId: 'ice_slide',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.ice,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 620, 260, 'solid'),
        mkPlat('p2', 820, 790, 420, 290, 'solid'),
        mkPlat('p3', 1380, 820, 480, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('sp', 980, 740, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 38: Trạm thu phí 500k
  {
    id: 38,
    title: 'Màn 38',
    shortName: '38',
    trapId: 'tax_collector',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [
        { id: 't1', kind: 'toll', x: 760, y: 690, w: 46, h: 130, label: '500K' },
        { id: 't2', kind: 'toll', x: 1240, y: 690, w: 46, h: 130, label: '500K' },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 39: Cửa nhảy tưng tưng
  {
    id: 39,
    title: 'Màn 39',
    shortName: '39',
    trapId: 'bouncing_goal',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.spikes = [...mkSpikes('sp', 740, 770, 2, 'up', false)];
      s.goal = { x: 1580, y: 675, w: 112, h: 145, baseX: 1675, baseY: 675, bounces: true };
      s.goal.x = 1580;
    },
  },
  // 40: Gai xốp mềm xèo (vô hại!)
  {
    id: 40,
    title: 'Màn 40',
    shortName: '40',
    trapId: 'fake_spikes',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.spikes = [...mkSpikes('foam', 620, 770, 12, 'up', false)];
      s.coins = [
        { id: 'c_trap', x: 860, y: 540, w: 68, h: 68, collected: false, trollInflate: true, bobPhase: 0 },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 41: Động đất rung lắc sập cầu giữa
  {
    id: 41,
    title: 'Màn 41',
    shortName: '41',
    trapId: 'quake_floor',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 480, 260, 'solid'),
        mkPlat('c1', 600, 820, 260, 62, 'collapse', { collapseDelay: 0.16 }),
        mkPlat('c2', 960, 760, 260, 62, 'collapse', { collapseDelay: 0.14 }),
        mkPlat('end', 1340, 820, 520, 260, 'solid'),
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 42: Đảo ngược hướng chạy
  {
    id: 42,
    title: 'Màn 42',
    shortName: '42',
    trapId: 'reverse_controls',
    spawnX: 380,
    spawnY: 740,
    palette: PALETTES.skyfall,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 180, 820, 1680, 260, 'solid'),
      ];
      s.spikes = [...mkSpikes('sp', 860, 770, 2, 'up', false)];
      s.signs = [{ x: 520, y: 820, text: '← ĐI NGƯỢC!', arrowDir: 'left', color: '#A855F7' }];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 43: Bong bóng xà phòng nhốt bay lên trần gai
  {
    id: 43,
    title: 'Màn 43',
    shortName: '43',
    trapId: 'bubble_trap',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.ice,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1820, 260, 'solid'),
        mkPlat('ceil', 540, 120, 720, 54, 'ceiling'),
      ];
      s.spikes = [...mkSpikes('csp', 580, 174, 14, 'down', false)];
      s.props = [{ id: 'bub', kind: 'bubble', x: 760, y: 720, w: 86, h: 86 }];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 44: Biển CẤM NHẢY!
  {
    id: 44,
    title: 'Màn 44',
    shortName: '44',
    trapId: 'mirror_twin_sign',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunny,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 660, 260, 'solid'),
        mkPlat('p2', 850, 820, 1010, 260, 'solid'),
      ];
      s.signs = [
        { x: 520, y: 820, text: 'CẤM NHẢY!', subText: 'Phạt 2 triệu', arrowDir: 'down', color: '#FF4D5A' },
      ];
      s.spikes = [...mkSpikes('sp', 1200, 770, 2, 'up', false)];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 45: Cửa đích rơi từ trên trời xuống
  {
    id: 45,
    title: 'Màn 45',
    shortName: '45',
    trapId: 'falling_door',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.mint,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.goal = { x: 1520, y: 80, w: 112, h: 145, baseX: 1520, baseY: 675, dropsDown: true, dropped: false, vy: 0 };
    },
  },
  // 46: Miếng pizza cám dỗ -> nổ tung
  {
    id: 46,
    title: 'Màn 46',
    shortName: '46',
    trapId: 'pizza_trap',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.sunset,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [
        { id: 'pz1', kind: 'pizza', x: 660, y: 748, w: 72, h: 66 },
        { id: 'pz2', kind: 'pizza', x: 1160, y: 748, w: 72, h: 66 },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 47: Đèn vũ trường quay cuồng
  {
    id: 47,
    title: 'Màn 47',
    shortName: '47',
    trapId: 'disco_flash',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('p1', 40, 820, 420, 260, 'solid'),
        mkPlat('m1', 560, 720, 240, 52, 'moving', { moveAmpY: 95, moveSpeed: 3.1, phase: 0 }),
        mkPlat('m2', 940, 680, 240, 52, 'moving', { moveAmpY: 110, moveSpeed: 3.6, phase: 1.5 }),
        mkPlat('end', 1320, 820, 540, 260, 'solid'),
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 48: Tường kính vô hình cốc đầu
  {
    id: 48,
    title: 'Màn 48',
    shortName: '48',
    trapId: 'invisible_wall_bonk',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.ice,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.props = [
        { id: 'gw1', kind: 'glass_wall', x: 760, y: 650, w: 30, h: 170 },
        { id: 'gw2', kind: 'glass_wall', x: 1220, y: 650, w: 30, h: 170 },
      ];
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 49: Mèo đuổi tia laser vồ ngang (đừng nhảy!)
  {
    id: 49,
    title: 'Màn 49',
    shortName: '49',
    trapId: 'cat_laser',
    spawnX: 165,
    spawnY: 740,
    palette: PALETTES.berry,
    setup(s: WorldState) {
      s.platforms = [mkPlat('floor', 40, 820, 1820, 260, 'solid')];
      s.skyHand = { active: true, triggered: false, triggerX: 520, x: 1960, y: 540, phase: 'idle', timer: 0, kind: 'cat_paw' };
      s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
    },
  },
  // 50: Đại tiệc troll cuối!
  {
    id: 50,
    title: 'Màn 50',
    shortName: '50',
    trapId: 'grand_troll_finale',
    spawnX: 165,
    spawnY: 740,
    palette: pickPal(50),
    setup(s: WorldState) {
      s.platforms = [
        mkPlat('floor', 40, 820, 1820, 260, 'solid'),
        mkPlat('step', 1020, 640, 220, 44, 'solid'),
      ];
      s.decoyDoor = { x: 960, y: 675, w: 112, h: 145, revealed: false, kind: 'brick' };
      s.fakeSkipVisible = true;
      s.goal = {
        x: 1500,
        y: 625,
        w: 160,
        h: 195,
        baseX: 1500,
        baseY: 625,
        isMonster: true,
        monsterOpen: 0,
        monsterActive: false,
      };
    },
  },
  ...LEVELS_51_TO_100,
  ...LEVELS_101_TO_150,
  ...LEVELS_151_TO_200,
].map((lvl) => ({
  ...lvl,
  difficulty: LEVEL_DIFFICULTY[lvl.id] ?? 'easy',
}));

const UNIQUE_VARIANT_SLOTS = computeUniqueVariantSlots(LEVELS);

for (const lvl of LEVELS) {
  const slot = UNIQUE_VARIANT_SLOTS[lvl.id] ?? 0;
  if (slot > 0) {
    const baseSetup = lvl.setup;
    lvl.setup = (s: WorldState) => {
      baseSetup(s);
      applyUniqueLevelVariant(lvl.id, s, slot);
    };
  }
}

export function getLevelById(id: number): LevelSpec {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
