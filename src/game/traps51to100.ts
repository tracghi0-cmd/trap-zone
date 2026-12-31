import { audio } from './audio';
import { aabbOverlap, HAZARD_HITBOX_SCALE, insetRect, shrinkRect, TRAP_SPEED_SCALE } from './physics';
import type { InputSnapshot, TrapModule, WorldState } from './types';

export interface ExtendedTrapRuntimeContext {
  killPlayer: (cause: string) => void;
  winStage: () => void;
  spawnBurst: (x: number, y: number, color: string, count: number) => void;
}

function ensureMeta(state: WorldState) {
  if (!state.meta) state.meta = {};
  return state.meta;
}

/** Shared initializer for both Màn 42 (id 147) and Màn 161 (id 82) Traffic Light Troll stages. */
export function initTrafficLightTroll(s: WorldState): void {
  const m = ensureMeta(s);
  m.trafficLight = {
    color: 'green',
    timer: 3.0,
    grace: 0,
    duration: 3.0,
    nearDoorTrollDone: false,
    isNearDoorTroll: false,
    lightningTimer: 0,
    lightningX: s.player.x + s.player.w / 2,
    lightningY: s.player.y + s.player.h,
    violatedInput: false,
    lastBeepSec: 3,
  };
  m.uiTroll = { kind: 'traffic_badge', light: 'green', lightTimer: 3.0 };
}

/** Shared updater for Traffic Light Troll — 3s Green (last 0.45s Yellow warning) / 3s Red + 1.0s near-door fake-out. */
export function updateTrafficLightTroll(s: WorldState, scaledDt: number, input?: InputSnapshot): void {
  const m = ensureMeta(s);
  if (!m.trafficLight) {
    initTrafficLightTroll(s);
  }
  const tl = m.trafficLight!;
  // Convert trap-scaled dt back to real seconds so the cycle feels crisp at 3s / 3s / 1s
  const dt = Math.min(0.08, Math.max(0, scaledDt / TRAP_SPEED_SCALE));

  if ((tl.lightningTimer ?? 0) > 0) {
    tl.lightningTimer = Math.max(0, (tl.lightningTimer ?? 0) - dt);
  }

  // Near-door troll surprise: flashes Red for 1.0s right before touching the goal door!
  if (!tl.nearDoorTrollDone && tl.color !== 'red' && s.player.x >= s.goal.x - 290) {
    tl.nearDoorTrollDone = true;
    tl.isNearDoorTroll = true;
    tl.color = 'red';
    tl.timer = 1.0;
    tl.duration = 1.0;
    tl.grace = 0.42;
    tl.violatedInput = false;
    audio.playSiren();
    s.comicPopup = {
      text: 'PHANH GẤP! ĐÈN ĐỎ!',
      x: Math.min(1650, Math.max(260, s.player.x + 28)),
      y: Math.max(260, s.player.y - 48),
      timer: 1.05,
      color: '#EF4444',
    };
  } else {
    tl.timer -= dt;
    if (tl.color === 'green' && tl.timer <= 0.45 && tl.timer > 0) {
      tl.color = 'yellow';
      audio.playSlotTick();
    } else if (tl.timer <= 0) {
      if (tl.color === 'green' || tl.color === 'yellow') {
        tl.color = 'red';
        tl.timer = 3.0;
        tl.duration = 3.0;
        tl.grace = 0.55;
        tl.isNearDoorTroll = false;
        tl.violatedInput = false;
        audio.playSiren();
      } else {
        tl.color = 'green';
        tl.timer = 3.0;
        tl.duration = 3.0;
        tl.grace = 0;
        tl.isNearDoorTroll = false;
        tl.violatedInput = false;
        audio.playSlotTick();
      }
    }
  }

  if (tl.color === 'red') {
    tl.grace = Math.max(0, tl.grace - dt);
    if (tl.grace <= 0 && input) {
      const activelyMoving =
        Boolean(input.leftHeld || input.rightHeld || input.jumpJustPressed || input.jumpHeld);
      if (activelyMoving) {
        tl.violatedInput = true;
      }
    }
  }

  if (!m.uiTroll || m.uiTroll.kind !== 'traffic_badge') {
    m.uiTroll = { kind: 'traffic_badge', light: tl.color, lightTimer: Math.max(0, tl.timer) };
  } else {
    m.uiTroll.light = tl.color;
    m.uiTroll.lightTimer = Math.max(0, tl.timer);
  }
}

