import type {
  AccessibilityPreferences,
  CellType,
  Coord,
  HeuristicType,
  SearchResult,
} from '../types/pathfinding';
import {
  coordKey,
  coordsEqual,
  getTraversableNeighbors,
  isCellTraversable,
  isWithinBounds,
  UNIFORM_STEP_COST,
} from './environment';
import { getHeuristicFn } from './heuristics';

interface AStarNode {
  coord: Coord;
  key: string;
  g: number;
  h: number;
  f: number;
  parentKey: string | null;
}

const EPSILON = 1e-9;

/**
 * Consistent deterministic comparator for A* Open Set tie-breaking.
 * Applied identically for both Manhattan and Euclidean searches:
 * 1. Lower f(n) = g(n) + h(n)
 * 2. Lower h(n) (prefers nodes closer to the destination on f-ties)
 * 3. Lower row index, then lower col index (deterministic spatial tie-break)
 */
function compareNodes(a: AStarNode, b: AStarNode): number {
  const fDiff = a.f - b.f;
  if (Math.abs(fDiff) > EPSILON) {
    return fDiff;
  }
  const hDiff = a.h - b.h;
  if (Math.abs(hDiff) > EPSILON) {
    return hDiff;
  }
  if (a.coord.row !== b.coord.row) {
    return a.coord.row - b.coord.row;
  }
  return a.coord.col - b.coord.col;
}

/**
 * Executes the A* Search algorithm on the 2D building grid.
 *
 * Evaluates f(n) = g(n) + h(n) where:
 *  - g(n): exact step cost from start to cell n (uniform cost = 1 per cardinal step)
 *  - h(n): heuristic estimate from cell n to destination (Manhattan or Euclidean)
 *
 * Uses explicit Open Set, Closed Set, and parent pointers for path reconstruction.
 */
export function runAStarSearch(
  grid: CellType[][],
  start: Coord,
  destination: Coord,
  heuristicType: HeuristicType,
  preferences: AccessibilityPreferences
): SearchResult {
  const t0 = performance.now();
  const heuristicFn = getHeuristicFn(heuristicType);

  // Guard invalid bounds or identical endpoints or blocked endpoints
  if (
    !isWithinBounds(start, grid.length) ||
    !isWithinBounds(destination, grid.length) ||
    !isCellTraversable(grid[start.row][start.col], preferences) ||
    !isCellTraversable(grid[destination.row][destination.col], preferences)
  ) {
    return {
      heuristic: heuristicType,
      found: false,
      path: [],
      pathLength: 0,
      exploredNodes: 0,
      generatedNodes: 0,
      exploredCoords: [],
      executionTimeMs: Number((performance.now() - t0).toFixed(4)),
    };
  }

  if (coordsEqual(start, destination)) {
    return {
      heuristic: heuristicType,
      found: true,
      path: [start],
      pathLength: 0,
      exploredNodes: 1,
      generatedNodes: 1,
      exploredCoords: [start],
      executionTimeMs: Number((performance.now() - t0).toFixed(4)),
    };
  }

  // Open set holds frontier nodes awaiting expansion; Closed set records expanded keys
  const openSet = new Map<string, AStarNode>();
  const closedSet = new Set<string>();
  const allNodes = new Map<string, AStarNode>();

  const startKey = coordKey(start);
  const startH = heuristicFn(start, destination);
  const startNode: AStarNode = {
    coord: start,
    key: startKey,
    g: 0,
    h: startH,
    f: startH,
    parentKey: null,
  };

  openSet.set(startKey, startNode);
  allNodes.set(startKey, startNode);

  const exploredCoords: Coord[] = [];
  let generatedNodes = 1; // Start node generated

  while (openSet.size > 0) {
    // Select node in openSet with lowest f(n) using consistent tie-breaking
    let current: AStarNode | null = null;
    for (const candidate of openSet.values()) {
      if (current === null || compareNodes(candidate, current) < 0) {
        current = candidate;
      }
    }

    if (!current) break;

    openSet.delete(current.key);
    closedSet.add(current.key);
    exploredCoords.push(current.coord);

    // Goal test upon expansion
    if (coordsEqual(current.coord, destination)) {
      const path = reconstructPath(allNodes, current.key);
      return {
        heuristic: heuristicType,
        found: true,
        path,
        pathLength: Math.max(0, path.length - 1),
        exploredNodes: exploredCoords.length,
        generatedNodes,
        exploredCoords,
        executionTimeMs: Number((performance.now() - t0).toFixed(4)),
      };
    }

    // Expand 4-directional accessible neighbors
    const neighbors = getTraversableNeighbors(grid, current.coord, preferences);
    for (const neighborCoord of neighbors) {
      const neighborKey = coordKey(neighborCoord);
      if (closedSet.has(neighborKey)) {
        continue;
      }

      const tentativeG = current.g + UNIFORM_STEP_COST;
      const existing = openSet.get(neighborKey);

      if (!existing) {
        const h = heuristicFn(neighborCoord, destination);
        const nextNode: AStarNode = {
          coord: neighborCoord,
          key: neighborKey,
          g: tentativeG,
          h,
          f: tentativeG + h,
          parentKey: current.key,
        };
        openSet.set(neighborKey, nextNode);
        allNodes.set(neighborKey, nextNode);
        generatedNodes += 1;
      } else if (tentativeG < existing.g) {
        // Found a strictly shorter path to this frontier node
        existing.g = tentativeG;
        existing.f = tentativeG + existing.h;
        existing.parentKey = current.key;
        allNodes.set(neighborKey, existing);
      }
    }
  }

  // Open set exhausted: no accessible route exists
  return {
    heuristic: heuristicType,
    found: false,
    path: [],
    pathLength: 0,
    exploredNodes: exploredCoords.length,
    generatedNodes,
    exploredCoords,
    executionTimeMs: Number((performance.now() - t0).toFixed(4)),
  };
}

/**
 * Reconstructs the path from start to destination using parent references.
 */
function reconstructPath(
  allNodes: Map<string, AStarNode>,
  goalKey: string
): Coord[] {
  const path: Coord[] = [];
  let cursorKey: string | null = goalKey;
  while (cursorKey !== null) {
    const node = allNodes.get(cursorKey);
    if (!node) break;
    path.push(node.coord);
    cursorKey = node.parentKey;
  }
  path.reverse();
  return path;
}
