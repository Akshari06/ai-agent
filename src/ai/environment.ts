import type {
  AccessibilityPreferences,
  CellType,
  Coord,
  SampleBuilding,
} from '../types/pathfinding';

export const GRID_SIZE = 12;

/**
 * Uniform movement cost for every traversable cell.
 * Kept strictly at 1 so Manhattan vs Euclidean comparisons remain fair.
 */
export const UNIFORM_STEP_COST = 1;

/**
 * Four-directional movement offsets only: Up, Right, Down, Left.
 * Diagonal movement is strictly disallowed.
 */
export const CARDINAL_DIRECTIONS: readonly Coord[] = [
  { row: -1, col: 0 }, // Up
  { row: 0, col: 1 },  // Right
  { row: 1, col: 0 },  // Down
  { row: 0, col: -1 }, // Left
];

export function coordsEqual(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function coordKey(c: Coord): string {
  return `${c.row},${c.col}`;
}

export function isWithinBounds(c: Coord, size = GRID_SIZE): boolean {
  return c.row >= 0 && c.row < size && c.col >= 0 && c.col < size;
}

/**
 * Evaluates wheelchair accessibility rules for a single cell type.
 * - corridor, start, destination, ramp, elevator: traversable
 * - stairs, obstacle: never traversable
 * - narrow: traversable only when avoidNarrowPassages is false
 */
export function isCellTraversable(
  cellType: CellType,
  preferences: AccessibilityPreferences
): boolean {
  switch (cellType) {
    case 'corridor':
    case 'start':
    case 'destination':
    case 'ramp':
    case 'elevator':
      return true;
    case 'stairs':
    case 'obstacle':
      return false;
    case 'narrow':
      return !preferences.avoidNarrowPassages;
  }
}

/**
 * Returns valid 4-directional traversable neighbor coordinates.
 */
export function getTraversableNeighbors(
  grid: CellType[][],
  coord: Coord,
  preferences: AccessibilityPreferences
): Coord[] {
  const neighbors: Coord[] = [];
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  for (const dir of CARDINAL_DIRECTIONS) {
    const nextRow = coord.row + dir.row;
    const nextCol = coord.col + dir.col;
    if (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols) {
      const cell = grid[nextRow][nextCol];
      if (isCellTraversable(cell, preferences)) {
        neighbors.push({ row: nextRow, col: nextCol });
      }
    }
  }
  return neighbors;
}

export function cloneGrid(grid: CellType[][]): CellType[][] {
  return grid.map((row) => [...row]);
}

export function createEmptyGrid(size = GRID_SIZE): CellType[][] {
  const grid: CellType[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 'corridor' as CellType)
  );
  grid[1][1] = 'start';
  grid[size - 2][size - 2] = 'destination';
  return grid;
}

/**
 * Helper to build a 12x12 grid from an ASCII floorplan map for clarity and maintainability.
 * Legend:
 *  . = corridor
 *  S = start
 *  D = destination
 *  R = ramp
 *  E = elevator
 *  T = stairs (inaccessible)
 *  # = obstacle
 *  N = narrow passage
 */
function parseBlueprint(lines: string[]): {
  grid: CellType[][];
  start: Coord;
  destination: Coord;
} {
  const charMap: Record<string, CellType> = {
    '.': 'corridor',
    S: 'start',
    D: 'destination',
    R: 'ramp',
    E: 'elevator',
    T: 'stairs',
    '#': 'obstacle',
    N: 'narrow',
  };

  let start: Coord = { row: 0, col: 0 };
  let destination: Coord = { row: GRID_SIZE - 1, col: GRID_SIZE - 1 };

  const grid: CellType[][] = lines.map((line, r) =>
    line.split('').map((ch, c) => {
      const type = charMap[ch] ?? 'corridor';
      if (type === 'start') start = { row: r, col: c };
      if (type === 'destination') destination = { row: r, col: c };
      return type;
    })
  );

  return { grid, start, destination };
}

/**
 * Three curated 12x12 wheelchair-accessible building sample environments.
 */
