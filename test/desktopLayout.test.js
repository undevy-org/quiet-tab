
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import {
  CHROME_IDS, canPlace, cellFromPoint, displayLayout, effectiveColumns, gridMetrics, isValidGrid,
  placeMissing, placeNew, placeResized, viewportRows
} from "../src/desktopLayout.js";
import * as engine from "../src/desktopLayout.js"; // the whole-window drag helpers (AS-DL-01..06, 11)

const g = (x, y, w = 1, h = 1) => ({ x, y, w, h });
const fav = (id, grid) => ({ id, type: "favorite", grid });
const plain = (map) => Object.fromEntries(map);
// Run 15 (centered grid): stored `grid.x` counts from the center line. These helpers are independent of the engine.
const originOf = (columns) => Math.floor(columns / 2);
const st = (columns, x, y, w = 1, h = 1) => g(x - originOf(columns), y, w, h); // displayed cell at `columns` -> stored grid
const favAt = (columns) => (id, grid) => fav(id, g(grid.x - originOf(columns), grid.y, grid.w, grid.h));
const metricItem = (id, grid, enabled = true) => ({ id, type: "weather-metric", enabled, grid });
const chromeItem = (id, grid) => ({ id, type: "chrome", grid });
// The default row, stored in the centered frame (AS-CG-01): temperature -4, precipitation -3..-2, air quality -1..0, UV 1, Edit grid 2, Add 3, Settings 4.
const defaultRow = () => [
  metricItem("weather:temperature", g(-4, 0)), metricItem("weather:precipitation", g(-3, 0, 2, 1)),
  metricItem("weather:airQuality", g(-1, 0, 2, 1)), metricItem("weather:uv", g(1, 0)),
  chromeItem("chrome:edit", g(2, 0)), chromeItem("chrome:add", g(3, 0)), chromeItem("chrome:settings", g(4, 0))
];

describe("effectiveColumns / gridMetrics", () => {
  it("matches the spec reference values: always even (centered grid decision 1)", () => {
    assert.equal(effectiveColumns(1280), 14);
    assert.equal(effectiveColumns(1920), 22);
    assert.equal(effectiveColumns(2560), 30);
    assert.equal(effectiveColumns(500), 6);
    assert.equal(effectiveColumns(360), 4);
    assert.equal(effectiveColumns(361), 4);
    assert.equal(effectiveColumns(320), 4);
    assert.equal(effectiveColumns(305), 4); // 320 px with a 15 px classic scrollbar
  });
  it("the count is even for every width and never loses more than one column to evenness", () => {
    for (let w = 100; w <= 5000; w += 1) {
      const c = effectiveColumns(w);
      const { cell, gap, pad } = gridMetrics(w);
      const fit = Math.max(2, Math.floor((w - 2 * pad + gap) / (cell + gap)));
      assert.equal(c % 2, 0, `width ${w}`);
      assert.ok(c === fit || c === fit - 1, `width ${w}: ${c} vs fit ${fit}`);
    }
  });
  it("the margins of the centered grid box are equal on both sides (decision 1 reference margins)", () => {
    const margin = (w) => {
      const { cell, gap } = gridMetrics(w);
      const c = effectiveColumns(w);
      return (w - (c * cell + (c - 1) * gap)) / 2;
    };
    assert.equal(margin(1280), 84);
    assert.equal(margin(1920), 84);
    assert.equal(margin(2560), 84);
    assert.equal(margin(500), 38);
    assert.equal(margin(361), 40.5);
    assert.equal(margin(360), 59);
    assert.equal(margin(320), 39);
    assert.equal(margin(305), 31.5);
  });
  it("never goes below 2 columns and has no upper bound (AS-DL-01)", () => {
    assert.equal(effectiveColumns(100), 2);
    assert.equal(effectiveColumns(5000), 62); // floor((5000 - 32 + 8) / 80)
  });
  it("picks metrics by width", () => {
    assert.deepEqual(gridMetrics(360), { maxWidth: 360, cell: 56, gap: 6, pad: 8 });
    assert.equal(gridMetrics(600).cell, 64);
    assert.equal(gridMetrics(601).cell, 72);
  });
  it("the block never exceeds the content width and leaves less than two cell steps over (one edge column goes to the margins)", () => {
    for (let w = 120; w <= 5000; w += 1) {
      const c = effectiveColumns(w);
      const { cell, gap, pad } = gridMetrics(w);
      if (c > 2) {
        const block = c * cell + (c - 1) * gap;
        assert.ok(block <= w - 2 * pad, `width ${w}`);
        assert.ok(w - 2 * pad - block < 2 * (cell + gap), `width ${w}: left over ${w - 2 * pad - block}`);
      }
    }
  });
});

describe("viewportRows (AS-DL-04, decision 2)", () => {
  it("matches the spec reference values", () => {
    assert.equal(engine.viewportRows(800, 1280), 9);
    assert.equal(engine.viewportRows(1080, 1920), 13);
    assert.equal(engine.viewportRows(1440, 2560), 17);
    assert.equal(engine.viewportRows(700, 1280), 8);
    assert.equal(engine.viewportRows(600, 1280), 7);
    assert.equal(engine.viewportRows(800, 500), 10);
    assert.equal(engine.viewportRows(600, 320), 9);
  });
  it("is at least 1 for any height", () => {
    assert.equal(engine.viewportRows(0, 1280), 1);
    assert.equal(engine.viewportRows(10, 1280), 1);
    assert.equal(engine.viewportRows(70, 320), 1);
  });
  it("rows of that count fit the height", () => {
    for (let h = 200; h <= 2000; h += 1) {
      const { cell, gap, pad } = gridMetrics(1280);
      const n = engine.viewportRows(h, 1280);
      assert.ok(n * cell + (n - 1) * gap + 2 * pad <= h, `height ${h}`);
      assert.ok((n + 1) * cell + n * gap + 2 * pad > h, `height ${h}`);
    }
  });
});

describe("isValidGrid (v3: a signed x counts from the center line)", () => {
  it("accepts 1/2 spans and an integer x and y of either sign (docs/vertical-center.md decision 1)", () => {
    assert.equal(isValidGrid(g(0, 0, 2, 2)), true);
    assert.equal(isValidGrid(g(-7, 0)), true);
    assert.equal(isValidGrid(g(6, 3, 2, 1)), true);
    assert.equal(isValidGrid(g(0, 0, 3, 1)), false);
    assert.equal(isValidGrid(g(0, -1)), true);
    assert.equal(isValidGrid(g(-7, -30, 2, 2)), true);
    assert.equal(isValidGrid(g(0, -0.5)), false);
    assert.equal(isValidGrid(g(0.5, 0)), false);
    assert.equal(isValidGrid(g(-0.5, 0)), false);
    assert.equal(isValidGrid(undefined), false);
  });
});

describe("originColumn, toStored, toDisplayed (decision 2)", () => {
  it("origin is floor(C / 2): the window's center line for an even count", () => {
    assert.equal(engine.originColumn(2), 1);
    assert.equal(engine.originColumn(4), 2);
    assert.equal(engine.originColumn(14), 7);
    assert.equal(engine.originColumn(22), 11);
    assert.equal(engine.originColumn(30), 15);
    assert.equal(engine.originColumn(15), 7); // an odd caller count still works
  });
  it("displayed = stored + origin, stored = displayed - origin; y, w and h stay", () => {
    assert.deepEqual(engine.toStored(g(11, 2, 2, 1), 14), g(4, 2, 2, 1));
    assert.deepEqual(engine.toStored(g(0, 0), 14), g(-7, 0));
    assert.deepEqual(engine.toDisplayed(g(-4, 1), 14), g(3, 1));
    assert.deepEqual(engine.toDisplayed(g(4, 0), 22), g(15, 0));
  });
  it("round-trips at every column count and does not mutate its input", () => {
    const grid = g(5, 3, 2, 2);
    for (let c = 2; c <= 40; c += 1) {
      assert.deepEqual(engine.toDisplayed(engine.toStored(grid, c), c), grid);
      assert.deepEqual(engine.toStored(engine.toDisplayed(grid, c), c), grid);
    }
    assert.deepEqual(grid, g(5, 3, 2, 2));
  });
});

describe("displayLayout (spec AS-9 worked example, seeds converted to the centered frame)", () => {
  // The same arrangement as before run 15, stored from the center line of a 12-column grid.
  const items = [fav("A", st(12, 0, 0)), fav("B", st(12, 5, 0, 2, 1)), fav("D", st(12, 8, 0, 2, 2))];
  it("repacks at C=6: A is anchored left of the edge, D beyond the right one", () => {
    assert.deepEqual(plain(displayLayout(items, 6)), { A: g(0, 0), B: g(2, 0, 2, 1), D: g(4, 0, 2, 2) });
  });
  it("equals the stored layout at C=12", () => {
    assert.deepEqual(plain(displayLayout(items, 12)), { A: g(0, 0), B: g(5, 0, 2, 1), D: g(8, 0, 2, 2) });
  });
  it("is stateless: widening restores the stored cells", () => {
    displayLayout(items, 6);
    assert.deepEqual(displayLayout(items, 12).get("D"), g(8, 0, 2, 2));
  });
  it("ignores hidden metrics", () => {
    const withHidden = [...items, { id: "weather:uv", type: "weather-metric", enabled: false, grid: st(12, 0, 0) }];
    assert.equal(displayLayout(withHidden, 12).has("weather:uv"), false);
    assert.deepEqual(displayLayout(withHidden, 12).get("A"), g(0, 0));
  });
  it("places unplaced widgets after the positioned ones by the new-tile rule (nearest the center, ties right)", () => {
    const broken = [fav("A", st(12, 0, 0)), { id: "X", type: "favorite" }, { id: "Y", type: "favorite", grid: g(0, 0, 3, 1) }];
    assert.deepEqual(plain(displayLayout(broken, 12)), { A: g(0, 0), X: g(6, 0), Y: g(5, 0) });
  });
  it("never overlaps and stays inside the columns for any column count", () => {
    const many = Array.from({ length: 30 }, (_, i) => fav(`f${i}`, g(((i * 3) % 12) - 6, Math.floor(i / 4), i % 3 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1)));
    for (let c = 2; c <= 40; c += 1) {
      const seen = new Set();
      const layout = displayLayout(many, c);
      assert.equal(layout.size, 30, `nothing lost at ${c}`);
      for (const { x, y, w, h } of layout.values()) {
        assert.ok(x >= 0 && x + w <= c, `inside ${c} columns`);
        for (let dx = 0; dx < w; dx += 1) for (let dy = 0; dy < h; dy += 1) {
          assert.equal(seen.has(`${x + dx},${y + dy}`), false);
          seen.add(`${x + dx},${y + dy}`);
        }
      }
    }
  });
});

