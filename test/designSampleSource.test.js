import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { themeBlocks } from "./themeBlocks.js";

// The sample page, docs/design-system-sample.html, is generated from the four stylesheets by scripts/build-sample-page.mjs
// (command: node scripts/build-sample-page.mjs). It shows every component of docs/design-system.md in both themes, side by side,
// with no script and no request. These tests read the page, the stylesheets and docs/design-system.md as text, and never run git.

const ROOT = new URL("../", import.meta.url);
const COMMAND = "node scripts/build-sample-page.mjs";

const read = (path) => readFile(new URL(path, ROOT), "utf8");
const page = () => read("docs/design-system-sample.html");

// ---------------------------------------------------------------------------------------------------------------------------
// Small readers

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

// The body of the first block that opens with `prelude {` (balanced braces; quotes and url() with a data URI are skipped).
function blockAfter(text, prelude) {
  const start = text.indexOf(`${prelude} {`);
  if (start < 0) return null;
  let depth = 0;
  let quote = "";
  for (let i = start + prelude.length + 1; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start + prelude.length + 2, i);
    }
  }
  return null;
}

// The custom properties declared in a block of declarations (a declaration starts the block or follows `;`).
const customProperties = (body) => [...stripComments(body).matchAll(/(?:^|;)\s*(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]);

async function tokenSets() {
  const css = stripComments(await read("src/design-tokens.css"));
  return { light: customProperties(blockAfter(css, ":root")), dark: customProperties(themeBlocks(css).dark) };
}

// The two theme containers of the page: the markup of each, cut at the opening tags.
function containers(html) {
  const lightAt = html.indexOf('<div class="sample-theme" data-sample-theme="light"');
  const darkAt = html.indexOf('<div class="sample-theme" data-sample-theme="dark"');
  assert.ok(lightAt >= 0 && darkAt > lightAt, "the two containers data-sample-theme=light and data-sample-theme=dark, light first");
  return { light: html.slice(lightAt, darkAt), dark: html.slice(darkAt) };
}

// The markup alone, with the <style> blocks cut out.
const markupOf = (html) => html.replace(/<style[\s\S]*?<\/style>/g, "");
const styleOf = (html) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");

const classesIn = (markup) => new Set([...markup.matchAll(/\sclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean)));

// ---------------------------------------------------------------------------------------------------------------------------

describe("sample page: self-contained (a)", () => {
  it("exists and asks for nothing from the network", async () => {
    const html = await page();
    assert.ok(html.length > 5000, "the page has content");
    assert.doesNotMatch(html, /<script/i, "no script at all: the page is static");
    assert.doesNotMatch(html, /@import/i, "no @import");
    for (const m of html.matchAll(/\s(?:href|src|srcset|poster|action)="([^"]*)"/gi)) {
      assert.doesNotMatch(m[1], /^(?:[a-z][a-z0-9+.-]*:)?\/\//i, `an attribute that names a remote address: ${m[0].trim()}`);
    }
    assert.doesNotMatch(html, /<(?:iframe|object|embed|video|audio|source|link)\b/i, "no element that fetches");
    // The tile with a site icon is an image; its address is an inline data: URI, never a remote one.
    for (const m of html.matchAll(/<img\b[^>]*>/gi)) assert.match(m[0], /\ssrc="data:image\/png;base64,[A-Za-z0-9+/=]+"/, `an <img> whose src is not an inline data: image: ${m[0].slice(0, 80)}`);
    // url(...) targets: a data: URI is a name for an inline image, the font is a relative path into src/fonts/; nothing else.
    const targets = [...html.matchAll(/url\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^)"']*))\s*\)/gi)].map((m) => (m[1] ?? m[2] ?? m[3] ?? "").trim());
    assert.ok(targets.length > 0);
    for (const target of targets) {
      if (target.startsWith("data:")) continue;
      assert.doesNotMatch(target, /^(?:[a-z][a-z0-9+.-]*:)?\/\//i, `a remote url(): ${target.slice(0, 60)}`);
      assert.match(target, /^\.\.\/src\/fonts\/onest-[a-z-]+\.woff2$/, `a url() that is neither data: nor the vendored font: ${target.slice(0, 60)}`);
    }
  });
});

describe("sample page: two theme containers (b)", () => {
  it("has data-sample-theme=light and data-sample-theme=dark, once each", async () => {
    const html = markupOf(await page());
    assert.equal([...html.matchAll(/<[^>]*\sdata-sample-theme="light"/g)].length, 1);
    assert.equal([...html.matchAll(/<[^>]*\sdata-sample-theme="dark"/g)].length, 1);
    containers(await page());
  });

  it("holds the same structure in both (ids differ by the theme suffix only)", async () => {
    const { light, dark } = containers(markupOf(await page()));
    const norm = (s, theme) => s.replaceAll(`-${theme}"`, '-THEME"').replaceAll(`-${theme} `, "-THEME ").replace(/data-sample-theme="[a-z]+"/, "").replace(/<h1 class="sample-h1">[^<]*<\/h1>/, "<h1/>").replace(/(<tr data-token="[^"]+">.*?<\/th>.*?<\/td>)<td>.*?<\/td>/g, "$1<td>VALUE</td>").replace(/<\/main>[\s\S]*$/, "").replace(/\s+/g, " ").trim();
    assert.equal(norm(dark, "dark"), norm(light, "light"));
  });
});

describe("sample page: tokens (c, d)", () => {
  it("has a token table row for every custom property of design-tokens.css, in each theme", async () => {
    const { light, dark } = await tokenSets();
    const names = [...new Set([...light, ...dark])];
    assert.ok(names.length > 100, `the tokens file declares ${names.length} custom properties`);
    const both = containers(await page());
    for (const theme of ["light", "dark"]) {
      const rows = new Set([...both[theme].matchAll(/<tr data-token="(--[a-z0-9-]+)"/g)].map((m) => m[1]));
      const missing = names.filter((name) => !rows.has(name));
      assert.deepEqual(missing, [], `${theme}: custom properties of design-tokens.css without a table row on the page (rebuild: ${COMMAND})`);
    }
  });

  it("declares as many custom properties in its dark block as design-tokens.css does", async () => {
    const { light, dark } = await tokenSets();
    const style = stripComments(styleOf(await page()));
    const pageDark = customProperties(blockAfter(style, '[data-sample-theme="dark"]'));
    assert.equal(pageDark.length, dark.length, `the dark block of the page and of design-tokens.css (rebuild: ${COMMAND})`);
    assert.deepEqual([...pageDark].sort(), [...dark].sort());
    const pageLight = customProperties(blockAfter(style, "[data-sample-theme]"));
    assert.equal(pageLight.length, light.length, `the light block of the page and the :root block of design-tokens.css (rebuild: ${COMMAND})`);
  });
});

describe("sample page: the system theme changes nothing", () => {
  it("has no prefers-color-scheme, no :root, no html or body selector left", async () => {
    const style = stripComments(styleOf(await page()));
    assert.doesNotMatch(style, /prefers-color-scheme/);
    assert.doesNotMatch(style, /:root/);
    assert.doesNotMatch(style, /(?:^|[}\s,{>+~])(?:html|body)(?=[\s,{:.#[>+~]|$)/m, "an html or body selector survived");
    assert.match(style, /\[data-sample-theme="light"\]\s*\{[^}]*color-scheme:\s*light/);
    assert.match(style, /\[data-sample-theme="dark"\]\s*\{[^}]*color-scheme:\s*dark/);
    assert.match(style, /@media \(prefers-contrast: more\)/, "prefers-contrast stays a media query");
    assert.match(style, /@media \(forced-colors: active\)/, "forced-colors stays a media query");
  });
});

describe("sample page: forced states", () => {
  it("carries a twin of every :hover, :active and :focus-visible selector", async () => {
    const style = stripComments(styleOf(await page()));
    for (const [pseudo, state] of [[":hover", "hover"], [":active", "pressed"], [":focus-visible", "focus"]]) {
      assert.ok(style.includes(pseudo), `the sheets use ${pseudo}`);
      assert.ok(style.includes(`[data-sample-state~="${state}"]`), `the twin of ${pseudo}`);
    }
    // a selector that names :hover alone must be followed by its twin in the same prelude: count of preludes with :hover but no twin is zero
    const preludes = [...style.matchAll(/([^{}]+)\{/g)].map((m) => m[1]);
    for (const [pseudo, state] of [[":hover", "hover"], [":active", "pressed"]]) {
      const bare = preludes.filter((p) => p.includes(pseudo) && !p.includes(`[data-sample-state~="${state}"]`));
      assert.deepEqual(bare, [], `a selector with ${pseudo} and no [data-sample-state~="${state}"] twin`);
    }
  });

  it("shows hover, pressed and focus beside rest, each labelled, in both themes", async () => {
    const html = markupOf(await page());
    const both = containers(html);
    for (const theme of ["light", "dark"]) {
      for (const state of ["hover", "pressed", "focus"]) {
        assert.match(both[theme], new RegExp(`data-sample-state="[^"]*\\b${state}\\b`), `${theme}: an instance in state ${state}`);
      }
      const labels = [...both[theme].matchAll(/<figcaption class="sample-state">([^<]+)<\/figcaption>/g)].map((m) => m[1]);
      assert.ok(labels.length > 30, `${theme}: state captions (${labels.length})`);
    }
  });
});

describe("sample page: ids (a duplicate in two themes would break aria and for)", () => {
  it("has unique ids and every reference resolves", async () => {
    const html = markupOf(await page());
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.filter((id, i) => ids.indexOf(id) !== i).join(", ")}`);
    const set = new Set(ids);
    for (const m of html.matchAll(/\s(?:for|aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g)) {
      for (const id of m[1].split(/\s+/)) assert.ok(set.has(id), `${m[0].trim()} points at a missing id`);
    }
  });
});

describe("sample page: components (g)", () => {
  it("shows every class that the Components section of docs/design-system.md names", async () => {
    const doc = await read("docs/design-system.md");
    const from = doc.indexOf("\n## Components");
    const to = doc.indexOf("\n## Surfaces");
    assert.ok(from > 0 && to > from, "the Components and Surfaces sections of docs/design-system.md");
    const section = doc.slice(from, to);
    const named = new Set();
    for (const span of section.matchAll(/`([^`]+)`/g)) {
      for (const m of span[1].matchAll(/(?<![\w/.-])\.([a-z][a-z0-9_-]*)(?![\w-]*\()/g)) named.add(m[1]);
    }
    assert.ok(named.size > 25, `classes named in the Components section: ${named.size}`);
    // Named in the section but impossible in the markup, with the reason: each is a class the document says is gone, or a class that is not an element's.
    const EXCEPTIONS = new Map([
      ["segmented--toggle", "no longer in the code; the document names it as the class the chip group replaced"]
    ]);
    const shown = classesIn(markupOf(await page()));
    const missing = [...named].filter((name) => !shown.has(name) && !EXCEPTIONS.has(name));
    assert.deepEqual(missing, [], "classes of the Components section that the sample page does not show (add them to the page in scripts/build-sample-page.mjs, or to EXCEPTIONS with a reason)");
    for (const [name, reason] of EXCEPTIONS) {
      assert.ok(reason.length >= 20, name);
      assert.ok(named.has(name), `the exception ${name} is not named in the Components section any more: remove it`);
      assert.ok(!shown.has(name), `${name} is an exception and must not be drawn`);
    }
  });

  it("draws the icons of src/icons.js (imported, not copied), at stroke 2 and 1.5", async () => {
    const { ICON_PATHS } = await import(new URL("src/icons.js", ROOT));
    const html = markupOf(await page());
    for (const [name, inner] of Object.entries(ICON_PATHS)) assert.ok(html.includes(inner), `the icon ${name}`);
    assert.match(html, /<span class="icon icon--lg" aria-hidden="true"><svg /);
    assert.match(html, /<span class="icon" aria-hidden="true"><svg /);
  });
});

describe("sample page: the file is the generator's output", () => {
  it(`is what \`${COMMAND}\` writes`, async () => {
    const { buildSamplePage } = await import(new URL("scripts/build-sample-page.mjs", ROOT));
    const { html } = buildSamplePage();
    const onDisk = await page();
    assert.ok(html === onDisk, `docs/design-system-sample.html differs from the generator output: run \`${COMMAND}\` and commit the page`);
  });

  it("names its command at the top of the page and the generator", async () => {
    const html = await page();
    assert.ok(html.slice(0, 1500).includes(COMMAND), "the command at the top of the page");
    const generator = await read("scripts/build-sample-page.mjs");
    assert.ok(generator.slice(0, 2500).includes(COMMAND), "the command at the top of the generator");
    assert.match(generator.slice(0, 2500), /copied from `[0-9a-f]{7,}`/, "the generator names the commit that the markup was copied from");
  });
});

describe("sample page: no git (e)", () => {
  it("neither this test nor the generator runs git or a child process", async () => {
    for (const file of ["test/designSampleSource.test.js", "scripts/build-sample-page.mjs"]) {
      const source = await read(file);
      const banned = ["node:" + "child_process", 'from "' + 'child_process"', "exec" + "Sync", "execFile" + "Sync", "spawn" + "Sync"];
      for (const word of banned) assert.ok(!source.includes(word), `${file} uses ${word}`);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// The reader of the stylesheets: it reaches the end of the text, closes every block, and refuses what it does not read.

describe("sample page: the stylesheet reader stops on what it cannot read", async () => {
  const { parseCss, translateCss } = await import(new URL("scripts/build-sample-page.mjs", ROOT));

  it("reads a plain rule", () => {
    assert.doesNotThrow(() => parseCss("a { color: red }"));
  });

  it("stops at an unclosed block, an unmatched brace, an unterminated string or comment, with the line", () => {
    assert.throws(() => parseCss("a { color: red;"), /ends inside a block \(line 1\)/);
    assert.throws(() => parseCss("a { color: red }\n}"), /unmatched \} \(line 2\)/);
    assert.throws(() => parseCss('a { content: "x }'), /unterminated string/);
    assert.throws(() => parseCss("/* open"), /unterminated comment/);
    assert.throws(() => parseCss("a { color: (red }"), /unclosed \(/);
  });

  it("stops at a rule inside a style rule (nesting), with `&` or without", () => {
    assert.throws(() => parseCss("a { b { color: red } }"), /CSS nesting/);
    assert.throws(() => parseCss("a { &:hover { color: red } }"), /CSS nesting/);
  });

  it("stops at @import, @charset and a backslash outside a string", () => {
    assert.throws(() => parseCss("@import url(x.css);"), /statement without a block/);
    assert.throws(() => parseCss('@charset "utf-8";'), /statement without a block/);
    assert.throws(() => parseCss("a\\b { color: red }"), /backslash/);
  });

  it("stops at an at-rule it does not know, naming the sheet", () => {
    assert.throws(() => translateCss("x.css", "@foo { .a { color: red } }"), /x\.css: an unhandled at-rule @foo/);
  });

  it("stops when a data-page-moment or data-page-fade selector survives off .sample-screen", () => {
    assert.throws(() => translateCss("x.css", ".a[data-page-moment] .b { color: red }"), /x\.css: a data-page-moment or data-page-fade selector survived/);
    assert.throws(() => translateCss("x.css", ".a[data-page-fade] { color: red }"), /survived off \.sample-screen/);
    assert.doesNotThrow(() => translateCss("x.css", "html[data-page-moment] body::before { opacity: 1 }"));
  });

  it("stops when html or body survives as a type selector (also after a combinator)", () => {
    assert.throws(() => translateCss("x.css", "html > body .a { color: red }"), /x\.css: html or body as a selector survived/);
    assert.throws(() => translateCss("x.css", ".a:not(body) { color: red }"), /html or body as a selector survived/);
  });

  it("makes a negated state also exclude the state drawn on the page (`:not(:focus-visible)`)", () => {
    const css = translateCss("x.css", ".t:not(:focus-visible) { outline-color: red } .u:hover:not(:disabled):not(:focus-visible) { color: red } .v:not(:hover) { color: blue }");
    assert.ok(css.includes('.t:not(:focus-visible):not([data-sample-state~="focus"])'), "the original selector excludes the drawn focus");
    assert.ok(css.includes('.u:hover:not(:disabled):not(:focus-visible):not([data-sample-state~="focus"])'), "also after other pseudo-classes");
    assert.ok(css.includes('.v:not(:hover):not([data-sample-state~="hover"])'), "the same for hover");
  });

  it("translates the system theme and the root without leaving them behind", () => {
    const css = translateCss("x.css", ':root { --x: 1 } @media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) { --x: 2 } }');
    assert.doesNotMatch(css, /prefers-color-scheme|:root/);
    assert.match(css, /\[data-sample-theme="dark"\]/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// The long dash and the texts of the product.

describe("sample page: the long dash and the product texts", () => {
  const LONG_DASH = String.fromCharCode(0x2014);

  it("holds no long dash byte in the public files; the product's dash is a character reference", async () => {
    for (const file of ["docs/design-system-sample.html", "scripts/build-sample-page.mjs", "test/designSampleSource.test.js", "docs/design-system.md"]) {
      assert.ok(!(await read(file)).includes(LONG_DASH), `${file} holds a long dash`);
    }
  });

  it("shows the value of a tile without data in edit mode as the product writes it, and Retry outside it", async () => {
    const { weatherModel } = await import(new URL("scripts/build-sample-page.mjs", ROOT));
    const model = weatherModel({ metric: "temperature", w: 1, h: 1, result: "error" });
    assert.equal(model.primary, LONG_DASH, "the product's value of an error tile");
    const html = await page();
    assert.match(html, /<span class="weather-tile__again"><span>Retry<\/span>/);
    const values = [...html.matchAll(/<span class="weather-tile__primary">([^<]*)<\/span>/g)].map((m) => m[1]);
    const decoded = values.map((v) => v.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))));
    assert.ok(decoded.includes(model.primary), "an error tile on the page carries the value of the product after decoding");
    assert.ok(values.includes("&#8212;"), "the dash is written as a character reference");
  });

  it("finds each product text in src/, and names a string that is gone", async () => {
    const { productText } = await import(new URL("scripts/build-sample-page.mjs", ROOT));
    const source = 'const a = "Your grid couldn\'t be read."; const b = `Delete ${label}`; const c = "Add weather tile\u2026";';
    assert.equal(productText(source, "Your grid couldn't be read."), "Your grid couldn't be read.");
    assert.equal(productText(source, "Delete ${label}", { label: "Example" }), "Delete Example");
    assert.equal(productText(source, "Add weather tile\u2026"), "Add weather tile\u2026");
    assert.throws(() => productText(source, "Weather is unavailable right now."), /Weather is unavailable right now\./);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Run 65, Task 5 (docs/visual-language-moments.md AS-VLM-14): the four components, the accent button, the ring and the wallpaper frames on the page.

describe("sample page: the new look of docs/visual-language-moments.md", () => {
  const sectionOf = (html, theme, idPrefix) => {
    const container = html.slice(html.indexOf(`data-sample-theme="${theme}" data-sample-cell`));
    const from = container.indexOf(`<h2 class="sample-h2" id="${idPrefix}`);
    const to = container.indexOf("</section>", from);
    return from < 0 ? "" : container.slice(from, to);
  };

  it("has a section of the four components in both themes, with the rows and states of decision 5", async () => {
    const html = markupOf(await page());
    for (const theme of ["light", "dark"]) {
      const five = sectionOf(html, theme, `sample-five-${theme}`);
      assert.ok(five.length > 0, `the section sample-five-${theme}`);
      for (const title of ["Icon bar", "Strip with an action", "Tag", "Counter pill"]) assert.ok(five.includes(`>${title}</h3>`), title);
      for (const state of ["rest", "hover", "focus", "pressed", "one line", "wrapped at 280px", "no tone", "green", "orange", "red", "short number", "long number"]) {
        assert.ok(five.includes(`>${state}</figcaption>`), `${theme}: the state ${state}`);
      }
      // Retired (docs/window-shell.md decision 6): the demo of .choice-row, whose rules left the sheets.
      assert.match(five, /<div class="icon-bar" role="group" aria-label="[^"]+">/);
      assert.match(five, /<button type="button" class="icon-bar__button" aria-label="[^"]+" aria-pressed="true"/);
      assert.match(five, /<div class="action-strip"><p class="action-strip__text">Grid tidied\.<\/p>/);
      assert.match(five, /<span class="tag" data-tone="red">/);
      assert.match(five, /<span class="counter">12345 of 20000<\/span>/);
    }
  });

  it("says in its section note that three of the four have no consumer yet", async () => {
    assert.match(await page(), /the strip has its first screen, "Grid tidied\." with Undo; no screen of the product builds the other three yet/);
  });

  it("lays the cards of the dialogs and of the first run in the flow of a frame without a height, so the centring of the product does not move them out of it", async () => {
    const html = await page();
    for (const selector of [".sample-stage--dialog .desktop-dialog", ".sample-theme .window.window"]) {
      const at = html.lastIndexOf(`${selector} {`);
      assert.ok(at > 0, `${selector} has a rule`);
      const body = html.slice(at, html.indexOf("}", at));
      assert.match(body, /top: auto; left: auto; transform: none;/, selector);
    }
  });

  it("draws the first run: Continue is off without a city and on with one, eight starter tiles with three marked, the locked state", async () => {
    const html = markupOf(await page());
    for (const theme of ["light", "dark"]) {
      const shown = new Map([...sectionOf(html, theme, `sample-dialog-${theme}`).matchAll(/<figure class="sample-fig[^"]*">([\s\S]*?)<figcaption class="sample-state">([^<]+)<\/figcaption>/g)].map((m) => [m[2], m[1]]));
      const button = (caption, text) => [...(shown.get(caption) ?? "").matchAll(/<button class="window-button[^>]*>[\s\S]*?<\/button>/g)].map((m) => m[0]).find((b) => b.replace(/<[^>]+>/g, "") === text) ?? "";
      assert.match(button("step 1: no city", "Continue"), /^<button[^>]*\bdisabled\b/, theme);
      assert.match(button("step 1: a marked city", "Continue"), /^<button(?![^>]*\bdisabled\b)/, theme);
      const two = shown.get("step 2: starter links") ?? "";
      assert.equal((two.match(/class="starter-tile"/g) ?? []).length, 8, theme);
      assert.equal((two.match(/<input[^>]*\bchecked\b/g) ?? []).length, 3, theme);
      const locked = shown.get("step 2: the links are written, the setup is not") ?? "";
      assert.match(locked, /data-starters-locked="true"[\s\S]*Couldn't save setup\. Try again\./, theme);
      assert.match(button("step 2: the links are written, the setup is not", "Back"), /^<button[^>]*\bdisabled\b/, theme);
    }
  });

  it("shows the waiting ring in three sizes and keeps the ring in the existing waiting and retrying tile samples", async () => {
    const html = markupOf(await page());
    for (const theme of ["light", "dark"]) {
      assert.ok(sectionOf(html, theme, `sample-tile-${theme}`).includes(">Waiting ring (20px, 32px and the corner ring)</h3>"), `${theme}: the ring row`);
    }
    assert.ok((html.match(/<span class="wait-ring wait-ring--corner" aria-hidden="true">/g) ?? []).length >= 4, "corner rings");
    assert.ok((html.match(/<span class="wait-ring" aria-hidden="true">/g) ?? []).length >= 8, "rings in the place of a value");
    assert.ok(!/weather-tile__primary">\u2026/.test(html), "no ellipsis stands in the place of a value");
  });

  it("draws the three frames of the wallpaper with the frame's own wall, in both themes", async () => {
    const html = markupOf(await page());
    for (const moment of ["wizard", "unreadable", "empty"]) {
      const count = (html.match(new RegExp(`<div class="sample-screen" data-page-moment="${moment}"><div class="sample-screen__wall"></div>`, "g")) ?? []).length;
      assert.equal(count, 2, `${moment}: one frame per theme`);
    }
  });

  it("makes the generator stop on null, undefined, NaN and [object Object] in a text or an attribute, and leaves a stylesheet alone", async () => {
    const { assertNoNullText } = await import(new URL("scripts/build-sample-page.mjs", ROOT));
    for (const bad of ["<p>Value: null</p>", "<p>undefined</p>", '<span data-w="null">x</span>', '<i aria-label="undefined"></i>', "<b>NaN px</b>", "<b>[object Object]</b>"]) {
      assert.throws(() => assertNoNullText(bad), /is in the markup of the page/, bad);
    }
    assert.doesNotThrow(() => assertNoNullText("<style>a{content:null}</style><p>nullable, a nullish value</p>"));
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// The window with steps and its parts (docs/window-shell.md decision 7, AS-WSH-24).

describe("sample page: the window with steps and its parts (AS-WSH-24)", () => {
  const windowSection = (html, theme) => {
    const from = html.indexOf(`id="sample-window-${theme}"`);
    return from < 0 ? "" : html.slice(from, html.indexOf("</section>", from));
  };
  // Each card with its caption: the figure of the page that holds it.
  const figures = (section) => new Map([...section.matchAll(/<figure class="sample-fig[^"]*">([\s\S]*?)<figcaption class="sample-state">([^<]+)<\/figcaption>/g)].map((m) => [m[2], m[1]]));

  it("shows the screens of decision 7 in both themes, each a card built with its step", async () => {
    const html = markupOf(await page());
    for (const theme of ["light", "dark"]) {
      const shown = figures(windowSection(html, theme));
      const screens = [
        ["first screen", "settings"], ["Appearance", "appearance"], ["Backup and import", "backup"], ["Export grid with a result", "export"],
        ["Import grid with an error", "import"], ["the choice: Add missing links", "import-choice"], ["the choice: Replace my grid", "import-choice"], ["Import bookmarks", "bookmarks"],
        ["the folders: everything marked", "bookmarks-choice"], ["the folders: one marked, hover and focus on a row", "bookmarks-choice"], ["the folders: none marked", "bookmarks-choice"],
        ["a working button", "export"]
      ];
      for (const [caption, step] of screens) {
        assert.match(shown.get(caption) ?? "", new RegExp(`<div class="window" role="dialog"[^>]*data-step="${step}"`), `${theme}: ${caption}`);
      }
      // the arrow is on every step but the first
      for (const [caption, step] of screens) assert.equal(shown.get(caption).includes('class="icon-button window__back"'), step !== "settings", `${theme}: the arrow of ${caption}`);
      assert.match(shown.get("Export grid with a result"), /role="status"[^>]*>8 links exported\.</, theme);
      assert.match(shown.get("Import grid with an error"), /role="alert"[^>]*>This file is too big to be a Quiet Tab grid file\.</, theme);
      assert.match(shown.get("the choice: Add missing links"), /window-button--primary/);
      assert.match(shown.get("the choice: Replace my grid"), /window-button--danger/);
      assert.match(shown.get("Import bookmarks"), /<ol class="numbered-lines"[^>]*>(?:<li[^>]*>[^<]+<\/li>){3}<\/ol>/, theme);
      const boxes = (caption) => [...shown.get(caption).matchAll(/<input class="folder-row__input"([^>]*)>/g)].map(([, attrs]) => (/ checked/.test(attrs) ? "checked" : /data-sample-state="mixed/.test(attrs) ? "mixed" : ""));
      assert.deepEqual(boxes("the folders: everything marked"), Array(6).fill("checked"), theme);
      assert.deepEqual(boxes("the folders: one marked, hover and focus on a row"), ["mixed", "mixed", "mixed", "checked", "", ""], theme);
      assert.deepEqual(boxes("the folders: none marked"), Array(6).fill(""), theme);
      assert.match(shown.get("a working button"), /<button class="window-button window-button--primary"[^>]* aria-busy="true"[^>]* data-working=""/, theme);
      assert.ok(shown.get("a working button").includes("Exporting\u2026"), theme);
    }
  });

  it("shows the parts Settings does not use itself: the field, the picture choice with icons, the ring of a row, the stage with a tile", async () => {
    const html = markupOf(await page());
    for (const theme of ["light", "dark"]) {
      const shown = figures(windowSection(html, theme));
      assert.match(shown.get("field at rest") ?? "", /<div class="window-field">/, theme);
      assert.match(shown.get("field with a clear button") ?? "", /window-field__clear[^>]*aria-label="Clear city"/, theme);
      assert.match(shown.get("field with an error") ?? "", /aria-invalid="true"[\s\S]*?role="alert">Couldn't save your city\./, theme);
      assert.match(shown.get("picture choice with icons") ?? "", /picture-choice picture-choice--icon/, theme);
      assert.match(shown.get("rows: a ring, a value, a disabled one") ?? "", /<span class="ring"><\/span>[\s\S]*aria-disabled="true"|aria-disabled="true"[\s\S]*<span class="ring"><\/span>/, theme);
      assert.match(shown.get("stage with a tile") ?? "", /<div class="tile-stage"[^>]*inert[^>]*aria-hidden="true"[\s\S]*class="favorite-tile"/, theme);
    }
  });

  it("draws every part of the window under the pointer and in keyboard focus", async () => {
    const html = markupOf(await page());
    const fieldset = (card, kind) => card.match(new RegExp(`<fieldset class="${kind}"[\\s\\S]*?</fieldset>`))?.[0] ?? "";
    for (const theme of ["light", "dark"]) {
      const shown = figures(windowSection(html, theme));
      for (const [caption, state] of [["the parts under the pointer", "hover"], ["the parts in keyboard focus", "focus"]]) {
        const card = shown.get(caption) ?? "";
        const stated = (part) => new RegExp(`class="${part}"[^>]* data-sample-state="${state}"`);
        for (const part of ["icon-button window__back", "icon-button window__close", "section-tile", "row", "icon-button window-field__clear"]) {
          assert.match(card, stated(part), `${theme}: ${part}, ${state}`);
        }
        // the pointer is over the label of a choice, the focus is on its radio
        for (const kind of ["row-group row-choice", "picture-choice picture-choice--picture", "picture-choice picture-choice--icon"]) {
          assert.match(fieldset(card, kind), stated(state === "hover" ? "choice" : "choice__input"), `${theme}: ${kind}, ${state}`);
        }
      }
    }
  });

  it("carries the look of the sheet of the windows: the red edge of a field, the stage and its change of size", async () => {
    const style = stripComments(styleOf(await page()));
    assert.match(style, /\.window-field \[aria-invalid="true"\]\s*\{[^}]*border-color:\s*var\(--danger\)/);
    assert.match(style, /\.tile-stage\s*\{[^}]*height:\s*176px/);
    assert.match(style, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.tile-stage__tile\s*\{[^}]*transition:[^;}]*420ms/);
  });

  it("takes the markup of the windows from the builders of src/windowShell.js, none of it written by hand", async () => {
    const generator = await read("scripts/build-sample-page.mjs");
    assert.match(generator, /from "\.\.\/src\/windowShell\.js"/);
    assert.doesNotMatch(generator, /class="(?:window|section-tile|row-group|row-choice|picture-choice|window-field|window-button|tile-stage)/);
  });
});

describe("sample page: the windows", () => {
  it("draws a window whose handle shows as one that can be moved, as the product does", async () => {
    const cards = (await page()).split('<div class="window" ').slice(1);
    const shown = cards.filter((card) => /<button class="icon-button window__move"(?![^>]* hidden)/.test(card));
    assert.ok(shown.length > 0, "no card with a handle was found");
    assert.deepEqual(shown.filter((card) => !/^[^>]* data-movable="true"/.test(card)).map((card) => card.slice(0, 120)), []);
  });
});
