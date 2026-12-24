import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commonSize, sampleTiles, sizeForAllText } from "../src/sizeForAll.js";

// docs/size-for-all.md decisions 3-5. The expectations are literals of the spec, not calls of the functions under test.
const SIZES = { "1x1": { w: 1, h: 1 }, "1x2": { w: 1, h: 2 }, "2x1": { w: 2, h: 1 }, "2x2": { w: 2, h: 2 } };
const fav = (id, size, extra = {}) => ({ id, type: "favorite", size, ...extra });
const metric = (id, size, extra = {}) => ({ id, type: "weather-metric", enabled: true, size, ...extra });
const hiddenMetric = (id, size) => metric(id, size, { enabled: false });
const chrome = (id) => ({ id, type: "chrome", size: "1x1" });
const NO_TEXT = { showName: false, showLink: false };
// Every tile in a row of its own, so none is moved and two or more are never in their packed cells.
const stack = (...tiles) => tiles.map(({ size, ...item }, i) => ({ ...item, grid: { x: -3, y: 2 * i, ...SIZES[size] } }));
const WINDOW = { columns: 14, rows: 9, city: true };
const say = (items, key, place = {}) => sizeForAllText(items, SIZES[key], { ...WINDOW, ...place });
const told = (items, place) => Object.keys(SIZES).map((key) => say(items, key, place).told);
const sameAt = (items, place) => Object.keys(SIZES).map((key) => say(items, key, place).same);

const PLACES = "The size stays, the tiles move into one compact block.";
const SCROLL = "The page will scroll.";
const ALWAYS = "The order stays, the grid changes on all your devices. You can undo for about 10 seconds.";
const NARROW = "This window is narrow, so the tiles will stand in a narrow group on a wide screen too.";

describe("commonSize: the size marked at the opening (decision 3, AS-SFA-04)", () => {
  const marked = (...sizes) => commonSize(stack(...sizes.map((size, i) => fav(`f${i}`, size))), 14);

  it("is the size most tiles are shown at", () => {
    assert.deepEqual(marked("2x1", "2x1", "2x1", "1x1", "1x1", "2x2"), { w: 2, h: 1 });
  });
  it("a tie goes to the first of 1×1, 1×2, 2×1, 2×2", () => {
    assert.deepEqual(marked("2x1", "2x1", "1x1", "1x1"), { w: 1, h: 1 });
    assert.deepEqual(marked("2x2", "2x1", "1x2"), { w: 1, h: 2 });
    assert.deepEqual(marked("2x2", "2x1"), { w: 2, h: 1 });
  });
  it("counts shown weather tiles, and neither system nor hidden tiles", () => {
    const items = stack(fav("a", "1x1"), metric("weather:uv", "2x2"), metric("weather:airQuality", "2x2"),
      chrome("chrome:add"), chrome("chrome:edit"), chrome("chrome:settings"), hiddenMetric("weather:temperature", "1x1"));
    assert.deepEqual(commonSize(items, 14), { w: 2, h: 2 });
  });
  it("is null when no link or weather tile is on the grid", () => {
    assert.equal(commonSize([], 14), null);
    assert.equal(commonSize(stack(chrome("chrome:add"), hiddenMetric("weather:uv", "1x1")), 14), null);
  });
});

