import { audio } from './audio';
import { aabbOverlap, HAZARD_HITBOX_SCALE, insetRect, shrinkRect } from './physics';
import { buildTraps51To100, checkExtendedHazards } from './traps51to100';
import { buildTraps101To150 } from './traps101to150';
import { buildTraps151To200 } from './traps151to200';
import type { InputSnapshot, Platform, TrapModule, WorldState } from './types';

/**
 * Extensible Trap Module Library designed to scale cleanly to 100+ troll traps.
 * Register new traps via registerTrap(...) and attach trapId to any LevelSpec.
 */
export const TRAP_LIBRARY: Record<string, TrapModule> = {};

export function registerTrap(module: TrapModule): TrapModule {
  TRAP_LIBRARY[module.id] = module;
  return module;
}

export function getTrapModule(id: string): TrapModule {
  return TRAP_LIBRARY[id] || TRAP_LIBRARY['collapse_floor'];
}

export function getRegisteredTrapCount(): number {
  return Object.keys(TRAP_LIBRARY).length;
}

export type DeathFn = (cause: string) => void;
export type BurstFn = (x: number, y: number, color: string, count: number) => void;

export interface TrapRuntimeContext {
  killPlayer: DeathFn;
  winStage: () => void;
  spawnBurst: BurstFn;
  setBanner: (text: string, duration?: number) => void;
}

