import test from "node:test";
import assert from "node:assert/strict";
import { COLOR_TEXT_MAX, GRID_COLORS_MAX, gridColors, isLightColor, readColor, writeColor } from "../src/colorValue.js";

// docs/manual-color.md decision 3. Expected values are literals of the spec, not results of the module.
test("readColor reads every form of decision 3", () => {
  const forms = {
    "#24292f": "#24292f",
    "24292f": "#24292f",
    "#24292F": "#24292f",
    "  #24292f  ": "#24292f",
    "#24292f;": "#24292f",
    "#24292f ;": "#24292f",
    "#36c": "#3366cc",
    "36C": "#3366cc",
    "#36c8": "#3366cc",
    "36c8": "#3366cc",
    "#3366cc80": "#3366cc",
    "3366cc80": "#3366cc",
    "rgb(36, 41, 47)": "#24292f",
    "rgb(36,41,47)": "#24292f",
    "rgb(36 41 47)": "#24292f",
    "RGB( 36 , 41 , 47 );": "#24292f",
    "rgba(36, 41, 47, 0.5)": "#24292f",
    "rgba(36, 41, 47, 50%)": "#24292f",
    "rgb(36 41 47 / 0.5)": "#24292f",
    "rgb(36 41 47/50%)": "#24292f",
    "rgb(0, 0, 0)": "#000000",
    "rgb(255, 255, 255)": "#ffffff",
    "rgb(233.6, 67.2, 53)": "#ea4335",
    "hsl(220, 60%, 50%)": "#3366cc",
    "hsl(220 60% 50%)": "#3366cc",
    "hsl(220deg 60% 50%)": "#3366cc",
    "HSLA(220DEG, 60%, 50%, .25)": "#3366cc",
    "hsl(220deg 60% 50% / 25%)": "#3366cc",
    "hsl(0, 100%, 50%)": "#ff0000",
    "hsl(360, 100%, 50%)": "#ff0000",
    "hsl(120, 100%, 50%)": "#00ff00",
    "hsl(0, 0%, 100%)": "#ffffff"
  };
  for (const [text, hex] of Object.entries(forms)) assert.equal(readColor(text), hex, text);
});

test("readColor refuses everything else", () => {
  const refused = [
    "", " ", ";", "#", "blue-ish", "red", "#12", "#12345", "#1234567", "#123456789", "#ggg", "##123456",
    "rgb(300, 0, 0)", "rgb(256, 0, 0)", "rgb(-1, 0, 0)", "rgb(10%, 0%, 0%)", "rgb(1, 2)", "rgb(1, 2, 3, 4, 5)", "rgb(1, 2 3)", "rgb(36, 41 47)", "rgb(1 2, 3)", "rgb(1, 2, )",
    "rgb(1, 2, 3, 1.1)", "rgb(1 2 3 / 101%)", "rgb(1 2 3 / 1 / 1)", "rgb(1 2 3 0.5)", "rgb(1, 2, 3", "rgb 1 2 3", "rgb()",
    "hsl(361, 0%, 0%)", "hsl(-1, 0%, 0%)", "hsl(220, 60, 50)", "hsl(220, 101%, 50%)", "hsl(220, 60%, 101%)", "hsl(1turn, 60%, 50%)",
    "36, 41, 47", "lab(50% 40 59)", "var(--ink)", "url(#a)", "<img src=x onerror=alert(1)>", "#24292f; color: red", "#24292f;;",
    "rgb(1e2, 0, 0)", "rgb(0x10, 0, 0)", null, undefined
  ];
  for (const text of refused) assert.equal(readColor(text), null, String(text));
});

test("readColor reads at most 64 characters", () => {
  assert.equal(COLOR_TEXT_MAX, 64);
  const long = (length) => `rgb(${" ".repeat(length - "rgb(1,2,3)".length)}1,2,3)`;
  assert.equal(long(64).length, 64);
  assert.equal(readColor(long(64)), "#010203");
  assert.equal(readColor(long(65)), null);
});

