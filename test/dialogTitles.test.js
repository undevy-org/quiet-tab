import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

// The titles of windows and dialogs: one text in one tone. The title in two tones, which only `Delete link?` had, went with docs/confirmations.md decision 13.
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
// The weather screen module, the two spaces of its factory removed.
const screen = async () => (await read("weatherScreen.js")).replace(/^ {2}/gm, "");
const firstRun = async () => (await read("firstRunScreen.js")).replace(/^ {2}/gm, "");
const windows = async () => (await read("windowsScreen.js")).replace(/^ {2}/gm, "");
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
    for (const file of ["newtab.js", "statusLine.js", "pageTooltip.js", "tileNodes.js", "weatherScreen.js", "firstRunScreen.js", "settingsScreen.js", "windowsScreen.js", "gridActionsScreen.js", "favoritesShared.js", "surfaces.css", "design-tokens.css"]) assert.doesNotMatch(await read(file), /[tT]woToneTitle|two-tone|title-tail/, file);
  });

  it("each window and each step names its title as a text", async () => {
    const code = stripJsComments(await windows());
    const dialogs = functionText(code, "buildDialogContent");
    assert.match(dialogs, /title: "Delete link\?",/);
    assert.match(dialogs, /title: "Reset grid\?",/);
    assert.match(dialogs, /title: HIDE_COPY\[weatherMetricKey\(item\.id\)\]\.title,/);
    const wizard = stripJsComments(await firstRun());
    assert.match(wizard, /name: "starters",\s*title: "Add starter links",/, "wizard step 2");
    assert.match(wizard, /name: "city",\s*title: "Where should we show weather\?",/, "wizard step 1");
  });

  it("the city window's title stays one text node (City), written by the shell as text", async () => {
    const code = stripJsComments(await screen());
    assert.match(code, /const cityWindowStep = \{\s*name: "city",\s*title: "City",/);
    assert.match(stripJsComments(await read("windowShell.js")), /if \(node\.textContent !== text\) node\.textContent = text;[\s\S]*?setText\(title, [^;]*\.step\.title\);\s*setText\(name, named \? entry\.step\.title : ""\);/);
  });

  it("HIDE_COPY keeps the whole titles and the announcements", async () => {
    const code = stripJsComments(await screen());
    const start = code.indexOf("const HIDE_COPY = {");
    assert.ok(start > -1);
    const table = code.slice(start, code.indexOf("};", start));
    assert.match(table, /temperature: \{ title: "Hide temperature\?", done: "Temperature hidden" \}/);
    assert.match(table, /precipitation: \{ title: "Hide precipitation\?", done: "Precipitation hidden" \}/);
    assert.match(table, /airQuality: \{ title: "Hide air quality\?", done: "Air quality hidden" \}/);
    assert.match(table, /uv: \{ title: "Hide UV index\?", done: "UV index hidden" \}/);
  });
});

describe("the titles are styled by tokens", () => {
  it("the title of a window (the city window and the wizard) takes the same weight and size tokens; its margin is the shell's", async () => {
    const found = cssRules(await read("windows.css")).filter((r) => r.selector === ".window__title");
    assert.equal(found.length, 1);
    assert.match(found[0].body, /font-weight: var\(--font-weight-title\);/);
    assert.match(found[0].body, /font-size: var\(--font-size-title\);/);
    assert.match(found[0].body, /margin: 0;/);
  });
});
