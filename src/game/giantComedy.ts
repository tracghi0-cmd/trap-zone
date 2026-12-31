import { audio } from './audio';
import { aabbOverlap, clamp, HAZARD_HITBOX_SCALE, shrinkRect } from './physics';
import {
  GIANT_SCALE,
  type GiantDropItem,
  type GiantEventState,
  type GiantPhysicsTwist,
  type GiantVariant,
  type WorldState,
} from './types';

const INK = '#162231';
const WARN_DURATION = 1.0; // Đúng 1.0 giây cảnh báo bóng đen trên mặt đất

export interface GiantStageSpec {
  variant: GiantVariant;
  interval: number;
  dropCount: number;
  windDir?: -1 | 1;
  twist: GiantPhysicsTwist;
  hint: string;
}

/**
 * 34 màn thuộc Nhóm 2 MỚI: "Người Khổng Lồ Tấu Hài & Bẫy Mùi Hương"
 * (Toàn bộ 38 màn UI cũ đã được chuyển sang Nhóm 6 để giữ nguyên 100% nội dung).
 * Chia đều cho 4 biến thể: 9 Ông Chú Bụng Bia + 9 Em Bé Đóng Bỉm + 8 Gã Đau Bụng + 8 Tượng Thần Xì Hơi.
 */
export const GIANT_STAGE_SPECS: Record<number, GiantStageSpec> = {
  // === 1. ÔNG CHÚ BỤNG BIA KHỔNG LỒ (9 màn — xoay vòng đa dạng bẫy vật lý) ===
  16: { variant: 'uncle_beer', interval: 2.8, dropCount: 1, twist: 'floor_tilt', hint: 'Sàn đột ngột nghiêng 20 độ khiến bạn trượt tuột — nhảy ngược hướng để giữ thăng bằng!' },
  31: { variant: 'uncle_beer', interval: 2.6, dropCount: 2, twist: 'giant_blow_door', hint: 'Coi chừng ông chú phồng má thổi bay cửa đích khi bạn vừa tới gần!' },
  51: { variant: 'uncle_beer', interval: 2.5, dropCount: 2, twist: 'moon_gravity', hint: 'Trọng lực mặt trăng bất ngờ kéo lên trời — giữ nhịp nhảy nhẹ kẻo bay quá cao!' },
  81: { variant: 'uncle_beer', interval: 2.4, dropCount: 2, twist: 'flip_180', hint: 'Thế giới lật ngược 180 độ trong 3 giây! Giữ bình tĩnh cho tới khi xoay lại.' },
  83: { variant: 'uncle_beer', interval: 2.7, dropCount: 1, twist: 'giant_snatch_bridge', hint: 'Bàn tay khổng lồ sắp thò xuống rút cầu phía trước — nhảy vượt khe hoặc chờ trả cầu!' },
  104: { variant: 'uncle_beer', interval: 2.3, dropCount: 2, twist: 'heavy_gravity', hint: 'Trọng lực siêu nặng kéo rơi như chì! Canh sát mép mới bật nhảy.' },
  121: { variant: 'uncle_beer', interval: 2.2, dropCount: 3, twist: 'reverse_controls', hint: 'Phím trái/phải đột ngột bị hoán đổi 3 giây — bấm ngược lại để thoát bẫy!' },
  151: { variant: 'uncle_beer', interval: 2.4, dropCount: 2, twist: 'floor_tilt', hint: 'Vừa mưa socola vừa nghiêng sàn 20 độ — nhảy đúp ngược dốc là chìa khóa.' },
  181: { variant: 'uncle_beer', interval: 2.1, dropCount: 3, twist: 'giant_blow_door', hint: 'Cửa đích sẽ bị thổi lùi 2 lần! Đừng mừng sớm, đuổi theo và chạm cửa thật.' },

  // === 2. EM BÉ KHỔNG LỒ ĐÓNG BỈM (9 màn) ===
  28: { variant: 'baby_diaper', interval: 3.1, dropCount: 1, twist: 'moon_gravity', hint: 'Em bé ngồi phịch kết hợp trọng lực mặt trăng — bay cực xa, canh điểm đáp nhé!' },
  37: { variant: 'baby_diaper', interval: 2.9, dropCount: 1, twist: 'floor_tilt', hint: 'Sức nặng của bé làm nghiêng cả mặt sàn 20 độ! Nhảy ngược chiều trượt ngay.' },
  53: { variant: 'baby_diaper', interval: 2.7, dropCount: 1, twist: 'heavy_gravity', hint: 'Chiếc bỉm siêu nặng khiến trọng lực tăng gấp đôi — bật nhảy sớm hơn bình thường!' },
  85: { variant: 'baby_diaper', interval: 2.8, dropCount: 1, twist: 'giant_snatch_bridge', hint: 'Tay khổng lồ vừa rút cầu vừa rung đất — canh vòng vàng để nhảy qua khe.' },
  91: { variant: 'baby_diaper', interval: 2.6, dropCount: 1, twist: 'reverse_controls', hint: 'Sóng xung kích làm đảo ngược điều khiển trái/phải trong 3 giây!' },
  106: { variant: 'baby_diaper', interval: 2.5, dropCount: 1, twist: 'giant_blow_door', hint: 'Bé thổi cửa đích chạy sang chỗ khác khi bạn nhảy gần tới!' },
  128: { variant: 'baby_diaper', interval: 2.5, dropCount: 1, twist: 'flip_180', hint: 'Nhảy đúp đúng nhịp khi cả màn hình lật ngược 180 độ!' },
  153: { variant: 'baby_diaper', interval: 2.4, dropCount: 1, twist: 'moon_gravity', hint: 'Trọng lực mặt trăng giúp vượt sóng dễ hơn nhưng coi chừng quá đà!' },
  182: { variant: 'baby_diaper', interval: 2.3, dropCount: 1, twist: 'floor_tilt', hint: 'Sàn lắc nghiêng 20 độ theo nhịp bò của em bé khổng lồ — giữ nhịp bật!' },

  // === 3. GÃ KHỔNG LỒ ĐAU BỤNG (8 màn) ===
  32: { variant: 'belly_runner', interval: 2.8, dropCount: 2, twist: 'heavy_gravity', hint: 'Chạy qua bãi mìn khi trọng lực nặng như chì — đừng bước sát mép quá!' },
  41: { variant: 'belly_runner', interval: 2.6, dropCount: 3, twist: 'giant_snatch_bridge', hint: 'Gã ôm bụng chạy ngang rồi bàn tay khổng lồ nhấc bổng cầu lên mất!' },
  56: { variant: 'belly_runner', interval: 2.7, dropCount: 2, twist: 'flip_180', hint: 'Đạp trúng socola chưa đủ, màn hình còn lật ngược 180 độ nữa đấy!' },
  86: { variant: 'belly_runner', interval: 2.5, dropCount: 3, twist: 'floor_tilt', hint: 'Sàn nghiêng 20 độ biến bãi mìn nâu thành cầu trượt tử thần!' },
  107: { variant: 'belly_runner', interval: 2.4, dropCount: 3, twist: 'reverse_controls', hint: 'Trái thành phải, phải thành trái — vừa né mìn vừa giữ cái đầu lạnh!' },
  131: { variant: 'belly_runner', interval: 2.3, dropCount: 4, twist: 'giant_blow_door', hint: 'Cửa đích sẽ né khỏi hơi thở của gã đau bụng khi bạn áp sát!' },
  155: { variant: 'belly_runner', interval: 2.4, dropCount: 3, twist: 'moon_gravity', hint: 'Lơ lửng như trên mặt trăng để nhảy vượt liên hoàn bãi mìn nâu.' },
  183: { variant: 'belly_runner', interval: 2.2, dropCount: 4, twist: 'giant_snatch_bridge', hint: 'Cầu bị rút, mìn rơi khắp nơi — cứ giữ cú nhảy đúp phòng thân nhé!' },

  // === 4. TƯỢNG THẦN KHỔNG LỒ XÌ HƠI (8 màn) ===
  38: { variant: 'fart_statue', interval: 3.4, dropCount: 1, windDir: -1, twist: 'reverse_controls', hint: 'Khói xanh vừa đẩy lùi vừa đảo nút trái/phải 3 giây — bình tĩnh đổi hướng!' },
  48: { variant: 'fart_statue', interval: 3.2, dropCount: 1, windDir: -1, twist: 'floor_tilt', hint: 'Tượng thần thổi mạnh làm nghiêng cả sàn đất 20 độ về phía sau!' },
  60: { variant: 'fart_statue', interval: 3.1, dropCount: 1, windDir: -1, twist: 'giant_blow_door', hint: 'Làn khói xanh thổi bay luôn cả cửa đích sang vị trí khác!' },
  87: { variant: 'fart_statue', interval: 3.0, dropCount: 1, windDir: -1, twist: 'flip_180', hint: 'Bụm mũi lại: tượng đá xoay ngược màn hình 180 độ đúng 3 giây!' },
  109: { variant: 'fart_statue', interval: 2.9, dropCount: 1, windDir: 1, twist: 'moon_gravity', hint: 'Gió xuôi chiều kèm trọng lực mặt trăng — coi chừng bay vọt qua đích!' },
  132: { variant: 'fart_statue', interval: 2.9, dropCount: 1, windDir: -1, twist: 'heavy_gravity', hint: 'Bầu không khí nặng như chì khiến bạn rơi cực nhanh giữa luồng khói.' },
  158: { variant: 'fart_statue', interval: 2.8, dropCount: 1, windDir: -1, twist: 'giant_snatch_bridge', hint: 'Cẩn thận! Tay khổng lồ thò xuống nhấc mất cầu ngay lúc khói đang thổi.' },
  184: { variant: 'fart_statue', interval: 2.7, dropCount: 1, windDir: -1, twist: 'flip_180', hint: 'Màn cuối nhóm: khói xanh + lật ngược 180° + nút nhảy nhảy tưng tưng!' },
};

