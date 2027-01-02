import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

// The confirmations (docs/confirmations.md): what the browser scenarios cannot tell apart from luck. How the windows look and act is checked there (dg-124).
const read = () => readFile(new URL("../src/confirmWindows.js", import.meta.url), "utf8");

describe("the confirmation windows source", () => {
  it("measures the picture before the shell places the window: its resize listener is added first and goes with the window", async () => {
    const code = await read();
    const listener = code.indexOf('window.addEventListener("resize"');
    assert.ok(listener > -1 && listener < code.indexOf("createWindowShell(root, {"), "the listener stands before the shell");
    assert.match(code, /window\.addEventListener\("resize", [^\n]*\{ signal: listeners\.signal \}\);/);
    assert.match(code, /leave: \(\) => listeners\.abort\(\)/);
  });

  it("draws the picture anew in another theme, chosen in another tab or by the system", async () => {
    const code = await read();
    assert.match(code, /matchMedia\("\(prefers-color-scheme: dark\)"\)\.addEventListener\("change", recolour, \{ signal: listeners\.signal \}\);/);
    assert.match(code, /return \{ focus, update: recolour, leave:/);
  });

  it("the picture of Size for all has the cells of the new width before the shell puts the window in the middle", async () => {
    const page = await readFile(new URL("../src/gridActionsScreen.js", import.meta.url), "utf8");
    assert.match(page, /function syncSizeStage\(stage, size, columns\) \{\s*applyGridMetrics\(\);/);
  });

  it("is described by its texts and opens on the close button", async () => {
    const code = await read();
    assert.match(code, /describeBy\(root, \.\.\.texts\);/);
    assert.match(code, /focus = \(\) => root\.querySelector\("\.window__close"\)/);
  });

  it("ends the look of a write whatever happens, except for a window that stays held", async () => {
    assert.match(await read(), /finally \{\s*if \(!stays\) end\(\);\s*\}/);
  });

  it("writes texts as text", async () => {
    assert.doesNotMatch(await read(), /innerHTML|outerHTML|insertAdjacentHTML/);
  });
});
