import test from 'node:test';
import assert from 'node:assert/strict';
import { manhattanHeuristic, euclideanHeuristic } from './heuristics';
import {
  cloneGrid,
  createEmptyGrid,
  GRID_SIZE,
  isCellTraversable,
  SAMPLE_BUILDINGS,
  validateCellEdit,
} from './environment';
import { runAStarSearch } from './astar';
import {
  advanceAgentOneStep,
  compareHeuristicsOnGrid,
  detectBlockedPathCell,
  planAccessibleRoute,
} from './agent';

test('heuristics compute exact Manhattan and Euclidean distances', () => {
  const a = { row: 1, col: 2 };
  const b = { row: 4, col: 6 };
  assert.equal(manhattanHeuristic(a, b), 7);
  assert.equal(euclideanHeuristic(a, b), 5);
  assert.equal(manhattanHeuristic(a, a), 0);
  assert.equal(euclideanHeuristic(a, a), 0);
});

test('accessibility rules block stairs, obstacles, and conditionally narrow passages', () => {
  assert.equal(isCellTraversable('corridor', { avoidNarrowPassages: true }), true);
  assert.equal(isCellTraversable('ramp', { avoidNarrowPassages: true }), true);
  assert.equal(isCellTraversable('elevator', { avoidNarrowPassages: true }), true);
  assert.equal(isCellTraversable('stairs', { avoidNarrowPassages: false }), false);
  assert.equal(isCellTraversable('obstacle', { avoidNarrowPassages: false }), false);
  assert.equal(isCellTraversable('narrow', { avoidNarrowPassages: true }), false);
  assert.equal(isCellTraversable('narrow', { avoidNarrowPassages: false }), true);
});

test('A* uses 4-directional movement only and avoids stairs/obstacles', () => {
  const grid = createEmptyGrid();
  const start = { row: 1, col: 1 };
  const dest = { row: 3, col: 3 };
  grid[1][2] = 'stairs';
  grid[2][2] = 'obstacle';

  const result = runAStarSearch(grid, start, dest, 'manhattan', {
    avoidNarrowPassages: true,
  });

  assert.equal(result.found, true);
  for (let i = 1; i < result.path.length; i++) {
    const prev = result.path[i - 1];
    const curr = result.path[i];
    const manhattanStep = Math.abs(prev.row - curr.row) + Math.abs(prev.col - curr.col);
    assert.equal(manhattanStep, 1, 'Each step must move orthogonally by exactly 1 cell');
    assert.notEqual(grid[curr.row][curr.col], 'stairs');
    assert.notEqual(grid[curr.row][curr.col], 'obstacle');
  }
});

test('narrow passages are avoided when avoidNarrowPassages is enabled', () => {
  const grid = createEmptyGrid();
  const start = { row: 1, col: 1 };
  const dest = { row: 1, col: 5 };
  // Wall off row 0..11 at col 3 except narrow passage at row 1, col 3, and corridor opening at row 4, col 3
  for (let r = 0; r < GRID_SIZE; r++) {
    grid[r][3] = 'obstacle';
  }
  grid[1][3] = 'narrow';
  grid[5][3] = 'corridor';

  const withNarrowAllowed = runAStarSearch(grid, start, dest, 'manhattan', {
    avoidNarrowPassages: false,
  });
  const withNarrowBlocked = runAStarSearch(grid, start, dest, 'manhattan', {
    avoidNarrowPassages: true,
  });

  assert.equal(withNarrowAllowed.found, true);
  assert.equal(withNarrowAllowed.pathLength, 4);

  assert.equal(withNarrowBlocked.found, true);
  assert.ok(withNarrowBlocked.pathLength > 4);
  for (const step of withNarrowBlocked.path) {
    assert.notEqual(grid[step.row][step.col], 'narrow');
  }
});

test('unreachable and fully blocked grids return found=false', () => {
  const grid = createEmptyGrid();
  const start = { row: 1, col: 1 };
  const dest = { row: 10, col: 10 };

  // Completely surround destination with stairs/obstacles
  grid[9][10] = 'obstacle';
  grid[11][10] = 'obstacle';
  grid[10][9] = 'stairs';
  grid[10][11] = 'stairs';

  const resM = runAStarSearch(grid, start, dest, 'manhattan', { avoidNarrowPassages: true });
  const resE = runAStarSearch(grid, start, dest, 'euclidean', { avoidNarrowPassages: true });

  assert.equal(resM.found, false);
  assert.equal(resM.path.length, 0);
  assert.equal(resE.found, false);
  assert.equal(resE.path.length, 0);

  // Fully blocked grid around start
  const blocked = createEmptyGrid();
  blocked[0][1] = 'obstacle';
  blocked[2][1] = 'obstacle';
  blocked[1][0] = 'obstacle';
  blocked[1][2] = 'obstacle';
  const resBlocked = runAStarSearch(blocked, start, dest, 'manhattan', {
    avoidNarrowPassages: true,
  });
  assert.equal(resBlocked.found, false);
});

