import { audio } from './audio';
import { aabbOverlap } from './physics';
import type { InputSnapshot, Platform, TrapModule, WorldState } from './types';

function ensureMeta(s: WorldState) {
  if (!s.meta) s.meta = {};
  return s.meta;
}

/**
 * 50 Physics-Breaking, Reality-Bending & Grand Finale Trap Modules (Levels 151-200).
 * Every single trap ID is unique, zero-spoiler in metadata, and builds toward the
 * ultra-chaotic, unforgettable Stages 195-200 Finale Gauntlet.
 */
export function buildTraps151To200(): TrapModule[] {
  const list: TrapModule[] = [];
  const add = (mod: TrapModule) => list.push(mod);

  // -------------------------------------------------------------------------
  // 151-160: SPATIAL & GRAVITY ANARCHY
  // -------------------------------------------------------------------------

  // 151: Trọng lực ngang giật mạnh ngay khi nhảy giữa trời
  add({
    id: 'p151_sideways_slingshot',
    name: 'Màn 151',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).horizontalGravity = true;
    },
    onUpdate(s, dt) {
      const p = s.player;
      if (!p.onGround && p.x > 420 && p.x < 1380) {
        p.vx += Math.sin(s.time * 4.5) * 1600 * dt;
      }
      if (p.x > 640 && !ensureMeta(s).flagA) {
        ensureMeta(s).flagA = true;
        audio.playGravityFlip();
        s.comicPopup = { text: 'NEWTON NGỦ QUÊN RỒI!', x: p.x + 30, y: p.y - 45, timer: 1.4, color: '#38BDF8' };
      }
    },
  });

  // 152: Nảy mặt trăng quá đà đập gai trần (vừa phải, đi qua được dưới gai!)
  add({
    id: 'p152_moon_ceiling_bounce',
    name: 'Màn 152',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).moonZeroG = true;
    },
    onLand(s) {
      if (s.player.x > 400 && s.player.x < 1350) {
        s.player.vy = -610;
        s.player.onGround = false;
        audio.playJump('blob', true);
      }
    },
    onUpdate(s, dt) {
      if (!s.player.onGround) {
        s.player.vy -= 560 * dt;
      }
    },
  });

  // 153: Đôi giày chì 50 tấn đột ngột kéo sập sàn
  add({
    id: 'p153_lead_boots_drop',
    name: 'Màn 153',
    category: 'floor',
    onInit(s) {
      ensureMeta(s).heavyGravity = true;
    },
    onLand(s, plat: Platform) {
      if (plat.id.startsWith('lead_') && !plat.collapsing && !plat.collapsed) {
        plat.collapsing = true;
        plat.collapseTimer = 0.14;
        s.shakeTrauma = Math.max(s.shakeTrauma, 0.72);
        audio.playBonk();
        s.comicPopup = { text: 'NẶNG 50 TẤN!!', x: plat.x + plat.w / 2, y: plat.y - 36, timer: 1.1, color: '#F97316' };
      }
    },
    onUpdate(s, dt) {
      for (const p of s.platforms) {
        if (p.collapsing && !p.collapsed) {
          p.collapseTimer = (p.collapseTimer ?? 0.14) - dt;
          p.x = p.baseX + Math.sin(s.time * 80) * 6;
          if (p.collapseTimer <= 0) {
            p.collapsed = true;
            p.vy = 260;
          }
        } else if (p.collapsed) {
          p.vy = (p.vy ?? 0) + 2200 * dt;
          p.y += p.vy * dt;
        }
      }
    },
  });

  // 154: Sóng trọng lực đảo chiều theo nhịp tim
  add({
    id: 'p154_heartbeat_gravity',
    name: 'Màn 154',
    category: 'physics',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (s.player.x < 420 || s.player.x > 1380) {
        s.gravityDir = 1;
        return;
      }
      const next: 1 | -1 = Math.sin(s.time * 2.15) > 0.35 ? -1 : 1;
      if (next !== s.gravityDir) {
        s.gravityDir = next;
        s.player.vy *= 0.2;
        audio.playGravityFlip();
        if (!m.flagA) {
          m.flagA = true;
          s.comicPopup = { text: 'TRỌNG LỰC ĐẬP BÙM BÙM!', x: s.player.x, y: s.player.y - 50, timer: 1.4, color: '#EC4899' };
        }
      }
    },
  });

  // 155: Bậc đá vô hình chỉ hiện khi nhảy sát gần
  add({
    id: 'p155_blink_stepping_stones',
    name: 'Màn 155',
    category: 'floor',
    onUpdate(s, dt) {
      const px = s.player.x + s.player.w / 2;
      for (const plat of s.platforms) {
        if (plat.kind !== 'invisible') continue;
        const dist = Math.abs(px - (plat.x + plat.w / 2));
        const target = dist < 210 ? 0.85 : 0.05;
        plat.revealAlpha = (plat.revealAlpha ?? 0.05) + (target - (plat.revealAlpha ?? 0.05)) * Math.min(1, dt * 10);
      }
    },
  });

  // 156: Cột trời rơi liên hoàn theo bước chân
  add({
    id: 'p156_sky_pillar_rain',
    name: 'Màn 156',
    category: 'physics',
    onUpdate(s, dt) {
      const px = s.player.x + s.player.w / 2;
      for (const chunk of s.skyChunks) {
        if (chunk.state === 'idle' && px >= chunk.triggerX) {
          chunk.state = 'warning';
          chunk.warnTimer = 0.22;
          audio.playTrapSnap();
        } else if (chunk.state === 'warning') {
          chunk.warnTimer -= dt;
          if (chunk.warnTimer <= 0) {
            chunk.state = 'falling';
            chunk.vy = 260;
          }
        } else if (chunk.state === 'falling') {
          chunk.vy += 2400 * dt;
          chunk.y += chunk.vy * dt;
          if (chunk.y + chunk.h >= 820) {
            chunk.y = 820 - chunk.h;
            chunk.state = 'landed';
            chunk.vy = 0;
            s.shakeTrauma = Math.max(s.shakeTrauma, 0.52);
            audio.playLand();
          }
        }
      }
    },
  });

  // 157: Dây thun vô hình bắn ngược về vạch xuất phát
  add({
    id: 'p157_rubber_slingshot_back',
    name: 'Màn 157',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).rubberBand = { triggered: false, anchorX: 165, timer: 0 };
    },
    onUpdate(s, dt) {
      const rb = ensureMeta(s).rubberBand!;
      if (!rb.triggered && s.player.x > 1180) {
        rb.triggered = true;
        rb.timer = 0.55;
        s.player.vx = -1120;
        s.player.vy = -520;
        audio.playBananaSlip();
        s.comicPopup = { text: 'PHỤT!! VỀ NHÀ ĐI!', x: s.player.x, y: s.player.y - 40, timer: 1.4, color: '#FACC15' };
      }
      if (rb.timer > 0) {
        rb.timer -= dt;
        s.player.vx = -760;
      }
    },
  });

  // 158: Hầm gió đổi chiều bất thình lình
  add({
    id: 'p158_tornado_flip_wind',
    name: 'Màn 158',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).windForce = -420;
    },
    onUpdate(s, dt) {
      const dir = Math.sin(s.time * 1.8) > 0 ? -1 : 1;
      ensureMeta(s).windForce = dir * 480;
      if (s.player.x > 340 && s.player.x < 1460) {
        s.player.vx += dir * 680 * dt;
      }
    },
  });

  // 159: Bạt lò xo giấu dưới đất hất thẳng gai trần
  add({
    id: 'p159_secret_spring_ceil',
    name: 'Màn 159',
    category: 'item',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 820 && s.player.y < 520) {
        m.flagA = true;
        s.comicPopup = { text: 'BAY CAO QUÁ RỒI!', x: s.player.x, y: s.player.y + 40, timer: 1.2, color: '#FF4D5A' };
      }
    },
  });

  // 160: Sàn nhún điên cuồng vượt qua hố gai rộng
  add({
    id: 'p160_hyper_trampoline',
    name: 'Màn 160',
    category: 'floor',
    onInit(s) {
      ensureMeta(s).trampolineFloor = true;
    },
    onLand(s, plat) {
      if (plat.id.startsWith('bounce_')) {
        s.player.vy = -1240;
        s.player.onGround = false;
        s.player.scaleX = 0.62;
        s.player.scaleY = 1.48;
        audio.playJump('blob', true);
        s.comicPopup = { text: 'TƯNGGGG!!', x: s.player.x + 25, y: s.player.y - 25, timer: 0.7, color: '#4ADE80' };
      }
    },
  });

  // -------------------------------------------------------------------------
  // 161-170: TIME, MOTION & CAMERA MADNESS
  // -------------------------------------------------------------------------

  // 161: Đứng yên thì gai ngủ, chạy tới gai phóng nhanh gấp đôi
  add({
    id: 'p161_superhot_spikes',
    name: 'Màn 161',
    category: 'spike',
    onInit(s) {
      ensureMeta(s).superhotMode = true;
    },
    onUpdate(s, dt) {
      const moving = Math.abs(s.player.vx) > 60 || !s.player.onGround;
      const rate = moving ? 10 : 0.6;
      for (const sp of s.spikes) {
        if (!sp.hidden) continue;
        if (Math.abs(s.player.x - sp.x) < 280) {
          sp.emerging = true;
        }
        if (sp.emerging) {
          sp.extend = Math.min(1, sp.extend + dt * rate);
        }
      }
    },
  });

  // 162: Xoay úp ngược thế giới đúng giữa cú nhảy
  add({
    id: 'p162_midair_flip_180',
    name: 'Màn 162',
    category: 'camera',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (s.player.x > 640 && s.player.x < 1300) {
        if (!m.flagA) {
          m.flagA = true;
          audio.playGravityFlip();
          s.comicPopup = { text: 'TRỒNG CÂY CHUỐI NÀO!', x: 960, y: 420, timer: 1.5, color: '#FACC15' };
        }
        s.targetCameraFlipDeg = 180;
      } else {
        s.targetCameraFlipDeg = 0;
      }
    },
  });

  // 163: Thế giới lật gương + đảo nút ngay giữa cầu
  add({
    id: 'p163_mirror_brain_melt',
    name: 'Màn 163',
    category: 'camera',
    onUpdate(s) {
      if (s.player.x > 580 && s.player.x < 1260) {
        s.targetCameraMirrorX = -1;
        s.reversedRun = false;
      } else {
        s.targetCameraMirrorX = 1;
      }
    },
  });

  // 164: Tua ngược vị trí về sau mỗi 2 giây nếu còn đứng vùng sáng
  add({
    id: 'p164_time_rewind_prank',
    name: 'Màn 164',
    category: 'physics',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (s.player.x > 780 && s.player.x < 1280 && !m.flagA) {
        m.timerA = (m.timerA ?? 0) + dt;
        if (m.timerA > 0.65) {
          m.flagA = true;
          s.player.x = 320;
          s.flashAlpha = 0.7;
          audio.playPowerCut();
          s.comicPopup = { text: 'TUA NGƯỢC THỜI GIAN ⏪', x: 640, y: 500, timer: 1.7, color: '#38BDF8' };
        }
      }
    },
  });

  // 165: Cà phê quá liều — chạy nhanh x2 không phanh
  add({
    id: 'p165_turbo_espresso',
    name: 'Màn 165',
    category: 'physics',
    onUpdate(s, dt) {
      if (s.player.x > 420 && s.player.x < 1380) {
        s.player.vx = Math.max(s.player.vx, 760);
        if (!ensureMeta(s).flagA) {
          ensureMeta(s).flagA = true;
          audio.playFart();
          s.comicPopup = { text: '10 LY CÀ PHÊ SỮA!!', x: s.player.x + 20, y: s.player.y - 40, timer: 1.3, color: '#92400E' };
        }
      }
      void dt;
    },
  });

  // 166: Đèn chớp cúp điện luân phiên mỗi giây
  add({
    id: 'p166_strobe_blackout',
    name: 'Màn 166',
    category: 'camera',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      m.timerA = (m.timerA ?? 0) + dt;
      if (m.timerA > 1.25) {
        m.timerA = 0;
        s.blackoutActive = !s.blackoutActive;
        s.blackoutText = 'CHƯA ĐÓNG TIỀN ĐIỆN THÁNG NÀY!';
        if (s.blackoutActive) audio.playPowerCut();
      }
      if (s.player.x > 1360) s.blackoutActive = false;
    },
  });

  // 167: Động đất xoay nghiêng màn hình theo độ cao nhảy
  add({
    id: 'p167_quake_tilt_world',
    name: 'Màn 167',
    category: 'camera',
    onInit(s) {
      ensureMeta(s).tiltWorld = true;
    },
    onUpdate(s) {
      s.targetCameraFlipDeg = Math.sin(s.time * 2.2) * 14;
      s.shakeTrauma = Math.max(s.shakeTrauma, 0.22);
    },
  });

  // 168: Ống kính siêu zoom sát mặt kèm gai bất ngờ
  add({
    id: 'p168_macro_zoom_panic',
    name: 'Màn 168',
    category: 'camera',
    onInit(s) {
      const m = ensureMeta(s);
      m.zoomScale = 1;
      m.targetZoomScale = 1;
      m.zoomFollowPlayer = true;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      m.targetZoomScale = s.player.x > 480 && s.player.x < 1380 ? 2.05 : 1;
      m.zoomScale = (m.zoomScale ?? 1) + ((m.targetZoomScale ?? 1) - (m.zoomScale ?? 1)) * Math.min(1, dt * 6);
    },
  });

  // 169: Hố đen mini hút ngay sau lưng cửa đích
  add({
    id: 'p169_pocket_blackhole',
    name: 'Màn 169',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).blackHole = { x: 1120, y: 620, active: true, pull: 560 };
    },
    onUpdate(s, dt) {
      const bh = ensureMeta(s).blackHole;
      if (!bh || !bh.active) return;
      const dx = bh.x - s.player.x;
      const dy = bh.y - s.player.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 440) {
        s.player.vx += (dx / dist) * bh.pull * dt;
        s.player.vy += (dy / dist) * (bh.pull * 0.45) * dt;
      }
    },
  });

  // 170: Sàn ma chập chờn lúc thật lúc ảo
  add({
    id: 'p170_ghost_blink_floor',
    name: 'Màn 170',
    category: 'floor',
    onUpdate(s) {
      const solid = Math.sin(s.time * 2.8) > -0.25;
      for (const p of s.platforms) {
        if (!p.id.startsWith('gh_')) continue;
        p.collapsed = !solid;
        p.revealAlpha = solid ? 1 : 0.2;
      }
    },
  });

  // -------------------------------------------------------------------------
  // 171-180: UI / HUD BREAKING CHAOS
  // -------------------------------------------------------------------------

  // 171: Popup chiến thắng giả dụ bấm giữa cầu gai
  add({
    id: 'p171_fake_win_bait',
    name: 'Màn 171',
    category: 'ui',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 640) {
        m.flagA = true;
        m.uiTroll = { kind: 'fake_win', title: 'XONG RỒI NHA!', subtitle: 'Bấm vào đây để qua màn!' };
        audio.playVictory();
      }
    },
  });

  // 172: Màn hình xanh BSOD giữa lúc nhảy qua hố
  add({
    id: 'p172_midair_bsod',
    name: 'Màn 172',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 700) {
        m.flagA = true;
        m.timerA = 1.65;
        m.uiTroll = { kind: 'bsod', title: ':(', subtitle: 'Não nhân vật đang khởi động lại...' };
        audio.playPowerCut();
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        if (m.timerA! <= 0 && m.uiTroll) m.uiTroll.dismissed = true;
      }
    },
  });

  // 173: Mất kết nối Wifi giả giữa màn
  add({
    id: 'p173_fake_wifi_lag',
    name: 'Màn 173',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 620) {
        m.flagA = true;
        m.timerA = 1.9;
        s.lagFrozen = true;
        m.uiTroll = { kind: 'fake_wifi', title: 'MẤT KẾT NỐI WIFI' };
        audio.playPowerCut();
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        if (m.timerA! <= 0) {
          s.lagFrozen = false;
          if (m.uiTroll) m.uiTroll.dismissed = true;
          audio.playHonk();
        }
      }
    },
  });

  // 174: Bức tường HUD số 174 lao thẳng vào mặt
  add({
    id: 'p174_hud_wall_charge',
    name: 'Màn 174',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).hudWall = { x: 1460, w: 220, h: 190, active: true };
    },
    onUpdate(s, dt) {
      const w = ensureMeta(s).hudWall;
      if (!w || !w.active) return;
      if (s.player.x > 380) {
        w.x -= 480 * dt;
        if (w.x < -260) w.active = false;
      }
    },
  });

  // 175: Nút tắt âm thanh giả dụ sét đánh
  add({
    id: 'p175_thunder_mute_bait',
    name: 'Màn 175',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'fake_mute' };
    },
  });

  // 176: Quảng cáo nút X siêu nhỏ che giữa màn
  add({
    id: 'p176_annoying_ad_popup',
    name: 'Màn 176',
    category: 'ui',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 560) {
        m.flagA = true;
        m.uiTroll = { kind: 'fake_ad', title: 'MUA DÉP TỔ ONG GIÁ RẺ', subtitle: 'Bấm X nhỏ xíu góc trên nhé!' };
        audio.playHonk();
      }
    },
  });

  // 177: Captcha chọn hình con vịt giữa lúc vượt gai
  add({
    id: 'p177_duck_captcha_run',
    name: 'Màn 177',
    category: 'ui',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 660) {
        m.flagA = true;
        m.uiTroll = { kind: 'captcha', title: 'CHỨNG MINH BẠN KHÔNG PHẢI GÀ' };
      }
    },
  });

  // 178: Cổng đòi mật khẩu 1234 mới hạ rào
  add({
    id: 'p178_password_barrier',
    name: 'Màn 178',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'password_gate', title: 'NHẬP MẬT KHẨU CỬA (Gợi ý: 1234)' };
    },
  });

  // 179: Cập nhật phần mềm giả 99% đứng mãi
  add({
    id: 'p179_update_stuck_99',
    name: 'Màn 179',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 580) {
        m.flagA = true;
        m.timerA = 2.1;
        m.uiTroll = { kind: 'fake_update', title: 'ĐANG CẬP NHẬT GAME...', progress: 99 };
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        if (m.timerA! <= 0 && m.uiTroll) m.uiTroll.dismissed = true;
      }
    },
  });

  // 180: Nút chơi lại giả mạo nhảy múa trước mắt
  add({
    id: 'p180_fake_restart_dance',
    name: 'Màn 180',
    category: 'ui',
    onInit(s) {
      ensureMeta(s).uiTroll = { kind: 'fake_restart_btn' };
    },
  });

  // -------------------------------------------------------------------------
  // 181-190: MIND GAMES & ABSURD PHYSICS PROPS
  // -------------------------------------------------------------------------

  // 181: Mưa dép tổ ong tầm nhiệt
  add({
    id: 'p181_homing_slipper_storm',
    name: 'Màn 181',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'slipper') continue;
        if (!h.triggered && s.player.x >= (h.triggerX ?? 0)) {
          h.triggered = true;
          h.active = true;
          audio.playSlipperWhoosh();
        }
        if (h.active) {
          h.x += h.vx * dt;
          const dy = s.player.y - h.y;
          h.y += Math.sign(dy) * Math.min(Math.abs(dy), 160 * dt);
          h.rot = (h.rot ?? 0) + dt * 14;
        }
      }
    },
  });

  // 182: Đàn muỗi vỗ cánh truy đuổi mặt nhân vật
  add({
    id: 'p182_mosquito_ambush',
    name: 'Màn 182',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'mosquito') continue;
        h.active = true;
        const dx = s.player.x - h.x;
        const dy = s.player.y - h.y;
        const len = Math.hypot(dx, dy) || 1;
        h.x += (dx / len) * 260 * dt;
        h.y += (dy / len) * 240 * dt + Math.sin(s.time * 18 + (h.phase ?? 0)) * 90 * dt;
      }
    },
  });

  // 183: Đĩa bay UFO hút nhẹ khi đứng quá lâu
  add({
    id: 'p183_ufo_abduction_beam',
    name: 'Màn 183',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'ufo') continue;
        h.active = true;
        h.x += (s.player.x - h.x) * Math.min(1, dt * 1.4);
        if (Math.abs(s.player.x - h.x) < 95 && s.player.y > h.y) {
          s.player.vy -= 1420 * dt;
        }
      }
    },
  });

  // 184: Bản giao hưởng đàn Piano rơi bất ngờ
  add({
    id: 'p184_piano_concert_drop',
    name: 'Màn 184',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'piano') continue;
        if (!h.triggered && s.player.x >= (h.triggerX ?? 0)) {
          h.triggered = true;
          h.active = true;
          audio.playTrapSnap();
        }
        if (h.active && h.y < 710) {
          h.vy += 2400 * dt;
          h.y += h.vy * dt;
          if (h.y >= 710) {
            h.y = 710;
            audio.playBonk();
            s.shakeTrauma = Math.max(s.shakeTrauma, 0.72);
          }
        }
      }
    },
  });

  // 185: Đồng hồ báo thức 6h sáng đuổi sát nút
  add({
    id: 'p185_alarm_clock_panic',
    name: 'Màn 185',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'alarm') continue;
        if (s.player.x > 300) {
          h.active = true;
          h.x += 280 * dt;
          h.rot = Math.sin(s.time * 40) * 0.25;
        }
      }
    },
  });

  // 186: Đàn ong vò vẽ ghét ai nhảy cao
  add({
    id: 'p186_bee_anti_jump_swarm',
    name: 'Màn 186',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'bee') continue;
        if (!h.active && s.player.y < 590) {
          h.active = true;
          audio.playTrapSnap();
          s.comicPopup = { text: 'BZZZ! DÁM NHẢY CAO À?', x: h.x, y: h.y - 36, timer: 1.2, color: '#FACC15' };
        }
        if (h.active) {
          const dx = s.player.x - h.x;
          const dy = s.player.y - h.y;
          const len = Math.hypot(dx, dy) || 1;
          h.x += (dx / len) * 390 * dt;
          h.y += (dy / len) * 390 * dt;
        }
      }
    },
  });

  // 187: Tảng đá Indiana Jones khổng lồ lăn sau lưng
  add({
    id: 'p187_giant_boulder_chase',
    name: 'Màn 187',
    category: 'entity',
    onUpdate(s, dt) {
      for (const h of ensureMeta(s).hazards ?? []) {
        if (h.kind !== 'boulder') continue;
        if (s.player.x > 260) {
          h.active = true;
          h.x += 340 * dt;
          h.rot = (h.rot ?? 0) + dt * 5.2;
        }
      }
    },
  });

  // 188: Bong bóng xà phòng nâng thẳng vào gai trần
  add({
    id: 'p188_bubble_ceiling_trap',
    name: 'Màn 188',
    category: 'item',
    onUpdate(s, dt, input: InputSnapshot) {
      const p = s.player;
      if (p.inBubble) {
        p.bubbleTimer -= dt;
        p.vy = -270;
        if (input.jumpJustPressed) {
          p.inBubble = false;
          p.vy = -120;
          audio.playBonk();
        } else if (p.bubbleTimer <= 0) {
          p.inBubble = false;
        }
      }
    },
  });

  // 189: Sàn dung nham nhấp nháy bật tắt liên tục
  add({
    id: 'p189_pulsing_lava_floor',
    name: 'Màn 189',
    category: 'floor',
    onInit(s) {
      ensureMeta(s).lavaFloor = true;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      m.lavaFloor = Math.sin(s.time * 2.3) > 0;
      if (m.lavaFloor && s.player.onGround && s.player.x > 460 && s.player.x < 1380) {
        m.lavaTouchTimer = (m.lavaTouchTimer ?? 0) + dt;
        if (m.lavaTouchTimer > 0.25) {
          s.player.vy = -760;
          s.player.onGround = false;
          audio.playFart();
          s.comicPopup = { text: 'NÓNG QUÁÁÁ!!', x: s.player.x, y: s.player.y - 36, timer: 0.9, color: '#EF4444' };
          m.lavaTouchTimer = 0;
        }
      } else {
        m.lavaTouchTimer = 0;
      }
    },
  });

  // 190: Xi măng ướt + băng chuyền kéo ngược
  add({
    id: 'p190_cement_conveyor_hell',
    name: 'Màn 190',
    category: 'physics',
    onInit(s) {
      ensureMeta(s).conveyorPush = -280;
    },
    onUpdate(s, dt) {
      if (s.player.x > 480 && s.player.x < 1340 && s.player.onGround) {
        s.player.vx -= 340 * dt;
      }
    },
  });

  // -------------------------------------------------------------------------
  // 191-194: PRE-FINALE MIND BENDERS
  // -------------------------------------------------------------------------

  // 191: Cửa đôi hỗn loạn — cửa trước là bồn cầu, cửa sau là quái vật
  add({
    id: 'p191_toilet_monster_combo',
    name: 'Màn 191',
    category: 'goal',
    onUpdate(s, dt) {
      const decoy = s.decoyDoor;
      if (decoy && !decoy.revealed && aabbOverlap(s.player, decoy)) {
        decoy.revealed = true;
        audio.playBonk();
        s.comicPopup = { text: 'TƯỜNG GẠCH! NHẢY CAO LÊN!', x: decoy.x + 50, y: decoy.y - 30, timer: 1.5, color: '#FACC15' };
      }
      const g = s.goal;
      if (g.morphsToToilet && !g.isToilet && Math.abs(s.player.x - g.x) < 280) {
        g.isToilet = true;
        audio.playHonk();
      }
      if ((g.toiletFlushTimer ?? 0) > 0) g.toiletFlushTimer! -= dt;
    },
    onGoalTouch(s) {
      const g = s.goal;
      const landedTop = s.player.y + s.player.h <= g.y + 44 && s.player.vy >= -40;
      if (landedTop) return 'win';
      g.toiletFlushTimer = 0.8;
      audio.playFlush();
      return 'die';
    },
  });

  // 192: Cầu lượng tử đỏ xanh đảo pha mỗi lần nhảy
  add({
    id: 'p192_quantum_bridge_sprint',
    name: 'Màn 192',
    category: 'physics',
    onInit(s) {
      const m = ensureMeta(s);
      m.quantumToggle = true;
      m.quantumPhase = 0;
      for (const p of s.platforms) {
        if (p.id.startsWith('qB_')) p.collapsed = true;
      }
    },
    onJump(s) {
      const m = ensureMeta(s);
      m.quantumPhase = m.quantumPhase === 0 ? 1 : 0;
      audio.playJump('blob', false);
      for (const p of s.platforms) {
        if (p.id.startsWith('qA_')) p.collapsed = m.quantumPhase === 1;
        if (p.id.startsWith('qB_')) p.collapsed = m.quantumPhase === 0;
      }
    },
  });

  // 193: Cửa giả phải đi lùi và xoay nhân vật bay như tên lửa mới về đích
  add({
    id: 'p193_portal_double_loop',
    name: 'Màn 193',
    category: 'goal',
    onInit(s) {
      const m = ensureMeta(s);
      m.portalLoopDone = false;
      m.flagA = false; // đang ở pha đi lùi về bệ phóng tên lửa bên trái
      m.flagB = false; // đang bay tên lửa xoay về đích
      s.player.flushSwirl = 0;
      s.player.fartBlast = false;
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const p = s.player;
      if (m.flagA && !m.flagB) {
        // Khi bật lùi khỏi cửa giả, giữ hiệu ứng xoay tên lửa bay qua gai cho tới khi về vùng trái
        p.vx = -1080;
        if (p.x > 820 && p.y > 590) {
          p.vy = Math.min(p.vy, -360);
        }
        p.flushSwirl += dt * 16;
        if (p.x <= 320) {
          m.flagB = true;
          p.fartBlast = true;
          p.slipping = false;
          p.vx = 1180;
          p.vy = -820;
          p.facing = 1;
          m.springGraceTimer = 1.1;
          s.flashAlpha = 0.65;
          s.shakeTrauma = Math.max(s.shakeTrauma, 0.6);
          audio.playFart();
          audio.playUfoBeam();
          s.comicPopup = {
            text: 'TÊN LỬA PHÓNG VỀ ĐÍCH!',
            x: Math.max(420, p.x + 120),
            y: Math.max(260, p.y - 60),
            timer: 1.8,
            color: '#FFE169',
          };
        }
      } else if (m.flagB) {
        // Duy trì lực đẩy tên lửa xoay vòng bay qua gai lao thẳng vào cánh cửa thật
        p.vx = 1180;
        if (p.x < 1520 && p.y > 590) {
          p.vy = Math.min(p.vy, -360);
        }
        p.flushSwirl += dt * 24;
        p.fartBlast = true;
      }
    },
    onGoalTouch(s) {
      const m = ensureMeta(s);
      const p = s.player;
      if (!m.portalLoopDone) {
        m.portalLoopDone = true;
        m.flagA = true;
        m.flagB = false;
        p.slipping = false;
        p.fartBlast = true;
        p.vx = -1080;
        p.vy = -860;
        p.facing = -1;
        m.springGraceTimer = 0.95;
        s.flashAlpha = 0.7;
        s.shakeTrauma = Math.max(s.shakeTrauma, 0.55);
        audio.playGravityFlip();
        s.comicPopup = {
          text: 'CỬA GIẢ! ĐI LÙI PHÓNG TÊN LỬA!',
          x: 960,
          y: 420,
          timer: 2.0,
          color: '#A855F7',
        };
        return 'ignore';
      }
      if (!m.flagB) {
        p.vx = -1080;
        p.vy = -780;
        m.springGraceTimer = 0.85;
        p.flushSwirl += 2.2;
        s.comicPopup = {
          text: 'LÙI HẾT VỀ BÊN TRÁI ĐỂ PHÓNG!',
          x: 960,
          y: 420,
          timer: 1.4,
          color: '#38BDF8',
        };
        return 'ignore';
      }
      p.flushSwirl = 0;
      p.fartBlast = false;
      return 'win';
    },
  });

  // 194: 3 cánh cửa ảo ảnh biến mất liên tiếp
  add({
    id: 'p194_triple_mirage_race',
    name: 'Màn 194',
    category: 'goal',
    onUpdate(s) {
      for (const md of ensureMeta(s).mirageDoors ?? []) {
        if (!md.faded && aabbOverlap(s.player, md)) {
          md.faded = true;
          audio.playLaugh();
          s.comicPopup = { text: 'ẢO ẢNH THÔI CƯNG!', x: md.x + 56, y: md.y - 30, timer: 1.2, color: '#38BDF8' };
        }
      }
    },
  });

  // -------------------------------------------------------------------------
  // 195-200: THE GRAND LẦY LỘI FINALE GAUNTLET ("ĐẠI KẾT CỤC SIÊU BỰA")
  // -------------------------------------------------------------------------

  // 195: Chữ chạy cuối phim giả "CẢM ƠN ĐÃ PHÁ ĐẢO!" + tảng đá lăn bất ngờ
  add({
    id: 'finale195_fake_end_credits',
    name: 'Màn 195',
    category: 'meta',
    onInit(s) {
      const m = ensureMeta(s);
      m.uiTroll = { kind: 'credits', title: 'CẢM ƠN BẠN ĐÃ PHÁ ĐẢO!' };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (s.player.x > 520 && !m.flagA) {
        m.flagA = true;
        if (m.uiTroll) m.uiTroll.dismissed = true;
        audio.playLaugh();
        s.comicPopup = { text: 'TƯỞNG HẾT RỒI HẢ? CHẠY ĐII!', x: 960, y: 460, timer: 1.8, color: '#FFE169' };
      }
      for (const h of m.hazards ?? []) {
        if (h.kind !== 'boulder') continue;
        if (m.flagA) {
          h.active = true;
          h.x += 410 * dt;
          h.rot = (h.rot ?? 0) + dt * 6;
        }
      }
    },
  });

  // 196: Đại tiệc vũ trường trọng lực + cửa gạch giả trước cửa thật
  add({
    id: 'finale196_gravity_disco',
    name: 'Màn 196',
    category: 'camera',
    onInit(s) {
      s.discoMode = true;
      ensureMeta(s).trampolineFloor = true;
    },
    onLand(s, plat) {
      if (plat.id === 'disco_pad') {
        s.player.vy = -1040;
        s.player.onGround = false;
        audio.playJump('blob', true);
      }
    },
    onUpdate(s, dt) {
      if (s.player.x > 520 && s.player.x < 1260) {
        s.targetCameraFlipDeg = Math.sin(s.time * 2.5) > 0 ? 180 : 0;
      } else {
        s.targetCameraFlipDeg = 0;
      }
      const decoy = s.decoyDoor;
      if (decoy && !decoy.revealed && aabbOverlap(s.player, decoy)) {
        decoy.revealed = true;
        audio.playBonk();
        s.comicPopup = { text: 'QUẨY NHẦM CỬA RỒI!', x: decoy.x + 56, y: decoy.y - 30, timer: 1.5, color: '#EC4899' };
      }
      void dt;
    },
  });

  // 197: Bộ ba ác mộng — Chó sủa + Dép tổ ong + Bàn tay khổng lồ + Cầu sập domino
  add({
    id: 'finale197_boss_rush_trio',
    name: 'Màn 197',
    category: 'entity',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      // Domino bridge
      for (const p of s.platforms) {
        if (!p.id.startsWith('dom_')) continue;
        if (!p.collapsed && s.player.x > p.x + p.w * 0.4) {
          p.collapsing = true;
          p.collapseTimer = 0.2;
        }
        if (p.collapsing && !p.collapsed) {
          p.collapseTimer = (p.collapseTimer ?? 0.2) - dt;
          if (p.collapseTimer <= 0) {
            p.collapsed = true;
            p.vy = 220;
            audio.playBonk();
          }
        } else if (p.collapsed) {
          p.vy = (p.vy ?? 0) + 1900 * dt;
          p.y += p.vy * dt;
        }
      }
      // Barking dog
      if (s.dog && !s.dog.triggered && s.player.x > 460) {
        s.dog.triggered = true;
        s.dog.active = true;
        audio.playBark();
        s.comicPopup = { text: 'GÂU GÂU! ĐUỔI KỊP RỒI!', x: s.dog.x, y: s.dog.y - 40, timer: 1.3, color: '#FF4D5A' };
      }
      if (s.dog?.active) {
        s.dog.x += s.dog.vx * dt;
        s.dog.walkDist += Math.abs(s.dog.vx * dt);
      }
      // Slipper
      for (const h of m.hazards ?? []) {
        if (h.kind !== 'slipper') continue;
        if (!h.triggered && s.player.x > (h.triggerX ?? 760)) {
          h.triggered = true;
          h.active = true;
          audio.playSlipperWhoosh();
        }
        if (h.active) {
          h.x += h.vx * dt;
          h.rot = (h.rot ?? 0) + dt * 16;
        }
      }
    },
  });

  // 198: Thực tại vỡ vụn — BSOD -> Mẹ gọi -> Cửa thu nhỏ chạy lùi
  add({
    id: 'finale198_broken_reality',
    name: 'Màn 198',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 480) {
        m.flagA = true;
        m.timerA = 1.4;
        m.uiTroll = { kind: 'bsod', title: ':(', subtitle: 'Đang sửa lỗi Màn 198...' };
        audio.playPowerCut();
      }
      if (m.flagA && (m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        if (m.timerA! <= 0) {
          m.uiTroll = { kind: 'mom_call', title: 'MẸ GỌI: VỀ ĂN CƠM!' };
          audio.playHonk();
        }
      }
      if (!m.flagB && s.player.x > 1120) {
        m.flagB = true;
        if (m.uiTroll) m.uiTroll.dismissed = true;
        s.goal.w = 64;
        s.goal.h = 84;
        s.goal.y = 736;
        s.comicPopup = { text: 'CỬA CO RÚM RỒI!', x: s.goal.x + 30, y: s.goal.y - 36, timer: 1.5, color: '#38BDF8' };
      }
    },
  });

  // 199: Ông Dev Troll Hồi Sinh 2.0 (4 HP, ném dép & lật màn hình!)
  add({
    id: 'finale199_dev_revenge',
    name: 'Màn 199',
    category: 'entity',
    onInit(s) {
      const m = ensureMeta(s);
      m.devBoss = {
        active: true,
        x: 1460,
        y: 520,
        hp: 4,
        maxHp: 4,
        attackTimer: 1.4,
        hurtTimer: 0,
        fixBtnX: 52,
        fixBtnY: 38,
        fixBtnActive: true,
        defeated: false,
      };
      m.uiTroll = {
        kind: 'dev_boss_bar',
        title: 'ÔNG DEV TROLL 2.0',
        bossHp: 4,
        bossMaxHp: 4,
        fixBtnX: 52,
        fixBtnY: 38,
        fixBtnActive: true,
      };
    },
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      const boss = m.devBoss;
      if (!boss || boss.defeated) return;
      boss.y = 500 + Math.sin(s.time * 3.1) * 42;
      boss.attackTimer -= dt;
      if (boss.hurtTimer > 0) boss.hurtTimer -= dt;
      if (boss.attackTimer <= 0) {
        boss.attackTimer = 1.9;
        if (!m.hazards) m.hazards = [];
        m.hazards.push({
          id: `bslip_${Date.now()}`,
          kind: 'slipper',
          x: boss.x - 20,
          y: 720,
          w: 76,
          h: 38,
          vx: -540,
          vy: 0,
          active: true,
          rot: 0,
        });
        audio.playSlipperWhoosh();
      }
      if (m.hazards && m.hazards.length > 0) {
        for (const h of m.hazards) {
          if (h.kind !== 'slipper' || !h.active) continue;
          h.x += h.vx * dt;
          h.rot = (h.rot ?? 0) + dt * 15;
          if (h.x < -120) h.active = false;
        }
        m.hazards = m.hazards.filter((h) => h.active);
      }
      if (m.uiTroll) {
        m.uiTroll.bossHp = boss.hp;
        m.uiTroll.fixBtnX = boss.fixBtnX;
        m.uiTroll.fixBtnY = boss.fixBtnY;
        m.uiTroll.fixBtnActive = boss.fixBtnActive;
      }
    },
    onGoalTouch(s) {
      const boss = ensureMeta(s).devBoss;
      if (boss && !boss.defeated) {
        s.comicPopup = { text: 'FIX BUG HẾT 4 MÁU ĐÃ!', x: s.goal.x + 56, y: s.goal.y - 36, timer: 1.2, color: '#FF4D5A' };
        return 'ignore';
      }
      return 'win';
    },
  });

  // 200: ĐẠI KẾT CỤC MÀN 200 — SIÊU LẦY LỘI 3 PHA (THẮNG GIẢ + PHÁO HOA + LẬT MẶT -> ĐĂNG QUANG!)
  add({
    id: 'finale200_ultimate_troll_crown',
    name: 'Màn 200',
    category: 'goal',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      // Phase 1: Fake win celebration popup + cheeky firework rockets when walking near center!
      if (!m.flagA && s.player.x > 880) {
        m.flagA = true;
        m.uiTroll = {
          kind: 'fake_win',
          title: 'CHÚC MỪNG PHÁ ĐẢO 200 MÀN!!',
          subtitle: 'Bấm nhận Vương Miện Huyền Thoại!',
        };
        s.fireworkTrapActive = true;
        s.fireworkTrapTimer = 1.6;
        s.fireworkRockets = [
          { x: 1480, y: 880, vx: -190, vy: -920, active: true, homing: true, life: 1.9, color: '#FACC15' },
          { x: 1220, y: 880, vx: 120, vy: -880, active: true, homing: false, life: 1.8, color: '#FF3B5C' },
        ];
        audio.playVictory();
        s.comicPopup = { text: 'CHƯA XONG ĐÂU CƯNG!!', x: 1120, y: 440, timer: 1.8, color: '#FFE169' };
      }
      // Update rockets gently
      if (s.fireworkTrapActive && s.fireworkTrapTimer > 0) {
        s.fireworkTrapTimer -= dt;
        for (const r of s.fireworkRockets) {
          if (!r.active) continue;
          r.life -= dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.vy += 420 * dt;
          if (r.life <= 0) r.active = false;
        }
        if (s.fireworkTrapTimer <= 0) {
          s.fireworkTrapActive = false;
        }
      }
      // Phase 2: Brief dramatic flip + dismiss fake popup + door slides slightly further
      if (!m.flagB && s.player.x > 1280) {
        m.flagB = true;
        if (m.uiTroll) m.uiTroll.dismissed = true;
        s.targetCameraFlipDeg = 180;
        s.goal.x = 1710;
        s.goal.baseX = 1710;
        audio.playLaugh();
        s.comicPopup = { text: 'LẬT MẶT PHÚT 99!!', x: 1480, y: 540, timer: 1.6, color: '#EC4899' };
      }
      // Phase 3: Mercy! Flip upright & let the legend claim the REAL Crown of 200 Levels!
      if (m.flagB && s.player.x > 1480) {
        s.targetCameraFlipDeg = 0;
        s.comicPopup = { text: 'ĐƯỢC RỒI THA CHO CƯNG ĐÓ! 👑', x: 1620, y: 580, timer: 2.0, color: '#4ADE80' };
      }
    },
    onGoalTouch() {
      return 'win';
    },
  });

  return list;
}
