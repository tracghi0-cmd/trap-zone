import { useEffect, useState } from 'react';
import {
  ClipboardList,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
  RefreshCw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import type { CharacterId, GameHudSnapshot } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  hud: GameHudSnapshot;
  locked?: boolean;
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
  locked = false,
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
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {});
      } else {
        void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore unsupported fullscreen API
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 pb-[max(34px,calc(32px+env(safe-area-inset-bottom)))] sm:p-5 sm:pb-10">
      {/* Top Bar: Nickname badge (left) + Utility icons (right) with animated RGB LED borders */}
      <div className={`flex w-full items-start justify-between gap-1.5 sm:gap-2 ${locked ? 'pointer-events-none opacity-65' : ''}`}>
        <button
          type="button"
          disabled={locked}
          data-testid="title-player-name"
          onClick={(e) => {
            e.currentTarget.blur();
            if (!locked) onOpenRename();
          }}
          aria-label="Đổi biệt danh người chơi"
          className="rgb-led-btn pointer-events-auto flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold text-[#162231] disabled:cursor-not-allowed [--btn-bg:#fffdf7] sm:h-11 sm:px-3.5 sm:text-sm"
        >
          <span className="max-w-[96px] truncate font-display text-sm sm:max-w-[130px] sm:text-base">
            {hud.playerName || 'Đặt tên'}
          </span>
          <Pencil className="h-3 w-3 text-[#64748b] sm:h-3.5 sm:w-3.5" />
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={locked}
            data-testid="title-leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              if (!locked) onOpenLeaderboard();
            }}
            aria-label="Bảng xếp hạng Top Cao Thủ"
            className="rgb-led-btn flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold text-[#162231] disabled:cursor-not-allowed [--btn-bg:#FFE169] sm:h-11 sm:px-3"
          >
            <Trophy className="h-4 w-4 text-[#B45309]" />
            <span className="hidden sm:inline">Top 100</span>
          </button>

          <button
            type="button"
            disabled={locked}
            data-testid="title-progress-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              if (!locked) onOpenProgress();
            }}
            aria-label="Bản đồ tiến trình 200 màn"
            className="rgb-led-btn flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold text-[#162231] disabled:cursor-not-allowed [--btn-bg:#fffdf7] sm:h-11 sm:px-3"
          >
            <ClipboardList className="h-4 w-4 text-[#0369A1]" />
            <span className="hidden sm:inline">Tiến trình</span>
          </button>

          <button
            type="button"
            data-testid="title-fullscreen-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="rgb-led-btn flex h-9 w-9 items-center justify-center rounded-xl text-[#162231] [--btn-bg:#fffdf7] sm:h-11 sm:w-11"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="rgb-led-btn flex h-9 w-9 items-center justify-center rounded-xl text-[#162231] [--btn-bg:#fffdf7] sm:h-11 sm:w-11"
          >
            {hud.muted ? <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
          </button>
        </div>
      </div>

      {/* Center hero TRAP ZONE 3D gold-orange emblem + 11 character picker */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-col items-center gap-2.5 sm:gap-3.5">
        <div className="animate-float-slow trapzone-glow flex flex-col items-center">
          <svg
            viewBox="0 0 800 175"
            className="h-auto w-[min(88vw,580px)]"
            role="img"
            aria-label="TRAP ZONE"
          >
            <defs>
              <linearGradient id="tzGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF59D" />
                <stop offset="48%" stopColor="#FFD43B" />
                <stop offset="100%" stopColor="#FF6B00" />
              </linearGradient>
              <linearGradient id="tzPurple" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7E22CE" />
                <stop offset="100%" stopColor="#C026D3" />
              </linearGradient>
            </defs>
            {/* 3D shadow slab */}
            <path
              d="M52 44 Q400 14 748 40 L758 144 Q400 168 42 140 Z"
              fill="#1E1038"
              opacity="0.48"
            />
            <path
              d="M44 30 Q400 2 756 26 L766 132 Q400 156 34 128 Z"
              fill="url(#tzPurple)"
              stroke="#162231"
              strokeWidth="10"
              strokeLinejoin="round"
            />
            <text
              x="400"
              y="112"
              textAnchor="middle"
              fontFamily="'Baloo 2', 'Be Vietnam Pro', sans-serif"
              fontWeight="800"
              fontSize="94"
              fill="#162231"
              letterSpacing="5"
            >
              TRAP ZONE
            </text>
            <text
              x="400"
              y="104"
              textAnchor="middle"
              fontFamily="'Baloo 2', 'Be Vietnam Pro', sans-serif"
              fontWeight="800"
              fontSize="94"
              fill="url(#tzGold)"
              stroke="#162231"
              strokeWidth="14"
              paintOrder="stroke fill"
              letterSpacing="5"
            >
              TRAP ZONE
            </text>
            <path d="M84 58 L91 74 L108 77 L94 88 L97 105 L84 95 L70 105 L73 88 L60 77 L76 74 Z" fill="#FFE169" stroke="#162231" strokeWidth="4" />
            <path d="M716 54 L723 70 L740 73 L726 84 L729 101 L716 91 L702 101 L705 84 L692 73 L708 70 Z" fill="#38BDF8" stroke="#162231" strokeWidth="4" />
          </svg>
        </div>

        {/* 11-Character Selector Strip with animated RGB LED neon border */}
        <div className="rgb-led-card w-full max-w-[820px] rounded-2xl p-2.5 [--card-bg:#fffdf7] sm:p-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-bold text-[#334155] sm:text-xs">
            <span>Chọn nhân vật tấu hài ({CHARACTERS.length} chibi)</span>
            <span className="tabular-nums text-[#64748b]">
              Đã chết {hud.deaths} lần
              {hud.bestClearedLevel > 0 ? ` · Kỷ lục: Màn ${hud.bestClearedLevel}` : ''}
            </span>
          </div>
          <div className={`grid max-h-[34vh] grid-cols-4 gap-1.5 overflow-y-auto pr-0.5 sm:max-h-none sm:grid-cols-6 sm:gap-2 ${locked ? 'pointer-events-none opacity-65' : ''}`}>
            {CHARACTERS.map((char) => {
              const selected = hud.selectedChar === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  disabled={locked}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (!locked) onSelectChar(char.id);
                  }}
                  aria-pressed={selected}
                  aria-label={`Chọn nhân vật ${char.name}`}
                  className={`flex flex-col items-center justify-between rounded-xl border-2 px-1 py-1.5 transition-transform disabled:cursor-not-allowed ${
                    selected
                      ? 'scale-[1.03] border-[#162231] bg-[#FFE169] shadow-[0_3px_0_#162231]'
                      : 'border-[#cbd5e1] bg-[#f8fafc] hover:border-[#162231] hover:bg-white'
                  }`}
                >
                  <CharacterAvatar id={char.id} active={selected} size={48} />
                  <span className="mt-0.5 flex min-h-[2.1em] items-center justify-center text-center text-[10px] font-extrabold leading-[1.1] text-[#162231]">
                    {char.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary CTA + Reset & Shuffle Action */}
        <div className={`flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 ${locked ? 'pointer-events-none opacity-60' : ''}`}>
          <button
            type="button"
            disabled={locked}
            data-start="true"
            data-testid="title-play-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              if (!locked) onStart(hasSavedProgress ? resumeStage : 1);
            }}
            className="rgb-led-btn flex items-center gap-2 rounded-2xl px-7 py-2.5 font-display text-xl font-extrabold tracking-wide text-white disabled:cursor-not-allowed [--btn-bg:#FF4D5A] sm:px-9 sm:py-3 sm:text-2xl"
          >
            <Play className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
            <span>{hasSavedProgress ? `CHƠI TIẾP (MÀN ${resumeStage})` : 'CHƠI NGAY'}</span>
          </button>

          <button
            type="button"
            disabled={locked}
            data-testid="title-reset-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              if (!locked) onOpenReset();
            }}
            className="rgb-led-btn flex items-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-base font-extrabold text-[#162231] disabled:cursor-not-allowed [--btn-bg:#fffdf7] sm:px-5 sm:py-3 sm:text-lg"
          >
            <RefreshCw className="h-4 w-4 text-[#FF4D5A] sm:h-5 sm:w-5" />
            <span>RESET &amp; ĐẢO MAP</span>
          </button>
        </div>
      </div>

      {/* Bottom hint */}
      <div className="text-center text-[10px] font-bold tracking-wide text-[#162231]/80 sm:text-xs">
        Space / Chạm: Nhảy &amp; Đúp · ← → / A D: Chỉnh hướng · R: Chơi lại · M: Âm thanh
      </div>
    </div>
  );
}
