import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMemoryStorageArea } from "./memoryStorageArea.js";
import {
  INVALID_WIDGETS_MESSAGE,
  WIDGETS_META_KEY,
  createWidgetsStore,
  createInitialWidgetsState,
  ENSURED_IDS,
  ensureWidgetsLayout,
  hasEverySystemTile,
  inspectWidgetsMeta,
  isWidgetItem,
  isWidgetsState,
  resetUnreadableWidgets,
  widgetItemStorageKey,
  withWidgetsMutationLock
} from "../src/widgetsStore.js";
import { bytesInSync } from "../src/storeUtils.js";
import { MAX_FAVORITE_WIDGETS, NEWER_WIDGETS_MESSAGE, WEATHER_METRIC_IDS } from "../src/widgetsShared.js";

const NOW = "2026-07-07T10:00:00.000Z";

function favorite(overrides = {}) {
  return {
    id: "fav-1",
    type: "favorite",
    url: "https://example.com/",
    label: "Example",
    domain: "example.com",
    iconMode: "favicon",
    customIconUrl: null,
    backgroundColor: "#24292f",
    backgroundColorSource: "auto",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

const cell = (x = 0, y = 0, w = 1, h = 1) => ({ x, y, w, h });
// A favorite placed at grid column `i` of row 0 (writes always carry a grid; since layout version 3 `x` counts from the center line).
const placed = (overrides = {}, i = 0) => favorite({ grid: cell(i % 12, Math.floor(i / 12)), ...overrides });
const currentState = (items = [placed()]) => ({ version: 3, items, createdAt: NOW, updatedAt: NOW });

describe("widgetsStore", () => {
  it("creates an empty initial favorites state", () => {
    assert.deepEqual(createInitialWidgetsState(NOW), {
      version: 3,
      items: [],
      createdAt: NOW,
      updatedAt: NOW
    });
  });

  it("accepts a valid favorites state", () => {
    assert.equal(isWidgetsState(currentState()), true);
  });

  it("rejects invalid favorites state shapes", () => {
    const valid = currentState();

    assert.equal(isWidgetsState(null), false);
    assert.equal(isWidgetsState([]), false);
    assert.equal(isWidgetsState({ ...valid, version: 1 }), false);
    assert.equal(isWidgetsState({ ...valid, version: 2 }), false);
    assert.equal(isWidgetsState({ ...valid, version: 4 }), false);
    assert.equal(isWidgetsState({ ...valid, items: "bad" }), false);
    assert.equal(isWidgetsState({ ...valid, createdAt: "bad-date" }), false);
    assert.equal(isWidgetsState({ ...valid, updatedAt: "" }), false);
    assert.equal(isWidgetsState({ ...valid, items: [placed({ id: "" })] }), false);
    assert.equal(isWidgetsState({ ...valid, items: [placed({ url: "javascript:alert(1)" })] }), false);
    assert.equal(isWidgetsState({ ...valid, items: [placed({ iconMode: "unknown" })] }), false);
    assert.equal(isWidgetsState({ ...valid, items: [placed({ customIconUrl: "file:///tmp/a.png" })] }), false);
    assert.equal(isWidgetsState({ ...valid, items: [placed({ backgroundColor: "red" })] }), false);
    assert.equal(isWidgetsState({ ...valid, items: [placed({ backgroundColorSource: "remote" })] }), false);
  });

  // docs/visual-language-foundation.md decision 7: three sources, and an optional `manualColor` hex.
  it("accepts the sources none, auto and manual and rejects any other word", () => {
    for (const source of ["none", "auto", "manual"]) {
      assert.equal(isWidgetsState({ ...currentState(), items: [placed({ backgroundColorSource: source })] }), true, source);
    }
    for (const source of ["None", "", "off", null, 0, undefined]) {
      assert.equal(isWidgetsState({ ...currentState(), items: [placed({ backgroundColorSource: source })] }), false, String(source));
    }
  });

  it("manualColor is optional: absent or a hex is valid, anything else is not a widget item", () => {
    assert.equal(isWidgetItem(placed()), true, "absent");
    assert.equal(Object.hasOwn(placed(), "manualColor"), false, "manualColor is not in the required fields");
    for (const value of ["#ff3b30", "#FF3B30", "#000000"]) {
      assert.equal(isWidgetItem(placed({ manualColor: value })), true, value);
      assert.equal(isWidgetsState({ ...currentState(), items: [placed({ manualColor: value })] }), true, value);
    }
    for (const value of ["red", "", null, 5, "#fff", "#12345", "#1234567", "ff3b30", {}, true]) {
      assert.equal(isWidgetItem(placed({ manualColor: value })), false, `isWidgetItem ${JSON.stringify(value)}`);
      assert.equal(isWidgetsState({ ...currentState(), items: [placed({ manualColor: value })] }), false, `state ${JSON.stringify(value)}`);
    }
  });

  // docs/emoji-icon.md decision 5: `emoji` is optional, a string of 1 to 32 UTF-16 units.
  it("emoji is optional: absent or a string of 1 to 32 units is valid, anything else is not a widget item", () => {
    assert.equal(isWidgetItem(placed({ iconMode: "emoji" })), true, "emoji mode without the field is valid");
    for (const value of ["a", "a".repeat(32), "\u{1F680}"]) {
      assert.equal(isWidgetItem(placed({ iconMode: "emoji", emoji: value })), true, value);
      assert.equal(isWidgetsState({ ...currentState(), items: [placed({ emoji: value })] }), true, value);
    }
    for (const value of ["a".repeat(33), "", 7, null, undefined, ["a"]]) {
      assert.equal(isWidgetItem(placed({ emoji: value })), false, `isWidgetItem ${JSON.stringify(value)}`);
      assert.equal(isWidgetsState({ ...currentState(), items: [placed({ emoji: value })] }), false, `state ${JSON.stringify(value)}`);
    }
  });

  it("setState and getState keep the manualColor field of a link", async () => {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    await store.setState(currentState([
      placed({ id: "a", backgroundColorSource: "auto", manualColor: "#ff3b30" }),
      placed({ id: "b", backgroundColorSource: "none" }, 1)
    ]));
    const loaded = await store.getState();
    assert.equal(loaded.items[0].manualColor, "#ff3b30");
    assert.equal(loaded.items[0].backgroundColorSource, "auto");
    assert.equal(Object.hasOwn(loaded.items[1], "manualColor"), false);
  });

  // Run 51 (docs/unreadable-grid-reset.md decision 3): a stored `tileSize` is ignored data, not read and not validated; whatever it holds, the item is valid.
  it("ignores a tileSize field: an item with any value of it, or none, is valid", () => {
    const base = currentState();
    const kinds = {
      link: (extra) => placed(extra),
      metric: (extra) => ({ ...metric("weather:temperature", extra), grid: cell(1, 0) }),
      chrome: (extra) => ({ ...chromeAt("settings", cell(2, 0)), ...extra })
    };

    for (const [kind, make] of Object.entries(kinds)) {
      assert.equal(isWidgetItem(make({})), true, `${kind}: no tileSize (a legacy item or a new one)`);
      assert.equal(isWidgetsState({ ...base, items: [make({})] }), true, `${kind} in a state: no tileSize`);
      for (const value of ["square", "wide", "huge", "", 5, null, { w: 2 }]) {
        assert.equal(isWidgetItem(make({ tileSize: value })), true, `${kind}: isWidgetItem, tileSize ${JSON.stringify(value)} is ignored`);
        assert.equal(isWidgetsState({ ...base, items: [make({ tileSize: value })] }), true, `${kind} in a state: tileSize ${JSON.stringify(value)} is ignored`);
      }
    }
  });

  it("reads and writes an item with an extra tileSize unchanged: nothing strips or validates it", async () => {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    const items = [placed({ id: "a", tileSize: "huge" }), placed({ id: "b", tileSize: "wide" }, 1), placed({ id: "c" }, 2)];
    await store.setState(currentState(items));
    const loaded = await store.getState();
    assert.deepEqual(loaded.items.map((item) => item.tileSize), ["huge", "wide", undefined]);
    assert.equal(Object.hasOwn(loaded.items[2], "tileSize"), false, "an item without the field gets none");
  });

  it("rejects states above the item cap", () => {
    const state = currentState(
      Array.from({ length: MAX_FAVORITE_WIDGETS + 1 }, (_, index) =>
        placed({
          id: `fav-${index}`,
          url: `https://example-${index}.com/`,
          domain: `example-${index}.com`
        }, index)
      )
    );

    assert.equal(isWidgetsState(state), false);
  });

  it("rejects invalid favorites state on set", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const invalidState = { version: 3, items: "bad", createdAt: NOW, updatedAt: NOW };

    await assert.rejects(() => store.setState(invalidState), {
      message: "Invalid grid state"
    });
  });

  it("persists, reads, clears, and clones favorites state across a meta key and per-item keys", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const state = currentState();

    await store.setState(state);
    state.items[0].label = "Mutated after set";

    const loaded = await store.getState();
    assert.equal(loaded.items[0].label, "Example");
    assert.deepEqual(await storageArea.get(WIDGETS_META_KEY), {
      [WIDGETS_META_KEY]: {
        version: 3,
        order: ["fav-1"],
        createdAt: NOW,
        updatedAt: NOW
      }
    });
    assert.deepEqual(await storageArea.get(widgetItemStorageKey("fav-1")), {
      [widgetItemStorageKey("fav-1")]: loaded.items[0]
    });

    loaded.items[0].label = "Mutated after get";
    assert.equal((await store.getState()).items[0].label, "Example");

    await store.clearState();
    assert.deepEqual(await store.getState(), createInitialWidgetsState(NOW));
    assert.deepEqual(await storageArea.get(null), {});
  });

  it("returns initial state when stored favorites are absent or corrupt", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });

    assert.deepEqual(await store.getState(), createInitialWidgetsState(NOW));

    await storageArea.set({ [WIDGETS_META_KEY]: { version: 3, order: "bad" } });
    assert.deepEqual(await store.getState(), createInitialWidgetsState(NOW));
  });

  it("preserves item order via meta.order across get/set roundtrips, independent of insertion", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const state = currentState([
      placed({ id: "fav-b", url: "https://b.example/", domain: "b.example" }, 0),
      placed({ id: "fav-a", url: "https://a.example/", domain: "a.example" }, 1)
    ]);

    await store.setState(state);
    const loaded = await store.getState();
    assert.deepEqual(loaded.items.map((item) => item.id), ["fav-b", "fav-a"]);
  });

  it("removes the per-item key for a deleted favorite, leaving no orphan", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const itemA = placed({ id: "fav-a", url: "https://a.example/", domain: "a.example" }, 0);
    const itemB = placed({ id: "fav-b", url: "https://b.example/", domain: "b.example" }, 1);

    await store.setState(currentState([itemA, itemB]));
    // docs/late-links.md decision 1: the write is told what the edit has seen
    await store.setState(currentState([itemA]), ["fav-a", "fav-b"]);

    assert.deepEqual(await storageArea.get(widgetItemStorageKey("fav-b")), {});
    const loaded = await store.getState();
    assert.deepEqual(loaded.items.map((item) => item.id), ["fav-a"]);
  });

  it("tolerates a meta entry whose item key hasn't synced yet, rather than discarding everything", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const itemA = placed({ id: "fav-a", url: "https://a.example/", domain: "a.example" });

    await storageArea.set({
      [WIDGETS_META_KEY]: {
        version: 3,
        order: ["fav-a", "fav-missing"],
        createdAt: NOW,
        updatedAt: NOW
      },
      [widgetItemStorageKey("fav-a")]: itemA
    });

    const loaded = await store.getState();
    assert.deepEqual(loaded.items.map((item) => item.id), ["fav-a"]);
  });

  it("clearState removes the meta key and every currently-referenced item key", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const itemA = placed({ id: "fav-a", url: "https://a.example/", domain: "a.example" });

    await store.setState(currentState([itemA]));
    await store.clearState();

    assert.deepEqual(await storageArea.get(null), {});
  });

  it("surfaces a friendly error when the sync write exceeds quota, without leaving partial state", async () => {
    const storageArea = createMemoryStorageArea({}, { quotaBytesPerItem: 50 });
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const itemA = placed({ id: "fav-a", url: "https://a.example/", domain: "a.example" });

    await assert.rejects(
      () => store.setState(currentState([itemA])),
      /Couldn't save this change to Chrome Sync/
    );

    assert.deepEqual(await store.getState(), createInitialWidgetsState(NOW));
  });

  it("accepts the favorite, weather-metric and chrome types and rejects a missing or unknown type", () => {
    assert.equal(isWidgetItem(favorite()), true);
    assert.equal(isWidgetItem(favorite({ type: undefined })), false);
    assert.equal(isWidgetItem(favorite({ type: "weather-metric" })), false);
    assert.equal(isWidgetItem(favorite({ type: "widget" })), false);
  });

  it("caps favorites at 200 per type", () => {
    const items = Array.from({ length: MAX_FAVORITE_WIDGETS + 1 }, (_, index) =>
      placed({
        id: `fav-${index}`,
        url: `https://example-${index}.com/`,
        domain: `example-${index}.com`
      }, index)
    );
    const state = currentState(items);
    assert.equal(isWidgetsState(state), false);
    assert.equal(isWidgetsState({ ...state, items: items.slice(0, MAX_FAVORITE_WIDGETS) }), true);
  });

  it("persists each item's grid and writes a meta without columns or position", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    await store.setState(currentState([placed({ grid: cell(3, 2) })]));

    const loaded = await store.getState();
    assert.deepEqual(loaded.items[0].grid, cell(3, 2));
    assert.deepEqual((await storageArea.get(WIDGETS_META_KEY))[WIDGETS_META_KEY], {
      version: 3,
      order: ["fav-1"],
      createdAt: NOW,
      updatedAt: NOW
    });
  });

  it("keeps a state with an empty item list readable", async () => {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    await store.setState(currentState([]));
    assert.deepEqual((await store.getState()).items, []);
  });

  it("accepts a tile that carries a grid and an extra tileSize (the grid, not the column count or the field, owns placement)", () => {
    assert.equal(isWidgetsState(currentState([placed({ tileSize: "wide", grid: cell(0, 0, 2, 1) })])), true);
  });
});

