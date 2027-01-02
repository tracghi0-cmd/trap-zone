import * as THREE from 'three';
import { PET_ANATOMY, type BreedEarShape, type BreedTailShape, type PetAnatomyProfile } from './pet3dAnatomy';
import type { Pet3DDef, PetCharacterId } from './pet3dCatalog';
import {
  createShellFurMaterial,
  getCachedBreedCoatTexture,
  getCachedFurMaps,
  getCachedIrisTexture,
  getCachedShellAlphaMaps,
  getFurTextureKind,
  getSharedCollarBellGeo,
  getSharedUnitSphere,
  getShellLayerCount,
} from './pet3dFurCache';

export type PetAnimMode = 'idle' | 'run' | 'jump';

export interface PetLegRig {
  hipPivot: THREE.Group;
  kneePivot: THREE.Group;
  isFront: boolean;
  side: 1 | -1;
}

export interface PetEyeAnimState {
  pupilLeft: THREE.Group;
  pupilRight: THREE.Group;
  eyelidLeft: THREE.Group;
  eyelidRight: THREE.Group;
  browLeft: THREE.Group;
  browRight: THREE.Group;
  browBaseY: number;
  maxPupilShift: number;
  nextBlinkTime: number;
  blinkStartTime: number;
  blinkDuration: number;
}

export interface Pet3DRig {
  def: Pet3DDef;
  anatomy: PetAnatomyProfile;
  shellCount: number;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  tailPivot: THREE.Group;
  earLeftPivot: THREE.Group;
  earRightPivot: THREE.Group;
  eyeState: PetEyeAnimState;
  legs: {
    fl: PetLegRig;
    fr: PetLegRig;
    bl: PetLegRig;
    br: PetLegRig;
  };
  baseBodyY: number;
  naturalHeight: number;
  dispose: () => void;
}

export interface BuildPet3DOptions {
  maxAnisotropy?: number;
  isSoftwareGl?: boolean;
}

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, WARP) using
 * WEBGL_debug_renderer_info so rendering adapts Shell Fur layers (8 GPU / 3 software)
 * and shadow/DPR cost without changing geometry identity.
 */
export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { antialias: false, failIfMajorPerformanceCaveat: false });
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param) || '').toLowerCase();
    cachedSoftwareGl =
      /swiftshader|llvmpipe|softpipe|software|mesa offscreen|basic render/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    cachedSoftwareGl = true;
  }
  return cachedSoftwareGl;
}

/**
 * Attaches concentric Multi-Layer Shell Fur meshes to any sculpted geometry.
 * Layer count automatically adapts: 8 on GPU, 3 on software WebGL, 0 on Sphynx.
 */
function attachShellFur(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  baseMat: THREE.Material,
  shellMats: THREE.MeshPhysicalMaterial[],
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const baseMesh = new THREE.Mesh(geo, baseMat);
  baseMesh.castShadow = castShadow;
  baseMesh.receiveShadow = receiveShadow;
  parent.add(baseMesh);

  for (let i = 0; i < shellMats.length; i++) {
    const shell = new THREE.Mesh(geo, shellMats[i]);
    shell.castShadow = false;
    shell.receiveShadow = false;
    parent.add(shell);
  }
  return baseMesh;
}

/**
 * Sculpts an anatomically shaped quadruped torso along +X (front = +L/2, rump = -L/2)
 * using cross-sectional rings so chest depth, waist tuck, belly drop, spine arch,
 * and German Shepherd back slope are baked directly into the vertices.
 */
function createSculptedTorsoGeometry(a: PetAnatomyProfile): THREE.BufferGeometry {
  const segsX = 22;
  const segsTheta = 22;
  const L = a.torsoLength;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsX; i++) {
    const u = i / segsX; // 0 = rump (-X), 1 = chest (+X)
    const x = (u - 0.5) * L;

    // Smooth plump cap closure at chest & rump so neck, legs, and tail never sit on pinched tips
    const capProfile = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.28);

    // Blend smoothly rump -> waist -> chest
    const wRump = Math.pow(1 - u, 1.55);
    const wChest = Math.pow(u, 1.55);
    const wWaist = Math.max(0, 1 - Math.abs(u - 0.45) * 2.4);

    let ry = (a.rumpRadiusY * wRump + a.chestRadiusY * wChest + a.waistRadiusY * wWaist) /
      (wRump + wChest + wWaist + 0.0001);
    let rz = (a.rumpRadiusZ * wRump + a.chestRadiusZ * wChest + a.waistRadiusZ * wWaist) /
      (wRump + wChest + wWaist + 0.0001);

    ry *= capProfile;
    rz *= capProfile;

    // Centerline vertical slope & arch
    const slopeY = (u - 0.5) * a.backSlope * 1.15;
    const archY = Math.sin(u * Math.PI) * a.spineArch;
    // Slight belly tuck upward around the mid-waist for athletic dogs & cats
    const tuckOffset = Math.sin(Math.max(0, (0.68 - u) / 0.68) * Math.PI) * a.bellyTuck * 0.14;

    for (let j = 0; j <= segsTheta; j++) {
      const v = j / segsTheta;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      // Belly side flattened slightly / tucked upward; back side stays fuller
      const localY = cosT * ry + (cosT < 0 ? Math.abs(cosT) * tuckOffset : 0);
      const y = slopeY + archY + localY;
      const z = sinT * rz;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segsTheta + 1;
  for (let i = 0; i < segsX; i++) {
    for (let j = 0; j < segsTheta; j++) {
      const p0 = i * stride + j;
      const p1 = p0 + 1;
      const p2 = p0 + stride;
      const p3 = p2 + 1;
      // Outward-facing CCW winding: (p1 - p0) x (p2 - p0) = (0, +cosT, +sinT)
      indices.push(p0, p1, p2);
      indices.push(p1, p3, p2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a breed-specific cranium or muzzle loft with optional squareness (Pug / Frenchie / Maine Coon).
 */
function createSculptedHeadGeometry(
  rx: number,
  ry: number,
  rz: number,
  squareness: number,
  cheekFullness: number
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 22, 18);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Superellipsoid-like squaring for blocky jaws (Pug, French Bulldog, GSD, Maine Coon)
    if (squareness > 0.01) {
      const p = 1 + squareness * 1.1;
      x = Math.sign(x) * Math.pow(Math.abs(x), 1 / p);
      y = Math.sign(y) * Math.pow(Math.abs(y), 1 / p);
      z = Math.sign(z) * Math.pow(Math.abs(z), 1 / p);
    }

    // Fuller lower cheeks (British Shorthair, Scottish Fold, Shiba, Persian, Ragdoll)
    if (cheekFullness > 0.05 && y < 0.15 && x > -0.2) {
      const cheekMask = Math.max(0, 1 - Math.abs(y + 0.25) * 1.6) * Math.max(0, (x + 0.2) * 0.85);
      z *= 1 + cheekMask * cheekFullness * 0.42;
    }

    // Slightly flatter crown for cats & broad-headed dogs
    if (y > 0.65) {
      y = 0.65 + (y - 0.65) * (1 - squareness * 0.25);
    }

    pos.setXYZ(i, x * rx, y * ry, z * rz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a tapered TubeGeometry along a 3D spline with variable radius at each segment.
 */
function createTaperedSplineGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusFn: (t: number) => number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const r = Math.max(0.004, radiusFn(t));
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const ang = v * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      positions.push(
        pt.x + r * (cosA * n.x + sinA * b.x),
        pt.y + r * (cosA * n.y + sinA * b.y),
        pt.z + r * (cosA * n.z + sinA * b.z)
      );
      uvs.push(t, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const p0 = i * stride + j;
      const p1 = p0 + 1;
      const p2 = p0 + stride;
      const p3 = p2 + 1;
      // Outward-facing CCW winding: (-sinA*N + cosA*B) x T = cosA*N + sinA*B
      indices.push(p0, p1, p2);
      indices.push(p1, p3, p2);
    }
  }

  // Seal tail root (t=0) & tip (t=1) with solid pole caps so no hollow tube ends ever show
  const rootCenter = curve.getPointAt(0);
  const rootCenterIdx = positions.length / 3;
  positions.push(rootCenter.x, rootCenter.y, rootCenter.z);
  uvs.push(0, 0.5);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(rootCenterIdx, j + 1, j);
  }

  const tipCenter = curve.getPointAt(1);
  const tipCenterIdx = positions.length / 3;
  positions.push(tipCenter.x, tipCenter.y, tipCenter.z);
  uvs.push(1, 0.5);
  const tipRingStart = tubularSegments * stride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(tipCenterIdx, tipRingStart + j, tipRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Verify outward normals mathematically across the middle ring; flip winding if ever inverted
  const midRing = Math.floor(tubularSegments * 0.5);
  const midCenter = curve.getPointAt(midRing / tubularSegments);
  const nAttr = geo.attributes.normal as THREE.BufferAttribute;
  const pAttr = geo.attributes.position as THREE.BufferAttribute;
  let dotSum = 0;
  for (let j = 0; j < radialSegments; j++) {
    const idx = midRing * stride + j;
    dotSum +=
      (pAttr.getX(idx) - midCenter.x) * nAttr.getX(idx) +
      (pAttr.getY(idx) - midCenter.y) * nAttr.getY(idx) +
      (pAttr.getZ(idx) - midCenter.z) * nAttr.getZ(idx);
  }
  if (dotSum < 0) {
    for (let k = 0; k < indices.length; k += 3) {
      const tmp = indices[k + 1];
      indices[k + 1] = indices[k + 2];
      indices[k + 2] = tmp;
    }
    geo.setIndex(indices);
    geo.computeVertexNormals();
  }

  return geo;
}

/**
 * Generates a breed-specific ear shape using ExtrudeGeometry with soft bevels.
 */
function createEarExtrudeGeo(
  shapeKind: 'pointed' | 'rounded' | 'bat' | 'wide_cat' | 'folded_flap' | 'drop',
  width: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hw = width * 0.5;
  if (shapeKind === 'bat') {
    s.moveTo(-hw * 0.85, 0);
    s.bezierCurveTo(-hw * 1.15, height * 0.45, -hw * 0.72, height * 1.0, 0, height);
    s.bezierCurveTo(hw * 0.72, height * 1.0, hw * 1.15, height * 0.45, hw * 0.85, 0);
    s.closePath();
  } else if (shapeKind === 'rounded') {
    s.moveTo(-hw * 0.82, 0);
    s.bezierCurveTo(-hw * 1.05, height * 0.55, -hw * 0.6, height * 1.05, 0, height);
    s.bezierCurveTo(hw * 0.6, height * 1.05, hw * 1.05, height * 0.55, hw * 0.82, 0);
    s.closePath();
  } else if (shapeKind === 'drop') {
    s.moveTo(-hw * 0.75, 0);
    s.bezierCurveTo(-hw * 1.0, -height * 0.35, -hw * 0.88, -height * 0.92, 0, -height);
    s.bezierCurveTo(hw * 0.88, -height * 0.92, hw * 1.0, -height * 0.35, hw * 0.75, 0);
    s.closePath();
  } else if (shapeKind === 'folded_flap') {
    s.moveTo(-hw * 0.9, 0);
    s.bezierCurveTo(-hw * 0.95, -height * 0.42, -hw * 0.5, -height * 0.95, 0, -height);
    s.bezierCurveTo(hw * 0.5, -height * 0.95, hw * 0.95, -height * 0.42, hw * 0.9, 0);
    s.closePath();
  } else if (shapeKind === 'wide_cat') {
    s.moveTo(-hw * 1.05, 0);
    s.quadraticCurveTo(-hw * 0.65, height * 0.65, 0, height);
    s.quadraticCurveTo(hw * 0.65, height * 0.65, hw * 1.05, 0);
    s.closePath();
  } else {
    // pointed canine/feline
    s.moveTo(-hw * 0.92, 0);
    s.quadraticCurveTo(-hw * 0.62, height * 0.58, 0, height);
    s.quadraticCurveTo(hw * 0.62, height * 0.58, hw * 0.92, 0);
    s.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: Math.min(width, height) * 0.08,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  // Shift pivot back to ear base along Y so rotations pivot right off the skull
  if (shapeKind === 'drop' || shapeKind === 'folded_flap') {
    geo.translate(0, -height * 0.44, 0);
  } else {
    geo.translate(0, height * 0.44, 0);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildTailCurveAndRadius(
  shape: BreedTailShape,
  length: number,
  thickness: number
): { curve: THREE.CatmullRomCurve3; radiusFn: (t: number) => number } {
  const L = length;
  const R = thickness;

  switch (shape) {
    case 'tailless_heart_rump':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.06, 0.03, 0),
          new THREE.Vector3(-0.1, 0.07, 0),
        ]),
        radiusFn: (t) => R * (1 - t * 0.55),
      };
    case 'shiba_tight_curl':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.25, L * 0.25, 0),
          new THREE.Vector3(-L * 0.1, L * 0.62, 0.02),
          new THREE.Vector3(L * 0.2, L * 0.58, 0.03),
          new THREE.Vector3(L * 0.25, L * 0.34, 0.02),
          new THREE.Vector3(L * 0.05, L * 0.28, 0.01),
        ]),
        radiusFn: (t) => R * (0.78 + Math.sin(t * Math.PI) * 0.38 - t * 0.18),
      };
    case 'pom_over_back':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.16, L * 0.36, 0),
          new THREE.Vector3(L * 0.06, L * 0.68, 0),
          new THREE.Vector3(L * 0.38, L * 0.62, 0),
        ]),
        radiusFn: (t) => R * (0.65 + Math.sin(t * Math.PI * 0.85) * 0.68),
      };
    case 'pug_corkscrew':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.08, 0.1, 0.04),
          new THREE.Vector3(0.03, 0.2, 0.07),
          new THREE.Vector3(0.11, 0.12, 0.04),
          new THREE.Vector3(0.02, 0.08, 0.01),
        ]),
        radiusFn: (t) => R * (1.0 - t * 0.4),
      };
    case 'frenchie_screw_stub':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.07, 0.02, 0.01),
          new THREE.Vector3(-0.11, -0.02, 0.02),
        ]),
        radiusFn: (t) => R * (1 - t * 0.6),
      };
    case 'otter_straight':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.35, -L * 0.04, 0),
          new THREE.Vector3(-L * 0.72, 0.02, 0),
          new THREE.Vector3(-L, 0.08, 0),
        ]),
        radiusFn: (t) => R * (1.15 - t * 0.62),
      };
    case 'husky_sickle_bush':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.25, L * 0.24, 0),
          new THREE.Vector3(-L * 0.3, L * 0.62, 0),
          new THREE.Vector3(-L * 0.04, L * 0.86, 0),
        ]),
        radiusFn: (t) => R * (0.72 + Math.sin(t * Math.PI) * 0.45 - t * 0.22),
      };
    case 'gsd_saber_brush':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.26, -L * 0.14, 0),
          new THREE.Vector3(-L * 0.56, -L * 0.34, 0),
          new THREE.Vector3(-L * 0.82, -L * 0.24, 0),
        ]),
        radiusFn: (t) => R * (0.85 + Math.sin(t * Math.PI) * 0.28 - t * 0.35),
      };
    case 'collie_low_sweep':
    case 'fan_plume':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.32, 0.02, 0),
          new THREE.Vector3(-L * 0.64, -0.02, 0),
          new THREE.Vector3(-L * 0.92, 0.18, 0),
        ]),
        radiusFn: (t) => R * (0.75 + Math.sin(t * Math.PI) * 0.72),
      };
    case 'poodle_pom_stub':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.45, L * 0.45, 0),
          new THREE.Vector3(-L * 0.65, L * 0.85, 0),
        ]),
        radiusFn: (t) => R * (0.8 - t * 0.2),
      };
    case 'cat_giant_bottle_brush':
    case 'cat_feather_duster':
    case 'cat_royal_plume':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.25, L * 0.28, 0),
          new THREE.Vector3(-L * 0.38, L * 0.64, 0),
          new THREE.Vector3(-L * 0.22, L * 0.92, 0),
        ]),
        radiusFn: (t) => R * (0.62 + Math.sin(t * Math.PI * 0.92) * 0.62),
      };
    case 'cat_rat_slender':
    case 'cat_whip_slim':
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.28, L * 0.18, 0),
          new THREE.Vector3(-L * 0.42, L * 0.56, 0),
          new THREE.Vector3(-L * 0.28, L * 0.92, 0),
        ]),
        radiusFn: (t) => R * (1.0 - t * 0.52),
      };
    default:
      // Graceful cat S-curve (Calico, Bengal, British Shorthair, Scottish Fold, Munchkin, Russian Blue)
      return {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-L * 0.24, L * 0.2, 0),
          new THREE.Vector3(-L * 0.38, L * 0.56, 0),
          new THREE.Vector3(-L * 0.24, L * 0.88, 0),
        ]),
        radiusFn: (t) => R * (0.95 - t * 0.26 + Math.sin(t * Math.PI) * 0.18),
      };
  }
}

