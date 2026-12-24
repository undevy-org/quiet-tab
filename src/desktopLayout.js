
// src/desktopLayout.js — pure grid engine: no DOM, no storage. Spec: § Grid metrics, § Display layout, § Placement rules.
// Since layout version 3 (docs/centered-grid.md) a stored `grid.x` is signed and counts from the window's center line:
// displayed column = grid.x + originColumn(C). Likewise (docs/vertical-center.md) a stored `grid.y` is signed and counts from the window's middle row:
// displayed row = grid.y + rowOffset. `toStored` / `toDisplayed` convert columns and `shiftRows` rows. The layout and search functions accept
// rows of either frame; `maxDropRow`, `canPlace` and the pointer helpers take displayed rows.
export const MIN_COLUMNS = 2;
export const REFERENCE_COLUMNS = 12;
export const CHROME_IDS = { edit: "chrome:edit", add: "chrome:add", settings: "chrome:settings" };

const METRICS = [
  { maxWidth: 360, cell: 56, gap: 6, pad: 8 },
  { maxWidth: 600, cell: 64, gap: 8, pad: 12 },
  { maxWidth: Infinity, cell: 72, gap: 8, pad: 16 }
];

export function gridMetrics(width) {
  return METRICS.find((m) => width <= m.maxWidth);
}

// `width` is document.documentElement.clientWidth (excludes a classic scrollbar). The columns fill the window: no upper bound.
// The count is always even, so the center line of the (centered) grid box is a column boundary exactly in the window's middle;
// a width that would fit an odd count gives one edge column to the margins.
export function effectiveColumns(width) {
  const { cell, gap, pad } = gridMetrics(width);
  const fit = Math.floor((width - 2 * pad + gap) / (cell + gap));
  return Math.max(MIN_COLUMNS, fit - (fit % 2));
}

// The boundary before this column is the center line of the grid; stored `grid.x` counts from it.
export function originColumn(columns) {
  return Math.floor(columns / 2);
}

export const toStored = (grid, columns) => ({ ...grid, x: grid.x - originColumn(columns) });
export const toDisplayed = (grid, columns) => ({ ...grid, x: grid.x + originColumn(columns) });

// Rows that fit the first screen: `height` is document.documentElement.clientHeight, `width` picks the metrics. Also the `screen.rows`
// of `placeMissing` (a NaN / Infinity height gives a non-integer, which `placeMissing` rejects: row 0).
export function viewportRows(height, width) {
  const { cell, gap, pad } = gridMetrics(width);
  return Math.max(1, Math.floor((height - 2 * pad + gap) / (cell + gap)));
}

// Outside 1..4096 a number of rows is not one: the offset counts it as 1, a first placement stores row 0.
const validRows = (rows) => Number.isInteger(rows) && rows >= 1 && rows <= 4096;

export const originRow = (rows) => Math.floor((validRows(rows) ? rows : 1) / 2);

// The first-placement rule: a block of `blockRows` is centered in the window it is written in (an odd free row goes below).
// Negative offsets are fine: `rowOffset` keeps the top on screen.
export function firstPlacementRow(rows, blockRows) {
  return validRows(rows) ? Math.floor((rows - blockRows) / 2) - originRow(rows) : 0;
}

const topRow = (layout) => (layout.size ? Math.min(...[...layout.values()].map((g) => g.y)) : 0);

// Displayed row = stored row + this. The grid stands where it was put, pushed back into the first screen; a grid taller than
// the screen starts at row 0. An empty grid puts stored row 0 in the middle.
export function rowOffset(layout, rows) {
  const origin = originRow(rows);
  if (!layout.size) return origin;
  const screen = validRows(rows) ? rows : 1;
  const top = topRow(layout);
  const height = Math.max(...[...layout.values()].map((g) => g.y + g.h)) - top;
  return Math.min(Math.max(0, top + origin), Math.max(0, screen - height)) - top;
}

export const shiftRows = (layout, offset) => new Map([...layout].map(([id, g]) => [id, { ...g, y: g.y + offset }]));

