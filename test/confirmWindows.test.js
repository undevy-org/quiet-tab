import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gridPair, pairStep } from "../src/confirmWindows.js";
import { displayLayout, sameGrid, tidyLayout, toDisplayed } from "../src/desktopLayout.js";

// The two small grids of Tidy up the grid? (docs/confirmations.md decision 5). Places are counted from the middle line of the grid.
const link = (id, x, y, w = 1, h = 1) => ({ id, type: "favorite", grid: { x, y, w, h } });
const metric = (id, x, y, enabled = true) => ({ id, type: "weather-metric", enabled, grid: { x, y, w: 1, h: 1 } });
const own = (x, y) => ["edit", "add", "settings"].map((role, i) => ({ id: `chrome:${role}`, type: "chrome", role, grid: { x: x + i, y, w: 1, h: 1 } }));
const all = (items) => new Set(items.map(({ id }) => id));
const plain = (cells) => Object.fromEntries([...cells].map(([id, { x, y, w, h }]) => [id, [x, y, w, h]]));

describe("gridPair", () => {
  it("Now is the grid as it stands, After the packing, both from the middle line and from their first row", () => {
    const items = [link("a", -3, 5), link("b", 2, 8, 2, 1)];
    const pair = gridPair(items, { columns: 14, rows: 9, drawn: all(items) });
    assert.deepEqual(plain(pair.now.cells), { a: [-3, 0, 1, 1], b: [2, 3, 2, 1] });
    assert.deepEqual([pair.now.rows, pair.after.rows, pair.reach], [4, 2, 4]);
    assert.deepEqual(plain(pair.after.cells), { a: [-1, 0, 1, 1], b: [-1, 1, 2, 1] });
  });

  it("only what the grid draws: one Set a city for all weather tiles, in the place it has before and after", () => {
    const items = [metric("weather:temperature", 0, 0), metric("weather:uv", 1, 0), link("a", 0, 6)];
    const drawn = new Set(["weather:temperature", "a"]);
    const pair = gridPair(items, { columns: 14, rows: 9, drawn });
    assert.deepEqual([...pair.now.cells.keys()].sort(), ["a", "weather:temperature"]);
    assert.deepEqual([...pair.after.cells.keys()].sort(), ["a", "weather:temperature"]);
  });

  it("a hidden weather tile is in neither", () => {
    const items = [metric("weather:uv", 5, 5, false), link("a", 0, 0)];
    const pair = gridPair(items, { columns: 14, rows: 9, drawn: all(items) });
    assert.deepEqual([pair.now.cells.size, pair.after.cells.size], [1, 1]);
  });

  for (const count of [0, 1, 12, 60, 200]) {
    for (const columns of [2, 4, 6, 14, 34]) {
      it(`${count} links at ${columns} columns: After is what Tidy up gives in this window`, () => {
        const items = [...Array(count)].map((_, i) => link(`l${i}`, -7 + ((i * 3) % 14), 2 * Math.floor(i / 5), 1 + (i % 5 === 0), 1 + (i % 7 === 0)))
          .concat(own(-1, 2 * Math.ceil(count / 5) + 60));
        const pair = gridPair(items, { columns, rows: 9, drawn: all(items) });
        const shown = displayLayout(items, columns);
        const tidied = displayLayout(items.map((item) => ({ ...item, grid: tidyLayout(items, columns, 9).get(item.id) })), columns);
        for (const [half, layout] of [[pair.now, shown], [pair.after, tidied]]) {
          const top = Math.min(...[...layout.values()].map(({ y }) => y));
          assert.equal(half.cells.size, items.length);
          for (const [id, cell] of half.cells) assert.ok(sameGrid(toDisplayed({ ...cell, y: cell.y + top }, columns), layout.get(id)), id);
          assert.equal(Math.min(...[...half.cells.values()].map(({ y }) => y)), 0);
          assert.equal(half.rows, Math.max(...[...half.cells.values()].map(({ y, h }) => y + h)));
          for (const { x, w } of half.cells.values()) assert.ok(-x <= pair.reach && x + w <= pair.reach);
        }
        assert.ok(pair.reach <= columns / 2);
      });
    }
  }
});

describe("pairStep", () => {
  it("at most 20 px", () => assert.equal(pairStep({ width: 318, reach: 2, rows: 2 }), 20));
  it("the rows of the taller copy take 132 px", () => assert.equal(pairStep({ width: 318, reach: 4, rows: 12 }), 11));
  it("rows never make it smaller than 5 px, however long the grid is", () => {
    assert.equal(pairStep({ width: 318, reach: 7, rows: 26 }), 132 / 26);
    assert.equal(pairStep({ width: 318, reach: 7, rows: 27 }), 5);
    assert.equal(pairStep({ width: 318, reach: 7, rows: 400 }), 5);
  });
  it("the width wins over the 5 px: 4.6 at 30 columns, 3.3 at 42", () => {
    assert.equal(pairStep({ width: 318, reach: 15, rows: 60 }).toFixed(1), "4.6");
    assert.equal(pairStep({ width: 318, reach: 21, rows: 60 }).toFixed(1), "3.3");
  });
  it("both copies with 10 px on each side fit a half", () => {
    for (const width of [238, 278, 318]) for (const reach of [1, 2, 3, 7, 17]) for (const rows of [1, 9, 80]) {
      assert.ok(2 * reach * pairStep({ width, reach, rows }) <= width / 2 - 20 + 1e-9);
    }
  });
});