describe("displayLayout anchored at the center line (decisions 2-3; AS-CG-01, 03, 07, 08, 12)", () => {
  const cells = (items, c) => plain(displayLayout(items, c));
  it("draws the default row exactly as stored at 14, 22 and 30 columns: columns 3..11, 7..15, 11..19", () => {
    const at = (c) => ({
      "weather:temperature": g(c, 0), "weather:precipitation": g(c + 1, 0, 2, 1), "weather:airQuality": g(c + 3, 0, 2, 1),
      "weather:uv": g(c + 5, 0), "chrome:edit": g(c + 6, 0), "chrome:add": g(c + 7, 0), "chrome:settings": g(c + 8, 0)
    });
    assert.deepEqual(cells(defaultRow(), 14), at(3));
    assert.deepEqual(cells(defaultRow(), 22), at(7));
    assert.deepEqual(cells(defaultRow(), 30), at(11));
  });
  it("widening or narrowing keeps the tiles at the same distance from the center: 16 columns 4..12, back at 14 3..11", () => {
    assert.deepEqual(cells(defaultRow(), 16)["weather:temperature"], g(4, 0));
    assert.deepEqual(cells(defaultRow(), 16)["chrome:add"], g(11, 0));
    assert.deepEqual(cells(defaultRow(), 16)["chrome:settings"], g(12, 0));
    assert.deepEqual(cells(defaultRow(), 18)["weather:temperature"], g(5, 0));
    assert.deepEqual(cells(defaultRow(), 14)["weather:temperature"], g(3, 0));
  });
  it("at 8 columns only Settings wraps to the second row (docs/app-settings.md decision 3)", () => {
    assert.deepEqual(cells(defaultRow(), 8), {
      "weather:temperature": g(0, 0), "weather:precipitation": g(1, 0, 2, 1), "weather:airQuality": g(3, 0, 2, 1),
      "weather:uv": g(5, 0), "chrome:edit": g(6, 0), "chrome:add": g(7, 0), "chrome:settings": g(0, 1)
    });
  });
  it("at 6 columns the default row wraps from the left, as main wraps it (AS-CG-07)", () => {
    assert.deepEqual(cells(defaultRow(), 6), {
      "weather:temperature": g(0, 0), "weather:precipitation": g(1, 0, 2, 1), "weather:airQuality": g(3, 0, 2, 1),
      "weather:uv": g(5, 0), "chrome:edit": g(0, 1), "chrome:add": g(1, 1), "chrome:settings": g(2, 1)
    });
  });
  it("at 4 columns the default row wraps from the left, as main wraps it (AS-CG-07)", () => {
    assert.deepEqual(cells(defaultRow(), 4), {
      "weather:temperature": g(0, 0), "weather:precipitation": g(1, 0, 2, 1), "weather:uv": g(3, 0),
      "weather:airQuality": g(0, 1, 2, 1), "chrome:edit": g(2, 1), "chrome:add": g(3, 1), "chrome:settings": g(0, 2)
    });
  });
  it("a tile stored far from the center lands at the right end of its own row on a narrower window (AS-CG-12)", () => {
    const items = [...defaultRow(), fav("F", g(10, 0))];
    assert.deepEqual(displayLayout(items, 22).get("F"), g(21, 0));
    assert.deepEqual(displayLayout(items, 14).get("F"), g(13, 0));
  });
  it("a tile anchored left of column 0 takes the first free cell of its own row from the left", () => {
    assert.deepEqual(displayLayout([fav("F", g(-9, 0)), fav("G", g(-9, 0))], 14).get("F"), g(0, 0));
    assert.deepEqual(displayLayout([fav("F", g(-9, 0)), fav("G", g(-9, 0))], 14).get("G"), g(1, 0));
  });
  it("a tile anchored beyond the right edge with a full row end goes to the rows below from column 0", () => {
    const row = [fav("a", g(5, 0)), fav("b", g(6, 0)), fav("c", g(9, 0))]; // C=14, origin 7: columns 12, 13 and 16 (beyond)
    assert.deepEqual(plain(displayLayout(row, 14)), { a: g(12, 0), b: g(13, 0), c: g(0, 1) });
  });
  it("a 15-wide layout migrated from main fits 14 columns except its last tile (AS-CG-08 b)", () => {
    const row = [
      metricItem("weather:temperature", g(-7, 0)), metricItem("weather:precipitation", g(-6, 0, 2, 1)),
      metricItem("weather:airQuality", g(-4, 0, 2, 1)), metricItem("weather:uv", g(-2, 0)),
      chromeItem("chrome:settings", g(-1, 0)), chromeItem("chrome:add", g(0, 0)),
      ...Array.from({ length: 7 }, (_, i) => fav(`f${i}`, g(1 + i, 0)))
    ];
    const layout = plain(displayLayout(row, 14));
    assert.deepEqual(layout.f6, g(0, 1), "anchored at 14, beyond 13");
    assert.deepEqual(layout.f5, g(13, 0));
    assert.deepEqual(layout["weather:temperature"], g(0, 0));
    assert.deepEqual(layout["chrome:add"], g(7, 0));
    // at 16 columns the 15-wide row is drawn as stored, centered on the center line (origin 8)
    assert.deepEqual(plain(displayLayout(row, 16)).f6, g(15, 0));
  });
  it("an unplaced item takes the nearest free cell to the center, after the positioned ones (AS-CG-08 a)", () => {
    const items = [
      metricItem("weather:temperature", g(-4, 0)), metricItem("weather:precipitation", g(-3, 0, 2, 1)),
      metricItem("weather:airQuality", g(-1, 0, 2, 1)), metricItem("weather:uv", g(1, 0), false),
      chromeItem("chrome:settings", g(2, 0)), chromeItem("chrome:add", g(3, 0)),
      fav("f0", g(-4, 1)), fav("f1", g(-3, 1, 2, 1)), { id: "f2", type: "favorite" }
    ];
    const layout = plain(displayLayout(items, 14));
    assert.deepEqual(layout.f2, g(8, 0)); // UV is hidden: its cell is free, block center 8.5, |8.5 - 7| = 1.5
    assert.deepEqual(layout.f0, g(3, 1));
    assert.deepEqual(layout.f1, g(4, 1, 2, 1));
    assert.equal("weather:uv" in layout, false);
  });
  // Run 51 (docs/unreadable-grid-reset.md decision 3): the legacy tileSize is not read; an item without a valid grid takes its default size.
  it("an unplaced link is 1×1 and an unplaced precipitation or air quality metric is 2×1, whatever tileSize it carries", () => {
    const layoutWith = (extra) => plain(displayLayout([
      { id: "w", type: "favorite", ...extra },
      { id: "weather:precipitation", type: "weather-metric", enabled: true, ...extra },
      { id: "weather:airQuality", type: "weather-metric", enabled: true, ...extra },
      { id: "weather:temperature", type: "weather-metric", enabled: true, ...extra },
      { id: "weather:uv", type: "weather-metric", enabled: true, ...extra },
      { id: "chrome:add", type: "chrome", ...extra }
    ], 14));
    const size = (cell) => [cell.w, cell.h];
    const plainLayout = layoutWith({});
    assert.deepEqual(size(plainLayout.w), [1, 1]);
    assert.deepEqual(size(plainLayout["weather:precipitation"]), [2, 1]);
    assert.deepEqual(size(plainLayout["weather:airQuality"]), [2, 1]);
    assert.deepEqual(size(plainLayout["weather:temperature"]), [1, 1]);
    assert.deepEqual(size(plainLayout["weather:uv"]), [1, 1]);
    assert.deepEqual(size(plainLayout["chrome:add"]), [1, 1]);
    for (const tileSize of ["wide", "square", "huge", 5, null]) assert.deepEqual(layoutWith({ tileSize }), plainLayout, `tileSize ${JSON.stringify(tileSize)} changes nothing`);
  });
  it("keeps (y, x, order) processing: an item that keeps its anchored cell never moves for a later one", () => {
    const items = [fav("late", g(-2, 0)), fav("early", g(-2, 0)), fav("other", g(-3, 0))];
    const layout = plain(displayLayout(items, 14));
    assert.deepEqual(layout.other, g(4, 0));
    assert.deepEqual(layout.late, g(5, 0)); // same stored cell: the earlier in order wins
    assert.deepEqual(layout.early, g(6, 0));
  });
});

describe("defaults and self-heal (decision 6; AS-CG-01, 09 b, 15)", () => {
  const ids = ["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", CHROME_IDS.edit, CHROME_IDS.add, CHROME_IDS.settings];
  it("fresh install: one contiguous block of 9 around the center, stored -4..4 (AS-CG-01)", () => {
    assert.deepEqual(plain(placeMissing(ids, [])), {
      "weather:temperature": g(-4, 0), "weather:precipitation": g(-3, 0, 2, 1), "weather:airQuality": g(-1, 0, 2, 1),
      "weather:uv": g(1, 0), "chrome:edit": g(2, 0), "chrome:add": g(3, 0), "chrome:settings": g(4, 0)
    });
  });
  it("displays at C=2 per the repack rules", () => {
    assert.deepEqual(plain(displayLayout(defaultRow(), 2)), {
      "weather:temperature": g(0, 0), "weather:precipitation": g(0, 1, 2, 1), "weather:airQuality": g(0, 2, 2, 1),
      "weather:uv": g(1, 0), "chrome:edit": g(0, 3), "chrome:add": g(1, 3), "chrome:settings": g(0, 4)
    });
  });
  it("one missing tile takes the nearest free cell of the first row that has one, ties to the right", () => {
    const existing = [{ id: "f", type: "favorite", grid: g(-6, 0) }]; // reference column 0
    assert.deepEqual(plain(placeMissing([CHROME_IDS.settings], existing)), { "chrome:settings": g(0, 0) });
    assert.deepEqual(plain(placeMissing([CHROME_IDS.settings], [])), { "chrome:settings": g(0, 0) });
  });
  it("missing ids keep DEFAULT_ENTRY_ORDER and stay one contiguous block whatever order they are passed in", () => {
    assert.deepEqual(plain(placeMissing([CHROME_IDS.settings, CHROME_IDS.add], [])), {
      "chrome:add": g(-1, 0), "chrome:settings": g(0, 0)
    });
  });
  it("self-heal: Edit grid goes back to its place between UV and Add, links on both sides (AS-CG-15)", () => {
    const existing = [
      fav("L1", g(4, 0)), fav("L2", g(-5, 0)), ...defaultRow().filter((item) => item.id !== CHROME_IDS.edit)
    ];
    assert.deepEqual(plain(placeMissing([CHROME_IDS.edit], existing)), { "chrome:edit": g(2, 0) });
  });
  it("self-heal: Settings goes back to the right of Add", () => {
    const existing = defaultRow().filter((item) => item.id !== CHROME_IDS.settings);
    assert.deepEqual(plain(placeMissing([CHROME_IDS.settings], existing)), { "chrome:settings": g(4, 0) });
  });
  it("legacy upgrade: the four metrics become one centered block in the first row with room for all of them (AS-CG-09 b)", () => {
    const existing = [fav("f0", g(-1, 0)), fav("f1", g(0, 0)), chromeItem("chrome:settings", g(-1, 1)), chromeItem("chrome:add", g(0, 1))];
    assert.deepEqual(plain(placeMissing(ids.slice(0, 4), existing)), {
      "weather:temperature": g(-3, 2), "weather:precipitation": g(-2, 2, 2, 1), "weather:airQuality": g(0, 2, 2, 1), "weather:uv": g(2, 2)
    });
  });
  it("a hidden metric does not occupy a cell", () => {
    const hidden = [metricItem("weather:uv", g(0, 0), false)];
    assert.deepEqual(plain(placeMissing([CHROME_IDS.settings], hidden)), { "chrome:settings": g(0, 0) });
  });
  it("a 2-high item occupies the row below too: the block skips the cells it covers", () => {
    // reference columns: tall 2x2 at 5..6, singles at 1, 3, 8, 10 in row 0 (only single cells are free there)
    const existing = [fav("tall", g(-1, 0, 2, 2)), fav("a", g(-5, 0)), fav("b", g(-3, 0)), fav("c", g(2, 0)), fav("d", g(4, 0))];
    assert.deepEqual(plain(placeMissing([CHROME_IDS.edit, CHROME_IDS.add], existing)), {
      "chrome:edit": g(1, 1), "chrome:add": g(2, 1) // row 1 runs 0..4 and 7..11: the pair at 7..8 (ties right with 3..4)
    });
  });
  it("tiles far from the reference columns do not disturb the block", () => {
    const far = [fav("far", g(40, 0)), fav("farLeft", g(-40, 0))];
    assert.deepEqual(plain(placeMissing(ids, far))["weather:temperature"], g(-4, 0));
  });
});