// `x` and `y` are signed integers, from the center line and the middle row.
export function isValidGrid(grid) {
  return (
    grid !== null &&
    typeof grid === "object" &&
    Number.isInteger(grid.x) &&
    Number.isInteger(grid.y) &&
    (grid.w === 1 || grid.w === 2) &&
    (grid.h === 1 || grid.h === 2)
  );
}

const cellKey = (x, y) => `${x},${y}`;

function blockFree(occupied, x, y, w, h, columns) {
  if (x < 0 || x + w > columns) return false; // rows are signed: no bound here
  for (let dx = 0; dx < w; dx += 1) {
    for (let dy = 0; dy < h; dy += 1) {
      if (occupied.has(cellKey(x + dx, y + dy))) return false;
    }
  }
  return true;
}

function mark(occupied, { x, y, w, h }) {
  for (let dx = 0; dx < w; dx += 1) {
    for (let dy = 0; dy < h; dy += 1) occupied.add(cellKey(x + dx, y + dy));
  }
}

// First free w×h block scanning row-major: row `startY` from column `startX`, every later row from column 0.
function firstFree(occupied, w, h, columns, startY = 0, startX = 0) {
  if (w > columns) throw new RangeError("Tile is wider than the grid");
  for (let y = startY; ; y += 1) {
    for (let x = y === startY ? startX : 0; x + w <= columns; x += 1) {
      if (blockFree(occupied, x, y, w, h, columns)) return { x, y, w, h };
    }
  }
}

// The scan start for an item anchored at column `x`: the nearest column that can hold the block.
const clampStart = (x, w, columns) => Math.min(Math.max(0, x), Math.max(0, columns - w));

// New tile: the first row (from `startY`) that has a free w×h block; in it the block whose center is nearest to the center line
// (`min |x + w/2 - columns/2|`, compared as integers), ties to the right (the larger x).
function nearestFree(occupied, w, h, columns, startY) {
  if (w > columns) throw new RangeError("Tile is wider than the grid");
  for (let y = startY; ; y += 1) {
    const spot = nearestInRow(occupied, w, h, columns, y);
    if (spot) return spot;
  }
}

// The in-row rule of `nearestFree` for one row `y`: the free block nearest to the center line, ties to the right, or null.
function nearestInRow(occupied, w, h, columns, y) {
  let best = null;
  let bestDistance = Infinity;
  for (let x = 0; x + w <= columns; x += 1) {
    if (!blockFree(occupied, x, y, w, h, columns)) continue;
    const distance = Math.abs(2 * x + w - columns);
    if (distance <= bestDistance) {
      best = x;
      bestDistance = distance;
    }
  }
  return best === null ? null : { x: best, y, w, h };
}

// Rows by distance from `target`: target, target - 1, target + 1, target - 2, ... (the nearer row above wins a tie).
// Unbounded both ways, so the first row that has a free block always comes.
function nearestFreeAround(occupied, w, h, columns, target) {
  if (w > columns) throw new RangeError("Tile is wider than the grid");
  for (let d = 0; ; d += 1) {
    for (const y of d === 0 ? [target] : [target - d, target + d]) {
      const spot = nearestInRow(occupied, w, h, columns, y);
      if (spot) return spot;
    }
  }
}

// The free place nearest to `own` (docs/late-links.md decision 4): the least straight distance, then the nearer row, the row below, the column to
// the right; never above the row `top`.
function nearestTo(occupied, own, columns, top) {
  const { w, h } = own;
  let best = null;
  let least = Infinity;
  for (let d = Math.max(0, top - own.y); d * d < least; d += 1) {
    for (const y of [own.y + d, own.y - d]) {
      for (let x = columns - w; y >= top && x >= 0; x -= 1) {
        const distance = (x - own.x) ** 2 + d * d;
        if (distance >= least || !blockFree(occupied, x, y, w, h, columns)) continue;
        best = { x, y, w, h };
        least = distance;
      }
    }
  }
  return best;
}

// Size of an item: its valid grid, else the default size of its kind (a metric's defaultSize, else 1×1).
export function sizeOf(item) {
  if (isValidGrid(item.grid)) return { w: item.grid.w, h: item.grid.h };
  return item.type === "weather-metric" ? { ...defaultSize(item.id) } : { w: 1, h: 1 };
}

