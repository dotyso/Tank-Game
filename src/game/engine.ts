import { sound } from './sound';
import {
  applyBaseWall,
  CANVAS_SIZE,
  cloneStageGrid,
  GRID_SIZE,
  STAGES,
  TANK_SIZE,
  TILE_SIZE,
} from './stages';
import {
  Bullet,
  Difficulty,
  Direction,
  EnemyKind,
  FloatingText,
  GameMode,
  HudSnapshot,
  InputState,
  Particle,
  PowerUpItem,
  PowerUpKind,
  RoundKills,
  Tank,
  TileType,
} from './types';

const HIGH_SCORE_KEY = 'steel_bastion_tank_highscore_v1';

const ENEMY_STATS: Record<
  EnemyKind,
  { speed: number; hp: number; score: number; bulletSpeed: number; cooldown: number }
> = {
  SCOUT: { speed: 158, hp: 1, score: 100, bulletSpeed: 310, cooldown: 1.0 },
  ASSAULT: { speed: 118, hp: 1, score: 200, bulletSpeed: 380, cooldown: 0.72 },
  HEAVY: { speed: 94, hp: 2, score: 300, bulletSpeed: 340, cooldown: 0.9 },
  TITAN: { speed: 78, hp: 4, score: 400, bulletSpeed: 360, cooldown: 0.85 },
};

const POWERUP_LABELS: Record<PowerUpKind, string> = {
  STAR: '火力升级!',
  SHIELD: '能量护盾!',
  FREEZE: '全图冻结!',
  FORTRESS: '钢铁加固!',
  GRENADE: '全屏爆破!',
  LIFE: '生命 +1!',
};

