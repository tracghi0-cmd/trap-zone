import type { CSSProperties } from 'react';
import { VolumeX, WifiOff, X } from 'lucide-react';
import type { UiTrollSnapshot } from '../game/types';

interface Props {
  troll?: UiTrollSnapshot;
  onAction: (action: string, value?: string | number) => void;
}

export function UiTrollOverlay({ troll, onAction }: Props) {
  if (!troll || troll.dismissed || troll.kind === 'none') return null;

  switch (troll.kind) {
    case 'fake_ad':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-1/2 z-20 w-[min(90vw,420px)] -translate-x-1/2 -translate-y-1/2">
          <div
            className="rgb-led-card relative rounded-3xl p-5 text-center"
            style={{ '--card-bg': '#FFE169' } as CSSProperties}
          >
            {/* Big decoy X button */}
            <button
              type="button"
              onClick={() => onAction('ad_fake_close')}
              aria-label="Đóng quảng cáo"
              className="rgb-led-btn absolute -right-3 -top-3 flex h-11 w-11 items-center justify-center rounded-full text-white"
              style={{ '--btn-bg': '#FF4D5A' } as CSSProperties}
            >
              <X className="h-6 w-6 stroke-[3]" />
            </button>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A3412]">
              QUẢNG CÁO ({(troll.timer ?? 0).toFixed(1)}s)
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#162231]">
              GIẢM BÉO SIÊU TỐC TRONG 3 GIÂY!
            </div>
            <div className="mt-1 text-xs font-bold text-[#475569]">
              Bấm nút đỏ ở trên để nhận 100kg mỡ miễn phí
            </div>
            {/* Tiny REAL close button hidden bottom-right */}
            <button
              type="button"
              onClick={() => onAction('ad_real_close')}
              className="mt-3 text-[11px] font-bold text-[#64748b] underline hover:text-[#162231]"
            >
              bỏ qua thật
            </button>
          </div>
        </div>
      );

    case 'fake_win':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-24 z-20 w-[min(88vw,380px)] -translate-x-1/2">
          <div className="rgb-led-card flex flex-col items-center gap-2 rounded-3xl p-5 text-center">
            <div className="font-display text-2xl font-extrabold text-[#15803d]">
              {troll.title ?? 'QUA MÀN!'}
            </div>
            <div className="text-xs font-bold text-[#475569]">{troll.subtitle}</div>
            <button
              type="button"
              onClick={() => onAction('fake_win_click')}
              className="rgb-led-btn mt-1 rounded-2xl px-6 py-2.5 font-display text-xl font-extrabold text-[#162231]"
              style={{ '--btn-bg': '#4ADE80' } as CSSProperties}
            >
              MÀN TIẾP THEO →
            </button>
          </div>
        </div>
      );

    case 'bsod':
      return (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#0057B7]/95 p-6 text-center text-white">
          <div className="font-display text-7xl font-extrabold">:(</div>
          <div className="mt-3 font-display text-3xl font-extrabold">
            LỖI: NÃO_NGƯỜI_CHƠI.EXE
          </div>
          <div className="mt-2 text-sm font-semibold opacity-90">
            Đang thu thập dữ liệu cười khịa... {troll.progress ?? 0}%
          </div>
          <div className="mt-4 h-4 w-64 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white transition-all duration-100"
              style={{ width: `${troll.progress ?? 0}%` }}
            />
          </div>
        </div>
      );

    case 'slider_bridge':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-20 w-[min(86vw,340px)] -translate-x-1/2">
          <div className="rgb-led-card rounded-2xl px-4 py-3 text-center">
            <div className="text-xs font-extrabold uppercase text-[#162231]">
              ÂM LƯỢNG: {troll.sliderVal ?? 0}%
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={troll.sliderVal ?? 0}
              onChange={(e) => onAction('slider_bridge', Number(e.target.value))}
              className="mt-1.5 w-full accent-[#FF4D5A]"
              aria-label="Kéo thanh âm lượng"
            />
          </div>
        </div>
      );

    case 'captcha':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-24 z-20 w-[min(90vw,360px)] -translate-x-1/2">
          <div className="rgb-led-card rounded-3xl p-4 text-center">
            <div className="text-xs font-extrabold uppercase text-[#FF4D5A]">
              XÁC MINH KHÔNG PHẢI GÀ
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-[#162231]">
              Bấm vào con VỊT!
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onAction('captcha_pick', 'chicken')}
                className="rgb-led-btn rounded-xl py-3 text-2xl font-extrabold text-[#162231]"
                style={{ '--btn-bg': '#fffdf7' } as CSSProperties}
              >
                GÀ
              </button>
              <button
                type="button"
                onClick={() => onAction('captcha_pick', 'duck')}
                className="rgb-led-btn rounded-xl py-3 text-2xl font-extrabold text-[#162231]"
                style={{ '--btn-bg': '#FFE169' } as CSSProperties}
              >
                VỊT
              </button>
              <button
                type="button"
                onClick={() => onAction('captcha_pick', 'fish')}
                className="rgb-led-btn rounded-xl py-3 text-2xl font-extrabold text-[#162231]"
                style={{ '--btn-bg': '#fffdf7' } as CSSProperties}
              >
                CÁ
              </button>
            </div>
          </div>
        </div>
      );

    case 'mom_call':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-20 w-[min(92vw,400px)] -translate-x-1/2">
          <div className="rgb-led-card rounded-3xl p-4 text-center">
            <div className="text-xs font-extrabold uppercase text-[#FF4D5A]">
              TIN NHẮN TỪ MẸ
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#162231]">
              TẮT MÁY RA ĂN CƠM NGAY!
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onAction('mom_obey')}
                className="rgb-led-btn flex-1 rounded-xl py-2 text-sm font-extrabold text-white"
                style={{ '--btn-bg': '#FF4D5A' } as CSSProperties}
              >
                Dạ con tắt liền
              </button>
              <button
                type="button"
                onClick={() => onAction('mom_5min')}
                className="rgb-led-btn flex-1 rounded-xl py-2 text-sm font-extrabold text-[#162231]"
                style={{ '--btn-bg': '#4ADE80' } as CSSProperties}
              >
                5 phút nữa mẹ ơi
              </button>
            </div>
          </div>
        </div>
      );

    case 'fake_update':
      return (
        <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 w-[min(90vw,420px)] -translate-x-1/2 -translate-y-1/2">
          <div className="rgb-led-card rounded-3xl p-5 text-center">
            <div className="font-display text-2xl font-extrabold text-[#162231]">
              Đang cập nhật game... {troll.progress ?? 0}%
            </div>
            <div className="mt-2 h-4 w-full overflow-hidden rounded-full border-2 border-[#162231] bg-[#e2e8f0]">
              <div
                className="h-full bg-[#38BDF8]"
                style={{ width: `${troll.progress ?? 0}%` }}
              />
            </div>
            <div className="mt-2 text-xs font-bold text-[#64748b]">
              Vui lòng không nhảy... (đùa đấy!)
            </div>
          </div>
        </div>
      );

    case 'fake_mute':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-24 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={() => onAction('fake_mute_click')}
            className="rgb-led-btn flex items-center gap-2 rounded-2xl px-5 py-3 font-display text-xl font-extrabold text-white"
            style={{ '--btn-bg': '#FF4D5A' } as CSSProperties}
          >
            <VolumeX className="h-5 w-5" />
            <span>ỒN QUÁ! BẤM ĐỂ TẮT TIẾNG</span>
          </button>
        </div>
      );

    case 'fake_restart_btn':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={() => onAction('fake_restart_click')}
            className="rgb-led-btn rounded-2xl px-7 py-4 font-display text-2xl font-extrabold text-[#162231]"
            style={{ '--btn-bg': '#FFE169' } as CSSProperties}
          >
            CHƠI LẠI NGAY
          </button>
        </div>
      );

    case 'fake_wifi':
      return (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2">
          <div
            className="rgb-led-card flex items-center gap-2 rounded-2xl px-4 py-2 font-display text-xl font-extrabold text-white"
            style={{ '--card-bg': '#FF4D5A' } as CSSProperties}
          >
            <WifiOff className="h-5 w-5" />
            <span>MẤT KẾT NỐI WI-FI</span>
          </div>
        </div>
      );

    case 'password_gate':
      return (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-20 w-[min(90vw,310px)] -translate-x-1/2">
          <div className="rgb-led-card rounded-3xl p-4 text-center">
            <div className="text-xs font-extrabold uppercase text-[#162231]">
              CỬA ĐÍCH ĐÃ KHÓA (1234?)
            </div>
            <div className="mt-1 rounded-xl border-2 border-[#162231] bg-[#f8fafc] py-1.5 font-display text-2xl font-extrabold tracking-[0.4em] text-[#162231]">
              {(troll.password ?? '').padEnd(4, '•')}
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {['1', '2', '3', '4', '0', '9', '8', '7'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onAction('password_digit', d)}
                  className="rgb-led-btn rounded-xl py-2 font-display text-lg font-extrabold text-[#162231]"
                  style={{ '--btn-bg': '#fffdf7' } as CSSProperties}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      );

    case 'credits':
      return (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#0f172a]/85 text-center text-white">
          <div className="font-display text-4xl font-extrabold text-[#FFE169]">
            HẾT PHIM!
          </div>
          <div className="mt-2 text-lg font-bold">
            Cảm ơn bạn đã chơi đến màn 80... (đùa thôi chạy tiếp đi!)
          </div>
        </div>
      );

    case 'traffic_badge': {
      const col = troll.light ?? 'green';
      const sec = troll.lightTimer !== undefined ? Math.max(1, Math.ceil(troll.lightTimer)) : null;
      const bg = col === 'red' ? '#EF4444' : col === 'yellow' ? '#FACC15' : '#4ADE80';
      const textColor = col === 'red' ? '#FFFFFF' : '#162231';
      const label =
        col === 'red'
          ? 'ĐÈN ĐỎ — ĐỨNG IM!'
          : col === 'yellow'
            ? 'SẮP ĐỎ — CHUẨN BỊ!'
            : 'ĐÈN XANH — CHẠY!';
      return (
        <div className="pointer-events-none fixed left-1/2 top-[104px] z-20 -translate-x-1/2 sm:top-[76px] md:top-[84px]">
          <div
            className="rgb-led-card flex items-center gap-2 whitespace-nowrap rounded-2xl px-4 py-1.5 font-display text-base font-extrabold sm:px-5 sm:py-2 sm:text-xl"
            style={{ '--card-bg': bg, color: textColor } as CSSProperties}
          >
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#162231]"
              style={{
                backgroundColor: col === 'red' ? '#FEF2F2' : col === 'yellow' ? '#FEF9C3' : '#DCFCE7',
              }}
            />
            <span>{label}</span>
            {sec !== null && (
              <span className="tabular-nums opacity-95">({sec}s)</span>
            )}
          </div>
        </div>
      );
    }

    case 'slot_banner':
      return (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2">
          <div className="rgb-led-card flex items-center gap-3 rounded-2xl px-5 py-2 font-display text-3xl font-extrabold text-[#162231]">
            {(troll.reels ?? ['?', '?', '?']).map((r, i) => (
              <span key={i}>{r}</span>
            ))}
          </div>
        </div>
      );

    case 'dev_boss_bar':
      return (
        <>
          <div className="pointer-events-none fixed left-1/2 top-16 z-20 w-[min(86vw,360px)] -translate-x-1/2">
            <div className="rgb-led-card rounded-2xl p-2.5 text-center">
              <div className="text-xs font-extrabold uppercase text-[#FF4D5A]">
                ÔNG DEV TROLL · HP {troll.bossHp ?? 0}/{troll.bossMaxHp ?? 3}
              </div>
              <div className="mt-1 h-3.5 w-full overflow-hidden rounded-full border-2 border-[#162231] bg-[#e2e8f0]">
                <div
                  className="h-full bg-[#FF4D5A] transition-all duration-150"
                  style={{ width: `${((troll.bossHp ?? 0) / Math.max(1, troll.bossMaxHp ?? 3)) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {troll.fixBtnActive && (
            <button
              type="button"
              onClick={() => onAction('boss_fix_bug')}
              style={{
                left: `${troll.fixBtnX ?? 76}%`,
                top: `${troll.fixBtnY ?? 36}%`,
                transform: 'translate(-50%, -50%)',
                '--btn-bg': '#4ADE80',
              } as CSSProperties}
              className="rgb-led-btn pointer-events-auto fixed z-20 rounded-2xl px-5 py-2.5 font-display text-xl font-extrabold text-[#162231] transition-[left,top] duration-150"
            >
              FIX BUG!
            </button>
          )}
        </>
      );

    case 'reverse_hud':
      return (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2">
          <div
            className="rgb-led-card rounded-2xl px-4 py-1.5 font-display text-xl font-extrabold text-white"
            style={{ '--card-bg': '#A855F7' } as CSSProperties}
          >
            ← ┴∀OH
          </div>
        </div>
      );

    default:
      return null;
  }
}
