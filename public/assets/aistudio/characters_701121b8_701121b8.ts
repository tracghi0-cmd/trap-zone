import type { CharacterDef, CharacterId } from './types';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'blob',
    name: 'Cục Mỡ Núng Nính',
    tagline: 'Mềm nhũn · Nảy tưng tưng',
    accent: '#FF6B9D',
    secondary: '#FFB3C9',
    soundType: 'blob',
  },
  {
    id: 'duck',
    name: 'Con Vịt Ngáo',
    tagline: 'Mỏ vẩu · Kêu quạc quạc',
    accent: '#FFD43B',
    secondary: '#FF8C2B',
    soundType: 'duck',
  },
  {
    id: 'potato',
    name: 'Khoai Tây Mọc Chân',
    tagline: 'Nhăn nhó · Chạy siêu lầy',
    accent: '#C68B59',
    secondary: '#4ADE80',
    soundType: 'potato',
  },
  {
    id: 'uncle',
    name: 'Ông Chú Bụng Bia',
    tagline: 'Quần hoa · Lạch bạch',
    accent: '#38BDF8',
    secondary: '#FFCC99',
    soundType: 'uncle',
  },
  {
    id: 'poop',
    name: 'Cục Phân Cầu Vồng',
    tagline: 'Cute · Mặt gợi đòn',
    accent: '#A855F7',
    secondary: '#34D399',
    soundType: 'poop',
  },
  {
    id: 'chicken',
    name: 'Gà Thét',
    tagline: 'Hét toáng khi bay',
    accent: '#FACC15',
    secondary: '#EF4444',
    soundType: 'chicken',
  },
];

export interface DrawCharacterOpts {
  x: number; // center bottom x
  y: number; // bottom y
  size: number; // nominal height (~76 in world)
  facing: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  time: number;
  airTime: number;
  expression: 'derp' | 'scared' | 'smug' | 'dead' | 'celebrate';
  isEvilClone?: boolean;
  inflatingRatio?: number; // 0..1 turns red & trembles
  gravityDir?: 1 | -1;
}

const INK = '#162231';

