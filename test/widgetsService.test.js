import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENSURED_IDS,
  WIDGETS_META_KEY,
  createWidgetsStore,
  ensureWidgetsLayout,
  createInitialWidgetsState,
  isWidgetsState,
  widgetItemStorageKey
} from "../src/widgetsStore.js";
import { MAX_FAVORITE_WIDGETS, NEWER_WIDGETS_MESSAGE } from "../src/widgetsShared.js";
import { displayLayout } from "../src/desktopLayout.js";
import { createIconPictureStore } from "../src/iconPictureStore.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";
import {
  LinkGoneError,
  PlacementError,
  createWidgetsService,
  missingLinks,
  normalizeFavoriteUrl,
  normalizeNullableImageUrl
} from "../src/widgetsService.js";

const NOW = "2026-07-07T10:00:00.000Z";
const COLS = { columns: 12 };
const g = (x, y, w = 1, h = 1) => ({ x, y, w, h });
const metric = (id, extra = {}) => ({ id, type: "weather-metric", enabled: true, ...extra });

// Run 15 (centered grid): the stored `grid.x` counts from the center line, origin = floor(columns / 2). These tests keep
// thinking in DISPLAYED cells: `seed` takes the cells a person sees at `columns` columns (default 12) and stores them
// as displayed - origin; `gridsOf` and `shown` read stored grids back as displayed cells. `stored` is the raw frame.
const originOf = (columns) => Math.floor(columns / 2); // independent of the engine
const shift = (grid, dx) => (grid ? { ...grid, x: grid.x + dx } : grid);
const shown = (grid, columns = 12) => shift(grid, originOf(columns));
// v3 seed with a validity guard, so a malformed fixture fails loudly instead of testing nothing.
async function seed(store, items, columns = 12) {
  const state = {
    version: 3,
    items: items.map((item) => (item.grid ? { ...item, grid: shift(item.grid, -originOf(columns)) } : item)),
    createdAt: NOW,
    updatedAt: NOW
  };
  assert.equal(isWidgetsState(state), true, "seed state must be a valid v3 state");
  await store.setState(state);
}
const gridsOf = (state, columns = 12) => Object.fromEntries(state.items.map((item) => [item.id, shown(item.grid, columns)]));
const storedGridsOf = (state) => Object.fromEntries(state.items.map((item) => [item.id, item.grid]));

async function createHarness() {
  let id = 0;
  const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
  const service = createWidgetsService({
    store,
    now: () => NOW,
    createId: () => `fav-${++id}`,
    defaultBackgroundColor: () => "#24292f"
  });

  return { service, store };
}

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

describe("widgetsService", () => {
  describe("normalizeFavoriteUrl", () => {
    it("normalizes URLs without an explicit protocol", () => {
      assert.deepEqual(normalizeFavoriteUrl("example.com/path"), {
        url: "https://example.com/path",
        domain: "example.com"
      });
    });

    it("normalizes localhost URLs while preserving http", () => {
      assert.deepEqual(normalizeFavoriteUrl(" http://localhost:3000/a "), {
        url: "http://localhost:3000/a",
        domain: "localhost"
      });
    });

    it("normalizes host-with-port URLs without an explicit protocol", () => {
      assert.deepEqual(normalizeFavoriteUrl("example.com:8443/path"), {
        url: "https://example.com:8443/path",
        domain: "example.com"
      });
    });

    it("normalizes bare host:port URLs without a dot in the host", () => {
      assert.deepEqual(normalizeFavoriteUrl("router:8080"), {
        url: "https://router:8080/",
        domain: "router"
      });
      assert.deepEqual(normalizeFavoriteUrl("nas:9000/share"), {
        url: "https://nas:9000/share",
        domain: "nas"
      });
    });

    it("rejects empty URLs", () => {
      assert.throws(() => normalizeFavoriteUrl(""), /Enter a URL/);
    });

    it("rejects unsupported URL protocols", () => {
      assert.throws(
        () => normalizeFavoriteUrl("javascript:alert(1)"),
        /Only http and https URLs are supported/
      );
      assert.throws(
        () => normalizeFavoriteUrl("file:///tmp/icon.png"),
        /Only http and https URLs are supported/
      );
    });
  });

  describe("normalizeNullableImageUrl", () => {
    it("normalizes empty image URLs to null", () => {
      assert.equal(normalizeNullableImageUrl(""), null);
      assert.equal(normalizeNullableImageUrl("   "), null);
      assert.equal(normalizeNullableImageUrl(null), null);
    });

    it("normalizes image URLs without an explicit protocol", () => {
      assert.equal(
        normalizeNullableImageUrl("cdn.example.com/icon.png"),
        "https://cdn.example.com/icon.png"
      );
    });

    it("normalizes host-with-port image URLs without an explicit protocol", () => {
      assert.equal(
        normalizeNullableImageUrl("cdn.example.com:8443/icon.png"),
        "https://cdn.example.com:8443/icon.png"
      );
    });

    it("normalizes bare host:port image URLs without a dot in the host", () => {
      assert.equal(
        normalizeNullableImageUrl("router:9000/icon.png"),
        "https://router:9000/icon.png"
      );
    });

    it("preserves explicit https image URLs", () => {
      assert.equal(
        normalizeNullableImageUrl("https://cdn.example.com/icon.png"),
        "https://cdn.example.com/icon.png"
      );
    });

    it("rejects unsupported image URL protocols", () => {
      assert.throws(
        () => normalizeNullableImageUrl("data:image/png;base64,abc"),
        /Only http and https image URLs are supported/
      );
    });
  });

  it("adds a favorite with normalized defaults and persists it", async () => {
    const { service, store } = await createHarness();

    const state = await service.addFavorite({ url: "example.com/path" }, COLS);

    assert.deepEqual(state.items, [
      {
        id: "fav-1",
        type: "favorite",
        url: "https://example.com/path",
        label: "example.com",
        domain: "example.com",
        iconMode: "favicon",
        customIconUrl: null,
        backgroundColor: "#24292f",
        backgroundColorSource: "none",
        grid: g(0, 0), // stored from the center line: displayed (6, 0) at 12 columns
        createdAt: NOW,
        updatedAt: NOW
      }
    ]);
    assert.deepEqual(await store.getState(), state);
  });

  it("derives manual background color source when adding a custom color", async () => {
    const { service } = await createHarness();

    const state = await service.addFavorite({
      url: "example.com",
      backgroundColor: "#112233"
    }, COLS);

    assert.equal(state.items[0].backgroundColor, "#112233");
    assert.equal(state.items[0].backgroundColorSource, "manual");
  });

  it("updates favorite fields", async () => {
    const { service, store } = await createHarness();
    await service.addFavorite({ url: "example.com" }, COLS);

    const state = await service.updateFavorite("fav-1", {
      url: "news.ycombinator.com/item",
      label: "HN item",
      iconMode: "custom",
      customIconUrl: "cdn.example.com/icon.png",
      backgroundColor: "#ABCDEF",
      backgroundColorSource: "manual"
    }, COLS);

    assert.deepEqual(state.items[0], {
      id: "fav-1",
      type: "favorite",
      url: "https://news.ycombinator.com/item",
      label: "HN item",
      domain: "news.ycombinator.com",
      iconMode: "custom",
      customIconUrl: "https://cdn.example.com/icon.png",
      backgroundColor: "#abcdef",
      backgroundColorSource: "manual",
      manualColor: "#abcdef", // decision 7 of docs/visual-language-foundation.md: a save that leaves manual remembers the colour
      grid: g(0, 0),
      createdAt: NOW,
      updatedAt: NOW
    });
    assert.deepEqual(await store.getState(), state);
  });

  it("derives manual background color source when updating only color", async () => {
    const { service } = await createHarness();
    await service.addFavorite({ url: "example.com" }, COLS);

    const state = await service.updateFavorite("fav-1", {
      backgroundColor: "#445566"
    }, COLS);

    assert.equal(state.items[0].backgroundColor, "#445566");
    assert.equal(state.items[0].backgroundColorSource, "manual");
  });

  it("preserves a manual background color when color fields are omitted", async () => {
    const { service } = await createHarness();
    await service.addFavorite({
      url: "example.com",
      backgroundColor: "#ffcc00",
      backgroundColorSource: "manual"
    }, COLS);

    const state = await service.updateFavorite("fav-1", { label: "Example" }, COLS);

    assert.equal(state.items[0].backgroundColor, "#ffcc00");
    assert.equal(state.items[0].backgroundColorSource, "manual");
  });

  it("defaults the size to 1x1 when adding, and allows choosing a 2x1 span", async () => {
    const { service } = await createHarness();

    const defaulted = await service.addFavorite({ url: "example.com" }, COLS);
    assert.deepEqual(shown(defaulted.items[0].grid), g(6, 0));

    const wide = await service.addFavorite({
      url: "wide.example.com",
      w: 2
    }, COLS);
    // changed in run 15: the nearest free pair to the center (block center 5 of 6), not the first free cell from the left
    assert.deepEqual(shown(wide.items[1].grid), g(4, 0, 2, 1));
    assert.deepEqual(wide.items[1].grid, g(-2, 0, 2, 1));
  });

  it("updates the size", async () => {
    const { service } = await createHarness();
    await service.addFavorite({ url: "example.com" }, COLS);

    const state = await service.updateFavorite("fav-1", { w: 2 }, COLS);
    assert.deepEqual(state.items[0].grid, g(0, 0, 2, 1));
    assert.equal("tileSize" in state.items[0], false);
  });

  // Run 51 (docs/unreadable-grid-reset.md decision 3): a stored tileSize is ignored data; a write neither strips nor validates it.
  it("leaves an extra tileSize alone on any edit of a link, size or not", async () => {
    const { service, store } = await createHarness();
    await seed(store, [favorite({ tileSize: "wide", grid: g(0, 0, 2, 1) }), favorite({ id: "fav-2", tileSize: "huge", grid: g(2, 0) })]);
    assert.equal((await store.getState()).items[0].tileSize, "wide", "the seed keeps the field");

    const labelOnly = await service.updateFavorite("fav-1", { label: "Renamed" }, COLS);
    assert.equal(labelOnly.items[0].tileSize, "wide");
    assert.deepEqual(shown(labelOnly.items[0].grid), g(0, 0, 2, 1));
    const resized = await service.updateFavorite("fav-2", { w: 2, h: 2 }, COLS);
    assert.equal(resized.items[1].tileSize, "huge");
    assert.equal(resized.items[1].label, "Example");
    const stored = await store.getState();
    assert.deepEqual(stored.items.map((item) => item.tileSize), ["wide", "huge"]);
  });

  it("leaves an extra tileSize alone on a weather metric: hide, restore and resize", async () => {
    const { service, store } = await createHarness();
    await seed(store, [metric("weather:uv", { tileSize: "wide", grid: g(0, 0) }), metric("weather:temperature", { tileSize: "huge", grid: g(2, 0) })]);
    const hidden = await service.updateWeatherMetric("weather:uv", { enabled: false }, COLS);
    assert.equal(hidden.items[0].tileSize, "wide");
    const restored = await service.updateWeatherMetric("weather:uv", { enabled: true }, COLS);
    assert.equal(restored.items[0].tileSize, "wide");
    const resized = await service.updateWeatherMetric("weather:temperature", { w: 2 }, COLS);
    assert.equal(resized.items[1].tileSize, "huge");
    assert.deepEqual((await store.getState()).items.map((item) => item.tileSize), ["wide", "huge"]);
  });

  it("rejects an unsupported span", async () => {
    const { service } = await createHarness();

    await assert.rejects(
      () => service.addFavorite({ url: "example.com", w: 3 }, COLS),
      /Choose a supported tile width/
    );
    await assert.rejects(
      () => service.addFavorite({ url: "example.com", h: "tall" }, COLS),
      /Choose a supported tile height/
    );
  });

  it("rejects an unsupported span on update", async () => {
    const { service } = await createHarness();
    await service.addFavorite({ url: "example.com" }, COLS);

    await assert.rejects(
      () => service.updateFavorite("fav-1", { w: 3 }, COLS),
      /Choose a supported tile width/
    );
  });

  it("deletes favorites", async () => {
    const { service, store } = await createHarness();
    await service.addFavorite({ url: "one.example.com" }, COLS);
    await service.addFavorite({ url: "two.example.com" }, COLS);

    const state = await service.deleteFavorite("fav-1", COLS);

    assert.deepEqual(
      state.items.map((item) => item.id),
      ["fav-2"]
    );
    assert.deepEqual(gridsOf(state), { "fav-2": g(5, 0) }); // fav-1 took the middle (6,0), fav-2 the cell left of it
    assert.deepEqual(await store.getState(), state);
  });

  it("an unknown id raises LinkGoneError (a link deleted in another tab) for update, delete and move, and writes nothing", async () => {
    const { service, store } = await createHarness();
    const before = JSON.stringify(await store.getState());
    const gone = (id) => (error) => {
      assert.ok(error instanceof LinkGoneError);
      assert.equal(error.name, "LinkGoneError");
      assert.equal(error.code, "link-gone");
      assert.equal(error.id, id);
      assert.equal(error.message, "This link was deleted in another tab.");
      return true;
    };
    await assert.rejects(() => service.updateFavorite("missing", { label: "Missing" }, COLS), gone("missing"));
    await assert.rejects(() => service.deleteFavorite("missing", COLS), gone("missing"));
    await assert.rejects(() => service.moveWidget("missing", { x: 0, y: 0 }, { ...COLS, rowOffset: 0 }), gone("missing"));
    assert.equal(JSON.stringify(await store.getState()), before);
  });

  it("rejects invalid favorite background colors", async () => {
    const { service } = await createHarness();

    await assert.rejects(
      () => service.addFavorite({ url: "example.com", backgroundColor: "red" }, COLS),
      /Use a hex color/
    );
  });

  it("rejects adding a favorite once the limit is reached", async () => {
    const { service, store } = await createHarness();
    const items = Array.from({ length: MAX_FAVORITE_WIDGETS }, (_, index) =>
      favorite({
        id: `fav-seed-${index}`,
        url: `https://example-${index}.com/`,
        domain: `example-${index}.com`,
        grid: g(index % 12, Math.floor(index / 12))
      })
    );
    await seed(store, items);

    await assert.rejects(
      () => service.addFavorite({ url: "https://new.example.com" }, COLS),
      new RegExp(`up to ${MAX_FAVORITE_WIDGETS} links`)
    );
    assert.equal((await store.getState()).items.length, MAX_FAVORITE_WIDGETS);
  });

  it("serializes simultaneous mutations from services sharing one store", async () => {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    await seed(store, [
      favorite({ id: "fav-a", url: "https://a.example.com/", domain: "a.example.com", grid: g(0, 0) }),
      favorite({ id: "fav-b", url: "https://b.example.com/", domain: "b.example.com", grid: g(1, 0) }),
      favorite({ id: "fav-c", url: "https://c.example.com/", domain: "c.example.com", grid: g(2, 0) })
    ]);

    const serviceA = createWidgetsService({
      store,
      now: () => NOW,
      defaultBackgroundColor: () => "#24292f"
    });
    const serviceB = createWidgetsService({
      store,
      now: () => NOW,
      defaultBackgroundColor: () => "#24292f"
    });

    // The move targets the cell the delete frees: it only succeeds if the two run one after the other.
    await Promise.all([
      serviceA.deleteFavorite("fav-a", COLS),
      serviceB.moveWidget("fav-c", { x: 0, y: 0 }, { ...COLS, rowOffset: 0 })
    ]);

    const stored = await store.getState();
    assert.deepEqual(gridsOf(stored), { "fav-b": g(1, 0), "fav-c": g(0, 0) });
  });

  it("keeps the favorites lock available after a rejected mutation", async () => {
    const { service } = await createHarness();
    await service.addFavorite({ url: "example.com" }, COLS);

    await assert.rejects(
      () => service.moveWidget("missing", { x: 0, y: 0 }, { ...COLS, rowOffset: 0 }),
      LinkGoneError // an unknown id is a link gone elsewhere (docs/stale-link-and-host-contrast.md); the lock must still be free
    );

    const state = await service.moveWidget("fav-1", { x: 3, y: 0 }, { ...COLS, rowOffset: 0 });
    assert.deepEqual(gridsOf(state), { "fav-1": g(3, 0) });
  });

  it("tags added favorites with type: 'favorite'", async () => {
    const { service } = await createHarness();
    const state = await service.addFavorite({ url: "example.com" }, COLS);
    assert.equal(state.items[0].type, "favorite");
  });

  it("rejects a move onto an occupied cell with a PlacementError", async () => {
    const { service, store } = await createHarness();
    await seed(store, [favorite({ id: "a", grid: g(0, 0) }), favorite({ id: "b", grid: g(1, 0) })]);
    await assert.rejects(() => service.moveWidget("a", { x: 1, y: 0 }, { ...COLS, rowOffset: 0 }), PlacementError);
  });
});

describe("widgetsService: whole-window drag (AS-DL-11)", () => {
  // Layout A (0,0), B (0,1); every call starts from a fresh store.
  async function twoTiles() {
    const h = await createHarness();
    await seed(h.store, [favorite({ id: "A", grid: g(0, 0) }), favorite({ id: "B", grid: g(0, 1) })], 15);
    return h;
  }

  it("moveWidget with viewportRows 9 accepts a row of the first screen and stores it", async () => {
    const { service, store } = await twoTiles();
    const state = await service.moveWidget("A", { x: 4, y: 7 }, { columns: 15, rowOffset: 0, viewportRows: 9 });
    assert.deepEqual(gridsOf(state, 15), { A: g(4, 7), B: g(0, 1) });
    assert.deepEqual(gridsOf(await store.getState(), 15), { A: g(4, 7), B: g(0, 1) });
  });

  it("without viewportRows the old rule holds (lowest row 1: row 2 at most)", async () => {
    const { service, store } = await twoTiles();
    await assert.rejects(() => service.moveWidget("A", { x: 4, y: 7 }, { columns: 15, rowOffset: 0 }), PlacementError);
    assert.deepEqual(gridsOf(await store.getState(), 15), { A: g(0, 0), B: g(0, 1) });
    const state = await service.moveWidget("A", { x: 4, y: 2 }, { columns: 15, rowOffset: 0 });
    assert.deepEqual(gridsOf(state, 15), { A: g(4, 2), B: g(0, 1) });
  });

  it("a viewportRows that is not an integer in 0..4096 is treated as 0: it only narrows the area", async () => {
    for (const bad of [Number.NaN, 1.5, -1, "9", null, Number.POSITIVE_INFINITY, 4097, 1e9]) {
      const { service, store } = await twoTiles();
      await assert.rejects(
        () => service.moveWidget("A", { x: 4, y: 7 }, { columns: 15, rowOffset: 0, viewportRows: bad }),
        PlacementError,
        String(bad)
      );
      assert.deepEqual(gridsOf(await store.getState(), 15), { A: g(0, 0), B: g(0, 1) }, String(bad));
    }
  });

  it("the upper bound 4096 itself is a valid viewportRows", async () => {
    const { service } = await twoTiles();
    const state = await service.moveWidget("A", { x: 4, y: 7 }, { columns: 15, rowOffset: 0, viewportRows: 4096 });
    assert.deepEqual(shown(state.items.find((item) => item.id === "A").grid, 15), g(4, 7));
  });

  it("the last column is a target; one past it is not", async () => {
    const { service } = await twoTiles();
    const state = await service.moveWidget("A", { x: 14, y: 0 }, { columns: 15, rowOffset: 0 });
    assert.deepEqual(shown(state.items.find((item) => item.id === "A").grid, 15), g(14, 0));
    const fresh = await twoTiles();
    await assert.rejects(() => fresh.service.moveWidget("A", { x: 15, y: 0 }, { columns: 15, rowOffset: 0 }), PlacementError);
  });

  it("a 2-wide block ends at the last column: x 21 of 23 fits, x 22 does not", async () => {
    const h = await createHarness();
    await seed(h.store, [favorite({ id: "A", grid: g(0, 0, 2, 1) })], 23);
    const state = await h.service.moveWidget("A", { x: 21, y: 0 }, { columns: 23, rowOffset: 0 });
    assert.deepEqual(shown(state.items[0].grid, 23), g(21, 0, 2, 1));
    const fresh = await createHarness();
    await seed(fresh.store, [favorite({ id: "A", grid: g(0, 0, 2, 1) })], 23);
    await assert.rejects(() => fresh.service.moveWidget("A", { x: 22, y: 0 }, { columns: 23, rowOffset: 0 }), PlacementError);
  });

  it("a column count above 12 is accepted for every mutation", async () => {
    for (const columns of [13, 15, 62]) {
      const { service } = await twoTiles();
      const added = await service.addFavorite({ url: "example.com" }, { columns });
      assert.equal(added.items.length, 3, `add at ${columns}`);
      const moved = await service.moveWidget("A", { x: columns - 1, y: 0 }, { columns, rowOffset: 0 });
      assert.deepEqual(shown(moved.items.find((item) => item.id === "A").grid, columns), g(columns - 1, 0), `move at ${columns}`);
      const resized = await service.updateFavorite("A", { w: 2 }, { columns });
      assert.equal(resized.items.find((item) => item.id === "A").grid.w, 2, `resize at ${columns}`);
    }
  });

  it("an invalid column count still throws the same error", async () => {
    for (const columns of [1, 1.5, Number.NaN, "15", undefined, null, 0, -4]) {
      const { service } = await twoTiles();
      const message = /The current column count is required/;
      await assert.rejects(() => service.moveWidget("A", { x: 1, y: 0 }, { columns, rowOffset: 0 }), message, String(columns));
      await assert.rejects(() => service.addFavorite({ url: "example.com" }, { columns }), message, String(columns));
      await assert.rejects(() => service.deleteFavorite("A", { columns }), message, String(columns));
    }
  });

  it("own row (N1): a tile that sits below the allowed area may stay in its row without viewportRows", async () => {
    const { service, store } = await createHarness();
    await seed(store, [favorite({ id: "A", grid: g(0, 5) }), favorite({ id: "B", grid: g(1, 0) }), favorite({ id: "C", grid: g(2, 0) })], 15);
    const state = await service.moveWidget("A", { x: 3, y: 5 }, { columns: 15, rowOffset: 0 });
    assert.deepEqual(shown(state.items.find((item) => item.id === "A").grid, 15), g(3, 5));
    await assert.rejects(() => service.moveWidget("A", { x: 3, y: 6 }, { columns: 15, rowOffset: 0 }), PlacementError);
    // and with viewportRows (the first screen is shorter than the own row)
    const up = await service.moveWidget("A", { x: 4, y: 8 }, { columns: 15, rowOffset: 0, viewportRows: 9 });
    assert.deepEqual(shown(up.items.find((item) => item.id === "A").grid, 15), g(4, 8));
  });

  it("every drop the page's rule accepts, the service accepts (same helper, same numbers)", async () => {
    // lowest row 12, 9 viewport rows: row 13 is the last target, 14 is not.
    const h = await createHarness();
    await seed(h.store, [favorite({ id: "A", grid: g(0, 0) }), favorite({ id: "L", grid: g(10, 12) })], 15);
    const state = await h.service.moveWidget("A", { x: 3, y: 13 }, { columns: 15, rowOffset: 0, viewportRows: 9 });
    assert.deepEqual(shown(state.items.find((item) => item.id === "A").grid, 15), g(3, 13));
    const fresh = await createHarness();
    await seed(fresh.store, [favorite({ id: "A", grid: g(0, 0) }), favorite({ id: "L", grid: g(10, 12) })], 15);
    await assert.rejects(() => fresh.service.moveWidget("A", { x: 3, y: 14 }, { columns: 15, rowOffset: 0, viewportRows: 9 }), PlacementError);
  });
});

describe("stored backgroundColorSource enum survives the label rename", () => {
  it("accepts items whose backgroundColorSource is auto or manual", () => {
    const base = createInitialWidgetsState("2026-07-11T00:00:00.000Z");
    for (const source of ["auto", "manual"]) {
      const state = {
        ...base,
        items: [
          {
            id: "fav-1",
            type: "favorite",
            url: "https://example.com/",
            label: "Example",
            domain: "example.com",
            iconMode: "favicon",
            customIconUrl: null,
            backgroundColor: "#24292f",
            backgroundColorSource: source,
            grid: g(0, 0),
            createdAt: base.createdAt,
            updatedAt: base.updatedAt
          }
        ]
      };
      assert.equal(isWidgetsState(state), true, `source=${source}`);
    }
  });

  it("rejects a renamed/localized backgroundColorSource value", () => {
    const base = createInitialWidgetsState("2026-07-11T00:00:00.000Z");
    const valid = {
      ...base,
      items: [
        {
          id: "fav-1",
          type: "favorite",
          url: "https://example.com/",
          label: "Example",
          domain: "example.com",
          iconMode: "favicon",
          customIconUrl: null,
          backgroundColor: "#24292f",
          backgroundColorSource: "auto",
          grid: g(0, 0),
          createdAt: base.createdAt,
          updatedAt: base.updatedAt
        }
      ]
    };
    assert.equal(isWidgetsState(valid), true, "the fixture is otherwise valid");
    const state = { ...valid, items: [{ ...valid.items[0], backgroundColorSource: "auto-detect" }] };
    assert.equal(isWidgetsState(state), false);
  });
});

