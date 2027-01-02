// docs/wide-windows.md: what the files must agree on about the wide look. How it looks and works is measured by dg-126-wide-windows.mjs.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { describe, it } from "node:test";

const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");

describe("the wide look of a window (docs/wide-windows.md decision 2)", () => {
  it("has one line between the looks, in em, held by the shell", async () => {
    assert.match(await read("windowShell.js"), /export const WIDE = "\(min-width: 48em\) and \(min-height: 24\.5em\)";/);
  });

  it("is written down in one place of the shell, and only read elsewhere", async () => {
    const files = (await readdir(new URL("../src/", import.meta.url))).filter((name) => name.endsWith(".js"));
    for (const file of files) {
      const written = strip(await read(file)).match(/\.dataset\.look = /g) ?? [];
      const own = { "windowShell.js": 1, "settingsScreen.js": 1 }[file] ?? 0; // in settingsScreen.js: a picture of a theme
      assert.equal(written.length, own, file);
    }
    assert.match(strip(await read("settingsScreen.js")), /picture\.dataset\.look = value;/);
  });

  it("hangs its rules on data-look: no sheet asks the page for its size to tell a wide window", async () => {
    for (const file of ["windows.css", "surfaces.css", "newtab.css"]) {
      const css = strip(await read(file));
      assert.doesNotMatch(css, /@media[^{]*\b(?:48em|24\.5em|768px|392px)/, file);
    }
    const bare = [...strip(await read("windows.css")).matchAll(/[^{}]*\[data-look[^{}]*\{/g)].map((m) => m[0].trim()).filter((rule) => !/theme-picture|\.window(?:\.window)?\[data-look="wide"\]|\.window\[data-movable="true"\]\[data-low="true"\]\[data-look="narrow"\]/.test(rule));
    assert.deepEqual(bare, [], "the pictures of the themes carry a data-look of their own");
  });
});
