import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  advanceAgentOneStep,
  compareHeuristicsOnGrid,
  createLogEntry,
  detectBlockedPathCell,
  planAccessibleRoute,
} from './ai/agent';
import {
  cloneGrid,
  coordsEqual,
  createEmptyGrid,
  SAMPLE_BUILDINGS,
  validateCellEdit,
} from './ai/environment';
import { AgentLogPanel } from './components/AgentLogPanel';
import { BuildingGrid } from './components/BuildingGrid';
import { ComparisonView } from './components/ComparisonView';
import { GridLegend } from './components/GridLegend';
import { HowItWorksView } from './components/HowItWorksView';
import { Navbar } from './components/Navbar';
import { PerformancePanel } from './components/PerformancePanel';
import { PlannerControls } from './components/PlannerControls';
import type {
  AccessibilityPreferences,
  AgentStatus,
  CellType,
  Coord,
  EditTool,
  HeuristicType,
  LogEntry,
  NavTab,
  SearchResult,
  SpeedOption,
} from './types/pathfinding';

const STORAGE_KEY = 'accesspath_ai_settings_v1';

const SPEED_MS: Record<SpeedOption, number> = {
  slow: 450,
  normal: 220,
  fast: 90,
};

function loadSavedSettings(): {
  heuristic: HeuristicType;
  speed: SpeedOption;
  avoidNarrowPassages: boolean;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        heuristic: parsed.heuristic === 'euclidean' ? 'euclidean' : 'manhattan',
        speed:
          parsed.speed === 'slow' || parsed.speed === 'fast'
            ? parsed.speed
            : 'normal',
        avoidNarrowPassages:
          typeof parsed.avoidNarrowPassages === 'boolean'
            ? parsed.avoidNarrowPassages
            : true,
      };
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return {
    heuristic: 'manhattan',
    speed: 'normal',
    avoidNarrowPassages: true,
  };
}