describe("placement rules", () => {
  const layout = displayLayout([favAt(12)("a", g(0, 0)), favAt(12)("b", g(1, 0))], 12);
  it("rejects overlap, overflow and rows further than one below the lowest", () => {
    assert.equal(canPlace(layout, "a", g(1, 0), 12), false);
    assert.equal(canPlace(layout, "a", g(11, 0, 2, 1), 12), false);
    assert.equal(canPlace(layout, "a", g(0, 2), 12), false);
    assert.equal(canPlace(layout, "a", g(0, 1), 12), true);
    assert.equal(canPlace(layout, "a", g(3, 0), 12), true);
  });
  it("a viewportRows that is not an integer >= 0 only narrows the area: same as omitted", () => {
    const lone = displayLayout([favAt(15)("a", g(0, 0))], 15);
    for (const bad of [undefined, 0, NaN, 1.5, -1, "9", null, Infinity]) {
      assert.equal(canPlace(lone, "a", g(3, 0), 15, bad), true, String(bad));
      assert.equal(canPlace(lone, "a", g(3, 1), 15, bad), false, String(bad)); // lowest is -1: the old rule allows row 0 only
    }
  });
  it("AS-19: resize relocates to the first free block from its own column, to the right", () => {
    assert.deepEqual(placeResized(layout, "a", { w: 2, h: 1 }, 12), g(2, 0, 2, 1));
    const full = displayLayout([favAt(3)("a", g(0, 0)), favAt(3)("b", g(1, 0)), favAt(3)("c", g(2, 0))], 3);
    assert.deepEqual(placeResized(full, "a", { w: 2, h: 1 }, 3), g(0, 1, 2, 1));
  });
  it("resize keeps its cell when the block still fits", () => {
    const solo = displayLayout([favAt(12)("a", g(4, 0))], 12);
    assert.deepEqual(placeResized(solo, "a", { w: 2, h: 2 }, 12), g(4, 0, 2, 2));
  });
  it("resize never moves a tile left within its own row (decision 5)", () => {
    const row = displayLayout([favAt(12)("a", g(5, 0)), favAt(12)("b", g(6, 0))], 12);
    assert.deepEqual(placeResized(row, "a", { w: 2, h: 1 }, 12), g(7, 0, 2, 1)); // the scan starts at column 5, not 0
    const edge = displayLayout([favAt(12)("a", g(10, 0)), favAt(12)("b", g(11, 0))], 12);
    assert.deepEqual(placeResized(edge, "a", { w: 2, h: 1 }, 12), g(0, 1, 2, 1)); // nothing free to the right: next row from the left
  });
  it("AS-CG-13: resize near the right edge scans from clamp(x, 0, C - w)", () => {
    const at14 = (extra) => displayLayout([...defaultRow(), ...extra], 14);
    const withD = at14([fav("D", g(5, 0)), fav("B", g(6, 0))]); // displayed 12 and 13
    assert.deepEqual(placeResized(withD, "B", { w: 2, h: 1 }, 14), g(0, 1, 2, 1)); // (a): block at 12 is D's
    const withoutD = at14([fav("B", g(6, 0))]);
    assert.deepEqual(placeResized(withoutD, "B", { w: 2, h: 1 }, 14), g(12, 0, 2, 1)); // (b): the scan from column 12 finds it
  });
  it("placeNew takes the free block nearest to the center, ties to the right (decision 4)", () => {
    assert.deepEqual(placeNew(layout, { w: 1, h: 1 }, 12), g(6, 0)); // columns 5 and 6 tie, 6 wins
    assert.deepEqual(placeNew(layout, { w: 2, h: 2 }, 12), g(5, 0, 2, 2)); // block center 6
  });
  it("cellFromPoint subtracts the grab offset and clamps at 0", () => {
    const metrics = { cell: 72, gap: 8 };
    assert.deepEqual(cellFromPoint({ x: 100, y: 100 }, { left: 20, top: 20 }, metrics), { x: 1, y: 1 });
    assert.deepEqual(cellFromPoint({ x: 100, y: 100 }, { left: 20, top: 20 }, metrics, { x: 1, y: 1 }), { x: 0, y: 0 });
    assert.deepEqual(cellFromPoint({ x: 0, y: 0 }, { left: 20, top: 20 }, metrics, { x: 2, y: 0 }), { x: 0, y: 0 });
  });
});

describe("placeNew order (decision 4; AS-CG-04)", () => {
  const fill = (size, count, columns = 14) => {
    const layout = displayLayout(defaultRow(), columns);
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const spot = engine.placeNew(layout, size, columns);
      layout.set(`n${i}`, spot);
      out.push(spot);
    }
    return out;
  };
  it("nine 1x1 links fill row 0 from the center outwards, then row 1 from the middle", () => {
    const spots = fill({ w: 1, h: 1 }, 9);
    assert.deepEqual(spots.map(({ x, y }) => [x, y]), [[2, 0], [12, 0], [1, 0], [13, 0], [0, 0], [7, 1], [6, 1], [8, 1], [5, 1]]);
    assert.deepEqual(spots.map((spot) => engine.toStored(spot, 14).x), [-5, 5, -6, 6, -7, 0, -1, 1, -2]);
  });
  it("2x1 blocks: the nearest free pair, ties right, then the next one", () => {
    assert.deepEqual(fill({ w: 2, h: 1 }, 2), [g(1, 0, 2, 1), g(12, 0, 2, 1)]);
  });
  it("2x2 blocks need both rows free; a tile in row 1 pushes the block to the next free place", () => {
    assert.deepEqual(fill({ w: 2, h: 2 }, 1), [g(1, 0, 2, 2)]);
    const layout = displayLayout([...defaultRow(), fav("blocker", g(-5, 1))], 14); // displayed (2,1)
    assert.deepEqual(engine.placeNew(layout, { w: 2, h: 2 }, 14), g(12, 0, 2, 2));
  });
  it("a row without a free block of the size is skipped: the first row that has one wins", () => {
    const layout = displayLayout([fav("a", g(-1, 0)), fav("b", g(1, 0))], 4); // displayed 1 and 3: only single cells free
    assert.deepEqual(engine.placeNew(layout, { w: 2, h: 1 }, 4), g(1, 1, 2, 1));
  });
  it("an empty layout: 1x1 at the right of the center on an even count, 2x1 across it", () => {
    assert.deepEqual(engine.placeNew(new Map(), { w: 1, h: 1 }, 14), g(7, 0));
    assert.deepEqual(engine.placeNew(new Map(), { w: 2, h: 1 }, 14), g(6, 0, 2, 1));
  });
  it("an odd caller column count still has a middle cell", () => {
    assert.deepEqual(engine.placeNew(new Map(), { w: 1, h: 1 }, 13), g(6, 0));
    assert.deepEqual(engine.placeNew(new Map(), { w: 2, h: 1 }, 13), g(6, 0, 2, 1)); // 5..6 and 6..7 tie at center 6.5: right wins
  });
});

describe("canPlace with viewportRows (AS-DL-04..06, 11; decision 2)", () => {
  // Seeds are written as displayed cells at 15 columns and converted to the centered frame (run 15); the layouts are unchanged.
  const fav = favAt(15);
  // maxY(h) = max(lowest + 1, viewportRows - h, y0); lowest = lowest occupied row without the dragged tile.
  const stack = (lowest) => displayLayout([fav("a", g(0, 0)), ...(lowest >= 0 ? [fav("l", g(10, lowest))] : [])], 15);
  const reach = (layout, h, vr, id = "a") => {
    let top = -1;
    for (let y = 0; y < 40; y += 1) if (canPlace(layout, id, g(3, y, 1, h), 15, vr)) top = y;
    return top;
  };
  it("every row of the first screen is a target: lowest row 0 or none, 1x1, 9 rows", () => {
    assert.equal(reach(stack(-1), 1, 9), 8);
    assert.equal(reach(stack(0), 1, 9), 8);
    assert.equal(reach(stack(7), 1, 9), 8); // lowest + 1 = 8 = viewportRows - 1
  });
  it("below the first screen the one-row rule stays (lowest 8 and 12)", () => {
    assert.equal(reach(stack(8), 1, 9), 9);
    assert.equal(reach(stack(12), 1, 9), 13);
    assert.equal(canPlace(stack(12), "a", g(3, 13), 15, 9), true);
    assert.equal(canPlace(stack(12), "a", g(3, 14), 15, 9), false);
  });
  it("a 2x2 block ends inside the first screen: viewportRows - 2 true, - 1 false", () => {
    const layout = displayLayout([fav("w", g(10, 0, 2, 2)), fav("o", g(0, 0))], 15);
    assert.equal(canPlace(layout, "w", g(10, 7, 2, 2), 15, 9), true);
    assert.equal(canPlace(layout, "w", g(10, 8, 2, 2), 15, 9), false);
    assert.equal(reach(layout, 2, 9, "w"), 7);
  });
  it("a 2x2 block below the first screen: lowest + 1 wins over viewportRows - h", () => {
    const layout = displayLayout([fav("w", g(10, 0, 2, 2)), fav("o", g(0, 12))], 15);
    assert.equal(reach(layout, 2, 9, "w"), 13);
  });
  it("overlap and the columns still decide: occupied is false, past C - w is false, the last column is true", () => {
    const layout = displayLayout([fav("a", g(0, 0)), fav("b", g(5, 4)), fav("w", g(1, 0, 2, 1))], 15);
    assert.equal(canPlace(layout, "a", g(5, 4), 15, 9), false);
    assert.equal(canPlace(layout, "a", g(14, 0), 15, 9), true);
    assert.equal(canPlace(layout, "a", g(15, 0), 15, 9), false);
    assert.equal(canPlace(layout, "w", g(13, 8, 2, 1), 15, 9), true);
    assert.equal(canPlace(layout, "w", g(14, 8, 2, 1), 15, 9), false);
  });
  it("own row: a tile that sits below the allowed area may stay in its row or move up, not lower (with or without viewportRows)", () => {
    const layout = displayLayout([fav("a", g(0, 16)), fav("b", g(2, 0))], 15);
    for (const vr of [undefined, 9]) {
      assert.equal(canPlace(layout, "a", g(3, 16), 15, vr), true, `stay, vr ${vr}`);
      assert.equal(canPlace(layout, "a", g(3, 8), 15, vr), true, `up, vr ${vr}`);
      assert.equal(canPlace(layout, "a", g(3, 17), 15, vr), false, `down, vr ${vr}`);
    }
  });
  it("maxDropRow is the same number canPlace uses", () => {
    assert.equal(engine.maxDropRow(stack(-1), "a", 1, 9), 8);
    assert.equal(engine.maxDropRow(stack(7), "a", 1, 9), 8);
    assert.equal(engine.maxDropRow(stack(8), "a", 1, 9), 9);
    assert.equal(engine.maxDropRow(stack(12), "a", 1, 9), 13);
    assert.equal(engine.maxDropRow(stack(0), "a", 2, 9), 7);
    assert.equal(engine.maxDropRow(stack(0), "a", 1), 1);
    assert.equal(engine.maxDropRow(stack(0), "a", 1, NaN), 1);
    assert.equal(engine.maxDropRow(displayLayout([fav("a", g(0, 5)), fav("b", g(1, 0))], 15), "a", 1), 5);
  });
});

describe("clampDropCell (AS-DL-02, 03, 05, 08; decision 3)", () => {
  const clamp = (cell, size, columns = 15, maxY = 8) => engine.clampDropCell(cell, size, columns, maxY);
  it("leaves a cell inside the allowed area alone", () => {
    assert.deepEqual(clamp({ x: 3, y: 4 }, { w: 1, h: 1 }), { x: 3, y: 4 });
    assert.deepEqual(clamp({ x: 0, y: 0 }, { w: 2, h: 2 }), { x: 0, y: 0 });
    assert.deepEqual(clamp({ x: 13, y: 8 }, { w: 2, h: 1 }), { x: 13, y: 8 });
  });
  it("snaps a cell beyond the columns to C - w (1x1 and 2-wide)", () => {
    assert.deepEqual(clamp({ x: 40, y: 0 }, { w: 1, h: 1 }), { x: 14, y: 0 });
    assert.deepEqual(clamp({ x: 14, y: 0 }, { w: 2, h: 1 }), { x: 13, y: 0 });
    assert.deepEqual(clamp({ x: 22, y: 1 }, { w: 2, h: 2 }, 23), { x: 21, y: 1 });
  });
  it("snaps a negative cell to 0", () => {
    assert.deepEqual(clamp({ x: -3, y: -1 }, { w: 2, h: 1 }), { x: 0, y: 0 });
  });
  it("snaps a row beyond maxY to maxY", () => {
    assert.deepEqual(clamp({ x: 3, y: 20 }, { w: 1, h: 1 }), { x: 3, y: 8 });
    assert.deepEqual(clamp({ x: 3, y: 9 }, { w: 1, h: 1 }, 15, 8), { x: 3, y: 8 });
    assert.deepEqual(clamp({ x: 10, y: 9 }, { w: 2, h: 2 }, 15, 7), { x: 10, y: 7 });
  });
  it("the corner: pointer bottom-right on 15 x 9, 6 x 10 and 5 x 9", () => {
    assert.deepEqual(clamp({ x: 99, y: 99 }, { w: 1, h: 1 }, 15, 8), { x: 14, y: 8 });
    assert.deepEqual(clamp({ x: 99, y: 99 }, { w: 1, h: 1 }, 6, 9), { x: 5, y: 9 });
    assert.deepEqual(clamp({ x: 99, y: 99 }, { w: 1, h: 1 }, 5, 8), { x: 4, y: 8 });
  });
  it("a block wider than the grid still lands on column 0, never negative", () => {
    assert.deepEqual(engine.clampDropCell({ x: 5, y: 0 }, { w: 2, h: 1 }, 1, 3), { x: 0, y: 0 });
  });
});