/**
 * Attaches sculpted breed-specific ear assembly (including Scottish Fold forward crease
 * and Maine Coon lynx tips!).
 */
function buildBreedEar(
  pivot: THREE.Group,
  shape: BreedEarShape,
  a: PetAnatomyProfile,
  side: 1 | -1,
  primaryMat: THREE.Material,
  accentMat: THREE.Material,
  innerEarMat: THREE.Material,
  _shellMats: THREE.MeshPhysicalMaterial[],
  geometries: THREE.BufferGeometry[]
): void {
  const h = a.earHeight;
  const w = a.earWidth;
  const d = Math.max(0.024, w * 0.2);

  let extKind: 'pointed' | 'rounded' | 'bat' | 'wide_cat' | 'folded_flap' | 'drop' = 'pointed';
  if (shape === 'frenchie_bat' || shape === 'cat_sphynx_giant_bat') extKind = 'bat';
  else if (shape === 'corgi_tall_round' || shape === 'cat_short_round' || shape === 'cat_persian_low' || shape === 'cat_munchkin_small') extKind = 'rounded';
  else if (shape === 'golden_drop' || shape === 'lab_drop' || shape === 'poodle_puff_drop' || shape === 'pug_rose_button') extKind = 'drop';
  else if (shape === 'cat_scottish_folded') extKind = 'folded_flap';
  else if (shape === 'cat_siamese_wedge' || shape === 'cat_russian_tall' || shape === 'cat_bengal_leopard' || shape === 'cat_maine_lynx') extKind = 'wide_cat';

  const earGeo = createEarExtrudeGeo(extKind, w, h, d);
  geometries.push(earGeo);

  // Outer orientation wrapper preserves breed silhouette while pivot animates twitches/bounces
  const earOrient = new THREE.Group();
  pivot.add(earOrient);

  const earMesh = new THREE.Mesh(earGeo, shape === 'cat_scottish_folded' ? primaryMat : accentMat);
  earMesh.castShadow = true;
  earMesh.receiveShadow = true;
  earMesh.renderOrder = 2;

  if (shape === 'cat_scottish_folded') {
    // Signature Scottish Fold: broad flat flaps folded sharply FORWARD & DOWN over forehead
    const earFace = new THREE.Group();
    earFace.rotation.y = Math.PI / 2;
    earFace.add(earMesh);
    earOrient.rotation.z = 0.92;
    earOrient.rotation.x = -side * 0.22;
    earOrient.add(earFace);
    return;
  }

  if (shape === 'golden_drop' || shape === 'lab_drop' || shape === 'poodle_puff_drop') {
    // Broad soft drop ears hanging straight DOWN parallel to both cheeks (zero upward flip!)
    // Keeping rotation.y = 0 keeps the wide face parallel to the side of the cheek.
    earOrient.rotation.x = -side * 0.16; // flare lower tip gently OUTWARD clear of neck fur
    earOrient.rotation.z = 0.1; // tilt gently FORWARD to frame cute face
    earOrient.add(earMesh);

    // Poodle iconic soft fluffy ear-tip pom-pom
    if (shape === 'poodle_puff_drop' && a.poms?.ears) {
      const pomGeo = getSharedUnitSphere(14);
      const pom = new THREE.Mesh(pomGeo, accentMat);
      pom.scale.set(0.085 * a.poms.radiusScale, 0.14 * a.poms.radiusScale, 0.085 * a.poms.radiusScale);
      pom.position.set(0, -h * 0.72, side * 0.015);
      pom.renderOrder = 2;
      earOrient.add(pom);
    }
    return;
  }

  if (shape === 'pug_rose_button') {
    // Small triangular rose/button ears folded neatly close to the forehead
    earOrient.rotation.x = -side * 0.24;
    earOrient.rotation.z = 0.62;
    earOrient.add(earMesh);
    return;
  }

  if (shape === 'collie_semi_prick') {
    // Alert erect ear with charming forward-folded top tip
    const earFace = new THREE.Group();
    earFace.rotation.y = Math.PI / 2;
    earFace.add(earMesh);
    earOrient.rotation.x = side * 0.18;
    earOrient.rotation.z = -0.14;
    earOrient.add(earFace);

    const innerGeo = createEarExtrudeGeo(extKind, w * 0.6, h * 0.66, d * 0.4);
    geometries.push(innerGeo);
    const inner = new THREE.Mesh(innerGeo, innerEarMat);
    inner.position.set(0, h * 0.08, d * 0.66);
    inner.renderOrder = 3;
    earFace.add(inner);

    const tipGeo = createEarExtrudeGeo('folded_flap', w * 0.72, h * 0.36, d * 0.75);
    geometries.push(tipGeo);
    const tip = new THREE.Mesh(tipGeo, accentMat);
    tip.position.set(0, h * 0.88, d * 0.38);
    tip.rotation.x = 0.78;
    tip.renderOrder = 3;
    earFace.add(tip);
    return;
  }

  // Erect / Bat / Lynx-tufted ears — crisp rim & clear pink inner ear cavity facing forward (+X)
  const earSplay =
    shape === 'cat_sphynx_giant_bat'
      ? 0.42
      : shape === 'frenchie_bat'
        ? 0.28
        : shape === 'corgi_tall_round'
          ? 0.34
          : shape === 'shiba_small_perk'
            ? 0.28
            : shape === 'husky_triangle'
              ? 0.2
              : 0.22;

  const earFace = new THREE.Group();
  earFace.rotation.y = Math.PI / 2; // flat pink front faces world +X
  earFace.add(earMesh);

  // Right-hand-rule verified: Rx(+side * splay) flares tip OUTWARD along ±Z; Rz(-pitch) leans FORWARD along +X
  earOrient.rotation.x = side * earSplay;
  earOrient.rotation.z = -Math.min(0.24, Math.max(0.04, a.earForwardPitch));
  earOrient.add(earFace);

  // Crisp pink inner ear lining separated cleanly in front of outer ear rim (zero fur blur)
  const innerGeo = createEarExtrudeGeo(extKind, w * 0.66, h * 0.74, d * 0.42);
  geometries.push(innerGeo);
  const inner = new THREE.Mesh(innerGeo, innerEarMat);
  inner.position.set(0, h * 0.08, d * 0.72);
  inner.renderOrder = 3;
  earFace.add(inner);

  // Delicate tuft of pale inner fuzz at base of cat ears (Calico, Siamese, Bengal, Russian Blue, Maine Coon)
  if (
    shape === 'cat_tabby_alert' ||
    shape === 'cat_siamese_wedge' ||
    shape === 'cat_bengal_leopard' ||
    shape === 'cat_russian_tall' ||
    shape === 'cat_maine_lynx' ||
    shape === 'cat_ragdoll_plush'
  ) {
    const fuzzGeo = new THREE.ConeGeometry(w * 0.16, h * 0.28, 6);
    geometries.push(fuzzGeo);
    const fuzz = new THREE.Mesh(fuzzGeo, primaryMat);
    fuzz.position.set(-side * w * 0.06, h * 0.16, d * 1.02);
    fuzz.rotation.z = side * 0.42;
    fuzz.renderOrder = 4;
    earFace.add(fuzz);
  }

  // Maine Coon iconic lynx ear-tip tufts!
  if (shape === 'cat_maine_lynx') {
    const tuftGeo = new THREE.ConeGeometry(0.028, 0.14, 8);
    geometries.push(tuftGeo);
    const tuft = new THREE.Mesh(tuftGeo, accentMat);
    tuft.position.set(0, h + 0.045, 0);
    tuft.renderOrder = 3;
    earFace.add(tuft);
  }
}