function metric(id = "weather:temperature", overrides = {}) {
  return { id, type: "weather-metric", enabled: true, ...overrides };
}
function metaOf(order, overrides = {}) {
  return { version: 3, order, createdAt: NOW, updatedAt: NOW, ...overrides };
}

describe("weather-metric widgets", () => {
  it("validates metric items strictly", () => {
    assert.equal(isWidgetItem(metric()), true);
    assert.equal(isWidgetItem(metric("weather:nope")), false);
    assert.equal(isWidgetItem(metric("weather:uv", { enabled: "yes" })), false);
    const { enabled, ...missing } = metric();
    assert.equal(isWidgetItem(missing), false);
  });

  it("accepts 200 favorites plus 4 metrics (204) and rejects a fifth metric or duplicate ids", () => {
    const favs = Array.from({ length: 200 }, (_, i) => placed({ id: `f${i}` }, i));
    const metrics = WEATHER_METRIC_IDS.map((id, i) => metric(id, { grid: cell(i, 20) }));
    const state = { version: 3, createdAt: NOW, updatedAt: NOW, items: [...favs, ...metrics] };
    assert.equal(isWidgetsState(state), true);
    assert.equal(isWidgetsState({ ...state, items: [...state.items, metric("weather:uv", { grid: cell(5, 20) })] }), false);
    assert.equal(isWidgetsState({ ...state, items: [favs[0], favs[0]] }), false);
  });

  it("round-trips metrics through the store in order", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    const items = [placed({ id: "a" }), metric("weather:uv", { enabled: false, grid: cell(1, 0) })];
    await store.setState({ ...createInitialWidgetsState(NOW), items });
    assert.deepEqual((await store.getState()).items, items);
  });
});

describe("inspectWidgetsMeta", () => {
  it("classifies missing, valid (v3), newer and invalid; a v2 or v1 meta is invalid", () => {
    assert.equal(inspectWidgetsMeta({}), "missing");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: metaOf(["a"]) }), "valid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: metaOf(["a"], { version: 2 }) }), "invalid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: metaOf(["a"], { version: 4 }) }), "newer");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 4 } }), "newer");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 3 } }), "invalid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 2, order: "x" } }), "invalid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 3, order: "x" } }), "invalid");
    assert.equal(inspectWidgetsMeta({ [WIDGETS_META_KEY]: null }), "invalid");
    assert.equal(
      inspectWidgetsMeta({ [WIDGETS_META_KEY]: { version: 1, order: [], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW } }),
      "invalid"
    );
  });
});

