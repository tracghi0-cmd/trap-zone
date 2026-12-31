import { ClipboardList, Pencil, Play, RefreshCw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import type { CharacterId, GameHudSnapshot } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  hud: GameHudSnapshot;
  onStart: (levelId: number) => void;
  onSelectChar: (id: CharacterId) => void;
  onToggleMute: () => void;
  onOpenRename: () => void;
  onOpenProgress: () => void;
  onOpenLeaderboard: () => void;
  onOpenReset: () => void;
}

export function TitleOverlay({
  hud,
  onStart,
  onSelectChar,
  onToggleMute,
  onOpenRename,
  onOpenProgress,
  onOpenLeaderboard,
  onOpenReset,
}: Props) {
  const hasSavedProgress =
    hud.currentLevel > 1 || hud.unlockedLevel > 1 || hud.bestClearedLevel > 0;
  const resumeStage = Math.max(1, Math.min(hud.unlockedLevel, hud.currentLevel));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Nickname badge (left) + Utility icons (right) */}
      <div className="flex w-full items-start justify-between gap-2">
        <button
          type="button"
          data-testid="title-player-name"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenRename();
          }}
          aria-label="Đổi biệt danh người chơi"
          className="toy-btn pointer-events-auto flex h-11 items-center gap-2 rounded-xl bg-[#fffdf7] px-3.5 text-sm font-extrabold text-[#162231]"
        >
          <span className="max-w-[130px] truncate font-display text-base">
            {hud.playerName || 'Đặt tên'}
          </span>
          <Pencil className="h-3.5 w-3.5 text-[#64748b]" />
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="title-leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLeaderboard();
            }}
            aria-label="Bảng xếp hạng Top Cao Thủ"
            className="toy-btn flex h-11 items-center gap-1.5 rounded-xl bg-[#FFE169] px-3 text-xs font-extrabold text-[#162231]"
          >
            <Trophy className="h-4 w-4 text-[#B45309]" />
            <span className="hidden sm:inline">Top Cao Thủ</span>
          </button>

          <button
            type="button"
            data-testid="title-progress-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenProgress();
            }}
            aria-label="Bản đồ tiến trình 200 màn"
            className="toy-btn flex h-11 items-center gap-1.5 rounded-xl bg-[#fffdf7] px-3 text-xs font-extrabold text-[#162231]"
          >
            <ClipboardList className="h-4 w-4 text-[#0369A1]" />
            <span className="hidden sm:inline">Tiến trình</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="toy-btn flex h-11 w-11 items-center justify-center rounded-xl bg-[#fffdf7] text-[#162231]"
          >
            {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Center hero title emblem + character picker ONLY (zero level spoilers!) */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-col items-center gap-4">
        {/* Custom SVG Title Emblem */}
        <div className="animate-float-slow flex flex-col items-center">
          <svg
            viewBox="0 0 800 165"
            className="h-auto w-[min(92vw,690px)]"
            role="img"
            aria-label="NHẢY ĐI CƯNG"
          >
            <path
              d="M42 40 Q400 12 758 36 L768 138 Q400 160 32 134 Z"
              fill="#162231"
              opacity="0.28"
            />
            <path
              d="M36 30 Q400 2 764 26 L774 128 Q400 150 26 124 Z"
              fill="#FFE169"
              stroke="#162231"
              strokeWidth="9"
              strokeLinejoin="round"
            />
            <path
              d="M52 42 Q400 16 748 38 L756 112 Q400 132 44 108 Z"
              fill="#FFF3B0"
              opacity="0.72"
            />
            <text
              x="400"
              y="108"
              textAnchor="middle"
              fontFamily="'Baloo 2', 'Be Vietnam Pro', sans-serif"
              fontWeight="800"
              fontSize="80"
              fill="#FF4D5A"
              stroke="#162231"
              strokeWidth="12"
              paintOrder="stroke fill"
              letterSpacing="1"
            >
              NHẢY ĐI CƯNG
            </text>
            <path d="M74 62 L81 78 L98 81 L84 92 L87 109 L74 99 L60 109 L63 92 L50 81 L66 78 Z" fill="#38BDF8" stroke="#162231" strokeWidth="4" />
            <path d="M726 58 L733 74 L750 77 L736 88 L739 105 L726 95 L712 105 L715 88 L702 77 L718 74 Z" fill="#4ADE80" stroke="#162231" strokeWidth="4" />
          </svg>
        </div>

        {/* Character Selector Strip */}
        <div className="toy-panel w-full max-w-[780px] rounded-2xl p-3 sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-[#334155]">
            <span>Chọn nhân vật tấu hài</span>
            <span className="tabular-nums text-[#64748b]">
              Đã chết {hud.deaths} lần
              {hud.bestClearedLevel > 0 ? ` · Kỷ lục: Màn ${hud.bestClearedLevel}` : ''}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {CHARACTERS.map((char) => {
              const selected = hud.selectedChar === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectChar(char.id);
                  }}
                  aria-pressed={selected}
                  aria-label={`Chọn nhân vật ${char.name}`}
                  className={`flex flex-col items-center justify-between rounded-xl border-2 px-1.5 py-2 transition-transform ${
                    selected
                      ? 'scale-[1.03] border-[#162231] bg-[#FFE169] shadow-[0_4px_0_#162231]'
                      : 'border-[#cbd5e1] bg-[#f8fafc] hover:border-[#162231] hover:bg-white'
                  }`}
                >
                  <CharacterAvatar id={char.id} active={selected} size={62} />
                  <span className="mt-1 flex min-h-[2.3em] items-center justify-center text-center text-[11px] font-extrabold leading-[1.15] text-[#162231]">
                    {char.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary CTA + Reset & Shuffle Action */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            data-testid="title-play-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(hasSavedProgress ? resumeStage : 1);
            }}
            className="toy-btn flex items-center gap-2.5 rounded-2xl bg-[#FF4D5A] px-9 py-3.5 font-display text-2xl font-extrabold tracking-wide text-white"
          >
            <Play className="h-6 w-6 fill-current" />
            <span>{hasSavedProgress ? `CHƠI TIẾP (MÀN ${resumeStage})` : 'CHƠI NGAY'}</span>
          </button>

          <button
            type="button"
            data-testid="title-reset-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenReset();
            }}
            className="toy-btn flex items-center gap-2 rounded-2xl bg-[#fffdf7] px-5 py-3.5 font-display text-lg font-extrabold text-[#162231]"
          >
            <RefreshCw className="h-5 w-5 text-[#FF4D5A]" />
            <span>RESET &amp; ĐẢO MAP</span>
          </button>
        </div>
      </div>

      {/* Single flat bottom control hint */}
      <div className="text-center text-xs font-bold tracking-wide text-[#162231]/80 sm:text-sm">
        Space / Click / Chạm: Nhảy &amp; Nhảy Đúp · ← → / A D: Chỉnh hướng · R: Chơi lại · M: Âm thanh
      </div>
    </div>
  );
}
