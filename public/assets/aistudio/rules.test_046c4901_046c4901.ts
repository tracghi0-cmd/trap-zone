import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from './characters';
import {
  getHintButtonState,
  getLevelDifficulty,
  isHintUnlocked,
  LEVEL_DIFFICULTY,
  LOCKED_HINT_TAUNT,
} from './difficulty';
import { getLevelHint, LEVEL_HINTS } from './hints';
import {
  mergeLeaderboardEntries,
  MOCK_MASTERS,
  sortLeaderboardEntries,
} from './leaderboardService';
import { LEVELS } from './levels';
import {
  applyResetAndShuffle,
  createDefaultLevelOrder,
  createDefaultSave,
  getActualLevelId,
  getStageCellState,
  isBetterRecord,
  isValidLevelOrder,
  migrateSave,
  shuffleLevelOrder,
  validateNickname,
} from './progression';
import {
  aabbOverlap,
  clamp,
  computeJumpVelocity,
  DOUBLE_JUMP_VEL,
  JUMP_VEL,
  resolveVerticalPlatform,
  shouldPulseHintButton,
  shrinkRect,
} from './physics';
import { pickTaunt } from './taunts';
import { checkEntityHazardCollisions, getRegisteredTrapCount, getTrapModule, TRAP_LIBRARY } from './trapLibrary';
import type { WorldState } from './types';

function makeMinimalWorld(levelId: number): WorldState {
  const spec = LEVELS[levelId - 1];
  const world: WorldState = {
    levelId: spec.id,
    time: 0,
    gravityDir: 1,
    cameraFlipDeg: 0,
    targetCameraFlipDeg: 0,
    cameraMirrorX: 1,
    targetCameraMirrorX: 1,
    lagFrozen: false,
    lagTimer: 0,
    lagTriggered: false,
    lagMashCount: 0,
    lagCleared: false,
    shakeTrauma: 0,
    hitstopTimer: 0,
    flashAlpha: 0,
    fakeSkipVisible: false,
    fakeSkipDismissed: false,
    fakeSkipTriggered: false,
    fireworkTrapActive: false,
    fireworkTrapTimer: 0,
    fireworkRockets: [],
    backWallWarning: false,
    platforms: [],
    spikes: [],
    coins: [],
    signs: [],
    skyChunks: [],
    evilClone: null,
    fallingHud: null,
    goal: { x: 1640, y: 675, w: 112, h: 145, baseX: 1640, baseY: 675 },
    player: {
      x: spec.spawnX,
      y: spec.spawnY,
      w: 58,
      h: 78,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 2,
      maxJumps: 2,
      scaleX: 1,
      scaleY: 1,
      inflateScale: 1,
      inflating: false,
      inflateTimer: 0,
      walkDist: 0,
      dead: false,
      deathCause: '',
      expression: 'derp',
      airTime: 0,
      blinkTimer: 1,
      wonStage: false,
      fireworkSurvivedTimer: 0,
      fatness: 0,
      slipping: false,
      slipTimer: 0,
      chiliRocket: false,
      chiliTimer: 0,
      fartBlast: false,
      fartTimer: 0,
      dizzyTimer: 0,
      shrunk: false,
      inBubble: false,
      bubbleTimer: 0,
      sleepTimer: 0,
      flushSwirl: 0,
    },
    spawnX: spec.spawnX,
    spawnY: spec.spawnY,
    worldMinX: 0,
    worldMaxX: 1920,
    cameraX: 0,
    autoRun: true,
    palette: spec.palette,
    bannerHint: '',
    bannerTimer: 0,
    statusMessage: '',
    props: [],
    skyHand: null,
    dog: null,
    blackoutActive: false,
    blackoutTriggered: false,
    blackoutTimer: 0,
    blackoutText: '',
    lowBatteryActive: false,
    lowBatteryTriggered: false,
    lowBatteryTimer: 0,
    runawayJumpActive: false,
    runawayJumpTimer: 0,
    runawayJumpX: 50,
    runawayJumpY: 86,
    decoyDoor: null,
    fatMode: false,
    iceMode: false,
    discoMode: false,
    foamSpikes: false,
    reversedRun: false,
    comicPopup: null,
  };
  spec.setup(world);
  return world;
}

