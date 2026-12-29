import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { previewScale, previewTiles } from "../src/gridPreview.js";

// Written out by hand from the table of docs/app-settings.md decision 4. Rows top to bottom; T temperature, P precipitation, Q air quality, U UV index,
// E Edit grid, + Add, S Settings, a digit the link of that number.
const TABLE = [
  ["TPP", "QQU", "E+S"],
  ["TPP1", "TQQ1", "UE+S"],
  ["TPP1", "QQU1", "2E+S"],
  ["TPP1", "TQQ1", "2U33", "2E+S"],
  ["TPP1", "QQU1", "2233", "4E+S"],
  ["TPP1", "QQU1", "2234", "5E+S"],
  ["TPP11", "QQU11", "22334", "22334", "56E+S"],
  ["TPP11", "QQU11", "22334", "22335", "67E+S"],
  ["TPP11", "QQU11", "23456", "78E+S"]
];
const KEYS = { T: "weather:temperature", P: "weather:precipitation", Q: "weather:airQuality", U: "weather:uv", E: "chrome:edit", "+": "chrome:add", S: "chrome:settings" };

describe("the preview of the grid (docs/wide-windows.md decision 7)", () => {
  // marked starters that are not the first ones, so that a place taken by the index and not by the order is seen
  for (const [k, rows] of TABLE.entries()) {
    it(`is the island of ${k} links, in the order of the list`, () => {
      const marked = k === 8 ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7].slice(7 - k);
      const { columns, rows: height, tiles } = previewTiles(marked);
      assert.deepEqual([columns, height], [rows[0].length, rows.length]);
      const drawn = Array.from({ length: height }, () => Array(columns).fill(null));
      for (const { key, x, y, w, h } of tiles) {
        for (let row = y; row < y + h; row += 1) {
          for (let column = x; column < x + w; column += 1) {
            assert.equal(drawn[row][column], null, "no two tiles in one cell");
            drawn[row][column] = key;
          }
        }
      }
      const wanted = rows.map((row) => [...row].map((sign) => KEYS[sign] ?? `starter:${marked[Number(sign) - 1]}`));
      assert.deepEqual(drawn, wanted);
      assert.equal(tiles.length, 7 + k);
    });
  }

  it("is scaled down to keep 12 px to every edge, and never up", () => {
    const all = { columns: 5, rows: 5 }; // 392 by 392
    assert.equal(previewScale(all, { width: 336, height: 356 }), 312 / 392);
    assert.equal(previewScale(all, { width: 336, height: 276 }), 252 / 392);
    assert.equal(previewScale({ columns: 3, rows: 3 }, { width: 336, height: 356 }), 1);
    assert.equal(previewScale({ columns: 3, rows: 3 }, { width: 900, height: 900 }), 1);
  });

  it("keeps the room of the city's name on both sides of the figure in the middle", () => {
    assert.equal(previewScale({ columns: 3, rows: 3 }, { width: 336, height: 276, reserve: 39 }), 198 / 232);
    assert.equal(previewScale({ columns: 3, rows: 3 }, { width: 336, height: 276, reserve: 4 }), 1, "a small reserve does not take the 12 px away");
  });
});
