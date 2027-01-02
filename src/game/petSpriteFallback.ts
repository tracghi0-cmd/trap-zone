import {
  getPet3DDef,
  PET_SPRITE_COLS,
  PET_SPRITE_ROWS,
  PET_SPRITE_SHEET_URL,
  type PetCharacterId,
} from './pet3dCatalog';

let spriteSheetImg: HTMLImageElement | null = null;
let spriteSheetLoaded = false;
let spriteSheetFailed = false;
const croppedCanvasCache = new Map<PetCharacterId, HTMLCanvasElement>();

function ensureSpriteSheet(): HTMLImageElement | null {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return null;
  if (spriteSheetFailed) return null;
  if (!spriteSheetImg) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      spriteSheetLoaded = true;
    };
    img.onerror = () => {
      spriteSheetFailed = true;
    };
    img.src = PET_SPRITE_SHEET_URL;
    spriteSheetImg = img;
  }
  return spriteSheetLoaded ? spriteSheetImg : null;
}

/**
 * Lazily crops a single pet cell from the attached 2640x1720 reference sheet
 * and removes pure black background pixels once so it composites cleanly onto
 * bright 2.5D stages and Shop previews when WebGL is unavailable.
 */
export function getPetFallbackCanvas(petId: PetCharacterId): HTMLCanvasElement | null {
  const existing = croppedCanvasCache.get(petId);
  if (existing) return existing;
  const img = ensureSpriteSheet();
  const def = getPet3DDef(petId);
  if (!img || !def || img.naturalWidth === 0 || img.naturalHeight === 0) return null;

  try {
    const cellW = img.naturalWidth / PET_SPRITE_COLS;
    const cellH = img.naturalHeight / PET_SPRITE_ROWS;
    const targetW = 220;
    const targetH = 215;
    const off = document.createElement('canvas');
    off.width = targetW;
    off.height = targetH;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return null;

    octx.drawImage(
      img,
      def.spriteCol * cellW,
      def.spriteRow * cellH,
      cellW,
      cellH,
      0,
      0,
      targetW,
      targetH
    );

    // Key out solid black background pixels with soft edge feathering
    const dataObj = octx.getImageData(0, 0, targetW, targetH);
    const d = dataObj.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = Math.max(r, g, b);
      if (lum <= 14) {
        d[i + 3] = 0;
      } else if (lum < 30) {
        d[i + 3] = Math.round(((lum - 14) / 16) * 255);
      }
    }
    octx.putImageData(dataObj, 0, 0);
    croppedCanvasCache.set(petId, off);
    return off;
  } catch {
    return null;
  }
}

/**
 * Draws the 2D fail-safe fallback pet sprite centered at (0, 0) bottom-middle.
 * Called inside drawCharacter's already-transformed local space (scaled by `s = size / 80`).
 */
export function drawPet2DFallback(
  ctx: CanvasRenderingContext2D,
  petId: PetCharacterId,
  s: number,
  time: number,
  airTime: number
): void {
  const def = getPet3DDef(petId);
  const sprite = getPetFallbackCanvas(petId);
  const bounce = airTime > 0 ? -4 * s : Math.abs(Math.sin(time * 6)) * 2 * s;

  if (sprite) {
    const drawW = 84 * s;
    const drawH = 82 * s;
    ctx.drawImage(sprite, -drawW / 2, -drawH + 6 * s + bounce, drawW, drawH);
    return;
  }

  // Ultra-safe silhouette placeholder while sprite sheet is still loading
  const col = def?.primaryColor ?? '#F59E0B';
  ctx.fillStyle = col;
  ctx.strokeStyle = '#162231';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.ellipse(0, -34 * s + bounce, 26 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16 * s, -54 * s + bounce, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(20 * s, -57 * s + bounce, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#162231';
  ctx.beginPath();
  ctx.arc(21 * s, -57 * s + bounce, 1.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** CSS background-position style for cropping a pet portrait cleanly inside Shop cards. */
export function getPetPortraitStyle(petId: PetCharacterId): {
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition: string;
} {
  const def = getPet3DDef(petId);
  const col = def?.spriteCol ?? 0;
  const row = def?.spriteRow ?? 0;
  const posX = (col / (PET_SPRITE_COLS - 1)) * 100;
  const posY = (row / (PET_SPRITE_ROWS - 1)) * 100;
  return {
    backgroundImage: `url('${PET_SPRITE_SHEET_URL}')`,
    backgroundSize: `${PET_SPRITE_COLS * 100}% ${PET_SPRITE_ROWS * 100}%`,
    backgroundPosition: `${posX}% ${posY}%`,
  };
}