test("writeColor writes the three formats", () => {
  const rows = [
    ["#24292f", "rgb(36, 41, 47)", "hsl(213, 13%, 16%)"],
    ["#3366cc", "rgb(51, 102, 204)", "hsl(220, 60%, 50%)"],
    ["#ffffff", "rgb(255, 255, 255)", "hsl(0, 0%, 100%)"],
    ["#000000", "rgb(0, 0, 0)", "hsl(0, 0%, 0%)"],
    ["#ff0000", "rgb(255, 0, 0)", "hsl(0, 100%, 50%)"],
    ["#ff00ff", "rgb(255, 0, 255)", "hsl(300, 100%, 50%)"]
  ];
  for (const [hex, rgb, hsl] of rows) {
    assert.equal(writeColor(hex, "hex"), hex);
    assert.equal(writeColor(hex, "rgb"), rgb);
    assert.equal(writeColor(hex, "hsl"), hsl);
  }
});

test("a colour survives HEX and RGB exactly and HSL within 4 of 255 per channel", () => {
  const steps = [...Array(18).keys()].map((n) => n * 15);
  const channels = (hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  for (const red of steps) for (const green of steps) for (const blue of steps) {
    const hex = `#${[red, green, blue].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
    assert.equal(readColor(writeColor(hex, "hex")), hex);
    assert.equal(readColor(writeColor(hex, "rgb")), hex);
    const back = readColor(writeColor(hex, "hsl"));
    assert.ok(back, `${hex} as HSL reads`);
    const off = Math.max(...channels(back).map((value, i) => Math.abs(value - channels(hex)[i])));
    assert.ok(off <= 4, `${hex} came back as ${back}`);
  }
});

const link = (id, x, y, backgroundColor, extra = {}) => ({ id, type: "favorite", backgroundColor, backgroundColorSource: "manual", manualColor: backgroundColor, grid: { x, y, w: 1, h: 1 }, ...extra });

test("gridColors: no repeats in any case of letters, the most used first, equal ones in the reading order", () => {
  const items = [
    link("a", 2, 1, "#111111"),
    link("b", -3, 1, "#222222"),
    link("c", 0, 2, "#AABBCC"),
    link("d", 1, 2, "#aabbcc"),
    link("e", 4, -1, "#333333")
  ];
  assert.deepEqual(gridColors(items), ["#aabbcc", "#333333", "#222222", "#111111"]);
});

test("gridColors leaves out None, Auto, the edited link and the other tiles", () => {
  const items = [
    link("a", 0, 0, "#111111"),
    link("b", 1, 0, "#222222", { backgroundColorSource: "none" }),
    link("c", 2, 0, "#333333", { backgroundColorSource: "auto" }),
    link("me", 3, 0, "#444444"),
    link("d", 4, 0, "#111111"),
    { id: "weather:uv", type: "weather-metric", enabled: true, grid: { x: 0, y: 1, w: 1, h: 1 } },
    { id: "chrome:add", type: "chrome", role: "add", grid: { x: 1, y: 1, w: 1, h: 1 } }
  ];
  assert.deepEqual(gridColors(items, "me"), ["#111111"]);
  assert.deepEqual(gridColors(items), ["#111111", "#444444"]);
  assert.deepEqual(gridColors([link("me", 0, 0, "#444444"), link("x", 1, 0, "#444444")], "me"), ["#444444"]);
  assert.deepEqual(gridColors([]), []);
});

test("gridColors gives at most 8 and does not trip over a link with no place", () => {
  assert.equal(GRID_COLORS_MAX, 8);
  const items = [...Array(24).keys()].map((i) => link(`l${i}`, i % 8, Math.floor(i / 8), `#0000${(i + 16).toString(16)}`));
  assert.deepEqual(gridColors(items), ["#000010", "#000011", "#000012", "#000013", "#000014", "#000015", "#000016", "#000017"]);
  const lost = link("lost", 0, 0, "#abcdef");
  delete lost.grid;
  assert.deepEqual(gridColors([lost, items[0]]), ["#000010", "#abcdef"]);
});

test("gridColors takes another limit, so that equal fills can be joined before the cut", () => {
  const items = [...Array(12).keys()].map((i) => link(`l${i}`, i, 0, `#0000${(i + 16).toString(16)}`));
  assert.equal(gridColors(items, null, Infinity).length, 12);
  assert.deepEqual(gridColors(items, null, 2), ["#000010", "#000011"]);
  assert.equal(gridColors(items, null).length, GRID_COLORS_MAX);
});

test("isLightColor turns where black and white text have the same contrast", () => {
  assert.equal(isLightColor("#ffffff"), true);
  assert.equal(isLightColor("#fbbc04"), true);
  assert.equal(isLightColor("#757575"), false);
  assert.equal(isLightColor("#767676"), true);
  assert.equal(isLightColor("#3366cc"), false);
  assert.equal(isLightColor("#000000"), false);
});
