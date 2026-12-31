import { isGiantLevel } from './giantComedy';
import { getTrapModule } from './trapLibrary';
import type { LevelSpec, Platform, WorldState } from './types';

export type TrapGroup6 = 'terrain' | 'giant' | 'item' | 'visual' | 'goal' | 'psych';

export const TRAP_GROUPS_6: readonly TrapGroup6[] = [
  'terrain',
  'giant',
  'item',
  'visual',
  'goal',
  'psych',
];

export const TRAP_GROUP_LABELS: Record<TrapGroup6, string> = {
  terrain: 'Địa hình lật mặt',
  giant: 'Người Khổng Lồ Tấu Hài',
  item: 'Vật phẩm báo thủ',
  visual: 'Thị giác & Âm thanh',
  goal: 'Cửa đích lầy lội',
  psych: 'Tâm lý ngược & Phá giao diện UI',
};

/**
 * Override tinh chỉnh để 200 màn phân bổ cân đối vào đúng 6 nhóm bẫy người dùng yêu cầu:
 * - terrain: địa hình lật mặt (sàn sập, bệ đẩy, tường giả, trọng lực đảo ngược)
 * - ui: phá vỡ giao diện UI (nút nhảy chạy trốn, thanh đếm rơi đè, bảng thông báo giả)
 * - item: vật phẩm báo thủ (xu biến khổng lồ, ớt bay lên trần, vỏ chuối trượt)
 * - visual: thao túng thị giác & âm thanh (cúp điện, xoay ngược màn hình, giả lag đứng hình)
 * - goal: cửa đích lầy lội (cửa mọc chân chạy, cửa quái vật, cửa giả đi lùi xoay tên lửa)
 * - psych: tâm lý ngược (biển chỉ dẫn lừa, đứng yên mới qua, đảo ngược phản xạ)
 */
const GROUP_OVERRIDES: Record<number, TrapGroup6> = {
  // Visual: giả lag, sập nguồn giả, cúp điện, vũ trường, zoom, lật gương
  12: 'visual',
  25: 'visual',
  47: 'visual',
  57: 'visual',
  63: 'visual',
  93: 'visual',
  126: 'visual',
  140: 'visual',
  141: 'visual',
  162: 'visual',
  163: 'visual',
  166: 'visual',
  167: 'visual',
  168: 'visual',
  196: 'visual',

  // Toàn bộ 38 màn UI cũ được chuyển nguyên vẹn sang Nhóm 6 (psych)
  124: 'psych',

  // Item: biến khổng lồ, teo nhỏ, espresso tăng tốc bất thường
  24: 'item',
  134: 'item',
  135: 'item',
  165: 'item',

  // Psych: đảo ngược điều khiển, đứng yên dừng thời gian, cấm nhảy, dejavu, moonwalk, tua ngược
  42: 'psych',
  52: 'psych',
  62: 'psych',
  99: 'psych',
  127: 'psych',
  164: 'psych',
};

export function getLevelTrapGroupByMeta(
  levelId: number,
  category: string
): TrapGroup6 {
  // Nhóm 2 MỚI: 34 màn Người Khổng Lồ Tấu Hài & Bẫy Mùi Hương
  if (isGiantLevel(levelId)) return 'giant';

  const override = GROUP_OVERRIDES[levelId];
  if (override) return override;

  switch (category) {
    case 'goal':
      return 'goal';
    case 'ui':
    case 'meta':
    case 'entity':
      // Chuyển toàn bộ 38 màn UI cũ vào Nhóm 6 cùng bẫy tâm lý ngược
      return 'psych';
    case 'item':
      return 'item';
    case 'camera':
      return 'visual';
    case 'floor':
    case 'spike':
    case 'physics':
    default:
      return 'terrain';
  }
}

