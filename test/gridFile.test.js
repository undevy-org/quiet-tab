import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { GRID_FILE_MAX_BYTES, GridFileError, gridFileName, isStarterGrid, readGridFile, writeGridFile } from "../src/gridFile.js";
import { fallbackColorForDomain } from "../src/favoriteColor.js";
import { ONBOARDING_STARTER_LINKS } from "../src/onboardingStarters.js";
import { checkedStarterInputs } from "../src/onboardingWizard.js";
import { createWidgetsService } from "../src/widgetsService.js";
import { WIDGETS_META_KEY, createWidgetsStore, ensureWidgetsLayout, widgetItemStorageKey } from "../src/widgetsStore.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";

const NOW = "2026-12-25T10:00:00.000Z";
const MARK = "0123456789abcdef";
const MARK_2 = "fedcba9876543210";
const WEBP = "data:image/webp;base64,UklGRg==";
const NOT_OURS = "This isn't a Quiet Tab grid file.";
const NEWER = "This file was made by a newer version of Quiet Tab. Update Quiet Tab to import it.";
const NO_LINKS = "There are no links in this file.";
const DEEP = "[".repeat(100000) + "]".repeat(100000);

const link = (id, extra = {}) => ({
  id,
  type: "favorite",
  url: `https://example.com/${id}`,
  label: "Name",
  domain: "example.com",
  iconMode: "favicon",
  customIconUrl: null,
  backgroundColor: "#24292f",
  backgroundColorSource: "none",
  createdAt: NOW,
  updatedAt: NOW,
  grid: { x: 0, y: 0, w: 2, h: 1 },
  ...extra
});
const weather = (extra = {}) => ({ id: "weather:uv", type: "weather-metric", enabled: true, grid: { x: 0, y: 1, w: 1, h: 1 }, ...extra });
const chrome = (extra = {}) => ({ id: "chrome:add", type: "chrome", role: "add", grid: { x: 1, y: 1, w: 1, h: 1 }, ...extra });
const city = (extra = {}) => ({ version: 1, name: "Tbilisi", country: "Georgia", latitude: 41.7, longitude: 44.8, ...extra });
const file = (items, extra = {}) => JSON.stringify({ app: "quiet-tab", format: 1, exportedAt: NOW, items, city: null, images: {}, ...extra });
const read = (items, extra) => readGridFile(file(items, extra));
// The one tile under test next to a good link: what is read of it.
const readOne = (tile) => read([link("good"), tile]).items.slice(1);
const refuses = (text, message) => assert.throws(() => readGridFile(text), (error) => error instanceof GridFileError && error.message === message);
// The text with `"@"` replaced by 100,000 nested arrays.
const deep = (value) => JSON.stringify(value).replaceAll('"@"', DEEP);
// As Chrome counts a value of sync: UTF-8, `<` and the two line separators as six bytes.
const chromeBytes = (value) => Buffer.byteLength(JSON.stringify(value).replace(/[<\u2028\u2029]/g, "\\u003c"));

const FULL_LINK = link("full", {
  iconMode: "emoji",
  emoji: "\u{1F680}",
  customIconUrl: "https://example.com/icon.png",
  iconUpload: MARK,
  backgroundColorSource: "manual",
  manualColor: "#0969da",
  showName: false,
  showLink: false,
  textAlign: "left",
  grid: { x: -3, y: 2, w: 2, h: 2 }
});
const FULL_WEATHER = weather({ enabled: false, showCity: false, textAlign: "right" });
const FULL_CHROME = chrome();

