import { useEffect, useMemo, useRef, useState } from 'react';
import { DailyModal } from './components/DailyModal';
import { GachaModal } from './components/GachaModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LedMarqueeBanner } from './components/LedMarqueeBanner';
import { NicknameModal } from './components/NicknameModal';
import { Pet3DOverlayCanvas } from './components/Pet3DOverlayCanvas';
import { ProgressGridModal } from './components/ProgressGridModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { ShopModal } from './components/ShopModal';
import { SplashLoadingScreen } from './components/SplashLoadingScreen';
import { TitleOverlay } from './components/TitleOverlay';
import {
  subscribeAuthState,
  testConnection,
  type SimpleAuthUser,
} from './firebase';
import { startAntiTamperGuard } from './game/antiCheat';
import { TrollPlatformerEngine } from './game/engine';
import { isGiantLevel } from './game/giantComedy';
import {
  LeaderboardService,
  mergeLeaderboardEntries,
  readCachedLeaderboard,
  type LeaderboardEntry,
} from './game/leaderboardService';
import {
  resolvePlayerTitle,
  sumTotalStars,
  type PlayerTitleId,
} from './game/shopCatalog';
import type { GameHudSnapshot, Pet3DSyncState } from './game/types';

const INITIAL_HUD: GameHudSnapshot = {
  phase: 'title',
  levelId: 1,
  actualLevelId: 1,
  difficulty: 'easy',
  totalLevels: 200,
  deaths: 0,
  stageDeaths: 0,
  playerName: '',
  unlockedLevel: 1,
  currentLevel: 1,
  bestClearedLevel: 0,
  bestDeathsForRecord: 0,
  shuffleCount: 0,
  clearedLevels: [],
  selectedChar: 'blob',
  muted: false,
  autoRun: true,
  elapsedSec: 0,
  tauntText: '',
  deathCause: '',
  fakeSkipVisible: false,
  lagFrozen: false,
  showBackHint: false,
  fallingHudDetached: false,
  fireworkDodgeSec: 0,
  runawayJumpActive: false,
  runawayJumpTired: false,
  runawayJumpX: 50,
  runawayJumpY: 72,
  winCombo: 0,
  slowMoActive: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TrollPlatformerEngine | null>(null);
  const pet3DSyncRef = useRef<Pet3DSyncState>({
    active: false,
    petId: null,
    screenX: 0,
    screenY: 0,
    pixelSize: 0,
    facing: 1,
    vx: 0,
    vy: 0,
    onGround: true,
    airTime: 0,
    scaleX: 1,
    scaleY: 1,
    gravityDir: 1,
    dead: false,
    time: 0,
    walkDist: 0,
    flushSwirl: 0,
  });
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [booted, setBooted] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  // Modal states
  const [hintOpen, setHintOpen] = useState(false);
  const [lockedTauntOpen, setLockedTauntOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [gachaOpen, setGachaOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [shuffleToast, setShuffleToast] = useState(false);
  const [securityLocked, setSecurityLocked] = useState(false);
  const [antiCheatToast, setAntiCheatToast] = useState<string | null>(null);

  // Cloud Leaderboard & Silent Anonymous Auth states (instant localStorage cache + 5s timeout)
  const [cloudEntries, setCloudEntries] = useState<LeaderboardEntry[]>(() => readCachedLeaderboard());
  const [cloudConnected, setCloudConnected] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<SimpleAuthUser | null>(null);

  const isAutostartUrl = useMemo(() => {
    try {
      if (typeof window === 'undefined') return false;
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  }, []);

  const needsFirstNickname = splashDone && booted && !hud.playerName && !isAutostartUrl;
  const nicknameModalOpen = needsFirstNickname || renameOpen;
  const anyBlockingModal =
    securityLocked ||
    nicknameModalOpen ||
    progressOpen ||
    resetOpen ||
    leaderboardOpen ||
    hintOpen ||
    shopOpen ||
    gachaOpen ||
    dailyOpen;

  // Hydrate silent anonymous auth & leaderboard safely on mount (5s timeout, never blocks UI)
  useEffect(() => {
    let unsubBoard = () => {};
    let unsubAuth = () => {};
    let cancelled = false;
    const kickOffTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        void testConnection().catch(() => {});
        unsubBoard = LeaderboardService.subscribe((rows, connected, errMsg) => {
          if (cancelled) return;
          setCloudEntries(rows);
          setCloudConnected(connected);
          setCloudError(errMsg ?? null);
        });
        unsubAuth = subscribeAuthState((user) => {
          if (cancelled) return;
          setAuthUser(user);
        });
      } catch {
        // Silent safe fallback to local leaderboard cache
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(kickOffTimer);
      try {
        unsubBoard();
      } catch {
        // ignore
      }
      try {
        unsubAuth();
      } catch {
        // ignore
      }
    };
  }, []);

  // Refresh leaderboard scores safely whenever user opens the modal
  useEffect(() => {
    if (!leaderboardOpen) return;
    let cancelled = false;
    const unsub = LeaderboardService.subscribe((rows, connected, errMsg) => {
      if (cancelled) return;
      setCloudEntries(rows);
      setCloudConnected(connected);
      setCloudError(errMsg ?? null);
    });
    return () => {
      cancelled = true;
      try {
        unsub();
      } catch {
        // ignore
      }
    };
  }, [leaderboardOpen]);

  // Helper to push player profile/score immediately & reflect live Online/error status
  const syncScoreToCloud = async (payload: {
    nickname: string;
    bestLevel: number;
    totalDeaths: number;
    selectedChar: GameHudSnapshot['selectedChar'];
    totalStars?: number;
    totalCoins?: number;
    titleId?: PlayerTitleId;
  }) => {
    if (!payload.nickname) return;
    try {
      const result = await LeaderboardService.pushScore(payload);
      if (result.ok) {
        setCloudConnected(true);
        setCloudError(null);
      } else if (result.error) {
        setCloudConnected(false);
        setCloudError(result.error);
      }
    } catch {
      // ignore offline sync error
    }
  };

  // Automatically sign in anonymously & sync player record once player enters lobby with a nickname
  useEffect(() => {
    if (!booted || !hud.playerName) return;
    let cancelled = false;
    void LeaderboardService.ensureAnonymousSession().then((user) => {
      if (cancelled) return;
      if (user) setAuthUser(user);
    });
    const myStars = sumTotalStars(hud.stageStars);
    const myCoins = hud.coins ?? 0;
    const myTitle = resolvePlayerTitle({
      bestLevel: hud.bestClearedLevel,
      totalDeaths: hud.bestDeathsForRecord,
      totalStars: myStars,
      totalCoins: myCoins,
    });
    void syncScoreToCloud({
      nickname: hud.playerName,
      bestLevel: hud.bestClearedLevel,
      totalDeaths: hud.bestDeathsForRecord,
      selectedChar: hud.selectedChar,
      totalStars: myStars,
      totalCoins: myCoins,
      titleId: myTitle,
    });
    return () => {
      cancelled = true;
    };
  }, [booted, Boolean(hud.playerName)]);

  // Keep hint modal & locked taunt closed when changing stages or leaving gameplay
  useEffect(() => {
    setHintOpen(false);
    setLockedTauntOpen(false);
  }, [hud.levelId]);

  useEffect(() => {
    if (hud.phase === 'title' || hud.phase === 'stageclear' || hud.phase === 'victory') {
      setHintOpen(false);
      setLockedTauntOpen(false);
    }
  }, [hud.phase]);

  useEffect(() => {
    if (!lockedTauntOpen) return;
    const t = window.setTimeout(() => setLockedTauntOpen(false), 2400);
    return () => window.clearTimeout(t);
  }, [lockedTauntOpen]);

  useEffect(() => {
    if (!shuffleToast) return;
    const t = window.setTimeout(() => setShuffleToast(false), 2600);
    return () => window.clearTimeout(t);
  }, [shuffleToast]);

  useEffect(() => {
    if (!antiCheatToast) return;
    const t = window.setTimeout(() => setAntiCheatToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [antiCheatToast]);

  // Desktop-only right-click / F12 / DevTools shield (auto-unlocks when DevTools closes)
  useEffect(() => {
    return startAntiTamperGuard((locked) => {
      setSecurityLocked(locked);
      engineRef.current?.setSecurityLocked(locked);
    });
  }, []);

  // Freeze canvas physics & keyboard input whenever any modal dialog or security lock is active
  useEffect(() => {
    engineRef.current?.setInputBlocked(anyBlockingModal);
  }, [anyBlockingModal]);

  // Mount game engine immediately — never wait for Firebase!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine: TrollPlatformerEngine | null = null;
    try {
      engine = new TrollPlatformerEngine(
        canvas,
        (snap) => {
          setHud(snap);
          setBooted(true);
        },
        (latestSave) => {
          // Ghi trực tiếp lên Firestore NGAY khi nhập biệt danh xong (kể cả màn 0) và mỗi khi qua màn
          if (latestSave.playerName) {
            const totalStars = sumTotalStars(latestSave.stageStars);
            const totalCoins = latestSave.coins ?? 0;
            const titleId = resolvePlayerTitle({
              bestLevel: latestSave.bestClearedLevel,
              totalDeaths: latestSave.bestDeathsForRecord,
              totalStars,
              totalCoins,
            });
            void syncScoreToCloud({
              nickname: latestSave.playerName,
              bestLevel: latestSave.bestClearedLevel,
              totalDeaths: latestSave.bestDeathsForRecord,
              selectedChar: latestSave.selectedChar,
              totalStars,
              totalCoins,
              titleId,
            });
          }
        },
        (alertMessage) => {
          setAntiCheatToast(alertMessage);
        },
        (petState) => {
          pet3DSyncRef.current = petState;
        }
      );
      engineRef.current = engine;
    } catch {
      setBooted(true);
    }
    return () => {
      try {
        engine?.destroy();
      } catch {
        // ignore cleanup error
      }
      engineRef.current = null;
    };
  }, []);

  const myTotalStars = useMemo(() => sumTotalStars(hud.stageStars), [hud.stageStars]);
  const myTotalCoins = hud.coins ?? 0;
  const myTitleId = useMemo(
    () =>
      resolvePlayerTitle({
        bestLevel: hud.bestClearedLevel,
        totalDeaths: hud.bestDeathsForRecord,
        totalStars: myTotalStars,
        totalCoins: myTotalCoins,
      }),
    [hud.bestClearedLevel, hud.bestDeathsForRecord, myTotalStars, myTotalCoins]
  );

  const leaderboardData = useMemo(
    () =>
      mergeLeaderboardEntries(
        cloudEntries,
        hud.playerName
          ? {
              uid: authUser?.uid ?? null,
              nickname: hud.playerName,
              bestLevel: hud.bestClearedLevel,
              totalDeaths: hud.bestDeathsForRecord,
              selectedChar: hud.selectedChar,
              totalStars: myTotalStars,
              totalCoins: myTotalCoins,
              titleId: myTitleId,
            }
          : null,
        undefined,
        cloudConnected
      ),
    [
      cloudEntries,
      cloudConnected,
      authUser?.uid,
      hud.playerName,
      hud.bestClearedLevel,
      hud.bestDeathsForRecord,
      hud.selectedChar,
      myTotalStars,
      myTotalCoins,
      myTitleId,
    ]
  );

  const handleCanvasPointerDown = () => {
    if (anyBlockingModal) return;
    const eng = engineRef.current;
    if (!eng) return;
    if (hud.phase === 'playing') {
      eng.triggerJumpInput();
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#172334]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        onPointerDown={handleCanvasPointerDown}
        className="block h-full w-full cursor-pointer"
        aria-label="Sân chơi TRAP ZONE"
      />
      <Pet3DOverlayCanvas
        syncRef={pet3DSyncRef}
        onWebGLStatusChange={(ready) => engineRef.current?.setPet3DOverlayActive(ready)}
      />

      {hud.phase === 'title' ? (
        <TitleOverlay
          hud={hud}
          locked={needsFirstNickname}
          onStart={(lvl) => engineRef.current?.startGame(lvl)}
          onSelectChar={(id) => engineRef.current?.selectCharacter(id)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenRename={() => setRenameOpen(true)}
          onOpenProgress={() => setProgressOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenReset={() => setResetOpen(true)}
          onOpenShop={() => setShopOpen(true)}
          onOpenGacha={() => setGachaOpen(true)}
          onOpenDaily={() => setDailyOpen(true)}
        />
      ) : (
        <GameHud
          hud={hud}
          onJump={() => engineRef.current?.triggerJumpInput()}
          onDodgeJumpBtn={() => engineRef.current?.dodgeRunawayJumpButton()}
          onLeftHold={(held) => engineRef.current?.setTouchLeft(held)}
          onRightHold={(held) => engineRef.current?.setTouchRight(held)}
          onTurnAround={() => engineRef.current?.triggerTurnAroundBurst()}
          onRestart={() => engineRef.current?.restartLevel()}
          onNext={() => engineRef.current?.nextLevel()}
          onPause={() => engineRef.current?.pauseGame()}
          onResume={() => engineRef.current?.resumeGame()}
          onGoTitle={() => engineRef.current?.goTitle()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onFakeSkipClick={() => engineRef.current?.triggerFakeSkipTrap()}
          onToggleAutoRun={() => engineRef.current?.toggleAutoRun()}
          onUiTrollAction={(action, value) => engineRef.current?.handleUiTrollAction(action, value)}
          hintOpen={hintOpen}
          lockedTauntOpen={lockedTauntOpen}
          onToggleHint={() => {
            if (hud.difficulty === 'extreme' || isGiantLevel(hud.actualLevelId ?? hud.levelId)) {
              setHintOpen((prev) => !prev);
            } else {
              setLockedTauntOpen(true);
            }
          }}
          onCloseHint={() => setHintOpen(false)}
          onCloseLockedTaunt={() => setLockedTauntOpen(false)}
          onOpenProgress={() => setProgressOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenReset={() => setResetOpen(true)}
          onUsePowerUp={(id) => engineRef.current?.activatePowerUp(id)}
          onSkipStage={() => engineRef.current?.skipCurrentStage() ?? { ok: false, reason: 'Hệ thống đang tải...' }}
        />
      )}

      {/* Shuffle confirmation toast */}
      {shuffleToast && (
        <div
          role="status"
          data-testid="shuffle-toast"
          className="animate-taunt-pop pointer-events-none fixed left-1/2 top-24 z-[60] w-[min(90vw,360px)] rounded-2xl border-[3px] border-[#162231] bg-[#4ADE80] px-5 py-3 text-center font-display text-lg font-extrabold text-[#162231] shadow-[0_6px_0_#162231]"
        >
          Đã đảo ngẫu nhiên 200 màn chơi mới! Về Màn 1 chiến thôi!
        </div>
      )}

      {/* Anti-Cheat Bot self-healing notice */}
      {antiCheatToast && (
        <div
          role="alert"
          className="animate-taunt-pop pointer-events-none fixed left-1/2 top-16 z-[70] w-[min(92vw,420px)] rounded-2xl border-[3px] border-[#162231] bg-[#FEF08A] px-4 py-2.5 text-center text-xs font-extrabold text-[#162231] shadow-[0_5px_0_#162231] sm:text-sm"
        >
          🛡️ {antiCheatToast}
        </div>
      )}

      {/* Nickname Popup (mandatory on first launch, optional rename anytime) */}
      <NicknameModal
        open={nicknameModalOpen}
        initialName={hud.playerName}
        selectedChar={hud.selectedChar}
        allowCancel={Boolean(hud.playerName)}
        onSubmit={(name) => {
          engineRef.current?.setPlayerName(name);
          setRenameOpen(false);
        }}
        onClose={() => setRenameOpen(false)}
      />

      {/* 200-Stage Progress / Debug Grid Modal */}
      <ProgressGridModal
        open={progressOpen}
        unlockedLevel={hud.unlockedLevel}
        currentLevel={hud.currentLevel}
        shuffleCount={hud.shuffleCount}
        stageStars={hud.stageStars}
        onSelectStage={(stageNum) => {
          setProgressOpen(false);
          engineRef.current?.startGame(stageNum);
        }}
        onClose={() => setProgressOpen(false)}
      />

      {/* Reset & Fisher-Yates Map Shuffle Confirmation Modal */}
      <ResetConfirmModal
        open={resetOpen}
        onConfirm={() => {
          setResetOpen(false);
          engineRef.current?.resetAndShuffleMaps(hud.phase !== 'title');
          setShuffleToast(true);
        }}
        onClose={() => setResetOpen(false)}
      />

      {/* Top Cao Thủ Online Leaderboard Modal (2.5D Trophy Cups + 7-color RGB LED borders) */}
      <LeaderboardModal
        open={leaderboardOpen}
        entries={leaderboardData.entries}
        mode={leaderboardData.mode}
        syncError={cloudError}
        onOpenRename={() => {
          setLeaderboardOpen(false);
          setRenameOpen(true);
        }}
        onClose={() => setLeaderboardOpen(false)}
      />

      {/* Shop Modal (VIP Skins, 3D Pets, Power-Ups, Kill FX & Trails) */}
      <ShopModal
        open={shopOpen}
        hud={hud}
        onBuySkin={(id) => engineRef.current?.buySkin(id) ?? false}
        onBuyPet3D={(id) => engineRef.current?.buyPet3D(id) ?? false}
        onExchangeDiamonds={(packs) =>
          engineRef.current?.exchangeCoinsForDiamonds(packs) ?? {
            ok: false,
            reason: 'Hệ thống đang tải...',
          }
        }
        onSelectChar={(id) => engineRef.current?.selectCharacter(id)}
        onBuyPowerUp={(id) => engineRef.current?.buyPowerUp(id) ?? false}
        onBuyKillEffect={(id) => engineRef.current?.buyKillEffect(id) ?? false}
        onEquipKillEffect={(id) => engineRef.current?.equipKillEffect(id)}
        onBuyTrail={(id) => engineRef.current?.buyTrail(id) ?? false}
        onEquipTrail={(id) => engineRef.current?.equipTrail(id)}
        onClose={() => setShopOpen(false)}
      />

      {/* Gacha Lucky Wheel Modal (exclusive Mythic skins) */}
      <GachaModal
        open={gachaOpen}
        hud={hud}
        onSpin={(count) => engineRef.current?.spinGacha(count) ?? null}
        onClose={() => setGachaOpen(false)}
      />

      {/* 7-Day Daily Login & 13 Daily Quests Modal (15h auto-reset cycle) */}
      <DailyModal
        open={dailyOpen}
        hud={hud}
        onClaimDailyLogin={() => engineRef.current?.claimDailyLogin() ?? { ok: false }}
        onClaimQuest={(id) => engineRef.current?.claimDailyQuest(id) ?? false}
        onClaimChest={() => engineRef.current?.claimDailyQuestChest() ?? false}
        onCycleTick={() => engineRef.current?.refreshCycleIfExpired()}
        onClose={() => setDailyOpen(false)}
      />

      <LedMarqueeBanner active={splashDone} />

      {!splashDone && (
        <SplashLoadingScreen onComplete={() => setSplashDone(true)} />
      )}

      {/* Desktop Anti-Cheat DevTools Shield (auto-unlocks once DevTools is closed) */}
      {securityLocked && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0B0619] p-6 text-center"
        >
          <div className="flex max-w-md flex-col items-center gap-3 rounded-3xl border-[3px] border-[#FACC15] bg-[#160D2B] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.65)]">
            <div className="text-4xl">🛡️</div>
            <h2 className="font-display text-2xl font-extrabold leading-snug text-[#FFE169]">
              Hệ thống Anti-Cheat TRAP ZONE đã khóa phiên làm việc!
            </h2>
            <p className="text-sm font-semibold text-[#E2E8F0]">
              Phát hiện bảng kiểm tra trình duyệt (DevTools) đang mở. Vui lòng đóng DevTools để tự động tiếp tục trò chơi.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
