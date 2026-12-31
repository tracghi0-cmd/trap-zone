import { useEffect, useRef } from 'react';

interface Props {
  rank: 1 | 2 | 3;
  size?: number;
}

const PALETTES = {
  1: {
    light: '#FFF7B2',
    mid: '#FACC15',
    deep: '#B45309',
    rim: '#FEF9C3',
    glow: 'rgba(250, 204, 21, 0.72)',
    baseTop: '#78350F',
    baseFront: '#451A03',
    gem: '#FF3B6B',
    sparkle: '#FFFFFF',
  },
  2: {
    light: '#F8FAFC',
    mid: '#CBD5E1',
    deep: '#475569',
    rim: '#FFFFFF',
    glow: 'rgba(226, 232, 240, 0.72)',
    baseTop: '#334155',
    baseFront: '#0F172A',
    gem: '#38BDF8',
    sparkle: '#E0F2FE',
  },
  3: {
    light: '#FDE6C4',
    mid: '#D97706',
    deep: '#7C2D12',
    rim: '#FED7AA',
    glow: 'rgba(245, 158, 11, 0.62)',
    baseTop: '#431407',
    baseFront: '#270A03',
    gem: '#4ADE80',
    sparkle: '#FFEDD5',
  },
} as const;

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rot: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    const b = a + Math.PI / 4;
    ctx.lineTo(Math.cos(b) * (r * 0.28), Math.sin(b) * (r * 0.28));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a sparkling 2.5D metallic Trophy Cup (Gold / Silver / Bronze)
 * with specular rim lighting, pedestal depth, and animated star glints.
 */
