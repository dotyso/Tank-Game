import { TankBattleEngine } from './engine';
import { CANVAS_SIZE, GRID_SIZE, TILE_SIZE } from './stages';
import { Direction, PowerUpKind, Tank, TileType } from './types';

function dirToAngle(dir: Direction): number {
  switch (dir) {
    case 'UP':
      return 0;
    case 'RIGHT':
      return Math.PI / 2;
    case 'DOWN':
      return Math.PI;
    case 'LEFT':
      return -Math.PI / 2;
  }
}

export function renderGameCanvas(
  ctx: CanvasRenderingContext2D,
  engine: TankBattleEngine
): void {
  ctx.save();

  // Micro screen shake
  if (engine.shakeTime > 0) {
    const sx = (Math.random() - 0.5) * 2 * engine.shakeMagnitude;
    const sy = (Math.random() - 0.5) * 2 * engine.shakeMagnitude;
    ctx.translate(sx, sy);
  }

  // 1. Arena ground & subtle tactical grid
  ctx.fillStyle = '#0D1218';
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 2; i < GRID_SIZE; i += 2) {
    const pos = i * TILE_SIZE;
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, CANVAS_SIZE);
    ctx.moveTo(0, pos);
    ctx.lineTo(CANVAS_SIZE, pos);
  }
  ctx.stroke();

  // 2. Ground tiles (Water, Ice, Brick, Steel, Base)
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const tile = engine.grid[r][c];
      if (tile === TileType.EMPTY || tile === TileType.FOREST) continue;
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;

      if (tile === TileType.BRICK) {
        drawBrickTile(ctx, x, y);
      } else if (tile === TileType.STEEL) {
        drawSteelTile(ctx, x, y);
      } else if (tile === TileType.WATER) {
        drawWaterTile(ctx, x, y, engine.elapsedTime, r, c);
      } else if (tile === TileType.ICE) {
        drawIceTile(ctx, x, y);
      }
    }
  }

  // Draw HQ Eagle Base (2x2 at col 12..13, row 24..25)
  drawBaseHQ(ctx, 12 * TILE_SIZE, 24 * TILE_SIZE, TILE_SIZE * 2, engine.baseAlive);

  // 3. Tanks
  for (const tank of engine.tanks) {
    if (!tank.alive) continue;
    drawTank(ctx, tank, engine.elapsedTime, engine.freezeTimer > 0);
  }

  // 4. Bullets
  for (const b of engine.bullets) {
    if (!b.alive) continue;
    // Tracer tail
    if (b.trail.length > 1) {
      ctx.strokeStyle = b.isPlayer
        ? b.power >= 2
          ? 'rgba(251, 191, 36, 0.55)'
          : 'rgba(245, 158, 11, 0.4)'
        : 'rgba(248, 113, 113, 0.4)';
      ctx.lineWidth = b.power >= 2 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(b.trail[0].x, b.trail[0].y);
      for (let i = 1; i < b.trail.length; i++) {
        ctx.lineTo(b.trail[i].x, b.trail[i].y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = b.isPlayer
      ? b.power >= 2
        ? '#FEF08A'
        : '#FBBF24'
      : '#FCA5A5';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Forest Canopy (renders over tanks & bullets for tactical ambush cover)
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (engine.grid[r][c] === TileType.FOREST) {
        drawForestTile(ctx, c * TILE_SIZE, r * TILE_SIZE);
      }
    }
  }

  // 6. Power-Ups (rendered above canopy so always visible)
  for (const p of engine.powerUps) {
    drawPowerUp(ctx, p.x, p.y, p.size, p.kind, p.pulse, p.ttl);
  }

  // 7. Particles & Explosions
  for (const p of engine.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'RING') {
      const radius = p.size * (1.25 - alpha * 0.7);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'DEBRIS') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.kind === 'SMOKE' ? 1.3 - alpha * 0.4 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Floating Popups
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const ft of engine.floatingTexts) {
    const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#090D12';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

function drawBrickTile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#9A3F2B';
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

  // Mortar lines & brick highlights
  ctx.fillStyle = '#B85038';
  ctx.fillRect(x + 1, y + 1, 10, 9);
  ctx.fillRect(x + 13, y + 1, 10, 9);
  ctx.fillRect(x + 1, y + 13, 4, 9);
  ctx.fillRect(x + 7, y + 13, 10, 9);
  ctx.fillRect(x + 19, y + 13, 4, 9);

  ctx.fillStyle = '#5B2318';
  ctx.fillRect(x, y + 11, TILE_SIZE, 2);
  ctx.fillRect(x, y + 22, TILE_SIZE, 2);
  ctx.fillRect(x + 11, y, 2, 12);
  ctx.fillRect(x + 5, y + 12, 2, 12);
  ctx.fillRect(x + 17, y + 12, 2, 12);
}

function drawSteelTile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#475569';
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

  ctx.fillStyle = '#64748B';
  ctx.fillRect(x + 5, y + 5, TILE_SIZE - 10, TILE_SIZE - 10);

  // Corner rivets
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x + 3, y + 3, 2, 2);
  ctx.fillRect(x + TILE_SIZE - 5, y + 3, 2, 2);
  ctx.fillRect(x + 3, y + TILE_SIZE - 5, 2, 2);
  ctx.fillRect(x + TILE_SIZE - 5, y + TILE_SIZE - 5, 2, 2);
}

function drawWaterTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  r: number,
  c: number
): void {
  ctx.fillStyle = '#0F3D5E';
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

  const wave = Math.sin(time * 3 + r * 0.8 + c * 0.6) * 2.5;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 8 + wave);
  ctx.quadraticCurveTo(x + 12, y + 5 + wave, x + 21, y + 8 + wave);
  ctx.moveTo(x + 4, y + 17 - wave);
  ctx.quadraticCurveTo(x + 12, y + 20 - wave, x + 20, y + 17 - wave);
  ctx.stroke();
}

function drawIceTile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#1E3A4C';
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + TILE_SIZE - 2);
  ctx.lineTo(x + TILE_SIZE - 2, y + 2);
  ctx.lineTo(x + TILE_SIZE - 2, y + 8);
  ctx.lineTo(x + 8, y + TILE_SIZE - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
}

function drawForestTile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = 'rgba(22, 101, 52, 0.82)';
  ctx.beginPath();
  ctx.arc(x + 8, y + 8, 7, 0, Math.PI * 2);
  ctx.arc(x + 17, y + 9, 6.5, 0, Math.PI * 2);
  ctx.arc(x + 11, y + 16, 7.5, 0, Math.PI * 2);
  ctx.arc(x + 18, y + 17, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
  ctx.beginPath();
  ctx.arc(x + 7, y + 7, 3, 0, Math.PI * 2);
  ctx.arc(x + 16, y + 15, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBaseHQ(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alive: boolean
): void {
  ctx.save();
  ctx.fillStyle = alive ? '#1E293B' : '#18181B';
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.strokeStyle = alive ? '#F59E0B' : '#52525B';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);

  const cx = x + size / 2;
  const cy = y + size / 2;

  if (alive) {
    // Tactical Eagle / Star Crest
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(cx, y + 8);
    ctx.lineTo(x + size - 8, cy);
    ctx.lineTo(cx + 6, cy + 2);
    ctx.lineTo(cx + 10, y + size - 8);
    ctx.lineTo(cx, y + size - 13);
    ctx.lineTo(cx - 10, y + size - 8);
    ctx.lineTo(cx - 6, cy + 2);
    ctx.lineTo(x + 8, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Destroyed rubble X
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 10);
    ctx.lineTo(x + size - 10, y + size - 10);
    ctx.moveTo(x + size - 10, y + 10);
    ctx.lineTo(x + 10, y + size - 10);
    ctx.stroke();
  }
  ctx.restore();
}

function getTankPalette(
  tank: Tank,
  time: number
): { hull: string; dark: string; turret: string; accent: string } {
  if (tank.isPlayer) {
    if (tank.playerIndex === 1) {
      return {
        hull: '#D97706',
        dark: '#92400E',
        turret: '#F59E0B',
        accent: '#FEF3C7',
      };
    }
    return {
      hull: '#059669',
      dark: '#065F46',
      turret: '#10B981',
      accent: '#D1FAE5',
    };
  }

  // Bonus enemy flashing crimson
  if (tank.isBonus && Math.floor(time * 8) % 2 === 0) {
    return {
      hull: '#DC2626',
      dark: '#7F1D1D',
      turret: '#EF4444',
      accent: '#FEE2E2',
    };
  }

  switch (tank.enemyKind) {
    case 'SCOUT':
      return {
        hull: '#64748B',
        dark: '#334155',
        turret: '#94A3B8',
        accent: '#E2E8F0',
      };
    case 'ASSAULT':
      return {
        hull: '#4B5563',
        dark: '#1F2937',
        turret: '#6B7280',
        accent: '#FCA5A5',
      };
    case 'HEAVY':
      return tank.hp > 1
        ? {
            hull: '#3F6212',
            dark: '#1A2E05',
            turret: '#65A30D',
            accent: '#ECFCCB',
          }
        : {
            hull: '#57534E',
            dark: '#292524',
            turret: '#78716C',
            accent: '#E7E5E4',
          };
    case 'TITAN':
    default: {
      if (tank.hp >= 4) {
        return {
          hull: '#B45309',
          dark: '#78350F',
          turret: '#D97706',
          accent: '#FDE68A',
        };
      }
      if (tank.hp === 3) {
        return {
          hull: '#4D7C0F',
          dark: '#365314',
          turret: '#84CC16',
          accent: '#ECFCCB',
        };
      }
      if (tank.hp === 2) {
        return {
          hull: '#9A3412',
          dark: '#431407',
          turret: '#EA580C',
          accent: '#FFEDD5',
        };
      }
      return {
        hull: '#52525B',
        dark: '#27272A',
        turret: '#71717A',
        accent: '#FCA5A5',
      };
    }
  }
}

function drawTank(
  ctx: CanvasRenderingContext2D,
  tank: Tank,
  time: number,
  frozen: boolean
): void {
  const cx = tank.x + tank.size / 2;
  const cy = tank.y + tank.size / 2;
  const s = tank.size;
  const palette = getTankPalette(tank, time);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(dirToAngle(tank.dir));

  // Spawn flash ring
  if (tank.spawnFlash > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-s / 2 - 3, -s / 2 - 3, s + 6, s + 6);
  }

  // Left & Right Treads
  const treadW = 8;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-s / 2, -s / 2 + 2, treadW, s - 4);
  ctx.fillRect(s / 2 - treadW, -s / 2 + 2, treadW, s - 4);

  // Tread cleats animated by treadOffset
  ctx.fillStyle = '#334155';
  const step = 6;
  const phase = Math.floor(tank.treadOffset) % step;
  for (let ty = -s / 2 + 3 + phase; ty < s / 2 - 4; ty += step) {
    ctx.fillRect(-s / 2 + 1, ty, treadW - 2, 2);
    ctx.fillRect(s / 2 - treadW + 1, ty, treadW - 2, 2);
  }

  // Main Hull
  ctx.fillStyle = palette.dark;
  ctx.fillRect(-s / 2 + treadW, -s / 2 + 4, s - treadW * 2, s - 8);
  ctx.fillStyle = palette.hull;
  ctx.fillRect(-s / 2 + treadW + 2, -s / 2 + 6, s - treadW * 2 - 4, s - 12);

  // Front armor plate indicator
  ctx.fillStyle = palette.accent;
  ctx.fillRect(-6, -s / 2 + 6, 12, 2.5);

  // Turret & Barrel with recoil
  const recoilPx = tank.recoil * 3.5;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-3.5, -s / 2 - 4 + recoilPx, 7, 16);
  ctx.fillStyle = palette.turret;
  ctx.fillRect(-2.5, -s / 2 - 3 + recoilPx, 5, 15);

  // Muzzle tip
  ctx.fillStyle = palette.accent;
  ctx.fillRect(-3, -s / 2 - 4 + recoilPx, 6, 2.5);

  // Turret cupola
  ctx.fillStyle = palette.dark;
  ctx.beginPath();
  ctx.arc(0, 1, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.turret;
  ctx.beginPath();
  ctx.arc(0, 1, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Player tier chevrons
  if (tank.isPlayer && tank.tier > 0) {
    ctx.fillStyle = '#FEF08A';
    for (let i = 0; i < tank.tier; i++) {
      ctx.fillRect(-4 + i * 3.5, 9, 2.5, 3);
    }
  }

  // Titan / Heavy HP pips on hull
  if (!tank.isPlayer && tank.maxHp > 1) {
    for (let i = 0; i < tank.hp; i++) {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-6 + i * 4, 10, 2.5, 2.5);
    }
  }

  ctx.restore();

  // Frozen frost overlay for enemies
  if (!tank.isPlayer && frozen) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(tank.x, tank.y, tank.size, tank.size);
    ctx.strokeRect(tank.x, tank.y, tank.size, tank.size);
    ctx.restore();
  }

  // Energy Shield Bubble
  if (tank.shieldTimer > 0) {
    const blink = tank.shieldTimer > 1.5 || Math.floor(time * 12) % 2 === 0;
    if (blink) {
      ctx.save();
      ctx.strokeStyle = tank.isPlayer
        ? 'rgba(52, 211, 153, 0.85)'
        : 'rgba(248, 113, 113, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.64, time * 3, time * 3 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  kind: PowerUpKind,
  pulse: number,
  ttl: number
): void {
  if (ttl < 3 && Math.floor(ttl * 8) % 2 === 0) return;

  const bob = Math.sin(pulse) * 2;
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2 + bob);

  // Crate box
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.strokeRect(-size / 2 + 1, -size / 2 + 1, size - 2, size - 2);

  // Inner icon / symbol
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';

  const badgeMap: Record<PowerUpKind, { label: string; color: string }> = {
    STAR: { label: '★', color: '#FBBF24' },
    SHIELD: { label: '盾', color: '#34D399' },
    FREEZE: { label: '冻', color: '#38BDF8' },
    FORTRESS: { label: '固', color: '#CBD5E1' },
    GRENADE: { label: '炸', color: '#F87171' },
    LIFE: { label: '+1', color: '#4ADE80' },
  };
  const info = badgeMap[kind];
  ctx.fillStyle = info.color;
  ctx.fillText(info.label, 0, 1);

  ctx.restore();
}
