import * as THREE from 'three';
import type { Pet3DDef, PetCharacterId, PetFurPattern } from './pet3dCatalog';

export type FurTextureKind = 'straight' | 'curly' | 'skin';

const FUR_TEX_SIZE = 256;

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Module-level GPU texture caches to prevent re-generation and hold steady 60 FPS */
const coatAlbedoCache = new Map<PetCharacterId, THREE.CanvasTexture>();
const normalMapCache = new Map<FurTextureKind, THREE.CanvasTexture>();
const roughnessMapCache = new Map<FurTextureKind, THREE.CanvasTexture>();
const shellAlphaCache = new Map<string, THREE.CanvasTexture[]>();
const irisTextureCache = new Map<string, THREE.CanvasTexture>();
const sharedGeoCache = new Map<string, THREE.BufferGeometry>();

export function getShellLayerCount(isSoftwareGl: boolean, furLength: number): number {
  if (furLength <= 0.02) return 0; // Sphynx hairless skin
  if (isSoftwareGl) return 3;
  // GPU adaptive balance: full 8 fluffy shell layers for real GPUs
  return furLength >= 0.25 ? 8 : 4;
}

/** Shared micro-geometries reused across all 22 breeds (zero per-switch allocation) */
export function getSharedUnitSphere(segments = 14): THREE.SphereGeometry {
  const key = `sphere_${segments}`;
  const existing = sharedGeoCache.get(key);
  if (existing) return existing as THREE.SphereGeometry;
  const g = new THREE.SphereGeometry(1, segments, Math.max(10, Math.floor(segments * 0.8)));
  sharedGeoCache.set(key, g);
  return g;
}

export function getSharedCollarBellGeo(): THREE.SphereGeometry {
  const key = 'collar_bell';
  const existing = sharedGeoCache.get(key);
  if (existing) return existing as THREE.SphereGeometry;
  const g = new THREE.SphereGeometry(0.056, 14, 12);
  sharedGeoCache.set(key, g);
  return g;
}

/**
 * Generates and caches a crisp breed-specific SRGB albedo texture map.
 */
