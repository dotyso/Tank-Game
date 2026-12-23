import { Play, Shield, Trophy, Users, User } from 'lucide-react';
import React, { useState } from 'react';
import { STAGES } from '../game/stages';
import { Difficulty, GameMode } from '../game/types';

interface TitleScreenProps {
  highScore: number;
  initialMode: GameMode;
  initialStage: number;
  initialDifficulty: Difficulty;
  onStartGame: (mode: GameMode, startStage: number, difficulty: Difficulty) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  highScore,
  initialMode,
  initialStage,
  initialDifficulty,
  onStartGame,
}) => {
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [startStage, setStartStage] = useState<number>(initialStage);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#0F141B] text-slate-100 flex items-center justify-center p-4 md:p-8">
      <div className="relative w-full max-w-6xl rounded-xl overflow-hidden border border-white/10 bg-[#161D26] shadow-2xl">
        {/* Hero Backdrop Artwork with Measured Scrim */}
        <div className="relative min-h-[580px] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {!imgError ? (
            <img
              src="/src/assets/images/tank_battle_hero_1797988769629.jpg"
              alt="钢铁防线 2D 坦克大战战场俯视插画"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#1C2530] via-[#11171F] to-[#1A1412]"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0F141B] via-[#0F141B]/90 to-[#0F141B]/75"
          />

          {/* Left Column: Title, Configuration & Primary Start CTA */}
          <div className="relative z-10 lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span>经典2D街机战术射击</span>
                <span aria-hidden="true">·</span>
                <span>5大关卡战役</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-amber-400 font-mono-num">
                  <Trophy className="w-3.5 h-3.5" />
                  最高纪录 {highScore.toLocaleString()}
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                钢铁防线 · 坦克大战
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                驾驶装甲战车突破红砖街区与钢铁要塞，拦截敌方重装部队，死守南方指挥部老鹰基地。支持单人闯关与双人同屏协作。
              </p>
            </div>

            {/* Configuration Controls */}
            <div className="space-y-5 max-w-lg">
              {/* Mode Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-400">
                  作战模式
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#0F141B]/90 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setMode('1P')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mode === '1P'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    单人模式 (1P)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('2P')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mode === '2P'
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    双人合作 (2P)
                  </button>
                </div>
              </div>

              {/* Difficulty & Stage Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-400">
                    战场难度
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0F141B]/90 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setDifficulty('STANDARD')}
                      className={`py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        difficulty === 'STANDARD'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      标准难度
                    </button>
                    <button
                      type="button"
                      onClick={() => setDifficulty('VETERAN')}
                      className={`py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        difficulty === 'VETERAN'
                          ? 'bg-red-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      老兵难度
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-400">
                    起始关卡
                  </span>
                  <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#0F141B]/90 border border-white/10">
                    {STAGES.map((st, idx) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStartStage(idx)}
                        className={`py-2 rounded-md text-xs font-mono-num font-semibold transition-colors cursor-pointer ${
                          startStage === idx
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {st.id}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartGame(mode, startStage, difficulty)}
                  className="inline-flex items-center justify-center gap-2.5 bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-semibold text-base px-8 py-3.5 rounded-lg transition-all shadow-lg shadow-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  开始游戏
                </button>
                <span className="text-xs text-slate-400">
                  已选：{STAGES[startStage]?.name}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Tactical Brief, Controls & Power-Up Guide */}
          <div className="relative z-10 lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#121820]/90 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-semibold text-white mb-3">
                  操作按键说明
                </h2>
                <div className="space-y-3 text-xs text-slate-300">
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <span className="text-amber-400 font-medium">玩家 1 (琥珀号)</span>
                    <span className="font-mono-num text-slate-200">
                      WASD 移动 · 空格 / J 开火
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <span className="text-emerald-400 font-medium">玩家 2 (翡翠号)</span>
                    <span className="font-mono-num text-slate-200">
                      方向键 移动 · 回车 / K 开火
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/8">
                    <span className="text-slate-400 font-medium">暂停 / 触屏</span>
                    <span className="font-mono-num text-slate-200">
                      P / Esc 暂停 · 移动端自带虚拟手柄
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-white mb-3">
                  战场道具图鉴
                </h2>
                <p className="text-xs text-slate-400 mb-3">
                  击中闪烁红光的敌方奖励坦克，战场将随机空投战术补给：
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="w-6 h-6 rounded bg-[#0F141B] border border-amber-500/60 flex items-center justify-center font-bold text-amber-400 shrink-0">
                      ★
                    </span>
                    <span>火力升级 (3级穿钢)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="w-6 h-6 rounded bg-[#0F141B] border border-amber-500/60 flex items-center justify-center font-bold text-emerald-400 shrink-0">
                      盾
                    </span>
                    <span>临时能量护盾</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="w-6 h-6 rounded bg-[#0F141B] border border-amber-500/60 flex items-center justify-center font-bold text-sky-400 shrink-0">
                      冻
                    </span>
                    <span>全图敌军冻结</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="w-6 h-6 rounded bg-[#0F141B] border border-amber-500/60 flex items-center justify-center font-bold text-slate-200 shrink-0">
                      固
                    </span>
                    <span>基地钢铁加固</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="w-6 h-6 rounded bg-[#0F141B] border border-amber-500/60 flex items-center justify-center font-bold text-red-400 shrink-0">
                      炸
                    </span>
                    <span>全屏敌军爆破</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="w-6 h-6 rounded bg-[#0F141B] border border-amber-500/60 flex items-center justify-center font-bold text-green-400 shrink-0">
                      +1
                    </span>
                    <span>额外备用坦克</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-start gap-2.5 text-xs text-slate-400">
              <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                守卫提示：切勿向自己基地开火；水上炮弹可穿透，草丛可隐蔽行踪，冰面行驶带有惯性滑行。
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
