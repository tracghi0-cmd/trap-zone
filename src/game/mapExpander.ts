import { getBiomeForStage } from './biomes';
import { isMilestoneStageNumber } from './shopCatalog';
import type { Coin, Platform, PowerUpCrate, StreetLamp, WorldState } from './types';

function seeded01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Expands every stage to 2.5x original width (4800px total world span: -2400..2400)
 * WITHOUT altering a single original trap coordinate, spike hitbox, or jump force!
 *
 * Strategy:
 * - Normal stages (goal.x >= 0): Keep the original trap arena intact at x ∈ [40, 1900],
 *   attach a scenic 2.5D intro runway on x ∈ [-2400, 40] with 3 gentle intermediate platforms,
 *   glowing street lamps/torches, parabolic coin arcs, and a Checkpoint Flag right near the arena.
 * - Secret back-door stage (actualLevelId === 11, goal.x < 0): Extend gently to the right side
 *   with bonus coins & checkpoint while keeping the rear secret door 100% solvable.
 * - Every stage places 2–7 collectible sparkling Diamonds ONLY at risky high-jump or near-trap
 *   positions (`id = sd_<stage>_<idx>`, once-only per player save!).
 * - Fixed Gold Milestone Stages (10, 20, 50, 80, 100, 150) activate the celebratory banner
 *   and award +10 Kim Cương once on first clear.
 */