describe("setState over a newer meta", () => {
  it("refuses to write and leaves storage untouched", async () => {
    const newer = metaOf(["a"], { version: 4 });
    const area = createMemoryStorageArea({ [WIDGETS_META_KEY]: newer });
    const store = createWidgetsStore(area, { now: () => NOW });
    await assert.rejects(
      store.setState({ ...createInitialWidgetsState(NOW), items: [placed()] }),
      { message: NEWER_WIDGETS_MESSAGE }
    );
    assert.deepEqual(await area.get(null), { [WIDGETS_META_KEY]: newer });
  });

  it("assertWritable rejects a newer or invalid meta (a v2 or v1 meta included) and resolves for a valid or missing one", async () => {
    const newerStore = createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: metaOf(["a"], { version: 4 }) }));
    const v2Old = metaOf(["a"], { version: 2 });
    await assert.rejects(createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: v2Old })).assertWritable(), { message: INVALID_WIDGETS_MESSAGE });
    await assert.rejects(newerStore.assertWritable(), { message: NEWER_WIDGETS_MESSAGE });
    await createWidgetsStore(createMemoryStorageArea()).assertWritable();
    await createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: metaOf(["a"]) })).assertWritable();
    await assert.rejects(createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: { version: 3, order: "x" } })).assertWritable(), { message: INVALID_WIDGETS_MESSAGE });
    const v1 = { version: 1, order: ["a"], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW };
    await assert.rejects(createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: v1 })).assertWritable(), { message: INVALID_WIDGETS_MESSAGE });
  });
  it("no refusal message mentions an upgrade in progress", async () => {
    for (const meta of [metaOf(["a"], { version: 2 }), { version: 1, order: ["a"], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW }, { version: 3, order: "x" }]) {
      await assert.rejects(createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: meta })).assertWritable(), (error) => !/updated to the new layout|upgrade/i.test(error.message));
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Layout version 3 (run 15, docs/centered-grid.md): stored `grid.x` is signed and counts from the center line.
// ---------------------------------------------------------------------------------------------------------------------
const chromeAt = (role, grid) => ({ id: `chrome:${role}`, type: "chrome", role, grid });
const v2Meta = (order, extra = {}) => ({ version: 2, order, createdAt: NOW, updatedAt: NOW, ...extra });
const itemKeyOf = widgetItemStorageKey;
function v2Area(items, { order = items.map((item) => item.id), meta = {}, area: areaOptions } = {}) {
  return createMemoryStorageArea(
    { [WIDGETS_META_KEY]: v2Meta(order, meta), ...Object.fromEntries(items.map((item) => [itemKeyOf(item.id), item])) },
    areaOptions
  );
}
describe("layout version 3: validators and reads", () => {
  it("negative x and y are valid stored grids; a fractional one or a chrome tile larger than 1x1 is not", () => {
    assert.equal(isWidgetsState(currentState([placed({ grid: cell(-7, 0) })])), true);
    assert.equal(isWidgetsState(currentState([placed({ grid: cell(-1, -1) })])), true);
    assert.equal(isWidgetsState(currentState([placed({ grid: cell(-1, -0.5) })])), false);
    assert.equal(isWidgetsState(currentState([placed({ grid: cell(-0.5, 0) })])), false);
    assert.equal(isWidgetsState(currentState([chromeAt("settings", cell(-1, 0, 2, 1))])), false);
    assert.equal(isWidgetsState(currentState([chromeAt("settings", cell(-1, 0))])), true);
  });
  it("round-trips negative x and y through the store and reads a fractional y as unplaced", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    await store.setState(currentState([placed({ id: "left", grid: cell(-7, -3) }), placed({ id: "right", grid: cell(6, 2) })]));
    assert.deepEqual((await store.getState()).items.map((item) => item.grid), [cell(-7, -3), cell(6, 2)]);
    await area.set({ [itemKeyOf("left")]: placed({ id: "left", grid: cell(-7, -1.5) }) });
    assert.equal((await store.getState()).items[0].grid, undefined);
  });
  it("a v2 meta reads as an empty state and nothing is written (it is invalid, not migrated)", async () => {
    const area = v2Area([placed({ id: "a", grid: cell(0, 0) })]);
    const before = await area.get(null);
    assert.deepEqual((await createWidgetsStore(area, { now: () => NOW }).getState()).items, []);
    assert.deepEqual(await area.get(null), before);
  });
});

describe("a v2 meta is never written over", () => {
  it("setState refuses with the invalid-data message and leaves storage untouched", async () => {
    const area = v2Area([placed({ id: "a", grid: cell(0, 0) })]);
    const before = await area.get(null);
    await assert.rejects(createWidgetsStore(area, { now: () => NOW }).setState(currentState([placed({ id: "z" })])), { message: INVALID_WIDGETS_MESSAGE });
    assert.deepEqual(await area.get(null), before);
  });
});

// Run 49 (docs/typography-copy.md decision 4, AS-TYP-04): the store's messages and the shared newer-meta message say grid and
// links. The unreadable-data message is unit only: an invalid meta draws an empty grid with no text, so the UI does not show it
// until its reset flow (row Р51); `assertWritable` is where it surfaces.
describe("store messages say grid and links (run 49)", () => {
  const INVALID = "Your saved grid could not be read, so changes are paused. Reload this tab; if this keeps happening, update Quiet Tab.";
  const NEWER = "Your saved grid was written by a newer version of Quiet Tab and can't be edited here. Update Quiet Tab to keep using it.";
  const SYNC = "Couldn't save this change to Chrome Sync — it may be full, offline, or temporarily unavailable. Try removing a few links or try again shortly.";

  it("the unreadable-data message is exactly the new text", () => {
    assert.equal(INVALID_WIDGETS_MESSAGE, INVALID);
  });

  it("the newer-meta message is exactly the new text", () => {
    assert.equal(NEWER_WIDGETS_MESSAGE, NEWER);
  });

  it("assertWritable on an unreadable meta (invalid, a v2, a v1) rejects with the new text", async () => {
    for (const meta of [{ version: 3, order: "x" }, metaOf(["a"], { version: 2 }), { version: 1, order: ["a"], columns: 6, position: "top", createdAt: NOW, updatedAt: NOW }]) {
      await assert.rejects(createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: meta })).assertWritable(), { message: INVALID });
    }
  });

  it("assertWritable on a newer meta rejects with the new text", async () => {
    await assert.rejects(createWidgetsStore(createMemoryStorageArea({ [WIDGETS_META_KEY]: metaOf(["a"], { version: 4 }) })).assertWritable(), { message: NEWER });
  });

  it("a failed sync write says links, not favorites, and keeps its em dash", async () => {
    const store = createWidgetsStore(createMemoryStorageArea({}, { quotaBytesPerItem: 50 }), { now: () => NOW });
    await assert.rejects(() => store.setState(currentState([placed({ id: "fav-a", url: "https://a.example/", domain: "a.example" })])), { message: SYNC });
  });

  it("an invalid state on set says grid state", async () => {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    await assert.rejects(() => store.setState({ version: 3, items: "bad", createdAt: NOW, updatedAt: NOW }), { message: "Invalid grid state" });
  });

  it("the unreadable-data and the newer-meta messages hold no favorite, widget, desktop or bookmark, and no hyphen used as a dash", () => {
    for (const text of [INVALID_WIDGETS_MESSAGE, NEWER_WIDGETS_MESSAGE]) {
      assert.doesNotMatch(text, /\b(?:favou?rite|widget|desktop|bookmark)s?\b/i, text);
      assert.doesNotMatch(text, / - /, text);
    }
  });
});

