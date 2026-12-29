import { ArrowUpRight, Ban, Flag, MapPin, MoveVertical, Navigation, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type {
  AccessibilityPreferences,
  CellType,
  Coord,
  EditTool,
} from '../types/pathfinding';
import { coordKey, coordsEqual } from '../ai/environment';

interface BuildingGridProps {
  grid: CellType[][];
  startPos: Coord;
  destinationPos: Coord;
  agentPos: Coord;
  path: Coord[];
  exploredCoords: Coord[];
  showExplored: boolean;
  activeTool: EditTool;
  preferences: AccessibilityPreferences;
  onCellInteract: (coord: Coord) => void;
}

const TOOL_LABELS: Record<EditTool, string> = {
  start: 'Select Start Location',
  destination: 'Select Destination',
  obstacle: 'Place Obstacle',
  ramp: 'Place Ramp',
  elevator: 'Place Elevator',
  stairs: 'Place Stairs',
  narrow: 'Place Narrow Passage',
  corridor: 'Clear to Accessible Corridor',
};

export function BuildingGrid({
  grid,
  startPos,
  destinationPos,
  agentPos,
  path,
  exploredCoords,
  showExplored,
  activeTool,
  preferences,
  onCellInteract,
}: BuildingGridProps) {
  const [hoveredCoord, setHoveredCoord] = useState<Coord | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const pathSet = new Set(path.map(coordKey));
  const exploredSet = new Set(exploredCoords.map(coordKey));

  const getCellVisual = (row: number, col: number, cellType: CellType) => {
    const coord = { row, col };
    const key = coordKey(coord);
    const isAgent = coordsEqual(coord, agentPos);
    const isStart = coordsEqual(coord, startPos);
    const isDestination = coordsEqual(coord, destinationPos);
    const isOnPath = pathSet.has(key);
    const isExplored = showExplored && exploredSet.has(key);

    // Priority order for visual clarity:
    // 1. Agent's current position (Orange)
    // 2. Destination (Purple)
    // 3. Starting position (Blue)
    // 4. Final calculated route (Bright Green)
    // 5. Terrain cell types (Stairs=Red, Obstacle=Dark Grey, Ramp=Yellow, Elevator=Cyan, Narrow, Corridor=Green)
    if (isAgent) {
      return {
        className:
          'bg-orange-500 border-orange-600 text-white shadow-sm ring-2 ring-orange-300 z-10',
        label: 'Agent',
        shortCode: 'A',
        icon: <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />,
      };
    }

    if (isDestination) {
      return {
        className: 'bg-purple-600 border-purple-700 text-white shadow-xs',
        label: 'Destination',
        shortCode: 'D',
        icon: <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />,
      };
    }

    if (isStart) {
      return {
        className: 'bg-blue-600 border-blue-700 text-white shadow-xs',
        label: 'Start',
        shortCode: 'S',
        icon: <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />,
      };
    }

    if (isOnPath) {
      const terrainTag =
        cellType === 'ramp'
          ? 'R'
          : cellType === 'elevator'
          ? 'E'
          : cellType === 'narrow'
          ? 'N'
          : '';
      return {
        className: 'bg-green-400 border-green-600 text-green-950 font-semibold',
        label: `Calculated Route (${cellType})`,
        shortCode: terrainTag || '•',
        icon: null,
      };
    }

    switch (cellType) {
      case 'stairs':
        return {
          className: 'bg-red-600 border-red-700 text-white',
          label: 'Stairs (Inaccessible)',
          shortCode: 'T',
          icon: <Ban className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />,
        };
      case 'obstacle':
        return {
          className: 'bg-slate-700 border-slate-800 text-slate-100',
          label: 'Obstacle (Blocked)',
          shortCode: '#',
          icon: null,
        };
      case 'ramp':
        return {
          className: isExplored
            ? 'bg-yellow-300 border-teal-500 text-yellow-950 ring-1 ring-teal-400'
            : 'bg-yellow-300 border-yellow-500 text-yellow-950',
          label: 'Wheelchair Ramp (Accessible)',
          shortCode: 'R',
          icon: <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />,
        };
      case 'elevator':
        return {
          className: isExplored
            ? 'bg-cyan-400 border-teal-600 text-cyan-950 ring-1 ring-teal-500'
            : 'bg-cyan-400 border-cyan-600 text-cyan-950',
          label: 'Elevator (Accessible)',
          shortCode: 'E',
          icon: <MoveVertical className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />,
        };
      case 'narrow':
        return {
          className: preferences.avoidNarrowPassages
            ? 'bg-amber-100 border-amber-500 text-amber-900 opacity-90'
            : isExplored
            ? 'bg-amber-200 border-teal-500 text-amber-950'
            : 'bg-amber-100 border-amber-400 text-amber-900',
          label: preferences.avoidNarrowPassages
            ? 'Narrow Passage (Blocked by Preference)'
            : 'Narrow Passage (Accessible)',
          shortCode: 'N',
          icon: preferences.avoidNarrowPassages ? (
            <ShieldAlert className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
          ) : null,
        };
      case 'corridor':
      default:
        return {
          className: isExplored
            ? 'bg-teal-100 border-teal-400 text-teal-900'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100',
          label: isExplored ? 'Explored Corridor' : 'Accessible Corridor',
          shortCode: isExplored ? '·' : '',
          icon: null,
        };
    }
  };

  const hoveredType = hoveredCoord
    ? grid[hoveredCoord.row]?.[hoveredCoord.col] ?? 'corridor'
    : null;

  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-3 sm:p-5 shadow-xs select-none"
      onMouseLeave={() => {
        setIsDragging(false);
        setHoveredCoord(null);
      }}
      onMouseUp={() => setIsDragging(false)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            12 × 12 Building Accessibility Grid
          </h2>
          <p className="text-xs text-slate-600">
            Active tool: <span className="font-semibold text-teal-700">{TOOL_LABELS[activeTool]}</span>
            <span aria-hidden="true"> · </span>
            Click or drag on cells to edit layout
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
          {hoveredCoord
            ? `Cell (${hoveredCoord.row}, ${hoveredCoord.col}) · ${hoveredType}`
            : 'Hover a cell to inspect'}
        </div>
      </div>

      {/* Column header coordinates 0..11 */}
      <div className="pb-1">
        <div className="w-full max-w-[540px] mx-auto">
          <div className="grid grid-cols-[18px_repeat(12,minmax(0,1fr))] sm:grid-cols-[22px_repeat(12,minmax(0,1fr))] gap-0.5 sm:gap-1 mb-1">
            <div aria-hidden="true" />
            {Array.from({ length: grid.length }, (_, col) => (
              <div
                key={`col-${col}`}
                className="text-center text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-400"
              >
                {col}
              </div>
            ))}
          </div>

          <div
            role="grid"
            aria-label="12 by 12 Wheelchair Accessible Building Grid"
            data-testid="building-grid"
            className="flex flex-col gap-0.5 sm:gap-1"
          >
            {grid.map((rowCells, r) => (
              <div
                key={`row-${r}`}
                role="row"
                className="grid grid-cols-[18px_repeat(12,minmax(0,1fr))] sm:grid-cols-[22px_repeat(12,minmax(0,1fr))] gap-0.5 sm:gap-1 items-center"
              >
                <div className="text-right pr-1 text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-400">
                  {r}
                </div>
                {rowCells.map((cellType, c) => {
                  const visual = getCellVisual(r, c, cellType);
                  const isEndpointTool = activeTool === 'start' || activeTool === 'destination';
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      role="gridcell"
                      data-testid={`cell-${r}-${c}`}
                      data-cell-type={cellType}
                      aria-label={`Row ${r} Column ${c}: ${visual.label}`}
                      onMouseDown={() => {
                        if (!isEndpointTool) setIsDragging(true);
                        onCellInteract({ row: r, col: c });
                      }}
                      onMouseEnter={() => {
                        setHoveredCoord({ row: r, col: c });
                        if (isDragging && !isEndpointTool) {
                          onCellInteract({ row: r, col: c });
                        }
                      }}
                      className={`aspect-square w-full rounded sm:rounded-md border flex items-center justify-center text-[10px] sm:text-xs font-mono transition-transform duration-100 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-teal-700 ${visual.className}`}
                    >
                      {visual.icon ?? <span>{visual.shortCode}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
