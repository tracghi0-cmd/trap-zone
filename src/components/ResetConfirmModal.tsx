import { RefreshCw, X } from 'lucide-react';

interface Props {
  open: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ResetConfirmModal({ open, onConfirm, onClose }: Props) {
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Xác nhận Reset và đảo map"
        data-testid="reset-confirm-modal"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex w-[min(92vw,390px)] flex-col items-center gap-4 rounded-3xl p-5 text-center [--card-bg:#FFFDF7]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="rgb-led-btn absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl text-[#162231] [--btn-bg:#fffdf7]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FFE169] text-[#162231] shadow-[0_4px_0_#162231]">
          <RefreshCw className="h-6 w-6 stroke-[2.6]" />
        </div>

        <p className="rounded-xl border-2 border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm font-bold leading-relaxed text-[#334155]">
          Tên của bạn và điểm kỷ lục trên Bảng Xếp Hạng vẫn được giữ nguyên!
        </p>

        <div className="flex w-full gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rgb-led-btn flex-1 rounded-2xl py-2.5 font-display text-lg font-extrabold text-[#162231] [--btn-bg:#fffdf7]"
          >
            HUỶ
          </button>
          <button
            type="button"
            data-testid="reset-confirm-btn"
            onClick={onConfirm}
            className="rgb-led-btn flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-lg font-extrabold text-white [--btn-bg:#FF4D5A]"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.6]" />
            <span>ĐẢO MAP!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
