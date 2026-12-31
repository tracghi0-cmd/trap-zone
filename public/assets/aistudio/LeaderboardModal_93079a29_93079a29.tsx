import { Cloud, CloudOff, Crown, LogIn, LogOut, Skull, Trophy, X } from 'lucide-react';
import { getRankTier, type LeaderboardEntry, type LeaderboardMode } from '../game/leaderboardService';
import { CharacterAvatar } from './CharacterAvatar';
import { TrophyCupCanvas } from './TrophyCupCanvas';

interface Props {
  open: boolean;
  entries: LeaderboardEntry[];
  mode: LeaderboardMode;
  authUserEmail: string | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  open,
  entries,
  mode,
  authUserEmail,
  authBusy,
  onSignIn,
  onSignOut,
  onClose,
}: Props) {
  if (!open) return null;

  const top1 = entries[0];
  const top2 = entries[1];
  const top3 = entries[2];
  const rest = entries.slice(3, 50);
  const myRank = entries.findIndex((e) => e.isCurrentPlayer) + 1;
  const myEntry = myRank > 0 ? entries[myRank - 1] : null;

  const renderPodiumCard = (entry: LeaderboardEntry | undefined, rank: 1 | 2 | 3) => {
    if (!entry) return null;
    const tier = getRankTier(entry.bestLevel);
    const ledVariant =
      rank === 1
        ? 'rgb-led-border-gold'
        : rank === 2
          ? 'rgb-led-border-silver'
          : 'rgb-led-border-bronze';
    const orderClass = rank === 1 ? 'order-2 sm:-mt-3 scale-[1.04]' : rank === 2 ? 'order-1' : 'order-3';
    const bgClass =
      rank === 1
        ? 'from-[#2e1065] via-[#1e1b4b] to-[#451a03]'
        : rank === 2
          ? 'from-[#0f172a] via-[#1e293b] to-[#0c4a6e]'
          : 'from-[#1c1917] via-[#292524] to-[#431407]';
    const rankLabel = rank === 1 ? 'TOP 1' : rank === 2 ? 'TOP 2' : 'TOP 3';

    return (
      <div
        key={`${rank}-${entry.id}`}
        data-testid={`podium-top-${rank}`}
        className={`${orderClass} rgb-led-border ${ledVariant} w-full`}
      >
        <div
          className={`relative flex flex-col items-center rounded-[16.5px] bg-gradient-to-b ${bgClass} px-2.5 pb-3 pt-2 text-center text-white`}
        >
          {/* High Master ornate header crest */}
          <div
            className={`rank-header-shimmer mb-1 inline-flex items-center gap-1 rounded-full border border-white/40 bg-gradient-to-r ${tier.badgeColor} px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#162231] shadow`}
          >
            <Crown className="h-3 w-3" />
            <span>{rankLabel}</span>
          </div>

          <TrophyCupCanvas rank={rank} size={rank === 1 ? 82 : 68} />

          <div className="mt-0.5 flex items-center justify-center gap-1.5">
            <CharacterAvatar id={entry.selectedChar} active={rank === 1} size={28} />
            <span className="max-w-[100px] truncate font-display text-base font-extrabold leading-tight text-white">
              {entry.nickname}
            </span>
          </div>

          <div className="mt-1 rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold" style={{ color: tier.textColor }}>
            {tier.label}
          </div>

          <div className="mt-1.5 flex w-full items-center justify-center gap-2 text-[11px] font-extrabold tabular-nums">
            <span className="text-[#4ADE80]">Màn {entry.bestLevel}</span>
            <span className="text-white/40">•</span>
            <span className="flex items-center gap-0.5 text-[#FF6B81]">
              <Skull className="h-3 w-3" />
              {entry.totalDeaths}
            </span>
          </div>
          {entry.isCurrentPlayer && (
            <div className="mt-1 rounded bg-[#FFE169] px-1.5 py-0.5 text-[9px] font-black text-[#162231]">
              BẠN
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/70 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bảng xếp hạng Top Cao Thủ"
        data-testid="leaderboard-modal"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-[min(96vw,780px)] flex-col gap-3 rounded-[28px] border-[3.5px] border-[#FACC15] bg-gradient-to-b from-[#111827] via-[#0f172a] to-[#020617] p-4 text-white shadow-[0_0_40px_rgba(250,204,21,0.28),0_12px_0_#020617] sm:p-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="rank-header-shimmer flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#FEF08A] bg-gradient-to-br from-[#FDE047] via-[#F97316] to-[#EC4899] text-[#162231] shadow-lg">
              <Trophy className="h-7 w-7 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-wide text-[#FDE047] sm:text-3xl">
                TOP CAO THỦ
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#94A3B8]">
                <span>Xếp theo: Màn cao nhất → Chết ít nhất</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  {mode === 'online' ? (
                    <>
                      <Cloud className="h-3 w-3 text-[#4ADE80]" />
                      <span>Trực tuyến</span>
                    </>
                  ) : (
                    <>
                      <CloudOff className="h-3 w-3 text-[#FACC15]" />
                      <span>Chế độ dự phòng</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng xếp hạng"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Top 1 - 2 - 3 Podium with 2.5D sparkling Cups & 7-color RGB LED running border */}
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3 sm:items-end">
          {renderPodiumCard(top2, 2)}
          {renderPodiumCard(top1, 1)}
          {renderPodiumCard(top3, 3)}
        </div>

        {/* Scrollable Ranks #4..#50 */}
        <div className="flex max-h-[34vh] flex-col gap-1.5 overflow-y-auto pr-1">
          {rest.map((entry, idx) => {
            const rank = idx + 4;
            const tier = getRankTier(entry.bestLevel);
            return (
              <div
                key={entry.id}
                data-testid={entry.isCurrentPlayer ? 'leaderboard-my-row' : undefined}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition-colors ${
                  entry.isCurrentPlayer
                    ? 'border-[#FACC15] bg-[#FACC15]/20 text-white'
                    : 'border-white/10 bg-white/5 text-white/90'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="w-7 shrink-0 text-center font-display text-base font-extrabold tabular-nums text-[#94A3B8]">
                    #{rank}
                  </span>
                  <CharacterAvatar id={entry.selectedChar} active={false} size={32} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-base font-extrabold leading-none">
                        {entry.nickname}
                      </span>
                      {entry.isCurrentPlayer && (
                        <span className="rounded bg-[#FFE169] px-1.5 py-0.5 text-[9px] font-black text-[#162231]">
                          BẠN
                        </span>
                      )}
                    </div>
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wide"
                      style={{ color: tier.textColor }}
                    >
                      {tier.label}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 font-display text-sm font-extrabold tabular-nums">
                  <span className="rounded-lg bg-[#22c55e]/20 px-2 py-0.5 text-[#4ADE80]">
                    Màn {entry.bestLevel}
                  </span>
                  <span className="flex w-16 items-center justify-end gap-1 text-[#FF6B81]">
                    <Skull className="h-3.5 w-3.5" />
                    {entry.totalDeaths}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer: Player Summary + Real Online Google Auth Sync */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-xs">
          <div className="font-bold text-[#CBD5E1]">
            {myEntry ? (
              <span>
                Hạng của bạn:{' '}
                <strong className="font-display text-base text-[#FDE047]">#{myRank}</strong> · Màn{' '}
                <strong className="text-[#4ADE80]">{myEntry.bestLevel}</strong> ·{' '}
                <strong className="text-[#FF6B81]">{myEntry.totalDeaths}</strong> lần chết
              </span>
            ) : (
              <span>Vượt màn để ghi tên lên bảng vàng!</span>
            )}
          </div>

          {authUserEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Đã kết nối · Đăng xuất</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#162231] bg-[#4ADE80] px-3 py-1.5 text-[11px] font-extrabold text-[#162231] shadow-[0_3px_0_#162231] hover:bg-[#22c55e]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{authBusy ? 'Đang kết nối...' : 'Đăng nhập Google lên Top Online'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
