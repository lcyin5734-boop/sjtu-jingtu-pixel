// World positions use pixels at the actor's feet. Tile coordinates use column, row.
export const TILE_SIZE = 40;
export const COLS = 40;
export const ROWS = 26;
export const GRASS = 0;
export const ROAD = 1;
export const BLOCKED = 2;

const ROAD_COST = 0.7;
const GRASS_COST = 1.2;
const EPSILON = 1e-10;
const DIRECTIONS = [
  [0, -1], [1, 0], [0, 1], [-1, 0],
  [1, -1], [1, 1], [-1, 1], [-1, -1],
];

export function pixelToTile(x, y) {
  return { col: Math.floor(x / TILE_SIZE), row: Math.floor(y / TILE_SIZE) };
}

export function tileToPixel(col, row) {
  return { x: (col + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE };
}

export function isWalkable(grid, col, row) {
  if (!Number.isInteger(col) || !Number.isInteger(row) ||
      col < 0 || row < 0) return false;
  const terrain = grid?.[row]?.[col];
  return terrain === ROAD || terrain === GRASS;
}

// True only for an explicitly blocked tile. Missing cells are also non-walkable.
export function isBlocked(grid, col, row) {
  return Number.isInteger(col) && Number.isInteger(row) &&
    col >= 0 && row >= 0 && grid?.[row]?.[col] === BLOCKED;
}

function gridWidth(grid) {
  let width = 0;
  for (const row of grid) width = Math.max(width, row?.length ?? 0);
  return width;
}

// A tap beyond the world searches from its closest map edge. Ties are stable.
export function nearestWalkable(grid, col, row) {
  if (!grid?.length || !Number.isFinite(col) || !Number.isFinite(row)) return null;
  const width = gridWidth(grid);
  if (!width) return null;
  col = Math.max(0, Math.min(width - 1, Math.floor(col)));
  row = Math.max(0, Math.min(grid.length - 1, Math.floor(row)));
  if (isWalkable(grid, col, row)) return { col, row };
  let nearest = null;
  let distance = Infinity;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < (grid[r]?.length ?? 0); c++) {
      const squared = (c - col) ** 2 + (r - row) ** 2;
      if (squared < distance && isWalkable(grid, c, r)) {
        nearest = { col: c, row: r };
        distance = squared;
      }
    }
  }
  return nearest;
}

// Trace grid boundaries in travel order, including the two flanks of a corner.
// Used for free motion and for joining a new route from between tile centers.
export function canWalkSegment(grid, x0, y0, x1, y1) {
  const start = pixelToTile(x0, y0);
  const end = pixelToTile(x1, y1);
  let { col, row } = start;
  if (!isWalkable(grid, col, row) || !isWalkable(grid, end.col, end.row)) return false;

  const dx = x1 - x0, dy = y1 - y0;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const deltaX = dx ? TILE_SIZE / Math.abs(dx) : Infinity;
  const deltaY = dy ? TILE_SIZE / Math.abs(dy) : Infinity;
  let nextX = dx ? ((col + (sx > 0 ? 1 : 0)) * TILE_SIZE - x0) / dx : Infinity;
  let nextY = dy ? ((row + (sy > 0 ? 1 : 0)) * TILE_SIZE - y0) / dy : Infinity;
  while (col !== end.col || row !== end.row) {
    // A segment ending exactly on a boundary can finish in one axis first.
    const tx = col === end.col ? Infinity : nextX;
    const ty = row === end.row ? Infinity : nextY;
    if (Math.abs(tx - ty) < EPSILON) {
      if (!isWalkable(grid, col + sx, row) || !isWalkable(grid, col, row + sy)) return false;
      col += sx;
      row += sy;
      nextX += deltaX;
      nextY += deltaY;
    } else if (tx < ty) {
      col += sx;
      nextX += deltaX;
    } else {
      row += sy;
      nextY += deltaY;
    }
    if (!isWalkable(grid, col, row)) return false;
  }
  return true;
}

// Octile distance at road speed is a consistent lower bound on this terrain.
function estimate(col, row, goal) {
  const dx = Math.abs(col - goal.col);
  const dy = Math.abs(row - goal.row);
  return ROAD_COST * (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy));
}

// Path includes both endpoints. Blocked or disconnected endpoints yield [].
export function findPath(grid, start, goal) {
  if (!isWalkable(grid, start?.col, start?.row) || !isWalkable(grid, goal?.col, goal?.row)) {
    return [];
  }
  const width = gridWidth(grid);
  const startId = start.row * width + start.col;
  const goalId = goal.row * width + goal.col;
  const cost = new Float64Array(width * grid.length).fill(Infinity);
  const parent = new Int32Array(width * grid.length).fill(-1);
  const firstEstimate = estimate(start.col, start.row, goal);
  const open = new Map([[startId, { id: startId, score: firstEstimate, remaining: firstEstimate }]]);
  cost[startId] = 0;

  while (open.size) {
    let current;
    for (const candidate of open.values()) {
      if (!current || candidate.score < current.score - EPSILON ||
          (Math.abs(candidate.score - current.score) < EPSILON && candidate.remaining < current.remaining)) {
        current = candidate;
      }
    }
    if (current.id === goalId) {
      const path = [];
      for (let id = goalId; id !== -1; id = parent[id]) {
        path.push({ col: id % width, row: Math.floor(id / width) });
      }
      return path.reverse();
    }
    open.delete(current.id);
    const col = current.id % width, row = Math.floor(current.id / width);
    for (const [dx, dy] of DIRECTIONS) {
      const c = col + dx, r = row + dy;
      if (!isWalkable(grid, c, r)) continue;
      const diagonal = dx !== 0 && dy !== 0;
      if (diagonal && (!isWalkable(grid, c, row) || !isWalkable(grid, col, r))) continue;
      const terrainCost = grid[r][c] === ROAD ? ROAD_COST : GRASS_COST;
      const id = r * width + c;
      const nextCost = cost[current.id] + terrainCost * (diagonal ? Math.SQRT2 : 1);
      if (nextCost >= cost[id] - EPSILON) continue;
      parent[id] = current.id;
      cost[id] = nextCost;
      const remaining = estimate(c, r, goal);
      open.set(id, { id, remaining, score: nextCost + remaining });
    }
  }
  return [];
}
