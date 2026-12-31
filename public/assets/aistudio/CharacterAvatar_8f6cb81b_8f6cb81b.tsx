import { useEffect, useRef } from 'react';
import { drawCharacter } from '../game/characters';
import type { CharacterId } from '../game/types';

interface Props {
  id: CharacterId;
  active: boolean;
  size?: number;
}

export function CharacterAvatar({ id, active, size = 76 }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const drawFrame = (t: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const bounce = active ? Math.abs(Math.sin(t * 7)) * 6 : 0;
      drawCharacter(ctx, id, {
        x: size / 2,
        y: size - 6 - bounce,
        size: size * 0.74,
        facing: 1,
        scaleX: active ? 1 + Math.sin(t * 14) * 0.05 : 1,
        scaleY: active ? 1 - Math.sin(t * 14) * 0.05 : 1,
        walkDist: active ? t * 220 : 0,
        time: t,
        airTime: active && bounce > 2 ? 0.1 : 0,
        expression: active ? 'derp' : 'smug',
      });
      ctx.restore();
    };

    drawFrame(0);
    if (!active) return;

    const timer = window.setInterval(() => {
      drawFrame(performance.now() / 1000);
    }, 66);
    return () => window.clearInterval(timer);
  }, [id, active, size]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className="pointer-events-none block"
      aria-hidden="true"
    />
  );
}
