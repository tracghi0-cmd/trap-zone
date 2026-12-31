import { useEffect, useRef, useState } from 'react';

interface Props {
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 5000;
const FADE_OUT_MS = 300;
const POSTER_SRC =
  '/assets/aistudio/939769340_3442373722639656_5716183607674515301_n_941a0bac.webp';

export function SplashLoadingScreen({ onComplete }: Props) {
  const [progress, setProgress] = useState(1);
  const [fading, setFading] = useState(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const start = Date.now();
    let rafId = 0;
    let doneTimeout: number | null = null;
    let completed = false;
    let finished = false;

    const finishTransition = () => {
      if (completed) return;
      completed = true;
      setProgress(100);
      setFading(true);
      doneTimeout = window.setTimeout(() => {
        if (finished) return;
        finished = true;
        onCompleteRef.current();
      }, FADE_OUT_MS);
    };

    const tick = () => {
      const elapsed = Date.now() - start;
      const ratio = Math.min(1, Math.max(0, elapsed / SPLASH_DURATION_MS));
      const pct = Math.max(1, Math.min(100, Math.floor(1 + ratio * 99)));
      setProgress(pct);

      if (ratio < 1 && !completed) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishTransition();
      }
    };

    // Dual-timer guard so throttled/background tabs still complete cleanly at 5s
    rafId = requestAnimationFrame(tick);
    const safetyTimeout = window.setTimeout(finishTransition, SPLASH_DURATION_MS);

    return () => {
      finished = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimeout);
      if (doneTimeout !== null) window.clearTimeout(doneTimeout);
    };
  }, []);

  return (
    <div
      data-testid="splash-loading"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-end overflow-hidden bg-[#19082e] transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-bleed clean TRAP ZONE poster artwork — 100% sharp with no gradient overlay */}
      <img
        src={POSTER_SRC}
        alt="TRAP ZONE Splash"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Dynamic progress bar anchored cleanly in the open purple bottom 20% area */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-2.5 px-4 pb-[max(24px,env(safe-area-inset-bottom,24px))] sm:gap-3 sm:pb-8">
        <div className="text-center font-display text-base font-extrabold tracking-wide text-[#FFE169] text-stroke-ink-sm sm:text-2xl">
          ĐỪNG TIN CÁI GÌ... KỂ CẢ CÁI THANH NÀY! 😈
        </div>

        {/* Glowing Gold-Orange 3D Progress Bar */}
        <div
          className="rgb-led-border w-full rounded-full"
          style={{ padding: '3px', borderRadius: '9999px' }}
        >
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

        <p className="text-center text-xs font-extrabold tracking-wide text-white text-stroke-ink-sm sm:text-sm">
          CHỈ CẦN ĐẾN CỬA LÀ THẮNG... NẾU ĐẾN ĐƯỢC! 🔑
        </p>
      </div>
    </div>
  );
}