export function getLevelTrapGroup(levelId: number, levels: readonly LevelSpec[]): TrapGroup6 {
  const spec = levels.find((l) => l.id === levelId);
  if (!spec) return 'terrain';
  const cat = getTrapModule(spec.trapId).category;
  return getLevelTrapGroupByMeta(levelId, cat);
}

/** Precomputed lookup table mapping levelId -> TrapGroup6 (hydrated from levels). */
export function buildGroupLookup(levels: readonly LevelSpec[]): Map<number, TrapGroup6> {
  const map = new Map<number, TrapGroup6>();
  for (const lv of levels) {
    const cat = getTrapModule(lv.trapId).category;
    map.set(lv.id, getLevelTrapGroupByMeta(lv.id, cat));
  }
  return map;
}

function shuffleArray<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Xếp thứ tự 200 màn sao cho:
 * 1. Đan xen liên tục giữa 6 nhóm bẫy (không bao giờ có 2 màn liên tiếp cùng nhóm).
 * 2. Khi count >= 200, giữ nguyên Boss Màn 100 và Đại Kết Cục Màn 200 ở đúng mốc 100 và 200.
 * 3. Hỗ trợ xáo trộn ngẫu nhiên (Fisher-Yates theo từng nhóm + chọn luân phiên có trọng số).
 */
export function buildInterleavedLevelOrder(
  count: number,
  groupOf: (id: number) => TrapGroup6,
  rng: () => number = Math.random
): number[] {
  if (count <= 1) {
    return Array.from({ length: Math.max(0, count) }, (_, i) => i + 1);
  }

  const pinBoss100 = count >= 200;
  const pinFinale200 = count >= 200;

  const pinned = new Map<number, number>();
  if (pinBoss100) pinned.set(99, 100); // display stage 100
  if (pinFinale200) pinned.set(199, 200); // display stage 200
  const pinnedIds = new Set<number>(pinned.values());

  const buckets = new Map<TrapGroup6, number[]>();
  for (const g of TRAP_GROUPS_6) buckets.set(g, []);

  for (let id = 1; id <= count; id++) {
    if (pinnedIds.has(id)) continue;
    const g = groupOf(id);
    const list = buckets.get(g);
    if (list) list.push(id);
    else buckets.set(g, [id]);
  }

  // Shuffle inside each group bucket
  for (const g of TRAP_GROUPS_6) {
    const list = buckets.get(g) ?? [];
    buckets.set(g, shuffleArray(list, rng));
  }

  const result: number[] = new Array(count).fill(0);
  for (const [idx, id] of pinned.entries()) {
    result[idx] = id;
  }

  const recentGroups: TrapGroup6[] = [];

  for (let i = 0; i < count; i++) {
    if (result[i] !== 0) {
      recentGroups.push(groupOf(result[i]));
      continue;
    }

    const prevGroup = i > 0 && result[i - 1] !== 0 ? groupOf(result[i - 1]) : null;
    const nextPinnedGroup =
      i + 1 < count && pinned.has(i + 1) ? groupOf(pinned.get(i + 1)!) : null;

    // Count remaining unplaced slots
    let remainingTotal = 0;
    for (const g of TRAP_GROUPS_6) remainingTotal += (buckets.get(g) ?? []).length;

    const candidates = TRAP_GROUPS_6.filter((g) => {
      const list = buckets.get(g) ?? [];
      if (list.length === 0) return false;
      if (g === prevGroup) return false;
      if (g === nextPinnedGroup) return false;
      return true;
    });

    let chosen: TrapGroup6;
    if (candidates.length === 0) {
      // Fallback: pick any non-empty group (repaired in swap pass below)
      chosen =
        TRAP_GROUPS_6.find((g) => (buckets.get(g) ?? []).length > 0) ?? 'terrain';
    } else {
      // Sort descending by remaining count
      candidates.sort((a, b) => (buckets.get(b)?.length ?? 0) - (buckets.get(a)?.length ?? 0));
      const maxRem = buckets.get(candidates[0])?.length ?? 0;

      // If any single group is close to half of remaining slots, force pick it so it can't strand
      if (maxRem * 2 >= remainingTotal - 1) {
        chosen = candidates[0];
      } else {
        // Prefer rotating across groups not seen in the last 2–3 slots
        const fresh = candidates.filter(
          (g) => !recentGroups.slice(-3).includes(g)
        );
        const pool = fresh.length > 0 ? fresh : candidates;
        // Weight slightly by remaining count so buckets drain evenly
        let totalWeight = 0;
        const weights = pool.map((g) => {
          const w = (buckets.get(g)?.length ?? 1) ** 1.35;
          totalWeight += w;
          return w;
        });
        let pick = rng() * totalWeight;
        chosen = pool[0];
        for (let k = 0; k < pool.length; k++) {
          pick -= weights[k];
          if (pick <= 0) {
            chosen = pool[k];
            break;
          }
        }
      }
    }

    const pickedId = buckets.get(chosen)!.pop()!;
    result[i] = pickedId;
    recentGroups.push(chosen);
  }

  // Deterministic repair pass: guarantee ZERO adjacent identical groups
  for (let pass = 0; pass < 8; pass++) {
    let fixedAny = false;
    for (let i = 1; i < count; i++) {
      if (groupOf(result[i]) !== groupOf(result[i - 1])) continue;
      if (pinned.has(i) && pinned.has(i - 1)) continue;
      const targetIdx = pinned.has(i) ? i - 1 : i;
      const badPrev = targetIdx > 0 ? groupOf(result[targetIdx - 1]) : null;
      const badNext = targetIdx + 1 < count ? groupOf(result[targetIdx + 1]) : null;

      for (let j = 0; j < count; j++) {
        if (j === targetIdx || pinned.has(j)) continue;
        const gTarget = groupOf(result[targetIdx]);
        const gSwap = groupOf(result[j]);
        if (gSwap === badPrev || gSwap === badNext) continue;
        const jPrev = j > 0 ? groupOf(result[j - 1]) : null;
        const jNext = j + 1 < count ? groupOf(result[j + 1]) : null;
        if (gTarget === jPrev || gTarget === jNext) continue;
        const tmp = result[targetIdx];
        result[targetIdx] = result[j];
        result[j] = tmp;
        fixedAny = true;
        break;
      }
    }
    if (!fixedAny) break;
  }

  return result;
}