describe("vertically centered defaults (docs/vertically-centered-defaults.md; AS-VC-13)", () => {
  const seven = ["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", CHROME_IDS.edit, CHROME_IDS.add, CHROME_IDS.settings];
  const SEVEN_X = [-4, -3, -1, 1, 2, 3, 4];
  const ys = (map) => seven.map((id) => map.get(id).y);
  const xs = (map) => seven.map((id) => map.get(id).x);
  const link = (refColumn, y, w = 1, h = 1) => fav(`l${refColumn}-${y}`, g(refColumn - 6, y, w, h)); // reference column -> stored

  // docs/vertical-center.md decision 2: the stored top is floor((R - h) / 2) - floor(R / 2); there is no ceiling.
  it("firstPlacementRow(R, h): tables of stored rows for h = 1 and 2", () => {
    const one = [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0];
    one.forEach((y, i) => assert.equal(engine.firstPlacementRow(i + 1, 1), y, `R=${i + 1}, h=1`));
    const two = [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1];
    two.forEach((y, i) => assert.equal(engine.firstPlacementRow(i + 1, 2), y, `R=${i + 1}, h=2`));
  });
  it("firstPlacementRow: R < h, R = h and large windows", () => {
    for (const [R, h, y] of [[1, 4, -2], [3, 4, -2], [2, 2, -1], [4, 4, -2], [9, 1, 0], [8, 1, -1], [26, 1, -1], [10, 2, -1], [9, 3, -1], [9, 4, -2], [4096, 1, -1], [4096, 4, -2]]) {
      assert.equal(engine.firstPlacementRow(R, h), y, `(${R}, ${h})`);
    }
  });
  it("the ceiling is gone: no CEILING_REFERENCE_ROWS and no centeredDefaultRow (AS-UGR-01)", () => {
    assert.equal(engine.CEILING_REFERENCE_ROWS, undefined);
    assert.equal(engine.centeredDefaultRow, undefined);
    assert.equal(viewportRows(800, 1280), 9);
  });
  it("shown in the window it was written in, a block stands at max(0, floor((R - h) / 2)) (rows 1..80, h 1..12)", () => {
    for (let rows = 1; rows <= 80; rows += 1) {
      for (let h = 1; h <= 12; h += 1) {
        const top = engine.firstPlacementRow(rows, h);
        const layout = new Map([["a", g(0, top, 1, h)]]);
        assert.equal(top + engine.rowOffset(layout, rows), Math.max(0, Math.floor((rows - h) / 2)), `(${rows}, ${h})`);
      }
    }
  });
  it("firstPlacementRow table over rows 1..40 and h = 1..5: the stored row depends only on the parity of R", () => {
    const ODD_EVEN = { 1: [0, -1], 2: [-1, -1], 3: [-1, -2], 4: [-2, -2], 5: [-2, -3] };
    for (let h = 1; h <= 5; h += 1) {
      for (let rows = 1; rows <= 40; rows += 1) assert.equal(engine.firstPlacementRow(rows, h), ODD_EVEN[h][rows % 2 === 1 ? 0 : 1], `rows ${rows}, h ${h}`);
    }
  });
  it("a taller window shows the block lower: at 26 rows in rows 12, 12, 11, 11, 10 for h = 1..5 (AS-UGR-01)", () => {
    const shown = [1, 2, 3, 4, 5].map((h) => engine.firstPlacementRow(26, h) + engine.originRow(26));
    assert.deepEqual(shown, [12, 12, 11, 11, 10]);
  });
  it("an R that is not an integer 1..4096 stores a first placement at row 0", () => {
    for (const rows of [0, -1, 1.5, NaN, Infinity, 4097, "9", null, undefined]) {
      for (const h of [1, 4]) assert.equal(engine.firstPlacementRow(rows, h), 0, `${String(rows)}, h ${h}`);
    }
  });
  it("defaultBlockRows(C) is the displayed height of the seven tiles (docs/app-settings.md decision 3)", () => {
    for (const [C, b] of [[2, 5], [4, 3], [6, 2], [8, 2], [10, 1], [12, 1], [14, 1], [22, 1], [30, 1]]) assert.equal(engine.defaultBlockRows(C), b, `C=${C}`);
  });
  // The height alone cannot tell the two start columns apart (it is the same at every width), so the shared rule is pinned in the source.
  it("defaultBlockRows starts in the column of the first placement: the same search, not a second formula", async () => {
    const src = await readFile(new URL("../src/desktopLayout.js", import.meta.url), "utf8");
    const body = src.slice(src.indexOf("export function defaultBlockRows"), src.indexOf("const validScreen"));
    assert.match(body, /let x = defaultStart\(width\);/);
    assert.match(src, /const defaultStart = \(width\) =>\s*nearestFree\(new Set\(\), width, 1, REFERENCE_COLUMNS, 0\)\.x/);
  });
  it("placeMissing with a screen: run 15 x, the y of the first-placement rule", () => {
    const m = placeMissing(seven, [], { rows: 9, columns: 14 });
    assert.deepEqual(xs(m), SEVEN_X);
    assert.deepEqual(seven.map((id) => [m.get(id).w, m.get(id).h]), [[1, 1], [2, 1], [2, 1], [1, 1], [1, 1], [1, 1], [1, 1]]);
    assert.deepEqual(ys(m), [0, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(ys(placeMissing(seven, [], { rows: 10, columns: 6 })), Array(7).fill(-1));
    assert.deepEqual(ys(placeMissing(seven, [], { rows: 9, columns: 4 })), Array(7).fill(-1));
    assert.deepEqual(ys(placeMissing(seven, [], { rows: 1, columns: 14 })), Array(7).fill(0));
  });
  it("no screen and invalid screens store the block at row 0", () => {
    const today = plain(placeMissing(seven, []));
    assert.deepEqual(Object.values(today).map((x) => x.y), Array(7).fill(0));
    const bad = [
      { rows: 0, columns: 14 }, { rows: 1.5, columns: 14 }, { rows: NaN, columns: 14 }, { rows: Infinity, columns: 14 }, { rows: "9", columns: 14 },
      { rows: 9, columns: 1 }, { rows: 9 }, { rows: 9, columns: null }, {}, null, undefined, 9
    ];
    for (const screen of bad) assert.deepEqual(plain(placeMissing(seven, [], screen)), today, JSON.stringify(screen));
  });
  it("the measurement: viewportRows of a broken clientHeight (decision 2)", () => {
    for (const h of [0, -5]) assert.deepEqual(ys(placeMissing(seven, [], { rows: viewportRows(h, 1280), columns: 14 })), Array(7).fill(0));
    const today = plain(placeMissing(seven, []));
    for (const h of [NaN, undefined, Infinity]) assert.deepEqual(plain(placeMissing(seven, [], { rows: viewportRows(h, 1280), columns: 14 })), today);
  });
  it("1..6 ids with a valid screen equal the same call with no screen (decision 1)", () => {
    const screen = { rows: 9, columns: 14 };
    const subsets = [[CHROME_IDS.settings], [CHROME_IDS.add], seven.slice(0, 4), seven.slice(0, 5), seven.slice(0, 6), [...seven.slice(0, 4), CHROME_IDS.settings], [CHROME_IDS.settings, CHROME_IDS.add]];
    const existingSets = [[], [fav("a", g(-5, 0)), fav("b", g(4, 0))], [fav("tall", g(-1, 0, 2, 2))]];
    for (const ids of subsets) for (const existing of existingSets) {
      assert.deepEqual(plain(placeMissing(ids, existing, screen)), plain(placeMissing(ids, existing)), ids.join());
    }
  });
  it("placeMissing with all seven absent and a tall screen: no ceiling, the stored row follows the block height and the parity of R (AS-UGR-01, 02)", () => {
    // [rows, stored row at b = 1, at b = 2, at b = 3, at b = 5]
    for (const [rows, one, two, three, five] of [[10, -1, -1, -2, -3], [11, 0, -1, -1, -2], [13, 0, -1, -1, -2], [17, 0, -1, -1, -2], [26, -1, -1, -2, -3], [80, -1, -1, -2, -3]]) {
      for (const columns of [10, 14, 22, 30]) {
        const m = placeMissing(seven, [], { rows, columns });
        assert.deepEqual(ys(m), Array(7).fill(one), `rows ${rows}, columns ${columns}`);
        assert.deepEqual(xs(m), SEVEN_X);
      }
      for (const [columns, y] of [[8, two], [6, two], [4, three], [2, five]]) assert.deepEqual(ys(placeMissing(seven, [], { rows, columns })), Array(7).fill(y), `rows ${rows}, columns ${columns}`);
    }
  });
  it("1..6 ids with a tall screen equal the same call with no screen: the screen does not reach the partial self-heal (AS-UGR-05)", () => {
    const subsets = [[CHROME_IDS.settings], [CHROME_IDS.add], seven.slice(0, 4), seven.slice(0, 5), seven.slice(0, 6), [...seven.slice(0, 4), CHROME_IDS.settings], [CHROME_IDS.settings, CHROME_IDS.add]];
    const existingSets = [[], [fav("a", g(-5, 0)), fav("b", g(4, 0))], [fav("tall", g(-1, 0, 2, 2))]];
    for (const screen of [{ rows: 10, columns: 14 }, { rows: 17, columns: 14 }, { rows: 26, columns: 6 }]) {
      for (const ids of subsets) for (const existing of existingSets) {
        assert.deepEqual(plain(placeMissing(ids, existing, screen)), plain(placeMissing(ids, existing)), `${ids.join()} ${JSON.stringify(screen)}`);
      }
    }
    assert.deepEqual([...placeMissing([CHROME_IDS.settings], [], { rows: 26, columns: 14 }).values()].map((x) => x.y), [0]);
  });
  describe("a target row that is not free (decision 5; AS-VC-10)", () => {
    const screen = { rows: 9, columns: 14 }; // stored target row 0
    const run = (existing, s = screen) => placeMissing(seven, existing, s);
    it("links at reference 4 and 8 in the target row: the row above", () => {
      const m = run([link(4, 0), link(8, 0)]);
      assert.deepEqual(ys(m), Array(7).fill(-1));
      assert.deepEqual(xs(m), SEVEN_X);
    });
    it("rows 0 and -1 blocked: the row below (distance 1, above first, then below)", () => {
      assert.deepEqual(ys(run([link(4, 0), link(8, 0), link(4, -1), link(8, -1)])), Array(7).fill(1));
    });
    it("a block in row 4 only does not matter", () => {
      assert.deepEqual(ys(run([link(4, 4), link(8, 4)])), Array(7).fill(0));
    });
    it("in a window of an even number of rows the search starts at row -1: blocked it gives -2, rows -1 and -2 blocked give 0", () => {
      const tall = { rows: 26, columns: 14 };
      assert.deepEqual(ys(run([link(4, -1), link(8, -1)], tall)), Array(7).fill(-2));
      assert.deepEqual(ys(run([link(4, -1), link(8, -1), link(4, -2), link(8, -2)], tall)), Array(7).fill(0));
    });
    it("the target row 0 of a 1-row screen blocked: row -1", () => {
      assert.deepEqual(ys(run([link(4, 0), link(8, 0)], { rows: 1, columns: 14 })), Array(7).fill(-1));
    });
    it("without a screen the target is row 0 and the row above is still tried first", () => {
      assert.deepEqual(ys(placeMissing(seven, [link(4, 0), link(8, 0)])), Array(7).fill(-1));
    });
    it("144 one-cell links fill rows 0..11: the row above them; rows -6..5 full: row 6", () => {
      const block = (from) => {
        const links = [];
        for (let y = from; y < from + 12; y += 1) for (let c = 0; c < 12; c += 1) links.push(link(c, y));
        return links;
      };
      assert.deepEqual(ys(run(block(0))), Array(7).fill(-1));
      assert.deepEqual(ys(run(block(-6))), Array(7).fill(6));
    });
    it("a 2x2 item covers rows 0 and 1, a link blocks row -1: the first free row by distance is row -2", () => {
      const existing = [fav("tall", g(4 - 6, 0, 2, 2)), link(6, -1)];
      assert.deepEqual(ys(run(existing)), Array(7).fill(-2));
    });
    it("hidden metrics occupy nothing; items far outside the 12 columns do not block", () => {
      const existing = [metricItem("weather:uv", g(-2, 0), false), fav("far", g(40, 0)), fav("farLeft", g(-40, 0))];
      assert.deepEqual(ys(run(existing)), Array(7).fill(0));
    });
  });
});

// Run 66 (docs/vertical-center.md): stored rows are signed; the displayed row is the stored row plus the row offset.
describe("vertical center: the origin row and the row offset (decision 3)", () => {
  const map = (...rows) => new Map(rows.map(([y, h = 1], i) => [`t${i}`, g(i, y, 1, h)]));
  const shown = (layout, rows) => [...engine.shiftRows(layout, engine.rowOffset(layout, rows)).values()].map((c) => c.y);
  const R = (height, width = 1280) => viewportRows(height, width);

  it("originRow is floor(R / 2); an R that is not an integer 1..4096 counts as 1", () => {
    for (const [rows, row] of [[1, 0], [2, 1], [9, 4], [10, 5], [26, 13], [4096, 2048]]) assert.equal(engine.originRow(rows), row, `R=${rows}`);
    for (const bad of [0, -3, 1.5, NaN, Infinity, 4097, "9", null, undefined]) assert.equal(engine.originRow(bad), 0, String(bad));
  });
  it("a grid that fits where it was put stands there, counted from the center", () => {
    assert.equal(engine.rowOffset(map([0]), 9), 4);
    assert.equal(engine.rowOffset(map([-2], [1]), 9), 4);
  });
  it("a grid that sticks out at the top is moved down to row 0", () => {
    assert.deepEqual(shown(map([-8], [0]), 9), [0, 8]);
  });
  it("a grid that sticks out at the bottom and fits is moved up to the last row (AS-VCT-05)", () => {
    assert.deepEqual(shown(map([3], [8]), R(800)), [3, 8]);
    assert.deepEqual(shown(map([3], [8]), R(600)), [1, 6]);
    assert.equal(engine.rowOffset(map([3], [8]), 9), 0);
    assert.equal(engine.rowOffset(map([3], [8]), 7), -2);
  });
  it("a grid taller than the first screen starts at row 0", () => {
    assert.deepEqual(shown(map([-1], [3], [13]), 9), [0, 4, 14]);
  });
  it("the bottom edge counts the height of a tile", () => {
    assert.deepEqual(shown(map([4, 2]), 9), [7]);
  });
  it("an empty layout gives the origin row; a hidden weather tile has no cell and does not count", () => {
    assert.equal(engine.rowOffset(new Map(), 9), 4);
    assert.equal(engine.rowOffset(new Map(), 0), 0);
    const items = [fav("a", g(0, 0)), metricItem("weather:uv", g(1, -20), false)];
    assert.equal(engine.rowOffset(displayLayout(items, 14), 9), 4);
  });
  it("an invalid R counts as 1: the top is row 0", () => {
    for (const bad of [0, 1.5, NaN, 4097, undefined]) assert.equal(engine.rowOffset(map([-3]), bad), 3, String(bad));
  });
  it("shiftRows returns a new map and leaves the input alone", () => {
    const layout = map([-3], [2, 2]);
    const out = engine.shiftRows(layout, 4);
    assert.deepEqual(plain(out), { t0: g(0, 1), t1: g(1, 6, 1, 2) });
    assert.deepEqual(plain(layout), { t0: g(0, -3), t1: g(1, 2, 1, 2) });
    assert.notEqual(out, layout);
  });
});

describe("vertical center: the tables of the spec", () => {
  // Displayed row of the top of the block or island written in that very window: [width, height, R, b, block, 3 rows, 4 rows, 5 rows]
  const TABLE = [
    [1280, 600, 7, 1, 3, 2, 1, 1], [1280, 800, 9, 1, 4, 3, 2, 2], [1280, 900, 10, 1, 4, 3, 3, 2], [1280, 1080, 13, 1, 6, 5, 4, 4],
    [1280, 1300, 15, 1, 7, 6, 5, 5], [1280, 1440, 17, 1, 8, 7, 6, 6], [1280, 2160, 26, 1, 12, 11, 11, 10],
    [500, 600, 8, 2, 3, 2, 2, 1], [500, 800, 10, 2, 4, 3, 3, 2], [500, 900, 12, 2, 5, 4, 4, 3], [500, 1080, 14, 2, 6, 5, 5, 4],
    [500, 1300, 17, 2, 7, 7, 6, 6], [500, 1440, 19, 2, 8, 8, 7, 7], [500, 2160, 29, 2, 13, 13, 12, 12]
  ];
  it("14 windows: the block and the islands of 3, 4 and 5 rows", () => {
    for (const [width, height, R, b, ...want] of TABLE) {
      assert.equal(viewportRows(height, width), R, `${width}x${height}`);
      assert.equal(engine.defaultBlockRows(effectiveColumns(width)), b, `${width}x${height}`);
      const got = [b, 3, 4, 5].map((h) => {
        const top = engine.firstPlacementRow(R, h);
        return top + engine.rowOffset(new Map([["a", g(0, top, 1, h)]]), R);
      });
      assert.deepEqual(got, want, `${width}x${height}`);
    }
  });
  it("AS-VCT-01, 02: the stored row of the first block and its displayed row", () => {
    const seven = ["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", CHROME_IDS.edit, CHROME_IDS.add, CHROME_IDS.settings];
    const first = (width, height) => {
      const rows = viewportRows(height, width);
      const columns = effectiveColumns(width);
      const stored = placeMissing(seven, [], { rows, columns });
      const items = seven.map((id) => ({ id, type: "chrome", grid: stored.get(id) }));
      const layout = displayLayout(items, columns);
      return [stored.get(CHROME_IDS.add).y, Math.min(...[...layout.values()].map((c) => c.y)) + engine.rowOffset(layout, rows)];
    };
    assert.deepEqual([600, 800, 900, 1080, 1440, 2160].map((h) => first(1280, h)), [[0, 3], [0, 4], [-1, 4], [0, 6], [0, 8], [-1, 12]]);
    for (const [width, height, row] of [[500, 600, 3], [500, 800, 4], [500, 1440, 8], [320, 568, 3], [320, 800, 4]]) {
      assert.equal(first(width, height)[1], row, `${width}x${height}`);
    }
  });
  it("written in a tall window, shown in another: the block of 2160 (AS-VCT-03)", () => {
    const layout = new Map([["a", g(0, -1)]]);
    const got = [600, 800, 900, 1080, 1440, 2160].map((h) => -1 + engine.rowOffset(layout, viewportRows(h, 1280)));
    assert.deepEqual(got, [2, 3, 4, 5, 7, 12]);
  });
  it("written in a tall window, shown in another: three tiles 8 rows apart (AS-VCT-04)", () => {
    const layout = new Map([["a", g(0, -8)], ["b", g(0, 0)], ["z", g(0, 8)]]);
    const got = [600, 800, 900, 1080, 1440, 2160].map((h) => [...engine.shiftRows(layout, engine.rowOffset(layout, viewportRows(h, 1280))).values()].map((c) => c.y));
    assert.deepEqual(got, [[0, 8, 16], [0, 8, 16], [0, 8, 16], [0, 8, 16], [0, 8, 16], [5, 13, 21]]);
  });
  it("AS-VCT-18: the first block of 2160 and 200 links added after it are 15 rows", () => {
    const stored = placeMissing(["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", CHROME_IDS.edit, CHROME_IDS.add, CHROME_IDS.settings], [], { rows: 26, columns: 14 });
    const layout = displayLayout([...stored].map(([id, grid]) => ({ id, type: "chrome", grid })), 14);
    for (let i = 0; i < 200; i += 1) layout.set(`l${i}`, placeNew(layout, { w: 1, h: 1 }, 14));
    const ysOf = [...layout.values()].map((c) => c.y);
    assert.equal(Math.max(...ysOf) - Math.min(...ysOf) + 1, 15);
    assert.deepEqual([800, 1440, 2160].map((h) => Math.min(...ysOf) + engine.rowOffset(layout, viewportRows(h, 1280))), [0, 2, 11]);
  });
});

describe("vertical center: the search for a place starts at the top row of the grid (decision 5)", () => {
  it("placeNew takes the row of the top tile, above and below row 0", () => {
    assert.deepEqual(placeNew(new Map([["a", g(0, -5)], ["b", g(0, 3)]]), { w: 1, h: 1 }, 14), g(7, -5));
    assert.deepEqual(placeNew(new Map([["a", g(0, 12)]]), { w: 1, h: 1 }, 14), g(7, 12));
    assert.deepEqual(placeNew(new Map(), { w: 1, h: 1 }, 14), g(7, 0));
  });
  it("unplaced items start at the top row of the placed ones, else at row 0", () => {
    assert.deepEqual(displayLayout([fav("a", g(0, -4)), { id: "x", type: "favorite" }], 14).get("x"), g(6, -4));
    assert.deepEqual(displayLayout([fav("a", g(0, 9)), { id: "x", type: "favorite" }], 14).get("x"), g(6, 9));
    assert.deepEqual(displayLayout([{ id: "x", type: "favorite" }], 14).get("x"), g(7, 0));
  });
  it("1..5 missing system tiles start at the top row of the existing tiles, a hidden metric does not count", () => {
    const at = (existing) => placeMissing([CHROME_IDS.settings], existing).get(CHROME_IDS.settings).y;
    assert.equal(at([fav("a", g(-5, -7)), fav("b", g(0, 2))]), -7);
    assert.equal(at([fav("a", g(-5, 6))]), 6);
    assert.equal(at([metricItem("weather:uv", g(0, -9), false), fav("a", g(-5, 2))]), 2);
    assert.equal(at([]), 0);
  });
  it("placeResized and canPlace work on negative stored rows; canPlace refuses a row above the visible top", () => {
    const layout = new Map([["a", g(2, -3)], ["b", g(3, -3)]]);
    assert.deepEqual(placeResized(layout, "a", { w: 2, h: 1 }, 14), g(4, -3, 2, 1));
    assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, 14), g(2, -3, 1, 2));
    const top = new Map([["a", g(0, 0)]]);
    assert.equal(canPlace(top, "a", g(1, -1), 14, 9), false);
    assert.equal(canPlace(top, "a", g(1, 0), 14, 9), true);
  });
  it("the packing does not depend on the shift: stored rows moved by k give the same layout moved by k", () => {
    const items = [
      ...defaultRow(), fav("a", g(-4, 0)), fav("b", g(20, 2)), fav("c", g(-30, 2, 2, 2)), fav("d", g(-30, 3)), fav("e", g(5, -3, 2, 1)),
      { id: "x", type: "favorite" }, { id: "y", type: "favorite" }
    ];
    for (const columns of [2, 4, 6, 14, 22]) {
      const base = displayLayout(items, columns);
      for (const k of [-40, -7, -1, 1, 5, 40]) {
        const moved = items.map((item) => (item.grid ? { ...item, grid: { ...item.grid, y: item.grid.y + k } } : item));
        const want = [...base].map(([id, c]) => [id, { ...c, y: c.y + k }]);
        assert.deepEqual([...displayLayout(moved, columns)], want, `${columns} columns, k ${k}`);
      }
    }
  });
});