/** Adds delicate 3D curved whiskers sprouting from both muzzle pads */
function addWhiskers(
  headGroup: THREE.Group,
  a: PetAnatomyProfile,
  muzzleX: number,
  muzzleY: number,
  whiskerMat: THREE.Material,
  geometries: THREE.BufferGeometry[]
): void {
  if (a.whiskerCount <= 0) return;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < a.whiskerCount; i++) {
      const frac = a.whiskerCount === 1 ? 0 : i / (a.whiskerCount - 1) - 0.5;
      const start = new THREE.Vector3(
        muzzleX,
        muzzleY - 0.015 + frac * 0.055,
        side * (a.muzzleWidth * 0.72)
      );
      const mid = new THREE.Vector3(
        muzzleX - 0.02 + frac * 0.02,
        muzzleY - 0.01 + frac * 0.07,
        side * (a.muzzleWidth * 0.72 + a.whiskerLength * 0.55)
      );
      const end = new THREE.Vector3(
        muzzleX - 0.06,
        muzzleY - 0.035 + frac * 0.085,
        side * (a.muzzleWidth * 0.72 + a.whiskerLength)
      );
      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const geo = new THREE.TubeGeometry(curve, 8, 0.0042, 4, false);
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, whiskerMat);
      headGroup.add(mesh);
    }
  }
}

/** Adds sculpted 3D wrinkle ridges for Pug, French Bulldog, and hairless Sphynx */
function addWrinkles(
  headGroup: THREE.Group,
  bodyGroup: THREE.Group,
  neckPivot: THREE.Group,
  a: PetAnatomyProfile,
  wrinkleMat: THREE.Material,
  geometries: THREE.BufferGeometry[]
): void {
  const wSpec = a.wrinkles;
  if (!wSpec) return;

  // Forehead brow folds
  for (let i = 0; i < wSpec.foreheadCount; i++) {
    const t = i / Math.max(1, wSpec.foreheadCount - 1);
    const y = a.skullHeight * (0.28 + t * 0.34);
    const x = a.skullLength * (0.86 - t * 0.22);
    const span = a.skullWidth * (0.64 - t * 0.1);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x - 0.04, y - 0.015, -span),
      new THREE.Vector3(x + wSpec.depth * 0.45, y + 0.018, 0),
      new THREE.Vector3(x - 0.04, y - 0.015, span),
    ]);
    const geo = new THREE.TubeGeometry(curve, 12, wSpec.thickness * 0.65, 6, false);
    geometries.push(geo);
    headGroup.add(new THREE.Mesh(geo, wrinkleMat));
  }

  // Snout bridge roll (Pug / Frenchie)
  for (let i = 0; i < wSpec.snoutCount; i++) {
    const x = a.skullLength * 0.72 + i * 0.036;
    const y = -0.005 + i * 0.015;
    const span = a.muzzleWidth * 0.92;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x - 0.03, y - 0.025, -span),
      new THREE.Vector3(x + wSpec.depth * 0.6, y + 0.02, 0),
      new THREE.Vector3(x - 0.03, y - 0.025, span),
    ]);
    const geo = new THREE.TubeGeometry(curve, 10, wSpec.thickness * 0.78, 6, false);
    geometries.push(geo);
    headGroup.add(new THREE.Mesh(geo, wrinkleMat));
  }

  // Neck skin folds (especially prominent on Sphynx & Pug)
  for (let i = 0; i < wSpec.neckCount; i++) {
    const frac = (i + 1) / (wSpec.neckCount + 1);
    const torusGeo = new THREE.TorusGeometry(
      a.neckRadius * (1.02 + frac * 0.05),
      wSpec.thickness * 0.72,
      8,
      20
    );
    geometries.push(torusGeo);
    const fold = new THREE.Mesh(torusGeo, wrinkleMat);
    fold.position.set(0, a.neckLength * frac * 0.85, 0);
    fold.rotation.x = Math.PI / 2;
    neckPivot.add(fold);
  }

  // Belly skin ripples on Sphynx
  for (let i = 0; i < wSpec.bellyCount; i++) {
    const u = (i - (wSpec.bellyCount - 1) * 0.5) * 0.16;
    const torusGeo = new THREE.TorusGeometry(
      a.waistRadiusZ * 0.98,
      wSpec.thickness * 0.62,
      8,
      20,
      Math.PI * 1.3
    );
    geometries.push(torusGeo);
    const fold = new THREE.Mesh(torusGeo, wrinkleMat);
    fold.position.set(u, -0.02, 0);
    fold.rotation.y = Math.PI / 2;
    fold.rotation.z = Math.PI * 0.85;
    bodyGroup.add(fold);
  }
}

interface BreedEyeSpec {
  irisOuter: string;
  irisInner: string;
  sizeMult: number;
  protrude: number;
  offsetY: number;
  offsetZ: number;
  pupilW: number;
  pupilH: number;
}

