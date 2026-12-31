import { useEffect, useState } from 'react';

const REPEAT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes (300,000ms)
const FADE_MS = 300;
const VISIBLE_SAFETY_MS = 12500;
const REDUCED_VISIBLE_MS = 6000;

interface Props {
  active: boolean;
}

export function LedMarqueeBanner({ active }: Props) {
  // 'visible' => bar stationary + text scrolling R->L; 'fading' => fade out; 'hidden' => waiting for next 5-min cycle
  const [phase, setPhase] = useState<'visible' | 'fading' | 'hidden'>('visible');
  const [runKey, setRunKey] = useState(0);

  // Trigger a single right-to-left pass once every 5 minutes (300,000ms) after entering the lobby
  useEffect(() => {
    if (!active) return;

    setRunKey(0);
    setPhase('visible');

    const intervalId = window.setInterval(() => {
      setRunKey((k) => k + 1);
      setPhase('visible');
    }, REPEAT_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [active]);

  // Auto-fade and hide after each pass completes (with safety guard in case tab is throttled)
  useEffect(() => {
    if (!active) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let timer: number | null = null;

    if (phase === 'visible') {
      timer = window.setTimeout(
        () => setPhase('fading'),
        prefersReduced ? REDUCED_VISIBLE_MS : VISIBLE_SAFETY_MS
      );
    } else if (phase === 'fading') {
      timer = window.setTimeout(() => setPhase('hidden'), FADE_MS);
    }

    return () => {
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [active, phase, runKey]);

  if (!active || phase === 'hidden') {
    return null;
  }

  return (
    <div
      data-testid="led-marquee-banner"
      aria-live="off"
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-[25] px-1.5 pb-[max(2px,env(safe-area-inset-bottom))] transition-opacity duration-300 ${
        phase === 'visible' ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="led-marquee-shell relative flex h-[26px] w-full items-center overflow-hidden rounded-lg">
        {/* Subtle dot-matrix / LED divider overlay */}
        <div
          aria-hidden="true"
          className="led-matrix-grid pointer-events-none absolute inset-0"
        />
        {/* Moving rainbow neon message (right -> left) */}
        <div
          key={runKey}
          className="led-marquee-track relative z-10 gap-1.5"
          onAnimationEnd={(e) => {
            if (e.animationName === 'ledScrollRightToLeft') {
              setPhase((prev) => (prev === 'visible' ? 'fading' : prev));
            }
          }}
        >
          <span aria-hidden="true" className="text-[12px] leading-none sm:text-[13px]">✨</span>
          <span className="led-rainbow-text font-display text-[12px] font-extrabold tracking-wide sm:text-[13px]">
            Hiếu chúc mọi người chơi vui vẻ không quạo nha
          </span>
          <span aria-hidden="true" className="text-[12px] leading-none sm:text-[13px]">😂</span>
          <span aria-hidden="true" className="text-[12px] leading-none sm:text-[13px]">✨</span>
        </div>
      </div>
    </div>
  );
}
