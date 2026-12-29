// Structural facts of the Edit weather window (docs/weather-window.md) that no unit of behaviour shows.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { describe, it } from "node:test";

const read = () => fs.readFile(new URL("../src/weatherWindow.js", import.meta.url), "utf8");

describe("the weather window source", () => {
  it("imports nothing from newtab.js and writes text only as text", async () => {
    const code = await read();
    assert.doesNotMatch(code, /newtab\.js/);
    assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|outerHTML/);
  });

  it("holds no forecast and asks for none, and has no timer of its own for the look of a write", async () => {
    const code = await read();
    assert.doesNotMatch(code, /chrome\.|localStorage|fetch\(|from "\.\/weather/);
    assert.doesNotMatch(code, /setTimeout|setInterval/);
  });

  it("takes the sizes, the alignments and the label with a reason from the link window, not copies", async () => {
    const code = await read();
    assert.match(code, /import \{ ALIGNMENTS, createReasonLabel, SIZES \} from "\.\/linkWindow\.js";/);
    assert.doesNotMatch(code, /1 wide|"Center"|link-label__why/);
  });

  it("keeps the ring of the last switch: 4px in the body and 12px in the foot are the 16px over the button", async () => {
    const css = await fs.readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /\[data-dialog="edit-weather"\]:not\(\[data-scrolls="true"\]\) > :where\(\.window__main\) > \.window__body \{\s*padding-bottom: 4px;/);
    assert.match(css, /\[data-dialog="edit-weather"\]:not\(\[data-scrolls="true"\]\) > :where\(\.window__main\) > \.window__foot \{\s*padding-top: 12px;/);
  });

  it("leaves edit mode on a press of Escape, not on the repeats of the held key that closed the window", async () => {
    const code = await fs.readFile(new URL("../src/newtab.js", import.meta.url), "utf8");
    assert.match(code, /layer === "exitEdit"\) \{\s*if \(!event\.repeat\) setEditMode\(false\);/);
  });
});
