export function HowItWorksView() {
  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-xl font-bold text-slate-900">
          How AccessPath AI Works
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
          A beginner-friendly guide to how an intelligent AI agent plans wheelchair-accessible
          routes inside a building using A* Search.
        </p>

        {/* Simple Visual 4-Step Diagram: What the Agent Does */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            What Does the AccessPath AI Agent Do?
          </h3>
          <p className="text-sm text-slate-600 mb-4 max-w-3xl">
            Think of the agent as a smart indoor navigation helper. Every time you ask for a route,
            it follows four clear steps:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                num: '1',
                title: 'Look at the Building',
                desc: 'Finds your Start point, Destination, ramps, elevators, stairs, and obstacles on the 12×12 map.',
              },
              {
                num: '2',
                title: 'Apply Accessibility Rules',
                desc: 'Marks stairs and obstacles as blocked. Checks your preference on narrow passages.',
              },
              {
                num: '3',
                title: 'Search with A*',
                desc: 'Tests promising 4-direction paths (up, down, left, right) to find the shortest safe route.',
              },
              {
                num: '4',
                title: 'Move & Re-Check',
                desc: 'Follows the route step by step and automatically finds a new path if an obstacle appears.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="bg-slate-50 border border-slate-200 rounded-lg p-3.5"
              >
                <p className="text-xs font-semibold text-teal-700">Step {item.num}</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{item.title}</p>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Concept Cards with Small Examples & Simple Diagrams */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. What is an AI Agent? */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            1. What is an AI Agent?
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            An AI agent is a program that observes its surroundings, makes decisions toward a
            goal, and takes actions on its own. For example, a thermostat senses room temperature
            and turns heating on or off. Here, our agent observes a building map and drives a
            wheelchair marker safely to your destination.
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between text-xs font-medium text-slate-700">
            <span>Observe Grid</span>
            <span aria-hidden="true" className="text-teal-700">→</span>
            <span>Decide Route</span>
            <span aria-hidden="true" className="text-teal-700">→</span>
            <span>Take Action</span>
          </div>
        </article>

        {/* 2. What is A* Search? */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            2. What is A* Search?
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            A* (pronounced “A-star”) is a smart shortest-path algorithm. Instead of wandering
            blindly in every direction, it scores each cell by adding how far it has walked so far
            plus an estimate of how far is left to the goal.
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
            <p className="text-xs font-mono font-semibold text-slate-900">
              f(n) = g(n) + h(n)
            </p>
            <p className="text-xs text-slate-600">
              Total Score = Steps taken from Start + Estimated steps left to Destination
            </p>
          </div>
        </article>

        {/* 3. What is Manhattan Heuristic? */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              3. What is Manhattan Heuristic?
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Manhattan distance counts horizontal and vertical grid steps—like walking around city
              blocks where you cannot cut diagonally through buildings. For example, moving 3 cells
              right and 4 cells down gives <span className="font-mono font-semibold">3 + 4 = 7</span> steps.
            </p>
          </div>

          {/* Simple 4x4 SVG Diagram for Manhattan Steps */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center gap-4">
            <svg
              viewBox="0 0 120 120"
              className="w-24 h-24 shrink-0"
              aria-label="Manhattan distance L-shaped grid steps diagram"
            >
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 28 + 4}
                    y={r * 28 + 4}
                    width="24"
                    height="24"
                    rx="4"
                    fill="#ffffff"
                    stroke="#cbd5e1"
                    strokeWidth="1.5"
                  />
                ))
              )}
              {/* Path along grid edges */}
              <path
                d="M 16 16 L 100 16 L 100 100"
                fill="none"
                stroke="#0d9488"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="16" r="6" fill="#2563eb" />
              <circle cx="100" cy="100" r="6" fill="#9333ea" />
            </svg>
            <div className="text-xs space-y-1">
              <p className="font-mono font-semibold text-slate-900">
                h(n) = |x1 - x2| + |y1 - y2|
              </p>
              <p className="text-slate-600 leading-snug">
                Matches 4-direction movement closely, helping A* skip cells that point away from
                the destination.
              </p>
            </div>
          </div>
        </article>

        {/* 4. What is Euclidean Heuristic? */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              4. What is Euclidean Heuristic?
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Euclidean distance measures the straight-line distance (“as the crow flies”) between
              two cells. For 3 cells right and 4 cells down, the straight line is{' '}
              <span className="font-mono font-semibold">√(3² + 4²) = 5</span>. Because a wheelchair
              on our grid cannot move diagonally, this slightly underestimates real steps.
            </p>
          </div>

          {/* Simple 4x4 SVG Diagram for Euclidean Straight Line */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center gap-4">
            <svg
              viewBox="0 0 120 120"
              className="w-24 h-24 shrink-0"
              aria-label="Euclidean straight-line distance diagram"
            >
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 28 + 4}
                    y={r * 28 + 4}
                    width="24"
                    height="24"
                    rx="4"
                    fill="#ffffff"
                    stroke="#cbd5e1"
                    strokeWidth="1.5"
                  />
                ))
              )}
              <line
                x1="16"
                y1="16"
                x2="100"
                y2="100"
                stroke="#0284c7"
                strokeWidth="4"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              <circle cx="16" cy="16" r="6" fill="#2563eb" />
              <circle cx="100" cy="100" r="6" fill="#9333ea" />
            </svg>
            <div className="text-xs space-y-1">
              <p className="font-mono font-semibold text-slate-900">
                h(n) = sqrt((x1 - x2)² + (y1 - y2)²)
              </p>
              <p className="text-slate-600 leading-snug">
                Still guarantees the shortest accessible path, though it often inspects a few extra
                neighboring cells.
              </p>
            </div>
          </div>
        </article>
      </div>

      {/* 5. How Obstacle Avoidance & Dynamic Replanning Work */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
        <h3 className="text-base font-semibold text-slate-900">
          5. How Does Obstacle Avoidance Work?
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600 leading-relaxed">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900 text-xs">
              Static Barriers (Before Moving)
            </p>
            <p className="text-xs text-slate-600">
              Stairs (red) and obstacles (dark grey) are never wheelchair-accessible, so A* skips
              them automatically and routes around through corridors, yellow ramps, or cyan
              elevators. If you enable “Avoid narrow passages”, narrow doorways are skipped too.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900 text-xs">
              Dynamic Obstacles (While Moving)
            </p>
            <p className="text-xs text-slate-600">
              If you place a new obstacle directly onto the bright green route while the agent is
              navigating, the agent detects the blockage, stops moving, runs A* again from its
              current cell, and follows the new safe detour if one exists.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
