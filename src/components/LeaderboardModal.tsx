import { Cloud, CloudOff, Skull, Trophy, X } from 'lucide-react';
import { getRankTier, type LeaderboardEntry, type LeaderboardMode } from '../game/leaderboardService';
import { PLAYER_TITLES, resolvePlayerTitle } from '../game/shopCatalog';
import { TrophyCupCanvas } from './TrophyCupCanvas';

interface Props {
  open: boolean;
  entries: LeaderboardEntry[];
  mode: LeaderboardMode;
  syncError?: string | null;
  onOpenRename: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  open,
  entries,
  mode,
  syncError = null,
  onOpenRename,
  onClose,
}: Props) {
  if (!open) return null;

  const top1 = entries[0];
  const top2 = entries[1];
  const top3 = entries[2];
  const rest = entries.slice(3, 100);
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
    const orderClass = rank === 1 ? 'order-2 -mt-1' : rank === 2 ? 'order-1' : 'order-3';
    const bgClass =
      rank === 1
        ? 'from-[#2e1065] via-[#1e1b4b] to-[#451a03]'
        : rank === 2
          ? 'from-[#0f172a] via-[#1e293b] to-[#0c4a6e]'
          : 'from-[#1c1917] via-[#292524] to-[#431407]';
    const rankLabel = rank === 1 ? '#1' : rank === 2 ? '#2' : '#3';

    return (
      <div
        key={`${rank}-${entry.id}`}
        data-testid={`podium-top-${rank}`}
        className={`${orderClass} rgb-led-border ${ledVariant} w-full min-w-0`}
        style={{ padding: '2.5px', borderRadius: '0.9rem' }}
      >
        <div
          className={`relative flex flex-col items-center rounded-[12px] bg-gradient-to-b ${bgClass} px-1.5 pb-1.5 pt-1 text-center text-white`}
        >
          <div className="flex w-full items-center justify-center gap-1">
            <span
              className={`rounded-full bg-gradient-to-r ${tier.badgeColor} px-1.5 py-[1px] text-[9px] font-black leading-tight text-[#162231]`}
            >
              {rankLabel}
            </span>
            {entry.isCurrentPlayer && (
              <span className="rounded bg-[#FFE169] px-1 py-[1px] text-[8px] font-black leading-tight text-[#162231]">
                BẠN
              </span>
            )}
          </div>

          <div className="-my-1">
            <TrophyCupCanvas rank={rank} size={rank === 1 ? 42 : 34} />
          </div>

          <span className="w-full truncate px-0.5 font-display text-[11px] font-extrabold leading-tight text-white sm:text-xs">
            {entry.nickname}
          </span>
          {(() => {
            const titleId =
              entry.titleId ??
              resolvePlayerTitle({
                bestLevel: entry.bestLevel,
                totalDeaths: entry.totalDeaths,
                totalStars: entry.totalStars ?? 0,
                totalCoins: entry.totalCoins ?? 0,
              });
            const titleDef = PLAYER_TITLES[titleId];
            return (
              <span
                className={`mt-0.5 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-[1px] text-[8px] font-extrabold leading-tight ${titleDef.className}`}
              >
                <span>{titleDef.emoji}</span>
                <span>{titleDef.label}</span>
              </span>
            );
          })()}

          <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1 text-[9px] font-extrabold tabular-nums sm:text-[10px]">
            <span className="text-[#4ADE80]">Màn {entry.bestLevel}</span>
            {typeof entry.totalStars === 'number' && (
              <span className="text-[#FEF08A]">⭐{entry.totalStars}</span>
            )}
            <span className="flex items-center gap-0.5 text-[#FF6B81]">
              <Skull className="h-2.5 w-2.5" />
              {entry.totalDeaths}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/75 p-2 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bảng xếp hạng TRAP ZONE Top 100 Cao Thủ"
        data-testid="leaderboard-modal"
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[92vh] w-[min(96vw,680px)] flex-col gap-2 rounded-3xl border-[3px] border-[#FACC15] bg-gradient-to-b from-[#111827] via-[#0f172a] to-[#020617] p-3 text-white shadow-[0_0_32px_rgba(250,204,21,0.25),0_10px_0_#020617] sm:p-4"
      >
        {/* Compact Header */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="rank-header-shimmer flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#FEF08A] bg-gradient-to-br from-[#FDE047] via-[#F97316] to-[#EC4899] text-[#162231]">
              <Trophy className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold leading-none tracking-wide text-[#FDE047] sm:text-2xl">
                TRAP ZONE · TOP 100
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[#94A3B8]">
                <span>Màn cao nhất → Chết ít nhất</span>
                <span
                  data-testid="leaderboard-connection-status"
                  className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] text-[9px] font-extrabold ${
                    mode === 'online' && !syncError
                      ? 'border-[#4ADE80]/50 bg-[#4ADE80]/15 text-[#86EFAC]'
                      : syncError
                        ? 'border-[#F87171]/60 bg-[#EF4444]/15 text-[#FCA5A5]'
                        : 'border-[#FACC15]/40 bg-[#FACC15]/10 text-[#FDE047]'
                  }`}
                >
                  {mode === 'online' && !syncError ? (
                    <>
                      <span aria-hidden="true">🟢</span>
                      <span>Đã kết nối Online</span>
                    </>
                  ) : syncError ? (
                    <>
                      <CloudOff className="h-2.5 w-2.5 text-[#F87171]" />
                      <span>Lỗi đồng bộ</span>
                    </>
                  ) : (
                    <>
                      <Cloud className="h-2.5 w-2.5 text-[#FACC15]" />
                      <span>Đang nối...</span>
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
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Firestore Sync Error Banner (if read/write fails) */}
        {syncError && (
          <div
            role="alert"
            data-testid="leaderboard-sync-error"
            className="shrink-0 rounded-xl border border-[#F87171]/60 bg-[#7F1D1D]/45 px-2.5 py-1.5 text-[11px] font-semibold text-[#FECACA]"
          >
            {syncError}
          </div>
        )}

        {/* Compact Top 1 - 2 - 3 Podium (always 3-col single row, small cups) */}
        <div className="grid shrink-0 grid-cols-3 items-end gap-1.5 pt-0.5 sm:gap-2.5">
          {renderPodiumCard(top2, 2)}
          {renderPodiumCard(top1, 1)}
          {renderPodiumCard(top3, 3)}
        </div>

        {/* Column Header for Compact Rows */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wide text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <span className="w-8 text-center">Hạng</span>
            <span>Tên người chơi</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-14 text-right">Màn</span>
            <span className="w-12 text-right">Chết</span>
          </div>
        </div>

        {/* Ultra-compact Horizontal Rows for #4 .. #100 */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className="flex flex-col divide-y divide-white/5">
            {rest.map((entry, idx) => {
              const rank = idx + 4;
              return (
                <div
                  key={entry.id}
                  data-testid={entry.isCurrentPlayer ? 'leaderboard-my-row' : undefined}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 text-xs ${
                    entry.isCurrentPlayer
                      ? 'rounded-lg border border-[#FACC15] bg-[#FACC15]/20 font-extrabold text-white'
                      : 'text-white/90 hover:bg-white/5'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <span className="w-7 shrink-0 text-center font-display text-xs font-extrabold tabular-nums text-[#94A3B8]">
                      #{rank}
                    </span>
                    <span className="truncate font-semibold text-white">
                      {entry.nickname}
                    </span>
                    {(() => {
                      const titleId =
                        entry.titleId ??
                        resolvePlayerTitle({
                          bestLevel: entry.bestLevel,
                          totalDeaths: entry.totalDeaths,
                          totalStars: entry.totalStars ?? 0,
                          totalCoins: entry.totalCoins ?? 0,
                        });
                      const titleDef = PLAYER_TITLES[titleId];
                      return (
                        <span
                          className={`hidden shrink-0 items-center gap-0.5 rounded-full border px-1.5 py-[1px] text-[9px] font-extrabold sm:inline-flex ${titleDef.className}`}
                        >
                          <span>{titleDef.emoji}</span>
                          <span>{titleDef.label}</span>
                        </span>
                      );
                    })()}
                    {entry.isCurrentPlayer && (
                      <span className="shrink-0 rounded bg-[#FFE169] px-1 py-[1px] text-[8px] font-black text-[#162231]">
                        BẠN
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2 font-display text-xs font-extrabold tabular-nums sm:gap-3">
                    {typeof entry.totalStars === 'number' && (
                      <span className="hidden text-[11px] text-[#FEF08A] sm:inline">
                        ⭐{entry.totalStars}
                      </span>
                    )}
                    <span className="w-14 text-right text-[#4ADE80]">
                      Màn {entry.bestLevel}
                    </span>
                    <span className="flex w-11 items-center justify-end gap-0.5 text-[#FF6B81]">
                      <Skull className="h-3 w-3 shrink-0" />
                      {entry.totalDeaths}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Footer: Player Rank Summary + Rename Button */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px]">
          <div className="font-bold text-[#CBD5E1]">
            {myEntry ? (
              <span>
                Hạng: <strong className="font-display text-sm text-[#FDE047]">#{myRank}</strong> · Màn{' '}
                <strong className="text-[#4ADE80]">{myEntry.bestLevel}</strong> ·{' '}
                <strong className="text-[#FF6B81]">{myEntry.totalDeaths}</strong> chết
              </span>
            ) : (
              <span>Nhập biệt danh để ghi tên vào Top 100!</span>
            )}
          </div>

          <button
            type="button"
            data-testid="leaderboard-rename-btn"
            onClick={onOpenRename}
            className="flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#162231] bg-[#FFE169] px-2.5 py-1 text-[10px] font-extrabold text-[#162231] shadow-[0_2px_0_#162231] transition-transform hover:-translate-y-[1px] hover:bg-[#fde047] active:translate-y-[1px]"
          >
            <span>✏️ Đổi tên</span>
          </button>
        </div>
      </div>
    </div>
  );
}
