import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { RoundModals } from './components/RoundModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { TankBattleEngine } from './game/engine';
import { renderGameCanvas } from './game/renderer';
import { sound } from './game/sound';
import { CANVAS_SIZE } from './game/stages';
import {
  Difficulty,
  Direction,
  GameMode,
  GameState,
  HudSnapshot,
  InputState,
} from './game/types';

function createEmptyInput(): InputState {
  return {
    p1Up: false,
    p1Down: false,
    p1Left: false,
    p1Right: false,
    p1Fire: false,
    p2Up: false,
    p2Down: false,
    p2Left: false,
    p2Right: false,
    p2Fire: false,
  };
}

export default function App() {
  const engineRef = useRef<TankBattleEngine>(new TankBattleEngine());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<InputState>(createEmptyInput());

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('1P');
  const [startStage, setStartStage] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('STANDARD');
  const [muted, setMuted] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    engineRef.current.getHudSnapshot()
  );

  const syncHud = useCallback(() => {
    setHud(engineRef.current.getHudSnapshot());
  }, []);

  const handleStartGame = useCallback(
    (chosenMode: GameMode, chosenStage: number, chosenDiff: Difficulty) => {
      setMode(chosenMode);
      setStartStage(chosenStage);
      setDifficulty(chosenDiff);
      inputRef.current = createEmptyInput();
      engineRef.current.startNewCampaign(chosenMode, chosenStage, chosenDiff);
      syncHud();
      setGameState('PLAYING');
    },
    [syncHud]
  );

  const handleNextStage = useCallback(() => {
    inputRef.current = createEmptyInput();
    const nextIdx = engineRef.current.stageIndex + 1;
    engineRef.current.loadStage(nextIdx);
    syncHud();
    setGameState('PLAYING');
  }, [syncHud]);

  const handlePlayAgain = useCallback(() => {
    inputRef.current = createEmptyInput();
    engineRef.current.startNewCampaign(mode, startStage, difficulty);
    syncHud();
    setGameState('PLAYING');
  }, [difficulty, mode, startStage, syncHud]);

  const handleRestartStage = useCallback(() => {
    inputRef.current = createEmptyInput();
    engineRef.current.startNewCampaign(mode, startStage, difficulty);
    syncHud();
    setGameState('PLAYING');
  }, [difficulty, mode, startStage, syncHud]);

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const handleExitToMenu = useCallback(() => {
    inputRef.current = createEmptyInput();
    syncHud();
    setGameState('TITLE_MENU');
  }, [syncHud]);

  // Keyboard Listeners
  useEffect(() => {
    const updateKey = (code: string, key: string, pressed: boolean) => {
      const inp = inputRef.current;
      const lower = key.toLowerCase();

      // In 1P mode, both WASD and Arrow keys control Player 1 for maximum comfort
      const is1P = engineRef.current.mode === '1P';

      if (lower === 'w' || (is1P && code === 'ArrowUp')) inp.p1Up = pressed;
      if (lower === 's' || (is1P && code === 'ArrowDown')) inp.p1Down = pressed;
      if (lower === 'a' || (is1P && code === 'ArrowLeft')) inp.p1Left = pressed;
      if (lower === 'd' || (is1P && code === 'ArrowRight')) inp.p1Right = pressed;
      if (code === 'Space' || lower === 'j') inp.p1Fire = pressed;

      if (!is1P) {
        if (code === 'ArrowUp') inp.p2Up = pressed;
        if (code === 'ArrowDown') inp.p2Down = pressed;
        if (code === 'ArrowLeft') inp.p2Left = pressed;
        if (code === 'ArrowRight') inp.p2Right = pressed;
        if (code === 'Enter' || code === 'Numpad0' || lower === 'k') {
          inp.p2Fire = pressed;
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        gameState === 'PLAYING' &&
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
      ) {
        e.preventDefault();
      }

      if ((e.key.toLowerCase() === 'p' || e.code === 'Escape') && !e.repeat) {
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          handleTogglePause();
          return;
        }
      }

      updateKey(e.code, e.key, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      updateKey(e.code, e.key, false);
    };

    const onBlur = () => {
      inputRef.current = createEmptyInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [gameState, handleTogglePause]);

  // Game Animation Loop
  useEffect(() => {
    if (gameState === 'TITLE_MENU') return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const engine = engineRef.current;

      if (gameState === 'PLAYING') {
        engine.update(dt, inputRef.current);

        if (engine.roundOutcome === 'CLEARED') {
          syncHud();
          setGameState('ROUND_SUMMARY');
          return;
        }
        if (engine.roundOutcome === 'GAME_OVER') {
          syncHud();
          setGameState('GAME_OVER');
          return;
        }

        hudTimer += dt;
        if (hudTimer >= 0.08) {
          hudTimer = 0;
          syncHud();
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetPx = CANVAS_SIZE * dpr;
        if (canvas.width !== targetPx || canvas.height !== targetPx) {
          canvas.width = targetPx;
          canvas.height = targetPx;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderGameCanvas(ctx, engine);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, syncHud]);

  const handleTouchMove = useCallback((dir: Direction, pressed: boolean) => {
    const inp = inputRef.current;
    if (dir === 'UP') inp.p1Up = pressed;
    if (dir === 'DOWN') inp.p1Down = pressed;
    if (dir === 'LEFT') inp.p1Left = pressed;
    if (dir === 'RIGHT') inp.p1Right = pressed;
  }, []);

  const handleTouchFire = useCallback((pressed: boolean) => {
    inputRef.current.p1Fire = pressed;
  }, []);

  if (gameState === 'TITLE_MENU') {
    return (
      <TitleScreen
        highScore={hud.highScore}
        initialMode={mode}
        initialStage={startStage}
        initialDifficulty={difficulty}
        onStartGame={handleStartGame}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0F141B] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-[980px] flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5">
        {/* Main Battlefield Arena */}
        <div className="relative w-full max-w-[624px] aspect-square rounded-xl overflow-hidden border border-white/15 bg-[#0D1218] shadow-2xl">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            aria-label="坦克大战游戏战场画布"
          />
          <RoundModals
            gameState={gameState}
            hud={hud}
            onResume={handleTogglePause}
            onNextStage={handleNextStage}
            onPlayAgain={handlePlayAgain}
            onExitToMenu={handleExitToMenu}
          />
        </div>

        {/* Tactical HUD Sidebar */}
        <GameHUD
          hud={hud}
          paused={gameState === 'PAUSED'}
          muted={muted}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onRestartStage={handleRestartStage}
          onExitToMenu={handleExitToMenu}
        />
      </div>

      {/* Mobile / Touch Virtual Controls */}
      <TouchControls
        onMoveChange={handleTouchMove}
        onFireChange={handleTouchFire}
      />
    </div>
  );
}