export default function App() {
  const initialSettings = useMemo(() => loadSavedSettings(), []);
  const initialSample = SAMPLE_BUILDINGS[1]; // Building with Stairs & Ramps

  const [activeTab, setActiveTab] = useState<NavTab>('planner');
  const [selectedSampleId, setSelectedSampleId] = useState<string>(initialSample.id);
  const [grid, setGrid] = useState<CellType[][]>(() => cloneGrid(initialSample.grid));
  const [startPos, setStartPos] = useState<Coord>(initialSample.start);
  const [destinationPos, setDestinationPos] = useState<Coord>(initialSample.destination);
  const [agentPos, setAgentPos] = useState<Coord>(initialSample.start);

  const [heuristic, setHeuristic] = useState<HeuristicType>(initialSettings.heuristic);
  const [speed, setSpeed] = useState<SpeedOption>(initialSettings.speed);
  const [preferences, setPreferences] = useState<AccessibilityPreferences>({
    avoidNarrowPassages: initialSettings.avoidNarrowPassages,
  });

  const [activeTool, setActiveTool] = useState<EditTool>('obstacle');
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  const [logs, setLogs] = useState<LogEntry[]>(() => [
    createLogEntry(
      'I am checking the building layout.',
      `Loaded ${initialSample.name}.`,
      'info'
    ),
    createLogEntry(
      'I found the starting location.',
      `Start is at (${initialSample.start.row}, ${initialSample.start.col}).`,
      'info'
    ),
    createLogEntry(
      'I found the destination.',
      `Destination is at (${initialSample.destination.row}, ${initialSample.destination.col}).`,
      'info'
    ),
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          heuristic,
          speed,
          avoidNarrowPassages: preferences.avoidNarrowPassages,
        })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [heuristic, speed, preferences.avoidNarrowPassages]);

  const appendLogs = useCallback((entries: LogEntry[]) => {
    setLogs((prev) => [...entries, ...prev].slice(0, 60));
  }, []);

  // Fair Algorithm Comparison computed directly from the current grid & settings
  const [manualComparisonTick, setManualComparisonTick] = useState(0);
  const comparison = useMemo(() => {
    void manualComparisonTick;
    return compareHeuristicsOnGrid(grid, startPos, destinationPos, preferences);
  }, [grid, startPos, destinationPos, preferences, manualComparisonTick]);

  // Execute real A* pathfinding from the current origin toward destination
  const executePlan = useCallback(
    (
      targetGrid: CellType[][],
      originPos: Coord,
      targetDest: Coord,
      targetHeuristic: HeuristicType,
      targetPrefs: AccessibilityPreferences,
      options?: { isReplan?: boolean; autoStart?: boolean }
    ): SearchResult => {
      const { searchResult: result } = planAccessibleRoute(
        targetGrid,
        originPos,
        targetDest,
        targetHeuristic,
        targetPrefs
      );

      const newLogs: LogEntry[] = [];
      if (!options?.isReplan) {
        newLogs.push(
          createLogEntry(
            'I am checking the building layout.',
            `Observing the 12×12 building grid.`,
            'info'
          ),
          createLogEntry(
            'I am checking for stairs and obstacles.',
            targetPrefs.avoidNarrowPassages
              ? 'Avoiding stairs, obstacles, and narrow passages.'
              : 'Avoiding stairs and obstacles.',
            'info'
          ),
          createLogEntry(
            'I am searching for an accessible route.',
            targetHeuristic === 'manhattan'
              ? 'Using A* with Manhattan Heuristic.'
              : 'Using A* with Euclidean Heuristic.',
            'action'
          )
        );
      }

      if (result.found) {
        newLogs.push(
          createLogEntry(
            'Your accessible route is ready!',
            `Found a safe path in ${result.pathLength} steps (checked ${result.exploredNodes} cells).`,
            'success'
          )
        );
        setSearchResult(result);
        setStepIndex(0);
        setAgentStatus(options?.autoStart ? 'navigating' : 'ready');
      } else {
        newLogs.push(
          createLogEntry(
            'I could not find an accessible route.',
            'All accessible paths to the destination are blocked.',
            'error'
          )
        );
        setSearchResult(result);
        setStepIndex(0);
        setAgentStatus('unreachable');
      }

      appendLogs(newLogs);
      return result;
    },
    [appendLogs]
  );

  // Find Accessible Route button handler
  const handleFindRoute = useCallback(() => {
    setValidationMessage(null);
    if (activeTab !== 'planner') {
      setActiveTab('planner');
    }
    const origin = agentStatus === 'reached' ? startPos : agentPos;
    if (agentStatus === 'reached') {
      setAgentPos(startPos);
    }
    executePlan(grid, origin, destinationPos, heuristic, preferences, {
      autoStart: false,
    });
  }, [
    activeTab,
    agentPos,
    agentStatus,
    destinationPos,
    executePlan,
    grid,
    heuristic,
    preferences,
    startPos,
  ]);

  // Start Navigation button handler
  const handleStart = useCallback(() => {
    setValidationMessage(null);
    if (agentStatus === 'reached') {
      setAgentPos(startPos);
      executePlan(grid, startPos, destinationPos, heuristic, preferences, {
        autoStart: true,
      });
      return;
    }

    if (
      searchResult &&
      searchResult.found &&
      searchResult.path.length > 0 &&
      coordsEqual(searchResult.path[stepIndex] ?? agentPos, agentPos)
    ) {
      if (coordsEqual(agentPos, destinationPos)) {
        setAgentStatus('reached');
        return;
      }
      setAgentStatus('navigating');
      appendLogs([
        createLogEntry(
          'Moving along the accessible route.',
          `Following the ${searchResult.pathLength}-step path toward the destination.`,
          'action'
        ),
      ]);
      return;
    }

    executePlan(grid, agentPos, destinationPos, heuristic, preferences, {
      autoStart: true,
    });
  }, [
    agentPos,
    agentStatus,
    appendLogs,
    destinationPos,
    executePlan,
    grid,
    heuristic,
    preferences,
    searchResult,
    startPos,
    stepIndex,
  ]);

  const handlePause = useCallback(() => {
    if (agentStatus === 'navigating') {
      setAgentStatus('paused');
      appendLogs([
        createLogEntry(
          'Navigation paused.',
          `Waiting at (${agentPos.row}, ${agentPos.col}).`,
          'warning'
        ),
      ]);
    }
  }, [agentPos, agentStatus, appendLogs]);

  const handleResume = useCallback(() => {
    if (agentStatus === 'paused' && searchResult?.found) {
      setAgentStatus('navigating');
      appendLogs([
        createLogEntry(
          'Navigation resumed.',
          `Continuing from (${agentPos.row}, ${agentPos.col}).`,
          'action'
        ),
      ]);
    }
  }, [agentPos, agentStatus, appendLogs, searchResult]);

  const handleReset = useCallback(() => {
    setValidationMessage(null);
    setAgentPos(startPos);
    setStepIndex(0);
    setSearchResult(null);
    setAgentStatus('idle');
    appendLogs([
      createLogEntry(
        'Reset complete. Ready to plan a new route.',
        `Agent returned to Start (${startPos.row}, ${startPos.col}).`,
        'info'
      ),
    ]);
  }, [appendLogs, startPos]);

  // Step-by-step navigation loop
  const stateRef = useRef({
    grid,
    searchResult,
    stepIndex,
    destinationPos,
    preferences,
    heuristic,
  });
  stateRef.current = {
    grid,
    searchResult,
    stepIndex,
    destinationPos,
    preferences,
    heuristic,
  };

  useEffect(() => {
    if (agentStatus !== 'navigating') return;

    const timerId = window.setInterval(() => {
      const curr = stateRef.current;
      if (!curr.searchResult || !curr.searchResult.found) {
        setAgentStatus('unreachable');
        return;
      }

      // Check ahead on the route for newly added barriers
      const blockedAhead = detectBlockedPathCell(
        curr.grid,
        curr.searchResult.path,
        curr.stepIndex,
        curr.preferences
      );
      if (blockedAhead) {
        const currentPos = curr.searchResult.path[curr.stepIndex] ?? startPos;
        appendLogs([
          createLogEntry(
            'An obstacle is blocking my route. Finding another way.',
            `Blocked at (${blockedAhead.row}, ${blockedAhead.col}); recalculating from (${currentPos.row}, ${currentPos.col}).`,
            'warning'
          ),
        ]);
        executePlan(
          curr.grid,
          currentPos,
          curr.destinationPos,
          curr.heuristic,
          curr.preferences,
          { isReplan: true, autoStart: true }
        );
        return;
      }

      const stepOutcome = advanceAgentOneStep(
        curr.searchResult.path,
        curr.stepIndex,
        curr.destinationPos
      );

      setStepIndex(stepOutcome.nextIndex);
      setAgentPos(stepOutcome.nextPos);

      if (stepOutcome.reachedDestination) {
        setAgentStatus('reached');
        appendLogs([
          createLogEntry(
            'Destination reached successfully!',
            `Arrived safely at (${stepOutcome.nextPos.row}, ${stepOutcome.nextPos.col}).`,
            'success'
          ),
        ]);
      }
    }, SPEED_MS[speed]);

    return () => window.clearInterval(timerId);
  }, [agentStatus, speed, appendLogs, executePlan, startPos]);

  // Grid cell editing and dynamic obstacle replanning
  const handleCellInteract = useCallback(
    (coord: Coord) => {
      const validation = validateCellEdit(
        grid,
        coord,
        activeTool,
        startPos,
        destinationPos,
        agentPos,
        preferences
      );

      if (!validation.valid) {
        setValidationMessage(validation.reason ?? 'That cell cannot be changed.');
        return;
      }

      setValidationMessage(null);
      const nextGrid = cloneGrid(grid);

      let nextStart = startPos;
      let nextDest = destinationPos;

      if (activeTool === 'start') {
        if (coordsEqual(coord, startPos)) return;
        nextGrid[startPos.row][startPos.col] = 'corridor';
        nextGrid[coord.row][coord.col] = 'start';
        nextStart = coord;
        setGrid(nextGrid);
        setStartPos(nextStart);
        setAgentPos(nextStart);
        setStepIndex(0);

        appendLogs([
          createLogEntry(
            'I found the starting location.',
            `Start updated to (${coord.row}, ${coord.col}).`,
            'info'
          ),
        ]);

        if (searchResult !== null) {
          executePlan(nextGrid, nextStart, nextDest, heuristic, preferences, {
            autoStart: false,
          });
        } else {
          setAgentStatus('idle');
        }
        return;
      }

      if (activeTool === 'destination') {
        if (coordsEqual(coord, destinationPos)) return;
        nextGrid[destinationPos.row][destinationPos.col] = 'corridor';
        nextGrid[coord.row][coord.col] = 'destination';
        nextDest = coord;
        setGrid(nextGrid);
        setDestinationPos(nextDest);

        appendLogs([
          createLogEntry(
            'I found the destination.',
            `Destination updated to (${coord.row}, ${coord.col}).`,
            'info'
          ),
        ]);

        if (searchResult !== null) {
          const origin = agentStatus === 'reached' ? nextStart : agentPos;
          if (agentStatus === 'reached') setAgentPos(nextStart);
          executePlan(nextGrid, origin, nextDest, heuristic, preferences, {
            autoStart: agentStatus === 'navigating',
          });
        }
        return;
      }

      if (nextGrid[coord.row][coord.col] === activeTool) {
        return;
      }

      nextGrid[coord.row][coord.col] = activeTool;
      setGrid(nextGrid);

      // Dynamic obstacle handling if placed onto the active route
      if (searchResult && searchResult.found) {
        const blockedCell = detectBlockedPathCell(
          nextGrid,
          searchResult.path,
          stepIndex,
          preferences
        );

        if (blockedCell) {
          const wasNavigating = agentStatus === 'navigating';
          setAgentStatus('replanning');
          appendLogs([
            createLogEntry(
              'An obstacle is blocking my route. Finding another way.',
              `Cell (${blockedCell.row}, ${blockedCell.col}) blocked; recalculating from (${agentPos.row}, ${agentPos.col}).`,
              'warning'
            ),
          ]);
          executePlan(nextGrid, agentPos, destinationPos, heuristic, preferences, {
            isReplan: true,
            autoStart: wasNavigating,
          });
          return;
        }
      }

      // Recalculate if a route was already displayed so grid view stays accurate
      if (searchResult !== null && agentStatus !== 'reached') {
        executePlan(nextGrid, agentPos, destinationPos, heuristic, preferences, {
          autoStart: agentStatus === 'navigating',
        });
      }
    },
    [
      activeTool,
      agentPos,
      agentStatus,
      appendLogs,
      destinationPos,
      executePlan,
      grid,
      heuristic,
      preferences,
      searchResult,
      startPos,
      stepIndex,
    ]
  );

  // Sample layout loader
  const handleSelectSample = useCallback(
    (sampleId: string) => {
      const sample = SAMPLE_BUILDINGS.find((s) => s.id === sampleId);
      if (!sample) return;
      setValidationMessage(null);
      setSelectedSampleId(sample.id);
      setGrid(cloneGrid(sample.grid));
      setStartPos(sample.start);
      setDestinationPos(sample.destination);
      setAgentPos(sample.start);
      setStepIndex(0);
      setSearchResult(null);
      setAgentStatus('idle');
      appendLogs([
        createLogEntry(
          'I am checking the building layout.',
          `Loaded ${sample.name}.`,
          'info'
        ),
        createLogEntry(
          'I found the starting location.',
          `Start is at (${sample.start.row}, ${sample.start.col}).`,
          'info'
        ),
        createLogEntry(
          'I found the destination.',
          `Destination is at (${sample.destination.row}, ${sample.destination.col}).`,
          'info'
        ),
      ]);
    },
    [appendLogs]
  );

  const handleResetEmptyGrid = useCallback(() => {
    setValidationMessage(null);
    const empty = createEmptyGrid();
    const emptyStart = { row: 1, col: 1 };
    const emptyDest = { row: 10, col: 10 };
    setSelectedSampleId('custom');
    setGrid(empty);
    setStartPos(emptyStart);
    setDestinationPos(emptyDest);
    setAgentPos(emptyStart);
    setStepIndex(0);
    setSearchResult(null);
    setAgentStatus('idle');
    appendLogs([
      createLogEntry(
        'I am checking the building layout.',
        'Cleared the grid to an open 12×12 floor plan.',
        'info'
      ),
    ]);
  }, [appendLogs]);

  const handleChangeHeuristic = useCallback(
    (nextHeuristic: HeuristicType) => {
      setHeuristic(nextHeuristic);
      setValidationMessage(null);
      appendLogs([
        createLogEntry(
          nextHeuristic === 'manhattan'
            ? 'Switched to A* with Manhattan Heuristic.'
            : 'Switched to A* with Euclidean Heuristic.',
          'Ready to calculate routes with this algorithm.',
          'info'
        ),
      ]);
      if (searchResult !== null && agentStatus !== 'reached') {
        executePlan(grid, agentPos, destinationPos, nextHeuristic, preferences, {
          autoStart: agentStatus === 'navigating',
        });
      }
    },
    [
      agentPos,
      agentStatus,
      appendLogs,
      destinationPos,
      executePlan,
      grid,
      preferences,
      searchResult,
    ]
  );

  const handleToggleAvoidNarrow = useCallback(
    (avoid: boolean) => {
      const nextPrefs: AccessibilityPreferences = { avoidNarrowPassages: avoid };
      setPreferences(nextPrefs);
      setValidationMessage(null);
      appendLogs([
        createLogEntry(
          'I am checking for stairs and obstacles.',
          avoid
            ? 'Updated preference: avoiding narrow passages as well.'
            : 'Updated preference: narrow passages are allowed.',
          'info'
        ),
      ]);

      if (searchResult !== null && agentStatus !== 'reached') {
        executePlan(grid, agentPos, destinationPos, heuristic, nextPrefs, {
          autoStart: agentStatus === 'navigating',
        });
      }
    },
    [
      agentPos,
      agentStatus,
      appendLogs,
      destinationPos,
      executePlan,
      grid,
      heuristic,
      searchResult,
    ]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onFindRoute={handleFindRoute}
      />

      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Simple Home Header & 3-Section Overview */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                AccessPath AI
              </h1>
              <p className="text-sm font-medium text-teal-700 mt-0.5">
                Find an accessible route with your intelligent navigation agent.
              </p>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                This application helps wheelchair users find accessible routes while avoiding
                stairs and obstacles in a simulated building.
              </p>
            </div>

            {/* Quick 3-Section Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
              {[
                {
                  id: 'planner' as NavTab,
                  num: '1.',
                  title: 'Route Planner',
                  desc: 'Plan & watch the agent',
                },
                {
                  id: 'how-it-works' as NavTab,
                  num: '2.',
                  title: 'How It Works',
                  desc: 'Learn A* & AI concepts',
                },
                {
                  id: 'comparison' as NavTab,
                  num: '3.',
                  title: 'Algorithm Comparison',
                  desc: 'Compare heuristics',
                },
              ].map((sec) => {
                const isSelected = activeTab === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveTab(sec.id)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-teal-50 border-teal-500 text-teal-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <p className="text-xs font-semibold">
                      {sec.num} {sec.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{sec.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Friendly Validation & Status Alerts */}
        {validationMessage && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>{validationMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationMessage(null)}
              className="text-xs font-semibold text-amber-900 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {agentStatus === 'unreachable' && activeTab === 'planner' && (
          <div
            role="alert"
            data-testid="unreachable-alert"
            className="bg-red-50 border border-red-300 text-red-950 rounded-xl px-4 py-3 text-sm flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
            <span>
              <strong>No accessible route is possible:</strong> All paths between your start point
              and destination are blocked by stairs, obstacles, or narrow passages.
            </span>
          </div>
        )}

        {agentStatus === 'reached' && activeTab === 'planner' && (
          <div
            role="status"
            data-testid="reached-alert"
            className="bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-xl px-4 py-3 text-sm flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              <strong>Destination reached successfully!</strong> The agent arrived safely at (
              {destinationPos.row}, {destinationPos.col}) without crossing any stairs or obstacles.
            </span>
          </div>
        )}

        {/* SECTION 1: ROUTE PLANNER */}
        {activeTab === 'planner' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-4">
              <BuildingGrid
                grid={grid}
                startPos={startPos}
                destinationPos={destinationPos}
                agentPos={agentPos}
                path={searchResult?.found ? searchResult.path : []}
                exploredCoords={searchResult?.exploredCoords ?? []}
                showExplored={true}
                activeTool={activeTool}
                preferences={preferences}
                onCellInteract={handleCellInteract}
              />
              <GridLegend />
              <PerformancePanel
                searchResult={searchResult}
                heuristic={heuristic}
                agentStatus={agentStatus}
                preferences={preferences}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <PlannerControls
                heuristic={heuristic}
                speed={speed}
                preferences={preferences}
                agentStatus={agentStatus}
                activeTool={activeTool}
                selectedSampleId={selectedSampleId}
                startPos={startPos}
                destinationPos={destinationPos}
                hasPath={Boolean(searchResult?.found)}
                onChangeHeuristic={handleChangeHeuristic}
                onChangeSpeed={setSpeed}
                onToggleAvoidNarrow={handleToggleAvoidNarrow}
                onChangeTool={setActiveTool}
                onSelectSample={handleSelectSample}
                onResetEmptyGrid={handleResetEmptyGrid}
                onFindRoute={handleFindRoute}
                onStart={handleStart}
                onPause={handlePause}
                onResume={handleResume}
                onReset={handleReset}
              />

              <AgentLogPanel
                logs={logs}
                onClearLogs={() => setLogs([])}
              />
            </div>
          </div>
        )}

        {/* SECTION 2: HOW IT WORKS */}
        {activeTab === 'how-it-works' && <HowItWorksView />}

        {/* SECTION 3: ALGORITHM COMPARISON */}
        {activeTab === 'comparison' && (
          <ComparisonView
            comparison={comparison}
            startPos={startPos}
            destinationPos={destinationPos}
            preferences={preferences}
            onRunComparison={() => setManualComparisonTick((t) => t + 1)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>AccessPath AI — Intelligent Wheelchair-Accessible Route Planning Agent</span>
          <span>A* Search (Manhattan &amp; Euclidean)</span>
        </div>
      </footer>
    </div>
  );
}