// Two favorites and the four weather tiles on a 12-column grid.
async function serviceWithMetrics() {
  const area = createMemoryStorageArea();
  const store = createWidgetsStore(area);
  let n = 0;
  const service = createWidgetsService({ store, createId: () => `new${n++}` });
  await seed(store, [
    favorite({ id: "f0", url: "https://f0.example.com/", domain: "f0.example.com", grid: g(0, 0) }),
    favorite({ id: "f1", url: "https://f1.example.com/", domain: "f1.example.com", grid: g(1, 0) }),
    metric("weather:temperature", { grid: g(2, 0) }),
    metric("weather:precipitation", { grid: g(3, 0, 2, 1) }),
    metric("weather:airQuality", { grid: g(5, 0, 2, 1) }),
    metric("weather:uv", { grid: g(7, 0) })
  ]);
  return { area, store, service };
}

describe("widgetsService with weather metrics", () => {
  it("places a new favorite in the first free cell, leaving the weather tiles where they are", async () => {
    const { service } = await serviceWithMetrics();
    const state = await service.addFavorite({ url: "https://new.example.com" }, COLS);
    const grids = gridsOf(state);
    assert.deepEqual(grids.new0, g(8, 0));
    assert.deepEqual(grids["weather:temperature"], g(2, 0));
    assert.deepEqual(grids["weather:uv"], g(7, 0)); // displayed cells at 12 columns; the new link is the free cell nearest the center (8, then 9..)
  });

  it("updates a metric's size and enabled, rejects bad input and unknown ids", async () => {
    const { service } = await serviceWithMetrics();
    const state = await service.updateWeatherMetric("weather:temperature", { w: 2, enabled: false }, COLS);
    const t = state.items.find((i) => i.id === "weather:temperature");
    assert.deepEqual([t.grid.w, t.enabled], [2, false]);
    // docs/stale-tab-recovery-followups.md decision 2: an id nobody has is "gone" (a stale tab after the storage was cleared)
    await assert.rejects(service.updateWeatherMetric("weather:nope", { enabled: true }, COLS), (error) => error instanceof LinkGoneError && error.code === "link-gone" && error.id === "weather:nope");
    await assert.rejects(service.updateWeatherMetric("weather:uv", { w: 3 }, COLS), /tile width/);
    await assert.rejects(service.updateWeatherMetric("weather:uv", { enabled: "yes" }, COLS), /whether the weather tile is shown/);
    await assert.rejects(service.updateWeatherMetric("f0", { enabled: true }, COLS), /Weather tile not found/);
  });

  it("restoring a hidden metric keeps its 1×2 footprint (docs/tile-size-1x2.md, spec gate carry-over L0-06)", async () => {
    const { service } = await serviceWithMetrics();
    await service.updateWeatherMetric("weather:temperature", { w: 1, h: 2 }, COLS);
    await service.updateWeatherMetric("weather:temperature", { enabled: false }, COLS);
    const state = await service.updateWeatherMetric("weather:temperature", { enabled: true }, COLS);
    const t = state.items.find((i) => i.id === "weather:temperature");
    assert.deepEqual([t.enabled, t.grid.w, t.grid.h], [true, 1, 2]);
  });

  it("does not let favorite operations touch a metric", async () => {
    const { service } = await serviceWithMetrics();
    await assert.rejects(service.deleteFavorite("weather:uv", COLS), /Link not found/);
    await assert.rejects(service.updateFavorite("weather:uv", { label: "x" }, COLS), /Link not found/);
  });

  it("a metric id is not a gone link: Link not found for update/delete; a hidden metric cannot be moved (Tile not found)", async () => {
    const { service } = await serviceWithMetrics();
    await assert.rejects(service.deleteFavorite("weather:uv", COLS), (error) => !(error instanceof LinkGoneError) && /Link not found/.test(error.message));
    await assert.rejects(service.updateFavorite("weather:uv", { label: "x" }, COLS), (error) => !(error instanceof LinkGoneError) && /Link not found/.test(error.message));
    await service.updateWeatherMetric("weather:uv", { enabled: false }, COLS);
    await assert.rejects(service.moveWidget("weather:uv", { x: 0, y: 5 }, { ...COLS, rowOffset: 0 }), (error) => !(error instanceof LinkGoneError) && /Tile not found/.test(error.message));
    await assert.rejects(service.moveWidget("f0", { x: 99, y: 99 }, { ...COLS, rowOffset: 0 }), (error) => !(error instanceof LinkGoneError)); // an existing id keeps the old paths (here a placement refusal)
  });

  it("every mutation reports the newer-version message (not 'not found') when the meta became newer", async () => {
    const { area, service } = await serviceWithMetrics();
    const before = await area.get(null);
    const newer = { ...before.quietTabWidgetsMeta, version: 4 };
    await area.set({ quietTabWidgetsMeta: newer });
    const snapshot = await area.get(null);
    const message = { message: NEWER_WIDGETS_MESSAGE };
    await assert.rejects(service.updateWeatherMetric("weather:uv", { enabled: false }, COLS), message);
    await assert.rejects(service.moveWidget("weather:uv", { x: 0, y: 1 }, { ...COLS, rowOffset: 0 }), message);
    await assert.rejects(service.deleteFavorite("f0", COLS), message);
    await assert.rejects(service.updateFavorite("f0", { label: "x" }, COLS), message);
    await assert.rejects(service.addFavorite({ url: "https://n.example.com" }, COLS), message);
    assert.deepEqual(await area.get(null), snapshot);
  });
});

describe("addFavorites island (docs/post-onboarding-grid.md)", () => {
  const starter = (n) => ({ url: `https://site${n}.example/`, label: `Site ${n}`, w: 2, h: 1 });
  const FRESH = () => [
    metric("weather:temperature", { grid: g(2, 4) }),
    metric("weather:precipitation", { grid: g(3, 4, 2, 1) }),
    metric("weather:airQuality", { grid: g(5, 4, 2, 1) }),
    metric("weather:uv", { grid: g(7, 4) }),
    { id: "chrome:edit", type: "chrome", role: "edit", grid: g(8, 4) },
    { id: "chrome:add", type: "chrome", role: "add", grid: g(9, 4) },
    { id: "chrome:settings", type: "chrome", role: "settings", grid: g(10, 4) }
  ];

  async function harness(items) {
    const area = createMemoryStorageArea();
    const sets = [];
    const set = area.set.bind(area);
    area.set = async (values) => {
      sets.push(Object.keys(values));
      return set(values);
    };
    const store = createWidgetsStore(area, { now: () => NOW });
    let id = 0;
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `fav-${++id}`, defaultBackgroundColor: () => "#24292f" });
    await seed(store, items);
    sets.length = 0;
    return { service, store, sets };
  }

  it("fresh desk, k = 3: one set(), the table grids (rows 9: dx -2, dy -2), 3 ids", async () => {
    const { service, store, sets } = await harness(FRESH());
    const ids = await service.addFavorites([starter(1), starter(2), starter(3)], { columns: 12, island: { rows: 9 } });
    assert.deepEqual(ids, ["fav-1", "fav-2", "fav-3"]);
    assert.equal(sets.length, 1, "exactly one chrome.storage.sync.set");
    assert.deepEqual(storedGridsOf(await store.getState()), {
      "weather:temperature": { x: -2, y: -2, w: 1, h: 2 },
      "weather:precipitation": { x: -1, y: -2, w: 2, h: 1 },
      "weather:airQuality": { x: -1, y: -1, w: 2, h: 1 },
      "weather:uv": { x: -1, y: 0, w: 1, h: 1 },
      "chrome:edit": { x: -1, y: 1, w: 1, h: 1 },
      "chrome:add": { x: 0, y: 1, w: 1, h: 1 },
      "chrome:settings": { x: 1, y: 1, w: 1, h: 1 },
      "fav-1": { x: 1, y: -2, w: 1, h: 2 },
      "fav-2": { x: -2, y: 0, w: 1, h: 2 },
      "fav-3": { x: 0, y: 0, w: 2, h: 1 }
    });
  });

  it("fresh desk, k = 0: the system-only island is written (temperature 1×1), one set(), no ids", async () => {
    const { service, store, sets } = await harness(FRESH());
    assert.deepEqual(await service.addFavorites([], { columns: 12, island: { rows: 9 } }), []);
    assert.equal(sets.length, 1);
    const grids = storedGridsOf(await store.getState());
    assert.deepEqual(grids["weather:temperature"], { x: -1, y: -1, w: 1, h: 1 });
    assert.deepEqual(grids["chrome:add"], { x: 0, y: 1, w: 1, h: 1 });
  });

  it("fresh desk keeps the added links as favorites with their data (island only moves grids)", async () => {
    const { service, store } = await harness(FRESH());
    await service.addFavorites([starter(1)], { columns: 12, island: { rows: 9 } });
    const item = (await store.getState()).items.find((x) => x.id === "fav-1");
    assert.equal(item.type, "favorite");
    assert.equal(item.url, "https://site1.example/");
    assert.equal(item.label, "Site 1");
  });

  it("not fresh (an existing favorite): 2×1 placeNew links, no system tile moves, no island", async () => {
    const { service, store } = await harness([...FRESH(), favorite({ id: "old", url: "https://old.example/", grid: g(2, 9) })]);
    const before = storedGridsOf(await store.getState());
    const ids = await service.addFavorites([starter(1), starter(2)], { columns: 12, island: { rows: 9 } });
    const after = storedGridsOf(await store.getState());
    for (const key of Object.keys(before)) assert.deepEqual(after[key], before[key], key);
    for (const id of ids) assert.deepEqual([after[id].w, after[id].h], [2, 1], id);
  });

  it("not fresh and no link added: nothing is written and the state is returned (no-op rule)", async () => {
    const { service, store, sets } = await harness([...FRESH(), favorite({ id: "old", url: "https://old.example/", grid: g(2, 9) })]);
    const before = JSON.stringify(await store.getState());
    assert.deepEqual(await service.addFavorites([], { columns: 12, island: { rows: 9 } }), []);
    assert.equal(sets.length, 0, "no set()");
    assert.equal(JSON.stringify(await store.getState()), before);
  });

  it("a dedupe-only call on a not-fresh desk writes nothing (AS-POG-19 shape)", async () => {
    const { service, sets } = await harness([...FRESH(), favorite({ id: "old", url: "https://site1.example/", grid: g(2, 9) })]);
    assert.deepEqual(await service.addFavorites([starter(1)], { columns: 12, island: { rows: 9 } }), []);
    assert.equal(sets.length, 0);
  });

  it("a hidden metric or a resized temperature is not fresh (AS-POG-05)", async () => {
    const hiddenUv = FRESH().map((item) => (item.id === "weather:uv" ? { ...item, enabled: false } : item));
    // temperature 2×1 pushes the rest one cell right so the seed has no overlap
    const wideTemperature = FRESH().map((item) =>
      item.id === "weather:temperature" ? { ...item, grid: g(2, 4, 2, 1) } : { ...item, grid: { ...item.grid, x: item.grid.x + 1 } });
    for (const items of [hiddenUv, wideTemperature]) {
      const { service, store } = await harness(items);
      const before = storedGridsOf(await store.getState());
      const ids = await service.addFavorites([starter(1), starter(2), starter(3)], { columns: 12, island: { rows: 9 } });
      const after = storedGridsOf(await store.getState());
      for (const key of Object.keys(before)) assert.deepEqual(after[key], before[key], key);
      for (const id of ids) assert.deepEqual([after[id].w, after[id].h], [2, 1]);
    }
  });

  it("too narrow: k = 6 at 4 columns falls back (links 2×1, system grids = the usual rebase), k = 3 still applies", async () => {
    const six = Array.from({ length: 6 }, (_, i) => starter(i + 1));
    {
      const { service, store } = await harness(FRESH());
      const state = await store.getState();
      const ids = await service.addFavorites(six, { columns: 4, island: { rows: 9 } });
      const after = await store.getState();
      assert.equal(ids.length, 6);
      for (const id of ids) {
        const grid = after.items.find((x) => x.id === id).grid;
        assert.deepEqual([grid.w, grid.h], [2, 1]);
      }
      assert.equal(after.items.find((x) => x.id === "weather:temperature").grid.h, 1, "no island: temperature stays 1×1");
      assert.equal(state.items.length + 6, after.items.length);
    }
    {
      const { service, store } = await harness(FRESH());
      await service.addFavorites(six.slice(0, 3), { columns: 4, island: { rows: 9 } });
      assert.equal((await store.getState()).items.find((x) => x.id === "weather:temperature").grid.h, 2, "k = 3 (W = 4) fits 4 columns");
    }
  });

  it("links the island does not fit are placed from the top row of the grid (docs/vertical-center.md)", async () => {
    // hand-arranged but still fresh: temperature far above the other system tiles
    const loose = [...FRESH().map((item) => (item.id === "weather:temperature" ? { ...item, grid: g(2, -6) } : { ...item, grid: { ...item.grid, y: 0 } }))];
    const rowsOfLinks = async (columns, n) => {
      const { service, store } = await harness(loose);
      const ids = await service.addFavorites(Array.from({ length: n }, (_, i) => starter(i + 1)), { columns, island: { rows: 9 } });
      const grids = storedGridsOf(await store.getState());
      assert.equal(grids["weather:temperature"].h, 1, "no island");
      return ids.map((id) => grids[id].y);
    };
    assert.deepEqual(await rowsOfLinks(4, 6), [-6, -5, -4, -3, -2, -1]);
    assert.deepEqual(await rowsOfLinks(4, 7), [-6, -5, -4, -3, -2, -1, 2]); // rows 0 and 1 hold the other system tiles
    assert.deepEqual(await rowsOfLinks(2, 1), [-5]);
  });

  it("island: null behaves as no island option", async () => {
    const { service, store } = await harness(FRESH());
    const ids = await service.addFavorites([starter(1)], { columns: 12, island: null });
    assert.equal(ids.length, 1);
    assert.equal((await store.getState()).items.find((x) => x.id === "weather:temperature").grid.h, 1);
  });

  it("k counts the links really added: a repeated URL on a fresh desk gives k = 1", async () => {
    const { service, store } = await harness(FRESH());
    const ids = await service.addFavorites([starter(1), starter(1)], { columns: 12, island: { rows: 9 } });
    assert.equal(ids.length, 1);
    const state = await store.getState();
    assert.equal(state.items.length, 8);
    assert.deepEqual(storedGridsOf(state)["weather:temperature"], { x: -2, y: -1, w: 1, h: 2 }, "k = 1 island: W = 4");
  });

  it("more than 8 links: no island (AS-POG-17)", async () => {
    const { service, store } = await harness(FRESH());
    const ids = await service.addFavorites(Array.from({ length: 9 }, (_, i) => starter(i + 1)), { columns: 12, island: { rows: 9 } });
    assert.equal(ids.length, 9);
    assert.equal((await store.getState()).items.find((x) => x.id === "weather:temperature").grid.h, 1);
  });

  it("invalid rows: dy = 0 (AS-POG-17)", async () => {
    for (const rows of [0, 1.5, "9", undefined]) {
      const { service, store } = await harness(FRESH());
      await service.addFavorites([starter(1), starter(2), starter(3)], { columns: 12, island: { rows } });
      assert.equal((await store.getState()).items.find((x) => x.id === "weather:temperature").grid.y, 0, String(rows));
    }
  });

  it("without `island` addFavorites behaves as before (links by placeNew, system tiles untouched)", async () => {
    const { service, store } = await harness(FRESH());
    const before = storedGridsOf(await store.getState());
    const ids = await service.addFavorites([starter(1), starter(2)], COLS);
    const after = storedGridsOf(await store.getState());
    for (const key of Object.keys(before)) assert.deepEqual(after[key], before[key], key);
    for (const id of ids) assert.deepEqual([after[id].w, after[id].h], [2, 1]);
  });

  it("the cap error still wins and nothing is written", async () => {
    const { service, sets } = await harness(FRESH());
    await assert.rejects(service.addFavorites(Array.from({ length: MAX_FAVORITE_WIDGETS + 1 }, (_, i) => starter(i + 1)), { columns: 12, island: { rows: 9 } }), /up to 200 links/);
    assert.equal(sets.length, 0);
  });

  it("assertWritable runs before the no-op path (a locked store refuses a zero-link call)", async () => {
    const area = createMemoryStorageArea({ quietTabWidgetsMeta: { version: 99 } });
    const store = createWidgetsStore(area, { now: () => NOW });
    const service = createWidgetsService({ store, now: () => NOW, createId: () => "x" });
    await assert.rejects(service.addFavorites([], { columns: 12, island: { rows: 9 } }));
  });
});

// docs/vertical-center.md: stored rows are signed; the page passes its row offset with a drop, everything else stays in stored rows.
describe("widgetsService vertical center (stored rows, drop offset)", () => {
  const STORED = (id, x, y, w = 1, h = 1) => (id.startsWith("weather:")
    ? metric(id, { grid: g(x, y, w, h) })
    : { id, type: "chrome", role: id.split(":")[1], grid: g(x, y, w, h) });
  // the block of a 1280px window (14 columns, displayed columns 3..10) at stored row `y`
  const block = (y) => [
    STORED("weather:temperature", -4, y), STORED("weather:precipitation", -3, y, 2, 1), STORED("weather:airQuality", -1, y, 2, 1),
    STORED("weather:uv", 1, y), STORED("chrome:edit", 2, y), STORED("chrome:add", 3, y)
  ];
  const linkAt = (id, x, y, w = 1, h = 1) => favorite({ id, url: `https://${id}.example/`, domain: `${id}.example`, grid: g(x, y, w, h) });
  const C14 = { columns: 14 };

  async function setup(items) {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    let id = 0;
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `n${++id}`, defaultBackgroundColor: () => "#24292f" });
    await store.setState({ version: 3, items, createdAt: NOW, updatedAt: NOW });
    const sets = [];
    const set = area.set.bind(area);
    area.set = async (values) => {
      sets.push(Object.keys(values));
      return set(values);
    };
    const raw = async () => {
      const all = await area.get(null);
      return Object.fromEntries(Object.entries(all).filter(([key]) => key.startsWith("quietTabWidget:")).map(([key, value]) => [key.slice(15), JSON.stringify(value)]));
    };
    const grids = async () => storedGridsOf(await store.getState());
    return { service, store, area, sets, raw, grids };
  }
  const othersUnchanged = (before, after, changed) => {
    for (const id of Object.keys(before).filter((key) => !changed.includes(key))) assert.equal(after[id], before[id], id);
  };

  it("a drop in a shifted grid takes the shown row and stores it minus the offset; one write, the rest byte for byte (AS-VCT-07)", async () => {
    const h = await setup([...block(0), linkAt("A", -7, -8)]);
    const before = await h.raw();
    await h.service.moveWidget("A", { x: 0, y: 5 }, { ...C14, viewportRows: 9, rowOffset: 8 });
    assert.deepEqual((await h.grids()).A, g(-7, -3));
    assert.equal(h.sets.length, 1, "one write");
    othersUnchanged(before, await h.raw(), ["A"]);
  });

  it("a negative offset is applied the same way", async () => {
    const h = await setup([...block(3), linkAt("A", -7, 5)]);
    await h.service.moveWidget("A", { x: 0, y: 1 }, { ...C14, viewportRows: 9, rowOffset: -3 });
    assert.deepEqual((await h.grids()).A, g(-7, 4));
  });

  it("the drop area is the shown rows: above row 0 and below maxDropRow are refused, nothing written (AS-VCT-09)", async () => {
    const h = await setup([...block(0), linkAt("A", -7, -8)]);
    const before = await h.area.get(null);
    for (const y of [-1, 10]) {
      await assert.rejects(h.service.moveWidget("A", { x: 0, y }, { ...C14, viewportRows: 9, rowOffset: 8 }), PlacementError, String(y));
    }
    await assert.rejects(h.service.moveWidget("A", { x: 3, y: 8 }, { ...C14, viewportRows: 9, rowOffset: 8 }), PlacementError, "on the block");
    assert.deepEqual(await h.area.get(null), before);
    await h.service.moveWidget("A", { x: 0, y: 0 }, { ...C14, viewportRows: 9, rowOffset: 8 });
    assert.deepEqual((await h.grids()).A, g(-7, -8));
  });

  it("a drop without an integer offset is refused and writes nothing", async () => {
    for (const rowOffset of [undefined, null, 1.5, NaN, Infinity, "8"]) {
      const h = await setup([...block(0), linkAt("A", -7, -8)]);
      await assert.rejects(h.service.moveWidget("A", { x: 0, y: 5 }, { ...C14, viewportRows: 9, rowOffset }), PlacementError, String(rowOffset));
      assert.equal(h.sets.length, 0, String(rowOffset));
    }
  });

  it("a gone or hidden tile is reported before the offset is looked at", async () => {
    const h = await setup(block(0).map((item) => (item.id === "weather:uv" ? { ...item, enabled: false } : item)));
    await assert.rejects(h.service.moveWidget("missing", { x: 0, y: 0 }, C14), LinkGoneError);
    await assert.rejects(h.service.moveWidget("weather:uv", { x: 0, y: 0 }, C14), /Tile not found/);
  });

  it("the other writes keep stored rows: a shifted grid is not rewritten with shown rows", async () => {
    const h = await setup([...block(0), linkAt("A", -7, -8)]);
    const before = await h.raw();
    await h.service.updateFavorite("A", { label: "Renamed" }, C14);
    assert.deepEqual((await h.grids()).A, g(-7, -8));
    othersUnchanged(before, await h.raw(), ["A"]);
  });

  it("new links start at the top row of the grid: six beside the block, then the row below; the block stays (AS-VCT-10)", async () => {
    const h = await setup(block(-1));
    const before = await h.raw();
    for (let i = 0; i < 20; i += 1) await h.service.addFavorite({ url: `https://l${i}.example.com` }, C14);
    const grids = await h.grids();
    assert.deepEqual(grids.n1, g(4, -1)); // column 11
    assert.deepEqual(grids.n2, g(-5, -1)); // column 2
    const rows = Array.from({ length: 20 }, (_, i) => grids[`n${i + 1}`].y);
    assert.equal(rows.filter((y) => y === -1).length, 6);
    assert.equal(rows.filter((y) => y === 0).length, 14);
    othersUnchanged(before, await h.raw(), Array.from({ length: 20 }, (_, i) => `n${i + 1}`));
  });

  it("a restored weather tile takes the nearest free cell of the grid's top row (AS-VCT-11)", async () => {
    for (const y of [0, -1]) {
      const items = [...block(y).map((item) => (item.id === "weather:uv" ? { ...item, enabled: false } : item)), linkAt("L", 1, y)];
      const h = await setup(items);
      const before = await h.raw();
      await h.service.updateWeatherMetric("weather:uv", { enabled: true }, C14);
      assert.deepEqual((await h.grids())["weather:uv"], g(4, y), `top row ${y}`); // column 11
      othersUnchanged(before, await h.raw(), ["weather:uv"]);
    }
  });

  it("a hidden metric's placeholder cell does not count as the top row", async () => {
    const items = [...block(-5).map((item) => (item.id === "weather:uv" ? { ...item, enabled: false, grid: g(0, 0) } : item))];
    const h = await setup(items);
    await h.service.addFavorite({ url: "https://a.example.com" }, C14);
    const grids = await h.grids();
    assert.equal(grids.n1.y, -5);
    assert.deepEqual(grids["weather:uv"], g(0, 0));
  });

  it("an empty grid of links: a link appears beside Edit grid and Add, and after its deletion they are where they were (AS-VCT-12)", async () => {
    const items = block(0).map((item) => (item.id.startsWith("weather:") ? { ...item, enabled: false } : item));
    const h = await setup(items);
    const before = await h.raw();
    await h.service.addFavorite({ url: "https://a.example.com" }, C14);
    assert.deepEqual((await h.grids()).n1, g(0, 0));
    await h.service.deleteFavorite("n1", C14);
    assert.deepEqual(await h.raw(), before);
  });

  it("a resize keeps the top left cell; a tile that no longer fits moves on its own row (AS-VCT-13)", async () => {
    const h = await setup([...block(0), linkAt("A", -7, -8), linkAt("B", -5, 0)]);
    const before = await h.raw();
    await h.service.updateFavorite("A", { w: 2, h: 2 }, C14);
    assert.deepEqual((await h.grids()).A, g(-7, -8, 2, 2));
    await h.service.updateFavorite("B", { w: 2 }, C14);
    assert.deepEqual((await h.grids()).B, g(4, 0, 2, 1)); // columns 11 and 12
    othersUnchanged(before, await h.raw(), ["A", "B"]);
  });
});