test('all 6 goofy characters are defined with unique ids', () => {
  assert.equal(CHARACTERS.length, 6);
  const ids = new Set(CHARACTERS.map((c) => c.id));
  assert.equal(ids.size, 6);
});

test('all 200 levels exist with unique non-repeating TRAP_LIBRARY modules', () => {
  assert.equal(LEVELS.length, 200);
  assert.ok(getRegisteredTrapCount() >= 200);
  const seenTrapIds = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const lvl = LEVELS[i];
    assert.equal(lvl.id, i + 1);
    assert.ok(TRAP_LIBRARY[lvl.trapId], `Missing trap module for ${lvl.trapId}`);
    assert.ok(!seenTrapIds.has(lvl.trapId), `Duplicate trapId ${lvl.trapId} at level ${lvl.id}`);
    seenTrapIds.add(lvl.trapId);
    const world = makeMinimalWorld(lvl.id);
    assert.ok(world.platforms.length >= 1, `Level ${lvl.id} missing platforms`);
    assert.ok(world.goal.w > 0 && world.goal.h > 0, `Level ${lvl.id} missing goal`);
  }
});

test('levels and trap titles do not leak spoilers in level metadata', () => {
  for (const lvl of LEVELS) {
    assert.equal(lvl.title, `Màn ${lvl.id}`);
    assert.equal(lvl.shortName, `${lvl.id}`);
  }
});

test('aabbOverlap and clamp behave accurately', () => {
  assert.equal(aabbOverlap({ x: 0, y: 0, w: 50, h: 50 }, { x: 40, y: 40, w: 50, h: 50 }), true);
  assert.equal(aabbOverlap({ x: 0, y: 0, w: 50, h: 50 }, { x: 60, y: 0, w: 50, h: 50 }), false);
  assert.equal(clamp(150, 0, 100), 100);
  assert.equal(clamp(-5, 0, 100), 0);
});

test('resolveVerticalPlatform handles normal and inverted gravity landing', () => {
  const floor = { x: 0, y: 800, w: 400, h: 60 };
  const normalLand = resolveVerticalPlatform(710, 730, 80, 400, floor, 1);
  assert.equal(normalLand.landed, true);
  assert.equal(normalLand.y, 720);
  assert.equal(normalLand.vy, 0);

  const ceiling = { x: 0, y: 120, w: 400, h: 60 };
  const invertedLand = resolveVerticalPlatform(190, 170, 80, -400, ceiling, -1);
  assert.equal(invertedLand.landed, true);
  assert.equal(invertedLand.y, 180);
  assert.equal(invertedLand.vy, 0);
});

test('computeJumpVelocity flips sign under inverted gravity', () => {
  assert.equal(computeJumpVelocity(false, 1), JUMP_VEL);
  assert.equal(computeJumpVelocity(true, 1), DOUBLE_JUMP_VEL);
  assert.equal(computeJumpVelocity(false, -1), -JUMP_VEL);
});

test('collapse_floor trap triggers and drops after delay', () => {
  const world = makeMinimalWorld(1);
  const trap = getTrapModule('collapse_floor');
  const colPlat = world.platforms.find((p) => p.kind === 'collapse')!;
  trap.onLand?.(world, colPlat);
  assert.equal(colPlat.collapsing, true);
  trap.onUpdate?.(world, 0.2, {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  });
  assert.equal(colPlat.collapsed, true);
  const yBefore = colPlat.y;
  trap.onUpdate?.(world, 0.1, {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  });
  assert.ok(colPlat.y > yBefore);
});