let uidCounter = 1;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}`;
}

export class TankBattleEngine {
  public grid: TileType[][] = [];
  public tanks: Tank[] = [];
  public bullets: Bullet[] = [];
  public powerUps: PowerUpItem[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];

  public mode: GameMode = '1P';
  public difficulty: Difficulty = 'STANDARD';
  public stageIndex = 0;
  public stageName = STAGES[0].name;

  public enemyQueue: EnemyKind[] = [];
  public totalEnemiesInStage = 20;
  public spawnTimer = 0.6;
  public spawnSpotIndex = 0;
  public spawnedCount = 0;

  public freezeTimer = 0;
  public fortressTimer = 0;
  public baseAlive = true;
  public shakeTime = 0;
  public shakeMagnitude = 0;
  public elapsedTime = 0;

  public p1Lives = 3;
  public p1Score = 0;
  public p1Tier = 0;
  public p1RespawnTimer = 0;

  public p2Lives = 3;
  public p2Score = 0;
  public p2Tier = 0;
  public p2RespawnTimer = 0;

  public highScore = 0;
  public roundKills: RoundKills = { SCOUT: 0, ASSAULT: 0, HEAVY: 0, TITAN: 0 };

  public roundOutcome: 'NONE' | 'CLEARED' | 'GAME_OVER' = 'NONE';
  public victoryReason: 'CLEARED' | 'BASE_DESTROYED' | 'OUT_OF_LIVES' | null = null;
  private endDelayTimer = 0;
  private p1IceMomentum: { dir: Direction; timer: number } | null = null;
  private p2IceMomentum: { dir: Direction; timer: number } | null = null;

  constructor() {
    this.highScore = this.loadHighScore();
  }

  private loadHighScore(): number {
    try {
      const raw = localStorage.getItem(HIGH_SCORE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(val: number): void {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(val));
    } catch {
      // ignore storage errors
    }
  }

  private updateHighScore(): void {
    const best = Math.max(this.p1Score, this.p2Score, this.p1Score + this.p2Score);
    if (best > this.highScore) {
      this.highScore = best;
      this.saveHighScore(best);
    }
  }

  public startNewCampaign(
    mode: GameMode,
    startStage: number,
    difficulty: Difficulty
  ): void {
    this.mode = mode;
    this.difficulty = difficulty;
    this.p1Lives = 3;
    this.p1Score = 0;
    this.p1Tier = 0;
    this.p2Lives = mode === '2P' ? 3 : 0;
    this.p2Score = 0;
    this.p2Tier = 0;
    this.loadStage(startStage);
  }

  public loadStage(stageIdx: number): void {
    this.stageIndex = stageIdx;
    const def = STAGES[stageIdx % STAGES.length];
    const loopCount = Math.floor(stageIdx / STAGES.length);
    this.stageName =
      loopCount > 0 ? `${def.name} · 强化第${loopCount + 1}周目` : def.name;

    this.grid = cloneStageGrid(stageIdx);
    this.tanks = [];
    this.bullets = [];
    this.powerUps = [];
    this.particles = [];
    this.floatingTexts = [];

    this.enemyQueue = [...def.enemies];
    this.totalEnemiesInStage = this.enemyQueue.length;
    this.spawnTimer = 0.5;
    this.spawnSpotIndex = 0;
    this.spawnedCount = 0;

    this.freezeTimer = 0;
    this.fortressTimer = 0;
    this.baseAlive = true;
    this.shakeTime = 0;
    this.roundOutcome = 'NONE';
    this.victoryReason = null;
    this.endDelayTimer = 0;
    this.p1RespawnTimer = 0;
    this.p2RespawnTimer = 0;
    this.p1IceMomentum = null;
    this.p2IceMomentum = null;
    this.roundKills = { SCOUT: 0, ASSAULT: 0, HEAVY: 0, TITAN: 0 };

    if (this.p1Lives > 0) {
      this.spawnPlayer(1);
    }
    if (this.mode === '2P' && this.p2Lives > 0) {
      this.spawnPlayer(2);
    }

    sound.playStageStart();
  }

  private spawnPlayer(playerIndex: 1 | 2): void {
    const gx = playerIndex === 1 ? 8 : 16;
    const gy = 24;
    const offset = (TILE_SIZE * 2 - TANK_SIZE) / 2;
    const tier = playerIndex === 1 ? this.p1Tier : this.p2Tier;
    this.tanks.push({
      id: `player_${playerIndex}`,
      isPlayer: true,
      playerIndex,
      x: gx * TILE_SIZE + offset,
      y: gy * TILE_SIZE + offset,
      size: TANK_SIZE,
      dir: 'UP',
      speed: 148 + tier * 6,
      hp: 1,
      maxHp: 1,
      tier,
      cooldown: 0,
      maxCooldown: Math.max(0.24, 0.38 - tier * 0.04),
      shieldTimer: 3.2,
      recoil: 0,
      treadOffset: 0,
      aiTimer: 0,
      aiFireTimer: 0,
      spawnFlash: 0.4,
      alive: true,
    });
  }

  private spawnNextEnemy(): void {
    if (this.enemyQueue.length === 0) return;

    const maxActive = this.mode === '2P' || this.difficulty === 'VETERAN' ? 5 : 4;
    const activeEnemies = this.tanks.filter((t) => !t.isPlayer && t.alive).length;
    if (activeEnemies >= maxActive) return;

    const spots = [0, 12, 24];
    const offset = (TILE_SIZE * 2 - TANK_SIZE) / 2;

    // Try up to 3 spots so enemies don't spawn directly on top of another tank
    let chosenX = -1;
    let chosenY = offset;
    for (let attempt = 0; attempt < 3; attempt++) {
      const gx = spots[(this.spawnSpotIndex + attempt) % spots.length];
      const cx = gx * TILE_SIZE + offset;
      const cy = offset;
      const blocked = this.tanks.some(
        (t) =>
          t.alive &&
          Math.abs(t.x - cx) < TANK_SIZE &&
          Math.abs(t.y - cy) < TANK_SIZE
      );
      if (!blocked) {
        chosenX = cx;
        chosenY = cy;
        this.spawnSpotIndex = (this.spawnSpotIndex + attempt + 1) % spots.length;
        break;
      }
    }

    if (chosenX < 0) return;

    const kind = this.enemyQueue.shift()!;
    this.spawnedCount += 1;
    const stats = ENEMY_STATS[kind];
    const speedMul = this.difficulty === 'VETERAN' ? 1.16 : 1.0;
    const isBonus =
      this.spawnedCount === 4 ||
      this.spawnedCount === 9 ||
      this.spawnedCount === 14 ||
      this.spawnedCount === 18;

    this.tanks.push({
      id: nextId('enemy'),
      isPlayer: false,
      enemyKind: kind,
      x: chosenX,
      y: chosenY,
      size: TANK_SIZE,
      dir: 'DOWN',
      speed: stats.speed * speedMul,
      hp: stats.hp,
      maxHp: stats.hp,
      tier: 0,
      cooldown: 0.4,
      maxCooldown: stats.cooldown * (this.difficulty === 'VETERAN' ? 0.85 : 1),
      shieldTimer: 0.4,
      isBonus,
      recoil: 0,
      treadOffset: 0,
      aiTimer: 0.8 + Math.random() * 1.4,
      aiFireTimer: 0.5 + Math.random() * 0.9,
      spawnFlash: 0.45,
      alive: true,
    });
  }

  public update(dt: number, input: InputState): void {
    const safeDt = Math.min(dt, 0.05);
    this.elapsedTime += safeDt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - safeDt);
    }

    // Handle victory / game over delay so explosions finish cleanly
    if (this.endDelayTimer > 0) {
      this.endDelayTimer -= safeDt;
      this.updateParticles(safeDt);
      this.updateFloatingTexts(safeDt);
      if (this.endDelayTimer <= 0 && this.victoryReason) {
        this.roundOutcome =
          this.victoryReason === 'CLEARED' ? 'CLEARED' : 'GAME_OVER';
      }
      return;
    }

    // Timers
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - safeDt);
    }

    if (this.fortressTimer > 0) {
      this.fortressTimer -= safeDt;
      if (this.fortressTimer <= 0) {
        this.fortressTimer = 0;
        applyBaseWall(this.grid, TileType.BRICK);
      } else if (this.fortressTimer < 2.5) {
        // Blink warning between steel and brick in final 2.5s
        const blink = Math.floor(this.fortressTimer * 6) % 2 === 0;
        applyBaseWall(this.grid, blink ? TileType.STEEL : TileType.BRICK);
      }
    }

    // Enemy spawning
    this.spawnTimer -= safeDt;
    if (this.spawnTimer <= 0) {
      this.spawnNextEnemy();
      this.spawnTimer = this.difficulty === 'VETERAN' ? 1.55 : 2.1;
    }

    // Player respawn timers
    if (
      this.p1Lives > 0 &&
      !this.tanks.some((t) => t.isPlayer && t.playerIndex === 1 && t.alive)
    ) {
      this.p1RespawnTimer -= safeDt;
      if (this.p1RespawnTimer <= 0) {
        this.spawnPlayer(1);
      }
    }

    if (
      this.mode === '2P' &&
      this.p2Lives > 0 &&
      !this.tanks.some((t) => t.isPlayer && t.playerIndex === 2 && t.alive)
    ) {
      this.p2RespawnTimer -= safeDt;
      if (this.p2RespawnTimer <= 0) {
        this.spawnPlayer(2);
      }
    }

    // Update tanks
    for (const tank of this.tanks) {
      if (!tank.alive) continue;
      if (tank.cooldown > 0) tank.cooldown = Math.max(0, tank.cooldown - safeDt);
      if (tank.shieldTimer > 0)
        tank.shieldTimer = Math.max(0, tank.shieldTimer - safeDt);
      if (tank.recoil > 0) tank.recoil = Math.max(0, tank.recoil - safeDt * 6);
      if (tank.spawnFlash > 0)
        tank.spawnFlash = Math.max(0, tank.spawnFlash - safeDt);

      if (tank.isPlayer) {
        this.updatePlayerTank(tank, safeDt, input);
      } else {
        this.updateEnemyTank(tank, safeDt);
      }
    }

    // Remove dead tanks
    this.tanks = this.tanks.filter((t) => t.alive);

    // Update bullets
    this.updateBullets(safeDt);

    // Update power-ups
    this.updatePowerUps(safeDt);

    // Update particles & floating texts
    this.updateParticles(safeDt);
    this.updateFloatingTexts(safeDt);

    // Check win / loss conditions
    if (!this.baseAlive && this.victoryReason === null) {
      this.victoryReason = 'BASE_DESTROYED';
      this.endDelayTimer = 1.1;
      sound.playGameOver();
    } else {
      const p1Out =
        this.p1Lives <= 0 &&
        !this.tanks.some((t) => t.isPlayer && t.playerIndex === 1);
      const p2Out =
        this.mode === '1P' ||
        (this.p2Lives <= 0 &&
          !this.tanks.some((t) => t.isPlayer && t.playerIndex === 2));

      if (p1Out && p2Out && this.victoryReason === null) {
        this.victoryReason = 'OUT_OF_LIVES';
        this.endDelayTimer = 1.0;
        sound.playGameOver();
      } else if (
        this.enemyQueue.length === 0 &&
        !this.tanks.some((t) => !t.isPlayer) &&
        this.victoryReason === null
      ) {
        this.victoryReason = 'CLEARED';
        this.endDelayTimer = 1.1;
        sound.playVictory();
      }
    }
  }

  private updatePlayerTank(tank: Tank, dt: number, input: InputState): void {
    const isP1 = tank.playerIndex === 1;
    const up = isP1 ? input.p1Up : input.p2Up;
    const down = isP1 ? input.p1Down : input.p2Down;
    const left = isP1 ? input.p1Left : input.p2Left;
    const right = isP1 ? input.p1Right : input.p2Right;
    const fire = isP1 ? input.p1Fire : input.p2Fire;

    let moveDir: Direction | null = null;
    if (up) moveDir = 'UP';
    else if (down) moveDir = 'DOWN';
    else if (left) moveDir = 'LEFT';
    else if (right) moveDir = 'RIGHT';

    const onIce = this.isTankOnIce(tank);

    if (moveDir) {
      if (tank.dir !== moveDir) {
        this.snapToAxisOnTurn(tank, moveDir);
        tank.dir = moveDir;
      }
      this.moveTank(tank, moveDir, tank.speed * dt);
      if (onIce) {
        if (isP1) this.p1IceMomentum = { dir: moveDir, timer: 0.22 };
        else this.p2IceMomentum = { dir: moveDir, timer: 0.22 };
      } else {
        if (isP1) this.p1IceMomentum = null;
        else this.p2IceMomentum = null;
      }
    } else if (onIce) {
      const mom = isP1 ? this.p1IceMomentum : this.p2IceMomentum;
      if (mom && mom.timer > 0) {
        mom.timer -= dt;
        this.moveTank(tank, mom.dir, tank.speed * 0.55 * dt);
      }
    }

    if (fire && tank.cooldown <= 0) {
      const maxBullets = tank.tier >= 2 ? 2 : 1;
      const activeBullets = this.bullets.filter(
        (b) => b.ownerId === tank.id && b.alive
      ).length;
      if (activeBullets < maxBullets) {
        this.fireBullet(tank);
      }
    }
  }

  private updateEnemyTank(tank: Tank, dt: number): void {
    if (this.freezeTimer > 0) return;

    tank.aiTimer -= dt;
    tank.aiFireTimer -= dt;

    const moved = this.moveTank(tank, tank.dir, tank.speed * dt);

    if (!moved || tank.aiTimer <= 0) {
      const dirs: Direction[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'];
      const validDirs = dirs.filter((d) => this.canStepDirection(tank, d));

      if (validDirs.length > 0) {
        // Bias toward DOWN (HQ) or toward nearest player
        const r = Math.random();
        if (r < 0.42 && validDirs.includes('DOWN')) {
          tank.dir = 'DOWN';
        } else if (r < 0.68) {
          const targetDir = this.pickBiasDirection(tank, validDirs);
          tank.dir = targetDir;
        } else {
          tank.dir = validDirs[Math.floor(Math.random() * validDirs.length)];
        }
      } else {
        tank.dir = dirs[Math.floor(Math.random() * dirs.length)];
      }
      tank.aiTimer = 0.75 + Math.random() * 1.5;
    }

    // Fire logic: check if aligned with HQ or player or timer expired
    const aligned = this.isAlignedWithTarget(tank);
    if (
      tank.cooldown <= 0 &&
      (tank.aiFireTimer <= 0 || (aligned && Math.random() < 0.25))
    ) {
      const activeBullets = this.bullets.filter(
        (b) => b.ownerId === tank.id && b.alive
      ).length;
      if (activeBullets < 1) {
        this.fireBullet(tank);
        tank.aiFireTimer =
          this.difficulty === 'VETERAN'
            ? 0.45 + Math.random() * 0.75
            : 0.7 + Math.random() * 1.1;
      }
    }
  }

  private pickBiasDirection(tank: Tank, validDirs: Direction[]): Direction {
    const cx = tank.x + tank.size / 2;
    const cy = tank.y + tank.size / 2;
    const hqX = 13 * TILE_SIZE;
    const hqY = 25 * TILE_SIZE;

    const dx = hqX - cx;
    const dy = hqY - cy;

    const preferred: Direction[] = [];
    if (Math.abs(dy) >= Math.abs(dx)) {
      preferred.push(dy >= 0 ? 'DOWN' : 'UP');
      preferred.push(dx >= 0 ? 'RIGHT' : 'LEFT');
    } else {
      preferred.push(dx >= 0 ? 'RIGHT' : 'LEFT');
      preferred.push(dy >= 0 ? 'DOWN' : 'UP');
    }

    for (const p of preferred) {
      if (validDirs.includes(p)) return p;
    }
    return validDirs[Math.floor(Math.random() * validDirs.length)];
  }

  private isAlignedWithTarget(tank: Tank): boolean {
    const cx = tank.x + tank.size / 2;
    const cy = tank.y + tank.size / 2;
    const targets = [
      { x: 13 * TILE_SIZE, y: 25 * TILE_SIZE },
      ...this.tanks
        .filter((t) => t.isPlayer && t.alive)
        .map((t) => ({ x: t.x + t.size / 2, y: t.y + t.size / 2 })),
    ];
    for (const target of targets) {
      if (tank.dir === 'DOWN' && Math.abs(target.x - cx) < 28 && target.y > cy)
        return true;
      if (tank.dir === 'UP' && Math.abs(target.x - cx) < 28 && target.y < cy)
        return true;
      if (tank.dir === 'LEFT' && Math.abs(target.y - cy) < 28 && target.x < cx)
        return true;
      if (tank.dir === 'RIGHT' && Math.abs(target.y - cy) < 28 && target.x > cx)
        return true;
    }
    return false;
  }

  private snapToAxisOnTurn(tank: Tank, newDir: Direction): void {
    const offset = (TILE_SIZE * 2 - TANK_SIZE) / 2; // 3px
    if (newDir === 'UP' || newDir === 'DOWN') {
      const col = Math.round((tank.x - offset) / TILE_SIZE);
      const snappedX = col * TILE_SIZE + offset;
      if (Math.abs(snappedX - tank.x) <= 13) {
        if (!this.collidesWorldOrTank(tank, snappedX, tank.y)) {
          tank.x = snappedX;
        }
      }
    } else {
      const row = Math.round((tank.y - offset) / TILE_SIZE);
      const snappedY = row * TILE_SIZE + offset;
      if (Math.abs(snappedY - tank.y) <= 13) {
        if (!this.collidesWorldOrTank(tank, tank.x, snappedY)) {
          tank.y = snappedY;
        }
      }
    }
  }

  private canStepDirection(tank: Tank, dir: Direction): boolean {
    const step = 4;
    let nx = tank.x;
    let ny = tank.y;
    if (dir === 'UP') ny -= step;
    if (dir === 'DOWN') ny += step;
    if (dir === 'LEFT') nx -= step;
    if (dir === 'RIGHT') nx += step;
    return !this.collidesWorldOrTank(tank, nx, ny);
  }

  private moveTank(tank: Tank, dir: Direction, dist: number): boolean {
    let nx = tank.x;
    let ny = tank.y;
    if (dir === 'UP') ny -= dist;
    if (dir === 'DOWN') ny += dist;
    if (dir === 'LEFT') nx -= dist;
    if (dir === 'RIGHT') nx += dist;

    nx = Math.max(0, Math.min(CANVAS_SIZE - tank.size, nx));
    ny = Math.max(0, Math.min(CANVAS_SIZE - tank.size, ny));

    if (!this.collidesWorldOrTank(tank, nx, ny)) {
      const movedDist = Math.hypot(nx - tank.x, ny - tank.y);
      tank.x = nx;
      tank.y = ny;
      tank.treadOffset = (tank.treadOffset + movedDist) % 12;
      return movedDist > 0.05;
    }

    // Gentle corner assist for players
    if (tank.isPlayer) {
      const assistRange = 10;
      const offset = (TILE_SIZE * 2 - TANK_SIZE) / 2;
      if (dir === 'UP' || dir === 'DOWN') {
        const col = Math.round((tank.x - offset) / TILE_SIZE);
        const targetX = col * TILE_SIZE + offset;
        const diff = targetX - tank.x;
        if (Math.abs(diff) > 0.5 && Math.abs(diff) <= assistRange) {
          const nudge = Math.sign(diff) * Math.min(Math.abs(diff), dist);
          if (!this.collidesWorldOrTank(tank, tank.x + nudge, ny)) {
            tank.x += nudge;
            tank.y = ny;
            tank.treadOffset = (tank.treadOffset + dist) % 12;
            return true;
          }
        }
      } else {
        const row = Math.round((tank.y - offset) / TILE_SIZE);
        const targetY = row * TILE_SIZE + offset;
        const diff = targetY - tank.y;
        if (Math.abs(diff) > 0.5 && Math.abs(diff) <= assistRange) {
          const nudge = Math.sign(diff) * Math.min(Math.abs(diff), dist);
          if (!this.collidesWorldOrTank(tank, nx, tank.y + nudge)) {
            tank.y += nudge;
            tank.x = nx;
            tank.treadOffset = (tank.treadOffset + dist) % 12;
            return true;
          }
        }
      }
    }

    return false;
  }

  private collidesWorldOrTank(tank: Tank, nx: number, ny: number): boolean {
    if (nx < 0 || ny < 0 || nx + tank.size > CANVAS_SIZE || ny + tank.size > CANVAS_SIZE) {
      return true;
    }

    const minCol = Math.floor(nx / TILE_SIZE);
    const maxCol = Math.floor((nx + tank.size - 0.01) / TILE_SIZE);
    const minRow = Math.floor(ny / TILE_SIZE);
    const maxRow = Math.floor((ny + tank.size - 0.01) / TILE_SIZE);

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const tile = this.grid[r]?.[c];
        if (
          tile === TileType.BRICK ||
          tile === TileType.STEEL ||
          tile === TileType.WATER ||
          tile === TileType.BASE ||
          tile === TileType.BASE_DESTROYED
        ) {
          return true;
        }
      }
    }

    // Tank vs Tank check (allow escaping if already overlapping)
    for (const other of this.tanks) {
      if (other.id === tank.id || !other.alive) continue;
      const overlapsNext =
        nx < other.x + other.size &&
        nx + tank.size > other.x &&
        ny < other.y + other.size &&
        ny + tank.size > other.y;
      if (overlapsNext) {
        const alreadyOverlapping =
          tank.x < other.x + other.size &&
          tank.x + tank.size > other.x &&
          tank.y < other.y + other.size &&
          tank.y + tank.size > other.y;
        if (!alreadyOverlapping) {
          return true;
        }
        // If already overlapping, only block if moving closer
        const curDist = Math.hypot(tank.x - other.x, tank.y - other.y);
        const nextDist = Math.hypot(nx - other.x, ny - other.y);
        if (nextDist < curDist) {
          return true;
        }
      }
    }

    return false;
  }

  private isTankOnIce(tank: Tank): boolean {
    const cx = Math.floor((tank.x + tank.size / 2) / TILE_SIZE);
    const cy = Math.floor((tank.y + tank.size / 2) / TILE_SIZE);
    return this.grid[cy]?.[cx] === TileType.ICE;
  }

  private fireBullet(tank: Tank): void {
    tank.cooldown = tank.maxCooldown;
    tank.recoil = 1;

    const cx = tank.x + tank.size / 2;
    const cy = tank.y + tank.size / 2;
    const muzzleOffset = tank.size / 2 + 2;

    let bx = cx;
    let by = cy;
    if (tank.dir === 'UP') by -= muzzleOffset;
    if (tank.dir === 'DOWN') by += muzzleOffset;
    if (tank.dir === 'LEFT') bx -= muzzleOffset;
    if (tank.dir === 'RIGHT') bx += muzzleOffset;

    let speed = 350;
    let power = 1;
    if (tank.isPlayer) {
      speed = tank.tier >= 1 ? 465 : 375;
      power = tank.tier >= 3 ? 2 : 1;
    } else if (tank.enemyKind) {
      speed = ENEMY_STATS[tank.enemyKind].bulletSpeed;
    }

    this.bullets.push({
      id: nextId('bullet'),
      ownerId: tank.id,
      isPlayer: tank.isPlayer,
      playerIndex: tank.playerIndex,
      x: bx,
      y: by,
      dir: tank.dir,
      speed,
      radius: 4.5,
      power,
      alive: true,
      trail: [{ x: bx, y: by }],
    });

    // Muzzle spark
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: bx,
        y: by,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        life: 0.12,
        maxLife: 0.12,
        size: 3,
        color: tank.isPlayer ? '#FBBF24' : '#F87171',
        kind: 'SPARK',
      });
    }

    sound.playShoot(tank.isPlayer);
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      if (!b.alive) continue;

      const stepDist = b.speed * dt;
      const steps = Math.max(1, Math.ceil(stepDist / 8));
      const subStep = stepDist / steps;

      for (let s = 0; s < steps; s++) {
        if (!b.alive) break;
        if (b.dir === 'UP') b.y -= subStep;
        if (b.dir === 'DOWN') b.y += subStep;
        if (b.dir === 'LEFT') b.x -= subStep;
        if (b.dir === 'RIGHT') b.x += subStep;

        // World bounds
        if (
          b.x - b.radius < 0 ||
          b.y - b.radius < 0 ||
          b.x + b.radius > CANVAS_SIZE ||
          b.y + b.radius > CANVAS_SIZE
        ) {
          b.alive = false;
          this.spawnHitParticles(b.x, b.y, '#94A3B8', 5);
          if (b.isPlayer) sound.playSteelHit();
          break;
        }

        // Tile collisions
        if (this.checkBulletTiles(b)) {
          b.alive = false;
          break;
        }

        // Tank collisions
        for (const tank of this.tanks) {
          if (!tank.alive) continue;
          if (tank.id === b.ownerId) continue;
          // No friendly fire between enemies
          if (!b.isPlayer && !tank.isPlayer) continue;
          // No friendly damage between co-op players
          if (b.isPlayer && tank.isPlayer) continue;

          if (
            b.x + b.radius > tank.x &&
            b.x - b.radius < tank.x + tank.size &&
            b.y + b.radius > tank.y &&
            b.y - b.radius < tank.y + tank.size
          ) {
            b.alive = false;
            this.handleTankHit(tank, b);
            break;
          }
        }
      }

      if (b.alive) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 5) b.trail.shift();
      }
    }

    // Bullet-vs-bullet clash
    for (let i = 0; i < this.bullets.length; i++) {
      const a = this.bullets[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.bullets.length; j++) {
        const b = this.bullets[j];
        if (!b.alive || a.isPlayer === b.isPlayer) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius + 3) {
          a.alive = false;
          b.alive = false;
          this.spawnHitParticles((a.x + b.x) / 2, (a.y + b.y) / 2, '#FBBF24', 8);
        }
      }
    }

    this.bullets = this.bullets.filter((b) => b.alive);
  }

  private checkBulletTiles(b: Bullet): boolean {
    // Broaden perpendicular sweep slightly so centered shots cleave a 2-subtile brick corridor
    const padX = b.dir === 'UP' || b.dir === 'DOWN' ? 11 : b.radius;
    const padY = b.dir === 'LEFT' || b.dir === 'RIGHT' ? 11 : b.radius;

    const minCol = Math.max(0, Math.floor((b.x - padX) / TILE_SIZE));
    const maxCol = Math.min(GRID_SIZE - 1, Math.floor((b.x + padX) / TILE_SIZE));
    const minRow = Math.max(0, Math.floor((b.y - padY) / TILE_SIZE));
    const maxRow = Math.min(GRID_SIZE - 1, Math.floor((b.y + padY) / TILE_SIZE));

    let hitWall = false;
    let hitSteel = false;
    let hitBrick = false;

    // First check exact bullet hitbox to verify real impact
    const coreMinCol = Math.max(0, Math.floor((b.x - b.radius) / TILE_SIZE));
    const coreMaxCol = Math.min(GRID_SIZE - 1, Math.floor((b.x + b.radius) / TILE_SIZE));
    const coreMinRow = Math.max(0, Math.floor((b.y - b.radius) / TILE_SIZE));
    const coreMaxRow = Math.min(GRID_SIZE - 1, Math.floor((b.y + b.radius) / TILE_SIZE));

    let coreHit = false;
    for (let r = coreMinRow; r <= coreMaxRow; r++) {
      for (let c = coreMinCol; c <= coreMaxCol; c++) {
        const t = this.grid[r][c];
        if (
          t === TileType.BRICK ||
          t === TileType.STEEL ||
          t === TileType.BASE
        ) {
          coreHit = true;
        }
      }
    }

    if (!coreHit) return false;

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const t = this.grid[r][c];
        if (t === TileType.BRICK) {
          this.grid[r][c] = TileType.EMPTY;
          hitWall = true;
          hitBrick = true;
          this.spawnDebris(c * TILE_SIZE + TILE_SIZE / 2, r * TILE_SIZE + TILE_SIZE / 2, '#C2593F');
        } else if (t === TileType.STEEL) {
          hitWall = true;
          if (b.power >= 2) {
            this.grid[r][c] = TileType.EMPTY;
            this.spawnDebris(c * TILE_SIZE + TILE_SIZE / 2, r * TILE_SIZE + TILE_SIZE / 2, '#94A3B8');
            hitBrick = true;
          } else {
            hitSteel = true;
          }
        } else if (t === TileType.BASE) {
          hitWall = true;
          this.destroyBase();
        }
      }
    }

    if (hitBrick) {
      this.spawnHitParticles(b.x, b.y, '#EA580C', 6);
      if (b.isPlayer) sound.playBrickHit();
    } else if (hitSteel) {
      this.spawnHitParticles(b.x, b.y, '#CBD5E1', 8);
      if (b.isPlayer) sound.playSteelHit();
    }

    return hitWall;
  }

  private destroyBase(): void {
    if (!this.baseAlive) return;
    this.baseAlive = false;
    this.grid[24][12] = TileType.BASE_DESTROYED;
    this.grid[24][13] = TileType.BASE_DESTROYED;
    this.grid[25][12] = TileType.BASE_DESTROYED;
    this.grid[25][13] = TileType.BASE_DESTROYED;
    this.spawnExplosion(13 * TILE_SIZE, 25 * TILE_SIZE, true);
    this.triggerShake(0.45, 9);
    sound.playExplosion(true);
  }

  private handleTankHit(tank: Tank, bullet: Bullet): void {
    if (tank.shieldTimer > 0) {
      this.spawnHitParticles(bullet.x, bullet.y, '#34D399', 8);
      if (bullet.isPlayer) sound.playSteelHit();
      return;
    }

    if (tank.isBonus && !tank.isPlayer) {
      tank.isBonus = false;
      this.spawnPowerUp();
    }

    tank.hp -= 1;
    if (tank.hp > 0) {
      this.spawnHitParticles(bullet.x, bullet.y, '#FBBF24', 10);
      sound.playSteelHit();
      return;
    }

    tank.alive = false;
    this.spawnExplosion(tank.x + tank.size / 2, tank.y + tank.size / 2, !tank.isPlayer);
    this.triggerShake(tank.isPlayer ? 0.35 : 0.16, tank.isPlayer ? 7 : 3.5);
    sound.playExplosion(tank.isPlayer);

    if (tank.isPlayer) {
      if (tank.playerIndex === 1) {
        this.p1Lives = Math.max(0, this.p1Lives - 1);
        this.p1Tier = 0;
        this.p1RespawnTimer = 1.25;
      } else {
        this.p2Lives = Math.max(0, this.p2Lives - 1);
        this.p2Tier = 0;
        this.p2RespawnTimer = 1.25;
      }
    } else if (tank.enemyKind) {
      const pts = ENEMY_STATS[tank.enemyKind].score;
      this.roundKills[tank.enemyKind] += 1;
      if (bullet.playerIndex === 2) {
        this.p2Score += pts;
      } else {
        this.p1Score += pts;
      }
      this.updateHighScore();
      this.floatingTexts.push({
        x: tank.x + tank.size / 2,
        y: tank.y + 8,
        text: `+${pts}`,
        color: '#FBBF24',
        life: 0.9,
        maxLife: 0.9,
      });
    }
  }

  private spawnPowerUp(): void {
    const kinds: PowerUpKind[] = [
      'STAR',
      'SHIELD',
      'FREEZE',
      'FORTRESS',
      'GRENADE',
      'LIFE',
    ];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const size = 32;

    // Pick a reachable tile not inside water/steel/base
    let px = 6 * TILE_SIZE;
    let py = 6 * TILE_SIZE;
    for (let attempt = 0; attempt < 25; attempt++) {
      const gx = 2 + Math.floor(Math.random() * (GRID_SIZE - 4));
      const gy = 2 + Math.floor(Math.random() * (GRID_SIZE - 6));
      const tile = this.grid[gy][gx];
      if (
        tile !== TileType.WATER &&
        tile !== TileType.STEEL &&
        tile !== TileType.BASE
      ) {
        px = gx * TILE_SIZE;
        py = gy * TILE_SIZE;
        break;
      }
    }

    this.powerUps.push({
      id: nextId('pow'),
      kind,
      x: px,
      y: py,
      size,
      ttl: 14,
      pulse: 0,
    });
  }

  private updatePowerUps(dt: number): void {
    for (const p of this.powerUps) {
      p.ttl -= dt;
      p.pulse += dt * 4;

      for (const tank of this.tanks) {
        if (!tank.isPlayer || !tank.alive) continue;
        if (
          tank.x < p.x + p.size &&
          tank.x + tank.size > p.x &&
          tank.y < p.y + p.size &&
          tank.y + tank.size > p.y
        ) {
          this.applyPowerUp(tank, p);
          p.ttl = -1;
          break;
        }
      }
    }
    this.powerUps = this.powerUps.filter((p) => p.ttl > 0);
  }

  private applyPowerUp(tank: Tank, p: PowerUpItem): void {
    sound.playPowerUp();

    const addPts = 500;
    if (tank.playerIndex === 2) {
      this.p2Score += addPts;
    } else {
      this.p1Score += addPts;
    }
    this.updateHighScore();

    this.floatingTexts.push({
      x: p.x + p.size / 2,
      y: p.y,
      text: POWERUP_LABELS[p.kind],
      color: '#34D399',
      life: 1.25,
      maxLife: 1.25,
    });

    switch (p.kind) {
      case 'STAR': {
        tank.tier = Math.min(3, tank.tier + 1);
        tank.speed = 148 + tank.tier * 6;
        tank.maxCooldown = Math.max(0.24, 0.38 - tank.tier * 0.04);
        if (tank.playerIndex === 1) this.p1Tier = tank.tier;
        else this.p2Tier = tank.tier;
        break;
      }
      case 'SHIELD': {
        tank.shieldTimer = 10;
        break;
      }
      case 'FREEZE': {
        this.freezeTimer = 8;
        break;
      }
      case 'FORTRESS': {
        this.fortressTimer = 15;
        applyBaseWall(this.grid, TileType.STEEL);
        break;
      }
      case 'GRENADE': {
        this.triggerShake(0.32, 6);
        sound.playExplosion(true);
        for (const e of this.tanks) {
          if (!e.isPlayer && e.alive && e.enemyKind) {
            e.alive = false;
            this.roundKills[e.enemyKind] += 1;
            const pts = ENEMY_STATS[e.enemyKind].score;
            if (tank.playerIndex === 2) this.p2Score += pts;
            else this.p1Score += pts;
            this.spawnExplosion(e.x + e.size / 2, e.y + e.size / 2, true);
          }
        }
        this.updateHighScore();
        break;
      }
      case 'LIFE': {
        if (tank.playerIndex === 2) this.p2Lives += 1;
        else this.p1Lives += 1;
        break;
      }
    }
  }

  private spawnExplosion(x: number, y: number, large: boolean): void {
    const count = large ? 22 : 12;
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: large ? 0.38 : 0.25,
      maxLife: large ? 0.38 : 0.25,
      size: large ? 38 : 22,
      color: '#F59E0B',
      kind: 'RING',
    });

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (large ? 60 : 40) + Math.random() * (large ? 150 : 90);
      const isSmoke = i % 3 === 0;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: (isSmoke ? 0.55 : 0.32) + Math.random() * 0.2,
        maxLife: isSmoke ? 0.65 : 0.45,
        size: isSmoke ? 7 + Math.random() * 6 : 3 + Math.random() * 3,
        color: isSmoke
          ? '#64748B'
          : Math.random() > 0.4
          ? '#FBBF24'
          : '#EF4444',
        kind: isSmoke ? 'SMOKE' : 'SPARK',
      });
    }
  }

  private spawnHitParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.2 + Math.random() * 0.12,
        maxLife: 0.32,
        size: 2.5 + Math.random() * 2,
        color,
        kind: 'SPARK',
      });
    }
  }

  private spawnDebris(x: number, y: number, color: string): void {
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 80;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.26 + Math.random() * 0.14,
        maxLife: 0.4,
        size: 4,
        color,
        kind: 'DEBRIS',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y -= 24 * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private triggerShake(duration: number, magnitude: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  public getHudSnapshot(): HudSnapshot {
    const p1Tank = this.tanks.find((t) => t.isPlayer && t.playerIndex === 1);
    const p2Tank = this.tanks.find((t) => t.isPlayer && t.playerIndex === 2);

    return {
      stageIndex: this.stageIndex,
      stageName: this.stageName,
      remainingQueue: this.enemyQueue.length,
      activeEnemies: this.tanks.filter((t) => !t.isPlayer && t.alive).length,
      totalEnemiesInStage: this.totalEnemiesInStage,
      highScore: this.highScore,
      freezeTimer: this.freezeTimer,
      fortressTimer: this.fortressTimer,
      baseAlive: this.baseAlive,
      p1: {
        active: true,
        lives: this.p1Lives,
        score: this.p1Score,
        tier: this.p1Tier,
        shieldTimer: p1Tank ? p1Tank.shieldTimer : 0,
        alive: Boolean(p1Tank?.alive),
      },
      p2: {
        active: this.mode === '2P',
        lives: this.p2Lives,
        score: this.p2Score,
        tier: this.p2Tier,
        shieldTimer: p2Tank ? p2Tank.shieldTimer : 0,
        alive: Boolean(p2Tank?.alive),
      },
      roundKills: { ...this.roundKills },
      victoryReason: this.victoryReason,
    };
  }
}
