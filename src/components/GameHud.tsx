import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ClipboardList,
  Coins,
  FastForward,
  Gem,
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
import { SKIP_STAGE_COST, type PowerUpId } from '../game/shopCatalog';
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
  onUsePowerUp: (id: PowerUpId) => void;
  onSkipStage: () => { ok: boolean; reason?: string };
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
  onUsePowerUp,
  onSkipStage,
}: Props) {
  const [skipConfirm, setSkipConfirm] = useState(false);
  const [skipError, setSkipError] = useState<string | null>(null);

  useEffect(() => {
    setSkipConfirm(false);
    setSkipError(null);
  }, [hud.phase, hud.levelId]);

  const giantStage = isGiantLevel(hud.actualLevelId ?? hud.levelId);
  const hintState = getHintButtonState(giantStage ? 'extreme' : hud.difficulty, hud.stageDeaths);
  const hintLocked = hintState === 'locked';
  const winCombo = hud.winCombo ?? 0;
  const canAffordSkip = (hud.coins ?? 0) >= SKIP_STAGE_COST;
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-1.5 pt-[max(6px,env(safe-area-inset-top))] pb-[max(10px,env(safe-area-inset-bottom))] sm:px-4 sm:pt-3 sm:pb-3">
      {/* Top Perimeter Clusters — 1.35x enlarged RGB LED toolbar (2 rows on mobile portrait, 1 spacious row on tablet/desktop) */}
      <div className="flex w-full flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
        {/* Row 1 (mobile) / Left cluster (desktop): MÀN X/200, Deaths, Combo */}
        <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:flex-col sm:items-start sm:gap-1.5">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div
              className="rgb-led-card rounded-xl px-3 py-1.5 sm:rounded-2xl sm:px-4 sm:py-2"
              style={{ ['--card-bg' as string]: '#fffdf7' }}
            >
              <div className="whitespace-nowrap font-display text-[15px] font-extrabold leading-none tabular-nums text-[#162231] sm:text-xl md:text-[26px]">
                MÀN {hud.levelId}/{hud.totalLevels}
              </div>
            </div>

            {!hud.fallingHudDetached && (
              <div
                className="rgb-led-card flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-2"
                style={{ ['--card-bg' as string]: '#fffdf7' }}
                aria-label={`Số lần chết: ${hud.deaths}`}
              >
                <Skull className="h-[19px] w-[19px] shrink-0 text-[#FF4D5A] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
                <div className="font-display text-[16px] font-extrabold leading-none tabular-nums text-[#162231] sm:text-xl md:text-[26px]">
                  {hud.deaths}
                </div>
              </div>
            )}

            <div
              className="rgb-led-card flex items-center gap-1 rounded-xl px-2.5 py-1.5 sm:gap-1.5 sm:rounded-2xl sm:px-3.5 sm:py-2"
              style={{ ['--card-bg' as string]: '#FEF08A' }}
              aria-label={`Số Xu: ${hud.coins ?? 0}`}
            >
              <Coins className="h-[18px] w-[18px] shrink-0 text-[#B45309] sm:h-5 sm:w-5 md:h-6 md:w-6" />
              <div className="font-display text-[15px] font-extrabold leading-none tabular-nums text-[#162231] sm:text-xl md:text-[24px]">
                {(hud.coins ?? 0).toLocaleString('vi-VN')}
              </div>
            </div>

            <div
              className="rgb-led-card flex items-center gap-1 rounded-xl px-2.5 py-1.5 sm:gap-1.5 sm:rounded-2xl sm:px-3.5 sm:py-2"
              style={{ ['--card-bg' as string]: '#CFFAFE' }}
              aria-label={`Số Kim Cương: ${hud.diamonds ?? 0}`}
            >
              <Gem className="h-[17px] w-[17px] shrink-0 text-[#0284C7] sm:h-5 sm:w-5 md:h-6 md:w-6" />
              <div className="font-display text-[15px] font-extrabold leading-none tabular-nums text-[#0C4A6E] sm:text-xl md:text-[24px]">
                {(hud.diamonds ?? 0).toLocaleString('vi-VN')}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hud.feverActive && (
              <div
                className="rgb-led-btn flex shrink-0 animate-pulse items-center gap-1 rounded-xl px-2.5 py-1 font-display text-xs font-extrabold tracking-wide text-[#FEF08A] sm:px-3 sm:text-sm"
                style={{ ['--btn-bg' as string]: '#EA580C' }}
              >
                <span>🔥 FEVER x2 XU</span>
              </div>
            )}
            {winCombo >= 2 && (
              <div
                data-testid="hud-combo-badge"
                className="rgb-led-btn flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 font-display text-xs font-extrabold tracking-wide text-[#fef08a] sm:px-3 sm:py-1 sm:text-sm"
                style={{ ['--btn-bg' as string]: '#3b0764' }}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#facc15]" />
                <span className="whitespace-nowrap">COMBO x{winCombo}</span>
              </div>
            )}
          </div>
        </div>

        {/* Row 2 (mobile) / Right cluster (desktop): 7 evenly spaced RGB LED utility buttons at 1.35x */}
        <div className="pointer-events-auto grid w-full grid-cols-7 gap-1.5 sm:flex sm:w-auto sm:shrink-0 sm:items-center sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAutoRun();
            }}
            aria-label={hud.autoRun ? 'Chuyển sang tự điều khiển' : 'Bật tự chạy'}
            style={{ ['--btn-bg' as string]: hud.autoRun ? '#4ADE80' : '#fffdf7' }}
            className="rgb-led-btn hidden h-[54px] shrink-0 items-center whitespace-nowrap rounded-2xl px-4 text-[15px] font-extrabold text-[#162231] transition-transform active:translate-y-[2px] lg:flex"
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
            className="rgb-led-btn flex h-10 w-full items-center justify-center rounded-xl text-[#0369A1] transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-[54px]"
          >
            <ClipboardList className="h-[19px] w-[19px] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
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
            className="rgb-led-btn flex h-10 w-full items-center justify-center rounded-xl text-[#B45309] transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-[54px]"
          >
            <Trophy className="h-[19px] w-[19px] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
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
            className="rgb-led-btn flex h-10 w-full items-center justify-center rounded-xl text-[#FF4D5A] transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-[54px]"
          >
            <RefreshCw className="h-[19px] w-[19px] stroke-[2.6] sm:h-[22px] sm:w-[22px] md:h-6 md:w-6" />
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
            className="rgb-led-btn flex h-10 w-full items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-[54px]"
          >
            <RotateCcw className="h-[19px] w-[19px] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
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
            className={`rgb-led-btn relative flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-[15px] font-extrabold transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-auto md:px-4 ${
              hintLocked
                ? 'text-[#475569] opacity-85'
                : hintState === 'urgent'
                  ? 'animate-hint-urgent text-[#162231]'
                  : 'animate-hint-glow text-[#162231]'
            }`}
          >
            <Lightbulb
              className={`h-[19px] w-[19px] shrink-0 sm:h-6 sm:w-6 md:h-[23px] md:w-[23px] ${
                hintLocked ? 'text-[#64748b]' : 'fill-[#F59E0B] text-[#162231]'
              }`}
            />
            <span className="hidden md:inline">Gợi ý</span>
            {hintLocked && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#334155] text-white md:static md:h-5 md:w-5"
              >
                <Lock className="h-2.5 w-2.5 md:h-3 md:w-3" />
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
            className="rgb-led-btn flex h-10 w-full items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-[54px]"
          >
            {hud.muted ? (
              <VolumeX className="h-[19px] w-[19px] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
            ) : (
              <Volume2 className="h-[19px] w-[19px] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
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
            className="rgb-led-btn flex h-10 w-full items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] sm:h-[46px] sm:w-[46px] sm:rounded-2xl md:h-[54px] md:w-[54px]"
          >
            <Pause className="h-[19px] w-[19px] sm:h-6 sm:w-6 md:h-[27px] md:w-[27px]" />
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
            style={{ ['--btn-bg' as string]: '#FFE169' }}
            className="rgb-led-btn flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold text-[#162231] transition-transform active:translate-y-[2px]"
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
            ['--btn-bg' as string]: '#FF4D5A',
          }}
          className="rgb-led-btn pointer-events-auto fixed z-20 flex items-center gap-2 rounded-2xl px-7 py-3.5 font-display text-2xl font-extrabold text-white transition-[left,top] duration-150"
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
            ['--btn-bg' as string]: '#84CC16',
          }}
          className="rgb-led-btn pointer-events-auto fixed z-20 flex animate-bounce items-center gap-2 rounded-2xl px-6 py-3 font-display text-xl font-extrabold text-[#162231] transition-[left,top] duration-200"
        >
          <ArrowUp className="h-5 w-5 stroke-[3]" />
          <span>NHẢY (CHOÁNG {(hud.giantScrambleTimer ?? 0).toFixed(1)}s)</span>
        </button>
      )}

      {/* Gold Milestone Stage Celebration Banner (10, 20, 50, 80, 100, 150) */}
      {hud.phase === 'playing' && hud.milestoneBannerActive && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-20 -translate-x-1/2 animate-bounce rounded-2xl border-[3px] border-[#162231] bg-gradient-to-r from-[#22D3EE] via-[#FDE047] to-[#22D3EE] px-5 py-2 text-center font-display text-sm font-black text-[#162231] shadow-[0_5px_0_#162231] sm:text-xl">
          {hud.milestoneBannerText ?? '💎 MỐC VÀNG CHINH PHỤC: +10 KIM CƯƠNG!'}
        </div>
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

        {/* Quick-Activate Consumable Power-Up Bar (Shield / Magnet / Triple Jump) */}
        {hud.phase === 'playing' && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            {(
              [
                {
                  id: 'shield' as PowerUpId,
                  emoji: '🛡️',
                  active: Boolean(hud.shieldActive),
                  activeLabel: 'BẬT',
                  count: hud.powerups?.shield ?? 0,
                  bg: '#BAE6FD',
                },
                {
                  id: 'magnet' as PowerUpId,
                  emoji: '🧲',
                  active: (hud.magnetTimer ?? 0) > 0,
                  activeLabel: `${Math.ceil(hud.magnetTimer ?? 0)}s`,
                  count: hud.powerups?.magnet ?? 0,
                  bg: '#FECACA',
                },
                {
                  id: 'triple_jump' as PowerUpId,
                  emoji: '🪶',
                  active: Boolean(hud.tripleJumpActive),
                  activeLabel: 'x3',
                  count: hud.powerups?.triple_jump ?? 0,
                  bg: '#FEF08A',
                },
              ]
            ).map((pu) => (
              <button
                key={pu.id}
                type="button"
                tabIndex={-1}
                disabled={!pu.active && pu.count <= 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUsePowerUp(pu.id);
                }}
                aria-label={`Dùng ${pu.id}`}
                style={{ ['--btn-bg' as string]: pu.active ? pu.bg : '#fffdf7' }}
                className={`rgb-led-btn relative flex h-11 w-11 items-center justify-center rounded-xl text-xl transition-transform active:scale-95 disabled:opacity-45 sm:h-12 sm:w-12 ${
                  pu.active ? 'ring-2 ring-[#FDE047]' : ''
                }`}
              >
                <span>{pu.emoji}</span>
                <span className="absolute -bottom-1 -right-1 rounded-full border border-[#162231] bg-[#162231] px-1 text-[9px] font-black leading-tight text-white">
                  {pu.active ? pu.activeLabel : pu.count}
                </span>
              </button>
            ))}
          </div>
        )}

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
                style={{ ['--btn-bg' as string]: '#4ADE80' }}
                className="rgb-led-btn flex flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-xl font-extrabold text-[#162231] transition-transform active:translate-y-[2px]"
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
                style={{ ['--btn-bg' as string]: '#fffdf7' }}
                className="rgb-led-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl text-[#162231] transition-transform active:translate-y-[2px]"
              >
                <Home className="h-5 w-5" />
              </button>
            </div>

            {/* Skip Stage immediately for 50,000 Xu */}
            {hud.levelId < hud.totalLevels && (
              <div className="flex w-full flex-col gap-2">
                {!skipConfirm ? (
                  <button
                    type="button"
                    data-testid="skip-stage-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setSkipError(null);
                      if (!canAffordSkip) {
                        const missing = SKIP_STAGE_COST - (hud.coins ?? 0);
                        setSkipError(`Chưa đủ Xu! Cần thêm ${missing.toLocaleString('vi-VN')} Xu.`);
                        return;
                      }
                      setSkipConfirm(true);
                    }}
                    style={{ ['--btn-bg' as string]: canAffordSkip ? '#3B0764' : '#334155' }}
                    className={`rgb-led-btn flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 font-display text-base font-extrabold transition-transform active:translate-y-[2px] ${
                      canAffordSkip ? 'text-[#FEF08A]' : 'text-[#CBD5E1] opacity-85'
                    }`}
                  >
                    <FastForward className="h-4 w-4 shrink-0" />
                    <span>⏩ BỎ QUA MÀN ({SKIP_STAGE_COST.toLocaleString('vi-VN')} Xu)</span>
                  </button>
                ) : (
                  <div className="flex w-full flex-col gap-1.5">
                    <div className="text-xs font-extrabold text-[#7E22CE]">
                      Trừ thẳng 50.000 Xu để qua Màn {hud.levelId + 1}?
                    </div>
                    <div className="flex w-full gap-2">
                      <button
                        type="button"
                        onClick={() => setSkipConfirm(false)}
                        style={{ ['--btn-bg' as string]: '#fffdf7' }}
                        className="rgb-led-btn flex-1 rounded-xl py-2 font-display text-sm font-extrabold text-[#162231]"
                      >
                        HỦY
                      </button>
                      <button
                        type="button"
                        data-testid="skip-stage-confirm"
                        onClick={() => {
                          const res = onSkipStage();
                          if (!res.ok) {
                            setSkipConfirm(false);
                            setSkipError(res.reason ?? 'Không đủ Xu!');
                          }
                        }}
                        style={{ ['--btn-bg' as string]: '#FACC15' }}
                        className="rgb-led-btn flex-1 rounded-xl py-2 font-display text-sm font-extrabold text-[#162231]"
                      >
                        XÁC NHẬN -50K XU
                      </button>
                    </div>
                  </div>
                )}

                {skipError && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[#EF4444] bg-[#FEE2E2] px-3 py-1 text-[11px] font-extrabold text-[#991B1B]"
                  >
                    {skipError}
                  </div>
                )}
              </div>
            )}

            <div className="text-[11px] font-bold text-[#64748b]">
              Nhấn Space / Enter / R để hồi sinh tức thì
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR FLOATING ROAST + 1-3 STARS SPEED RATING */}
      {hud.phase === 'stageclear' && (
        <div
          key={`roast-${hud.levelId}`}
          role="status"
          aria-live="polite"
          className="animate-roast-burst pointer-events-none fixed left-1/2 top-1/2 z-30 flex w-[min(92vw,680px)] flex-col items-center gap-1.5 px-4 text-center"
        >
          {(hud.lastClearStars ?? 0) > 0 && (
            <div className="flex items-center gap-1 text-4xl drop-shadow-[0_4px_0_#162231] sm:text-5xl">
              {[1, 2, 3].map((st) => (
                <span key={st} className={st <= (hud.lastClearStars ?? 0) ? 'opacity-100' : 'opacity-25 grayscale'}>
                  ⭐
                </span>
              ))}
            </div>
          )}
          <div className="font-display text-3xl font-black leading-tight tracking-wide text-[#FFE169] text-stroke-ink-lg sm:text-5xl">
            {hud.clearRoastText || 'Khá đấy! Qua màn tiếp xem nào! 😈'}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(hud.stageCoinsEarned ?? 0) > 0 && (
              <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#162231] bg-[#FEF08A] px-3 py-0.5 font-display text-sm font-extrabold text-[#162231]">
                <span>+{hud.stageCoinsEarned} Xu</span>
              </div>
            )}
            {(hud.lastStageDiamonds ?? 0) > 0 && (
              <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#162231] bg-[#67E8F9] px-3 py-0.5 font-display text-sm font-extrabold text-[#083344]">
                <Gem className="h-3.5 w-3.5" />
                <span>+{hud.lastStageDiamonds} Kim Cương</span>
              </div>
            )}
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
                style={{ ['--btn-bg' as string]: '#FFE169' }}
                className="rgb-led-btn flex flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-xl font-extrabold text-[#162231]"
              >
                <RotateCcw className="h-5 w-5" />
                <span>CHƠI LẠI TỪ ĐẦU</span>
              </button>
              <button
                type="button"
                onClick={onGoTitle}
                aria-label="Về màn hình chính"
                style={{ ['--btn-bg' as string]: '#fffdf7' }}
                className="rgb-led-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl text-[#162231]"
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
                style={{ ['--btn-bg' as string]: '#4ADE80' }}
                className="rgb-led-btn flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 font-display text-xl font-extrabold text-[#162231]"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>TIẾP TỤC</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                aria-label="Chơi lại màn này"
                style={{ ['--btn-bg' as string]: '#FFE169' }}
                className="rgb-led-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl text-[#162231]"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onGoTitle}
                aria-label="Về màn hình chính"
                style={{ ['--btn-bg' as string]: '#fffdf7' }}
                className="rgb-led-btn flex h-[54px] w-[54px] items-center justify-center rounded-2xl text-[#162231]"
              >
                <Home className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenReset}
              style={{ ['--btn-bg' as string]: '#FF4D5A' }}
              className="rgb-led-btn flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 font-display text-base font-extrabold text-white"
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
              style={{ ['--btn-bg' as string]: '#fffdf7' }}
              className="rgb-led-btn absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl text-[#162231]"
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
              style={{ ['--btn-bg' as string]: '#4ADE80' }}
              className="rgb-led-btn w-full rounded-2xl py-3 font-display text-xl font-extrabold text-[#162231]"
            >
              HIỂU RỒI, ĐỂ TUI THỬ!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