// Links and weather tiles have a size of their own; Edit grid, Add and Settings are always 1×1.
export const isResizable = (item) => item.type === "favorite" || item.type === "weather-metric";

export function isOnGrid(item) {
  return item.type !== "weather-metric" || item.enabled === true;
}

// Displayed columns, stored rows: a pure function of stored grids and C. Returns Map id -> {x,y,w,h}. Never persisted
// by itself. `items` is in `order`; hidden metrics are ignored. An item is tried at its anchored cell (stored x + origin);
// if that block is not free it takes the first free block scanning its own row from the nearest column that fits, then the
// rows below from column 0. Then the late links (`late`, docs/late-links.md decision 4), which move no other tile: those whose own cell is free,
// then the rest, each to the nearest free place. Items without a valid grid come last and take the new-tile rule from the top row of the placed ones.
export function displayLayout(items, columns) {
  const origin = originColumn(columns);
  const onGrid = items.map((item, index) => ({ item, index })).filter(({ item }) => isOnGrid(item));
  const positioned = onGrid.filter(({ item }) => isValidGrid(item.grid));
  const unplaced = onGrid.filter(({ item }) => !isValidGrid(item.grid));
  positioned.sort((a, b) => a.item.grid.y - b.item.grid.y || a.item.grid.x - b.item.grid.x || a.index - b.index);

  const occupied = new Set();
  const layout = new Map();
  const place = (id, spot) => {
    mark(occupied, spot);
    layout.set(id, spot);
  };
  const displaced = [];
  for (const late of [false, true]) {
    for (const { item } of positioned) {
      if ((item.late === true) !== late) continue;
      const { y, w, h } = item.grid;
      const x = item.grid.x + origin;
      if (blockFree(occupied, x, y, w, h, columns)) place(item.id, { x, y, w, h });
      else if (late) displaced.push([item.id, { x, y, w, h }]);
      else place(item.id, firstFree(occupied, w, h, columns, y, clampStart(x, w, columns)));
    }
  }
  const top = topRow(layout);
  for (const [id, own] of displaced) place(id, nearestTo(occupied, own, columns, top));
  for (const { item } of unplaced) {
    const { w, h } = sizeOf(item);
    place(item.id, nearestFree(occupied, w, h, columns, topRow(layout)));
  }
  return layout;
}

function occupancyOf(layout, exceptId) {
  const occupied = new Set();
  for (const [id, grid] of layout) if (id !== exceptId) mark(occupied, grid);
  return occupied;
}

// Highest top row a block of height `h` may take when `id` is dropped. Every row of the first screen (`viewportRows`) is a
// target; below it a block starts at most one row below the lowest other tile; a tile may always stay in its own row (`y0`)
// or move up. A `viewportRows` that is not an integer above 0 only narrows the area (the old rule plus `y0`).
export function maxDropRow(layout, id, h, viewportRows = 0) {
  let lowest = -1;
  for (const [otherId, g] of layout) if (otherId !== id) lowest = Math.max(lowest, g.y + g.h - 1);
  const screen = Number.isInteger(viewportRows) && viewportRows > 0 ? viewportRows - h : 0;
  return Math.max(lowest + 1, screen, layout.get(id)?.y ?? 0);
}

// Page-height hold (docs/drag-scroll-target.md decisions 2a/2b): extra document height below the grid so that a render after
// a drag does not make the browser clamp `scrollY`. `ceil` because scrollY and the heights can be fractional. With a numeric
// `previousHold` (outside the settling) the hold can only shrink. Non-finite inputs are a safe 0.
export function pageHoldHeight({ scrollY, clientHeight, naturalHeight, previousHold } = {}) {
  if (![scrollY, clientHeight, naturalHeight].every(Number.isFinite)) return 0;
  const formula = Math.max(0, Math.ceil(scrollY + clientHeight - naturalHeight));
  return Number.isFinite(previousHold) ? Math.min(formula, previousHold) : formula;
}

// The hold may go when nothing can clamp: the window bottom is within 1 px of the natural height (absorbs fractions).
export function holdReleasable({ scrollY, clientHeight, naturalHeight } = {}) {
  if (![scrollY, clientHeight, naturalHeight].every(Number.isFinite)) return false;
  return scrollY + clientHeight <= naturalHeight + 1;
}

