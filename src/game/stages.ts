import { EnemyKind, StageDefinition, TileType } from './types';

export const GRID_SIZE = 26;
export const TILE_SIZE = 24;
export const CANVAS_SIZE = GRID_SIZE * TILE_SIZE; // 624px logical canvas
export const TANK_SIZE = 42; // fits smoothly inside 48px (2x2 tiles) corridors

// Legend for concise 13x13 macro-map authoring (each char expands to 2x2 sub-tiles)
// . = Empty, B = Brick, S = Steel, F = Forest, W = Water, I = Ice, H = HQ (handled explicitly)
const CHAR_TO_TILE: Record<string, TileType> = {
  '.': TileType.EMPTY,
  B: TileType.BRICK,
  S: TileType.STEEL,
  F: TileType.FOREST,
  W: TileType.WATER,
  I: TileType.ICE,
};

function buildGridFrom13x13(rows: string[]): TileType[][] {
  const grid: TileType[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => TileType.EMPTY)
  );

  for (let r = 0; r < 13; r++) {
    const row = rows[r] ?? '.............';
    for (let c = 0; c < 13; c++) {
      const ch = row[c] ?? '.';
      const tile = CHAR_TO_TILE[ch] ?? TileType.EMPTY;
      grid[r * 2][c * 2] = tile;
      grid[r * 2][c * 2 + 1] = tile;
      grid[r * 2 + 1][c * 2] = tile;
      grid[r * 2 + 1][c * 2 + 1] = tile;
    }
  }

  // Clear critical spawn areas (Top-left, Top-center, Top-right, P1, P2)
  const clear2x2 = (gx: number, gy: number) => {
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        if (grid[gy + dy]?.[gx + dx] !== undefined) {
          grid[gy + dy][gx + dx] = TileType.EMPTY;
        }
      }
    }
  };

  clear2x2(0, 0);   // Enemy spawn L
  clear2x2(12, 0);  // Enemy spawn C
  clear2x2(24, 0);  // Enemy spawn R
  clear2x2(8, 24);  // P1 spawn
  clear2x2(16, 24); // P2 spawn

  // Place HQ (Eagle Base) at (12, 24)..(13, 25)
  grid[24][12] = TileType.BASE;
  grid[24][13] = TileType.BASE;
  grid[25][12] = TileType.BASE;
  grid[25][13] = TileType.BASE;

  // Build standard 1-subtile brick fortress around HQ
  applyBaseWall(grid, TileType.BRICK);

  return grid;
}

export function applyBaseWall(grid: TileType[][], material: TileType): void {
  const wallCoords: Array<[number, number]> = [
    [11, 23],
    [12, 23],
    [13, 23],
    [14, 23],
    [11, 24],
    [11, 25],
    [14, 24],
    [14, 25],
  ];
  for (const [x, y] of wallCoords) {
    if (grid[y]?.[x] !== TileType.BASE && grid[y]?.[x] !== TileType.BASE_DESTROYED) {
      grid[y][x] = material;
    }
  }
}

function makeWave(
  scout: number,
  assault: number,
  heavy: number,
  titan: number
): EnemyKind[] {
  const list: EnemyKind[] = [];
  const total = scout + assault + heavy + titan;
  const counts = { SCOUT: scout, ASSAULT: assault, HEAVY: heavy, TITAN: titan };
  const order: EnemyKind[] = ['SCOUT', 'ASSAULT', 'HEAVY', 'TITAN'];
  let idx = 0;
  while (list.length < total) {
    const kind = order[idx % order.length];
    if (counts[kind] > 0) {
      list.push(kind);
      counts[kind]--;
    }
    idx++;
  }
  return list;
}

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    name: '第一关 · 铁壁前沿',
    subtitle: '标准红砖巷战，熟悉地形破坏与掩护',
    grid: buildGridFrom13x13([
      '.B.B.B.B.B.B.',
      '.B.B.B.B.B.B.',
      '.B.B.BSB.B.B.',
      '.B.B.....B.B.',
      '....B.S.B....',
      'F.B..BBB..B.F',
      'FB..B.S.B..BF',
      '..B.B...B.B..',
      '.B.B.BBB.B.B.',
      '.B.B.B.B.B.B.',
      '.B.........B.',
      '.....BBB.....',
      '....P...P....',
    ]),
    enemies: makeWave(8, 6, 4, 2),
  },
  {
    id: 2,
    name: '第二关 · 河谷防线',
    subtitle: '跨河火力封锁与冰面机动走廊',
    grid: buildGridFrom13x13([
      '..B...B...B..',
      '.BSB.B.B.BSB.',
      '.B...B.B...B.',
      'WW.II.S.II.WW',
      'WW.II...II.WW',
      '.B.FF.B.FF.B.',
      '.B..B.S.B..B.',
      'S..B.....B..S',
      '.B.B.BBB.B.B.',
      '.B...B.B...B.',
      '.BFB.....BFB.',
      '.....BBB.....',
      '.............',
    ]),
    enemies: makeWave(6, 7, 5, 2),
  },
  {
    id: 3,
    name: '第三关 · 迷雾丛林',
    subtitle: '茂密林区遮蔽视野，警惕侧翼偷袭',
    grid: buildGridFrom13x13([
      '.F.B..S..B.F.',
      '.FFB.B.B.BFF.',
      '.F..B...B..F.',
      'B.FF.BSB.FF.B',
      'B.FF.....FF.B',
      '..B.WW.WW.B..',
      '.S..B...B..S.',
      '.B.FF.B.FF.B.',
      '.B.F..B..F.B.',
      '.B...B.B...B.',
      'F.B.......B.F',
      '.....BBB.....',
      '.............',
    ]),
    enemies: makeWave(5, 7, 5, 3),
  },
  {
    id: 4,
    name: '第四关 · 钢铁要塞',
    subtitle: '重装钢墙工事，收集星星提升穿甲火力',
    grid: buildGridFrom13x13([
      '.S.B.....B.S.',
      '.B.S.BSB.S.B.',
      '.....B.B.....',
      'BS.B..S..B.SB',
      '.B.S.III.S.B.',
      '.B..B...B..B.',
      'S.B.S.B.S.B.S',
      '.B..B...B..B.',
      '.B.F.BBB.F.B.',
      '.B.F.....F.B.',
      'S.B.......B.S',
      '.....BBB.....',
      '.............',
    ]),
    enemies: makeWave(4, 6, 6, 4),
  },
  {
    id: 5,
    name: '第五关 · 终极决战',
    subtitle: '全兵种协同压境，死守指挥部最后防线',
    grid: buildGridFrom13x13([
      '.B.S..B..S.B.',
      '.B.B.S.S.B.B.',
      'WW..II.II..WW',
      '.F.B.BBB.B.F.',
      '.FS..S.S..SF.',
      'B..B.....B..B',
      'S.B.FF.FF.B.S',
      'B..B.S.S.B..B',
      '.B..B...B..B.',
      '.BS.B.B.B.SB.',
      '.B.........B.',
      '.....BBB.....',
      '.............',
    ]),
    enemies: makeWave(3, 6, 6, 5),
  },
];

export function cloneStageGrid(stageIndex: number): TileType[][] {
  const safeIdx = ((stageIndex % STAGES.length) + STAGES.length) % STAGES.length;
  return STAGES[safeIdx].grid.map((row) => [...row]);
}
