export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type GameMode = '1P' | '2P';
export type Difficulty = 'STANDARD' | 'VETERAN';

export type Direction = 'UP' | 'RIGHT' | 'DOWN' | 'LEFT';

export enum TileType {
  EMPTY = 0,
  BRICK = 1,
  STEEL = 2,
  FOREST = 3,
  WATER = 4,
  ICE = 5,
  BASE = 6,
  BASE_DESTROYED = 7,
}

export type EnemyKind = 'SCOUT' | 'ASSAULT' | 'HEAVY' | 'TITAN';

export type PowerUpKind =
  | 'STAR'
  | 'SHIELD'
  | 'FREEZE'
  | 'FORTRESS'
  | 'GRENADE'
  | 'LIFE';

export interface Tank {
  id: string;
  isPlayer: boolean;
  playerIndex?: 1 | 2;
  enemyKind?: EnemyKind;
  x: number;
  y: number;
  size: number;
  dir: Direction;
  speed: number;
  hp: number;
  maxHp: number;
  tier: number; // 0..3 for player weapons
  cooldown: number;
  maxCooldown: number;
  shieldTimer: number;
  isBonus?: boolean;
  recoil: number;
  treadOffset: number;
  aiTimer: number;
  aiFireTimer: number;
  spawnFlash: number;
  alive: boolean;
}

export interface Bullet {
  id: string;
  ownerId: string;
  isPlayer: boolean;
  playerIndex?: 1 | 2;
  x: number;
  y: number;
  dir: Direction;
  speed: number;
  radius: number;
  power: number; // >=2 can destroy steel
  alive: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface PowerUpItem {
  id: string;
  kind: PowerUpKind;
  x: number;
  y: number;
  size: number;
  ttl: number;
  pulse: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'SPARK' | 'SMOKE' | 'DEBRIS' | 'RING';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface StageDefinition {
  id: number;
  name: string;
  subtitle: string;
  grid: TileType[][]; // 26x26
  enemies: EnemyKind[];
}

export interface PlayerHudState {
  active: boolean;
  lives: number;
  score: number;
  tier: number;
  shieldTimer: number;
  alive: boolean;
}

export interface RoundKills {
  SCOUT: number;
  ASSAULT: number;
  HEAVY: number;
  TITAN: number;
}

export interface HudSnapshot {
  stageIndex: number;
  stageName: string;
  remainingQueue: number;
  activeEnemies: number;
  totalEnemiesInStage: number;
  highScore: number;
  freezeTimer: number;
  fortressTimer: number;
  baseAlive: boolean;
  p1: PlayerHudState;
  p2: PlayerHudState;
  roundKills: RoundKills;
  victoryReason: 'CLEARED' | 'BASE_DESTROYED' | 'OUT_OF_LIVES' | null;
}

export interface InputState {
  p1Up: boolean;
  p1Down: boolean;
  p1Left: boolean;
  p1Right: boolean;
  p1Fire: boolean;
  p2Up: boolean;
  p2Down: boolean;
  p2Left: boolean;
  p2Right: boolean;
  p2Fire: boolean;
}
