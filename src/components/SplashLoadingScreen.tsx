import { useEffect, useRef, useState } from 'react';

interface Props {
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 5000;
const FADE_OUT_MS = 300;
const POSTER_SRC =
  '/assets/aistudio/939768208_1723703922816446_4503710806607376335_n_601a3e6a_601a3e6a.webp';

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
      {/* Full-bleed attached TRAP ZONE poster artwork — unobstructed center */}
      <img
        src={POSTER_SRC}
        alt="TRAP ZONE Splash"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Deep purple bottom mask hiding the poster's baked-in static bar/text while keeping logo & chickens crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#120826_26%,rgba(18,8,38,0.85)_34%,transparent_48%)]"
      />

      {/* Dynamic progress bar & crisp spoiler-free copy anchored cleanly over the solid #120826 band */}
      <div className="relative z-10 mb-1 flex w-full max-w-xl flex-col items-center gap-2.5 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:mb-3 sm:gap-3 sm:pb-6">
        <div className="text-center font-display text-base font-extrabold tracking-wide text-[#FFE169] text-stroke-ink-sm sm:text-2xl">
          ĐỪNG TIN CÁI GÌ... KỂ CẢ CÁI GAME NÀY! 😈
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