const EYE_ASSEMBLY_SPECS: Record<PetCharacterId, BreedEyeSpec> = {
  // 11 Dogs — round expressive pupils
  pet_golden_retriever: { irisOuter: '#6e3a16', irisInner: '#d98a36', sizeMult: 1.08, protrude: 0.018, offsetY: 0.0, offsetZ: 0.0, pupilW: 0.45, pupilH: 0.45 },
  pet_labrador_yellow:  { irisOuter: '#5b3014', irisInner: '#c87a2d', sizeMult: 1.07, protrude: 0.016, offsetY: 0.0, offsetZ: 0.0, pupilW: 0.46, pupilH: 0.46 },
  pet_corgi:            { irisOuter: '#5f2e12', irisInner: '#d98632', sizeMult: 1.1,  protrude: 0.018, offsetY: 0.006, offsetZ: 0.0, pupilW: 0.46, pupilH: 0.46 },
  pet_husky:            { irisOuter: '#1d5e96', irisInner: '#8be3ff', sizeMult: 1.05, protrude: 0.016, offsetY: 0.002, offsetZ: 0.0, pupilW: 0.42, pupilH: 0.42 },
  pet_poodle_brown:     { irisOuter: '#4e2a14', irisInner: '#bc7432', sizeMult: 1.1,  protrude: 0.022, offsetY: 0.0, offsetZ: 0.004, pupilW: 0.49, pupilH: 0.49 },
  pet_shiba_inu:        { irisOuter: '#6a3310', irisInner: '#e09338', sizeMult: 1.06, protrude: 0.018, offsetY: 0.004, offsetZ: 0.0, pupilW: 0.44, pupilH: 0.44 },
  pet_pomeranian:       { irisOuter: '#542810', irisInner: '#d18330', sizeMult: 1.14, protrude: 0.024, offsetY: 0.0, offsetZ: 0.006, pupilW: 0.5, pupilH: 0.5 },
  pet_pug:              { irisOuter: '#482410', irisInner: '#b86c2c', sizeMult: 1.16, protrude: 0.034, offsetY: -0.004, offsetZ: 0.01, pupilW: 0.5, pupilH: 0.5 },
  pet_french_bulldog:   { irisOuter: '#502914', irisInner: '#c27834', sizeMult: 1.15, protrude: 0.03,  offsetY: 0.0, offsetZ: 0.012, pupilW: 0.49, pupilH: 0.49 },
  pet_border_collie:    { irisOuter: '#5e3814', irisInner: '#d49b3c', sizeMult: 1.06, protrude: 0.016, offsetY: 0.002, offsetZ: 0.0, pupilW: 0.44, pupilH: 0.44 },
  pet_german_shepherd:  { irisOuter: '#603212', irisInner: '#d6882c', sizeMult: 1.04, protrude: 0.014, offsetY: 0.004, offsetZ: 0.0, pupilW: 0.43, pupilH: 0.43 },

  // 11 Cats — refined vertical slit pupils
  pet_british_shorthair: { irisOuter: '#9a5308', irisInner: '#f5be41', sizeMult: 1.13, protrude: 0.024, offsetY: 0.0, offsetZ: 0.004, pupilW: 0.3, pupilH: 0.6 },
  pet_persian_white:     { irisOuter: '#9c4e0e', irisInner: '#f5b845', sizeMult: 1.16, protrude: 0.034, offsetY: -0.006, offsetZ: 0.008, pupilW: 0.31, pupilH: 0.61 },
  pet_siamese:           { irisOuter: '#194c9e', irisInner: '#75d8ff', sizeMult: 1.08, protrude: 0.02,  offsetY: 0.002, offsetZ: 0.0, pupilW: 0.25, pupilH: 0.62 },
  pet_calico:            { irisOuter: '#4e7a18', irisInner: '#c9e35a', sizeMult: 1.1,  protrude: 0.02,  offsetY: 0.0, offsetZ: 0.002, pupilW: 0.28, pupilH: 0.6 },
  pet_maine_coon:        { irisOuter: '#687816', irisInner: '#e5cf4a', sizeMult: 1.07, protrude: 0.018, offsetY: 0.002, offsetZ: 0.0, pupilW: 0.27, pupilH: 0.61 },
  pet_scottish_fold:     { irisOuter: '#935010', irisInner: '#f2c04c', sizeMult: 1.16, protrude: 0.028, offsetY: -0.004, offsetZ: 0.006, pupilW: 0.32, pupilH: 0.59 },
  pet_sphynx:            { irisOuter: '#1f7a58', irisInner: '#7ae8b2', sizeMult: 1.12, protrude: 0.022, offsetY: 0.004, offsetZ: 0.004, pupilW: 0.24, pupilH: 0.64 },
  pet_bengal:            { irisOuter: '#5f7f16', irisInner: '#d9e650', sizeMult: 1.08, protrude: 0.02,  offsetY: 0.002, offsetZ: 0.0, pupilW: 0.25, pupilH: 0.63 },
  pet_ragdoll:           { irisOuter: '#1f5aa6', irisInner: '#8ce0ff', sizeMult: 1.12, protrude: 0.024, offsetY: 0.0, offsetZ: 0.004, pupilW: 0.3, pupilH: 0.6 },
  pet_munchkin_bicolor:  { irisOuter: '#347a32', irisInner: '#9be66e', sizeMult: 1.15, protrude: 0.03,  offsetY: -0.002, offsetZ: 0.006, pupilW: 0.31, pupilH: 0.6 },
  pet_russian_blue:      { irisOuter: '#166d3e', irisInner: '#6be897', sizeMult: 1.09, protrude: 0.02,  offsetY: 0.002, offsetZ: 0.0, pupilW: 0.26, pupilH: 0.62 },
};

