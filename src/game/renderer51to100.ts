import type { DevBossState, MovingHazard, WorldState } from './types';
import { BOSS_DRAW_SCALE, WORLD_H, WORLD_W } from './types';

const INK = '#162231';

/** Renders world-space hazards, overlays, and boss visuals for Levels 51-100. */
export function renderExtendedWorldVisuals(ctx: CanvasRenderingContext2D, state: WorldState): void {
  const m = state.meta;
  if (!m) return;

  // Màn 42 & Màn 161: Cột Đèn Giao Thông Troll 2.5D + tia sét phạt
  if (m.trafficLight) {
    drawTrafficLightPole25D(ctx, m.trafficLight, state.time);
    if ((m.trafficLight.lightningTimer ?? 0) > 0) {
      drawTrafficLightningBolt(
        ctx,
        m.trafficLight.lightningX ?? state.player.x + state.player.w / 2,
        m.trafficLight.lightningY ?? state.player.y + state.player.h,
        m.trafficLight.lightningTimer ?? 0,
        state.time
      );
    }
  }

  // Stage 62: Anti-jump purple force field
  if (m.antiJumpZone) {
    const z = m.antiJumpZone;
    ctx.save();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.fillRect(z.x, z.y, z.w, z.h);
    ctx.strokeRect(z.x, z.y, z.w, z.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 28px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CẤM BAY', z.x + z.w / 2, z.y + 52);
    ctx.restore();
  }

  // Stage 90: Mirage desert doors
  for (const md of m.mirageDoors ?? []) {
    if (md.faded) continue;
    ctx.save();
    ctx.globalAlpha = 0.72 + Math.sin(state.time * 8) * 0.16;
    ctx.fillStyle = '#0D9488';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(md.x, md.y, md.w, md.h, [28, 28, 4, 4]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(md.x + 14, md.y + 18, md.w - 28, md.h - 18, [20, 20, 0, 0]);
    ctx.fill();
    ctx.restore();
  }

  // Stage 97: Bubbling Lava floor highlight
  if (m.lavaFloor) {
    ctx.save();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(40, 812, 1820, 26);
    ctx.fillStyle = '#FACC15';
    for (let lx = 80; lx < 1840; lx += 110) {
      const bubbleY = 816 - Math.abs(Math.sin(state.time * 5 + lx * 0.02)) * 12;
      ctx.beginPath();
      ctx.arc(lx, bubbleY, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Stage 98: Black Hole Vortex behind goal
  if (m.blackHole?.active) {
    const bh = m.blackHole;
    ctx.save();
    ctx.translate(bh.x, bh.y);
    ctx.rotate(state.time * 3.2);
    const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, 145);
    grad.addColorStop(0, '#000000');
    grad.addColorStop(0.45, '#581C87');
    grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 145, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 52 + i * 26, i * 1.4, i * 1.4 + 2.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Stage 60: Conveyor chevron arrows
  if (m.conveyorPush) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 5;
    for (let x = 400; x < 1400; x += 90) {
      const shift = ((state.time * 160) % 90);
      const ax = x - shift;
      if (ax < 360 || ax > 1410) continue;
      ctx.beginPath();
      ctx.moveTo(ax + 12, 834);
      ctx.lineTo(ax, 846);
      ctx.lineTo(ax + 12, 858);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Stage 56: Elastic rubber band leash line
  if (m.rubberBand && !m.rubberBand.triggered && state.player.x > 640) {
    ctx.save();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(m.rubberBand.anchorX, 780);
    ctx.quadraticCurveTo((m.rubberBand.anchorX + state.player.x) / 2, 825, state.player.x + 12, state.player.y + 44);
    ctx.stroke();
    ctx.restore();
  }

  // Stage 75: Giant sliding "MÀN 75" HUD wall
  if (m.hudWall?.active) {
    const w = m.hudWall;
    ctx.save();
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(w.x, 630, w.w, w.h, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF4D5A';
    ctx.font = '800 38px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MÀN 75', w.x + w.w / 2, 725);
    ctx.fillStyle = INK;
    ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText('NHẢY QUA!', w.x + w.w / 2, 768);
    ctx.restore();
  }

  // Moving hazards (boulder, missile, slipper, piano, alarm, mosquito, bee, chest, ufo, anvil)
  for (const h of m.hazards ?? []) {
    if (!h.active && h.kind !== 'piano' && h.kind !== 'chest' && h.kind !== 'ufo') continue;
    drawMovingHazard(ctx, h, state.time);
  }

  // Stage 100: Ông Dev Troll Boss
  if (m.devBoss && !m.devBoss.defeated) {
    drawDevBoss(ctx, m.devBoss, state.time);
  }

  // Stage 65: Diagonal wind rain streaks
  if (m.windForce) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const rx = ((WORLD_W - (state.time * 920 + i * 173) % (WORLD_W + 200)) + 100);
      const ry = ((state.time * 420 + i * 97) % WORLD_H);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 44, ry + 26);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMovingHazard(ctx: CanvasRenderingContext2D, h: MovingHazard, time: number): void {
  const cx = h.x + h.w / 2;
  const cy = h.y + h.h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  if (h.rot) ctx.rotate(h.rot);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;

  switch (h.kind) {
    case 'boulder': {
      ctx.fillStyle = '#78716C';
      ctx.beginPath();
      ctx.arc(0, 0, h.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A8A29E';
      ctx.beginPath();
      ctx.arc(-22, -24, 24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'missile': {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(-h.w / 2, -h.h / 2, h.w, h.h, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(h.w / 2 - 14, -8, 22, 16);
      break;
    }
    case 'slipper': {
      // Classic Vietnamese honeycomb slipper ("Dép tổ ong")!
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.ellipse(0, 0, h.w / 2, h.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for (let hx = -18; hx <= 18; hx += 12) {
        ctx.beginPath();
        ctx.arc(hx, -4, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'piano': {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-h.w / 2, -h.h / 2, h.w, h.h, 12);
      ctx.fill();
      ctx.stroke();
      // Piano white keys
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-h.w / 2 + 10, h.h / 2 - 30, h.w - 20, 24);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      for (let kx = -h.w / 2 + 24; kx < h.w / 2 - 14; kx += 16) {
        ctx.beginPath();
        ctx.moveTo(kx, h.h / 2 - 30);
        ctx.lineTo(kx, h.h / 2 - 6);
        ctx.stroke();
      }
      break;
    }
    case 'alarm': {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, 0, h.w / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(0, 0, h.w / 2 - 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Clock hands
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -14);
      ctx.moveTo(0, 0);
      ctx.lineTo(10, 6);
      ctx.stroke();
      break;
    }
    case 'mosquito': {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      const flap = Math.sin(time * 40) * 8;
      ctx.beginPath();
      ctx.ellipse(-4, -10 + flap * 0.4, 14, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bee': {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-6, -12, 6, 24);
      ctx.fillRect(6, -10, 5, 20);
      break;
    }
    case 'chest': {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(-h.w / 2, -h.h / 2, h.w, h.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-10, -8, 20, 22);
      ctx.strokeRect(-10, -8, 20, 22);
      break;
    }
    case 'ufo': {
      // Green tractor beam
      ctx.save();
      ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
      ctx.beginPath();
      ctx.moveTo(-55, 24);
      ctx.lineTo(55, 24);
      ctx.lineTo(95, 760);
      ctx.lineTo(-95, 760);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Dome + saucer
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -10, 42, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.ellipse(0, 6, 86, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'anvil_drop': {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-h.w / 2, -h.h / 2, h.w, h.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 22px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('100T', 0, 8);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawDevBoss(ctx: CanvasRenderingContext2D, b: DevBossState, time: number): void {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(BOSS_DRAW_SCALE, BOSS_DRAW_SCALE);
  const shake = b.hurtTimer > 0 ? Math.sin(time * 60) * 10 : 0;
  ctx.translate(shake, 0);

  // Floating hoodie body
  ctx.fillStyle = b.hurtTimer > 0 ? '#FF4D5A' : '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-64, -20, 128, 128, 30);
  ctx.fill();
  ctx.stroke();

  // Goofy head + glasses
  ctx.fillStyle = '#FFDBB4';
  ctx.beginPath();
  ctx.arc(0, -68, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glasses
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(-38, -82, 30, 22);
  ctx.strokeRect(-38, -82, 30, 22);
  ctx.fillRect(8, -82, 30, 22);
  ctx.strokeRect(8, -82, 30, 22);

  // Evil smirk
  ctx.beginPath();
  ctx.arc(0, -54, 22, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Boss nameplate (bold outline for readability over bright moon/sun)
  ctx.font = '800 28px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.strokeText('ÔNG DEV TROLL', 0, -142);
  ctx.fillStyle = '#FFE169';
  ctx.fillText('ÔNG DEV TROLL', 0, -142);
  ctx.restore();
}

function drawTrafficLightPole25D(
  ctx: CanvasRenderingContext2D,
  tl: NonNullable<NonNullable<WorldState['meta']>['trafficLight']>,
  time: number
): void {
  const poleX = 960;
  const housingY = 185;
  const housingW = 104;
  const housingH = 246;
  const isRed = tl.color === 'red';
  const isYellow = tl.color === 'yellow';
  const isGreen = tl.color === 'green';
  const pulse = 0.85 + Math.sin(time * (isRed ? 12 : isYellow ? 18 : 5)) * 0.15;

  ctx.save();

  // Tall 2.5D steel pole descending behind floating platforms down to floor
  const poleGrad = ctx.createLinearGradient(poleX - 14, 0, poleX + 14, 0);
  poleGrad.addColorStop(0, '#334155');
  poleGrad.addColorStop(0.45, '#64748B');
  poleGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = poleGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fillRect(poleX - 13, housingY + housingH - 6, 26, 826 - (housingY + housingH - 6));
  ctx.strokeRect(poleX - 13, housingY + housingH - 6, 26, 826 - (housingY + housingH - 6));

  // Crossbar flange & mounting base
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(poleX - 28, housingY + housingH - 10, 56, 22, 6);
  ctx.fill();
  ctx.stroke();

  // 2.5D extruded side depth of the lamp box
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(poleX - housingW / 2 + 12, housingY + 8, housingW, housingH, 24);
  ctx.fill();
  ctx.stroke();

  // Main front housing
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(poleX - housingW / 2, housingY, housingW, housingH, 24);
  ctx.fill();
  ctx.stroke();

  // Subtle colored border glow matching active lamp
  const activeHex = isRed ? '#EF4444' : isYellow ? '#FACC15' : '#4ADE80';
  ctx.strokeStyle = activeHex;
  ctx.lineWidth = 4;
  ctx.globalAlpha = pulse * 0.8;
  ctx.beginPath();
  ctx.roundRect(poleX - housingW / 2 + 5, housingY + 5, housingW - 10, housingH - 10, 19);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 3 Lamps with hooded visors
  const lamps: Array<{ y: number; active: boolean; onColor: string; offColor: string; glow: string }> = [
    { y: housingY + 48, active: isRed, onColor: '#FF4D5A', offColor: '#451A1D', glow: 'rgba(239,68,68,0.55)' },
    { y: housingY + 123, active: isYellow, onColor: '#FACC15', offColor: '#42360F', glow: 'rgba(250,204,21,0.55)' },
    { y: housingY + 198, active: isGreen, onColor: '#4ADE80', offColor: '#123A24', glow: 'rgba(74,222,128,0.55)' },
  ];

  for (const lamp of lamps) {
    if (lamp.active) {
      const g = ctx.createRadialGradient(poleX, lamp.y, 10, poleX, lamp.y, 72 * pulse);
      g.addColorStop(0, lamp.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(poleX, lamp.y, 72 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hood visor
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(poleX, lamp.y - 4, 31, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lens
    ctx.fillStyle = lamp.active ? lamp.onColor : lamp.offColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(poleX, lamp.y, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gloss highlight
    if (lamp.active) {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.ellipse(poleX - 8, lamp.y - 9, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Right-side digital countdown plaque
  const secNum = Math.max(1, Math.ceil(tl.timer));
  const bx = poleX + housingW / 2 + 28;
  const by = housingY + housingH / 2 - 42;
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = activeHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(bx, by, 76, 84, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 44px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = activeHex;
  ctx.fillText(String(secNum), bx + 38, by + 44);
  ctx.textBaseline = 'alphabetic';

  // Top label sign above housing
  const signText = isRed ? (tl.isNearDoorTroll ? 'PHANH GẤP!' : 'ĐỨNG IM!') : isYellow ? 'CHUẨN BỊ!' : 'CHẠY ĐI!';
  ctx.font = '800 28px "Baloo 2", sans-serif';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.strokeText(signText, poleX, housingY - 18);
  ctx.fillStyle = activeHex;
  ctx.fillText(signText, poleX, housingY - 18);

  ctx.restore();
}

function drawTrafficLightningBolt(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  timer: number,
  time: number
): void {
  const alpha = Math.min(1, timer * 2.4);
  const jitter = Math.sin(time * 90) * 18;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Outer golden glow stroke
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 24;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(targetX - 30 + jitter * 0.5, -180);
  ctx.lineTo(targetX + 42 - jitter, 140);
  ctx.lineTo(targetX - 34 + jitter, 320);
  ctx.lineTo(targetX + 28 - jitter * 0.6, 510);
  ctx.lineTo(targetX, targetY - 20);
  ctx.stroke();

  // Inner bright white core
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 9;
  ctx.stroke();

  // Impact shock ring on player feet
  ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.beginPath();
  ctx.ellipse(targetX, targetY - 14, 72 * alpha + 20, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
