import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, UserCheck, X } from 'lucide-react';
import { MAX_NICKNAME_LENGTH, MIN_NICKNAME_LENGTH, validateNickname } from '../game/progression';
import type { CharacterId } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  open: boolean;
  initialName: string;
  selectedChar: CharacterId;
  allowCancel: boolean;
  onSubmit: (name: string) => void;
  onClose?: () => void;
}

export function NicknameModal({
  open,
  initialName,
  selectedChar,
  allowCancel,
  onSubmit,
  onClose,
}: Props) {
  const [value, setValue] = useState(initialName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setValue(initialName);
      setError('');
    }
  }, [open, initialName]);

  if (!open) return null;

  const charCount = Array.from(value).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateNickname(value);
    if (!res.ok) {
      setError(res.error || 'Tên không hợp lệ!');
      return;
    }
    onSubmit(res.value);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/55 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (allowCancel && onClose) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đặt biệt danh người chơi"
        data-testid="nickname-modal"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex w-[min(92vw,420px)] flex-col items-center gap-4 rounded-3xl p-6 text-center [--card-bg:#FFFDF7]"
      >
        {allowCancel && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng đổi tên"
            className="rgb-led-btn absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl text-[#162231] [--btn-bg:#fffdf7]"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-gradient-to-b from-[#FFF3B0] to-[#FFE169] shadow-[0_5px_0_#162231]">
          <CharacterAvatar id={selectedChar} active size={64} />
        </div>

        <div>
          <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#162231] bg-[#E0F2FE] px-3 py-0.5 text-[11px] font-extrabold text-[#0369A1]">
            <Sparkles className="h-3 w-3" />
            <span>{allowCancel ? 'ĐỔI BIỆT DANH' : 'CHÀO MỪNG CAO THỦ MỚI'}</span>
          </div>
          <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight text-[#162231]">
            Tên bạn là gì?
          </h2>
          <p className="mt-1 text-xs font-bold text-[#64748b]">
            Từ {MIN_NICKNAME_LENGTH}–{MAX_NICKNAME_LENGTH} ký tự · Tự động lưu lên Bảng Xếp Hạng!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
          <div className="relative w-full">
            <input
              type="text"
              autoFocus
              value={value}
              onChange={(e) => {
                const cleanedLeading = e.target.value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ');
                const sliced = Array.from(cleanedLeading).slice(0, MAX_NICKNAME_LENGTH).join('');
                setValue(sliced);
                if (error) setError('');
              }}
              placeholder="Ví dụ: GàPro99"
              maxLength={MAX_NICKNAME_LENGTH}
              data-testid="nickname-input"
              aria-label="Nhập biệt danh từ 2 đến 10 ký tự"
              className="w-full select-text rounded-2xl border-[3px] border-[#162231] bg-[#F8FAFC] px-4 py-3 pr-14 font-display text-xl font-extrabold text-[#162231] outline-none placeholder:font-sans placeholder:text-sm placeholder:font-semibold placeholder:text-[#94A3B8] focus:bg-[#FEF9C3]"
              style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
            />
            <span
              className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold tabular-nums ${
                charCount >= MAX_NICKNAME_LENGTH
                  ? 'text-[#FF4D5A]'
                  : charCount < MIN_NICKNAME_LENGTH
                    ? 'text-[#D97706]'
                    : 'text-[#16A34A]'
              }`}
            >
              {charCount}/{MAX_NICKNAME_LENGTH}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              data-testid="nickname-error"
              className="rounded-xl border-2 border-[#FF4D5A] bg-[#FFE4E6] px-3 py-1.5 text-xs font-extrabold text-[#BE123C]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            data-testid="nickname-submit"
            className="rgb-led-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-display text-xl font-extrabold text-[#162231] [--btn-bg:#4ADE80]"
          >
            <UserCheck className="h-5 w-5 stroke-[2.6]" />
            <span>{allowCancel ? 'LƯU BIỆT DANH' : 'VÀO SẢNH CHIẾN THÔI!'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
