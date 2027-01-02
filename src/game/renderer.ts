import {
  drawBiomeCelestial,
  drawMidgroundLandmarks25D,
  drawSurfaceFlora25D,
  drawUndergroundStrata25D,
  getBiomeForStage,
} from './biomes';
import { drawCharacter } from './characters';
import { renderGiantBackground, renderGiantForeground } from './giantComedy';
import { renderExtendedWorldVisuals } from './renderer51to100';
import type {
  ActiveKillEffectVfx,
  BarkingDog,
  CharacterId,
  CheckpointFlag,
  Coin,
  FallingHudTrap,
  GoalDoor,
  Particle,
  Platform,
  PowerUpCrate,
  SignBoard,
  SkyChunk,
  SkyHandTrap,
  Spike,
  StreetLamp,
  TrailPoint,
  WorldHazardProp,
  WorldState,
} from './types';
import { PLAYER_DRAW_SCALE, WORLD_H, WORLD_W } from './types';

const INK = '#162231';
const EXTRUDE_X = 18;
const EXTRUDE_Y = 14;

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  state: WorldState,
  particles: Particle[],
  selectedChar: CharacterId,
  deaths: number,
  isTitleMode: boolean,
  trail?: TrailPoint[],
  viewCenterX?: number,
  displayStage?: number,
  hidePlayerSprite = false
): void {
  const pal = state.palette;
  const overlayCx = viewCenterX ?? WORLD_W / 2;
  const stageNum = displayStage ?? state.levelId;
  const biome = getBiomeForStage(stageNum);

  // Screen-space seamless biome sky gradient already fills the entire Canvas (zero hard cut!).
  // Celestial sun/moon + rotating glow + rain lightning inside world space.
  drawBiomeCelestial(ctx, biome, state.cameraX, state.time);

  // Parallax clouds tinted by current weather biome
  drawClouds(ctx, state.cameraX, state.time, biome.cloudTint);

  // Parallax hills (3 depth layers tinted to current biome) + Layer 2 landmarks
  drawHillLayer(ctx, state.cameraX * 0.08, 760, 130, 520, biome.hillFar, 0.78);
  drawMidgroundLandmarks25D(ctx, biome, state.cameraX, state.time);
  drawHillLayer(ctx, state.cameraX * 0.18, 835, 110, 410, biome.hillMid, 0.88);
  drawHillLayer(ctx, state.cameraX * 0.32, 910, 88, 320, biome.hillNear, 0.96);

  // Camera shake + flip/mirror transforms (Stage 8!)
  const shakePow = state.shakeTrauma * state.shakeTrauma;
  const sx = (Math.random() * 2 - 1) * shakePow * 26;
  const sy = (Math.random() * 2 - 1) * shakePow * 22;

  ctx.save();
  ctx.translate(WORLD_W / 2 + sx, WORLD_H / 2 + sy);
  const totalRotDeg = state.cameraFlipDeg + (state.meta?.tiltDeg ?? 0);
  if (Math.abs(totalRotDeg) > 0.2) {
    ctx.rotate((totalRotDeg * Math.PI) / 180);
  }
  const zScale = state.meta?.zoomScale ?? 1;
  ctx.scale(state.cameraMirrorX * zScale, zScale);
  if (state.meta?.zoomFollowPlayer && zScale > 1.05) {
    ctx.translate(-(state.player.x + state.player.w / 2), -(state.player.y + state.player.h / 2));
  } else {
    ctx.translate(-WORLD_W / 2 - state.cameraX, -WORLD_H / 2);
  }

  // Subtle decorative sky grid fissures on Stage 13
  if (state.levelId === 13) {
    for (const chunk of state.skyChunks) {
      if (chunk.state === 'idle') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.strokeRect(chunk.x, chunk.baseY, chunk.w, chunk.h);
        ctx.restore();
      }
    }
  }

  // Dragon Boy 2.5D underground strata filling 100% of the lower screen across full 2.5x world
  drawUndergroundStrata25D(
    ctx,
    biome,
    state.platforms,
    state.time,
    stageNum,
    state.worldMinX,
    state.worldMaxX
  );

  // Group 2: Người Khổng Lồ Tấu Hài & Bẫy Mùi Hương (hậu cảnh 2.5D + bóng đen cảnh báo)
  renderGiantBackground(ctx, state);

  // Signs behind player
  for (const sign of state.signs) {
    drawSignBoard(ctx, sign, state.time);
  }

  // Spikes tucked under/on platforms
  for (const sp of state.spikes) {
    drawSpike(ctx, sp);
  }

  // 2.5D Extruded Platforms
  for (const plat of state.platforms) {
    drawPlatform25D(ctx, plat, pal);
  }

  // Surface flora (swaying grass tufts, wildflowers, bushes, stone milestones & snow caps)
  drawSurfaceFlora25D(ctx, biome, state.platforms, state.spikes, state.goal, state.time, stageNum);

  // Ambient 2.5D street lamps / torches casting warm glowing pools on the floor
  if (state.streetLamps && state.streetLamps.length > 0) {
    drawStreetLamps25D(ctx, state.streetLamps, biome.id, state.time);
  }

  // Mid-map Checkpoint Flag (saves progress so deaths respawn at flag!)
  if (state.checkpoint) {
    drawCheckpointFlag25D(ctx, state.checkpoint, state.time);
  }

  // Coins & sparkling 5-Xu Diamonds
  for (const coin of state.coins) {
    if (!coin.collected) {
      drawCoin25D(ctx, coin, state.time);
    }
  }

  // Collectible random Power-Up Crates (Shield / Magnet / Triple Jump)
  if (state.powerUpCrates) {
    for (const crate of state.powerUpCrates) {
      if (!crate.collected) {
        drawPowerUpCrate25D(ctx, crate, state.time);
      }
    }
  }

  // Goal door (with legs on Stage 3, monster jaws on Stage 15, toilet on Stage 17)
  drawGoalDoor(ctx, state.goal, state.time, state.levelId);

  // Decoy door (Stage 23 brick wall / boom door)
  if (state.decoyDoor) {
    drawDecoyDoor(ctx, state.decoyDoor);
  }

  // Comedy hazard props (Levels 16-50)
  for (const prop of state.props) {
    if (
      prop.used &&
      (prop.kind === 'banana' ||
        prop.kind === 'chili' ||
        prop.kind === 'bean' ||
        prop.kind === 'pizza' ||
        prop.kind === 'potion_shrink' ||
        prop.kind === 'bubble' ||
        prop.kind === 'reverse_orb')
    ) {
      continue;
    }
    drawComedyProp(ctx, prop, state.time);
  }

  // Falling sky chunks (Stage 13)
  for (const chunk of state.skyChunks) {
    drawSkyChunk(ctx, chunk, state.time);
  }

  // Falling HUD death counter plaque (Stage 7)
  if (state.fallingHud && state.fallingHud.triggered) {
    drawFallingHudTrap(ctx, state.fallingHud, deaths);
  }

  // Evil clone (Stage 14)
  if (state.evilClone && state.evilClone.active) {
    drawGroundShadow(ctx, state.evilClone.x + state.evilClone.w / 2, 820, state.evilClone.y + state.evilClone.h, 36);
    drawCharacter(ctx, selectedChar, {
      x: state.evilClone.x + state.evilClone.w / 2,
      y: state.evilClone.y + state.evilClone.h,
      size: 78,
      facing: state.evilClone.facing,
      scaleX: 1,
      scaleY: 1,
      walkDist: state.evilClone.walkDist,
      time: state.time,
      airTime: state.evilClone.onGround ? 0 : 0.2,
      expression: 'smug',
      isEvilClone: true,
    });
  }

  // Barking dog (Stage 21)
  if (state.dog && state.dog.active) {
    drawGroundShadow(ctx, state.dog.x + state.dog.w / 2, 820, state.dog.y + state.dog.h, 30);
    drawBarkingDog(ctx, state.dog, state.time);
  }

  // Player contact shadow & character
  if (!state.player.dead) {
    const p = state.player;
    const sizeScale = p.inflateScale * (p.shrunk ? 0.56 : 1);
    const fatStretchX = 1 + p.fatness * 0.42;
    const visualScale = PLAYER_DRAW_SCALE * sizeScale;
    const shadowY = findShadowY(p.x + p.w / 2, p.y + p.h, state.platforms, state.gravityDir);
    if (shadowY !== null && state.gravityDir === 1) {
      drawGroundShadow(ctx, p.x + p.w / 2, shadowY, p.y + p.h, 38 * visualScale * fatStretchX);
    }

    if (p.fartBlast) {
      drawFartCloud(ctx, p.x + 8, p.y + p.h - 14, state.time);
    }

    ctx.save();
    if (p.flushSwirl > 0) {
      const pcx = p.x + p.w / 2;
      const pcy = p.y + p.h / 2;
      ctx.translate(pcx, pcy);
      ctx.rotate(p.flushSwirl);
      ctx.translate(-pcx, -pcy);
    }

    // Vệt sáng chuyển động (Motion Trail zero-GC) khi nhảy/đúp/lái siêu xe
    if (trail && !isTitleMode) {
      for (const t of trail) {
        if (!t.active || t.alpha <= 0.02) continue;
        ctx.save();
        ctx.globalAlpha = t.alpha * 0.42;
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y - 34 * visualScale, 26 * visualScale, 32 * visualScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (!hidePlayerSprite) {
      drawCharacter(ctx, selectedChar, {
        x: p.x + p.w / 2,
        y: p.y + p.h,
        size: 78 * visualScale,
        facing: p.facing,
        scaleX: p.scaleX * fatStretchX,
        scaleY: p.scaleY,
        walkDist: p.walkDist,
        time: state.time,
        airTime: p.airTime,
        expression: p.expression,
        inflatingRatio: p.inflating ? Math.min(1, p.inflateTimer / 0.72) : p.chiliRocket ? 0.85 : 0,
        gravityDir: state.gravityDir,
        carColorPhase: p.carColorPhase ?? 0,
      });
    }
    ctx.restore();

    if (p.chiliRocket) {
      drawEarSteam(ctx, p.x + p.w / 2, p.y + p.h - 54 * PLAYER_DRAW_SCALE, state.time);
    }
    if (p.dizzyTimer > 0) {
      drawDizzyStars(ctx, p.x + p.w / 2, p.y + p.h - 78 * PLAYER_DRAW_SCALE - 14, state.time);
    }
    if (p.inBubble) {
      drawPlayerBubble(ctx, p.x + p.w / 2, p.y + p.h - 39 * PLAYER_DRAW_SCALE, 54 * PLAYER_DRAW_SCALE);
    }
    if (p.sleepTimer > 0) {
      ctx.save();
      ctx.font = '800 32px "Baloo 2", sans-serif';
      ctx.fillStyle = '#FFE169';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.textAlign = 'center';
      const zy = p.y + p.h - 78 * PLAYER_DRAW_SCALE - 24 - ((state.time * 40) % 28);
      ctx.strokeText('Zzz...', p.x + p.w / 2 + 18, zy);
      ctx.fillText('Zzz...', p.x + p.w / 2 + 18, zy);
      ctx.restore();
    }

    // Fever Mode golden fire aura around the player
    if (!isTitleMode && state.feverActive) {
      drawFeverAura(ctx, p.x + p.w / 2, p.y + p.h - 36 * visualScale, 52 * visualScale, state.time);
    }

    // Active Magnet force field rings
    if (!isTitleMode && (state.magnetTimer ?? 0) > 0) {
      drawMagnetRings(ctx, p.x + p.w / 2, p.y + p.h - 38 * visualScale, state.time);
    }

    // Active Triple Jump wing halo behind player
    if (!isTitleMode && state.tripleJumpActive) {
      drawTripleJumpWings(ctx, p.x + p.w / 2, p.y + p.h - 42 * visualScale, visualScale, state.time);
    }

    // Active Trap-Block Shield bubble (or brief invulnerability flicker)
    if (!isTitleMode && (state.shieldActive || (state.shieldInvulnTimer ?? 0) > 0)) {
      drawShieldBubble(
        ctx,
        p.x + p.w / 2,
        p.y + p.h - 39 * visualScale,
        58 * visualScale,
        state.time,
        Boolean(state.shieldActive)
      );
    }

    // Subtle double-jump / triple-jump air wing icon under feet if player is airborne and still has jump
    if (!isTitleMode && !p.onGround && p.jumpsLeft > 0) {
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = state.tripleJumpActive ? '#FDE047' : '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h + 10, 18 * PLAYER_DRAW_SCALE, 5 * PLAYER_DRAW_SCALE, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Custom Kill Effect VFX (rendered even while player is dead!)
  if (state.activeKillVfx && state.activeKillVfx.timer > 0) {
    drawActiveKillVfx(ctx, state.activeKillVfx, state.time);
  }

  // Firework rockets (Stage 10)
  for (const r of state.fireworkRockets) {
    if (!r.active) continue;
    drawFireworkRocket(ctx, r.x, r.y, r.vx, r.vy, r.color);
  }

  // Particles (Zero-GC ring buffer)
  drawParticles(ctx, particles);

  // Extended world visuals for Levels 51-100
  renderExtendedWorldVisuals(ctx, state);

  // Group 2 foreground: cục phân hoạt hình 💩, bãi mìn nâu, sóng xung kích & khói xanh
  renderGiantForeground(ctx, state);

  // Giant hand / boot / cat paw trap
  if (state.skyHand && state.skyHand.active && state.skyHand.phase !== 'idle') {
    drawSkyHandTrap(ctx, state.skyHand);
  }

  // Comedy speech popup (only appears AFTER trap triggers)
  if (state.comicPopup && state.comicPopup.timer > 0) {
    drawComicPopup(ctx, state.comicPopup);
  }

  // Subtle edge arrow indicator on Stage 11 prompting player to turn around
  if (!isTitleMode && state.backWallWarning && state.player.x > 160) {
    const bounce = Math.sin(state.time * 7) * 12;
    ctx.save();
    ctx.translate(150 + bounce, 540);
    ctx.fillStyle = '#FFE169';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-48, 0);
    ctx.lineTo(0, -34);
    ctx.lineTo(0, -14);
    ctx.lineTo(54, -14);
    ctx.lineTo(54, 14);
    ctx.lineTo(0, 14);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 22px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#162231';
    ctx.textAlign = 'center';
    ctx.fillText('← QUAY LẠI?', 6, -48);
    ctx.restore();
  }

  ctx.restore();

  // Screen flash on death/impact (covers extended portrait sky & bottom seamlessly)
  if (state.flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${state.flashAlpha})`;
    ctx.fillRect(-1200, -3400, WORLD_W + 2400, WORLD_H + 6800);
  }

  // Fake Lag spinner drawn on screen during Stage 12 freeze!
  if (state.lagFrozen) {
    ctx.save();
    ctx.fillStyle = 'rgba(22, 34, 49, 0.35)';
    ctx.fillRect(-1200, -2600, WORLD_W + 2400, WORLD_H + 5200);
    ctx.translate(overlayCx, WORLD_H / 2 - 40);
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-210, -78, 420, 156, 26);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(-126, 0);
    ctx.rotate(state.time * 9);
    ctx.strokeStyle = '#FF5C5C';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = INK;
    ctx.font = '800 32px "Baloo 2", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ĐANG TẢI... 99%', -68, -2);
    ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('Mạng hơi lag, bấm nhẹ thôi...', -68, 32);
    ctx.restore();
  }

  // Disco strobe beams overlay
  if (state.discoMode) {
    drawDiscoOverlay(ctx, state.time);
  }

  // Stage 22: Power blackout overlay
  if (state.blackoutActive) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 16, 0.96)';
    ctx.fillRect(-1200, -2600, WORLD_W + 2400, WORLD_H + 5200);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FACC15';
    ctx.font = '800 66px "Baloo 2", sans-serif';
    ctx.fillText(state.blackoutText || 'QUÊN ĐÓNG TIỀN ĐIỆN', overlayCx, WORLD_H / 2 - 20);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 28px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Chờ đóng tiền điện xíu...', overlayCx, WORLD_H / 2 + 54);
    ctx.restore();
  }

  // Stage 25: Fake 1% low battery shutdown overlay
  if (state.lowBatteryActive) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 4, 8, 0.98)';
    ctx.fillRect(-1200, -2600, WORLD_W + 2400, WORLD_H + 5200);
    // Blinking red battery outline
    const blink = Math.sin(state.time * 12) > -0.2;
    const bx = overlayCx - 110;
    const by = WORLD_H / 2 - 90;
    ctx.strokeStyle = blink ? '#EF4444' : '#7F1D1D';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(bx, by, 210, 110, 18);
    ctx.stroke();
    ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D';
    ctx.fillRect(bx + 214, by + 32, 22, 46);
    ctx.fillRect(bx + 18, by + 18, 20, 74);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 48px "Baloo 2", sans-serif';
    ctx.fillText('PIN YẾU 1% — SẮP SẬP NGUỒN', overlayCx, WORLD_H / 2 + 95);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 26px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Đang tắt màn hình...', overlayCx, WORLD_H / 2 + 148);
    ctx.restore();
  }
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
  tint = 'rgba(255, 255, 255, 0.82)'
): void {
  const clouds = [
    { x: 180, y: 150, s: 1.1 },
    { x: 660, y: 230, s: 0.85 },
    { x: 1120, y: 130, s: 1.3 },
    { x: 1620, y: 260, s: 0.95 },
    { x: 2040, y: 175, s: 1.15 },
    // Mây tầng cao giúp mở rộng bầu trời mượt mà phủ kín điện thoại dọc
    { x: 340, y: -260, s: 1.35 },
    { x: 1080, y: -460, s: 1.2 },
    { x: 1680, y: -220, s: 1.05 },
    { x: 520, y: -760, s: 1.25 },
    { x: 1420, y: -880, s: 1.15 },
    { x: 240, y: -1280, s: 1.3 },
    { x: 980, y: -1520, s: 1.15 },
    { x: 1740, y: -1360, s: 1.2 },
    { x: 640, y: -1960, s: 1.35 },
    { x: 1360, y: -2260, s: 1.25 },
    { x: 300, y: -2520, s: 1.1 },
  ];
  ctx.fillStyle = tint;
  clouds.forEach((c, idx) => {
    const x = ((c.x - camX * 0.06 + time * (8 + idx * 1.5)) % 2400 + 2400) % 2400 - 240;
    const y = c.y;
    const s = c.s;
    ctx.beginPath();
    ctx.arc(x, y, 42 * s, 0, Math.PI * 2);
    ctx.arc(x + 38 * s, y - 16 * s, 50 * s, 0, Math.PI * 2);
    ctx.arc(x + 86 * s, y - 2 * s, 44 * s, 0, Math.PI * 2);
    ctx.arc(x + 120 * s, y + 10 * s, 32 * s, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawHillLayer(
  ctx: CanvasRenderingContext2D,
  scrollX: number,
  baseY: number,
  amp: number,
  period: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-400, WORLD_H + 2400);
  for (let x = -400; x <= WORLD_W + 440; x += 40) {
    const wx = x + scrollX;
    const h =
      Math.sin((wx / period) * Math.PI * 2) * amp * 0.65 +
      Math.cos((wx / (period * 0.52)) * Math.PI * 2) * amp * 0.25;
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(WORLD_W + 440, WORLD_H + 2400);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlatform25D(ctx: CanvasRenderingContext2D, p: Platform, pal: WorldState['palette']): void {
  if (p.y > WORLD_H + 340) return;

  const isInvis = p.kind === 'invisible';
  const alpha = isInvis ? p.revealAlpha ?? 0.04 : 1;
  if (alpha <= 0.03) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  const topColor = p.kind === 'collapse' ? '#F59E0B' : p.kind === 'ceiling' ? '#60A5FA' : pal.platTop;
  const frontColor = p.kind === 'collapse' ? '#B45309' : p.kind === 'ceiling' ? '#334155' : pal.platFront;
  const sideColor = p.kind === 'collapse' ? '#78350F' : p.kind === 'ceiling' ? '#1E293B' : pal.platSide;

  if (isInvis) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Right 2.5D extruded side face
  ctx.fillStyle = sideColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x + p.w, p.y);
  ctx.lineTo(p.x + p.w + EXTRUDE_X, p.y - EXTRUDE_Y);
  ctx.lineTo(p.x + p.w + EXTRUDE_X, p.y + p.h - EXTRUDE_Y);
  ctx.lineTo(p.x + p.w, p.y + p.h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top 2.5D extruded deck
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + EXTRUDE_X, p.y - EXTRUDE_Y);
  ctx.lineTo(p.x + p.w + EXTRUDE_X, p.y - EXTRUDE_Y);
  ctx.lineTo(p.x + p.w, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main front face
  ctx.fillStyle = frontColor;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, [0, 0, 10, 10]);
  ctx.fill();
  ctx.stroke();

  // Thick grassy / beveled lip overhang
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.roundRect(p.x - 4, p.y, p.w + 8, Math.min(26, p.h * 0.48), 8);
  ctx.fill();
  ctx.stroke();

  // Rim highlight on top edge
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x + 12, p.y + 6);
  ctx.lineTo(p.x + p.w - 12, p.y + 6);
  ctx.stroke();

  // Subtle decorative brick/crack marks
  if (p.kind === 'collapse') {
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 3.5;
    const cx = p.x + p.w * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - 28, p.y + 12);
    ctx.lineTo(cx - 6, p.y + 34);
    ctx.lineTo(cx - 14, p.y + p.h - 8);
    ctx.moveTo(cx + 26, p.y + 18);
    ctx.lineTo(cx + 8, p.y + 42);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let bx = p.x + 28; bx < p.x + p.w - 40; bx += 96) {
      ctx.beginPath();
      ctx.roundRect(bx, p.y + 42, 52, 18, 5);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawSpike(ctx: CanvasRenderingContext2D, sp: Spike): void {
  if (sp.extend <= 0.03) return;
  const h = sp.h * sp.extend;
  const cx = sp.x + sp.w / 2;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';

  if (sp.dir === 'down') {
    // 2.5D shading: left bright, right darker crimson
    ctx.fillStyle = '#FF5A6E';
    ctx.beginPath();
    ctx.moveTo(sp.x + 3, sp.y);
    ctx.lineTo(cx, sp.y);
    ctx.lineTo(cx, sp.y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C81E45';
    ctx.beginPath();
    ctx.moveTo(cx, sp.y);
    ctx.lineTo(sp.x + sp.w - 3, sp.y);
    ctx.lineTo(cx, sp.y + h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sp.x + 3, sp.y);
    ctx.lineTo(sp.x + sp.w - 3, sp.y);
    ctx.lineTo(cx, sp.y + h);
    ctx.closePath();
    ctx.stroke();
  } else {
    const baseY = sp.y + sp.h;
    const tipY = baseY - h;

    ctx.fillStyle = '#FF5A6E';
    ctx.beginPath();
    ctx.moveTo(sp.x + 3, baseY);
    ctx.lineTo(cx, baseY);
    ctx.lineTo(cx, tipY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C81E45';
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(sp.x + sp.w - 3, baseY);
    ctx.lineTo(cx, tipY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sp.x + 3, baseY);
    ctx.lineTo(sp.x + sp.w - 3, baseY);
    ctx.lineTo(cx, tipY);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoin25D(ctx: CanvasRenderingContext2D, c: Coin, time: number): void {
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2 + Math.sin(time * 5 + c.bobPhase) * 9;

  ctx.save();
  if (c.isDiamond) {
    const dimmed = Boolean(c.diamondAlreadyClaimed);
    const pulse = 0.92 + Math.sin(time * 6 + c.bobPhase) * (dimmed ? 0.05 : 0.14);
    const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, dimmed ? 42 : 70);
    if (dimmed) {
      glow.addColorStop(0, 'rgba(148, 163, 184, 0.35)');
      glow.addColorStop(1, 'rgba(148, 163, 184, 0)');
    } else {
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
      glow.addColorStop(0.5, 'rgba(168, 85, 247, 0.32)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, dimmed ? 42 : 70, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    if (dimmed) ctx.globalAlpha = 0.52;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    // Outer gem facets
    ctx.fillStyle = dimmed ? '#94A3B8' : '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(31, -7);
    ctx.lineTo(0, 36);
    ctx.lineTo(-31, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright top facet
    ctx.fillStyle = dimmed ? '#CBD5E1' : '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(15, -7);
    ctx.lineTo(-15, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right shadow facet
    ctx.fillStyle = dimmed ? '#64748B' : '#0284C7';
    ctx.beginPath();
    ctx.moveTo(15, -7);
    ctx.lineTo(31, -7);
    ctx.lineTo(0, 36);
    ctx.closePath();
    ctx.fill();
    // Left violet facet for 3D depth
    if (!dimmed) {
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(-31, -7);
      ctx.lineTo(-15, -7);
      ctx.lineTo(0, 36);
      ctx.closePath();
      ctx.fill();
    }
    // Sparkling specular dot + orbiting mini stars
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-10, -15, dimmed ? 3 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (!dimmed) {
      for (let s = 0; s < 2; s++) {
        const ang = time * 3.4 + c.bobPhase + s * Math.PI;
        const sx = Math.cos(ang) * 34;
        const sy = Math.sin(ang) * 26;
        ctx.fillStyle = s === 0 ? '#FEF08A' : '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(sx + 2.2, sy - 2.2);
        ctx.lineTo(sx + 6, sy);
        ctx.lineTo(sx + 2.2, sy + 2.2);
        ctx.lineTo(sx, sy + 6);
        ctx.lineTo(sx - 2.2, sy + 2.2);
        ctx.lineTo(sx - 6, sy);
        ctx.lineTo(sx - 2.2, sy - 2.2);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  const rx = (c.w / 2) * (0.76 + Math.abs(Math.cos(time * 3 + c.bobPhase)) * 0.24);
  const ry = c.h / 2;

  // Glow
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 52);
  glow.addColorStop(0, 'rgba(255, 220, 70, 0.55)');
  glow.addColorStop(1, 'rgba(255, 220, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();

  // Extruded coin side
  ctx.fillStyle = '#D97706';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front face
  ctx.fillStyle = '#FFD43B';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner embossed star / dollar hint
  ctx.fillStyle = '#F59E0B';
  ctx.font = '800 32px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', cx, cy + 2);
  ctx.restore();
}

function drawSignBoard(ctx: CanvasRenderingContext2D, sign: SignBoard, time: number): void {
  ctx.save();
  ctx.translate(sign.x, sign.y);

  // Wooden post
  ctx.fillStyle = '#7C5332';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.fillRect(-10, -110, 20, 110);
  ctx.strokeRect(-10, -110, 20, 110);

  // Slight cheeky wobble
  ctx.translate(0, -115);
  ctx.rotate(Math.sin(time * 2.5) * 0.03);

  // Board plaque
  ctx.fillStyle = sign.color ?? '#FFE169';
  ctx.beginPath();
  ctx.roundRect(-115, -62, 230, 88, 16);
  ctx.fill();
  ctx.stroke();

  // Text
  ctx.fillStyle = INK;
  ctx.font = '800 26px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sign.text, 0, -24);
  if (sign.subText) {
    ctx.font = '700 18px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(sign.subText, 0, 6);
  }

  // Big bold arrow
  if (sign.arrowDir) {
    ctx.save();
    const bob = Math.sin(time * 7) * 6;
    ctx.fillStyle = '#FF3B5C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    if (sign.arrowDir === 'down') {
      ctx.translate(0, 42 + bob);
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(22, -6);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (sign.arrowDir === 'up') {
      ctx.translate(0, -82 - bob);
      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.lineTo(22, 6);
      ctx.lineTo(0, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (sign.arrowDir === 'right') {
      ctx.translate(132 + bob, -18);
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.lineTo(-10, 18);
      ctx.lineTo(22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.translate(-132 - bob, -18);
      ctx.beginPath();
      ctx.moveTo(10, -18);
      ctx.lineTo(10, 18);
      ctx.lineTo(-22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawGoalDoor(ctx: CanvasRenderingContext2D, g: GoalDoor, time: number, _levelId: number): void {
  ctx.save();

  // Stage 17: Giant flushing porcelain toilet!
  if (g.isToilet) {
    const cx = g.x + g.w / 2;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    // Tank (safe cistern lid to jump on!)
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(g.x + 12, g.y, g.w - 24, 68, 12);
    ctx.fill();
    ctx.stroke();
    // Chrome flush handle
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(g.x + 22, g.y + 20, 22, 10);
    ctx.strokeRect(g.x + 22, g.y + 20, 22, 10);
    // Bowl pedestal
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(g.x + 30, g.y + 92, g.w - 60, 62, 10);
    ctx.fill();
    ctx.stroke();
    // Bowl rim
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, g.y + 94, g.w * 0.48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Swirling blue toilet water
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(cx, g.y + 94, g.w * 0.34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    const sw = time * 6;
    ctx.beginPath();
    ctx.arc(cx, g.y + 94, 14, sw, sw + Math.PI * 1.1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Running cartoon legs for Stage 3!
  if (g.runsAway) {
    const legSwing = g.running ? Math.sin(g.legPhase ?? 0) * 18 : 0;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(g.x + 34, g.y + g.h - 6);
    ctx.lineTo(g.x + 28 + legSwing, g.y + g.h + 16);
    ctx.moveTo(g.x + g.w - 34, g.y + g.h - 6);
    ctx.lineTo(g.x + g.w - 28 - legSwing, g.y + g.h + 16);
    ctx.stroke();
  }

  // Secret rainbow halo for Stage 11
  if (g.isSecretBack) {
    const glow = ctx.createRadialGradient(g.x + g.w / 2, g.y + g.h / 2, 10, g.x + g.w / 2, g.y + g.h / 2, 130);
    glow.addColorStop(0, 'rgba(74, 222, 128, 0.72)');
    glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(g.x + g.w / 2, g.y + g.h / 2, 130, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2.5D Extruded Door Frame
  ctx.fillStyle = '#0F766E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(g.x + g.w, g.y);
  ctx.lineTo(g.x + g.w + 16, g.y - 12);
  ctx.lineTo(g.x + g.w + 16, g.y + g.h - 12);
  ctx.lineTo(g.x + g.w, g.y + g.h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14B8A6';
  ctx.beginPath();
  ctx.moveTo(g.x, g.y);
  ctx.lineTo(g.x + 16, g.y - 12);
  ctx.lineTo(g.x + g.w + 16, g.y - 12);
  ctx.lineTo(g.x + g.w, g.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Door body
  const openAmt = g.monsterOpen ?? 0;
  ctx.fillStyle = g.isMonster && openAmt > 0.2 ? '#991B1B' : '#0D9488';
  ctx.beginPath();
  ctx.roundRect(g.x, g.y, g.w, g.h, [28, 28, 4, 4]);
  ctx.fill();
  ctx.stroke();

  // Inner arch
  ctx.fillStyle = g.isMonster && openAmt > 0.2 ? '#450A0A' : '#1E293B';
  ctx.beginPath();
  ctx.roundRect(g.x + 14, g.y + 18, g.w - 28, g.h - 18, [20, 20, 0, 0]);
  ctx.fill();
  ctx.stroke();

  if (g.isMonster) {
    // Angry eyes on monster door
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(g.x + g.w * 0.34, g.y + 52, 13, 0, Math.PI * 2);
    ctx.arc(g.x + g.w * 0.66, g.y + 52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(g.x + g.w * 0.34 - 3, g.y + 52, 5, 0, Math.PI * 2);
    ctx.arc(g.x + g.w * 0.66 - 3, g.y + 52, 5, 0, Math.PI * 2);
    ctx.fill();

    // Jagged chomping teeth when monster opens!
    if (openAmt > 0.05) {
      ctx.fillStyle = '#FFFFFF';
      const teethCount = 5;
      const tw = (g.w - 32) / teethCount;
      for (let i = 0; i < teethCount; i++) {
        const tx = g.x + 16 + i * tw;
        // Upper teeth
        ctx.beginPath();
        ctx.moveTo(tx, g.y + 82);
        ctx.lineTo(tx + tw / 2, g.y + 82 + 34 * openAmt);
        ctx.lineTo(tx + tw, g.y + 82);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lower teeth
        ctx.beginPath();
        ctx.moveTo(tx, g.y + g.h);
        ctx.lineTo(tx + tw / 2, g.y + g.h - 32 * openAmt);
        ctx.lineTo(tx + tw, g.y + g.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Golden Crown landing target above monster door head!
    const bob = Math.sin(time * 6) * 5;
    ctx.fillStyle = '#FFD43B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(g.x + 36, g.y - 12 + bob);
    ctx.lineTo(g.x + 42, g.y - 44 + bob);
    ctx.lineTo(g.x + 62, g.y - 26 + bob);
    ctx.lineTo(g.x + g.w / 2, g.y - 52 + bob);
    ctx.lineTo(g.x + g.w - 62, g.y - 26 + bob);
    ctx.lineTo(g.x + g.w - 42, g.y - 44 + bob);
    ctx.lineTo(g.x + g.w - 36, g.y - 12 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Shiny golden doorknob (clean 2.5D door with no "ĐÍCH" text above it)
    ctx.fillStyle = '#FFD43B';
    ctx.beginPath();
    ctx.arc(g.x + g.w - 28, g.y + g.h * 0.56, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Sweat drop when door runs away
  if (g.runsAway && g.running) {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(g.x + g.w + 26, g.y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSkyChunk(ctx: CanvasRenderingContext2D, chunk: SkyChunk, time: number): void {
  const jitter = chunk.state === 'warning' ? Math.sin(time * 80) * 6 : 0;
  ctx.save();
  ctx.translate(chunk.x + jitter, chunk.y);

  // 2.5D side
  ctx.fillStyle = '#1D4ED8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(chunk.w, 0);
  ctx.lineTo(chunk.w + 16, -12);
  ctx.lineTo(chunk.w + 16, chunk.h - 12);
  ctx.lineTo(chunk.w, chunk.h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front face
  ctx.fillStyle = chunk.color;
  ctx.beginPath();
  ctx.roundRect(0, 0, chunk.w, chunk.h, 8);
  ctx.fill();
  ctx.stroke();

  // Warning face!
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(chunk.state === 'idle' ? '☁' : '!', chunk.w / 2, chunk.h / 2 + 10);

  ctx.restore();
}

function drawFallingHudTrap(ctx: CanvasRenderingContext2D, trap: FallingHudTrap, deaths: number): void {
  ctx.save();
  ctx.translate(trap.x + trap.w / 2, trap.y + trap.h / 2);
  ctx.rotate(trap.rot);

  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-trap.w / 2, -trap.h / 2, trap.w, trap.h, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF3B5C';
  ctx.font = '800 22px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SỐ LẦN CHẾT', 0, -14);

  ctx.fillStyle = INK;
  ctx.font = '800 44px "Baloo 2", sans-serif';
  ctx.fillText(`${deaths}`, 0, 32);

  ctx.restore();
}

function drawFireworkRocket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(vy, vx) + Math.PI / 2);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(12, 6);
  ctx.lineTo(8, 20);
  ctx.lineTo(-8, 20);
  ctx.lineTo(-12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flame
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-7, 20);
  ctx.lineTo(0, 38);
  ctx.lineTo(7, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGroundShadow(ctx: CanvasRenderingContext2D, cx: number, groundY: number, feetY: number, baseR: number): void {
  const heightAbove = Math.max(0, groundY - feetY);
  const scale = Math.max(0.28, 1 - heightAbove / 420);
  ctx.save();
  ctx.fillStyle = `rgba(22, 34, 49, ${0.26 * scale})`;
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, baseR * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function findShadowY(x: number, feetY: number, platforms: Platform[], gravityDir: 1 | -1): number | null {
  if (gravityDir === -1) return null;
  let closest: number | null = null;
  for (const p of platforms) {
    if (p.collapsed) continue;
    if (p.kind === 'invisible' && (p.revealAlpha ?? 0) < 0.25) continue;
    if (x >= p.x && x <= p.x + p.w && p.y >= feetY - 12) {
      if (closest === null || p.y < closest) closest = p.y;
    }
  }
  return closest;
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const pt of particles) {
    if (!pt.active) continue;
    const t = pt.life / pt.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, t * 1.4));
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);

    if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4 * t;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * (1.8 - t), pt.size * 0.45 * (1.8 - t), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'circle') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * t, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'tri') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      const r = pt.size;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, r * 0.8);
      ctx.lineTo(-r * 0.9, r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.72);
      ctx.strokeRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.72);
    }

    ctx.restore();
  }
}

// ===========================================================================
// 2.5D Comedy Prop & Reaction Renderers (Levels 16-50)
// ===========================================================================

function drawComedyProp(ctx: CanvasRenderingContext2D, prop: WorldHazardProp, time: number): void {
  const cx = prop.x + prop.w / 2;
  const cy = prop.y + prop.h / 2;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (prop.kind) {
    case 'puddle': {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, prop.w / 2, prop.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(cx - prop.w * 0.16, cy + 1, prop.w * 0.18, 4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'banana': {
      ctx.translate(cx, cy + 6);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-22, 14);
      ctx.quadraticCurveTo(-24, -14, 0, -18);
      ctx.quadraticCurveTo(22, -12, 26, 14);
      ctx.quadraticCurveTo(8, 2, 0, 12);
      ctx.quadraticCurveTo(-8, 2, -22, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-4, -22, 8, 8);
      break;
    }
    case 'chili': {
      const bob = Math.sin(time * 6) * 6;
      ctx.translate(cx, cy + bob);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.bezierCurveTo(20, -16, 28, 12, 8, 26);
      ctx.bezierCurveTo(-10, 16, -22, 2, -8, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.lineTo(-14, -24);
      ctx.lineTo(2, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bean': {
      const bob = Math.sin(time * 5) * 6;
      ctx.translate(cx, cy + bob);
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 16, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#BBF7D0';
      ctx.beginPath();
      ctx.ellipse(-6, -5, 7, 3, -0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pizza': {
      const bob = Math.sin(time * 5) * 6;
      ctx.translate(cx, cy + bob);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-28, -18);
      ctx.lineTo(28, -18);
      ctx.lineTo(0, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-22, -10);
      ctx.lineTo(22, -10);
      ctx.lineTo(0, 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(-6, -2, 6, 0, Math.PI * 2);
      ctx.arc(7, 2, 5, 0, Math.PI * 2);
      ctx.arc(0, 12, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pillow': {
      ctx.fillStyle = '#C084FC';
      ctx.beginPath();
      ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 22px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', cx, cy + 7);
      break;
    }
    case 'potion_shrink': {
      const bob = Math.sin(time * 5) * 5;
      ctx.translate(cx, cy + bob);
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.arc(0, 8, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-8, -22, 16, 16);
      ctx.strokeRect(-8, -22, 16, 16);
      break;
    }
    case 'bubble': {
      const bob = Math.sin(time * 4) * 10;
      drawPlayerBubble(ctx, cx, cy + bob, prop.w / 2);
      break;
    }
    case 'spring': {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(prop.x + 14, prop.y + 18, prop.w - 28, prop.h - 18);
      ctx.strokeRect(prop.x + 14, prop.y + 18, prop.w - 28, prop.h - 18);
      ctx.fillStyle = '#FF4D5A';
      ctx.beginPath();
      ctx.roundRect(prop.x, prop.y, prop.w, 22, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'magnet': {
      ctx.lineWidth = 18;
      ctx.strokeStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx, cy, 28, Math.PI, 0, false);
      ctx.lineTo(cx + 28, cy + 28);
      ctx.moveTo(cx - 28, cy);
      ctx.lineTo(cx - 28, cy + 28);
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(cx - 38, cy + 16, 20, 18);
      ctx.strokeRect(cx - 38, cy + 16, 20, 18);
      ctx.fillRect(cx + 18, cy + 16, 20, 18);
      ctx.strokeRect(cx + 18, cy + 16, 20, 18);
      break;
    }
    case 'fan': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 10, prop.y + 80, 20, 90);
      ctx.strokeRect(cx - 10, prop.y + 80, 20, 90);
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(cx, prop.y + 54, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(cx, prop.y + 54);
      ctx.rotate(prop.active ? time * 18 : 0);
      ctx.fillStyle = '#38BDF8';
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -22, 10, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      if (prop.active) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          const wy = prop.y + 18 + i * 32;
          const ox = ((time * 900 + i * 190) % 720);
          ctx.beginPath();
          ctx.moveTo(prop.x - ox, wy);
          ctx.lineTo(prop.x - ox - 70, wy);
          ctx.stroke();
        }
      }
      break;
    }
    case 'toll': {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 18px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(prop.label || '500K', cx, cy + 4);
      break;
    }
    case 'glass_wall': {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 3;
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(prop.x + 6, prop.y + 22);
      ctx.lineTo(prop.x + prop.w - 6, prop.y + 8);
      ctx.moveTo(prop.x + 6, prop.y + 92);
      ctx.lineTo(prop.x + prop.w - 6, prop.y + 70);
      ctx.stroke();
      break;
    }
    case 'gift_anvil': {
      if (!prop.active) {
        // Cute gift box disguise
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFE169';
        ctx.fillRect(cx - 10, prop.y, 20, prop.h);
        ctx.fillRect(prop.x, cy - 10, prop.w, 20);
      } else {
        // Heavy 100T black anvil!
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 22px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('100T', cx, cy + 8);
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawDecoyDoor(
  ctx: CanvasRenderingContext2D,
  d: { x: number; y: number; w: number; h: number; revealed: boolean; kind: 'brick' | 'boom' }
): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;

  // Frame
  ctx.fillStyle = '#0D9488';
  ctx.beginPath();
  ctx.roundRect(d.x, d.y, d.w, d.h, [28, 28, 4, 4]);
  ctx.fill();
  ctx.stroke();

  if (d.revealed && d.kind === 'brick') {
    // Solid brick wall inside!
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.roundRect(d.x + 12, d.y + 16, d.w - 24, d.h - 16, [18, 18, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 2.5;
    for (let ry = d.y + 40; ry < d.y + d.h; ry += 26) {
      ctx.beginPath();
      ctx.moveTo(d.x + 14, ry);
      ctx.lineTo(d.x + d.w - 14, ry);
      ctx.stroke();
    }
  } else if (d.revealed && d.kind === 'boom') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(d.x + 12, d.y + 16, d.w - 24, d.h - 16, [18, 18, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE169';
    ctx.font = '800 32px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BÙM!', d.x + d.w / 2, d.y + d.h / 2 + 12);
  } else {
    // Identical decoy door!
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(d.x + 14, d.y + 18, d.w - 28, d.h - 18, [20, 20, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD43B';
    ctx.beginPath();
    ctx.arc(d.x + d.w - 28, d.y + d.h * 0.56, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSkyHandTrap(ctx: CanvasRenderingContext2D, h: SkyHandTrap): void {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;

  if (h.kind === 'boot') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-70, -140, 110, 130, 18);
    ctx.roundRect(-70, -52, 165, 62, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-70, -8, 165, 22);
    ctx.strokeRect(-70, -8, 165, 22);
  } else if (h.kind === 'cat_paw') {
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.roundRect(0, -34, 240, 78, 38);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(36, 4, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Giant cartoon hand from sky!
    ctx.fillStyle = '#FFCC99';
    ctx.beginPath();
    ctx.roundRect(-62, -160, 124, 155, 26);
    ctx.fill();
    ctx.stroke();
    // Pointing flick finger
    ctx.beginPath();
    ctx.roundRect(-18, -12, 36, 62, 16);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBarkingDog(ctx: CanvasRenderingContext2D, d: BarkingDog, time: number): void {
  const bob = Math.abs(Math.sin(d.walkDist * 0.14)) * 6;
  ctx.save();
  ctx.translate(d.x + d.w / 2, d.y + d.h - bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;

  // Body
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(0, -24, 32, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Head
  ctx.beginPath();
  ctx.arc(-26, -38, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Floppy ear
  ctx.fillStyle = '#92400E';
  ctx.beginPath();
  ctx.ellipse(-16, -42, 7, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Angry eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-32, -41, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-34, -41, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Open barking mouth
  const barkOpen = Math.abs(Math.sin(time * 20)) * 7;
  ctx.fillStyle = '#991B1B';
  ctx.beginPath();
  ctx.ellipse(-43, -32, 8, 4 + barkOpen, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawEarSteam(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 3; i++) {
    const off = ((time * 90 + i * 24) % 54);
    ctx.beginPath();
    ctx.arc(cx - 38 - off, cy - off * 0.35, 10 + i * 3, 0, Math.PI * 2);
    ctx.arc(cx + 38 + off, cy - off * 0.35, 10 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFartCloud(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(74, 222, 128, 0.78)';
  for (let i = 0; i < 4; i++) {
    const drift = ((time * 180 + i * 30) % 70);
    ctx.beginPath();
    ctx.arc(x - drift, y + Math.sin(time * 12 + i) * 10, 14 + (i % 2) * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDizzyStars(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
  ctx.save();
  ctx.fillStyle = '#FFD43B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = time * 6 + (i * Math.PI * 2) / 3;
    const sx = cx + Math.cos(a) * 32;
    const sy = cy + Math.sin(a) * 9;
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerBubble(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.38)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.35, cy - r * 0.35, r * 0.24, r * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawComicPopup(
  ctx: CanvasRenderingContext2D,
  pop: { text: string; x: number; y: number; timer: number; color: string }
): void {
  ctx.save();
  ctx.translate(pop.x, pop.y);
  ctx.font = '800 28px "Baloo 2", sans-serif';
  const tw = ctx.measureText(pop.text).width + 38;
  ctx.fillStyle = pop.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -30, tw, 52, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pop.text, 0, -2);
  ctx.restore();
}

function drawDiscoOverlay(ctx: CanvasRenderingContext2D, time: number): void {
  const colors = ['rgba(255,77,90,0.16)', 'rgba(56,189,248,0.16)', 'rgba(250,204,21,0.16)', 'rgba(168,85,247,0.16)'];
  ctx.save();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[(i + Math.floor(time * 5)) % colors.length];
    ctx.beginPath();
    ctx.moveTo(320 + i * 420, 0);
    ctx.lineTo(140 + i * 420 + Math.sin(time * 3 + i) * 140, WORLD_H);
    ctx.lineTo(480 + i * 420 + Math.sin(time * 3 + i) * 140, WORLD_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStreetLamps25D(
  ctx: CanvasRenderingContext2D,
  lamps: StreetLamp[],
  biomeId: string,
  time: number
): void {
  const isWarmNight = biomeId === 'night' || biomeId === 'rain' || biomeId === 'volcano';
  ctx.save();
  for (let i = 0; i < lamps.length; i++) {
    const lamp = lamps[i];
    const lampH = lamp.height ?? 140;
    const flicker = 0.88 + Math.sin(time * 9 + i * 2.3) * 0.12;
    const headY = lamp.y - lampH;

    // Warm light pool cast onto the ground surface
    const poolGrad = ctx.createRadialGradient(lamp.x, lamp.y + 4, 8, lamp.x, lamp.y + 4, 155 * flicker);
    poolGrad.addColorStop(
      0,
      lamp.kind === 'torch'
        ? `rgba(251, 146, 60, ${isWarmNight ? 0.42 : 0.18})`
        : `rgba(254, 240, 138, ${isWarmNight ? 0.36 : 0.15})`
    );
    poolGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(lamp.x, lamp.y + 4, 155 * flicker, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lamp post / torch pole
    ctx.fillStyle = lamp.kind === 'torch' ? '#78350F' : '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(lamp.x - 6, headY, 12, lampH);
    ctx.strokeRect(lamp.x - 6, headY, 12, lampH);

    // Base stone pedestal
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(lamp.x - 16, lamp.y - 16, 32, 16, 5);
    ctx.fill();
    ctx.stroke();

    // Glowing lantern head or flame
    const halo = ctx.createRadialGradient(lamp.x, headY - 6, 4, lamp.x, headY - 6, 86 * flicker);
    halo.addColorStop(
      0,
      lamp.kind === 'torch'
        ? `rgba(253, 186, 116, ${isWarmNight ? 0.72 : 0.34})`
        : `rgba(254, 249, 195, ${isWarmNight ? 0.68 : 0.3})`
    );
    halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lamp.x, headY - 6, 86 * flicker, 0, Math.PI * 2);
    ctx.fill();

    if (lamp.kind === 'torch') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(lamp.x - 14, headY + 4);
      ctx.quadraticCurveTo(lamp.x - 4, headY - 38 * flicker, lamp.x, headY - 46 * flicker);
      ctx.quadraticCurveTo(lamp.x + 16, headY - 22, lamp.x + 14, headY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(lamp.x, headY - 10, 7 * flicker, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(lamp.x - 18, headY - 30, 36, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.roundRect(lamp.x - 11, headY - 23, 22, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(lamp.x - 24, headY - 28);
      ctx.lineTo(lamp.x, headY - 44);
      ctx.lineTo(lamp.x + 24, headY - 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCheckpointFlag25D(ctx: CanvasRenderingContext2D, cp: CheckpointFlag, time: number): void {
  const baseX = cp.x;
  const baseY = cp.y;
  const poleH = 154;
  const wave = Math.sin(time * (cp.activated ? 8 : 4)) * 8;

  ctx.save();
  if (cp.activated) {
    const glow = ctx.createRadialGradient(baseX, baseY - 82, 12, baseX, baseY - 82, 125);
    glow.addColorStop(0, 'rgba(74, 222, 128, 0.52)');
    glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 82, 125, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flagpole
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fillStyle = cp.activated ? '#FACC15' : '#CBD5E1';
  ctx.fillRect(baseX - 6, baseY - poleH, 12, poleH);
  ctx.strokeRect(baseX - 6, baseY - poleH, 12, poleH);

  // Pedestal base
  ctx.fillStyle = cp.activated ? '#10B981' : '#64748B';
  ctx.beginPath();
  ctx.roundRect(baseX - 24, baseY - 18, 48, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Waving triangular banner
  ctx.fillStyle = cp.activated ? '#22C55E' : '#F43F5E';
  ctx.beginPath();
  ctx.moveTo(baseX + 6, baseY - poleH + 6);
  ctx.quadraticCurveTo(baseX + 54, baseY - poleH + 22 + wave, baseX + 94, baseY - poleH + 34 - wave * 0.5);
  ctx.quadraticCurveTo(baseX + 52, baseY - poleH + 54 + wave * 0.6, baseX + 6, baseY - poleH + 66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Finial sphere
  ctx.fillStyle = cp.activated ? '#FDE047' : '#FFFFFF';
  ctx.beginPath();
  ctx.arc(baseX, baseY - poleH - 6, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny label plaque
  ctx.fillStyle = cp.activated ? '#DCFCE7' : '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(baseX - 58, baseY - poleH - 48, 116, 30, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = cp.activated ? '#15803D' : '#BE123C';
  ctx.font = '800 16px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cp.activated ? 'ĐÃ LƯU ✓' : 'LƯU ĐIỂM', baseX, baseY - poleH - 33);

  ctx.restore();
}

function drawShieldBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number,
  solid: boolean
): void {
  ctx.save();
  const pulse = 1 + Math.sin(time * 8) * 0.04;
  ctx.globalAlpha = solid ? 1 : 0.35 + Math.abs(Math.sin(time * 24)) * 0.4;
  ctx.fillStyle = solid ? 'rgba(56, 189, 248, 0.24)' : 'rgba(253, 224, 71, 0.28)';
  ctx.strokeStyle = solid ? '#38BDF8' : '#FDE047';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Specular arc
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse - 8, -Math.PI * 0.78, -Math.PI * 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawMagnetRings(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const phase = ((time * 1.8 + i * 0.5) % 1);
    const rr = 140 - phase * 95;
    ctx.strokeStyle = i === 0 ? `rgba(239, 68, 68, ${phase * 0.55})` : `rgba(56, 189, 248, ${phase * 0.5})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTripleJumpWings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  time: number
): void {
  const flap = Math.sin(time * 10) * 0.24;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.rotate(-0.25 + flap);
    ctx.beginPath();
    ctx.moveTo(26, 4);
    ctx.quadraticCurveTo(64, -22, 68, 8);
    ctx.quadraticCurveTo(50, 26, 26, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawFeverAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  time: number
): void {
  ctx.save();
  const aura = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * 1.48);
  aura.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  aura.addColorStop(0.5, 'rgba(249, 115, 22, 0.34)');
  aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = time * 5.2 + (i * Math.PI * 2) / 6;
    const fx = cx + Math.cos(a) * r * 0.96;
    const fy = cy + Math.sin(a) * r * 0.72 - Math.abs(Math.sin(time * 9 + i)) * 12;
    ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FB923C';
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawActiveKillVfx(ctx: CanvasRenderingContext2D, vfx: ActiveKillEffectVfx, time: number): void {
  const progress = Math.max(0, Math.min(1, 1 - vfx.timer / vfx.maxTimer));
  ctx.save();
  ctx.translate(vfx.x, vfx.y);

  if (vfx.kind === 'roast_chicken') {
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + 0.3;
      const dist = progress * (135 + (i % 3) * 35);
      const px = Math.cos(ang) * dist;
      const py = Math.sin(ang) * dist - progress * 80 + progress * progress * 190;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(progress * 8 + i);
      ctx.globalAlpha = 1 - progress * 0.7;
      ctx.font = '800 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍗', 0, 0);
      ctx.restore();
    }
  } else if (vfx.kind === 'troll_fireworks') {
    const colors = ['#FF3B5C', '#FFE169', '#38BDF8', '#4ADE80', '#A855F7', '#FB923C'];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = progress * (90 + (i % 2) * 115);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist - progress * 55, 11 * (1 - progress * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.8);
    ctx.font = '800 34px "Baloo 2", sans-serif';
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.strokeText('CHÚC MỪNG BAY MÀU!', 0, -56 - progress * 50);
    ctx.fillText('CHÚC MỪNG BAY MÀU!', 0, -56 - progress * 50);
  } else if (vfx.kind === 'vip_tombstone') {
    const dropY = Math.min(0, -140 + progress * 460);
    ctx.translate(0, dropY);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-48, -96, 96, 108, [46, 46, 8, 8]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.font = '800 26px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('R.I.P', 0, -52);
    ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText('VIP PRO', 0, -24);
  } else if (vfx.kind === 'soul_ghost') {
    const floatY = -progress * 170;
    const sway = Math.sin(time * 9) * 18;
    ctx.translate(sway, floatY);
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.85);
    ctx.font = '800 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👻', 0, 0);
    ctx.font = '800 24px "Baloo 2", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeText('Hẹn kiếp sau!', 0, -54);
    ctx.fillText('Hẹn kiếp sau!', 0, -54);
  }
  ctx.restore();
}