// ---------------------------------------------------------------------------
// resetUnreadableWidgets (docs/unreadable-grid-reset.md decision 6, AS-UGR-19): the one erasing path of the screen for an unreadable meta.
// ---------------------------------------------------------------------------
describe("resetUnreadableWidgets (run 51, AS-UGR-19)", () => {
  // the key literals are the persisted format on purpose (not built by the module under test); SYSTEM_IDS comes from the module's WEATHER_METRIC_IDS
  const META_KEY = "quietTabWidgetsMeta";
  const itemKey = (id) => `quietTabWidget:${id}`;
  const SYSTEM_IDS = [...WEATHER_METRIC_IDS, "chrome:edit", "chrome:add", "chrome:settings"];
  const keysOf = async (area) => Object.keys(await area.get(null)).sort();

  // The area wrapped in a spy: every call with its argument. `failGet`, `failRemove` make the call reject (a remove rejects before it changes anything).
  function spied(initial, { failGet = false, failRemove = false } = {}) {
    const inner = createMemoryStorageArea(initial);
    const calls = [];
    const area = {
      async get(key) {
        calls.push({ op: "get", key });
        if (failGet) throw new Error("get rejected");
        return inner.get(key);
      },
      async set(values) {
        calls.push({ op: "set", values });
        return inner.set(values);
      },
      async remove(key) {
        calls.push({ op: "remove", key });
        if (failRemove) throw new Error("remove rejected");
        return inner.remove(key);
      }
    };
    return { area, inner, calls };
  }
  const gets = (calls) => calls.filter((call) => call.op === "get");
  const removes = (calls) => calls.filter((call) => call.op === "remove");

  const unrelated = {
    quietTabWeatherLocation: { version: 1, name: "Tbilisi", country: "Georgia", latitude: 41.7, longitude: 44.8 },
    quietTabWeatherPromptDismissed: true,
    quietTabFavoritesMeta: { version: 1, order: ["a"], createdAt: NOW, updatedAt: NOW },
    "quietTabFavorite:a": { id: "a" },
    quietTabWidgetX: "a key without the colon",
    unrelated: 1
  };
  // an unreadable meta: the version is current but a timestamp is not a date; f2 is on disk and not in `order`
  const invalidMeta = { version: 3, order: ["f0", "f1"], createdAt: "not a date", updatedAt: NOW };
  const invalidSeed = () => ({
    [META_KEY]: invalidMeta,
    [itemKey("f0")]: favorite({ id: "f0" }),
    [itemKey("f1")]: favorite({ id: "f1" }),
    [itemKey("f2")]: favorite({ id: "f2" }),
    ...unrelated
  });
  const validMeta = { version: 3, order: ["f0"], createdAt: NOW, updatedAt: NOW };

  it("(a) an invalid meta with three item keys, one of them not in order: all four widget keys go, nothing else; one get(null) and one remove", async () => {
    const { area, inner, calls } = spied(invalidSeed());
    assert.deepEqual(await resetUnreadableWidgets(area), { reset: true, meta: "invalid" });
    assert.deepEqual(await keysOf(inner), Object.keys(unrelated).sort(), "the city, the flags, the legacy keys, quietTabWidgetX and the unrelated key stay");
    assert.deepEqual(await inner.get(null), unrelated);
    assert.equal(gets(calls).length, 1);
    assert.equal(gets(calls)[0].key, null);
    assert.equal(removes(calls).length, 1);
    assert.deepEqual([...removes(calls)[0].key].sort(), [META_KEY, itemKey("f0"), itemKey("f1"), itemKey("f2")].sort(), "the meta key and exactly the quietTabWidget: keys of the snapshot");
    assert.equal(calls.length, 2, "nothing but that get and that remove");
  });

  for (const [label, meta, seed] of [
    ["(b) a valid meta", "valid", () => ({ [META_KEY]: validMeta, [itemKey("f0")]: favorite({ id: "f0", grid: cell(0, 0) }), ...unrelated })],
    ["(c) no meta (a stray item key stays too)", "missing", () => ({ [itemKey("stray")]: favorite({ id: "stray" }), ...unrelated })],
    ["(d) a newer meta", "newer", () => ({ [META_KEY]: { ...validMeta, version: 4 }, [itemKey("f0")]: favorite({ id: "f0" }), ...unrelated })]
  ]) {
    it(`${label}: { reset: false, meta: "${meta}" }, the area is deep-equal, one get and no remove`, async () => {
      const { area, inner, calls } = spied(seed());
      const before = await inner.get(null);
      assert.deepEqual(await resetUnreadableWidgets(area), { reset: false, meta });
      assert.deepEqual(await inner.get(null), before);
      assert.equal(gets(calls).length, 1);
      assert.equal(gets(calls)[0].key, null);
      assert.equal(removes(calls).length, 0);
      assert.equal(calls.length, 1, "nothing but that get");
    });
  }

  it("(e) an invalid meta whose remove rejects: the function rejects, the area is deep-equal, one remove call", async () => {
    const { area, inner, calls } = spied(invalidSeed(), { failRemove: true });
    const before = await inner.get(null);
    await assert.rejects(() => resetUnreadableWidgets(area), { message: "remove rejected" });
    assert.deepEqual(await inner.get(null), before);
    assert.equal(removes(calls).length, 1);
    assert.equal(gets(calls).length, 1);
  });

  it("(f) two calls at once on an invalid meta: one removes, the other finds no meta and returns reset: false (the lock)", async () => {
    const { area, inner, calls } = spied(invalidSeed());
    const results = await Promise.all([resetUnreadableWidgets(area), resetUnreadableWidgets(area)]);
    assert.deepEqual(results.map((result) => result.reset).sort(), [false, true]);
    assert.deepEqual(results.find((result) => !result.reset), { reset: false, meta: "missing" });
    assert.equal(removes(calls).length, 1);
    assert.equal(gets(calls).length, 2);
    assert.deepEqual(await inner.get(null), unrelated);
  });

  it("(g) an invalid meta with 207 item keys (200 links and the seven system items): one remove of exactly the meta key and the 207 keys, one get", async () => {
    const seed = { [META_KEY]: { version: 3, order: "x", createdAt: NOW, updatedAt: NOW }, ...unrelated };
    const ids = [...Array.from({ length: 200 }, (_, i) => `link${i}`), ...SYSTEM_IDS];
    for (const id of ids) seed[itemKey(id)] = { id };
    const { area, inner, calls } = spied(seed);
    assert.deepEqual(await resetUnreadableWidgets(area), { reset: true, meta: "invalid" });
    assert.equal(ids.length, 207);
    assert.equal(removes(calls).length, 1);
    assert.equal(removes(calls)[0].key.length, 208);
    assert.deepEqual([...removes(calls)[0].key].sort(), [META_KEY, ...ids.map(itemKey)].sort());
    assert.equal(gets(calls).length, 1);
    assert.deepEqual(await inner.get(null), unrelated);
  });

  it("(h) an area whose get rejects: the function rejects and no remove is called", async () => {
    const { area, calls } = spied(invalidSeed(), { failGet: true });
    await assert.rejects(() => resetUnreadableWidgets(area), { message: "get rejected" });
    assert.equal(removes(calls).length, 0);
    assert.equal(calls.length, 1, "nothing but that get");
  });

  it("shares the one widgets lock: while another mutation holds it the reset has not read the area, and it runs when the lock is released", async () => {
    const { area, calls } = spied(invalidSeed());
    let release;
    const held = withWidgetsMutationLock(() => new Promise((resolve) => { release = resolve; }));
    const pending = resetUnreadableWidgets(area);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(calls.length, 0, "no get while the lock is held");
    release();
    await held;
    assert.deepEqual(await pending, { reset: true, meta: "invalid" });
    assert.equal(calls.length, 2, "the get and the remove, after the release");
  });

  it("a key such as quietTabWidgetX (no colon) and the meta-like quietTabWidgets are never removed, a key with the colon always is", async () => {
    const { area, inner } = spied({ ...invalidSeed(), quietTabWidgets: "no colon", "quietTabWidget:": "empty id", "quietTabWidget:weather:uv": { id: "weather:uv" } });
    assert.equal((await resetUnreadableWidgets(area)).reset, true);
    assert.deepEqual(await keysOf(inner), [...Object.keys(unrelated), "quietTabWidgets"].sort(), "the unrelated keys, quietTabWidgetX and quietTabWidgets stay; the meta and every quietTabWidget: key are gone");
  });
});

