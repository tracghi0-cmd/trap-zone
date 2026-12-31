import { useEffect, useState } from 'react';

interface Props {
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 7000;
const TROLL_MESSAGES = [
  'Đừng tin cái gì! Kể cả thanh tải này!',
  'Đang nạp 200 cú lừa siêu bựa...',
  'Gà Trắng đang hoảng hốt chuẩn bị!',
  'Coi chừng Ông Chú Bụng Bia phía sau...',
];

export function SplashLoadingScreen({ onComplete }: Props) {
  const [progress, setProgress] = useState(1);
  const [msgIdx, setMsgIdx] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let doneTimeout: number | null = null;
    let completed = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / SPLASH_DURATION_MS);
      const pct = Math.max(1, Math.min(100, Math.floor(1 + ratio * 99)));
      setProgress(pct);
      setMsgIdx(Math.min(TROLL_MESSAGES.length - 1, Math.floor(ratio * TROLL_MESSAGES.length)));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!completed) {
        completed = true;
        setFading(true);
        doneTimeout = window.setTimeout(() => {
          onComplete();
        }, 280);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (doneTimeout !== null) window.clearTimeout(doneTimeout);
    };
  }, [onComplete]);

  return (
    <div
      data-testid="splash-loading"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-end overflow-hidden bg-[#19082e] transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-bleed attached TRAP ZONE poster artwork */}
      <img
        src="/assets/aistudio/939768208_1723703922816446_4503710806607376335_n_601a3e6a.webp"
        alt="TRAP ZONE Splash"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Deep purple atmospheric gradient bottom for sharp legible progress UI */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#120424]/95 via-[#19082e]/35 to-[#19082e]/15"
      />

      {/* Subtle floating comic speech bubble */}
      <div className="relative z-10 mb-5 flex w-full max-w-xl flex-col items-center gap-3 px-4 pb-6 sm:mb-8 sm:pb-8">
        <div className="rgb-led-card rounded-2xl px-4 py-2 text-center [--card-bg:#fffdf7]">
          <p className="font-display text-sm font-extrabold text-[#162231] sm:text-base">
            “{TROLL_MESSAGES[msgIdx]}”
          </p>
        </div>

        <div className="text-center font-display text-lg font-extrabold tracking-wide text-[#FFE169] text-stroke-ink-sm sm:text-2xl">
          ĐANG TẢI DỮ LIỆU TRAP ZONE...
        </div>

        {/* Glowing Gold-Orange 3D Progress Bar */}
        <div className="rgb-led-border w-full rounded-full" style={{ padding: '3px', borderRadius: '9999px' }}>
          <div className="relative h-8 w-full overflow-hidden rounded-full border-2 border-[#162231] bg-[#1e1038] sm:h-10">
            <div
              className="rank-header-shimmer h-full rounded-full bg-gradient-to-r from-[#FF6B00] via-[#FFD43B] to-[#FF922B] shadow-[0_0_20px_rgba(255,212,59,0.75)] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-center font-display text-base font-black tabular-nums text-white text-stroke-ink-sm sm:text-lg">
              {progress}%
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] font-bold tracking-wide text-white/85 sm:text-xs">
          200 MÀN ĐỘC BẢN · 11 NHÂN VẬT CHIBI · NGƯỜI KHỔNG LỒ 2.5D
        </p>
      </div>
    </div>
  );
}
