import { Play } from 'lucide-react';
import type {
  AccessibilityPreferences,
  ComparisonMetrics,
  Coord,
} from '../types/pathfinding';

interface ComparisonViewProps {
  comparison: ComparisonMetrics;
  startPos: Coord;
  destinationPos: Coord;
  preferences: AccessibilityPreferences;
  onRunComparison: () => void;
}

export function ComparisonView({
  comparison,
  startPos,
  destinationPos,
  preferences,
  onRunComparison,
}: ComparisonViewProps) {
  const { manhattan, euclidean, fewerNodesWinner } = comparison;

  const maxExplored = Math.max(
    1,
    manhattan.exploredNodes,
    euclidean.exploredNodes
  );
  const maxGenerated = Math.max(
    1,
    manhattan.generatedNodes,
    euclidean.generatedNodes
  );
  const maxPath = Math.max(1, manhattan.pathLength, euclidean.pathLength);
  const maxTime = Math.max(
    0.001,
    manhattan.executionTimeMs,
    euclidean.executionTimeMs
  );

  const chartGroups = [
    {
      label: 'Explored Cells',
      mValue: manhattan.exploredNodes,
      eValue: euclidean.exploredNodes,
      mDisplay: `${manhattan.exploredNodes} cells`,
      eDisplay: `${euclidean.exploredNodes} cells`,
      max: maxExplored,
    },
    {
      label: 'Generated Nodes',
      mValue: manhattan.generatedNodes,
      eValue: euclidean.generatedNodes,
      mDisplay: String(manhattan.generatedNodes),
      eDisplay: String(euclidean.generatedNodes),
      max: maxGenerated,
    },
    {
      label: 'Total Path Steps',
      mValue: manhattan.pathLength,
      eValue: euclidean.pathLength,
      mDisplay: manhattan.found ? `${manhattan.pathLength} steps` : 'No route',
      eDisplay: euclidean.found ? `${euclidean.pathLength} steps` : 'No route',
      max: maxPath,
    },
    {
      label: 'Execution Time (ms)',
      mValue: manhattan.executionTimeMs,
      eValue: euclidean.executionTimeMs,
      mDisplay: `${manhattan.executionTimeMs.toFixed(3)} ms`,
      eDisplay: `${euclidean.executionTimeMs.toFixed(3)} ms`,
      max: maxTime,
    },
  ];

  const getAnalysisSummary = () => {
    if (!manhattan.found && !euclidean.found) {
      return 'Neither algorithm found an accessible route on this building layout because all valid paths between Start and Destination are blocked.';
    }

    if (fewerNodesWinner === 'manhattan') {
      const diff = euclidean.exploredNodes - manhattan.exploredNodes;
      return `On this building layout, A* with Manhattan Heuristic explored fewer cells (${manhattan.exploredNodes} vs ${euclidean.exploredNodes} — ${diff} fewer cells checked). Because movement only goes up, down, left, and right, Manhattan distance gives a closer estimate than straight-line Euclidean distance. Both still find the exact same shortest path length (${manhattan.pathLength} steps), and exact results always depend on the layout.`;
    }

    if (fewerNodesWinner === 'euclidean') {
      const diff = manhattan.exploredNodes - euclidean.exploredNodes;
      return `On this building layout, A* with Euclidean Heuristic explored fewer cells (${euclidean.exploredNodes} vs ${manhattan.exploredNodes} — ${diff} fewer cells) due to how tie-breaking interacted with surrounding obstacles. Neither heuristic is guaranteed to be faster on every possible layout.`;
    }

    return `On this building layout, both algorithms explored the exact same number of cells (${manhattan.exploredNodes}) and found the same shortest route (${manhattan.pathLength} steps).`;
  };

  return (
    <div className="space-y-6">
      {/* Header & Trigger */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Algorithm Comparison
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Runs both A* heuristics on the exact same building layout from Start{' '}
            <span className="font-mono text-slate-800">
              ({startPos.row}, {startPos.col})
            </span>{' '}
            to Destination{' '}
            <span className="font-mono text-slate-800">
              ({destinationPos.row}, {destinationPos.col})
            </span>{' '}
            · Narrow passages:{' '}
            <span className="font-medium text-slate-800">
              {preferences.avoidNarrowPassages ? 'Avoided' : 'Allowed'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onRunComparison}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          <span>Compare Both Algorithms</span>
        </button>
      </div>

      {/* Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">
            Side-by-Side Results
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table
            data-testid="comparison-table"
            className="w-full text-left border-collapse text-sm"
          >
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Algorithm</th>
                <th className="py-3 px-4 text-right">Route Found</th>
                <th className="py-3 px-4 text-right">Total Steps</th>
                <th className="py-3 px-4 text-right">Explored Cells</th>
                <th className="py-3 px-4 text-right">Generated Nodes</th>
                <th className="py-3 px-5 text-right">Time (ms)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50/70">
                <td className="py-3.5 px-5 font-semibold text-slate-900">
                  A* with Manhattan Heuristic
                  <span className="block text-xs font-normal font-mono text-slate-500">
                    h(n) = |x1 - x2| + |y1 - y2|
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <span
                    className={
                      manhattan.found
                        ? 'text-emerald-700 font-semibold'
                        : 'text-red-700 font-semibold'
                    }
                  >
                    {manhattan.found ? 'Yes' : 'No'}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {manhattan.found ? `${manhattan.pathLength} steps` : '—'}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-teal-700">
                  {manhattan.exploredNodes}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {manhattan.generatedNodes}
                </td>
                <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-900">
                  {manhattan.executionTimeMs.toFixed(4)}
                </td>
              </tr>

              <tr className="hover:bg-slate-50/70">
                <td className="py-3.5 px-5 font-semibold text-slate-900">
                  A* with Euclidean Heuristic
                  <span className="block text-xs font-normal font-mono text-slate-500">
                    h(n) = sqrt((x1 - x2)² + (y1 - y2)²)
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <span
                    className={
                      euclidean.found
                        ? 'text-emerald-700 font-semibold'
                        : 'text-red-700 font-semibold'
                    }
                  >
                    {euclidean.found ? 'Yes' : 'No'}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {euclidean.found ? `${euclidean.pathLength} steps` : '—'}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-sky-700">
                  {euclidean.exploredNodes}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {euclidean.generatedNodes}
                </td>
                <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-900">
                  {euclidean.executionTimeMs.toFixed(4)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Bar Chart & Simple Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Visual Comparison
            </h3>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-teal-600" aria-hidden="true" />
                <span>Manhattan</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-sky-600" aria-hidden="true" />
                <span>Euclidean</span>
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {chartGroups.map((group) => {
              const mPct = Math.max(4, Math.round((group.mValue / group.max) * 100));
              const ePct = Math.max(4, Math.round((group.eValue / group.max) * 100));
              return (
                <div key={group.label} className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-700">
                    {group.label}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <span className="w-20 text-[11px] text-slate-500 shrink-0">
                        Manhattan
                      </span>
                      <div className="flex-1 bg-slate-100 rounded-md h-5 overflow-hidden">
                        <div
                          className="h-full bg-teal-600 rounded-md transition-all duration-300"
                          style={{ width: `${mPct}%` }}
                        />
                      </div>
                      <span className="w-24 text-right text-xs font-mono tabular-nums text-slate-900 shrink-0">
                        {group.mDisplay}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="w-20 text-[11px] text-slate-500 shrink-0">
                        Euclidean
                      </span>
                      <div className="flex-1 bg-slate-100 rounded-md h-5 overflow-hidden">
                        <div
                          className="h-full bg-sky-600 rounded-md transition-all duration-300"
                          style={{ width: `${ePct}%` }}
                        />
                      </div>
                      <span className="w-24 text-right text-xs font-mono tabular-nums text-slate-900 shrink-0">
                        {group.eDisplay}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Which One Explored Fewer Cells?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {getAnalysisSummary()}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Fair Test Rules:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Exact same 12×12 building layout, Start, and Destination.</li>
              <li>4-direction movement only (up, down, left, right).</li>
              <li>Every accessible cell has the same step cost of 1.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