// docs/tile-text-options.md decision 1 and AS-TTO-21: three optional booleans on link and weather-metric items.
describe("tile text fields: showName, showLink, showCity (run 58)", () => {
  const SHOW_FIELDS = ["showName", "showLink"];

  it("a link without the fields, with true and with false is a valid item and a valid state", () => {
    assert.equal(isWidgetItem(favorite()), true);
    for (const field of SHOW_FIELDS) {
      for (const value of [true, false]) {
        assert.equal(isWidgetItem(favorite({ [field]: value })), true, `${field} ${value}`);
        assert.equal(isWidgetsState(currentState([placed({ [field]: value })])), true, `${field} ${value} in a state`);
      }
    }
    assert.equal(isWidgetsState(currentState([placed({ showName: false, showLink: false })])), true);
  });

  it("a metric without showCity, with true and with false is valid", () => {
    assert.equal(isWidgetItem(metric()), true);
    assert.equal(isWidgetItem(metric("weather:uv", { showCity: true })), true);
    assert.equal(isWidgetItem(metric("weather:uv", { showCity: false })), true);
    assert.equal(isWidgetsState(currentState([metric("weather:uv", { showCity: false, grid: cell(1, 0, 1, 2) })])), true);
  });

  it("a value that is not a boolean makes the item invalid (a link: showName/showLink; a metric: showCity)", () => {
    for (const field of SHOW_FIELDS) {
      for (const value of ["no", 0, 1, null, undefined, "false", {}, []]) {
        assert.equal(isWidgetItem(favorite({ [field]: value })), false, `${field} ${JSON.stringify(value)}`);
        assert.equal(isWidgetsState(currentState([placed({ [field]: value })])), false, `${field} ${JSON.stringify(value)} in a state`);
      }
    }
    for (const value of ["no", 0, 1, null, undefined, "false"]) {
      assert.equal(isWidgetItem(metric("weather:uv", { showCity: value })), false, `showCity ${JSON.stringify(value)}`);
    }
  });

  it("the fields are not required: removing the key from an item that has it keeps the item valid", () => {
    const { showName, ...without } = favorite({ showName: false });
    assert.equal(showName, false);
    assert.equal(isWidgetItem(without), true);
  });

  it("a write with a non-boolean value is refused with the grid message and writes nothing", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    const before = await area.get(null);
    await assert.rejects(store.setState(currentState([placed({ showName: "no" })])), { message: "Invalid grid state" });
    await assert.rejects(store.setState(currentState([metric("weather:uv", { showCity: 0, grid: cell(0, 0) })])), { message: "Invalid grid state" });
    assert.deepEqual(await area.get(null), before);
  });

  it("a read drops an item whose field is not a boolean, like any malformed item, and keeps the others", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    const good = placed({ id: "good", showLink: false });
    const bad = placed({ id: "bad", showName: "no" }, 1);
    const badMetric = metric("weather:uv", { showCity: "no", grid: cell(2, 0) });
    await area.set({
      [WIDGETS_META_KEY]: metaOf(["good", "bad", "weather:uv"]),
      [widgetItemStorageKey("good")]: good,
      [widgetItemStorageKey("bad")]: bad,
      [widgetItemStorageKey("weather:uv")]: badMetric
    });
    assert.deepEqual((await store.getState()).items, [good]);
  });

  it("setState and getState keep the fields unchanged", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    const items = [
      placed({ id: "a", showName: false }),
      placed({ id: "b", showLink: false }, 1),
      placed({ id: "c", showName: false, showLink: false }, 2),
      placed({ id: "d" }, 3),
      metric("weather:uv", { showCity: false, grid: cell(5, 0, 1, 2) })
    ];
    await store.setState({ ...createInitialWidgetsState(NOW), items });
    const read = (await store.getState()).items;
    assert.deepEqual(read, items);
    assert.equal(Object.hasOwn(read[3], "showName"), false, "an item that shows everything keeps no key");
    assert.equal((await area.get(widgetItemStorageKey("a")))[widgetItemStorageKey("a")].showName, false, "stored as given");
  });

  it("ensureWidgetsLayout creates the missing tiles without the fields", async () => {
    const area = createMemoryStorageArea();
    await ensureWidgetsLayout(area);
    const stored = await area.get(null);
    const tiles = Object.entries(stored).filter(([key]) => key.startsWith("quietTabWidget:"));
    assert.equal(tiles.length, 7);
    for (const [key, item] of tiles) {
      for (const field of ["showName", "showLink", "showCity"]) {
        assert.equal(Object.hasOwn(item, field), false, `${key} has no ${field}`);
      }
    }
  });

  it("ensureWidgetsLayout leaves a stored showCity: false as it is when it appends a missing tile", async () => {
    const area = createMemoryStorageArea();
    const kept = metric("weather:uv", { showCity: false, grid: cell(1, 0) });
    await area.set({ [WIDGETS_META_KEY]: metaOf(["weather:uv"]), [widgetItemStorageKey("weather:uv")]: kept });
    await ensureWidgetsLayout(area);
    assert.equal((await area.get(widgetItemStorageKey("weather:uv")))[widgetItemStorageKey("weather:uv")].showCity, false);
  });
});

describe("hasEverySystemTile (run 59, docs/backlog-closeout.md decision 3, AS-BC-08)", () => {
  const seven = () => ENSURED_IDS.map((id) => ({ id, type: id.startsWith("weather:") ? "weather-metric" : "chrome", enabled: true }));

  it("ENSURED_IDS is the four metrics, Edit grid, Add and Settings (the one source of truth next to ensureWidgetsLayout)", () => {
    assert.deepEqual([...ENSURED_IDS], [...WEATHER_METRIC_IDS, "chrome:edit", "chrome:add", "chrome:settings"]);
    assert.equal(ENSURED_IDS.length, 7);
  });

  it("seven system tiles: true; extra links do not matter", () => {
    assert.equal(hasEverySystemTile(seven()), true);
    assert.equal(hasEverySystemTile([...seven(), favorite()]), true);
  });

  it("six of the seven: false, whichever one is missing", () => {
    for (const id of ENSURED_IDS) assert.equal(hasEverySystemTile(seven().filter((item) => item.id !== id)), false, id);
  });

  it("zero system tiles, an empty list, a list of links only: false", () => {
    assert.equal(hasEverySystemTile([]), false);
    assert.equal(hasEverySystemTile([favorite()]), false);
  });

  it("duplicates are counted once: seven items that repeat one id are not seven tiles", () => {
    const one = seven()[0];
    assert.equal(hasEverySystemTile([one, one, one, one, one, one, one]), false);
    assert.equal(hasEverySystemTile([...seven(), ...seven()]), true);
  });

  it("presence, not enabled: a metric the user hid (enabled: false) is present and counts", () => {
    assert.equal(hasEverySystemTile(seven().map((item) => (item.id === "weather:uv" ? { ...item, enabled: false } : item))), true);
  });

  it("anything that is not a list is not a healthy state", () => {
    assert.equal(hasEverySystemTile(null), false);
    assert.equal(hasEverySystemTile(undefined), false);
    assert.equal(hasEverySystemTile({ length: 7 }), false);
  });
});

// docs/app-settings.md decisions 1, 2: the third system tile.
describe("the three system tiles (docs/app-settings.md)", () => {
  const three = () => [chromeAt("edit", cell(2, 0)), chromeAt("add", cell(3, 0)), chromeAt("settings", cell(4, 0))];

  it("each id has its own role; a foreign role is refused", () => {
    for (const item of three()) assert.equal(isWidgetItem(item), true, item.id);
    assert.equal(isWidgetItem({ ...chromeAt("edit", cell(2, 0)), role: "settings" }), false);
    assert.equal(isWidgetItem({ ...chromeAt("settings", cell(4, 0)), role: "edit" }), false);
  });

  it("a state may hold three system tiles and no fourth", () => {
    assert.equal(isWidgetsState(currentState(three())), true);
    assert.equal(isWidgetsState(currentState([...three(), chromeAt("add", cell(5, 0))])), false);
  });

  it("a stored grid without Settings is healed: the tile is written beside Add, and the state has edit mode's tile all along", async () => {
    const area = createMemoryStorageArea();
    await ensureWidgetsLayout(area);
    const key = widgetItemStorageKey("chrome:settings");
    await area.remove(key);
    const result = await ensureWidgetsLayout(area);
    assert.deepEqual(result, { changed: true, meta: "valid" });
    assert.deepEqual((await area.get(key))[key], { id: "chrome:settings", type: "chrome", role: "settings", grid: cell(4, 0) });
  });
});