// Run 43 (docs/link-dialog-validation.md decisions 1-3): a link must look like a web address, length limits with plain
// messages, and every validation error carries the field it is about. Built-in `new URL` accepts several of these inputs
// (`example.com/a b`, `http://bad!host.com`, a tab inside the path), so these are red until the service checks them itself.
describe("widgetsService link dialog validation (run 43)", async () => {
  const shared = await import("../src/favoritesShared.js"); // namespace import: a missing constant fails its test, not the whole file
  const URL_MAX = 2000;
  const LABEL_MAX = 100;
  const BASE = "https://example.com/";
  const urlOfLength = (total) => BASE + "a".repeat(total - BASE.length);
  const hostOfLength = (len) => {
    const host = ("a".repeat(49) + ".").repeat(Math.ceil(len / 50) + 1).slice(0, len);
    return host.endsWith(".") ? `${host.slice(0, -1)}a` : host;
  };
  const failsWith = (message, field) => (error) => {
    assert.equal(error.message, message);
    assert.equal(error.field, field, `error.field for "${message}"`);
    return true;
  };

  it("exports the limits as constants (2000 for links, 100 for names)", () => {
    assert.equal(shared.LINK_URL_MAX_LENGTH, URL_MAX);
    assert.equal(shared.LINK_LABEL_MAX_LENGTH, LABEL_MAX);
  });

  describe("decision 1: accepted addresses (stay saved)", () => {
    const accepted = [
      ["example.com", "https://example.com/", "example.com"],
      ["localhost", "https://localhost/", "localhost"],
      ["localhost:3000/a", "https://localhost:3000/a", "localhost"],
      ["intranet/wiki", "https://intranet/wiki", "intranet"],
      ["192.168.0.1", "https://192.168.0.1/", "192.168.0.1"],
      ["[::1]:8080", "https://[::1]:8080/", "[::1]"],
      ["http://my_host.local", "http://my_host.local/", "my_host.local"],
      ["example.com/a%20b", "https://example.com/a%20b", "example.com"],
      ["example.com/path?q=a+b", "https://example.com/path?q=a+b", "example.com"],
      ["пример.рф", "https://xn--e1afmkfd.xn--p1ai/", "xn--e1afmkfd.xn--p1ai"],
      ["  example.org/ok  ", "https://example.org/ok", "example.org"]
    ];
    for (const [input, url, domain] of accepted) {
      it(`accepts "${input}"`, () => {
        assert.deepEqual(normalizeFavoriteUrl(input), { url, domain });
      });
    }
  });

  describe("decision 1: rejected addresses", () => {
    // Node's URL parser already throws for the first group; the second group (and the whitespace the parser strips or encodes) is
    // accepted by `new URL` and rejected only by the new rules.
    const rejected = [
      "not a url !!",
      "a b.com",
      "https://exa mple.com",
      "example.com/a b",
      "example.com/path?q=a b",
      "example.com/a\tb",
      "example.com/a\nb",
      "example.com/a b",
      "example.com/a b",
      "http://bad!host.com",
      "http://bad,host.com",
      "http://bad$host.com",
      "http://bad(host).com",
      "http://bad'host.com",
      "http://bad*host.com",
      "https://",
      "http://"
    ];
    for (const input of rejected) {
      it(`rejects ${JSON.stringify(input)} with "Enter a valid URL" for the url field`, () => {
        assert.throws(() => normalizeFavoriteUrl(input), failsWith("Enter a valid URL", "url"));
      });
    }
  });

  describe("order of the checks in normalizeFavoriteUrl", () => {
    it("empty wins: 'Enter a URL' (field url)", () => {
      assert.throws(() => normalizeFavoriteUrl("   "), failsWith("Enter a URL", "url"));
    });

    it("length wins over whitespace and parsing: a 2001-character spaced string is 'too long'", () => {
      const spaced = "x ".repeat(1000) + "xy"; // 2002 characters, 2002 after trim
      assert.equal(spaced.trim().length > URL_MAX, true);
      assert.throws(() => normalizeFavoriteUrl(spaced), failsWith("That link is too long (up to 2000 characters)", "url"));
    });

    it("whitespace and parse win over the protocol: 'ftp://bad host' is 'Enter a valid URL'", () => {
      assert.throws(() => normalizeFavoriteUrl("ftp://bad host"), failsWith("Enter a valid URL", "url"));
    });

    it("the protocol wins over the host: 'ftp://bad!host.com' is the protocol message", () => {
      assert.throws(() => normalizeFavoriteUrl("ftp://bad!host.com"), failsWith("Only http and https URLs are supported", "url"));
      assert.throws(() => normalizeFavoriteUrl("javascript:alert(1)"), failsWith("Only http and https URLs are supported", "url"));
    });
  });

  describe("decision 2: link length (typed text and normalized href)", () => {
    it("2000 characters pass, 2001 fail (boundary)", () => {
      assert.equal(normalizeFavoriteUrl(urlOfLength(URL_MAX)).url.length, URL_MAX);
      assert.throws(() => normalizeFavoriteUrl(urlOfLength(URL_MAX + 1)), failsWith("That link is too long (up to 2000 characters)", "url"));
      assert.throws(() => normalizeFavoriteUrl(urlOfLength(9000)), failsWith("That link is too long (up to 2000 characters)", "url"));
    });

    it("surrounding spaces do not count (the trimmed text is measured)", () => {
      assert.equal(normalizeFavoriteUrl(`  ${urlOfLength(URL_MAX)}  `).url.length, URL_MAX);
    });

    it("a typed text of 2000 characters whose https-prefixed href is longer is rejected on the href", () => {
      const typed = "example.com/" + "a".repeat(URL_MAX - "example.com/".length);
      assert.equal(typed.length, URL_MAX);
      assert.throws(() => normalizeFavoriteUrl(typed), failsWith("That link is too long (up to 2000 characters)", "url"));
    });

    it("a short non-ASCII path that grows past 2000 once percent-encoded is rejected", () => {
      const typed = BASE + "я".repeat(700);
      assert.equal(typed.length, 720);
      assert.equal(new URL(typed).href.length > URL_MAX, true, "premise: the normalized href grows");
      assert.throws(() => normalizeFavoriteUrl(typed), failsWith("That link is too long (up to 2000 characters)", "url"));
      assert.throws(() => normalizeFavoriteUrl(BASE + "😀".repeat(500)), failsWith("That link is too long (up to 2000 characters)", "url"));
    });

    it("a non-ASCII path whose encoded href stays within 2000 characters passes", () => {
      const result = normalizeFavoriteUrl(BASE + "я".repeat(300));
      assert.equal(result.url.length <= URL_MAX, true);
    });
  });

  describe("normalizeNullableImageUrl: icon link", () => {
    it("2000 pass, 2001 fail with the icon message for the customIconUrl field", () => {
      const icon = (total) => "https://example.com/i" + "b".repeat(total - "https://example.com/i".length);
      assert.equal(normalizeNullableImageUrl(icon(URL_MAX)).length, URL_MAX);
      assert.throws(() => normalizeNullableImageUrl(icon(URL_MAX + 1)), failsWith("That icon link is too long (up to 2000 characters)", "customIconUrl"));
    });

    it("the normalized href counts too (typed 2000 without a scheme, href longer)", () => {
      const typed = "example.com/i" + "b".repeat(URL_MAX - "example.com/i".length);
      assert.throws(() => normalizeNullableImageUrl(typed), failsWith("That icon link is too long (up to 2000 characters)", "customIconUrl"));
    });

    it("the existing icon messages carry the customIconUrl field", () => {
      assert.throws(() => normalizeNullableImageUrl("ftp://x/i.png"), failsWith("Only http and https image URLs are supported", "customIconUrl"));
      assert.throws(() => normalizeNullableImageUrl("http://"), failsWith("Enter a valid image URL", "customIconUrl"));
    });

    // Superseded by docs/tile-text-options.md decision 7 (Ruling 3, run 58): the icon link refuses whitespace like the main link;
    // the old pin (a raw space was encoded by the parser) said the opposite. Only the space rule is stricter, junk hosts still pass.
    it("an icon link with a space inside is refused (a typed %20 is saved); a junk host is still not checked", () => {
      assert.throws(() => normalizeNullableImageUrl("example.com/a b.png"), failsWith("Enter a valid image URL", "customIconUrl"));
      assert.equal(normalizeNullableImageUrl("example.com/a%20b.png"), "https://example.com/a%20b.png");
      assert.equal(normalizeNullableImageUrl("https://bad_host-.example.com/a.png"), "https://bad_host-.example.com/a.png");
    });
  });

  describe("addFavorite", () => {
    const rejectsWithoutWriting = async (payload, message, field) => {
      const { service, store } = await createHarness();
      await assert.rejects(service.addFavorite(payload, COLS), failsWith(message, field));
      assert.deepEqual((await store.getState()).items, [], "nothing is written");
    };

    it("rejects a spaced address and writes nothing", async () => {
      await rejectsWithoutWriting({ url: "example.com/a b" }, "Enter a valid URL", "url");
      await rejectsWithoutWriting({ url: "http://bad!host.com" }, "Enter a valid URL", "url");
    });

    it("name: 100 characters pass, 101 fail with the name message for the label field (nothing written)", async () => {
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: "example.com", label: "n".repeat(LABEL_MAX) }, COLS);
      assert.equal(state.items[0].label.length, LABEL_MAX);
      await rejectsWithoutWriting({ url: "example.com", label: "n".repeat(LABEL_MAX + 1) }, "That name is too long (up to 100 characters)", "label");
    });

    it("name: surrounding spaces do not count", async () => {
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: "example.com", label: `  ${"n".repeat(LABEL_MAX)}  ` }, COLS);
      assert.equal(state.items[0].label, "n".repeat(LABEL_MAX));
    });

    it("icon link: 2000 pass, 2001 fail (field customIconUrl), even with the icon mode left on 'favicon'", async () => {
      const icon = (total) => "https://example.com/i" + "b".repeat(total - "https://example.com/i".length);
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: "example.com", iconMode: "favicon", customIconUrl: icon(URL_MAX) }, COLS);
      assert.equal(state.items[0].customIconUrl.length, URL_MAX);
      await rejectsWithoutWriting({ url: "example.com", iconMode: "favicon", customIconUrl: icon(URL_MAX + 1) }, "That icon link is too long (up to 2000 characters)", "customIconUrl");
    });

    it("order of the field checks: Link, then Name, then Custom icon, then colour and icon mode", async () => {
      const longIcon = "https://example.com/i" + "b".repeat(URL_MAX);
      const longName = "n".repeat(LABEL_MAX + 1);
      const longUrl = urlOfLength(URL_MAX + 1);
      await rejectsWithoutWriting({ url: longUrl, label: longName, customIconUrl: longIcon, backgroundColor: "red" }, "That link is too long (up to 2000 characters)", "url");
      await rejectsWithoutWriting({ url: "example.com", label: longName, customIconUrl: longIcon, backgroundColor: "red" }, "That name is too long (up to 100 characters)", "label");
      await rejectsWithoutWriting({ url: "example.com", customIconUrl: longIcon, backgroundColor: "red", iconMode: "bogus" }, "That icon link is too long (up to 2000 characters)", "customIconUrl");
      await rejectsWithoutWriting({ url: "example.com", backgroundColor: "red" }, "Use a hex color like #24292f", "backgroundColor");
    });

    it("the 200-links limit is checked first (before an invalid address)", async () => {
      const { service, store } = await createHarness();
      await seed(store, Array.from({ length: 200 }, (_, i) => favorite({ id: `f${i}`, url: `https://site${i}.example.com/`, domain: `site${i}.example.com`, label: `Site ${i}`, grid: g(i % 12, Math.floor(i / 12)) })));
      await assert.rejects(service.addFavorite({ url: "not a url !!" }, COLS), (error) => error.message === "You can save up to 200 links" && error.field === undefined);
    });

    it("an empty Name with a 300-character host stores a label of exactly 100 characters (the host cut)", async () => {
      const host = hostOfLength(300);
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: `https://${host}/` }, COLS);
      assert.equal(state.items[0].domain, host);
      assert.equal(state.items[0].label, host.slice(0, LABEL_MAX));
    });

    it("a host of 1990 characters with an empty Name and a 2000-character icon link saves and stays under the 8 KB item budget", async () => {
      const host = hostOfLength(1990);
      const icon = "https://example.com/i" + "b".repeat(URL_MAX - "https://example.com/i".length);
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: `https://${host}/`, iconMode: "custom", customIconUrl: icon }, COLS);
      const item = state.items[0];
      assert.equal(item.label.length, LABEL_MAX);
      assert.equal(item.customIconUrl.length, URL_MAX);
      assert.equal(JSON.stringify(item).length < 8000, true, `item is ${JSON.stringify(item).length} characters`);
    });

    it("url, name and icon at their maxima save in one write", async () => {
      const icon = "https://example.com/i" + "b".repeat(URL_MAX - "https://example.com/i".length);
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: urlOfLength(URL_MAX), label: "m".repeat(LABEL_MAX), iconMode: "custom", customIconUrl: icon }, COLS);
      assert.equal(state.items[0].url.length, URL_MAX);
      assert.equal(state.items[0].label.length, LABEL_MAX);
    });
  });

  describe("updateFavorite (Edit uses the same rules)", () => {
    const withLink = async (extra = {}) => {
      const { service, store } = await createHarness();
      await service.addFavorite({ url: "example.com", label: "Example", ...extra }, COLS);
      return { service, store };
    };
    const rejects = async (payload, message, field) => {
      const { service, store } = await withLink();
      const before = JSON.stringify((await store.getState()).items);
      await assert.rejects(service.updateFavorite("fav-1", payload, COLS), failsWith(message, field));
      assert.equal(JSON.stringify((await store.getState()).items), before, "nothing is written");
    };

    it("rejects spaced or junk addresses", async () => {
      await rejects({ url: "not a url !!" }, "Enter a valid URL", "url");
      await rejects({ url: "example.com/a b" }, "Enter a valid URL", "url");
      await rejects({ url: "http://bad!host.com" }, "Enter a valid URL", "url");
    });

    it("link: 2000 pass, 2001 fail", async () => {
      await rejects({ url: urlOfLength(URL_MAX + 1) }, "That link is too long (up to 2000 characters)", "url");
      const { service } = await withLink();
      const state = await service.updateFavorite("fav-1", { url: urlOfLength(URL_MAX) }, COLS);
      assert.equal(state.items[0].url.length, URL_MAX);
    });

    it("name: 100 pass, 101 fail", async () => {
      await rejects({ label: "n".repeat(LABEL_MAX + 1) }, "That name is too long (up to 100 characters)", "label");
      const { service } = await withLink();
      const state = await service.updateFavorite("fav-1", { label: "n".repeat(LABEL_MAX) }, COLS);
      assert.equal(state.items[0].label.length, LABEL_MAX);
    });

    it("icon link: 2001 fails with the customIconUrl field, 2000 pass", async () => {
      const icon = (total) => "https://example.com/i" + "b".repeat(total - "https://example.com/i".length);
      await rejects({ customIconUrl: icon(URL_MAX + 1) }, "That icon link is too long (up to 2000 characters)", "customIconUrl");
      const { service } = await withLink();
      const state = await service.updateFavorite("fav-1", { iconMode: "custom", customIconUrl: icon(URL_MAX) }, COLS);
      assert.equal(state.items[0].customIconUrl.length, URL_MAX);
    });

    it("an empty Name stores the host cut to 100 characters; an untouched Edit form (the stored 100-character label) saves", async () => {
      const host = hostOfLength(300);
      const { service } = await createHarness();
      const added = await service.addFavorite({ url: `https://${host}/` }, COLS);
      const item = added.items[0];
      assert.equal(item.label.length, LABEL_MAX);
      const untouched = await service.updateFavorite(item.id, { url: item.url, label: item.label, iconMode: item.iconMode, customIconUrl: item.customIconUrl ?? "" }, COLS);
      assert.equal(untouched.items[0].label, item.label);
      const cleared = await service.updateFavorite(item.id, { label: "" }, COLS);
      assert.equal(cleared.items[0].label, host.slice(0, LABEL_MAX));
    });

    it("existing longer values are not touched by reading, and an update that does not carry them still works", async () => {
      const { service, store } = await createHarness();
      await seed(store, [favorite({ id: "fav-1", url: "https://example.com/" + "a".repeat(2500), label: "L".repeat(150), grid: g(0, 0) })]);
      const read = await service.getState();
      assert.equal(read.items[0].label.length, 150);
      const resized = await service.updateFavorite("fav-1", { w: 2 }, COLS);
      assert.equal(resized.items[0].label.length, 150);
    });
  });

  describe("addFavorites (wizard starters) never fails on an old stored link", () => {
    it("an old link with a space, a 2500-character URL and a 150-character name does not break a wizard write and still de-duplicates", async () => {
      const { service, store } = await createHarness();
      await seed(store, [
        favorite({ id: "old-1", url: "https://example.com/a b", domain: "example.com", label: "Old", grid: g(0, 0) }),
        favorite({ id: "old-2", url: "https://long.example.com/" + "a".repeat(2500), domain: "long.example.com", label: "L".repeat(150), grid: g(1, 0) })
      ]);
      const ids = await service.addFavorites(
        [{ url: "https://github.com/", label: "GitHub" }, { url: "https://example.com/a%20b", label: "Duplicate of the old spaced link" }],
        COLS
      );
      assert.equal(ids.length, 1, "only the new starter is added; the old spaced link is recognised by its lenient href");
      const urls = (await store.getState()).items.map((item) => item.url);
      assert.equal(urls.includes("https://github.com/"), true);
      assert.equal(urls.filter((u) => u.startsWith("https://example.com/a")).length, 1);
    });

    it("a new starter is still validated by the new rules (a spaced starter address is refused)", async () => {
      const { service } = await createHarness();
      await assert.rejects(service.addFavorites([{ url: "example.com/a b" }], COLS), failsWith("Enter a valid URL", "url"));
    });
  });

  describe("error.field on the other validators", () => {
    it("the colour error names backgroundColor", async () => {
      const { service } = await createHarness();
      await assert.rejects(service.addFavorite({ url: "example.com", backgroundColor: "red" }, COLS), failsWith("Use a hex color like #24292f", "backgroundColor"));
    });
  });
});

// Run 49 (docs/typography-copy.md decision 7, item 104, AS-TYP-07): a host the URL parser accepts but that cannot name a site is
// rejected with the one existing message. Red until `normalizeFavoriteUrl` checks the parsed host; the rest of the tables are
// regression guards that stay green (what a person really types must keep working).
describe("widgetsService junk hosts (run 49, AS-TYP-07)", () => {
  const invalidUrl = (error) => {
    assert.equal(error.message, "Enter a valid URL");
    assert.equal(error.field, "url");
    return true;
  };

  describe("rejected: Enter a valid URL for the url field, by the rule that rejects it", () => {
    const rules = {
      "an empty label": ["http://a..b", "a..b", "example.com..", "http://.com", ".com", "http://..", "http://a.b.."],
      "a label that begins or ends with a hyphen": ["http://-a.com", "http://a-.com", "http://a.-b", "http://-", "http://-.com", "http://a.b-", "http://-a-.com"],
      "a label with no letter or digit": ["http://_", "http://_.com", "http://a.__.com"],
      "a number the parser expands to an IPv4 address (the typed host differs from the parsed one)": [
        "1", "127.1", "2130706433", "0x7f.0.0.1", "010.1.1.1", "1.2.3", "http://0300.0250.0.1/", "http://3232235521/", "http://192.168.1/", "http://0xC0A80001/",
        "127.1:8080", "http://127.1:8080/x"
      ],
      "a spelling the parser normalizes (leading zeros, a rooted address, percent-encoded and full-width digits)": [
        "192.168.001.1", "192.168.0.1.", "http://%31%32%37.0.0.1", "http://%31%32%37.0.0.1:8080/", "１２７.０.０.１"
      ],
      "a short form behind credentials (the host is what follows the last @ of the authority)": ["http://u:p@127.1/", "admin@127.1", "http://192.168.0.1:80@127.1/"]
    };
    for (const [rule, inputs] of Object.entries(rules)) {
      describe(rule, () => {
        for (const input of inputs) {
          it(`rejects ${JSON.stringify(input)}`, () => {
            assert.throws(() => normalizeFavoriteUrl(input), invalidUrl);
          });
        }
      });
    }
  });

  describe("accepted (the host is real, or an IPv4 address typed in full)", () => {
    const accepted = [
      ["localhost:3000", "https://localhost:3000/", "localhost"],
      ["router:8080", "https://router:8080/", "router"],
      ["nas:9000/share", "https://nas:9000/share", "nas"],
      ["intranet/wiki", "https://intranet/wiki", "intranet"],
      ["192.168.0.1", "https://192.168.0.1/", "192.168.0.1"],
      ["192.168.0.1:8080/x", "https://192.168.0.1:8080/x", "192.168.0.1"],
      ["[::1]:8080", "https://[::1]:8080/", "[::1]"],
      ["http://[::1]/", "http://[::1]/", "[::1]"],
      ["http://my_host.local", "http://my_host.local/", "my_host.local"],
      ["http://_dmarc.example.com", "http://_dmarc.example.com/", "_dmarc.example.com"],
      ["http://a_b", "http://a_b/", "a_b"],
      ["example.com.", "https://example.com./", "example.com."],
      ["a--b.com", "https://a--b.com/", "a--b.com"],
      ["xn--80ak6aa92e.com", "https://xn--80ak6aa92e.com/", "xn--80ak6aa92e.com"],
      ["пример.рф", "https://xn--e1afmkfd.xn--p1ai/", "xn--e1afmkfd.xn--p1ai"],
      ["https://example.com/path?q=a+b", "https://example.com/path?q=a+b", "example.com"],
      ["http://Example.COM", "http://example.com/", "example.com"],
      ["http://1-2.example.com", "http://1-2.example.com/", "1-2.example.com"]
    ];
    for (const [input, url, domain] of accepted) {
      it(`accepts ${JSON.stringify(input)}`, () => {
        assert.deepEqual(normalizeFavoriteUrl(input), { url, domain });
      });
    }
  });

  describe("the typed host (decision 7): read by URL grammar before the parser normalizes anything", () => {
    const passes = [
      ["admin@192.168.0.1", "https://admin@192.168.0.1/"], // credentials without a scheme
      ["http://u:p@192.168.0.1:8080/x", "http://u:p@192.168.0.1:8080/x"], // credentials and a port
      ["http://a@b@192.168.0.1/", "http://a%40b@192.168.0.1/"], // several @: what follows the last one is the host
      ["HTTP://192.168.0.1", "http://192.168.0.1/"], // the scheme in any case
      ["HtTpS://192.168.0.1:8080", "https://192.168.0.1:8080/"],
      ["http://192.168.0.1\\x", "http://192.168.0.1/x"], // a backslash ends the host
      ["http://192.168.0.1?x=1", "http://192.168.0.1/?x=1"], // so do ? and #
      ["http://192.168.0.1#top", "http://192.168.0.1/#top"],
      ["192.168.0.1/path", "https://192.168.0.1/path"],
      // the authority ends at the first / \ ? or #: an @ after it is part of the path, query or fragment, never credentials (the order of decision 7)
      ["http://192.168.0.1/p@q", "http://192.168.0.1/p@q"],
      ["192.168.0.1?e=a@b", "https://192.168.0.1/?e=a@b"],
      ["http://192.168.0.1#u@v", "http://192.168.0.1/#u@v"],
      ["http:192.168.0.1", "http://192.168.0.1/"], // a scheme without slashes
      ["http://192.168.0.1:/", "http://192.168.0.1/"] // an empty port is no part of the host
    ];
    for (const [input, url] of passes) {
      it(`an IPv4 address typed in full passes: ${JSON.stringify(input)}`, () => {
        assert.deepEqual(normalizeFavoriteUrl(input), { url, domain: "192.168.0.1" });
      });
    }
    it("a trailing dot is allowed on a name (example.com.) but a rooted IP address is not something anyone types", () => {
      assert.equal(normalizeFavoriteUrl("example.com.").domain, "example.com.");
      assert.throws(() => normalizeFavoriteUrl("192.168.0.1."), invalidUrl);
      assert.throws(() => normalizeFavoriteUrl("http://192.168.0.1./x"), invalidUrl);
      assert.throws(() => normalizeFavoriteUrl("example.com.."), invalidUrl);
    });
    it("one underscore alone names nothing, an underscore inside a label is fine", () => {
      assert.throws(() => normalizeFavoriteUrl("http://_"), invalidUrl);
      assert.throws(() => normalizeFavoriteUrl("http://a._.b"), invalidUrl);
      assert.equal(normalizeFavoriteUrl("http://_dmarc.example.com").domain, "_dmarc.example.com");
    });
  });

  describe("what stays rejected as before", () => {
    for (const input of ["http://a b", "999.1.1.1", "http://1.1.1.1.1", "localhost:99999", "http://bad!host.com"]) {
      it(`${JSON.stringify(input)} still gives Enter a valid URL`, () => {
        assert.throws(() => normalizeFavoriteUrl(input), invalidUrl);
      });
    }
    it("the protocol wins over the host: ftp://-a.com is the protocol message", () => {
      assert.throws(() => normalizeFavoriteUrl("ftp://-a.com"), (error) => error.message === "Only http and https URLs are supported" && error.field === "url");
    });
    it("the length wins over the host: a 2001-character junk host is 'too long'", () => {
      assert.throws(() => normalizeFavoriteUrl(`http://-${"a".repeat(2000)}`), (error) => error.message === "That link is too long (up to 2000 characters)" && error.field === "url");
    });
  });

  describe("one function for Add, Edit and the wizard starters", () => {
    it("addFavorite refuses a junk host and writes nothing", async () => {
      const { service, store } = await createHarness();
      await assert.rejects(service.addFavorite({ url: "http://a..b" }, COLS), invalidUrl);
      await assert.rejects(service.addFavorite({ url: "127.1" }, COLS), invalidUrl);
      assert.deepEqual((await store.getState()).items, [], "nothing is written");
    });

    it("updateFavorite refuses a junk host on a good link and writes nothing", async () => {
      const { service, store } = await createHarness();
      await service.addFavorite({ url: "example.com", label: "Example" }, COLS);
      const before = JSON.stringify((await store.getState()).items);
      await assert.rejects(service.updateFavorite("fav-1", { url: "http://a..b" }, COLS), invalidUrl);
      await assert.rejects(service.updateFavorite("fav-1", { url: "2130706433" }, COLS), invalidUrl);
      assert.equal(JSON.stringify((await store.getState()).items), before, "nothing is written");
    });

    it("addFavorites (wizard starters) refuses a junk host like any other address", async () => {
      const { service, store } = await createHarness();
      await assert.rejects(service.addFavorites([{ url: "http://-a.com" }], COLS), invalidUrl);
      assert.deepEqual((await store.getState()).items, []);
    });

    it("every starter link of the wizard passes the host rule", async () => {
      const { ONBOARDING_STARTER_LINKS } = await import("../src/onboardingStarters.js");
      for (const starter of ONBOARDING_STARTER_LINKS) {
        assert.deepEqual(normalizeFavoriteUrl(starter.url), { url: starter.url, domain: new URL(starter.url).hostname }, starter.label);
      }
    });
  });

  describe("a stored link that fails the new rule (it can only be seeded; Accepted exception 8)", () => {
    const seededHarness = async () => {
      const harness = await createHarness();
      await seed(harness.store, [favorite({ id: "old-junk", url: "http://a..b/", domain: "a..b", label: "a..b", grid: g(0, 0) })]);
      return harness;
    };

    it("stays on the grid: a read keeps it untouched", async () => {
      const { service } = await seededHarness();
      const state = await service.getState();
      assert.deepEqual(state.items.map((item) => [item.id, item.url, item.domain]), [["old-junk", "http://a..b/", "a..b"]]);
    });

    it("Edit -> Save unchanged (the url is always sent) reports Enter a valid URL and writes nothing", async () => {
      const { service, store } = await seededHarness();
      const before = JSON.stringify((await store.getState()).items);
      await assert.rejects(service.updateFavorite("old-junk", { url: "http://a..b/", label: "a..b" }, COLS), invalidUrl);
      assert.equal(JSON.stringify((await store.getState()).items), before);
    });

    it("typing a valid address fixes it", async () => {
      const { service } = await seededHarness();
      const state = await service.updateFavorite("old-junk", { url: "https://example.net/" }, COLS);
      assert.deepEqual([state.items[0].url, state.items[0].domain], ["https://example.net/", "example.net"]);
    });

    it("an update that does not carry the url (a resize, a label) is not host-checked, and Delete works", async () => {
      const { service } = await seededHarness();
      const labelled = await service.updateFavorite("old-junk", { label: "Renamed" }, COLS);
      assert.equal(labelled.items[0].label, "Renamed");
      const deleted = await service.deleteFavorite("old-junk", COLS);
      assert.deepEqual(deleted.items, []);
    });

    it("does not break a wizard write: the stored link is never validated, only the new starters are", async () => {
      const { service, store } = await seededHarness();
      const ids = await service.addFavorites([{ url: "https://github.com/", label: "GitHub" }], COLS);
      assert.equal(ids.length, 1);
      assert.deepEqual((await store.getState()).items.map((item) => item.url).sort(), ["http://a..b/", "https://github.com/"]);
    });
  });
});

