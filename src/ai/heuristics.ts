import type { Coord, HeuristicType } from '../types/pathfinding';

/**
 * Manhattan Distance Heuristic
 * Formula: h(n) = |x1 - x2| + |y1 - y2|
 * Admissible and consistent for 4-directional grid movement with uniform cost 1.
 */
export function manhattanHeuristic(a: Coord, b: Coord): number {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

/**
 * Euclidean Distance Heuristic
 * Formula: h(n) = sqrt((x1 - x2)^2 + (y1 - y2)^2)
 * Admissible for 4-directional grid movement because straight-line distance
 * never overestimates orthogonal step distance, though it is less informed
 * than Manhattan on 4-directional grids.
 */
export function euclideanHeuristic(a: Coord, b: Coord): number {
  const dx = a.col - b.col;
  const dy = a.row - b.row;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Returns the selected heuristic function independently.
 */
export function getHeuristicFn(type: HeuristicType): (a: Coord, b: Coord) => number {
  return type === 'manhattan' ? manhattanHeuristic : euclideanHeuristic;
}
