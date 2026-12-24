import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMemoryStorageArea } from "./memoryStorageArea.js";
import {
  WIDGETS_META_KEY, createWidgetsStore, inspectWidgetsMeta, isWidgetsState, widgetItemStorageKey,
  ensureWidgetsLayout, resetUnreadableWidgets
} from "../src/widgetsStore.js";
import { PlacementError, createWidgetsService } from "../src/widgetsService.js";
import { MAX_WIDGETS, WEATHER_METRIC_IDS } from "../src/widgetsShared.js";
import { CHROME_IDS, isValidGrid } from "../src/desktopLayout.js";


const NOW = "2026-07-07T10:00:00.000Z";
const g = (x, y, w = 1, h = 1) => ({ x, y, w, h });
const fav = (id, extra = {}) => ({
  id, type: "favorite", url: `https://${id}.example.com/`, label: id, domain: `${id}.example.com`, iconMode: "favicon",
  customIconUrl: null, backgroundColor: "#24292f", backgroundColorSource: "auto", createdAt: NOW, updatedAt: NOW, ...extra
});
const metric = (id, extra = {}) => ({ id, type: "weather-metric", enabled: true, ...extra });
const chrome = (role, grid) => ({ id: `chrome:${role}`, type: "chrome", role, grid });

// Run 15: the current layout is version 3 and `grid.x` counts from the center line. `seedV3` takes STORED grids;
// `seedDisplayed` takes the cells a person sees at `columns` columns and stores them as displayed - floor(columns / 2).
async function seedV3(area, items) {
  await area.set({
    [WIDGETS_META_KEY]: { version: 3, order: items.map((i) => i.id), createdAt: NOW, updatedAt: NOW },
    ...Object.fromEntries(items.map((i) => [widgetItemStorageKey(i.id), i]))
  });
}
const originOf = (columns) => Math.floor(columns / 2); // independent of the engine
const shiftGrid = (grid, dx) => (grid ? { ...grid, x: grid.x + dx } : grid);
async function seedDisplayed(area, items, columns = 12) {
  await seedV3(area, items.map((item) => (item.grid ? { ...item, grid: shiftGrid(item.grid, -originOf(columns)) } : item)));
}
const shown = (grids, columns = 12) => Object.fromEntries(Object.entries(grids).map(([id, grid]) => [id, shiftGrid(grid, originOf(columns))]));

async function gridsOf(area) {
  const meta = (await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
  if (!meta?.order) return {};
  const result = {};
  const items = await area.get(meta.order.map(widgetItemStorageKey));
  for (const id of meta.order) {
    const item = items[widgetItemStorageKey(id)];
    result[id] = item?.grid;
  }
  return result;
}

describe("v3 schema (the desktop grid schema since v2; x signed from the center line since v3)", () => {
  const state = (items) => ({ version: 3, items, createdAt: NOW, updatedAt: NOW });
  it("accepts grid items without columns/position and rejects bad spans", () => {
    assert.equal(isWidgetsState(state([fav("a", { grid: g(0, 0) }), chrome("settings", g(1, 0))])), true);
    assert.equal(isWidgetsState(state([fav("a", { grid: g(0, 0, 3, 1) })])), false);
    assert.equal(isWidgetsState(state([fav("a")])), false); // strict: writes need a grid
    assert.equal(isWidgetsState(state([chrome("add", g(0, 0, 2, 1))])), false);
  });
  it("caps at 207 = 200 + 4 + 3", () => {
    assert.equal(MAX_WIDGETS, 207);
    const favs = Array.from({ length: 200 }, (_, i) => fav(`f${i}`, { grid: g(i % 12, Math.floor(i / 12)) }));
    const rest = [
      ...["temperature", "precipitation", "airQuality", "uv"].map((k, i) => metric(`weather:${k}`, { grid: g(i, 20) })),
      chrome("edit", g(0, 21)), chrome("add", g(1, 21)), chrome("settings", g(2, 21))
    ];
    assert.equal(isWidgetsState(state([...favs, ...rest])), true);
    assert.equal(isWidgetsState(state([...favs, fav("extra", { grid: g(0, 30) }), ...rest])), false);
  });
  it("inspectWidgetsMeta reads a v1 or v2 meta as invalid (the earlier layouts are no longer supported)", () => {
    const v1 = { [WIDGETS_META_KEY]: { version: 1, order: [], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW } };
    assert.equal(inspectWidgetsMeta(v1), "invalid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 2, order: [], createdAt: NOW, updatedAt: NOW } }), "invalid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 4 } }), "newer");
  });
});

