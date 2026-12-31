import type { LevelPalette, LevelSpec, Platform, Spike, WorldState } from './types';

const PALETTES: LevelPalette[] = [
  { skyTop: '#38BDF8', skyBottom: '#E0F2FE', hillFar: '#60A5FA', hillMid: '#3B82F6', hillNear: '#1D4ED8', platFront: '#8C6239', platSide: '#5E4023', platTop: '#4ADE80', sunColor: '#FFE066' },
  { skyTop: '#F43F5E', skyBottom: '#FFE4E6', hillFar: '#FB7185', hillMid: '#E11D48', hillNear: '#9F1239', platFront: '#7C4D3A', platSide: '#523225', platTop: '#FACC15', sunColor: '#FEF08A' },
  { skyTop: '#8B5CF6', skyBottom: '#EDE9FE', hillFar: '#A78BFA', hillMid: '#7C3AED', hillNear: '#5B21B6', platFront: '#6D4C41', platSide: '#4E342E', platTop: '#34D399', sunColor: '#FDE68A' },
  { skyTop: '#10B981', skyBottom: '#D1FAE5', hillFar: '#34D399', hillMid: '#059669', hillNear: '#047857', platFront: '#785A46', platSide: '#523D2E', platTop: '#FBBF24', sunColor: '#FFF3B0' },
  { skyTop: '#F59E0B', skyBottom: '#FEF3C7', hillFar: '#FBBF24', hillMid: '#D97706', hillNear: '#92400E', platFront: '#5C4033', platSide: '#3E2B22', platTop: '#52D95E', sunColor: '#FFFBEB' },
];

const pickPal = (n: number): LevelPalette => PALETTES[n % PALETTES.length];

function mkPlat(id: string, x: number, y: number, w: number, h: number, kind: Platform['kind'] = 'solid', extra: Partial<Platform> = {}): Platform {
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
    revealAlpha: kind === 'invisible' ? 0.05 : 1,
    ...extra,
  };
}