// Drop/resize validity against a displayed layout: inside the columns, no overlap, not below `maxDropRow`.
export function canPlace(layout, id, { x, y, w, h }, columns, viewportRows = 0) {
  return y >= 0 && y <= maxDropRow(layout, id, h, viewportRows) && blockFree(occupancyOf(layout, id), x, y, w, h, columns);
}

// Resize: own old block counts as free; keep (x,y) if the new block fits, else the first free block scanning its own row
// from the nearest column that fits (never left of its own column), then the rows below from column 0.
export function placeResized(layout, id, { w, h }, columns) {
  const current = layout.get(id);
  const occupied = occupancyOf(layout, id);
  if (blockFree(occupied, current.x, current.y, w, h, columns)) return { x: current.x, y: current.y, w, h };
  return firstFree(occupied, w, h, columns, current.y, clampStart(current.x, w, columns));
}

// New link / restored metric: from the top row of the grid, the first row with a free block, nearest to the center line.
export function placeNew(layout, { w, h }, columns) {
  return nearestFree(occupancyOf(layout, null), w, h, columns, topRow(layout));
}

// Cell under a pointer, minus the grab offset (cell the pointer grabbed inside the block).
export function cellFromPoint({ x, y }, origin, { cell, gap }, grab = { x: 0, y: 0 }) {
  const step = cell + gap;
  return {
    x: Math.max(0, Math.floor((x - origin.left) / step) - grab.x),
    y: Math.max(0, Math.floor((y - origin.top) / step) - grab.y)
  };
}

// The nearest allowed cell for a block of `size`: x within 0..columns - w, y within 0..maxY (maxDropRow).
export function clampDropCell({ x, y }, { w }, columns, maxY) {
  return { x: Math.min(Math.max(0, columns - w), Math.max(0, x)), y: Math.min(maxY, Math.max(0, y)) };
}

const DEFAULT_METRIC_SIZES = {
  "weather:temperature": { w: 1, h: 1 },
  "weather:precipitation": { w: 2, h: 1 },
  "weather:airQuality": { w: 2, h: 1 },
  "weather:uv": { w: 1, h: 1 }
};
export const DEFAULT_ENTRY_ORDER = [
  "weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv",
  CHROME_IDS.edit, CHROME_IDS.add, CHROME_IDS.settings
];

export function defaultSize(id) {
  return DEFAULT_METRIC_SIZES[id] ?? { w: 1, h: 1 };
}

// Stored column where a block of `width` cells starts on an empty grid: the one `placeMissing` gives it (a tie goes to the right).
const defaultStart = (width) =>
  nearestFree(new Set(), width, 1, REFERENCE_COLUMNS, 0).x - originColumn(REFERENCE_COLUMNS);

// Displayed height of the seven default tiles at `columns` (decision 3): taken from `displayLayout`, never from a table.
export function defaultBlockRows(columns) {
  let y = 0;
  const items = DEFAULT_ENTRY_ORDER.map((id) => ({ id, grid: { x: 0, y: 0, ...defaultSize(id) } }));
  // stored frame: lay the block out as placeMissing does (one row, nearest to the center of the 12 reference columns)
  const width = items.reduce((sum, item) => sum + item.grid.w, 0);
  let x = defaultStart(width);
  for (const item of items) {
    item.grid.x = x;
    x += item.grid.w;
  }
  for (const grid of displayLayout(items, columns).values()) y = Math.max(y, grid.y + grid.h);
  return y;
}

const validScreen = (screen) =>
  screen !== null && typeof screen === "object" &&
  Number.isInteger(screen.rows) && screen.rows >= 1 && Number.isInteger(screen.columns) && screen.columns >= MIN_COLUMNS;