// ---------------------------------------------------------------------------
// 200 UNIQUE GEOMETRY ENGINE (100% deterministic & idempotent on restart)
// ---------------------------------------------------------------------------

export function getGeometrySignature(s: WorldState): string {
  return JSON.stringify({
    p: s.platforms.map((x) => [
      x.kind || 'solid',
      Math.round(x.x),
      Math.round(x.y),
      Math.round(x.w),
      Math.round(x.h),
    ]),
    sp: s.spikes.map((x) => [
      x.dir,
      Math.round(x.x),
      Math.round(x.y),
      Math.round(x.w),
      Math.round(x.h),
    ]),
    g: [
      Math.round(s.goal.x),
      Math.round(s.goal.y),
      Boolean(s.goal.runsAway),
      Boolean(s.goal.isMonster),
      Boolean(s.goal.isSecretBack),
    ],
  });
}

function makeTempWorld(lv: LevelSpec): WorldState {
  return {
    levelId: lv.id,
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
    player: {
      x: lv.spawnX,
      y: lv.spawnY,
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
    },
    spawnX: lv.spawnX,
    spawnY: lv.spawnY,
    worldMinX: 0,
    worldMaxX: 1920,
    cameraX: 0,
    autoRun: true,
    palette: lv.palette,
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
    runawayJumpX: 0,
    runawayJumpY: 0,
    decoyDoor: null,
    fatMode: false,
    iceMode: false,
    discoMode: false,
    foamSpikes: false,
    reversedRun: false,
    comicPopup: null,
  };
}

function mkLedge(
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
    revealAlpha: 1,
    ...extra,
  };
}