export function TrophyCupCanvas({ rank, size = 76 }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);
    const pal = PALETTES[rank];
    let raf = 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const render = (ts: number) => {
      const t = reduced ? 0.8 : ts * 0.001;
      const w = size;
      const h = size;
      const s = size / 100;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Soft ambient aura glow
      const glow = ctx.createRadialGradient(50 * s, 44 * s, 6 * s, 50 * s, 44 * s, 44 * s);
      glow.addColorStop(0, pal.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(50 * s, 44 * s, 44 * s, 0, Math.PI * 2);
      ctx.fill();

      const bob = Math.sin(t * 2.8 + rank) * 2.4 * s;
      ctx.save();
      ctx.translate(0, bob);

      // Ornate winged aura behind Top 1 cup (Cao Thủ style)
      if (rank === 1) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.6 * s;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(50 * s, 40 * s);
          ctx.scale(side, 1);
          ctx.beginPath();
          ctx.moveTo(16 * s, 2 * s);
          ctx.quadraticCurveTo(42 * s, -16 * s, 44 * s, -28 * s);
          ctx.quadraticCurveTo(32 * s, -8 * s, 22 * s, 10 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Ground contact shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.beginPath();
      ctx.ellipse(50 * s, 89 * s, 24 * s, 5.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2.5D Pedestal Base
      ctx.strokeStyle = '#162231';
      ctx.lineWidth = 2.8 * s;
      ctx.lineJoin = 'round';
      ctx.fillStyle = pal.baseFront;
      ctx.beginPath();
      ctx.roundRect(28 * s, 76 * s, 44 * s, 13 * s, 4 * s);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.baseTop;
      ctx.beginPath();
      ctx.roundRect(32 * s, 70 * s, 36 * s, 9 * s, 3 * s);
      ctx.fill();
      ctx.stroke();

      // Metallic handles
      const handleGrad = ctx.createLinearGradient(16 * s, 24 * s, 84 * s, 52 * s);
      handleGrad.addColorStop(0, pal.light);
      handleGrad.addColorStop(0.5, pal.mid);
      handleGrad.addColorStop(1, pal.deep);
      ctx.strokeStyle = '#162231';
      ctx.lineWidth = 9.5 * s;
      ctx.lineCap = 'round';

      // Left handle
      ctx.beginPath();
      ctx.moveTo(28 * s, 27 * s);
      ctx.bezierCurveTo(10 * s, 26 * s, 11 * s, 48 * s, 31 * s, 47 * s);
      ctx.stroke();
      ctx.strokeStyle = handleGrad;
      ctx.lineWidth = 4.6 * s;
      ctx.stroke();

      // Right handle
      ctx.strokeStyle = '#162231';
      ctx.lineWidth = 9.5 * s;
      ctx.beginPath();
      ctx.moveTo(72 * s, 27 * s);
      ctx.bezierCurveTo(90 * s, 26 * s, 89 * s, 48 * s, 69 * s, 47 * s);
      ctx.stroke();
      ctx.strokeStyle = handleGrad;
      ctx.lineWidth = 4.6 * s;
      ctx.stroke();

      // Stem
      const stemGrad = ctx.createLinearGradient(42 * s, 54 * s, 58 * s, 70 * s);
      stemGrad.addColorStop(0, pal.light);
      stemGrad.addColorStop(0.5, pal.mid);
      stemGrad.addColorStop(1, pal.deep);
      ctx.fillStyle = stemGrad;
      ctx.strokeStyle = '#162231';
      ctx.lineWidth = 2.8 * s;
      ctx.beginPath();
      ctx.moveTo(43 * s, 54 * s);
      ctx.lineTo(57 * s, 54 * s);
      ctx.lineTo(59 * s, 71 * s);
      ctx.lineTo(41 * s, 71 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main 2.5D Cup Bowl
      const cupGrad = ctx.createLinearGradient(25 * s, 18 * s, 75 * s, 58 * s);
      cupGrad.addColorStop(0, pal.light);
      cupGrad.addColorStop(0.32, pal.mid);
      cupGrad.addColorStop(0.76, pal.deep);
      cupGrad.addColorStop(1, pal.mid);
      ctx.fillStyle = cupGrad;
      ctx.beginPath();
      ctx.moveTo(24 * s, 20 * s);
      ctx.lineTo(76 * s, 20 * s);
      ctx.bezierCurveTo(75 * s, 47 * s, 63 * s, 58 * s, 50 * s, 58 * s);
      ctx.bezierCurveTo(37 * s, 58 * s, 25 * s, 47 * s, 24 * s, 20 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top rim ellipse
      ctx.fillStyle = pal.rim;
      ctx.beginPath();
      ctx.ellipse(50 * s, 20 * s, 26 * s, 6.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Specular vertical glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.ellipse(36 * s, 35 * s, 4.2 * s, 11 * s, -0.18, 0, Math.PI * 2);
      ctx.fill();

      // Mini crown on top of Gold Cup (Top 1)
      if (rank === 1) {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#162231';
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.moveTo(39 * s, 16 * s);
        ctx.lineTo(41 * s, 7 * s);
        ctx.lineTo(46 * s, 12 * s);
        ctx.lineTo(50 * s, 4 * s);
        ctx.lineTo(54 * s, 12 * s);
        ctx.lineTo(59 * s, 7 * s);
        ctx.lineTo(61 * s, 16 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Rank numeral embossed in center gem badge
      ctx.fillStyle = pal.gem;
      ctx.strokeStyle = '#162231';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.arc(50 * s, 38 * s, 11.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${15 * s}px "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rank), 50 * s, 39 * s);

      // Animated twinkling sparkles
      const sp1 = (0.45 + 0.55 * Math.abs(Math.sin(t * 3.4 + 0.2))) * 8.5 * s;
      const sp2 = (0.45 + 0.55 * Math.abs(Math.sin(t * 2.9 + 1.8))) * 6.5 * s;
      const sp3 = (0.45 + 0.55 * Math.abs(Math.sin(t * 4.1 + 3.1))) * 5.8 * s;
      drawStar(ctx, 20 * s, 18 * s, sp1, t * 0.9, pal.sparkle);
      drawStar(ctx, 81 * s, 21 * s, sp2, -t * 1.1, pal.sparkle);
      drawStar(ctx, 73 * s, 60 * s, sp3, t * 1.4, pal.light);

      ctx.restore();
      if (!reduced) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [rank, size]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className="block shrink-0"
      aria-label={`Cúp hạng ${rank}`}
    />
  );
}