export const GIANT_LEVEL_IDS = Object.keys(GIANT_STAGE_SPECS).map(Number);

export function isGiantLevel(levelId: number): boolean {
  return levelId in GIANT_STAGE_SPECS;
}

export function getGiantHint(levelId: number): string | undefined {
  return GIANT_STAGE_SPECS[levelId]?.hint;
}

export function createGiantEvent(levelId: number): GiantEventState | undefined {
  const spec = GIANT_STAGE_SPECS[levelId];
  if (!spec) return undefined;

  const isStatue = spec.variant === 'fart_statue';
  const isRunner = spec.variant === 'belly_runner';
  const isBaby = spec.variant === 'baby_diaper';

  const baseX = isStatue
    ? (spec.windDir === 1 ? 190 : 1710)
    : isRunner
      ? -180
      : isBaby
        ? 460 + ((levelId * 71) % 620)
        : 920 + ((levelId * 43) % 240 - 120);
  const baseY = isStatue ? 765 : isBaby ? 760 : isRunner ? 775 : 748;

  return {
    variant: spec.variant,
    x: baseX,
    y: baseY,
    baseX,
    baseY,
    facing: isStatue ? (spec.windDir === 1 ? 1 : -1) : 1,
    phase: 'idle',
    timer: 0.9, // Bắt đầu nhẹ nhàng để người chơi kịp nhìn thấy người khổng lồ
    cycleInterval: spec.interval,
    cycleCount: 0,
    dropCount: spec.dropCount,
    drops: [],
    shockwaves: [],
    warnX: 960,
    warnY: 820,
    warnActive: false,
    warnProgress: 0,
    windActive: false,
    windTimer: 0,
    windDir: spec.windDir ?? -1,
    strainLevel: 0,
    squish: 0,
    controlScrambleTimer: 0,
    controlScrambleHopTimer: 0,
    controlScrambleX: 64,
    controlScrambleY: 66,
    seed: levelId * 17,
    physicsTwist: spec.twist,
    twistActive: false,
    twistTimer: 0,
    twistCooldown: 1.5,
    twistTriggerCount: 0,
    twistDir: levelId % 2 === 0 ? 1 : -1,
    snatchPlatIndex: -1,
    snatchBaseY: 0,
    snatchProgress: 0,
    snatchPhase: 'idle',
    doorBlowCount: 0,
    doorBlowMax: levelId >= 120 ? 2 : 1,
    doorBlowAnim: 0,
    twistWarningText: '',
  };
}

function getFloorYAt(state: WorldState, x: number): number {
  let bestY = 820;
  for (const plat of state.platforms) {
    if (plat.collapsed || plat.kind === 'invisible') continue;
    if (plat.y < 690) continue; // chỉ bám mặt sàn chính phía dưới
    if (x >= plat.x - 10 && x <= plat.x + plat.w + 10) {
      if (plat.y < bestY || bestY === 820) bestY = plat.y;
    }
  }
  return bestY;
}

export interface GiantCallbacks {
  killPlayer: (cause: string) => void;
  spawnBurst: (x: number, y: number, color: string, count: number) => void;
}

function randomizeJumpHop(g: GiantEventState): void {
  // Luôn giữ trong vùng an toàn giữa màn hình để không che Pause/Gợi ý hoặc bay khỏi khung nhìn
  g.controlScrambleX = 20 + Math.random() * 60;
  g.controlScrambleY = 28 + Math.random() * 48;
}