describe("gridFile: there and back", () => {
  it("keeps every field of each kind of tile, the order of the tiles, the city and the pictures", () => {
    const items = [FULL_CHROME, FULL_LINK, FULL_WEATHER, link("two", { iconUpload: MARK })];
    const images = new Map([[MARK, { name: "photo.png", data: WEBP }]]);
    const result = readGridFile(writeGridFile({ items, city: city(), images, now: new Date(NOW) }));
    assert.deepEqual(result.items, items);
    assert.deepEqual(result.links, [FULL_LINK, items[3]]);
    assert.equal(result.links[0], result.items[1], "the same objects as in items");
    assert.deepEqual(result.city, city());
    assert.deepEqual(result.images, images);
    assert.equal(result.skipped, 0);
  });

  it("names every field the validators of the storage know (AS-GBK-27)", () => {
    const source = readFileSync(new URL("../src/widgetsStore.js", import.meta.url), "utf8");
    const validators = source.slice(source.indexOf("function isHttpUrl"), source.indexOf("// Reads and writes use the signed grid check"));
    const listed = [...validators.matchAll(/(?:requiredFields = |hasOwnFields\(value, )\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"(\w+)"/g)].map((n) => n[1]));
    const read = [...validators.matchAll(/value\.(\w+)|isOptionalBoolean\(value, "(\w+)"\)/g)].map((m) => m[1] ?? m[2]);
    const known = new Set([...listed, ...read, "grid"]);
    const covered = new Set([FULL_LINK, FULL_WEATHER, FULL_CHROME].flatMap(Object.keys));
    assert.ok(known.size >= 19, [...known].join());
    assert.deepEqual([...known].filter((field) => !covered.has(field)), []);
  });

  it("writes only known fields, app, format and the time, and only pictures that links use", () => {
    const written = JSON.parse(
      writeGridFile({
        items: [link("a", { iconUpload: MARK, late: true, other: 1 }), weather({ url: "https://x.com/" }), chrome({ label: "x" })],
        city: { ...city(), other: 1 },
        images: new Map([[MARK, { name: "a.png", data: WEBP, other: 1 }], [MARK_2, { name: "b.png", data: WEBP }]]),
        now: new Date(NOW)
      })
    );
    assert.deepEqual(written, {
      app: "quiet-tab",
      format: 1,
      exportedAt: NOW,
      items: [link("a", { iconUpload: MARK }), weather(), chrome()],
      city: city(),
      images: { [MARK]: { name: "a.png", data: WEBP } }
    });
    assert.equal(JSON.parse(writeGridFile({ items: [link("a")], city: null, images: new Map(), now: new Date(NOW) })).city, null);
  });

  it("names the file by the local date", () => {
    assert.equal(gridFileName(new Date(2026, 11, 25, 23, 50)), "quiet-tab-grid-2026-12-25.json");
    assert.equal(gridFileName(new Date(2027, 0, 5, 0, 10)), "quiet-tab-grid-2027-01-05.json");
  });

  it("limits the file to 12 MB", () => {
    assert.equal(GRID_FILE_MAX_BYTES, 12582912);
  });
});

describe("gridFile: files that are not ours (AS-GBK-09)", () => {
  it("refuses what is not our file", () => {
    for (const text of ["", "\u0089PNG", "[]", "{}", "null", "1", '"quiet-tab"', '{"app":"quiet-tab"}', '{"format":1,"items":[]}', file({}), file(undefined)]) refuses(text, NOT_OURS);
    for (const format of [0, "1", "2", 1.5, null, [2]]) refuses(file([link("a")], { format }), NOT_OURS);
    refuses(file([link("a")], { app: "other" }), NOT_OURS);
    refuses(deep({ app: "quiet-tab", format: "@", items: [] }), NOT_OURS);
  });

  it("tells a newer format from a foreign file", () => {
    refuses(file([link("a")], { format: 2 }), NEWER);
    refuses('{"app":"quiet-tab","format":2}', NEWER);
  });

  it("refuses a file without a link that can be read", () => {
    refuses(file([]), NO_LINKS);
    refuses(file([weather(), chrome(), link("a", { url: "javascript:alert(1)" })], { city: city() }), NO_LINKS);
  });
});

