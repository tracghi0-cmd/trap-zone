import { audio } from './audio';
import { aabbOverlap } from './physics';
import type { TrapModule, WorldState } from './types';

function ensureMeta(s: WorldState) {
  if (!s.meta) s.meta = {};
  return s.meta;
}

/**
 * 50 Stealth Betrayal & Plot-Twist Trap Modules (Levels 101-150).
 * Every level opens looking 100% calm, safe, friendly, and trustworthy—
 * ZERO upfront red flags until the player walks right into the comedic flip!
 */
export function buildTraps101To150(): TrapModule[] {
  const list: TrapModule[] = [];
  const add = (mod: TrapModule) => list.push(mod);

  // 101: Tấm thảm phẳng êm ái bỗng cuộn mất dưới chân
  add({
    id: 'trust_relax_flat',
    name: 'Màn Thư Giãn',
    category: 'floor',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 760) {
        m.flagA = true;
        const rug = s.platforms.find((p) => p.id === 'mid_rug');
        if (rug) {
          rug.collapsed = true;
          audio.playSlipperWhoosh();
          s.shakeTrauma = 0.5;
          s.comicPopup = { text: 'Tưởng màn dễ hả? Rút thảm!', x: rug.x + rug.w / 2, y: rug.y - 40, timer: 1.5, color: '#FFE169' };
        }
      }
      void dt;
    },
  });

  // 102: Mũi tên an toàn -> cửa đích tụt xuống đất rồi bật lò xo lên cao
  add({
    id: 'kind_arrow_pit',
    name: 'Cửa Tụt Hố',
    category: 'goal',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 1180) {
        m.flagA = true;
        m.timerA = 1.25;
        audio.playHonk();
        s.comicPopup = { text: 'Khoan đã, tụt xuống xíu!', x: s.goal.x + 56, y: s.goal.y - 30, timer: 1.2, color: '#38BDF8' };
      }
      if (m.flagA && (m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        s.goal.y += 420 * dt;
        if (m.timerA! <= 0) {
          s.goal.y = 560;
          audio.playJump('blob', true);
        }
      }
    },
  });

  // 103: 3 đồng xu vàng thật ngon lành, đồng xu thứ 4 nổ bùm đẩy ngược!
  add({
    id: 'free_gold_parade',
    name: 'Xu Thứ 4 Bất Ngờ',
    category: 'item',
    onUpdate(s, dt) {
      if (s.player.inflating) {
        s.player.inflateTimer += dt;
        s.player.inflateScale = 1 + Math.min(1, s.player.inflateTimer / 0.7) * 0.9;
      }
    },
  });

  // 104: Cầu gỗ chắc chắn rớt kiểu domino phía sau lưng
  add({
    id: 'calm_bridge_drop',
    name: 'Cầu Domino',
    category: 'floor',
    onUpdate(s, dt) {
      for (const p of s.platforms) {
        if (!p.id.startsWith('dom_')) continue;
        if (!p.collapsed && s.player.x > p.x + p.w * 0.35) {
          p.collapsing = true;
          p.collapseTimer = 0.22;
        }
        if (p.collapsing && !p.collapsed) {
          p.collapseTimer = (p.collapseTimer ?? 0.2) - dt;
          if (p.collapseTimer <= 0) {
            p.collapsed = true;
            p.vy = 200;
            audio.playBonk();
          }
        } else if (p.collapsed) {
          p.vy = (p.vy ?? 0) + 1800 * dt;
          p.y += p.vy * dt;
        }
      }
    },
  });

  // 105: Cửa đích ngáp ngủ rồi đóng sập dán giấy "NGỦ TRƯA"
  add({
    id: 'sleepy_door_yawn',
    name: 'Cửa Ngủ Trưa',
    category: 'goal',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 1280) {
        m.flagA = true;
        m.timerA = 1.6;
        audio.playPowerCut();
        s.comicPopup = { text: 'Zzz... Cửa nghỉ trưa!', x: s.goal.x + 56, y: s.goal.y - 36, timer: 1.6, color: '#A855F7' };
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
      }
    },
    onGoalTouch(s) {
      const m = ensureMeta(s);
      if ((m.timerA ?? 0) > 0) {
        s.player.vx = -380;
        s.player.vy = -260;
        audio.playHonk();
        return 'ignore';
      }
      return 'win';
    },
  });

  // 106: Bệ thứ 2 hiền lành bỗng chao tuột xuống làm thang máy đi xuống hố
  add({
    id: 'polite_step_tilt',
    name: 'Thang Máy Phản Bội',
    category: 'floor',
    onLand(s, plat) {
      if (plat.id === 'drop_step' && !plat.collapsing) {
        plat.collapsing = true;
        plat.vy = 140;
        audio.playHonk();
        s.comicPopup = { text: 'Đi xuống tầng hầm nha!', x: plat.x + 110, y: plat.y - 34, timer: 1.3, color: '#F97316' };
      }
    },
    onUpdate(s, dt) {
      const p = s.platforms.find((x) => x.id === 'drop_step');
      if (p && p.collapsing) {
        p.vy = (p.vy ?? 0) + 750 * dt;
        p.y += p.vy * dt;
      }
    },
  });

  // 107: Bệ trắng sáng lún mềm xuyên tuột xuống hố
  add({
    id: 'soft_cloud_floor',
    name: 'Sàn Kẹo Bông',
    category: 'floor',
    onLand(s, plat) {
      if (plat.id === 'soft_mid' && !plat.collapsed) {
        plat.collapsed = true;
        audio.playFart();
        s.comicPopup = { text: 'Mềm quá lún luôn!', x: plat.x + plat.w / 2, y: plat.y - 36, timer: 1.3, color: '#F472B6' };
      }
    },
  });

  // 108: Nhảy cao ăn xu -> cụng đầu thanh xà vô hình rớt xuống gai nhô sau
  add({
    id: 'twin_safe_coins',
    name: 'Thanh Xà Vô Hình',
    category: 'item',
    onUpdate(s) {
      if (s.player.y < 590 && s.player.x > 640 && s.player.x < 1180) {
        s.player.vy = 480;
        audio.playBonk();
        for (const sp of s.spikes) {
          sp.emerging = true;
          sp.extend = 1;
        }
        s.comicPopup = { text: 'CỐP! Tham xu quá!', x: s.player.x + 28, y: s.player.y - 24, timer: 1.1, color: '#FACC15' };
      }
    },
  });

  // 109: Thảm xanh êm biến thành băng chuyền siêu tốc 2.4x
  add({
    id: 'smooth_speed_carpet',
    name: 'Thảm Siêu Tốc',
    category: 'floor',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 620) {
        m.flagA = true;
        m.speedMult = 2.35;
        audio.playSlipperWhoosh();
        s.comicPopup = { text: 'PHÓNG VÙ VÙ!!', x: s.player.x + 40, y: s.player.y - 36, timer: 1.2, color: '#38BDF8' };
      }
    },
  });

  // 110: Cửa đích thu nhỏ dần bằng cái nắp chai khi lại gần
  add({
    id: 'steady_goal_shrink',
    name: 'Cửa Thu Nhỏ',
    category: 'goal',
    onUpdate(s, dt) {
      if (s.player.x > 1120 && s.goal.w > 46) {
        s.goal.w = Math.max(46, s.goal.w - 140 * dt);
        s.goal.h = Math.max(60, s.goal.h - 175 * dt);
        s.goal.y = 820 - s.goal.h;
      }
    },
  });

  // 111: Nắng đẹp hiền hòa -> sàn giữa trượt lệch sang phải bất ngờ
  add({
    id: 'peaceful_sun_drop',
    name: 'Sàn Trượt Ngang',
    category: 'floor',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 580) {
        m.flagA = true;
        audio.playHonk();
      }
      if (m.flagA) {
        const mid = s.platforms.find((p) => p.id === 'slide_mid');
        if (mid && mid.x < 1040) {
          mid.x += 340 * dt;
        }
      }
    },
  });

  // 112: Cờ checkpoint giả -> chạm vào bật lò xo đá văng ngược!
  add({
    id: 'quiet_checkpoint_lie',
    name: 'Checkpoint Giả',
    category: 'item',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 780 && s.player.x < 880) {
        m.flagA = true;
        s.player.vx = -640;
        s.player.vy = -780;
        audio.playLaugh();
        s.comicPopup = { text: 'Cờ giả đấy! Haha!', x: 820, y: 660, timer: 1.6, color: '#FFE169' };
      }
    },
  });

  // 113: Trái tim/bình máu giả -> quay 180° chạy ngược về vực!
  add({
    id: 'healing_heart_bait',
    name: 'Bình Thuốc Quay Xe',
    category: 'item',
    onUpdate(s) {
      if (s.player.shrunk && !ensureMeta(s).flagA) {
        ensureMeta(s).flagA = true;
        s.reversedRun = true;
        audio.playLaugh();
        s.comicPopup = { text: 'Uống nhầm thuốc lú!', x: s.player.x, y: s.player.y - 40, timer: 1.5, color: '#FF4D5A' };
      }
    },
  });

  // 114: Thảm đỏ "CHÀO MỪNG" ngay trước cửa kéo trượt ngã vượt quá cửa
  add({
    id: 'welcome_mat_trip',
    name: 'Thảm Chào Mừng',
    category: 'floor',
    onUpdate(s, dt) {
      if (s.player.slipping) {
        s.player.slipTimer += dt;
        s.player.vx = 920;
        s.player.vy = Math.min(s.player.vy, -120);
        if (s.player.slipTimer > 0.9) s.player.slipping = false;
      }
    },
  });

  // 115: Hộp quà bình thường giữa đường -> rơi tạ 100T lật mặt
  add({
    id: 'gift_box_surprise',
    name: 'Hộp Quà Bất Ngờ',
    category: 'item',
    onUpdate(s, dt) {
      for (const prop of s.props) {
        if (prop.kind !== 'gift_anvil') continue;
        if (!prop.active && s.player.x > prop.x - 160) {
          prop.active = true;
          audio.playPianoCrash();
          s.comicPopup = { text: 'MỞ QUÀ NÈ!!', x: prop.x + 36, y: 260, timer: 1.1, color: '#FF4D5A' };
        }
        if (prop.active) {
          prop.vy = (prop.vy ?? 0) + 2150 * dt;
          prop.y += prop.vy * dt;
          if (prop.y > 750) {
            prop.y = 750;
            prop.vy = 0;
          }
        }
      }
    },
  });

  // 116: Thảm đỏ VIP tách đôi lộ gai ẩn
  add({
    id: 'VIP_red_carpet',
    name: 'Thảm Đỏ VIP',
    category: 'spike',
    onUpdate(s, dt) {
      for (const sp of s.spikes) {
        if (s.player.x > sp.x - 150) {
          sp.emerging = true;
          sp.extend = Math.min(1, sp.extend + dt * 9);
        }
      }
    },
  });

  // 117: Chú chó hiền lành nằm ngủ -> đi qua nó sủa giật mình nhảy lên gai!
  add({
    id: 'friendly_dog_betray',
    name: 'Chó Hiền Giả Vờ',
    category: 'entity',
    onUpdate(s, dt) {
      const d = s.dog;
      if (!d) return;
      if (!d.triggered && s.player.x > d.x - 110) {
        d.triggered = true;
        d.active = true;
        audio.playBark();
        s.player.vy = -780;
        s.player.vx = -320;
        s.comicPopup = { text: 'GÂU!! DẬY RỒI!', x: d.x, y: d.y - 40, timer: 1.4, color: '#FF4D5A' };
      }
      if (d.active && d.triggered) {
        d.x += d.vx * dt;
        d.walkDist += Math.abs(d.vx * dt);
      }
    },
  });

  // 118: Đồng xu bình thường kích hoạt nam châm kéo ngược dính tường trái
  add({
    id: 'bonus_coin_magnet',
    name: 'Xu Nam Châm',
    category: 'item',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (s.coins.some((c) => c.collected) && !m.flagA) {
        m.flagA = true;
        m.timerA = 0.85;
        audio.playGravityFlip();
        s.comicPopup = { text: 'Hút ngược về nhà!', x: s.player.x, y: s.player.y - 36, timer: 1.3, color: '#38BDF8' };
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        s.player.vx -= 1400 * dt;
      }
    },
  });

  // 119: Cà phê năng lượng -> phóng 3x mất thắng
  add({
    id: 'coffee_turbo_crash',
    name: 'Cà Phê Tăng Lực',
    category: 'item',
    onUpdate(s, dt) {
      if (s.player.fartBlast) {
        s.player.fartTimer += dt;
        s.player.vx = 960;
        if (s.player.fartTimer > 0.7) s.player.fartBlast = false;
      }
    },
  });

  // 120: Vừa nhảy qua rãnh -> bung dù bay siêu chậm trôi ngược!
  add({
    id: 'umbrella_float_trap',
    name: 'Dù Bay Siêu Chậm',
    category: 'physics',
    onJump(s) {
      ensureMeta(s).moonZeroG = true;
      s.player.vx -= 220;
      s.comicPopup = { text: 'Bung dù lạc trôi!', x: s.player.x + 28, y: s.player.y - 30, timer: 1.1, color: '#38BDF8' };
    },
    onLand(s) {
      ensureMeta(s).moonZeroG = false;
    },
  });

  // 121: Thang nâng hiền lành phóng thẳng lên trời
  add({
    id: 'free_elevator_up',
    name: 'Thang Máy Siêu Tốc',
    category: 'floor',
    onLand(s, plat) {
      if (plat.id === 'elev_up') {
        s.player.vy = -1280;
        audio.playGravityFlip();
        s.comicPopup = { text: 'Lên cung trăng!', x: plat.x + 90, y: plat.y - 30, timer: 1.2, color: '#38BDF8' };
      }
    },
  });

  // 122: Chiếc ghế êm -> ngủ gật đúng lúc gai mọc lên!
  add({
    id: 'nice_bench_nap',
    name: 'Ngủ Gật Giữa Đường',
    category: 'item',
    onUpdate(s, dt) {
      if (s.player.sleepTimer > 0) {
        s.player.sleepTimer -= dt;
        for (const sp of s.spikes) {
          sp.emerging = true;
          sp.extend = Math.min(1, sp.extend + dt * 4);
        }
      }
    },
  });

  // 123: Cúp vàng sát đích hóa bóng bay nổ đẩy ngược
  add({
    id: 'trophy_decoy_bonk',
    name: 'Cúp Bóng Bay',
    category: 'item',
    onUpdate(s) {
      const m = ensureMeta(s);
      for (const prop of s.props) {
        if (prop.kind === 'pizza' && prop.used && !m.flagA) {
          m.flagA = true;
          s.player.inflating = false;
          s.player.vx = -620;
          s.player.vy = -440;
          audio.playHonk();
          s.comicPopup = { text: 'Bóng bay giả đấy!', x: prop.x, y: prop.y - 40, timer: 1.4, color: '#FFE169' };
        }
      }
    },
  });

  // 124: Băng-rôn "CHÚC MỪNG" rơi nhẹ xuống cản đường
  add({
    id: 'congrats_banner_drop',
    name: 'Băng Rôn Sắt',
    category: 'entity',
    onUpdate(s, dt) {
      const h = ensureMeta(s).hudWall;
      if (!h) return;
      if (s.player.x > 640) {
        h.active = true;
        h.x = Math.max(1060, h.x - 160 * dt);
      }
    },
  });

  // 125: Đang đi bình thường -> rơi lên trời 1.1s rồi rơi xuống lại
  add({
    id: 'delayed_gravity_flip',
    name: 'Trọng Lực Ngầm',
    category: 'physics',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 960) {
        m.flagA = true;
        m.timerA = 0.95;
        s.gravityDir = -1;
        audio.playGravityFlip();
        s.comicPopup = { text: 'Ơ?! Ngược trời rồi!', x: s.player.x, y: s.player.y - 36, timer: 1.2, color: '#A855F7' };
      }
      if ((m.timerA ?? 0) > 0) {
        m.timerA! -= dt;
        if (m.timerA! <= 0) s.gravityDir = 1;
      }
    },
  });

  // 126: Đi qua 50% sân màn hình tự lật gương im lặng
  add({
    id: 'delayed_mirror_screen',
    name: 'Lật Gương Lén',
    category: 'camera',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 880) {
        m.flagA = true;
        s.targetCameraMirrorX = -1;
        audio.playHonk();
      }
    },
  });

  // 127: Đang chạy phải bỗng tự moonwalk giật lùi
  add({
    id: 'delayed_reverse_run',
    name: 'Moonwalk Bất Ngờ',
    category: 'physics',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 960) {
        m.flagA = true;
        s.reversedRun = true;
        audio.playBananaSlip();
        s.comicPopup = { text: 'Đi giật lùi chơi!', x: s.player.x, y: s.player.y - 40, timer: 1.4, color: '#FACC15' };
      }
    },
  });

  // 128: Sàn liền mạch tách đôi ngay dưới chân!
  add({
    id: 'sneaky_floor_split',
    name: 'Sàn Tách Đôi',
    category: 'floor',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 700) {
        m.flagA = true;
        audio.playTrapSnap();
      }
      if (m.flagA) {
        const right = s.platforms.find((p) => p.id === 'sp_r');
        if (right && right.x < 1080) right.x += 420 * dt;
      }
    },
  });

  // 129: Cửa đích lùi lịch sự 320px đúng lúc chạm gần
  add({
    id: 'door_steps_aside',
    name: 'Cửa Né Nhẹ',
    category: 'goal',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > s.goal.x - 160) {
        m.flagA = true;
        audio.playHonk();
        s.comicPopup = { text: 'Chưa tới đâu!', x: s.goal.x, y: s.goal.y - 34, timer: 1.1, color: '#FACC15' };
      }
      if (m.flagA && s.goal.x < 1760) {
        s.goal.x += 480 * dt;
        s.goal.baseX = s.goal.x;
      }
    },
  });

  // 130: Bấm nhảy đúp bị tịch thu cú nhảy thứ 2!
  add({
    id: 'double_jump_steal',
    name: 'Cướp Nhảy Đúp',
    category: 'physics',
    onInit(s) {
      s.player.maxJumps = 1;
    },
    onJump(s) {
      if (s.player.jumpsLeft === 0) {
        s.comicPopup = { text: 'Hết lượt nhảy đúp!', x: s.player.x + 28, y: s.player.y - 30, timer: 0.9, color: '#FF4D5A' };
      }
    },
  });

  // 131: Đất cứng biến thành lò xo khi tiếp đất
  add({
    id: 'heavy_landing_bounce',
    name: 'Đất Nảy Giả',
    category: 'floor',
    onLand(s, plat) {
      if (plat.id === 'bounce_end') {
        s.player.vy = -960;
        audio.playJump('blob', true);
      }
    },
  });

  // 132: Trần cao yên ả trôi êm xuống chặn đường
  add({
    id: 'ceiling_drop_quiet',
    name: 'Trần Rơi Êm',
    category: 'floor',
    onUpdate(s, dt) {
      if (s.player.x > 620) {
        const ceil = s.platforms.find((p) => p.id === 'q_ceil');
        if (ceil && ceil.y < 600) ceil.y += 280 * dt;
      }
    },
  });

  // 133: Đất nâu ngụy trang sân băng siêu trơn
  add({
    id: 'stealth_ice_patch',
    name: 'Băng Ngụy Trang',
    category: 'floor',
    onInit(s) {
      s.iceMode = true;
    },
  });

  // 134: Đi qua giữa sân nhân vật bỗng teo tí hon!
  add({
    id: 'stealth_tiny_scale',
    name: 'Teo Nhỏ Bất Ngờ',
    category: 'physics',
    onUpdate(s) {
      if (s.player.x > 680 && !s.player.shrunk) {
        s.player.shrunk = true;
        audio.playHonk();
        s.comicPopup = { text: 'Ơ?! Bé tí rồi!', x: s.player.x, y: s.player.y - 30, timer: 1.2, color: '#A855F7' };
      }
    },
  });

  // 135: Đi gần đích bỗng phình béo lăn ì ạch
  add({
    id: 'stealth_fat_steps',
    name: 'Béo Đột Ngột',
    category: 'physics',
    onUpdate(s, dt) {
      if (s.player.x > 740) {
        s.player.fatness = Math.min(1.5, s.player.fatness + dt * 1.4);
      }
    },
  });

  // 136: Lag giả 99% đúng sát 120px trước cửa đích!
  add({
    id: 'fake_lag_late',
    name: 'Lưu Game 99%',
    category: 'ui',
    onUpdate(s, dt) {
      if (!s.lagTriggered && s.player.x > 1380) {
        s.lagTriggered = true;
        s.lagFrozen = true;
        s.lagTimer = 1.1;
        audio.playErrorBeep();
      }
      if (s.lagFrozen) {
        s.lagTimer -= dt;
        if (s.lagTimer <= 0) {
          s.lagFrozen = false;
          s.lagCleared = true;
          s.player.vy = -520;
        }
      }
    },
  });

  // 137: Cửa phải biến thành tường gạch, cửa thật nhảy qua bên trái!
  add({
    id: 'silent_goal_swap',
    name: 'Cửa Đảo Chỗ Lén',
    category: 'goal',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 1180) {
        m.flagA = true;
        s.decoyDoor = { x: 1640, y: 675, w: 112, h: 145, revealed: true, kind: 'brick' };
        s.goal.x = 180;
        s.goal.baseX = 180;
        s.reversedRun = true;
        audio.playLaugh();
        s.comicPopup = { text: 'Đi lộn rồi! Bên trái kìa!', x: 1480, y: 580, timer: 1.8, color: '#FFE169' };
      }
    },
  });

  // 138: Đường sạch -> sát đích bung quảng cáo giả!
  add({
    id: 'late_fake_ad',
    name: 'Quảng Cáo Phút 90',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 980) {
        m.flagA = true;
        m.uiTroll = { kind: 'fake_ad', timer: 3.5, dismissed: false };
        audio.playHonk();
      }
      if (m.uiTroll && !m.uiTroll.dismissed && (m.uiTroll.timer ?? 0) > 0) {
        m.uiTroll.timer = Math.max(0, m.uiTroll.timer! - dt);
        if (m.uiTroll.timer === 0) m.uiTroll.dismissed = true;
      }
    },
  });

  // 139: Giữa màn bất ngờ BSOD 1.5s + dép tổ ong bay tới!
  add({
    id: 'late_fake_bsod',
    name: 'BSOD Bất Thình Lình',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 740) {
        m.flagA = true;
        m.timerA = 1.4;
        m.uiTroll = { kind: 'bsod', progress: 0 };
        audio.playErrorBeep();
      }
      if (m.uiTroll?.kind === 'bsod' && !m.uiTroll.dismissed) {
        m.timerA = Math.max(0, (m.timerA ?? 0) - dt);
        m.uiTroll.progress = Math.min(100, Math.round((1 - m.timerA / 1.4) * 100));
        if (m.timerA <= 0) m.uiTroll.dismissed = true;
      }
    },
  });

  // 140: Giữa sân giả vờ sập nguồn 1% rồi mọc gai
  add({
    id: 'late_fake_battery',
    name: 'Sập Nguồn Lén',
    category: 'camera',
    onUpdate(s, dt) {
      if (!s.lowBatteryTriggered && s.player.x > 880) {
        s.lowBatteryTriggered = true;
        s.lowBatteryActive = true;
        s.lowBatteryTimer = 1.8;
        audio.playPowerCut();
      }
      if (s.lowBatteryActive) {
        s.lowBatteryTimer -= dt;
        if (s.lowBatteryTimer <= 0) {
          s.lowBatteryActive = false;
          for (const sp of s.spikes) {
            sp.emerging = true;
            sp.extend = 1;
          }
        }
      }
    },
  });

  // 141: Sân sạch bóng -> cúp điện đột ngột + gai mọc giữa sân!
  add({
    id: 'late_blackout_giggle',
    name: 'Lại Quên Đóng Tiền Điện',
    category: 'camera',
    onUpdate(s, dt) {
      if (!s.blackoutTriggered && s.player.x > 720) {
        s.blackoutTriggered = true;
        s.blackoutActive = true;
        s.blackoutTimer = 1.25;
        s.blackoutText = 'LẠI QUÊN ĐÓNG TIỀN ĐIỆN';
        audio.playPowerCut();
      }
      if (s.blackoutActive) {
        s.blackoutTimer -= dt;
        if (s.blackoutTimer <= 0) {
          s.blackoutActive = false;
          for (const sp of s.spikes) {
            sp.emerging = true;
            sp.extend = 1;
          }
          audio.playLaugh();
        }
      }
    },
  });

  // 142: Hiện mất Wi-Fi giả ngay trước hố thật
  add({
    id: 'late_wifi_fake_pit',
    name: 'Mất Wi-Fi Giữa Hố',
    category: 'ui',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 580) {
        m.flagA = true;
        m.uiTroll = { kind: 'fake_wifi' };
        audio.playErrorBeep();
      }
    },
  });

  // 143: Bảng đếm chết đột ngột rơi xuống ở giữa màn dễ
  add({
    id: 'silent_hud_drop',
    name: 'UI Rơi Bất Ngờ',
    category: 'ui',
    onUpdate(s, dt) {
      const fh = s.fallingHud;
      if (!fh) return;
      if (!fh.triggered && s.player.x >= fh.triggerX) {
        fh.triggered = true;
        fh.warnTimer = 0.28;
        audio.playTrapSnap();
      }
      if (fh.triggered && !fh.fallen) {
        if (fh.warnTimer > 0) {
          fh.warnTimer -= dt;
        } else {
          fh.vy += 2100 * dt;
          fh.y += fh.vy * dt;
          if (fh.y + fh.h > 820) {
            fh.y = 820 - fh.h;
            fh.fallen = true;
            audio.playBonk();
            s.shakeTrauma = 0.65;
          }
        }
      }
    },
  });

  // 144: Ban đầu sạch trơn -> 1.1s sau hiện nút "TẶNG BỎ QUA MIỄN PHÍ" giả!
  add({
    id: 'late_fake_skip_bait',
    name: 'Quà Skip Muộn',
    category: 'ui',
    onUpdate(s) {
      if (!s.fakeSkipTriggered && !s.fakeSkipVisible && s.player.x > 720) {
        s.fakeSkipVisible = true;
        audio.playHonk();
      }
    },
  });

  // 145: Đang nhảy qua hố thì tin nhắn Mẹ gọi che tầm nhìn!
  add({
    id: 'late_mom_text',
    name: 'Mẹ Nhắn Giữa Chừng',
    category: 'ui',
    onUpdate(s) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 640) {
        m.flagA = true;
        m.uiTroll = { kind: 'mom_call', dismissed: false };
        audio.playAlarmBell();
      }
    },
  });

  // 146: Tới giữa sân nút NHẢY bỗng bỏ chạy 3s
  add({
    id: 'sneaky_runaway_jump',
    name: 'Nút Nhảy Trốn Muộn',
    category: 'ui',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 620) {
        m.flagA = true;
        s.runawayJumpActive = true;
        s.runawayJumpTimer = 3.0;
        s.runawayJumpX = 50;
        s.runawayJumpY = 72;
        audio.playHonk();
      }
      if (s.runawayJumpActive && s.runawayJumpTimer > 0) {
        s.runawayJumpTimer = Math.max(0, s.runawayJumpTimer - dt);
      }
    },
  });

  // 147: Sân trống bỗng bật Đèn Đỏ tuýt còi!
  add({
    id: 'sneaky_traffic_red',
    name: 'Đèn Đỏ Bất Ngờ',
    category: 'meta',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 760) {
        m.flagA = true;
        m.trafficLight = { color: 'red', timer: 1.4, grace: 0.45 };
        m.uiTroll = { kind: 'traffic_badge', light: 'red' };
        audio.playSiren();
      }
      if (m.trafficLight && m.trafficLight.color === 'red') {
        m.trafficLight.grace = Math.max(0, m.trafficLight.grace - dt);
        m.trafficLight.timer -= dt;
        if (m.trafficLight.timer <= 0) {
          m.trafficLight.color = 'green';
          if (m.uiTroll) m.uiTroll.light = 'green';
        }
      }
    },
  });

  // 148: Cửa đứng yên rất chuẩn -> sát 180px hóa bồn cầu!
  add({
    id: 'sneaky_door_toilet',
    name: 'Cửa Toilet Lén',
    category: 'goal',
    onUpdate(s, dt) {
      const g = s.goal;
      if (g.morphsToToilet && !g.isToilet && Math.abs(s.player.x - g.x) < 200) {
        g.isToilet = true;
        audio.playFlush();
        s.comicPopup = { text: 'Lại bồn cầu!', x: g.x + 56, y: g.y - 34, timer: 1.4, color: '#38BDF8' };
      }
      if ((g.toiletFlushTimer ?? 0) > 0) {
        g.toiletFlushTimer = (g.toiletFlushTimer ?? 0) - dt;
        s.player.flushSwirl += dt * 16;
      }
    },
    onGoalTouch(s) {
      const g = s.goal;
      if (!g.isToilet) return 'win';
      const landedOnTop = s.player.y + s.player.h <= g.y + 44 && s.player.vy >= -40;
      if (landedOnTop) return 'win';
      g.toiletFlushTimer = 0.8;
      audio.playFlush();
      return 'die';
    },
  });

  // 149: Cửa cười tươi hiền -> sát 200px há mồm quái vật!
  add({
    id: 'sneaky_monster_mouth',
    name: 'Cửa Quái Vật Lén',
    category: 'goal',
    onUpdate(s, dt) {
      const g = s.goal;
      if (!g.isMonster) return;
      if (Math.abs(s.player.x - g.x) < 220 && !g.monsterActive) {
        g.monsterActive = true;
        audio.playChomp();
      }
      const target = g.monsterActive ? 1 : 0;
      g.monsterOpen = (g.monsterOpen ?? 0) + (target - (g.monsterOpen ?? 0)) * Math.min(1, dt * 12);
    },
    onGoalTouch(s) {
      const g = s.goal;
      const landedOnHead = s.player.y + s.player.h <= g.y + 44 && s.player.vy >= -40;
      if (landedOnHead) return 'win';
      audio.playChomp();
      return 'die';
    },
  });

  // 150: Đại Cú Lừa Màn 150 — nhìn siêu yên bình, 3 cú lật nhẹ cực vui!
  add({
    id: 'final_twist_150',
    name: 'Đại Cú Lừa 150',
    category: 'goal',
    onUpdate(s, dt) {
      const m = ensureMeta(s);
      if (!m.flagA && s.player.x > 1020) {
        m.flagA = true;
        m.uiTroll = {
          kind: 'fake_win',
          title: 'CHÚC MỪNG PHÁ ĐẢO 150!',
          subtitle: 'Bấm nhận cúp huyền thoại!',
        };
        audio.playVictory();
      }
      if (!m.flagB && s.player.x > 1420) {
        m.flagB = true;
        if (m.uiTroll) m.uiTroll.dismissed = true;
        s.goal.x = 1720;
        s.goal.baseX = 1720;
        s.comicPopup = { text: 'Bước thêm tí nữa đi cưng!', x: 1580, y: 580, timer: 1.6, color: '#FFE169' };
        audio.playLaugh();
      }
      void dt;
    },
    onGoalTouch() {
      return 'win';
    },
  });

  return list;
}
