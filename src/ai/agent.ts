import type {
  AccessibilityPreferences,
  CellType,
  ComparisonMetrics,
  Coord,
  EnvironmentPerception,
  HeuristicType,
  LogEntry,
  SearchResult,
} from '../types/pathfinding';
import { runAStarSearch } from './astar';
import {
  computeEnvironmentFingerprint,
  coordsEqual,
  isCellTraversable,
} from './environment';

/**
 * A. PERCEPTION COMPONENT
 * Scans the 2D building grid and extracts agent position, destination,
 * accessible vs inaccessible cells, and obstacle locations.
 */
export function perceiveEnvironment(
  grid: CellType[][],
  agentPos: Coord,
  startPos: Coord,
  destinationPos: Coord,
  preferences: AccessibilityPreferences
): EnvironmentPerception {
  let accessibleCount = 0;
  let obstacleCount = 0;
  let stairsCount = 0;
  let rampCount = 0;
  let elevatorCount = 0;
  let narrowCount = 0;
  const inaccessibleCoords: Coord[] = [];
  const obstacleCoords: Coord[] = [];

  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      const cell = grid[row][col];
      const coord = { row, col };

      if (isCellTraversable(cell, preferences)) {
        accessibleCount += 1;
      } else {
        inaccessibleCoords.push(coord);
      }

      if (cell === 'obstacle') {
        obstacleCount += 1;
        obstacleCoords.push(coord);
      } else if (cell === 'stairs') {
        stairsCount += 1;
      } else if (cell === 'ramp') {
        rampCount += 1;
      } else if (cell === 'elevator') {
        elevatorCount += 1;
      } else if (cell === 'narrow') {
        narrowCount += 1;
      }
    }
  }

  return {
    agentPos,
    startPos,
    destinationPos,
    totalCells: grid.length * (grid[0]?.length ?? 0),
    accessibleCount,
    obstacleCount,
    stairsCount,
    rampCount,
    elevatorCount,
    narrowCount,
    inaccessibleCoords,
    obstacleCoords,
  };
}

/**
 * B. DECISION MAKING & C. PATH PLANNING COMPONENT
 * Applies accessibility preferences, selects the configured heuristic,
 * and invokes A* Search from the agent's current position toward destination.
 */
export function planAccessibleRoute(
  grid: CellType[][],
  fromPos: Coord,
  destinationPos: Coord,
  heuristic: HeuristicType,
  preferences: AccessibilityPreferences
): {
  perception: EnvironmentPerception;
  searchResult: SearchResult;
} {
  const perception = perceiveEnvironment(
    grid,
    fromPos,
    fromPos,
    destinationPos,
    preferences
  );

  const searchResult = runAStarSearch(
    grid,
    fromPos,
    destinationPos,
    heuristic,
    preferences
  );

  return { perception, searchResult };
}

/**
 * D. ACTION COMPONENT
 * Advances the agent by one step along the planned path and detects goal arrival.
 */
export function advanceAgentOneStep(
  path: Coord[],
  currentStepIndex: number,
  destinationPos: Coord
): {
  nextIndex: number;
  nextPos: Coord;
  reachedDestination: boolean;
} {
  if (path.length === 0 || currentStepIndex >= path.length - 1) {
    const fallbackPos = path[path.length - 1] ?? destinationPos;
    return {
      nextIndex: Math.max(0, path.length - 1),
      nextPos: fallbackPos,
      reachedDestination: coordsEqual(fallbackPos, destinationPos),
    };
  }

  const nextIndex = currentStepIndex + 1;
  const nextPos = path[nextIndex];
  const reachedDestination =
    coordsEqual(nextPos, destinationPos) || nextIndex >= path.length - 1;

  return {
    nextIndex,
    nextPos,
    reachedDestination,
  };
}

/**
 * E. REPLANNING / OBSTACLE DETECTION COMPONENT
 * Checks whether any remaining cell on the agent's active route (ahead of current index)
 * has become inaccessible (e.g., new obstacle, stairs, or blocked narrow passage).
 */
export function detectBlockedPathCell(
  grid: CellType[][],
  activePath: Coord[],
  currentStepIndex: number,
  preferences: AccessibilityPreferences
): Coord | null {
  if (activePath.length === 0) return null;

  for (let i = currentStepIndex + 1; i < activePath.length; i++) {
    const step = activePath[i];
    const cellType = grid[step.row]?.[step.col];
    if (!cellType || !isCellTraversable(cellType, preferences)) {
      return step;
    }
  }
  return null;
}

/**
 * Runs both Manhattan and Euclidean A* searches independently on the exact same
 * grid, start, destination, and accessibility rules for fair comparison.
 */
export function compareHeuristicsOnGrid(
  grid: CellType[][],
  startPos: Coord,
  destinationPos: Coord,
  preferences: AccessibilityPreferences
): ComparisonMetrics {
  const manhattan = runAStarSearch(
    grid,
    startPos,
    destinationPos,
    'manhattan',
    preferences
  );

  const euclidean = runAStarSearch(
    grid,
    startPos,
    destinationPos,
    'euclidean',
    preferences
  );

  let fewerNodesWinner: ComparisonMetrics['fewerNodesWinner'] = 'tie';
  if (manhattan.exploredNodes < euclidean.exploredNodes) {
    fewerNodesWinner = 'manhattan';
  } else if (euclidean.exploredNodes < manhattan.exploredNodes) {
    fewerNodesWinner = 'euclidean';
  }

  return {
    manhattan,
    euclidean,
    fewerNodesWinner,
    gridFingerprint: computeEnvironmentFingerprint(
      grid,
      startPos,
      destinationPos,
      preferences
    ),
  };
}

let logCounter = 0;

export function createLogEntry(
  event: string,
  detail: string,
  kind: LogEntry['kind'] = 'info'
): LogEntry {
  logCounter += 1;
  const now = new Date();
  const timestamp = now.toTimeString().slice(0, 8);
  return {
    id: `log-${Date.now()}-${logCounter}`,
    timestamp,
    event,
    detail,
    kind,
  };
}
