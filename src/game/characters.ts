import { getPet3DDef, isPet3DId, PET_3D_CATALOG } from './pet3dCatalog';
import { drawPet2DFallback } from './petSpriteFallback';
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
  {
    id: 'white_chicken',
    name: 'Gà Trắng Mắt Lồi',
    tagline: 'Linh vật TRAP ZONE',
    accent: '#FFFDF7',
    secondary: '#EF4444',
    soundType: 'white_chicken',
  },
  {
    id: 'supercar_chicken',
    name: 'Gà Lái Siêu Xe',
    tagline: 'Đổi màu · Lửa xanh',
    accent: '#FFD43B',
    secondary: '#38BDF8',
    soundType: 'supercar_chicken',
  },
  {
    id: 'zombie_cute',
    name: 'Thây Ma Lắc Lư',
    tagline: 'Cute · Rớt não hài',
    accent: '#84CC16',
    secondary: '#EC4899',
    soundType: 'zombie_cute',
  },
  {
    id: 'pumpkin_smug',
    name: 'Bí Ngô Cười Đểu',
    tagline: 'Mắt tím nham hiểm',
    accent: '#F97316',
    secondary: '#A855F7',
    soundType: 'pumpkin_smug',
  },
  {
    id: 'ghost_tongue',
    name: 'Bóng Ma Lưỡi Dài',
    tagline: 'Hù dọa cực ngáo',
    accent: '#E0F2FE',
    secondary: '#F472B6',
    soundType: 'ghost_tongue',
    rarity: 'free',
  },
];

export const PREMIUM_CHARACTERS: CharacterDef[] = [
  {
    id: 'golden_armor_chicken',
    name: 'Gà Hoàng Kim Giáp Vàng',
    tagline: 'VIP · Giáp vàng rực rỡ',
    accent: '#FACC15',
    secondary: '#FEF08A',
    soundType: 'chicken',
    rarity: 'vip',
  },
  {
    id: 'spaceship_chicken',
    name: 'Gà Phi Thuyền Vũ Trụ',
    tagline: 'VIP · Đĩa bay neon',
    accent: '#38BDF8',
    secondary: '#C084FC',
    soundType: 'supercar_chicken',
    rarity: 'vip',
  },
  {
    id: 'shadow_ninja',
    name: 'Ninja Bóng Đêm',
    tagline: 'VIP · Khăn choàng đỏ',
    accent: '#1E293B',
    secondary: '#EF4444',
    soundType: 'uncle',
    rarity: 'vip',
  },
  {
    id: 'chibi_demon',
    name: 'Quỷ Vương Chibi',
    tagline: 'VIP · Lửa tím bá đạo',
    accent: '#A855F7',
    secondary: '#FACC15',
    soundType: 'pumpkin_smug',
    rarity: 'vip',
  },
  {
    id: 'mythic_gold_chicken',
    name: 'Gà Vàng Hoàng Kim',
    tagline: 'Thần Thoại · Vòng Quay',
    accent: '#FDE047',
    secondary: '#F97316',
    soundType: 'white_chicken',
    rarity: 'mythic',
  },
  {
    id: 'mythic_space_car',
    name: 'Siêu Xe Vũ Trụ',
    tagline: 'Thần Thoại · Vòng Quay',
    accent: '#EC4899',
    secondary: '#38BDF8',
    soundType: 'supercar_chicken',
    rarity: 'mythic',
  },
  {
    id: 'emerald_poop',
    name: 'Cứt Premium',
    tagline: 'VIP · Ngọc bích phát sáng',
    accent: '#10B981',
    secondary: '#22D3EE',
    soundType: 'poop',
    rarity: 'vip',
  },
  {
    id: 'festival_dragon',
    name: 'Rồng Lửa Lễ Hội',
    tagline: 'Sự Kiện · Ngày 7',
    accent: '#F97316',
    secondary: '#FDE047',
    soundType: 'zombie_cute',
    rarity: 'event',
  },
];

