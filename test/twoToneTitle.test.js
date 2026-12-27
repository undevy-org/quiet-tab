import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { splitTwoToneTitle } from "../src/favoritesShared.js";

// The two-tone title (docs/visual-language-controls.md decision 5, AS-VLC-09..11, run 62): the pure split of a heading's text, where the function is called, the markup it
// builds, and the rules that style the two parts.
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

describe("splitTwoToneTitle: the table of decision 5", () => {
  // [text, words of the lead, lead, tail]: the five titles of the table (Hide has four metrics, Delete takes the link's name after its own question)
  const TABLE = [
    ["Delete link? GitHub", 2, "Delete link?", "GitHub"],
    ["Hide temperature?", 1, "Hide", "temperature?"],
    ["Hide precipitation?", 1, "Hide", "precipitation?"],
    ["Hide air quality?", 1, "Hide", "air quality?"],
    ["Hide UV index?", 1, "Hide", "UV index?"],
    ["Reset grid?", 1, "Reset", "grid?"],
    ["Where should we show weather?", 4, "Where should we show", "weather?"],
    ["Add starter links", 2, "Add starter", "links"]
  ];
  for (const [text, words, lead, tail] of TABLE) {
    it(`"${text}" with ${words} lead word(s) is "${lead}" and "${tail}"`, () => {
      assert.deepEqual(splitTwoToneTitle(text, words), { lead, tail });
      assert.equal(`${lead} ${tail}`, text, "the lead, one space and the tail are the text");
    });
  }

  it("a link's name keeps its own spaces, punctuation and a second question mark", () => {
    assert.deepEqual(splitTwoToneTitle("Delete link? What?  A  name: (1)", 2), { lead: "Delete link?", tail: "What?  A  name: (1)" });
    assert.deepEqual(splitTwoToneTitle("Delete link? example.org/path?q=1", 2), { lead: "Delete link?", tail: "example.org/path?q=1" });
  });

  it("non-Latin text and emoji in the tail and in the name are kept verbatim", () => {
    assert.deepEqual(splitTwoToneTitle("Delete link? 日本語 🙂", 2), { lead: "Delete link?", tail: "日本語 🙂" });
    assert.deepEqual(splitTwoToneTitle("Delete link? Привет мир", 2), { lead: "Delete link?", tail: "Привет мир" });
    assert.deepEqual(splitTwoToneTitle("Delete link? 🙂", 2), { lead: "Delete link?", tail: "🙂" });
    assert.deepEqual(splitTwoToneTitle("Delete link? 👩‍👩‍👧 café ☕", 2), { lead: "Delete link?", tail: "👩‍👩‍👧 café ☕" });
    assert.deepEqual(splitTwoToneTitle("Hide 温度?", 1), { lead: "Hide", tail: "温度?" });
    for (const text of ["Delete link? 日本語 🙂", "Delete link? Привет мир"]) {
      const { lead, tail } = splitTwoToneTitle(text, 2);
      assert.equal(`${lead} ${tail}`, text);
    }
  });

  it("the run of spaces between the lead and the tail is not part of either", () => {
    assert.deepEqual(splitTwoToneTitle("Hide   temperature?", 1), { lead: "Hide", tail: "temperature?" });
  });

  it("a text with no tail, or a word count that is not a whole number of at least 1, is refused", () => {
    assert.throws(() => splitTwoToneTitle("Reset", 1), RangeError);
    assert.throws(() => splitTwoToneTitle("Reset grid?", 2), RangeError);
    assert.throws(() => splitTwoToneTitle("Reset grid?", 0), RangeError);
    assert.throws(() => splitTwoToneTitle("Reset grid?", 1.5), RangeError);
    assert.throws(() => splitTwoToneTitle("Reset grid?", -1), RangeError);
    assert.throws(() => splitTwoToneTitle("Reset grid?"), RangeError);
    assert.throws(() => splitTwoToneTitle("", 1), RangeError);
    assert.throws(() => splitTwoToneTitle(undefined, 1), RangeError);
    assert.throws(() => splitTwoToneTitle("Delete link?   ", 2), RangeError, "a name of spaces only is no tail");
  });
});

