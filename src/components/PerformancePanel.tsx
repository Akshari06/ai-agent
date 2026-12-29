import type {
  AccessibilityPreferences,
  AgentStatus,
  HeuristicType,
  SearchResult,
} from '../types/pathfinding';

interface PerformancePanelProps {
  searchResult: SearchResult | null;
  heuristic: HeuristicType;
  agentStatus: AgentStatus;
  preferences: AccessibilityPreferences;
}

export function PerformancePanel({
  searchResult,
  heuristic,
  agentStatus,
  preferences,
}: PerformancePanelProps) {
  const algorithmLabel =
    heuristic === 'manhattan'
      ? 'A* with Manhattan Heuristic'
      : 'A* with Euclidean Heuristic';

  let routeStatusText = 'Not searched yet';
  let routeStatusClass = 'text-slate-700';

  if (agentStatus === 'reached') {
    routeStatusText = 'Destination Reached';
    routeStatusClass = 'text-emerald-700';
  } else if (searchResult) {
    if (searchResult.found) {
      routeStatusText = 'Route Found';
      routeStatusClass = 'text-emerald-700';
    } else {
      routeStatusText = 'Route Not Found';
      routeStatusClass = 'text-red-700';
    }
  }

  let accessibilityText = 'Ready to check';
  let accessibilityClass = 'text-slate-700';
  if (agentStatus === 'unreachable' || (searchResult && !searchResult.found)) {
    accessibilityText = 'No accessible route available';
    accessibilityClass = 'text-red-700';
  } else if (searchResult?.found) {
    accessibilityText = preferences.avoidNarrowPassages
      ? 'Accessible (Avoids stairs & narrow passages)'
      : 'Accessible (Avoids stairs & obstacles)';
    accessibilityClass = 'text-emerald-700';
  }

  return (
    <section
      aria-label="Route Results"
      data-testid="route-results-section"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3"
    >
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Route Results</h3>
        <p className="text-xs text-slate-500">
          Summary from the latest accessible path calculation
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div
          data-testid="result-route-status"
          className="bg-slate-50 border border-slate-200 rounded-lg p-3"
        >
          <p className="text-[11px] font-medium text-slate-500">Route Status</p>
          <p className={`mt-1 text-sm font-bold ${routeStatusClass}`}>
            {routeStatusText}
          </p>
        </div>

        <div
          data-testid="result-total-steps"
          className="bg-slate-50 border border-slate-200 rounded-lg p-3"
        >
          <p className="text-[11px] font-medium text-slate-500">Total Steps</p>
          <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
            {searchResult?.found ? `${searchResult.pathLength} steps` : '—'}
          </p>
        </div>

        <div
          data-testid="result-explored-cells"
          className="bg-slate-50 border border-slate-200 rounded-lg p-3"
        >
          <p className="text-[11px] font-medium text-slate-500">Explored Cells</p>
          <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
            {searchResult ? `${searchResult.exploredNodes} cells` : '—'}
          </p>
        </div>

        <div
          data-testid="result-algorithm"
          className="bg-slate-50 border border-slate-200 rounded-lg p-3 sm:col-span-1 col-span-2"
        >
          <p className="text-[11px] font-medium text-slate-500">Selected Algorithm</p>
          <p className="mt-1 text-xs font-semibold text-slate-900">
            {algorithmLabel}
          </p>
        </div>

        <div
          data-testid="result-accessibility"
          className="bg-slate-50 border border-slate-200 rounded-lg p-3 col-span-2"
        >
          <p className="text-[11px] font-medium text-slate-500">Accessibility Status</p>
          <p className={`mt-1 text-xs font-semibold ${accessibilityClass}`}>
            {accessibilityText}
          </p>
        </div>
      </div>
    </section>
  );
}