test('monster_door kills head-on and wins when stomping its head', () => {
  const world = makeMinimalWorld(15);
  const trap = getTrapModule('monster_door');
  world.player.y = world.goal.y + 80;
  world.player.vy = 0;
  assert.equal(trap.onGoalTouch?.(world), 'die');

  world.player.y = world.goal.y - world.player.h + 20;
  world.player.vy = 180;
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('toilet_door morphs into toilet near player and rewards jumping on top lid', () => {
  const world = makeMinimalWorld(17);
  const trap = getTrapModule('toilet_door');
  trap.onInit?.(world);
  const emptyInput = {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  };
  world.player.x = world.goal.x - 200;
  trap.onUpdate?.(world, 0.016, emptyInput);
  assert.equal(world.goal.isToilet, true);

  // Walking straight into the bowl flushes/kills player
  world.player.y = world.goal.y + 70;
  world.player.vy = 0;
  assert.equal(trap.onGoalTouch?.(world), 'die');

  // Jumping onto the closed lid from above wins
  world.player.y = world.goal.y - world.player.h + 12;
  world.player.vy = 200;
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('blackout_spikes triggers darkness with Vietnamese message then restores light', () => {
  const world = makeMinimalWorld(22);
  const trap = getTrapModule('blackout_spikes');
  const emptyInput = {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  };
  world.player.x = 640;
  trap.onUpdate?.(world, 0.016, emptyInput);
  assert.equal(world.blackoutActive, true);
  assert.ok(world.blackoutText.toUpperCase().includes('ĐIỆN'));

  trap.onUpdate?.(world, 2.5, emptyInput);
  assert.equal(world.blackoutActive, false);
});

test('growing_fat increases fatness while moving on floor', () => {
  const world = makeMinimalWorld(24);
  const trap = getTrapModule('growing_fat');
  trap.onInit?.(world);
  const emptyInput = {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  };
  world.player.onGround = true;
  world.player.vx = 200;
  trap.onUpdate?.(world, 0.5, emptyInput);
  assert.ok(world.player.fatness > 0);
});

test('fake_low_battery turns on then auto-recovers after timer', () => {
  const world = makeMinimalWorld(25);
  const trap = getTrapModule('fake_low_battery');
  const emptyInput = {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  };
  world.player.x = 700;
  trap.onUpdate?.(world, 0.016, emptyInput);
  assert.equal(world.lowBatteryActive, true);
  trap.onUpdate?.(world, 3.2, emptyInput);
  assert.equal(world.lowBatteryActive, false);
});

test('brick_wall_door reveals decoy brick wall and preserves real goal behind it', () => {
  const world = makeMinimalWorld(23);
  assert.ok(world.decoyDoor);
  const trap = getTrapModule('brick_wall_door');
  const emptyInput = {
    jumpJustPressed: false,
    jumpHeld: false,
    leftHeld: false,
    rightHeld: false,
    backClickTriggered: false,
  };
  world.player.x = world.decoyDoor!.x + 10;
  world.player.y = world.decoyDoor!.y + 20;
  trap.onUpdate?.(world, 0.016, emptyInput);
  assert.equal(world.decoyDoor!.revealed, true);
  assert.ok(world.comicPopup?.text.includes('Ngố'));
});

test('quantum_platforms toggles red and blue platforms on jump', () => {
  const world = makeMinimalWorld(64);
  const trap = getTrapModule('quantum_platforms');
  trap.onInit?.(world);
  const pA = world.platforms.find((p) => p.id.startsWith('qA_'))!;
  const pB = world.platforms.find((p) => p.id.startsWith('qB_'))!;
  assert.equal(pA.collapsed, false);
  assert.equal(pB.collapsed, true);
  trap.onJump?.(world);
  assert.equal(pA.collapsed, true);
  assert.equal(pB.collapsed, false);
});

test('portal_loop_fall loops once before letting player win', () => {
  const world = makeMinimalWorld(59);
  const trap = getTrapModule('portal_loop_fall');
  trap.onInit?.(world);
  assert.equal(trap.onGoalTouch?.(world), 'ignore');
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('boss_dev_finale blocks goal while boss alive and opens after defeat', () => {
  const world = makeMinimalWorld(100);
  const trap = getTrapModule('boss_dev_finale');
  trap.onInit?.(world);
  assert.equal(world.meta?.devBoss?.hp, 3);
  assert.equal(trap.onGoalTouch?.(world), 'ignore');
  world.meta!.devBoss!.defeated = true;
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('trust_relax_flat collapses middle rug once player walks into it', () => {
  const world = makeMinimalWorld(101);
  const trap = getTrapModule('trust_relax_flat');
  const rug = world.platforms.find((p) => p.id === 'mid_rug')!;
  assert.equal(rug.collapsed, undefined);
  world.player.x = 800;
  trap.onUpdate?.(world, 0.016, { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false });
  assert.equal(rug.collapsed, true);
});

test('free_gold_parade makes first 3 coins safe and 4th coin a troll bomb', () => {
  const world = makeMinimalWorld(103);
  assert.equal(world.coins.length, 4);
  assert.equal(world.coins[0].trollInflate, false);
  assert.equal(world.coins[1].trollInflate, false);
  assert.equal(world.coins[2].trollInflate, false);
  assert.equal(world.coins[3].trollInflate, true);
});

test('sleepy_door_yawn closes temporarily then reopens so player can win', () => {
  const world = makeMinimalWorld(105);
  const trap = getTrapModule('sleepy_door_yawn');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 1320;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(trap.onGoalTouch?.(world), 'ignore');
  trap.onUpdate?.(world, 2.0, empty);
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('silent_goal_swap moves real goal left and turns right into brick decoy', () => {
  const world = makeMinimalWorld(137);
  const trap = getTrapModule('silent_goal_swap');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 1220;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.decoyDoor?.revealed, true);
  assert.equal(world.goal.x, 180);
  assert.equal(world.reversedRun, true);
});

test('final_twist_150 triggers fake win then shifts door gently for real finale victory', () => {
  const world = makeMinimalWorld(150);
  const trap = getTrapModule('final_twist_150');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 1080;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.meta?.uiTroll?.kind, 'fake_win');
  world.player.x = 1460;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.goal.x, 1720);
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('p164_time_rewind_prank rewinds player back to spawn zone once', () => {
  const world = makeMinimalWorld(164);
  const trap = getTrapModule('p164_time_rewind_prank');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 900;
  trap.onUpdate?.(world, 0.8, empty);
  assert.equal(world.player.x, 320);
  assert.equal(world.meta?.flagA, true);
});

test('p192_quantum_bridge_sprint flips active red/blue bridge segments on jump', () => {
  const world = makeMinimalWorld(192);
  const trap = getTrapModule('p192_quantum_bridge_sprint');
  trap.onInit?.(world);
  const a1 = world.platforms.find((p) => p.id === 'qA_1')!;
  const b1 = world.platforms.find((p) => p.id === 'qB_1')!;
  assert.equal(a1.collapsed, false);
  assert.equal(b1.collapsed, true);
  trap.onJump?.(world);
  assert.equal(a1.collapsed, true);
  assert.equal(b1.collapsed, false);
});

test('finale195_fake_end_credits dismisses credits and activates boulder chase', () => {
  const world = makeMinimalWorld(195);
  const trap = getTrapModule('finale195_fake_end_credits');
  trap.onInit?.(world);
  assert.equal(world.meta?.uiTroll?.kind, 'credits');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 600;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.meta?.uiTroll?.dismissed, true);
  assert.equal(world.meta?.hazards?.[0]?.active, true);
});

test('finale198_broken_reality shrinks goal after BSOD and Mom Call sequence', () => {
  const world = makeMinimalWorld(198);
  const trap = getTrapModule('finale198_broken_reality');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 540;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.meta?.uiTroll?.kind, 'bsod');
  trap.onUpdate?.(world, 1.6, empty);
  assert.equal(world.meta?.uiTroll?.kind, 'mom_call');
  world.player.x = 1200;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.goal.w, 64);
});

test('finale199_dev_revenge spawns 4 HP boss and locks goal until defeated', () => {
  const world = makeMinimalWorld(199);
  const trap = getTrapModule('finale199_dev_revenge');
  trap.onInit?.(world);
  assert.equal(world.meta?.devBoss?.hp, 4);
  assert.equal(trap.onGoalTouch?.(world), 'ignore');
  world.meta!.devBoss!.defeated = true;
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('finale200_ultimate_troll_crown plays 3-phase fake win, flip, and mercy finale', () => {
  const world = makeMinimalWorld(200);
  const trap = getTrapModule('finale200_ultimate_troll_crown');
  const empty = { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false };
  world.player.x = 940;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.meta?.uiTroll?.kind, 'fake_win');
  assert.equal(world.fireworkTrapActive, true);
  world.player.x = 1320;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.meta?.uiTroll?.dismissed, true);
  assert.equal(world.targetCameraFlipDeg, 180);
  assert.equal(world.goal.x, 1710);
  world.player.x = 1520;
  trap.onUpdate?.(world, 0.016, empty);
  assert.equal(world.targetCameraFlipDeg, 0);
  assert.equal(trap.onGoalTouch?.(world), 'win');
});

test('shrinkRect produces forgiving 75% centered hazard hitbox', () => {
  const shrunk = shrinkRect({ x: 100, y: 200, w: 80, h: 40 }, 0.75);
  assert.equal(shrunk.w, 60);
  assert.equal(shrunk.h, 30);
  assert.equal(shrunk.x, 110);
  assert.equal(shrunk.y, 205);
});

test('shouldPulseHintButton activates strictly after more than 9 deaths on the same stage', () => {
  assert.equal(shouldPulseHintButton(0), false);
  assert.equal(shouldPulseHintButton(9), false);
  assert.equal(shouldPulseHintButton(10), true);
  assert.equal(shouldPulseHintButton(25), true);
});

test('Stage 62 anti_jump_zone has a working secret spring bypass that clears spikes without slam', () => {
  const world = makeMinimalWorld(62);
  const trap = getTrapModule('anti_jump_zone');
  const spring = world.props.find((p) => p.label === 'anti_jump_bypass')!;
  assert.ok(spring, 'Stage 62 must include secret anti_jump_bypass spring');
  // Walk onto the spring pad
  world.player.x = spring.x + 12;
  world.player.y = spring.y - world.player.h + 18;
  let died = false;
  checkEntityHazardCollisions(world, {
    killPlayer: () => { died = true; },
    winStage: () => {},
    spawnBurst: () => {},
    setBanner: () => {},
  });
  assert.equal(died, false);
  assert.ok(world.player.vy < -900, 'Spring must launch player upward');
  assert.ok((world.meta?.timerA ?? 0) > 0.5, 'Spring must grant anti-jump grace timer');
  // Inside antiJumpZone during grace timer, player must NOT be slammed down
  const vyLaunched = world.player.vy;
  world.player.onGround = false;
  trap.onUpdate?.(world, 0.016, { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false });
  assert.equal(world.player.vy, vyLaunched);
});

test('Stage 69 slider_bridge connects flush to the end platform at 100%', () => {
  const world = makeMinimalWorld(69);
  const trap = getTrapModule('ui_slider_bridge');
  trap.onInit?.(world);
  world.meta!.sliderBridgeVal = 100;
  trap.onUpdate?.(world, 0.016, { jumpJustPressed: false, jumpHeld: false, leftHeld: false, rightHeld: false, backClickTriggered: false });
  const bridge = world.platforms.find((p) => p.id === 'slider_b')!;
  const end = world.platforms.find((p) => p.id === 'end')!;
  assert.ok(bridge.x + bridge.w >= end.x, 'Slider bridge must reach end platform seamlessly');
});

test('all 200 levels have unique, specific Vietnamese solution hints', () => {
  const seen = new Set<string>();
  for (let id = 1; id <= 200; id++) {
    const hint = LEVEL_HINTS[id];
    assert.ok(hint && hint.length >= 15, `Level ${id} missing meaningful hint`);
    assert.ok(!seen.has(hint), `Duplicate hint detected at level ${id}`);
    seen.add(hint);
    assert.equal(getLevelHint(id), hint);
  }
});

test('physics solvability audit across all 200 levels catches any impossible anti-jump+spike lock or void spawn', () => {
  for (const lvl of LEVELS) {
    const world = makeMinimalWorld(lvl.id);
    const spawnFloor = world.platforms.find(
      (p) => p.x <= lvl.spawnX + 58 && p.x + p.w >= lvl.spawnX && p.y >= lvl.spawnY && p.kind !== 'ceiling'
    );
    assert.ok(spawnFloor, `Level ${lvl.id} spawns player over empty void`);
    if (world.meta?.antiJumpZone && world.spikes.some((s) => s.dir === 'up')) {
      const hasBypass = world.props.some((p) => p.label === 'anti_jump_bypass');
      assert.ok(hasBypass, `Level ${lvl.id} has antiJumpZone + spikes without a bypass mechanism`);
    }
  }
});

test('pickTaunt returns valid Vietnamese string for every cause', () => {
  const causes = [
    'collapse', 'spike', 'inflate', 'fake_skip', 'firework', 'monster', 'void',
    'slip', 'toilet', 'hand', 'chili', 'dog', 'blackout', 'brick', 'fat',
    'fart', 'boot', 'anvil', 'pizza', 'cat', 'battery', 'glass',
    'bsod', 'fake_ad', 'fake_win', 'captcha', 'mom_call', 'fake_mute',
    'fake_restart', 'password', 'traffic', 'slipper', 'piano', 'alarm',
    'bee', 'boulder', 'ufo', 'lava', 'blackhole', 'cement', 'chest',
    'anti_jump', 'wind', 'slot', 'boss_dev', 'missile', 'ghost_phase',
    'carpet', 'fake_reward', 'checkpoint_lie', 'sleepy_door', 'betrayed',
    'coffee', 'trophy', 'twist_150', 'time_rewind', 'gravity_side',
    'black_mirror', 'fake_ending', 'boss_200', 'physics_broken',
    'quantum_lie', 'shrink_door',
  ];
  for (const cause of causes) {
    const t = pickTaunt(cause, 0);
    assert.ok(typeof t === 'string' && t.length > 5);
  }
});

test('all 200 levels carry a valid audited difficulty across all four tiers', () => {
  const valid = new Set(['easy', 'medium', 'hard', 'extreme']);
  const counts: Record<string, number> = { easy: 0, medium: 0, hard: 0, extreme: 0 };
  for (let id = 1; id <= 200; id++) {
    const lvl = LEVELS[id - 1];
    assert.ok(lvl.difficulty && valid.has(lvl.difficulty), `Level ${id} missing valid difficulty`);
    assert.equal(lvl.difficulty, LEVEL_DIFFICULTY[id]);
    assert.equal(getLevelDifficulty(id), lvl.difficulty);
    counts[lvl.difficulty] += 1;
  }
  assert.ok(counts.easy > 0 && counts.medium > 0 && counts.hard > 0 && counts.extreme > 0);
});

test('selective hint lock and glowing states obey difficulty and death threshold', () => {
  assert.equal(LOCKED_HINT_TAUNT, 'Màn này dễ vl, tự dùng não đi bạn ơi!');
  assert.equal(isHintUnlocked('easy'), false);
  assert.equal(isHintUnlocked('medium'), false);
  assert.equal(isHintUnlocked('hard'), false);
  assert.equal(isHintUnlocked('extreme'), true);

  assert.equal(getHintButtonState('easy', 0), 'locked');
  assert.equal(getHintButtonState('medium', 99), 'locked');
  assert.equal(getHintButtonState('hard', 15), 'locked');

  assert.equal(getHintButtonState('extreme', 0), 'glow');
  assert.equal(getHintButtonState('extreme', 6), 'glow');
  assert.equal(getHintButtonState('extreme', 7), 'urgent');
  assert.equal(getHintButtonState('extreme', 20), 'urgent');
});

test('all extreme levels have unique subtle hints without pixel coordinate spoilers', () => {
  const seen = new Set<string>();
  const extremeLevels = LEVELS.filter((l) => l.difficulty === 'extreme');
  assert.ok(extremeLevels.length >= 20);
  for (const lvl of extremeLevels) {
    const hint = getLevelHint(lvl.id);
    assert.ok(hint.length >= 15, `Extreme level ${lvl.id} hint too short`);
    assert.ok(!/\d+\s*px/i.test(hint), `Extreme level ${lvl.id} hint leaks pixel numbers: ${hint}`);
    assert.ok(!seen.has(hint), `Duplicate extreme hint at level ${lvl.id}`);
    seen.add(hint);
  }
});

test('Fisher-Yates shuffle produces a valid shuffled permutation of all 200 stages', () => {
  const def = createDefaultLevelOrder(200);
  assert.equal(def.length, 200);
  assert.equal(isValidLevelOrder(def, 200), true);
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const shuffled = shuffleLevelOrder(200, rng);
  assert.equal(isValidLevelOrder(shuffled, 200), true);
  assert.notDeepEqual(shuffled, def);
  assert.equal(getActualLevelId(shuffled, 1), shuffled[0]);
  assert.equal(getActualLevelId(shuffled, 200), shuffled[199]);
});

test('applyResetAndShuffle resets progress and deaths while preserving nickname and leaderboard record', () => {
  const prev = {
    ...createDefaultSave(200),
    playerName: 'BéNgáoPRO',
    selectedChar: 'duck' as const,
    unlockedLevel: 65,
    currentLevel: 42,
    totalDeaths: 188,
    bestClearedLevel: 64,
    bestDeathsForRecord: 180,
    clearedLevels: [1, 2, 3, 64],
    muted: true,
    shuffleCount: 0,
  };
  let seed = 99;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const next = applyResetAndShuffle(prev, rng);
  assert.equal(next.unlockedLevel, 1);
  assert.equal(next.currentLevel, 1);
  assert.equal(next.totalDeaths, 0);
  assert.deepEqual(next.clearedLevels, []);
  assert.equal(next.shuffleCount, 1);
  assert.equal(isValidLevelOrder(next.levelOrder, 200), true);
  assert.notDeepEqual(next.levelOrder, prev.levelOrder);
  // Preserved fields
  assert.equal(next.playerName, 'BéNgáoPRO');
  assert.equal(next.selectedChar, 'duck');
  assert.equal(next.muted, true);
  assert.equal(next.bestClearedLevel, 64);
  assert.equal(next.bestDeathsForRecord, 180);
});

test('migrateSave upgrades legacy v1 saves cleanly', () => {
  const upgraded = migrateSave({
    deaths: 37,
    selectedChar: 'chicken',
    bestClearedLevel: 12,
    clearedLevels: [1, 2, 12],
    muted: true,
  });
  assert.equal(upgraded.totalDeaths, 37);
  assert.equal(upgraded.selectedChar, 'chicken');
  assert.equal(upgraded.unlockedLevel, 13);
  assert.equal(upgraded.currentLevel, 13);
  assert.equal(isValidLevelOrder(upgraded.levelOrder, 200), true);
  assert.equal(upgraded.playerName, '');
});

test('validateNickname enforces non-empty and max 10 Unicode characters', () => {
  assert.equal(validateNickname('   ').ok, false);
  assert.equal(validateNickname('ThầnNhảy').ok, true);
  assert.equal(validateNickname('ThầnNhảy').value, 'ThầnNhảy');
  const over = validateNickname('1234567890ABCDE');
  assert.equal(over.ok, true);
  assert.equal(Array.from(over.value).length, 10);
});

test('getStageCellState and isBetterRecord match progression and ranking rules', () => {
  assert.equal(getStageCellState(1, 5), 'cleared');
  assert.equal(getStageCellState(4, 5), 'cleared');
  assert.equal(getStageCellState(5, 5), 'current');
  assert.equal(getStageCellState(6, 5), 'locked');

  assert.equal(isBetterRecord(10, 50, 9, 10), true);
  assert.equal(isBetterRecord(10, 12, 10, 20), true);
  assert.equal(isBetterRecord(10, 25, 10, 20), false);
  assert.equal(isBetterRecord(8, 0, 10, 99), false);
});

test('leaderboard sorts strictly by bestLevel desc then totalDeaths asc with 20+ mock masters fallback', () => {
  assert.ok(MOCK_MASTERS.length >= 20);
  const sorted = sortLeaderboardEntries([
    { id: 'a', nickname: 'C', bestLevel: 50, totalDeaths: 20, selectedChar: 'blob', updatedAtMs: 0 },
    { id: 'b', nickname: 'A', bestLevel: 100, totalDeaths: 40, selectedChar: 'duck', updatedAtMs: 0 },
    { id: 'c', nickname: 'B', bestLevel: 100, totalDeaths: 12, selectedChar: 'chicken', updatedAtMs: 0 },
  ]);
  assert.equal(sorted[0].id, 'c');
  assert.equal(sorted[1].id, 'b');
  assert.equal(sorted[2].id, 'a');

  const merged = mergeLeaderboardEntries([], {
    nickname: 'SiêuGà',
    bestLevel: 200,
    totalDeaths: 5,
    selectedChar: 'duck',
  });
  assert.equal(merged.mode, 'fallback');
  assert.equal(merged.entries[0].nickname, 'SiêuGà');
  assert.equal(merged.entries[0].isCurrentPlayer, true);
});
