import { useMemo, useRef, useState } from 'react';
import { Coins, Gem, Sparkles, X } from 'lucide-react';
import {
  GACHA_SLICES,
  GACHA_SPIN_COST,
  GACHA_TEN_COST,
  type GachaSlice,
} from '../game/shopCatalog';
import type { GameHudSnapshot } from '../game/types';

interface Props {
  open: boolean;
  hud: GameHudSnapshot;
  onSpin: (count: 1 | 10) => GachaSlice[] | null;
  onClose: () => void;
}

export function GachaModal({ open, hud, onSpin, onClose }: Props) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [results, setResults] = useState<GachaSlice[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  const conicGradient = useMemo(() => {
    const sliceDeg = 360 / GACHA_SLICES.length;
    return `conic-gradient(${GACHA_SLICES.map(
      (s, i) => `${s.color} ${i * sliceDeg}deg ${(i + 1) * sliceDeg}deg`
    ).join(', ')})`;
  }, []);

  if (!open) return null;

  const coins = hud.coins ?? 0;
  const diamonds = hud.diamonds ?? 0;

  const handleSpin = (count: 1 | 10) => {
    if (spinning) return;
    setErrorMsg(null);
    const cost = count === 10 ? GACHA_TEN_COST : GACHA_SPIN_COST;
    if (coins < cost) {
      setErrorMsg(`Cần tối thiểu ${cost} Xu để quay ${count === 10 ? 'x10' : 'x1'}!`);
      return;
    }

    const rolled = onSpin(count);
    if (!rolled || rolled.length === 0) return;

    const firstId = rolled[0].kind === 'skin' ? 'mythic' : rolled[0].id;
    const targetIdx = Math.max(
      0,
      GACHA_SLICES.findIndex((s) => s.id === firstId)
    );
    const sliceDeg = 360 / GACHA_SLICES.length;
    const stopAngle = 360 - (targetIdx * sliceDeg + sliceDeg / 2);
    setSpinning(true);
    setResults(null);
    setRotation((prev) => prev + 1440 + ((stopAngle - (prev % 360) + 360) % 360));

    if (spinTimerRef.current !== null) window.clearTimeout(spinTimerRef.current);
    spinTimerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setResults(rolled);
      spinTimerRef.current = null;
    }, 1850);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/80 p-2.5 backdrop-blur-sm sm:p-4"
      onClick={() => {
        if (!spinning) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Vòng Quay Nhân Phẩm"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex max-h-[92vh] w-[min(96vw,560px)] flex-col items-center gap-3 overflow-y-auto rounded-3xl p-4 text-center text-white [--card-bg:#160D2B] sm:p-5"
      >
        <button
          type="button"
          disabled={spinning}
          onClick={onClose}
          aria-label="Đóng vòng quay"
          className="rgb-led-btn absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl text-white disabled:opacity-40 [--btn-bg:#2E1065]"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/60 bg-[#FACC15]/15 px-3 py-0.5 text-[11px] font-extrabold text-[#FEF08A]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>RƠI ĐỘC QUYỀN SKIN THẦN THOẠI</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-[#FFE169] sm:text-3xl">
            🎰 VÒNG QUAY NHÂN PHẨM
          </h2>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FACC15] bg-[#2E1065] px-3 py-0.5 font-display text-sm font-extrabold tabular-nums text-[#FEF08A]">
              <Coins className="h-4 w-4 text-[#FACC15]" />
              <span>{coins.toLocaleString('vi-VN')} Xu</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#38BDF8] bg-[#082F49] px-3 py-0.5 font-display text-sm font-extrabold tabular-nums text-[#67E8F9]">
              <Gem className="h-4 w-4 text-[#38BDF8]" />
              <span>{diamonds.toLocaleString('vi-VN')}</span>
            </div>
          </div>
          <p className="mt-1 text-[10px] font-bold text-[#CBD5E1]/90">
            Tỷ lệ Kim Cương hiếm cân bằng ~3.3% (trung bình ~30 lượt/lần) · Bộ đếm bảo hiểm: {hud.gachaDiamondPity ?? 0}
          </p>
        </div>

        {/* Spinning 8-Slice Wheel */}
        <div className="relative my-1 flex h-[252px] w-[252px] shrink-0 items-center justify-center sm:h-[280px] sm:w-[280px]">
          {/* Pointer */}
          <div
            aria-hidden="true"
            className="absolute -top-3 left-1/2 z-20 h-0 w-0 -translate-x-1/2 border-l-[14px] border-r-[14px] border-t-[26px] border-l-transparent border-r-transparent border-t-[#FDE047] drop-shadow-[0_3px_0_#162231]"
          />

          <div
            className="relative h-full w-full rounded-full border-[6px] border-[#FDE047] shadow-[0_0_28px_rgba(250,204,21,0.45)]"
            style={{
              background: conicGradient,
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 1.8s cubic-bezier(0.16, 0.9, 0.22, 1)' : 'none',
            }}
          >
            {GACHA_SLICES.map((sl, idx) => {
              const sliceDeg = 360 / GACHA_SLICES.length;
              const angle = idx * sliceDeg + sliceDeg / 2;
              return (
                <div
                  key={sl.id}
                  style={{
                    transform: `rotate(${angle}deg)`,
                  }}
                  className="pointer-events-none absolute inset-0 flex justify-center pt-4"
                >
                  <div className="flex flex-col items-center">
                    <span className="text-2xl drop-shadow">{sl.emoji}</span>
                    <span className="mt-0.5 max-w-[66px] text-center text-[9px] font-black leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                      {sl.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center hub */}
          <div className="absolute z-10 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#162231] bg-gradient-to-br from-[#FEF08A] to-[#F97316] font-display text-xs font-black text-[#162231] shadow-lg">
            QUAY
          </div>
        </div>

        {errorMsg && (
          <div className="rgb-led-card rounded-xl px-3 py-1.5 text-xs font-extrabold text-[#FECACA] [--card-bg:#7F1D1D]">
            {errorMsg}
          </div>
        )}

        {/* Spin buttons */}
        <div className="flex w-full gap-2.5">
          <button
            type="button"
            disabled={spinning}
            onClick={() => handleSpin(1)}
            className="rgb-led-btn flex flex-1 flex-col items-center justify-center rounded-2xl py-2.5 font-display text-[#162231] transition-transform active:translate-y-[2px] disabled:opacity-50 [--btn-bg:#FFE169]"
          >
            <span className="text-lg font-extrabold leading-none">QUAY x1</span>
            <span className="text-[11px] font-bold">{GACHA_SPIN_COST} Xu</span>
          </button>

          <button
            type="button"
            disabled={spinning}
            onClick={() => handleSpin(10)}
            className="rgb-led-btn flex flex-1 flex-col items-center justify-center rounded-2xl py-2.5 font-display text-white transition-transform active:translate-y-[2px] disabled:opacity-50 [--btn-bg:#EC4899]"
          >
            <span className="text-lg font-extrabold leading-none">QUAY x10 (GIẢM 10%)</span>
            <span className="text-[11px] font-bold">{GACHA_TEN_COST} Xu</span>
          </button>
        </div>

        {/* Reward Results Reveal */}
        {results && results.length > 0 && (
          <div className="rgb-led-card w-full rounded-2xl p-3 [--card-bg:#241142]">
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#FEF08A]">
              🎉 Kết quả nhân phẩm của bạn
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {results.map((r, i) => (
                <div
                  key={`${r.id}-${i}`}
                  style={{
                    ['--btn-bg' as string]:
                      r.kind === 'diamonds'
                        ? '#0369A1'
                        : r.convertedFromDuplicate
                          ? '#0C4A6E'
                          : r.rarity === 'mythic'
                            ? '#BE185D'
                            : r.rarity === 'epic'
                              ? '#581C87'
                              : '#312E81',
                  }}
                  className="rgb-led-btn flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold text-white"
                >
                  <span>{r.emoji}</span>
                  <span>{r.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