export function buildTraps51To100(): TrapModule[] {
  const list: TrapModule[] = [];
  const add = (mod: TrapModule) => list.push(mod);

  // 51: Trọng lực ngang kéo sang phải khi nhảy lên
  add({
    id: 'horizontal_gravity',
    name: 'Trọng Lực Ngang',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).horizontalGravity = true;
    },
    onUpdate(s, dt) {
      const p = s.player;
      if (!p.onGround && p.y < 700) {
        p.vx += 1350 * dt;
        if (Math.random() < dt * 2.5) {
          s.comicPopup = { text: 'HÚT NGANG!!', x: p.x + 28, y: p.y - 30, timer: 0.7, color: '#38BDF8' };
        }
      }
    },
  });

  // 52: SUPERHOT Troll — thời gian / tên lửa chạy nhanh khi bạn chạy
  add({
    id: 'time_freeze_step',
    name: 'Thời Gian Dừng',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).superhotMode = true;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const moving = Math.abs(s.player.vx) > 40 || !s.player.onGround;
      const scale = moving ? 1.0 : 0.14;
      for (const h of m.hazards ?? []) {
        if (!h.active) continue;
        h.x += h.vx * dt * scale;
        h.y += h.vy * dt * scale;
        if (h.x < -120) h.active = false;
      }
    },
  });

  // 53: Sàn nảy vô cực như nệm nhún
  add({
    id: 'trampoline_floor',
    name: 'Sàn Nảy Vô Cực',
    category: 'floor',
    onInit(s) {
      ensureMeta(s).trampolineFloor = true;
    },
    onLand(s) {
      const p = s.player;
      if (p.x < 1380) {
        p.vy = -1080;
        p.onGround = false;
        p.scaleX = 0.68;
        p.scaleY = 1.42;
        audio.playJump('blob', true);
        s.comicPopup = { text: 'BOING!', x: p.x + 28, y: p.y - 20, timer: 0.6, color: '#4ADE80' };
      }
    },
  });

  // 54: Nặng 10 tấn — chạm mạnh làm nứt sập sàn
  add({
    id: 'super_heavy_jump',
    name: 'Nặng 10 Tấn',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).heavyGravity = true;
    },
    onLand(s, plat) {
      if (plat.kind === 'collapse' && !plat.collapsing) {
        plat.collapsing = true;
        plat.collapseTimer = 0.18;
        s.shakeTrauma = Math.max(s.shakeTrauma, 0.72);
        audio.playBonk();
        s.comicPopup = { text: 'RẦMM!! 10 TẤN', x: plat.x + plat.w / 2, y: plat.y - 36, timer: 0.9, color: '#F97316' };
      }
    },
    onUpdate(s, dt) {
      for (const p of s.platforms) {
        if (p.collapsing && !p.collapsed) {
          p.collapseTimer = (p.collapseTimer ?? 0.2) - dt;
          if (p.collapseTimer <= 0) {
            p.collapsed = true;
            p.vy = 180;
          }
        } else if (p.collapsed) {
          p.vy = (p.vy ?? 0) + 1900 * dt;
          p.y += p.vy * dt;
        }
      }
    },
  });

  // 55: Mất trọng lực vũ trụ (nhảy phát bay chạm gai trần!)
  add({
    id: 'moon_zero_g',
    name: 'Mất Trọng Lực',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).moonZeroG = true;
    },
    onJump(s) {
      s.player.vy = -520;
      s.comicPopup = { text: 'Bay mất tiêu!', x: s.player.x + 24, y: s.player.y - 30, timer: 0.8, color: '#38BDF8' };
    },
  });

  // 56: Dây thun trói chân kéo bật ngược lại xuất phát rồi cửa tiến lại gần
  add({
    id: 'rubber_band_leash',
    name: 'Dây Thun Trói Chân',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).rubberBand = { triggered: false, anchorX: 165, timer: 0 };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const rb = m.rubberBand!;
      if (!rb.triggered && s.player.x > 1180) {
        rb.triggered = true;
        rb.timer = 0.7;
        audio.playSlipperWhoosh();
        s.player.vx = -1350;
        s.player.vy = -420;
        s.goal.x = 760;
        s.goal.baseX = 760;
        s.shakeTrauma = Math.max(s.shakeTrauma, 0.65);
        s.comicPopup = { text: 'TƯNGGG! VỀ VẠCH CŨ!', x: s.player.x, y: s.player.y - 40, timer: 1.5, color: '#FACC15' };
      }
      if (rb.timer > 0) rb.timer -= dt;
    },
  });

  // 57: Thế giới bập bênh nghiêng theo vị trí nhân vật
  add({
    id: 'tilt_seesaw_world',
    name: 'Thế Giới Bập Bênh',
    category: 'camera',
    onInit(s) {
      const m = ensureMeta(s);
      m.tiltWorld = true;
      m.tiltDeg = 0;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const ratio = (s.player.x - 960) / 960;
      const targetDeg = ratio * 14;
      s.targetCameraFlipDeg = targetDeg;
      m.tiltDeg = targetDeg;
      if (ratio > 0.1) s.player.vx += 420 * dt;
    },
  });

  // 58: Hòn đá nhỏ hóa tảng đá Indiana Jones lăn đuổi sát mông
  add({
    id: 'giant_boulder_chase',
    name: 'Đá Lăn Indiana',
    category: 'entity',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      for (const h of m.hazards ?? []) {
        if (h.kind !== 'boulder') continue;
        if (!h.triggered && s.player.x >= (h.triggerX ?? 420)) {
          h.triggered = true;
          h.active = true;
          audio.playBonk();
          s.shakeTrauma = Math.max(s.shakeTrauma, 0.65);
          s.comicPopup = { text: 'CHẠY LẸEE!!', x: h.x + 60, y: h.y - 40, timer: 1.4, color: '#FF4D5A' };
        }
        if (h.active) {
          h.x += h.vx * dt;
          h.rot = (h.rot ?? 0) + dt * 6;
          if (h.x > 2100) h.active = false;
        }
      }
    },
  });

  // 59: Vòng lặp cổng dịch chuyển (lần 1 rơi từ trời xuống lại trước đích!)
  add({
    id: 'portal_loop_fall',
    name: 'Vòng Lặp Cổng',
    category: 'goal',
    onInit(s) {
      ensureMeta(s).portalLoopDone = false;
    },
    onGoalTouch(s) {
      const m = ensureMeta(s);
      if (!m.portalLoopDone) {
        m.portalLoopDone = true;
        s.player.x = 760;
        s.player.y = 140;
        s.player.vy = 220;
        s.player.dizzyTimer = 1.0;
        audio.playGravityFlip();
        s.comicPopup = { text: 'Ủa?! Đi lại lần nữa!', x: 780, y: 120, timer: 1.6, color: '#A855F7' };
        return 'ignore';
      }
      return 'win';
    },
  });

  // 60: Cầu thang cuốn chạy ngược
  add({
    id: 'stairs_to_hell',
    name: 'Thang Cuốn Ngược',
    category: 'floor',
    onInit(s) {
      ensureMeta(s).conveyorPush = -225;
    },
    onUpdate(s, dt) {
      if (s.player.onGround && s.player.x > 360 && s.player.x < 1420) {
        s.player.x += (ensureMeta(s).conveyorPush ?? -225) * dt;
      }
    },
  });

  // 61: Lag xuyên tường ngẫu nhiên (rơi tuột qua sàn mỏng!)
  add({
    id: 'ghost_phase_shift',
    name: 'Lag Xuyên Sàn',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).ghostPhase = { timer: 1.6, active: false };
    },
    onUpdate(s, dt) {
      const gp = ensureMeta(s).ghostPhase!;
      gp.timer -= dt;
      if (gp.timer <= 0) {
        gp.active = !gp.active;
        gp.timer = gp.active ? 0.55 : 1.75;
        if (gp.active) {
          audio.playErrorBeep();
          s.comicPopup = { text: 'LAG XUYÊN VẬT THỂ!', x: s.player.x + 28, y: s.player.y - 36, timer: 0.7, color: '#A855F7' };
        }
      }
    },
  });

  // 62: Vùng cấm bay — nhảy tay trong vùng tím bị đè bẹp, đi bộ vào lò xo bí mật sẽ phóng qua an toàn!
  add({
    id: 'anti_jump_zone',
    name: 'Vùng Cấm Bay',
    category: 'physics',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if ((m.timerA ?? 0) > 0) {
        m.timerA = Math.max(0, (m.timerA ?? 0) - dt);
        return;
      }
      const z = m.antiJumpZone;
      if (!z) return;
      if (aabbOverlap(s.player, z) && !s.player.onGround && s.player.vy < 0) {
        s.player.vy = 1480;
        s.player.scaleX = 1.45;
        s.player.scaleY = 0.45;
        audio.playBonk();
        s.comicPopup = { text: 'CẤM BAY!', x: s.player.x + 28, y: s.player.y - 24, timer: 0.9, color: '#A855F7' };
      }
    },
  });

  // 63: Thu nhỏ màn hình như tivi cũ 3s rồi trở lại
  add({
    id: 'shrinking_world_zoom',
    name: 'Thu Nhỏ Thế Giới',
    category: 'camera',
    onInit(s) {
      const m = ensureMeta(s);
      m.zoomScale = 1;
      m.targetZoomScale = 1;
      m.timerA = 0;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (s.player.x > 460 && !m.flagA) {
        m.flagA = true;
        m.targetZoomScale = 0.42;
        m.timerA = 2.6;
        audio.playHonk();
        s.comicPopup = { text: 'Ơ?! Tivi thu nhỏ!', x: s.player.x, y: s.player.y - 50, timer: 1.5, color: '#38BDF8' };
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        if (m.timerA! <= 0) m.targetZoomScale = 1;
      }
      m.zoomScale = (m.zoomScale ?? 1) + ((m.targetZoomScale ?? 1) - (m.zoomScale ?? 1)) * Math.min(1, dt * 6);
    },
  });

  // 64: Sàn lượng tử — nhảy 1 lần đảo hiện/ẩn sàn xanh & đỏ
  add({
    id: 'quantum_platforms',
    name: 'Sàn Lượng Tử',
    category: 'floor',
    onInit(s) {
      const m = ensureMeta(s);
      m.quantumToggle = true;
      m.quantumPhase = 0;
      applyQuantumPlatforms(s, 0);
    },
    onJump(s) {
      const m = ensureMeta(s);
      m.quantumPhase = m.quantumPhase === 0 ? 1 : 0;
      applyQuantumPlatforms(s, m.quantumPhase);
      audio.playSlotTick();
    },
  });

  // 65: Gió bão thổi ngược + mưa xiên
  add({
    id: 'sideways_rain_push',
    name: 'Gió Bão Thổi Bay',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).windForce = -320;
    },
    onUpdate(s, dt) {
      s.player.vx += (ensureMeta(s).windForce ?? -320) * dt * (s.player.onGround ? 0.5 : 1.0);
    },
  });

  // 66: Quảng cáo giả chen ngang — nút X giả nổ, nút X tí hon góc dưới mới thật
  add({
    id: 'fake_ad_popup',
    name: 'Quảng Cáo Chen Ngang',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'fake_ad', timer: 4.5, dismissed: false };
    },
    onUpdate(s, dt) {
      const ui = ensureMeta(s).uiTroll;
      if (ui && !ui.dismissed && (ui.timer ?? 0) > 0) {
        ui.timer = Math.max(0, (ui.timer ?? 0) - dt);
        if (ui.timer === 0) ui.dismissed = true;
      }
    },
  });

  // 67: Chiến thắng giả "QUA MÀN 67! TIẾP TỤC" — đừng bấm, chạy thẳng vào cửa thật!
  add({
    id: 'fake_win_modal',
    name: 'Chiến Thắng Giả',
    category: 'ui',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 640) {
        m.flagA = true;
        m.uiTroll = { kind: 'fake_win', title: 'QUA MÀN 67 / 100!', subtitle: 'Chúc mừng bạn quá giỏi!' };
        audio.playVictory();
      }
    },
  });

  // 68: Màn hình xanh BSOD "LỖI: NÃO_NGƯỜI_CHƠI.EXE"
  add({
    id: 'fake_settings_crash',
    name: 'Màn Hình Xanh BSOD',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 520) {
        m.flagA = true;
        m.timerA = 2.0;
        m.uiTroll = { kind: 'bsod', progress: 0 };
        audio.playErrorBeep();
      }
      if (m.uiTroll?.kind === 'bsod' && !m.uiTroll.dismissed) {
        m.timerA = Math.max(0, (m.timerA ?? 0) - dt);
        m.uiTroll.progress = Math.min(100, Math.round((1 - m.timerA / 2.0) * 100));
        if (m.timerA <= 0) m.uiTroll.dismissed = true;
      }
    },
  });

  // 69: Thanh âm lượng là cây cầu (kéo slider để đẩy cầu qua hố!)
  add({
    id: 'ui_slider_bridge',
    name: 'Thanh Trượt Cây Cầu',
    category: 'ui',
    onInit(s) {
      const m = ensureMeta(s);
      m.sliderBridgeVal = 0;
      m.uiTroll = { kind: 'slider_bridge', sliderVal: 0 };
    },
    onUpdate(s) {
      const m = ensureMeta(s);
      const bridge = s.platforms.find((p) => p.id === 'slider_b');
      if (bridge) {
        bridge.x = 460 + ((m.sliderBridgeVal ?? 0) / 100) * 440;
      }
      if (m.uiTroll) m.uiTroll.sliderVal = m.sliderBridgeVal ?? 0;
    },
  });

  // 70: CAPTCHA giữa trận: "Bấm vào con VỊT"
  add({
    id: 'fake_captcha_popup',
    name: 'Captcha Con Vịt',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'captcha', dismissed: false };
    },
  });

  // 71: Đầu lâu HUD rời góc trái đi săn nhân vật
  add({
    id: 'hud_cursor_magnet',
    name: 'Đầu Lâu Đi Săn',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      for (const h of m.hazards ?? []) {
        if (!h.active) continue;
        const dx = s.player.x - h.x;
        const dy = s.player.y - h.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        h.x += (dx / len) * 290 * dt;
        h.y += (dy / len) * 290 * dt;
      }
    },
  });

  // 72: Tin nhắn giả "MẸ: TẮT MÁY ĂN CƠM NGAY!"
  add({
    id: 'fake_mouse_freeze',
    name: 'Mẹ Gọi Ăn Cơm',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'mom_call', dismissed: false };
    },
  });

  // 73: Thanh cập nhật giả 99% che tầm nhìn giữa đường
  add({
    id: 'fake_update_bar',
    name: 'Cập Nhật 99%',
    category: 'ui',
    onInit(s) {
      const m = ensureMeta(s);
      m.timerA = 0;
      m.uiTroll = { kind: 'fake_update', progress: 0, dismissed: false };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      m.timerA = (m.timerA ?? 0) + dt;
      if (m.uiTroll && !m.uiTroll.dismissed) {
        m.uiTroll.progress = Math.min(99, Math.floor(m.timerA * 48));
        if (m.timerA > 3.2) m.uiTroll.dismissed = true;
      }
    },
  });

  // 74: Lật gương HUD & chữ ĐÍCH ngược
  add({
    id: 'reverse_hud_text',
    name: 'Đảo Ngược Chữ',
    category: 'ui',
    onInit(s) {
      s.reversedRun = true;
      ensureMeta(s).uiTroll = { kind: 'reverse_hud' };
    },
  });

  // 75: Bảng "MÀN 75" phồng to thành bức tường trượt chặn đường!
  add({
    id: 'moving_death_wall',
    name: 'Tường Màn Chơi',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).hudWall = { x: 1620, w: 220, h: 190, active: true };
    },
    onUpdate(s, dt) {
      const wall = ensureMeta(s).hudWall;
      if (!wall || !wall.active) return;
      wall.x -= 420 * dt;
      if (wall.x < -280) wall.x = 1860;
    },
  });

  // 76: Cảnh báo "ỒN QUÁ! BẤM TẮT TIẾNG" giả (bấm là bị sét đánh!)
  add({
    id: 'fake_mute_trap',
    name: 'Nút Tắt Tiếng Sét',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'fake_mute', dismissed: false };
    },
  });

  // 77: Nút "CHƠI LẠI NGAY" khổng lồ nằm giữa sân (bấm/chạm là chết)
  add({
    id: 'fake_restart_button',
    name: 'Nút Chơi Lại Giữa Sân',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'fake_restart_btn', dismissed: false };
    },
  });

  // 78: Mất Wi-Fi giả — cứ đi thẳng qua sàn vô hình là tới đích!
  add({
    id: 'fake_wifi_disconnect',
    name: 'Mất Wi-Fi Giả',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'fake_wifi', dismissed: false };
    },
    onUpdate(s) {
      for (const p of s.platforms) {
        if (p.kind === 'invisible' && Math.abs(s.player.x - (p.x + p.w / 2)) < 260) {
          p.revealAlpha = 0.7;
        }
      }
    },
  });

  // 79: Cổng khóa mật khẩu "1234"
  add({
    id: 'typing_password_gate',
    name: 'Khóa Mật Khẩu',
    category: 'ui',
    onInit(s) {
      const m = ensureMeta(s);
      m.passwordInput = '';
      m.uiTroll = { kind: 'password_gate', password: '', dismissed: false };
    },
    onGoalTouch(s) {
      const m = ensureMeta(s);
      if (m.flagA) return 'win';
      audio.playErrorBeep();
      s.comicPopup = { text: 'Nhập mật khẩu trước!', x: s.goal.x + 56, y: s.goal.y - 36, timer: 1.2, color: '#FFE169' };
      return 'ignore';
    },
  });

  // 80: Màn hình chạy chữ kết thúc phim giả che sân!
  add({
    id: 'credit_roll_trap',
    name: 'Kết Thúc Phim Giả',
    category: 'ui',
    onInit(s) {
      const m = ensureMeta(s);
      m.creditOffset = 0;
      m.uiTroll = { kind: 'credits', timer: 3.4, dismissed: false };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (m.uiTroll && !m.uiTroll.dismissed) {
        m.creditOffset = (m.creditOffset ?? 0) + dt * 60;
        m.uiTroll.timer = Math.max(0, (m.uiTroll.timer ?? 0) - dt);
        if (m.uiTroll.timer <= 0) m.uiTroll.dismissed = true;
      }
    },
  });

  // 81: Con muỗi vo ve bay thấp ngang mặt (nhảy là đụng gai trần!)
  add({
    id: 'mosquito_slap',
    name: 'Con Muỗi Vo Ve',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'mosquito' || !h.active) continue;
        h.x += h.vx * dt;
        h.y = (h.baseY ?? 670) + Math.sin(s.time * 18 + (h.phase ?? 0)) * 22;
        if (h.x < -80) h.x = 1960;
      }
    },
  });

  // 82 (Màn 161): Đèn giao thông Troll — đồng bộ cơ chế 3s Xanh / 3s Đỏ + nháy đỏ 1s sát cửa!
  add({
    id: 'traffic_light_cop',
    name: 'Đèn Giao Thông Troll',
    category: 'meta',
    onInit(s) {
      initTrafficLightTroll(s);
    },
    onUpdate(s, dt, input) {
      updateTrafficLightTroll(s, dt, input);
    },
  });

  // 83: Vũng xi măng mới đổ dính chặt chân + quả tạ rơi
  add({
    id: 'wet_cement_trap',
    name: 'Xi Măng Mới Đổ',
    category: 'floor',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if ((m.cementSlowTimer ?? 0) > 0) {
        m.cementSlowTimer! -= dt;
        s.player.vx *= 0.25;
      }
      for (const h of m.hazards ?? []) {
        if (h.kind === 'anvil_drop' && h.triggered && h.active) {
          h.vy += 1950 * dt;
          h.y += h.vy * dt;
          if (h.y > 760) {
            h.y = 760;
            h.active = false;
            audio.playBonk();
            s.shakeTrauma = Math.max(s.shakeTrauma, 0.7);
          }
        }
      }
    },
  });

  // 84: Rương báu Mimic mọc chân đá bay ngược!
  add({
    id: 'fake_treasure_chest',
    name: 'Rương Báu Mimic',
    category: 'item',
    onUpdate(s) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind === 'chest' && h.active && aabbOverlap(s.player, h)) {
          h.active = false;
          s.player.vx = -1280;
          s.player.vy = -560;
          s.player.dizzyTimer = 1.0;
          audio.playChomp();
          audio.playLaugh();
          s.comicPopup = { text: 'CÚT VỀ VẠCH CŨ!', x: h.x, y: h.y - 40, timer: 1.4, color: '#FACC15' };
        }
      }
    },
  });

  // 85: Dép tổ ong mẹ ném!
  add({
    id: 'grandma_slipper',
    name: 'Dép Tổ Ong Huyền Thoại',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'slipper') continue;
        if (!h.triggered && s.player.x >= (h.triggerX ?? 340)) {
          h.triggered = true;
          h.active = true;
          audio.playSlipperWhoosh();
          s.comicPopup = { text: 'VÈO!! DÉP TỔ ONG', x: h.x - 100, y: h.y - 30, timer: 1.1, color: '#FF922B' };
        }
        if (h.active) {
          h.x += h.vx * dt;
          h.rot = (h.rot ?? 0) + dt * 16;
          if (h.x < -120) h.active = false;
        }
      }
    },
  });

  // 86: Đĩa bay bắt cóc người đi chậm!
  add({
    id: 'ufo_abduction',
    name: 'Đĩa Bay Bắt Cóc',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'ufo' || !h.active) continue;
        h.x = (h.baseY ?? 960) + Math.sin(s.time * 1.4) * 180;
        const beamLeft = h.x + 25;
        const beamRight = h.x + h.w - 25;
        if (s.player.x + s.player.w > beamLeft && s.player.x < beamRight) {
          s.player.vy -= 1780 * dt;
          if (Math.random() < dt * 2.5) audio.playUfoBeam();
          s.comicPopup = { text: 'Aaa bị bắt cóc!', x: s.player.x + 28, y: s.player.y - 34, timer: 0.7, color: '#4ADE80' };
        }
      }
    },
  });

  // 87: Đàn Piano rơi trúng điểm giữa!
  add({
    id: 'falling_piano',
    name: 'Piano Rơi Tự Do',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'piano') continue;
        if (!h.triggered && s.player.x >= (h.triggerX ?? 720)) {
          h.triggered = true;
          h.active = true;
          audio.playPianoCrash();
          s.comicPopup = { text: 'TƯNGGGG!!', x: h.x + 60, y: 260, timer: 1.0, color: '#FFFFFF' };
        }
        if (h.active) {
          h.vy += 2050 * dt;
          h.y += h.vy * dt;
          if (h.y > 700) {
            h.y = 700;
            h.vy = 0;
            h.active = false;
            s.shakeTrauma = Math.max(s.shakeTrauma, 0.8);
          }
        }
      }
    },
  });

  // 88: Đồng hồ báo thức 6h sáng đuổi sát sau lưng
  add({
    id: 'alarm_clock_bomb',
    name: 'Báo Thức 6h Sáng',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'alarm') continue;
        if (!h.triggered && s.player.x > 340) {
          h.triggered = true;
          h.active = true;
          audio.playAlarmBell();
          s.comicPopup = { text: 'RENG RENG! DẬY ĐI!', x: h.x, y: h.y - 40, timer: 1.4, color: '#EF4444' };
        }
        if (h.active) {
          h.x += h.vx * dt;
          h.rot = Math.sin(s.time * 36) * 0.25;
          if (h.x > 2050) h.active = false;
        }
      }
    },
  });

  // 89: Tổ ong vò vẽ (nhảy cao quá là bị ong rượt!)
  add({
    id: 'angry_bee_hive',
    name: 'Tổ Ong Vò Vẽ',
    category: 'entity',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 580 && s.player.y < 520) {
        m.flagA = true;
        audio.playErrorBeep();
        s.comicPopup = { text: 'VÈÈÈ! ONG RƯỢT!', x: s.player.x + 60, y: 280, timer: 1.5, color: '#FACC15' };
        for (const h of m.hazards ?? []) {
          if (h.kind === 'bee') h.active = true;
        }
      }
      for (const h of m.hazards ?? []) {
        if (h.kind !== 'bee' || !h.active) continue;
        const dx = s.player.x - h.x;
        const dy = s.player.y - h.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        h.x += (dx / len) * 380 * dt;
        h.y += (dy / len) * 380 * dt;
      }
    },
  });

  // 90: Ảo ảnh sa mạc — 2 cửa đầu biến mất, cửa thứ 3 mới thật
  add({
    id: 'mirage_goal_water',
    name: 'Ảo Ảnh Sa Mạc',
    category: 'goal',
    onUpdate(s) {
      for (const md of ensureMeta(s).mirageDoors ?? []) {
        if (!md.faded && aabbOverlap(s.player, md)) {
          md.faded = true;
          audio.playHonk();
          s.comicPopup = { text: 'Hụt rồi! Ảo ảnh thôi!', x: md.x + 56, y: md.y - 30, timer: 1.3, color: '#F59E0B' };
        }
      }
    },
  });

  // 91: Mưa vỏ chuối + sân siêu trơn
  add({
    id: 'banana_rain',
    name: 'Mưa Vỏ Chuối',
    category: 'floor',
    onInit(s) {
      s.iceMode = true;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      m.timerA = (m.timerA ?? 0) + dt;
      if (m.timerA > 0.9 && s.props.length < 7) {
        m.timerA = 0;
        const bx = 420 + Math.random() * 1020;
        s.props.push({ id: `bn_${Date.now()}_${Math.random()}`, kind: 'banana', x: bx, y: 760, w: 56, h: 52 });
      }
    },
  });

  // 92: Hoán đổi ninja — sắp tới đích bị đổi chỗ với cửa đích!
  add({
    id: 'ninja_smoke_swap',
    name: 'Hoán Đổi Ninja',
    category: 'goal',
    onInit(s) {
      ensureMeta(s).ninjaSwapped = false;
    },
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.ninjaSwapped && s.player.x > 1360) {
        m.ninjaSwapped = true;
        s.goal.x = 180;
        s.goal.baseX = 180;
        s.player.x = 1540;
        s.reversedRun = true;
        audio.playGravityFlip();
        s.flashAlpha = 0.85;
        s.comicPopup = { text: 'BÙM! ĐỔI CHỖ RỒI!', x: 960, y: 420, timer: 1.8, color: '#FFFFFF' };
      }
    },
  });

  // 93: Ống kính siêu zoom sát mặt nhân vật
  add({
    id: 'ghost_camera_zoom',
    name: 'Siêu Zoom Cận Mặt',
    category: 'camera',
    onInit(s) {
      const m = ensureMeta(s);
      m.zoomScale = 1;
      m.targetZoomScale = 1;
      m.zoomFollowPlayer = true;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      m.targetZoomScale = s.player.x > 520 && s.player.x < 1380 ? 1.85 : 1;
      m.zoomScale = (m.zoomScale ?? 1) + ((m.targetZoomScale ?? 1) - (m.zoomScale ?? 1)) * Math.min(1, dt * 5);
    },
  });

  // 94: Biển báo lễ phép phản bội
  add({
    id: 'polite_sign_betray',
    name: 'Biển Báo Phản Bội',
    category: 'meta',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.mirageSignFlipped && s.player.x > 420 && s.signs[0]) {
        m.mirageSignFlipped = true;
        s.signs[0].text = 'NHẦM! HỐ ĐÓ!';
        s.signs[0].subText = 'Tự nhảy đi cưng';
        s.signs[0].arrowDir = 'down';
        s.signs[0].color = '#FF4D5A';
        audio.playLaugh();
      }
    },
  });

  // 95: Máy đánh bạc quay bẫy ở nền!
  add({
    id: 'slot_machine_floor',
    name: 'Máy Đánh Bạc Bẫy',
    category: 'meta',
    onInit(s) {
      const m = ensureMeta(s);
      m.slotState = { timer: 1.1, spinning: true, result: 'none', reels: ['?', '?', '?'] };
      m.uiTroll = { kind: 'slot_banner', reels: ['?', '?', '?'] };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const sl = m.slotState!;
      sl.timer -= dt;
      if (sl.timer <= 0) {
        sl.timer = 1.65;
        const winHeart = sl.result === 'spike';
        sl.result = winHeart ? 'heart' : 'spike';
        sl.reels = winHeart ? ['♥', '♥', '♥'] : ['▲', '▲', '▲'];
        if (m.uiTroll) m.uiTroll.reels = [...sl.reels];
        for (const sp of s.spikes) {
          sp.emerging = !winHeart;
          sp.extend = winHeart ? 0 : 1;
        }
        audio.playSlotTick();
      }
    },
  });

  // 96: Cửa tí hon — nhân vật khổng lồ (dẫm thuốc teo nhỏ trước cửa!)
  add({
    id: 'tiny_door_giant_player',
    name: 'Cửa Tí Hon',
    category: 'goal',
    onInit(s) {
      ensureMeta(s).tinyDoorGiant = true;
      s.player.inflateScale = 1.65;
    },
    onGoalTouch(s) {
      if (!s.player.shrunk) {
        s.player.vx = -420;
        s.player.vy = -260;
        audio.playBonk();
        s.comicPopup = { text: 'Béo quá không chui lọt!', x: s.goal.x, y: s.goal.y - 50, timer: 1.4, color: '#FACC15' };
        return 'ignore';
      }
      return 'win';
    },
  });

  // 97: Sàn là dung nham — đứng quá 0.45s là cháy mông!
  add({
    id: 'floor_is_lava',
    name: 'Sàn Là Dung Nham',
    category: 'floor',
    onInit(s) {
      const m = ensureMeta(s);
      m.lavaFloor = true;
      m.lavaTouchTimer = 0;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (s.player.onGround && s.player.y > 700) {
        m.lavaTouchTimer = (m.lavaTouchTimer ?? 0) + dt;
        if (m.lavaTouchTimer > 0.14 && Math.random() < dt * 6) audio.playLavaSizzle();
      } else {
        m.lavaTouchTimer = Math.max(0, (m.lavaTouchTimer ?? 0) - dt * 1.5);
      }
    },
  });

  // 98: Hố đen vũ trụ hút xoáy tròn màn hình!
  add({
    id: 'black_hole_goal',
    name: 'Hố Đen Vũ Trụ',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).blackHole = { x: 1580, y: 600, active: true, pull: 340 };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const bh = m.blackHole!;
      const dx = bh.x - s.player.x;
      const dy = bh.y - s.player.y;
      const d = Math.max(120, Math.hypot(dx, dy));
      s.player.vx += (dx / d) * bh.pull * dt;
      s.player.vy += (dy / d) * (bh.pull * 0.45) * dt;
      for (const h of m.hazards ?? []) {
        if (!h.active) continue;
        h.x += (dx / d) * 80 * dt;
        h.rot = (h.rot ?? 0) + dt * 6;
      }
    },
  });

  // 99: Dejavu x2.2 — siêu tốc độ kèm vũng nước + dép tổ ong + cửa gạch!
  add({
    id: 'dejavu_speedrun',
    name: 'Dejavu Siêu Tốc',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).speedMult = 1.65;
    },
    onUpdate(s, dt) {
      const decoy = s.decoyDoor;
      if (decoy && !decoy.revealed && aabbOverlap(s.player, decoy)) {
        decoy.revealed = true;
        audio.playBonk();
        audio.playLaugh();
        s.player.vx = -420;
        s.player.vy = -360;
        s.comicPopup = { text: 'Lại gạch nữa!', x: decoy.x + decoy.w / 2, y: decoy.y - 36, timer: 1.5, color: '#FFE169' };
      }
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind === 'slipper') {
          if (!h.triggered && s.player.x > 480) {
            h.triggered = true;
            h.active = true;
            audio.playSlipperWhoosh();
          }
          if (h.active) {
            h.x += h.vx * dt;
            h.rot = (h.rot ?? 0) + dt * 16;
          }
        }
      }
    },
  });

  // 100: Đại chiến Ông Dev Troll — bấm nút FIX BUG 3 lần để thắng huyền thoại 100/100!
  add({
    id: 'boss_dev_finale',
    name: 'Ông Dev Troll 100',
    category: 'goal',
    onInit(s) {
      const m = ensureMeta(s);
      m.devBoss = {
        active: true,
        x: 1520,
        y: 340,
        hp: 3,
        maxHp: 3,
        attackTimer: 1.4,
        hurtTimer: 0,
        fixBtnX: 54,
        fixBtnY: 40,
        fixBtnActive: true,
        defeated: false,
      };
      m.hazards = [];
      m.uiTroll = {
        kind: 'dev_boss_bar',
        bossHp: 3,
        bossMaxHp: 3,
        fixBtnX: 54,
        fixBtnY: 40,
        fixBtnActive: true,
      };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const boss = m.devBoss;
      if (!boss || boss.defeated) return;
      boss.y = 330 + Math.sin(s.time * 2.8) * 55;
      if (boss.hurtTimer > 0) boss.hurtTimer -= dt;
      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        boss.attackTimer = 2.05;
        audio.playSlipperWhoosh();
        m.hazards = m.hazards ?? [];
        m.hazards.push({
          id: `bslip_${Date.now()}`,
          kind: 'slipper',
          x: boss.x - 20,
          y: 665,
          w: 74,
          h: 44,
          vx: -640,
          vy: 0,
          active: true,
          triggered: true,
          rot: 0,
        });
      }
      if (m.hazards && m.hazards.length > 0) {
        for (const h of m.hazards) {
          if (!h.active) continue;
          h.x += h.vx * dt;
          h.rot = (h.rot ?? 0) + dt * 16;
          if (h.x < -120) h.active = false;
        }
        m.hazards = m.hazards.filter((h) => h.active);
      }
      if (m.uiTroll) {
        m.uiTroll.bossHp = boss.hp;
        m.uiTroll.bossMaxHp = boss.maxHp;
        m.uiTroll.fixBtnX = boss.fixBtnX;
        m.uiTroll.fixBtnY = boss.fixBtnY;
        m.uiTroll.fixBtnActive = boss.fixBtnActive;
      }
    },
    onGoalTouch(s) {
      const boss = ensureMeta(s).devBoss;
      if (boss && !boss.defeated) {
        s.player.vx = -380;
        audio.playErrorBeep();
        s.comicPopup = { text: 'Bấm FIX BUG 3 lần đi!', x: s.goal.x, y: s.goal.y - 48, timer: 1.5, color: '#FFE169' };
        return 'ignore';
      }
      return 'win';
    },
  });

  return list;
}