export function getCachedBreedCoatTexture(def: Pet3DDef, maxAnisotropy: number): THREE.CanvasTexture {
  const existing = coatAlbedoCache.get(def.id);
  if (existing) return existing;

  const size = FUR_TEX_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rand = seededRand(hashString(def.id));
    const p = def.furPattern;
    ctx.fillStyle = def.primaryColor;
    ctx.fillRect(0, 0, size, size);

    if (p === 'husky_mask' || p === 'tuxedo' || p === 'corgi_saddle' || p === 'shiba_cream') {
      const grad = ctx.createLinearGradient(0, size * 0.42, 0, size);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.26, def.secondaryColor);
      grad.addColorStop(1, def.secondaryColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, size * 0.38, size, size * 0.62);

      if (p === 'husky_mask') {
        // Cool wolf dorsal darker guard hairs
        const top = ctx.createLinearGradient(0, 0, 0, size * 0.45);
        top.addColorStop(0, def.accentColor);
        top.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, size, size * 0.45);
        ctx.globalAlpha = 1;
      } else if (p === 'corgi_saddle') {
        // Subtle foxy saddle warmth along the back
        const top = ctx.createLinearGradient(0, 0, 0, size * 0.42);
        top.addColorStop(0, def.accentColor);
        top.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, size, size * 0.42);
        ctx.globalAlpha = 1;
      }
    } else if (p === 'saddle') {
      // Classic German Shepherd black saddle over warm tan body
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.ellipse(size * 0.5, size * 0.14, size * 0.48, size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      // Feather edges with dark tan strands
      for (let i = 0; i < 160; i++) {
        ctx.strokeStyle = i % 2 === 0 ? def.accentColor : def.primaryColor;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2;
        const x = rand() * size;
        const y = size * (0.28 + rand() * 0.25);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 14, y + 12 + rand() * 14);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (p === 'calico') {
      // Authentic asymmetric orange & charcoal patches on clean white
      const patches: Array<{ x: number; y: number; rx: number; ry: number; c: string }> = [
        { x: 0.22, y: 0.28, rx: 0.2, ry: 0.16, c: def.secondaryColor },
        { x: 0.68, y: 0.24, rx: 0.22, ry: 0.17, c: def.accentColor },
        { x: 0.46, y: 0.58, rx: 0.15, ry: 0.14, c: def.secondaryColor },
        { x: 0.86, y: 0.52, rx: 0.15, ry: 0.15, c: def.secondaryColor },
        { x: 0.12, y: 0.62, rx: 0.14, ry: 0.13, c: def.accentColor },
      ];
      for (const patch of patches) {
        ctx.fillStyle = patch.c;
        ctx.beginPath();
        ctx.ellipse(
          patch.x * size,
          patch.y * size,
          patch.rx * size,
          patch.ry * size,
          rand() * 0.8,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    } else if (p === 'bicolor_orange') {
      ctx.fillStyle = def.secondaryColor;
      const blobs = [
        [0.18, 0.2, 0.26, 0.22],
        [0.54, 0.16, 0.24, 0.2],
        [0.86, 0.28, 0.2, 0.2],
        [0.34, 0.46, 0.15, 0.12],
      ];
      for (const [x, y, rx, ry] of blobs) {
        ctx.beginPath();
        ctx.ellipse(x * size, y * size, rx * size, ry * size, rand() * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p === 'tabby') {
      // Rich Maine Coon mackerel stripes & dorsal line
      ctx.strokeStyle = def.accentColor;
      ctx.lineCap = 'round';
      for (let x = -16; x < size + 24; x += 22) {
        ctx.lineWidth = 8 + rand() * 4;
        ctx.globalAlpha = 0.58 + rand() * 0.28;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 12, size * 0.33, x - 12, size * 0.66, x + 6, size);
        ctx.stroke();
      }
      ctx.fillStyle = def.accentColor;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(0, 0, size, size * 0.1);
      ctx.globalAlpha = 1;
    } else if (p === 'rosette') {
      // Bengal leopard rosettes: dark outer ring + rich russet core over golden bronze
      for (let i = 0; i < 28; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const r = 9 + rand() * 10;
        const ang = rand() * Math.PI;
        ctx.fillStyle = def.accentColor;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.2, r * 0.86, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B26824';
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 0.72, r * 0.5, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (p === 'colorpoint') {
      const grad = ctx.createRadialGradient(
        size * 0.5,
        size * 0.56,
        size * 0.08,
        size * 0.5,
        size * 0.5,
        size * 0.72
      );
      grad.addColorStop(0, def.secondaryColor);
      grad.addColorStop(0.62, def.primaryColor);
      grad.addColorStop(1, def.accentColor);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 1;
    } else if (p === 'pug_mask') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, def.accentColor);
      grad.addColorStop(0.22, def.primaryColor);
      grad.addColorStop(1, def.secondaryColor);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 1;
    } else if (p === 'poodle_curl') {
      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = i % 3 === 0 ? def.secondaryColor : def.accentColor;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(rand() * size, rand() * size, 7 + rand() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Subtle directional individual fur strands on top of base coat
    const isHairless = def.id === 'pet_sphynx';
    if (isHairless) {
      // Soft skin tone mottling & faint warmth variation
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 2 === 0 ? def.secondaryColor : def.accentColor;
        ctx.globalAlpha = 0.09;
        ctx.beginPath();
        ctx.ellipse(rand() * size, rand() * size, 12 + rand() * 20, 4 + rand() * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      const strandCount = p === 'poodle_curl' ? 240 : 480;
      ctx.lineCap = 'round';
      for (let i = 0; i < strandCount; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const len = p === 'poodle_curl' ? 5 + rand() * 6 : 9 + rand() * 15;
        ctx.strokeStyle = i % 3 === 0 ? def.secondaryColor : i % 3 === 1 ? def.accentColor : def.primaryColor;
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = p === 'poodle_curl' ? 2.2 : 1.2;
        ctx.beginPath();
        if (p === 'poodle_curl') {
          ctx.arc(x, y, len * 0.5, 0, Math.PI * 1.45);
        } else {
          ctx.moveTo(x, y);
          ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  coatAlbedoCache.set(def.id, tex);
  return tex;
}

/**
 * Generates and caches linear-space procedural normal & roughness maps
 * for straight/plush fur, curly Poodle fur, and Sphynx soft skin.
 */
export function getCachedFurMaps(kind: FurTextureKind): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  let normalMap = normalMapCache.get(kind);
  let roughnessMap = roughnessMapCache.get(kind);
  if (normalMap && roughnessMap) return { normalMap, roughnessMap };

  const size = 128;
  const height = new Float32Array(size * size);
  const rand = seededRand(kind === 'curly' ? 9191 : kind === 'skin' ? 3737 : 5151);

  if (kind === 'skin') {
    for (let y = 0; y < size; y++) {
      const wave = Math.sin((y / size) * Math.PI * 16) * 0.25;
      for (let x = 0; x < size; x++) {
        height[y * size + x] = 0.5 + wave * 0.35 + (rand() - 0.5) * 0.14;
      }
    }
  } else if (kind === 'curly') {
    for (let i = 0; i < 160; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 5 + rand() * 5;
      const r2 = rad * rad;
      for (let dy = -12; dy <= 12; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > r2) continue;
          const px = ((Math.floor(cx) + dx) % size + size) % size;
          const py = ((Math.floor(cy) + dy) % size + size) % size;
          height[py * size + px] = Math.min(1, height[py * size + px] + (1 - d2 / r2) * 0.52);
        }
      }
    }
  } else {
    // Directional silky hair fibers
    for (let x = 0; x < size; x++) {
      const base = 0.35 + rand() * 0.3;
      const shift = Math.floor(rand() * size);
      for (let y = 0; y < size; y++) {
        const strand = Math.sin(((y + shift) / size) * Math.PI * 6) * 0.15;
        height[y * size + x] = Math.min(1, Math.max(0, base + strand + (rand() - 0.5) * 0.28));
      }
    }
  }

  // Convert heightfield → RGB Tangent-space Normal Map
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d');

  // Roughness Map (roots slightly rougher, hair midshaft slightly shinier, skin smooth with fine variation)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  if (nCtx && rCtx) {
    const nImg = nCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const strength = kind === 'skin' ? 1.15 : kind === 'curly' ? 2.4 : 2.1;

    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (height[y * size + xp] - height[y * size + xm]) * strength;
        const dy = (height[yp * size + x] - height[ym * size + x]) * strength;
        const dz = 1.0;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
        const idx = (y * size + x) * 4;
        nImg.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;

        const hVal = height[y * size + x];
        const rough =
          kind === 'skin'
            ? 0.44 + (1 - hVal) * 0.2
            : kind === 'curly'
              ? 0.78 + (1 - hVal) * 0.18
              : 0.56 + (1 - hVal) * 0.34;
        const rv = Math.min(255, Math.max(0, Math.round(rough * 255)));
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
  }

  normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.needsUpdate = true;

  roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.needsUpdate = true;

  normalMapCache.set(kind, normalMap);
  roughnessMapCache.set(kind, roughnessMap);
  return { normalMap, roughnessMap };
}

/**
 * Generates and caches concentric alpha-mask textures for Multi-Layer Shell Fur.
 * Shell 0 is dense root coverage; top shell holds fine wispy strand tips!
 */
export function getCachedShellAlphaMaps(
  kind: 'straight' | 'curly',
  layerCount: number
): THREE.CanvasTexture[] {
  const key = `${kind}_${layerCount}`;
  const existing = shellAlphaCache.get(key);
  if (existing) return existing;

  const size = 128;
  const rand = seededRand(kind === 'curly' ? 8844 : 2277);
  // Precompute strand roots and taper heights once
  const strandCount = kind === 'curly' ? 420 : 1200;
  const roots = new Float32Array(strandCount * 2);
  const heights = new Float32Array(strandCount);
  const radii = new Float32Array(strandCount);
  for (let i = 0; i < strandCount; i++) {
    roots[i * 2] = rand() * size;
    roots[i * 2 + 1] = rand() * size;
    // Varied natural strand lengths for soft organic silhouette breakup
    heights[i] = 0.25 + Math.pow(rand(), 0.72) * 0.75;
    radii[i] = kind === 'curly' ? 3.2 + rand() * 3.0 : 1.5 + rand() * 1.45;
  }

  const maps: THREE.CanvasTexture[] = [];
  for (let l = 1; l <= layerCount; l++) {
    const h = l / layerCount; // 0..1 normalized shell height
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < strandCount; i++) {
        const strandH = heights[i];
        if (strandH < h) continue;
        // Strand tapers smoothly toward its tip while staying crisp past alphaTest: 0.45
        const taper = Math.max(0.36, 1 - (h / strandH) * 0.66);
        const r = radii[i] * taper;
        const cx = roots[i * 2];
        const cy = roots[i * 2 + 1];
        const offsetsX = cx < r ? [0, size] : cx > size - r ? [0, -size] : [0];
        const offsetsY = cy < r ? [0, size] : cy > size - r ? [0, -size] : [0];
        for (const ox of offsetsX) {
          for (const oy of offsetsY) {
            ctx.beginPath();
            ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(kind === 'curly' ? 2.6 : 3.4, kind === 'curly' ? 2.6 : 3.4);
    tex.needsUpdate = true;
    maps.push(tex);
  }

  shellAlphaCache.set(key, maps);
  return maps;
}

/**
 * Builds a MeshPhysicalMaterial configured for a specific Shell Fur layer
 * using onBeforeCompile to extrude vertices along outward surface normals + soft gravity droop
 * while remaining strictly opaque/alpha-tested (depthWrite: true, alphaTest >= 0.45).
 */
export function createShellFurMaterial(opts: {
  coatMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  layerRatio: number; // 0..1 (1 = outermost fluffy tip)
  shellHeight: number;
  furDroop: number;
  primaryColor?: string;
  sheenColor: string;
  sheenStrength: number;
  roughness: number;
}): THREE.MeshPhysicalMaterial {
  const {
    coatMap,
    normalMap,
    roughnessMap,
    alphaMap,
    layerRatio,
    shellHeight,
    furDroop,
    primaryColor,
    sheenColor,
    sheenStrength,
    roughness,
  } = opts;

  // Tighter inter-shell spacing so fur looks dense and plush with zero see-through gaps
  const effectiveShellHeight = shellHeight * 0.56;
  const offset = effectiveShellHeight * layerRatio;
  const droop = furDroop * effectiveShellHeight * layerRatio * layerRatio * 0.55;
  // Ambient occlusion clamped strictly <= 0.98 so orange/brown coats never wash out white
  const aoBrightness = 0.72 + layerRatio * 0.26;
  const resolvedSheenColor = new THREE.Color(sheenColor);
  if (primaryColor) {
    resolvedSheenColor.lerp(new THREE.Color(primaryColor), 0.55);
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(aoBrightness, aoBrightness, aoBrightness),
    map: coatMap,
    normalMap,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap,
    roughness: Math.min(0.95, Math.max(0.55, roughness * (1 - layerRatio * 0.1))),
    metalness: 0.0,
    sheen: sheenStrength * 0.65,
    sheenRoughness: 0.6,
    sheenColor: resolvedSheenColor,
    alphaMap,
    alphaTest: Math.max(0.45, 0.45 + layerRatio * 0.14),
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShellOffset = { value: offset };
    shader.uniforms.uFurDroop = { value: droop };
    shader.vertexShader =
      `uniform float uShellOffset;\nuniform float uFurDroop;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      transformed += objectNormal * uShellOffset;
      `
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `
      #include <worldpos_vertex>
      `
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      vec4 wpFur = modelMatrix * mvPosition;
      wpFur.y -= uFurDroop;
      mvPosition = viewMatrix * wpFur;
      gl_Position = projectionMatrix * mvPosition;
      `
    );
  };
  // Single shared GLSL program key for instant breed switching & zero shader stalls!
  mat.customProgramCacheKey = () => 'shellfur_pbr_v3';

  return mat;
}

/** Convenience helper to check fur pattern kind */
export function getFurTextureKind(def: Pet3DDef): FurTextureKind {
  if (def.id === 'pet_sphynx') return 'skin';
  const pat: PetFurPattern = def.furPattern;
  if (pat === 'poodle_curl') return 'curly';
  return 'straight';
}

/**
 * Generates and caches a high-detail 256x256 radial fiber iris texture for the 4-layer PBR eye.
 * Features a dark outer limbal ring, layered concentric radial iris fibers transitioning from
 * deep rim to warm luminous inner glow, and a subtle lower-hemisphere caustic bounce.
 */
export function getCachedIrisTexture(
  eyeHex: string,
  species: 'dog' | 'cat',
  innerHex?: string
): THREE.CanvasTexture {
  const key = `${eyeHex}_${innerHex ?? 'auto'}_${species}`;
  const existing = irisTextureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const baseCol = new THREE.Color(eyeHex);
    const darkRim = baseCol.clone().multiplyScalar(0.26);
    const midCol = baseCol.clone().multiplyScalar(1.02);
    const coreTarget = innerHex ? new THREE.Color(innerHex) : baseCol.clone().lerp(new THREE.Color('#FFF6DF'), 0.52);
    const brightCore = coreTarget.clone().lerp(new THREE.Color('#FFF9EC'), 0.28);
    const hex = (c: THREE.Color) => `#${c.getHexString()}`;

    ctx.fillStyle = hex(darkRim);
    ctx.fillRect(0, 0, size, size);

    // Base radial depth gradient (dark limbal border -> rich saturated mid -> warm inner glow)
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.14, cx, cy, radius);
    grad.addColorStop(0.0, hex(brightCore));
    grad.addColorStop(0.32, hex(coreTarget));
    grad.addColorStop(0.64, hex(midCol));
    grad.addColorStop(0.88, hex(baseCol.clone().multiplyScalar(0.56)));
    grad.addColorStop(1.0, hex(darkRim));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Fine concentric radial iris fibers (two layered passes for deep organic dimensionality)
    const rand = seededRand(hashString(key));
    const fiberCount = species === 'cat' ? 128 : 112;
    ctx.lineCap = 'round';
    for (let i = 0; i < fiberCount; i++) {
      const ang = (i / fiberCount) * Math.PI * 2 + (rand() - 0.5) * 0.045;
      const innerR = radius * (0.16 + rand() * 0.12);
      const outerR = radius * (0.74 + rand() * 0.22);
      ctx.strokeStyle =
        i % 4 === 0
          ? hex(brightCore)
          : i % 4 === 1
            ? hex(darkRim)
            : i % 4 === 2
              ? hex(coreTarget)
              : hex(midCol);
      ctx.globalAlpha = 0.26 + rand() * 0.36;
      ctx.lineWidth = 1.4 + rand() * 2.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      const midR = (innerR + outerR) * 0.52;
      const bend = (rand() - 0.5) * 0.06;
      ctx.quadraticCurveTo(
        cx + Math.cos(ang + bend) * midR,
        cy + Math.sin(ang + bend) * midR,
        cx + Math.cos(ang) * outerR,
        cy + Math.sin(ang) * outerR
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Warm inner pupillary collarette ring
    const ringGrad = ctx.createRadialGradient(cx, cy, radius * 0.22, cx, cy, radius * 0.42);
    ringGrad.addColorStop(0.0, 'rgba(255, 248, 224, 0.38)');
    ringGrad.addColorStop(0.65, 'rgba(255, 232, 185, 0.12)');
    ringGrad.addColorStop(1.0, 'rgba(255, 232, 185, 0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.44, 0, Math.PI * 2);
    ctx.fill();

    // Soft lower-hemisphere caustic light bounce (simulated wet lens refraction)
    const lowerGlow = ctx.createRadialGradient(
      cx,
      cy + radius * 0.46,
      6,
      cx,
      cy + radius * 0.42,
      radius * 0.56
    );
    lowerGlow.addColorStop(0, 'rgba(255, 250, 238, 0.48)');
    lowerGlow.addColorStop(0.6, 'rgba(235, 248, 255, 0.16)');
    lowerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = lowerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Crisp dark outer limbal border ring defining iris silhouette cleanly
    ctx.strokeStyle = hex(darkRim.clone().multiplyScalar(0.5));
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
    ctx.stroke();

    // Soft upper eyelid ambient occlusion shadow for warm depth
    const topShade = ctx.createLinearGradient(0, 0, 0, size * 0.46);
    topShade.addColorStop(0, 'rgba(8, 6, 10, 0.5)');
    topShade.addColorStop(0.55, 'rgba(8, 6, 10, 0.16)');
    topShade.addColorStop(1, 'rgba(8, 6, 10, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, size, size * 0.46);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  irisTextureCache.set(key, tex);
  return tex;
}
