import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Gem, Gift, Sparkles, X } from 'lucide-react';
import {
  CYCLE_DURATION_MS,
  DAILY_ALL_QUESTS_CHEST_COINS,
  DAILY_ALL_QUESTS_CHEST_DIAMONDS,
  formatCountdownMs,
  getActiveDailyQuests,
  getDailyLoginRewardsForCycle,
  getDailyQuestProgress,
  type DailyQuestId,
} from '../game/shopCatalog';
import type { GameHudSnapshot } from '../game/types';

interface Props {
  open: boolean;
  hud: GameHudSnapshot;
  onClaimDailyLogin: () => { ok: boolean; rewardLabel?: string };
  onClaimQuest: (questId: DailyQuestId) => boolean;
  onClaimChest: () => boolean;
  onCycleTick?: () => void;
  onClose: () => void;
}

export function DailyModal({
  open,
  hud,
  onClaimDailyLogin,
  onClaimQuest,
  onClaimChest,
  onCycleTick,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'login' | 'quests'>('login');
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (hud.cycleResetAtMs && current >= hud.cycleResetAtMs) {
        onCycleTick?.();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, hud.cycleResetAtMs, onCycleTick]);

  if (!open) return null;

  const loginState = hud.dailyLogin ?? { streak: 0, lastClaimDate: '' };
  const loginRewards = getDailyLoginRewardsForCycle(hud.loginCycleIndex ?? 0);
  const activeQuests = getActiveDailyQuests(hud.activeQuestIds);
  const remainingMs = Math.max(
    0,
    Math.min(CYCLE_DURATION_MS, (hud.cycleResetAtMs ?? nowMs + CYCLE_DURATION_MS) - nowMs)
  );
  const countdownText = formatCountdownMs(remainingMs);
  const quests = hud.dailyQuests ?? {
    date: '',
    coinsCollected: 0,
    stagesCleared: 0,
    noSkipStagesCleared: 0,
    deathsTaken: 0,
    shieldsUsed: 0,
    magnetsUsed: 0,
    tripleJumpsUsed: 0,
    gachaSpinsToday: 0,
    combo3Reached: 0,
    maxComboReached: 0,
    threeStarClears: 0,
    chestClaimed: false,
    claimed: [],
  };
  const completedCount = activeQuests.filter(
    (q) =>
      quests.claimed.includes(q.id) || getDailyQuestProgress(quests, q.metric) >= q.target
  ).length;
  const allQuestsDone = completedCount >= activeQuests.length;
  const chestClaimed = Boolean(quests.chestClaimed);
  const chestReady = allQuestsDone && !chestClaimed;
  const canClaimToday = Boolean(hud.canClaimDailyLogin);
  const nextClaimDay = Math.min(7, (loginState.streak % 7) + 1);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/75 p-2.5 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quà Điểm Danh và 13 Nhiệm Vụ Ngày"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex max-h-[90vh] w-[min(96vw,680px)] flex-col gap-3 rounded-3xl p-4 text-[#162231] [--card-bg:#fffdf7] sm:p-5"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="rgb-led-card flex h-11 w-11 items-center justify-center rounded-2xl text-white [--card-bg:#FB7185]">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-none">
                QUÀ &amp; NHIỆM VỤ NGÀY
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#475569]">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0284C7] bg-[#E0F2FE] px-2 py-0.5 font-extrabold tabular-nums text-[#0369A1]">
                  <Clock className="h-3 w-3" />
                  Làm mới sau: {countdownText}
                </span>
                <span>Chu kỳ 15 tiếng đổi mới quà &amp; 13 nhiệm vụ!</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng quà"
            className="rgb-led-btn flex h-10 w-10 items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] [--btn-bg:#ffffff]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {toast && (
          <div className="rgb-led-card rounded-xl px-3 py-1.5 text-center text-xs font-extrabold text-[#162231] [--card-bg:#4ADE80]">
            {toast}
          </div>
        )}

        {/* Tabs — full animated 7-color RGB LED borders */}
        <div className="grid shrink-0 grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setTab('login')}
            style={{ ['--btn-bg' as string]: tab === 'login' ? '#FFE169' : '#f1f5f9' }}
            className={`rgb-led-btn relative rounded-xl py-2.5 text-xs font-extrabold transition-transform active:translate-y-[2px] sm:text-sm ${
              tab === 'login' ? 'text-[#162231]' : 'text-[#334155]'
            }`}
          >
            🎁 Điểm danh 7 ngày
            {canClaimToday && (
              <span className="ml-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('quests')}
            style={{ ['--btn-bg' as string]: tab === 'quests' ? '#FFE169' : '#f1f5f9' }}
            className={`rgb-led-btn relative rounded-xl py-2.5 text-xs font-extrabold transition-transform active:translate-y-[2px] sm:text-sm ${
              tab === 'quests' ? 'text-[#162231]' : 'text-[#334155]'
            }`}
          >
            📜 Nhiệm vụ ngày ({activeQuests.length})
            {(hud.claimableQuestCount ?? 0) > 0 && (
              <span className="ml-1.5 rounded-full bg-[#EF4444] px-1.5 py-0.5 text-[10px] text-white">
                {hud.claimableQuestCount}
              </span>
            )}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === 'login' && (
            <div className="flex flex-col gap-3">
              <div className="text-center text-[11px] font-extrabold text-[#475569]">
                Bộ quà điểm danh #{(hud.loginCycleIndex ?? 0) + 1} · Hết 7 ngày tự xoay sang bộ quà mới!
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {loginRewards.map((r) => {
                  const claimed =
                    r.day <= loginState.streak &&
                    !(r.day === 7 && canClaimToday && loginState.streak === 7);
                  const isToday = canClaimToday && r.day === nextClaimDay;
                  const cardBg =
                    r.day === 7
                      ? '#FDE047'
                      : isToday
                        ? '#FEF9C3'
                        : claimed
                          ? '#DCFCE7'
                          : '#ffffff';
                  return (
                    <div
                      key={r.day}
                      style={{ ['--card-bg' as string]: cardBg }}
                      className={`rgb-led-card flex flex-col items-center justify-between rounded-2xl p-2 text-center ${
                        r.day === 7 ? 'col-span-2 sm:col-span-1' : ''
                      } ${isToday ? 'ring-2 ring-[#F97316]' : ''} ${claimed ? 'opacity-90' : ''}`}
                    >
                      <span className="text-[10px] font-black text-[#334155]">
                        Ngày {r.day}
                      </span>
                      <span className="my-1 text-2xl">{r.emoji}</span>
                      <span className="text-[9px] font-extrabold leading-tight text-[#162231]">
                        {r.label}
                      </span>
                      {claimed && <CheckCircle2 className="mt-1 h-4 w-4 text-[#16A34A]" />}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canClaimToday}
                onClick={() => {
                  const res = onClaimDailyLogin();
                  if (res.ok) {
                    flash(`🎉 Đã nhận quà Ngày ${nextClaimDay}: ${res.rewardLabel}!`);
                  }
                }}
                style={{ ['--btn-bg' as string]: canClaimToday ? '#4ADE80' : '#CBD5E1' }}
                className={`rgb-led-btn w-full rounded-2xl py-3 font-display text-xl font-extrabold transition-transform active:translate-y-[2px] ${
                  canClaimToday ? 'animate-pulse text-[#162231]' : 'text-[#475569] opacity-85'
                }`}
              >
                {canClaimToday ? `NHẬN QUÀ NGÀY ${nextClaimDay}` : 'HÔM NAY ĐÃ ĐIỂM DANH ✓'}
              </button>
            </div>
          )}

          {tab === 'quests' && (
            <div className="flex flex-col gap-2.5 pb-1">
              {/* 13/13 Diamond Completion Chest */}
              <div
                style={{
                  ['--card-bg' as string]: chestClaimed
                    ? '#DCFCE7'
                    : chestReady
                      ? '#CFFAFE'
                      : '#0F172A',
                }}
                className="rgb-led-card flex flex-col gap-2 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#38BDF8] bg-[#082F49] text-2xl">
                    💎
                  </div>
                  <div>
                    <div
                      className={`font-display text-base font-extrabold leading-tight ${
                        chestClaimed || chestReady ? 'text-[#0C4A6E]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      Rương Hoàn Tất 13/13 (+{DAILY_ALL_QUESTS_CHEST_DIAMONDS} 💎 · +{DAILY_ALL_QUESTS_CHEST_COINS} Xu · +1 🛡️)
                    </div>
                    <div
                      className={`text-[11px] font-bold tabular-nums ${
                        chestClaimed || chestReady ? 'text-[#0E7490]' : 'text-[#67E8F9]'
                      }`}
                    >
                      Tiến độ chu kỳ: {completedCount}/{activeQuests.length} nhiệm vụ
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!chestReady}
                  onClick={() => {
                    if (onClaimChest()) {
                      flash(
                        `🎉 Nhận thành công +${DAILY_ALL_QUESTS_CHEST_DIAMONDS} Kim Cương, +${DAILY_ALL_QUESTS_CHEST_COINS} Xu & +1 Khiên!`
                      );
                    }
                  }}
                  style={{
                    ['--btn-bg' as string]: chestClaimed
                      ? '#4ADE80'
                      : chestReady
                        ? '#22D3EE'
                        : '#334155',
                  }}
                  className={`rgb-led-btn shrink-0 rounded-xl px-4 py-2 font-display text-sm font-extrabold ${
                    chestClaimed
                      ? 'text-[#052E16]'
                      : chestReady
                        ? 'animate-bounce text-[#083344]'
                        : 'text-[#CBD5E1]'
                  }`}
                >
                  {chestClaimed ? (
                    'ĐÃ MỞ ✓'
                  ) : chestReady ? (
                    <span className="inline-flex items-center gap-1">
                      <Gem className="h-4 w-4" />
                      MỞ RƯƠNG
                    </span>
                  ) : (
                    `${completedCount}/${activeQuests.length}`
                  )}
                </button>
              </div>

              {activeQuests.map((q) => {
                const current = getDailyQuestProgress(quests, q.metric);
                const pct = Math.min(100, Math.round((current / q.target) * 100));
                const claimed = quests.claimed.includes(q.id);
                const ready = !claimed && current >= q.target;

                return (
                  <div
                    key={q.id}
                    style={{
                      ['--card-bg' as string]: claimed
                        ? '#F0FDF4'
                        : ready
                          ? '#FEF9C3'
                          : '#ffffff',
                    }}
                    className="rgb-led-card flex flex-col gap-2 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{q.emoji}</span>
                        <div>
                          <div className="font-display text-base font-extrabold leading-tight">
                            {q.title}
                          </div>
                          <div className="text-[11px] font-bold text-[#B45309]">
                            Thưởng: {q.rewardLabel}
                          </div>
                        </div>
                      </div>
                      <div className="mt-2 h-3 w-full overflow-hidden rounded-full border-2 border-[#162231] bg-[#E2E8F0]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#4ADE80] to-[#FACC15] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-0.5 text-right text-[10px] font-extrabold tabular-nums text-[#475569]">
                        {Math.min(current, q.target)} / {q.target}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        if (onClaimQuest(q.id)) flash(`Nhận thành công: ${q.rewardLabel}!`);
                      }}
                      style={{
                        ['--btn-bg' as string]: claimed
                          ? '#DCFCE7'
                          : ready
                            ? '#4ADE80'
                            : '#E2E8F0',
                      }}
                      className={`rgb-led-btn shrink-0 rounded-xl px-4 py-2 font-display text-sm font-extrabold transition-transform active:translate-y-[2px] ${
                        claimed
                          ? 'text-[#15803D]'
                          : ready
                            ? 'animate-bounce text-[#162231]'
                            : 'text-[#475569]'
                      }`}
                    >
                      {claimed ? (
                        'ĐÃ NHẬN ✓'
                      ) : ready ? (
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="h-4 w-4" />
                          NHẬN THƯỞNG
                        </span>
                      ) : (
                        'CHƯA XONG'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