export const PET_CHARACTER_DEFS: CharacterDef[] = PET_3D_CATALOG.map((pet) => ({
  id: pet.id,
  name: pet.name,
  tagline: pet.species === 'dog' ? 'Thú Cưng 3D · Chó' : 'Thú Cưng 3D · Mèo',
  accent: pet.auraColor,
  secondary: pet.secondaryColor,
  soundType: pet.species === 'dog' ? 'duck' : 'blob',
  rarity: 'vip',
}));

export const ALL_CHARACTER_DEFS: CharacterDef[] = [
  ...CHARACTERS,
  ...PREMIUM_CHARACTERS,
  ...PET_CHARACTER_DEFS,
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
  carColorPhase?: number;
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
    carColorPhase = 0,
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
    case 'emerald_poop':
      drawAuraRing(ctx, s, time, '#10B981', 1.18);
      drawEmeraldPoop(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'chicken':
      drawChicken(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'white_chicken':
      drawWhiteChicken(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'supercar_chicken':
      drawSupercarChicken(ctx, s, legSwing, time, expression, airTime, carColorPhase);
      break;
    case 'zombie_cute':
      drawZombieCute(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'pumpkin_smug':
      drawPumpkinSmug(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'ghost_tongue':
      drawGhostTongue(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'golden_armor_chicken':
      drawAuraRing(ctx, s, time, '#FACC15');
      drawGoldenArmorChicken(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'spaceship_chicken':
      drawAuraRing(ctx, s, time, '#38BDF8');
      drawSpaceshipChicken(ctx, s, time, expression);
      break;
    case 'shadow_ninja':
      drawAuraRing(ctx, s, time, '#EF4444');
      drawShadowNinja(ctx, s, legSwing, time, expression);
      break;
    case 'chibi_demon':
      drawAuraRing(ctx, s, time, '#A855F7');
      drawChibiDemon(ctx, s, legSwing, time, expression);
      break;
    case 'mythic_gold_chicken':
      drawAuraRing(ctx, s, time, '#FDE047', 1.2);
      drawMythicGoldChicken(ctx, s, legSwing, time, expression, airTime);
      break;
    case 'mythic_space_car':
      drawAuraRing(ctx, s, time, '#EC4899', 1.25);
      drawMythicSpaceCar(ctx, s, time, expression, carColorPhase);
      break;
    case 'festival_dragon':
      drawAuraRing(ctx, s, time, '#FB923C', 1.15);
      drawFestivalDragon(ctx, s, legSwing, time, expression);
      break;
    default:
      if (isPet3DId(id)) {
        const def = getPet3DDef(id);
        drawAuraRing(ctx, s, time, def?.auraColor ?? '#38BDF8', 1.12);
        drawPet2DFallback(ctx, id, s, time, airTime);
      } else {
        drawBlob(ctx, s, legSwing, time, expression, airTime);
      }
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

function drawEmeraldPoop(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  _airTime: number
): void {
  // Shimmering jade crystal boots
  ctx.fillStyle = '#06B6D4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.ellipse((-11 + Math.sin(legSwing * 1.4) * 7) * s, -5 * s, 10 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse((11 - Math.sin(legSwing * 1.4) * 7) * s, -5 * s, 10 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Emerald / Cyan glossy soft-serve tiers with inner diamond light
  const tierData = [
    { y: -19, rx: 31, ry: 13.5, c0: '#A7F3D0', c1: '#10B981', c2: '#065F46' },
    { y: -34, rx: 25, ry: 12.2, c0: '#CFFAFE', c1: '#06B6D4', c2: '#0E7490' },
    { y: -48, rx: 19, ry: 11.2, c0: '#6EE7B7', c1: '#14B8A6', c2: '#0F766E' },
  ];
  tierData.forEach((t) => {
    const g = ctx.createRadialGradient(-t.rx * 0.35 * s, (t.y - 4) * s, 2 * s, 0, t.y * s, t.rx * s);
    g.addColorStop(0, t.c0);
    g.addColorStop(0.5, t.c1);
    g.addColorStop(1, t.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, t.y * s, t.rx * s, t.ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy specular diamond sheen highlight on each tier
    ctx.save();
    ctx.fillStyle = 'rgba(236, 254, 255, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-t.rx * 0.38 * s, (t.y - t.ry * 0.3) * s, t.rx * 0.28 * s, 2.8 * s, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Glowing emerald swirl peak
  const peakGrad = ctx.createLinearGradient(-12 * s, -78 * s, 12 * s, -52 * s);
  peakGrad.addColorStop(0, '#A7F3D0');
  peakGrad.addColorStop(0.5, '#10B981');
  peakGrad.addColorStop(1, '#0891B2');
  ctx.fillStyle = peakGrad;
  ctx.beginPath();
  ctx.moveTo(-13 * s, -52 * s);
  ctx.quadraticCurveTo(0, -84 * s, 12 * s, -68 * s);
  ctx.quadraticCurveTo(2 * s, -62 * s, 13 * s, -52 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden & Emerald royal mini crown sitting on the swirl peak
  ctx.save();
  ctx.translate(-3 * s, -73 * s);
  ctx.rotate(-0.18);
  const crownGrad = ctx.createLinearGradient(-10 * s, -12 * s, 10 * s, 4 * s);
  crownGrad.addColorStop(0, '#FEF08A');
  crownGrad.addColorStop(0.55, '#FACC15');
  crownGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = crownGrad;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-11 * s, 2 * s);
  ctx.lineTo(-13 * s, -12 * s);
  ctx.lineTo(-4 * s, -5 * s);
  ctx.lineTo(0, -15 * s);
  ctx.lineTo(4 * s, -5 * s);
  ctx.lineTo(13 * s, -12 * s);
  ctx.lineTo(11 * s, 2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Emerald jewel embedded in crown center
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.moveTo(0, -9 * s);
  ctx.lineTo(3.5 * s, -4 * s);
  ctx.lineTo(0, 0);
  ctx.lineTo(-3.5 * s, -4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Floating diamond sparkles around the body
  const drawSparkle = (sx: number, sy: number, r: number, phase: number) => {
    const pulse = 0.55 + Math.sin(time * 8 + phase) * 0.45;
    ctx.save();
    ctx.translate(sx * s, sy * s);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ECFEFF';
    ctx.beginPath();
    ctx.moveTo(0, -r * s);
    ctx.lineTo(r * 0.35 * s, -r * 0.35 * s);
    ctx.lineTo(r * s, 0);
    ctx.lineTo(r * 0.35 * s, r * 0.35 * s);
    ctx.lineTo(0, r * s);
    ctx.lineTo(-r * 0.35 * s, r * 0.35 * s);
    ctx.lineTo(-r * s, 0);
    ctx.lineTo(-r * 0.35 * s, -r * 0.35 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawSparkle(-30, -48, 7.5, 0);
  drawSparkle(28, -56, 8.5, 1.8);
  drawSparkle(26, -18, 6, 3.6);
  drawSparkle(-24, -14, 5.5, 5.1);

  drawGoofyEyes(ctx, s, -5, -35, 13, -35, 8.5, 8.5, expr, false);

  // Gleaming smug royal grin
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -22 * s);
  ctx.quadraticCurveTo(8 * s, -12 * s, 18 * s, -24 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny glint tooth on smile
  ctx.fillStyle = '#6EE7B7';
  ctx.beginPath();
  ctx.arc(14 * s, -21 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();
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

function drawLegs(
  ctx: CanvasRenderingContext2D,
  s: number,
  swing: number,
  color: string,
  lx: number,
  rx: number,
  hipY: number,
  len: number
): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  [
    { x: lx, rot: swing },
    { x: rx, rot: -swing },
  ].forEach(({ x, rot }) => {
    ctx.save();
    ctx.translate(x * s, hipY * s);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.roundRect(-4.5 * s, 0, 9 * s, len * s, 4.5 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

// ---------------------------------------------------------------------------
// 7. Gà Trắng Mắt Lồi (Linh vật TRAP ZONE — giống ảnh đính kèm)
// ---------------------------------------------------------------------------
function drawWhiteChicken(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  // Chân cam mảnh
  drawLegs(ctx, s, legSwing, '#F97316', -9, 9, -15, 16);

  // Chóp lông đuôi trắng xù
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.ellipse(-26 * s, -34 * s, 11 * s, 7 * s, -0.45, 0, Math.PI * 2);
  ctx.ellipse(-28 * s, -44 * s, 9 * s, 5.5 * s, -0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mào đỏ 3 chỏm nổi bật
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(-8 * s, -73 * s, 8.5 * s, 0, Math.PI * 2);
  ctx.arc(2 * s, -78 * s, 10 * s, 0, Math.PI * 2);
  ctx.arc(11 * s, -71 * s, 7.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Thân lông trắng kem tròn xù 2.5D
  const bodyGrad = ctx.createRadialGradient(-8 * s, -48 * s, 4 * s, 0, -40 * s, 32 * s);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.7, '#FEF3C7');
  bodyGrad.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -40 * s, 27 * s, 30 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Yếm đỏ dưới mỏ
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.ellipse(18 * s, -38 * s, 5.5 * s, 7.5 * s, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mỏ cam há to kêu "BỤP/QUÁC"
  const shout = airTime > 0 || expr === 'scared' ? 1 : 0.4 + Math.abs(Math.sin(time * 8)) * 0.2;
  ctx.fillStyle = '#7F1D1D';
  ctx.beginPath();
  ctx.ellipse(21 * s, -47 * s, 9.5 * s, (5.5 + shout * 6.5) * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath();
  ctx.moveTo(13 * s, -52 * s);
  ctx.lineTo(35 * s, (-55 - shout * 5) * s);
  ctx.lineTo(15 * s, -46 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(13 * s, -45 * s);
  ctx.lineTo(33 * s, (-40 + shout * 5) * s);
  ctx.lineTo(13 * s, -40 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Đôi mắt trắng trợn tròn cực hoảng hốt
  const eyePulse = airTime > 0 ? 1.15 : 1 + Math.sin(time * 10) * 0.04;
  ctx.save();
  ctx.translate(4 * s, -58 * s);
  ctx.scale(eyePulse, eyePulse);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-6 * s, 0, 10.5 * s, 0, Math.PI * 2);
  ctx.arc(8 * s, 2 * s, 9.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5 * s, 0, 3.6 * s, 0, Math.PI * 2);
  ctx.arc(9 * s, 2 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cánh vẫy nhanh
  const flap = airTime > 0 ? Math.sin(time * 40) * 1.15 : Math.sin(time * 12) * 0.2;
  ctx.save();
  ctx.translate(-10 * s, -34 * s);
  ctx.rotate(flap);
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.ellipse(-6 * s, 2 * s, 12 * s, 6.5 * s, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 8. Gà Lái Siêu Xe Chibi (đổi màu vàng/đỏ mỗi lần nhảy đúp + lửa xanh liên tục!)
// ---------------------------------------------------------------------------
function drawSupercarChicken(
  ctx: CanvasRenderingContext2D,
  s: number,
  _legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number,
  carColorPhase = 0
): void {
  const isRed = carColorPhase % 2 === 1;
  const carMain = isRed ? '#EF4444' : '#FFD43B';
  const carDark = isRed ? '#991B1B' : '#CA8A04';
  const carStripe = isRed ? '#FFE169' : '#FF2E63';

  // Lửa xanh lam phun ra LIÊN TỤC từ ống xả kép phía sau!
  const flameLen = (26 + Math.abs(Math.sin(time * 36)) * 18 + (airTime > 0 ? 12 : 0)) * s;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 240, 255, 0.45)';
  ctx.beginPath();
  ctx.moveTo(-36 * s, -16 * s);
  ctx.lineTo((-36 - flameLen * 1.25) * s, -12 * s);
  ctx.lineTo(-36 * s, -6 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(-34 * s, -15 * s);
  ctx.lineTo((-34 - flameLen) * s, -11 * s);
  ctx.lineTo(-34 * s, -7 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.moveTo(-33 * s, -13 * s);
  ctx.lineTo((-33 - flameLen * 0.55) * s, -11 * s);
  ctx.lineTo(-33 * s, -9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Gà trắng đội mũ bảo hiểm ngồi lái trong buồng lái
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.ellipse(-2 * s, -48 * s, 16 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mũ bảo hiểm đua xe
  ctx.fillStyle = isRed ? '#FFD43B' : '#0EA5E9';
  ctx.beginPath();
  ctx.arc(-2 * s, -55 * s, 15.5 * s, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Kính chắn gió trên mũ
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(7 * s, -51 * s, 8 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7DD3FC';
  ctx.beginPath();
  ctx.ellipse(8 * s, -52.5 * s, 4 * s, 2.2 * s, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Mỏ cam ló ra ngoài
  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath();
  ctx.moveTo(11 * s, -46 * s);
  ctx.lineTo(24 * s, -43 * s);
  ctx.lineTo(11 * s, -40 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mắt hoảng hốt
  if (expr === 'scared' || airTime > 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4 * s, -46 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(5 * s, -46 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thân siêu xe Lamborghini mini góc cạnh 2.5D
  ctx.fillStyle = carMain;
  ctx.beginPath();
  ctx.moveTo(-36 * s, -12 * s);
  ctx.lineTo(-32 * s, -34 * s);
  ctx.lineTo(-18 * s, -36 * s);
  ctx.lineTo(-10 * s, -30 * s);
  ctx.lineTo(16 * s, -32 * s);
  ctx.lineTo(38 * s, -18 * s);
  ctx.lineTo(36 * s, -8 * s);
  ctx.lineTo(-34 * s, -8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sọc thể thao đổi màu tương phản
  ctx.fillStyle = carStripe;
  ctx.beginPath();
  ctx.moveTo(-26 * s, -28 * s);
  ctx.lineTo(22 * s, -24 * s);
  ctx.lineTo(28 * s, -17 * s);
  ctx.lineTo(-28 * s, -20 * s);
  ctx.closePath();
  ctx.fill();

  // Cánh gió sau ngầu lòi
  ctx.fillStyle = carDark;
  ctx.beginPath();
  ctx.moveTo(-35 * s, -34 * s);
  ctx.lineTo(-40 * s, -44 * s);
  ctx.lineTo(-25 * s, -44 * s);
  ctx.lineTo(-28 * s, -34 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Đèn pha sáng trắng phía trước
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.ellipse(30 * s, -17 * s, 5 * s, 3 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // 2 bánh xe thể thao quay tít
  const spin = time * 24;
  [-19, 20].forEach((wx) => {
    ctx.save();
    ctx.translate(wx * s, -9 * s);
    ctx.rotate(spin);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, 0, 10.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = carMain;
    ctx.fillRect(-1.5 * s, -5 * s, 3 * s, 10 * s);
    ctx.restore();
  });
}

// ---------------------------------------------------------------------------
// 9. Thây Ma Chibi Đầu Lắc Lư (Zombie Cute xanh lè, rơi não hài hước)
// ---------------------------------------------------------------------------
function drawZombieCute(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  drawLegs(ctx, s, legSwing, '#475569', -10, 10, -14, 14);

  // Não hồng cute lắc lư phía sau
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.arc((-28 - Math.sin(time * 12) * 4) * s, (-52 + Math.cos(time * 14) * 5) * s, 6.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Áo rách nâu cute
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.roundRect(-18 * s, -36 * s, 36 * s, 26 * s, 8 * s);
  ctx.fill();
  ctx.stroke();

  // Tay duỗi thẳng kiểu zombie
  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.ellipse(22 * s, -28 * s, 14 * s, 6 * s, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Đầu lắc lư
  const wobble = Math.sin(time * 10) * 0.2 + (airTime > 0 ? 0.15 : 0);
  ctx.save();
  ctx.translate(0, -40 * s);
  ctx.rotate(wobble);

  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.ellipse(0, -16 * s, 24 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Vết khâu dễ thương trên trán
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -28 * s);
  ctx.lineTo(-4 * s, -22 * s);
  ctx.moveTo(-10 * s, -29 * s);
  ctx.lineTo(-10 * s, -22 * s);
  ctx.stroke();

  // Một mắt lồi to + một mắt nhỏ cute
  ctx.lineWidth = 3.2 * s;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-6 * s, -15 * s, 7 * s, 0, Math.PI * 2);
  ctx.arc(10 * s, -13 * s, 10.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-6 * s, -15 * s, 2.8 * s, 0, Math.PI * 2);
  ctx.arc(11 * s, -12 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();

  // Miệng khâu cười ngáo
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-8 * s, -4 * s, 18 * s, (expr === 'scared' ? 8 : 5) * s, 4 * s);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 10. Bí Ngô Kinh Dị Cười Đểu (mắt phát sáng tím rực)
// ---------------------------------------------------------------------------
function drawPumpkinSmug(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  _expr: DrawCharacterOpts['expression'],
  _airTime: number
): void {
  drawLegs(ctx, s, legSwing, '#3B0764', -10, 10, -14, 14);

  // Cuống bí ngô xanh xoắn
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.moveTo(-5 * s, -64 * s);
  ctx.quadraticCurveTo(0, -82 * s, 10 * s, -76 * s);
  ctx.lineTo(5 * s, -62 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thân bí ngô 3 múi cam bóng 2.5D
  const grad = ctx.createRadialGradient(-8 * s, -48 * s, 4 * s, 0, -38 * s, 32 * s);
  grad.addColorStop(0, '#FDBA74');
  grad.addColorStop(0.55, '#F97316');
  grad.addColorStop(1, '#C2410C');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(-12 * s, -38 * s, 18 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(12 * s, -38 * s, 18 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -39 * s, 20 * s, 28 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mắt tam giác phát sáng tím
  const glow = 0.75 + Math.sin(time * 9) * 0.25;
  ctx.fillStyle = `rgba(192, 38, 211, ${glow})`;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -44 * s);
  ctx.lineTo(-4 * s, -52 * s);
  ctx.lineTo(-2 * s, -41 * s);
  ctx.closePath();
  ctx.moveTo(4 * s, -41 * s);
  ctx.lineTo(8 * s, -52 * s);
  ctx.lineTo(18 * s, -43 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nụ cười đểu nham hiểm phát sáng
  ctx.fillStyle = '#E879F9';
  ctx.beginPath();
  ctx.moveTo(-15 * s, -29 * s);
  ctx.lineTo(-8 * s, -22 * s);
  ctx.lineTo(-2 * s, -28 * s);
  ctx.lineTo(4 * s, -22 * s);
  ctx.lineTo(11 * s, -28 * s);
  ctx.lineTo(18 * s, -27 * s);
  ctx.quadraticCurveTo(2 * s, -12 * s, -15 * s, -29 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// 11. Bóng Ma Chibi Lưỡi Dài (lơ lửng cực ngáo)
// ---------------------------------------------------------------------------
function drawGhostTongue(
  ctx: CanvasRenderingContext2D,
  s: number,
  _legSwing: number,
  time: number,
  _expr: DrawCharacterOpts['expression'],
  _airTime: number
): void {
  const floatY = Math.sin(time * 7) * 5 * s;
  ctx.save();
  ctx.translate(0, floatY);

  // Thân bóng ma xanh trắng bồng bềnh
  const grad = ctx.createRadialGradient(-8 * s, -54 * s, 5 * s, 0, -40 * s, 36 * s);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.75, '#E0F2FE');
  grad.addColorStop(1, '#93C5FD');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -48 * s, 25 * s, Math.PI, Math.PI * 2);
  ctx.lineTo(25 * s, -12 * s);
  ctx.quadraticCurveTo(17 * s, -2 * s, 9 * s, -14 * s);
  ctx.quadraticCurveTo(0, -2 * s, -9 * s, -14 * s);
  ctx.quadraticCurveTo(-17 * s, -2 * s, -25 * s, -12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hai tay hù dọa
  ctx.beginPath();
  ctx.ellipse(-26 * s, -36 * s, 8 * s, 6 * s, -0.5, 0, Math.PI * 2);
  ctx.ellipse(26 * s, -38 * s, 8 * s, 6 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mắt ngáo một bên cao một bên thấp
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-7 * s, -48 * s, 5.2 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(9 * s, -45 * s, 6 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-8 * s, -50 * s, 2 * s, 0, Math.PI * 2);
  ctx.arc(8 * s, -46 * s, 2 * s, 0, Math.PI * 2);
  ctx.fill();

  // Chiếc lưỡi hồng dài thè ra rung rinh!
  const wag = Math.sin(time * 18) * 5 * s;
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.moveTo(0, -34 * s);
  ctx.quadraticCurveTo(14 * s, (-30 + wag) * s, 26 * s, (-20 + wag) * s);
  ctx.quadraticCurveTo(18 * s, (-10 + wag) * s, 1 * s, -26 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAuraRing(
  ctx: CanvasRenderingContext2D,
  s: number,
  time: number,
  color: string,
  power = 1
): void {
  ctx.save();
  const pulse = 0.72 + Math.sin(time * 7) * 0.22;
  const g = ctx.createRadialGradient(0, -38 * s, 10 * s, 0, -38 * s, 46 * s * power);
  g.addColorStop(0, color + '55');
  g.addColorStop(1, color + '00');
  ctx.globalAlpha = pulse;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -38 * s, 46 * s * power, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoldenArmorChicken(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  drawChicken(ctx, s, legSwing, time, expr, airTime);
  // Golden chestplate & knight crown
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.roundRect(-20 * s, -44 * s, 40 * s, 26 * s, 10 * s);
  ctx.fill();
  ctx.stroke();
  // Floating royal crown
  ctx.beginPath();
  ctx.moveTo(-16 * s, -74 * s);
  ctx.lineTo(-18 * s, -94 * s);
  ctx.lineTo(-6 * s, -82 * s);
  ctx.lineTo(0, -98 * s);
  ctx.lineTo(6 * s, -82 * s);
  ctx.lineTo(18 * s, -94 * s);
  ctx.lineTo(16 * s, -74 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSpaceshipChicken(
  ctx: CanvasRenderingContext2D,
  s: number,
  time: number,
  expr: DrawCharacterOpts['expression']
): void {
  const hover = Math.sin(time * 9) * 3.5 * s;
  ctx.save();
  ctx.translate(0, hover);
  // Glass cockpit dome
  ctx.fillStyle = 'rgba(186, 230, 253, 0.7)';
  ctx.beginPath();
  ctx.arc(0, -40 * s, 24 * s, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cute pilot chicken inside
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.arc(0, -44 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawGoofyEyes(ctx, s * 0.72, -5, -46, 5, -46, 5.2, 5.2, expr);
  // Glowing saucer hull
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.ellipse(0, -24 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Neon thruster pods
  ctx.fillStyle = '#C084FC';
  ctx.beginPath();
  ctx.arc(-18 * s, -22 * s, 4.5 * s, 0, Math.PI * 2);
  ctx.arc(0, -18 * s, 5 * s, 0, Math.PI * 2);
  ctx.arc(18 * s, -22 * s, 4.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShadowNinja(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  _expr: DrawCharacterOpts['expression']
): void {
  // Flowing crimson scarf
  const wave = Math.sin(time * 16) * 6 * s;
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(-10 * s, -48 * s);
  ctx.quadraticCurveTo(-34 * s, (-52 + wave) * s, -46 * s, (-34 + wave) * s);
  ctx.lineTo(-40 * s, (-24 + wave) * s);
  ctx.quadraticCurveTo(-24 * s, (-40 + wave) * s, -6 * s, -40 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Legs
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(-9 * s, (-10 + legSwing * 8) * s, 7 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(9 * s, (-10 - legSwing * 8) * s, 7 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ninja hood body
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-22 * s, -68 * s, 44 * s, 52 * s, 18 * s);
  ctx.fill();
  ctx.stroke();
  // Headband
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-22 * s, -58 * s, 44 * s, 9 * s);
  // Fierce glowing eyes
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(-8 * s, -44 * s, 5 * s, 3.2 * s, 0.2, 0, Math.PI * 2);
  ctx.ellipse(9 * s, -44 * s, 5 * s, 3.2 * s, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawChibiDemon(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  _expr: DrawCharacterOpts['expression']
): void {
  // Bat wings
  const flap = Math.sin(time * 14) * 6 * s;
  ctx.fillStyle = '#581C87';
  ctx.beginPath();
  ctx.moveTo(-18 * s, -40 * s);
  ctx.lineTo(-42 * s, (-60 + flap) * s);
  ctx.lineTo(-30 * s, -28 * s);
  ctx.closePath();
  ctx.moveTo(18 * s, -40 * s);
  ctx.lineTo(42 * s, (-60 + flap) * s);
  ctx.lineTo(30 * s, -28 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Legs
  ctx.fillStyle = '#7E22CE';
  ctx.beginPath();
  ctx.ellipse(-9 * s, (-9 + legSwing * 7) * s, 7 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(9 * s, (-9 - legSwing * 7) * s, 7 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Body
  ctx.fillStyle = '#9333EA';
  ctx.beginPath();
  ctx.roundRect(-24 * s, -68 * s, 48 * s, 54 * s, 20 * s);
  ctx.fill();
  ctx.stroke();
  // Golden horns
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-14 * s, -64 * s);
  ctx.lineTo(-24 * s, -90 * s);
  ctx.lineTo(-2 * s, -68 * s);
  ctx.closePath();
  ctx.moveTo(14 * s, -64 * s);
  ctx.lineTo(24 * s, -90 * s);
  ctx.lineTo(2 * s, -68 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cheeky glowing grin
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(-8 * s, -46 * s, 5 * s, 0, Math.PI * 2);
  ctx.arc(9 * s, -46 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(0, -34 * s, 11 * s, 0.2, Math.PI - 0.2);
  ctx.stroke();
}

function drawMythicGoldChicken(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  airTime: number
): void {
  drawGoldenArmorChicken(ctx, s, legSwing, time, expr, airTime);
  // Shimmering diamond halo above crown
  ctx.save();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.ellipse(0, -104 * s + Math.sin(time * 8) * 3 * s, 22 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMythicSpaceCar(
  ctx: CanvasRenderingContext2D,
  s: number,
  time: number,
  expr: DrawCharacterOpts['expression'],
  carColorPhase: number
): void {
  drawSupercarChicken(ctx, s, 0, time, expr, 0.2, carColorPhase);
  // Cosmic star ring hovering behind supercar
  ctx.save();
  ctx.strokeStyle = time % 1 > 0.5 ? '#EC4899' : '#38BDF8';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.ellipse(0, -24 * s, 44 * s, 14 * s, -0.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFestivalDragon(
  ctx: CanvasRenderingContext2D,
  s: number,
  legSwing: number,
  time: number,
  expr: DrawCharacterOpts['expression']
): void {
  // Mini flame tail
  const flick = Math.sin(time * 20) * 4 * s;
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(-32 * s, (-24 + flick) * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Legs
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.ellipse(-10 * s, (-9 + legSwing * 7) * s, 8 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(10 * s, (-9 - legSwing * 7) * s, 8 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cute round dragon body
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.roundRect(-26 * s, -68 * s, 52 * s, 56 * s, 22 * s);
  ctx.fill();
  ctx.stroke();
  // Golden belly scales
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.ellipse(2 * s, -30 * s, 15 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Festive golden antlers
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-12 * s, -66 * s);
  ctx.lineTo(-22 * s, -88 * s);
  ctx.lineTo(-4 * s, -68 * s);
  ctx.moveTo(12 * s, -66 * s);
  ctx.lineTo(22 * s, -88 * s);
  ctx.lineTo(4 * s, -68 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawGoofyEyes(ctx, s, -9, -50, 9, -50, 6.2, 6.2, expr);
}