export function updateGiantEvent(
  state: WorldState,
  dt: number,
  cb: GiantCallbacks
): void {
  const g = state.giantEvent;
  if (!g || state.player.dead) return;
  const p = state.player;

  // Cập nhật các cú bẻ cong vật lý & tương tác thật (Chống copy màu nền!)
  updateGiantPhysicsTwist(state, g, dt, cb);

  // Cập nhật choáng & nút Nhảy chính nhảy khắp màn trong 3.0 giây
  if (g.controlScrambleTimer > 0) {
    g.controlScrambleTimer = Math.max(0, g.controlScrambleTimer - dt);
    g.controlScrambleHopTimer -= dt;
    if (g.controlScrambleHopTimer <= 0) {
      g.controlScrambleHopTimer = 0.45;
      randomizeJumpHop(g);
    }
  }

  g.squish = Math.max(0, g.squish - dt * 2.5);

  // Luôn cập nhật vật thể rơi & bãi mìn
  for (let i = g.drops.length - 1; i >= 0; i--) {
    const d = g.drops[i];
    d.smokePhase += dt * 4;
    if (d.hitCooldown > 0) d.hitCooldown -= dt;

    if (d.warnTimer > 0) {
      d.warnTimer -= dt;
      if (d.warnTimer <= 0) {
        d.falling = true;
        d.vy = d.kind === 'poop' ? 120 : 280;
        audio.playDeepBoomFart();
      }
      continue;
    }

    if (d.falling && !d.landed) {
      d.vy += (d.kind === 'poop' ? 1680 : 1450) * dt;
      d.y += d.vy * dt;
      if (d.y + d.h >= d.targetY) {
        d.y = d.targetY - d.h;
        d.landed = true;
        d.falling = false;
        d.vy = 0;
        state.shakeTrauma = Math.max(state.shakeTrauma, d.kind === 'poop' ? 0.34 : 0.22);
        cb.spawnBurst(d.x + d.w / 2, d.targetY - 8, '#A16207', d.kind === 'poop' ? 10 : 6);
      }
    } else if (d.landed) {
      d.life -= dt;
      if (d.life <= 0) {
        g.drops.splice(i, 1);
        continue;
      }
    }

    // Kiểm tra va chạm công bằng (hitbox 65% + cơ chế slapstick 2 nhịp)
    if (d.warnTimer <= 0 && d.hitCooldown <= 0) {
      const box = shrinkRect({ x: d.x, y: d.y, w: d.w, h: d.h }, HAZARD_HITBOX_SCALE);
      if (aabbOverlap(p, box)) {
        d.hitCooldown = 0.7;
        if (d.kind === 'poop' && d.falling) {
          const dcx = d.x + d.w / 2;
          const pcx = p.x + p.w / 2;
          // Đứng lì đúng tâm cục rơi -> đè bẹp thua hẳn; chạm rìa -> hất trượt tấu hài!
          if (Math.abs(pcx - dcx) < d.w * 0.28) {
            audio.playWarpedHorn();
            cb.killPlayer('giant_poop');
            return;
          }
          const pushDir = pcx < dcx ? -1 : 1;
          p.vx = pushDir * 560;
          p.vy = -420;
          p.slipping = true;
          p.slipTimer = 0.45;
          p.dizzyTimer = Math.max(p.dizzyTimer, 0.9);
          audio.playWarpedHorn();
          state.comicPopup = {
            text: 'ÚI! SUÝT DẸP LÉP!',
            x: pcx,
            y: p.y - 44,
            timer: 1.0,
            color: '#FFE169',
          };
        } else {
          // Bãi mìn nâu / cục phân đã nằm đất -> trượt tấu hài (không chết ngay, trượt về hố/gai mới chết!)
          const slideDir = p.vx >= 0 ? 1 : -1;
          p.slipping = true;
          p.slipTimer = 0.68;
          p.vx = slideDir * 680;
          p.vy = -260;
          p.dizzyTimer = Math.max(p.dizzyTimer, 0.8);
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.25);
          audio.playWarpedHorn();
          state.comicPopup = {
            text: 'TRƯỢT SOCOLA!',
            x: p.x + p.w / 2,
            y: p.y - 46,
            timer: 1.1,
            color: '#FDBA74',
          };
          cb.spawnBurst(d.x + d.w / 2, d.y + d.h / 2, '#92400E', 8);
          d.life = Math.min(d.life, 0.15);
        }
      }
    }
  }

  // Cập nhật sóng xung kích của Em Bé Khổng Lồ Đóng Bỉm
  for (let i = g.shockwaves.length - 1; i >= 0; i--) {
    const sw = g.shockwaves[i];
    sw.radius += 620 * dt;
    sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);

    if (!sw.hit && p.onGround && sw.alpha > 0.15) {
      const dist = Math.abs(p.x + p.w / 2 - sw.x);
      if (Math.abs(dist - sw.radius) < 52 && p.y + p.h > sw.y - 90) {
        sw.hit = true;
        const dir = p.x + p.w / 2 >= sw.x ? 1 : -1;
        p.vy = -960;
        p.vx = dir * 420;
        p.onGround = false;
        p.slipping = true;
        p.slipTimer = 0.55;
        p.dizzyTimer = Math.max(p.dizzyTimer, 1.0);
        audio.playWarpedHorn();
        state.comicPopup = {
          text: 'BAY LÊN TRỜI!',
          x: p.x + p.w / 2,
          y: p.y - 50,
          timer: 1.1,
          color: '#38BDF8',
        };
      }
    }

    if (sw.radius >= sw.maxRadius) {
      g.shockwaves.splice(i, 1);
    }
  }

  // Cập nhật luồng khói xanh xì hơi của Tượng Thần
  if (g.windActive) {
    g.windTimer -= dt;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    // Luồng khói xanh phủ dải ngang cao ~210px tính từ mặt đất
    const inWindBand = pcy > 560 && pcy < 860 && pcx > 160 && pcx < 1760;
    if (inWindBand) {
      p.vx = clamp(p.vx + g.windDir * 1450 * dt, -680, 680);
      p.dizzyTimer = Math.max(p.dizzyTimer, 0.35);
    }
    if (g.windTimer <= 0) {
      g.windActive = false;
    }
  }

  // Máy trạng thái 4 biến thể Người Khổng Lồ
  g.timer -= dt;

  if (g.variant === 'uncle_beer') {
    if (g.phase === 'idle') {
      g.strainLevel = Math.max(0, g.strainLevel - dt * 2.5);
      // Nhẹ nhàng dõi theo khu vực phía trước người chơi
      const targetX = clamp(p.x + 260, 420, 1480);
      g.x += (targetX - g.x) * Math.min(1, dt * 1.4);
      if (g.timer <= 0) {
        g.phase = 'telegraph';
        g.timer = WARN_DURATION;
        g.warnActive = true;
        g.warnX = clamp(p.x + 190, 380, 1520);
        g.warnY = getFloorYAt(state, g.warnX);
        g.warnProgress = 0;
        g.squish = 0.25;
        audio.playStrainGrunt();
      }
    } else if (g.phase === 'telegraph') {
      g.strainLevel = clamp(1 - g.timer / WARN_DURATION, 0, 1);
      g.warnProgress = g.strainLevel;
      if (g.timer <= 0) {
        g.phase = 'action';
        g.timer = 0.55;
        g.warnActive = false;
        g.squish = 0.6;
        g.cycleCount++;
        const count = g.dropCount;
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * 190;
          const dx = clamp(g.warnX + offset, 330, 1530);
          const floorY = getFloorYAt(state, dx);
          const pw = Math.round(80 * GIANT_SCALE);
          const ph = Math.round(72 * GIANT_SCALE);
          const drop: GiantDropItem = {
            id: `poop_${g.cycleCount}_${i}`,
            kind: 'poop',
            x: dx - pw / 2,
            y: 120 - i * 45,
            targetY: floorY,
            w: pw,
            h: ph,
            vy: 80,
            warnTimer: 0.05 + i * 0.14,
            falling: false,
            landed: false,
            life: 2.2,
            smokePhase: i * 1.2,
            hitCooldown: 0,
          };
          g.drops.push(drop);
        }
        audio.playDeepBoomFart();
      }
    } else if (g.phase === 'action') {
      g.strainLevel = Math.max(0, g.strainLevel - dt * 1.8);
      if (g.timer <= 0) {
        g.phase = 'idle';
        g.timer = g.cycleInterval;
      }
    }
  } else if (g.variant === 'baby_diaper') {
    if (g.phase === 'idle') {
      g.strainLevel = 0;
      const targetX = clamp(p.x + 280, 420, 1460);
      g.facing = targetX >= g.x ? 1 : -1;
      g.x += Math.sign(targetX - g.x) * Math.min(Math.abs(targetX - g.x), 185 * dt);
      if (g.timer <= 0) {
        g.phase = 'telegraph';
        g.timer = WARN_DURATION;
        g.warnActive = true;
        g.warnX = g.x;
        g.warnY = getFloorYAt(state, g.x);
        g.warnProgress = 0;
        audio.playStrainGrunt();
      }
    } else if (g.phase === 'telegraph') {
      g.strainLevel = clamp(1 - g.timer / WARN_DURATION, 0, 1);
      g.warnProgress = g.strainLevel;
      // Bé nhún lên trước khi ngồi phịch xuống
      g.y = g.baseY - Math.sin(g.warnProgress * Math.PI) * 78;
      if (g.timer <= 0) {
        g.y = g.baseY;
        g.phase = 'action';
        g.timer = 0.7;
        g.warnActive = false;
        g.squish = 0.7;
        g.cycleCount++;
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.58);
        audio.playDeepBoomFart();
        g.shockwaves.push({
          x: g.x,
          y: g.warnY,
          radius: 40,
          maxRadius: 680,
          alpha: 1,
          hit: false,
        });
        cb.spawnBurst(g.x, g.warnY - 12, '#FFFDF7', 16);
      }
    } else if (g.phase === 'action') {
      if (g.timer <= 0) {
        g.phase = 'idle';
        g.timer = g.cycleInterval;
      }
    }
  } else if (g.variant === 'belly_runner') {
    if (g.phase === 'idle') {
      if (g.timer <= 0) {
        g.phase = 'telegraph';
        g.timer = WARN_DURATION;
        g.x = -140;
        g.facing = 1;
        g.warnActive = true;
        g.warnX = 480;
        g.warnY = getFloorYAt(state, 480);
        g.warnProgress = 0;
        audio.playStrainGrunt();
      }
    } else if (g.phase === 'telegraph') {
      g.strainLevel = clamp(1 - g.timer / WARN_DURATION, 0, 1);
      g.warnProgress = g.strainLevel;
      if (g.timer <= 0) {
        g.phase = 'action';
        g.timer = 2.6;
        g.warnActive = false;
        g.cycleCount++;
        audio.playDeepBoomFart();
        // Rải bãi mìn nâu có bóng tròn cảnh báo đúng 1.0 giây trước khi rơi
        const count = g.dropCount;
        const startX = clamp(p.x + 150, 420, 780);
        for (let i = 0; i < count; i++) {
          const mx = clamp(startX + i * (count >= 4 ? 220 : 275), 360, 1500);
          const my = getFloorYAt(state, mx);
          const mw = Math.round(68 * GIANT_SCALE);
          const mh = Math.round(46 * GIANT_SCALE);
          g.drops.push({
            id: `mine_${g.cycleCount}_${i}`,
            kind: 'mine',
            x: mx - mw / 2,
            y: 440,
            targetY: my,
            w: mw,
            h: mh,
            vy: 0,
            warnTimer: WARN_DURATION + i * 0.12,
            falling: false,
            landed: false,
            life: 4.5,
            smokePhase: i,
            hitCooldown: 0,
          });
        }
      }
    } else if (g.phase === 'action') {
      g.x += 780 * dt;
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.18);
      if (g.timer <= 0 || g.x > 2120) {
        g.phase = 'idle';
        g.timer = g.cycleInterval;
        g.x = -180;
      }
    }
  } else if (g.variant === 'fart_statue') {
    if (g.phase === 'idle') {
      g.strainLevel = Math.max(0, g.strainLevel - dt * 2.2);
      if (g.timer <= 0) {
        g.phase = 'telegraph';
        g.timer = WARN_DURATION;
        g.warnActive = true;
        g.warnX = g.windDir === -1 ? 1560 : 340;
        g.warnY = 720;
        g.warnProgress = 0;
        audio.playStrainGrunt();
      }
    } else if (g.phase === 'telegraph') {
      g.strainLevel = clamp(1 - g.timer / WARN_DURATION, 0, 1);
      g.warnProgress = g.strainLevel;
      if (g.timer <= 0) {
        g.phase = 'action';
        g.timer = 1.65;
        g.warnActive = false;
        g.windActive = true;
        g.windTimer = 1.6;
        g.squish = 0.65;
        g.cycleCount++;
        // Đẩy ngược nhân vật + choáng + dịch chuyển nút điều khiển chính trong 3.0 giây CÙNG LÚC!
        p.dizzyTimer = 3.0;
        p.vx = g.windDir * 560;
        p.vy = -300;
        g.controlScrambleTimer = 3.0;
        g.controlScrambleHopTimer = 0.38;
        randomizeJumpHop(g);
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.48);
        audio.playDeepBoomFart();
        audio.playWarpedHorn();
        state.comicPopup = {
          text: 'XÌ HƠI! CHOÁNG 3 GIÂY!',
          x: clamp(p.x + p.w / 2, 340, 1580),
          y: Math.max(280, p.y - 54),
          timer: 1.6,
          color: '#84CC16',
        };
      }
    } else if (g.phase === 'action') {
      if (g.timer <= 0) {
        g.phase = 'idle';
        g.timer = g.cycleInterval;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// BẪY BẺ CONG VẬT LÝ & TƯƠNG TÁC THẬT CỦA NGƯỜI KHỔNG LỒ
// ---------------------------------------------------------------------------

function findSnatchableBridge(state: WorldState): number {
  const candidates: number[] = [];
  for (let i = 0; i < state.platforms.length; i++) {
    const plat = state.platforms[i];
    if (plat.collapsed || plat.kind === 'invisible' || plat.kind === 'ceiling') continue;
    // Không bao giờ nhấc sàn xuất phát hoặc sàn đích!
    if (plat.x < 260) continue;
    if (plat.x + plat.w > state.goal.x - 16) continue;
    if (plat.w > 540) continue;
    candidates.push(i);
  }
  if (candidates.length === 0) return -1;
  // Ưu tiên bệ cầu ở ngay phía trước người chơi
  const px = state.player.x;
  let best = candidates[0];
  let bestDist = Infinity;
  for (const idx of candidates) {
    const pl = state.platforms[idx];
    const center = pl.x + pl.w / 2;
    const dist = Math.abs(center - (px + 280));
    if (dist < bestDist) {
      bestDist = dist;
      best = idx;
    }
  }
  return best;
}

function updateGiantPhysicsTwist(
  state: WorldState,
  g: GiantEventState,
  dt: number,
  cb: GiantCallbacks
): void {
  const twist = g.physicsTwist;
  if (!twist) return;
  const p = state.player;
  const m = (state.meta = state.meta ?? {});

  // Hoạt ảnh cửa bị thổi dịch chuyển
  if ((g.doorBlowAnim ?? 0) > 0) {
    g.doorBlowAnim = Math.max(0, (g.doorBlowAnim ?? 0) - dt * 2.2);
    const t = 1 - g.doorBlowAnim;
    const ease = 1 - Math.pow(1 - t, 3);
    const fx = g.doorBlowFromX ?? state.goal.x;
    const fy = g.doorBlowFromY ?? state.goal.y;
    const tx = g.doorBlowToX ?? state.goal.x;
    const ty = g.doorBlowToY ?? state.goal.y;
    state.goal.x = fx + (tx - fx) * ease;
    state.goal.y = fy + (ty - fy) * ease;
  }

  // 1. NGHIÊNG SÀN 20 ĐỘ
  if (twist === 'floor_tilt') {
    if (g.twistActive) {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      const targetDeg = (g.twistDir ?? 1) * 20;
      m.tiltDeg = (m.tiltDeg ?? 0) + (targetDeg - (m.tiltDeg ?? 0)) * Math.min(1, dt * 5.2);
      g.twistWarningText = (g.twistDir ?? 1) > 0 ? 'SÀN NGHIÊNG +20°! ↘' : '↙ SÀN NGHIÊNG -20°!';
      if (g.twistTimer <= 0) {
        g.twistActive = false;
        g.twistCooldown = 3.2;
        g.twistWarningText = '';
      }
    } else {
      m.tiltDeg = (m.tiltDeg ?? 0) * Math.exp(-6 * dt);
      if (Math.abs(m.tiltDeg) < 0.15) m.tiltDeg = 0;
      g.twistCooldown = (g.twistCooldown ?? 0) - dt;
      if (g.twistCooldown <= 0 && p.x > 300) {
        g.twistActive = true;
        g.twistTimer = 3.1;
        g.twistDir = (g.twistTriggerCount ?? 0) % 2 === 0 ? -1 : 1;
        g.twistTriggerCount = (g.twistTriggerCount ?? 0) + 1;
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.36);
        audio.playWarpedHorn();
        state.comicPopup = {
          text: 'NGHIÊNG SÀN 20°!',
          x: clamp(p.x + 80, 320, 1580),
          y: Math.max(250, p.y - 70),
          timer: 1.4,
          color: '#FFE169',
        };
      }
    }
    return;
  }

  // 2. TRỌNG LỰC MẶT TRĂNG
  if (twist === 'moon_gravity') {
    if (g.twistActive) {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      m.moonZeroG = true;
      g.twistWarningText = 'TRỌNG LỰC MẶT TRĂNG 🌙';
      // Chặn nhẹ trần để người chơi không bay mất khỏi màn hình
      if (p.y < 78) {
        p.y = 78;
        p.vy = Math.max(p.vy, 90);
      }
      if (Math.random() < dt * 8) {
        cb.spawnBurst(p.x + p.w / 2, p.y + p.h, '#38BDF8', 1);
      }
      if (g.twistTimer <= 0) {
        g.twistActive = false;
        m.moonZeroG = false;
        g.twistCooldown = 3.2;
        g.twistWarningText = '';
      }
    } else {
      m.moonZeroG = false;
      g.twistCooldown = (g.twistCooldown ?? 0) - dt;
      if (g.twistCooldown <= 0 && p.x > 260) {
        g.twistActive = true;
        g.twistTimer = 3.0;
        g.twistTriggerCount = (g.twistTriggerCount ?? 0) + 1;
        audio.playJump('ghost_tongue', true);
        state.comicPopup = {
          text: 'MẶT TRĂNG! BAY LƠ LỬNG!',
          x: clamp(p.x + 60, 320, 1580),
          y: Math.max(240, p.y - 68),
          timer: 1.4,
          color: '#38BDF8',
        };
      }
    }
    return;
  }

  // 3. TRỌNG LỰC SIÊU NẶNG
  if (twist === 'heavy_gravity') {
    if (g.twistActive) {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      m.heavyGravity = true;
      g.twistWarningText = 'TRỌNG LỰC NẶNG NHƯ CHÌ ⬇️';
      if (g.twistTimer <= 0) {
        g.twistActive = false;
        m.heavyGravity = false;
        g.twistCooldown = 3.2;
        g.twistWarningText = '';
      }
    } else {
      m.heavyGravity = false;
      g.twistCooldown = (g.twistCooldown ?? 0) - dt;
      if (g.twistCooldown <= 0 && p.x > 260) {
        g.twistActive = true;
        g.twistTimer = 2.6;
        g.twistTriggerCount = (g.twistTriggerCount ?? 0) + 1;
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.34);
        audio.playBonk();
        state.comicPopup = {
          text: 'NẶNG NHƯ CHÌ!',
          x: clamp(p.x + 60, 320, 1580),
          y: Math.max(240, p.y - 68),
          timer: 1.3,
          color: '#F97316',
        };
      }
    }
    return;
  }

  // 4. LẬT NGƯỢC MÀN HÌNH 180° TRONG 3 GIÂY
  if (twist === 'flip_180') {
    if (g.twistActive) {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      state.targetCameraFlipDeg = 180;
      g.twistWarningText = `LẬT NGƯỢC ${Math.max(0, g.twistTimer).toFixed(1)}s`;
      if (g.twistTimer <= 0) {
        g.twistActive = false;
        state.targetCameraFlipDeg = 0;
        g.twistCooldown = 3.8;
        g.twistWarningText = '';
      }
    } else {
      state.targetCameraFlipDeg = 0;
      g.twistCooldown = (g.twistCooldown ?? 0) - dt;
      if (g.twistCooldown <= 0 && p.x > 300) {
        g.twistActive = true;
        g.twistTimer = 3.0;
        g.twistTriggerCount = (g.twistTriggerCount ?? 0) + 1;
        audio.playWarpedHorn();
        state.comicPopup = {
          text: 'LẬT NGƯỢC 180°!',
          x: clamp(p.x + 40, 320, 1580),
          y: Math.max(260, p.y - 72),
          timer: 1.5,
          color: '#C084FC',
        };
      }
    }
    return;
  }

  // 5. ĐẢO NÚT TRÁI ↔ PHẢI TRONG 3 GIÂY
  if (twist === 'reverse_controls') {
    if (g.twistActive) {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      state.reversedRun = true;
      g.twistWarningText = `ĐẢO TRÁI ↔ PHẢI ${Math.max(0, g.twistTimer).toFixed(1)}s`;
      if (g.twistTimer <= 0) {
        g.twistActive = false;
        state.reversedRun = false;
        g.twistCooldown = 3.6;
        g.twistWarningText = '';
      }
    } else {
      state.reversedRun = false;
      g.twistCooldown = (g.twistCooldown ?? 0) - dt;
      if (g.twistCooldown <= 0 && p.x > 320) {
        g.twistActive = true;
        g.twistTimer = 3.0;
        g.twistTriggerCount = (g.twistTriggerCount ?? 0) + 1;
        audio.playHonk();
        state.comicPopup = {
          text: 'ĐẢO NÚT TRÁI ↔ PHẢI!',
          x: clamp(p.x + 40, 320, 1580),
          y: Math.max(250, p.y - 72),
          timer: 1.5,
          color: '#FF4D5A',
        };
      }
    }
    return;
  }

  // 6. BÀN TAY KHỔNG LỒ RÚT/NHẤC CẦU (có báo trước 0.85s, không bao giờ xóa sàn spawn/goal)
  if (twist === 'giant_snatch_bridge') {
    const phase = g.snatchPhase ?? 'idle';
    if (phase === 'idle') {
      g.twistCooldown = (g.twistCooldown ?? 0) - dt;
      if (g.twistCooldown <= 0 && p.x > 240) {
        const idx = findSnatchableBridge(state);
        if (idx >= 0) {
          g.snatchPlatIndex = idx;
          g.snatchBaseY = state.platforms[idx].baseY;
          g.snatchPhase = 'warn';
          g.twistTimer = 0.85;
          g.snatchProgress = 0;
          g.twistWarningText = 'TAY KHỔNG LỒ RÚT CẦU! ✋';
          audio.playStrainGrunt();
          state.comicPopup = {
            text: 'COI CHỪNG CƯỚP CẦU!',
            x: clamp(state.platforms[idx].x + state.platforms[idx].w / 2, 320, 1580),
            y: Math.max(240, state.platforms[idx].y - 120),
            timer: 1.1,
            color: '#FFE169',
          };
        } else {
          // Màn sàn liền: tay khổng lồ vung ngang hất nhẹ hài hước
          g.twistCooldown = 3.0;
          p.vx -= 280;
          p.vy = -340;
          audio.playHonk();
          state.comicPopup = {
            text: 'TAY TO HỤT CẦU!',
            x: clamp(p.x + 80, 320, 1580),
            y: Math.max(240, p.y - 70),
            timer: 1.2,
            color: '#FDBA74',
          };
        }
      }
    } else if (phase === 'warn') {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      g.snatchProgress = clamp(1 - g.twistTimer / 0.85, 0, 1);
      if (g.twistTimer <= 0) {
        g.snatchPhase = 'lift';
        g.twistTimer = 0.32;
        audio.playWarpedHorn();
      }
    } else if (phase === 'lift') {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      const t = clamp(1 - g.twistTimer / 0.32, 0, 1);
      const pl = state.platforms[g.snatchPlatIndex ?? -1];
      if (pl) {
        pl.y = (g.snatchBaseY ?? pl.baseY) - t * 340;
        pl.collapsed = t > 0.28; // Cho phép rơi/nhảy qua khe khi cầu bị nhấc cao
      }
      if (g.twistTimer <= 0) {
        g.snatchPhase = 'hold';
        g.twistTimer = 1.65;
      }
    } else if (phase === 'hold') {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      if (g.twistTimer <= 0) {
        g.snatchPhase = 'return';
        g.twistTimer = 0.35;
      }
    } else if (phase === 'return') {
      g.twistTimer = (g.twistTimer ?? 0) - dt;
      const t = clamp(1 - g.twistTimer / 0.35, 0, 1);
      const pl = state.platforms[g.snatchPlatIndex ?? -1];
      if (pl) {
        pl.y = (g.snatchBaseY ?? pl.baseY) - (1 - t) * 340;
        if (t > 0.72) pl.collapsed = false;
      }
      if (g.twistTimer <= 0) {
        if (pl) {
          pl.y = g.snatchBaseY ?? pl.baseY;
          pl.collapsed = false;
        }
        g.snatchPhase = 'idle';
        g.snatchPlatIndex = -1;
        g.twistCooldown = 3.2;
        g.twistWarningText = '';
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.28);
        audio.playLand();
      }
    }
    return;
  }

  // 7. NGƯỜI KHỔNG LỒ THỔI BAY CỬA ĐÍCH (giới hạn 1–2 lần, luôn an toàn & tới được)
  if (twist === 'giant_blow_door') {
    const blows = g.doorBlowCount ?? 0;
    const maxBlows = g.doorBlowMax ?? 1;
    const dist = Math.abs(state.goal.x - p.x);
    g.twistCooldown = (g.twistCooldown ?? 0) - dt;
    if (blows < maxBlows && g.twistCooldown <= 0 && dist < 430 && p.x < state.goal.x - 35) {
      g.doorBlowCount = blows + 1;
      g.twistCooldown = 1.6;
      g.doorBlowFromX = state.goal.x;
      g.doorBlowFromY = state.goal.y;
      const shiftX = blows === 0 ? -240 : 190;
      const targetX = clamp(state.goal.baseX + shiftX, 960, 1730);
      const targetFloorY = getFloorYAt(state, targetX + state.goal.w / 2);
      const hopUp = blows === 0 ? 110 : 0;
      g.doorBlowToX = targetX;
      g.doorBlowToY = clamp(targetFloorY - state.goal.h - hopUp, 480, state.goal.baseY);
      g.doorBlowAnim = 1.0;
      g.twistWarningText = 'PHÙ! THỔI BAY CỬA ĐÍCH! 💨';
      g.squish = 0.65;
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.35);
      audio.playDeepBoomFart();
      audio.playHonk();
      cb.spawnBurst(g.doorBlowFromX + 50, g.doorBlowFromY + 60, '#E0F2FE', 14);
      state.comicPopup = {
        text: blows === 0 ? 'THỔI BAY CỬA! 😂' : 'CỬA LẠI BAY NỮA!',
        x: clamp(targetX, 340, 1580),
        y: Math.max(250, g.doorBlowToY - 56),
        timer: 1.4,
        color: '#38BDF8',
      };
    }
    if ((g.doorBlowAnim ?? 0) <= 0 && blows >= maxBlows) {
      g.twistWarningText = '';
    }
  }
}