describe("store reads (spec § Reading grid)", () => {
  it("keeps items with a missing or broken grid and never deletes keys", async () => {
    const area = createMemoryStorageArea();
    await seedV3(area, [fav("ok", { grid: g(0, 0) }), fav("nogrid"), fav("broken", { grid: g(0, 0, 3, 1) })]);
    const state = await createWidgetsStore(area).getState();
    assert.deepEqual(state.items.map((i) => i.id), ["ok", "nogrid", "broken"]);
    assert.equal(state.items[1].grid, undefined);
    assert.equal(state.items[2].grid, undefined);
    assert.equal(Object.keys(await area.get(null)).length, 4);
  });
  it("a v1 meta reads as an empty state", async () => {
    const area = createMemoryStorageArea();
    await area.set({ [WIDGETS_META_KEY]: { version: 1, order: [], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW } });
    assert.deepEqual((await createWidgetsStore(area).getState()).items, []);
  });
  it("a stored chrome item whose grid is not 1x1 is read unplaced, not dropped and not resized", async () => {
    const area = createMemoryStorageArea();
    await seedV3(area, [chrome("settings", g(0, 0, 2, 1)), chrome("add", g(1, 0))]);
    const state = await createWidgetsStore(area).getState();
    assert.deepEqual(state.items.map((i) => i.id), ["chrome:settings", "chrome:add"]);
    assert.equal(state.items[0].grid, undefined);
    assert.deepEqual(state.items[1].grid, g(1, 0));
    assert.equal(Object.keys(await area.get(null)).length, 3);
  });
});

