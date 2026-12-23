import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair } from 'lucide-react';
import React from 'react';
import { Direction } from '../game/types';

interface TouchControlsProps {
  onMoveChange: (dir: Direction, pressed: boolean) => void;
  onFireChange: (pressed: boolean) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMoveChange,
  onFireChange,
}) => {
  const bindDir = (dir: Direction) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onMoveChange(dir, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onMoveChange(dir, false);
    },
    onPointerLeave: () => onMoveChange(dir, false),
    onPointerCancel: () => onMoveChange(dir, false),
  });

  const btnBase =
    'w-12 h-12 rounded-lg border border-white/15 bg-[#161D26] active:bg-amber-500 active:text-slate-950 text-slate-200 flex items-center justify-center select-none touch-none transition-colors';

  return (
    <div className="lg:hidden w-full max-w-[624px] flex items-center justify-between px-2 pt-1 select-none">
      {/* Virtual D-Pad */}
      <div className="grid grid-cols-3 gap-1.5 w-40">
        <div />
        <button type="button" aria-label="向上移动" className={btnBase} {...bindDir('UP')}>
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button type="button" aria-label="向左移动" className={btnBase} {...bindDir('LEFT')}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button type="button" aria-label="向下移动" className={btnBase} {...bindDir('DOWN')}>
          <ArrowDown className="w-5 h-5" />
        </button>
        <button type="button" aria-label="向右移动" className={btnBase} {...bindDir('RIGHT')}>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Virtual Fire Button */}
      <button
        type="button"
        aria-label="开火射击"
        onPointerDown={(e) => {
          e.preventDefault();
          onFireChange(true);
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          onFireChange(false);
        }}
        onPointerLeave={() => onFireChange(false)}
        onPointerCancel={() => onFireChange(false)}
        className="w-20 h-20 rounded-full border-2 border-amber-400/70 bg-amber-500/20 active:bg-amber-500 active:text-slate-950 text-amber-300 font-semibold text-sm flex flex-col items-center justify-center gap-1 select-none touch-none transition-colors"
      >
        <Crosshair className="w-6 h-6" />
        <span>开火</span>
      </button>
    </div>
  );
};