describe("createTwoToneTitle: where it is called and what it builds (newtab.js)", () => {
  it("is defined once and called in the Delete dialog only; every other title is one text (docs/visual-style-fill.md decision 8)", async () => {
    const code = stripJsComments(await read("newtab.js"));
    const calls = [...code.matchAll(/createTwoToneTitle\(/g)].length;
    assert.equal(calls, 2, "one definition and one call");
    assert.equal([...code.matchAll(/function createTwoToneTitle\(/g)].length, 1);
    const dialogs = functionText(code, "buildDialogContent");
    const caseText = (kind) => {
      const start = dialogs.indexOf(`case "${kind}":`);
      assert.notEqual(start, -1, `case ${kind} exists`);
      const next = dialogs.indexOf("\n    case \"", start + 1);
      return dialogs.slice(start, next === -1 ? dialogs.length : next);
    };
    assert.match(caseText("confirm-delete"), /createTwoToneTitle\(/, "confirm-delete has the two-tone title");
    assert.match(caseText("confirm-reset-grid"), /title\.textContent = "Reset grid\?";/);
    assert.match(caseText("confirm-hide-weather"), /title\.textContent = HIDE_COPY\[weatherMetricKey\(item\.id\)\]\.title;/);
    for (const kind of ["add-link", "edit-link", "edit-weather", "confirm-reset-grid", "confirm-hide-weather"]) assert.doesNotMatch(caseText(kind), /createTwoToneTitle\(/, `${kind} keeps its one-line title`);
    assert.match(code, /name: "starters",\s*title: "Add starter links",/, "wizard step 2");
    assert.match(code, /name: "city",\s*title: "Where should we show weather\?",/, "wizard step 1");
  });

  it("the city window's title stays one text node (City), written by the shell as text", async () => {
    const code = stripJsComments(await read("newtab.js"));
    assert.match(code, /const cityWindowStep = \{\s*name: "city",\s*title: "City",/);
    assert.match(stripJsComments(await read("windowShell.js")), /title\.textContent = entry\.step\.title;/);
  });

  it("builds its parts with text nodes only: two spans, one space, no innerHTML, and no insertAdjacent markup", async () => {
    const body = functionText(stripJsComments(await read("newtab.js")), "createTwoToneTitle");
    assert.match(body, /splitTwoToneTitle\(/);
    assert.match(body, /two-tone-title__lead/);
    assert.match(body, /two-tone-title__tail/);
    assert.match(body, /document\.createTextNode\(" "\)/, "one text node of a single space between the parts");
    assert.doesNotMatch(body, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser/);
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

  it("the Delete tail is the link's name, else its domain", async () => {
    const dialogs = functionText(stripJsComments(await read("newtab.js")), "buildDialogContent");
    const start = dialogs.indexOf('case "confirm-delete":');
    const text = dialogs.slice(start, dialogs.indexOf('case "confirm-reset-grid":'));
    assert.match(text, /createTwoToneTitle\(title, `Delete link\? \$\{[^}]*item\.label[^}]*item\.domain[^}]*\}`, 2\)/);
  });
});

describe("the two parts of the title are styled by tokens (surfaces.css)", () => {
  it("the lead is the title weight token and nothing else", async () => {
    const rules = cssRules(await read("surfaces.css")).filter((r) => r.selector === ".two-tone-title__lead");
    assert.equal(rules.length, 1);
    assert.equal(rules[0].body, "font-weight: var(--font-weight-title);");
  });

  it("the tail is a block of at most two lines in the tail colour and the tail weight tokens", async () => {
    const rules = cssRules(await read("surfaces.css")).filter((r) => r.selector === ".two-tone-title__tail");
    assert.equal(rules.length, 1);
    const body = rules[0].body;
    assert.match(body, /color: var\(--color-title-tail\);/);
    assert.match(body, /font-weight: var\(--font-weight-title-tail\);/);
    assert.match(body, /display: -webkit-box;/);
    assert.match(body, /-webkit-box-orient: vertical;/);
    assert.match(body, /-webkit-line-clamp: 2;/);
    assert.match(body, /overflow: hidden;/);
    assert.match(body, /overflow-wrap: anywhere;/);
    assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b|rgb|hsl|font-size|margin|line-height/i, "no colour literal, and no size or spacing of its own: the tail has the heading's");
  });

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

  it("no rule colours the tail with the muted text colour directly, so the token is the one place that says what the second tone is", async () => {
    const tail = cssRules(await read("surfaces.css")).filter((r) => r.selector.includes("two-tone-title__tail"));
    assert.ok(tail.length >= 1);
    for (const r of tail) assert.doesNotMatch(r.body, /--color-text-muted|--muted\b/);
  });
});
