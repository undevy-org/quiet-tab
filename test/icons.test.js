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

  it("draws its own icons: the package has no dependency", async () => {
    const packageJson = await readFile(
      new URL("../package.json", import.meta.url),
      "utf8"
    );
    assert.doesNotMatch(packageJson, /"(dependencies|devDependencies)"/);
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
    assert.equal(ICON_PATHS.minus, '<path d="M5.25 12L18.75 12"/>');
    assert.ok(ICON_PATHS.plus.startsWith(ICON_PATHS.minus));
  });

  it("has the upload glyph of the Choose file button (docs/icon-upload.md, decision 1)", () => {
    assert.equal(ICON_PATHS.upload, '<path d="M12 15L12 4"/><path d="M7 8.25L10.9 4.35C11.56 3.69 12.44 3.69 13.1 4.35L17 8.25"/><path d="M3.25 14.25C3.25 18.95 5.25 20.75 10 20.75L14 20.75C18.75 20.75 20.75 18.95 20.75 14.25"/>');
  });

  it("has the download glyph of Export grid (docs/grid-backup.md, decision 1)", () => {
    assert.equal(ICON_PATHS.download, '<path d="M12 3.25L12 14"/><path d="M7 9.75L10.9 13.65C11.56 14.31 12.44 14.31 13.1 13.65L17 9.75"/><path d="M3.25 14.25C3.25 18.95 5.25 20.75 10 20.75L14 20.75C18.75 20.75 20.75 18.95 20.75 14.25"/>');
  });

  it("has the search glyph of the city field (docs/first-run-city.md decision 1)", () => {
    assert.equal(ICON_PATHS.search, '<circle cx="11" cy="11" r="7.75"/><path d="M16.48 16.48L20.75 20.75"/>');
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
