import { useEffect, useState } from 'react';
import { ClipboardList, Lock, X } from 'lucide-react';
import { getStageCellState, TOTAL_LEVELS } from '../game/progression';
import { sumTotalStars } from '../game/shopCatalog';

interface Props {
  open: boolean;
  unlockedLevel: number;
  currentLevel: number;
  shuffleCount: number;
  stageStars?: Record<number, number>;
  onSelectStage: (stageNum: number) => void;
  onClose: () => void;
}

const ALL_STAGES = Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1);

export function ProgressGridModal({
  open,
  unlockedLevel,
  currentLevel,
  shuffleCount,
  stageStars,
  onSelectStage,
  onClose,
}: Props) {
  const [lockedToast, setLockedToast] = useState(false);
  const totalStars = sumTotalStars(stageStars);

  useEffect(() => {
    if (!open) setLockedToast(false);
  }, [open]);

  useEffect(() => {
    if (!lockedToast) return;
    const t = window.setTimeout(() => setLockedToast(false), 2000);
    return () => window.clearTimeout(t);
  }, [lockedToast]);

  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/50 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bản đồ tiến trình 200 màn"
        data-testid="progress-modal"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex max-h-[88vh] w-[min(96vw,840px)] flex-col gap-3 rounded-3xl p-4 [--card-bg:#FFFDF7] sm:p-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FFE169] text-[#162231] shadow-[0_3px_0_#162231]">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-none text-[#162231]">
                Tiến trình 200 màn
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[#64748b]">
                <span className="tabular-nums">Đã mở: {unlockedLevel} / {TOTAL_LEVELS}</span>
                <span className="rounded-md border border-[#F59E0B] bg-[#FEF08A] px-1.5 py-0.5 text-[10px] font-extrabold text-[#92400E]">
                  ⭐ {totalStars} / {TOTAL_LEVELS * 3}
                </span>
                {shuffleCount > 0 && (
                  <span className="rounded-md bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0369A1]">
                    Đã đảo map x{shuffleCount}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bản đồ tiến trình"
            className="rgb-led-btn flex h-10 w-10 items-center justify-center rounded-xl text-[#162231] [--btn-bg:#fffdf7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-[11px] font-extrabold text-[#334155]">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border-2 border-[#162231] bg-[#4ADE80]" />
            Đã qua (chơi lại)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border-2 border-[#162231] bg-[#FFE169]" />
            Màn đang mở
          </span>
          <span className="flex items-center gap-1.5">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded border-2 border-[#162231] bg-[#334155] text-white">
              <Lock className="h-2.5 w-2.5" />
            </span>
            Chưa mở khóa
          </span>
        </div>

        {/* Locked Toast inside modal */}
        {lockedToast && (
          <div
            role="status"
            data-testid="locked-stage-toast"
            className="rounded-xl border-2 border-[#162231] bg-[#FF4D5A] px-4 py-2 text-center font-display text-base font-extrabold text-white shadow-[0_3px_0_#162231]"
          >
            Vượt qua màn trước để mở khóa!
          </div>
        )}

        {/* 200-Stage Grid — strictly numbers only, zero trap hints or spoilers! */}
        <div className="grid max-h-[60vh] grid-cols-5 gap-2 overflow-y-auto pr-1 sm:grid-cols-8 md:grid-cols-10">
          {ALL_STAGES.map((stageNum) => {
            const state = getStageCellState(stageNum, unlockedLevel);
            const isActiveNow = stageNum === currentLevel;
            if (state === 'locked') {
              return (
                <button
                  key={stageNum}
                  type="button"
                  data-testid={`stage-cell-${stageNum}`}
                  data-stage-state="locked"
                  onClick={() => setLockedToast(true)}
                  aria-label={`Màn ${stageNum} đang khóa`}
                  className="flex h-12 flex-col items-center justify-center rounded-xl border-2 border-[#1e293b] bg-[#334155] text-[#cbd5e1] opacity-90 transition-colors hover:bg-[#475569]"
                >
                  <span className="font-display text-xs font-extrabold leading-none tabular-nums">
                    {stageNum}
                  </span>
                  <Lock className="mt-0.5 h-3 w-3 text-[#94a3b8]" />
                </button>
              );
            }

            if (state === 'current') {
              return (
                <button
                  key={stageNum}
                  type="button"
                  data-testid={`stage-cell-${stageNum}`}
                  data-stage-state="current"
                  onClick={() => onSelectStage(stageNum)}
                  aria-label={`Chơi tiếp màn ${stageNum}`}
                  className={`animate-current-stage flex h-12 items-center justify-center rounded-xl border-[2.5px] border-[#162231] font-display text-base font-extrabold tabular-nums text-[#162231] transition-transform hover:scale-105 ${
                    isActiveNow ? 'ring-2 ring-[#FF4D5A] ring-offset-1' : ''
                  }`}
                >
                  {stageNum}
                </button>
              );
            }

            const earnedStars = stageStars?.[stageNum] ?? 0;
            return (
              <button
                key={stageNum}
                type="button"
                data-testid={`stage-cell-${stageNum}`}
                data-stage-state="cleared"
                onClick={() => onSelectStage(stageNum)}
                aria-label={`Chơi lại màn ${stageNum}`}
                className={`flex h-12 flex-col items-center justify-center rounded-xl border-[2.5px] border-[#162231] bg-[#4ADE80] font-display text-sm font-extrabold leading-none tabular-nums text-[#162231] shadow-[0_3px_0_#162231] transition-transform hover:-translate-y-0.5 hover:bg-[#22c55e] ${
                  isActiveNow ? 'ring-2 ring-[#FF4D5A] ring-offset-1' : ''
                }`}
              >
                <span>{stageNum}</span>
                {earnedStars > 0 && (
                  <span className="mt-0.5 text-[9px] leading-none">
                    {'⭐'.repeat(earnedStars)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