describe("sampleTiles: what the picture shows (decision 4, AS-SFA-24)", () => {
  const links = (n) => Array.from({ length: n }, (_, i) => fav(`L${i + 1}`, "1x1"));
  const weather = (n) => ["W1", "W2", "W3", "W4"].slice(0, n).map((id) => metric(id, "1x1"));
  const ids = (items, city = true) => sampleTiles(items, 14, city).map(({ id }) => id).join(" ");

  it("takes the order of the grid, not of the list", () => {
    const items = [
      { id: "low", type: "favorite", grid: { x: -3, y: 1, w: 1, h: 1 } },
      { id: "right", type: "favorite", grid: { x: 0, y: 0, w: 1, h: 1 } },
      { id: "left", type: "favorite", grid: { x: -3, y: 0, w: 1, h: 1 } }
    ];
    assert.equal(ids(items), "left right low");
  });
  it("12 tiles, the weather at the 2nd, 5th and 9th place, no system tile", () => {
    const items = stack(chrome("chrome:add"), ...links(20), ...weather(4));
    assert.equal(ids(items), "L1 W1 L2 L3 W2 L4 L5 L6 W3 L7 L8 L9");
  });
  it("when one kind runs out, the other goes on", () => {
    assert.equal(ids(stack(...links(5), ...weather(1))), "L1 W1 L2 L3 L4 L5");
    assert.equal(ids(stack(...links(2), ...weather(4))), "L1 W1 L2 W2 W3 W4");
  });
  it("one kind only", () => {
    assert.equal(ids(stack(...weather(4))), "W1 W2 W3 W4");
    assert.equal(ids(stack(...links(14))), "L1 L2 L3 L4 L5 L6 L7 L8 L9 L10 L11 L12");
  });
  it("without a city one weather tile stands for all of them", () => {
    assert.equal(ids(stack(...links(5), ...weather(3)), false), "L1 W1 L2 L3 L4 L5");
    assert.equal(ids(stack(...weather(3)), false), "W1");
  });
  it("leaves hidden weather out, and is empty without tiles", () => {
    assert.equal(ids(stack(...links(2), hiddenMetric("W1", "1x1"))), "L1 L2");
    assert.equal(ids(stack(chrome("chrome:add"), hiddenMetric("W1", "1x1"))), "");
  });
});