// docs/late-links.md: an id of the order whose item is absent or cannot be read waits; an edit removes only what it has seen.
describe("widgetsStore: tiles that have not come yet (docs/late-links.md)", () => {
  const LATER = "2026-07-08T10:00:00.000Z";
  const ITEMS = ["a", "b", "c"].map((id, i) => placed({ id }, i));
  const [a, b, c] = ITEMS;
  const key = widgetItemStorageKey;
  const metaWith = (order, extra = {}) => ({ version: 3, order, createdAt: NOW, updatedAt: NOW, ...extra });
  const metaIn = async (area) => (await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];

  // The order names `order`; only the items of `here` are stored. `calls` records what the store asks of the area.
  function area(order, here, metaExtra = {}) {
    const memory = createMemoryStorageArea({
      [WIDGETS_META_KEY]: metaWith(order, metaExtra),
      ...Object.fromEntries(here.map((item) => [key(item.id), item]))
    });
    const calls = [];
    const wrapped = {
      get: memory.get,
      async set(values) {
        calls.push(["set", Object.keys(values)]);
        return memory.set(values);
      },
      async remove(keys) {
        calls.push(["remove", [keys].flat()]);
        return memory.remove(keys);
      }
    };
    return { memory, area: wrapped, calls, store: createWidgetsStore(wrapped, { now: () => NOW }) };
  }

  it("getState names the ids that wait, and only when there are some", async () => {
    const some = await area(["a", "b", "c"], [a, c]).store.getState();
    assert.deepEqual(some.items.map((item) => item.id), ["a", "c"]);
    assert.deepEqual(some.waiting, ["b"]);
    assert.equal(Object.hasOwn(await area(["a", "b", "c"], ITEMS).store.getState(), "waiting"), false);
  });

  it("an edit keeps the waiting ids at their places, writes only its own items and removes nothing", async () => {
    const { store, area: stored, calls } = area(["b", "a", "c"], [a]);
    const state = await store.getState();
    const written = await store.setState({ ...state, items: [{ ...a, label: "New" }, placed({ id: "d" }, 5)], updatedAt: LATER }, ["a"]);
    assert.deepEqual(await metaIn(stored), { version: 3, order: ["b", "a", "c", "d"], createdAt: NOW, updatedAt: LATER, late: [0, 2] });
    assert.deepEqual(calls, [["set", [WIDGETS_META_KEY, key("a"), key("d")]]]);
    assert.deepEqual(written.waiting, ["b", "c"]);
    assert.deepEqual(written, await store.getState());
  });

  it("a deletion removes the one key it has seen, in one removal", async () => {
    const { store, area: stored, calls } = area(["a", "b", "c"], [a, c]);
    const state = await store.getState();
    await store.setState({ ...state, items: [c] }, ["a", "c"]);
    assert.deepEqual((await metaIn(stored)).order, ["b", "c"]);
    assert.deepEqual((await metaIn(stored)).late, [0]);
    assert.deepEqual(calls.map(([op]) => op), ["set", "remove"]);
    assert.deepEqual(calls[1], ["remove", [key("a")]]);
  });

  it("without the seen ids nothing is taken for deleted", async () => {
    const { store, area: stored, calls } = area(["a", "b"], [a, b]);
    await store.setState(currentState([a]));
    assert.deepEqual((await metaIn(stored)).order, ["a", "b"]);
    assert.deepEqual(calls.map(([op]) => op), ["set"]);
  });

  // AS-LTL-08
  it("an item that comes between the read and the write is kept with its key, and is late", async () => {
    const { store, memory, area: stored, calls } = area(["a", "b", "c"], [a, c]);
    const state = await store.getState();
    await memory.set({ [key("b")]: b });
    await store.setState({ ...state, items: [{ ...a, label: "New" }, c] }, ["a", "c"]);
    assert.deepEqual((await metaIn(stored)).order, ["a", "b", "c"]);
    assert.deepEqual((await stored.get(key("b")))[key("b")], b);
    assert.deepEqual(calls.map(([op]) => op), ["set"]);
    const after = await store.getState();
    assert.deepEqual(after.items.map((item) => [item.id, item.late]), [["a", undefined], ["b", true], ["c", undefined]]);
  });

  it("an id that another device took out of the order does not come back, though its key is here", async () => {
    const { store, memory, area: stored } = area(["a", "b", "c"], ITEMS);
    await memory.set({ [WIDGETS_META_KEY]: metaWith(["a", "c"]) });
    const state = await store.getState();
    await store.setState(state, state.items.map((item) => item.id));
    assert.deepEqual(await metaIn(stored), metaWith(["a", "c"]));
    assert.deepEqual((await store.getState()).items.map((item) => item.id), ["a", "c"]);
  });

  it("an item that comes after an edit is late until the next edit made with it; the mark never reaches its key", async () => {
    const { store, memory, area: stored } = area(["a", "b", "c"], [a, c]);
    let state = await store.getState();
    await store.setState(state, ["a", "c"]);
    await memory.set({ [key("b")]: b });
    state = await store.getState();
    assert.deepEqual(state.items.map((item) => item.late), [undefined, true, undefined]);
    assert.equal(Object.hasOwn(state, "waiting"), false);
    const written = await store.setState(state, ["a", "b", "c"]);
    assert.deepEqual(await metaIn(stored), metaWith(["a", "b", "c"]));
    assert.deepEqual((await stored.get(key("b")))[key("b")], b);
    assert.deepEqual(written, await store.getState());
    assert.equal(written.items.some((item) => Object.hasOwn(item, "late")), false);
  });

  it("an item that comes before any edit is not late", async () => {
    const { store, memory } = area(["a", "b"], [a]);
    await store.getState();
    await memory.set({ [key("b")]: b });
    assert.deepEqual((await store.getState()).items, [a, b]);
  });

  // AS-LTL-10
  it("a damaged key waits: its value is neither rewritten nor removed", async () => {
    for (const bad of [{ id: "b", type: "favorite" }, "junk", null, { ...b, type: "future-kind" }, { ...b, id: "other" }]) {
      const { store, area: stored, calls } = area(["a", "b"], [a]);
      await stored.set({ [key("b")]: bad });
      calls.length = 0;
      const state = await store.getState();
      assert.deepEqual(state.waiting, ["b"], JSON.stringify(bad));
      await store.setState(state, ["a"]);
      assert.deepEqual((await stored.get(key("b")))[key("b")], bad);
      assert.deepEqual((await metaIn(stored)).order, ["a", "b"]);
      assert.deepEqual(calls, [["set", [WIDGETS_META_KEY, key("a")]]]);
    }
  });

  // Decision 2: readable one by one, but not a grid together (more than 200 links).
  it("items that do not make a valid grid together all wait, and an edit keeps them", async () => {
    const many = Array.from({ length: MAX_FAVORITE_WIDGETS + 1 }, (_, i) => placed({ id: `f${i}` }, i));
    const ids = many.map((item) => item.id);
    const { store, area: stored, calls } = area(ids, many);
    const state = await store.getState();
    assert.deepEqual(state, { version: 3, items: [], createdAt: NOW, updatedAt: NOW, waiting: ids });
    await store.setState({ ...state, items: [a] }, []);
    assert.deepEqual((await metaIn(stored)).order, [...ids, "a"]);
    assert.deepEqual(calls, [["set", [WIDGETS_META_KEY, key("a")]]]);
  });

  // AS-LTL-09
  it("a refused write leaves the storage as it was; the next one works", async () => {
    const { store, memory, area: stored } = area(["a", "b"], [a]);
    const before = await stored.get(null);
    const set = stored.set;
    stored.set = async () => { throw new Error("refused"); };
    const state = await store.getState();
    await assert.rejects(store.setState({ ...state, items: [{ ...a, label: "New" }] }, ["a"]), /Couldn't save this change to Chrome Sync/);
    assert.deepEqual(await stored.get(null), before);
    stored.set = set;
    await store.setState({ ...state, items: [{ ...a, label: "New" }] }, ["a"]);
    await memory.set({ [key("b")]: b });
    assert.deepEqual((await store.getState()).items.map((item) => [item.id, item.label]), [["a", "New"], ["b", "Example"]]);
  });

  // AS-LTL-12
  it("twenty edits in a row leave a waiting id at its place", async () => {
    const { store, area: stored } = area(["a", "b", "c"], [a, c], { createdAt: "2025-07-07T10:00:00.000Z", updatedAt: "2025-07-07T10:00:00.000Z", late: [1] });
    for (let i = 0; i < 20; i += 1) {
      const state = await store.getState();
      await store.setState({ ...state, items: state.items.map((item) => ({ ...item, label: `n${i}` })) }, ["a", "c"]);
    }
    const meta = await metaIn(stored);
    assert.deepEqual([meta.order, meta.late], [["a", "b", "c"], [1]]);
  });

  // AS-LTL-20
  it("a late of a wrong shape is ignored: the grid is read, the next edit writes a right one or none", async () => {
    for (const late of ["1", { 0: 1 }, null, 1, [3], [-1], ["1"], [1.5], [null], [1, 99]]) {
      const all = area(["a", "b", "c"], ITEMS, { late });
      const state = await all.store.getState();
      assert.deepEqual(state.items, ITEMS, JSON.stringify(late));
      await all.store.setState(state, ["a", "b", "c"]);
      assert.deepEqual(await metaIn(all.area), metaWith(["a", "b", "c"]));

      const part = area(["a", "b", "c"], [a, c], { late });
      await part.store.setState(await part.store.getState(), ["a", "c"]);
      assert.deepEqual((await metaIn(part.area)).late, [1]);
    }
  });

  it("an order that would be longer than the largest grid is refused before the write", async () => {
    const ids = Array.from({ length: 207 }, (_, i) => `w${i}`);
    const { store, area: stored, calls } = area(ids, []);
    const before = await stored.get(null);
    await assert.rejects(store.setState(currentState([a]), []), /Couldn't save this change to Chrome Sync/);
    assert.deepEqual(calls, []);
    assert.deepEqual(await stored.get(null), before);
  });

  // AS-LTL-13: the ids have the length of the real ones (`createDefaultId`: the time and up to 12 characters).
  it("the largest meta, with every link waiting, fits one key of Chrome Sync", async () => {
    const links = Array.from({ length: MAX_FAVORITE_WIDGETS }, (_, i) => `fav-${Date.parse(NOW)}-${String(i).padStart(12, "x")}`);
    const { store, area: stored } = area([...ENSURED_IDS, ...links], []);
    await store.setState(currentState([]), []);
    const meta = await metaIn(stored);
    assert.equal(meta.order.length, 207);
    assert.equal(meta.late.length, 207);
    const bytes = new TextEncoder().encode(WIDGETS_META_KEY + JSON.stringify(meta)).length;
    assert.ok(bytes < 8192, `${bytes} bytes`);
  });

  it("the self-heal keeps late, and its numbers still point at the same ids", async () => {
    const { store, area: stored } = area(["a", "b", "c"], [a, c], { late: [1] });
    await ensureWidgetsLayout(stored, { now: () => LATER });
    const meta = await metaIn(stored);
    assert.deepEqual(meta.order, ["a", "b", "c", ...ENSURED_IDS]);
    assert.deepEqual(meta.late, [1]);
    await stored.set({ [key("b")]: b });
    assert.deepEqual((await store.getState()).items.filter((item) => item.late).map((item) => item.id), ["b"]);
  });
});

describe("the stored alignment: textAlign (docs/tile-text-align.md, AS-TTA-14)", () => {
  const BAD = ["middle", "", null, undefined, 0, "Left", "start", ["left"]];

  it("left, center, right and no field are valid, for a link and for a weather tile", () => {
    for (const value of ["left", "center", "right"]) {
      assert.equal(isWidgetItem(favorite({ textAlign: value })), true, `a link, ${value}`);
      assert.equal(isWidgetItem(metric("weather:uv", { textAlign: value })), true, `a metric, ${value}`);
      assert.equal(isWidgetsState(currentState([placed({ textAlign: value }), metric("weather:uv", { textAlign: value, grid: cell(1, 0) })])), true, `a state, ${value}`);
    }
    assert.equal(isWidgetItem(favorite()), true);
    assert.equal(isWidgetItem(metric()), true);
  });

  it("any other value makes the item malformed", () => {
    for (const value of BAD) {
      assert.equal(isWidgetItem(favorite({ textAlign: value })), false, `a link, ${JSON.stringify(value)}`);
      assert.equal(isWidgetItem(metric("weather:uv", { textAlign: value })), false, `a metric, ${JSON.stringify(value)}`);
    }
  });

  it("a write with a wrong value is refused and writes nothing; a read drops the item, keeps the others and its key", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    await assert.rejects(store.setState(currentState([placed({ textAlign: "middle" })])), { message: "Invalid grid state" });
    assert.deepEqual(await area.get(null), {});
    const good = placed({ id: "good", textAlign: "right" });
    const bad = placed({ id: "bad", textAlign: "middle" }, 1);
    await area.set({ [WIDGETS_META_KEY]: metaOf(["good", "bad"]), [widgetItemStorageKey("good")]: good, [widgetItemStorageKey("bad")]: bad });
    assert.deepEqual((await store.getState()).items, [good]);
    assert.deepEqual((await area.get(widgetItemStorageKey("bad")))[widgetItemStorageKey("bad")], bad);
  });

  it("the tiles of a first run have no field, and a stored one stays when a missing tile is appended", async () => {
    const fresh = createMemoryStorageArea();
    await ensureWidgetsLayout(fresh);
    for (const [key, item] of Object.entries(await fresh.get(null))) assert.equal(Object.hasOwn(item, "textAlign"), false, key);
    const area = createMemoryStorageArea();
    await area.set({ [WIDGETS_META_KEY]: metaOf(["weather:uv"]), [widgetItemStorageKey("weather:uv")]: metric("weather:uv", { textAlign: "left", grid: cell(1, 0) }) });
    await ensureWidgetsLayout(area);
    assert.equal((await area.get(widgetItemStorageKey("weather:uv")))[widgetItemStorageKey("weather:uv")].textAlign, "left");
  });

  it("a weather tile with a wrong value is written anew without the field, as any broken weather tile", async () => {
    const area = createMemoryStorageArea();
    const key = widgetItemStorageKey("weather:uv");
    await area.set({ [WIDGETS_META_KEY]: metaOf(["weather:uv"]), [key]: metric("weather:uv", { textAlign: "middle", grid: cell(1, 0) }) });
    await ensureWidgetsLayout(area);
    const { [key]: item } = await area.get(key);
    assert.equal(isWidgetItem(item), true);
    assert.equal(Object.hasOwn(item, "textAlign"), false);
  });
});

describe("the mark of an own picture: iconUpload (docs/icon-upload.md, Storage format)", () => {
  const MARK = "0123456789abcdef";
  const key = widgetItemStorageKey;
  const metaFor = (order, extra = {}) => ({ version: 3, order, createdAt: NOW, updatedAt: NOW, ...extra });

  it("16 lowercase hexadecimal digits or no field; any other form is not a link", () => {
    assert.equal(isWidgetItem(favorite({ iconUpload: MARK })), true);
    assert.equal(isWidgetItem(favorite()), true);
    for (const value of [null, "", undefined, 7, "0123456789abcde", "0123456789abcdef0", "0123456789ABCDEF", "0123456789abcdeg", [MARK], `${MARK}\n`]) {
      assert.equal(isWidgetItem(favorite({ iconUpload: value })), false, JSON.stringify(value));
    }
    assert.equal(isWidgetsState(currentState([placed({ iconUpload: "x" })])), false);
  });

  it("a write and a read keep the mark, also on an unplaced and on a late link", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    const written = await store.setState(currentState([placed({ iconUpload: MARK })]));
    assert.equal(written.items[0].iconUpload, MARK);
    assert.equal((await area.get(key("fav-1")))[key("fav-1")].iconUpload, MARK);
    assert.equal((await store.getState()).items[0].iconUpload, MARK);
    await area.set({ [WIDGETS_META_KEY]: metaFor(["fav-1"], { late: [0] }), [key("fav-1")]: favorite({ iconUpload: MARK }) });
    const [item] = (await store.getState()).items;
    assert.deepEqual([item.late, item.grid, item.iconUpload], [true, undefined, MARK]);
  });

  it("getUploads gives the marks of every item key, also of an item that is not in the order", async () => {
    const area = createMemoryStorageArea({
      [WIDGETS_META_KEY]: metaFor(["a", "b"]),
      [key("a")]: placed({ id: "a", iconUpload: MARK }),
      [key("b")]: placed({ id: "b" }, 1),
      [key("stray")]: placed({ id: "stray", iconUpload: "00000000000000cc" }, 2),
      quietTabOther: { iconUpload: "00000000000000dd" }
    });
    const store = createWidgetsStore(area);
    assert.deepEqual([...(await store.getUploads())].sort(), ["00000000000000cc", MARK]);
    await area.remove([key("a"), key("stray")]);
    await area.set({ [WIDGETS_META_KEY]: metaFor(["b"]) });
    assert.deepEqual(await store.getUploads(), new Set());
  });

  it("getUploads is null while a key of the order has not come, and without a valid meta", async () => {
    const item = { [key("a")]: placed({ id: "a", iconUpload: MARK }) };
    const cases = {
      waiting: { [WIDGETS_META_KEY]: metaFor(["a", "b"]), ...item },
      missing: item,
      invalid: { [WIDGETS_META_KEY]: { version: 3 }, ...item },
      newer: { [WIDGETS_META_KEY]: { ...metaFor(["a"]), version: 4 }, ...item }
    };
    for (const [name, values] of Object.entries(cases)) {
      assert.equal(await createWidgetsStore(createMemoryStorageArea(values)).getUploads(), null, name);
    }
  });

  it("resetUnreadableWidgets calls onReset after the removal from sync, still under the lock", async () => {
    const area = createMemoryStorageArea({ [WIDGETS_META_KEY]: { version: 3 }, [key("a")]: placed({ id: "a" }) });
    const log = [];
    let other;
    const result = await resetUnreadableWidgets(area, {
      onReset: async () => {
        other = withWidgetsMutationLock(async () => log.push("next holder"));
        await new Promise((resolve) => setImmediate(resolve));
        log.push(`onReset, sync keys: ${Object.keys(await area.get(null)).length}`);
      }
    });
    await other;
    assert.deepEqual(result, { reset: true, meta: "invalid" });
    assert.deepEqual(log, ["onReset, sync keys: 0", "next holder"]);
  });

  it("onReset is not called when the removal fails or there is nothing to reset", async () => {
    let calls = 0;
    const onReset = async () => { calls += 1; };
    const area = createMemoryStorageArea({ [WIDGETS_META_KEY]: { version: 3 } });
    await assert.rejects(resetUnreadableWidgets({ ...area, remove: async () => { throw new Error("offline"); } }, { onReset }), { message: "offline" });
    for (const meta of [metaFor([]), { ...metaFor([]), version: 4 }]) {
      await resetUnreadableWidgets(createMemoryStorageArea({ [WIDGETS_META_KEY]: meta }), { onReset });
    }
    await resetUnreadableWidgets(createMemoryStorageArea(), { onReset });
    assert.equal(calls, 0);
  });
});