describe("ensureWidgetsLayout (Defaults, AS-1, AS-35; centered since run 15)", () => {
  it("fresh install writes the seven default grids as one block around the center, stored -4..4 (AS-CG-01)", async () => {
    const area = createMemoryStorageArea();
    await ensureWidgetsLayout(area);
    assert.deepEqual(await gridsOf(area), {
      "weather:temperature": g(-4, 0), "weather:precipitation": g(-3, 0, 2, 1), "weather:airQuality": g(-1, 0, 2, 1),
      "weather:uv": g(1, 0), "chrome:edit": g(2, 0), "chrome:add": g(3, 0), "chrome:settings": g(4, 0)
    });
    assert.equal(inspectWidgetsMeta(await area.get(WIDGETS_META_KEY)), "valid");
    assert.equal((await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY].version, 3);
  });
  it("is idempotent and writes nothing the second time", async () => {
    const area = createMemoryStorageArea();
    await ensureWidgetsLayout(area);
    const before = await area.get(null);
    assert.equal((await ensureWidgetsLayout(area)).changed, false);
    assert.deepEqual(await area.get(null), before);
  });
  describe("with the first screen (docs/vertically-centered-defaults.md; AS-VC-01, 06, 14)", () => {
    const SEVEN = ["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", "chrome:edit", "chrome:add", "chrome:settings"];
    const atRow = (y) => ({
      "weather:temperature": g(-4, y), "weather:precipitation": g(-3, y, 2, 1), "weather:airQuality": g(-1, y, 2, 1),
      "weather:uv": g(1, y), "chrome:edit": g(2, y), "chrome:add": g(3, y), "chrome:settings": g(4, y)
    });
    const recording = (area) => {
      const calls = [];
      const set = area.set.bind(area);
      area.set = async (payload) => {
        calls.push(Object.keys(payload));
        return set(payload);
      };
      return calls;
    };

    it("a fresh install with { screen } writes y = Y0 for all seven, x as before, one items set then the meta set", async () => {
      for (const [screen, y] of [[{ rows: 9, columns: 14 }, 0], [{ rows: 8, columns: 14 }, -1], [{ rows: 1, columns: 14 }, 0], [{ rows: 10, columns: 6 }, -1], [{ rows: 9, columns: 4 }, -1]]) {
        const area = createMemoryStorageArea();
        const calls = recording(area);
        const result = await ensureWidgetsLayout(area, { screen });
        assert.deepEqual(result, { changed: true, meta: "missing" });
        assert.deepEqual(await gridsOf(area), atRow(y), JSON.stringify(screen));
        assert.equal(calls.length, 2);
        assert.deepEqual([...calls[0]].sort(), SEVEN.map(widgetItemStorageKey).sort());
        assert.deepEqual(calls[1], [WIDGETS_META_KEY]);
        const meta = (await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
        assert.equal(meta.version, 3);
        assert.equal(inspectWidgetsMeta(await area.get(WIDGETS_META_KEY)), "valid");
        assert.deepEqual(meta.order, SEVEN);
      }
    });
    it("a fresh install in a tall window writes the centered row, with no ceiling (AS-VCT-01)", async () => {
      for (const [screen, y] of [[{ rows: 7, columns: 14 }, 0], [{ rows: 10, columns: 14 }, -1], [{ rows: 11, columns: 14 }, 0], [{ rows: 13, columns: 14 }, 0], [{ rows: 17, columns: 14 }, 0], [{ rows: 19, columns: 14 }, 0], [{ rows: 26, columns: 14 }, -1], [{ rows: 17, columns: 30 }, 0],
        [{ rows: 11, columns: 6 }, -1], [{ rows: 19, columns: 6 }, -1], [{ rows: 12, columns: 4 }, -2], [{ rows: 19, columns: 4 }, -1]]) {
        const area = createMemoryStorageArea();
        const result = await ensureWidgetsLayout(area, { screen });
        assert.deepEqual(result, { changed: true, meta: "missing" });
        assert.deepEqual(await gridsOf(area), atRow(y), JSON.stringify(screen));
      }
    });
    // the leftovers of an unreadable grid: a hidden temperature with a far cell, a Settings tile at another cell, a link, all on disk
    const leftovers = () => createMemoryStorageArea({
      [WIDGETS_META_KEY]: { version: 3, order: "x", createdAt: NOW, updatedAt: NOW },
      [widgetItemStorageKey("weather:temperature")]: metric("weather:temperature", { enabled: false, grid: g(9, 9) }),
      [widgetItemStorageKey("chrome:settings")]: chrome("settings", g(5, 5)),
      [widgetItemStorageKey("f0")]: fav("f0", { grid: g(0, 0) }),
      quietTabWeatherLocation: { version: 1, name: "Tbilisi" }
    });
    it("premise (run 51, AS-UGR-19): with only the meta removed, ensureWidgetsLayout keeps the leftover hidden temperature and the Settings cell", async () => {
      const metaOnly = leftovers();
      await metaOnly.remove(WIDGETS_META_KEY);
      await ensureWidgetsLayout(metaOnly, { screen: { rows: 9, columns: 14 } });
      const kept = await metaOnly.get(null);
      assert.equal(kept[widgetItemStorageKey("weather:temperature")].enabled, false, "the hidden temperature stays hidden");
      assert.deepEqual(kept[widgetItemStorageKey("chrome:settings")].grid, g(5, 5), "Settings stays at its leftover cell");
    });
    it("after resetUnreadableWidgets, ensureWidgetsLayout lays out the seven defaults and reads no leftover item key (run 51, AS-UGR-19)", async () => {
      const area = leftovers();
      assert.deepEqual(await resetUnreadableWidgets(area), { reset: true, meta: "invalid" });
      assert.equal(inspectWidgetsMeta(await area.get(WIDGETS_META_KEY)), "missing");
      assert.deepEqual(await ensureWidgetsLayout(area, { screen: { rows: 9, columns: 14 } }), { changed: true, meta: "missing" });
      assert.deepEqual(await gridsOf(area), atRow(0), "the seven defaults at the first-appearance row, none of the leftover cells");
      const stored = await area.get(null);
      assert.deepEqual(Object.keys(stored).sort(), [WIDGETS_META_KEY, "quietTabWeatherLocation", ...SEVEN.map(widgetItemStorageKey)].sort(), "no f0, and the city stays");
      assert.equal(stored[widgetItemStorageKey("weather:temperature")].enabled, true, "the default temperature, not the hidden leftover");
      assert.deepEqual(stored[WIDGETS_META_KEY].order, SEVEN);
    });
    it("without a screen, or with an invalid one, the result is today's row 0", async () => {
      for (const options of [{}, { screen: undefined }, { screen: { rows: 0, columns: 14 } }, { screen: { rows: NaN, columns: 14 } }, { screen: { rows: Infinity, columns: 14 } }, { screen: { rows: 9, columns: 1 } }, { screen: { rows: 9 } }]) {
        const area = createMemoryStorageArea();
        await ensureWidgetsLayout(area, options);
        assert.deepEqual(await gridsOf(area), atRow(0), JSON.stringify(options));
      }
    });
    it("a second call is a no-op: changed false and nothing written, whatever the screen", async () => {
      const area = createMemoryStorageArea();
      await ensureWidgetsLayout(area, { screen: { rows: 9, columns: 14 } });
      const before = await area.get(null);
      const calls = recording(area);
      assert.equal((await ensureWidgetsLayout(area, { screen: { rows: 9, columns: 14 } })).changed, false);
      assert.equal((await ensureWidgetsLayout(area, { screen: { rows: 3, columns: 14 } })).changed, false);
      assert.equal(calls.length, 0);
      assert.deepEqual(await area.get(null), before);
      assert.deepEqual(await gridsOf(area), atRow(0));
    });
    it("a partial missing set ignores the screen: the same result as without one (self-heal goes by the grid)", async () => {
      const gone = [["chrome:settings"], ["chrome:edit"], ["chrome:add"], SEVEN.slice(0, 4), ["weather:uv", "chrome:add"], SEVEN.slice(0, 5), SEVEN.slice(0, 6)];
      for (const missing of gone) {
        const run = async (options) => {
          const area = createMemoryStorageArea();
          const items = SEVEN.filter((id) => !missing.includes(id)).map((id) => (id.startsWith("weather:") ? metric(id, { grid: atRow(4)[id] }) : chrome(id.slice(7), atRow(4)[id])));
          await area.set({
            [WIDGETS_META_KEY]: { version: 3, order: SEVEN, createdAt: NOW, updatedAt: NOW },
            ...Object.fromEntries(items.map((i) => [widgetItemStorageKey(i.id), i]))
          });
          await ensureWidgetsLayout(area, { now: () => "2026-10-07T00:00:00.000Z", ...options });
          return area.get(null);
        };
        assert.deepEqual(await run({ screen: { rows: 9, columns: 14 } }), await run({}), missing.join());
      }
    });
    it("all seven absent next to links: the block takes the nearest free row of the centered one (the engine's row search)", async () => {
      const area = createMemoryStorageArea();
      await seedV3(area, [fav("a", { grid: g(-2, 0) }), fav("b", { grid: g(2, 0) })]);
      await ensureWidgetsLayout(area, { screen: { rows: 9, columns: 14 } });
      const grids = await gridsOf(area);
      assert.deepEqual(grids["weather:temperature"], g(-4, -1)); // row 0 has no room for 8 cells: the row above first
      assert.deepEqual(grids.a, g(-2, 0));
      assert.deepEqual(grids.b, g(2, 0));
    });
    it("a rejected write leaves storage as it was and the next call with another screen writes for that screen", async () => {
      const area = createMemoryStorageArea();
      const set = area.set.bind(area);
      let fail = true;
      area.set = async (payload) => {
        if (fail) throw new Error("QUOTA_BYTES quota exceeded");
        return set(payload);
      };
      await assert.rejects(ensureWidgetsLayout(area, { screen: { rows: 9, columns: 14 } }), /Chrome Sync/);
      assert.deepEqual(await area.get(null), {});
      fail = false;
      await ensureWidgetsLayout(area, { screen: { rows: 8, columns: 14 } });
      assert.deepEqual(await gridsOf(area), atRow(-1));
    });
  });
  it("one to six missing system tiles are put back from the top row of the grid, not from row 0 (docs/vertical-center.md)", async () => {
    const SEVEN = ["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", "chrome:edit", "chrome:add", "chrome:settings"];
    const AT = { "weather:temperature": g(-4, -3), "weather:precipitation": g(-3, -3, 2, 1), "weather:airQuality": g(-1, -3, 2, 1), "weather:uv": g(1, -3), "chrome:edit": g(2, -3), "chrome:add": g(3, -3), "chrome:settings": g(4, -3) };
    for (const missing of [1, 2, 3, 4, 5, 6]) {
      const area = createMemoryStorageArea();
      const kept = SEVEN.slice(missing);
      await seedV3(area, kept.map((id) => (id.startsWith("weather:") ? metric(id, { grid: AT[id] }) : chrome(id.slice(7), AT[id]))));
      await ensureWidgetsLayout(area, { screen: { rows: 9, columns: 14 } });
      const grids = await gridsOf(area);
      for (const id of SEVEN.slice(0, missing)) assert.equal(grids[id].y, -3, `${missing} missing: ${id}`);
      for (const id of kept) assert.deepEqual(grids[id], AT[id], `${missing} missing: ${id} did not move`);
    }
  });
  it("self-heals a missing chrome tile around existing widgets: the nearest free cell to the center", async () => {
    const area = createMemoryStorageArea();
    // reference columns 0..8 are taken (row 0), Add at (0,1); stored = reference - 6
    await seedV3(area, [fav("a", { grid: g(-6, 0) }), ...["temperature", "precipitation", "airQuality", "uv"].map((k, i) => metric(`weather:${k}`, { grid: g(-5 + i * 2, 0, 2, 1) })), chrome("add", g(-6, 1))]);
    await ensureWidgetsLayout(area);
    const grids = await gridsOf(area);
    assert.deepEqual(grids["chrome:edit"], g(3, 0)); // free reference columns 9..11: the pair starts at 9
    assert.deepEqual(grids["chrome:settings"], g(4, 0));
    assert.deepEqual(grids.a, g(-6, 0));
  });
  it("leaves newer and invalid metas alone (a v2 or v1 meta is invalid)", async () => {
    const v2 = { version: 2, order: ["a"], createdAt: NOW, updatedAt: NOW };
    for (const meta of [{ version: 9 }, { version: 3, order: "x" }, v2, { version: 1, order: [], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW }]) {
      const area = createMemoryStorageArea();
      await area.set({ [WIDGETS_META_KEY]: meta });
      const result = await ensureWidgetsLayout(area);
      assert.equal(result.changed, false);
      assert.equal(result.meta, meta.version === 9 ? "newer" : "invalid");
      assert.deepEqual(await area.get(null), { [WIDGETS_META_KEY]: meta });
    }
  });
  it("self-heals listed but absent item: meta.order has id but item key missing", async () => {
    const area = createMemoryStorageArea();
    const now = NOW;
    // reference columns: a 0, temperature 1, precipitation 2..3, air quality 4..5, UV 6, Edit grid 7, Add 8; stored = reference - 6
    const items = [fav("a", { grid: g(-6, 0) }), metric("weather:temperature", { grid: g(-5, 0) }), metric("weather:precipitation", { grid: g(-4, 0, 2, 1) }), metric("weather:airQuality", { grid: g(-2, 0, 2, 1) }), metric("weather:uv", { grid: g(0, 0) }), chrome("edit", g(1, 0)), chrome("add", g(2, 0))];
    const meta = { version: 3, order: items.map((i) => i.id).concat([CHROME_IDS.settings]), createdAt: now, updatedAt: now };
    await area.set({ [WIDGETS_META_KEY]: meta, ...Object.fromEntries(items.map((i) => [widgetItemStorageKey(i.id), i])) });
    const gridsBefore = await gridsOf(area);
    const originalOrder = [...meta.order];

    // Validate seed: all seeded items have valid grids
    for (const id of items.map((i) => i.id)) {
      assert.ok(isValidGrid(gridsBefore[id]), `seeded item ${id} has valid grid`);
    }

    const result = await ensureWidgetsLayout(area, { now: () => now });
    assert.equal(result.changed, true);
    assert.equal(result.meta, "valid");

    const metaAfter = (await area.get([WIDGETS_META_KEY]))[WIDGETS_META_KEY];
    const gridsAfter = await gridsOf(area);

    // Reference columns 0..8 are taken, so the nearest free cell to the center (6) is 9: stored 3
    assert.deepEqual(gridsAfter["chrome:settings"], g(3, 0));

    // Meta.order unchanged (no duplicates added)
    assert.deepEqual(metaAfter.order, originalOrder);
    assert.equal(new Set(metaAfter.order).size, metaAfter.order.length, "no duplicate ids in order");

    // All other items' grids unchanged
    assert.deepEqual(gridsAfter.a, gridsBefore.a);
    assert.deepEqual(gridsAfter["weather:temperature"], gridsBefore["weather:temperature"]);
    assert.deepEqual(gridsAfter["weather:precipitation"], gridsBefore["weather:precipitation"]);
    assert.deepEqual(gridsAfter["weather:airQuality"], gridsBefore["weather:airQuality"]);
    assert.deepEqual(gridsAfter["weather:uv"], gridsBefore["weather:uv"]);
    assert.deepEqual(gridsAfter["chrome:add"], gridsBefore["chrome:add"]);

    // Second call is idempotent
    const afterFirstCall = await area.get(null);
    const result2 = await ensureWidgetsLayout(area, { now: () => now });
    assert.equal(result2.changed, false);
    assert.deepEqual(await area.get(null), afterFirstCall);
  });
  it("AS-CG-15: Edit grid comes back to the cell it was in, between UV and Add, with links on both sides", async () => {
    const area = createMemoryStorageArea();
    const items = [
      fav("L1", { grid: g(4, 0) }), fav("L2", { grid: g(-5, 0) }),
      metric("weather:temperature", { grid: g(-4, 0) }), metric("weather:precipitation", { grid: g(-3, 0, 2, 1) }),
      metric("weather:airQuality", { grid: g(-1, 0, 2, 1) }), metric("weather:uv", { grid: g(1, 0) }), chrome("add", g(3, 0)), chrome("settings", g(4, 0))
    ];
    await area.set({
      [WIDGETS_META_KEY]: { version: 3, order: [...items.map((i) => i.id), CHROME_IDS.edit], createdAt: NOW, updatedAt: NOW },
      ...Object.fromEntries(items.map((i) => [widgetItemStorageKey(i.id), i]))
    });
    const before = await gridsOf(area);
    await ensureWidgetsLayout(area, { now: () => "2026-10-06T00:00:00.000Z" });
    const after = await gridsOf(area);
    assert.deepEqual(after["chrome:edit"], g(2, 0));
    for (const id of Object.keys(before).filter((id) => id !== CHROME_IDS.edit)) assert.deepEqual(after[id], before[id], id);
    assert.equal((await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY].updatedAt, "2026-10-06T00:00:00.000Z");
  });
  it("AS-CG-09 b: the four missing metrics next to links and chrome tiles become one block in the first row with room", async () => {
    const area = createMemoryStorageArea();
    await seedV3(area, [fav("f0", { grid: g(-1, 0) }), fav("f1", { grid: g(0, 0) }), chrome("edit", g(-1, 1)), chrome("add", g(0, 1)), chrome("settings", g(1, 1))]);
    await ensureWidgetsLayout(area);
    const grids = await gridsOf(area);
    assert.deepEqual([grids["weather:temperature"], grids["weather:precipitation"], grids["weather:airQuality"], grids["weather:uv"]], [g(-3, 2), g(-2, 2, 2, 1), g(0, 2, 2, 1), g(2, 2)]);
    assert.deepEqual(grids.f0, g(-1, 0));
  });
  it("write order: items are written before the meta by ensureWidgetsLayout", async () => {
    const writeLog = [];
    const logSet = async (payload) => {
      for (const key of Object.keys(payload)) {
        writeLog.push(key);
      }
    };

    // Test ensureWidgetsLayout write order
    const area1 = createMemoryStorageArea();
    const originalSet1 = area1.set.bind(area1);
    area1.set = async (payload) => {
      await logSet(payload);
      return originalSet1(payload);
    };
    writeLog.length = 0;
    await ensureWidgetsLayout(area1);
    const metaIndex = writeLog.indexOf(WIDGETS_META_KEY);
    const itemIndices = writeLog
      .map((k, i) => (k.startsWith("quietTabWidget:") ? i : -1))
      .filter((i) => i !== -1);
    assert.ok(itemIndices.length > 0);
    assert.ok(itemIndices.every((i) => i < metaIndex), "all item keys written before meta");
  });
});

describe("widgetsService (displayed-layout writes; stored from the center line)", () => {
  // Seeds are displayed cells at `columns` (default 12, origin 6) converted to the stored frame; gridsOf is stored, `shown` converts back.
  async function setup(items, columns = 12) {
    const area = createMemoryStorageArea();
    await seedDisplayed(area, items, columns);
    let n = 0;
    const service = createWidgetsService({ store: createWidgetsStore(area), now: () => NOW, createId: () => `new${++n}` });
    return { area, service };
  }
  it("requires the column count", async () => {
    const { service } = await setup([]);
    await assert.rejects(service.addFavorite({ url: "https://a.com" }), /column count/);
  });
  it("AS-17 (changed in run 15): add takes the free 1x1 nearest to the center, stored from the center line", async () => {
    const { area, service } = await setup([fav("a", { grid: g(0, 0) }), fav("b", { grid: g(1, 0) })]);
    await service.addFavorite({ url: "https://c.example.com" }, { columns: 12 });
    assert.deepEqual((await gridsOf(area)).new1, g(0, 0)); // displayed (6,0) at 12 columns, origin 6
    assert.deepEqual(shown(await gridsOf(area)).new1, g(6, 0));
  });
  it("AS-36: an edit while narrow persists the displayed grids of every widget, in the frame of that column count", async () => {
    const { area, service } = await setup([fav("A", { grid: g(0, 0) }), fav("B", { grid: g(5, 0, 2, 1) }), fav("D", { grid: g(8, 0, 2, 2) })]);
    await service.moveWidget("A", { x: 0, y: 2 }, { columns: 6, rowOffset: 0 });
    assert.deepEqual(shown(await gridsOf(area), 6), { A: g(0, 2), B: g(2, 0, 2, 1), D: g(4, 0, 2, 2) });
    assert.deepEqual(await gridsOf(area), { A: g(-3, 2), B: g(-1, 0, 2, 1), D: g(1, 0, 2, 2) }); // stored = displayed - 3
  });
  it("viewport changes alone never write (getState + display has no side effects)", async () => {
    const { area } = await setup([fav("A", { grid: g(0, 0) }), fav("B", { grid: g(8, 0) })]);
    const before = await area.get(null);
    await createWidgetsStore(area).getState();
    assert.deepEqual(await area.get(null), before);
  });
  it("AS-18: a drop on an occupied cell is rejected and nothing is written", async () => {
    const { area, service } = await setup([fav("a", { grid: g(0, 0) }), fav("b", { grid: g(1, 0) })]);
    const before = await area.get(null);
    await assert.rejects(service.moveWidget("a", { x: 1, y: 0 }, { columns: 12, rowOffset: 0 }), PlacementError);
    await assert.rejects(service.moveWidget("a", { x: 0, y: 5 }, { columns: 12, rowOffset: 0 }), PlacementError); // too far below
    await assert.rejects(service.updateFavorite("a", { w: 2 }, { columns: 1 }), /column count/);
    assert.deepEqual(await area.get(null), before);
  });
  it("AS-19: a resize relocates by the scan rule (own row, to the right of its own column)", async () => {
    const { area, service } = await setup([fav("a", { grid: g(0, 0) }), fav("b", { grid: g(1, 0) })]);
    await service.updateFavorite("a", { w: 2 }, { columns: 12 });
    assert.deepEqual(shown(await gridsOf(area)).a, g(2, 0, 2, 1));
  });
  it("AS-7/AS-20 (changed in run 15): hide keeps others; restore takes the free block nearest to the center", async () => {
    const { area, service } = await setup([
      metric("weather:precipitation", { grid: g(0, 0, 2, 1) }), fav("a", { grid: g(2, 0) })
    ]);
    await service.updateWeatherMetric("weather:precipitation", { enabled: false }, { columns: 12 });
    assert.equal((await area.get(widgetItemStorageKey("weather:precipitation")))[widgetItemStorageKey("weather:precipitation")].enabled, false);
    await service.updateWeatherMetric("weather:precipitation", { enabled: true }, { columns: 12 });
    assert.deepEqual(shown(await gridsOf(area))["weather:precipitation"], g(5, 0, 2, 1)); // block center 6; the old rule took (0,0)
    assert.deepEqual(await gridsOf(area), { "weather:precipitation": g(-1, 0, 2, 1), a: g(-4, 0) });
  });
  it("delete removes the key and keeps the rest displayed", async () => {
    const { area, service } = await setup([fav("a", { grid: g(0, 0) }), fav("b", { grid: g(1, 0) })]);
    await service.deleteFavorite("a", { columns: 12 });
    assert.deepEqual(Object.keys(await gridsOf(area)), ["b"]);
    assert.equal(widgetItemStorageKey("a") in (await area.get(null)), false);
  });
  it("AS-28 (changed in run 15): items with a broken grid get valid grids on the next write and are not lost; unplaced ones go by the new-tile rule", async () => {
    const { area, service } = await setup([fav("ok", { grid: g(0, 0) }), fav("nogrid"), fav("broken", { grid: g(0, 0, 3, 1) }), fav("gone", { grid: g(5, 5) })]);
    await service.deleteFavorite("gone", { columns: 12 });
    assert.deepEqual(shown(await gridsOf(area)), { ok: g(0, 0), nogrid: g(6, 0), broken: g(5, 0) });
  });
  it("a newer meta refuses every mutation", async () => {
    const area = createMemoryStorageArea();
    await area.set({ [WIDGETS_META_KEY]: { version: 9 } });
    const service = createWidgetsService({ store: createWidgetsStore(area) });
    await assert.rejects(service.addFavorite({ url: "https://a.com" }, { columns: 12 }), /newer version/);
  });
});

describe("widgetsService stores the centered frame (AS-CG-04, 05, 06, 12, 13)", () => {
  const defaultRowStored = () => [
    metric("weather:temperature", { grid: g(-4, 0) }), metric("weather:precipitation", { grid: g(-3, 0, 2, 1) }),
    metric("weather:airQuality", { grid: g(-1, 0, 2, 1) }), metric("weather:uv", { grid: g(1, 0) }),
    chrome("edit", g(2, 0)), chrome("add", g(3, 0))
  ];
  async function setupStored(items) {
    const area = createMemoryStorageArea();
    await seedV3(area, items);
    let n = 0;
    const service = createWidgetsService({ store: createWidgetsStore(area), now: () => NOW, createId: () => `n${++n}` });
    return { area, service };
  }
  const C = { columns: 14 };
  it("AS-CG-04: nine new links fill outwards from the center; stored x 4, -5, 5, -6, 6, -7, 0, -1, 1", async () => {
    const { area, service } = await setupStored(defaultRowStored());
    for (let i = 0; i < 9; i += 1) await service.addFavorite({ url: `https://l${i}.example.com` }, C);
    const grids = await gridsOf(area);
    assert.deepEqual(Array.from({ length: 9 }, (_, i) => [grids[`n${i + 1}`].x, grids[`n${i + 1}`].y]), [[4, 0], [-5, 0], [5, 0], [-6, 0], [6, 0], [-7, 0], [0, 1], [-1, 1], [1, 1]]);
    assert.deepEqual(shown(grids, 14).n1, g(11, 0));
  });
  it("AS-CG-05: a restored weather tile takes the nearest block and is stored from the center line", async () => {
    const items = defaultRowStored().map((item) => (item.id === "weather:precipitation" ? { ...item, enabled: false } : item));
    const { area, service } = await setupStored([...items, fav("L", { grid: g(4, 0) })]);
    await service.updateWeatherMetric("weather:precipitation", { enabled: true }, C);
    assert.deepEqual((await gridsOf(area))["weather:precipitation"], g(-3, 0, 2, 1)); // displayed (4,0)
  });
  it("AS-CG-06: a drag is stored relative to the center; another width keeps the distance from the center", async () => {
    const { area, service } = await setupStored([...defaultRowStored(), fav("A", { grid: g(4, 0) })]);
    await service.moveWidget("A", { x: 13, y: 2 }, { ...C, viewportRows: 9, rowOffset: 0 }); // as the page passes it: the first screen is a drop target
    assert.deepEqual((await gridsOf(area)).A, g(6, 2));
    assert.deepEqual(shown(await gridsOf(area), 22).A, g(17, 2)); // 22 columns: still 6 right of the center line
  });
  it("AS-CG-12: an edit on a narrow window stores the far tile at its displayed cell and leaves the other widgets alone", async () => {
    const { area, service } = await setupStored([...defaultRowStored(), fav("F", { grid: g(10, 0) })]);
    const before = await gridsOf(area);
    await service.updateFavorite("F", { label: "Far" }, C);
    const after = await gridsOf(area);
    assert.deepEqual(after.F, g(6, 0)); // displayed 13 at 14 columns
    for (const id of Object.keys(before).filter((id) => id !== "F")) assert.deepEqual(after[id], before[id], id);
  });
  it("AS-CG-13: a resize near the edge: (a) next row from the left, (b) the block at the end of its own row", async () => {
    const a = await setupStored([...defaultRowStored(), fav("D", { grid: g(5, 0) }), fav("B", { grid: g(6, 0) })]);
    await a.service.updateFavorite("B", { w: 2 }, C);
    assert.deepEqual((await gridsOf(a.area)).B, g(-7, 1, 2, 1));
    const b = await setupStored([...defaultRowStored(), fav("B", { grid: g(6, 0) })]);
    await b.service.updateFavorite("B", { w: 2 }, C);
    assert.deepEqual((await gridsOf(b.area)).B, g(5, 0, 2, 1));
  });
  it("a hidden metric keeps its stored placeholder (not shifted again) and a missing one gets a stored-frame placeholder", async () => {
    const items = defaultRowStored().map((item) => (item.id === "weather:uv" ? { ...item, enabled: false } : item));
    const { area, service } = await setupStored(items);
    await service.addFavorite({ url: "https://x.example.com" }, C);
    assert.deepEqual((await gridsOf(area))["weather:uv"], g(1, 0));
    const bare = await setupStored([{ ...metric("weather:precipitation", { enabled: false }) }, fav("a", { grid: g(0, 0) })].map((item) => item));
    await bare.service.addFavorite({ url: "https://y.example.com" }, C);
    assert.deepEqual((await gridsOf(bare.area))["weather:precipitation"], g(0, 0, 2, 1));
  });
  it("a v2 meta (invalid since the migrations were removed) refuses every mutation and writes nothing", async () => {
    const area = createMemoryStorageArea();
    await seedV3(area, [fav("a", { grid: g(0, 0) })]);
    await area.set({ [WIDGETS_META_KEY]: { version: 2, order: ["a"], createdAt: NOW, updatedAt: NOW } });
    const before = await area.get(null);
    const service = createWidgetsService({ store: createWidgetsStore(area), now: () => NOW });
    const message = { message: "Your saved grid could not be read, so changes are paused. Reload this tab; if this keeps happening, update Quiet Tab." };
    await assert.rejects(service.addFavorite({ url: "https://c.example.com" }, C), message);
    await assert.rejects(service.moveWidget("a", { x: 3, y: 0 }, { ...C, rowOffset: 0 }), message);
    await assert.rejects(service.updateFavorite("a", { label: "x" }, C), message);
    await assert.rejects(service.updateWeatherMetric("weather:uv", { enabled: false }, C), message);
    await assert.rejects(service.deleteFavorite("a", C), message);
    assert.deepEqual(await area.get(null), before);
  });
});

describe("write guard: only a valid or missing meta may be written (final review I1)", () => {
  const INVALID_MESSAGE = "Your saved grid could not be read, so changes are paused. Reload this tab; if this keeps happening, update Quiet Tab.";
  const v1Seed = {
    [WIDGETS_META_KEY]: { version: 1, order: ["a", "b"], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW },
    [widgetItemStorageKey("a")]: fav("a"),
    [widgetItemStorageKey("b")]: fav("b")
  };
  const v2Seed = {
    [WIDGETS_META_KEY]: { version: 2, order: ["a"], createdAt: NOW, updatedAt: NOW },
    [widgetItemStorageKey("a")]: fav("a", { grid: g(0, 0) })
  };
  const invalidSeed = { [WIDGETS_META_KEY]: { version: 3, order: "x" }, [widgetItemStorageKey("a")]: fav("a", { grid: g(0, 0) }) };
  for (const [kind, seed, message] of [["v1", v1Seed, INVALID_MESSAGE], ["v2", v2Seed, INVALID_MESSAGE], ["invalid", invalidSeed, INVALID_MESSAGE]]) {
    it(`${kind === "invalid" ? "an invalid" : `a ${kind}`} meta refuses addFavorite, moveWidget, updateFavorite and setState and writes nothing`, async () => {
      const area = createMemoryStorageArea(seed);
      const store = createWidgetsStore(area, { now: () => NOW });
      const service = createWidgetsService({ store, now: () => NOW, createId: () => "new1" });
      const before = await area.get(null);
      await assert.rejects(service.addFavorite({ url: "https://c.example.com" }, { columns: 12 }), { message });
      await assert.rejects(service.moveWidget("a", { x: 3, y: 0 }, { columns: 12, rowOffset: 0 }), { message });
      await assert.rejects(service.updateFavorite("a", { backgroundColor: "#112233", backgroundColorSource: "auto" }, { columns: 12 }), { message });
      await assert.rejects(store.setState({ version: 3, items: [fav("z", { grid: g(0, 0) })], createdAt: NOW, updatedAt: NOW }), { message });
      await assert.rejects(store.assertWritable(), { message });
      assert.deepEqual(await area.get(null), before);
    });
  }
  it("a valid and a missing meta still write", async () => {
    const valid = createMemoryStorageArea();
    await seedDisplayed(valid, [fav("a", { grid: g(0, 0) })]);
    const s1 = createWidgetsService({ store: createWidgetsStore(valid), now: () => NOW, createId: () => "new1" });
    await s1.addFavorite({ url: "https://c.example.com" }, { columns: 12 });
    assert.deepEqual(shown(await gridsOf(valid)).new1, g(6, 0));
    const missing = createMemoryStorageArea();
    const s2 = createWidgetsService({ store: createWidgetsStore(missing), now: () => NOW, createId: () => "new1" });
    await s2.addFavorite({ url: "https://c.example.com" }, { columns: 12 });
    assert.deepEqual(await gridsOf(missing), { new1: g(0, 0) }); // displayed (6,0), stored from the center line
    assert.equal((await missing.get(WIDGETS_META_KEY))[WIDGETS_META_KEY].version, 3);
  });
});