// Run 27 (docs/tile-size-followups.md, AS-TSF-07): a 1-wide, 2-high tile at the edges. Displayed layouts are built by hand
// (a Map of displayed cells), so the expectations come from the documented rules, not from the engine's output.
describe("1×2 tile edge cases (AS-TSF-07)", () => {
  const layoutOf = (...entries) => new Map(entries);
  for (const columns of [14, 6, 4]) {
    const last = columns - 1;
    describe(`${columns} columns`, () => {
      it("resize 1×1 → 1×2 keeps its cell when the cell below is free", () => {
        const layout = layoutOf(["a", g(2, 3)], ["b", g(3, 3)]);
        assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, columns), g(2, 3, 1, 2));
      });

      it("resize 1×1 → 1×2 with the cell below occupied takes the first free 1×2 block of its own row to the right", () => {
        const layout = layoutOf(["a", g(1, 2)], ["below", g(1, 3)]);
        assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, columns), g(2, 2, 1, 2));
      });

      it("a right neighbour in the own row and the row below pushes the block one more column right", () => {
        const layout = layoutOf(["a", g(1, 2)], ["below", g(1, 3)], ["right", g(2, 2)]);
        assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, columns), g(3, 2, 1, 2));
      });

      it("in the last column with the cell below occupied there is no block to the right: rows below from column 0", () => {
        const layout = layoutOf(["a", g(last, 0)], ["below", g(last, 1)]);
        // Row 0 offers no block to the right of the last column; row 1 from column 0: (0,1) and (0,2) are free.
        assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, columns), g(0, 1, 1, 2));
      });

      it("a 1×2 in the last column fits when the two cells are free", () => {
        const layout = layoutOf(["a", g(last, 4)]);
        assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, columns), g(last, 4, 1, 2));
        assert.equal(canPlace(layout, "a", g(last, 4, 1, 2), columns), true);
        assert.equal(canPlace(layout, "a", g(last + 1, 4, 1, 2), columns), false);
      });

      it("canPlace at the bottom limit: y == maxDropRow is allowed for h = 2, one row lower is refused", () => {
        const layout = layoutOf(["a", g(0, 0, 1, 2)], ["b", g(3, 1)]);
        // short layout, first screen of 9 rows: maxDropRow = 9 − 2 = 7
        assert.equal(canPlace(layout, "a", g(1, 7, 1, 2), columns, 9), true);
        assert.equal(canPlace(layout, "a", g(1, 8, 1, 2), columns, 9), false);
      });

      it("canPlace refuses an overlap with a neighbour through the second row of the 1×2 block", () => {
        const layout = layoutOf(["a", g(0, 0)], ["n", g(2, 1)]);
        assert.equal(canPlace(layout, "a", g(2, 0, 1, 2), columns), false);
        assert.equal(canPlace(layout, "a", g(3, 0, 1, 2), columns), true);
      });

      it("displayLayout keeps two adjacent stored 1×2 tiles", () => {
        const o = originOf(columns);
        const items = [fav("a", g(1 - o, 0, 1, 2)), fav("b", g(2 - o, 0, 1, 2))];
        const layout = displayLayout(items, columns);
        assert.deepEqual(layout.get("a"), g(1, 0, 1, 2));
        assert.deepEqual(layout.get("b"), g(2, 0, 1, 2));
      });

      it("displayLayout: the stored 1×2 keeps its cell, the later stored neighbour that it overlaps takes the next free cell of its row", () => {
        const o = originOf(columns);
        const items = [fav("a", g(1 - o, 0, 1, 2)), fav("b", g(1 - o, 1))];
        const layout = displayLayout(items, columns);
        assert.deepEqual(layout.get("a"), g(1, 0, 1, 2));
        assert.deepEqual(layout.get("b"), g(2, 1)); // (1,1) is taken by a's second row; b takes the next free cell of its row
      });
    });
  }

  it("placeResized never looks left of the tile's own column in its row, although free blocks exist there (14 columns)", () => {
    const layout = layoutOf(["a", g(5, 2)], ["below", g(5, 3)]);
    const spot = placeResized(layout, "a", { w: 1, h: 2 }, 14);
    assert.deepEqual(spot, g(6, 2, 1, 2)); // (0..4, 2..3) are free but lie left of column 5
  });

  describe("maxDropRow for h = 2 (three separate terms)", () => {
    it("a short layout: viewportRows − h wins", () => {
      const layout = layoutOf(["a", g(0, 0, 1, 2)], ["b", g(3, 1)]);
      assert.equal(engine.maxDropRow(layout, "a", 2, 9), 7); // lowest other bottom 1 + 1 = 2, own y 0, screen 9 − 2 = 7
    });

    it("a tall layout: one row below the lowest other tile wins", () => {
      const layout = layoutOf(["a", g(0, 0, 1, 2)], ["b", g(3, 11)]);
      assert.equal(engine.maxDropRow(layout, "a", 2, 9), 12); // lowest other bottom 11 + 1 = 12 beats 7
    });

    it("a 1×2 as the lowest other tile counts by its bottom row", () => {
      const layout = layoutOf(["a", g(0, 0, 1, 2)], ["b", g(3, 11, 1, 2)]);
      assert.equal(engine.maxDropRow(layout, "a", 2, 9), 13); // b occupies rows 11..12, so the block may start at row 13
    });

    it("the own row below both wins", () => {
      const layout = layoutOf(["a", g(0, 20, 1, 2)], ["b", g(3, 1)]);
      assert.equal(engine.maxDropRow(layout, "a", 2, 9), 20); // own y 20 beats 7 and 2
    });
  });

  describe("clampDropCell for a 1-wide tile", () => {
    it("keeps x ≤ columns − w and y ≤ maxY (h plays no part here)", () => {
      assert.deepEqual(engine.clampDropCell({ x: 99, y: 99 }, { w: 1 }, 14, 7), { x: 13, y: 7 });
      assert.deepEqual(engine.clampDropCell({ x: 99, y: 99 }, { w: 2 }, 14, 7), { x: 12, y: 7 });
      assert.deepEqual(engine.clampDropCell({ x: -3, y: -3 }, { w: 1 }, 4, 7), { x: 0, y: 0 });
    });
  });
});

