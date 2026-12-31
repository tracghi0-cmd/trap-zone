import type { GoalDoor, Platform, Spike } from './types';
import { WORLD_H, WORLD_W } from './types';

export type WeatherBiomeId = 'morning' | 'sunset' | 'night' | 'rain' | 'snow' | 'volcano';

export interface BiomeSpec {
  id: WeatherBiomeId;
  label: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  // Underground Dragon Boy 2.5D strata palette
  soilTop: string;
  soilMid: string;
  rockDeep: string;
  bedrock: string;
  strataLine: string;
  crystalPrimary: string;
  crystalHighlight: string;
  crystalGlow: string;
  rootColor: string;
  mossColor: string;
  grassTip: string;
  flowerColors: string[];
  stoneColor: string;
  cavernDark: string;
  cloudTint: string;
  lavaActive?: boolean;
  snowCap?: boolean;
}

const INK = '#162231';

export const BIOME_SPECS: Record<WeatherBiomeId, BiomeSpec> = {
  morning: {
    id: 'morning',
    label: 'Nắng ban mai',
    skyTop: '#2596F3',
    skyMid: '#7DD3FC',
    skyBottom: '#E0F7FA',
    sunColor: '#FFE866',
    sunGlow: 'rgba(255, 248, 196, 0.72)',
    hillFar: '#46A0D9',
    hillMid: '#37A86B',
    hillNear: '#2E8B57',
    soilTop: '#8D5524',
    soilMid: '#6E4020',
    rockDeep: '#453028',
    bedrock: '#241B26',
    strataLine: '#3B2316',
    crystalPrimary: '#10B981',
    crystalHighlight: '#A7F3D0',
    crystalGlow: 'rgba(16, 185, 129, 0.34)',
    rootColor: '#4E2A14',
    mossColor: '#4ADE80',
    grassTip: '#4ADE80',
    flowerColors: ['#FDE047', '#FB7185', '#FFFFFF', '#60A5FA'],
    stoneColor: '#94A3B8',
    cavernDark: '#1A1118',
    cloudTint: 'rgba(255, 255, 255, 0.88)',
  },
  sunset: {
    id: 'sunset',
    label: 'Hoàng hôn rực rỡ',
    skyTop: '#7C2D6E',
    skyMid: '#EA580C',
    skyBottom: '#FDE047',
    sunColor: '#FFF08A',
    sunGlow: 'rgba(255, 196, 107, 0.76)',
    hillFar: '#9D4EDD',
    hillMid: '#9A3412',
    hillNear: '#5C2232',
    soilTop: '#7C3E1D',
    soilMid: '#5B2D1C',
    rockDeep: '#3A1F28',
    bedrock: '#1F1221',
    strataLine: '#2E1818',
    crystalPrimary: '#F59E0B',
    crystalHighlight: '#FEF08A',
    crystalGlow: 'rgba(245, 158, 11, 0.36)',
    rootColor: '#431C12',
    mossColor: '#D97706',
    grassTip: '#F59E0B',
    flowerColors: ['#FDE047', '#FB923C', '#FCA5A5', '#FEF3C7'],
    stoneColor: '#A1887F',
    cavernDark: '#180D16',
    cloudTint: 'rgba(255, 214, 170, 0.82)',
  },
  night: {
    id: 'night',
    label: 'Đêm trăng sao',
    skyTop: '#0B102E',
    skyMid: '#1E1B4B',
    skyBottom: '#4338CA',
    sunColor: '#FEF9C3',
    sunGlow: 'rgba(224, 231, 255, 0.45)',
    hillFar: '#1E2758',
    hillMid: '#192247',
    hillNear: '#13203A',
    soilTop: '#47335C',
    soilMid: '#312346',
    rockDeep: '#221836',
    bedrock: '#120C22',
    strataLine: '#1A1128',
    crystalPrimary: '#A855F7',
    crystalHighlight: '#E9D5FF',
    crystalGlow: 'rgba(192, 132, 252, 0.42)',
    rootColor: '#2B1B3D',
    mossColor: '#34D399',
    grassTip: '#2DD4BF',
    flowerColors: ['#C084FC', '#67E8F9', '#FEF08A', '#F472B6'],
    stoneColor: '#64748B',
    cavernDark: '#0C0818',
    cloudTint: 'rgba(165, 180, 252, 0.28)',
  },
  rain: {
    id: 'rain',
    label: 'Mưa rào & Sấm chớp',
    skyTop: '#1E293B',
    skyMid: '#334155',
    skyBottom: '#64748B',
    sunColor: '#CBD5E1',
    sunGlow: 'rgba(148, 163, 184, 0.35)',
    hillFar: '#3F5266',
    hillMid: '#2D4356',
    hillNear: '#1E3A3F',
    soilTop: '#594236',
    soilMid: '#3D312E',
    rockDeep: '#272936',
    bedrock: '#151924',
    strataLine: '#1C1C26',
    crystalPrimary: '#38BDF8',
    crystalHighlight: '#BAE6FD',
    crystalGlow: 'rgba(56, 189, 248, 0.42)',
    rootColor: '#2F201A',
    mossColor: '#22C55E',
    grassTip: '#34D399',
    flowerColors: ['#93C5FD', '#E2E8F0', '#FDE68A', '#67E8F9'],
    stoneColor: '#64748B',
    cavernDark: '#0E121B',
    cloudTint: 'rgba(71, 85, 105, 0.72)',
  },
  snow: {
    id: 'snow',
    label: 'Tuyết rơi mùa đông',
    skyTop: '#3B82C4',
    skyMid: '#93C5FD',
    skyBottom: '#EFF6FF',
    sunColor: '#FFFFFF',
    sunGlow: 'rgba(224, 242, 254, 0.8)',
    hillFar: '#93B6D4',
    hillMid: '#B9D6EC',
    hillNear: '#DCEBF7',
    soilTop: '#5C6F82',
    soilMid: '#3F5164',
    rockDeep: '#2A394A',
    bedrock: '#172230',
    strataLine: '#1F2C3B',
    crystalPrimary: '#67E8F9',
    crystalHighlight: '#ECFEFF',
    crystalGlow: 'rgba(103, 232, 249, 0.44)',
    rootColor: '#334155',
    mossColor: '#BAE6FD',
    grassTip: '#E0F2FE',
    flowerColors: ['#E0F2FE', '#93C5FD', '#FFFFFF', '#DDD6FE'],
    stoneColor: '#94A3B8',
    cavernDark: '#0F1A26',
    cloudTint: 'rgba(255, 255, 255, 0.92)',
    snowCap: true,
  },
  volcano: {
    id: 'volcano',
    label: 'Núi lửa & Dung nham',
    skyTop: '#3B0712',
    skyMid: '#991B1B',
    skyBottom: '#F97316',
    sunColor: '#FDE047',
    sunGlow: 'rgba(251, 146, 60, 0.75)',
    hillFar: '#6B181E',
    hillMid: '#4A1216',
    hillNear: '#2D1418',
    soilTop: '#5C2618',
    soilMid: '#3C1B1A',
    rockDeep: '#271316',
    bedrock: '#160B0E',
    strataLine: '#1F0C0F',
    crystalPrimary: '#FB923C',
    crystalHighlight: '#FEF08A',
    crystalGlow: 'rgba(249, 115, 22, 0.48)',
    rootColor: '#3D140E',
    mossColor: '#F97316',
    grassTip: '#FB923C',
    flowerColors: ['#FDBA74', '#FEF08A', '#F87171', '#FDE047'],
    stoneColor: '#57534E',
    cavernDark: '#120709',
    cloudTint: 'rgba(69, 26, 26, 0.52)',
    lavaActive: true,
  },
};