function applyQuantumPlatforms(s: WorldState, phase: 0 | 1): void {
  for (const p of s.platforms) {
    if (p.id.startsWith('qA_')) {
      p.collapsed = phase === 1;
      p.color = '#38BDF8';
      p.topColor = '#BAE6FD';
    } else if (p.id.startsWith('qB_')) {
      p.collapsed = phase === 0;
      p.color = '#F43F5E';
      p.topColor = '#FECDD3';
    }
  }
}

export function checkExtendedHazards(state: WorldState, ctx: ExtendedTrapRuntimeContext): boolean {
  const m = state.meta;
  if (!m) return false;
  const p = state.player;
  const pHit = insetRect(p, 11, 8);

  // Moving hazards (boulder, missile, slipper, piano, alarm, mosquito, bee, anvil_drop, skull)
  for (const h of m.hazards ?? []) {
    if (!h.active) continue;
    if (h.kind === 'chest' || h.kind === 'ufo') continue;
    const hr = shrinkRect(h, HAZARD_HITBOX_SCALE);
    if (aabbOverlap(pHit, hr)) {
      const causeMap: Record<string, string> = {
        boulder: 'boulder',
        missile: 'missile',
        slipper: 'slipper',
        piano: 'piano',
        alarm: 'alarm',
        mosquito: 'bee',
        bee: 'bee',
        anvil_drop: 'anvil',
        blackhole_debris: 'blackhole',
      };
      ctx.killPlayer(causeMap[h.kind] ?? 'boss_dev');
      return true;
    }
  }

  // Stage 75 moving HUD wall (forgiving 65% core hitbox)
  if (m.hudWall && m.hudWall.active) {
    const wr = shrinkRect({ x: m.hudWall.x, y: 630, w: m.hudWall.w, h: m.hudWall.h }, HAZARD_HITBOX_SCALE);
    if (aabbOverlap(pHit, wr)) {
      ctx.killPlayer('hud_crush');
      return true;
    }
  }

  // Traffic Light Troll red violation check (Màn 42 & Màn 161): 100% safe when standing still!
  if (m.trafficLight && m.trafficLight.color === 'red' && m.trafficLight.grace <= 0) {
    if (m.trafficLight.violatedInput) {
      m.trafficLight.lightningTimer = 0.52;
      m.trafficLight.lightningX = p.x + p.w / 2;
      m.trafficLight.lightningY = p.y + p.h;
      m.trafficLight.violatedInput = false;
      audio.playSiren();
      ctx.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#FACC15', 20);
      ctx.killPlayer('traffic');
      return true;
    }
  }

  // Stage 83 wet cement slow + trigger anvil
  for (const prop of state.props) {
    if (prop.kind === 'puddle' && prop.label === 'cement' && aabbOverlap(pHit, prop)) {
      m.cementSlowTimer = 0.2;
      for (const h of m.hazards ?? []) {
        if (h.kind === 'anvil_drop') {
          h.triggered = true;
          h.active = true;
        }
      }
    }
  }

  // Stage 97 floor is lava burn!
  if (m.lavaFloor && (m.lavaTouchTimer ?? 0) >= 0.45) {
    ctx.killPlayer('lava');
    return true;
  }

  // Stage 61 ghost phase: falling through thin solid platforms when phase is active
  if (m.ghostPhase?.active && p.y > 740 && p.x > 520 && p.x < 1320) {
    p.onGround = false;
    p.y += 18;
  }

  return false;
}
