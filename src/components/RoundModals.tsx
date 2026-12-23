import { ArrowRight, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import React from 'react';
import { GameState, HudSnapshot } from '../game/types';

interface RoundModalsProps {
  gameState: GameState;
  hud: HudSnapshot;
  onResume: () => void;
  onNextStage: () => void;
  onPlayAgain: () => void;
  onExitToMenu: () => void;
}

export const RoundModals: React.FC<RoundModalsProps> = ({
  gameState,
  hud,
  onResume,
  onNextStage,
  onPlayAgain,
  onExitToMenu,
}) => {
  if (gameState !== 'PAUSED' && gameState !== 'ROUND_SUMMARY' && gameState !== 'GAME_OVER') {
    return null;
  }

  const totalScore = hud.p1.score + hud.p2.score;
  const isNewRecord = totalScore > 0 && totalScore >= hud.highScore;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#090D12]/80 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#161D26] p-6 sm:p-7 shadow-2xl space-y-6">
        {gameState === 'PAUSED' && (
          <>
            <div className="space-y-1.5 text-center">
              <h3 className="font-display text-2xl font-bold text-white">
                战斗已暂停
              </h3>
              <p className="text-xs text-slate-400">
                {hud.stageName} · 敌方剩余 {hud.remainingQueue + hud.activeEnemies} 台
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                继续游戏
              </button>
              <button
                type="button"
                onClick={onPlayAgain}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-white/10 bg-[#1E2733] hover:bg-[#273342] text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                重新开始本局
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-white/10 hover:bg-white/5 text-slate-400 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                返回主菜单
              </button>
            </div>
          </>
        )}

        {(gameState === 'ROUND_SUMMARY' || gameState === 'GAME_OVER') && (
          <>
            <div className="space-y-1.5 text-center">
              <h3
                className={`font-display text-3xl font-bold ${
                  gameState === 'ROUND_SUMMARY' ? 'text-amber-400' : 'text-red-400'
                }`}
              >
                {gameState === 'ROUND_SUMMARY' ? '关卡胜利' : '防线失守'}
              </h3>
              <p className="text-xs text-slate-400">
                {gameState === 'ROUND_SUMMARY'
                  ? `已肃清 ${hud.stageName} 全部敌军部队`
                  : hud.victoryReason === 'BASE_DESTROYED'
                  ? '南方老鹰指挥部被敌方火力摧毁'
                  : '我方备用坦克已全部消耗殆尽'}
              </p>
            </div>

            {/* Enemy Kill Breakdown */}
            <div className="rounded-lg bg-[#0F141B] border border-white/8 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span>轻型侦察车 (100分)</span>
                <span className="font-mono-num font-semibold text-white">
                  {hud.roundKills.SCOUT} 台 · {(hud.roundKills.SCOUT * 100).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>突击步战车 (200分)</span>
                <span className="font-mono-num font-semibold text-white">
                  {hud.roundKills.ASSAULT} 台 · {(hud.roundKills.ASSAULT * 200).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>重装火力车 (300分)</span>
                <span className="font-mono-num font-semibold text-white">
                  {hud.roundKills.HEAVY} 台 · {(hud.roundKills.HEAVY * 300).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>泰坦重型坦克 (400分)</span>
                <span className="font-mono-num font-semibold text-white">
                  {hud.roundKills.TITAN} 台 · {(hud.roundKills.TITAN * 400).toLocaleString()}
                </span>
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
                <span className="text-slate-200 font-semibold">累计战绩总分</span>
                <div className="flex items-center gap-2">
                  {isNewRecord && (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                      <Trophy className="w-3.5 h-3.5" />
                      新纪录
                    </span>
                  )}
                  <span className="font-mono-num text-base font-bold text-amber-400">
                    {totalScore.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {gameState === 'ROUND_SUMMARY' ? (
                <button
                  type="button"
                  onClick={onNextStage}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  进入下一关
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  再玩一局
                </button>
              )}
              <button
                type="button"
                onClick={onExitToMenu}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/10 bg-[#1E2733] hover:bg-[#273342] text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                主菜单
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