// docs/tile-text-options.md (run 58): the three optional booleans, the name limit by code points, the icon link whitespace rule.
describe("widgetsService tile text options (run 58)", () => {
  const URL_MAX = 2000;
  const failsWith = (message, field) => (error) => {
    assert.equal(error.message, message);
    assert.equal(error.field, field, `error.field for "${message}"`);
    return true;
  };
  const itemOf = (state, id) => state.items.find((item) => item.id === id);
  const keysOf = (item) => Object.keys(item).sort();
  const hostOfLength = (len) => {
    const host = ("a".repeat(49) + ".").repeat(Math.ceil(len / 50) + 1).slice(0, len);
    return host.endsWith(".") ? `${host.slice(0, -1)}a` : host;
  };
  const link = (overrides = {}) => favorite({ id: "f0", url: "https://f0.example.com/", domain: "f0.example.com", grid: g(0, 0), ...overrides });

  describe("decision 1: the fields are written only when false", () => {
    it("addFavorite with showName false writes that key only; true writes no key; no key writes no key", async () => {
      const { service } = await createHarness();
      const off = itemOf(await service.addFavorite({ url: "https://a.example.com", showName: false }, COLS), "fav-1");
      assert.equal(off.showName, false);
      assert.equal(Object.hasOwn(off, "showLink"), false);
      const on = itemOf(await service.addFavorite({ url: "https://b.example.com", showName: true, showLink: true }, COLS), "fav-2");
      assert.equal(Object.hasOwn(on, "showName"), false);
      assert.equal(Object.hasOwn(on, "showLink"), false);
      const bare = itemOf(await service.addFavorite({ url: "https://c.example.com" }, COLS), "fav-3");
      assert.deepEqual(keysOf(bare), keysOf(on), "an item that shows everything has the shape it has today");
    });

    it("addFavorite with both false writes both keys", async () => {
      const { service } = await createHarness();
      const item = itemOf(await service.addFavorite({ url: "https://a.example.com", showName: false, showLink: false }, COLS), "fav-1");
      assert.deepEqual([item.showName, item.showLink], [false, false]);
    });

    it("updateFavorite with showName true on an item that has false REMOVES the key: the item equals one that never had it", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showName: false }), link({ id: "f1", url: "https://f1.example.com/", domain: "f1.example.com", grid: g(1, 0) })]);
      const state = await service.updateFavorite("f0", { showName: true }, COLS);
      const item = itemOf(state, "f0");
      assert.equal(Object.hasOwn(item, "showName"), false);
      assert.deepEqual(keysOf(item), keysOf(itemOf(state, "f1")));
    });

    it("updateFavorite with false sets the key; the other key stays as it was", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showLink: false })]);
      const item = itemOf(await service.updateFavorite("f0", { showName: false }, COLS), "f0");
      assert.deepEqual([item.showName, item.showLink], [false, false]);
    });

    it("updateFavorite whose payload has no such key leaves the stored false as it is (a size change, a label change)", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showName: false, showLink: false })]);
      let state = await service.updateFavorite("f0", { w: 2 }, COLS);
      assert.deepEqual([itemOf(state, "f0").showName, itemOf(state, "f0").showLink], [false, false]);
      state = await service.updateFavorite("f0", { label: "Renamed", w: 2, h: 2 }, COLS);
      assert.deepEqual([itemOf(state, "f0").showName, itemOf(state, "f0").showLink], [false, false]);
      assert.deepEqual(itemOf(state, "f0").grid.w, 2);
    });

    it("updateWeatherMetric: showCity false writes the key, true removes it, a payload without the key leaves it", async () => {
      const { service } = await serviceWithMetrics();
      let state = await service.updateWeatherMetric("weather:temperature", { showCity: false }, COLS);
      assert.equal(itemOf(state, "weather:temperature").showCity, false);
      state = await service.updateWeatherMetric("weather:temperature", { w: 2, h: 2 }, COLS);
      assert.equal(itemOf(state, "weather:temperature").showCity, false, "a size change keeps it");
      state = await service.updateWeatherMetric("weather:temperature", { showCity: true }, COLS);
      assert.equal(Object.hasOwn(itemOf(state, "weather:temperature"), "showCity"), false);
      assert.deepEqual(keysOf(itemOf(state, "weather:temperature")), keysOf(itemOf(state, "weather:uv")));
    });

    it("updateWeatherMetric with showCity true on a metric that never had it writes no key", async () => {
      const { service } = await serviceWithMetrics();
      const state = await service.updateWeatherMetric("weather:uv", { showCity: true }, COLS);
      assert.equal(Object.hasOwn(itemOf(state, "weather:uv"), "showCity"), false);
    });

    it("addFavorites takes the fields too; the wizard's starter links (no keys in the input) get none", async () => {
      const { service } = await createHarness();
      const ids = await service.addFavorites([{ url: "https://a.example.com", showName: false }, { url: "https://b.example.com" }], COLS);
      const state = await service.getState();
      assert.equal(itemOf(state, ids[0]).showName, false);
      assert.equal(Object.hasOwn(itemOf(state, ids[0]), "showLink"), false);
      for (const key of ["showName", "showLink"]) assert.equal(Object.hasOwn(itemOf(state, ids[1]), key), false, key);
    });
  });

  describe("a value that is not a boolean is refused (the internal messages of AS-TTO-20), nothing is written", () => {
    const BAD = ["no", 0, 1, null, undefined, "false", {}];

    it("addFavorite, per field", async () => {
      for (const [key, message] of [["showName", "Choose whether the tile shows its name"], ["showLink", "Choose whether the tile shows its link"]]) {
        for (const value of BAD) {
          const { service, store } = await createHarness();
          await assert.rejects(service.addFavorite({ url: "https://a.example.com", [key]: value }, COLS), failsWith(message, key), `${key} ${String(value)}`);
          assert.deepEqual((await store.getState()).items, []);
        }
      }
    });

    it("addFavorites, per field", async () => {
      const { service, store } = await createHarness();
      await assert.rejects(service.addFavorites([{ url: "https://a.example.com", showName: "no" }], COLS), failsWith("Choose whether the tile shows its name", "showName"));
      await assert.rejects(service.addFavorites([{ url: "https://a.example.com", showLink: 0 }], COLS), failsWith("Choose whether the tile shows its link", "showLink"));
      assert.deepEqual((await store.getState()).items, []);
    });

    it("updateFavorite, per field, and the stored item stays", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showName: false })]);
      const before = await store.getState();
      for (const value of BAD) {
        await assert.rejects(service.updateFavorite("f0", { showName: value }, COLS), failsWith("Choose whether the tile shows its name", "showName"), String(value));
        await assert.rejects(service.updateFavorite("f0", { showLink: value }, COLS), failsWith("Choose whether the tile shows its link", "showLink"), String(value));
      }
      assert.deepEqual((await store.getState()).items, before.items);
    });

    it("updateWeatherMetric", async () => {
      const { service, store } = await serviceWithMetrics();
      const before = await store.getState();
      for (const value of BAD) {
        await assert.rejects(service.updateWeatherMetric("weather:temperature", { showCity: value }, COLS), { message: "Choose whether the weather tile shows the city" }, String(value));
      }
      assert.deepEqual((await store.getState()).items, before.items);
    });
  });

  describe("the setting travels with the tile (AS-TTO-05, 21)", () => {
    it("resize and moveWidget carry showName and showLink; they gain nothing else", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showName: false })]);
      let state = await service.updateFavorite("f0", { w: 2 }, COLS);
      state = await service.updateFavorite("f0", { w: 2, h: 2 }, COLS);
      let item = itemOf(state, "f0");
      assert.equal(item.showName, false);
      assert.equal(Object.hasOwn(item, "showLink"), false);
      state = await service.moveWidget("f0", { x: 5, y: 2 }, { ...COLS, viewportRows: 4, rowOffset: 0 });
      item = itemOf(state, "f0");
      assert.equal(item.showName, false);
      assert.equal(Object.hasOwn(item, "showLink"), false);
      assert.deepEqual(shown(item.grid), g(5, 2, 2, 2));
    });

    it("hiding, restoring, resizing and moving a metric keep showCity", async () => {
      const { service } = await serviceWithMetrics();
      await service.updateWeatherMetric("weather:temperature", { showCity: false }, COLS);
      await service.updateWeatherMetric("weather:temperature", { enabled: false }, COLS);
      let state = await service.updateWeatherMetric("weather:temperature", { enabled: true }, COLS);
      assert.equal(itemOf(state, "weather:temperature").showCity, false);
      state = await service.updateWeatherMetric("weather:temperature", { h: 2 }, COLS);
      assert.equal(itemOf(state, "weather:temperature").showCity, false);
      state = await service.moveWidget("weather:temperature", { x: 0, y: 2 }, { ...COLS, viewportRows: 4, rowOffset: 0 });
      assert.equal(itemOf(state, "weather:temperature").showCity, false);
    });

    it("a size and a flag in one call: the flags and the grid are both right", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showName: false })]);
      let state = await service.updateFavorite("f0", { w: 2, h: 2, showName: true, showLink: false }, COLS);
      let item = itemOf(state, "f0");
      assert.equal(Object.hasOwn(item, "showName"), false, "true removes the key");
      assert.equal(item.showLink, false);
      assert.deepEqual(shown(item.grid), g(0, 0, 2, 2));
      const metrics = await serviceWithMetrics();
      state = await metrics.service.updateWeatherMetric("weather:temperature", { h: 2, enabled: true, showCity: false }, COLS);
      item = itemOf(state, "weather:temperature");
      assert.equal(item.showCity, false);
      assert.equal(item.enabled, true);
      assert.equal(shown(item.grid).h, 2);
    });

    it("another link's change and a re-base to another column count keep the fields of every item", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ showName: false }), link({ id: "f1", url: "https://f1.example.com/", domain: "f1.example.com", grid: g(1, 0), showLink: false })]);
      const state = await service.addFavorite({ url: "https://new.example.com" }, { columns: 6 });
      assert.equal(itemOf(state, "f0").showName, false);
      assert.equal(itemOf(state, "f1").showLink, false);
      assert.equal(Object.hasOwn(itemOf(state, "fav-1"), "showName"), false);
    });
  });

  // docs/visual-language-foundation.md decision 7 (AS-VLF-07 e): three sources and the remembered manual colour.
  describe("the colour source none and the remembered manualColor (AS-VLF-07)", () => {
    const only = (state) => state.items[0];
    const has = (item, key) => Object.hasOwn(item, key);

    it("an add with no source and no colour stores none and the domain colour, and no manualColor", async () => {
      const { service } = await createHarness();
      const item = only(await service.addFavorite({ url: "example.com" }, COLS));
      assert.equal(item.backgroundColorSource, "none");
      assert.equal(item.backgroundColor, "#24292f");
      assert.equal(has(item, "manualColor"), false);
    });

    it("an add with a colour and no source stores manual and the colour in both fields", async () => {
      const { service } = await createHarness();
      const item = only(await service.addFavorite({ url: "example.com", backgroundColor: "#FF3B30" }, COLS));
      assert.equal(item.backgroundColorSource, "manual");
      assert.equal(item.backgroundColor, "#ff3b30");
      assert.equal(item.manualColor, "#ff3b30");
    });

    it("an add with manual and no colour stores the domain colour in backgroundColor and manualColor", async () => {
      const { service } = await createHarness();
      const item = only(await service.addFavorite({ url: "example.com", backgroundColorSource: "manual" }, COLS));
      assert.equal(item.backgroundColorSource, "manual");
      assert.equal(item.backgroundColor, "#24292f");
      assert.equal(item.manualColor, "#24292f");
    });

    it("an add with manual and a colour writes the colour into both fields", async () => {
      const { service } = await createHarness();
      const item = only(await service.addFavorite({ url: "example.com", backgroundColorSource: "manual", backgroundColor: "#00ff00" }, COLS));
      assert.deepEqual([item.backgroundColor, item.manualColor], ["#00ff00", "#00ff00"]);
    });

    it("an add with auto or none writes no manualColor, even with a colour in the payload", async () => {
      const { service } = await createHarness();
      for (const source of ["auto", "none"]) {
        const state = await service.addFavorite({ url: `${source}.example.com`, backgroundColorSource: source, backgroundColor: "#112233" }, COLS);
        const item = state.items.find((entry) => entry.domain === `${source}.example.com`);
        assert.equal(item.backgroundColorSource, source);
        assert.equal(has(item, "manualColor"), false, source);
      }
    });

    it("an update to manual with no colour keeps the stored backgroundColor and copies it into manualColor", async () => {
      const { service } = await createHarness();
      await service.addFavorite({ url: "example.com", backgroundColorSource: "auto", backgroundColor: "#445566" }, COLS);
      const item = only(await service.updateFavorite("fav-1", { backgroundColorSource: "manual" }, COLS));
      assert.equal(item.backgroundColorSource, "manual");
      assert.equal(item.backgroundColor, "#445566");
      assert.equal(item.manualColor, "#445566");
    });

    it("an update to manual with a colour writes both fields", async () => {
      const { service } = await createHarness();
      await service.addFavorite({ url: "example.com" }, COLS);
      const item = only(await service.updateFavorite("fav-1", { backgroundColorSource: "manual", backgroundColor: "#ff3b30" }, COLS));
      assert.deepEqual([item.backgroundColorSource, item.backgroundColor, item.manualColor], ["manual", "#ff3b30", "#ff3b30"]);
    });

    it("an update with a colour and no source becomes manual and remembers the colour", async () => {
      const { service } = await createHarness();
      await service.addFavorite({ url: "example.com" }, COLS);
      const item = only(await service.updateFavorite("fav-1", { backgroundColor: "#445566" }, COLS));
      assert.deepEqual([item.backgroundColorSource, item.backgroundColor, item.manualColor], ["manual", "#445566", "#445566"]);
    });

    it("a later save with auto or none leaves manualColor as it was, and manual again brings the colour back", async () => {
      const { service } = await createHarness();
      await service.addFavorite({ url: "example.com", backgroundColorSource: "manual", backgroundColor: "#ff3b30" }, COLS);

      let item = only(await service.updateFavorite("fav-1", { backgroundColorSource: "auto" }, COLS));
      assert.deepEqual([item.backgroundColorSource, item.manualColor], ["auto", "#ff3b30"]);

      // the auto sample overwrites backgroundColor, never manualColor
      item = only(await service.updateFavorite("fav-1", { backgroundColor: "#0969da", backgroundColorSource: "auto" }, COLS));
      assert.deepEqual([item.backgroundColor, item.manualColor], ["#0969da", "#ff3b30"]);

      item = only(await service.updateFavorite("fav-1", { backgroundColorSource: "none" }, COLS));
      assert.deepEqual([item.backgroundColorSource, item.backgroundColor, item.manualColor], ["none", "#0969da", "#ff3b30"]);

      item = only(await service.updateFavorite("fav-1", { backgroundColorSource: "manual", backgroundColor: "#ff3b30" }, COLS));
      assert.deepEqual([item.backgroundColorSource, item.backgroundColor, item.manualColor], ["manual", "#ff3b30", "#ff3b30"]);
    });

    it("none does not change backgroundColor", async () => {
      const { service } = await createHarness();
      await service.addFavorite({ url: "example.com", backgroundColorSource: "manual", backgroundColor: "#ff3b30" }, COLS);
      const item = only(await service.updateFavorite("fav-1", { backgroundColorSource: "none" }, COLS));
      assert.equal(item.backgroundColor, "#ff3b30");
    });

    it("an update with neither a source nor a colour keeps the source as stored, for each of the three", async () => {
      for (const source of ["none", "auto", "manual"]) {
        const { service } = await createHarness();
        await service.addFavorite({ url: "example.com", backgroundColorSource: source, backgroundColor: "#445566" }, COLS);
        const before = only(await service.getState());
        const item = only(await service.updateFavorite("fav-1", { label: "Renamed" }, COLS));
        assert.equal(item.backgroundColorSource, source);
        assert.equal(item.backgroundColor, before.backgroundColor);
        assert.equal(item.manualColor, before.manualColor, source);
      }
    });

    it("a source that is not none, auto or manual is refused on add and on update", async () => {
      const { service } = await createHarness();
      await assert.rejects(service.addFavorite({ url: "example.com", backgroundColorSource: "off" }, COLS), failsWith("Choose a supported background color source", "backgroundColorSource"));
      const { items } = await service.addFavorite({ url: "example.com" }, COLS);
      await assert.rejects(service.updateFavorite(items[0].id, { backgroundColorSource: "off" }, COLS), failsWith("Choose a supported background color source", "backgroundColorSource"));
    });

    it("addFavorites (the wizard) stores none and no manualColor for a row with source none, and none for a row with no source", async () => {
      const { service } = await createHarness();
      await service.addFavorites([
        { url: "https://a.example.com/", backgroundColorSource: "none" },
        { url: "https://b.example.com/" }
      ], COLS);
      const state = await service.getState();
      assert.deepEqual(state.items.map((item) => item.backgroundColorSource), ["none", "none"]);
      for (const item of state.items) assert.equal(has(item, "manualColor"), false);
    });

    it("the largest item of the service output, manual with manualColor, stays under 8192 bytes", async () => {
      const service = createWidgetsService({ store: createWidgetsStore(createMemoryStorageArea(), { now: () => NOW }), now: () => NOW });
      const host = hostOfLength(1984);
      const iconUrl = "https://example.com/i" + "b".repeat(URL_MAX - "https://example.com/i".length);
      const state = await service.addFavorite({
        url: `https://${host}/`,
        label: "\u0001".repeat(100),
        iconMode: "custom",
        customIconUrl: iconUrl,
        showName: false,
        showLink: false,
        backgroundColorSource: "manual",
        backgroundColor: "#ff3b30"
      }, COLS);
      const item = only(state);
      assert.equal(item.manualColor, "#ff3b30");
      const bytes = new TextEncoder().encode(`quietTabWidget:${item.id}` + JSON.stringify(item)).length;
      console.log(`worst item with manualColor and source manual: ${bytes} bytes (limit 8192)`);
      assert.equal(bytes < 8192, true, `${bytes} bytes`);
    });
  });

  describe("the 8 KB budget of the worst item (AS-TTO-11)", () => {
    const iconOfLength = (total) => "https://example.com/i" + "b".repeat(total - "https://example.com/i".length);
    // What chrome.storage.sync counts for one key: the key plus the JSON of the value, in bytes.
    const storedBytes = (item) => new TextEncoder().encode(`quietTabWidget:${item.id}` + JSON.stringify(item)).length;

    // The service's own ids (`fav-<ms>-<rand>`, about 29 characters), not the harness's `fav-1`: the id is in the key and in the item.
    const realIdService = () => createWidgetsService({ store: createWidgetsStore(createMemoryStorageArea(), { now: () => NOW }), now: () => NOW });
    const onlyItem = (state) => {
      assert.equal(state.items.length, 1);
      return state.items[0];
    };

    async function worst(extra = {}) {
      const service = realIdService();
      const host = hostOfLength(1984);
      const state = await service.addFavorite({
        url: `https://${host}/`,
        label: "\u0001".repeat(100),
        iconMode: "custom",
        customIconUrl: iconOfLength(URL_MAX),
        showName: false,
        showLink: false,
        ...extra
      }, COLS);
      return onlyItem(state);
    }

    it("a 1993-character link on a 1984-character host, a 2000-character icon link, a name of 100 control characters and both switches off stay 1000 bytes under 8192", async () => {
      const item = await worst();
      assert.equal(item.url.length, 1993);
      assert.equal(item.domain.length, 1984);
      assert.equal(item.customIconUrl.length, URL_MAX);
      assert.equal(item.label.length, 100);
      assert.deepEqual([item.showName, item.showLink], [false, false], "the keys are in the measured item");
      const bytes = storedBytes(item);
      assert.equal(bytes <= 8192 - 1000, true, `${bytes} bytes`);
    });

    it("the http:// variant with a 2000-character href stays under the same bound", async () => {
      const service = realIdService();
      const url = "http://example.com/" + "a".repeat(URL_MAX - "http://example.com/".length);
      const state = await service.addFavorite({ url, label: "\u0001".repeat(100), iconMode: "custom", customIconUrl: iconOfLength(URL_MAX), showName: false, showLink: false }, COLS);
      const item = onlyItem(state);
      assert.equal(item.url.length, URL_MAX);
      const bytes = storedBytes(item);
      assert.equal(bytes <= 8192 - 1000, true, `${bytes} bytes`);
    });

    // A row counts from the middle of the window, so it can be negative: the longest number a grid cell is written with.
    it("the longest link written at row -4096 stays under the 8 KB key limit", async () => {
      const storageArea = createMemoryStorageArea();
      const store = createWidgetsStore(storageArea, { now: () => NOW });
      const service = createWidgetsService({ store, now: () => NOW });
      const state = await service.addFavorite({
        url: `https://${hostOfLength(1984)}/`,
        label: "\u0001".repeat(100),
        iconMode: "custom",
        customIconUrl: iconOfLength(URL_MAX),
        showName: false,
        showLink: false
      }, COLS);
      const item = onlyItem(state);
      await store.setState({ ...state, items: [{ ...item, grid: { x: -4096, y: -4096, w: 2, h: 2 } }] });
      const key = `quietTabWidget:${item.id}`;
      const written = (await storageArea.get(key))[key];
      assert.equal(written.grid.y, -4096);
      assert.equal(written.url.length, 1993);
      const bytes = storedBytes(written);
      assert.equal(bytes < 8192, true, `${bytes} bytes`);
    });

    it("the fields add little: both false cost about 34 bytes", async () => {
      const withKeys = storedBytes(await worst());
      const without = storedBytes(await worst({ showName: true, showLink: true }));
      assert.equal(withKeys - without > 0 && withKeys - without <= 40, true, `${withKeys - without} bytes`);
    });
  });

  describe("decision 8: the name limit counts code points (AS-TTO-19)", () => {
    const nameOk = async (label) => {
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: "https://a.example.com", label }, COLS);
      assert.equal(itemOf(state, "fav-1").label, label);
    };
    const nameRefused = async (label) => {
      const { service, store } = await createHarness();
      await assert.rejects(service.addFavorite({ url: "https://a.example.com", label }, COLS), failsWith("That name is too long (up to 100 characters)", "label"));
      assert.deepEqual((await store.getState()).items, []);
    };

    it("100 emoji and 51 emoji are accepted (an emoji is two UTF-16 units, so 51 is already 102 units)", async () => {
      await nameOk("😀".repeat(100));
      await nameOk("😀".repeat(51));
    });

    it("101 emoji and 101 letters are refused with the name message for the label field", async () => {
      await nameRefused("😀".repeat(101));
      await nameRefused("n".repeat(101));
    });

    it("100 letters and 50 pairs of a letter and a combining accent (100 code points) are accepted", async () => {
      await nameOk("n".repeat(100));
      await nameOk("e\u0301".repeat(50));
      await nameRefused("e\u0301".repeat(51));
    });

    it("updateFavorite counts the same way (an Edit Save of a 100-emoji name succeeds, 101 is refused)", async () => {
      const { service, store } = await createHarness();
      await seed(store, [link({ label: "😀".repeat(100) })]);
      assert.equal(itemOf(await service.updateFavorite("f0", { label: "😀".repeat(100) }, COLS), "f0").label, "😀".repeat(100));
      await assert.rejects(service.updateFavorite("f0", { label: "😀".repeat(101) }, COLS), failsWith("That name is too long (up to 100 characters)", "label"));
    });

    it("an empty name stores the host cut to 100 characters", async () => {
      const host = hostOfLength(300);
      const { service } = await createHarness();
      const state = await service.addFavorite({ url: `https://${host}/` }, COLS);
      assert.equal(itemOf(state, "fav-1").label, host.slice(0, 100));
    });
  });

  describe("decision 7: the icon link refuses whitespace (AS-TTO-18)", () => {
    const BAD = "Enter a valid image URL";

    it("a space inside and a tab inside show Enter a valid image URL for the customIconUrl field", () => {
      assert.throws(() => normalizeNullableImageUrl("https://cdn.example.com/my icon.svg"), failsWith(BAD, "customIconUrl"));
      assert.throws(() => normalizeNullableImageUrl("https://cdn.example.com/a\ticon.png"), failsWith(BAD, "customIconUrl"));
      assert.throws(() => normalizeNullableImageUrl("https://cdn.example.com/a\nicon.png"), failsWith(BAD, "customIconUrl"));
    });

    it("outer spaces are trimmed and the link is saved", () => {
      assert.equal(normalizeNullableImageUrl("  https://cdn.example.com/icon.svg  "), "https://cdn.example.com/icon.svg");
    });

    it("a link without a scheme gets https, a typed %20 is saved, 2000 characters are saved", () => {
      assert.equal(normalizeNullableImageUrl("cdn.example.com/icon.png"), "https://cdn.example.com/icon.png");
      assert.equal(normalizeNullableImageUrl("https://cdn.example.com/my%20icon.svg"), "https://cdn.example.com/my%20icon.svg");
      assert.equal(normalizeNullableImageUrl(iconLink(URL_MAX)).length, URL_MAX);
    });

    it("2001 characters with a space inside say too long: the typed-length check is before the whitespace check", () => {
      const spaced = iconLink(URL_MAX + 1 - 2) + " b";
      assert.equal(spaced.length, URL_MAX + 1);
      assert.throws(() => normalizeNullableImageUrl(spaced), failsWith("That icon link is too long (up to 2000 characters)", "customIconUrl"));
    });

    it("the whitespace check is before parsing and before the protocol check; the other texts stay", () => {
      assert.throws(() => normalizeNullableImageUrl("ftp://x/a b.png"), failsWith(BAD, "customIconUrl"));
      assert.throws(() => normalizeNullableImageUrl("ftp://x/i.png"), failsWith("Only http and https image URLs are supported", "customIconUrl"));
      assert.throws(() => normalizeNullableImageUrl("http://"), failsWith(BAD, "customIconUrl"));
      assert.equal(normalizeNullableImageUrl(""), null);
      assert.equal(normalizeNullableImageUrl("   "), null);
    });

    it("addFavorite and updateFavorite refuse a spaced icon link and write nothing", async () => {
      const { service, store } = await createHarness();
      await assert.rejects(service.addFavorite({ url: "https://a.example.com", iconMode: "custom", customIconUrl: "https://cdn.example.com/my icon.svg" }, COLS), failsWith(BAD, "customIconUrl"));
      assert.deepEqual((await store.getState()).items, []);
      await seed(store, [link()]);
      await assert.rejects(service.updateFavorite("f0", { iconMode: "custom", customIconUrl: "https://cdn.example.com/a\ticon.png" }, COLS), failsWith(BAD, "customIconUrl"));
      assert.equal(itemOf(await store.getState(), "f0").customIconUrl, null);
    });

    it("the main link rule is unchanged: a space in the link still says Enter a valid URL for the url field", () => {
      assert.throws(() => normalizeFavoriteUrl("example.com/a b"), failsWith("Enter a valid URL", "url"));
    });

    function iconLink(total) {
      return "https://cdn.example.com/i" + "b".repeat(total - "https://cdn.example.com/i".length);
    }
  });
});