// Defaults / ensure (decision 6), in the STORED frame both ways: the missing ids (in DEFAULT_ENTRY_ORDER) are laid out as ONE
// contiguous row block (so the weather tiles stay together and in order) at the position nearest to the center of the 12
// reference columns (ties to the right). `existing` holds items with their stored grids; only those on the grid with a valid
// grid occupy cells. All seven missing: the nearest free row to the first-placement row of `screen` = { rows, columns } (integers,
// rows >= 1, columns >= 2), without one to row 0, above first. 1..6 (self-heal): from the top row of the existing tiles down.
export function placeMissing(missingIds, existing, screen) {
  const ids = DEFAULT_ENTRY_ORDER.filter((entry) => missingIds.includes(entry));
  const out = new Map();
  if (ids.length === 0) return out;
  const taken = new Map();
  for (const item of existing) if (isOnGrid(item) && isValidGrid(item.grid)) taken.set(item.id, toDisplayed(item.grid, REFERENCE_COLUMNS));
  const occupied = occupancyOf(taken, null);
  const width = ids.reduce((sum, id) => sum + defaultSize(id).w, 0);
  const block = ids.length === DEFAULT_ENTRY_ORDER.length
    ? nearestFreeAround(occupied, width, 1, REFERENCE_COLUMNS,
      validScreen(screen) ? firstPlacementRow(screen.rows, defaultBlockRows(screen.columns)) : 0)
    : nearestFree(occupied, width, 1, REFERENCE_COLUMNS, topRow(taken));
  let x = block.x;
  for (const id of ids) {
    const { w, h } = defaultSize(id);
    out.set(id, toStored({ x, y: block.y, w, h }, REFERENCE_COLUMNS));
    x += w;
  }
  return out;
}

// ---- Tidy up (docs/tidy-up.md decisions 4-7) ----------------------------------------------------------------------------------
// The even width whose block W : H (H rows for `cells` cells) is nearest to the proportion of the window; a tie goes to the wider one.
// Never wider than one row of all the cells: a few tiles in a low window would stand off the center.
// The ratios are compared by multiplication, so nothing is rounded.
export function tidyWidth(cells, columns, rows) {
  const screen = validRows(rows) ? rows : 1;
  let best = null;
  for (let w = MIN_COLUMNS; w <= Math.min(REFERENCE_COLUMNS, columns, cells + 1); w += 2) {
    const across = w * screen;
    const down = Math.ceil(cells / w) * columns;
    const next = { w, max: Math.max(across, down), min: Math.min(across, down) };
    if (!best || next.max * best.min <= best.max * next.min) best = next;
  }
  return best.w;
}

// Row by row, left to right: a free cell takes the first size of the rest that fits there. Returns the cells in the order of `sizes`.
export function packSizes(sizes, width) {
  const occupied = new Set();
  const rest = [...sizes.keys()];
  const out = [];
  for (let y = 0; rest.length; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = rest.findIndex((i) => blockFree(occupied, x, y, sizes[i].w, sizes[i].h, width));
      if (at === -1) continue;
      const [i] = rest.splice(at, 1);
      out[i] = { x, y, w: sizes[i].w, h: sizes[i].h };
      mark(occupied, out[i]);
    }
  }
  return out;
}

// The tidy grid of the tiles shown at `columns`: Map id -> STORED cell, centered, its top on the first-placement row. With `size`, every link and
// weather tile takes it (docs/size-for-all.md decision 6): the order is read first, so a tile that grows does not push its neighbour.
export function tidyLayout(items, columns, rows, size = null) {
  const resized = new Set(size ? items.filter(isResizable).map(({ id }) => id) : []);
  const tiles = [...displayLayout(items, columns)].sort(([, a], [, b]) => a.y - b.y || a.x - b.x)
    .map(([id, cell]) => [id, resized.has(id) ? size : cell]);
  const width = tidyWidth(tiles.reduce((sum, [, { w, h }]) => sum + w * h, 0), columns, rows);
  const cells = packSizes(tiles.map(([, size]) => size), width);
  const top = firstPlacementRow(rows, Math.max(...cells.map((cell) => cell.y + cell.h)));
  return new Map(tiles.map(([id], i) => [id, toStored({ ...cells[i], y: cells[i].y + top }, width)]));
}

export const sameGrid = (a, b) => ["x", "y", "w", "h"].every((key) => a?.[key] === b?.[key]);

// Every tile on the grid is stored in its cell of the packing.
export function isTidy(items, columns, rows, size = null) {
  const tidy = tidyLayout(items, columns, rows, size);
  return items.every((item) => !tidy.has(item.id) || sameGrid(item.grid, tidy.get(item.id)));
}
