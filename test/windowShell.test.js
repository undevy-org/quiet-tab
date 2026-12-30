// docs/window-shell.md, "Contract": what a browser run cannot show about the shell, and what two files must agree on.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
const code = async () => (await read("windowShell.js")).replace(/\/\/[^\n]*/g, "");

describe("windowShell.js: DOM only (AS-WSH-24)", () => {
  // every way to load a module: `import x from`, a bare `import`, `export from` and `import()`
  const loads = (text) => [...text.matchAll(/^\s*(?:import|export)\b(?:[^"';]*?\bfrom)?\s*["']([^"']+)["']|\bimport\s*\(\s*([^)]*)\)/gm)].map((m) => m[1] ?? m[2]);

  it("sees every way to load a module", () => {
    const sample = 'import a from "./a.js";\nimport "./b.js";\nexport * from "./c.js";\nconst d = await import("./d.js");';
    assert.deepEqual(loads(sample), ["./a.js", "./b.js", "./c.js", '"./d.js"']);
  });

  it("imports only the icons", async () => {
    assert.deepEqual(loads(await code()), ["./icons.js"]);
  });

  it("reads no storage and no state of the app, and inserts no markup", async () => {
    assert.doesNotMatch(await code(), /chrome\b|localStorage|sessionStorage|Store\b|innerHTML|insertAdjacentHTML|outerHTML/);
  });

  // Text a person reads starts with a capital letter; names of elements, classes, events and attributes of this file do not.
  const read_ = (text) => [...text.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).filter((s) => /^[\s(]*\p{Lu}/u.test(s));
  // the name and the description of the handle beside the close button and the five items of its menu are the shell's, as the two
  // names of its other buttons are: they say where the window goes, and nothing of a feature
  const ITS_OWN = ["Back", "Close", "Move window", "Arrow keys move the window", "Move left", "Move up", "Center", "Move down", "Move right", " (Enter opens it)", "Arrow", "Enter", "Escape", "Tab"]; // the last four are names of keys

  it("sees a text in any kind of quotes", () => {
    assert.deepEqual(read_(`a("Choose file…"); b('Export grid'); c(\`Saved ${"$"}{n}\`); d("window__back")`), ["Choose file…", "Export grid", "Saved ${n}"]);
  });

  it("holds no text of a feature", async () => {
    assert.deepEqual(read_(await code()).filter((s) => !ITS_OWN.includes(s)), []);
  });

  it("builds the markup of the window: the head, the group of the body, the two buttons with their names", async () => {
    const text = await code();
    assert.match(text, /createNode\("h2", "window__title"\);\s*title\.id = root\.getAttribute\("aria-labelledby"\);/);
    assert.match(text, /createNode\("h3", "window__title window__name"\);\s*name\.id = `\$\{title\.id\}-name`;/);
    assert.match(text, /createNode\("header", "window__head"\)/);
    for (const part of ["side", "side-body", "main"]) assert.ok(text.includes(`createNode("div", "window__${part}")`), part);
    assert.match(text, /createHeadButton\("window__back", "Back", "arrowLeft"/);
    assert.match(text, /createHeadButton\("window__close", "Close", "x"/);
    assert.match(text, /body\.setAttribute\("role", "group"\);\s*entry\.body\.setAttribute\("aria-labelledby", title\.id\);/);
    assert.match(text, /note\.setAttribute\("role", "status"\);/);
    assert.match(text, /error\.setAttribute\("role", "alert"\);/);
  });
});

describe("the sheet of the windows", () => {
  it("is linked after surfaces.css and before newtab.css", async () => {
    assert.match(await read("newtab.html"), /surfaces\.css">\s*<link rel="stylesheet" href="\.\/windows\.css">\s*<link rel="stylesheet" href="\.\/newtab\.css">/);
  });

  it("the pictures of the two themes repeat the values of the two palettes", async () => {
    const css = await read("design-tokens.css");
    const palette = (name, scope) => scope.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`))[1];
    const token = (name) => css.match(new RegExp(`--theme-${name}:\\s*(#[0-9a-f]{6});`))[1];
    const [light, dark] = [css.slice(0, css.indexOf("prefers-color-scheme: dark")), css.slice(css.indexOf("prefers-color-scheme: dark"))];
    assert.deepEqual(
      [token("light-page"), token("light-tile"), token("dark-page"), token("dark-tile"), token("both-tile")],
      [palette("bg", light), palette("surface-tile", light), palette("bg", dark), palette("surface-tile", dark), palette("border-control", dark)]
    );
  });
});