// ---------------------------------------------------------------------------
// 1. Sàn nhà tự sập ngay khi vừa chạm chân
// ---------------------------------------------------------------------------
registerTrap({
  id: 'collapse_floor',
  name: 'Sàn Sập Siêu Tốc',
  category: 'floor',
  onLand(state: WorldState, plat: Platform) {
    if (plat.kind === 'collapse' && !plat.collapsing && !plat.collapsed) {
      plat.collapsing = true;
      plat.collapseTimer = Math.min(0.1, plat.collapseDelay ?? 0.1);
      audio.playTrapSnap();
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.36);
    }
  },
  onUpdate(state: WorldState, dt: number) {
    for (const p of state.platforms) {
      if (p.kind !== 'collapse') continue;
      if (p.collapsing && !p.collapsed) {
        p.collapseTimer = (p.collapseTimer ?? 0) - dt;
        // Rapid jitter before dropping
        p.x = p.baseX + Math.sin(state.time * 90) * 6;
        if (p.collapseTimer <= 0) {
          p.collapsed = true;
          p.vy = 220;
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.42);
        }
      } else if (p.collapsed) {
        p.vy = (p.vy ?? 0) + 2100 * dt;
        p.y += p.vy * dt;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 2. Gai mọc ngược từ dưới đất lên khi nhảy qua
// ---------------------------------------------------------------------------
registerTrap({
  id: 'surprise_spikes',
  name: 'Gai Mọc Ngược',
  category: 'spike',
  onUpdate(state: WorldState, dt: number) {
    const px = state.player.x + state.player.w / 2;
    for (const sp of state.spikes) {
      if (!sp.hidden) {
        sp.extend = 1;
        continue;
      }
      const triggerX = sp.triggerX ?? sp.x - 140;
      const range = sp.triggerRange ?? 240;
      if (!sp.emerging && !sp.emerged && px >= triggerX && px <= sp.x + sp.w + range) {
        sp.emerging = true;
        audio.playTrapSnap();
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.35);
      }
      if (sp.emerging) {
        sp.extend = Math.min(1, sp.extend + dt * 9.5);
        if (sp.extend >= 1) {
          sp.emerged = true;
          sp.emerging = false;
        }
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 3. Đích đến (Cánh cửa) mọc chân chạy trốn khi nhân vật lại gần
// ---------------------------------------------------------------------------
registerTrap({
  id: 'runaway_door',
  name: 'Cửa Chạy Trốn',
  category: 'goal',
  onUpdate(state: WorldState, dt: number) {
    const g = state.goal;
    if (!g.runsAway) return;
    const p = state.player;
    const dist = Math.hypot(g.x - p.x, g.y - p.y);
    const maxRuns = g.maxRuns ?? 3;
    const count = g.runCount ?? 0;

    if (!g.running && dist < 290 && count < maxRuns && !p.dead) {
      g.running = true;
      g.runCount = count + 1;
      g.vx = count === 2 ? -560 : 540; // Third run panics backward!
      audio.playTrapSnap();
      state.bannerHint =
        count === 0
          ? 'Ơ kìa cửa chạy mất rồi!'
          : count === 1
            ? 'Đứng lại nào cái cửa kia!'
            : 'Nó quay xe! Chặn đầu nó!';
      state.bannerTimer = 1.9;
    }

    if (g.running) {
      g.x += (g.vx ?? 0) * dt;
      g.legPhase = (g.legPhase ?? 0) + dt * 26;
      const targetX =
        count === 1
          ? g.baseX + 260
          : count === 2
            ? g.baseX + 510
            : g.baseX + 180;
      if (((g.vx ?? 0) > 0 && g.x >= targetX) || ((g.vx ?? 0) < 0 && g.x <= targetX)) {
        g.x = targetX;
        g.running = false;
        g.vx = 0;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 4. Ăn đồng xu vàng -> phình to khổng lồ và nổ tung
// ---------------------------------------------------------------------------
registerTrap({
  id: 'inflate_coin',
  name: 'Đồng Xu Béo Phì',
  category: 'item',
  onUpdate(state: WorldState, dt: number) {
    const p = state.player;
    if (!p.inflating) return;
    p.inflateTimer += dt;
    p.inflateScale = 1 + p.inflateTimer * 3.8;
    p.expression = 'scared';
    // Slow down hilariously while inflating
    p.vx *= 0.92;
    p.vy *= 0.92;
    state.shakeTrauma = Math.max(state.shakeTrauma, 0.25 + p.inflateTimer * 0.55);
  },
});

// ---------------------------------------------------------------------------
// 5. Bảng chữ "NHẢY Ở ĐÂY" lừa đảo + sàn vô hình
// ---------------------------------------------------------------------------
registerTrap({
  id: 'lying_sign',
  name: 'Biển Chỉ Dẫn Lừa Đảo',
  category: 'floor',
  onUpdate(state: WorldState, dt: number) {
    const px = state.player.x + state.player.w / 2;
    const py = state.player.y + state.player.h;
    for (const plat of state.platforms) {
      if (plat.kind !== 'invisible') continue;
      const dist = Math.hypot(px - (plat.x + plat.w / 2), py - plat.y);
      const target = dist < 240 ? 0.58 : dist < 420 ? 0.18 : 0.04;
      plat.revealAlpha = (plat.revealAlpha ?? 0.04) + (target - (plat.revealAlpha ?? 0.04)) * Math.min(1, dt * 7);
    }
  },
});

// ---------------------------------------------------------------------------
// 6. Trọng lực đảo ngược giữa không trung (rơi lên trời)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'reverse_gravity',
  name: 'Phản Trọng Lực',
  category: 'physics',
  onUpdate(state: WorldState) {
    const px = state.player.x + state.player.w / 2;
    // Flip zone between x=560 and x=1260
    const shouldInvert = px > 540 && px < 1260;
    const nextDir: 1 | -1 = shouldInvert ? -1 : 1;
    if (nextDir !== state.gravityDir) {
      state.gravityDir = nextDir;
      state.player.vy *= 0.25;
      audio.playGravityFlip();
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.45);
      state.bannerHint = nextDir === -1 ? 'TRỌNG LỰC QUAY XE ↑' : 'RỚT XUỐNG LẠI ↓';
      state.bannerTimer = 1.5;
    }
  },
});

// ---------------------------------------------------------------------------
// 7. Thanh đếm số lần chết (UI) bất ngờ rơi xuống đè bẹp nhân vật
// ---------------------------------------------------------------------------
registerTrap({
  id: 'falling_hud',
  name: 'Bảng Chết Rơi Tự Do',
  category: 'ui',
  onUpdate(state: WorldState, dt: number) {
    const trap = state.fallingHud;
    if (!trap || !trap.active) return;
    const px = state.player.x + state.player.w / 2;

    if (!trap.triggered && px >= trap.triggerX) {
      trap.triggered = true;
      trap.warnTimer = 0.28;
      audio.playTrapSnap();
      state.bannerHint = 'Coi chừng cái bảng trên đầu!!';
      state.bannerTimer = 1.6;
    }

    if (trap.triggered && !trap.fallen) {
      if (trap.warnTimer > 0) {
        trap.warnTimer -= dt;
        trap.rot = Math.sin(state.time * 55) * 0.14;
      } else {
        trap.rot = Math.min(0.18, trap.rot + dt * 0.7);
        trap.vy += 2650 * dt;
        trap.y += trap.vy * dt;
        if (trap.y + trap.h >= 820) {
          trap.y = 820 - trap.h;
          trap.fallen = true;
          trap.vy = 0;
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.75);
          audio.playLand();
        }
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 8. Màn hình tự xoay ngược 180 độ hoặc lật gương trái/phải
// ---------------------------------------------------------------------------
registerTrap({
  id: 'flip_world',
  name: 'Thế Giới Lộn Ngược',
  category: 'camera',
  onUpdate(state: WorldState) {
    const px = state.player.x + state.player.w / 2;
    if (px > 1220) {
      if (state.targetCameraMirrorX !== -1) {
        state.bannerHint = 'LẬT GƯƠNG LUÔN NÈ!';
        state.bannerTimer = 1.6;
        audio.playGravityFlip();
      }
      state.targetCameraFlipDeg = 180;
      state.targetCameraMirrorX = -1;
    } else if (px > 520) {
      if (state.targetCameraFlipDeg !== 180) {
        state.bannerHint = 'ÚP NGƯỢC MÀN HÌNH 180°!';
        state.bannerTimer = 1.6;
        audio.playGravityFlip();
      }
      state.targetCameraFlipDeg = 180;
      state.targetCameraMirrorX = 1;
    } else {
      state.targetCameraFlipDeg = 0;
      state.targetCameraMirrorX = 1;
    }
  },
});

// ---------------------------------------------------------------------------
// 9. Nút "BỎ QUA MÀN NÀY" giả, bấm vào là thua ngay
// ---------------------------------------------------------------------------
registerTrap({
  id: 'fake_skip',
  name: 'Nút Bỏ Qua Giả',
  category: 'ui',
  onInit(state: WorldState) {
    state.fakeSkipVisible = true;
    state.fakeSkipTriggered = false;
  },
});

// ---------------------------------------------------------------------------
// 10. Pháo hoa bắn chúc mừng nhưng... bắn trúng làm nhân vật chết
// ---------------------------------------------------------------------------
registerTrap({
  id: 'firework_trap',
  name: 'Pháo Hoa Phản Chủ',
  category: 'goal',
  onGoalTouch(state: WorldState) {
    if (!state.fireworkTrapActive && state.player.fireworkSurvivedTimer <= 0) {
      state.fireworkTrapActive = true;
      state.fireworkTrapTimer = 2.6;
      state.bannerHint = 'KHOAN! NÉ PHÁO HOA ĐÃ!!';
      state.bannerTimer = 2.4;
      // Launch 4 cheeky fireworks (one homing directly at player!)
      state.fireworkRockets = [
        { x: state.goal.x - 160, y: 880, vx: -140, vy: -980, active: true, homing: true, life: 3.2, color: '#FF3B5C' },
        { x: state.goal.x + 210, y: 880, vx: -220, vy: -920, active: true, homing: true, life: 3.2, color: '#FACC15' },
        { x: state.goal.x - 360, y: 920, vx: 180, vy: -880, active: true, homing: false, life: 2.8, color: '#38BDF8' },
        { x: state.goal.x + 40, y: 920, vx: -90, vy: -1020, active: true, homing: true, life: 3.4, color: '#A855F7' },
      ];
      audio.playVictory();
      return 'ignore';
    }
    if (state.fireworkTrapActive && state.fireworkTrapTimer > 0) {
      return 'ignore';
    }
    return 'win';
  },
  onUpdate(state: WorldState, dt: number) {
    if (!state.fireworkTrapActive) return;
    state.fireworkTrapTimer -= dt;
    const pcx = state.player.x + state.player.w / 2;
    const pcy = state.player.y + state.player.h / 2;
    for (const r of state.fireworkRockets) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.homing) {
        const dx = pcx - r.x;
        const dy = pcy - r.y;
        const dist = Math.hypot(dx, dy) || 1;
        r.vx += (dx / dist) * 1450 * dt;
        r.vy += (dy / dist) * 1450 * dt;
        const spd = Math.hypot(r.vx, r.vy);
        const maxSpd = 610;
        if (spd > maxSpd) {
          r.vx = (r.vx / spd) * maxSpd;
          r.vy = (r.vy / spd) * maxSpd;
        }
      } else {
        r.vy += 420 * dt;
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (r.life <= 0) r.active = false;
    }
    if (state.fireworkTrapTimer <= 0) {
      state.player.fireworkSurvivedTimer = 1;
      state.fireworkRockets.forEach((r) => (r.active = false));
    }
  },
});

// ---------------------------------------------------------------------------
// 11. Hố gai siêu rộng -> phải chạy/nhảy ngược về phía sau màn hình
// ---------------------------------------------------------------------------
registerTrap({
  id: 'reverse_exit',
  name: 'Cửa Sau Lưng',
  category: 'meta',
  onInit(state: WorldState) {
    state.backWallWarning = true;
    state.bannerHint = 'Hố này ai mà nhảy qua nổi... thử quay lại xem?';
    state.bannerTimer = 3.2;
  },
});

// ---------------------------------------------------------------------------
// 12. Giả vờ lag/đứng hình 2 giây để người chơi bấm loạn xạ
// ---------------------------------------------------------------------------
registerTrap({
  id: 'fake_lag',
  name: 'Đóng Băng Giả Lag',
  category: 'meta',
  onUpdate(state: WorldState, dt: number, input: InputSnapshot) {
    const px = state.player.x + state.player.w / 2;
    if (!state.lagTriggered && !state.lagCleared && px > 690) {
      state.lagTriggered = true;
      state.lagFrozen = true;
      state.lagTimer = 1.8;
      state.lagMashCount = 0;
      audio.playTrapSnap();
    }
    if (state.lagFrozen) {
      state.lagTimer -= dt;
      if (input.jumpJustPressed) {
        state.lagMashCount += 1;
      }
      if (state.lagTimer <= 0) {
        state.lagFrozen = false;
        state.lagCleared = true;
        if (state.lagMashCount >= 2) {
          // Punish impatient button mashers by flinging them downward!
          state.player.vy = 560;
          state.player.vx = 680;
          state.bannerHint = 'Bấm loạn xạ là rớt hố ráng chịu!';
          state.bannerTimer = 2.0;
        } else {
          state.bannerHint = 'Bình tĩnh thế là giỏi!';
          state.bannerTimer = 1.5;
          state.player.jumpsLeft = state.player.maxJumps;
        }
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 13. Bầu trời rơi xuống từng mảng
// ---------------------------------------------------------------------------
registerTrap({
  id: 'falling_sky',
  name: 'Bầu Trời Sập Xuống',
  category: 'physics',
  onUpdate(state: WorldState, dt: number) {
    const px = state.player.x + state.player.w / 2;
    for (const chunk of state.skyChunks) {
      if (chunk.state === 'idle' && px >= chunk.triggerX) {
        chunk.state = 'warning';
        chunk.warnTimer = 0.28;
        audio.playTrapSnap();
      } else if (chunk.state === 'warning') {
        chunk.warnTimer -= dt;
        if (chunk.warnTimer <= 0) {
          chunk.state = 'falling';
          chunk.vy = 200;
        }
      } else if (chunk.state === 'falling') {
        chunk.vy += 2250 * dt;
        chunk.y += chunk.vy * dt;
        if (chunk.y + chunk.h >= 820) {
          chunk.y = 820 - chunk.h;
          chunk.state = 'landed';
          chunk.vy = 0;
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.45);
          audio.playLand();
        }
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 14. Nhân vật giống hệt mình chạy ngược lại đâm chết mình
// ---------------------------------------------------------------------------
registerTrap({
  id: 'evil_clone',
  name: 'Bản Sao Ác Quỷ',
  category: 'entity',
  onUpdate(state: WorldState, dt: number) {
    const clone = state.evilClone;
    if (!clone) return;
    const px = state.player.x + state.player.w / 2;
    if (!clone.triggered && px >= clone.triggerX) {
      clone.triggered = true;
      clone.active = true;
      state.bannerHint = 'Á Á! THẰNG NÀO GIỐNG MÌNH VẬY?!';
      state.bannerTimer = 2.0;
      audio.playTrapSnap();
    }
    if (clone.active) {
      clone.x += clone.vx * dt;
      clone.walkDist += Math.abs(clone.vx * dt);
      clone.vy += 2100 * dt;
      clone.y += clone.vy * dt;
      // Keep clone running on floor level
      if (clone.y + clone.h > 820) {
        clone.y = 820 - clone.h;
        clone.vy = 0;
        clone.onGround = true;
      }
      // Periodic hop to look feisty
      if (clone.onGround && clone.x < 1260 && clone.x > 1180) {
        clone.vy = -560;
        clone.onGround = false;
      }
      if (clone.x < -200) {
        clone.active = false;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 15. Cửa đích biến thành con quái vật há mồm nuốt chửng nhân vật
// ---------------------------------------------------------------------------
registerTrap({
  id: 'monster_door',
  name: 'Cửa Quái Vật',
  category: 'goal',
  onUpdate(state: WorldState, dt: number) {
    const g = state.goal;
    if (!g.isMonster) return;
    const dist = Math.hypot(state.player.x - g.x, state.player.y - g.y);
    if (dist < 380 && !g.monsterActive) {
      g.monsterActive = true;
      audio.playChomp();
      state.bannerHint = 'CỬA BIẾN THÀNH QUÁI VẬT! NHẢY QUA ĐẦU NÓ!';
      state.bannerTimer = 2.5;
    }
    const targetOpen = g.monsterActive ? 1 : 0;
    g.monsterOpen = (g.monsterOpen ?? 0) + (targetOpen - (g.monsterOpen ?? 0)) * Math.min(1, dt * 10);
  },
  onGoalTouch(state: WorldState) {
    const g = state.goal;
    const p = state.player;
    // Safe ONLY if landing on top of the monster door head (crown!)
    const landedOnHead = p.y + p.h <= g.y + 44 && p.vy >= -40;
    if (landedOnHead) {
      return 'win';
    }
    audio.playChomp();
    return 'die';
  },
});

// ---------------------------------------------------------------------------
// 16. Vũng nước trượt chân ngã dập mặt trượt xuống hố
// ---------------------------------------------------------------------------
registerTrap({
  id: 'puddle_slip',
  name: 'Vũng Nước Trượt Dập Mặt',
  category: 'floor',
  onUpdate(state: WorldState, dt: number) {
    const p = state.player;
    if (p.slipping) {
      p.slipTimer += dt;
      p.vx = 840;
      p.expression = 'scared';
      p.dizzyTimer = 0.5;
      p.scaleX = 1.45;
      p.scaleY = 0.55;
      if (p.slipTimer > 1.2) p.slipping = false;
    }
  },
});

// ---------------------------------------------------------------------------
// 17. Cánh cửa biến thành cái bồn cầu xả nước trôi mất
// ---------------------------------------------------------------------------
registerTrap({
  id: 'toilet_door',
  name: 'Cửa Bồn Cầu Xả Nước',
  category: 'goal',
  onUpdate(state: WorldState, dt: number) {
    const g = state.goal;
    if (g.morphsToToilet && !g.isToilet && Math.abs(state.player.x - g.x) < 340) {
      g.isToilet = true;
      audio.playHonk();
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.35);
      state.comicPopup = { text: 'BỒN CẦU?!', x: g.x + g.w / 2, y: g.y - 30, timer: 1.5, color: '#38BDF8' };
    }
    if ((g.toiletFlushTimer ?? 0) > 0) {
      g.toiletFlushTimer = (g.toiletFlushTimer ?? 0) - dt;
      state.player.flushSwirl += dt * 16;
    }
  },
  onGoalTouch(state: WorldState) {
    const g = state.goal;
    if (!g.isToilet) return 'win';
    // Jump onto the cistern lid / top flush handle to win safely!
    const landedOnTop = state.player.y + state.player.h <= g.y + 44 && state.player.vy >= -40;
    if (landedOnTop) return 'win';
    g.toiletFlushTimer = 0.8;
    audio.playFlush();
    return 'die';
  },
});

// ---------------------------------------------------------------------------
// 18. Bàn tay khổng lồ từ trời thò xuống búng bay
// ---------------------------------------------------------------------------
registerTrap({
  id: 'giant_hand',
  name: 'Bàn Tay Khổng Lồ Búng',
  category: 'entity',
  onUpdate(state: WorldState, dt: number) {
    const h = state.skyHand;
    if (!h || !h.active) return;
    if (!h.triggered && state.player.x >= h.triggerX) {
      h.triggered = true;
      h.phase = 'descend';
      h.timer = 0.28;
      audio.playHonk();
    }
    if (h.phase === 'descend') {
      h.y += 1850 * dt;
      if (h.y >= 620) {
        h.y = 620;
        h.phase = 'flick';
        h.timer = 0.35;
        audio.playFlick();
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.72);
      }
    } else if (h.phase === 'flick') {
      h.timer -= dt;
      h.x += 120 * dt;
      if (h.timer <= 0) h.phase = 'done';
    } else if (h.phase === 'done') {
      h.y -= 1400 * dt;
    }
  },
});

// ---------------------------------------------------------------------------
// 19. Ăn phải ớt cay -> đỏ mặt xì khói tai bay lên trời đụng gai
// ---------------------------------------------------------------------------
registerTrap({
  id: 'chili_pepper',
  name: 'Ớt Cay Xì Khói Tai',
  category: 'item',
  onUpdate(state: WorldState, dt: number) {
    const p = state.player;
    if (p.chiliRocket) {
      p.chiliTimer += dt;
      p.vy = -980;
      p.expression = 'scared';
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.45);
    }
  },
});

// ---------------------------------------------------------------------------
// 20. Nút NHẢY chạy trốn ngón tay ~4s rồi mới cho bấm
// ---------------------------------------------------------------------------
registerTrap({
  id: 'runaway_jump_btn',
  name: 'Nút Nhảy Bỏ Chạy',
  category: 'ui',
  onInit(state: WorldState) {
    state.runawayJumpActive = true;
    state.runawayJumpTimer = 4.0;
    state.runawayJumpX = 50;
    state.runawayJumpY = 72;
  },
  onUpdate(state: WorldState, dt: number) {
    if (state.runawayJumpActive && state.runawayJumpTimer > 0) {
      state.runawayJumpTimer = Math.max(0, state.runawayJumpTimer - dt);
    }
  },
});

// ---------------------------------------------------------------------------
// 21. Con chó nhỏ chạy theo sủa làm giật mình nhảy ngược
// ---------------------------------------------------------------------------
registerTrap({
  id: 'barking_dog',
  name: 'Chó Nhỏ Sủa Dọa',
  category: 'entity',
  onUpdate(state: WorldState, dt: number) {
    const d = state.dog;
    if (!d) return;
    if (!d.triggered && state.player.x >= d.triggerX) {
      d.triggered = true;
      d.active = true;
      audio.playBark();
      state.comicPopup = { text: 'GÂU GÂU!!', x: d.x, y: d.y - 45, timer: 1.4, color: '#FF4D5A' };
      // Startle player into a backwards hop!
      state.player.vx = -520;
      state.player.vy = -480;
      state.player.expression = 'scared';
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.4);
    }
    if (d.active) {
      d.x += d.vx * dt;
      d.walkDist += Math.abs(d.vx * dt);
      d.barkTimer += dt;
      if (d.barkTimer > 1.1) {
        d.barkTimer = 0;
        audio.playBark();
      }
      if (d.x < -150 || d.x > 2100) d.active = false;
    }
  },
});

// ---------------------------------------------------------------------------
// 22. Cúp điện đột ngột ("Quên đóng tiền điện"), bật lên đứng trên gai
// ---------------------------------------------------------------------------
registerTrap({
  id: 'blackout_spikes',
  name: 'Cúp Điện Đột Ngột',
  category: 'camera',
  onUpdate(state: WorldState, dt: number) {
    if (!state.blackoutTriggered && state.player.x > 520) {
      state.blackoutTriggered = true;
      state.blackoutActive = true;
      state.blackoutTimer = 1.45;
      state.blackoutText = 'QUÊN ĐÓNG TIỀN ĐIỆN';
      audio.playPowerCut();
    }
    if (state.blackoutActive) {
      state.blackoutTimer -= dt;
      if (state.blackoutTimer <= 0) {
        state.blackoutActive = false;
        audio.playTrapSnap();
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 23. Cửa mở ra bức tường gạch "Ngố lắm haha, mời đi lối khác"
// ---------------------------------------------------------------------------
registerTrap({
  id: 'brick_wall_door',
  name: 'Cửa Tường Gạch Troll',
  category: 'goal',
  onUpdate(state: WorldState) {
    const decoy = state.decoyDoor;
    if (decoy && !decoy.revealed && aabbOverlap(state.player, decoy)) {
      decoy.revealed = true;
      audio.playBonk();
      audio.playLaugh();
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.55);
      state.player.vx = -420;
      state.player.vy = -360;
      state.player.dizzyTimer = 0.9;
      state.comicPopup = {
        text: 'Ngố lắm haha, mời đi lối khác!',
        x: decoy.x + decoy.w / 2,
        y: decoy.y - 36,
        timer: 2.3,
        color: '#FFE169',
      };
    }
  },
});

// ---------------------------------------------------------------------------
// 24. Nhân vật béo phì dần theo bước đi rồi lăn xuống vực
// ---------------------------------------------------------------------------
registerTrap({
  id: 'growing_fat',
  name: 'Béo Phì Theo Bước Đi',
  category: 'physics',
  onInit(state: WorldState) {
    state.fatMode = true;
  },
  onUpdate(state: WorldState, dt: number) {
    const p = state.player;
    if (p.onGround && Math.abs(p.vx) > 60) {
      p.fatness = Math.min(1.65, p.fatness + dt * 0.62);
      if (p.fatness > 1.25 && Math.random() < dt * 2) {
        audio.playFart();
      }
    }
    if (p.fatness >= 1.62) {
      p.slipping = true;
      p.slipTimer = 0.2;
      p.vx = 680;
    }
  },
});

// ---------------------------------------------------------------------------
// 25. Giả vờ hết pin / sập nguồn đen màn hình 3s
// ---------------------------------------------------------------------------
registerTrap({
  id: 'fake_low_battery',
  name: 'Sập Nguồn Giả 3s',
  category: 'meta',
  onUpdate(state: WorldState, dt: number) {
    if (!state.lowBatteryTriggered && state.player.x > 620) {
      state.lowBatteryTriggered = true;
      state.lowBatteryActive = true;
      state.lowBatteryTimer = 2.8;
      audio.playPowerCut();
    }
    if (state.lowBatteryActive) {
      state.lowBatteryTimer -= dt;
      if (state.lowBatteryTimer <= 0) {
        state.lowBatteryActive = false;
        audio.playHonk();
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 26. Ăn đậu đánh rắm bay quá lố vào gai
// ---------------------------------------------------------------------------
registerTrap({
  id: 'fart_boost',
  name: 'Đánh Rắm Siêu Tốc',
  category: 'item',
  onUpdate(state: WorldState, dt: number) {
    const p = state.player;
    if (p.fartBlast) {
      p.fartTimer += dt;
      p.vx = 1080;
      p.expression = 'scared';
      if (p.fartTimer > 0.7) p.fartBlast = false;
    }
  },
});

// ---------------------------------------------------------------------------
// 27. Vỏ chuối quay xe bắn ngược lại
// ---------------------------------------------------------------------------
registerTrap({
  id: 'banana_peel',
  name: 'Vỏ Chuối Quay Xe',
  category: 'item',
});

// ---------------------------------------------------------------------------
// 28. Sàn CHIẾN THẮNG giả sập bẫy
// ---------------------------------------------------------------------------
registerTrap({
  id: 'fake_victory_floor',
  name: 'Sàn Thắng Giả',
  category: 'floor',
  onLand(state: WorldState, plat: Platform) {
    if (plat.kind === 'collapse' && !plat.collapsing) {
      plat.collapsing = true;
      plat.collapseTimer = 0.08;
      audio.playHonk();
      state.comicPopup = { text: 'MƠ ĐIIIII!', x: plat.x + plat.w / 2, y: plat.y - 40, timer: 1.5, color: '#FF4D5A' };
    }
  },
  onUpdate(state: WorldState, dt: number) {
    TRAP_LIBRARY['collapse_floor'].onUpdate?.(state, dt, {
      jumpJustPressed: false,
      jumpHeld: false,
      leftHeld: false,
      rightHeld: false,
      backClickTriggered: false,
    });
  },
});

// ---------------------------------------------------------------------------
// 29. Lò xo bắn vọt lên gai trần
// ---------------------------------------------------------------------------
registerTrap({
  id: 'spring_ceiling',
  name: 'Lò Xo Quá Tay',
  category: 'item',
});

// ---------------------------------------------------------------------------
// 30. Gối ngủ gây mê + đá lăn (Zzz)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'sleepy_nap',
  name: 'Buồn Ngủ Gục Ngã',
  category: 'item',
  onUpdate(state: WorldState, dt: number) {
    const p = state.player;
    if (p.sleepTimer > 0) {
      p.sleepTimer -= dt;
      p.vx = 0;
      p.expression = 'dead';
    }
  },
});

// ---------------------------------------------------------------------------
// 31. Nam châm hút về phía gai
// ---------------------------------------------------------------------------
registerTrap({
  id: 'magnet_spikes',
  name: 'Nam Châm Hút Gai',
  category: 'physics',
  onUpdate(state: WorldState, dt: number) {
    for (const prop of state.props) {
      if (prop.kind !== 'magnet') continue;
      const dist = Math.abs(state.player.x - prop.x);
      if (dist < 420 && state.player.y > 540) {
        state.player.vx += (prop.x > state.player.x ? 1 : -1) * 1050 * dt;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 32. Quạt máy thổi bay ngược
// ---------------------------------------------------------------------------
registerTrap({
  id: 'wind_fan',
  name: 'Quạt Thổi Ngược',
  category: 'physics',
  onUpdate(state: WorldState, dt: number) {
    const on = Math.sin(state.time * 2.2) > 0;
    for (const prop of state.props) {
      if (prop.kind !== 'fan') continue;
      prop.active = on;
      if (on && state.player.x > 400 && state.player.x < prop.x) {
        state.player.vx -= 1180 * dt;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 33. Thuốc thu nhỏ thành con kiến
// ---------------------------------------------------------------------------
registerTrap({
  id: 'tiny_player',
  name: 'Thu Nhỏ Tí Hon',
  category: 'item',
});

// ---------------------------------------------------------------------------
// 34. Chiếc giày khổng lồ giẫm bẹp
// ---------------------------------------------------------------------------
registerTrap({
  id: 'giant_boot',
  name: 'Giày Size 500',
  category: 'entity',
  onUpdate(state: WorldState, dt: number) {
    TRAP_LIBRARY['giant_hand'].onUpdate?.(state, dt, {
      jumpJustPressed: false,
      jumpHeld: false,
      leftHeld: false,
      rightHeld: false,
      backClickTriggered: false,
    });
  },
});

// ---------------------------------------------------------------------------
// 35. Hai cánh cửa song sinh (cửa trước nổ)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'clone_door',
  name: 'Cửa Song Sinh Giả',
  category: 'goal',
  onUpdate(state: WorldState) {
    const decoy = state.decoyDoor;
    if (decoy && !decoy.revealed && aabbOverlap(state.player, decoy)) {
      decoy.revealed = true;
      audio.playHonk();
      state.comicPopup = { text: 'CỬA GIẢ ĐÓ!', x: decoy.x + decoy.w / 2, y: decoy.y - 30, timer: 1.5, color: '#FF4D5A' };
    }
  },
});

// ---------------------------------------------------------------------------
// 36. Hộp quà thả đe sắt 100 tấn
// ---------------------------------------------------------------------------
registerTrap({
  id: 'confetti_anvil',
  name: 'Quà Tặng 100 Tấn',
  category: 'entity',
  onUpdate(state: WorldState, dt: number) {
    for (const prop of state.props) {
      if (prop.kind !== 'gift_anvil') continue;
      if (!prop.active && state.player.x > prop.x - 160) {
        prop.active = true;
        prop.vy = 200;
        audio.playTrapSnap();
      }
      if (prop.active && prop.y + prop.h < 820) {
        prop.vy = (prop.vy ?? 0) + 2500 * dt;
        prop.y += prop.vy * dt;
        if (prop.y + prop.h >= 820) {
          prop.y = 820 - prop.h;
          audio.playBonk();
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.72);
        }
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 37. Sàn băng siêu trơn
// ---------------------------------------------------------------------------
registerTrap({
  id: 'ice_slide',
  name: 'Sàn Băng Siêu Trơn',
  category: 'physics',
  onInit(state: WorldState) {
    state.iceMode = true;
  },
});

// ---------------------------------------------------------------------------
// 38. Trạm thu phí 500k chặn cầu
// ---------------------------------------------------------------------------
registerTrap({
  id: 'tax_collector',
  name: 'Thu Phí Qua Cầu',
  category: 'floor',
  onUpdate(state: WorldState) {
    for (const prop of state.props) {
      if (prop.kind !== 'toll') continue;
      if (aabbOverlap(state.player, prop)) {
        state.player.x = prop.x - state.player.w - 4;
        state.player.vx = -220;
        audio.playHonk();
        state.comicPopup = { text: 'NỘP 500K RỒI QUA!', x: prop.x + 20, y: prop.y - 30, timer: 1.4, color: '#FFE169' };
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 39. Cửa đích nhảy tưng tưng
// ---------------------------------------------------------------------------
registerTrap({
  id: 'bouncing_goal',
  name: 'Cửa Nhảy Pogo',
  category: 'goal',
  onUpdate(state: WorldState) {
    if (state.goal.bounces) {
      state.goal.y = state.goal.baseY - Math.abs(Math.sin(state.time * 3.1)) * 220;
    }
  },
});

// ---------------------------------------------------------------------------
// 40. Gai xốp mềm xèo (vô hại!)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'fake_spikes',
  name: 'Gai Xốp Mềm Xèo',
  category: 'spike',
  onInit(state: WorldState) {
    state.foamSpikes = true;
  },
});

// ---------------------------------------------------------------------------
// 41. Động đất sập cầu giữa
// ---------------------------------------------------------------------------
registerTrap({
  id: 'quake_floor',
  name: 'Động Đất Rung Lắc',
  category: 'floor',
  onUpdate(state: WorldState, dt: number) {
    if (state.player.x > 400) {
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.25 + Math.sin(state.time * 18) * 0.1);
    }
    TRAP_LIBRARY['collapse_floor'].onUpdate?.(state, dt, {
      jumpJustPressed: false,
      jumpHeld: false,
      leftHeld: false,
      rightHeld: false,
      backClickTriggered: false,
    });
  },
});

// ---------------------------------------------------------------------------
// 42. Đảo ngược hướng chạy
// ---------------------------------------------------------------------------
registerTrap({
  id: 'reverse_controls',
  name: 'Đảo Ngược Hướng',
  category: 'physics',
  onInit(state: WorldState) {
    state.reversedRun = true;
  },
});

// ---------------------------------------------------------------------------
// 43. Bong bóng xà phòng nhốt bay lên trần
// ---------------------------------------------------------------------------
registerTrap({
  id: 'bubble_trap',
  name: 'Bong Bóng Bay Lên',
  category: 'item',
  onUpdate(state: WorldState, dt: number, input: InputSnapshot) {
    const p = state.player;
    if (p.inBubble) {
      p.bubbleTimer -= dt;
      p.vy = -210;
      if (input.jumpJustPressed) {
        p.inBubble = false;
        p.vy = -520;
        audio.playBonk();
      } else if (p.bubbleTimer <= 0) {
        p.inBubble = false;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 44. Biển CẤM NHẢY (càng cấm càng phải nhảy)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'mirror_twin_sign',
  name: 'Biển Cấm Nhảy',
  category: 'meta',
});

// ---------------------------------------------------------------------------
// 45. Cửa đích rơi từ trên trời xuống
// ---------------------------------------------------------------------------
registerTrap({
  id: 'falling_door',
  name: 'Cửa Rơi Tự Do',
  category: 'goal',
  onUpdate(state: WorldState, dt: number) {
    const g = state.goal;
    if (g.dropsDown && !g.dropped && state.player.x > g.x - 360) {
      g.vy = (g.vy ?? 0) + 2100 * dt;
      g.y += g.vy * dt;
      if (g.y >= 675) {
        g.y = 675;
        g.dropped = true;
        g.vy = 0;
        audio.playLand();
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.7);
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 46. Miếng Pizza cám dỗ -> béo nổ
// ---------------------------------------------------------------------------
registerTrap({
  id: 'pizza_trap',
  name: 'Pizza Cám Dỗ',
  category: 'item',
  onUpdate(state: WorldState, dt: number) {
    TRAP_LIBRARY['inflate_coin'].onUpdate?.(state, dt, {
      jumpJustPressed: false,
      jumpHeld: false,
      leftHeld: false,
      rightHeld: false,
      backClickTriggered: false,
    });
  },
});

// ---------------------------------------------------------------------------
// 47. Đèn vũ trường quay cuồng
// ---------------------------------------------------------------------------
registerTrap({
  id: 'disco_flash',
  name: 'Đèn Vũ Trường',
  category: 'camera',
  onInit(state: WorldState) {
    state.discoMode = true;
  },
  onUpdate(state: WorldState) {
    for (const p of state.platforms) {
      if (p.kind === 'moving' && p.moveAmpY) {
        p.y = p.baseY + Math.sin(state.time * (p.moveSpeed ?? 3) + (p.phase ?? 0)) * p.moveAmpY;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 48. Tường kính vô hình cốc đầu
// ---------------------------------------------------------------------------
registerTrap({
  id: 'invisible_wall_bonk',
  name: 'Tường Kính Vô Hình',
  category: 'floor',
  onUpdate(state: WorldState) {
    for (const prop of state.props) {
      if (prop.kind !== 'glass_wall') continue;
      if (aabbOverlap(state.player, prop)) {
        state.player.x = prop.x - state.player.w - 6;
        state.player.vx = -360;
        state.player.dizzyTimer = 0.85;
        audio.playBonk();
        state.comicPopup = { text: 'BỐP!! Kính sạch quá!', x: prop.x, y: prop.y + 40, timer: 1.4, color: '#38BDF8' };
      }
    }
  },
});

// ---------------------------------------------------------------------------
// 49. Mèo đuổi laser vồ ngang (ngồi thấp/không nhảy để né!)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'cat_laser',
  name: 'Mèo Đuổi Tia Laser',
  category: 'entity',
  onUpdate(state: WorldState, dt: number) {
    const paw = state.skyHand;
    if (!paw || !paw.active) return;
    if (!paw.triggered && state.player.x >= paw.triggerX) {
      paw.triggered = true;
      paw.phase = 'flick';
      audio.playHonk();
      state.comicPopup = { text: 'MEOOW!!', x: 1620, y: 510, timer: 1.3, color: '#FF6B9D' };
    }
    if (paw.phase === 'flick') {
      paw.x -= 1260 * dt;
      if (paw.x < -300) paw.phase = 'done';
    }
  },
});

// ---------------------------------------------------------------------------
// 50. Đại tiệc troll cuối (nút skip giả + cửa gạch + cửa boss)
// ---------------------------------------------------------------------------
registerTrap({
  id: 'grand_troll_finale',
  name: 'Đại Tiệc Troll',
  category: 'goal',
  onInit(state: WorldState) {
    state.fakeSkipVisible = true;
  },
  onUpdate(state: WorldState, dt: number) {
    TRAP_LIBRARY['brick_wall_door'].onUpdate?.(state, dt, {
      jumpJustPressed: false,
      jumpHeld: false,
      leftHeld: false,
      rightHeld: false,
      backClickTriggered: false,
    });
    TRAP_LIBRARY['monster_door'].onUpdate?.(state, dt, {
      jumpJustPressed: false,
      jumpHeld: false,
      leftHeld: false,
      rightHeld: false,
      backClickTriggered: false,
    });
  },
  onGoalTouch(state: WorldState) {
    return TRAP_LIBRARY['monster_door'].onGoalTouch?.(state) ?? 'win';
  },
});

// Register Levels 51-100 physics, UI-breaking, psychological & boss traps
for (const mod of buildTraps51To100()) {
  registerTrap(mod);
}

// Register Levels 101-150 stealth betrayal & plot-twist traps
for (const mod of buildTraps101To150()) {
  registerTrap(mod);
}

// Register Levels 151-200 physics-breaking & grand finale traps
for (const mod of buildTraps151To200()) {
  registerTrap(mod);
}

// Helper used by main engine for checking entity hazards
export function checkEntityHazardCollisions(state: WorldState, ctx: TrapRuntimeContext): boolean {
  const p = state.player;
  const pHit = insetRect(p, 11, 8);

  // 1. Spikes (skip if foamSpikes! Forgiving ~75% core hitbox!)
  if (!state.foamSpikes) {
    for (const sp of state.spikes) {
      if (sp.extend < 0.35) continue;
      const activeH = sp.h * sp.extend;
      const rawRect =
        sp.dir === 'down'
          ? { x: sp.x, y: sp.y, w: sp.w, h: activeH }
          : { x: sp.x, y: sp.y + sp.h - activeH, w: sp.w, h: activeH };
      const spRect = shrinkRect(rawRect, HAZARD_HITBOX_SCALE);
      if (aabbOverlap(pHit, spRect)) {
        ctx.killPlayer(state.blackoutTriggered ? 'blackout' : p.chiliRocket ? 'chili' : p.fartBlast ? 'fart' : 'spike');
        return true;
      }
    }
  } else {
    for (const sp of state.spikes) {
      if (aabbOverlap(pHit, sp)) {
        state.comicPopup = { text: 'Gai xốp êm ru!', x: sp.x + 20, y: sp.y - 30, timer: 1.0, color: '#4ADE80' };
      }
    }
  }

  // 2. Coins (inflate troll!)
  for (const c of state.coins) {
    if (c.collected) continue;
    if (aabbOverlap(pHit, c)) {
      c.collected = true;
      if (c.trollInflate) {
        p.inflating = true;
        p.inflateTimer = 0;
        audio.playCoinInflate();
      } else {
        ctx.spawnBurst(c.x + c.w / 2, c.y + c.h / 2, '#FFD43B', 14);
      }
    }
  }

  // Check inflate pop
  if (p.inflating && p.inflateTimer >= 0.72) {
    ctx.killPlayer('inflate');
    return true;
  }

  // 3. New Comedy Props (Levels 16-50, 75% forgiving hitbox on anvil)
  for (const prop of state.props) {
    if (prop.used) continue;
    if (prop.kind === 'gift_anvil' && prop.active && aabbOverlap(pHit, shrinkRect(prop, HAZARD_HITBOX_SCALE))) {
      ctx.killPlayer('anvil');
      return true;
    }
    if (!aabbOverlap(pHit, prop)) continue;
    switch (prop.kind) {
      case 'puddle':
        if (!p.slipping) {
          p.slipping = true;
          p.slipTimer = 0;
          audio.playBananaSlip();
          state.comicPopup = { text: 'Á TRƯỢT!!', x: p.x + 25, y: p.y - 35, timer: 1.1, color: '#38BDF8' };
        }
        break;
      case 'banana':
        prop.used = true;
        p.vx = -980;
        p.vy = -520;
        p.dizzyTimer = 1.0;
        audio.playBananaSlip();
        state.comicPopup = { text: 'VÈO!!', x: prop.x, y: prop.y - 40, timer: 1.1, color: '#FACC15' };
        break;
      case 'chili':
        prop.used = true;
        p.chiliRocket = true;
        p.chiliTimer = 0;
        audio.playFart();
        state.comicPopup = { text: 'CAY QUÁÁÁ!!', x: p.x, y: p.y - 40, timer: 1.3, color: '#FF3B5C' };
        break;
      case 'bean':
        prop.used = true;
        p.fartBlast = true;
        p.fartTimer = 0;
        audio.playFart();
        state.comicPopup = { text: 'BÙM PẸTTTT!', x: p.x, y: p.y - 30, timer: 1.2, color: '#4ADE80' };
        break;
      case 'pizza':
        prop.used = true;
        p.inflating = true;
        p.inflateTimer = 0.25;
        audio.playFart();
        state.comicPopup = { text: 'NGON QUÁ NỔ LUÔN!', x: p.x, y: p.y - 40, timer: 1.2, color: '#F97316' };
        break;
      case 'pillow':
        prop.used = true;
        p.sleepTimer = 1.2;
        audio.playPowerCut();
        state.comicPopup = { text: 'Zzz... ngáy khò khò', x: p.x, y: p.y - 45, timer: 1.3, color: '#A855F7' };
        break;
      case 'potion_shrink':
        prop.used = true;
        p.shrunk = true;
        audio.playHonk();
        state.comicPopup = { text: 'Bé tí luôn!', x: p.x, y: p.y - 35, timer: 1.2, color: '#A855F7' };
        break;
      case 'bubble':
        prop.used = true;
        p.inBubble = true;
        p.bubbleTimer = 2.8;
        audio.playJump('blob', true);
        break;
      case 'spring':
        if (!state.meta) state.meta = {};
        if (prop.label === 'anti_jump_bypass') {
          state.meta.timerA = 1.15;
          state.meta.springGraceTimer = 0.85;
          p.vy = -1020;
          audio.playJump('blob', true);
          state.comicPopup = { text: 'LÒ XO BÍ MẬT! VÈO!', x: prop.x + 40, y: prop.y - 36, timer: 1.2, color: '#4ADE80' };
        } else {
          state.meta.springGraceTimer = 0.65;
          p.vy = -1480;
          audio.playHonk();
          state.comicPopup = { text: 'BOINGGGG!', x: prop.x + 30, y: prop.y - 30, timer: 1.0, color: '#FF4D5A' };
        }
        break;
      default:
        break;
    }
  }

  // 4. Giant Hand / Boot / Cat Paw (Stages 18, 34, 49 — forgiving 75% hitbox)
  if (state.skyHand && state.skyHand.triggered && state.skyHand.phase !== 'done') {
    const h = state.skyHand;
    const rawHr =
      h.kind === 'cat_paw'
        ? { x: h.x - 10, y: h.y - 20, w: 180, h: 120 }
        : h.kind === 'boot'
          ? { x: h.x - 65, y: h.y - 110, w: 150, h: 140 }
          : { x: h.x - 60, y: h.y - 80, w: 130, h: 130 };
    if (aabbOverlap(pHit, shrinkRect(rawHr, HAZARD_HITBOX_SCALE))) {
      ctx.killPlayer(h.kind === 'cat_paw' ? 'cat' : h.kind === 'boot' ? 'boot' : 'hand');
      return true;
    }
  }

  // 5. Decoy Door Explosion (Stage 35)
  if (state.decoyDoor && state.decoyDoor.kind === 'boom' && state.decoyDoor.revealed && aabbOverlap(pHit, shrinkRect(state.decoyDoor, HAZARD_HITBOX_SCALE))) {
    ctx.killPlayer('brick');
    return true;
  }

  // 6. Falling HUD trap (Stage 7)
  if (state.fallingHud && state.fallingHud.triggered && state.fallingHud.warnTimer <= 0 && !state.fallingHud.fallen) {
    if (aabbOverlap(pHit, shrinkRect(state.fallingHud, HAZARD_HITBOX_SCALE))) {
      ctx.killPlayer('hud_crush');
      return true;
    }
  }

  // 7. Falling Sky chunks (Stage 13)
  for (const chunk of state.skyChunks) {
    if (chunk.state === 'falling' || chunk.state === 'landed') {
      if (aabbOverlap(pHit, shrinkRect(chunk, HAZARD_HITBOX_SCALE))) {
        ctx.killPlayer('sky');
        return true;
      }
    }
  }

  // 8. Evil clone (Stage 14)
  if (state.evilClone && state.evilClone.active) {
    if (aabbOverlap(pHit, shrinkRect(state.evilClone, HAZARD_HITBOX_SCALE))) {
      ctx.killPlayer('clone');
      return true;
    }
  }

  // 9. Rogue fireworks (Stage 10)
  for (const r of state.fireworkRockets) {
    if (!r.active) continue;
    const rr = shrinkRect({ x: r.x - 16, y: r.y - 16, w: 32, h: 32 }, HAZARD_HITBOX_SCALE);
    if (aabbOverlap(pHit, rr)) {
      r.active = false;
      ctx.spawnBurst(r.x, r.y, r.color, 26);
      ctx.killPlayer('firework');
      return true;
    }
  }

  if (checkExtendedHazards(state, ctx)) {
    return true;
  }

  return false;
}