describe("widgetsService: the alignment of a tile (docs/tile-text-align.md, AS-TTA-08, 10, 11, 12, 13, 19)", () => {
  const MESSAGE = "Choose how the text of the tile is aligned";
  const itemOf = (state, id) => state.items.find((item) => item.id === id);
  const link = (overrides = {}) => favorite({ id: "f0", url: "https://f0.example.com/", domain: "f0.example.com", grid: g(0, 0), ...overrides });
  const T = "weather:temperature";

  it("an added link stores left and right, never center, and nothing without the key", async () => {
    for (const [textAlign, want] of [["left", "left"], ["right", "right"], ["center", undefined], [null, undefined]]) {
      const { service } = await createHarness();
      const item = itemOf(await service.addFavorite({ url: "https://a.example.com", ...(textAlign ? { textAlign } : {}) }, COLS), "fav-1");
      assert.equal(item.textAlign, want, String(textAlign));
      assert.equal(Object.hasOwn(item, "textAlign"), want !== undefined, String(textAlign));
    }
  });

  it("addFavorites takes it too; a starter link (no key) gets none", async () => {
    const { service } = await createHarness();
    const ids = await service.addFavorites([{ url: "https://a.example.com", textAlign: "right" }, { url: "https://b.example.com" }], COLS);
    const state = await service.getState();
    assert.equal(itemOf(state, ids[0]).textAlign, "right");
    assert.equal(Object.hasOwn(itemOf(state, ids[1]), "textAlign"), false);
  });

  it("an edit of a link sets it, center removes it, a payload without the key leaves it or its absence", async () => {
    const { service, store } = await createHarness();
    await seed(store, [link()]);
    let item = itemOf(await service.updateFavorite("f0", { label: "One" }, COLS), "f0");
    assert.equal(Object.hasOwn(item, "textAlign"), false);
    item = itemOf(await service.updateFavorite("f0", { textAlign: "right" }, COLS), "f0");
    assert.equal(item.textAlign, "right");
    item = itemOf(await service.updateFavorite("f0", { label: "Two", w: 2, h: 2 }, COLS), "f0");
    assert.equal(item.textAlign, "right");
    item = itemOf(await service.updateFavorite("f0", { textAlign: "center" }, COLS), "f0");
    assert.equal(Object.hasOwn(item, "textAlign"), false);
  });

  it("an edit of a weather tile: the same", async () => {
    const { service } = await serviceWithMetrics();
    assert.equal(itemOf(await service.updateWeatherMetric(T, { textAlign: "left" }, COLS), T).textAlign, "left");
    assert.equal(itemOf(await service.updateWeatherMetric(T, { w: 2, showCity: false }, COLS), T).textAlign, "left");
    const state = await service.updateWeatherMetric(T, { textAlign: "center" }, COLS);
    assert.equal(Object.hasOwn(itemOf(state, T), "textAlign"), false);
    assert.equal(Object.hasOwn(itemOf(await service.updateWeatherMetric(T, { h: 2 }, COLS), T), "textAlign"), false);
  });

  it("another value is refused by every writer and nothing is written", async () => {
    const { service, store } = await createHarness();
    await seed(store, [link({ textAlign: "right" })]);
    const metrics = await serviceWithMetrics();
    const before = [await service.getState(), await metrics.service.getState()];
    for (const textAlign of ["middle", "", null, undefined, 1]) {
      await assert.rejects(service.addFavorite({ url: "https://a.example.com", textAlign }, COLS), { message: MESSAGE }, String(textAlign));
      await assert.rejects(service.addFavorites([{ url: "https://a.example.com", textAlign }], COLS), { message: MESSAGE }, String(textAlign));
      await assert.rejects(service.updateFavorite("f0", { textAlign }, COLS), { message: MESSAGE }, String(textAlign));
      await assert.rejects(metrics.service.updateWeatherMetric(T, { textAlign }, COLS), { message: MESSAGE }, String(textAlign));
    }
    assert.deepEqual([await service.getState(), await metrics.service.getState()], before);
  });

  it("every other write carries it, or its absence: a move, hide and restore, Tidy up, Undo, a late colour", async () => {
    const WINDOW = { ...COLS, viewportRows: 9 };
    const auto = { backgroundColorSource: "auto", backgroundColor: "#24292f" };
    const { service, store } = await createHarness();
    await seed(store, [
      link({ textAlign: "right", grid: g(0, 0, 2, 1), ...auto }), link({ id: "f1", url: "https://f1.example.com/", domain: "f1.example.com", grid: g(5, 3), ...auto }),
      metric(T, { textAlign: "left", grid: g(9, 1) }), metric("weather:uv", { grid: g(9, 4) }),
      { id: "chrome:edit", type: "chrome", role: "edit", grid: g(0, 7) }
    ]);
    const kept = (state, step) => assert.deepEqual(["f0", "f1", T, "weather:uv"].map((id) => itemOf(state, id).textAlign), ["right", undefined, "left", undefined], step);
    kept(await service.getState(), "seeded");
    kept(await service.moveWidget("f0", { x: 3, y: 5 }, { ...WINDOW, rowOffset: 0 }), "moved");
    await service.updateWeatherMetric(T, { enabled: false }, COLS);
    kept(await service.updateWeatherMetric(T, { enabled: true }, COLS), "hidden and brought back");
    const tidied = await service.tidy(WINDOW);
    assert.equal(tidied.outcome, "written");
    kept(tidied.state, "tidied up");
    kept((await service.undoTidy(tidied.undo, WINDOW)).state, "undone");
    for (const id of ["f0", "f1"]) {
      const { url, iconMode, customIconUrl, emoji } = itemOf(await service.getState(), id);
      const late = await service.writeAutoAccent(id, { url, iconMode, customIconUrl: customIconUrl ?? null, emoji: emoji ?? null }, "#1a7f64", COLS);
      assert.equal(late.outcome, "written");
      kept(late.state, `late colour of ${id}`);
    }
  });

  it("the longest link with it stays 1000 bytes under the 8192 of one key", async () => {
    const service = createWidgetsService({ store: createWidgetsStore(createMemoryStorageArea(), { now: () => NOW }), now: () => NOW });
    const host = ("a".repeat(49) + ".").repeat(41).slice(0, 1984);
    const { items: [item] } = await service.addFavorite({
      url: `https://${host}/`, label: "\u0001".repeat(100), iconMode: "custom", customIconUrl: "https://example.com/i" + "b".repeat(2000 - "https://example.com/i".length),
      showName: false, showLink: false, backgroundColorSource: "manual", backgroundColor: "#ff3b30", textAlign: "right"
    }, COLS);
    assert.deepEqual([item.textAlign, item.manualColor, item.domain.length], ["right", "#ff3b30", 1984]);
    const bytes = new TextEncoder().encode(`quietTabWidget:${item.id}` + JSON.stringify(item)).length;
    assert.equal(bytes <= 8192 - 1000, true, `${bytes} bytes`);
  });
});

describe("widgetsService.writeAutoAccent: a late Auto colour never overwrites a newer choice (docs/small-defects.md decision 4, AS-SD-11)", () => {
  const FROM = { url: "https://example.com/", iconMode: "favicon", customIconUrl: null };
  const LATER = "2026-12-19T12:00:00.000Z";
  const SAMPLED = "#E11D48"; // upper case on purpose: the stored colour is the normalized, lower-case form

  // The clock moves between the seed (NOW) and the late write (LATER), so "no timestamp" is a difference that can be seen.
  async function harness(items) {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    await seed(store, items);
    const sets = [];
    const setState = store.setState.bind(store);
    store.setState = (...args) => { sets.push(args[0]); return setState(...args); };
    const service = createWidgetsService({ store, now: () => LATER, createId: () => "unused", defaultBackgroundColor: () => "#24292f" });
    return { service, store, sets };
  }
  const auto = (extra = {}) => favorite({ grid: g(0, 0), backgroundColor: "#8250df", backgroundColorSource: "auto", ...extra });
  const itemById = (state, id = "fav-1") => state.items.find((item) => item.id === id);
  const untouched = async (store, before) => assert.equal(JSON.stringify(await store.getState()), before, "nothing was written: no field and no timestamp");

  it("writes the colour of a link that is still Auto at the address the colour was sampled from: outcome written, the state, a new updatedAt, manualColor kept", async () => {
    const { service, store } = await harness([auto({ manualColor: "#ff3b30" })]);
    const result = await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS);
    assert.equal(result.outcome, "written");
    const item = itemById(result.state);
    assert.equal(item.backgroundColor, "#e11d48");
    assert.equal(item.backgroundColorSource, "auto");
    assert.equal(item.manualColor, "#ff3b30");
    assert.equal(item.updatedAt, LATER);
    assert.deepEqual(await store.getState(), result.state);
  });

  for (const [what, patch] of [
    ["None", { backgroundColorSource: "none" }],
    ["Manual", { backgroundColorSource: "manual", backgroundColor: "#ff3b30", manualColor: "#ff3b30" }]
  ]) {
    it(`a link another tab saved with ${what}: outcome changed, the stored link is untouched (same fields, same updatedAt)`, async () => {
      const { service, store, sets } = await harness([auto(patch)]);
      const before = JSON.stringify(await store.getState());
      const result = await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS);
      assert.equal(result.outcome, "changed");
      assert.equal(JSON.stringify(result.state), before, "the state it hands back is the stored one");
      await untouched(store, before);
      assert.equal(sets.length, 0, "setState was never called by the late write");
    });
  }

  it("a link whose address changed since the colour was sampled: outcome changed, untouched", async () => {
    const { service, store } = await harness([auto({ url: "https://other.example.com/", domain: "other.example.com" })]);
    const before = JSON.stringify(await store.getState());
    assert.equal((await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS)).outcome, "changed");
    await untouched(store, before);
  });

  it("a link whose icon mode or custom icon address changed: outcome changed, untouched", async () => {
    for (const patch of [{ iconMode: "letter" }, { iconMode: "custom", customIconUrl: "https://cdn.example.com/i.png" }]) {
      const { service, store } = await harness([auto(patch)]);
      const before = JSON.stringify(await store.getState());
      assert.equal((await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS)).outcome, "changed", JSON.stringify(patch));
      await untouched(store, before);
    }
    // a custom icon that the colour was sampled from, unchanged: written (the custom address is compared as it is stored)
    const custom = { url: FROM.url, iconMode: "custom", customIconUrl: "https://cdn.example.com/i.png" };
    const { service } = await harness([auto({ iconMode: "custom", customIconUrl: "https://cdn.example.com/i.png" })]);
    assert.equal((await service.writeAutoAccent("fav-1", custom, SAMPLED, COLS)).outcome, "written");
  });

  it("a link deleted in another tab is not created again: outcome changed, nothing written", async () => {
    const { service, store } = await harness([auto({ id: "fav-2", grid: g(1, 0) })]);
    const before = JSON.stringify(await store.getState());
    const result = await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS);
    assert.equal(result.outcome, "changed");
    assert.equal(itemById(result.state), undefined);
    await untouched(store, before);
  });

  it("a cleared storage is not written either: the state handed back is the empty one, nothing is stored", async () => {
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    const service = createWidgetsService({ store, now: () => LATER, createId: () => "unused", defaultBackgroundColor: () => "#24292f" });
    const result = await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS);
    assert.equal(result.outcome, "changed");
    assert.deepEqual(result.state.items, []);
    assert.equal(await store.getState().then((state) => state.items.length), 0);
  });

  it("an id that is not a link (a weather tile) is not touched: outcome changed", async () => {
    const { service, store } = await harness([auto(), metric("weather:uv", { grid: g(1, 0) })]);
    const before = JSON.stringify(await store.getState());
    assert.equal((await service.writeAutoAccent("weather:uv", FROM, SAMPLED, COLS)).outcome, "changed");
    await untouched(store, before);
  });

  it("a colour equal to the stored one writes nothing: outcome equal (the comparison is on the normalized colour)", async () => {
    const { service, store } = await harness([auto({ backgroundColor: "#e11d48" })]);
    const before = JSON.stringify(await store.getState());
    const result = await service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS);
    assert.equal(result.outcome, "equal");
    assert.equal(JSON.stringify(result.state), before);
    await untouched(store, before);
  });

  it("the check is made on the state read under the lock: a None saved at the same moment, queued first, decides the late write", async () => {
    const { service, store } = await harness([auto()]);
    const [saved, late] = await Promise.all([
      service.updateFavorite("fav-1", { backgroundColorSource: "none" }, COLS),
      service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS)
    ]);
    assert.equal(itemById(saved).backgroundColorSource, "none");
    assert.equal(late.outcome, "changed");
    assert.equal(itemById(late.state).backgroundColorSource, "none");
    const stored = itemById(await store.getState());
    assert.equal(stored.backgroundColorSource, "none");
    assert.equal(stored.backgroundColor, "#8250df", "the late colour did not land");
  });

  it("only the custom icon address differs from the one the colour was sampled from (mode stays custom): changed, untouched", async () => {
    const { service, store } = await harness([auto({ iconMode: "custom", customIconUrl: "https://cdn.example.com/new.png" })]);
    const before = JSON.stringify(await store.getState());
    const from = { url: FROM.url, iconMode: "custom", customIconUrl: "https://cdn.example.com/old.png" };
    assert.equal((await service.writeAutoAccent("fav-1", from, SAMPLED, COLS)).outcome, "changed");
    await untouched(store, before);
  });

  // A stored link without the customIconUrl key cannot be shown through the store: its validator drops such an item on read (the answer would be "changed" for a
  // reason that is not the address). The missing-versus-null rule is shown from the other side: a snapshot without the key (undefined) equals a stored null.
  it("a snapshot without customIconUrl (undefined) and a stored null are the same address: written", async () => {
    const { service } = await harness([auto()]);
    const { customIconUrl, ...bare } = FROM;
    assert.equal(customIconUrl, null);
    assert.equal("customIconUrl" in bare, false);
    assert.equal((await service.writeAutoAccent("fav-1", bare, SAMPLED, COLS)).outcome, "written");
  });

  it("a newer or invalid meta is never written: the call rejects as every mutation does", async () => {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    await seed(store, [auto()]);
    const meta = (await area.get("quietTabWidgetsMeta")).quietTabWidgetsMeta;
    await area.set({ quietTabWidgetsMeta: { ...meta, version: 99 } });
    const service = createWidgetsService({ store, now: () => LATER, createId: () => "unused", defaultBackgroundColor: () => "#24292f" });
    await assert.rejects(service.writeAutoAccent("fav-1", FROM, SAMPLED, COLS), { message: NEWER_WIDGETS_MESSAGE });
  });

  it("a colour that is not a hex colour rejects without a write (the caller's silent catch keeps the fallback accent)", async () => {
    const { service, store } = await harness([auto()]);
    const before = JSON.stringify(await store.getState());
    await assert.rejects(service.writeAutoAccent("fav-1", FROM, "not-a-colour", COLS), { field: "backgroundColor" });
    await untouched(store, before);
  });
});

