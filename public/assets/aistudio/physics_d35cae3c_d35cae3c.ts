import type { Rect } from './types';

export const GRAVITY = 2450;
export const JUMP_VEL = -940;
export const DOUBLE_JUMP_VEL = -870;
export const MOVE_SPEED = 460;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.13;
export const MAX_FALL_SPEED = 1480;

export function aabbOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function insetRect(r: Rect, px: number, py = px): Rect {
  return {
    x: r.x + px,
    y: r.y + py,
    w: Math.max(0, r.w - px * 2),
    h: Math.max(0, r.h - py * 2),
  };
}

/** Shrinks a hazard rect around its center to a forgiving ratio (default 75%). */
export function shrinkRect(r: Rect, scale = 0.75): Rect {
  const nw = r.w * scale;
  const nh = r.h * scale;
  return {
    x: r.x + (r.w - nw) / 2,
    y: r.y + (r.h - nh) / 2,
    w: Math.max(0, nw),
    h: Math.max(0, nh),
  };
}

/** Anti-tilt helper: pulses the Hint lightbulb softly after more than 9 deaths on the same stage. */
export function shouldPulseHintButton(stageDeaths: number): boolean {
  return stageDeaths > 9;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export interface VerticalResolution {
  y: number;
  vy: number;
  landed: boolean;
  hitCeiling: boolean;
}

/**
 * Pure vertical landing/ceiling collision resolution supporting both normal (+1) and inverted (-1) gravity.
 */
export function resolveVerticalPlatform(
  prevY: number,
  nextY: number,
  h: number,
  vy: number,
  plat: Rect,
  gravityDir: 1 | -1
): VerticalResolution {
  if (gravityDir === 1) {
    // Landing on top of platform when falling downward
    if (vy >= 0 && prevY + h <= plat.y + 22 && nextY + h >= plat.y) {
      return { y: plat.y - h, vy: 0, landed: true, hitCeiling: false };
    }
    // Bumping head on bottom of platform
    if (vy < 0 && prevY >= plat.y + plat.h - 22 && nextY <= plat.y + plat.h) {
      return { y: plat.y + plat.h, vy: 0, landed: false, hitCeiling: true };
    }
  } else {
    // Inverted gravity: "landing" on the underside of a ceiling platform
    if (vy <= 0 && prevY >= plat.y + plat.h - 22 && nextY <= plat.y + plat.h) {
      return { y: plat.y + plat.h, vy: 0, landed: true, hitCeiling: false };
    }
    // Falling "up" into floor top
    if (vy > 0 && prevY + h <= plat.y + 22 && nextY + h >= plat.y) {
      return { y: plat.y - h, vy: 0, landed: false, hitCeiling: true };
    }
  }
  return { y: nextY, vy, landed: false, hitCeiling: false };
}

export function computeJumpVelocity(isDoubleJump: boolean, gravityDir: 1 | -1): number {
  const base = isDoubleJump ? DOUBLE_JUMP_VEL : JUMP_VEL;
  return base * gravityDir;
}
