import { getBiomeForStage } from './biomes';
import type { Coin, Platform, StreetLamp, WorldState } from './types';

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
 *   glowing street lamps/torches, parabolic coin arcs (15–40 coins/stage), and a Checkpoint Flag
 *   right near the trap arena entrance so deaths past the flag respawn cleanly at the flag!
 * - Secret back-door stage (actualLevelId === 11, goal.x < 0): Extend gently to the right side
 *   with bonus coins & checkpoint while keeping the rear secret door 100% solvable.
 * - Milestone Treasure Stages (displayStage % 10 === 0): Rain bonus Coins & 5-Xu Diamonds along
 *   the entire path with banner "🎉 SỰ KIỆN MÀN MỐC: SĂN KHO BÁU!".
 */
export function expandWorldMap25x(
  state: WorldState,
  displayStage: number,
  checkpointAlreadyReached: boolean,
  isTitleMode = false
): void {
  const isMilestone = displayStage > 0 && displayStage % 10 === 0;
  state.isMilestoneStage = isMilestone;
  state.milestoneBannerTimer = isMilestone && !isTitleMode ? 3.8 : 0;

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

  const pushCoin = (id: string, x: number, y: number, isDiamond = false) => {
    extraCoins.push({
      id,
      x,
      y,
      w: isDiamond ? 34 : 32,
      h: isDiamond ? 38 : 32,
      collected: false,
      isDiamond,
      value: isDiamond ? 5 : 1,
      bobPhase: seeded01(seed + extraCoins.length * 1.9) * Math.PI * 2,
    });
  };

  if (!isSecretBackStage) {
    // 1. Find the original leftmost floor top Y to join seamlessly
    const floorCandidates = state.platforms.filter(
      (p) => !p.collapsed && p.kind !== 'invisible' && p.kind !== 'ceiling' && p.y >= 720 && p.y <= 920
    );
    const leftMostFloor = floorCandidates.sort((a, b) => a.x - b.x)[0];
    const joinY = leftMostFloor ? leftMostFloor.y : 820;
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
      // Parabolic arc of sparkling gold coins soaring above each scenic platform!
      const arcCount = 4;
      for (let i = 0; i < arcCount; i++) {
        const t = i / (arcCount - 1);
        const cx = st.x + 28 + t * (st.w - 56);
        const cy = st.y - 68 - Math.sin(t * Math.PI) * 58;
        pushCoin(`ec_st_${idx}_${i}`, cx, cy, isMilestone && i === 1);
      }
      // Subtle lower bonus diamond on milestone or risky under-run
      if (isMilestone || idx === 1) {
        pushCoin(`ec_under_${idx}`, st.x + st.w / 2 - 16, joinY - 56, isMilestone);
      }
    });

    // Warm street lanterns / torches across intro runway + original arena
    for (let lx = -2120; lx <= 1760; lx += 440) {
      lamps.push({ x: lx, y: joinY, kind: lampKind });
    }

    // Extra ground sprint coin ribbons between scenic platforms so players easily grab 15–40 coins/stage
    const ribbonStarts = [-2000, -1470, -900, -340];
    ribbonStarts.forEach((rx, rIdx) => {
      const n = 3;
      for (let i = 0; i < n; i++) {
        pushCoin(`ec_rib_${rIdx}_${i}`, rx + i * 58, joinY - 54, isMilestone && rIdx % 2 === 0 && i === 1);
      }
    });

    // Arena bonus safe coin arc high above the mid-run
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      pushCoin(`ec_arena_${i}`, 420 + t * 880, 560 - Math.sin(t * Math.PI) * 85, isMilestone && i === 2);
    }

    // Milestone Treasure Rain: massive glittering gold & diamond celebration!
    if (isMilestone) {
      for (let mx = -2050; mx <= 1520; mx += 165) {
        const waveY = joinY - 125 - Math.abs(Math.sin(mx * 0.005)) * 120;
        const isDia = Math.abs(Math.round(mx / 165)) % 3 === 0;
        pushCoin(`ec_mile_${mx}`, mx, waveY, isDia);
      }
    }

    // Place 1 glowing Checkpoint Flag right at the entrance of the original trap arena!
    const cpX = Math.max(-140, joinX - 20);
    state.checkpoint = {
      x: cpX,
      y: joinY,
      activated: checkpointAlreadyReached,
      wavePhase: 0,
    };

    // Move player start back to scenic intro runway OR directly to Checkpoint Flag if respawning!
    if (checkpointAlreadyReached) {
      state.player.x = cpX + 24;
      state.player.y = joinY - state.player.h - 2;
    } else {
      state.player.x = -2160;
      state.player.y = joinY - state.player.h - 2;
    }

    // Smooth camera starts right at player so viewport frames the runway immediately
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
      pushCoin(`ec_s11_${i}`, 280 + i * 110, 740 - Math.abs(Math.sin(i * 0.7)) * 90, isMilestone && i % 4 === 0);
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

  // Merge extra collectible coins WITHOUT removing any original troll coins
  state.coins.push(...extraCoins);
  state.streetLamps = lamps;
}