describe("sizeForAllText: the caption (decision 5)", () => {
  it("something changes: the size in bold apart, then the sentences in their order", () => {
    assert.deepEqual(say(stack(fav("a", "1x1"), fav("b", "1x1")), "2x1"), {
      same: false, name: "2×1.", told: "Names are shown.", text: `Names are shown. ${ALWAYS}`
    });
  });

  it("nothing to change stands alone, without the size in bold (AS-SFA-08)", () => {
    const items = [[-2, -1], [0, -1], [-2, 0]].map(([x, y], i) => ({ id: `f${i}`, type: "favorite", grid: { x, y, w: 2, h: 1 } }));
    const text = "All links and weather tiles are already 2×1, in one compact block.";
    assert.deepEqual(say(items, "2x1"), { same: true, name: "", text, told: text });
    assert.equal(say(items, "1x2").same, false);
  });

  it("fewer than 12 columns: the sentence about the narrow window comes last, and is not announced", () => {
    const items = stack(fav("a", "1x1"), fav("b", "1x1"));
    assert.deepEqual(say(items, "2x1", { columns: 8 }), {
      same: false, name: "2×1.", told: "Names are shown.", text: `Names are shown. ${ALWAYS} ${NARROW}`
    });
    assert.equal(say(items, "2x1", { columns: 12 }).text, `Names are shown. ${ALWAYS}`);
  });

  it("the page scrolls with more than R rows, not with R rows", () => {
    const items = stack(...Array.from({ length: 5 }, (_, i) => fav(`f${i}`, "1x1"))); // two columns: 2×1 gives five rows
    assert.equal(say(items, "2x1", { columns: 2, rows: 5 }).told, "Names are shown.");
    assert.equal(say(items, "2x1", { columns: 2, rows: 4 }).told, `Names are shown. ${SCROLL}`);
  });

  it("a tile with no stored grid is judged by the size it is shown at", () => {
    const items = [{ id: "a", type: "favorite" }]; // shown at 1×1, the default of a link
    assert.equal(say(items, "2x1").told, "Names are shown.");
    assert.deepEqual(commonSize(items, 14), { w: 1, h: 1 });
  });

  it("AS-SFA-05: a part is hidden when one tile loses it, also when another keeps it", () => {
    const items = stack(fav("a", "2x2"), fav("b", "2x2", { showName: false }),
      metric("weather:precipitation", "2x2"), metric("weather:airQuality", "2x1"));
    assert.deepEqual(told(items), [
      "Only icons and the main weather value stay visible.",
      "Names, addresses and the city are shown.",
      "Names are shown, addresses and the city are hidden.",
      "Names, addresses and the city are shown."
    ]);
  });

  const links = (size, extra) => [fav("a", size, extra), fav("b", size, extra), fav("c", size, extra)];
  const forecast = (size, extra) => [metric("weather:precipitation", size, extra), metric("weather:airQuality", "2x1", extra)];

  it("AS-SFA-06 (a): every link 1×1, nothing is called hidden", () => {
    const items = stack(...links("1x1"));
    assert.deepEqual(told(items), [PLACES, "Names and addresses are shown.", "Names are shown.", "Names and addresses are shown."]);
    assert.deepEqual(sameAt(items), [false, false, false, false]);
  });
  it("AS-SFA-06 (b): the address off on every link", () => {
    assert.deepEqual(told(stack(...links("2x2", { showLink: false }))),
      ["Only icons stay visible.", "Names are shown.", "Names are shown.", PLACES]);
  });
  it("AS-SFA-06 (c): the name off on every link at 2×1", () => {
    assert.deepEqual(told(stack(...links("2x1", { showName: false }))),
      ["Only icons stay visible.", "Addresses are shown.", PLACES, "Addresses are shown."]);
  });
  it("AS-SFA-06 (d): the city label off on every weather tile", () => {
    assert.deepEqual(told(stack(...links("2x2"), ...forecast("2x2", { showCity: false }))), [
      "Only icons and the main weather value stay visible.",
      "Names and addresses are shown.",
      "Names are shown, addresses are hidden.",
      "Names and addresses are shown."
    ]);
  });
  it("AS-SFA-06 (e): without a city nothing is said about weather", () => {
    assert.deepEqual(told(stack(...links("2x2"), ...forecast("2x2")), { city: false }),
      ["Only icons stay visible.", "Names and addresses are shown.", "Names are shown, addresses are hidden.", "Names and addresses are shown."]);
  });
  it("AS-SFA-06 (f): hidden weather tiles say nothing", () => {
    const items = stack(fav("a", "2x2"), hiddenMetric("weather:precipitation", "2x2"), hiddenMetric("weather:uv", "1x1"));
    assert.deepEqual(told(items),
      ["Only icons stay visible.", "Names and addresses are shown.", "Names are shown, addresses are hidden.", PLACES]);
  });
  it("AS-SFA-06 (g): only weather tiles at 2×2", () => {
    const items = stack(...["temperature", "precipitation", "airQuality", "uv"].map((id) => metric(`weather:${id}`, "2x2")));
    assert.deepEqual(told(items), [
      "Only the main weather value stays visible.",
      "The city is shown.",
      "Weather values are shown, the city is hidden.",
      PLACES
    ]);
  });
  it("only weather tiles with the city label off", () => {
    const items = stack(metric("weather:uv", "1x1", { showCity: false }), metric("weather:temperature", "1x1", { showCity: false }));
    assert.deepEqual(told(items), [PLACES, "Weather values are shown.", "Weather values are shown.", "Weather values are shown."]);
  });
  it("AS-SFA-06 (h): name and address off on every link", () => {
    const icons = "Only icons stay visible.";
    assert.deepEqual(told(stack(...links("2x2", NO_TEXT))), [icons, icons, icons, PLACES]);
  });
  it("AS-SFA-06 (i): as (h) with a weather tile at 2×2, the hidden city is named", () => {
    const items = stack(...links("2x1", NO_TEXT), metric("weather:precipitation", "2x2"));
    assert.deepEqual(told(items), [
      "Only icons and the main weather value stay visible.",
      "The city is shown.",
      "Only icons and weather values stay visible, the city is hidden.",
      "The city is shown."
    ]);
  });
  it("links without text and weather without a city label", () => {
    const items = stack(...links("1x1", NO_TEXT), metric("weather:uv", "1x1", { showCity: false }));
    assert.equal(say(items, "2x1").told, "Only icons and weather values stay visible.");
  });

  it("only the Set a city tile: the sentence about what is seen is left out", () => {
    const items = stack(metric("weather:uv", "2x2"), metric("weather:temperature", "2x2"));
    assert.deepEqual(say(items, "1x1", { city: false }), { same: false, name: "1×1.", told: "", text: ALWAYS });
    assert.equal(say(items, "2x2", { city: false }).told, PLACES);
  });

  // Every set of shown and hidden parts that a grid can give, one grid each: [links, weather at 2×2, the chosen size, the sentence].
  const name = { showLink: false };
  const address = { showName: false };
  const COMBINATIONS = [
    [name, false, "2x1", "Names are shown."],
    [address, false, "2x1", "Addresses are shown."],
    [NO_TEXT, true, "2x2", "The city is shown."],
    [name, true, "2x2", "Names and the city are shown."],
    [address, true, "2x2", "Addresses and the city are shown."],
    [{}, false, "2x2", "Names and addresses are shown."],
    [{}, true, "2x2", "Names, addresses and the city are shown."],
    [name, true, "2x1", "Names are shown, the city is hidden."],
    [address, true, "2x1", "Addresses are shown, the city is hidden."],
    [NO_TEXT, true, "2x1", "Only icons and weather values stay visible, the city is hidden."]
  ];
  for (const [extra, weather, key, sentence] of COMBINATIONS) {
    it(`shown and hidden: ${sentence}`, () => {
      // 1×2 links: at 2×1 and 2×2 they change size, and what they have off stays off
      const items = stack(fav("a", "1x2", extra), ...(weather ? [metric("weather:precipitation", "2x2")] : []));
      assert.equal(say(items, key).told, sentence);
    });
  }
  it("shown and hidden: Names are shown, addresses are hidden.", () => {
    assert.equal(say(stack(fav("a", "2x2")), "2x1").told, "Names are shown, addresses are hidden.");
  });
  it("shown and hidden: Names are shown, addresses and the city are hidden.", () => {
    assert.equal(say(stack(fav("a", "2x2"), metric("weather:uv", "2x2")), "2x1").told, "Names are shown, addresses and the city are hidden.");
  });

  it("shown and hidden: Names and addresses are shown, the city is hidden.", () => {
    // 2×1: the link without a name shows its address, the other one its name as it does now
    assert.equal(say(stack(fav("a", "1x2", address), fav("b", "2x1"), metric("weather:uv", "2x2")), "2x1").told, "Names and addresses are shown, the city is hidden.");
  });

  it("AS-SFA-07: 24 links and the system tiles, the page scrolls only at 2×2", () => {
    const items = stack(chrome("chrome:edit"), chrome("chrome:add"), chrome("chrome:settings"),
      ...Array.from({ length: 24 }, (_, i) => fav(`f${i}`, "1x1")), hiddenMetric("weather:uv", "1x1"));
    const expected = [PLACES, "Names and addresses are shown.", "Names are shown.", `Names and addresses are shown. ${SCROLL}`];
    assert.deepEqual(told(items), expected);
    assert.deepEqual(told(items, { columns: 8, rows: 12 }), expected);
    assert.equal(say(items, "2x2", { columns: 8, rows: 12 }).text, `Names and addresses are shown. ${SCROLL} ${ALWAYS} ${NARROW}`);
  });

  it("only places and more than a screen: both sentences", () => {
    const items = stack(...Array.from({ length: 5 }, (_, i) => fav(`f${i}`, "2x1")));
    assert.equal(say(items, "2x1", { columns: 2, rows: 4 }).told, `${PLACES} ${SCROLL}`);
  });
});
