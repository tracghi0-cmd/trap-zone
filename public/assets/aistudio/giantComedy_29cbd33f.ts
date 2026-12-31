import { audio } from './audio';
import { aabbOverlap, clamp, HAZARD_HITBOX_SCALE, shrinkRect } from './physics';
import type {
  GiantDropItem,
  GiantEventState,
  GiantVariant,
  WorldState,
} from './types';

const INK = '#162231';
const WARN_DURATION = 1.0; // Đúng 1.0 giây cảnh báo bóng đen trên mặt đất

export interface GiantStageSpec {
  variant: GiantVariant;
  interval: number;
  dropCount: number;
  windDir?: -1 | 1;
  hint: string;
}

/**
 * 34 màn thuộc Nhóm 2 MỚI: "Người Khổng Lồ Tấu Hài & Bẫy Mùi Hương"
 * (Toàn bộ 38 màn UI cũ đã được chuyển sang Nhóm 6 để giữ nguyên 100% nội dung).
 * Chia đều cho 4 biến thể: 9 Ông Chú Bụng Bia + 9 Em Bé Đóng Bỉm + 8 Gã Đau Bụng + 8 Tượng Thần Xì Hơi.
 */
export const GIANT_STAGE_SPECS: Record<number, GiantStageSpec> = {
  // === 1. ÔNG CHÚ BỤNG BIA KHỔNG LỒ (9 màn) ===
  16: { variant: 'uncle_beer', interval: 2.8, dropCount: 1, hint: 'Coi chừng bầu trời đổ mưa socola — thấy bóng đen thì nhảy né sang bên!' },
  31: { variant: 'uncle_beer', interval: 2.6, dropCount: 2, hint: 'Ông chú phía sau đang rặn đỏ mặt, đừng đứng dưới hai cái bóng tròn trên đầu!' },
  51: { variant: 'uncle_beer', interval: 2.5, dropCount: 2, hint: 'Nghe tiếng "ư ư" là chuẩn bị chạy khỏi vùng bóng đen ngay nhé!' },
  81: { variant: 'uncle_beer', interval: 2.4, dropCount: 2, hint: 'Socola bay xuống rất êm nhưng trúng đúng tâm là dẹp lép như bánh tráng!' },
  83: { variant: 'uncle_beer', interval: 2.7, dropCount: 1, hint: 'Đợi cái bóng đen hiện lên rồi lướt nhanh qua trước khi chú kịp thả.' },
  104: { variant: 'uncle_beer', interval: 2.3, dropCount: 2, hint: 'Ông chú bụng bia nhắm hơi chuẩn đấy — giữ nhịp chạy và né vùng tối!' },
  121: { variant: 'uncle_beer', interval: 2.2, dropCount: 3, hint: 'Mưa socola ba chấm liên hoàn! Cứ cách ra khỏi vòng đen 1 giây là an toàn.' },
  151: { variant: 'uncle_beer', interval: 2.4, dropCount: 2, hint: 'Bầu trời hôm nay không có nắng, chỉ có bóng đen cảnh báo dưới chân thôi.' },
  181: { variant: 'uncle_beer', interval: 2.1, dropCount: 3, hint: 'Ông chú hết giờ nghỉ rồi, chạy lách qua từng cái bóng tròn trước khi nó đáp!' },

  // === 2. EM BÉ KHỔNG LỒ ĐÓNG BỈM (9 màn) ===
  28: { variant: 'baby_diaper', interval: 3.1, dropCount: 1, hint: 'Bé ngoan sắp ngồi phịch xuống sàn rồi — bật cao lên để cưỡi sóng xung kích!' },
  37: { variant: 'baby_diaper', interval: 2.9, dropCount: 1, hint: 'Thấy vòng vàng dưới tã bỉm sáng lên thì nhảy nhẹ qua sóng đẩy nhé.' },
  53: { variant: 'baby_diaper', interval: 2.7, dropCount: 1, hint: 'Đừng đứng gần chỗ em bé khổng lồ đáp đất kẻo bị hất tung lên mây!' },
  85: { variant: 'baby_diaper', interval: 2.8, dropCount: 1, hint: 'Sóng xung kích của bỉm khổng lồ đẩy cực xa — canh đúng lúc nhảy vượt sóng!' },
  91: { variant: 'baby_diaper', interval: 2.6, dropCount: 1, hint: 'Bé bò ngang rồi mới ngồi xuống, nhìn bóng cảnh báo 1 giây là kịp bật.' },
  106: { variant: 'baby_diaper', interval: 2.5, dropCount: 1, hint: 'Nhảy đúp đúng nhịp khi sàn rung mạnh để tận dụng cú hất thành bước đệm!' },
  128: { variant: 'baby_diaper', interval: 2.5, dropCount: 1, hint: 'Đừng coi thường chiếc bỉm trắng khổng lồ, nó có sức bật như lò xo đấy.' },
  153: { variant: 'baby_diaper', interval: 2.4, dropCount: 1, hint: 'Mỗi tiếng "bủm" trầm của bé sẽ đẩy sóng lan hai bên, cứ nhảy qua là ổn.' },
  182: { variant: 'baby_diaper', interval: 2.3, dropCount: 1, hint: 'Em bé đóng bỉm đang tăng tốc bò qua màn, canh vòng cảnh báo mà bật nhé!' },

  // === 3. GÃ KHỔNG LỒ ĐAU BỤNG (8 màn) ===
  32: { variant: 'belly_runner', interval: 2.8, dropCount: 2, hint: 'Thấy bãi mìn nâu lấp lánh dưới chân thì nhảy vọt qua kẻo trượt dài!' },
  41: { variant: 'belly_runner', interval: 2.6, dropCount: 3, hint: 'Gã ôm bụng chạy ngang làm rung đất và rải bẫy — luôn chừa cú nhảy đúp phòng hờ!' },
  56: { variant: 'belly_runner', interval: 2.7, dropCount: 2, hint: 'Đạp trúng bãi socola hoạt hình là trượt không phanh, nhớ bật cao cứu mình!' },
  86: { variant: 'belly_runner', interval: 2.5, dropCount: 3, hint: 'Mìn nâu luôn có bóng tròn báo trước 1 giây, đi chậm một chút rồi nhảy qua!' },
  107: { variant: 'belly_runner', interval: 2.4, dropCount: 3, hint: 'Mặt gã tái mét rồi, chuẩn bị đón cơn mưa bẫy trượt khắp đường chạy.' },
  131: { variant: 'belly_runner', interval: 2.3, dropCount: 4, hint: 'Đừng bám sát sàn khi đất đang rung, dùng nhịp nhảy nhẹ để vượt bãi mìn.' },
  155: { variant: 'belly_runner', interval: 2.4, dropCount: 3, hint: 'Trượt vì bãi mìn cũng vui nhưng nhớ nhảy lại trước khi lao xuống mép!' },
  183: { variant: 'belly_runner', interval: 2.2, dropCount: 4, hint: 'Gã đau bụng chạy hết tốc lực rồi — cứ thấy bóng nhỏ là bật qua gọn gàng.' },

  // === 4. TƯỢNG THẦN KHỔNG LỒ XÌ HƠI (8 màn) ===
  38: { variant: 'fart_statue', interval: 3.4, dropCount: 1, windDir: -1, hint: 'Khi làn khói xanh thổi tới, giữ nhịp và đừng đuổi theo nút nhảy mất bình tĩnh!' },
  48: { variant: 'fart_statue', interval: 3.2, dropCount: 1, windDir: -1, hint: 'Tượng thần phồng bụng là sắp thổi khí đẩy lùi kèm choáng 3 giây đấy.' },
  60: { variant: 'fart_statue', interval: 3.1, dropCount: 1, windDir: -1, hint: 'Hơi xanh làm nút nhảy chạy khắp màn trong 3 giây — dùng phím Space hoặc bình tĩnh bám theo!' },
  87: { variant: 'fart_statue', interval: 3.0, dropCount: 1, windDir: -1, hint: 'Tượng đá có 1 giây báo hiệu khói xanh nhạt; bật lên cao tránh luồng chính nhé.' },
  109: { variant: 'fart_statue', interval: 2.9, dropCount: 1, windDir: 1, hint: 'Lần này luồng khói đẩy xuôi chiều về phía trước — coi chừng trượt quá đà!' },
  132: { variant: 'fart_statue', interval: 2.9, dropCount: 1, windDir: -1, hint: 'Vừa bị đẩy lùi vừa quay sao 3 giây: cứ giữ hướng phải chờ khói tan rồi tiến!' },
  158: { variant: 'fart_statue', interval: 2.8, dropCount: 1, windDir: -1, hint: 'Đừng hoảng khi nút nhảy nhảy tưng tưng — hết 3 giây nó lại ngoan ngay thôi.' },
  184: { variant: 'fart_statue', interval: 2.7, dropCount: 1, windDir: -1, hint: 'Tiếng "bủm" của tượng đá vang lên là lúc khói xanh quét ngang, nhảy lên trên đỉnh!' },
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
          const drop: GiantDropItem = {
            id: `poop_${g.cycleCount}_${i}`,
            kind: 'poop',
            x: dx - 40,
            y: 120 - i * 45,
            targetY: floorY,
            w: 80,
            h: 72,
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
          g.drops.push({
            id: `mine_${g.cycleCount}_${i}`,
            kind: 'mine',
            x: mx - 34,
            y: 440,
            targetY: my,
            w: 68,
            h: 46,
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
  const sx = 1 + g.squish * 0.16;
  const sy = 1 - g.squish * 0.14;
  ctx.translate(g.x, g.y);
  ctx.scale(g.facing * sx, sy);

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
  const rx = (34 + progress * 44) * pulse;
  const ry = (11 + progress * 11) * pulse;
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
    const startX = g.windDir === -1 ? g.x - 95 : g.x + 95;
    for (let i = 0; i < 16; i++) {
      const frac = ((state.time * 2.2 + i / 16) % 1);
      const px = startX + g.windDir * frac * 1480;
      const py = 720 + Math.sin(frac * 10 + i) * 74;
      const r = 28 + frac * 62;
      ctx.fillStyle = `rgba(132, 204, 22, ${(1 - frac) * 0.56})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(63, 98, 18, ${(1 - frac) * 0.4})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
}