describe("widgetsService: the emoji of a link (docs/emoji-icon.md decisions 4, 5, 7)", () => {
  const ROCKET = "\u{1F680}";
  const PHONES = "\u{1F3A7}";
  // a ZWJ sequence this Unicode version does not know (a newer emoji synced from a newer Chrome)
  const UNKNOWN = "\u{1F680}\u{200D}\u{1F3A7}";
  const OTHER_UNKNOWN = "\u{1F3A7}\u{200D}\u{1F680}";
  const ERROR = { message: "Enter an emoji", field: "emoji" };
  const URL_A = "https://example.com/";
  const only = (state) => state.items.find((item) => item.type === "favorite");

  function createService() {
    let id = 0;
    const store = createWidgetsStore(createMemoryStorageArea(), { now: () => NOW });
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `fav-${++id}` });
    return { service, store };
  }

  async function withLink(overrides = {}) {
    const { service, store } = createService();
    await seed(store, [favorite({ grid: g(0, 0), ...overrides })]);
    return { service, store };
  }

  it("addFavorite stores the completed emoji, and no key in another mode", async () => {
    const { service } = createService();
    let state = await service.addFavorite({ url: URL_A, iconMode: "emoji", emoji: " \u{2764} " }, COLS);
    assert.equal(only(state).emoji, "\u{2764}\u{FE0F}");
    state = await service.addFavorite({ url: "https://b.com/", iconMode: "letter", emoji: "not one" }, COLS);
    assert.equal(Object.hasOwn(state.items.at(-1), "emoji"), false);
  });

  it("addFavorite refuses emoji mode without an emoji and writes nothing", async () => {
    const { service } = createService();
    for (const emoji of [undefined, "", "   ", "A", "\u{2605}", `${ROCKET}${PHONES}`, 5, UNKNOWN]) {
      await assert.rejects(service.addFavorite({ url: URL_A, iconMode: "emoji", emoji }, COLS), ERROR, JSON.stringify(emoji));
    }
    assert.equal((await service.getState()).items.length, 0);
  });

  it("checks the address, the name, the icon address and the mode before the emoji", async () => {
    const { service } = createService();
    const bad = { url: "", label: "x".repeat(101), customIconUrl: "a b", iconMode: "emoji", emoji: "A" };
    await assert.rejects(service.addFavorite(bad, COLS), { field: "url" });
    await assert.rejects(service.addFavorite({ ...bad, url: URL_A }, COLS), { field: "label" });
    await assert.rejects(service.addFavorite({ ...bad, url: URL_A, label: "" }, COLS), { field: "customIconUrl" });
    await assert.rejects(service.addFavorite({ url: URL_A, iconMode: "nope", emoji: "A" }, COLS), { field: "iconMode" });
    await assert.rejects(service.updateFavorite("nobody", bad, COLS), { code: "link-gone" });
    const linked = await withLink();
    await assert.rejects(linked.service.updateFavorite("fav-1", bad, COLS), { field: "url" });
    await assert.rejects(linked.service.updateFavorite("fav-1", { ...bad, url: URL_A }, COLS), { field: "label" });
    await assert.rejects(linked.service.updateFavorite("fav-1", { ...bad, url: URL_A, label: "" }, COLS), { field: "customIconUrl" });
  });

  it("updateFavorite requires the emoji with emoji mode and stores it completed", async () => {
    const { service } = await withLink();
    await assert.rejects(service.updateFavorite("fav-1", { iconMode: "emoji" }, COLS), ERROR);
    await assert.rejects(service.updateFavorite("fav-1", { iconMode: "emoji", emoji: "" }, COLS), ERROR);
    const state = await service.updateFavorite("fav-1", { iconMode: "emoji", emoji: "\u{2764}" }, COLS);
    assert.equal(only(state).emoji, "\u{2764}\u{FE0F}");
    await assert.rejects(service.updateFavorite("fav-1", { iconMode: "emoji" }, COLS), ERROR, "the stored one is not a payload one");
    assert.equal(only(await service.getState()).emoji, "\u{2764}\u{FE0F}");
  });

  it("updateFavorite keeps the stored emoji in another mode and without iconMode", async () => {
    const { service } = await withLink({ iconMode: "emoji", emoji: ROCKET });
    let state = await service.updateFavorite("fav-1", { iconMode: "letter", emoji: PHONES }, COLS);
    assert.equal(only(state).iconMode, "letter");
    assert.equal(only(state).emoji, ROCKET);
    state = await service.updateFavorite("fav-1", { label: "Renamed", emoji: "A" }, COLS);
    assert.equal(only(state).emoji, ROCKET);
  });

  it("updateFavorite accepts the stored unknown emoji unchanged, and no other unknown one", async () => {
    const { service } = await withLink({ iconMode: "emoji", emoji: UNKNOWN });
    const state = await service.updateFavorite("fav-1", { label: "Renamed", iconMode: "emoji", emoji: UNKNOWN }, COLS);
    assert.equal(only(state).emoji, UNKNOWN);
    assert.equal(only(state).label, "Renamed");
    assert.equal(only(await service.updateFavorite("fav-1", { iconMode: "emoji", emoji: ` ${UNKNOWN} ` }, COLS)).emoji, UNKNOWN, "spaces around it");
    await assert.rejects(service.updateFavorite("fav-1", { iconMode: "emoji", emoji: OTHER_UNKNOWN }, COLS), ERROR);
    assert.equal(only(await service.getState()).emoji, UNKNOWN);
  });

  it("writeAutoAccent compares the emoji too", async () => {
    const from = { url: URL_A, iconMode: "emoji", customIconUrl: null, emoji: ROCKET };
    const { service } = await withLink({ iconMode: "emoji", emoji: PHONES });
    const before = JSON.stringify(await service.getState());
    for (const stale of [from, { ...from, emoji: undefined }]) {
      assert.equal((await service.writeAutoAccent("fav-1", stale, "#e11d48", COLS)).outcome, "changed");
      assert.equal(JSON.stringify(await service.getState()), before);
    }
    assert.equal((await service.writeAutoAccent("fav-1", { ...from, emoji: PHONES }, "#e11d48", COLS)).outcome, "written");
  });

  it("writeAutoAccent writes when neither the link nor `from` has an emoji", async () => {
    const { service } = await withLink();
    const from = { url: URL_A, iconMode: "favicon", customIconUrl: null };
    assert.equal((await service.writeAutoAccent("fav-1", from, "#e11d48", COLS)).outcome, "written");
    assert.equal((await service.writeAutoAccent("fav-1", { ...from, emoji: null }, "#16a34a", COLS)).outcome, "written", "null and no key are the same");
  });
});

// Run 69 (docs/tidy-up.md decisions 8, 10). Stored frames only: 1280x800 is 14 columns by 9 rows, the cells below are signed.
describe("widgetsService.tidy and undoTidy", () => {
  const LATER = "2026-12-23T12:00:00.000Z";
  const WINDOW = { columns: 14, viewportRows: 9 };
  const link = (id, grid, extra = {}) => favorite({ id, url: `https://${id}.example.com/`, domain: `${id}.example.com`, grid, ...extra });
  const chrome = (role, grid) => ({ id: `chrome:${role}`, type: "chrome", role, grid });
  // reading order: a (2x1), Edit grid, Add, b; 5 cells, so W = 4 (C:R = 14:9), two rows from stored row -1
  const messy = () => [link("b", g(6, 3)), chrome("edit", g(2, -1)), link("a", g(-7, -2, 2, 1)), chrome("add", g(-3, 1)), metric("weather:uv", { enabled: false, grid: g(5, 5) })];
  const TIDY = { b: g(-2, 0), "chrome:edit": g(0, -1), a: g(-2, -1, 2, 1), "chrome:add": g(1, -1), "weather:uv": g(5, 5) };

  async function harness(items) {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    if (items) await store.setState({ version: 3, items, createdAt: NOW, updatedAt: NOW });
    const sets = [];
    const setState = store.setState.bind(store);
    store.setState = (...args) => { sets.push(args[0]); return setState(...args); };
    const service = createWidgetsService({ store, now: () => LATER, createId: () => "new", defaultBackgroundColor: () => "#24292f" });
    return { area, store, sets, service };
  }
  const withoutGrid = (state) => state.items.map(({ grid: _grid, ...rest }) => rest);

  it("tidy writes once, and only the grids: a hidden tile, the other fields and the order stay", async () => {
    const { service, store, sets } = await harness(messy());
    const before = await store.getState();
    const { outcome, state } = await service.tidy(WINDOW);
    assert.equal(outcome, "written");
    assert.deepEqual(storedGridsOf(state), TIDY);
    assert.deepEqual(withoutGrid(state), withoutGrid(before));
    assert.equal(sets.length, 1);
    assert.deepEqual(await store.getState(), state);
  });

  it("a tidy grid is not written again: outcome tidy, no snapshot", async () => {
    const { service, store, sets } = await harness(messy());
    await service.tidy(WINDOW);
    const before = JSON.stringify(await store.getState());
    const again = await service.tidy(WINDOW);
    assert.deepEqual([again.outcome, again.undo, sets.length], ["tidy", null, 1]);
    assert.equal(JSON.stringify(again.state), before);
  });

  it("a grid that only a narrow window shows compact is not tidy: the stored cells count (decision 8)", async () => {
    // two columns: Add is stored far to the right and wraps next to Edit grid, so the window shows a tidy pair
    const { service } = await harness([chrome("edit", g(-1, 0)), chrome("add", g(9, 0))]);
    assert.equal((await service.tidy({ columns: 2, viewportRows: 1 })).outcome, "written");
  });

  it("tidy packs the stored state: a link another tab added is in the block (AS-TDY-13 a)", async () => {
    const { service, store } = await harness(messy());
    const other = createWidgetsService({ store, now: () => LATER, createId: () => "new", defaultBackgroundColor: () => "#24292f" });
    await other.addFavorite({ url: "new.example.com" }, WINDOW);
    const { state } = await service.tidy(WINDOW);
    const cell = storedGridsOf(state).new;
    assert.ok(cell.x >= -2 && cell.x < 2 && cell.y >= -1 && cell.y <= 0, JSON.stringify(cell));
  });

  it("undo brings back the stored cells of before, not the ones a narrow window wrapped (AS-TDY-22)", async () => {
    const { service, store, sets } = await harness(messy());
    const before = storedGridsOf(await store.getState());
    const { undo } = await service.tidy({ columns: 6, viewportRows: 10 });
    const back = await service.undoTidy(undo, WINDOW);
    assert.equal(back.outcome, "written");
    assert.deepEqual(storedGridsOf(back.state), before);
    assert.equal(sets.length, 2);
    assert.deepEqual(await store.getState(), back.state);
  });

  it("undo in a window narrower than the one of the tidy: the stored cells are compared, not the wrapped ones", async () => {
    const { service, store } = await harness(messy());
    const before = storedGridsOf(await store.getState());
    const { undo } = await service.tidy(WINDOW);
    const back = await service.undoTidy(undo, { columns: 2, viewportRows: 9 });
    assert.equal(back.outcome, "written");
    assert.deepEqual(storedGridsOf(back.state), before);
  });

  it("undo keeps what is not the grid: a new name and a late colour (AS-TDY-08)", async () => {
    const { service, store } = await harness(messy());
    const before = storedGridsOf(await store.getState());
    const { undo } = await service.tidy(WINDOW);
    await service.updateFavorite("a", { label: "Renamed", backgroundColorSource: "auto" }, WINDOW);
    const from = (await store.getState()).items.find((item) => item.id === "a");
    assert.equal((await service.writeAutoAccent("a", from, "#ff3b30", WINDOW)).outcome, "written");
    const { outcome, state } = await service.undoTidy(undo, WINDOW);
    assert.equal(outcome, "written");
    assert.deepEqual(storedGridsOf(state), before);
    const a = state.items.find((item) => item.id === "a");
    assert.deepEqual([a.label, a.backgroundColor], ["Renamed", "#ff3b30"]);
  });

  for (const [what, change] of [
    ["moved", (service) => service.moveWidget("b", { x: 0, y: 0 }, { ...WINDOW, rowOffset: 4 })],
    ["added", (service) => service.addFavorite({ url: "new.example.com" }, WINDOW)],
    ["deleted", (service) => service.deleteFavorite("b", WINDOW)],
    ["replaced by another", async (service) => { await service.deleteFavorite("b", WINDOW); await service.addFavorite({ url: "new.example.com" }, WINDOW); }],
    ["resized", (service) => service.updateFavorite("b", { h: 2 }, WINDOW)],
    ["hidden", (service) => service.updateWeatherMetric("weather:temperature", { enabled: false }, WINDOW)],
    ["restored", (service) => service.updateWeatherMetric("weather:uv", { enabled: true }, WINDOW)]
  ]) {
    it(`undo is refused after a tile was ${what}: outcome changed, nothing is written (AS-TDY-09)`, async () => {
      const { service, store, sets } = await harness([...messy(), metric("weather:temperature", { grid: g(0, 4) })]);
      const { undo } = await service.tidy(WINDOW);
      await change(service);
      const before = JSON.stringify(await store.getState());
      const writes = sets.length;
      const { outcome, state } = await service.undoTidy(undo, WINDOW);
      assert.equal(outcome, "changed");
      assert.equal(JSON.stringify(state), before);
      assert.equal(JSON.stringify(await store.getState()), before);
      assert.equal(sets.length, writes);
    });
  }

  it("200 links and the seven own tiles: tidy and undo are one write each (AS-TDY-20)", async () => {
    const links = Array.from({ length: 200 }, (_, i) => link(`l${i}`, g(-6 + 2 * (i % 6), 3 * Math.floor(i / 6), 1 + (i % 2), 1 + (i % 3 === 0))));
    const own = ["temperature", "precipitation", "airQuality", "uv"].map((key, i) => metric(`weather:${key}`, { grid: g(i - 2, 200) }));
    const { service, store, sets } = await harness([...links, ...own, chrome("edit", g(-1, 201)), chrome("add", g(0, 201)), chrome("settings", g(1, 201))]);
    assert.equal((await store.getState()).items.length, 207);
    const before = storedGridsOf(await store.getState());
    const { outcome, undo } = await service.tidy(WINDOW);
    assert.deepEqual([outcome, sets.length], ["written", 1]);
    assert.equal((await service.tidy(WINDOW)).outcome, "tidy");
    assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "written");
    assert.deepEqual([storedGridsOf(await store.getState()), sets.length], [before, 2]);
  });

  it("a tile that had no valid stored cell comes back to the cell it was shown in", async () => {
    const { area, service } = await harness([chrome("edit", g(-3, 0)), chrome("add", g(2, 0)), link("a", g(5, 5))]);
    const { grid: _grid, ...bare } = link("a");
    await area.set({ "quietTabWidget:a": bare });
    const { undo } = await service.tidy(WINDOW);
    const { state } = await service.undoTidy(undo, WINDOW);
    // the new-tile rule: the first row of the grid, nearest to the center line, a tie to the right
    assert.deepEqual(storedGridsOf(state), { "chrome:edit": g(-3, 0), "chrome:add": g(2, 0), a: g(0, 0) });
  });

  it("a cleared storage is neither packed nor compared (decision 8)", async () => {
    const { area, service, sets } = await harness(messy());
    const { undo } = await service.tidy(WINDOW);
    await area.remove(Object.keys(await area.get(null)));
    for (const answer of [await service.tidy(WINDOW), await service.undoTidy(undo, WINDOW)]) {
      assert.equal(answer.outcome, "cleared");
      assert.deepEqual(answer.state.items, []);
    }
    assert.equal(sets.length, 1);
    assert.deepEqual(await area.get(null), {});
  });

  it("without chrome:edit the storage counts as cleared, although Add and Settings are there (docs/app-settings.md decision 2)", async () => {
    const { area, service, sets } = await harness([...messy(), chrome("settings", g(4, 4))]);
    const { undo } = await service.tidy(WINDOW);
    await area.remove("quietTabWidget:chrome:edit");
    const before = JSON.stringify(await area.get(null));
    for (const answer of [await service.tidy(WINDOW), await service.undoTidy(undo, WINDOW)]) assert.equal(answer.outcome, "cleared");
    assert.equal(sets.length, 1);
    assert.equal(JSON.stringify(await area.get(null)), before);
  });

  it("without Settings alone the storage is not cleared: tidy and undo work (docs/app-settings.md decision 2)", async () => {
    const { service, store } = await harness(messy());
    const before = storedGridsOf(await store.getState());
    const { outcome, undo } = await service.tidy(WINDOW);
    assert.equal(outcome, "written");
    assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "written");
    assert.deepEqual(storedGridsOf(await store.getState()), before);
  });

  it("a failed write rejects and leaves the grid; a second try works; the snapshot survives a failed undo (AS-TDY-12)", async () => {
    const { area, service, store } = await harness(messy());
    const set = area.set.bind(area);
    const failOnce = () => { area.set = () => { area.set = set; return Promise.reject(new Error("QUOTA_BYTES")); }; };
    const before = storedGridsOf(await store.getState());
    failOnce();
    await assert.rejects(() => service.tidy(WINDOW));
    assert.deepEqual(storedGridsOf(await store.getState()), before);
    const { undo } = await service.tidy(WINDOW);
    failOnce();
    await assert.rejects(() => service.undoTidy(undo, WINDOW));
    assert.deepEqual(storedGridsOf(await store.getState()), TIDY);
    assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "written");
    assert.deepEqual(storedGridsOf(await store.getState()), before);
  });

  it("a newer or an unreadable grid is written by neither", async () => {
    for (const meta of [{ version: 99 }, { version: 3, order: "broken" }]) {
      const { area, service, sets } = await harness(messy());
      const { undo } = await service.tidy(WINDOW);
      await area.set({ quietTabWidgetsMeta: meta });
      const before = JSON.stringify(await area.get(null));
      await assert.rejects(() => service.tidy(WINDOW));
      await assert.rejects(() => service.undoTidy(undo, WINDOW));
      assert.equal(JSON.stringify(await area.get(null)), before);
      assert.equal(sets.length, 1);
    }
  });

  // Run 76 (docs/size-for-all.md decisions 2, 6, 7): `size` gives every link and weather tile one size; the cells are literals of the spec.
  const SIZE = { "1x1": { w: 1, h: 1 }, "2x1": { w: 2, h: 1 }, "2x2": { w: 2, h: 2 } };
  const sized = (size, extra = {}) => ({ ...WINDOW, ...extra, size: SIZE[size] });
  const METRICS = ["temperature", "precipitation", "airQuality", "uv"].map((key) => `weather:${key}`);
  const defaults = (cells) => [...METRICS.map((id, i) => metric(id, { grid: cells[i] })), chrome("edit", cells[4]), chrome("add", cells[5]), chrome("settings", cells[6])];
  const DEFAULT_1X1 = [g(-2, -1), g(-1, -1), g(0, -1), g(1, -1), g(-2, 0), g(-1, 0), g(0, 0)];
  const DEFAULT_2X2 = [g(-3, -2, 2, 2), g(-1, -2, 2, 2), g(1, -2, 2, 2), g(-3, 0, 2, 2), g(-1, 0), g(0, 0), g(1, 0)];
  // six links of mixed sizes, the system tiles between them, read one per row: A, B, C, Edit grid, Add, Settings, D, E, F
  const mixed = () => [
    link("a", g(0, 0, 2, 2)), link("b", g(0, 2)), link("c", g(0, 3, 1, 2)), chrome("edit", g(0, 5)), chrome("add", g(0, 6)),
    chrome("settings", g(0, 7)), link("d", g(0, 8, 2, 1)), link("e", g(0, 9)), link("f", g(0, 10, 2, 2))
  ];
  const MIXED_2X1 = {
    a: g(-3, -1, 2, 1), b: g(-1, -1, 2, 1), c: g(1, -1, 2, 1), "chrome:edit": g(-3, 0), "chrome:add": g(-2, 0),
    "chrome:settings": g(-1, 0), d: g(0, 0, 2, 1), e: g(-3, 1, 2, 1), f: g(-1, 1, 2, 1)
  };

  it("tidy with a size writes once: every link takes it, the system tiles stay 1x1 (AS-SFA-02)", async () => {
    const { service, store, sets } = await harness(mixed());
    const before = await store.getState();
    const { outcome, state, resized } = await service.tidy(sized("2x1"));
    assert.deepEqual([outcome, resized, sets.length], ["written", true, 1]);
    assert.deepEqual(storedGridsOf(state), MIXED_2X1);
    assert.deepEqual(withoutGrid(state), withoutGrid(before));
    assert.deepEqual(await store.getState(), state);
  });

  it("tidy with a size changes no other field, and a hidden weather tile keeps its size and place (decision 2)", async () => {
    const items = [
      link("a", g(4, 4), { label: "Mine", showName: false, backgroundColor: "#ff3b30", backgroundColorSource: "manual", manualColor: "#ff3b30" }),
      link("b", g(0, 1), { showLink: false, iconMode: "emoji", emoji: "\u{1F3A7}" }),
      metric("weather:temperature", { showCity: false, grid: g(0, 0) }),
      metric("weather:uv", { enabled: false, grid: g(5, 5, 2, 1) }),
      chrome("edit", g(1, 0))
    ];
    const { service, store } = await harness(items);
    const before = await store.getState();
    const { outcome, state } = await service.tidy(sized("2x2"));
    assert.equal(outcome, "written");
    assert.deepEqual(withoutGrid(state), withoutGrid(before));
    assert.deepEqual(storedGridsOf(state)["weather:uv"], g(5, 5, 2, 1));
    for (const id of ["a", "b", "weather:temperature"]) assert.deepEqual([storedGridsOf(state)[id].w, storedGridsOf(state)[id].h], [2, 2], id);
  });

  it("tidy with a size and its undo keep the alignment of a link and of a weather tile (AS-SFA-13)", async () => {
    const ids = ["a", "b", "weather:temperature", "weather:uv"];
    const { service } = await harness([
      link("a", g(4, 4, 2, 1), { textAlign: "right" }), link("b", g(0, 1)),
      metric("weather:temperature", { textAlign: "left", grid: g(0, 0) }), metric("weather:uv", { grid: g(2, 0) }), chrome("edit", g(1, 0))
    ]);
    const aligned = (state) => ids.map((id) => state.items.find((item) => item.id === id).textAlign);
    const chosen = ["right", undefined, "left", undefined];
    const small = await service.tidy(sized("1x1"));
    assert.deepEqual([small.resized, aligned(small.state)], [true, chosen]);
    const large = await service.tidy(sized("2x2"));
    assert.deepEqual([large.resized, aligned(large.state)], [true, chosen]);
    assert.deepEqual(aligned((await service.undoTidy(large.undo, WINDOW)).state), chosen);
  });

  it("the same size again is tidy: nothing is written, and so is a tidy without a size (decision 6)", async () => {
    const { service, sets } = await harness(mixed());
    await service.tidy(sized("2x1"));
    for (const options of [sized("2x1"), WINDOW]) {
      const again = await service.tidy(options);
      assert.deepEqual([again.outcome, again.undo, again.resized], ["tidy", null, false]);
      assert.deepEqual(storedGridsOf(again.state), MIXED_2X1);
    }
    assert.equal(sets.length, 1);
  });

  it("resized is false when only places are written, with and without a size (decision 7)", async () => {
    const { service } = await harness(mixed());
    await service.tidy(sized("2x1"));
    for (const options of [sized("2x1"), WINDOW]) {
      await service.moveWidget("f", { x: 0, y: 4 }, { ...WINDOW, rowOffset: 4 });
      const answer = await service.tidy(options);
      assert.deepEqual([answer.outcome, answer.resized], ["written", false]);
    }
  });

  it("the default tiles go to 2x2 and back to 1x1 (AS-SFA-03)", async () => {
    const { service } = await harness(defaults(DEFAULT_1X1));
    const cellsOf = (state) => state.items.map((item) => item.grid);
    assert.equal((await service.tidy(sized("2x1"))).resized, true, "only the width");
    const large = await service.tidy(sized("2x2"));
    assert.deepEqual([large.resized, cellsOf(large.state)], [true, DEFAULT_2X2], "only the height");
    const back = await service.tidy(sized("1x1"));
    assert.deepEqual([back.resized, cellsOf(back.state)], [true, DEFAULT_1X1]);
  });

  it("200 links and the default tiles: 2x2 and undo are one write each (AS-SFA-20)", async () => {
    const links = Array.from({ length: 200 }, (_, i) => link(`l${i}`, g((i % 12) - 6, Math.floor(i / 12))));
    const { service, store, sets } = await harness([...links, ...defaults(DEFAULT_1X1.map((cell) => ({ ...cell, y: cell.y + 30 })))]);
    const before = storedGridsOf(await store.getState());
    const { outcome, undo, resized } = await service.tidy(sized("2x2"));
    assert.deepEqual([outcome, resized, sets.length], ["written", true, 1]);
    const items = (await store.getState()).items;
    assert.equal(items.length, 207);
    assert.deepEqual(items.filter((item) => item.type !== "chrome").filter((item) => item.grid.w !== 2 || item.grid.h !== 2), []);
    assert.deepEqual([Math.min(...items.map(({ grid }) => grid.x)), Math.max(...items.map(({ grid }) => grid.x + grid.w))], [-6, 6]);
    assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "written");
    assert.deepEqual([storedGridsOf(await store.getState()), sets.length], [before, 2]);
  });

  it("undo of a change of sizes brings sizes and places back and keeps a new name (AS-SFA-09, 10)", async () => {
    const { service, store } = await harness(mixed());
    const before = storedGridsOf(await store.getState());
    const { undo } = await service.tidy(sized("2x1"));
    await service.updateFavorite("a", { label: "Renamed", showName: false }, WINDOW);
    const { outcome, state } = await service.undoTidy(undo, WINDOW);
    assert.equal(outcome, "written");
    assert.deepEqual(storedGridsOf(state), before);
    const a = state.items.find((item) => item.id === "a");
    assert.deepEqual([a.label, a.showName], ["Renamed", false]);
  });

  for (const [what, change] of [
    ["one tile was given another size", (service) => service.updateFavorite("b", { h: 2 }, WINDOW)],
    ["a link was added", (service) => service.addFavorite({ url: "new.example.com" }, WINDOW)]
  ]) {
    it(`undo of a change of sizes is refused after ${what} (AS-SFA-11)`, async () => {
      const { service, store, sets } = await harness(mixed());
      const { undo } = await service.tidy(sized("2x1"));
      await change(service);
      const before = JSON.stringify(await store.getState());
      const writes = sets.length;
      assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "changed");
      assert.equal(JSON.stringify(await store.getState()), before);
      assert.equal(sets.length, writes);
    });
  }

  it("a cleared storage answers cleared to a tidy with a size (AS-SFA-11 c)", async () => {
    const { area, service, sets } = await harness(mixed());
    await area.remove(Object.keys(await area.get(null)));
    const answer = await service.tidy(sized("2x1"));
    assert.deepEqual([answer.outcome, answer.resized, sets.length], ["cleared", false, 0]);
    assert.deepEqual(await area.get(null), {});
  });

  // AS-SFA-15 (c): the grid is read at the write; only the system tiles and hidden weather are left
  for (const [what, cells] of [["compact", [g(-1, 0), g(0, 0)]], ["apart", [g(-4, 0), g(3, 2)]]]) {
    it(`no tile to resize (system tiles ${what}): outcome empty, nothing is written`, async () => {
      const { service, store, sets } = await harness([chrome("edit", cells[0]), chrome("add", cells[1]), metric("weather:uv", { enabled: false, grid: g(5, 5) })]);
      const before = await store.getState();
      const answer = await service.tidy(sized("2x1"));
      assert.deepEqual([answer.outcome, answer.undo, answer.resized, sets.length], ["empty", null, false, 0]);
      assert.deepEqual(answer.state, before);
    });
  }

  it("a tidy without a size packs a grid of system tiles as before", async () => {
    const { service } = await harness([chrome("edit", g(-4, 0)), chrome("add", g(3, 2))]);
    assert.equal((await service.tidy(WINDOW)).outcome, "written");
  });
});