function drawPowerUpCrate25D(
  ctx: CanvasRenderingContext2D,
  crate: PowerUpCrate,
  time: number
): void {
  const bob = Math.sin(time * 4.2 + crate.bobPhase) * 8;
  const cx = crate.x + crate.w / 2;
  const cy = crate.y + crate.h / 2 + bob;
  const accent =
    crate.kind === 'shield' ? '#38BDF8' : crate.kind === 'magnet' ? '#FB7185' : '#FACC15';
  const emoji = crate.kind === 'shield' ? '🛡️' : crate.kind === 'magnet' ? '🧲' : '🪶';

  ctx.save();
  // Soft pulsing glow halo
  const pulse = 0.85 + Math.sin(time * 6 + crate.bobPhase) * 0.15;
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 46 * pulse);
  glow.addColorStop(0, `${accent}AA`);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 46 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 2.5D floating gift crate body
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 3 + crate.bobPhase) * 0.08);
  const hw = crate.w / 2;
  const hh = crate.h / 2;

  // Extruded bottom face
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-hw + 3, -hh + 6, crate.w, crate.h, 12);
  ctx.fill();

  // Front face
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-hw, -hh, crate.w, crate.h, 12);
  ctx.fill();
  ctx.stroke();

  // Inner ink border
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-hw + 3, -hh + 3, crate.w - 6, crate.h - 6, 9);
  ctx.stroke();

  // Power-up emoji icon
  ctx.font = '800 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 0, 2);
  ctx.restore();
}


