import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ClipboardList,
  Home,
  Lightbulb,
  Lock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getHintButtonState, LOCKED_HINT_TAUNT } from '../game/difficulty';
import { isGiantLevel } from '../game/giantComedy';
import { getLevelHint } from '../game/hints';
import type { GameHudSnapshot } from '../game/types';
import { UiTrollOverlay } from './UiTrollOverlay';

interface Props {
  hud: GameHudSnapshot;
  onJump: () => void;
  onDodgeJumpBtn: () => void;
  onLeftHold: (held: boolean) => void;
  onRightHold: (held: boolean) => void;
  onTurnAround: () => void;
  onRestart: () => void;
  onNext: () => void;
  onPause: () => void;
  onResume: () => void;
  onGoTitle: () => void;
  onToggleMute: () => void;
  onFakeSkipClick: () => void;
  onToggleAutoRun: () => void;
  onUiTrollAction: (action: string, value?: string | number) => void;
  hintOpen: boolean;
  lockedTauntOpen: boolean;
  onToggleHint: () => void;
  onCloseHint: () => void;
  onCloseLockedTaunt: () => void;
  onOpenProgress: () => void;
  onOpenLeaderboard: () => void;
  onOpenReset: () => void;
}

export function GameHud({
  hud,
  onJump,
  onDodgeJumpBtn,
  onLeftHold,
  onRightHold,
  onTurnAround,
  onRestart,
  onNext,
  onPause,
  onResume,
  onGoTitle,
  onToggleMute,
  onFakeSkipClick,
  onToggleAutoRun,
  onUiTrollAction,
  hintOpen,
  lockedTauntOpen,
  onToggleHint,
  onCloseHint,
  onCloseLockedTaunt,
  onOpenProgress,
  onOpenLeaderboard,
  onOpenReset,
}: Props) {
  const giantStage = isGiantLevel(hud.actualLevelId ?? hud.levelId);
  const hintState = getHintButtonState(giantStage ? 'extreme' : hud.difficulty, hud.stageDeaths);
  const hintLocked = hintState === 'locked';
  const winCombo = hud.winCombo ?? 0;
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-1.5 pb-[max(34px,calc(32px+env(safe-area-inset-bottom)))] sm:p-4 sm:pb-10">
      {/* Top Perimeter Clusters — compact so 100% of icons fit inside 360px portrait phones */}
      <div className="flex w-full items-start justify-between gap-1 sm:gap-2">
        <div className="flex flex-col items-start gap-1">
          <div className="flex items-center gap-1 sm:gap-2">
            <div
              className="rgb-led-card rounded-xl px-1.5 py-1 sm:rounded-2xl sm:px-3.5 sm:py-1.5"
              style={{ ['--card-bg' as string]: '#fffdf7' }}
            >
              <div className="whitespace-nowrap font-display text-[11px] font-extrabold leading-none tabular-nums text-[#162231] sm:text-xl">
                MÀN {hud.levelId}/{hud.totalLevels}
              </div>
            </div>

            {!hud.fallingHudDetached && (
              <div
                className="rgb-led-card flex items-center gap-1 rounded-xl px-1.5 py-1 sm:gap-1.5 sm:rounded-2xl sm:px-3 sm:py-1.5"
                style={{ ['--card-bg' as string]: '#fffdf7' }}
                aria-label={`Số lần chết: ${hud.deaths}`}
              >
                <Skull className="h-3.5 w-3.5 shrink-0 text-[#FF4D5A] sm:h-5 sm:w-5" />
                <div className="font-display text-xs font-extrabold leading-none tabular-nums text-[#162231] sm:text-xl">
                  {hud.deaths}
                </div>
              </div>
            )}
          </div>

          {winCombo >= 2 && (
            <div
              data-testid="hud-combo-badge"
              className="rgb-led-btn flex items-center gap-1 rounded-lg px-2 py-0.5 font-display text-[10px] font-extrabold tracking-wide text-[#fef08a] sm:rounded-xl sm:px-2.5 sm:py-1 sm:text-xs"
              style={{ ['--btn-bg' as string]: '#3b0764' }}
            >
              <Sparkles className="h-3 w-3 text-[#facc15]" />
              <span>COMBO x{winCombo}</span>
            </div>
          )}
        </div>

        {/* Top-Right: Compact RGB LED Utility Icon Buttons — zero right-edge clipping */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-[3px] sm:gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAutoRun();
            }}
            aria-label={hud.autoRun ? 'Chuyển sang tự điều khiển' : 'Bật tự chạy'}
            style={{ ['--btn-bg' as string]: hud.autoRun ? '#4ADE80' : '#fffdf7' }}
            className="rgb-led-btn hidden h-10 items-center rounded-xl px-2.5 text-xs font-extrabold text-[#162231] transition-transform active:translate-y-[2px] lg:flex"
          >
            {hud.autoRun ? 'Tự chạy' : 'Tự lái'}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-progress-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenProgress();
            }}
            aria-label="Mở bản đồ tiến trình 200 màn"
            title="Debug / Tiến trình 200 màn"
            style={{ ['--btn-bg' as string]: '#fffdf7' }}
            className="rgb-led-btn flex h-7 w-7 items-center justify-center rounded-lg text-[#0369A1] transition-transform active:translate-y-[2px] sm:h-10 sm:w-10 sm:rounded-xl"
          >
            <ClipboardList className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-leaderboard-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLeaderboard();
            }}
            aria-label="Mở bảng xếp hạng Top Cao Thủ"
            title="Xếp hạng"
            style={{ ['--btn-bg' as string]: '#FFE169' }}
            className="rgb-led-btn flex h-7 w-7 items-center justify-center rounded-lg text-[#B45309] transition-transform active:translate-y-[2px] sm:h-10 sm:w-10 sm:rounded-xl"
          >
            <Trophy className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-reset-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenReset();
            }}
            aria-label="Reset và đảo ngẫu nhiên 200 màn"
            title="Reset & Đảo map"
            style={{ ['--btn-bg' as string]: '#fffdf7' }}
            className="rgb-led-btn flex h-7 w-7 items-center justify-center rounded-lg text-[#FF4D5A] transition-transform active:translate-y-[2px] sm:h-10 sm:w-10 sm:rounded-xl"
          >
            <RefreshCw className="h-3.5 w-3.5 stroke-[2.6] sm:h-4 sm:w-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Chơi lại màn này"
            title="Chơi lại"
            style={{ ['--btn-bg' as string]: '#fffdf7' }}
            className="rgb-led-btn flex h-7 w-7 items-center justify-center rounded-lg text-[#162231] transition-transform active:translate-y-[2px] sm:h-10 sm:w-10 sm:rounded-xl"
          >
            <RotateCcw className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleHint();
            }}
            aria-label={hintLocked ? 'Gợi ý đang khóa' : 'Mở gợi ý màn khó'}
            title="Gợi ý"
            data-testid="hint-btn"
            data-hint-state={hintState}
            style={{
              ['--btn-bg' as string]: hintLocked
                ? '#cbd5e1'
                : hintState === 'urgent'
                  ? '#FACC15'
                  : '#FFE169',
            }}
            className={`rgb-led-btn relative flex h-7 w-7 items-center justify-center gap-1 rounded-lg text-xs font-extrabold transition-transform active:translate-y-[2px] sm:h-10 sm:w-auto sm:rounded-xl sm:px-2.5 ${
              hintLocked
                ? 'text-[#475569] opacity-85'
                : hintState === 'urgent'
                  ? 'animate-hint-urgent text-[#162231]'
                  : 'animate-hint-glow text-[#162231]'
            }`}
          >
            <Lightbulb
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                hintLocked ? 'text-[#64748b]' : 'fill-[#F59E0B] text-[#162231]'
              }`}
            />
            <span className="hidden sm:inline">Gợi ý</span>
            {hintLocked && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#334155] text-white sm:static sm:h-4 sm:w-4"
              >
                <Lock className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
              </span>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={hud.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            style={{ ['--btn-bg' as string]: '#fffdf7' }}
            className="rgb-led-btn flex h-7 w-7 items-center justify-center rounded-lg text-[#162231] transition-transform active:translate-y-[2px] sm:h-10 sm:w-10 sm:rounded-xl"
          >
            {hud.muted ? (
              <VolumeX className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Tạm dừng"
            title="Tạm dừng"
            style={{ ['--btn-bg' as string]: '#fffdf7' }}
            className="rgb-led-btn flex h-7 w-7 items-center justify-center rounded-lg text-[#162231] transition-transform active:translate-y-[2px] sm:h-10 sm:w-10 sm:rounded-xl"
          >
            <Pause className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      {/* Fake "SKIP LEVEL" Trap Button (Stages 9 & 50) */}
      {hud.phase === 'playing' && hud.fakeSkipVisible && (
        <div className="pointer-events-auto absolute right-5 top-24 sm:right-8 sm:top-28">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onFakeSkipClick();
            }}
            className="toy-btn flex items-center gap-2 rounded-2xl bg-[#FFE169] px-4 py-2.5 text-sm font-extrabold text-[#162231]"
          >
            <Sparkles className="h-4 w-4 text-[#FF4D5A]" />
            <span>BỎ QUA MÀN NÀY</span>
          </button>
        </div>
      )}

      {/* Stage 20 Trap: Runaway "NHẢY" Button that dodges fingers for 4s! */}
      {hud.phase === 'playing' && hud.runawayJumpActive && (
        <button
          type="button"
          onPointerEnter={() => {
            if (!hud.runawayJumpTired) onDodgeJumpBtn();
          }}
          onPointerDown={(e) => {
            if (!hud.runawayJumpTired) {
              e.preventDefault();
              onDodgeJumpBtn();
            } else {
              onJump();
            }
          }}
          style={{
            left: `${hud.runawayJumpX}%`,
            top: `${hud.runawayJumpY}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="toy-btn pointer-events-auto fixed z-20 flex items-center gap-2 rounded-2xl bg-[#FF4D5A] px-7 py-3.5 font-display text-2xl font-extrabold text-white transition-[left,top] duration-150"
        >
          <ArrowUp className="h-6 w-6 stroke-[3]" />
          <span>{hud.runawayJumpTired ? 'NHẢY (Mệt rồi!)' : 'NHẢY'}</span>
        </button>
      )}

      {/* Group 2 (Tượng Thần Khổng Lồ Xì Hơi): Nút Nhảy choáng dịch chuyển khắp màn 3 giây */}
      {hud.phase === 'playing' && (hud.giantScrambleTimer ?? 0) > 0 && !hud.runawayJumpActive && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onJump();
          }}
          style={{
            left: `${hud.giantScrambleX ?? 64}%`,
            top: `${hud.giantScrambleY ?? 66}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="toy-btn pointer-events-auto fixed z-20 flex animate-bounce items-center gap-2 rounded-2xl border-[3px] border-[#162231] bg-[#84CC16] px-6 py-3 font-display text-xl font-extrabold text-[#162231] shadow-[0_6px_0_#162231] transition-[left,top] duration-200"
        >
          <ArrowUp className="h-5 w-5 stroke-[3]" />
          <span>NHẢY (CHOÁNG {(hud.giantScrambleTimer ?? 0).toFixed(1)}s)</span>
        </button>
      )}

      {/* Stage 10 Firework Dodge Countdown */}
      {hud.phase === 'playing' && hud.fireworkDodgeSec > 0 && (
        <div className="mx-auto mt-14 rounded-2xl border-[3px] border-[#162231] bg-[#FF4D5A] px-5 py-2 font-display text-2xl font-extrabold text-white shadow-[0_5px_0_#162231]">
          NÉ PHÁO HOA: {hud.fireworkDodgeSec.toFixed(1)}s
        </div>
      )}

      {/* Interactive UI-Breaking Troll Overlays (Levels 66-100) */}
      {hud.phase === 'playing' && hud.uiTroll && (
        <UiTrollOverlay troll={hud.uiTroll} onAction={onUiTrollAction} />
      )}

      {/* Bottom Handheld Controls — anchored cleanly in both corners for Portrait & Landscape */}
      <div className="flex w-full items-end justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onLeftHold(true)}
            onPointerUp={() => onLeftHold(false)}
            onPointerLeave={() => onLeftHold(false)}
            onPointerCancel={() => onLeftHold(false)}
            aria-label="Đi sang trái"
            style={{ ['--btn-bg' as string]: 'rgba(255,253,247,0.95)' }}
            className="rgb-led-btn flex h-12 w-12 items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onPointerDown={() => onRightHold(true)}
            onPointerUp={() => onRightHold(false)}
            onPointerLeave={() => onRightHold(false)}
            onPointerCancel={() => onRightHold(false)}
            aria-label="Đi sang phải"
            style={{ ['--btn-bg' as string]: 'rgba(255,253,247,0.95)' }}
            className="rgb-led-btn flex h-12 w-12 items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] active:scale-95"
          >
            <ArrowRight className="h-5 w-5" />
          </button>

          {hud.showBackHint && hud.phase === 'playing' && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onTurnAround();
              }}
              style={{ ['--btn-bg' as string]: '#FFE169' }}
              className="rgb-led-btn flex h-12 items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold text-[#162231] transition-transform active:translate-y-[2px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>QUAY LẠI</span>
            </button>
          )}
        </div>

        <div className="pointer-events-auto lg:hidden">
          <button
            type="button"
            onPointerDown={onJump}
            aria-label="Nhảy"
            style={{ ['--btn-bg' as string]: '#FF4D5A' }}
            className="rgb-led-btn flex h-12 items-center gap-1.5 rounded-2xl px-5 font-display text-lg font-extrabold text-white transition-transform active:translate-y-[2px] active:scale-95 sm:h-14 sm:px-6 sm:text-xl"
          >
            <ArrowUp className="h-5 w-5 stroke-[3]" />
            <span>NHẢY</span>
          </button>
        </div>
      </div>

      {/* DEATH / ROAST OVERLAY */}
      {hud.phase === 'dead' && (
        <div className="animate-taunt-pop pointer-events-auto fixed left-1/2 top-1/2 z-30 w-[min(92vw,460px)]">
          <div className="rgb-led-card flex flex-col items-center gap-4 rounded-3xl p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FF4D5A] text-white shadow-[0_4px_0_#162231]">
              <Skull className="h-8 w-8" />
            </div>

            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D5A]">
                Màn {hud.levelId} · Lần chết #{hud.deaths}
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold leading-tight text-[#162231]">
                “{hud.tauntText}”
              </h2>
            </div>

            <div className="flex w-full items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="toy-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4ADE80] px-6 py-3 font-display text-xl font-extrabold text-[#162231]"
              >
                <RotateCcw className="h-5 w-5 stroke-[2.8]" />
                <span>CHƠI LẠI NGAY</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onGoTitle();
                }}
                aria-label="Về màn hình chính"
                className="toy-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl bg-[#fffdf7] text-[#162231]"
              >
                <Home className="h-5 w-5" />
              </button>
            </div>
            <div className="text-[11px] font-bold text-[#64748b]">
              Nhấn Space / Enter / R để hồi sinh tức thì
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR MODAL */}
      {hud.phase === 'stageclear' && (
        <div className="animate-taunt-pop pointer-events-auto fixed left-1/2 top-1/2 z-30 w-[min(92vw,440px)]">
          <div className="rgb-led-card flex flex-col items-center gap-4 rounded-3xl p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FFE169] text-[#162231] shadow-[0_4px_0_#162231]">
              <Sparkles className="h-8 w-8" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#15803d]">
                Qua màn {hud.levelId} / {hud.totalLevels}
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#162231]">
                Khá đấy! Nhưng chưa xong đâu!
              </h2>
            </div>

            <div className="grid w-full grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border-2 border-[#e2e8f0] bg-[#f8fafc] p-2.5">
                <div className="text-[11px] font-bold text-[#64748b]">Chết màn này</div>
                <div className="font-display text-2xl font-extrabold tabular-nums text-[#FF4D5A]">
                  {hud.stageDeaths}
                </div>
              </div>
              <div className="rounded-xl border-2 border-[#e2e8f0] bg-[#f8fafc] p-2.5">
                <div className="text-[11px] font-bold text-[#64748b]">Thời gian</div>
                <div className="font-display text-2xl font-extrabold tabular-nums text-[#162231]">
                  {hud.elapsedSec}s
                </div>
              </div>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={onNext}
              className="toy-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF4D5A] px-6 py-3 font-display text-xl font-extrabold text-white"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>MÀN TIẾP THEO</span>
            </button>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {hud.phase === 'victory' && (
        <div className="animate-taunt-pop pointer-events-auto fixed left-1/2 top-1/2 z-30 w-[min(92vw,460px)]">
          <div className="rgb-led-card flex flex-col items-center gap-4 rounded-3xl p-6 text-center">
            <h2 className="font-display text-4xl font-extrabold text-[#162231]">
              HUYỀN THOẠI PHÁ ĐẢO!
            </h2>
            <p className="text-sm font-semibold text-[#334155]">
              Bạn đã vượt qua trọn bộ 200 màn troll với{' '}
              <strong className="tabular-nums text-[#FF4D5A]">{hud.deaths}</strong> lần bay màu!
            </p>
            <div className="flex w-full gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onNext}
                className="toy-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FFE169] px-6 py-3 font-display text-xl font-extrabold text-[#162231]"
              >
                <RotateCcw className="h-5 w-5" />
                <span>CHƠI LẠI TỪ ĐẦU</span>
              </button>
              <button
                type="button"
                onClick={onGoTitle}
                aria-label="Về màn hình chính"
                className="toy-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl bg-[#fffdf7] text-[#162231]"
              >
                <Home className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL (No stage preview grid — strictly spoiler-free!) */}
      {hud.phase === 'paused' && (
        <div className="animate-taunt-pop pointer-events-auto fixed left-1/2 top-1/2 z-30 w-[min(92vw,380px)]">
          <div className="rgb-led-card flex flex-col gap-4 rounded-3xl p-6 text-center">
            <h2 className="font-display text-3xl font-extrabold text-[#162231]">Tạm dừng</h2>
            <div className="text-sm font-bold tabular-nums text-[#64748b]">
              Màn {hud.levelId} / {hud.totalLevels} · Chết {hud.deaths} lần
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="toy-btn flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4ADE80] py-3 font-display text-xl font-extrabold text-[#162231]"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>TIẾP TỤC</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                aria-label="Chơi lại màn này"
                className="toy-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl bg-[#FFE169] text-[#162231]"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onGoTitle}
                aria-label="Về màn hình chính"
                className="toy-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl bg-[#fffdf7] text-[#162231]"
              >
                <Home className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenReset}
              className="toy-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF4D5A] py-2.5 font-display text-base font-extrabold text-white"
            >
              <RefreshCw className="h-4 w-4 stroke-[2.6]" />
              <span>RESET &amp; ĐẢO MAP</span>
            </button>
          </div>
        </div>
      )}

      {/* LOCKED HINT TAUNT — shown when player taps 💡 on easy/medium/hard levels */}
      {lockedTauntOpen && hintLocked && (
        <div
          role="status"
          data-testid="hint-locked-taunt"
          onClick={onCloseLockedTaunt}
          className="animate-taunt-pop pointer-events-auto fixed left-1/2 top-24 z-40 w-[min(90vw,360px)] cursor-pointer rounded-2xl border-[3px] border-[#162231] bg-[#FF4D5A] px-5 py-3 text-center font-display text-lg font-extrabold text-white shadow-[0_6px_0_#162231]"
        >
          {LOCKED_HINT_TAUNT}
        </div>
      )}

      {/* SECRET HINT MODAL — Unlocked ONLY on 'extreme' stages; closed by default */}
      {hintOpen && !hintLocked && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0f172a]/35 p-4"
          onClick={onCloseHint}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Gợi ý màn ${hud.levelId}`}
            data-testid="hint-modal"
            className="rgb-led-card relative flex w-[min(92vw,420px)] flex-col gap-4 rounded-3xl p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCloseHint}
              aria-label="Đóng gợi ý"
              className="toy-btn absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf7] text-[#162231]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FFE169] shadow-[0_3px_0_#162231]">
              <Lightbulb className="h-6 w-6 fill-[#F59E0B] text-[#162231]" />
            </div>
            <div className="font-display text-2xl font-extrabold text-[#162231]">
              Mẹo tư duy · Màn {hud.levelId}
            </div>
            <p className="rounded-2xl border-2 border-[#162231]/15 bg-[#FEF3C7] px-4 py-3 text-base font-bold leading-relaxed text-[#162231]">
              {getLevelHint(hud.actualLevelId ?? hud.levelId)}
            </p>
            <button
              type="button"
              onClick={onCloseHint}
              className="toy-btn w-full rounded-2xl bg-[#4ADE80] py-3 font-display text-xl font-extrabold text-[#162231]"
            >
              HIỂU RỒI, ĐỂ TUI THỬ!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