export function buildPet3DRig(def: Pet3DDef, options: BuildPet3DOptions = {}): Pet3DRig {
  const maxAnisotropy = options.maxAnisotropy ?? 4;
  const software = options.isSoftwareGl ?? isSoftwareWebGL();
  const a = PET_ANATOMY[def.id];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Retrieve cached breed coat & linear fur PBR maps (shared across pet swaps!)
  const furKind = getFurTextureKind(def);
  const coatMap = getCachedBreedCoatTexture(def, maxAnisotropy);
  const { normalMap, roughnessMap } = getCachedFurMaps(furKind);
  const shellCount = getShellLayerCount(software, a.furLength);
  const shellAlphaMaps =
    shellCount > 0
      ? getCachedShellAlphaMaps(furKind === 'curly' ? 'curly' : 'straight', shellCount)
      : [];

  // Primary Physical PBR Base Material — strictly 100% opaque solid inner core
  const blendedSheen = new THREE.Color(def.secondaryColor).lerp(new THREE.Color(def.primaryColor), 0.52);
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xdfd8d2),
    map: coatMap,
    normalMap,
    normalScale: new THREE.Vector2(furKind === 'skin' ? 0.5 : 0.72, furKind === 'skin' ? 0.5 : 0.72),
    roughnessMap,
    roughness: furKind === 'skin' ? 0.52 : Math.max(0.55, def.roughness),
    metalness: 0.0,
    sheen: a.sheenStrength * 0.62,
    sheenRoughness: furKind === 'skin' ? 0.65 : 0.58,
    sheenColor: blendedSheen,
    clearcoat: a.skinClearcoat,
    clearcoatRoughness: furKind === 'skin' ? 0.34 : 0.42,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(def.secondaryColor),
    normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: Math.min(0.95, Math.max(0.58, def.roughness + 0.03)),
    metalness: 0.0,
    sheen: a.sheenStrength * 0.5,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(def.secondaryColor).lerp(new THREE.Color(def.primaryColor), 0.35),
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(def.accentColor),
    normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: furKind === 'skin' ? 0.5 : Math.max(0.55, def.roughness),
    metalness: 0.0,
    sheen: a.sheenStrength * 0.55,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(def.primaryColor),
    clearcoat: a.skinClearcoat * 0.9,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const wrinkleMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(def.accentColor).lerp(new THREE.Color(def.primaryColor), 0.38),
    roughness: furKind === 'skin' ? 0.46 : 0.72,
    metalness: 0.0,
    clearcoat: furKind === 'skin' ? 0.3 : 0.04,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const innerEarMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(def.id === 'pet_sphynx' ? '#E498A2' : '#F3AAB8'),
    roughness: 0.66,
    metalness: 0.0,
    sheen: 0.3,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const socketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#161416'),
    roughness: 0.75,
    metalness: 0.0,
  });

  const noseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(def.noseColor),
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.85,
  });

  const eyeSpec = EYE_ASSEMBLY_SPECS[def.id];
  const irisTex = getCachedIrisTexture(eyeSpec.irisOuter, def.species, eyeSpec.irisInner);
  const eyeIrisMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    emissive: new THREE.Color(eyeSpec.irisInner),
    emissiveMap: irisTex,
    emissiveIntensity: 0.22,
    roughness: 0.45,
    metalness: 0.0,
    clearcoat: 0.16,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
  });

  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    ior: 1.45,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });

  const horizonGlintMat = new THREE.MeshBasicMaterial({
    color: 0xfff8ee,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x04060a });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xfffdf7 });
  const catchlightSoftMat = new THREE.MeshBasicMaterial({
    color: 0xfff8ee,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const tongueMat = new THREE.MeshPhysicalMaterial({
    color: 0xfb7185,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.65,
  });
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: def.id === 'pet_husky' || def.id === 'pet_persian_white' ? 0xf8fafc : 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.0,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(def.collarColor),
    roughness: 0.34,
    metalness: 0.18,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.9,
  });

  materials.push(
    primaryMat,
    secondaryMat,
    accentMat,
    wrinkleMat,
    innerEarMat,
    socketMat,
    noseMat,
    eyeWhiteMat,
    eyeIrisMat,
    pupilMat,
    catchlightMat,
    catchlightSoftMat,
    tongueMat,
    whiskerMat,
    collarMat,
    goldMat,
    corneaMat,
    horizonGlintMat
  );

  // Build Multi-Layer Shell Fur PBR materials (8 GPU / 3 software / 0 Sphynx)
  const shellMats: THREE.MeshPhysicalMaterial[] = [];
  for (let i = 0; i < shellCount; i++) {
    const sm = createShellFurMaterial({
      coatMap,
      normalMap,
      roughnessMap,
      alphaMap: shellAlphaMaps[i],
      layerRatio: (i + 1) / shellCount,
      shellHeight: a.shellHeight,
      furDroop: a.furDroop,
      primaryColor: def.primaryColor,
      sheenColor: def.secondaryColor,
      sheenStrength: a.sheenStrength,
      roughness: def.roughness,
    });
    shellMats.push(sm);
    materials.push(sm);
  }

  const group = new THREE.Group();
  const legHeightAvg = (a.frontLegUpper + a.frontLegLower + a.backLegUpper + a.backLegLower) * 0.5;
  const baseBodyY = legHeightAvg + Math.max(a.chestRadiusY, a.rumpRadiusY) * 0.72;

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, baseBodyY, 0);
  group.add(bodyGroup);

  // 1. SCULPTED TORSO + SHELL FUR
  const torsoGeo = createSculptedTorsoGeometry(a);
  geometries.push(torsoGeo);
  attachShellFur(bodyGroup, torsoGeo, primaryMat, shellMats, true, true);

  // Fluffy chest mane / lion ruff (Maine Coon, Persian, Ragdoll, Pomeranian, Golden, Border Collie, Poodle)
  if (a.ruffSize > 0.15) {
    const ruffGeo = new THREE.SphereGeometry(a.chestRadiusZ * (0.72 + a.ruffSize * 0.34), 18, 16);
    ruffGeo.scale(0.86, 0.96 + a.ruffSize * 0.14, 1.0 + a.ruffSize * 0.22);
    geometries.push(ruffGeo);
    const ruffMat =
      def.furPattern === 'husky_mask' ||
      def.furPattern === 'tuxedo' ||
      def.furPattern === 'corgi_saddle' ||
      def.furPattern === 'shiba_cream' ||
      def.id === 'pet_ragdoll' ||
      def.id === 'pet_persian_white'
        ? secondaryMat
        : primaryMat;
    const ruffHolder = new THREE.Group();
    ruffHolder.position.set(a.torsoLength * 0.36, a.backSlope * 0.42 + 0.04, 0);
    bodyGroup.add(ruffHolder);
    attachShellFur(ruffHolder, ruffGeo, ruffMat, shellMats, true, false);
  }

  // Heart-shaped plush rump on Corgi — tucked tightly inside the plump rear torso!
  const sharedJointSphere = getSharedUnitSphere(16);
  if (def.id === 'pet_corgi') {
    for (const side of [-1, 1] as const) {
      const puff = new THREE.Mesh(sharedJointSphere, secondaryMat);
      puff.scale.set(0.21, 0.23, 0.21);
      puff.position.set(-a.torsoLength * 0.34, 0.04, side * 0.095);
      puff.castShadow = true;
      puff.receiveShadow = true;
      bodyGroup.add(puff);
    }
  }

  // Collar + golden tag positioned snugly on the welded neck base
  const collarX = a.torsoLength * 0.33;
  const collarY = a.backSlope * 0.44 + a.chestRadiusY * 0.3;
  const collarGeo = new THREE.TorusGeometry(a.neckRadius * 1.12, 0.032, 10, 24);
  geometries.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.set(collarX, collarY, 0);
  collar.rotation.y = Math.PI / 2;
  collar.rotation.x = 0.52;
  collar.castShadow = true;
  bodyGroup.add(collar);

  const bell = new THREE.Mesh(getSharedCollarBellGeo(), goldMat);
  bell.position.set(collarX + a.neckRadius * 0.72, collarY - a.neckRadius * 0.92, 0);
  bell.castShadow = true;
  bodyGroup.add(bell);

  // 2. NECK PIVOT (seated 20% deeper inside chest) + JOINT BLEND SPHERE + TAPERED NECK + HEAD
  const neckPivot = new THREE.Group();
  neckPivot.position.set(a.torsoLength * 0.33, a.backSlope * 0.46 + a.chestRadiusY * 0.2, 0);
  bodyGroup.add(neckPivot);

  const neckBaseCap = new THREE.Group();
  neckBaseCap.scale.set(a.neckRadius * 1.18, a.neckRadius * 1.08, a.neckRadius * 1.14);
  neckPivot.add(neckBaseCap);
  attachShellFur(neckBaseCap, sharedJointSphere, primaryMat, shellMats.slice(0, Math.min(3, shellCount)), true, true);

  const neckOverlapLen = a.neckLength + a.neckRadius * 0.4;
  const neckGeo = new THREE.CylinderGeometry(
    a.neckRadius * 0.88,
    a.neckRadius * 1.12,
    neckOverlapLen,
    18,
    2
  );
  neckGeo.translate(0, neckOverlapLen * 0.5 - a.neckRadius * 0.32, 0);
  geometries.push(neckGeo);
  const neckMeshHolder = new THREE.Group();
  neckMeshHolder.rotation.z = -(Math.PI / 2 - a.neckAngle);
  neckPivot.add(neckMeshHolder);
  attachShellFur(neckMeshHolder, neckGeo, primaryMat, shellMats.slice(0, Math.min(4, shellCount)), true, true);

  const headGroup = new THREE.Group();
  headGroup.position.set(
    Math.cos(a.neckAngle) * a.neckLength * 0.72,
    Math.sin(a.neckAngle) * a.neckLength * 0.74 + a.skullHeight * 0.05,
    0
  );
  neckPivot.add(headGroup);

  // Matching fur-colored head-neck socket sphere so pitching/tilting head never opens a cut line
  const headNeckSocket = new THREE.Mesh(sharedJointSphere, primaryMat);
  headNeckSocket.scale.set(a.neckRadius * 0.94, a.neckRadius * 0.88, a.neckRadius * 0.94);
  headNeckSocket.position.set(-a.skullLength * 0.14, -a.skullHeight * 0.36, 0);
  headNeckSocket.castShadow = true;
  headNeckSocket.receiveShadow = true;
  headGroup.add(headNeckSocket);

  // Sculpted Cranium + Shell Fur
  const skullGeo = createSculptedHeadGeometry(
    a.skullLength,
    a.skullHeight,
    a.skullWidth,
    a.skullSquareness,
    a.cheekFullness
  );
  geometries.push(skullGeo);
  attachShellFur(headGroup, skullGeo, primaryMat, shellMats, true, true);

  // Poodle crown puff pom-pom!
  if (a.poms?.crown) {
    const pomGeo = getSharedUnitSphere(16);
    const crownPom = new THREE.Group();
    crownPom.position.set(-0.02, a.skullHeight * 0.92, 0);
    crownPom.scale.set(
      a.skullLength * 0.84 * a.poms.radiusScale,
      a.skullHeight * 0.56 * a.poms.radiusScale,
      a.skullWidth * 0.82 * a.poms.radiusScale
    );
    headGroup.add(crownPom);
    attachShellFur(crownPom, pomGeo, primaryMat, shellMats.slice(0, Math.min(4, shellCount)), true, false);
  }

  // Fuller, rounder cute cheeks across all breeds (slightly plumper profile)
  const cheekScaleBoost = a.cheekFullness >= 0.42 ? 1.0 : 0.72;
  const cheekMat =
    def.furPattern === 'husky_mask' ||
    def.furPattern === 'shiba_cream' ||
    def.furPattern === 'corgi_saddle' ||
    def.furPattern === 'tuxedo'
      ? secondaryMat
      : primaryMat;
  const cheekGeo = getSharedUnitSphere(14);
  for (const side of [-1, 1] as const) {
    const ch = new THREE.Mesh(cheekGeo, cheekMat);
    ch.scale.set(
      a.skullLength * 0.46 * (0.85 + 0.15 * cheekScaleBoost),
      a.skullHeight * 0.44 * (0.88 + 0.12 * cheekScaleBoost),
      a.skullWidth * (0.28 + Math.max(0.28, a.cheekFullness) * 0.16)
    );
    ch.position.set(a.skullLength * 0.24, -a.skullHeight * 0.22, side * a.skullWidth * 0.6);
    headGroup.add(ch);
  }

  // Exact outermost Shell Fur thickness for guaranteed +0.03 facial feature clearance
  const outerShellOffset = shellCount > 0 ? a.shellHeight * 0.56 : 0;

  // Separate Sculpted Muzzle (snout / stop separation)
  const muzzleMat =
    def.furPattern === 'pug_mask' || def.furPattern === 'colorpoint' || def.id === 'pet_german_shepherd'
      ? accentMat
      : secondaryMat;
  const muzzleRx = Math.max(0.08, a.muzzleLength * 0.85);
  const muzzleGeo = createSculptedHeadGeometry(
    muzzleRx,
    a.muzzleHeight,
    a.muzzleWidth,
    Math.min(0.65, a.skullSquareness * 0.8),
    0.15
  );
  geometries.push(muzzleGeo);
  const muzzleX = a.skullLength * 0.72 + a.muzzleLength * 0.25;
  const muzzleY = -a.skullHeight * a.stopDepth * 0.56 + a.muzzleUpturn * 0.35;
  const muzzleHolder = new THREE.Group();
  muzzleHolder.position.set(muzzleX, muzzleY, 0);
  muzzleHolder.rotation.z = a.muzzleUpturn * 0.6;
  headGroup.add(muzzleHolder);
  attachShellFur(muzzleHolder, muzzleGeo, muzzleMat, shellMats.slice(0, Math.min(2, shellCount)), true, true);

  // Cute lower jaw / chin
  const chinGeo = getSharedUnitSphere(12);
  const chin = new THREE.Mesh(chinGeo, muzzleMat);
  chin.scale.set(Math.max(0.06, a.muzzleLength * 0.56), a.muzzleHeight * 0.48, a.jawWidth * 0.88);
  chin.position.set(muzzleX - 0.015, muzzleY - a.muzzleHeight * 0.65, 0);
  headGroup.add(chin);

  // Wet Glossy Nose pushed cleanly +0.03 ahead of muzzle Shell Fur with priority renderOrder
  const muzzleShellRatio = shellCount > 0 ? Math.min(2, shellCount) / shellCount : 0;
  const muzzleOuterShell = outerShellOffset * muzzleShellRatio;
  const noseGeo = getSharedUnitSphere(14);
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.scale.set(a.noseSize * 0.88, a.noseSize * 0.74, a.noseSize * 1.2);
  nose.position.set(
    muzzleX + muzzleRx + muzzleOuterShell + 0.03 - a.noseSize * 0.38,
    muzzleY + a.muzzleHeight * 0.22,
    0
  );
  nose.renderOrder = 7;
  headGroup.add(nose);

  // Happy pink tongue for dogs
  if (a.showTongue) {
    const tongueGeo = new THREE.CapsuleGeometry(a.noseSize * 0.46, a.noseSize * 0.75, 6, 8);
    geometries.push(tongueGeo);
    const tongue = new THREE.Mesh(tongueGeo, tongueMat);
    tongue.position.set(muzzleX + muzzleRx * 0.82, muzzleY - a.muzzleHeight * 0.9, 0);
    tongue.rotation.z = 0.42;
    tongue.renderOrder = 6;
    headGroup.add(tongue);
  }

  // ---- 3-LAYER REFRACTIVE AAA EYES (EXACT SKULL ELLIPSOID + SHELL FUR + 0.03 CLEARANCE) ----
  const eyeY = a.skullHeight * 0.22;
  const pExp = 1 + a.skullSquareness * 1.1;
  const normY = Math.min(0.84, Math.abs(eyeY / a.skullHeight));
  const normZ = Math.min(0.84, Math.abs(a.eyeSpacing / a.skullWidth));
  const surfRem = Math.max(0.08, 1 - Math.pow(normY, pExp) - Math.pow(normZ, pExp));
  const skullSurfX = a.skullLength * Math.pow(surfRem, 1 / pExp);
  const eyeRadius = a.eyeSize * eyeSpec.sizeMult;
  const eyeX = skullSurfX + outerShellOffset + 0.03 + eyeSpec.protrude;
  const tunedEyeY = eyeY + eyeSpec.offsetY;
  const tunedSpacing = a.eyeSpacing + eyeSpec.offsetZ;

  const sphereGeo = getSharedUnitSphere(16);
  const isCat = def.species === 'cat';

  // Layer 2: Concave Deep Iris disk (inward cup creates authentic corneal depth illusion)
  const irisR = eyeRadius * 0.89;
  const irisGeo = new THREE.CircleGeometry(irisR, 30);
  const iPos = irisGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < iPos.count; i++) {
    const dx = iPos.getX(i);
    const dy = iPos.getY(i);
    const rNorm = Math.min(1, Math.hypot(dx, dy) / irisR);
    iPos.setZ(i, -(1 - rNorm * rNorm) * eyeRadius * 0.18);
  }
  irisGeo.computeVertexNormals();
  geometries.push(irisGeo);

  // Layer 4: Convex Wet Cornea lens dome wrapping snugly outside pupil & iris (phi [0..PI] faces +X after rotY=PI/2)
  const corneaGeo = new THREE.SphereGeometry(eyeRadius * 0.96, 20, 14, 0, Math.PI, 0, Math.PI);
  geometries.push(corneaGeo);

  // Soft lower-horizon caustic reflection arc
  const glintArcGeo = new THREE.TorusGeometry(eyeRadius * 0.61, eyeRadius * 0.075, 6, 16, Math.PI * 0.56);
  geometries.push(glintArcGeo);

  // Layer 1: Ultra-crisp Eye Socket Rim hugging the eyeball to separate completely from Shell Fur
  const rimGeo = new THREE.TorusGeometry(eyeRadius * 0.99, eyeRadius * 0.135, 10, 26);
  geometries.push(rimGeo);

  // Animated Upper Eyelid Dome — strictly OUTSIDE the wet cornea & catchlights (zero clipping!)
  const eyelidGeo = new THREE.SphereGeometry(eyeRadius * 1.1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  geometries.push(eyelidGeo);

  // 2 dainty curved eyelashes at outer corner of each eye
  const buildLashGeo = (side: 1 | -1, idx: number): THREE.TubeGeometry => {
    const len = eyeRadius * (idx === 0 ? 0.84 : 0.6);
    const yOff = idx === 0 ? eyeRadius * 0.66 : eyeRadius * 0.34;
    const zBase = side * eyeRadius * (idx === 0 ? 0.68 : 0.88);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(eyeRadius * 0.18, yOff, zBase),
      new THREE.Vector3(eyeRadius * 0.36, yOff + len * 0.25, zBase + side * len * 0.55),
      new THREE.Vector3(eyeRadius * 0.28, yOff + len * 0.58, zBase + side * len * 0.92),
    ]);
    return new THREE.TubeGeometry(curve, 6, eyeRadius * 0.07, 4, false);
  };

  let pupilLeft!: THREE.Group;
  let pupilRight!: THREE.Group;
  let eyelidLeft!: THREE.Group;
  let eyelidRight!: THREE.Group;
  let browLeft!: THREE.Group;
  let browRight!: THREE.Group;

  const browMat =
    def.furPattern === 'husky_mask' ||
    def.furPattern === 'shiba_cream' ||
    def.furPattern === 'corgi_saddle'
      ? secondaryMat
      : def.furPattern === 'saddle'
        ? primaryMat
        : accentMat;
  const browBaseY = tunedEyeY + eyeRadius * 1.56;

  for (const side of [-1, 1] as const) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(eyeX, tunedEyeY, side * tunedSpacing);
    eyePivot.rotation.y = side * -0.24;
    eyePivot.rotation.z = a.eyeSlant * 0.36;
    headGroup.add(eyePivot);

    // Layer 1a: Dark recessed eye socket backing (isolates eye cleanly from Shell Fur)
    const socket = new THREE.Mesh(sphereGeo, socketMat);
    socket.scale.set(eyeRadius * 0.44, eyeRadius * 1.09, eyeRadius * 1.11);
    socket.position.set(-eyeRadius * 0.26, 0, 0);
    socket.renderOrder = 4;
    eyePivot.add(socket);

    // Subtle crisp sclera outer edge framing deep iris
    const sclera = new THREE.Mesh(sphereGeo, eyeWhiteMat);
    sclera.scale.set(eyeRadius * 0.34, eyeRadius * 0.95, eyeRadius * 0.95);
    sclera.position.set(eyeRadius * 0.04, 0, 0);
    sclera.renderOrder = 5;
    eyePivot.add(sclera);

    // Layer 1b: Snug dark eyeliner rim hugging socket perimeter
    const rim = new THREE.Mesh(rimGeo, socketMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(eyeRadius * 0.1, 0, 0);
    rim.renderOrder = 6;
    eyePivot.add(rim);

    // Layer 2: Recessed concave Deep Iris (radial fibers, roughness: 0.45)
    const iris = new THREE.Mesh(irisGeo, eyeIrisMat);
    iris.rotation.y = Math.PI / 2;
    iris.position.set(eyeRadius * 0.24, 0, 0);
    iris.renderOrder = 7;
    eyePivot.add(iris);

    // Layer 3: Expressive coaxial Pupil (round=dogs, vertical slit=cats, dilates softly per anim mode)
    const pupilPivot = new THREE.Group();
    pupilPivot.position.set(eyeRadius * 0.23, 0, 0);
    eyePivot.add(pupilPivot);

    const pupil = new THREE.Mesh(sphereGeo, pupilMat);
    pupil.scale.set(
      eyeRadius * 0.11,
      eyeRadius * (isCat ? eyeSpec.pupilH : eyeSpec.pupilW),
      eyeRadius * eyeSpec.pupilW
    );
    pupil.renderOrder = 8;
    pupilPivot.add(pupil);

    // Layer 4: Convex Wet Cornea dome (opacity: 0.35, roughness: 0.04, clearcoat: 1.0, reflectivity: 1.0)
    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.scale.set(1, 1, 0.5);
    cornea.rotation.y = Math.PI / 2;
    cornea.position.set(eyeRadius * 0.18, 0, 0);
    cornea.renderOrder = 9;
    eyePivot.add(cornea);

    // Fixed consistent 10 o'clock (main warm sharp) & 4 o'clock (soft secondary) catchlights on BOTH eyes
    const spark10 = new THREE.Mesh(sphereGeo, catchlightMat);
    spark10.scale.setScalar(eyeRadius * 0.21);
    spark10.position.set(eyeRadius * 0.57, eyeRadius * 0.31, eyeRadius * 0.26);
    spark10.renderOrder = 10;
    eyePivot.add(spark10);

    const spark4 = new THREE.Mesh(sphereGeo, catchlightSoftMat);
    spark4.scale.setScalar(eyeRadius * 0.105);
    spark4.position.set(eyeRadius * 0.55, -eyeRadius * 0.25, -eyeRadius * 0.23);
    spark4.renderOrder = 10;
    eyePivot.add(spark4);

    const horizonGlint = new THREE.Mesh(glintArcGeo, horizonGlintMat);
    horizonGlint.rotation.y = Math.PI / 2;
    horizonGlint.rotation.z = -Math.PI * 0.78;
    horizonGlint.position.set(eyeRadius * 0.48, -eyeRadius * 0.06, 0);
    horizonGlint.renderOrder = 10;
    eyePivot.add(horizonGlint);

    // Animated Upper Eyelid Cap — outer shell clears cornea apex (0.83r > 0.66r) so blink never clips!
    const eyelidPivot = new THREE.Group();
    eyelidPivot.position.set(eyeRadius * 0.08, 0, 0);
    eyelidPivot.rotation.z = 0.52;
    eyePivot.add(eyelidPivot);

    const lidCap = new THREE.Mesh(eyelidGeo, primaryMat);
    lidCap.scale.set(0.74, 1.04, 1.06);
    lidCap.renderOrder = 11;
    eyelidPivot.add(lidCap);

    // 2 dainty curved eyelashes at the outer corner
    for (let l = 0; l < 2; l++) {
      const lashGeo = buildLashGeo(side, l);
      geometries.push(lashGeo);
      const lash = new THREE.Mesh(lashGeo, socketMat);
      lash.renderOrder = 11;
      eyePivot.add(lash);
    }

    // Small expressive bouncy eyebrow sitting clear of Shell Fur
    const brow = new THREE.Group();
    brow.position.set(eyeX - eyeRadius * 0.16, browBaseY, side * (tunedSpacing * 0.92));
    brow.rotation.x = side * 0.14;
    const browMesh = new THREE.Mesh(sphereGeo, browMat);
    browMesh.scale.set(0.022, 0.02, 0.048);
    browMesh.renderOrder = 11;
    brow.add(browMesh);
    headGroup.add(brow);

    if (side === -1) {
      pupilLeft = pupilPivot;
      eyelidLeft = eyelidPivot;
      browLeft = brow;
    } else {
      pupilRight = pupilPivot;
      eyelidRight = eyelidPivot;
      browRight = brow;
    }
  }

  // 3D Curved Whiskers pushed clear onto front muzzle pads
  addWhiskers(headGroup, a, muzzleX + muzzleRx * 0.56, muzzleY + 0.01, whiskerMat, geometries);

  // 3D Sculpted Wrinkles (Pug, French Bulldog, Sphynx)
  addWrinkles(headGroup, bodyGroup, neckPivot, a, wrinkleMat, geometries);

  // Breed-specific Ears — crisp, unblurred, properly angled per species!
  const earLeftPivot = new THREE.Group();
  const earRightPivot = new THREE.Group();
  const isDrop =
    a.earShape === 'golden_drop' ||
    a.earShape === 'lab_drop' ||
    a.earShape === 'poodle_puff_drop';
  const isPug = a.earShape === 'pug_rose_button';
  const isFold = a.earShape === 'cat_scottish_folded';
  const earY = isDrop
    ? a.skullHeight * 0.44
    : isPug
      ? a.skullHeight * 0.64
      : isFold
        ? a.skullHeight * 0.72
        : a.skullHeight * 0.68;
  const earX = isDrop ? -a.skullLength * 0.04 : -a.skullLength * 0.06;
  const earZ = isDrop
    ? a.skullWidth * 0.92 + outerShellOffset * 0.45
    : a.earSpacing * 0.94;
  earLeftPivot.position.set(earX, earY, -earZ);
  earRightPivot.position.set(earX, earY, earZ);
  headGroup.add(earLeftPivot);
  headGroup.add(earRightPivot);

  const earMat =
    def.furPattern === 'colorpoint' ||
    def.furPattern === 'pug_mask' ||
    def.furPattern === 'saddle' ||
    def.id === 'pet_golden_retriever' ||
    def.id === 'pet_border_collie' ||
    def.id === 'pet_calico'
      ? accentMat
      : primaryMat;

  buildBreedEar(earLeftPivot, a.earShape, a, -1, primaryMat, earMat, innerEarMat, shellMats, geometries);
  buildBreedEar(
    earRightPivot,
    a.earShape,
    a,
    1,
    primaryMat,
    def.furPattern === 'calico' ? secondaryMat : earMat,
    innerEarMat,
    shellMats,
    geometries
  );

  // 3. SCULPTED SPLINE TAIL (pivot seated deep inside rump + socket sphere!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-a.torsoLength * 0.36, -a.backSlope * 0.38 + a.rumpRadiusY * 0.26, 0);
  bodyGroup.add(tailPivot);
  const tailSpec = buildTailCurveAndRadius(a.tailShape, a.tailLength, a.tailThickness);
  const tailGeo = createTaperedSplineGeometry(tailSpec.curve, 16, 12, tailSpec.radiusFn);
  geometries.push(tailGeo);
  const tailMat =
    def.furPattern === 'colorpoint' || def.furPattern === 'saddle' ? accentMat : primaryMat;
  attachShellFur(tailPivot, tailGeo, tailMat, shellMats.slice(0, Math.min(5, shellCount)), true, false);

  // Rump-tail weld sphere prevents any seam during fast wagging
  const tailRootSphere = new THREE.Group();
  tailRootSphere.scale.set(a.tailThickness * 1.25, a.tailThickness * 1.18, a.tailThickness * 1.25);
  tailPivot.add(tailRootSphere);
  attachShellFur(tailRootSphere, sharedJointSphere, tailMat, shellMats.slice(0, Math.min(3, shellCount)), true, false);

  // Poodle tail-tip pom-pom!
  if (a.poms?.tailTip) {
    const endPt = tailSpec.curve.getPointAt(1);
    const tipHolder = new THREE.Group();
    tipHolder.position.copy(endPt);
    tipHolder.scale.setScalar(0.145 * a.poms.radiusScale);
    tailPivot.add(tipHolder);
    attachShellFur(tipHolder, sphereGeo, secondaryMat, shellMats.slice(0, 3), true, false);
  }

  // 4. ARTICULATED 4-LEG SKELETON (hip sphere → capsule upper → knee sphere → capsule lower → paw)
  const makeLeg = (xPos: number, zPos: number, isFront: boolean, side: 1 | -1): PetLegRig => {
    const upperLen = isFront ? a.frontLegUpper : a.backLegUpper;
    const lowerLen = isFront ? a.frontLegLower : a.backLegLower;
    // Pivot sits 20% higher inside the torso volume so Run/Jump never exposes leg seams
    const hipY =
      (isFront ? a.backSlope * 0.38 : -a.backSlope * 0.38) -
      Math.min(a.chestRadiusY, a.rumpRadiusY) * 0.06;

    const hipPivot = new THREE.Group();
    hipPivot.position.set(xPos, hipY, zPos);
    bodyGroup.add(hipPivot);

    const legMat =
      def.furPattern === 'colorpoint'
        ? accentMat
        : def.furPattern === 'husky_mask' || def.furPattern === 'tuxedo'
          ? secondaryMat
          : primaryMat;
    const upperBaseMat = isFront && def.furPattern === 'corgi_saddle' ? secondaryMat : legMat;

    // Matching fur-colored shoulder / hip ball connector embedded inside the torso
    const upperR = a.legRadiusUpper * (isFront ? 0.94 : 1.12);
    const hipSocket = new THREE.Group();
    hipSocket.scale.set(upperR * 1.12, upperR * 1.24, upperR * 1.08);
    hipPivot.add(hipSocket);
    attachShellFur(hipSocket, sharedJointSphere, upperBaseMat, shellMats.slice(0, Math.min(2, shellCount)), true, true);

    // Smooth CapsuleGeometry eliminates flat cylinder top/bottom cuts
    const upperCapBody = Math.max(0.02, upperLen - upperR * 1.1);
    const upperGeo = new THREE.CapsuleGeometry(upperR * 0.94, upperCapBody, 8, 14);
    upperGeo.translate(0, -upperLen * 0.5, 0);
    geometries.push(upperGeo);
    attachShellFur(hipPivot, upperGeo, upperBaseMat, shellMats.slice(0, Math.min(3, shellCount)), true, true);

    // Overlap knee deeper inside upper leg (0.82) with a matching rounded knee sphere
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -upperLen * 0.82, 0);
    hipPivot.add(kneePivot);

    const lowerBaseMat = def.furPattern === 'saddle' ? primaryMat : legMat;
    const lowerR = a.legRadiusLower * 0.96;

    const kneeSocket = new THREE.Mesh(sharedJointSphere, lowerBaseMat);
    kneeSocket.scale.set(lowerR * 1.14, lowerR * 1.1, lowerR * 1.12);
    kneeSocket.castShadow = true;
    kneeSocket.receiveShadow = true;
    kneePivot.add(kneeSocket);

    const lowerCapBody = Math.max(0.02, lowerLen - lowerR * 1.05);
    const lowerGeo = new THREE.CapsuleGeometry(lowerR * 0.94, lowerCapBody, 8, 12);
    lowerGeo.translate(0, -lowerLen * 0.5, 0);
    geometries.push(lowerGeo);
    attachShellFur(
      kneePivot,
      lowerGeo,
      lowerBaseMat,
      shellMats.slice(0, Math.min(2, shellCount)),
      true,
      true
    );

    // Poodle iconic ankle pom-pom cuffs!
    if (a.poms?.ankles) {
      const cuff = new THREE.Group();
      cuff.position.set(0, -lowerLen * 0.62, 0);
      cuff.scale.set(a.legRadiusLower * 2.35 * a.poms.radiusScale, lowerLen * 0.34, a.legRadiusLower * 2.35 * a.poms.radiusScale);
      kneePivot.add(cuff);
      attachShellFur(cuff, sphereGeo, primaryMat, shellMats.slice(0, 2), true, false);
    }

    // Sculpted Paw with rounded toe cushion seated flush onto lower leg bottom
    const pawMat =
      def.furPattern === 'tuxedo' ||
      def.furPattern === 'corgi_saddle' ||
      def.furPattern === 'shiba_cream' ||
      def.furPattern === 'husky_mask' ||
      def.furPattern === 'bicolor_orange'
        ? secondaryMat
        : def.furPattern === 'colorpoint'
          ? accentMat
          : primaryMat;

    const paw = new THREE.Mesh(sphereGeo, pawMat);
    paw.scale.set(a.pawLength * 0.82, a.legRadiusLower * 0.72, a.pawWidth * 0.95);
    paw.position.set(a.pawLength * 0.25, -lowerLen + a.legRadiusLower * 0.28, 0);
    paw.castShadow = true;
    kneePivot.add(paw);

    return { hipPivot, kneePivot, isFront, side };
  };

  // Pull legs slightly inward from tapered torso ends so they emerge solidly from shoulders & haunches
  const legX = a.legSpreadX * 0.84;
  const legZ = a.legStanceZ * 0.92;
  const legs = {
    fl: makeLeg(legX, -legZ, true, -1),
    fr: makeLeg(legX, legZ, true, 1),
    bl: makeLeg(-legX, -legZ, false, -1),
    br: makeLeg(-legX, legZ, false, 1),
  };

  // Ground paws strictly at y = 0 & apply overall breed physical scale
  group.scale.setScalar(a.overallScale);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const shiftY = -box.min.y / a.overallScale;
  bodyGroup.position.y += shiftY;
  const actualBaseBodyY = bodyGroup.position.y;
  const naturalHeight = Math.max(1.0, box.max.y - box.min.y);

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  };

  return {
    def,
    anatomy: a,
    shellCount,
    group,
    bodyGroup,
    neckPivot,
    headGroup,
    tailPivot,
    earLeftPivot,
    earRightPivot,
    eyeState: {
      pupilLeft,
      pupilRight,
      eyelidLeft,
      eyelidRight,
      browLeft,
      browRight,
      browBaseY,
      maxPupilShift: a.eyeSize * 0.16,
      nextBlinkTime: 2.2 + (def.id.length % 5) * 0.35,
      blinkStartTime: -10,
      blinkDuration: 0.18,
    },
    legs,
    baseBodyY: actualBaseBodyY,
    naturalHeight,
    dispose,
  };
}