const BIOME_ORDER: WeatherBiomeId[] = ['morning', 'sunset', 'night', 'rain', 'snow', 'volcano'];

/** Switches biome cleanly every 10 display stages (20 climate zones across 200 stages). */
export function getBiomeForStage(displayStage: number): BiomeSpec {
  const safe = Math.max(1, Math.floor(displayStage || 1));
  const zoneIdx = Math.floor((safe - 1) / 10) % BIOME_ORDER.length;
  return BIOME_SPECS[BIOME_ORDER[zoneIdx]];
}

/** Simple deterministic hash in [0, 1). */
function seeded01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Full-screen seamless sky backdrop covering portrait & landscape canvases with zero seam. */
export function drawBiomeSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  biome: BiomeSpec,
  time: number,
  cw: number,
  ch: number
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0, biome.skyTop);
  grad.addColorStop(0.54, biome.skyMid);
  grad.addColorStop(0.84, biome.skyBottom);
  grad.addColorStop(1, biome.bedrock);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle lightning sky glow in rain biome (distant background flash, non-blinding)
  if (biome.id === 'rain') {
    const cycle = time % 6.8;
    if (cycle > 5.95 && cycle < 6.08) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (cycle > 6.18 && cycle < 6.26) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  // Twinkling starfield across upper portrait & landscape sky during night
  if (biome.id === 'night') {
    ctx.save();
    for (let i = 0; i < 48; i++) {
      const sx = seeded01(i * 13.7 + 1.1) * cw;
      const sy = seeded01(i * 7.3 + 4.9) * (ch * 0.72);
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * (1.2 + (i % 5) * 0.4) + i * 2.1));
      const r = (0.9 + seeded01(i * 3.1) * 1.9) * (cw > 900 ? 1.3 : 1);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = i % 7 === 0 ? '#FEF08A' : i % 5 === 0 ? '#BAE6FD' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Sun (or crescent moon at night) + soft atmospheric glow inside world space. */
export function drawBiomeCelestial(
  ctx: CanvasRenderingContext2D,
  biome: BiomeSpec,
  cameraX: number,
  time: number
): void {
  const cx = 1500 - cameraX * 0.04;
  const cy = biome.id === 'sunset' ? 420 : biome.id === 'night' ? 90 : 185;

  ctx.save();
  ctx.translate(cx, cy);

  const glowRadius = biome.id === 'sunset' ? 420 : 320;
  const rayGrad = ctx.createRadialGradient(0, 0, 36, 0, 0, glowRadius);
  rayGrad.addColorStop(0, biome.sunGlow);
  rayGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
  rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = rayGrad;
  ctx.beginPath();
  ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  if (biome.id === 'morning' || biome.id === 'sunset') {
    ctx.save();
    ctx.rotate(time * 0.07);
    ctx.fillStyle =
      biome.id === 'morning' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(254, 240, 138, 0.14)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-32, -420);
      ctx.lineTo(32, -420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (biome.id === 'night') {
    // Crisp crescent moon
    ctx.fillStyle = biome.sunColor;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = biome.skyMid;
    ctx.beginPath();
    ctx.arc(28, -14, 62, 0, Math.PI * 2);
    ctx.fill();
  } else if (biome.id !== 'rain') {
    ctx.fillStyle = biome.sunColor;
    ctx.beginPath();
    ctx.arc(0, 0, biome.id === 'sunset' ? 92 : 74, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Distant jagged lightning bolt inside rain biome background
  if (biome.id === 'rain') {
    const cycle = time % 6.8;
    if (cycle > 5.95 && cycle < 6.1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(420, -400);
      ctx.lineTo(380, -120);
      ctx.lineTo(440, -60);
      ctx.lineTo(370, 260);
      ctx.lineTo(410, 320);
      ctx.lineTo(350, 560);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * Rich 2.5D Dragon Boy (Ngọc Rồng Online)-style underground cross-section.
 * Fills 100% of the lower screen behind the mobile buttons while leaving recessed dark chasms under pits.
 */
export function drawUndergroundStrata25D(
  ctx: CanvasRenderingContext2D,
  biome: BiomeSpec,
  platforms: Platform[],
  time: number,
  displayStage: number
): void {
  const seed = displayStage * 13.37;
  // Start tightly below the main floor deck (y = 820) and extend far beyond bottom of any portrait phone
  const topY = 820;
  const bottomY = WORLD_H + 2600;
  const totalH = bottomY - topY;
  const leftX = -600;
  const rightX = WORLD_W + 600;
  const spanW = rightX - leftX;

  ctx.save();

  // 1. Base multi-tier underground rock wall (seamless to screen bottom)
  const earthGrad = ctx.createLinearGradient(0, topY, 0, topY + 1250);
  earthGrad.addColorStop(0, biome.soilTop);
  earthGrad.addColorStop(0.22, biome.soilMid);
  earthGrad.addColorStop(0.56, biome.rockDeep);
  earthGrad.addColorStop(1, biome.bedrock);
  ctx.fillStyle = earthGrad;
  ctx.fillRect(leftX, topY + 26, spanW, totalH);

  // Darken recessed chasm bands directly under pit gaps so pits stay 100% unmistakably clear!
  const mainFloors = platforms
    .filter((p) => !p.collapsed && p.kind !== 'invisible' && p.kind !== 'ceiling' && p.y >= 740 && p.y <= 900)
    .sort((a, b) => a.x - b.x);
  if (mainFloors.length > 0) {
    let cursor = 0;
    for (const fl of mainFloors) {
      if (fl.x > cursor + 24) {
        const gapW = fl.x - cursor;
        const chasmGrad = ctx.createLinearGradient(0, topY - 4, 0, topY + 420);
        chasmGrad.addColorStop(0, 'rgba(10, 14, 24, 0.86)');
        chasmGrad.addColorStop(0.55, 'rgba(10, 14, 24, 0.42)');
        chasmGrad.addColorStop(1, 'rgba(10, 14, 24, 0)');
        ctx.fillStyle = chasmGrad;
        ctx.fillRect(cursor, topY + 24, gapW, 420);
      }
      cursor = Math.max(cursor, fl.x + fl.w);
    }
  }

  // 2. Wavy horizontal sedimentary strata bands (layered Dragon Boy earth texture)
  const strataLayers = [
    { y: 928, amp: 14, freq: 0.0045, fill: biome.soilMid, alpha: 0.72 },
    { y: 1032, amp: 18, freq: 0.0038, fill: biome.rockDeep, alpha: 0.82 },
    { y: 1180, amp: 22, freq: 0.0032, fill: biome.bedrock, alpha: 0.65 },
    { y: 1380, amp: 20, freq: 0.0041, fill: biome.rockDeep, alpha: 0.52 },
  ];
  for (let i = 0; i < strataLayers.length; i++) {
    const l = strataLayers[i];
    ctx.fillStyle = l.fill;
    ctx.globalAlpha = l.alpha;
    ctx.beginPath();
    ctx.moveTo(leftX, bottomY);
    for (let x = leftX; x <= rightX; x += 64) {
      const wave =
        Math.sin(x * l.freq + seed + i * 2.1) * l.amp +
        Math.cos(x * l.freq * 2.1 - i) * (l.amp * 0.4);
      ctx.lineTo(x, l.y + wave);
    }
    ctx.lineTo(rightX, bottomY);
    ctx.closePath();
    ctx.fill();

    // Crisp cel-shaded seam line along each geological stratum
    ctx.globalAlpha = 0.48;
    ctx.strokeStyle = biome.strataLine;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = leftX; x <= rightX; x += 64) {
      const wave =
        Math.sin(x * l.freq + seed + i * 2.1) * l.amp +
        Math.cos(x * l.freq * 2.1 - i) * (l.amp * 0.4);
      if (x === leftX) ctx.moveTo(x, l.y + wave);
      else ctx.lineTo(x, l.y + wave);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 3. Recessed ancient cavern pockets with hanging stalactites
  const caverns = [
    { x: 260, y: 1090, rx: 148, ry: 74 },
    { x: 960, y: 1125, rx: 196, ry: 82 },
    { x: 1620, y: 1070, rx: 142, ry: 68 },
  ];
  for (let i = 0; i < caverns.length; i++) {
    const cv = caverns[i];
    ctx.fillStyle = biome.cavernDark;
    ctx.strokeStyle = biome.strataLine;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cv.x, cv.y, cv.rx, cv.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle rim lighting inside cave arch
    ctx.strokeStyle = biome.crystalGlow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cv.x, cv.y + 8, cv.rx - 10, cv.ry - 10, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Stalactites hanging from cave ceiling
    ctx.fillStyle = biome.rockDeep;
    for (let s = -2; s <= 2; s++) {
      const sx = cv.x + s * (cv.rx * 0.3);
      const sh = 24 + seeded01(seed + i * 9 + s * 3) * 28;
      ctx.beginPath();
      ctx.moveTo(sx - 10, cv.y - cv.ry + 10);
      ctx.lineTo(sx, cv.y - cv.ry + 10 + sh);
      ctx.lineTo(sx + 10, cv.y - cv.ry + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 4. Ancient mossy cut-stone dungeon bricks embedded in earth
  const brickClusters = [
    { x: 520, y: 970, cols: 4, rows: 2 },
    { x: 1210, y: 990, cols: 3, rows: 2 },
    { x: 140, y: 1230, cols: 4, rows: 2 },
    { x: 1380, y: 1245, cols: 5, rows: 2 },
  ];
  for (const cl of brickClusters) {
    for (let r = 0; r < cl.rows; r++) {
      for (let c = 0; c < cl.cols; c++) {
        const bx = cl.x + c * 48 + (r % 2) * 22;
        const by = cl.y + r * 28;
        ctx.fillStyle = biome.stoneColor;
        ctx.globalAlpha = 0.38;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, 44, 24, 5);
        ctx.fill();
        ctx.stroke();
        // Tiny moss tuft on top edge of ancient brick
        if (r === 0 && (c + r) % 2 === 0) {
          ctx.fillStyle = biome.mossColor;
          ctx.globalAlpha = 0.62;
          ctx.beginPath();
          ctx.roundRect(bx + 4, by - 2, 22, 7, 4);
          ctx.fill();
        }
      }
    }
  }
  ctx.globalAlpha = 1;

  // 5. Embedded dinosaur fossils (stylized skull & curved ribcage)
  drawFossilRibcage(ctx, 680 + (seeded01(seed + 2) * 90 - 45), 1140, biome.strataLine);
  drawFossilSkull(ctx, 1340 + (seeded01(seed + 5) * 80 - 40), 1165, biome.strataLine);

  // 6. Hanging underground tree roots descending beneath solid ground edges
  ctx.strokeStyle = biome.rootColor;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const rx = 60 + i * 118 + (seeded01(seed + i * 4.1) * 40 - 20);
    const len = 70 + seeded01(seed + i * 8.3) * 110;
    ctx.lineWidth = 6 + seeded01(seed + i * 2.2) * 5;
    ctx.beginPath();
    ctx.moveTo(rx, 875);
    ctx.bezierCurveTo(
      rx - 22,
      875 + len * 0.35,
      rx + 28,
      875 + len * 0.7,
      rx + (i % 2 === 0 ? -16 : 16),
      875 + len
    );
    ctx.stroke();
    // Secondary branch twig
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(rx + 6, 875 + len * 0.55);
    ctx.lineTo(rx + (i % 2 === 0 ? 30 : -30), 875 + len * 0.85);
    ctx.stroke();
  }

  // 7. Embedded pebbles & faceted earth boulders for crisp 2.5D depth
  for (let i = 0; i < 34; i++) {
    const px = seeded01(seed + i * 19.3) * (WORLD_W - 60) + 30;
    const py = 900 + seeded01(seed + i * 11.7) * 460;
    const rw = 14 + seeded01(seed + i * 5.9) * 24;
    const rh = rw * (0.58 + seeded01(seed + i * 3.3) * 0.2);
    ctx.fillStyle = i % 3 === 0 ? biome.stoneColor : biome.soilTop;
    ctx.globalAlpha = 0.28 + seeded01(seed + i) * 0.2;
    ctx.strokeStyle = biome.strataLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(px, py, rw, rh, (i % 5) * 0.2 - 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 8. Glowing crystal veins & sparkling ore gems
  const crystalPositions = [
    { x: 185, y: 1015, s: 1.05, ang: -0.25 },
    { x: 430, y: 1185, s: 0.9, ang: 0.2 },
    { x: 825, y: 1035, s: 1.15, ang: -0.1 },
    { x: 1090, y: 1210, s: 1.0, ang: 0.3 },
    { x: 1520, y: 1005, s: 1.1, ang: -0.35 },
    { x: 1755, y: 1190, s: 0.95, ang: 0.18 },
    { x: 640, y: 1320, s: 0.85, ang: -0.15 },
    { x: 1280, y: 1345, s: 0.9, ang: 0.25 },
  ];
  for (let i = 0; i < crystalPositions.length; i++) {
    const cr = crystalPositions[i];
    const pulse = 0.65 + 0.35 * Math.sin(time * 2.6 + i * 1.4);
    drawCrystalCluster(ctx, cr.x, cr.y, cr.s, cr.ang, biome, pulse);
  }

  // 9. Flowing glowing magma veins underneath in Volcano biome!
  if (biome.lavaActive) {
    const lavaY = 1235;
    const pulse = 0.78 + 0.22 * Math.sin(time * 3.8);
    ctx.save();
    // Soft magma glow
    const glow = ctx.createLinearGradient(0, lavaY - 75, 0, lavaY + 85);
    glow.addColorStop(0, 'rgba(249, 115, 22, 0)');
    glow.addColorStop(0.5, `rgba(249, 115, 22, ${0.42 * pulse})`);
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(leftX, lavaY - 75, spanW, 160);

    // Molten river band
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    for (let x = leftX; x <= rightX; x += 48) {
      const w = Math.sin(x * 0.008 + time * 1.8) * 14;
      if (x === leftX) ctx.moveTo(x, lavaY + w);
      else ctx.lineTo(x, lavaY + w);
    }
    for (let x = rightX; x >= leftX; x -= 48) {
      const w = Math.cos(x * 0.007 - time * 1.4) * 12;
      ctx.lineTo(x, lavaY + 42 + w);
    }
    ctx.closePath();
    ctx.fill();

    // Bright yellow molten core streaks
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const lx = ((i * 250 + time * 64) % (WORLD_W + 240)) - 120;
      const ly = lavaY + 20 + Math.sin(lx * 0.01 + time * 2) * 8;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 72, ly + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawCrystalCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  biome: BiomeSpec,
  pulse: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Soft outer ore glow
  const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, 52);
  glow.addColorStop(0, biome.crystalGlow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = pulse;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -10, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Draw 3 faceted shards
  const shards = [
    { ox: -16, h: 36, w: 13, a: -0.35 },
    { ox: 15, h: 32, w: 12, a: 0.35 },
    { ox: 0, h: 48, w: 16, a: 0 },
  ];
  for (const sh of shards) {
    ctx.save();
    ctx.translate(sh.ox, 12);
    ctx.rotate(sh.a);
    ctx.fillStyle = biome.crystalPrimary;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -sh.h);
    ctx.lineTo(sh.w, -sh.h * 0.36);
    ctx.lineTo(sh.w * 0.65, 0);
    ctx.lineTo(-sh.w * 0.65, 0);
    ctx.lineTo(-sh.w, -sh.h * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright facet highlight
    ctx.fillStyle = biome.crystalHighlight;
    ctx.globalAlpha = 0.72 * pulse;
    ctx.beginPath();
    ctx.moveTo(0, -sh.h + 4);
    ctx.lineTo(0, -sh.h * 0.14);
    ctx.lineTo(-sh.w * 0.68, -sh.h * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.restore();
}

function drawFossilRibcage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.08);
  ctx.globalAlpha = 0.56;
  ctx.strokeStyle = '#E5DEC9';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  // Spine
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.quadraticCurveTo(0, -14, 68, 4);
  ctx.stroke();
  // Ribs
  for (let i = -2; i <= 2; i++) {
    const rx = i * 24;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(rx, -4);
    ctx.quadraticCurveTo(rx - 8, 22, rx + 8, 36);
    ctx.stroke();
  }
  // Tiny dark outline accent
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.38;
  ctx.beginPath();
  ctx.moveTo(-66, 4);
  ctx.quadraticCurveTo(0, -10, 68, 8);
  ctx.stroke();
  ctx.restore();
}

function drawFossilSkull(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.14);
  ctx.globalAlpha = 0.52;
  ctx.fillStyle = '#E5DEC9';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  // Cranium + snout
  ctx.beginPath();
  ctx.roundRect(-34, -22, 68, 34, 14);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(12, -8, 34, 20, 8);
  ctx.fill();
  ctx.stroke();
  // Eye socket & nostril
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-6, -6, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(34, -1, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Decorative surface grass tufts, wildflowers, rounded 2.5D bushes, stone milestones & snow caps.
 * Automatically skips spike zones and goal door so traps stay 100% crisp and unobstructed.
 */
export function drawSurfaceFlora25D(
  ctx: CanvasRenderingContext2D,
  biome: BiomeSpec,
  platforms: Platform[],
  spikes: Spike[],
  goal: GoalDoor,
  time: number,
  displayStage: number
): void {
  const seed = displayStage * 29.1;

  for (let pi = 0; pi < platforms.length; pi++) {
    const p = platforms[pi];
    if (p.collapsed || p.kind === 'invisible' || p.kind === 'ceiling' || p.kind === 'collapse') continue;
    if (p.w < 110 || p.y > WORLD_H + 120) continue;

    // Snow cap across top surface in Winter biome
    if (biome.snowCap) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(p.x - 4, p.y - 4, p.w + 8, 12, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const step = 76;
    for (let x = p.x + 28; x < p.x + p.w - 30; x += step) {
      // Skip goal door zone & any nearby spike
      if (x > goal.x - 24 && x < goal.x + goal.w + 24) continue;
      let nearSpike = false;
      for (let si = 0; si < spikes.length; si++) {
        const sp = spikes[si];
        if (Math.abs(sp.x + sp.w / 2 - x) < 42 && Math.abs(sp.y - p.y) < 48) {
          nearSpike = true;
          break;
        }
      }
      if (nearSpike) continue;

      const r = seeded01(seed + pi * 17 + x * 0.13);
      const sway = Math.sin(time * 2.6 + x * 0.04) * 3.2;

      if (r < 0.22 && p.w > 220) {
        // Rounded 2.5D bush behind ground lip
        ctx.save();
        ctx.fillStyle = biome.hillMid;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(x - 14, p.y - 8, 15, Math.PI, 0);
        ctx.arc(x + 4, p.y - 12, 19, Math.PI, 0);
        ctx.arc(x + 20, p.y - 7, 13, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (biome.snowCap) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(x + 4, p.y - 24, 14, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (r < 0.34 && p.w > 260) {
        // Small ancient stone milestone
        ctx.save();
        ctx.fillStyle = biome.stoneColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(x - 11, p.y - 28, 22, 28, [10, 10, 2, 2]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = biome.crystalPrimary;
        ctx.beginPath();
        ctx.arc(x, p.y - 16, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Swaying grass tuft
        ctx.save();
        ctx.strokeStyle = biome.grassTip;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 5, p.y + 1);
        ctx.quadraticCurveTo(x - 10 + sway, p.y - 10, x - 12 + sway * 1.4, p.y - 18);
        ctx.moveTo(x, p.y + 1);
        ctx.quadraticCurveTo(x + sway, p.y - 14, x + 2 + sway * 1.6, p.y - 22);
        ctx.moveTo(x + 5, p.y + 1);
        ctx.quadraticCurveTo(x + 11 + sway, p.y - 10, x + 13 + sway * 1.2, p.y - 16);
        ctx.stroke();

        // Tiny wildflower dot
        if (r > 0.62 && !biome.snowCap) {
          const fc = biome.flowerColors[Math.floor(x) % biome.flowerColors.length];
          ctx.fillStyle = fc;
          ctx.beginPath();
          ctx.arc(x + 2 + sway * 1.5, p.y - 23, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
}

/** Zero-GC screen-space atmospheric weather particles (birds, leaves, fireflies, rain, snow, ash). */
export function drawBiomeWeatherParticles(
  ctx: CanvasRenderingContext2D,
  biome: BiomeSpec,
  time: number,
  cw: number,
  ch: number
): void {
  const isCompact = cw < 640;
  ctx.save();

  if (biome.id === 'morning' || biome.id === 'sunset') {
    // Distant soaring birds / storks
    const count = isCompact ? 5 : 8;
    ctx.strokeStyle = biome.id === 'morning' ? 'rgba(22, 34, 49, 0.42)' : 'rgba(67, 20, 7, 0.56)';
    ctx.lineWidth = isCompact ? 2 : 2.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const speed = 28 + (i % 3) * 14;
      const bx = (((i * (cw / count) + time * speed) % (cw + 120)) - 60);
      const by = ch * (0.14 + (i % 4) * 0.085) + Math.sin(time * 2.2 + i) * 10;
      const flap = Math.sin(time * 8 + i * 1.9) * 5;
      const span = isCompact ? 9 : 13;
      ctx.beginPath();
      ctx.moveTo(bx - span, by - flap);
      ctx.quadraticCurveTo(bx - span * 0.4, by - 6, bx, by);
      ctx.quadraticCurveTo(bx + span * 0.4, by - 6, bx + span, by - flap);
      ctx.stroke();
    }

    // Golden autumn leaves drifting diagonally in sunset biome
    if (biome.id === 'sunset') {
      const leafCount = isCompact ? 14 : 24;
      for (let i = 0; i < leafCount; i++) {
        const lx = (((seeded01(i * 11.3) * cw - time * (32 + (i % 4) * 12)) % cw) + cw) % cw;
        const ly = (((seeded01(i * 6.7) * ch + time * (28 + (i % 3) * 14)) % ch) + ch) % ch;
        const rot = time * (2.4 + (i % 3)) + i;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = i % 2 === 0 ? '#FBBF24' : '#F97316';
        ctx.beginPath();
        ctx.ellipse(0, 0, isCompact ? 4.5 : 6, isCompact ? 2.2 : 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (biome.id === 'night') {
    // Glowing twinkling fireflies drifting gently
    const count = isCompact ? 14 : 24;
    for (let i = 0; i < count; i++) {
      const fx =
        ((seeded01(i * 17.9) * cw + Math.sin(time * 0.8 + i * 2.1) * 44) % cw + cw) % cw;
      const fy =
        ((seeded01(i * 9.3) * ch * 0.82 + Math.cos(time * 1.1 + i * 1.7) * 28) % ch + ch) % ch;
      const glow = 0.25 + 0.75 * Math.abs(Math.sin(time * 2.6 + i * 3.1));
      ctx.globalAlpha = glow;
      ctx.fillStyle = i % 3 === 0 ? '#A3E635' : '#FEF08A';
      ctx.beginPath();
      ctx.arc(fx, fy, isCompact ? 2.6 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = glow * 0.3;
      ctx.beginPath();
      ctx.arc(fx, fy, isCompact ? 7 : 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome.id === 'rain') {
    // Crisp slanted falling rain streaks
    const count = isCompact ? 42 : 76;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = isCompact ? 1.3 : 1.8;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx =
        (((seeded01(i * 23.1) * cw - time * (260 + (i % 5) * 45)) % (cw + 80)) + cw + 80) %
          (cw + 80) -
        40;
      const ry =
        ((seeded01(i * 14.3) * ch + time * (680 + (i % 4) * 120)) % (ch + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 26);
    }
    ctx.stroke();
  } else if (biome.id === 'snow') {
    // Gently drifting white snowflakes
    const count = isCompact ? 34 : 64;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < count; i++) {
      const sway = Math.sin(time * 1.4 + i) * 18;
      const sx = ((seeded01(i * 19.7) * cw + sway) % cw + cw) % cw;
      const sy = (seeded01(i * 8.1) * ch + time * (42 + (i % 4) * 16)) % ch;
      const r = (isCompact ? 1.8 : 2.6) + (i % 3) * 0.9;
      ctx.globalAlpha = 0.55 + (i % 3) * 0.15;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (biome.id === 'volcano') {
    // Rising hot glowing embers & drifting dark ash
    const count = isCompact ? 22 : 38;
    for (let i = 0; i < count; i++) {
      const ex =
        ((seeded01(i * 15.1) * cw + Math.sin(time * 2.1 + i) * 26) % cw + cw) % cw;
      const ey =
        ch - ((seeded01(i * 10.9) * ch + time * (52 + (i % 4) * 22)) % ch);
      const isEmber = i % 3 !== 0;
      ctx.globalAlpha = isEmber ? 0.55 + 0.4 * Math.sin(time * 6 + i) : 0.45;
      ctx.fillStyle = isEmber ? (i % 2 === 0 ? '#FDE047' : '#FB923C') : '#292524';
      ctx.beginPath();
      ctx.arc(ex, ey, isEmber ? (isCompact ? 2.1 : 3.1) : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
