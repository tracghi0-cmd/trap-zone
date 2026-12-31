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
        className="toy-panel relative flex w-[min(92vw,440px)] flex-col items-center gap-4 rounded-3xl bg-[#FFFDF7] p-6 text-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="toy-btn absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf7] text-[#162231]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FFE169] text-[#162231] shadow-[0_4px_0_#162231]">
          <RefreshCw className="h-7 w-7 stroke-[2.6]" />
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#162231]">
            RESET &amp; ĐẢO MAP 200 MÀN
          </h2>
          <p className="mt-2 text-sm font-bold leading-relaxed text-[#334155]">
            Bạn có chắc muốn xóa tiến độ và thay toàn bộ 200 màn để chơi lại từ đầu không?
          </p>
          <p className="mt-2 rounded-xl border-2 border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#475569]">
            Toàn bộ 200 màn sẽ được xáo trộn ngẫu nhiên bằng Fisher-Yates. Tên của bạn và điểm kỷ lục trên Bảng Xếp Hạng vẫn được giữ nguyên!
          </p>
        </div>

        <div className="flex w-full gap-3">
          <button
            type="button"
            onClick={onClose}
            className="toy-btn flex-1 rounded-2xl bg-[#fffdf7] py-3 font-display text-lg font-extrabold text-[#162231]"
          >
            HUỶ
          </button>
          <button
            type="button"
            data-testid="reset-confirm-btn"
            onClick={onConfirm}
            className="toy-btn flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#FF4D5A] py-3 font-display text-lg font-extrabold text-white"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.6]" />
            <span>ĐẢO MAP!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