test('all 3 sample building layouts are 12x12 and solvable with both heuristics', () => {
  for (const sample of SAMPLE_BUILDINGS) {
    assert.equal(sample.grid.length, GRID_SIZE);
    for (const row of sample.grid) {
      assert.equal(row.length, GRID_SIZE);
    }

    const comparison = compareHeuristicsOnGrid(
      sample.grid,
      sample.start,
      sample.destination,
      { avoidNarrowPassages: true }
    );

    assert.equal(comparison.manhattan.found, true, `${sample.name} should be solvable (Manhattan)`);
    assert.equal(comparison.euclidean.found, true, `${sample.name} should be solvable (Euclidean)`);
    assert.equal(
      comparison.manhattan.pathLength,
      comparison.euclidean.pathLength,
      'Both admissible heuristics must find optimal shortest path length'
    );
  }
});

test('Manhattan and Euclidean run independently and can differ in explored nodes', () => {
  const grid = createEmptyGrid();
  // Put an obstacle wall between (1,1) and (10,10) so Euclidean explores wider diamond
  for (let r = 2; r <= 7; r++) {
    grid[r][5] = 'obstacle';
  }
  const comp = compareHeuristicsOnGrid(
    grid,
    { row: 1, col: 1 },
    { row: 10, col: 10 },
    { avoidNarrowPassages: false }
  );

  assert.equal(comp.manhattan.found, true);
  assert.equal(comp.euclidean.found, true);
  assert.ok(comp.manhattan.exploredNodes <= comp.euclidean.exploredNodes);
  assert.notEqual(comp.manhattan.exploredNodes, comp.euclidean.exploredNodes);
});

test('validation prevents start/destination overlap and inaccessible endpoints', () => {
  const grid = createEmptyGrid();
  grid[4][4] = 'stairs';
  grid[5][5] = 'obstacle';
  grid[6][6] = 'narrow';

  const start = { row: 1, col: 1 };
  const dest = { row: 10, col: 10 };

  assert.equal(
    validateCellEdit(grid, dest, 'start', start, dest, start, { avoidNarrowPassages: true }).valid,
    false
  );
  assert.equal(
    validateCellEdit(grid, start, 'destination', start, dest, start, { avoidNarrowPassages: true })
      .valid,
    false
  );
  assert.equal(
    validateCellEdit(grid, { row: 4, col: 4 }, 'start', start, dest, start, {
      avoidNarrowPassages: true,
    }).valid,
    false
  );
  assert.equal(
    validateCellEdit(grid, { row: 5, col: 5 }, 'destination', start, dest, start, {
      avoidNarrowPassages: true,
    }).valid,
    false
  );
  assert.equal(
    validateCellEdit(grid, { row: 6, col: 6 }, 'start', start, dest, start, {
      avoidNarrowPassages: true,
    }).valid,
    false
  );
});

test('dynamic obstacle detection and replanning from current agent position works', () => {
  const grid = cloneGrid(SAMPLE_BUILDINGS[0].grid);
  const start = SAMPLE_BUILDINGS[0].start;
  const dest = SAMPLE_BUILDINGS[0].destination;
  const prefs = { avoidNarrowPassages: true };

  const initial = planAccessibleRoute(grid, start, dest, 'manhattan', prefs);
  assert.equal(initial.searchResult.found, true);
  assert.ok(initial.searchResult.path.length > 4);

  // Move agent 2 steps forward
  const step1 = advanceAgentOneStep(initial.searchResult.path, 0, dest);
  const step2 = advanceAgentOneStep(initial.searchResult.path, step1.nextIndex, dest);
  const currentAgentPos = step2.nextPos;

  // Place an obstacle 1 step ahead of current agent position on the active path
  const futureCell = initial.searchResult.path[step2.nextIndex + 1];
  grid[futureCell.row][futureCell.col] = 'obstacle';

  const blocked = detectBlockedPathCell(grid, initial.searchResult.path, step2.nextIndex, prefs);
  assert.deepEqual(blocked, futureCell);

  // Replan from agent's current position
  const replanned = planAccessibleRoute(grid, currentAgentPos, dest, 'manhattan', prefs);
  assert.equal(replanned.searchResult.found, true);
  assert.deepEqual(replanned.searchResult.path[0], currentAgentPos);
  for (const c of replanned.searchResult.path) {
    assert.ok(!(c.row === futureCell.row && c.col === futureCell.col));
  }
});