// docs/late-links.md: links that Chrome Sync has not brought yet are in the order without their items.
describe("widgetsService: an edit does not erase what has not come yet (docs/late-links.md)", () => {
  const WINDOW = { columns: 14, viewportRows: 9, rowOffset: 0 };
  const link = (id, grid, extra = {}) => favorite({ id, url: `https://${id}.example.com/`, domain: `${id}.example.com`, label: id, grid, ...extra });
  const chrome = (role, grid) => ({ id: `chrome:${role}`, type: "chrome", role, grid });
  // stored cells: two system tiles in row 0, a, b, c next to each other in row 1
  const TILES = [
    metric("weather:uv", { grid: g(0, 0) }), chrome("edit", g(1, 0)), link("a", g(-1, 1)), link("b", g(0, 1)), link("c", g(1, 1))
  ];
  const ORDER = TILES.map((item) => item.id);

  function harness(tiles, waiting) {
    const keys = (items) => Object.fromEntries(items.map((item) => [widgetItemStorageKey(item.id), item]));
    const area = createMemoryStorageArea({
      [WIDGETS_META_KEY]: { version: 3, order: tiles.map((item) => item.id), createdAt: NOW, updatedAt: NOW },
      ...keys(tiles.filter((item) => !waiting.includes(item.id)))
    });
    const removed = [];
    const remove = area.remove;
    area.remove = async (ids) => { removed.push(...[ids].flat()); return remove(ids); };
    const store = createWidgetsStore(area, { now: () => NOW });
    let n = 0;
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `new-${++n}`, defaultBackgroundColor: () => "#24292f" });
    const come = (...ids) => area.set(keys(tiles.filter((item) => ids.includes(item.id))));
    const meta = async () => (await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
    return { area, service, store, removed, come, meta };
  }
  const shownAt = async (service) => Object.fromEntries(displayLayout((await service.getState()).items, 14));

  // AS-LTL-01; the reproduction of the defect, edit by edit
  const EDITS = {
    rename: [(service) => service.updateFavorite("a", { label: "New" }, WINDOW), ORDER],
    delete: [(service) => service.deleteFavorite("a", WINDOW), ORDER.filter((id) => id !== "a"), "a"],
    move: [(service) => service.moveWidget("a", { x: 6, y: 2 }, WINDOW), ORDER],
    resize: [(service) => service.updateFavorite("a", { h: 2 }, WINDOW), ORDER],
    add: [(service) => service.addFavorite({ url: "https://new.example/" }, WINDOW), [...ORDER, "new-1"]],
    "the links of the wizard": [(service) => service.addFavorites([{ url: "https://new.example/" }], WINDOW), [...ORDER, "new-1"]],
    "hide a weather tile": [(service) => service.updateWeatherMetric("weather:uv", { enabled: false }, WINDOW), ORDER],
    "a late colour": [
      (service) => service.writeAutoAccent("a", { url: "https://a.example.com/", iconMode: "favicon", customIconUrl: null }, "#ff0000", WINDOW), ORDER
    ],
    "tidy up": [(service) => service.tidy(WINDOW), ORDER]
  };
  for (const [name, [edit, order, deleted]] of Object.entries(EDITS)) {
    it(`${name}: b and c are kept and come back`, async () => {
      const { service, removed, come, meta } = harness(TILES, ["b", "c"]);
      await edit(service);
      assert.deepEqual((await meta()).order, order);
      assert.deepEqual((await meta()).late, [order.indexOf("b"), order.indexOf("c")]);
      assert.deepEqual(removed, deleted ? [widgetItemStorageKey(deleted)] : []);
      await come("b", "c");
      assert.deepEqual((await service.getState()).items.map((item) => item.id), order);
    });
  }

  // AS-LTL-02, 03
  it("the place is taken: the edit stays, the late link stands next to it, and the next edit stores that place", async () => {
    const { service, area, come, meta } = harness(TILES, ["b"]);
    await service.moveWidget("a", { x: 7, y: 1 }, WINDOW);
    await come("b");
    const expected = { "weather:uv": g(7, 0), "chrome:edit": g(8, 0), a: g(7, 1), c: g(8, 1), b: g(6, 1) };
    assert.deepEqual(await shownAt(service), expected);
    await service.updateFavorite("c", { label: "New" }, WINDOW);
    assert.deepEqual(await shownAt(service), expected);
    assert.deepEqual((await area.get(widgetItemStorageKey("b")))[widgetItemStorageKey("b")].grid, g(-1, 1));
    assert.equal(Object.hasOwn(await meta(), "late"), false);
  });

  it("a late link itself can be renamed and deleted", async () => {
    const { service, area, removed, come, meta } = harness(TILES, ["b", "c"]);
    await service.moveWidget("a", { x: 7, y: 1 }, WINDOW);
    await come("b");
    const seen = (await shownAt(service)).b;
    await service.updateFavorite("b", { label: "New" }, WINDOW);
    const { b } = Object.fromEntries((await service.getState()).items.map((item) => [item.id, item]));
    assert.deepEqual([b.label, b.late, (await shownAt(service)).b], ["New", undefined, seen]);
    assert.equal(Object.hasOwn((await area.get(widgetItemStorageKey("b")))[widgetItemStorageKey("b")], "late"), false);
    await service.deleteFavorite("b", WINDOW);
    assert.deepEqual(removed, [widgetItemStorageKey("b")]);
    assert.deepEqual((await meta()).order, ORDER.filter((id) => id !== "b"));
    assert.deepEqual((await meta()).late, [ORDER.length - 2]);
  });

  // AS-LTL-13
  it("the links that have not come count towards the 200, the system tiles do not", async () => {
    const links = Array.from({ length: MAX_FAVORITE_WIDGETS }, (_, i) => link(`f${i}`, g((i % 12) - 6, 1 + Math.floor(i / 12))));
    const system = [chrome("edit", g(0, 0)), chrome("add", g(1, 0)), metric("weather:uv", { grid: g(2, 0) })];
    const { service, meta, come } = harness([...system, ...links], ["chrome:add", "weather:uv", ...links.slice(0, 10).map((item) => item.id)]);
    const before = await meta();
    const message = { message: "You can save up to 200 links" };
    await assert.rejects(service.addFavorite({ url: "https://new.example/" }, WINDOW), message);
    await assert.rejects(service.addFavorites([{ url: "https://new.example/" }], WINDOW), message);
    assert.deepEqual(await meta(), before);
    await service.deleteFavorite("f50", WINDOW);
    await assert.rejects(service.addFavorites([{ url: "https://new.example/" }, { url: "https://more.example/" }], WINDOW), message);
    await service.addFavorite({ url: "https://new.example/" }, WINDOW);
    await assert.rejects(service.addFavorite({ url: "https://more.example/" }, WINDOW), message);
    await come("chrome:add", "weather:uv", ...links.slice(0, 10).map((item) => item.id));
    const state = await service.getState();
    assert.equal(state.items.filter((item) => item.type === "favorite").length, MAX_FAVORITE_WIDGETS);
    assert.equal(state.items.length, MAX_FAVORITE_WIDGETS + 3);
  });

  // AS-LTL-05
  it("undo of a tidy: works while a link is on its way, and is refused once it has come", async () => {
    const messy = TILES.map((item) => (item.id === "a" ? { ...item, grid: g(-6, 4) } : item));
    const { service, area, come, meta } = harness(messy, ["b"]);
    const before = await area.get(null);
    const first = await service.tidy(WINDOW);
    assert.equal(first.outcome, "written");
    assert.equal((await service.undoTidy(first.undo, WINDOW)).outcome, "written");
    assert.deepEqual(await area.get(null), { ...before, [WIDGETS_META_KEY]: { ...before[WIDGETS_META_KEY], late: [3] } });

    const second = await service.tidy(WINDOW);
    await come("b");
    const tidied = await area.get(null);
    assert.equal((await service.undoTidy(second.undo, WINDOW)).outcome, "changed");
    assert.deepEqual(await area.get(null), tidied);
    assert.deepEqual((await meta()).order, ORDER);
  });

  it("undo gives a late link back the place where it was seen, not its stored cell", async () => {
    const { service, come } = harness(TILES, ["b"]);
    await service.moveWidget("a", { x: 7, y: 1 }, WINDOW);
    await come("b");
    const seen = await shownAt(service);
    assert.deepEqual(seen.b, g(6, 1));
    const { undo, outcome } = await service.tidy(WINDOW);
    assert.equal(outcome, "written");
    assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "written");
    assert.deepEqual(await shownAt(service), seen);
  });

  it("a late link takes the size of all, and undo gives it back its size and the place where it was seen (docs/size-for-all.md)", async () => {
    const { service, come } = harness(TILES, ["b"]);
    await service.moveWidget("a", { x: 7, y: 1 }, WINDOW);
    await come("b");
    const seen = await shownAt(service);
    const { undo, state } = await service.tidy({ ...WINDOW, size: { w: 2, h: 2 } });
    const { w, h } = state.items.find(({ id }) => id === "b").grid;
    assert.deepEqual([w, h], [2, 2]);
    assert.equal((await service.undoTidy(undo, WINDOW)).outcome, "written");
    assert.deepEqual([await shownAt(service), seen.b], [seen, g(6, 1)]);
  });
});

describe("own pictures of links (docs/icon-upload.md, decisions 4 to 6)", () => {
  const A = "aaaaaaaaaaaaaaaa";
  const B = "bbbbbbbbbbbbbbbb";
  const C = "cccccccccccccccc";
  const DATA = "data:image/webp;base64,AAAA";
  const LOCAL_ERROR = "Couldn't keep the picture on this computer. Nothing was saved.";
  const SYNC_ERROR = /^Couldn't save this change to Chrome Sync/;
  const file = (fingerprint, name = `${fingerprint[0]}.png`) => ({ fingerprint, name, data: DATA });
  const keyOf = (mark) => `quietTabIcon:${mark}`;

  // Both areas record their calls in one log; `fail.local` / `fail.sync` refuse the writes of that area.
  function rig({ local: initialLocal = {}, localOptions } = {}) {
    const log = [];
    const fail = {};
    const wrap = (name, area) => ({
      get: (key) => area.get(key),
      async set(values) {
        log.push(`${name}.set`);
        if (fail[name]) throw new Error("refused");
        await area.set(values);
      },
      async remove(key) {
        log.push(`${name}.remove`);
        await area.remove(key);
      }
    });
    const sync = createMemoryStorageArea();
    const local = createMemoryStorageArea(initialLocal, localOptions);
    let id = 0;
    const tab = () => {
      const pictures = createIconPictureStore(wrap("local", local));
      const service = createWidgetsService({
        store: createWidgetsStore(wrap("sync", sync), { now: () => NOW }),
        now: () => NOW,
        createId: () => `fav-${++id}`,
        pictures
      });
      return { service, pictures };
    };
    const marks = async () => Object.fromEntries(
      Object.entries(await sync.get(null)).filter(([key]) => key.startsWith("quietTabWidget:")).map(([, item]) => [item.id, item.iconUpload])
    );
    const stored = async () => Object.keys(await local.get(null)).filter((key) => key.startsWith("quietTabIcon:")).sort();
    const add = (service, picture, extra = {}) => service.addFavorite({ url: "example.com", iconMode: "custom", ...(picture && { picture }), ...extra }, COLS);
    return { log, fail, sync, local, tab, ...tab(), marks, stored, add };
  }

  it("a new picture goes to this computer first and the link to sync second; the file and its name never reach sync", async () => {
    const { service, pictures, sync, local, log, add } = rig();
    const state = await add(service, file(A, "secret name.png"));
    assert.deepEqual(log, ["local.set", "sync.set"]);
    assert.equal(state.items[0].iconUpload, A);
    assert.deepEqual(await local.get(null), { [keyOf(A)]: { name: "secret name.png", data: DATA } });
    assert.doesNotMatch(JSON.stringify(await sync.get(null)), /secret name|data:image/);
    assert.deepEqual(pictures.get(A), { name: "secret name.png", data: DATA });
  });

  it("the picture and the links are written under one hold of the lock: two tabs saving at once lose neither picture", async () => {
    const { tab, marks, stored, add } = rig();
    await add(tab().service, null, { url: "first.example" }); // a stored grid, so that a save can tell which pictures are unused
    await Promise.all([
      add(tab().service, file(A), { url: "a.example" }),
      add(tab().service, file(B), { url: "b.example" })
    ]);
    assert.deepEqual(await stored(), [keyOf(A), keyOf(B)]);
    assert.deepEqual(Object.values(await marks()).filter(Boolean).sort(), [A, B]);
  });

  it("a payload without `picture` leaves the mark, another Icon option keeps it, null takes it off and removes the picture", async () => {
    const { service, marks, stored, add } = rig();
    await add(service, file(A));
    await service.updateFavorite("fav-1", { label: "New" }, COLS);
    await service.updateFavorite("fav-1", { iconMode: "letter" }, COLS);
    assert.deepEqual([await marks(), await stored()], [{ "fav-1": A }, [keyOf(A)]]);
    await service.updateFavorite("fav-1", { iconMode: "custom", picture: null }, COLS);
    assert.deepEqual([await marks(), await stored()], [{ "fav-1": undefined }, []]);
  });

  it("a picture is removed only when no link uses it: replace, delete and take off", async () => {
    const { service, pictures, stored, marks, add } = rig();
    await add(service, file(A));
    await add(service, file(A), { url: "b.example" });
    await add(service, file(C), { url: "c.example" });
    await service.updateFavorite("fav-1", { picture: file(B) }, COLS);
    assert.deepEqual(await stored(), [keyOf(A), keyOf(B), keyOf(C)]);
    await service.deleteFavorite("fav-2", COLS);
    assert.deepEqual(await stored(), [keyOf(B), keyOf(C)]);
    assert.equal(pictures.get(A), null);
    await service.updateFavorite("fav-3", { picture: null }, COLS);
    assert.deepEqual([await stored(), await marks()], [[keyOf(B)], { "fav-1": B, "fav-3": undefined }]);
  });

  it("a save that neither puts a picture nor drops a mark removes nothing, and a read never does", async () => {
    const { service, stored, add } = rig({ local: { [keyOf(C)]: { name: "c", data: DATA } } });
    await add(service, null);
    await service.updateFavorite("fav-1", { label: "New" }, COLS);
    await service.getState();
    assert.deepEqual(await stored(), [keyOf(C)]);
  });

  it("a dialog opened before another tab changed the picture does not bring the old one back (AS-ICU-13)", async () => {
    const { service, tab, marks, stored, add } = rig();
    await add(service, file(A));
    const stale = tab();
    await stale.service.getState();
    await service.updateFavorite("fav-1", { picture: file(B) }, COLS);
    const state = await stale.service.updateFavorite("fav-1", { label: "Name of B" }, COLS);
    assert.deepEqual([state.items[0].label, await marks(), await stored()], ["Name of B", { "fav-1": B }, [keyOf(B)]]);
    assert.notEqual(stale.pictures.get(B), null, "the write of the stale tab reads the new picture");
  });

  it("getState and a write without a new picture read the pictures of the links", async () => {
    const { service, tab, add } = rig();
    await add(service, file(A));
    const second = tab();
    await second.service.getState();
    assert.notEqual(second.pictures.get(A), null);
    const third = tab();
    await third.service.updateFavorite("fav-1", { label: "New" }, COLS);
    assert.notEqual(third.pictures.get(A), null);
  });

  it("a refused local write is tried once more; refused again, nothing goes to sync (AS-ICU-11)", async () => {
    const { service, sync, log, fail, stored, add } = rig();
    await add(service, file(A));
    const before = await sync.get(null);
    log.length = 0;
    fail.local = true;
    await assert.rejects(service.updateFavorite("fav-1", { picture: file(B) }, COLS), { message: LOCAL_ERROR });
    assert.deepEqual(log, ["local.set", "local.set"]);
    assert.deepEqual([await sync.get(null), await stored()], [before, [keyOf(A)]]);
  });

  it("a storage full of unused pictures is emptied and the same save goes through", async () => {
    const value = { name: "old", data: `data:image/webp;base64,${"A".repeat(400)}` };
    const { service, stored, marks, add } = rig({ local: { [keyOf(C)]: value }, localOptions: { quotaBytes: 600 } });
    await add(service, null, { url: "b.example" }); // a stored grid: without its meta no mark is known and nothing is removed
    await add(service, { fingerprint: A, name: "a.png", data: `data:image/webp;base64,${"A".repeat(300)}` });
    assert.deepEqual([await stored(), await marks()], [[keyOf(A)], { "fav-1": undefined, "fav-2": A }]);
  });

  it("while a link of the order has not come, nothing is removed; the next save after it has does (AS-ICU-14)", async () => {
    const { service, sync, stored, add } = rig({ local: { [keyOf(C)]: { name: "c", data: DATA } } });
    await add(service, null);
    await add(service, null, { url: "b.example" });
    const late = (await sync.get("quietTabWidget:fav-2"))["quietTabWidget:fav-2"];
    await sync.remove("quietTabWidget:fav-2");
    await service.updateFavorite("fav-1", { picture: file(A) }, COLS);
    await service.updateFavorite("fav-1", { picture: file(B) }, COLS);
    assert.deepEqual(await stored(), [keyOf(A), keyOf(B), keyOf(C)]);
    await sync.set({ "quietTabWidget:fav-2": { ...late, iconUpload: C } });
    await service.updateFavorite("fav-1", { picture: file(A) }, COLS);
    assert.deepEqual(await stored(), [keyOf(A), keyOf(C)]);
  });

  it("the marks of the stored grid count, also of an item that is not in the order", async () => {
    const { service, sync, stored, add } = rig({ local: { [keyOf(C)]: { name: "c", data: DATA } } });
    await add(service, null);
    const item = (await sync.get("quietTabWidget:fav-1"))["quietTabWidget:fav-1"];
    await sync.set({ "quietTabWidget:stray": { ...item, id: "stray", iconUpload: C } });
    await service.updateFavorite("fav-1", { picture: file(A) }, COLS);
    assert.deepEqual(await stored(), [keyOf(A), keyOf(C)]);
  });

  it("a refused sync write removes the new picture and keeps the old one (AS-ICU-12)", async () => {
    const { service, pictures, fail, marks, stored, add } = rig();
    await add(service, file(A));
    fail.sync = true;
    await assert.rejects(service.updateFavorite("fav-1", { picture: file(B) }, COLS), { message: SYNC_ERROR });
    assert.deepEqual([await marks(), await stored()], [{ "fav-1": A }, [keyOf(A)]]);
    assert.equal(pictures.get(B), null);
  });

  it("a refused sync write leaves the same file of another link, and the new one while a link is on its way", async () => {
    const { service, sync, fail, stored, add } = rig();
    await add(service, file(A));
    await add(service, file(B), { url: "b.example" });
    fail.sync = true;
    await assert.rejects(service.updateFavorite("fav-1", { picture: file(B) }, COLS), { message: SYNC_ERROR });
    assert.deepEqual(await stored(), [keyOf(A), keyOf(B)]);
    await sync.remove("quietTabWidget:fav-2");
    await assert.rejects(service.updateFavorite("fav-1", { picture: file(C) }, COLS), { message: SYNC_ERROR });
    assert.deepEqual(await stored(), [keyOf(A), keyOf(B), keyOf(C)]);
  });

  it("a late Auto colour of another picture writes nothing (AS-ICU-17)", async () => {
    const { service, sync, add } = rig();
    const [item] = (await add(service, file(A), { backgroundColorSource: "auto" })).items;
    const from = { url: item.url, iconMode: "custom", customIconUrl: null };
    await service.updateFavorite("fav-1", { picture: file(B) }, COLS);
    const before = await sync.get(null);
    for (const stale of [{ ...from, iconUpload: A }, from]) {
      assert.equal((await service.writeAutoAccent("fav-1", stale, "#112233", COLS)).outcome, "changed");
    }
    assert.deepEqual(await sync.get(null), before);
    const written = await service.writeAutoAccent("fav-1", { ...from, iconUpload: B }, "#112233", COLS);
    assert.deepEqual([written.outcome, written.state.items[0].backgroundColor, written.state.items[0].iconUpload], ["written", "#112233", B]);
  });

  it("Undo of Tidy up and of Size for all never brings an old mark back (AS-ICU-16)", async () => {
    for (const size of [undefined, { w: 2, h: 2 }]) {
      const { service, sync, marks, stored, add } = rig();
      await ensureWidgetsLayout(sync); // Tidy up answers "cleared" without the Edit grid tile
      await add(service, file(A));
      await service.moveWidget("fav-1", { x: 0, y: 0 }, { ...COLS, rowOffset: 0 });
      const first = await service.tidy({ ...COLS, size });
      assert.equal(first.outcome, "written");
      await service.updateFavorite("fav-1", { picture: file(B) }, COLS);
      assert.equal((await service.undoTidy(first.undo, COLS)).outcome, "written");
      assert.deepEqual([(await marks())["fav-1"], await stored()], [B, [keyOf(B)]]);
    }
  });
});

