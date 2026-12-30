import {
  Pause,
  Play,
  RotateCcw,
  Route,
  StepForward,
} from 'lucide-react';
import type {
  AccessibilityPreferences,
  AgentStatus,
  Coord,
  EditTool,
  HeuristicType,
  SpeedOption,
} from '../types/pathfinding';
import { SAMPLE_BUILDINGS } from '../ai/environment';

interface PlannerControlsProps {
  heuristic: HeuristicType;
  speed: SpeedOption;
  preferences: AccessibilityPreferences;
  agentStatus: AgentStatus;
  activeTool: EditTool;
  selectedSampleId: string;
  startPos: Coord;
  destinationPos: Coord;
  hasPath: boolean;
  onChangeHeuristic: (h: HeuristicType) => void;
  onChangeSpeed: (s: SpeedOption) => void;
  onToggleAvoidNarrow: (avoid: boolean) => void;
  onChangeTool: (tool: EditTool) => void;
  onSelectSample: (sampleId: string) => void;
  onResetEmptyGrid: () => void;
  onFindRoute: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

const FEATURE_TOOLS: { id: EditTool; label: string; colorDot: string }[] = [
  { id: 'obstacle', label: 'Obstacle', colorDot: 'bg-slate-700' },
  { id: 'stairs', label: 'Stairs', colorDot: 'bg-red-600' },
  { id: 'ramp', label: 'Ramp', colorDot: 'bg-yellow-400' },
  { id: 'elevator', label: 'Elevator', colorDot: 'bg-cyan-400' },
  { id: 'narrow', label: 'Narrow', colorDot: 'bg-amber-100 border border-amber-500' },
  { id: 'corridor', label: 'Corridor', colorDot: 'bg-emerald-300' },
];

const ALGORITHM_EXPLANATIONS: Record<HeuristicType, string> = {
  manhattan:
    'Measures distance using only horizontal and vertical steps, like walking along city blocks. Ideal for 4-direction indoor grids.',
  euclidean:
    'Estimates straight-line distance directly toward the destination. Still finds the shortest accessible path, though it may check more cells.',
};

export function PlannerControls({
  heuristic,
  speed,
  preferences,
  agentStatus,
  activeTool,
  selectedSampleId,
  startPos,
  destinationPos,
  hasPath,
  onChangeHeuristic,
  onChangeSpeed,
  onToggleAvoidNarrow,
  onChangeTool,
  onSelectSample,
  onResetEmptyGrid,
  onFindRoute,
  onStart,
  onPause,
  onResume,
  onReset,
}: PlannerControlsProps) {
  const isNavigating = agentStatus === 'navigating';
  const isPaused = agentStatus === 'paused';

  return (
    <section
      aria-label="Route Planner Controls"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-5"
    >
      {/* Beginner 5-Step Quick Guide */}
      <div className="bg-teal-50/60 border border-teal-200 rounded-lg p-3.5">
        <h3 className="text-xs font-semibold text-teal-900 mb-2">
          How to Use the Route Planner
        </h3>
        <ol className="text-xs text-slate-700 space-y-1 list-decimal list-inside">
          <li>Step 1: Select your starting point.</li>
          <li>Step 2: Select your destination.</li>
          <li>Step 3: Choose your preferred algorithm.</li>
          <li>Step 4: Click Find Accessible Route.</li>
          <li>Step 5: Click Start Navigation to watch the agent move.</li>
        </ol>
      </div>

      {/* Step 1 & Step 2: Start Location, Destination & Building Features */}
      <div className="space-y-3">
        <div>
          <span className="block text-xs font-semibold text-slate-800 mb-2">
            1. Set Start &amp; Destination (click on the grid)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeTool('start')}
              aria-pressed={activeTool === 'start'}
              className={`flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                activeTool === 'start'
                  ? 'bg-blue-600 text-white border-blue-700'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-xs shrink-0 ${
                    activeTool === 'start' ? 'bg-white' : 'bg-blue-600'
                  }`}
                />
                <span className="truncate">Start Location</span>
              </span>
              <span className="font-mono text-[11px] opacity-85 shrink-0">
                ({startPos.row},{startPos.col})
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTool('destination')}
              aria-pressed={activeTool === 'destination'}
              className={`flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                activeTool === 'destination'
                  ? 'bg-purple-600 text-white border-purple-700'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-xs shrink-0 ${
                    activeTool === 'destination' ? 'bg-white' : 'bg-purple-600'
                  }`}
                />
                <span className="truncate">Destination</span>
              </span>
              <span className="font-mono text-[11px] opacity-85 shrink-0">
                ({destinationPos.row},{destinationPos.col})
              </span>
            </button>
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-800 mb-2">
            2. Place Building Features (optional)
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {FEATURE_TOOLS.map((tool) => {
              const isSelected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onChangeTool(tool.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-xs shrink-0 ${tool.colorDot}`}
                  />
                  <span className="truncate">{tool.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ready-made Sample Layouts & Accessibility Preference */}
      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label
              htmlFor="sample-layout-select"
              className="block text-xs font-semibold text-slate-800"
            >
              Sample Building Layout
            </label>
            <button
              type="button"
              onClick={onResetEmptyGrid}
              className="text-xs font-medium text-teal-700 hover:underline"
            >
              Clear Grid
            </button>
          </div>
          <select
            id="sample-layout-select"
            value={selectedSampleId}
            onChange={(e) => onSelectSample(e.target.value)}
            className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-2 focus:outline-teal-600"
          >
            {SAMPLE_BUILDINGS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
            {selectedSampleId === 'custom' && (
              <option value="custom">Custom Empty 12×12 Layout</option>
            )}
          </select>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-800 mb-1.5">
            Accessibility Preference
          </span>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer bg-slate-50 border border-slate-200 rounded-lg p-2.5">
            <input
              type="checkbox"
              checked={preferences.avoidNarrowPassages}
              onChange={(e) => onToggleAvoidNarrow(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
            />
            <span>
              <span className="font-medium text-slate-900">Avoid narrow passages</span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Stairs and obstacles are always avoided. Enable this to skip narrow corridors too.
              </span>
            </span>
          </label>
        </div>
      </div>

      {/* Step 3: Simplified Algorithm & Speed Selection */}
      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div>
          <label
            htmlFor="algorithm-select"
            className="block text-xs font-semibold text-slate-800 mb-1"
          >
            3. Choose Algorithm
          </label>
          <select
            id="algorithm-select"
            value={heuristic}
            onChange={(e) => onChangeHeuristic(e.target.value as HeuristicType)}
            className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-2 focus:outline-teal-600"
          >
            <option value="manhattan">A* with Manhattan Heuristic</option>
            <option value="euclidean">A* with Euclidean Heuristic</option>
          </select>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            {ALGORITHM_EXPLANATIONS[heuristic]}
          </p>
        </div>

        <div>
          <label
            htmlFor="speed-select"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Agent Movement Speed
          </label>
          <select
            id="speed-select"
            value={speed}
            onChange={(e) => onChangeSpeed(e.target.value as SpeedOption)}
            className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-2 focus:outline-teal-600"
          >
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
          </select>
        </div>
      </div>

      {/* Step 4 & Step 5: Main Action Buttons */}
      <div className="pt-3 border-t border-slate-100 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onFindRoute}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Route className="w-4 h-4" aria-hidden="true" />
            <span>Find Accessible Route</span>
          </button>

          <button
            type="button"
            onClick={onStart}
            disabled={isNavigating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Start Navigation</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {isNavigating && (
            <button
              type="button"
              onClick={onPause}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pause</span>
            </button>
          )}

          {isPaused && hasPath && (
            <button
              type="button"
              onClick={onResume}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <StepForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Resume</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  );
}