export function drawCharacter(ctx: CanvasRenderingContext2D, id: CharacterId, opts: DrawCharacterOpts): void {
  const {
    x,
    y,
    size,
    facing,
    scaleX,
    scaleY,
    walkDist,
    time,
    airTime,
    expression,
    isEvilClone = false,
    inflatingRatio = 0,
    gravityDir = 1,
  } = opts;

  const s = size / 80;
  const runPhase = walkDist * 0.08;
  const bob = airTime > 0 ? 0 : Math.abs(Math.sin(runPhase)) * 5;
  const legSwing = airTime > 0 ? 0.55 : Math.sin(runPhase) * 0.65;
  const wobble = Math.sin(time * 8 + runPhase * 0.5) * (id === 'blob' ? 0.08 : 0.03);

  ctx.save();
  ctx.translate(x, gravityDir === 1 ? y : y - size);
  if (gravityDir === -1) {
    ctx.scale(1, -1);
  }
  ctx.scale(facing * scaleX * (1 + wobble), scaleY * (1 - wobble * 0.6));
  ctx.translate(0, -bob * s);

  if (isEvilClone) {
    ctx.filter = 'hue-rotate(155deg) saturate(1.4) contrast(1.12)';
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.6 * s;
  ctx.strokeStyle = INK;

  // Draw character body + legs + goofy face
  switch (id) {
    case 'blob':
      drawBlob(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'duck':
      drawDuck(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'potato':
      drawPotato(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'uncle':
      drawUncle(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'poop':
      drawPoop(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'chicken':
      drawChicken(ctx, s, legSwing, time, expression, airTime);
      break;
  }

  // Evil clone glowing red brows & devil horns
  if (isEvilClone) {
    ctx.filter = 'none';
    ctx.fillStyle = '#FF1F4B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8 * s;
    ctx.beginPath();
    ctx.moveTo(-18 * s, -68 * s);
    ctx.lineTo(-26 * s, -88 * s);
    ctx.lineTo(-6 * s, -73 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18 * s, -68 * s);
    ctx.lineTo(26 * s, -88 * s);
    ctx.lineTo(6 * s, -73 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Coin inflation warning blush
  if (inflatingRatio > 0.05) {
    ctx.fillStyle = `rgba(255, 45, 70, ${Math.min(0.65, inflatingRatio * 0.72)})`;
    ctx.beginPath();
    ctx.arc(0, -38 * s, 38 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGoofyEyes(
  ctx: CanvasRenderingContext2D,
  s: number,
  lx: number,
  ly: number,
  rx: number,
  ry: number,
  rLeft: number,
  rRight: number,
  expr: DrawCharacterOpts['expression'],
  crossEyed = true
): void {
  // Whites
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6 * s;

  ctx.beginPath();
  ctx.arc(lx * s, ly * s, rLeft * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(rx * s, ry * s, rRight * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (expr === 'dead') {
    ctx.lineWidth = 2.8 * s;
    const drawX = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo((cx - r * 0.5) * s, (cy - r * 0.5) * s);
      ctx.lineTo((cx + r * 0.5) * s, (cy + r * 0.5) * s);
      ctx.moveTo((cx + r * 0.5) * s, (cy - r * 0.5) * s);
      ctx.lineTo((cx - r * 0.5) * s, (cy + r * 0.5) * s);
      ctx.stroke();
    };
    drawX(lx, ly, rLeft);
    drawX(rx, ry, rRight);
    return;
  }

  const pOff = crossEyed ? 2.4 : 1.5;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc((lx + pOff) * s, (ly + (expr === 'scared' ? -1 : 1.2)) * s, (rLeft * 0.36) * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc((rx - (crossEyed ? 2.8 : -1.5)) * s, (ry + (expr === 'scared' ? 1 : -1.2)) * s, (rRight * 0.34) * s, 0, Math.PI * 2);
  ctx.fill();

  // Specular highlights
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc((lx + pOff - 1.2) * s, (ly - 1.5) * s, 1.8 * s, 0, Math.PI * 2);
  ctx.arc((rx - (crossEyed ? 2.8 : -1.5) - 1.2) * s, (ry - 2.6) * s, 1.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawBlob(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  // Stubby pink feet
  ctx.fillStyle = '#FF4785';
  ctx.beginPath();
  ctx.ellipse((-12 + Math.sin(legSwing * 1.4) * 7) * s, -6 * s, 10 * s, 6 * s, legSwing * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse((12 - Math.sin(legSwing * 1.4) * 7) * s, -6 * s, 10 * s, 6 * s, -legSwing * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Big jiggly butt bump behind
  ctx.fillStyle = '#F25287';
  ctx.beginPath();
  ctx.arc(-22 * s, -28 * s, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main teardrop pink body with 2.5D shading
  const grad = ctx.createRadialGradient(-10 * s, -54 * s, 6 * s, 0, -34 * s, 40 * s);
  grad.addColorStop(0, '#FFB8CF');
  grad.addColorStop(0.55, '#FF6B9D');
  grad.addColorStop(1, '#E04278');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, -76 * s);
  ctx.bezierCurveTo(22 * s, -72 * s, 35 * s, -48 * s, 31 * s, -22 * s);
  ctx.bezierCurveTo(28 * s, -6 * s, -28 * s, -6 * s, -30 * s, -22 * s);
  ctx.bezierCurveTo(-34 * s, -48 * s, -18 * s, -70 * s, 0, -76 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top rim light
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.arc(-4 * s, -46 * s, 21 * s, -2.3, -1.2);
  ctx.stroke();

  // Goofy rosy cheeks
  ctx.fillStyle = 'rgba(255, 65, 100, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-10 * s, -31 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(22 * s, -31 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  drawGoofyEyes(ctx, s, -2, -45, 14, -43, 8.5, 10.5, expr, true);

  // Sticking-out wagging tongue
  ctx.fillStyle = '#FF3B6B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6 * s;
  const tongueWag = Math.sin(time * 14) * 3;
  ctx.beginPath();
  ctx.ellipse((10 + tongueWag * 0.4) * s, (-25 + (airTime > 0 ? 3 : 0)) * s, 7 * s, 8 * s, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawDuck(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  // Webbed orange feet
  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath();
  ctx.ellipse((-10 + Math.sin(legSwing * 1.4) * 9) * s, -6 * s, 13 * s, 6 * s, legSwing * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse((10 - Math.sin(legSwing * 1.4) * 9) * s, -6 * s, 13 * s, 6 * s, -legSwing * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tail tuft
  ctx.fillStyle = '#FFD43B';
  ctx.beginPath();
  ctx.moveTo(-26 * s, -32 * s);
  ctx.lineTo(-39 * s, -44 * s);
  ctx.lineTo(-22 * s, -42 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body
  const grad = ctx.createRadialGradient(-8 * s, -52 * s, 5 * s, 0, -34 * s, 36 * s);
  grad.addColorStop(0, '#FFF176');
  grad.addColorStop(0.65, '#FFD43B');
  grad.addColorStop(1, '#E6A800');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -36 * s, 26 * s, 31 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair feather
  ctx.beginPath();
  ctx.moveTo(-3 * s, -67 * s);
  ctx.quadraticCurveTo(-12 * s, -82 * s, -2 * s, -79 * s);
  ctx.quadraticCurveTo(6 * s, -84 * s, 4 * s, -66 * s);
  ctx.fill();
  ctx.stroke();

  // Flapping tiny wing
  const flap = airTime > 0 ? Math.sin(time * 32) * 0.85 : Math.sin(legSwing * 2) * 0.25;
  ctx.save();
  ctx.translate(-8 * s, -36 * s);
  ctx.rotate(-0.2 + flap);
  ctx.fillStyle = '#F7C927';
  ctx.beginPath();
  ctx.ellipse(-6 * s, 4 * s, 12 * s, 8 * s, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Giant protruding buck-tooth bill
  const openAmt = expr === 'scared' || airTime > 0 ? 7 : 0;
  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath();
  ctx.ellipse(25 * s, (-39 - openAmt * 0.4) * s, 17 * s, 8 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(24 * s, (-31 + openAmt * 0.5) * s, 14 * s, 6 * s, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Single derpy white tooth
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(21 * s, (-34 - openAmt * 0.3) * s, 6 * s, 5 * s);
  ctx.strokeRect(21 * s, (-34 - openAmt * 0.3) * s, 6 * s, 5 * s);

  drawGoofyEyes(ctx, s, 2, -52, 16, -54, 11, 9, expr, true);
}

function drawPotato(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  _airTime: number
): void {
  // Stick legs + tiny red sneakers
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2 * s;
  const lFootX = -12 + Math.sin(legSwing * 1.6) * 11;
  const rFootX = 12 - Math.sin(legSwing * 1.6) * 11;

  ctx.beginPath();
  ctx.moveTo(-10 * s, -18 * s);
  ctx.lineTo(lFootX * s, -6 * s);
  ctx.moveTo(10 * s, -18 * s);
  ctx.lineTo(rFootX * s, -6 * s);
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.lineWidth = 2.8 * s;
  ctx.beginPath();
  ctx.ellipse((lFootX + 4) * s, -5 * s, 10 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse((rFootX + 4) * s, -5 * s, 10 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sprouting leaf hair
  const sway = Math.sin(time * 7) * 4;
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.moveTo(0, -69 * s);
  ctx.quadraticCurveTo((-14 + sway) * s, -86 * s, (-22 + sway) * s, -73 * s);
  ctx.quadraticCurveTo(-12 * s, -69 * s, 0, -69 * s);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -69 * s);
  ctx.quadraticCurveTo((15 + sway) * s, -89 * s, (23 + sway) * s, -76 * s);
  ctx.quadraticCurveTo(10 * s, -69 * s, 0, -69 * s);
  ctx.fill();
  ctx.stroke();

  // Lumpy potato silhouette
  const grad = ctx.createRadialGradient(-8 * s, -52 * s, 8 * s, 0, -40 * s, 38 * s);
  grad.addColorStop(0, '#E2B07E');
  grad.addColorStop(0.65, '#C68B59');
  grad.addColorStop(1, '#8C5A34');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -71 * s);
  ctx.bezierCurveTo(26 * s, -72 * s, 32 * s, -48 * s, 26 * s, -24 * s);
  ctx.bezierCurveTo(21 * s, -10 * s, -23 * s, -11 * s, -27 * s, -25 * s);
  ctx.bezierCurveTo(-34 * s, -48 * s, -24 * s, -70 * s, 0, -71 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Potato spots
  ctx.fillStyle = '#8C5A34';
  ctx.beginPath();
  ctx.ellipse(-14 * s, -28 * s, 4 * s, 2.5 * s, 0.3, 0, Math.PI * 2);
  ctx.ellipse(15 * s, -24 * s, 3.2 * s, 2 * s, -0.4, 0, Math.PI * 2);
  ctx.ellipse(-17 * s, -55 * s, 2.6 * s, 1.8 * s, 0.1, 0, Math.PI * 2);
  ctx.fill();

  drawGoofyEyes(ctx, s, -3, -44, 15, -45, 7.5, 8.5, expr, false);

  // Grumpy scrunched unibrow
  ctx.strokeStyle = '#5C3A21';
  ctx.lineWidth = 4.2 * s;
  ctx.beginPath();
  ctx.moveTo(-12 * s, -55 * s);
  ctx.lineTo(6 * s, -49 * s);
  ctx.lineTo(24 * s, -57 * s);
  ctx.stroke();

  // Wavy grimacing mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-5 * s, -28 * s);
  ctx.quadraticCurveTo(3 * s, -34 * s, 9 * s, -27 * s);
  ctx.quadraticCurveTo(15 * s, -23 * s, 19 * s, -29 * s);
  ctx.stroke();
}

function drawUncle(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  _time: number,
  expr: DrawCharacterOpts['expression'],
  _airTime: number
): void {
  // Waddling legs & flip flops
  ctx.strokeStyle = '#FFCC99';
  ctx.lineWidth = 9 * s;
  const lx = -10 + Math.sin(legSwing * 1.3) * 8;
  const rx = 10 - Math.sin(legSwing * 1.3) * 8;
  ctx.beginPath();
  ctx.moveTo(-9 * s, -20 * s);
  ctx.lineTo(lx * s, -6 * s);
  ctx.moveTo(9 * s, -20 * s);
  ctx.lineTo(rx * s, -6 * s);
  ctx.stroke();

  ctx.fillStyle = '#0EA5E9';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.ellipse((lx + 4) * s, -4 * s, 10 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse((rx + 4) * s, -4 * s, 10 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Big protruding beer belly
  const bellyGrad = ctx.createRadialGradient(4 * s, -36 * s, 5 * s, 2 * s, -32 * s, 30 * s);
  bellyGrad.addColorStop(0, '#FFE0BD');
  bellyGrad.addColorStop(1, '#F2AE7E');
  ctx.fillStyle = bellyGrad;
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.ellipse(2 * s, -32 * s, 28 * s, 22 * s, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Belly button
  ctx.fillStyle = '#C97E53';
  ctx.beginPath();
  ctx.ellipse(14 * s, -28 * s, 3 * s, 2 * s, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Floral Hawaiian shorts
  ctx.fillStyle = '#0EA5E9';
  ctx.beginPath();
  ctx.moveTo(-24 * s, -29 * s);
  ctx.lineTo(27 * s, -29 * s);
  ctx.lineTo(23 * s, -12 * s);
  ctx.lineTo(-21 * s, -12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Little hibiscus dots on shorts
  ctx.fillStyle = '#FF5C8D';
  ctx.beginPath();
  ctx.arc(-10 * s, -20 * s, 4 * s, 0, Math.PI * 2);
  ctx.arc(8 * s, -18 * s, 3.8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFD43B';
  ctx.beginPath();
  ctx.arc(-10 * s, -20 * s, 1.5 * s, 0, Math.PI * 2);
  ctx.arc(8 * s, -18 * s, 1.5 * s, 0, Math.PI * 2);
  ctx.fill();

  // Shiny bald head
  const headGrad = ctx.createRadialGradient(-4 * s, -66 * s, 3 * s, 0, -56 * s, 22 * s);
  headGrad.addColorStop(0, '#FFF0E0');
  headGrad.addColorStop(1, '#F2AE7E');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, -57 * s, 19 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shiny bald glint
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-6 * s, -69 * s, 5.5 * s, 2.5 * s, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // 3 comb-over hairs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -67 * s);
  ctx.quadraticCurveTo(-2 * s, -82 * s, 10 * s, -72 * s);
  ctx.moveTo(-12 * s, -64 * s);
  ctx.quadraticCurveTo(0, -78 * s, 14 * s, -68 * s);
  ctx.stroke();

  drawGoofyEyes(ctx, s, -1, -56, 12, -55, 6.2, 6.8, expr, true);

  // Thick handlebar mustache
  ctx.fillStyle = '#3B2F2F';
  ctx.beginPath();
  ctx.moveTo(6 * s, -47 * s);
  ctx.bezierCurveTo(16 * s, -52 * s, 22 * s, -41 * s, 14 * s, -42 * s);
  ctx.bezierCurveTo(9 * s, -42 * s, 3 * s, -43 * s, -3 * s, -42 * s);
  ctx.bezierCurveTo(-11 * s, -41 * s, -5 * s, -52 * s, 6 * s, -47 * s);
  ctx.fill();
}

function drawPoop(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  _time: number,
  expr: DrawCharacterOpts['expression'],
  _airTime: number
): void {
  // Cute tiny boots
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse((-11 + Math.sin(legSwing * 1.4) * 7) * s, -5 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse((11 - Math.sin(legSwing * 1.4) * 7) * s, -5 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rainbow soft-serve tiers
  const tiers = [
    { y: -19, rx: 30, ry: 13, c: '#60A5FA' },
    { y: -34, rx: 24, ry: 12, c: '#34D399' },
    { y: -48, rx: 18, ry: 11, c: '#FACC15' },
  ];
  tiers.forEach((t) => {
    ctx.fillStyle = t.c;
    ctx.beginPath();
    ctx.ellipse(0, t.y * s, t.rx * s, t.ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Pink swirl peak
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.moveTo(-12 * s, -52 * s);
  ctx.quadraticCurveTo(0, -82 * s, 10 * s, -68 * s);
  ctx.quadraticCurveTo(2 * s, -62 * s, 12 * s, -52 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawGoofyEyes(ctx, s, -5, -35, 13, -35, 8.2, 8.2, expr, false);

  // Punchable smug grinning mouth
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -22 * s);
  ctx.quadraticCurveTo(8 * s, -12 * s, 18 * s, -24 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Little bow on peak
  ctx.fillStyle = '#FF4D6D';
  ctx.beginPath();
  ctx.ellipse(-10 * s, -66 * s, 6 * s, 4 * s, -0.4, 0, Math.PI * 2);
  ctx.ellipse(-2 * s, -63 * s, 6 * s, 4 * s, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawChicken(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  // Skinny orange legs
  ctx.strokeStyle = '#FF7A1A';
  ctx.lineWidth = 4 * s;
  const lx = -9 + Math.sin(legSwing * 1.5) * 9;
  const rx = 9 - Math.sin(legSwing * 1.5) * 9;
  ctx.beginPath();
  ctx.moveTo(-7 * s, -22 * s);
  ctx.lineTo(lx * s, -4 * s);
  ctx.moveTo(7 * s, -22 * s);
  ctx.lineTo(rx * s, -4 * s);
  ctx.stroke();

  // Body (elongated rubber chicken)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4 * s;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(0, -34 * s, 21 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Long screaming neck
  ctx.beginPath();
  ctx.roundRect(-10 * s, -66 * s, 20 * s, 32 * s, 10 * s);
  ctx.fill();
  ctx.stroke();

  // Red wobbly comb
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(-5 * s, -72 * s, 6 * s, 0, Math.PI * 2);
  ctx.arc(3 * s, -75 * s, 7 * s, 0, Math.PI * 2);
  ctx.arc(10 * s, -70 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(2 * s, -59 * s, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Giant screaming wide-open beak!
  const scream = airTime > 0 || expr === 'scared' ? 1 : 0.35 + Math.abs(Math.sin(time * 9)) * 0.2;
  ctx.fillStyle = '#991B1B';
  ctx.beginPath();
  ctx.ellipse(21 * s, -56 * s, 11 * s, (7 + scream * 9) * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath();
  ctx.moveTo(12 * s, -62 * s);
  ctx.lineTo(35 * s, (-66 - scream * 6) * s);
  ctx.lineTo(14 * s, -55 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(12 * s, -54 * s);
  ctx.lineTo(33 * s, (-48 + scream * 7) * s);
  ctx.lineTo(12 * s, -48 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Googly popping eyes
  drawGoofyEyes(ctx, s, -1, -64, 11, -62, 8.5, 6.2, expr, true);

  // Flapping wings
  const flap = airTime > 0 ? Math.sin(time * 36) * 1.1 : 0;
  ctx.save();
  ctx.translate(-12 * s, -34 * s);
  ctx.rotate(flap);
  ctx.fillStyle = '#EAB308';
  ctx.beginPath();
  ctx.ellipse(-6 * s, 2 * s, 11 * s, 6 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
