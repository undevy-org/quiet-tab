import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFile } from "node:fs/promises";
import { ICON_PATHS, LARGE_ICON_MIN, createIconNode } from "../src/icons.js";

const ICON_NAMES = [
  "settings",
  "chevronLeft",
  "chevronRight",
  "chevronUp",
  "chevronDown",
  "pencil",
  "plus",
  "check",
  "x",
  "trash2",
  "refresh"
];

describe("icons", () => {
  it("has SVG path/circle markup for every icon the toolbar and forms use", () => {
    for (const name of ICON_NAMES) {
      assert.equal(typeof ICON_PATHS[name], "string", name);
      assert.match(ICON_PATHS[name], /<(path|circle)\b/, name);
    }
  });

  it("throws a clear error for an unknown icon name", () => {
    assert.throws(() => createIconNode("nope"), /Unknown icon: nope/);
  });

  it("is vendored locally with no new runtime dependency", async () => {
    const packageJson = await readFile(
      new URL("../package.json", import.meta.url),
      "utf8"
    );
    assert.doesNotMatch(packageJson, /lucide/i);
  });

  it("supports an optional extra className for one-off modifiers like a spinning icon", async () => {
    const code = await readFile(new URL("../src/icons.js", import.meta.url), "utf8");
    assert.match(
      code,
      /export function createIconNode\(name, \{ size = 18, className = "" \} = \{\}\)/
    );
    assert.match(code, /wrapper\.className = className \? `icon \$\{className\}` : "icon";/);
  });

  it("has the glyphs added for the weather rows and the city button", () => {
    for (const name of ["thermometer", "droplet", "wind", "sun", "eye", "eyeOff", "mapPin"]) {
      assert.ok(typeof ICON_PATHS[name] === "string" && ICON_PATHS[name].includes("<"), name);
    }
  });

  it("has the minus glyph for the remove badge, drawn like plus without the vertical stroke", () => {
    assert.equal(ICON_PATHS.minus, '<path d="M5 12h14"/>');
    assert.ok(ICON_PATHS.plus.startsWith(ICON_PATHS.minus));
  });

  it("has the upload glyph of the Choose file button (docs/icon-upload.md, decision 1)", () => {
    assert.equal(ICON_PATHS.upload, '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>');
  });

  it("has the download glyph of Export grid (docs/grid-backup.md, decision 1)", () => {
    assert.equal(ICON_PATHS.download, '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>');
  });

  it("has the search glyph of the city field (docs/first-run-city.md decision 1)", () => {
    assert.equal(ICON_PATHS.search, '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>');
  });

  // run 61, decision 5 (AS-VLG-15): the stroke is a CSS token, set by the class, never an attribute in the markup
  it("writes no stroke-width into the svg markup", async () => {
    const code = await readFile(new URL("../src/icons.js", import.meta.url), "utf8");
    assert.doesNotMatch(code, /stroke-width/);
  });

  it("LARGE_ICON_MIN is 20 and an icon created at that size or larger carries the class icon--lg", async () => {
    assert.equal(LARGE_ICON_MIN, 20);
    const code = await readFile(new URL("../src/icons.js", import.meta.url), "utf8");
    assert.match(code, /size >= LARGE_ICON_MIN/);
    assert.match(code, /icon--lg/);
  });

  it("createIconNode puts icon--lg on icons of 20 px and more only (a fake DOM, no browser)", () => {
    const made = [];
    globalThis.document = { createElement: () => { const el = { className: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, innerHTML: "" }; made.push(el); return el; } };
    try {
      const at = (size, opts = {}) => { const node = createIconNode("plus", { size, ...opts }); return node; };
      assert.equal(at(20).className, "icon icon--lg");
      assert.equal(at(24).className, "icon icon--lg");
      assert.equal(at(18).className, "icon");
      assert.equal(at(12).className, "icon");
      assert.equal(createIconNode("plus").className, "icon");
      assert.equal(at(20, { className: "x" }).className, "icon x icon--lg");
      assert.doesNotMatch(at(20).innerHTML, /stroke-width/);
      assert.match(at(20).innerHTML, /width="20" height="20"/);
    } finally {
      delete globalThis.document;
    }
  });
});
