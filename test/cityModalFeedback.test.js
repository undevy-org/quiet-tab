import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");

// AS-CE-01..05 (docs/city-error-ux.md) on the city picker (docs/first-run-city.md decisions 1, 10 and 11): source-level guards.
describe("city picker error feedback", () => {
  const picker = () => read("cityPicker.js");
  const body = (code, name) => {
    const start = code.indexOf(`function ${name}(`);
    assert.notEqual(start, -1, `function ${name} exists`);
    return code.slice(start, code.indexOf("\n  }\n", start));
  };

  it("typing and the clear button empty the error: the clear button goes through the same handler", async () => {
    const code = await picker();
    assert.match(body(code, "typed"), /screen\.clear\(\);/);
    assert.match(body(code, "empty"), /input\.value = "";\s*typed\(\);\s*input\.focus\(\);/);
    assert.match(code, /input\.addEventListener\("input", typed\);/);
    assert.match(code, /press: \(\) => working \|\| empty\(\)/);
  });

  it("the error slot keeps role=alert on one node that is emptied, never rebuilt, and has no aria-live", async () => {
    const shell = await read("windowShell.js");
    assert.match(shell, /error\.setAttribute\("role", "alert"\);/);
    assert.match(shell, /const clear = \(\) => \{\s*note\.textContent = "";[\s\S]*?fault = null;\s*tellFault\(\);/);
    assert.doesNotMatch(shell + (await picker()), /aria-live/);
  });

  it("the line of a search is a status that is never hidden or described as an alert; the error of an act is under the list, at the end of the block", async () => {
    const code = await picker();
    assert.match(code, /line\.setAttribute\("role", "status"\);/);
    assert.doesNotMatch(code, /line\.hidden/);
    assert.match(code, /node\.append\(chosen, field, place, screen\.lines, told\);/);
  });

  it("no height is kept for an error: the only reserve of the block is the place under the field while a search has nothing to show", async () => {
    const css = (await read("surfaces.css")).replace(/\/\*[\s\S]*?\*\//g, "");
    const own = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(".city-picker"));
    assert.ok(own.length > 0);
    assert.deepEqual(own.filter((m) => /min-height/.test(m[2])).map((m) => m[1].trim()), [".city-picker__place[data-empty]"]);
    assert.equal(own.filter((m) => /transition|animation/.test(m[2])).length, 0, "no transition or animation in the rules of the block");
  });

  it("the block has one ResizeObserver of its own (it brings new suggestions into view) and drops it with the block", async () => {
    const code = await picker();
    assert.equal((code.match(/new ResizeObserver\(/g) ?? []).length, 1);
    assert.match(code, /sizes\.observe\(list\);/);
    assert.match(code, /destroy\(\) \{[^}]*rest\(\);\s*sizes\.disconnect\(\);/);
  });
});
