// Structural facts of the Add link and Edit link window (docs/link-window.md) that no unit of behaviour shows.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const read = (path) => fs.readFile(new URL(`../${path}`, import.meta.url), "utf8");

describe("the link window source", () => {
  it("imports nothing from newtab.js and writes text only as text", async () => {
    const code = await read("src/linkWindow.js");
    assert.doesNotMatch(code, /newtab\.js/);
    assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|outerHTML/);
    assert.doesNotMatch(code, /chrome\.|localStorage|fetch\(/, "the page is reached through deps only");
  });

  it("is opened by newtab.js for add-link and edit-link only under its key, and the old form stays without it", async () => {
    const code = await read("src/newtab.js");
    assert.match(code, /const newLinkWindow = new URLSearchParams\(location\.search\)\.get\("link-window"\) === "new";/);
    assert.match(code, /case "add-link": \{\s*if \(newLinkWindow\) \{\s*openLinkWindow\(root, null\);/);
    assert.match(code, /if \(newLinkWindow\) \{\s*openLinkWindow\(root, item\);/);
    assert.equal((code.match(/createFavoriteForm\(/g) ?? []).length, 3, "the old form: its function and its two callers");
  });

  it("hands the field of a rejected write to onFailure, and the window takes it", async () => {
    const code = await read("src/newtab.js");
    assert.match(code, /if \(generation === favoritesGeneration\) onFailure\(message, error\?\.field\);/);
    assert.match(code, /onFailure: \(message, field\) => \{ failure = \{ ok: false, message, field \}; \}/);
  });

  it("dims and spaces its own parts only under its two dialogs", async () => {
    const css = await read("src/newtab.css");
    const own = css.slice(css.indexOf("the window of Add link and Edit link"));
    for (const rule of own.match(/^[^\n/@}{ ][^{}]*(?=\{)/gm) ?? []) {
      assert.match(rule, /data-dialog="add-link"|\.link-(globe|value|dot)|\.window__foot \.window__error|\.favorite-tile\[data-/, rule.trim());
    }
  });
});