export function expandWorldMap25x(
  state: WorldState,
  displayStage: number,
  checkpointAlreadyReached: boolean,
  isTitleMode = false,
  claimedDiamondIndices: ReadonlySet<number> = new Set()
): void {
  const isMilestone = isMilestoneStageNumber(displayStage);
  state.isMilestoneStage = isMilestone;
  state.milestoneBannerTimer = isMilestone && !isTitleMode ? 4.2 : 0;

  // Keep title screen framed tightly on the classic showcase arena
  if (isTitleMode) {
    state.worldMinX = 0;
    state.worldMaxX = 1920;
    state.cameraX = 0;
    state.streetLamps = [
      { x: 310, y: 820, kind: 'lamp' },
      { x: 860, y: 820, kind: 'lamp' },
      { x: 1460, y: 820, kind: 'lamp' },
    ];
    state.powerUpCrates = [];
    return;
  }

  const isSecretBackStage = state.levelId === 11 || state.goal.isSecretBack || state.goal.x < 0;
  const biome = getBiomeForStage(displayStage);
  const lampKind: 'lamp' | 'torch' =
    biome.id === 'volcano' || biome.id === 'sunset' ? 'torch' : 'lamp';

  // Ensure world spans exactly 2.5x original width (4800px)
  state.worldMinX = -2400;
  state.worldMaxX = 2400;

  const extraCoins: Coin[] = [];
  const lamps: StreetLamp[] = [];
  const seed = displayStage * 31.7 + state.levelId * 7.3;

  const pushCoin = (id: string, x: number, y: number, value = 1) => {
    extraCoins.push({
      id,
      x,
      y,
      w: 32,
      h: 32,
      collected: false,
      isDiamond: false,
      value,
      bobPhase: seeded01(seed + extraCoins.length * 1.9) * Math.PI * 2,
    });
  };

  let joinY = 820;

  if (!isSecretBackStage) {
    // 1. Find the original leftmost floor top Y to join seamlessly
    const floorCandidates = state.platforms.filter(
      (p) => !p.collapsed && p.kind !== 'invisible' && p.kind !== 'ceiling' && p.y >= 720 && p.y <= 920
    );
    const leftMostFloor = floorCandidates.sort((a, b) => a.x - b.x)[0];
    joinY = leftMostFloor ? leftMostFloor.y : 820;
    const joinX = leftMostFloor ? Math.max(40, leftMostFloor.x) : 40;

    // Seamless wide 2.5D intro runway connecting [-2400 .. joinX]
    const introRunway: Platform = {
      id: 'ext_intro_floor',
      x: -2400,
      y: joinY,
      w: joinX - -2400 + 24,
      h: 260,
      baseX: -2400,
      baseY: joinY,
      kind: 'solid',
      collapsing: false,
      collapsed: false,
      vy: 0,
      revealAlpha: 1,
    };
    state.platforms.unshift(introRunway);

    // 3 scenic gentle floating step platforms along the intro runway for joyful jumping & coin arcs
    const steps: Array<{ x: number; y: number; w: number }> = [
      { x: -1780, y: joinY - 140, w: 260 },
      { x: -1240, y: joinY - 190, w: 280 },
      { x: -640, y: joinY - 135, w: 250 },
    ];
    steps.forEach((st, idx) => {
      state.platforms.push({
        id: `ext_step_${idx}`,
        x: st.x,
        y: st.y,
        w: st.w,
        h: 44,
        baseX: st.x,
        baseY: st.y,
        kind: 'solid',
        collapsing: false,
        collapsed: false,
        vy: 0,
        revealAlpha: 1,
      });
      // Parabolic arc of sparkling gold coins soaring above each scenic platform
      const arcCount = 4;
      for (let i = 0; i < arcCount; i++) {
        const t = i / (arcCount - 1);
        const cx = st.x + 28 + t * (st.w - 56);
        const cy = st.y - 68 - Math.sin(t * Math.PI) * 58;
        pushCoin(`ec_st_${idx}_${i}`, cx, cy, 1);
      }
      if (isMilestone) {
        pushCoin(`ec_under_${idx}`, st.x + st.w / 2 - 16, joinY - 56, 2);
      }
    });

    // Warm street lanterns / torches across intro runway + original arena
    for (let lx = -2120; lx <= 1760; lx += 440) {
      lamps.push({ x: lx, y: joinY, kind: lampKind });
    }

    // Extra ground sprint coin ribbons between scenic platforms
    const ribbonStarts = [-2000, -1470, -900, -340];
    ribbonStarts.forEach((rx, rIdx) => {
      const n = 3;
      for (let i = 0; i < n; i++) {
        pushCoin(`ec_rib_${rIdx}_${i}`, rx + i * 58, joinY - 54, isMilestone && i === 1 ? 2 : 1);
      }
    });

    // Arena bonus safe coin arc high above the mid-run
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      pushCoin(`ec_arena_${i}`, 420 + t * 880, 560 - Math.sin(t * Math.PI) * 85, 1);
    }

    // Festive Gold Milestone Wave (gold coins only — real +10 KC is awarded once on clear!)
    if (isMilestone) {
      for (let mx = -2050; mx <= 1520; mx += 175) {
        const waveY = joinY - 125 - Math.abs(Math.sin(mx * 0.005)) * 115;
        pushCoin(`ec_mile_${mx}`, mx, waveY, 2);
      }
    }

    // Place 1 glowing Checkpoint Flag right at the entrance of the original trap arena
    const cpX = Math.max(-140, joinX - 20);
    state.checkpoint = {
      x: cpX,
      y: joinY,
      activated: checkpointAlreadyReached,
      wavePhase: 0,
    };

    // Move player start back to scenic intro runway OR directly to Checkpoint Flag if respawning
    if (checkpointAlreadyReached) {
      state.player.x = cpX + 24;
      state.player.y = joinY - state.player.h - 2;
    } else {
      state.player.x = -2160;
      state.player.y = joinY - state.player.h - 2;
    }

    state.cameraX = Math.max(
      state.worldMinX,
      Math.min(state.worldMaxX - 1920, state.player.x - 360)
    );
  } else {
    // Secret back-door stage (Stage 11): extend scenic runway to the RIGHT while preserving rear door at -360
    const rightExtend: Platform = {
      id: 'ext_back_floor',
      x: 1860,
      y: 820,
      w: 560,
      h: 260,
      baseX: 1860,
      baseY: 820,
      kind: 'solid',
      collapsing: false,
      collapsed: false,
      vy: 0,
      revealAlpha: 1,
    };
    state.platforms.push(rightExtend);
    for (let i = 0; i < 16; i++) {
      pushCoin(`ec_s11_${i}`, 280 + i * 110, 740 - Math.abs(Math.sin(i * 0.7)) * 90, 1);
    }
    for (let lx = 260; lx <= 1800; lx += 440) {
      lamps.push({ x: lx, y: 820, kind: lampKind });
    }
    state.checkpoint = {
      x: 680,
      y: 820,
      activated: checkpointAlreadyReached,
      wavePhase: 0,
    };
    state.cameraX = Math.max(state.worldMinX, Math.min(state.worldMaxX - 1920, state.player.x - 420));
  }

  // Hard guarantee: 6–12 collectible Diamonds on EVERY normal stage; EXACTLY 10 on milestone stages [10,20,50,80,100,150]!
  const MIN_NORMAL_STAGE_DIAMONDS = 6;
  const MAX_NORMAL_STAGE_DIAMONDS = 12;
  const MILESTONE_STAGE_DIAMOND_COUNT = 10;
  const targetDiamondCount = isMilestone
    ? MILESTONE_STAGE_DIAMOND_COUNT
    : MIN_NORMAL_STAGE_DIAMONDS +
      Math.floor(
        seeded01(displayStage * 17.3 + 5.1) *
          (MAX_NORMAL_STAGE_DIAMONDS - MIN_NORMAL_STAGE_DIAMONDS + 1)
      );

  const candidateSpots: Array<{ x: number; y: number }> = [];

  // 1. Near-trap spots directly above upward spikes inside the trap arena (reachable via jump)
  for (const sp of state.spikes) {
    if (sp.dir === 'up' && sp.x > 60 && sp.x < 1760) {
      candidateSpots.push({
        x: sp.x + sp.w / 2 - 18,
        y: Math.max(260, sp.y - 125),
      });
    }
  }

  // 2. Above solid floating platforms inside the original trap arena (easy to reach from the platform)
  for (const pf of state.platforms) {
    if (
      pf.id.startsWith('ext_') ||
      pf.kind === 'ceiling' ||
      pf.kind === 'invisible' ||
      pf.collapsed
    ) {
      continue;
    }
    if (pf.w >= 90 && pf.y >= 380 && pf.y < joinY - 40 && pf.x > 40 && pf.x + pf.w < 1860) {
      candidateSpots.push({
        x: pf.x + pf.w / 2 - 18,
        y: Math.max(240, pf.y - 135),
      });
    }
  }

  // 3. Guaranteed reachable high-jump pockets above intro steps & open runway arcs
  if (!isSecretBackStage) {
    candidateSpots.push(
      // Above ext_step_0 (y = joinY - 140)
      { x: -1730, y: Math.max(240, joinY - 295) },
      { x: -1650, y: Math.max(240, joinY - 335) },
      { x: -1570, y: Math.max(240, joinY - 295) },
      // Above ext_step_1 (y = joinY - 190)
      { x: -1190, y: Math.max(220, joinY - 340) },
      { x: -1100, y: Math.max(220, joinY - 380) },
      { x: -1010, y: Math.max(220, joinY - 340) },
      // Above ext_step_2 (y = joinY - 135)
      { x: -590, y: Math.max(240, joinY - 290) },
      { x: -515, y: Math.max(240, joinY - 325) },
      { x: -440, y: Math.max(240, joinY - 290) },
      // High-jump arcs between steps (220–240px above joinY -> reachable with double jump)
      { x: -2020, y: Math.max(260, joinY - 220) },
      { x: -1460, y: Math.max(260, joinY - 235) },
      { x: -890, y: Math.max(260, joinY - 230) },
      { x: -310, y: Math.max(260, joinY - 225) },
      // Arena aerial risk spots
      { x: 260, y: Math.max(260, joinY - 220) },
      { x: 640, y: Math.max(260, joinY - 245) },
      { x: 1020, y: Math.max(260, joinY - 230) },
      { x: 1400, y: Math.max(260, joinY - 240) },
      { x: 1620, y: Math.max(260, joinY - 215) }
    );
  } else {
    // Secret back-door stage (floor y = 820) — 14 well-spaced reachable spots
    candidateSpots.push(
      { x: -220, y: 610 },
      { x: -40, y: 560 },
      { x: 180, y: 590 },
      { x: 360, y: 530 },
      { x: 540, y: 600 },
      { x: 740, y: 540 },
      { x: 920, y: 610 },
      { x: 1120, y: 550 },
      { x: 1300, y: 600 },
      { x: 1480, y: 540 },
      { x: 1660, y: 590 },
      { x: 1860, y: 560 },
      { x: 2040, y: 600 },
      { x: 2220, y: 580 }
    );
  }

  // Pick `targetDiamondCount` well-spaced risky spots deterministically for this stage
  const chosenSpots: Array<{ x: number; y: number }> = [];
  const pool = [...candidateSpots];
  let pickIdx = 0;
  while (chosenSpots.length < targetDiamondCount && pool.length > 0) {
    const r = Math.floor(seeded01(displayStage * 43.1 + pickIdx * 11.7) * pool.length);
    const spot = pool.splice(r, 1)[0];
    pickIdx += 1;
    if (!spot) continue;
    const tooClose = chosenSpots.some((c) => Math.hypot(c.x - spot.x, c.y - spot.y) < 130);
    if (!tooClose || pool.length < targetDiamondCount - chosenSpots.length) {
      chosenSpots.push(spot);
    }
  }

  // Hard verification loop: NEVER allow fewer than 6 on normal stages or fewer than 10 on milestone stages!
  const requiredMin = isMilestone ? MILESTONE_STAGE_DIAMOND_COUNT : MIN_NORMAL_STAGE_DIAMONDS;
  const finalTarget = Math.max(requiredMin, Math.min(isMilestone ? 10 : MAX_NORMAL_STAGE_DIAMONDS, targetDiamondCount));
  let fallbackStep = 0;
  while (chosenSpots.length < finalTarget) {
    const fx = isSecretBackStage
      ? -180 + ((fallbackStep * 195) % 2300)
      : -2060 + ((fallbackStep * 310) % 3680);
    const fy = Math.max(260, joinY - 210 - (fallbackStep % 3) * 28);
    chosenSpots.push({ x: fx, y: fy });
    fallbackStep += 1;
  }

  // Anti-farming lock: already-collected diamonds do NOT respawn until Reset & Shuffle!
  chosenSpots.slice(0, finalTarget).forEach((spot, idx) => {
    if (claimedDiamondIndices.has(idx)) return;
    extraCoins.push({
      id: `sd_${displayStage}_${idx}`,
      x: spot.x,
      y: spot.y,
      w: 36,
      h: 40,
      collected: false,
      isDiamond: true,
      stageDiamondIdx: idx,
      diamondAlreadyClaimed: false,
      value: 1,
      bobPhase: seeded01(seed + 101 + idx * 3.1) * Math.PI * 2,
    });
  });

  // Spawn 1–2 random collectible power-up crates directly along the player's route
  const crateKinds: Array<'shield' | 'magnet' | 'triple_jump'> = ['shield', 'magnet', 'triple_jump'];
  const crates: PowerUpCrate[] = [];
  const pickKind = (offset: number) =>
    crateKinds[Math.floor(seeded01(seed + offset * 13.3) * crateKinds.length) % crateKinds.length];

  if (!isSecretBackStage) {
    crates.push({
      id: `puc_${displayStage}_1`,
      kind: pickKind(1),
      x: -1120,
      y: joinY - 266,
      w: 54,
      h: 54,
      collected: false,
      bobPhase: seeded01(seed + 4.1) * Math.PI * 2,
    });
    if (isMilestone || displayStage % 2 === 0 || displayStage >= 15) {
      crates.push({
        id: `puc_${displayStage}_2`,
        kind: pickKind(2),
        x: -360,
        y: joinY - 96,
        w: 54,
        h: 54,
        collected: false,
        bobPhase: seeded01(seed + 8.7) * Math.PI * 2,
      });
    }
  } else {
    crates.push({
      id: `puc_${displayStage}_1`,
      kind: pickKind(3),
      x: 520,
      y: 720,
      w: 54,
      h: 54,
      collected: false,
      bobPhase: 0.4,
    });
  }

  // Merge extra collectible coins & stage diamonds WITHOUT removing any original troll coins
  state.coins.push(...extraCoins);
  state.streetLamps = lamps;
  state.powerUpCrates = crates;
}