function mkSpikes(prefix: string, x: number, y: number, count: number, dir: Spike['dir'] = 'up', hidden = false): Spike[] {
  const arr: Spike[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({ id: `${prefix}_${i}`, x: x + i * 44, y, w: 44, h: 50, dir, hidden, emerging: false, emerged: !hidden, extend: hidden ? 0 : 1, baseY: y });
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

export const LEVELS_151_TO_200: LevelSpec[] = [
  // 151
  mkSpec(151, 'p151_sideways_slingshot', (s) => {
    s.platforms = [mkPlat('p1', 40, 820, 480, 260), mkPlat('p2', 640, 790, 320, 60), mkPlat('p3', 1100, 820, 760, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 152
  mkSpec(152, 'p152_moon_ceiling_bounce', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260), mkPlat('ceil', 480, 90, 920, 56, 'ceiling')];
    s.spikes = mkSpikes('cs', 560, 146, 16, 'down', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 153
  mkSpec(153, 'p153_lead_boots_drop', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 440, 260),
      mkPlat('lead_1', 540, 820, 230, 56),
      mkPlat('lead_2', 840, 820, 230, 56),
      mkPlat('lead_3', 1140, 820, 230, 56),
      mkPlat('end', 1420, 820, 440, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 154
  mkSpec(154, 'p154_heartbeat_gravity', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260), mkPlat('ceil', 420, 120, 980, 56, 'ceiling')];
    s.spikes = mkSpikes('sp', 860, 770, 3, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 155
  mkSpec(155, 'p155_blink_stepping_stones', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('inv1', 540, 760, 190, 44, 'invisible'),
      mkPlat('inv2', 820, 710, 190, 44, 'invisible'),
      mkPlat('inv3', 1100, 760, 190, 44, 'invisible'),
      mkPlat('end', 1380, 820, 480, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 156
  mkSpec(156, 'p156_sky_pillar_rain', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.skyChunks = [
      { id: 'c1', x: 640, y: -120, baseY: -120, w: 140, h: 120, vy: 0, state: 'idle', warnTimer: 0, triggerX: 520, color: '#60A5FA' },
      { id: 'c2', x: 960, y: -120, baseY: -120, w: 140, h: 120, vy: 0, state: 'idle', warnTimer: 0, triggerX: 840, color: '#38BDF8' },
      { id: 'c3', x: 1260, y: -120, baseY: -120, w: 140, h: 120, vy: 0, state: 'idle', warnTimer: 0, triggerX: 1140, color: '#818CF8' },
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 157
  mkSpec(157, 'p157_rubber_slingshot_back', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 740, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 158
  mkSpec(158, 'p158_tornado_flip_wind', (s) => {
    s.platforms = [mkPlat('p1', 40, 820, 740, 260), mkPlat('p2', 940, 820, 920, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 159
  mkSpec(159, 'p159_secret_spring_ceil', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260), mkPlat('ceil', 760, 160, 520, 56, 'ceiling')];
    s.spikes = mkSpikes('cs', 800, 216, 10, 'down', false);
    s.props = [{ id: 'spr1', kind: 'spring', x: 880, y: 780, w: 92, h: 42 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 160
  mkSpec(160, 'p160_hyper_trampoline', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('bounce_1', 540, 820, 220, 56, 'solid', { topColor: '#F43F5E' }),
      mkPlat('bounce_2', 960, 820, 220, 56, 'solid', { topColor: '#F43F5E' }),
      mkPlat('end', 1360, 820, 500, 260),
    ];
    s.spikes = mkSpikes('sp', 780, 770, 4, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 161
  mkSpec(161, 'p161_superhot_spikes', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = [...mkSpikes('s1', 680, 770, 2, 'up', true), ...mkSpikes('s2', 1120, 770, 2, 'up', true)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 162
  mkSpec(162, 'p162_midair_flip_180', (s) => {
    s.platforms = [mkPlat('p1', 40, 820, 800, 260), mkPlat('p2', 960, 820, 900, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 163
  mkSpec(163, 'p163_mirror_brain_melt', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 920, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 164
  mkSpec(164, 'p164_time_rewind_prank', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1180, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 165
  mkSpec(165, 'p165_turbo_espresso', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1040, 770, 3, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 166
  mkSpec(166, 'p166_strobe_blackout', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 860, 770, 3, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 167
  mkSpec(167, 'p167_quake_tilt_world', (s) => {
    s.platforms = [mkPlat('p1', 40, 820, 780, 260), mkPlat('p2', 940, 820, 920, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 168
  mkSpec(168, 'p168_macro_zoom_panic', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = [...mkSpikes('s1', 780, 770, 2, 'up', false), ...mkSpikes('s2', 1180, 770, 2, 'up', false)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 169
  mkSpec(169, 'p169_pocket_blackhole', (s) => {
    s.platforms = [mkPlat('p1', 40, 820, 910, 260), mkPlat('p2', 1070, 820, 790, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 170
  mkSpec(170, 'p170_ghost_blink_floor', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('gh_1', 500, 820, 240, 56, 'solid', { topColor: '#A855F7' }),
      mkPlat('gh_2', 780, 820, 240, 56, 'solid', { topColor: '#A855F7' }),
      mkPlat('gh_3', 1060, 820, 240, 56, 'solid', { topColor: '#A855F7' }),
      mkPlat('end', 1340, 820, 520, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 171
  mkSpec(171, 'p171_fake_win_bait', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1080, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 172
  mkSpec(172, 'p172_midair_bsod', (s) => {
    s.platforms = [mkPlat('p1', 40, 820, 760, 260), mkPlat('p2', 940, 820, 920, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 173
  mkSpec(173, 'p173_fake_wifi_lag', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1120, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 174
  mkSpec(174, 'p174_hud_wall_charge', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 175
  mkSpec(175, 'p175_thunder_mute_bait', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 920, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 176
  mkSpec(176, 'p176_annoying_ad_popup', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1020, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 177
  mkSpec(177, 'p177_duck_captcha_run', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1100, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 178
  mkSpec(178, 'p178_password_barrier', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 179
  mkSpec(179, 'p179_update_stuck_99', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1040, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 180
  mkSpec(180, 'p180_fake_restart_dance', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 940, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 181
  mkSpec(181, 'p181_homing_slipper_storm', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'sl1', kind: 'slipper', x: 1580, y: 710, w: 78, h: 38, vx: -620, vy: 0, active: false, triggerX: 420 },
        { id: 'sl2', kind: 'slipper', x: 1780, y: 610, w: 78, h: 38, vx: -680, vy: 0, active: false, triggerX: 780 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 182
  mkSpec(182, 'p182_mosquito_ambush', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'm1', kind: 'mosquito', x: 1200, y: 520, w: 36, h: 24, vx: 0, vy: 0, active: true, phase: 0 },
        { id: 'm2', kind: 'mosquito', x: 1480, y: 460, w: 36, h: 24, vx: 0, vy: 0, active: true, phase: 1.5 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 183
  mkSpec(183, 'p183_ufo_abduction_beam', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260), mkPlat('ceil', 420, 150, 960, 56, 'ceiling')];
    s.spikes = mkSpikes('cs', 480, 206, 18, 'down', false);
    s.meta = { hazards: [{ id: 'ufo1', kind: 'ufo', x: 960, y: 310, w: 120, h: 64, vx: 0, vy: 0, active: true }] };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 184
  mkSpec(184, 'p184_piano_concert_drop', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      hazards: [
        { id: 'pn1', kind: 'piano', x: 760, y: -140, w: 130, h: 110, vx: 0, vy: 0, active: false, triggerX: 540 },
        { id: 'pn2', kind: 'piano', x: 1180, y: -140, w: 130, h: 110, vx: 0, vy: 0, active: false, triggerX: 980 },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 185
  mkSpec(185, 'p185_alarm_clock_panic', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 980, 770, 2, 'up', false);
    s.meta = { hazards: [{ id: 'al1', kind: 'alarm', x: 60, y: 740, w: 72, h: 72, vx: 280, vy: 0, active: false }] };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 186
  mkSpec(186, 'p186_bee_anti_jump_swarm', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 920, 770, 2, 'up', false);
    s.meta = { hazards: [{ id: 'b1', kind: 'bee', x: 1220, y: 420, w: 52, h: 42, vx: 0, vy: 0, active: false }] };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 187
  mkSpec(187, 'p187_giant_boulder_chase', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1060, 770, 2, 'up', false);
    s.meta = { hazards: [{ id: 'bld1', kind: 'boulder', x: -120, y: 680, w: 140, h: 140, vx: 340, vy: 0, active: false }] };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 188
  mkSpec(188, 'p188_bubble_ceiling_trap', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260), mkPlat('ceil', 520, 130, 840, 56, 'ceiling')];
    s.spikes = mkSpikes('cs', 580, 186, 16, 'down', false);
    s.props = [{ id: 'bb1', kind: 'bubble', x: 760, y: 740, w: 72, h: 72 }];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 189
  mkSpec(189, 'p189_pulsing_lava_floor', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 190
  mkSpec(190, 'p190_cement_conveyor_hell', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1100, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 191
  mkSpec(191, 'p191_toilet_monster_combo', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260), mkPlat('step', 1240, 680, 190, 44)];
    s.decoyDoor = { x: 960, y: 675, w: 112, h: 145, revealed: false, kind: 'brick' };
    s.goal = { x: 1580, y: 665, w: 128, h: 155, baseX: 1580, baseY: 665, morphsToToilet: true, isToilet: false };
  }),
  // 192
  mkSpec(192, 'p192_quantum_bridge_sprint', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('qA_1', 500, 780, 210, 50, 'solid', { topColor: '#EF4444' }),
      mkPlat('qB_1', 750, 720, 210, 50, 'solid', { topColor: '#3B82F6' }),
      mkPlat('qA_2', 1000, 780, 210, 50, 'solid', { topColor: '#EF4444' }),
      mkPlat('qB_2', 1250, 720, 210, 50, 'solid', { topColor: '#3B82F6' }),
      mkPlat('end', 1480, 820, 380, 260),
    ];
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 193
  mkSpec(193, 'p193_portal_double_loop', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 920, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 194
  mkSpec(194, 'p194_triple_mirage_race', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.meta = {
      mirageDoors: [
        { x: 760, y: 675, w: 112, h: 145, faded: false },
        { x: 1120, y: 675, w: 112, h: 145, faded: false },
      ],
    };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 195: Chữ chạy cuối phim giả + tảng đá lăn bất ngờ!
  mkSpec(195, 'finale195_fake_end_credits', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 1020, 770, 2, 'up', false);
    s.meta = { hazards: [{ id: 'f195_b', kind: 'boulder', x: -120, y: 680, w: 140, h: 140, vx: 410, vy: 0, active: false }] };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 196: Đại tiệc vũ trường trọng lực + cửa gạch giả!
  mkSpec(196, 'finale196_gravity_disco', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 620, 260),
      mkPlat('disco_pad', 720, 820, 320, 56, 'solid', { topColor: '#EC4899' }),
      mkPlat('end', 1100, 820, 760, 260),
    ];
    s.decoyDoor = { x: 1240, y: 675, w: 112, h: 145, revealed: false, kind: 'brick' };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 197: Bộ ba ác mộng — Chó sủa + Dép tổ ong + Cầu sập domino!
  mkSpec(197, 'finale197_boss_rush_trio', (s) => {
    s.platforms = [
      mkPlat('p1', 40, 820, 420, 260),
      mkPlat('dom_1', 490, 820, 200, 56),
      mkPlat('dom_2', 720, 820, 200, 56),
      mkPlat('dom_3', 950, 820, 200, 56),
      mkPlat('end', 1180, 820, 680, 260),
    ];
    s.dog = { active: false, triggered: false, triggerX: 460, x: 1420, y: 760, w: 72, h: 60, vx: -520, barkTimer: 0, walkDist: 0 };
    s.meta = { hazards: [{ id: 'f197_sl', kind: 'slipper', x: 1660, y: 690, w: 78, h: 38, vx: -620, vy: 0, active: false, triggerX: 760 }] };
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 198: Thực tại vỡ vụn — BSOD -> Mẹ gọi -> Cửa co rúm!
  mkSpec(198, 'finale198_broken_reality', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.spikes = mkSpikes('sp', 980, 770, 2, 'up', false);
    s.goal = { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 };
  }),
  // 199: Ông Dev Troll Hồi Sinh 2.0 (4 HP)!
  mkSpec(199, 'finale199_dev_revenge', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1690, y: 675, w: 112, h: 145, baseX: 1690, baseY: 675 };
  }),
  // 200: ĐẠI KẾT CỤC MÀN 200 — SIÊU LẦY LỘI 3 PHA!
  mkSpec(200, 'finale200_ultimate_troll_crown', (s) => {
    s.platforms = [mkPlat('floor', 40, 820, 1820, 260)];
    s.goal = { x: 1580, y: 675, w: 112, h: 145, baseX: 1580, baseY: 675 };
  }),
];
