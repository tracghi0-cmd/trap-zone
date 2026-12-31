import { useState } from 'react';
import { CheckCircle2, Gift, Sparkles, X } from 'lucide-react';
import { DAILY_LOGIN_REWARDS, DAILY_QUEST_DEFS } from '../game/shopCatalog';
import type { GameHudSnapshot } from '../game/types';

interface Props {
  open: boolean;
  hud: GameHudSnapshot;
  onClaimDailyLogin: () => { ok: boolean; rewardLabel?: string };
  onClaimQuest: (questId: 'collect_100' | 'clear_5' | 'die_15') => boolean;
  onClose: () => void;
}

export function DailyModal({
  open,
  hud,
  onClaimDailyLogin,
  onClaimQuest,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'login' | 'quests'>('login');
  const [toast, setToast] = useState<string | null>(null);

  if (!open) return null;

  const loginState = hud.dailyLogin ?? { streak: 0, lastClaimDate: '' };
  const quests = hud.dailyQuests ?? {
    date: '',
    coinsCollected: 0,
    stagesCleared: 0,
    deathsTaken: 0,
    claimed: [],
  };
  const canClaimToday = Boolean(hud.canClaimDailyLogin);
  const nextClaimDay = Math.min(7, (loginState.streak % 7) + 1);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2200);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/75 p-2.5 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quà Điểm Danh và Nhiệm Vụ Ngày"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex max-h-[90vh] w-[min(96vw,640px)] flex-col gap-3 rounded-3xl p-4 text-[#162231] [--card-bg:#fffdf7] sm:p-5"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-[#FB7185] text-white shadow-[0_3px_0_#162231]">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-none">
                QUÀ &amp; NHIỆM VỤ NGÀY
              </h2>
              <p className="mt-1 text-[11px] font-bold text-[#475569]">
                Điểm danh 7 ngày nhận độc quyền <strong>Rồng Lửa Lễ Hội</strong>!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng quà"
            className="toy-btn flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#162231]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {toast && (
          <div className="rounded-xl border-2 border-[#162231] bg-[#4ADE80] px-3 py-1.5 text-center text-xs font-extrabold text-[#162231]">
            {toast}
          </div>
        )}

        {/* Tabs */}
        <div className="grid shrink-0 grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`relative rounded-xl border-[2.5px] border-[#162231] py-2 text-xs font-extrabold sm:text-sm ${
              tab === 'login'
                ? 'bg-[#FFE169] shadow-[0_3px_0_#162231]'
                : 'bg-[#f1f5f9] text-[#475569] hover:bg-white'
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
            className={`relative rounded-xl border-[2.5px] border-[#162231] py-2 text-xs font-extrabold sm:text-sm ${
              tab === 'quests'
                ? 'bg-[#FFE169] shadow-[0_3px_0_#162231]'
                : 'bg-[#f1f5f9] text-[#475569] hover:bg-white'
            }`}
          >
            📜 Nhiệm vụ ngày
            {(hud.claimableQuestCount ?? 0) > 0 && (
              <span className="ml-1.5 rounded-full bg-[#EF4444] px-1.5 py-0.5 text-[10px] text-white">
                {hud.claimableQuestCount}
              </span>
            )}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          {tab === 'login' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {DAILY_LOGIN_REWARDS.map((r) => {
                  const claimed = r.day <= loginState.streak && !(r.day === 7 && canClaimToday && loginState.streak === 7);
                  const isToday = canClaimToday && r.day === nextClaimDay;
                  return (
                    <div
                      key={r.day}
                      className={`flex flex-col items-center justify-between rounded-2xl border-[2.5px] border-[#162231] p-2 text-center ${
                        r.day === 7
                          ? 'col-span-2 bg-gradient-to-br from-[#FEF08A] to-[#FB923C] sm:col-span-1'
                          : isToday
                            ? 'bg-[#FEF9C3] ring-2 ring-[#F97316]'
                            : claimed
                              ? 'bg-[#DCFCE7] opacity-85'
                              : 'bg-white'
                      }`}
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
                className={`w-full rounded-2xl border-[3px] border-[#162231] py-3 font-display text-xl font-extrabold shadow-[0_4px_0_#162231] transition-transform active:translate-y-0.5 ${
                  canClaimToday
                    ? 'animate-pulse bg-[#4ADE80] text-[#162231]'
                    : 'bg-[#CBD5E1] text-[#64748B] shadow-none'
                }`}
              >
                {canClaimToday ? `NHẬN QUÀ NGÀY ${nextClaimDay}` : 'HÔM NAY ĐÃ ĐIỂM DANH ✓'}
              </button>
            </div>
          )}

          {tab === 'quests' && (
            <div className="flex flex-col gap-2.5">
              {DAILY_QUEST_DEFS.map((q) => {
                const current =
                  q.id === 'collect_100'
                    ? quests.coinsCollected
                    : q.id === 'clear_5'
                      ? quests.stagesCleared
                      : quests.deathsTaken;
                const pct = Math.min(100, Math.round((current / q.target) * 100));
                const claimed = quests.claimed.includes(q.id);
                const ready = !claimed && current >= q.target;

                return (
                  <div
                    key={q.id}
                    className={`flex flex-col gap-2 rounded-2xl border-[2.5px] border-[#162231] p-3 sm:flex-row sm:items-center sm:justify-between ${
                      ready ? 'bg-[#FEF9C3]' : 'bg-white'
                    }`}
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
                      className={`shrink-0 rounded-xl border-2 border-[#162231] px-4 py-2 font-display text-sm font-extrabold ${
                        claimed
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : ready
                            ? 'animate-bounce bg-[#4ADE80] text-[#162231] shadow-[0_3px_0_#162231]'
                            : 'bg-[#E2E8F0] text-[#64748B]'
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