describe("gridFile: a hostile file (AS-GBK-10)", () => {
  it("takes links with http and https only, and counts the others", () => {
    const bad = ["javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", "", 5].map((url, i) => link(`bad${i}`, { url }));
    const result = read([link("good"), ...bad, link("plain", { url: "http://example.com/" })]);
    assert.deepEqual(result.links.map((l) => l.id), ["good", "plain"]);
    assert.equal(result.skipped, 5);
  });

  it("takes the address of the icon by the same rule", () => {
    assert.deepEqual(readOne(link("a", { customIconUrl: "javascript:alert(1)" })), []);
    assert.deepEqual(readOne(link("a", { customIconUrl: 5 })), []);
    assert.equal(readOne(link("a", { customIconUrl: "" }))[0].customIconUrl, null);
  });

  it("makes the address and the domain from the address of the file", () => {
    const [tile] = readOne(link("a", { url: "https://evil.example/", domain: "google.com" }));
    assert.equal(tile.url, "https://evil.example/");
    assert.equal(tile.domain, "evil.example");
  });

  it("keeps a name with markup as text", () => {
    assert.equal(readOne(link("a", { label: "<img onerror=alert(1)>" }))[0].label, "<img onerror=alert(1)>");
  });

  it("takes from each kind of tile only its own fields", () => {
    const foreign = { url: "javascript:alert(1)", customIconUrl: "javascript:alert(2)", iconUpload: MARK, label: "x", other: 1 };
    assert.deepEqual(readOne(weather(foreign)), [weather()]);
    assert.deepEqual(readOne(chrome(foreign)), [chrome()]);
    assert.deepEqual(readOne(link("a", { role: "edit", enabled: false, showCity: false, other: 1 })), [link("a")]);
  });

  it("counts an unreadable link, not an unreadable weather or system tile", () => {
    const result = read([link("good"), weather({ enabled: 1 }), chrome({ role: "edit" }), { type: "other" }, null, 7, "x", []]);
    assert.deepEqual(result.items.map((i) => i.id), ["good"]);
    assert.equal(result.skipped, 5);
  });

  it("takes a name of 100 code points and refuses 101, emoji too", () => {
    for (const unit of ["a", "\u{1F600}"]) {
      assert.equal(readOne(link("a", { label: unit.repeat(100) })).length, 1);
      assert.equal(readOne(link("a", { label: unit.repeat(101) })).length, 0);
    }
  });

  it("takes a city of 8000 bytes in Chrome sync and ignores one of 8001", () => {
    const base = chromeBytes(city({ name: "" }));
    for (const [unit, size] of [["a", 1], ["\u044f", 2], ["<", 6], ["\u2028", 6]]) {
      const units = Math.floor((8000 - base) / size);
      const name = unit.repeat(units) + "a".repeat(8000 - base - units * size);
      assert.equal(chromeBytes(city({ name })), 8000);
      assert.equal(read([link("a")], { city: city({ name }) }).city.name, name);
      assert.equal(read([link("a")], { city: city({ name: `${name}a` }) }).city, null, `${unit} 8001`);
    }
    assert.equal(read([link("a")], { city: city({ name: "<".repeat(2700) }) }).city, null);
  });

  it("refuses a link over 8000 bytes", () => {
    const padded = (n) => link("a", { createdAt: `Jan 1 2026 (${"<".repeat(100)}${"a".repeat(n)})` });
    const fit = 8000 - chromeBytes(padded(0));
    assert.equal(readOne(padded(fit)).length, 1);
    assert.equal(readOne(padded(fit + 1)).length, 0);
    assert.equal(readOne(padded(9000)).length, 0);
  });

  it("keeps an id of 32 characters and replaces any other form", () => {
    for (const id of ["a".repeat(32), "A-z_09", "__proto__"]) assert.equal(readOne(link(id))[0].id, id);
    for (const id of ["a".repeat(33), "a".repeat(10000), "", "a b", "a.b", "weather:uv", "chrome:add", "\u044f"]) {
      const result = read([link("good"), link("x", { id })]);
      assert.equal(result.links.length, 2, id.slice(0, 40));
      assert.equal(result.links[1].id, null, id.slice(0, 40));
      assert.equal(result.skipped, 0);
    }
    assert.deepEqual(readOne(link("x", { id: 5 })), []);
    assert.equal({}.url, undefined);
  });

  it("gives the second link of one id a new one", () => {
    const result = read([link("a"), link("a", { label: "Other" }), link("a")]);
    assert.deepEqual(result.links.map((l) => l.id), ["a", null, null]);
  });

  it("takes the first of two weather or system tiles with one id", () => {
    const result = read([weather({ enabled: false }), link("a"), weather(), chrome(), chrome({ grid: { x: 5, y: 5, w: 1, h: 1 } })]);
    assert.deepEqual(result.items, [weather({ enabled: false }), link("a"), chrome()]);
    assert.equal(result.skipped, 0);
  });

  it("keeps two links with one address", () => {
    assert.equal(read([link("a"), link("b", { url: "https://example.com/a" })]).links.length, 2);
  });

  it("takes from grid x, y, w and h only, within 1000 cells of the center", () => {
    const grid = (patch) => readOne(link("a", { grid: { x: 0, y: 0, w: 1, h: 1, ...patch } }))[0].grid;
    assert.deepEqual(grid({ z: 1 }), { x: 0, y: 0, w: 1, h: 1 });
    for (const axis of ["x", "y"]) {
      for (const at of [1000, -1000]) assert.equal(grid({ [axis]: at })[axis], at);
      for (const at of [1001, -1001, 1e9, 0.5, "1"]) assert.equal(grid({ [axis]: at }), undefined, `${axis} ${at}`);
    }
    for (const size of [0, 3, 99]) {
      assert.equal(grid({ w: size }), undefined);
      assert.equal(grid({ h: size }), undefined);
    }
    assert.equal(readOne(chrome({ grid: { x: 0, y: 0, w: 2, h: 1 } }))[0].grid, undefined);
  });

  it("ignores a city outside the ranges or of the wrong kind", () => {
    const cityOf = (value) => read([link("a")], { city: value }).city;
    assert.deepEqual(cityOf(city({ latitude: -90, longitude: 180, other: 1 })), city({ latitude: -90, longitude: 180 }));
    for (const value of [city({ latitude: 500 }), city({ latitude: -90.1 }), city({ longitude: 180.1 }), city({ name: " " }), city({ version: 2 }), "Berlin", [], null]) {
      assert.equal(cityOf(value), null, JSON.stringify(value));
    }
  });

  it("takes a picture only as WebP text with a name, under a mark that a link uses", () => {
    const marks = Array.from({ length: 8 }, (_, i) => String(i).repeat(16));
    const images = {
      [marks[0]]: { name: "a.png", data: WEBP, other: 1 },
      [marks[1]]: { name: "a.svg", data: "data:image/svg+xml;base64,PHN2Zz4=" },
      [marks[2]]: { name: "a.webp", data: "https://evil.example/a.webp" },
      [marks[3]]: { name: 5, data: WEBP },
      [marks[4]]: { name: "a.webp" },
      [marks[5]]: null,
      [marks[6]]: { name: "a".repeat(300), data: `${WEBP}broken` },
      [marks[7]]: { name: "unused.png", data: WEBP },
      NOTAMARK: { name: "a.png", data: WEBP }
    };
    const links = marks.slice(0, 7).map((mark, i) => link(`l${i}`, { iconUpload: mark }));
    const result = read([...links, link("twice", { iconUpload: marks[0] })], { images });
    assert.deepEqual([...result.images.keys()], [marks[0], marks[6]]);
    assert.deepEqual(result.images.get(marks[0]), { name: "a.png", data: WEBP });
    assert.equal(result.skipped, 0);
    assert.equal(read([link("a")], { images: 5 }).images.size, 0);
    assert.deepEqual(readOne(link("a", { iconUpload: "NOTAMARK" })), []);
  });

  it("refuses an id that only reads as text: as a key of an object an array turns into its text", () => {
    for (const id of [["chrome:add"], [[["chrome:add"]]]]) assert.deepEqual(readOne(chrome({ id })), []);
    assert.deepEqual(readOne(weather({ id: ["weather:uv"] })), []);
    assert.deepEqual(readOne(link("a", { id: ["a"] })), []);
  });

  it("lets 100,000 nested arrays in a field cost at most that tile", () => {
    for (const tile of [FULL_LINK, FULL_WEATHER, FULL_CHROME]) {
      for (const field of Object.keys(tile)) {
        const result = readGridFile(deep({ app: "quiet-tab", format: 1, items: [link("good"), { ...tile, [field]: "@" }] }));
        assert.equal(result.items[0].id, "good", field);
        assert.ok(result.items.length <= 2, field);
        for (const item of result.items) assert.ok(JSON.stringify(item).length < 1000, field);
      }
    }
  });

  it("lets 100,000 nested arrays in the city or a picture cost only that", () => {
    const items = [link("a", { iconUpload: MARK })];
    const good = { app: "quiet-tab", format: 1, items };
    for (const field of Object.keys(city())) assert.equal(readGridFile(deep({ ...good, city: city({ [field]: "@" }) })).city, null, field);
    for (const picture of ["@", { name: "@", data: WEBP }, { name: "a.png", data: "@" }]) {
      const result = readGridFile(deep({ ...good, images: { [MARK]: picture } }));
      assert.equal(result.links.length, 1);
      assert.equal(result.images.size, 0);
    }
    assert.equal(readGridFile(deep({ ...good, items: [...items, "@"] })).skipped, 1);
  });

  it("reads 200 links and counts the rest", () => {
    const result = read(Array.from({ length: 201 }, (_, i) => link(`l${i}`)));
    assert.equal(result.links.length, 200);
    assert.equal(result.items.length, 200);
    assert.equal(result.skipped, 1);
  });

  it("leaves ids of 64 characters to be made anew and keeps those of 32", () => {
    const long = (size) => Array.from({ length: 200 }, (_, i) => link(String(i).padStart(size, "a")));
    assert.ok(read(long(64)).links.every((l) => l.id === null));
    assert.deepEqual(read(long(32)).links.map((l) => l.id), long(32).map((l) => l.id));
  });

  // docs/grid-backup.md decision 8: the order and the places of the links on their way stand in one key.
  it("fits 200 ids of 32 characters on their way into the meta key, and an edit passes", async () => {
    const area = createMemoryStorageArea({}, { quotaBytesPerItem: 8192 });
    const store = createWidgetsStore(area, { now: () => NOW });
    await ensureWidgetsLayout(area, { now: () => NOW });
    const meta = (await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
    const waiting = Array.from({ length: 200 }, (_, i) => String(i).padStart(32, "a"));
    await area.set({ [WIDGETS_META_KEY]: { ...meta, order: [...meta.order, ...waiting] } });
    const { waiting: _ids, ...state } = await store.getState();
    const moved = state.items.map((item, i) => (i === 0 ? { ...item, grid: { ...item.grid, y: 5 } } : item));
    await store.setState({ ...state, items: moved }, moved.map((item) => item.id));
    const written = (await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY];
    assert.equal(written.late.length, 200);
    assert.ok(chromeBytes(written) + WIDGETS_META_KEY.length <= 8192);
    assert.equal((await area.get(widgetItemStorageKey(moved[0].id)))[widgetItemStorageKey(moved[0].id)].grid.y, 5);
  });
});

describe("gridFile: the starter grid (AS-GBK-06)", () => {
  // The grid as the first-run wizard leaves it: a new install, then Finish with `count` starters.
  async function wizardGrid(count, columns = 12) {
    const area = createMemoryStorageArea();
    const store = createWidgetsStore(area, { now: () => NOW });
    let id = 0;
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `fav-${++id}`, defaultBackgroundColor: fallbackColorForDomain });
    await ensureWidgetsLayout(area, { now: () => NOW });
    const checks = ONBOARDING_STARTER_LINKS.map((_, i) => i < count);
    if (count > 0) await service.addFavorites(checkedStarterInputs(checks), { columns, island: { rows: 8 } });
    return service.getState();
  }
  const changeLink = (state, change) => {
    const at = state.items.findIndex((item) => item.type === "favorite");
    return { ...state, items: state.items.with(at, change(state.items[at])) };
  };

  it("is what the wizard writes, with its layout and without it, for 0 to 8 links", async () => {
    for (let count = 0; count <= 8; count += 1) {
      for (const columns of [12, 2]) {
        const state = await wizardGrid(count, columns);
        assert.equal(state.items.filter((item) => item.type === "favorite").length, count);
        assert.equal(isStarterGrid(state), true, `${count} links, ${columns} columns`);
      }
    }
    const sizes = (await wizardGrid(3)).items.filter((item) => item.type === "favorite").map(({ grid }) => `${grid.w}x${grid.h}`);
    assert.notDeepEqual(sizes, ["2x1", "2x1", "2x1"]);
  });

  it("stays one when the links are moved, and whatever the weather tiles are", async () => {
    const moved = changeLink(await wizardGrid(3), (item) => ({ ...item, grid: { ...item.grid, x: 7, y: -4 } }));
    assert.equal(isStarterGrid(moved), true);
    const bare = await wizardGrid(0);
    bare.items = bare.items.map((item) => (item.type === "weather-metric" ? { ...item, enabled: false, grid: { x: 9, y: 9, w: 1, h: 1 } } : item));
    assert.equal(isStarterGrid(bare), true);
  });

  it("is not one with a link of the person's own", async () => {
    const state = await wizardGrid(3);
    const changes = {
      renamed: { label: "Mine" },
      address: { url: "https://chatgpt.com/c/1" },
      domain: { domain: "example.com" },
      letter: { iconMode: "letter" },
      icon: { customIconUrl: "https://example.com/i.png" },
      picture: { iconUpload: MARK },
      emoji: { emoji: "\u{1F680}" },
      color: { backgroundColor: "#000000" },
      auto: { backgroundColorSource: "auto" },
      manual: { manualColor: "#000000" },
      noName: { showName: false },
      noLink: { showLink: false },
      align: { textAlign: "left" },
      late: { late: true },
      edited: { updatedAt: "2026-12-26T10:00:00.000Z" }
    };
    for (const [name, patch] of Object.entries(changes)) assert.equal(isStarterGrid(changeLink(state, (item) => ({ ...item, ...patch }))), false, name);
    const resized = changeLink(state, (item) => ({ ...item, grid: { ...item.grid, w: item.grid.w === 2 ? 1 : 2 } }));
    assert.equal(isStarterGrid(resized), false);
    assert.equal(isStarterGrid(changeLink(state, ({ grid: _grid, ...item }) => item)), false);
  });

  it("is not one with a link still on its way", async () => {
    const bare = await wizardGrid(0);
    assert.equal(isStarterGrid({ ...bare, waiting: ["fav-9"] }), false);
    assert.equal(isStarterGrid({ ...(await wizardGrid(3)), waiting: ["fav-9"] }), false);
    assert.equal(isStarterGrid({ ...bare, waiting: ["chrome:add"] }), true);
  });
});
