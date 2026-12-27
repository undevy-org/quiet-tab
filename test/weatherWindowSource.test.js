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
});