const DECO_SIGNS = [
  'BÌNH TĨNH MÀ CHẠY',
  'ĐỪNG TIN CÁI BẪY',
  'NHẢY ĐÚNG NHỊP',
  'ĐI THẲNG HAY LÙI?',
  'CẨN THẬN PHÍA TRÊN',
  'KHÔNG CÓ GÌ ĐÂU',
  'CỬA XỊN Ở KIA!',
  'ĐỪNG CƯỜI SỚM',
  'NHÌN KỸ SÀN NHÉ',
  'CÁI NÀY BỰA LẮM',
  'BẪY MỚI NÈ CƯNG',
  'TIN TÔI ĐI... À THÔI',
];

const UNIQUE_COLORS = [
  { color: '#6366F1', topColor: '#A5B4FC' },
  { color: '#EC4899', topColor: '#F9A8D4' },
  { color: '#0EA5E9', topColor: '#7DD3FC' },
  { color: '#10B981', topColor: '#6EE7B7' },
  { color: '#F59E0B', topColor: '#FDE68A' },
  { color: '#8B5CF6', topColor: '#DDD6FE' },
  { color: '#EF4444', topColor: '#FCA5A5' },
  { color: '#14B8A6', topColor: '#99F6E4' },
];

/**
 * Adds a deterministic, non-blocking elevated platform silhouette so duplicate levels
 * become 100% visually and structurally distinct while NEVER trapping spawn/goal or
 * creating unjumpable obstacles. All injected ledges keep bottom y + h <= 635 (well above
 * player head standing on floor y=820 where head is y=742).
 */
