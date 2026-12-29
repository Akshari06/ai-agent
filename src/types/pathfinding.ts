export type CellType =
  | 'corridor'
  | 'start'
  | 'destination'
  | 'ramp'
  | 'elevator'
  | 'stairs'
  | 'obstacle'
  | 'narrow';

export interface Coord {
  row: number;
  col: number;
}

export type HeuristicType = 'manhattan' | 'euclidean';

export type AgentStatus =
  | 'idle'
  | 'planning'
  | 'ready'
  | 'navigating'
  | 'paused'
  | 'replanning'
  | 'reached'
  | 'unreachable';

export type SpeedOption = 'slow' | 'normal' | 'fast';

export type NavTab = 'planner' | 'how-it-works' | 'comparison';

export type EditTool =
  | 'start'
  | 'destination'
  | 'obstacle'
  | 'ramp'
  | 'elevator'
  | 'stairs'
  | 'narrow'
  | 'corridor';

export interface AccessibilityPreferences {
  avoidNarrowPassages: boolean;
}

export interface SearchResult {
  heuristic: HeuristicType;
  found: boolean;
  path: Coord[];
  pathLength: number;
  exploredNodes: number;
  generatedNodes: number;
  exploredCoords: Coord[];
  executionTimeMs: number;
}

export interface ComparisonMetrics {
  manhattan: SearchResult;
  euclidean: SearchResult;
  fewerNodesWinner: 'manhattan' | 'euclidean' | 'tie';
  gridFingerprint: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  event: string;
  detail: string;
  kind: 'info' | 'action' | 'warning' | 'success' | 'error';
}

export interface SampleBuilding {
  id: string;
  name: string;
  description: string;
  grid: CellType[][];
  start: Coord;
  destination: Coord;
}

export interface EnvironmentPerception {
  agentPos: Coord;
  startPos: Coord;
  destinationPos: Coord;
  totalCells: number;
  accessibleCount: number;
  obstacleCount: number;
  stairsCount: number;
  rampCount: number;
  elevatorCount: number;
  narrowCount: number;
  inaccessibleCoords: Coord[];
  obstacleCoords: Coord[];
}