// Run 47 (docs/drag-scroll-target.md decisions 2a/2b): the pure arithmetic of the page-height hold.
describe("pageHoldHeight (settling: the pure formula)", () => {
  const hold = (scrollY, clientHeight, naturalHeight, previousHold) =>
    engine.pageHoldHeight({ scrollY, clientHeight, naturalHeight, previousHold });

  it("scrollY 0 holds nothing", () => {
    assert.equal(hold(0, 800, 1384), 0);
  });

  it("a page that fits holds nothing", () => {
    assert.equal(hold(0, 800, 800), 0); // scrollHeight is never below clientHeight: a fitting page is natural = client
    assert.equal(hold(0, 800, 801), 0);
  });

  it("scrollY at restingMax + 80 holds 80", () => {
    assert.equal(hold(584 + 80, 800, 1384), 80);
  });

  it("exactly equal holds nothing, below restingMax holds nothing", () => {
    assert.equal(hold(584, 800, 1384), 0);
    assert.equal(hold(300, 800, 1384), 0);
  });

  it("fractional values round the hold up (never short by a fraction)", () => {
    assert.equal(hold(583.6, 800, 1383.2), 1); // 1383.6 − 1383.2 = 0.4 -> 1
    assert.equal(hold(584.4, 800, 1384), 1); // 0.4 -> 1
  });

  it("a fractional naturalHeight never leaves a hold that holdReleasable refuses at scrollY <= restingMax", () => {
    for (const natural of [1383.2, 1383.5, 1383.9, 1384]) {
      const clientHeight = 800;
      const restingMax = natural - clientHeight;
      assert.equal(hold(restingMax, clientHeight, natural), 0, `natural ${natural} at restingMax`);
      assert.equal(hold(restingMax - 0.3, clientHeight, natural), 0, `natural ${natural} just below restingMax`);
    }
    // a hold that exists is released once scrollY comes back to restingMax
    const h = hold(583.6 + 0.8, 800, 1383.2);
    assert.ok(h >= 1);
    assert.equal(engine.holdReleasable({ scrollY: 1383.2 - 800, clientHeight: 800, naturalHeight: 1383.2 }), true);
  });

  it("previousHold smaller than the formula wins (outside the settling it only shrinks)", () => {
    assert.equal(hold(584 + 80, 800, 1384, 30), 30);
    assert.equal(hold(584 + 80, 800, 1384, 0), 0);
  });

  it("previousHold larger than the formula: the formula wins", () => {
    assert.equal(hold(584 + 20, 800, 1384, 80), 20);
    assert.equal(hold(584, 800, 1384, 80), 0);
  });

  it("a missing or non-numeric previousHold is the pure formula", () => {
    assert.equal(hold(584 + 80, 800, 1384, undefined), 80);
    assert.equal(hold(584 + 80, 800, 1384, null), 80);
    assert.equal(hold(584 + 80, 800, 1384, "30"), 80);
    assert.equal(hold(584 + 80, 800, 1384, Number.NaN), 80);
  });

  it("invalid inputs are a safe 0", () => {
    assert.equal(hold(Number.NaN, 800, 1384), 0);
    assert.equal(hold(664, undefined, 1384), 0);
    assert.equal(hold(664, 800, "1384"), 0);
    assert.equal(hold(Infinity, 800, 1384), 0);
    assert.equal(engine.pageHoldHeight(), 0);
  });
});

describe("holdReleasable (+1 px absorbs fractions)", () => {
  const releasable = (scrollY, clientHeight, naturalHeight) => engine.holdReleasable({ scrollY, clientHeight, naturalHeight });

  it("is true at and below natural + 1, false above", () => {
    assert.equal(releasable(584, 800, 1384), true);
    assert.equal(releasable(585, 800, 1384), true); // exactly natural + 1
    assert.equal(releasable(585.01, 800, 1384), false);
    assert.equal(releasable(0, 800, 1384), true);
    assert.equal(releasable(664, 800, 1384), false);
  });

  it("invalid inputs are false (never release on garbage)", () => {
    assert.equal(releasable(Number.NaN, 800, 1384), false);
    assert.equal(releasable(0, undefined, 1384), false);
    assert.equal(releasable(0, 800, "1384"), false);
    assert.equal(engine.holdReleasable(), false);
  });
});

// Run 49 (docs/typography-copy.md decision 4, AS-TYP-04): "Widget is wider than the grid" becomes "Tile is wider than the grid".
// No test pinned this message before. A block can only be wider than the grid when `columns` is below the engine's own minimum
// of 2, so the sites are reached by calling the engine with a single column. Three throw sites: `firstFree` (placeResized, and the
// anchored repack of displayLayout), `nearestFree` (placeNew, and the unplaced items of displayLayout) and `nearestFreeAround`
// (placeMissing with a first screen).
describe("a tile wider than the grid says tile (run 49)", () => {
  const MESSAGE = "Tile is wider than the grid";
  const tooWide = (error) => error instanceof RangeError && error.message === MESSAGE;

  it("placeNew (nearestFree): a 2-wide block in a 1-column grid", () => {
    assert.throws(() => placeNew(new Map(), { w: 2, h: 1 }, 1), tooWide);
    assert.deepEqual(placeNew(new Map(), { w: 1, h: 1 }, 1), g(0, 0), "a block that fits is placed");
  });

  it("placeResized (firstFree): a resize to 2 wide in a 1-column grid", () => {
    const layout = new Map([["a", g(0, 0)]]);
    assert.throws(() => placeResized(layout, "a", { w: 2, h: 1 }, 1), tooWide);
    assert.deepEqual(placeResized(layout, "a", { w: 1, h: 2 }, 1), g(0, 0, 1, 2), "a resize that fits is placed");
  });

  it("displayLayout, anchored repack (firstFree): a stored 2-wide grid in 1 column", () => {
    assert.throws(() => displayLayout([fav("a", g(0, 0, 2, 1))], 1), tooWide);
  });

  it("displayLayout, unplaced item (nearestFree) in 1 column: an unplaced precipitation metric (2 wide by default) throws, an unplaced link does not (whatever tileSize it carries)", () => {
    assert.throws(() => displayLayout([{ id: "weather:precipitation", type: "weather-metric", enabled: true }], 1), tooWide);
    assert.doesNotThrow(() => displayLayout([{ id: "a", type: "favorite", tileSize: "wide" }], 1), "a link is 1 wide whatever tileSize it carries");
  });

  it("placeMissing never throws with the fixed default widths (the nearestFreeAround site is guarded by the seven tiles' 9 of 12 columns)", () => {
    assert.equal(placeMissing(["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", "chrome:edit", "chrome:add", "chrome:settings"], [], { rows: 4, columns: 14 }).size, 7);
  });

  it("the source has no other wording: three throw sites, all saying Tile, none saying Widget", async () => {
    const src = await readFile(new URL("../src/desktopLayout.js", import.meta.url), "utf8");
    assert.equal((src.match(/throw new RangeError\("Tile is wider than the grid"\)/g) ?? []).length, 3);
    assert.doesNotMatch(src, /Widget is wider/);
  });
});