export function applyUniqueLevelVariant(
  levelId: number,
  s: WorldState,
  slot: number
): void {
  if (slot <= 0) return;

  const palette = UNIQUE_COLORS[(levelId + slot * 3) % UNIQUE_COLORS.length];
  const xBase = 390 + ((slot * 83 + levelId * 29) % 520);
  const wMain = 110 + ((slot * 19 + levelId * 7) % 150);
  const yHigh = 465 + ((slot * 23 + levelId * 11) % 115); // bottom <= 618, super safe to walk under!
  const hMain = 32 + ((slot * 5) % 14);
  const pattern = slot % 6;

  if (pattern === 1) {
    // Đảo bay đôi đối xứng
    s.platforms.push(
      mkLedge(`uniq_${levelId}_a`, xBase, yHigh, wMain, hMain, 'solid', palette),
      mkLedge(
        `uniq_${levelId}_b`,
        Math.min(1380, xBase + wMain + 160 + (slot % 4) * 28),
        Math.max(410, yHigh - 55),
        96 + ((levelId * 13) % 85),
        hMain,
        'solid',
        UNIQUE_COLORS[(levelId + slot + 1) % UNIQUE_COLORS.length]
      )
    );
  } else if (pattern === 2) {
    // Bậc thang tam cấp trên cao
    const stepW = 92 + ((slot * 7) % 44);
    const sx = Math.min(1020, 380 + ((slot * 57) % 420));
    s.platforms.push(
      mkLedge(`uniq_${levelId}_s1`, sx, 590, stepW, 30, 'solid', palette),
      mkLedge(`uniq_${levelId}_s2`, sx + stepW + 76, 515, stepW + 14, 30, 'solid', palette),
      mkLedge(`uniq_${levelId}_s3`, sx + stepW * 2 + 166, 445, stepW, 30, 'solid', palette)
    );
  } else if (pattern === 3) {
    // Cầu treo lơ lửng + trụ mini
    const px = 440 + ((slot * 67 + levelId * 17) % 440);
    s.platforms.push(
      mkLedge(`uniq_${levelId}_bridge`, px, 520 - (slot % 5) * 18, 220 + ((slot * 11) % 110), 34, 'solid', palette),
      mkLedge(`uniq_${levelId}_cap`, px + 70, 385 - (slot % 4) * 15, 76 + ((levelId * 9) % 48), 26, 'solid', UNIQUE_COLORS[(levelId + 2) % UNIQUE_COLORS.length])
    );
  } else if (pattern === 4) {
    // Bệ nhấp nhô chậm trên cao (trang trí + parkour phụ)
    const mx = 420 + ((slot * 73 + levelId * 19) % 580);
    s.platforms.push(
      mkLedge(`uniq_${levelId}_mv`, mx, 470 + (slot % 4) * 24, 128 + ((slot * 9) % 72), 34, 'moving', {
        ...palette,
        moveAmpY: 22 + (slot % 3) * 10,
        moveSpeed: 1.5 + (slot % 4) * 0.25,
        phase: (levelId * 0.7) % (Math.PI * 2),
      })
    );
  } else if (pattern === 5) {
    // Cặp ban công cao hai bên màn
    const leftX = 360 + ((slot * 31 + levelId * 11) % 210);
    const rightX = 1130 + ((slot * 29 + levelId * 7) % 230);
    s.platforms.push(
      mkLedge(`uniq_${levelId}_l`, leftX, 525 - (slot % 5) * 14, 130 + (slot % 4) * 22, 34, 'solid', palette),
      mkLedge(`uniq_${levelId}_r`, rightX, 495 - (slot % 5) * 16, 124 + (slot % 3) * 24, 34, 'solid', UNIQUE_COLORS[(levelId + 4) % UNIQUE_COLORS.length])
    );
  } else {
    // Dãy bệ nổi sole kiểu parkour kẹo ngọt
    const base = 400 + ((slot * 41 + levelId * 13) % 360);
    s.platforms.push(
      mkLedge(`uniq_${levelId}_p1`, base, 565 - (slot % 4) * 18, 108 + (slot % 5) * 14, 30, 'solid', palette),
      mkLedge(`uniq_${levelId}_p2`, base + 250 + (slot % 3) * 35, 480 - (slot % 4) * 16, 136 + (levelId % 5) * 16, 30, 'solid', UNIQUE_COLORS[(levelId + 5) % UNIQUE_COLORS.length]),
      mkLedge(`uniq_${levelId}_p3`, base + 520 + (slot % 3) * 20, 560 - (slot % 5) * 14, 98 + (slot % 4) * 12, 30, 'solid', palette)
    );
  }

  // Add a fresh comic decorative sign on levels that don't already have signs
  if (s.signs.length === 0) {
    s.signs.push({
      x: 310 + ((levelId * 47 + slot * 37) % 180),
      y: 720,
      text: DECO_SIGNS[(levelId + slot) % DECO_SIGNS.length],
      arrowDir: slot % 2 === 0 ? 'right' : 'up',
      color: palette.color,
    });
  }
}

/**
 * Computes a fixed, idempotent `variantSlot` for every duplicate level so all 200 levels
 * produce a strictly unique geometry signature across every restart.
 */
export function computeUniqueVariantSlots(levels: readonly LevelSpec[]): Record<number, number> {
  const slots: Record<number, number> = {};
  const usedSigs = new Set<string>();

  for (const lv of levels) {
    const w0 = makeTempWorld(lv);
    lv.setup(w0);
    const sig0 = getGeometrySignature(w0);

    if (!usedSigs.has(sig0)) {
      usedSigs.add(sig0);
      slots[lv.id] = 0;
      continue;
    }

    // Try deterministic slot numbers until signature is strictly unique
    let chosenSlot = 1;
    while (chosenSlot < 500) {
      const wt = makeTempWorld(lv);
      lv.setup(wt);
      applyUniqueLevelVariant(lv.id, wt, chosenSlot);
      const sigT = getGeometrySignature(wt);
      if (!usedSigs.has(sigT)) {
        usedSigs.add(sigT);
        break;
      }
      chosenSlot++;
    }
    slots[lv.id] = chosenSlot;
  }

  return slots;
}
