import { useEffect, useMemo, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LedMarqueeBanner } from './components/LedMarqueeBanner';
import { NicknameModal } from './components/NicknameModal';
import { ProgressGridModal } from './components/ProgressGridModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { SplashLoadingScreen } from './components/SplashLoadingScreen';
import { TitleOverlay } from './components/TitleOverlay';
import {
  subscribeAuthState,
  testConnection,
  type SimpleAuthUser,
} from './firebase';
import { TrollPlatformerEngine } from './game/engine';
import { isGiantLevel } from './game/giantComedy';
import {
  LeaderboardService,
  mergeLeaderboardEntries,
  readCachedLeaderboard,
  type LeaderboardEntry,
} from './game/leaderboardService';
import type { GameHudSnapshot } from './game/types';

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
  const [shuffleToast, setShuffleToast] = useState(false);

  // Cloud Leaderboard & Auth states (instant localStorage cache + 5s timeout + live status/errors)
  const [cloudEntries, setCloudEntries] = useState<LeaderboardEntry[]>(() => readCachedLeaderboard());
  const [cloudConnected, setCloudConnected] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<SimpleAuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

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
    nicknameModalOpen || progressOpen || resetOpen || leaderboardOpen || hintOpen;

  // Hydrate auth, Safari mobile redirect result & leaderboard safely on mount (5s timeout, never blocks UI)
  useEffect(() => {
    let unsubBoard = () => {};
    let unsubAuth = () => {};
    let cancelled = false;
    const kickOffTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        void testConnection().catch(() => {});
        void LeaderboardService.consumeRedirectResult()
          .then((res) => {
            if (cancelled) return;
            if (res.user) {
              setAuthUser(res.user);
              setAuthError(null);
            } else if (res.error) {
              setAuthError(res.error);
              setLeaderboardOpen(true);
            }
          })
          .catch(() => {});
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
      } catch (err) {
        console.warn('Cloud leaderboard init fallback:', err);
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

  // Push latest profile/score to Firestore whenever signed-in account changes or player name is ready
  useEffect(() => {
    if (!hud.playerName) return;
    void syncScoreToCloud({
      nickname: hud.playerName,
      bestLevel: hud.bestClearedLevel,
      totalDeaths: hud.bestDeathsForRecord,
      selectedChar: hud.selectedChar,
    });
  }, [authUser?.uid]);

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

  // Freeze canvas physics & keyboard input whenever any modal dialog is open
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
            void syncScoreToCloud({
              nickname: latestSave.playerName,
              bestLevel: latestSave.bestClearedLevel,
              totalDeaths: latestSave.bestDeathsForRecord,
              selectedChar: latestSave.selectedChar,
            });
          }
        }
      );
      engineRef.current = engine;
    } catch (err) {
      console.warn('Game engine mount fallback:', err);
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

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const result = await LeaderboardService.signInGoogle();
      if (result.redirected) {
        setIsRedirecting(true);
        return;
      }
      if (result.error) {
        setAuthError(result.error);
        return;
      }
      if (result.user) {
        setAuthUser(result.user);
        if (hud.playerName) {
          await syncScoreToCloud({
            nickname: hud.playerName,
            bestLevel: hud.bestClearedLevel,
            totalDeaths: hud.bestDeathsForRecord,
            selectedChar: hud.selectedChar,
          });
        }
      }
    } catch {
      setAuthError('Không thể bắt đầu đăng nhập Google. Vui lòng thử lại.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await LeaderboardService.signOutUser();
      setAuthUser(null);
    } catch {
      setAuthError('Đăng xuất thất bại. Vui lòng thử lại.');
    } finally {
      setAuthBusy(false);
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

      {hud.phase === 'title' ? (
        <TitleOverlay
          hud={hud}
          onStart={(lvl) => engineRef.current?.startGame(lvl)}
          onSelectChar={(id) => engineRef.current?.selectCharacter(id)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenRename={() => setRenameOpen(true)}
          onOpenProgress={() => setProgressOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenReset={() => setResetOpen(true)}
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
        authError={authError}
        isRedirecting={isRedirecting}
        authUserEmail={authUser?.email ?? null}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onClose={() => setLeaderboardOpen(false)}
      />

      <LedMarqueeBanner active={splashDone} />

      {!splashDone && (
        <SplashLoadingScreen onComplete={() => setSplashDone(true)} />
      )}
    </main>
  );
}