// Run 69 (docs/tidy-up.md decisions 4-7). The expectations are literals of the spec, not calls of the functions under test.
describe("tidy up: the width of the block (decision 6, AS-TDY-04)", () => {
  const N = [2, 8, 12, 20, 30, 60, 100, 408];
  const TABLE = [ // window, C, R, W per N
    ["1280x800", 14, 9, [2, 4, 4, 6, 8, 10, 12, 12]],
    ["1920x1080", 22, 13, [2, 4, 4, 6, 8, 10, 12, 12]],
    ["2560x1440", 30, 17, [2, 4, 4, 6, 8, 10, 12, 12]],
    ["1024x600", 12, 7, [2, 4, 4, 6, 8, 10, 12, 12]],
    ["768x1024", 8, 12, [2, 2, 4, 4, 4, 6, 8, 8]],
    ["500x800", 6, 10, [2, 2, 2, 4, 4, 6, 6, 6]],
    ["320x568", 4, 9, [2, 2, 2, 4, 4, 4, 4, 4]]
  ];
  for (const [name, columns, rows, widths] of TABLE) {
    it(`${name}: C = ${columns}, R = ${rows}`, () => {
      const [w, h] = name.split("x").map(Number);
      assert.deepEqual([effectiveColumns(w), viewportRows(h, w)], [columns, rows]);
      assert.deepEqual(N.map((cells) => engine.tidyWidth(cells, columns, rows)), widths);
    });
  }
  it("never wider than one row of all the cells: two tiles stay centered in a low window", () => {
    assert.deepEqual([engine.tidyWidth(2, 14, 4), engine.tidyWidth(3, 22, 2), engine.tidyWidth(5, 14, 1)], [2, 4, 6]);
  });

  it("a window without a height counts as one row", () => {
    // 30 cells, 14 columns: 12 by 3 rows is the flattest block there is
    assert.equal(engine.tidyWidth(30, 14, undefined), 12);
  });

  it("a tie goes to the wider block: 8 cells at 4:4 are 2x4 and 4x2, both 2 away from the square", () => {
    assert.equal(engine.tidyWidth(8, 4, 4), 4);
  });
});

describe("tidy up: the packing (decisions 4, 5, 7)", () => {
  const cells = (map) => Object.fromEntries([...map].map(([id, { x, y, w, h }]) => [id, [x, y, w, h]]));

  it("the example of decision 5 in 1280x800: F moves up beside C, the block is 6 wide and centered (AS-TDY-02)", () => {
    const items = [
      fav("E", g(-7, 4, 2, 1)), chromeItem("add", g(5, 6)), fav("A", g(-5, -4, 2, 1)), fav("D", g(3, 0, 2, 1)),
      fav("B", g(2, -4, 2, 2)), fav("F", g(0, 5, 1, 2)), fav("C", g(6, -4)), chromeItem("G", g(-7, 6)), chromeItem("S", g(6, 6))
    ];
    assert.deepEqual(cells(engine.tidyLayout(items, 14, 9)), {
      A: [-3, -1, 2, 1], B: [-1, -1, 2, 2], C: [1, -1, 1, 1], F: [2, -1, 1, 2],
      D: [-3, 0, 2, 1], G: [1, 0, 1, 1], E: [-3, 1, 2, 1], add: [-1, 1, 1, 1], S: [0, 1, 1, 1]
    });
  });

  it("the seven default tiles (AS-TDY-03)", () => {
    assert.deepEqual(cells(engine.tidyLayout(defaultRow(), 14, 9)), {
      "weather:temperature": [-2, -1, 1, 1], "weather:precipitation": [-1, -1, 2, 1], "weather:uv": [1, -1, 1, 1],
      "weather:airQuality": [-2, 0, 2, 1], "chrome:edit": [0, 0, 1, 1], "chrome:add": [1, 0, 1, 1], "chrome:settings": [-2, 1, 1, 1]
    });
    assert.deepEqual(cells(engine.tidyLayout(defaultRow(), 4, 9)), {
      "weather:temperature": [-1, -2, 1, 1], "weather:uv": [0, -2, 1, 1], "weather:precipitation": [-1, -1, 2, 1],
      "weather:airQuality": [-1, 0, 2, 1], "chrome:edit": [-1, 1, 1, 1], "chrome:add": [0, 1, 1, 1], "chrome:settings": [-1, 2, 1, 1]
    });
  });

  it("a hidden weather tile takes no part (AS-TDY-19 b)", () => {
    const items = [metricItem("weather:uv", g(0, 0), false), chromeItem("a", g(3, 3)), chromeItem("b", g(5, 0))];
    assert.deepEqual(cells(engine.tidyLayout(items, 14, 9)), { b: [-1, 0, 1, 1], a: [0, 0, 1, 1] });
  });

  it("the order is the one a narrow window shows: a wrapped tile is taken where it is seen (decision 4)", () => {
    // 14 columns wide, shown in 4: `far` does not fit its column and wraps to the first free cell of its row
    const items = [fav("near", g(0, 0)), fav("far", g(6, -1)), fav("left", g(-2, -1))];
    assert.deepEqual([...displayLayout(items, 4)].map(([id, { x, y }]) => [id, x, y]), [["left", 0, -1], ["far", 3, -1], ["near", 2, 0]]);
    assert.deepEqual(cells(engine.tidyLayout(items, 4, 9)), { left: [-1, -1, 1, 1], far: [0, -1, 1, 1], near: [-1, 0, 1, 1] });
  });

  it("a tile that wraps below another one is taken after it, although its stored row is higher (decision 4)", () => {
    // shown in 4 columns: row 0 is a, tall, b; `wide` wraps to row 1, right of `tall`; `low` stands before it in row 1
    const items = [fav("a", g(-2, 0)), fav("tall", g(-1, 0, 1, 2)), fav("b", g(0, 0)), fav("wide", g(5, 0, 2, 1)), fav("low", g(-2, 1))];
    assert.deepEqual(cells(displayLayout(items, 4)), { a: [0, 0, 1, 1], tall: [1, 0, 1, 2], b: [2, 0, 1, 1], wide: [2, 1, 2, 1], low: [0, 1, 1, 1] });
    assert.deepEqual(cells(engine.tidyLayout(items, 4, 9)), { a: [-1, -2, 1, 1], tall: [0, -2, 1, 2], b: [-1, -1, 1, 1], low: [-1, 0, 1, 1], wide: [-1, 1, 2, 1] });
  });

  it("a gap that nothing can fill stays (R8): five 1x1 and a 2x1, two columns", () => {
    const sizes = [...Array(5).fill({ w: 1, h: 1 }), { w: 2, h: 1 }];
    assert.deepEqual(engine.packSizes(sizes, 2).at(-1), g(0, 3, 2, 1));
  });

  it("a gap takes the nearest next tile that fits, not a later one", () => {
    assert.deepEqual(
      engine.packSizes([{ w: 1, h: 1 }, { w: 2, h: 1 }, { w: 1, h: 2 }, { w: 1, h: 1 }], 2),
      [g(0, 0), g(0, 2, 2, 1), g(1, 0, 1, 2), g(0, 1)]
    );
  });

  it("a block taller than the screen: the row of the first placement for its height", () => {
    const items = Array.from({ length: 200 }, (_, i) => fav(`f${i}`, g(-6 + 2 * (i % 6), Math.floor(i / 6), 2, 1)));
    const ys = [...engine.tidyLayout(items, 14, 9).values()].map((cell) => cell.y);
    assert.deepEqual([Math.min(...ys), Math.max(...ys)], [-17, 16]); // 34 rows: floor((9 - 34) / 2) - 4
  });

  // A fixed seed, so a failure repeats.
  it("random sets: every tile once, no overlap, inside W, stable, an empty cell only without a narrow tile left", () => {
    let seed = 69;
    const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
    for (let round = 0; round < 300; round += 1) {
      const [columns, rows] = [[14, 9], [22, 13], [12, 7], [8, 12], [6, 10], [4, 9], [4, 3], [2, 5]][next(8)];
      const items = Array.from({ length: 2 + next(40) }, (_, i) => fav(`t${i}`, g(next(30) - 15, next(20) - 10, 1 + next(2), 1 + next(2))));
      const out = engine.tidyLayout(items, columns, rows);
      const width = 2 * Math.max(...[...out.values()].map((cell) => -cell.x));
      assert.ok(width <= Math.min(12, columns));
      assert.deepEqual([...out.keys()].sort(), items.map((item) => item.id).sort());
      const taken = new Map();
      for (const [id, cell] of out) {
        const { w, h } = items.find((item) => item.id === id).grid;
        assert.deepEqual([cell.w, cell.h], [w, h]);
        assert.ok(cell.x >= -width / 2 && cell.x + w <= width / 2);
        for (let dx = 0; dx < w; dx += 1) for (let dy = 0; dy < h; dy += 1) {
          const key = `${cell.x + dx},${cell.y + dy}`;
          assert.ok(!taken.has(key), `round ${round}: ${key} twice`);
          taken.set(key, id);
        }
      }
      const top = Math.min(...[...out.values()].map((cell) => cell.y));
      const lastRow = Math.max(...[...out.values()].map((cell) => cell.y));
      for (let y = top; y <= lastRow; y += 1) for (let x = -width / 2; x < width / 2; x += 1) {
        if (taken.has(`${x},${y}`)) continue;
        assert.ok(![...out.values()].some((cell) => cell.w === 1 && (cell.y > y || (cell.y === y && cell.x > x))), `round ${round}: a narrow tile was left for ${x},${y}`);
      }
      const tidied = items.map((item) => ({ ...item, grid: out.get(item.id) }));
      assert.deepEqual(plain(engine.tidyLayout(tidied, columns, rows)), plain(out), `round ${round}: stable`);
      assert.equal(engine.isTidy(tidied, columns, rows), true);
    }
  });

  it("isTidy compares every stored cell, and only of tiles on the grid", () => {
    const tidy = [chromeItem("s", g(-1, 0)), chromeItem("a", g(0, 0)), metricItem("weather:uv", g(9, 9), false)];
    assert.equal(engine.isTidy(tidy, 14, 9), true);
    assert.equal(engine.isTidy([{ ...tidy[0], grid: g(-1, 1) }, tidy[1]], 14, 9), false);
    assert.equal(engine.isTidy([{ ...tidy[0], grid: null }, tidy[1]], 14, 9), false);
  });
});

