import {
  Home,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Snowflake,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React from 'react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  paused: boolean;
  muted: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onRestartStage: () => void;
  onExitToMenu: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  paused,
  muted,
  onTogglePause,
  onToggleMute,
  onRestartStage,
  onExitToMenu,
}) => {
  const totalRemaining = hud.remainingQueue + hud.activeEnemies;

  return (
    <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
      {/* Stage & Score Summary */}
      <div className="rounded-lg border border-white/10 bg-[#161D26] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white truncate">
            {hud.stageName}
          </h2>
          <span
            className={`text-xs font-medium whitespace-nowrap shrink-0 ${
              hud.baseAlive ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            基地: {hud.baseAlive ? '安全' : '已摧毁'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/8">
          <div>
            <div className="text-xs text-slate-400">当前总分</div>
            <div className="font-mono-num text-lg font-bold text-amber-400">
              {(hud.p1.score + hud.p2.score).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">最高纪录</div>
            <div className="font-mono-num text-lg font-bold text-slate-200">
              {hud.highScore.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Remaining Enemy Matrix */}
      <div className="rounded-lg border border-white/10 bg-[#161D26] p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-medium">敌方剩余兵力</span>
          <span className="font-mono-num text-slate-200 font-semibold">
            {totalRemaining} / {hud.totalEnemiesInStage}
          </span>
        </div>
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: hud.totalEnemiesInStage }).map((_, i) => {
            const isRemaining = i < hud.remainingQueue;
            const isOnField =
              !isRemaining && i < hud.remainingQueue + hud.activeEnemies;
            return (
              <div
                key={i}
                title={
                  isRemaining ? '待部署敌军' : isOnField ? '战场交战中' : '已击毁'
                }
                className={`h-3.5 rounded-[2px] border transition-colors ${
                  isRemaining
                    ? 'bg-slate-600 border-slate-400/50'
                    : isOnField
                    ? 'bg-amber-500/80 border-amber-300'
                    : 'bg-[#0F141B] border-white/5 opacity-35'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Player Status Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        {/* Player 1 */}
        <div className="rounded-lg border border-white/10 bg-[#161D26] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-400">
              1P · 琥珀先锋
            </span>
            <span className="font-mono-num text-xs text-slate-300">
              火力 Lv.{hud.p1.tier + 1}
              {hud.p1.tier >= 3 ? ' (穿甲)' : ''}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>剩余生命</span>
            <span className="font-mono-num font-bold text-white">
              {hud.p1.lives} 台
            </span>
          </div>
          {hud.p1.shieldTimer > 0 && (
            <div className="flex items-center justify-between text-xs text-emerald-400 pt-1 border-t border-white/8">
              <span className="inline-flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" />
                能量护盾
              </span>
              <span className="font-mono-num">
                {hud.p1.shieldTimer.toFixed(1)}s
              </span>
            </div>
          )}
        </div>

        {/* Player 2 (if 2P active) */}
        {hud.p2.active && (
          <div className="rounded-lg border border-white/10 bg-[#161D26] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-400">
                2P · 翡翠卫士
              </span>
              <span className="font-mono-num text-xs text-slate-300">
                火力 Lv.{hud.p2.tier + 1}
                {hud.p2.tier >= 3 ? ' (穿甲)' : ''}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>剩余生命</span>
              <span className="font-mono-num font-bold text-white">
                {hud.p2.lives} 台
              </span>
            </div>
            {hud.p2.shieldTimer > 0 && (
              <div className="flex items-center justify-between text-xs text-emerald-400 pt-1 border-t border-white/8">
                <span className="inline-flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" />
                  能量护盾
                </span>
                <span className="font-mono-num">
                  {hud.p2.shieldTimer.toFixed(1)}s
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Global Tactical Buff Timers */}
      {(hud.freezeTimer > 0 || hud.fortressTimer > 0) && (
        <div className="rounded-lg border border-white/10 bg-[#161D26] p-3 space-y-2 text-xs">
          {hud.freezeTimer > 0 && (
            <div className="flex items-center justify-between text-sky-400">
              <span className="inline-flex items-center gap-1.5">
                <Snowflake className="w-3.5 h-3.5" />
                敌军冻结中
              </span>
              <span className="font-mono-num">{hud.freezeTimer.toFixed(1)}s</span>
            </div>
          )}
          {hud.fortressTimer > 0 && (
            <div className="flex items-center justify-between text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-300" />
                基地钢铁加固
              </span>
              <span className="font-mono-num">
                {hud.fortressTimer.toFixed(1)}s
              </span>
            </div>
          )}
        </div>
      )}

      {/* Action Controls */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={onTogglePause}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-white/10 bg-[#161D26] hover:bg-[#1F2936] text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          {paused ? '继续' : '暂停'}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-white/10 bg-[#161D26] hover:bg-[#1F2936] text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-amber-400" />
          )}
          {muted ? '静音中' : '音效开'}
        </button>

        <button
          type="button"
          onClick={onRestartStage}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-white/10 bg-[#161D26] hover:bg-[#1F2936] text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          重新开始
        </button>

        <button
          type="button"
          onClick={onExitToMenu}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-white/10 bg-[#161D26] hover:bg-[#1F2936] text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          主菜单
        </button>
      </div>
    </aside>
  );
};