// ---------------------------------------------------------------------------
// HD CANVAS 2.5D CARTOON SLAPSTICK RENDERING (Cute chibi, never vulgar)
// ---------------------------------------------------------------------------

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawStrainFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  strain: number,
  skinBase: string,
  time: number
): void {
  // Pha đỏ mặt hài hước khi rặn
  const shake = strain > 0.2 ? Math.sin(time * 48) * strain * 3.5 : 0;
  ctx.save();
  ctx.translate(cx + shake, cy);

  // Đổ bóng khối 3D
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(8, 10, r, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Đầu chibi
  const headGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
  headGrad.addColorStop(0, strain > 0.35 ? '#FF9E9E' : skinBase);
  headGrad.addColorStop(1, strain > 0.35 ? '#E11D48' : '#E59876');
  ctx.fillStyle = strain > 0.2 ? headGrad : skinBase;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Má hồng phồng
  ctx.fillStyle = `rgba(244, 63, 94, ${0.25 + strain * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(-r * 0.52, r * 0.14, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.52, r * 0.14, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mắt lồi hài hước
  const eyeScale = 1 + strain * 0.38;
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(side * r * 0.34, -r * 0.12);
    ctx.scale(eyeScale, eyeScale);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Con ngươi hơi lé tấu hài
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(side * -r * 0.04, r * 0.02, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(side * -r * 0.06, -r * 0.02, r * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Lông mày nhăn nhó
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.56, -r * 0.42);
  ctx.lineTo(-r * 0.16, -r * (0.28 - strain * 0.1));
  ctx.moveTo(r * 0.56, -r * 0.42);
  ctx.lineTo(r * 0.16, -r * (0.28 - strain * 0.1));
  ctx.stroke();

  // Miệng nhăn răng / chữ O
  if (strain > 0.45) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    drawRoundedRect(ctx, -r * 0.28, r * 0.22, r * 0.56, r * 0.24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, r * 0.34);
    ctx.lineTo(r * 0.26, r * 0.34);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.32, r * 0.22, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Giọt mồ hôi / gân trán hoạt hình khi đang rặn
  if (strain > 0.3) {
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r * 0.46, -r * 0.58);
    ctx.lineTo(r * 0.58, -r * 0.46);
    ctx.moveTo(r * 0.58, -r * 0.58);
    ctx.lineTo(r * 0.46, -r * 0.46);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderGiantBackground(
  ctx: CanvasRenderingContext2D,
  state: WorldState
): void {
  const g = state.giantEvent;
  if (!g) return;

  ctx.save();
  const sx = (1 + g.squish * 0.16) * GIANT_SCALE;
  const sy = (1 - g.squish * 0.14) * GIANT_SCALE;
  // Giữ tâm bàn chân (y = +62) chạm sát mặt đất khi thu nhỏ Người Khổng Lồ xuống đúng 50%
  ctx.translate(g.x, g.y + 62);
  ctx.scale(g.facing * sx, sy);
  ctx.translate(0, -62);

  // Bóng đổ chân trên hậu cảnh
  ctx.fillStyle = 'rgba(22,34,49,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 145, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  if (g.variant === 'uncle_beer') {
    // 1. Ông Chú Bụng Bia Khổng Lồ (áo ba lỗ trắng, bụng tròn 2.5D)
    // Hai chân
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    drawRoundedRect(ctx, -95, -80, 68, 130, 26);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 27, -80, 68, 130, 26);
    ctx.fill();
    ctx.stroke();

    // Bụng bia khổng lồ 2.5D
    const bellyGrad = ctx.createRadialGradient(-40, -250, 20, 0, -220, 175);
    bellyGrad.addColorStop(0, '#FFFFFF');
    bellyGrad.addColorStop(0.7, '#E2E8F0');
    bellyGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = bellyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -210, 152, 165, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rốn cute + viền quần xanh
    ctx.fillStyle = '#1E40AF';
    drawRoundedRect(ctx, -128, -110, 256, 62, 24);
    ctx.fill();
    ctx.stroke();

    // Hai tay chống hông
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.ellipse(-148, -225, 36, 78, 0.35, 0, Math.PI * 2);
    ctx.ellipse(148, -225, 36, 78, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawStrainFace(ctx, 0, -395, 108, g.strainLevel, '#FDBA74', state.time);

    // Chỏm tóc lưa thưa hài hước
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-18, -504, 24, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, -508, 22, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (g.variant === 'baby_diaper') {
    // 2. Em Bé Khổng Lồ Đóng Bỉm Chibi
    // Tã bỉm trắng phồng 2.5D
    const diaperGrad = ctx.createRadialGradient(-30, -130, 18, 0, -100, 145);
    diaperGrad.addColorStop(0, '#FFFFFF');
    diaperGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = diaperGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    drawRoundedRect(ctx, -128, -155, 256, 138, 62);
    ctx.fill();
    ctx.stroke();

    // Dán bỉm xanh biển cute
    ctx.fillStyle = '#38BDF8';
    drawRoundedRect(ctx, -112, -132, 42, 26, 10);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 70, -132, 42, 26, 10);
    ctx.fill();
    ctx.stroke();

    // Chân bụ bẫm
    ctx.fillStyle = '#FED7AA';
    ctx.beginPath();
    ctx.ellipse(-98, -28, 42, 32, -0.2, 0, Math.PI * 2);
    ctx.ellipse(98, -28, 42, 32, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thân trên chibi
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.ellipse(0, -215, 110, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawStrainFace(ctx, 0, -345, 116, g.strainLevel, '#FED7AA', state.time);

    // Chỏm tóc xoắn cute trên đỉnh đầu
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -470, 26, Math.PI * 0.2, Math.PI * 1.6);
    ctx.stroke();
  } else if (g.variant === 'belly_runner') {
    // 3. Gã Khổng Lồ Đau Bụng ôm bụng chạy
    const bob = Math.sin(state.time * 24) * 14;
    ctx.translate(0, bob);
    ctx.fillStyle = '#7C3AED';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    // Chân chạy nhanh
    const legSwing = Math.sin(state.time * 26) * 0.48;
    ctx.save();
    ctx.translate(-35, -70);
    ctx.rotate(legSwing);
    drawRoundedRect(ctx, -28, 0, 56, 118, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(35, -70);
    ctx.rotate(-legSwing);
    drawRoundedRect(ctx, -28, 0, 56, 118, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Áo vàng 2.5D
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(0, -195, 118, 130, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hai tay ôm bụng đau
    ctx.fillStyle = '#FDE68A';
    drawRoundedRect(ctx, -108, -225, 216, 48, 22);
    ctx.fill();
    ctx.stroke();

    drawStrainFace(ctx, 22, -355, 96, Math.max(0.65, g.strainLevel), '#FDE68A', state.time);
  } else {
    // 4. Tượng Thần Khổng Lồ Xì Hơi (tượng đá rêu xanh 2.5D)
    const stoneGrad = ctx.createLinearGradient(-130, -480, 130, 40);
    stoneGrad.addColorStop(0, '#94A3B8');
    stoneGrad.addColorStop(0.55, '#64748B');
    stoneGrad.addColorStop(1, '#334155');
    ctx.fillStyle = stoneGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;

    // Bệ đá
    drawRoundedRect(ctx, -150, -68, 300, 120, 20);
    ctx.fill();
    ctx.stroke();

    // Bụng tượng thần tròn 2.5D phồng lên khi chuẩn bị thổi
    const puff = 1 + g.strainLevel * 0.22;
    ctx.save();
    ctx.scale(puff, puff);
    ctx.beginPath();
    ctx.ellipse(0, -235, 138, 165, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Mảng rêu xanh hoạt hình
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.arc(-85, -340, 28, 0, Math.PI * 2);
    ctx.arc(92, -165, 24, 0, Math.PI * 2);
    ctx.fill();

    drawStrainFace(ctx, 0, -430, 102, g.strainLevel, '#94A3B8', state.time);
  }

  ctx.restore();

  // Vòng bóng đen cảnh báo 1 giây dưới mặt đất (vẽ rõ ràng trước khi rơi/ngồi/thổi!)
  if (g.warnActive) {
    drawGroundWarningRing(ctx, g.warnX, g.warnY, g.warnProgress, g.variant === 'fart_statue' ? '#84CC16' : g.variant === 'baby_diaper' ? '#F59E0B' : '#162231');
  }
  for (const d of g.drops) {
    if (d.warnTimer > 0) {
      const prog = clamp(1 - d.warnTimer / WARN_DURATION, 0, 1);
      drawGroundWarningRing(ctx, d.x + d.w / 2, d.targetY, prog, '#162231');
    }
  }
}

function drawGroundWarningRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  color: string
): void {
  const pulse = 0.85 + Math.sin(progress * Math.PI * 8) * 0.15;
  const rx = (22 + progress * 28) * pulse;
  const ry = (8 + progress * 8) * pulse;
  ctx.save();
  ctx.fillStyle = color === '#162231' ? `rgba(15, 23, 42, ${0.32 + progress * 0.48})` : `${color}55`;
  ctx.beginPath();
  ctx.ellipse(x, y - 4, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = progress > 0.65 ? '#EF4444' : '#FFE169';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.ellipse(x, y - 4, rx + 8, ry + 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Mũi tên cảnh báo nhỏ phía trên
  ctx.setLineDash([]);
  ctx.fillStyle = progress > 0.65 ? '#EF4444' : '#FFE169';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.font = '900 30px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText('!', x, y - 42 - progress * 12);
  ctx.fillText('!', x, y - 42 - progress * 12);
  ctx.restore();
}

function drawCartoonPoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  w: number,
  h: number,
  time: number,
  isMine: boolean
): void {
  ctx.save();
  ctx.translate(cx, bottomY);

  // Khói xanh nhạt hoạt hình vui nhộn
  ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
  for (let i = 0; i < 3; i++) {
    const oy = -h - 14 - ((time * 28 + i * 24) % 44);
    const ox = Math.sin(time * 4 + i * 2) * 14 + (i - 1) * 16;
    ctx.beginPath();
    ctx.arc(ox, oy, 9 + (i % 2) * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Các tầng xoắn kiểu emoji 💩 dễ thương 2.5D
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  const grad = ctx.createLinearGradient(-w / 2, -h, w / 2, 0);
  grad.addColorStop(0, '#B45309');
  grad.addColorStop(0.5, '#92400E');
  grad.addColorStop(1, '#713F12');
  ctx.fillStyle = grad;

  // Tầng đáy
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.24, w * 0.5, h * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tầng giữa
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.56, w * 0.36, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chóp xoắn cute (bãi mìn nâu thấp hơn, cục rơi cao nhọn hơn)
  if (!isMine) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -h * 0.7);
    ctx.quadraticCurveTo(w * 0.08, -h * 1.15, w * 0.14, -h * 0.92);
    ctx.quadraticCurveTo(w * 0.24, -h * 0.78, w * 0.16, -h * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Đôi mắt tròn cute
  [-1, 1].forEach((s) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(s * w * 0.14, -h * 0.48, w * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(s * w * 0.14, -h * 0.48, w * 0.048, 0, Math.PI * 2);
    ctx.fill();
  });

  // Nụ cười tinh nghịch
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, -h * 0.26, w * 0.11, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

export function renderGiantForeground(
  ctx: CanvasRenderingContext2D,
  state: WorldState
): void {
  const g = state.giantEvent;
  if (!g) return;

  // Vật thể rơi (cục phân hoạt hình cute / bãi mìn nâu)
  for (const d of g.drops) {
    if (d.warnTimer > 0) continue;
    drawCartoonPoop(ctx, d.x + d.w / 2, d.y + d.h, d.w, d.h, state.time + d.smokePhase, d.kind === 'mine');
  }

  // Sóng xung kích 2.5D của Em Bé Khổng Lồ Đóng Bỉm
  for (const sw of g.shockwaves) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 225, 105, ${sw.alpha})`;
    ctx.lineWidth = 14 * sw.alpha + 4;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y - 10, sw.radius, sw.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(56, 189, 248, ${sw.alpha * 0.85})`;
    ctx.lineWidth = 6 * sw.alpha + 2;
    ctx.beginPath();
    ctx.ellipse(sw.x, sw.y - 18, sw.radius * 0.92, sw.radius * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Luồng khói xanh lá hoạt hình của Tượng Thần Khổng Lồ Xì Hơi
  if (g.windActive) {
    ctx.save();
    const startX = g.windDir === -1 ? g.x - 48 : g.x + 48;
    for (let i = 0; i < 16; i++) {
      const frac = ((state.time * 2.2 + i / 16) % 1);
      const px = startX + g.windDir * frac * 1480;
      const py = 755 + Math.sin(frac * 10 + i) * 44;
      const r = 16 + frac * 34;
      ctx.fillStyle = `rgba(132, 204, 22, ${(1 - frac) * 0.56})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(63, 98, 18, ${(1 - frac) * 0.4})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bàn tay khổng lồ đang thò xuống nhấc cầu (có viền cảnh báo vàng + cánh tay hoạt hình)
  if (
    g.physicsTwist === 'giant_snatch_bridge' &&
    g.snatchPhase &&
    g.snatchPhase !== 'idle' &&
    (g.snatchPlatIndex ?? -1) >= 0
  ) {
    const pl = state.platforms[g.snatchPlatIndex ?? -1];
    if (pl) {
      const cx = pl.x + pl.w / 2;
      const baseY = g.snatchBaseY ?? pl.baseY;
      const handY =
        g.snatchPhase === 'warn'
          ? baseY - 260 + (g.snatchProgress ?? 0) * 240
          : pl.y;
      ctx.save();
      if (g.snatchPhase === 'warn') {
        ctx.strokeStyle = '#FFE169';
        ctx.lineWidth = 6;
        ctx.setLineDash([12, 8]);
        ctx.strokeRect(pl.x - 6, baseY - 6, pl.w + 12, pl.h + 12);
        ctx.setLineDash([]);
      }
      // Cánh tay khổng lồ từ trên trời (tỷ lệ gọn 50% không che tầm nhìn)
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      drawRoundedRect(ctx, cx - 20, handY - 360, 40, 330, 18);
      ctx.fill();
      ctx.stroke();
      // Bàn tay nắm lấy bệ cầu
      ctx.fillStyle = '#FED7AA';
      drawRoundedRect(ctx, cx - 42, handY - 34, 84, 38, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Luồng hơi gió hoạt hình khi thổi bay cửa đích
  if ((g.doorBlowAnim ?? 0) > 0) {
    ctx.save();
    const t = 1 - (g.doorBlowAnim ?? 0);
    const gx = state.goal.x + state.goal.w / 2;
    const gy = state.goal.y + state.goal.h / 2;
    ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - t) * 0.9})`;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const oy = (i - 1.5) * 32;
      ctx.beginPath();
      ctx.moveTo(gx - 120 - t * 90, gy + oy);
      ctx.lineTo(gx - 20 - t * 40, gy + oy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dòng cảnh báo nhỏ gọn khi bẫy vật lý đang kích hoạt
  if (g.twistWarningText) {
    ctx.save();
    const tx = clamp(state.player.x + state.player.w / 2, 340, 1580);
    const ty = Math.max(135, state.player.y - 108);
    ctx.font = '800 24px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeText(g.twistWarningText, tx, ty);
    ctx.fillStyle = '#FFE169';
    ctx.fillText(g.twistWarningText, tx, ty);
    ctx.restore();
  }
}