// docs/late-links.md decision 4. Cells are displayed cells; the expected ones are worked out by hand from the rule.
describe("displayLayout: late links (AS-LTL-02, 03)", () => {
  // `tiles` and `late`: [id, x, y, w, h] at `columns`, in the order of the list, the late ones first (so that the order of the list alone never helps).
  function check(columns, tiles, late, expected) {
    const make = ([id, x, y, w = 1, h = 1]) => favAt(columns)(id, g(x, y, w, h));
    const others = tiles.map(make);
    const layout = displayLayout([...late.map((tile) => ({ ...make(tile), late: true })), ...others], columns);
    const alone = displayLayout(others, columns);
    for (const [id, spot] of alone) assert.deepEqual(layout.get(id), spot, `${id} has not moved`);
    assert.deepEqual(Object.fromEntries(late.map(([id]) => [id, layout.get(id)])), expected);
  }
  const top = ["top", 0, 0];

  it("a free own cell is kept", () => {
    check(14, [top, ["a", 5, 3]], [["b", 6, 3]], { b: g(6, 3) });
  });
  it("the same distance in the row and above or below: the row wins; left and right: the right one", () => {
    check(14, [top, ["a", 5, 3]], [["b", 5, 3]], { b: g(6, 3) });
    check(6, [top, ["a", 2, 3]], [["b", 2, 3]], { b: g(3, 3) });
    check(4, [top, ["a", 1, 3]], [["b", 1, 3]], { b: g(2, 3) });
  });
  it("the same distance above and below: the row below", () => {
    check(14, [top, ["l", 4, 3], ["a", 5, 3], ["r", 6, 3]], [["b", 5, 3]], { b: g(5, 4) });
    check(4, [top, ["l", 0, 3], ["a", 1, 3], ["r", 2, 3]], [["b", 1, 3]], { b: g(1, 4) });
  });
  it("the straight distance counts, not the rows: a cell two rows up is nearer than one three columns away", () => {
    const wall = [1, 2, 3, 4, 5].flatMap((x) => [3, 4, 5].map((y) => [`w${x}${y}`, x + 2, y]));
    check(14, [top, ...wall], [["b", 5, 4]], { b: g(5, 6) });
    const low = [1, 2, 3, 4, 5].flatMap((x) => [3, 4, 5, 6, 7].map((y) => [`w${x}${y}`, x + 2, y]));
    check(14, [top, ...low], [["b", 5, 4]], { b: g(5, 2) });
  });
  it("never above the first row of the grid", () => {
    check(14, [["l", 4, 0], ["a", 5, 0], ["r", 6, 0], ["d", 5, 1]], [["b", 5, 0]], { b: g(6, 1) });
    // a late link in its own free cell counts as placed: it sets the first row for the next ones
    check(14, [["l", 4, 0], ["a", 5, 0], ["r", 6, 0], ["d", 5, 1]], [["b", 5, 0], ["o", 9, -1]], { b: g(5, -1), o: g(9, -1) });
  });
  it("a 2x2 link takes the nearest block of its size", () => {
    check(14, [top, ["a", 5, 3]], [["b", 4, 2, 2, 2]], { b: g(3, 2, 2, 2) });
    check(4, [top, ["a", 1, 3]], [["b", 0, 2, 2, 2]], { b: g(0, 1, 2, 2) });
  });
  it("two late links of one cell go in the order of the list", () => {
    check(14, [top], [["q", 8, 3], ["p", 8, 3]], { q: g(8, 3), p: g(9, 3) });
    check(14, [top, ["a", 5, 3]], [["q", 5, 3], ["p", 5, 3]], { q: g(6, 3), p: g(4, 3) });
    check(4, [top, ["a", 1, 3]], [["q", 1, 3], ["p", 1, 3]], { q: g(2, 3), p: g(0, 3) });
  });
  it("a late link with a free own cell is not pushed out by a displaced one", () => {
    check(14, [top, ["a", 5, 3]], [["d", 5, 3], ["o", 6, 3]], { d: g(4, 3), o: g(6, 3) });
    check(6, [top, ["a", 2, 3]], [["d", 2, 3], ["o", 3, 3]], { d: g(1, 3), o: g(3, 3) });
  });
  it("two portions: c comes for the cell where b stands, and b goes to its next nearest one", () => {
    check(14, [top, ["a", 5, 3]], [["b", 5, 3]], { b: g(6, 3) });
    check(14, [top, ["a", 5, 3]], [["b", 5, 3], ["c", 6, 3]], { b: g(4, 3), c: g(6, 3) });
    check(4, [top, ["a", 1, 3]], [["b", 1, 3], ["c", 2, 3]], { b: g(0, 3), c: g(2, 3) });
  });
  it("displaced links go by rows from the top, not by the list", () => {
    const tiles = [["a", 5, 3], ["a1", 4, 3], ["a2", 6, 3], ["a3", 5, 2], ["b", 5, 5], ["b1", 4, 5], ["b2", 6, 5], ["b3", 5, 6]];
    check(14, [top, ...tiles], [["low", 5, 5], ["high", 5, 3]], { high: g(5, 4), low: g(6, 6) });
  });
  it("a cell outside a narrow window: the nearest place inside", () => {
    check(4, [top], [["b", 7, 1]], { b: g(3, 1) });
    check(4, [top, ["a", 3, 1]], [["b", 7, 1]], { b: g(3, 2) });
    check(6, [top], [["b", 5, 2, 2, 1]], { b: g(4, 2, 2, 1) });
  });
  it("a tile without a cell is placed after the late links", () => {
    const layout = displayLayout([fav("n"), favAt(6)("a", g(0, 0)), { ...favAt(6)("b", g(3, 0)), late: true }], 6);
    assert.deepEqual(plain(layout), { a: g(0, 0), b: g(3, 0), n: g(2, 0) });
  });
  it("200 links, 40 of them late: no overlap, the others stand where they stood", () => {
    const items = Array.from({ length: 200 }, (_, i) => ({
      ...fav(`f${i}`, g((i % 12) - 6, Math.floor(i / 12), i % 7 === 0 ? 2 : 1, i % 11 === 0 ? 2 : 1)), ...(i % 5 === 0 && { late: true })
    }));
    for (const columns of [14, 6, 4]) {
      const layout = displayLayout(items, columns);
      assert.equal(layout.size, 200);
      const cells = [...layout.values()].flatMap(({ x, y, w, h }) => Array.from({ length: w * h }, (_, i) => `${x + (i % w)},${y + Math.floor(i / w)}`));
      assert.equal(new Set(cells).size, cells.length, `${columns}: no overlap`);
      assert.ok([...layout.values()].every(({ x, w }) => x >= 0 && x + w <= columns));
      for (const [id, spot] of displayLayout(items.filter((item) => !item.late), columns)) assert.deepEqual(layout.get(id), spot, `${columns}: ${id}`);
    }
  });
});

// Run 76 (docs/size-for-all.md decisions 2 and 6). The expectations are literals of the spec, not calls of the functions under test.
describe("one size for all tiles: the packing (AS-SFA-02, 03)", () => {
  const SIZES = { "1x1": { w: 1, h: 1 }, "1x2": { w: 1, h: 2 }, "2x1": { w: 2, h: 1 }, "2x2": { w: 2, h: 2 } };
  const cells = (map) => Object.fromEntries([...map].map(([id, { x, y, w, h }]) => [id, [x, y, w, h]]));
  // A drawing of the spec: one letter per cell, `.` is empty; [left, top] is the stored cell of the left top corner.
  const drawn = ([left, top], rows) => {
    const out = {};
    rows.forEach((row, y) => row.split(" ").forEach((id, x) => {
      if (id === ".") return;
      out[id] ??= [left + x, top + y, 1, 1];
      out[id][2] = left + x - out[id][0] + 1;
      out[id][3] = top + y - out[id][1] + 1;
    }));
    return out;
  };

  const TABLE = { // temperature, precipitation, air quality, UV, Edit grid, Add, Settings
    "1x1": [[-2, -1], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0]],
    "1x2": [[-2, -1], [-1, -1], [0, -1], [1, -1], [-2, 1], [-1, 1], [0, 1]],
    "2x1": [[-2, -1], [0, -1], [-2, 0], [0, 0], [-2, 1], [-1, 1], [0, 1]],
    "2x2": [[-3, -2], [-1, -2], [1, -2], [-3, 0], [-1, 0], [0, 0], [1, 0]]
  };
  for (const [key, places] of Object.entries(TABLE)) {
    it(`the seven default tiles at ${key}, the system tiles stay 1×1`, () => {
      const size = SIZES[key];
      const expected = Object.fromEntries(defaultRow().map((item, i) =>
        [item.id, [...places[i], ...(item.type === "chrome" ? [1, 1] : [size.w, size.h])]]));
      assert.deepEqual(cells(engine.tidyLayout(defaultRow(), 14, 9, size)), expected);
    });
  }

  // A, B, C, Edit grid (#), Add (+), Settings (*), D, E, F of mixed sizes, each in a row of its own.
  const SIX = [["A", 2, 2], ["B", 1, 1], ["C", 2, 1], ["#"], ["+"], ["*"], ["D", 1, 2], ["E", 1, 1], ["F", 2, 2]]
    .map(([id, w = 1, h = 1], i) => (w === 1 && "#+*".includes(id) ? chromeItem(id, g(-1, 2 * i)) : fav(id, g(-1, 2 * i, w, h))));
  const DRAWINGS = {
    "1x1": [[-2, -1], ["A B C #", "+ * D E", "F . . ."]],
    "1x2": [[-3, -1], ["A B C # + *", "A B C D E F", ". . . D E F"]],
    "2x1": [[-3, -1], ["A A B B C C", "# + * D D .", "E E F F . ."]],
    "2x2": [[-4, -2], ["A A B B C C # +", "A A B B C C * .", "D D E E F F . .", "D D E E F F . ."]]
  };
  for (const [key, [corner, rows]] of Object.entries(DRAWINGS)) {
    it(`six links of mixed sizes at ${key}`, () => {
      assert.deepEqual(cells(engine.tidyLayout(SIX, 14, 9, SIZES[key])), drawn(corner, rows));
    });
  }

  it("the order is read before the sizes change: a tile that grows does not push its neighbour behind a system tile", () => {
    const items = [fav("A", g(-1, 0)), chromeItem("#", g(1, 0)), fav("B", g(0, 0))];
    assert.deepEqual(cells(engine.tidyLayout(items, 4, 3, SIZES["2x2"])), drawn([-2, -1], ["A A B B", "A A B B", "# . . ."]));
  });

  it("a hidden weather tile takes no part", () => {
    const items = [metricItem("weather:uv", g(-1, 0), false), fav("A", g(0, 0))];
    assert.deepEqual(cells(engine.tidyLayout(items, 14, 9, SIZES["2x2"])), { A: [-1, -1, 2, 2] });
  });

  it("links and weather tiles are resizable, the system tiles are not", () => {
    assert.deepEqual([fav("A", g(0, 0)), metricItem("weather:uv", g(1, 0)), chromeItem("chrome:add", g(2, 0))].map(engine.isResizable), [true, true, false]);
  });

  it("isTidy with a size asks for the packing at that size", () => {
    const items = [fav("A", g(-1, 0))];
    assert.equal(engine.isTidy(items, 14, 9), true);
    assert.equal(engine.isTidy(items, 14, 9, SIZES["2x1"]), false);
    assert.equal(engine.isTidy([fav("A", g(-1, 0, 2, 1))], 14, 9, SIZES["2x1"]), true);
  });

  // A fixed seed, so a failure repeats.
  it("random grids: sizes, no overlap, the order of the links and weather tiles, a second application changes nothing", () => {
    let seed = 76;
    const next = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
    const reading = (map) => [...map].sort(([, a], [, b]) => a.y - b.y || a.x - b.x).map(([id]) => id).filter((id) => !id.startsWith("chrome:"));
    for (let round = 0; round < 300; round += 1) {
      const [columns, rows] = [[14, 9], [22, 13], [12, 7], [8, 12], [6, 10], [4, 9], [4, 3], [2, 5]][next(8)];
      const size = Object.values(SIZES)[next(4)];
      const place = () => g(next(30) - 15, next(20) - 10, 1 + next(2), 1 + next(2));
      const items = [
        ...Array.from({ length: 1 + next(40) }, (_, i) => fav(`t${i}`, place())),
        ...["weather:uv", "weather:airQuality"].map((id) => metricItem(id, place(), next(3) > 0)),
        ...Object.values(CHROME_IDS).map((id) => chromeItem(id, g(next(30) - 15, next(20) - 10)))
      ];
      const out = engine.tidyLayout(items, columns, rows, size);
      const shown = displayLayout(items, columns);
      assert.deepEqual([...out.keys()].sort(), [...shown.keys()].sort(), `round ${round}: tiles`);
      const taken = new Set();
      for (const [id, cell] of out) {
        assert.deepEqual([cell.w, cell.h], id.startsWith("chrome:") ? [1, 1] : [size.w, size.h], `round ${round}: size of ${id}`);
        for (let dx = 0; dx < cell.w; dx += 1) for (let dy = 0; dy < cell.h; dy += 1) {
          const key = `${cell.x + dx},${cell.y + dy}`;
          assert.ok(!taken.has(key), `round ${round}: ${key} twice`);
          taken.add(key);
        }
      }
      assert.deepEqual(reading(out), reading(shown), `round ${round}: order`);
      const sized = items.map((item) => ({ ...item, grid: out.get(item.id) ?? item.grid }));
      assert.deepEqual(plain(engine.tidyLayout(sized, columns, rows, size)), plain(out), `round ${round}: stable`);
      assert.equal(engine.isTidy(sized, columns, rows, size), true, `round ${round}: tidy with the size`);
      assert.equal(engine.isTidy(sized, columns, rows), true, `round ${round}: tidy`);
    }
  });
});