// docs/grid-backup.md decisions 5, 6, 7 and 10.
describe("import of a grid file: replaceGrid, addMissing, restorePictures", () => {
  const A = "aaaaaaaaaaaaaaaa";
  const B = "bbbbbbbbbbbbbbbb";
  const C = "cccccccccccccccc";
  const UNUSED = "eeeeeeeeeeeeeeee";
  const DATA = "data:image/webp;base64,AAAA";
  const CITY_KEY = "quietTabWeatherLocation";
  const SYNC_ERROR = /^Couldn't save this change to Chrome Sync/;
  const tbilisi = { version: 1, name: "Tbilisi", country: "Georgia", latitude: 41.7, longitude: 44.8 };
  const keyOf = (mark) => `quietTabIcon:${mark}`;
  const itemKey = widgetItemStorageKey;
  const link = (id, extra = {}) => favorite({ id, url: `https://${id}.example/`, label: id, domain: `${id}.example`, ...extra });
  // `links` of a file: the same objects as in `items`, as readGridFile gives them.
  const file = (items, city = null) => ({ items, links: items.filter((item) => item.type === "favorite"), city });
  const images = (...marks) => new Map(marks.map((mark) => [mark, { name: `${mark[0]}.png`, data: DATA }]));
  const redraw = async ({ name, data }) => ({ name, data });
  const system = () => ENSURED_IDS.map((id, i) => (id.startsWith("weather:")
    ? metric(id, { grid: g(i - 4, 3) })
    : { id, type: "chrome", role: id.slice("chrome:".length), grid: g(i - 4, 3) }));

  // `fail["sync.set"]` etc. refuse that call (a function: asked each time with the argument); `log` has the writes.
  function rig({ local: initialLocal = {}, localOptions, syncOptions } = {}) {
    const log = [];
    const sets = [];
    const fail = {};
    const wrap = (name, area) => Object.fromEntries(["get", "getBytesInUse", "set", "remove"].map((op) => [op, async (argument) => {
      if (!op.startsWith("get")) log.push(`${name}.${op}`);
      const refuse = fail[`${name}.${op}`];
      if (typeof refuse === "function" ? refuse(argument) : refuse) throw new Error(`${name}.${op} refused`);
      if (op === "set" && name === "sync") sets.push(argument);
      return area[op](argument);
    }]));
    const sync = createMemoryStorageArea({}, syncOptions);
    const local = createMemoryStorageArea(initialLocal, localOptions);
    const pictures = createIconPictureStore(wrap("local", local));
    let id = 0;
    const store = createWidgetsStore(wrap("sync", sync), { now: () => NOW });
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `new-${++id}`, pictures });
    // the stored grid before the import, at stored cells
    const put = async (items) => {
      await createWidgetsStore(sync).setState({ version: 3, items: items.map((item, i) => ({ grid: g(i % 8 - 4, Math.floor(i / 8)), ...item })), createdAt: NOW, updatedAt: NOW });
    };
    const meta = async () => (await sync.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
    const tiles = async () => Object.fromEntries(
      Object.entries(await sync.get(null)).filter(([key]) => key.startsWith("quietTabWidget:")).map(([key, item]) => [key.slice("quietTabWidget:".length), item])
    );
    const kept = async () => Object.keys(await local.get(null)).filter((key) => key.startsWith("quietTabIcon:")).sort();
    const start = () => { log.length = 0; sets.length = 0; };
    return { log, sets, fail, sync, local, pictures, store, service, put, meta, tiles, kept, start };
  }

  describe("replaceGrid", () => {
    it("writes tiles, order, city and null for the old keys in one set, and removes them after it", async () => {
      const r = rig();
      await r.put([link("old1"), link("old2"), ...system()]);
      await r.sync.set({ [CITY_KEY]: tbilisi });
      r.start();
      const berlin = { ...tbilisi, name: "Berlin", country: "Germany", latitude: 52.5, longitude: 13.4 };
      const { state, cityChanged } = await r.service.replaceGrid(file([link("n1", { grid: g(0, 0) }), ...system()], berlin));
      assert.equal(cityChanged, true);
      assert.deepEqual(r.log, ["sync.set", "sync.remove"]);
      assert.deepEqual([r.sets[0][itemKey("old1")], r.sets[0][itemKey("old2")], r.sets[0][CITY_KEY]], [null, null, berlin]);
      assert.deepEqual(r.sets[0][WIDGETS_META_KEY].order, ["n1", ...ENSURED_IDS]);
      assert.deepEqual(Object.keys(await r.tiles()).sort(), ["n1", ...ENSURED_IDS].sort());
      assert.deepEqual(state, await r.store.getState());
    });

    it("keeps the order of the file over the same ids in another order", async () => {
      const r = rig();
      const [a, b, c] = ["a", "b", "c"].map((id, i) => link(id, { grid: g(i, 0) }));
      await r.put([a, b, c, ...system()]);
      const { state } = await r.service.replaceGrid(file([c, ...system(), a, b]));
      assert.deepEqual((await r.meta()).order, ["c", ...ENSURED_IDS, "a", "b"]);
      assert.deepEqual(state.items.map((item) => item.id), ["c", ...ENSURED_IDS, "a", "b"]);
    });

    it("keeps the stored places whatever their width, moves overlaps apart, gives a free place to a tile without one, and new ids to links without one", async () => {
      const r = rig();
      const items = [link("far", { grid: g(-900, 0) }), link("right", { grid: g(700, -5, 2, 2) }), link("over", { grid: g(700, -5) }),
        link("x", { id: null }), ...system()];
      const content = file(items);
      const { state } = await r.service.replaceGrid(content);
      const grids = storedGridsOf(state);
      assert.deepEqual([grids.far, grids.right], [g(-900, 0), g(700, -5, 2, 2)]);
      assert.deepEqual(grids.over, g(702, -5));
      assert.deepEqual(grids["new-1"], g(0, -5)); // nearest to the center line, ties to the right
      assert.equal(content.items[3].id, null, "the file is not changed");
    });

    it("adds the system and weather tiles the file lacks in the same set, weather shown, after the tiles of the file", async () => {
      const r = rig();
      await r.put([link("old")]);
      r.start();
      const hidden = metric("weather:uv", { enabled: false, grid: g(1, 2) });
      await r.service.replaceGrid(file([hidden, link("n1", { grid: g(0, 5) })]));
      assert.deepEqual(r.log, ["sync.set", "sync.remove"]);
      const added = ["weather:temperature", "weather:precipitation", "weather:airQuality", "chrome:edit", "chrome:add", "chrome:settings"];
      assert.deepEqual(r.sets[0][WIDGETS_META_KEY].order, ["weather:uv", "n1", ...added]);
      assert.deepEqual(r.sets[0][itemKey("weather:uv")], hidden);
      assert.deepEqual(r.sets[0][itemKey("weather:temperature")], { id: "weather:temperature", type: "weather-metric", enabled: true, grid: r.sets[0][itemKey("weather:temperature")].grid });
      assert.equal(r.sets[0][itemKey("chrome:edit")].role, "edit");
      // their usual place: one block of 8 cells, the first row with room from the top of the grid (the link at row 5; the hidden tile takes none)
      assert.ok(added.every((id) => r.sets[0][itemKey(id)].grid.y === 6));
    });

    it("says whether the city of the file differs from the stored one by name, country or place", async () => {
      const changed = async (stored, city, broken) => {
        const r = rig();
        await r.put([link("old")]);
        if (stored) await r.sync.set({ [CITY_KEY]: stored });
        if (broken) r.fail["sync.get"] = (key) => key === CITY_KEY;
        const { cityChanged } = await r.service.replaceGrid(file([link("n1")], city));
        return [cityChanged, (await r.sync.get(CITY_KEY))[CITY_KEY] ?? null];
      };
      assert.deepEqual(await changed(tbilisi, { ...tbilisi }), [false, tbilisi]);
      for (const other of [{ name: "Batumi" }, { country: "USA" }, { latitude: 40 }, { longitude: 40 }]) {
        assert.equal((await changed(tbilisi, { ...tbilisi, ...other }))[0], true, JSON.stringify(other));
      }
      assert.equal((await changed(null, tbilisi))[0], true);
      assert.deepEqual(await changed(tbilisi, null), [false, tbilisi]);
      assert.equal((await changed(tbilisi, { ...tbilisi }, true))[0], true, "the stored city cannot be read");
    });

    it("a refused set changes nothing: the grid, the city and the pictures", async () => {
      const r = rig({ local: { [keyOf(A)]: { name: "a", data: DATA } } });
      await r.put([link("old", { iconUpload: A })]);
      await r.sync.set({ [CITY_KEY]: tbilisi });
      const before = [await r.sync.get(null), await r.local.get(null)];
      r.fail["sync.set"] = true;
      await assert.rejects(r.service.replaceGrid(file([link("n1")], { ...tbilisi, name: "Berlin" })), { message: SYNC_ERROR });
      assert.deepEqual([await r.sync.get(null), await r.local.get(null)], before);
    });

    it("a grid that cannot be read before the write stops it", async () => {
      const r = rig();
      await r.put([link("old")]);
      const before = await r.sync.get(null);
      r.fail["sync.get"] = true;
      await assert.rejects(r.service.replaceGrid(file([link("n1")])), /sync.get refused/);
      r.fail["sync.get"] = false;
      assert.deepEqual(await r.sync.get(null), before);
    });

    it("is silent when the old keys cannot be removed; the next read is whole and the next one works", async () => {
      const r = rig();
      await r.put([link("old"), ...system()]);
      r.fail["sync.remove"] = true;
      const { state } = await r.service.replaceGrid(file([link("n1"), ...system()]));
      assert.deepEqual(await r.store.getState(), state);
      r.fail["sync.remove"] = false;
      await r.service.replaceGrid(file([link("n2"), ...system()]));
      assert.deepEqual((await r.meta()).order, ["n2", ...ENSURED_IDS]);
    });

    it("replaces 200 links that take more than half of the sync area by 200 others of that weight", async () => {
      const heavy = (prefix) => Array.from({ length: 200 }, (_, i) => link(`${prefix}${i}`, { url: `https://${prefix}${i}.example/${"p".repeat(60)}`, grid: g(i % 8 - 4, Math.floor(i / 8)) }));
      const r = rig({ syncOptions: { quotaBytes: 102_400, quotaBytesPerItem: 8192 } });
      await r.put(heavy("o"));
      assert.ok(new TextEncoder().encode(JSON.stringify(await r.sync.get(null))).length > 51_200);
      await r.service.replaceGrid(file(heavy("n")));
      assert.equal(Object.keys(await r.tiles()).filter((id) => id.startsWith("n")).length, 200);
      assert.equal(Object.keys(await r.tiles()).length, 207);
    });

    it("replaces a link that is on its way too", async () => {
      const r = rig();
      await r.put([link("a"), link("late"), ...system()]);
      await r.sync.remove(itemKey("late"));
      await r.service.replaceGrid(file([link("n1"), ...system()]));
      assert.deepEqual((await r.meta()).order, ["n1", ...ENSURED_IDS]);
    });

    it("removes the pictures no new link uses, keeps and reads those that are used", async () => {
      const r = rig({ local: { [keyOf(A)]: { name: "a", data: DATA }, [keyOf(B)]: { name: "b", data: DATA } } });
      await r.put([link("old", { iconUpload: A })]);
      r.start();
      await r.service.replaceGrid(file([link("n1", { iconUpload: B })]));
      assert.deepEqual(await r.kept(), [keyOf(B)]);
      assert.deepEqual(r.pictures.get(B), { name: "b", data: DATA });
      assert.deepEqual(r.log, ["sync.set", "sync.remove", "local.remove"]);
    });

    it("happens whatever this computer's storage does", async () => {
      const r = rig({ local: { [keyOf(A)]: { name: "a", data: DATA } } });
      await r.put([link("old", { iconUpload: A })]);
      r.fail["local.get"] = r.fail["local.set"] = r.fail["local.remove"] = true;
      const { state } = await r.service.replaceGrid(file([link("n1", { iconUpload: B })]));
      assert.equal(state.items[0].id, "n1");
    });

    it("happens although the marks in use cannot be read from sync after the write", async () => {
      const r = rig({ local: { [keyOf(A)]: { name: "a", data: DATA } } });
      await r.put([link("old", { iconUpload: A })]);
      let refused = 0;
      r.fail["sync.get"] = (key) => key === null && ++refused > 0;
      const { state } = await r.service.replaceGrid(file([link("n1")]));
      assert.equal(refused, 1);
      assert.equal(state.items[0].id, "n1");
      assert.deepEqual(await r.kept(), [keyOf(A)], "nothing is removed while the marks are not known");
    });

    it("never writes over a newer or unreadable grid", async () => {
      for (const meta of [{ version: 4 }, { version: 3, order: "bad" }]) {
        const r = rig();
        await r.sync.set({ [WIDGETS_META_KEY]: meta });
        r.start();
        await assert.rejects(r.service.replaceGrid(file([link("n1")])));
        await assert.rejects(r.service.addMissing(file([link("n1")]), COLS));
        assert.deepEqual(r.log, []);
      }
    });

    // Decision 8: with ids of 32 characters the meta key holds all of them on their way, and an edit passes.
    it("after it, a system tile moves while all 200 links are still on their way", async () => {
      const r = rig({ syncOptions: { quotaBytesPerItem: 8192 } });
      const links = Array.from({ length: 200 }, (_, i) => link(String(i).padStart(32, "a"), { url: "https://a.example/", domain: "a.example", grid: g(i % 8 - 4, Math.floor(i / 8) + 1) }));
      await r.service.replaceGrid(file(links));
      await r.sync.remove(links.map((item) => itemKey(item.id)));
      await r.service.moveWidget("chrome:settings", { x: 0, y: 40 }, { ...COLS, rowOffset: 0, viewportRows: 60 });
      const meta = await r.meta();
      assert.equal(meta.late.length, 200);
      assert.ok(new TextEncoder().encode(WIDGETS_META_KEY + JSON.stringify(meta)).length <= 8192);
      assert.equal((await r.tiles())["chrome:settings"].grid.y, 40);
    });
  });

  describe("addMissing", () => {
    const at = (url) => ({ url: `https://${url}/`, domain: url });

    it("adds what the grid lacks by address, both of one address, with free ids kept and the sizes of the file", async () => {
      const r = rig();
      await r.put([link("a", { grid: g(-4, 0) }), link("taken", { grid: g(-3, 0) }), link("way", { grid: g(-2, 0) }), ...system()]);
      await r.sync.remove(itemKey("way"));
      const before = await r.tiles();
      const content = file([
        link("x1", { ...at("a.example"), label: "another name", grid: g(3, 3) }),
        link("way", { ...at("w.example") }),
        link("taken", { ...at("t.example"), grid: g(-4, 0, 2, 2) }),
        link("free", { ...at("twice.example") }),
        link("free2", { ...at("twice.example"), id: null })
      ]);
      const answer = await r.service.addMissing(content, COLS);
      assert.deepEqual([answer.here, answer.over, answer.missing.map((item) => item.url)],
        [2, 0, ["https://t.example/", "https://twice.example/", "https://twice.example/"]]);
      const added = answer.state.items.slice(-3);
      assert.deepEqual(added.map((item) => item.id), ["new-1", "free", "new-2"]);
      assert.deepEqual([added[0].grid.w, added[0].grid.h, added[0].label], [2, 2, "taken"]);
      const tiles = await r.tiles();
      for (const id of Object.keys(before)) assert.deepEqual(tiles[id], before[id], id);
      assert.deepEqual((await r.meta()).order, ["a", "taken", "way", ...ENSURED_IDS, "new-1", "free", "new-2"]);
    });

    // Stored cells, by the rule of Add link: nearest to the center line, ties to the right. The places of the file are not used.
    it("gives the added links free places of their sizes, not those of the file", async () => {
      const r = rig();
      await r.put([link("a", { grid: g(0, 0) }), ...system()]);
      const content = file([link("p", { grid: g(3, 3) }), link("q", { grid: g(3, 3, 2, 1) }), link("s", { grid: g(3, 3) })]);
      await r.service.addMissing(content, COLS);
      const tiles = await r.tiles();
      assert.deepEqual([tiles.p.grid, tiles.q.grid, tiles.s.grid], [g(-1, 0), g(1, 0, 2, 1), g(-2, 0)]);
    });

    it("on a narrow window the added links overlap neither each other nor the grid", async () => {
      const r = rig();
      await r.put([link("a", { grid: g(-1, 0) })]);
      await r.service.addMissing(file([link("p", { grid: g(3, 3, 2, 1) }), link("q"), link("s")]), { columns: 4 });
      const tiles = await r.tiles();
      assert.deepEqual([tiles.a.grid, tiles.p.grid, tiles.q.grid, tiles.s.grid], [g(-1, 0), g(0, 0, 2, 1), g(-2, 0), g(0, 1)]);
    });

    it("stops at 200 links, those on their way counted", async () => {
      const r = rig();
      const links = Array.from({ length: 198 }, (_, i) => link(`g${i}`));
      await r.put([...links, ...system().map((item) => ({ ...item, grid: { ...item.grid, y: 30 } }))]);
      await r.sync.remove([itemKey("g0"), itemKey("g1"), itemKey("chrome:add")]);
      const content = file(Array.from({ length: 5 }, (_, i) => link(`f${i}`)));
      const answer = await r.service.addMissing(content, COLS);
      assert.deepEqual([answer.missing.map((item) => item.id), answer.over, answer.here], [["f0", "f1"], 3, 0]);
      r.start();
      const full = await r.service.addMissing(file([link("f5"), link("f6")]), COLS);
      assert.deepEqual([full.missing, full.over, r.log], [[], 2, []]);
    });

    it("writes nothing when there is nothing new, and reads the grid once", async () => {
      const r = rig();
      await r.put([link("a"), ...system()]);
      r.start();
      let reads = 0;
      r.fail["sync.get"] = (key) => Array.isArray(key) && ++reads > 1;
      const answer = await r.service.addMissing(file([link("a")]), COLS);
      assert.deepEqual([answer.missing, answer.here, r.log], [[], 1, []]);
      assert.equal(answer.state.items.length, 8);
    });

    it("with `counted` it stops at the first link for which Chrome Sync has no room, also when a shorter one follows", async () => {
      const r = rig({ syncOptions: { quotaBytes: 102400 } });
      await r.put([link("a"), ...system()]);
      await r.sync.set({ filler: "x".repeat(102400 - 3000 - 3000 - (await r.sync.getBytesInUse(null))) });
      const content = file([...Array.from({ length: 4 }, (_, i) => link(`f${i}`)), link("long", { url: `https://long.example/${"p".repeat(1900)}` }), link("short")]);
      const answer = await r.service.addMissing({ ...content, counted: true }, COLS);
      assert.deepEqual([answer.missing.map((item) => item.id), answer.over, answer.full], [["f0", "f1", "f2", "f3"], 2, true]);
      const free = 102400 - (await r.sync.getBytesInUse(null));
      assert.ok(free >= 3000 && free < 6000, String(free));
    });

    it("with `counted` the 200 links may end first, and that is said", async () => {
      const r = rig();
      await r.put([...Array.from({ length: 198 }, (_, i) => link(`g${i}`)), ...system().map((item) => ({ ...item, grid: { ...item.grid, y: 30 } }))]);
      const answer = await r.service.addMissing({ ...file([link("x"), link("y"), link("z")]), counted: true }, COLS);
      assert.deepEqual([answer.missing.map((item) => item.id), answer.over, answer.full], [["x", "y"], 1, false]);
    });

    it("without `counted`, as a grid file, the room is not asked for", async () => {
      const r = rig();
      await r.put([link("a"), ...system()]);
      r.fail["sync.getBytesInUse"] = true;
      const answer = await r.service.addMissing(file([link("b")]), COLS);
      assert.deepEqual([answer.missing.length, answer.full], [1, false]);
      await assert.rejects(r.service.addMissing({ ...file([link("c")]), counted: true }, COLS));
    });

    it("missingLinks counts without writing", () => {
      const state = { items: [link("a")], waiting: ["way", "chrome:add"] };
      const plan = missingLinks(state, [link("a"), link("way"), link("b"), link("b", { id: "c" })]);
      assert.deepEqual([plan.missing.map((item) => item.id), plan.here, plan.over], [["b", "c"], 2, 0]);
    });
  });

  describe("one hold of the lock at a time", () => {
    // Holds the first write of `area` until `release()`; `reached` resolves when it has been asked for.
    function holdFirstSet(area) {
      const set = area.set.bind(area);
      let release;
      let arrive;
      const gate = new Promise((resolve) => { release = resolve; });
      const reached = new Promise((resolve) => { arrive = resolve; });
      area.set = async (values) => {
        area.set = set;
        arrive();
        await gate;
        return set(values);
      };
      return { reached, release };
    }
    const settle = async () => { for (let i = 0; i < 20; i += 1) await new Promise(setImmediate); };

    it("a replacement waits for an edit in flight, which cannot bring the old grid back over it", async () => {
      const r = rig();
      await r.put([link("old"), ...system()]);
      const held = holdFirstSet(r.sync);
      const edit = r.service.updateFavorite("old", { label: "Edited" }, COLS);
      await held.reached;
      const replace = r.service.replaceGrid(file([link("n1"), ...system()]));
      await settle();
      held.release();
      await Promise.all([edit, replace]);
      assert.deepEqual((await r.meta()).order, ["n1", ...ENSURED_IDS]);
      assert.deepEqual(Object.keys(await r.tiles()).sort(), ["n1", ...ENSURED_IDS].sort());
    });

    it("a deletion waits for the pictures being written, so no picture is left without its link", async () => {
      const r = rig();
      await r.put([link("l0", { iconUpload: A }), ...system()]);
      const held = holdFirstSet(r.local);
      const restore = r.service.restorePictures(images(A), redraw, [link("l0", { iconUpload: A })]);
      await held.reached;
      const removal = r.service.deleteFavorite("l0", COLS);
      await settle();
      held.release();
      const [result] = await Promise.all([restore, removal]);
      assert.deepEqual(result, { added: 1, present: 1, lost: 0 });
      assert.deepEqual(await r.kept(), []);
    });
  });

  describe("restorePictures", () => {
    const linked = (...marks) => marks.map((iconUpload, i) => link(`l${i}`, { iconUpload }));
    const puts = (r) => r.log.filter((entry) => entry === "local.set").length;

    it("stores what a stored link uses and this computer lacks, under any icon", async () => {
      const r = rig({ local: { [keyOf(A)]: { name: "mine", data: DATA } } });
      const modes = ["custom", "favicon", "letter", "emoji"];
      const items = [A, B, C, "dddddddddddddddd"].map((iconUpload, i) => link(`l${i}`, { iconUpload, iconMode: modes[i] }));
      await r.put(items);
      const result = await r.service.restorePictures(images(A, B, C, "dddddddddddddddd", UNUSED), redraw, items);
      assert.deepEqual(result, { added: 3, present: 4, lost: 0 });
      assert.deepEqual((await r.local.get(keyOf(B)))[keyOf(B)], { name: "b.png", data: DATA });
      assert.deepEqual((await r.local.get(keyOf(A)))[keyOf(A)].name, "mine");
      assert.equal((await r.kept()).includes(keyOf(UNUSED)), false);
      assert.deepEqual(r.pictures.get(C), { name: "c.png", data: DATA });
      assert.deepEqual(await r.service.restorePictures(images(A, B, C), redraw, items), { added: 0, present: 3, lost: 0 });
    });

    it("brings nothing back for a link that was deleted or got another picture meanwhile", async () => {
      const r = rig();
      await r.put(linked(A));
      assert.deepEqual(await r.service.restorePictures(images(A, B), redraw, linked(A, B)), { added: 1, present: 1, lost: 0 });
      assert.deepEqual(await r.kept(), [keyOf(A)]);
    });

    it("asks the storage, not the memory of the page", async () => {
      const r = rig({ local: { [keyOf(A)]: { name: "a", data: DATA } } });
      await r.put(linked(A));
      await r.pictures.load(linked(A));
      await r.local.remove(keyOf(A));
      assert.deepEqual(await r.service.restorePictures(images(A), redraw, linked(A)), { added: 1, present: 1, lost: 0 });
      assert.deepEqual(await r.kept(), [keyOf(A)]);
    });

    it("counts a picture that cannot be drawn or stored and goes on", async () => {
      for (const at of ["redraw", "put"]) {
        const r = rig();
        await r.put(linked(A, B, C));
        r.fail["local.set"] = (values) => at === "put" && Object.hasOwn(values, keyOf(B));
        const draw = async (picture) => {
          if (at === "redraw" && picture.name === "b.png") throw new Error("broken");
          return picture;
        };
        assert.deepEqual(await r.service.restorePictures(images(A, B, C), draw, linked(A, B, C)), { added: 2, present: 2, lost: 1 }, at);
        assert.deepEqual(await r.kept(), [keyOf(A), keyOf(C)]);
      }
    });

    it("on a refused write removes unused pictures and tries once more", async () => {
      const r = rig({ local: { [keyOf(UNUSED)]: { name: "u", data: DATA } } });
      await r.put(linked(A, B, C));
      let full = true;
      r.fail["local.set"] = () => full;
      r.fail["local.remove"] = () => (full = false);
      assert.deepEqual(await r.service.restorePictures(images(A, B, C), redraw, linked(A, B, C)), { added: 3, present: 3, lost: 0 });
      assert.deepEqual(await r.kept(), [keyOf(A), keyOf(B), keyOf(C)]);
    });

    it("tries again once in the whole import, not once a picture", async () => {
      const r = rig();
      await r.put(linked(A, B, C));
      r.start();
      r.fail["local.set"] = true;
      assert.deepEqual(await r.service.restorePictures(images(A, B, C), redraw, linked(A, B, C)), { added: 0, present: 0, lost: 3 });
      assert.equal(puts(r), 4);
    });

    it("cuts the name of a picture to 255 characters and never splits a pair", async () => {
      for (const [name, stored] of [["n".repeat(255), "n".repeat(255)], ["n".repeat(256), "n".repeat(255)], [`${"n".repeat(254)}\u{1F600}`, "n".repeat(254)]]) {
        const r = rig();
        await r.put(linked(A));
        await r.service.restorePictures(new Map([[A, { name, data: DATA }]]), redraw, linked(A));
        assert.equal((await r.local.get(keyOf(A)))[keyOf(A)].name, stored, String(name.length));
      }
    });

    it("never fails after the links are written: what cannot be checked or stored is counted", async () => {
      for (const faults of [["local.get"], ["sync.get"], ["local.set"], ["local.get", "local.set", "local.remove", "sync.get"]]) {
        const r = rig();
        await r.put(linked(A, B, C));
        r.start();
        for (const fault of faults) r.fail[fault] = true;
        assert.deepEqual(await r.service.restorePictures(images(A, B, C), redraw, linked(A, B, C)), { added: 0, present: 0, lost: 3 }, faults.join());
        if (faults[0] !== "local.set") assert.deepEqual(r.log, [], faults.join());
      }
    });

    it("writes nothing while the grid cannot be written", async () => {
      const r = rig();
      await r.sync.set({ [WIDGETS_META_KEY]: { version: 4 } });
      r.start();
      assert.deepEqual(await r.service.restorePictures(images(A), redraw, linked(A)), { added: 0, present: 0, lost: 1 });
      assert.deepEqual(r.log, []);
    });
  });
});
