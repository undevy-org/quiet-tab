import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

// The titles of windows and dialogs: one text in one tone. The title in two tones, which only `Delete link?` had, went with docs/confirmations.md decision 13.
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const stripCssComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const cssRules = (text) => [...stripCssComments(text).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2].replace(/\s+/g, " ").trim() }));
// JavaScript without line comments (strings are skipped), for pins on code and not on prose.
function stripJsComments(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
    } else if (c === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? text.length : end + 2;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < text.length && text[j] !== c) j += text[j] === "\\" ? 2 : 1;
      out += text.slice(i, j + 1);
      i = j + 1;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}
const functionText = (code, name) => {
  const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
  assert.notEqual(start, -1, `function ${name} exists`);
  const end = code.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `function ${name} is closed`);
  return code.slice(start, end + 2);
};

describe("the titles are one text (newtab.js)", () => {
  it("nothing of the title in two tones is left", async () => {
    for (const file of ["newtab.js", "favoritesShared.js", "surfaces.css", "design-tokens.css"]) assert.doesNotMatch(await read(file), /[tT]woToneTitle|two-tone|title-tail/, file);
  });

  it("each window and each step names its title as a text", async () => {
    const code = stripJsComments(await read("newtab.js"));
    const dialogs = functionText(code, "buildDialogContent");
    assert.match(dialogs, /title: "Delete link\?",/);
    assert.match(dialogs, /title: "Reset grid\?",/);
    assert.match(dialogs, /title: HIDE_COPY\[weatherMetricKey\(item\.id\)\]\.title,/);
    assert.match(code, /name: "starters",\s*title: "Add starter links",/, "wizard step 2");
    assert.match(code, /name: "city",\s*title: "Where should we show weather\?",/, "wizard step 1");
  });

  it("the city window's title stays one text node (City), written by the shell as text", async () => {
    const code = stripJsComments(await read("newtab.js"));
    assert.match(code, /const cityWindowStep = \{\s*name: "city",\s*title: "City",/);
    assert.match(stripJsComments(await read("windowShell.js")), /title\.textContent = entry\.step\.title;/);
  });

  it("HIDE_COPY keeps the whole titles and the announcements", async () => {
    const code = stripJsComments(await read("newtab.js"));
    const start = code.indexOf("const HIDE_COPY = {");
    const table = code.slice(start, code.indexOf("};", start));
    assert.match(table, /temperature: \{ title: "Hide temperature\?", done: "Temperature hidden" \}/);
    assert.match(table, /precipitation: \{ title: "Hide precipitation\?", done: "Precipitation hidden" \}/);
    assert.match(table, /airQuality: \{ title: "Hide air quality\?", done: "Air quality hidden" \}/);
    assert.match(table, /uv: \{ title: "Hide UV index\?", done: "UV index hidden" \}/);
  });
});

describe("the titles are styled by tokens", () => {
  it("the dialog title rule takes the weight token and keep their size and margin", async () => {
    const rules = cssRules(await read("surfaces.css"));
    for (const selector of [".desktop-dialog__title"]) {
      const found = rules.filter((r) => r.selector === selector);
      assert.equal(found.length, 1, selector);
      assert.match(found[0].body, /font-weight: var\(--font-weight-title\);/, selector);
      assert.match(found[0].body, /font-size: var\(--font-size-title\);/, selector);
      assert.match(found[0].body, /margin: 0 0 var\(--title-margin-bottom\);/, selector);
    }
  });

  it("the title of a window (the city window and the wizard) takes the same weight and size tokens; its margin is the shell's", async () => {
    const found = cssRules(await read("windows.css")).filter((r) => r.selector === ".window__title");
    assert.equal(found.length, 1);
    assert.match(found[0].body, /font-weight: var\(--font-weight-title\);/);
    assert.match(found[0].body, /font-size: var\(--font-size-title\);/);
    assert.match(found[0].body, /margin: 0;/);
  });
});