export interface PetAnimStateInput {
  mode: PetAnimMode;
  time: number;
  walkDist?: number;
  speedRatio?: number;
  airTime?: number;
  vy?: number;
  dt?: number;
  dead?: boolean;
  /** Optional normalized horizontal eye-tracking bias (-1 left, +1 right) */
  lookX?: number;
  /** Optional normalized vertical eye-tracking bias (-1 down, +1 up) */
  lookY?: number;
}

/** Zero-allocation quadruped skeletal animation + procedural blinking & eye tracking */
export function updatePet3DRig(rig: Pet3DRig, input: PetAnimStateInput): void {
  const {
    mode,
    time,
    walkDist = 0,
    speedRatio = 1,
    vy = 0,
    dt = 0.016,
    dead = false,
    lookX = 0,
    lookY = 0,
  } = input;
  const dampFactor = 14;
  const es = rig.eyeState;

  if (dead) {
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, rig.baseBodyY * 0.7, dampFactor, dt);
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, 0.35, dampFactor, dt);
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 1.48, dampFactor, dt);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, -0.32, dampFactor, dt);
    es.eyelidLeft.rotation.z = THREE.MathUtils.damp(es.eyelidLeft.rotation.z, -1.25, 16, dt);
    es.eyelidRight.rotation.z = THREE.MathUtils.damp(es.eyelidRight.rotation.z, -1.25, 16, dt);
    return;
  }

  // Procedural Natural Blinking (every 2.5 - 4.0 seconds)
  let blinkClose = 0;
  if (time >= es.nextBlinkTime) {
    es.blinkStartTime = time;
    const pseudo = Math.abs(Math.sin(time * 12.9898 + rig.anatomy.torsoLength * 78.233));
    es.nextBlinkTime = time + 2.5 + pseudo * 1.5;
  }
  const blinkElapsed = time - es.blinkStartTime;
  if (blinkElapsed >= 0 && blinkElapsed <= es.blinkDuration) {
    blinkClose = Math.sin((blinkElapsed / es.blinkDuration) * Math.PI);
  }
  const targetLidRot = THREE.MathUtils.lerp(0.52, -1.25, blinkClose);
  es.eyelidLeft.rotation.z = THREE.MathUtils.damp(es.eyelidLeft.rotation.z, targetLidRot, 26, dt);
  es.eyelidRight.rotation.z = THREE.MathUtils.damp(es.eyelidRight.rotation.z, targetLidRot, 26, dt);

  // Subtle interactive Eye Tracking toward viewer rotation / gameplay direction
  const targetShiftZ = THREE.MathUtils.clamp(lookX, -1, 1) * es.maxPupilShift;
  const targetShiftY = THREE.MathUtils.clamp(lookY, -1, 1) * es.maxPupilShift * 0.72;
  es.pupilLeft.position.z = THREE.MathUtils.damp(es.pupilLeft.position.z, targetShiftZ, 12, dt);
  es.pupilRight.position.z = THREE.MathUtils.damp(es.pupilRight.position.z, targetShiftZ, 12, dt);
  es.pupilLeft.position.y = THREE.MathUtils.damp(es.pupilLeft.position.y, targetShiftY, 12, dt);
  es.pupilRight.position.y = THREE.MathUtils.damp(es.pupilRight.position.y, targetShiftY, 12, dt);

  // Emotional Pupil Dilation matching Đứng / Chạy / Nhảy + living breathing rhythm
  const baseDilate = mode === 'jump' ? 1.16 : mode === 'run' ? 1.1 : 1.0;
  const breatheDilate = Math.sin(time * (mode === 'run' ? 3.8 : 2.1)) * 0.04;
  const targetPupilScale = baseDilate + breatheDilate;
  es.pupilLeft.scale.y = THREE.MathUtils.damp(es.pupilLeft.scale.y, targetPupilScale, 10, dt);
  es.pupilLeft.scale.z = THREE.MathUtils.damp(es.pupilLeft.scale.z, targetPupilScale, 10, dt);
  es.pupilRight.scale.y = THREE.MathUtils.damp(es.pupilRight.scale.y, targetPupilScale, 10, dt);
  es.pupilRight.scale.z = THREE.MathUtils.damp(es.pupilRight.scale.z, targetPupilScale, 10, dt);

  rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0, dampFactor, dt);

  if (mode === 'run') {
    const phase = walkDist > 0 ? walkDist * 0.095 : time * 13.5;
    const legLenFactor = Math.min(1.25, Math.max(0.65, 0.55 / Math.max(0.24, rig.anatomy.frontLegUpper + rig.anatomy.frontLegLower)));
    const amp = 0.58 * Math.min(1.25, Math.max(0.55, speedRatio)) * (0.85 + 0.15 * legLenFactor);
    const bob = Math.abs(Math.sin(phase)) * 0.075;
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, rig.baseBodyY + bob, 18, dt);
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, Math.sin(phase * 2) * 0.055, 16, dt);

    rig.neckPivot.rotation.z = THREE.MathUtils.damp(rig.neckPivot.rotation.z, -0.05 + Math.sin(phase) * 0.065, 16, dt);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, Math.cos(phase) * 0.045, 16, dt);
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, Math.sin(phase * 0.5) * 0.06, 12, dt);

    const swingA = Math.sin(phase) * amp;
    const swingB = Math.sin(phase + Math.PI) * amp;

    rig.legs.fl.hipPivot.rotation.z = swingA;
    rig.legs.br.hipPivot.rotation.z = swingA;
    rig.legs.fr.hipPivot.rotation.z = swingB;
    rig.legs.bl.hipPivot.rotation.z = swingB;

    rig.legs.fl.kneePivot.rotation.z = -Math.max(0, Math.cos(phase)) * 0.62;
    rig.legs.br.kneePivot.rotation.z = Math.max(0, Math.cos(phase)) * 0.54;
    rig.legs.fr.kneePivot.rotation.z = -Math.max(0, Math.cos(phase + Math.PI)) * 0.62;
    rig.legs.bl.kneePivot.rotation.z = Math.max(0, Math.cos(phase + Math.PI)) * 0.54;

    rig.tailPivot.rotation.x = Math.sin(time * 16) * 0.42;
    rig.tailPivot.rotation.z = -0.14 + Math.sin(phase * 2) * 0.14;
    rig.earLeftPivot.rotation.z = Math.sin(phase) * 0.1;
    rig.earRightPivot.rotation.z = -Math.sin(phase) * 0.08;

    const browBounce = Math.abs(Math.sin(phase)) * 0.012;
    es.browLeft.position.y = es.browBaseY + browBounce;
    es.browRight.position.y = es.browBaseY + browBounce;
    es.browLeft.rotation.x = -0.16;
    es.browRight.rotation.x = 0.16;
  } else if (mode === 'jump') {
    const upward = vy <= 40;
    const targetPitch = upward ? 0.22 : -0.18;
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, rig.baseBodyY + 0.05, 14, dt);
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, targetPitch, 14, dt);

    rig.neckPivot.rotation.z = THREE.MathUtils.damp(rig.neckPivot.rotation.z, upward ? -0.14 : 0.12, 14, dt);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, upward ? -0.06 : 0.05, 14, dt);
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, 0, 12, dt);

    const fHip = upward ? 0.72 : -0.34;
    const bHip = upward ? -0.76 : 0.3;
    rig.legs.fl.hipPivot.rotation.z = THREE.MathUtils.damp(rig.legs.fl.hipPivot.rotation.z, fHip, 15, dt);
    rig.legs.fr.hipPivot.rotation.z = THREE.MathUtils.damp(rig.legs.fr.hipPivot.rotation.z, fHip * 0.9, 15, dt);
    rig.legs.bl.hipPivot.rotation.z = THREE.MathUtils.damp(rig.legs.bl.hipPivot.rotation.z, bHip, 15, dt);
    rig.legs.br.hipPivot.rotation.z = THREE.MathUtils.damp(rig.legs.br.hipPivot.rotation.z, bHip * 0.9, 15, dt);

    rig.legs.fl.kneePivot.rotation.z = THREE.MathUtils.damp(rig.legs.fl.kneePivot.rotation.z, upward ? -0.44 : -0.26, 14, dt);
    rig.legs.fr.kneePivot.rotation.z = THREE.MathUtils.damp(rig.legs.fr.kneePivot.rotation.z, upward ? -0.44 : -0.26, 14, dt);
    rig.legs.bl.kneePivot.rotation.z = THREE.MathUtils.damp(rig.legs.bl.kneePivot.rotation.z, upward ? 0.38 : 0.24, 14, dt);
    rig.legs.br.kneePivot.rotation.z = THREE.MathUtils.damp(rig.legs.br.kneePivot.rotation.z, upward ? 0.38 : 0.24, 14, dt);

    rig.tailPivot.rotation.x = Math.sin(time * 12) * 0.28;
    rig.tailPivot.rotation.z = -0.32;
    rig.earLeftPivot.rotation.z = upward ? -0.14 : 0.16;
    rig.earRightPivot.rotation.z = upward ? -0.14 : 0.16;

    es.browLeft.position.y = THREE.MathUtils.damp(es.browLeft.position.y, es.browBaseY + (upward ? 0.022 : 0.008), 14, dt);
    es.browRight.position.y = THREE.MathUtils.damp(es.browRight.position.y, es.browBaseY + (upward ? 0.022 : 0.008), 14, dt);
    es.browLeft.rotation.x = -0.22;
    es.browRight.rotation.x = 0.22;
  } else {
    // IDLE breathing + curious head tilt + wagging tail + happy bouncy eyebrows
    const breath = Math.sin(time * 2.6) * 0.022;
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, rig.baseBodyY + breath, 12, dt);
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, Math.sin(time * 1.4) * 0.012, 10, dt);

    rig.neckPivot.rotation.z = THREE.MathUtils.damp(rig.neckPivot.rotation.z, Math.sin(time * 2.1) * 0.032, 10, dt);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, Math.sin(time * 1.1) * 0.028, 10, dt);
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, Math.sin(time * 1.25) * 0.14, 8, dt);

    for (const leg of [rig.legs.fl, rig.legs.fr, rig.legs.bl, rig.legs.br]) {
      leg.hipPivot.rotation.z = THREE.MathUtils.damp(leg.hipPivot.rotation.z, 0, 12, dt);
      leg.kneePivot.rotation.z = THREE.MathUtils.damp(leg.kneePivot.rotation.z, 0, 12, dt);
    }

    rig.tailPivot.rotation.x = Math.sin(time * 6.4) * 0.34;
    rig.tailPivot.rotation.z = Math.sin(time * 3.2) * 0.08;
    const twitch = Math.sin(time * 1.7) > 0.96 ? 0.14 : 0;
    rig.earLeftPivot.rotation.z = THREE.MathUtils.damp(rig.earLeftPivot.rotation.z, twitch, 18, dt);
    rig.earRightPivot.rotation.z = THREE.MathUtils.damp(rig.earRightPivot.rotation.z, -twitch * 0.6, 18, dt);

    const curiousLift = Math.max(0, Math.sin(time * 1.9)) * 0.012;
    es.browLeft.position.y = THREE.MathUtils.damp(es.browLeft.position.y, es.browBaseY + curiousLift, 10, dt);
    es.browRight.position.y = THREE.MathUtils.damp(es.browRight.position.y, es.browBaseY + curiousLift * 0.65, 10, dt);
    es.browLeft.rotation.x = THREE.MathUtils.damp(es.browLeft.rotation.x, -0.14 + Math.sin(time * 1.1) * 0.08, 10, dt);
    es.browRight.rotation.x = THREE.MathUtils.damp(es.browRight.rotation.x, 0.14 - Math.sin(time * 1.1) * 0.08, 10, dt);
  }
}