export const SAMPLE_BUILDINGS: SampleBuilding[] = [
  (() => {
    const { grid, start, destination } = parseBlueprint([
      '............',
      '.S..#.......',
      '....#...###.',
      '....#.......',
      '..###..#....',
      '.......#....',
      '....####..#.',
      '..........#.',
      '.####.....#.',
      '......#.....',
      '......#...D.',
      '............',
    ]);
    return {
      id: 'simple-corridor',
      name: '1. Simple Corridor Building',
      description:
        'Open hallway layout with interior partition walls and clear corridor detours.',
      grid,
      start,
      destination,
    };
  })(),
  (() => {
    const { grid, start, destination } = parseBlueprint([
      '............',
      '.S....#.....',
      '......#..R..',
      '.###TTT###..',
      '..........#.',
      '..N..###..#.',
      '..#.......#.',
      '..#..TTT....',
      '..#..#E#..#.',
      '.....#.#..#.',
      '..R.......D.',
      '............',
    ]);
    return {
      id: 'stairs-and-ramps',
      name: '2. Building with Stairs & Ramps',
      description:
        'Central staircases block the direct path, requiring wheelchair routing via ramps, elevator access, or a narrow passage.',
      grid,
      start,
      destination,
    };
  })(),
  (() => {
    const { grid, start, destination } = parseBlueprint([
      '.S..#.......',
      '....#..###..',
      '..R.#....N..',
      '##..###..#..',
      '....T....#..',
      '.#..T.E..#..',
      '.#..###..##.',
      '.#.......R..',
      '.####.TT.#..',
      '......#..#..',
      '..N...#...D.',
      '............',
    ]);
    return {
      id: 'multi-obstacle',
      name: '3. Multi-Obstacle & Alternative Routes',
      description:
        'Complex multi-wing floorplan with obstacles, stairs, ramps, elevator, and competing detours for heuristic comparison.',
      grid,
      start,
      destination,
    };
  })(),
];

export interface GridEditValidation {
  valid: boolean;
  reason?: string;
}

/**
 * Validates user grid edits so invariants always hold:
 * - Start and Destination cannot occupy the same cell.
 * - Inaccessible cells (stairs, obstacle, or narrow when avoided) cannot be Start or Destination.
 * - Cannot place an obstacle/stairs directly on Start, Destination, or the active Agent cell.
 */
export function validateCellEdit(
  grid: CellType[][],
  coord: Coord,
  tool: CellType,
  startPos: Coord,
  destinationPos: Coord,
  agentPos: Coord,
  preferences: AccessibilityPreferences
): GridEditValidation {
  if (!isWithinBounds(coord, grid.length)) {
    return { valid: false, reason: 'Selected coordinates are outside the 12×12 grid.' };
  }

  const currentType = grid[coord.row][coord.col];

  if (tool === 'start') {
    if (coordsEqual(coord, destinationPos)) {
      return {
        valid: false,
        reason: 'Start and Destination cannot occupy the same cell.',
      };
    }
    if (!isCellTraversable(currentType, preferences) && currentType !== 'start') {
      return {
        valid: false,
        reason: `Cannot place Start on an inaccessible ${currentType} cell.`,
      };
    }
    return { valid: true };
  }

  if (tool === 'destination') {
    if (coordsEqual(coord, startPos)) {
      return {
        valid: false,
        reason: 'Destination and Start cannot occupy the same cell.',
      };
    }
    if (!isCellTraversable(currentType, preferences) && currentType !== 'destination') {
      return {
        valid: false,
        reason: `Cannot place Destination on an inaccessible ${currentType} cell.`,
      };
    }
    return { valid: true };
  }

  // Replacing Start or Destination directly with another terrain tool is disallowed; move Start/Destination first
  if (coordsEqual(coord, startPos)) {
    return {
      valid: false,
      reason: 'Move the Start position to another cell before changing this cell type.',
    };
  }
  if (coordsEqual(coord, destinationPos)) {
    return {
      valid: false,
      reason: 'Move the Destination to another cell before changing this cell type.',
    };
  }

  // Prevent placing an inaccessible cell directly under the agent's current location
  if (
    coordsEqual(coord, agentPos) &&
    !isCellTraversable(tool, preferences)
  ) {
    return {
      valid: false,
      reason: 'Cannot place an inaccessible cell directly on the agent’s current position.',
    };
  }

  return { valid: true };
}

/**
 * Generates a deterministic string fingerprint of the grid + accessibility preferences
 * to verify fair comparisons and detect stale search results.
 */
export function computeEnvironmentFingerprint(
  grid: CellType[][],
  start: Coord,
  destination: Coord,
  preferences: AccessibilityPreferences
): string {
  const rowsStr = grid.map((r) => r.join(',')).join('|');
  return `${start.row},${start.col}->${destination.row},${destination.col}|narrow:${preferences.avoidNarrowPassages}|${rowsStr}`;
}