// docs/grid-backup.md decision 6: the whole replacement goes in one `set`.
describe("widgetsStore: a replacement in one write (setState with `extra`)", () => {
  const key = widgetItemStorageKey;
  const MARK = "0123456789abcdef";
  const CITY = { quietTabWeatherLocation: { version: 1, name: "Berlin", country: "Germany", latitude: 52.5, longitude: 13.4 } };
  const tile = (id, i, extra = {}) => placed({ id, ...extra }, i);

  async function rig(items) {
    const memory = createMemoryStorageArea();
    await createWidgetsStore(memory, { now: () => NOW }).setState(currentState(items));
    const calls = [];
    const fail = {};
    const area = {
      get: (request) => memory.get(request),
      async set(values) {
        calls.push(["set", values]);
        if (fail.set) throw new Error("refused");
        await memory.set(values);
      },
      async remove(keys) {
        calls.push(["remove", keys]);
        if (fail.remove) throw new Error("refused");
        await memory.remove(keys);
      }
    };
    return { memory, calls, fail, store: createWidgetsStore(area, { now: () => NOW }) };
  }

  it("new tiles, order, extra keys and null for every removed key go in one set, then the keys are removed", async () => {
    const { store, memory, calls } = await rig([tile("a", 0), tile("b", 1)]);
    const next = tile("c", 2);
    await store.setState(currentState([next]), ["a", "b"], CITY);
    assert.deepEqual(calls, [
      ["set", { [WIDGETS_META_KEY]: { version: 3, order: ["c"], createdAt: NOW, updatedAt: NOW }, [key("c")]: next, ...CITY, [key("a")]: null, [key("b")]: null }],
      ["remove", [key("a"), key("b")]]
    ]);
    assert.deepEqual(Object.keys(await memory.get(null)).sort(), [key("c"), WIDGETS_META_KEY, "quietTabWeatherLocation"].sort());
  });

  it("the order is that of the items, also over the same ids in another order; an edit keeps the stored one", async () => {
    const [a, b, c] = [tile("a", 0), tile("b", 1), tile("c", 2)];
    const { store, memory } = await rig([a, b, c]);
    const order = async () => (await memory.get(WIDGETS_META_KEY))[WIDGETS_META_KEY].order;
    await store.setState(currentState([c, a, b]), ["a", "b", "c"]);
    assert.deepEqual(await order(), ["a", "b", "c"]);
    const written = await store.setState(currentState([c, a, b]), ["a", "b", "c"], {});
    assert.deepEqual(await order(), ["c", "a", "b"]);
    assert.deepEqual(written.items.map((item) => item.id), ["c", "a", "b"]);
  });

  it("an id of the stored order that it has not seen keeps its key and stands after the items", async () => {
    const [a, b] = [tile("a", 0), tile("b", 1)];
    const { store, memory } = await rig([a, b]);
    await store.setState(currentState([tile("c", 2)]), ["a"], {});
    const meta = (await memory.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
    assert.deepEqual([meta.order, meta.late], [["c", "b"], [1]]);
    assert.deepEqual((await memory.get(key("b")))[key("b")], b);
  });

  it("a refused set changes nothing", async () => {
    const { store, memory, fail } = await rig([tile("a", 0)]);
    const before = await memory.get(null);
    fail.set = true;
    await assert.rejects(store.setState(currentState([tile("c", 2)]), ["a"], CITY), { message: /^Couldn't save this change to Chrome Sync/ });
    assert.deepEqual(await memory.get(null), before);
  });

  it("a refused removal is silent with `extra` and fails an edit without it", async () => {
    const replaced = await rig([tile("a", 0)]);
    replaced.fail.remove = true;
    const written = await replaced.store.setState(currentState([tile("c", 2)]), ["a"], {});
    assert.deepEqual(written.items.map((item) => item.id), ["c"]);
    assert.equal((await replaced.memory.get(key("a")))[key("a")], null);

    const edited = await rig([tile("a", 0)]);
    edited.fail.remove = true;
    await assert.rejects(edited.store.setState(currentState([]), ["a"]), /refused/);
  });

  it("keys left as null are no tiles: getState and getUploads read past them", async () => {
    const { store, fail } = await rig([tile("a", 0, { iconUpload: "fedcba9876543210" })]);
    fail.remove = true;
    await store.setState(currentState([tile("c", 2, { iconUpload: MARK })]), ["a"], {});
    const state = await store.getState();
    assert.deepEqual([state.items.map((item) => item.id), state.waiting], [["c"], undefined]);
    assert.deepEqual([...(await store.getUploads())], [MARK]);
  });

  it("getCity gives the stored city or null", async () => {
    const { store, memory } = await rig([tile("a", 0)]);
    assert.equal(await store.getCity(), null);
    await memory.set(CITY);
    assert.deepEqual(await store.getCity(), CITY.quietTabWeatherLocation);
  });
});

describe("widgetsStore: the room in Chrome Sync (docs/bookmarks-import.md decision 5)", () => {
  it("getRoom: 100 KB less what is used, keys counted too, and less the 3,000 bytes that stay free", async () => {
    const room = (values) => createWidgetsStore(createMemoryStorageArea(values)).getRoom();
    assert.equal(await room({}), 99400);
    assert.equal(await room({ abc: "12345" }), 99400 - 10);
    assert.ok((await room({ filler: "x".repeat(101000) })) < 0);
  });

  it("bytesInSync counts as Chrome does: UTF-8, six bytes for `<` and the two line separators", () => {
    assert.deepEqual(["a", "\u0436", "<", "\u2028\u2029", "\u{1f600}"].map((text) => bytesInSync(text) - 2), [1, 2, 6, 12, 4]);
  });
});
