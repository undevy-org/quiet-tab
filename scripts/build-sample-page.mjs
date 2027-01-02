// Builds docs/design-system-sample.html: every component of docs/design-system.md, drawn by the real stylesheets, in the light and the dark theme side by side.
//
//   Command: node scripts/build-sample-page.mjs          (writes the page and prints the number of components and states)
//            node scripts/build-sample-page.mjs --selftest (two builds into a temporary folder must be the same bytes; prints `ok`)
//   Rebuild after a change of src/design-tokens.css, controls.css, surfaces.css, windows.css, newtab.css, src/icons.js, src/windowShell.js or another src/ file imported below (test/designSampleSource.test.js fails on a stale page),
//   and after a change of the markup of a builder in newtab.js, windowsScreen.js, gridActionsScreen.js, firstRunScreen.js, settingsScreen.js, weatherScreen.js, tileNodes.js or pageTooltip.js of src/: that markup is copied below and edited by hand; no test sees a miss.
//
// The page is static: no script, no request (the font is the vendored one, by a relative path). The five stylesheets are read, not copied by hand:
//   - `:root`, `html` and `body` become the two theme containers, [data-sample-theme="light"] and [data-sample-theme="dark"];
//   - every dark block of the system-theme media query, also the nested ones, becomes a rule under [data-sample-theme="dark"], so the viewer's system theme changes nothing
//     and a derived token (--bg: var(--color-bg)) is computed in its own container;
//   - prefers-contrast and forced-colors stay media queries, with their selectors translated;
//   - every :hover, :active, :focus-visible, :focus and :focus-within selector gets a twin on [data-sample-state~="hover" | "pressed" | "focus"], so the states can be drawn
//     beside the rest state without a pointer; disabled, selected, checked and the like are the real attributes;
//   - html::before and html::after (the glow and the grain) become .sample-screen::before and ::after: a frame that is a page of its own size, with the radii of the glow
//     in container units (cqmax) in place of the viewport units (vmax) of the real page; a frame of 16:10 shows the glow of a 1280 by 800 window.
// The markup is copied from these builders as they stand at the commit copied from `626ca4f` (main): those of weatherScreen.js (createWeatherMetricTile, createCityHintTile), of src/windowsScreen.js (createSegmentedOption, createToggleGroup, buildDialogContent), of src/newtab.js
// (fillAddMenu), of src/tileNodes.js (createFavoriteTile, createChromeTile, createRemoveBadge) and of src/pageTooltip.js (showTooltipFor); buildOnboardingWizard and startersStep stand in src/firstRunScreen.js. A change of a builder
// that changes the markup or a class is a change of this file, and the page is rebuilt (no test sees a changed builder: compare the look with the page).
// The windows with steps are not copied: the builders of src/windowShell.js run here on a small stand-in for the DOM, and what they made is written out. Only what a
// step puts into its body (the step objects of src/settingsScreen.js and of src/firstRunScreen.js, whose factories need the whole page) is written again below, with the product's texts through `P`.
// The text of a tile (letter, name and host lines, weather values) comes from the pure functions the product uses (favoriteTileText, describeWeatherMetric,
// tileFillChannels), and the icons from src/icons.js, imported.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cityNote, createCityPicker, createSuggestion } from "../src/cityPicker.js";
import { createGridPair } from "../src/confirmWindows.js";
import { tileFillChannels, fallbackColorForDomain } from "../src/favoriteColor.js";
import { getFavoriteLetter } from "../src/favoriteIcon.js";
import { favoriteTileText, favoriteTileName } from "../src/favoritesShared.js";
import { createIconNode, ICON_PATHS, LARGE_ICON_MIN } from "../src/icons.js";
import { createGridPreview } from "../src/gridPreview.js";
import { ONBOARDING_STARTER_LINKS } from "../src/onboardingStarters.js";
import { sampleTiles, sizeForAllText } from "../src/sizeForAll.js";
import { describeWeatherMetric } from "../src/weatherTiles.js";
import { createReasonLabel } from "../src/linkWindow.js";
import { cityLine, weatherLimits } from "../src/weatherWindow.js";
import {
  createNode, createPictureChoice, createRowChoice, createRowGroup, createSectionTiles, createTileStage, createWindowActions, createWindowButton,
  createWindowField, createWindowShell, createWindowText, describeBy
} from "../src/windowShell.js";

export const COMMAND = "node scripts/build-sample-page.mjs";
export const OUTPUT = "docs/design-system-sample.html";
const SHEETS = ["design-tokens.css", "controls.css", "surfaces.css", "windows.css", "newtab.css"];
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ===========================================================================================================================
// 1. The stylesheets: read, parse, translate

const norm = (s) => s.replace(/\s+/g, " ").trim();

// A statement is { decl } or { prelude, body: [statements], line }. Comments are dropped (their newlines stay, so a position is a real line); quotes and parentheses
// (a data: URI holds `;`, `{` and `)`) are skipped. The parser stops with an error, never with less output: a stray or a missing brace, a backslash outside a
// quotation (an escaped brace is not read here), an @import or @charset, a rule inside a style rule (CSS nesting) and a text that ends inside a block.
export function parseCss(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const lineOf = (at) => text.slice(0, at).split("\n").length;
  const fail = (message, at) => {
    throw new Error(`${message} (line ${lineOf(at)})`);
  };
  if (text.includes("/*")) fail("an unterminated comment", text.indexOf("/*"));
  let i = 0;
  function statements(depth) {
    const out = [];
    let buffer = "";
    let bufferAt = i;
    let parens = 0;
    let quote = "";
    const push = (decl) => {
      if (decl.startsWith("@")) fail(`a statement without a block: ${decl.slice(0, 40)}`, bufferAt);
      out.push({ decl });
    };
    while (i < text.length) {
      const ch = text[i];
      if (quote) {
        buffer += ch;
        if (ch === "\\") fail("a backslash escape inside a quotation is not read", i);
        else if (ch === quote) quote = "";
        i += 1;
        continue;
      }
      if (ch === "\\") fail("a backslash outside a quotation (an escaped selector or value is not read)", i);
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "(") parens += 1;
      else if (ch === ")") parens -= 1;
      if (parens < 0) fail("an unmatched )", i);
      if (parens === 0 && !quote && ch === "{") {
        i += 1;
        const prelude = norm(buffer);
        out.push({ prelude, line: lineOf(bufferAt), body: statements(depth + 1) });
        buffer = "";
        bufferAt = i;
        continue;
      }
      if (parens === 0 && !quote && ch === ";") {
        if (buffer.trim()) push(norm(buffer));
        buffer = "";
        i += 1;
        bufferAt = i;
        continue;
      }
      if (parens === 0 && !quote && ch === "}") {
        if (depth === 0) fail("an unmatched }", i);
        if (buffer.trim()) push(norm(buffer));
        i += 1;
        return out;
      }
      if (buffer.trim() === "") bufferAt = i;
      buffer += ch;
      i += 1;
    }
    if (quote) fail("an unterminated string", bufferAt);
    if (parens !== 0) fail("an unclosed (", bufferAt);
    if (depth > 0) fail("the text ends inside a block", text.length);
    if (buffer.trim()) push(norm(buffer));
    return out;
  }
  const tree = statements(0);
  // The nesting check: a style rule holds declarations only (a rule inside one is CSS nesting, `&` or not); the body of @media and @supports holds rules.
  (function check(nodes, inStyleRule) {
    for (const node of nodes) {
      if (node.prelude === undefined) continue;
      if (inStyleRule) throw new Error(`a rule inside a style rule (CSS nesting): ${node.prelude.slice(0, 50)} (line ${node.line})`);
      const isStyleRule = !node.prelude.startsWith("@") || node.prelude.startsWith("@font-face");
      check(node.body, isStyleRule);
    }
  })(tree, false);
  return tree;
}

// Top-level comma split that respects (), [] and quotes (`:is(.a, .b)`, `[data-x="a,b"]`).
function splitTop(list) {
  const parts = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < list.length; i += 1) {
    const ch = list[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(list.slice(start).trim());
  return parts.filter(Boolean);
}

const THEME = "[data-sample-theme]";
const DARK = '[data-sample-theme="dark"]';
const STATE_TWINS = [
  [/:hover(?![\w-])/g, "hover"],
  [/:active(?![\w-])/g, "pressed"],
  [/:focus-visible(?![\w-])/g, "focus"],
  [/:focus-within(?![\w-])/g, "focus"],
  [/:focus(?![\w-])/g, "focus"],
  [/:indeterminate(?![\w-])/g, "mixed"] // a page without a script cannot set it: there is no such attribute
];

// Rules that the page leaves out, each with its reason. Matched against the whole selector list of a rule.
const DROPPED = [
  { match: /^:root:where\(\[data-theme="(?:dark|light)"\]\)$/, reason: "the dark tokens for a chosen Dark, and for a chosen Light under a dark system with forced colors: the same list as the one of the system theme, which the dark container takes" },
  { match: /^:root\[data-theme(?:="(?:light|dark)")?\]$/, reason: "color-scheme of a chosen theme; each container has its own" },
  { match: /^html\[data-theme-switch\]/, reason: "turns the transitions off while the theme changes; nothing changes here" },
  { match: /^body:has\(\.desktop-grid/, reason: "hides the action panel while a tile is dragged; here a dragged tile and a panel are shown side by side" },
  { match: /^body:has\(/, reason: "hides the status chip and the strip while any dialog is in the document; here a dialog and a chip are shown side by side" }
];

// The root of the dark tokens in the query of the system theme (docs/app-theme.md decision 6).
const SYSTEM_DARK = ':root:where(:not([data-theme="light"]))';

function twinOf(selector) {
  let twin = selector;
  for (const [pattern, state] of STATE_TWINS) twin = twin.replace(pattern, `[data-sample-state~="${state}"]`);
  return twin;
}

// One selector of a rule: the container mapping, the dark prefix, then the twin of its states.
function translateSelector(selector, dark) {
  let s = selector.replace(SYSTEM_DARK, ":root").replace(/:root\[data-cell="(\d+)"\]/g, '[data-sample-cell="$1"]'); // a sample of a grid cell: a wrapper that carries the attribute and the three metrics
  if (/^html::(before|after)$/.test(s)) s = s.replace("html", ".sample-screen");
  // The wallpaper of run 65 (docs/visual-language-moments.md decision 1): the attributes of <html> go to the frame; the layers of <body> go to the frame's own wall element, because
  // the glow already takes the frame's two pseudo-elements and both stand in the frame at once.
  s = s
    .replace(/^html(\[data-page-(?:moment|fade)\])? body::(before|after)$/, ".sample-screen$1 .sample-screen__wall::$2")
    .replace(/^html(\[data-page-(?:moment|fade)\])::(before|after)$/, ".sample-screen$1::$2")
    .replace(/^body::(before|after)$/, ".sample-screen__wall::$1");
  s = s.replace(/^(?:html|body)(?![\w-])/, THEME).replaceAll(":root", THEME);
  if (dark) s = s.startsWith(THEME) ? s.replace(THEME, DARK) : `${DARK} ${s}`;
  // A negated state (`:not(:focus-visible)`) is always true on the page, where nothing is really hovered or focused: it must also exclude the shown state,
  // or a rule written for "not focused" would still win over the rule of the state drawn here.
  s = s.replace(/:not\(:(hover|active|focus-visible|focus-within|focus)\)/g, (match, pseudo) => {
    const state = STATE_TWINS.find(([pattern]) => new RegExp(pattern.source.replace("(?![\\w-])", "")).test(`:${pseudo}`))[1];
    return `${match}:not([data-sample-state~="${state}"])`;
  });
  const twin = twinOf(s);
  return twin === s ? [s] : [s, twin];
}

function viewportUnitsToContainer(decl) {
  return /^--page-(?:glow-image|grain-mask|wallpaper-image):/.test(decl) ? decl.replaceAll("vmax", "cqmax") : decl;
}

function translate(statements, { dark = false } = {}, dropped = []) {
  const out = [];
  for (const node of statements) {
    if (node.decl !== undefined) {
      out.push(node);
      continue;
    }
    const { prelude, body } = node;
    if (/^@(?:media|supports|container)\b/.test(prelude)) {
      if (prelude.includes("prefers-color-scheme")) {
        const query = /^@media (\(forced-colors: active\) and )?\(prefers-color-scheme: dark\)$/.exec(prelude);
        if (!query) throw new Error(`an unhandled query ${prelude}`);
        const inner = translate(body, { dark: true }, dropped);
        if (!query[1]) out.push(...inner);
        else if (inner.length > 0) out.push({ prelude: "@media (forced-colors: active)", body: inner });
        continue;
      }
      const inner = translate(body, { dark }, dropped);
      if (inner.length > 0) out.push({ prelude, body: inner });
    } else if (prelude.startsWith("@keyframes")) {
      out.push(node);
    } else if (prelude.startsWith("@font-face")) {
      out.push({ prelude, body: body.map((d) => ({ decl: d.decl.replaceAll('url("./fonts/', 'url("../src/fonts/') })) });
    } else if (prelude.startsWith("@")) {
      throw new Error(`an unhandled at-rule ${prelude}`);
    } else {
      const list = splitTop(prelude);
      const rule = DROPPED.find((d) => list.every((s) => d.match.test(s)));
      if (rule) {
        dropped.push({ prelude, reason: rule.reason });
        continue;
      }
      const selectors = [...new Set(list.flatMap((s) => translateSelector(s, dark)))];
      const toContainer = selectors.some((s) => s === THEME || s === DARK);
      const decls = body
        .filter((d) => !(toContainer && /^color-scheme:/.test(d.decl))) // set per container below, light for one and dark for the other
        .map((d) => (d.decl === undefined ? d : { decl: viewportUnitsToContainer(d.decl) }));
      if (decls.length > 0) out.push({ prelude: selectors.join(", "), body: decls });
    }
  }
  return out;
}

function serialize(statements, depth = 0) {
  const pad = "  ".repeat(depth);
  const lines = [];
  for (const node of statements) {
    if (node.decl !== undefined) {
      lines.push(`${pad}${node.decl};`);
    } else {
      const prelude = node.prelude.startsWith("@") ? node.prelude : node.prelude.split(", ").join(`,\n${pad}`);
      lines.push(`${pad}${prelude} {`, serialize(node.body, depth + 1), `${pad}}`);
    }
  }
  return lines.join("\n");
}

export function readSheets(root = REPO) {
  return Object.fromEntries(SHEETS.map((name) => [name, fs.readFileSync(path.join(root, "src", name), "utf8")]));
}

// After the translation: no system-theme query, no :root, and no html or body as a type selector (`html > body .a` is translated in its first compound only: a second
// one would never match on the page, so it stops the build instead).
function assertTranslated(statements) {
  for (const node of statements) {
    if (node.decl !== undefined) continue;
    if (node.prelude.startsWith("@")) {
      if (/prefers-color-scheme/.test(node.prelude)) throw new Error(`the query ${node.prelude} survived the translation`);
      if (!node.prelude.startsWith("@keyframes") && !node.prelude.startsWith("@font-face")) assertTranslated(node.body);
      continue;
    }
    for (const selector of splitTop(node.prelude)) {
      const bare = selector.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
      if (/:root/.test(bare)) throw new Error(`:root survived the translation: ${selector}`);
      if (/(?:^|[\s>+~(,])(?:html|body)(?![\w-])/.test(bare)) throw new Error(`html or body as a selector survived the translation: ${selector}`);
      // the wallpaper's attributes live on <html> in the product and on the frame here: one left on any other element would match nothing on the page
      if (/(?<!\.sample-screen)\[data-page-(?:moment|fade)\b/.test(bare)) throw new Error(`a data-page-moment or data-page-fade selector survived off .sample-screen: ${selector}`);
    }
  }
}

// One stylesheet, translated. Every failure names the sheet.
export function translateCss(name, source, dropped = []) {
  try {
    const translated = translate(parseCss(source), {}, dropped);
    assertTranslated(translated);
    return serialize(translated);
  } catch (error) {
    throw new Error(`build-sample-page: ${name}: ${error.message}. To fix: rewrite the rule in that stylesheet, or teach parseCss and translate in scripts/build-sample-page.mjs to read it; then run \`${COMMAND}\``);
  }
}

export function translateSheets(sheets) {
  const dropped = [];
  const css = SHEETS.map((name) => translateCss(name, sheets[name], dropped)).join("\n\n");
  return { css, dropped };
}

// The custom properties of the tokens file, in source order: { name, light, dark } (dark is null where the dark block does not set it).
export function readTokens(tokensCss) {
  const tree = parseCss(tokensCss);
  const rootBlock = tree.find((n) => n.prelude === ":root");
  const darkBlock = tree.find((n) => n.prelude === "@media (prefers-color-scheme: dark)").body.find((n) => n.prelude === SYSTEM_DARK);
  const customs = (block) => block.body.filter((d) => d.decl.startsWith("--")).map((d) => [d.decl.slice(0, d.decl.indexOf(":")), d.decl.slice(d.decl.indexOf(":") + 1).trim()]);
  const light = new Map(customs(rootBlock));
  const dark = new Map(customs(darkBlock));
  return [...new Set([...light.keys(), ...dark.keys()])].map((name) => ({ name, light: light.get(name) ?? null, dark: dark.get(name) ?? null }));
}

// ===========================================================================================================================
// 2. Markup helpers

// The long dash of the product (weather strings, the value of an error tile) is written as a character reference: the file holds no U+2014, the browser shows it.
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\u2014/g, "&#8212;");
const S = (state) => (state ? ` data-sample-state="${state}"` : "");
const A = (attrs) =>
  Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join("");

// Texts of the product. A text that the page shows and the product wrote goes through `P`: the string must still be a literal of src/ (the `${name}` of a template stands
// for any expression there), or the build stops with the text named. Sample data (a link called Example, the city Tbilisi) and the captions of the page itself do not.
const toEscapes = (text) => text.replace(/[^\x00-\x7f]/g, (ch) => `\\u${ch.codePointAt(0).toString(16).padStart(4, "0")}`);
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function productText(source, template, vars = {}) {
  const pieces = template.split(/\$\{(\w+)\}/);
  const body = pieces.map((piece, k) => (k % 2 === 0 ? escapeRe(toEscapes(piece)) : "\\$\\{[^}]*\\}")).join("");
  if (!new RegExp(`(["'\`])${body}\\1`).test(toEscapes(source))) {
    throw new Error(`build-sample-page: the product text ${JSON.stringify(template)} is not a string literal of src/ any more. To fix: change that text in scripts/build-sample-page.mjs to the string now in src/, then run \`${COMMAND}\``);
  }
  return pieces
    .map((piece, k) => {
      if (k % 2 === 0) return piece;
      if (!(piece in vars)) throw new Error(`build-sample-page: no value for \${${piece}} in ${JSON.stringify(template)}`);
      return String(vars[piece]);
    })
    .join("");
}
export function readProductSource(root = REPO) {
  const dir = path.join(root, "src");
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".js"))
    .sort()
    .map((name) => fs.readFileSync(path.join(dir, name), "utf8"))
    .join("\n");
}
let SRC = "";
const P = (template, vars) => productText(SRC, template, vars);

// createIconNode, from the paths of src/icons.js. The xmlns attribute is left out: the HTML parser does not need it, and the page holds no remote address.
function icon(name, { size = 18, className = "" } = {}) {
  const inner = ICON_PATHS[name];
  if (!inner) throw new Error(`Unknown icon: ${name}. To fix: use a name from ICON_PATHS in src/icons.js`);
  let cls = className ? `icon ${className}` : "icon";
  if (size >= LARGE_ICON_MIN) cls += " icon--lg";
  return `<span class="${cls}" aria-hidden="true"><svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${inner}</svg></span>`;
}

// A small PNG for the tile with a site icon, as a data: URI (no request). Stored deflate blocks, so the bytes do not depend on the zlib of the machine.
function sampleFaviconUri() {
  const size = 24;
  const raw = [];
  for (let y = 0; y < size; y += 1) {
    raw.push(0);
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x - 11.5, y - 11.5);
      if (d < 6) raw.push(255, 255, 255);
      else raw.push(40 + x * 4, 110 + y * 3, 220);
    }
  }
  const data = Buffer.from(raw);
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let v = n;
    for (let k = 0; k < 8; k += 1) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
    return v >>> 0;
  });
  const crc = (buf) => {
    let v = 0xffffffff;
    for (const b of buf) v = crcTable[(v ^ b) & 0xff] ^ (v >>> 8);
    return (v ^ 0xffffffff) >>> 0;
  };
  const u32 = (n) => Buffer.from([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  const chunk = (type, body) => Buffer.concat([u32(body.length), Buffer.from(type), body, u32(crc(Buffer.concat([Buffer.from(type), body])))]);
  let a = 1;
  let b = 0;
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const stored = Buffer.concat([Buffer.from([0x78, 0x01, 0x01, data.length & 255, data.length >> 8, ~data.length & 255, (~data.length >> 8) & 255]), data, u32(((b << 16) | a) >>> 0)]);
  const header = Buffer.concat([u32(size), u32(size), Buffer.from([8, 2, 0, 0, 0])]);
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", stored), chunk("IEND", Buffer.alloc(0))]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

// One theme's build: ids and radio names carry a counter and the theme, so that the two containers never share one.
function makeContext(theme, registry) {
  let n = 0;
  return {
    theme,
    registry,
    comp: "",
    row: "",
    id: (base) => `${base}-${(n += 1)}-${theme}`
  };
}

function fig(c, label, inner, cls = "") {
  c.registry.add(`${c.comp}\u0000${c.row}\u0000${label}`);
  return `<figure class="sample-fig${cls ? ` ${cls}` : ""}">${inner}<figcaption class="sample-state">${esc(label)}</figcaption></figure>`;
}

function row(c, title, make, { note = "" } = {}) {
  c.row = title;
  const figs = make();
  return `<div class="sample-group"><h3 class="sample-h3">${esc(title)}</h3>${note ? `<p class="sample-note">${note}</p>` : ""}<div class="sample-row">${figs.join("")}</div></div>`;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Controls (createSegmentedOption, createSegmentedControl, createToggleGroup, createIconButton)

function button(label, { variant = "", iconName = "", state = "", disabled = false, type = "button", attrs = {} } = {}) {
  const cls = ["button", variant].filter(Boolean).join(" ");
  return `<button type="${type}" class="${cls}"${A(attrs)}${S(state)}${A({ disabled })}>${iconName ? icon(iconName) : ""}${esc(label)}</button>`;
}

// The two marks of a chip (createOptionLabel): the style shows one of them.
const eyes = () => icon("eye", { size: 16 }) + icon("eyeOff", { size: 16 });

function segmentedOption(name, { value, text, glyph = "", checked = false, aria = "", hover = false, focus = false, chip = false, type }) {
  const kind = chip ? "eye" : glyph;
  const input = `<input type="${type}" name="${esc(name)}"${A({ value: chip ? undefined : value, checked, "aria-label": aria || undefined })}${S(focus ? "focus" : "")}>`;
  const eye = { eyeOpen: "eye", eyeClosed: "eyeOff" }[kind];
  const markClass = chip ? "chip__glyph" : eye ? "segmented__eye" : "";
  const mark = kind ? `<i class="${markClass}" aria-hidden="true">${chip ? eyes() : eye ? icon(eye, { size: 16 }) : ""}</i>` : "";
  const content = `<i class="segmented__content">${mark}<span>${esc(text)}</span></i>`;
  const label = `<b class="${kind ? `segmented__label segmented__label--${eye ? "one-eye" : kind}` : "segmented__label"}" data-text="${esc(text)}">${content}</b>`;
  return `<label class="${chip ? "chip" : "segmented__option"}"${S(hover ? "hover" : "")}>${input}${label}</label>`;
}

// options: [value, text, glyph, aria]; selected: value; hover: value | null; focus: whether the selected option's radio has the focus (the ring of the whole group).
// `field` is the real name of the field (size, cityLabel, textAlign): the stylesheets key on it (`:has(input[name="iconMode"]:checked)`). It is
// used inside a <form>, where a radio group is the form's own; elsewhere the group gets a name of its own, so that two samples never share one.
function segmented(c, group, options, selected, { hover = null, focus = false, labelId = "", field = "" } = {}) {
  const name = field || c.id(`seg-${group}`);
  const items = options.map(([value, text, glyph, aria]) =>
    segmentedOption(name, { value, text, glyph, aria, type: "radio", checked: value === selected, hover: value === hover, focus: focus && value === selected })
  );
  return `<div class="segmented" role="radiogroup"${A({ "aria-labelledby": labelId || undefined })}>${items.join("")}</div>`;
}

// items: [name, text, aria, checked, state]; state: "" | "hover" | "focus"
function chipGroup(c, items, { labelId = "" } = {}) {
  const chips = items.map(([name, text, aria, checked, state]) =>
    segmentedOption(c.id(`chip-${name}`), { text, aria, checked, type: "checkbox", chip: true, hover: state === "hover", focus: state === "focus" })
  );
  return `<div class="chip-group" role="group"${A({ "aria-labelledby": labelId || undefined })}>${chips.join("")}</div>`;
}

// The option lists of the product (the lists of src/linkWindow.js and src/weatherWindow.js).
const sizeOptions = () => [
  ["1x1", P("1\u00d71"), "", P("1\u00d71, 1 wide, 1 high")],
  ["1x2", P("1\u00d72"), "", P("1\u00d72, 1 wide, 2 high")],
  ["2x1", P("2\u00d71"), "", P("2\u00d71, 2 wide, 1 high")],
  ["2x2", P("2\u00d72"), "", P("2\u00d72, 2 wide, 2 high")]
];
const alignOptions = () => [["left", P("Left")], ["center", P("Center")], ["right", P("Right")]];
const labelOptions = () => [["shown", P("Shown"), "eyeOpen"], ["hidden", P("Hidden"), "eyeClosed"]];

function textInput({ value = "", placeholder = "", state = "", labelId = "", aria = "", describedBy = "", invalid = false }) {
  return `<input class="favorite-input" type="text"${A({ value: value || undefined, placeholder: placeholder || undefined, "aria-labelledby": labelId || undefined, "aria-label": aria || undefined, "aria-describedby": describedBy || undefined, "aria-invalid": invalid ? "true" : undefined })}${S(state)}>`;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Containers that give a control the ancestor its focus rule needs, without floating

const inDialog = (inner) => `<div class="desktop-dialog sample-ctx" role="group" aria-label="Dialog card">${inner}</div>`;

// ---------------------------------------------------------------------------------------------------------------------------
// Tiles (createFavoriteTile, createWeatherMetricTile, createChromeTile, createCityHintTile, createRemoveBadge)

const place = (cell) => `--x:${cell.x ?? 0};--y:${cell.y ?? 0};--w:${cell.w};--h:${cell.h}`;

function gridBox(inner, { w, h, edit = false, cols, rows }) {
  return `<div class="sample-tilebox"><div class="desktop" data-edit="${edit}"><div class="desktop-grid" style="--grid-columns:${cols ?? w};--rows:${rows ?? h}">${inner}</div></div></div>`;
}

// A grid at one of the three cell sizes of gridMetrics: the wrapper carries what newtab.js puts on the root (data-cell and the three metrics).
const CELL_METRICS = { 56: { gap: 6, pad: 8 }, 64: { gap: 8, pad: 12 }, 72: { gap: 8, pad: 16 } };
const cellBox = (cell, inner) => {
  const { gap, pad } = CELL_METRICS[cell];
  return `<div data-sample-cell="${cell}" style="--cell-size:${cell}px;--grid-gap:${gap}px;--grid-pad:${pad}px">${inner}</div>`;
};

let faviconUri = "";

// The attribute of markTextAlign (docs/tile-text-align.md): only left and right have one.
const alignAttr = (align) => (align ? ` data-text-align="${align}"` : "");

function linkTile({ label, domain, w, h, filled = null, state = "", edit = false, showName = true, showLink = true, favicon = false, emoji = "", busy = false, justAdded = false, dragging = false, align = "" }) {
  const item = { label, domain, showName, showLink };
  const cell = { w, h };
  const lines = favoriteTileText(item, cell);
  let style;
  if (filled) {
    const { hue, saturation } = tileFillChannels(filled);
    style = `--tile-hue:${hue};--tile-saturation:${saturation};`;
  } else {
    const { hue, saturation } = tileFillChannels(fallbackColorForDomain(domain));
    style = `--chip-hue:${hue};--chip-saturation:${saturation};`;
  }
  if (justAdded) style += "--added-delay:-350ms;";
  const icon = emoji
    ? `<span class="favorite-emoji" aria-hidden="true">${esc(emoji)}</span>`
    : favicon
    ? `<img class="favorite-icon" alt="" loading="lazy" decoding="async" data-icon-source="favicon" src="${faviconUri}">`
    : `<span class="favorite-letter" data-icon-source="letter" aria-hidden="true">${esc(getFavoriteLetter(item))}</span>`;
  let text = "";
  let noText = "";
  if (lines.name || lines.host) {
    text = `<span class="favorite-tile__text">${lines.name ? `<span class="favorite-tile__label" data-text="${esc(label)}">${esc(label)}</span>` : ""}${lines.host ? `<span class="favorite-tile__host">${esc(domain)}</span>` : ""}</span>`;
  } else if (w === 2 || h === 2) noText = ' data-tile-text="none"';
  const classes = ["favorite-tile", dragging ? "is-dragging" : ""].filter(Boolean).join(" ");
  const name = favoriteTileName(item, cell, edit);
  return `<button type="button" class="${classes}" data-favorite-action="${edit ? "edit" : "open"}" data-favorite-id="${esc(domain)}" data-widget-id="${esc(domain)}" title="${esc(label)}" aria-label="${esc(name)}" style="${style}${place({ w, h })}" data-w="${w}" data-h="${h}"${filled ? ' data-fill="color"' : ""}${noText}${alignAttr(align)}${justAdded ? ' data-just-added="true"' : ""}${A({ disabled: busy })} aria-disabled="${busy}"${S(state)}>${icon}${text}</button>`;
}

function removeBadge(label, { state = "" } = {}) {
  return `<button type="button" class="tile-remove" data-remove-for="${esc(label)}" aria-label="${esc(P("Delete ${label}", { label }))}" style="${place({ w: 1, h: 1 })}"${S(state)}>${icon("minus", { size: 12 })}</button>`;
}

const METRIC_GLYPHS = { temperature: "thermometer", precipitation: "droplet", airQuality: "wind", uv: "sun" };
const metricName = (metric) => P({ temperature: "Temperature", precipitation: "Precipitation", airQuality: "Air quality", uv: "UV index" }[metric]);
const WEATHER_DATA = {
  temperature: 21, uvIndex: 3, uvIndexMax: 6, precipitationProbabilityMax: 10, temperatureTodayAt15: 24, temperatureYesterdayAt15: 22,
  precipitationStartHour: null, usAqi: 40, pm2_5: 9, fetchedAt: 0
};

// result: "ready" | "stale" | "error" | "loading"; retry: "ready" | "retrying" | "cooldown" (error and stale only)
export function weatherModel({ metric, w, h, result = "ready", retry = "ready", city = "Tbilisi" }) {
  const size = w === 2 ? "wide" : h === 2 ? "tall" : "square";
  const view =
    result === "loading" ? null : result === "error" ? { status: "error", error: "no connection", data: null, location: { name: city } } : { status: result, data: WEATHER_DATA, location: { name: city } };
  return describeWeatherMetric({ metricKey: metric, result: view, size, retry });
}

function weatherTile(c, { metric, w, h, result = "ready", retry = "ready", state = "", edit = false, tone, city = "Tbilisi", forceTone = false, align = "" }) {
  const model = weatherModel({ metric, w, h, result, retry, city });
  const retryable = !edit && model.retry !== null;
  const tag = edit || retryable ? "button" : "div";
  let attrs = "";
  if (edit) attrs = ` type="button" aria-label="${esc(P("Edit ${name}", { name: metricName(metric) }))}"`;
  else if (retryable) attrs = ` type="button" data-favorite-action="retry-weather" data-retry="${model.retry}" aria-label="${esc(P("Retry ${label}", { label: model.label }))}"${model.retry !== "ready" ? ' aria-disabled="true"' : ""}`;
  else attrs = ` tabindex="0" role="group" aria-label="${esc(model.label)}"`;
  const cls = retryable ? "weather-tile weather-tile--retry" : "weather-tile";
  const toneName = tone ?? model.tone;
  const descId = c.id(`weather-desc-${metric}`);
  const glyph = `<span class="weather-tile__glyph" aria-hidden="true" data-metric="${metric}">${icon(METRIC_GLYPHS[metric], { size: 16 })}</span>`;
  // No value: the waiting ring stands in its place while the page loads (docs/visual-language-moments.md decision 3), Retry on a tile without data (docs/confirmations.md decision 12).
  const ring = `<span class="wait-ring" aria-hidden="true"></span>`;
  const word = `<span>${esc(P("Retry"))}</span>`;
  const sign = icon("refresh", { size: w === 1 && h === 1 ? 20 : 16 });
  const again = `<span class="weather-tile__again">${w === 2 ? word + sign : h === 2 ? sign + word : sign}${model.busy ? ring : ""}</span>`;
  const primary = retryable && !model.stale ? again : model.primary === null ? `<span class="weather-tile__primary weather-tile__primary--wait">${ring}</span>` : `<span class="weather-tile__primary">${esc(model.primary)}</span>`;
  const values = `<div class="weather-tile__values">${primary}${model.secondary ? `<span class="weather-tile__secondary">${esc(model.secondary)}</span>` : ""}</div>`;
  // the city line follows the product (createWeatherMetricTile): a tall tile whose result names a city shows it, an error tile included; a loading tile has no result yet, so no city
  const cityLine = h === 2 && result !== "loading" ? `<span class="weather-tile__city" data-text="${esc(city)}">${esc(city)}</span>` : "";
  // The corner of a stale tile (it keeps its values): the ring while it retries, otherwise the refresh glyph.
  const retryGlyph = !retryable || !model.stale ? "" : model.busy ? `<span class="wait-ring wait-ring--corner" aria-hidden="true"></span>` : `<span class="weather-tile__retry" aria-hidden="true">${icon("refresh", { size: w === 2 && h === 2 ? 14 : 12 })}</span>`;
  const toneAttr = (toneName && !forceTone) || (forceTone && tone) ? ` data-weather-tone="${esc(toneName)}"` : "";
  return `<${tag} class="${cls}" data-widget-id="${esc(`weather:${metric}`)}"${attrs}${toneAttr}${model.stale ? ' data-stale="true"' : ""}${model.busy ? ' aria-busy="true"' : ""} aria-describedby="${descId}" data-tooltip-trigger style="${place({ w, h })}" data-w="${w}" data-h="${h}"${alignAttr(align)}${S(state)}>${glyph}${values}${cityLine}<span class="sr-only" id="${descId}" data-tooltip-text>${esc(model.description)}</span>${retryGlyph}</${tag}>`;
}

function chromeTile(role, { state = "", pressed = false, x = 0, y = 0 } = {}) {
  const [label, glyph] = { edit: [P("Edit grid"), "grid3x3"], add: [P("Add"), "plus"], settings: [P("Settings"), "settings"] }[role];
  return `<button type="button" class="chrome-tile" data-widget-id="chrome:${role}" data-chrome-role="${role}" aria-label="${esc(label)}"${role === "edit" ? ` aria-pressed="${pressed}"` : ""} style="${place({ x, y, w: 1, h: 1 })}" data-w="1" data-h="1"${S(state)}>${icon(glyph, { size: 20 })}</button>`;
}

function hintTile(w, h, { state = "" } = {}) {
  const text = P("Set a city");
  let inner;
  if (w === 2) inner = esc(text);
  else if (h === 2) inner = `${icon("mapPin", { size: 18 })}<span class="city-hint-tile__text">${esc(text)}</span>`;
  else inner = icon("mapPin");
  return `<button type="button" class="city-hint-tile" data-favorite-action="set-city" data-widget-id="weather:hint" aria-label="${esc(text)}" style="${place({ w, h })}" data-w="${w}" data-h="${h}"${S(state)}>${inner}</button>`;
}

// A piece of the grid in edit mode with its grid lines (docs/grid-lines.md): 4 columns and 2 rows.
const gridPiece = (inner) =>
  `<div class="sample-tilebox sample-gridlines"><div class="desktop" data-edit="true" data-grid-lines><div class="desktop-grid" style="--grid-columns:4;--rows:2;--window-rows:2">${inner}</div></div></div>`;
// The cell the highlight draws at while a link is dragged (drawDropHighlight): a free place under the tiles, a taken one over them.
const dropHighlight = (x, valid) => `<div class="drop-highlight" aria-hidden="true" data-valid="${valid}" style="${place({ x, y: 0, w: 1, h: 1 })}"></div>`;

// ---------------------------------------------------------------------------------------------------------------------------
// Dialogs and surfaces

function dialogStage(inner) {
  return `<div class="sample-stage sample-stage--dialog"><div class="desktop-backdrop"></div>${inner}</div>`;
}

// The first run (buildOnboardingWizard, cityWizardStep, startersStep of src/firstRunScreen.js): the window shell with the stepper over the title and no cross.
const startersSample = ({ locked = false, states = {} } = {}) => ({
  name: "starters",
  title: P("Add starter links"),
  back: false,
  build(screen) {
    const tiles = createNode("div", "starter-tiles");
    tiles.setAttribute("role", "group");
    tiles.setAttribute("aria-label", P("Starter links"));
    tiles.append(...ONBOARDING_STARTER_LINKS.map((entry, i) => {
      const tile = createNode("label", "starter-tile");
      const box = createNode("input", "starter-tile__input");
      box.type = "checkbox";
      box.checked = entry.defaultChecked === true;
      box.disabled = locked;
      box.setAttribute("aria-label", P("Add ${label} to your grid", { label: entry.label }));
      if (states[i]) (states[i] === "focus" ? box : tile).dataset.sampleState = states[i];
      const picture = createNode("span", "starter-tile__icon starter-tile__icon--letter", getFavoriteLetter({ label: entry.label, domain: entry.domain }));
      picture.setAttribute("aria-hidden", "true");
      const check = createNode("span", "starter-tile__check");
      check.append(createIconNode("check", { size: 12 }));
      tile.append(box, picture, createNode("span", "starter-tile__name", entry.label), check);
      return tile;
    }));
    const back = createWindowButton(P("Back"), { kind: "secondary" });
    if (locked) {
      tiles.dataset.startersLocked = "true";
      tiles.tabIndex = 0;
      if (states.group) tiles.dataset.sampleState = states.group;
      back.disabled = true;
    }
    screen.body.append(createNode("p", "window__text starter-text", P("Keep the ones you want on your grid.")), tiles);
    screen.foot.append(createWindowActions(back, createWindowButton(P("Finish"))));
  }
});
const cityWizardSample = (options) => {
  const picker = pickerSample({ city: null, surface: "onboarding", note: false, ...options });
  return {
    ...picker,
    title: P("Where should we show weather?"),
    build(screen) {
      picker.build(screen);
      screen.body.append(createNode("p", "window__note sync-note", P("Already use Quiet Tab? Your grid will appear when Chrome syncs it.")));
      const next = createWindowButton(P("Continue"));
      next.disabled = !options?.city;
      screen.foot.append(createWindowActions(createWindowButton(P("Skip"), { kind: "secondary" }), next));
    }
  };
};
// The picture of the grid on the left of the wide first run (drawPreviewTile, showWizardPreview): the marked starters, or on step 1 the line of the city.
function previewSample(c, { marked = [], city = null, value = false }) {
  const tile = (markup) => { // a tile of the grid without what cleanTileCopy takes off
    const [, tag, attributes, inner] = markup.match(/^<(\w+)([^>]*)>(.*)<\/\w+>$/s);
    const node = createNode(tag);
    for (const [, name, text] of attributes.matchAll(/ ([\w-]+)="([^"]*)"/g)) if (/^(class|style|data-(w|h|fill|tile-text|weather-tone|stale))$/.test(name)) node.setAttribute(name, text);
    node.innerHTML = inner.replace(/<span class="sr-only".*?<\/span>/s, "");
    return node;
  };
  const preview = createGridPreview({
    drawTile(key, { w, h }) {
      const [kind, name] = key.split(":");
      if (kind === "chrome") return tile(chromeTile(name));
      if (kind === "starter") return tile(linkTile({ ...ONBOARDING_STARTER_LINKS[Number(name)], w, h }));
      const node = tile(weatherTile(c, { metric: name, w, h }));
      if (value) return node;
      delete node.dataset.weatherTone;
      node.classList.add("grid-preview__metric");
      node.innerHTML = `<span class="weather-tile__glyph" data-metric="${name}">${icon(METRIC_GLYPHS[name], { size: 16 })}</span><span>${esc(metricName(name))}</span>`;
      return node;
    }
  });
  // what the page would measure
  Object.assign(preview.node, { clientWidth: 336, clientHeight: 356 });
  preview.node.querySelector(".grid-preview__city").offsetTop = 324;
  preview.show(marked, { city });
  return preview.node;
}
function wizard(c, step, options = {}, after = () => {}) {
  const progress = () => {
    const node = createNode("div", "onboarding-wizard__progress");
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", P("Step ${step} of 2", { step }));
    node.append(createNode("span", "onboarding-wizard__pill"), createNode("span", "onboarding-wizard__pill"));
    return node;
  };
  const shown = (screen, root, flush) => {
    root.dataset.scrolls = "false"; // the shell measures it in the product
    if (options.locked) screen.fail(P("Couldn't save setup. Try again."), screen.foot.querySelector(".window-button--primary"));
    after(screen, root, flush);
  };
  const sample = step === 1 ? cityWizardSample(options) : startersSample(options);
  const withPreview = { ...sample, build(screen) {
    screen.side(previewSample(c, options.preview), { narrow: false });
    return sample.build(screen);
  } };
  const card = windowCard(c, [options.preview ? withPreview : sample], shown, { close: false, above: progress, wide: options.preview ? "step" : null });
  return `<div class="onboarding-wizard" data-onboarding-step="${step}"><div class="onboarding-wizard__backdrop"></div>${card}</div>`;
}

// ===========================================================================================================================
// 3. The components

function buttons(c) {
  const variants = [
    ["Secondary", "", P("Tidy up"), "layoutDashboard"],
    ["Primary", "button--primary", P("Undo")]
  ];
  const states = [["rest", ""], ["hover", "hover"], ["pressed", "pressed"], ["focus", "focus"]];
  const rows = variants.map(([title, variant, label, iconName]) =>
    row(c, `${title} (on the page)`, () => [
      ...states.map(([name, state]) => fig(c, name, button(label, { variant, iconName, state }))),
      fig(c, "disabled", button(label, { variant, iconName, disabled: true }))
    ])
  );
  return rows.join("");
}

function fields(c) {
  return [
    row(c, "Text field (on the page)", () => [
      fig(c, "rest", textInput({ value: P("https://example.com"), aria: P("Link") })),
      fig(c, "placeholder", textInput({ placeholder: P("Optional"), aria: P("Name") })),
      fig(c, "focus", textInput({ value: P("https://example.com"), aria: P("Link"), state: "focus" }))
    ]),
    row(c, "Text field (in a dialog and in the city window)", () => [
      fig(c, "focus in a dialog", inDialog(textInput({ value: P("https://example.com"), aria: P("Link"), state: "focus" })))
    ]),
    row(c, "Error under a field", () => [
      fig(c, "status error", `<p class="status status--error status--full" role="alert">${esc(P("Enter a URL"))}</p>`)
    ])
  ].join("");
}

function colorInput(c) {
  const input = (state) => `<input class="favorite-color-input" type="color" value="#24292f" aria-label="${esc(P("Open the color window"))}"${S(state)}>`;
  return row(c, "Colour field of the step Custom color", () => [fig(c, "rest", input("")), fig(c, "focus (dialog)", inDialog(input("focus")))]);
}

function segments(c) {
  const demos = [
    ["Two options with an eye (City name)", "cityLabel", labelOptions(), "shown", "hidden"],
    ["Three options (Alignment)", "textAlign", alignOptions(), "center", "left"],
    ["Four options (Size)", "size", sizeOptions(), "1x1", "2x1"]
  ];
  const out = demos.map(([title, group, options, selected, other]) =>
    row(c, title, () => [
      fig(c, "selected, rest", `<div style="width:300px">${segmented(c, group, options, selected)}</div>`),
      fig(c, "hover on an unselected option", `<div style="width:300px">${segmented(c, group, options, selected, { hover: other })}</div>`),
      fig(c, "focus in a dialog (ring of the group)", inDialog(`<div style="width:266px">${segmented(c, group, options, selected, { focus: true })}</div>`))
    ])
  );
  return out.join("");
}

function chips(c) {
  const group = (a, b) => chipGroup(c, [["showName", P("Name"), P("Name on tile"), ...a], ["showLink", P("Link"), P("Link on tile"), ...b]]);
  return [
    row(c, "Chip group (On tile)", () => [
      fig(c, "both included", `<div style="width:300px">${group([true, ""], [true, ""])}</div>`),
      fig(c, "both excluded", `<div style="width:300px">${group([false, ""], [false, ""])}</div>`),
      fig(c, "one excluded", `<div style="width:300px">${group([true, ""], [false, ""])}</div>`),
      fig(c, "hover on an included chip", `<div style="width:300px">${group([true, "hover"], [false, ""])}</div>`),
      fig(c, "hover on an excluded chip", `<div style="width:300px">${group([true, ""], [false, "hover"])}</div>`)
    ]),
    row(c, "Chip group, focus (ring on the chip, in a dialog)", () => [
      fig(c, "focus on an included chip", inDialog(group([true, "focus"], [false, ""]))),
      fig(c, "focus on an excluded chip", inDialog(group([true, ""], [false, "focus"])))
    ])
  ].join("");
}

// ---------------------------------------------------------------------------------------------------------------------------
// Four components drawn ahead, three with no consumer yet (docs/visual-language-moments.md decision 5, Ruling 3): the rules are in the sheets, these are their samples. The words are placeholders.
// The markup is what the rules read: the icon bar is a named group of buttons with aria-label and aria-pressed; the strip is one text and one .button--primary; the counter and the tag are plain spans.

// The icon bar: a named group of buttons that each carry an aria-label and aria-pressed; `pressed`, `hover` and `focus` are the index of the button in that state (-1: none).
function iconBar({ pressed = -1, hover = -1, focus = -1 } = {}) {
  const items = [["thermometer", "temperature"], ["droplet", "precipitation"], ["wind", "airQuality"], ["sun", "uv"]];
  const buttons = items.map(([glyph, metric], i) => `<button type="button" class="icon-bar__button" aria-label="${esc(metricName(metric))}" aria-pressed="${pressed === i}"${S(hover === i ? "hover" : focus === i ? "focus" : "")}>${icon(glyph, { size: 20 })}</button>`);
  return `<div class="icon-bar" role="group" aria-label="Show on the grid">${buttons.join("")}</div>`;
}

// The strip with an action: one line of text and one .button--primary; `width` is the width of the frame it stands in (it wraps in a narrow one).
const actionStrip = (width) => `<div style="width:${width}px;max-width:100%"><div class="action-strip"><p class="action-strip__text">Grid tidied.</p>${button("Undo", { variant: "button--primary" })}</div></div>`;

function fiveComponents(c) {
  const tag = (text, tone) => `<span class="tag"${tone ? ` data-tone="${esc(tone)}"` : ""}>${esc(text)}</span>`;
  return [
    row(c, "Icon bar", () => [
      fig(c, "rest", iconBar()),
      fig(c, "hover", iconBar({ hover: 1 })),
      fig(c, "pressed", iconBar({ pressed: 1 })),
      fig(c, "focus", iconBar({ focus: 1 }))
    ], { note: "<code>.icon-bar</code>: a named group of 40px buttons, each with an <code>aria-label</code> and <code>aria-pressed</code>. The pressed one is the accent." }),
    row(c, "Strip with an action", () => [fig(c, "one line", actionStrip(440)), fig(c, "wrapped at 280px", actionStrip(280))], {
      note: "<code>.action-strip</code>: one line of text and one <code>.button--primary</code> on the panel, the brand texture over it. It wraps in a narrow window; with more contrast it is plain."
    }),
    row(c, "Tag", () => [fig(c, "no tone", tag("Queued", "")), fig(c, "green", tag("Added", "green")), fig(c, "orange", tag("Already there", "orange")), fig(c, "red", tag("Didn't fit", "red"))], {
      note: "<code>.tag</code> with <code>data-tone</code> absent, <code>green</code>, <code>orange</code> or <code>red</code>. A tag does not wrap."
    }),
    row(c, "Counter pill", () => [fig(c, "short number", `<span class="counter">23 of 25</span>`), fig(c, "long number", `<span class="counter">12345 of 20000</span>`)], {
      note: "<code>.counter</code>: the accent with <code>--color-on-accent</code>, the digits of one width. A counter does not wrap."
    })
  ].join("");
}

function tooltips(c) {
  const stage = (side, tileState) => {
    const tile = weatherTile(c, { metric: "temperature", w: 1, h: 1, state: tileState });
    const pos = side === "top" ? "bottom:calc(100% + var(--tooltip-gap));top:auto" : "top:calc(100% + var(--tooltip-gap))";
    const text = weatherModel({ metric: "temperature", w: 1, h: 1 }).description;
    return `<div class="sample-stage sample-stage--tooltip"><div class="sample-anchor ${side}">${gridBox(tile, { w: 1, h: 1 })}<div class="tooltip" id="${c.id("tooltip")}" role="tooltip" data-side="${side}" style="left:50%;${pos};transform:translateX(-50%)">${esc(text)}</div></div></div>`;
  };
  return row(c, "Tooltip", () => [fig(c, "above the tile", stage("top", "hover")), fig(c, "below the tile", stage("bottom", "hover"))], {
    note: "The one shared tooltip, opened by the pointer: the tile under it shows its hover edge. Above the trigger when it fits, below otherwise."
  });
}

function addMenu(c) {
  const menu = (itemState) => {
    const caption = c.id("add-menu-weather");
    const item = (action, text, glyph, i) => `<button type="button" class="add-menu__item" role="menuitem" tabindex="-1" data-menu-action="${action}"${S(itemState[i] ?? "")}>${icon(glyph)}<span>${esc(text)}</span></button>`;
    const weather = [["precipitation", "droplet"], ["airQuality", "wind"], ["uv", "sun"]].map(([metric, glyph], i) => item("restore", metricName(metric), glyph, i + 1));
    return `<div class="add-menu" id="${c.id("add-menu")}" role="menu" aria-label="${esc(P("Add"))}">${item("add-link", P("Add link"), "link", 0)}<div class="add-menu__line" role="separator"></div><div role="group" aria-labelledby="${caption}"><div class="add-menu__caption" id="${caption}">${esc(P("Weather tiles"))}</div>${weather.join("")}</div></div>`;
  };
  const stage = (itemState) => `<div class="sample-stage sample-stage--menu"><div class="sample-anchor menu">${gridBox(chromeTile("add"), { w: 1, h: 1, edit: true })}${menu(itemState)}</div></div>`;
  return row(c, "Add menu (popover under the Add tile)", () => [
    fig(c, "rest", stage({})),
    fig(c, "item hover", stage({ 0: "hover" })),
    fig(c, "item focus", stage({ 0: "focus" }))
  ]);
}

// The menu of the handle of a window, as src/windowShell.js builds it on a press: here it stands in the flow of the page.
function moveMenu(c) {
  const menu = (items, itemState = {}) => `<div class="add-menu window__menu" id="${c.id("move-menu")}" role="menu" aria-label="${esc(P("Move window"))}" style="position:static">${items.map(([text, glyph], i) => `<button type="button" class="add-menu__item" role="menuitem" tabindex="-1"${S(itemState[i] ?? "")}>${icon(glyph)}<span>${esc(P(text))}</span></button>`).join("")}</div>`;
  const sides = [["Move left", "arrowLeft"], ["Center", "center"], ["Move right", "arrowRight"]];
  const all = [sides[0], ["Move up", "arrowUp"], sides[1], ["Move down", "arrowDown"], sides[2]];
  return row(c, "The menu of the handle", () => [
    fig(c, "three items", menu(sides)),
    fig(c, "five items on a narrow page, hover on one", menu(all, { 1: "hover" })),
    fig(c, "focus on an item", menu(sides, { 0: "focus" })),
    fig(c, "the handle while its menu is open", windowCard(c, [settingsSample()], (shown, root) => root.querySelector(".window__move").setAttribute("aria-expanded", "true")))
  ], { note: "The look of the Add menu, 220px wide, under the handle or over it. A narrower page has no Move left and Move right." });
}

// The chip of the page (#desktop-status, always role=alert), as showDesktopStatus and showLayoutRestoreFailure fill it.
function statusChips(c) {
  const chip = (cls, text, inner = "") => `<div class="desktop-status${cls}" id="${c.id("desktop-status")}" role="alert">${esc(text)}${inner}</div>`;
  const reload = (state) => button(P("Reload"), { variant: "desktop-status__reload", state });
  return row(c, "Status chip", () => [
    fig(c, "error", chip("", P("Couldn't reset your grid. Try again in a moment."))),
    fig(c, "info", chip(" desktop-status--info", P("Your grid was reset in another tab."))),
    fig(c, "failure with Reload", chip("", P("Couldn't restore your grid. Reload this tab."), reload(""))),
    fig(c, "Reload focus", chip("", P("Couldn't restore your grid. Reload this tab."), reload("focus")))
  ]);
}

// The action panel of edit mode (#grid-actions in newtab.html, tidyButton in gridActionsScreen.js): a named group of ordinary buttons.
function actionPanel(c) {
  const text = P("Grid lines");
  const gridLinesSwitch = (on, state) => `<button type="button" class="chip" aria-pressed="${on}"${S(state)}><b class="segmented__label segmented__label--eye" data-text="${esc(text)}"><i class="segmented__content"><i class="chip__glyph" aria-hidden="true">${eyes()}</i><span>${esc(text)}</span></i></b></button>`;
  const panel = (state, on = true) => `<div class="grid-bar"><div class="grid-actions" role="group" aria-label="Grid actions">${button(P("Tidy up"), { iconName: "layoutDashboard", state })}${button(P("Size for all…"), { iconName: "scaling", state })}${gridLinesSwitch(on, state)}</div></div>`;
  return row(c, "Action panel", () => ["", "hover", "pressed", "focus"].flatMap((state) => [true, false].map((on) => fig(c, `${state || "rest"}, Grid lines ${on ? "on" : "off"}`, panel(state, on)))));
}

// The screen for a grid that cannot be read (renderDesktop): one line and one button in the place of the grid.
function unreadableGrid(c) {
  const screen = (state) =>
    `<div class="sample-desk"><div class="grid-unreadable"><p class="status status--error status--full" role="alert" aria-live="assertive">${esc(P("Your grid couldn't be read."))}</p><button type="button" class="button" data-grid-action="reset"${S(state)}>${icon("refresh")}${esc(P("Reset grid"))}</button></div></div>`;
  return row(c, "Screen for an unreadable grid", () => [fig(c, "rest", screen("")), fig(c, "button hover", screen("hover")), fig(c, "button focus", screen("focus"))]);
}

function tiles(c) {
  const link = (extra) => linkTile({ label: "Example", domain: "example.com", ...extra });
  const filledColor = "#1f6feb";
  const out = [];
  const one = (inner, opts) => gridBox(inner, opts);

  const states = (label, make, { w, h }) =>
    row(c, label, () => [
      fig(c, "rest", one(make({}), { w, h })),
      fig(c, "hover", one(make({ state: "hover" }), { w, h })),
      fig(c, "focus", one(make({ state: "focus" }), { w, h })),
      fig(c, "edit mode", one(make({ edit: true }) + removeBadge("Example"), { w, h, edit: true })),
      fig(c, "edit mode: hover", one(make({ edit: true, state: "hover" }) + removeBadge("Example"), { w, h, edit: true })),
      fig(c, "edit mode: focus (the ring replaces the edge; jiggle paused)", one(make({ edit: true, state: "focus" }) + removeBadge("Example"), { w, h, edit: true }))
    ]);

  out.push(row(c, "Link, neutral: sizes", () => [[1, 1], [1, 2], [2, 1], [2, 2]].map(([w, h]) => fig(c, `${w}\u00d7${h}`, one(link({ w, h }), { w, h })))));
  out.push(states("Link, neutral: states (2\u00d71)", (extra) => link({ w: 2, h: 1, ...extra }), { w: 2, h: 1 }));
  out.push(row(c, "Link, filled by its colour: sizes", () => [[1, 1], [1, 2], [2, 1], [2, 2]].map(([w, h]) => fig(c, `${w}\u00d7${h}`, one(link({ w, h, filled: filledColor }), { w, h })))));
  out.push(states("Link, filled: states (2\u00d71)", (extra) => link({ w: 2, h: 1, filled: filledColor, ...extra }), { w: 2, h: 1 }));
  out.push(
    row(c, "Link: icon, text and busy variants", () => [
      fig(c, "site icon (an image)", one(link({ w: 2, h: 1, favicon: true }), { w: 2, h: 1 })),
      fig(c, "2\u00d71, no text (icon centred)", one(link({ w: 2, h: 1, showName: false, showLink: false }), { w: 2, h: 1 })),
      fig(c, "2\u00d72, no text (icon centred)", one(link({ w: 2, h: 2, showName: false, showLink: false }), { w: 2, h: 2 })),
      fig(c, "2\u00d71, host in place of the name", one(link({ w: 2, h: 1, showName: false }), { w: 2, h: 1 })),
      fig(c, "busy (disabled)", one(link({ w: 2, h: 1, busy: true }), { w: 2, h: 1 })),
      fig(c, "just added (the ring, frozen)", one(link({ w: 2, h: 1, justAdded: true }), { w: 2, h: 1 })),
      fig(c, "just added, filled", one(link({ w: 2, h: 1, justAdded: true, filled: filledColor }), { w: 2, h: 1 }))
    ])
  );
  out.push(
    row(c, "Link: Alignment, Left and Right (Center is every other tile here)", () => [
      ...[[2, 1], [1, 2], [2, 2]].flatMap(([w, h]) => ["left", "right"].map((align) => fig(c, `${w}\u00d7${h}, ${align}`, one(link({ w, h, align }), { w, h })))),
      ...["", "right"].map((align) => fig(c, `2\u00d72, ${align || "center"}, a name that is cut`, one(link({ w: 2, h: 2, align, label: "Quarterly planning notes and the calendar" }), { w: 2, h: 2 })))
    ])
  );
  out.push(
    row(c, "Link with an emoji: the icon cell at every size", () => [
      ...[[1, 1], [1, 2], [2, 1], [2, 2]].map(([w, h]) => fig(c, `${w}\u00d7${h}`, one(link({ w, h, emoji: "\u{1F680}" }), { w, h }))),
      fig(c, "2\u00d71, filled by its colour", one(link({ w: 2, h: 1, emoji: "\u{1F525}", filled: "#e8590c" }), { w: 2, h: 1 }))
    ])
  );
  out.push(
    row(c, "Drag: the tile and the drop highlight", () => [
      fig(c, "dragged tile (edit mode)", one(link({ w: 1, h: 1, edit: true, dragging: true }) + removeBadge("Example"), { w: 1, h: 1, edit: true })),
      fig(c, "highlight, valid cell", one(dropHighlight(1, true) + link({ w: 1, h: 1, edit: true }) + removeBadge("Example"), { w: 2, h: 1, edit: true })),
      fig(c, "highlight, invalid cell", one(dropHighlight(1, false) + link({ w: 1, h: 1, edit: true }) + removeBadge("Example"), { w: 2, h: 1, edit: true }))
    ], { note: "While a tile is dragged it is fixed under the pointer; the frame here keeps it in its cell. The tile that returns to its cell takes the same look." })
  );
  out.push(
    row(c, "Edit mode: the grid lines, a free and a taken place", () => [
      fig(c, "a taken place (left) and a free one (right)", gridPiece(dropHighlight(0, false) + dropHighlight(2, true) + link({ w: 1, h: 1, edit: true }) + removeBadge("Example")))
    ], { note: "The dashed contour of every cell is drawn in edit mode only, under the tiles and the free place. The taken place lies over the tile that takes it." })
  );

  out.push(
    row(c, "Weather: sizes and metrics (the tone comes from the data)", () => [
      fig(c, "temperature 1\u00d71", one(weatherTile(c, { metric: "temperature", w: 1, h: 1 }), { w: 1, h: 1 })),
      fig(c, "precipitation 2\u00d71", one(weatherTile(c, { metric: "precipitation", w: 2, h: 1 }), { w: 2, h: 1 })),
      fig(c, "UV index 1\u00d72", one(weatherTile(c, { metric: "uv", w: 1, h: 2 }), { w: 1, h: 2 })),
      fig(c, "air quality 2\u00d72", one(weatherTile(c, { metric: "airQuality", w: 2, h: 2 }), { w: 2, h: 2 })),
      fig(c, "no tone (loading) 1\u00d71", one(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "loading" }), { w: 1, h: 1 }))
    ])
  );
  const tones = ["green", "yellow", "orange", "red", "purple", "maroon", "rain-1", "rain-2", "rain-3", "rain-4", "rain-5"];
  out.push(
    row(c, "Weather: Alignment, Left and Right (Center is every other tile here)", () => [
      ...[["precipitation", 2, 1], ["uv", 1, 2], ["temperature", 2, 2]].flatMap(([metric, w, h]) => ["left", "right"].map((align) => fig(c, `${metricName(metric)} ${w}\u00d7${h}, ${align}`, one(weatherTile(c, { metric, w, h, align }), { w, h })))),
      fig(c, "2\u00d72, right, with the refresh sign", one(weatherTile(c, { metric: "temperature", w: 2, h: 2, align: "right", result: "stale" }), { w: 2, h: 2 })),
      fig(c, "2\u00d72, right, retrying (the ring in the left corner)", one(weatherTile(c, { metric: "temperature", w: 2, h: 2, align: "right", result: "stale", retry: "retrying" }), { w: 2, h: 2 })),
      fig(c, "1\u00d72, right, a city that is cut", one(weatherTile(c, { metric: "temperature", w: 1, h: 2, align: "right", city: "Petropavlovsk-Kamchatsky" }), { w: 1, h: 2 }))
    ])
  );
  out.push(row(c, "Weather: the tone scale", () => tones.map((tone) => fig(c, tone, one(weatherTile(c, { metric: "temperature", w: 1, h: 1, tone, forceTone: true }), { w: 1, h: 1 })))));
  const wt = (extra, w = 1, h = 1) => one(weatherTile(c, { metric: "temperature", w, h, ...extra }), { w, h, ...(extra.edit ? { edit: true } : {}) });
  out.push(
    row(c, "Weather: states (a toned 1\u00d71 tile)", () => [
      fig(c, "rest", wt({})),
      fig(c, "hover", wt({ state: "hover" })),
      fig(c, "focus", wt({ state: "focus" })),
      fig(c, "edit mode", one(weatherTile(c, { metric: "temperature", w: 1, h: 1, edit: true }) + removeBadge(metricName("temperature")), { w: 1, h: 1, edit: true })),
      fig(c, "edit mode: hover", one(weatherTile(c, { metric: "temperature", w: 1, h: 1, edit: true, state: "hover" }) + removeBadge(metricName("temperature")), { w: 1, h: 1, edit: true })),
      fig(c, "edit mode: focus (the ring replaces the edge; jiggle paused)", one(weatherTile(c, { metric: "temperature", w: 1, h: 1, edit: true, state: "focus" }) + removeBadge(metricName("temperature")), { w: 1, h: 1, edit: true })),
      fig(c, "stale (dashed edge)", wt({ result: "stale" })),
      fig(c, "error: retry ready", wt({ result: "error" })),
      fig(c, "error: retry hover", wt({ result: "error", state: "hover" })),
      fig(c, "error: retrying (the ring in the place of the value)", wt({ result: "error", retry: "retrying" })),
      fig(c, "stale: retrying (the ring in the corner)", wt({ result: "stale", retry: "retrying" })),
      fig(c, "error: cooldown", wt({ result: "error", retry: "cooldown" })),
      fig(c, "stale: retry ready", wt({ result: "stale" })),
      fig(c, "stale: retry cooldown", wt({ result: "stale", retry: "cooldown" }))
    ])
  );
  out.push(
    row(c, "Weather: the retry glyph at every size", () => [
      fig(c, "error in edit mode", wt({ result: "error", edit: true })),
      fig(c, "2\u00d71 error", wt({ result: "error" }, 2, 1)),
      fig(c, "1\u00d72 error", wt({ result: "error" }, 1, 2)),
      fig(c, "2\u00d72 error", wt({ result: "error" }, 2, 2)),
      fig(c, "2\u00d71 stale", wt({ result: "stale" }, 2, 1)),
      fig(c, "1\u00d72 stale", wt({ result: "stale" }, 1, 2)),
      fig(c, "2\u00d72 stale", wt({ result: "stale" }, 2, 2))
    ])
  );

  out.push(
    row(c, "Waiting ring (20px, 32px and the corner ring)", () => [
      fig(c, "20px: in the place of the value", wt({ result: "loading" })),
      fig(c, "32px: in the place of the value on the 2\u00d72 tile", wt({ result: "loading" }, 2, 2)),
      fig(c, "12px: in the corner of a stale tile that retries", wt({ result: "stale", retry: "retrying" })),
      fig(c, "14px: in the corner of the 2\u00d72 tile", wt({ result: "stale", retry: "retrying" }, 2, 2))
    ], { note: "<code>.wait-ring</code>: a conic gradient cut to a ring, one turn in 1.6 s, aria-hidden. It stands still on this page, as the retry glyph did. With more contrast it is one dark colour." })
  );

  const chromeEdit = (role, state) => one(chromeTile(role, { state }), { w: 1, h: 1, edit: true });
  out.push(
    row(c, "The system tiles: Edit grid, Add, Settings", () => [
      fig(c, "Edit grid: rest", one(chromeTile("edit"), { w: 1, h: 1 })),
      fig(c, "Edit grid: hover", one(chromeTile("edit", { state: "hover" }), { w: 1, h: 1 })),
      fig(c, "Edit grid: focus", one(chromeTile("edit", { state: "focus" }), { w: 1, h: 1 })),
      fig(c, "Edit grid: edit mode on (pressed)", one(chromeTile("edit", { pressed: true }), { w: 1, h: 1, edit: true })),
      fig(c, "Edit grid: edit mode, hover", one(chromeTile("edit", { pressed: true, state: "hover" }), { w: 1, h: 1, edit: true })),
      fig(c, "Edit grid: edit mode, focus (ring)", one(chromeTile("edit", { pressed: true, state: "focus" }), { w: 1, h: 1, edit: true })),
      fig(c, "Add: rest", one(chromeTile("add"), { w: 1, h: 1 })),
      fig(c, "Add: hover", one(chromeTile("add", { state: "hover" }), { w: 1, h: 1 })),
      fig(c, "Add: focus", one(chromeTile("add", { state: "focus" }), { w: 1, h: 1 })),
      fig(c, "Add: edit mode", chromeEdit("add", "")),
      fig(c, "Add: edit mode, hover", chromeEdit("add", "hover")),
      fig(c, "Add: edit mode, focus (ring)", chromeEdit("add", "focus")),
      fig(c, "Settings: rest", one(chromeTile("settings"), { w: 1, h: 1 })),
      fig(c, "Settings: hover", one(chromeTile("settings", { state: "hover" }), { w: 1, h: 1 })),
      fig(c, "Settings: focus", one(chromeTile("settings", { state: "focus" }), { w: 1, h: 1 })),
      fig(c, "Settings: edit mode", chromeEdit("settings", ""))
    ])
  );
  out.push(
    row(c, "Hint tile (Set a city)", () => [
      fig(c, "1\u00d71 rest", one(hintTile(1, 1), { w: 1, h: 1 })),
      fig(c, "2\u00d71 rest", one(hintTile(2, 1), { w: 2, h: 1 })),
      fig(c, "1\u00d72 rest", one(hintTile(1, 2), { w: 1, h: 2 })),
      fig(c, "1\u00d71 focus", one(hintTile(1, 1, { state: "focus" }), { w: 1, h: 1 }))
    ])
  );
  out.push(
    row(c, "Remove badge (edit mode)", () => [
      fig(c, "rest", one(link({ w: 1, h: 1, edit: true }) + removeBadge("Example"), { w: 1, h: 1, edit: true })),
      fig(c, "focus", one(link({ w: 1, h: 1, edit: true }) + removeBadge("Example", { state: "focus" }), { w: 1, h: 1, edit: true }))
    ])
  );
  // The grid at each cell the window sizes give (gridMetrics): the radius, the badge offset and the weather type follow it.
  for (const cell of [56, 64]) {
    out.push(
      row(c, `Cell ${cell} (a window up to ${cell === 56 ? 360 : 600} px wide)`, () => [
        fig(c, "link 1\u00d72", cellBox(cell, one(link({ w: 1, h: 2 }), { w: 1, h: 2 }))),
        fig(c, "link 2\u00d71", cellBox(cell, one(link({ w: 2, h: 1 }), { w: 2, h: 1 }))),
        fig(c, "weather 1\u00d71", cellBox(cell, one(weatherTile(c, { metric: "temperature", w: 1, h: 1 }), { w: 1, h: 1 }))),
        fig(c, "weather 2\u00d72", cellBox(cell, one(weatherTile(c, { metric: "temperature", w: 2, h: 2 }), { w: 2, h: 2 }))),
        fig(c, "edit mode with the badge", cellBox(cell, one(link({ w: 1, h: 1, edit: true }) + removeBadge("Example"), { w: 1, h: 1, edit: true })))
      ])
    );
  }
  return out.join("");
}

// The parts of `Size for all…` (buildDialogContent, syncSizeStage, syncSizeForAllDialog): the picture at the marked size, the words of the sizes, four captions in one place.
function sizeForAllParts(c, marked) {
  const link = (domain, label, x, w, h) => ({ id: domain, type: "favorite", label, domain, showName: true, showLink: true, grid: { x, y: 0, w, h } });
  const items = [link("example.com", "Example", -5, 2, 1), link("example.org", "Archive", -3, 2, 1), link("example.net", "Notes", -1, 1, 1), { id: "weather:temperature", type: "weather-metric", enabled: true, grid: { x: 0, y: 0, w: 2, h: 1 } }];
  const [w, h] = [Number(marked[0]), Number(marked[2])];
  const perRow = 4 / w;
  const pictureTiles = sampleTiles(items, 14, true).map((item, i) => {
    const tile = item.type === "favorite" ? linkTile({ ...item, w, h }) : weatherTile(c, { metric: "temperature", w, h });
    return tile.replace("--x:0;--y:0;", `--x:${(i % perRow) * w};--y:${Math.floor(i / perRow) * h};`).replace(/ data-(?:widget-id|favorite-id|favorite-action|tooltip-trigger)(?:="[^"]*")?/g, "");
  });
  const stage = createNode("div", "size-stage");
  stage.inert = true;
  stage.setAttribute("aria-hidden", "true");
  stage.style.setProperty("--stage-columns", Math.min(pictureTiles.length, perRow) * w);
  stage.style.setProperty("--stage-rows", Math.ceil(pictureTiles.length / perRow) * h);
  stage.innerHTML = pictureTiles.join("");
  const sizes = createNode("div");
  sizes.innerHTML = segmented(c, "size", sizeOptions().map(([value, text, , name]) => [value, text, null, name]), marked).replace('role="radiogroup"', `role="radiogroup" aria-label="${esc(P("Size"))}"`);
  const texts = createNode("div", "size-for-all__texts");
  texts.append(...sizeOptions().map(([value]) => {
    const { name, text } = sizeForAllText(items, { w: Number(value[0]), h: Number(value[2]) }, { columns: 14, rows: 9, city: true });
    const caption = createWindowText("");
    caption.className += " size-for-all__text";
    caption.append(...(name ? [createNode("b", null, name), ` ${text}`] : [text]));
    if (value !== marked) caption.dataset.off = "";
    return caption;
  }));
  return [stage, sizes, texts];
}

function dialogs(c) {
  return [
    row(c, "First run", () => [
      fig(c, "step 1: no city", wizardStage(wizard(c, 1))),
      fig(c, "step 1: suggestions", wizardStage(wizard(c, 1, { value: "Ber", found: CITIES }))),
      fig(c, "step 1: a marked city", wizardStage(wizard(c, 1, { city: BERLIN }))),
      fig(c, "step 1: the marked city is being saved", wizardStage(wizard(c, 1, { city: BERLIN, saving: true }, (shown, root, flush) => {
        shown.busy(shown.foot.querySelector(".window-button--primary"), P("Saving\u2026"));
        flush();
      }))),
      fig(c, "step 2: starter links", wizardStage(wizard(c, 2))),
      fig(c, "step 2: the links are written, the setup is not", wizardStage(wizard(c, 2, { locked: true })))
    ]),
    row(c, "First run on a wide page", () => [
      fig(c, "step 1: a marked city", wizardStage(wizard(c, 1, { city: BERLIN, preview: { city: "Berlin, Germany" } })), "sample-fig--wide"),
      fig(c, "step 2: before the forecast", wizardStage(wizard(c, 2, { preview: { marked: [0, 1, 2] } })), "sample-fig--wide"),
      fig(c, "step 2: with the forecast", wizardStage(wizard(c, 2, { preview: { marked: [0, 1, 2], value: true } })), "sample-fig--wide")
    ], { note: "The preview shows the grid that Finish makes. With more links the whole figure is scaled down, never up." })
  ].join("");
}

const wizardStage = (inner) => `<div class="sample-stage sample-stage--modal">${inner}</div>`;

function starters(c) {
  const card = (label, options) => fig(c, label, wizardStage(wizard(c, 2, options)));
  return row(c, "Starter tiles", () => [
    card("rest: three are marked", {}),
    card("hover on a marked and on an unmarked tile", { states: { 0: "hover", 3: "hover" } }),
    card("focus on a marked tile", { states: { 0: "focus" } }),
    card("focus on an unmarked tile", { states: { 3: "focus" } }),
    card("locked, focus on the group", { locked: true, states: { group: "focus" } })
  ]);
}

function iconsSection(c) {
  const names = Object.keys(ICON_PATHS);
  const cell = (name, size) => `<figure class="sample-icon"><span class="sample-icon__glyph">${icon(name, { size })}</span><figcaption class="sample-state">${esc(name)}</figcaption></figure>`;
  return [
    row(c, "Every icon at 18 px (stroke 2, --icon-stroke)", () => names.map((n) => (c.registry.add(`${c.comp}\u0000${c.row}\u0000${n}`), cell(n, 18)))),
    row(c, "Every icon at 20 px (stroke 1.5, --icon-stroke-lg, class icon--lg)", () => names.map((n) => (c.registry.add(`${c.comp}\u0000${c.row}\u0000${n}`), cell(n, 20)))),
    row(c, "Sizes in use", () => [12, 14, 16, 18, 20].map((size) => fig(c, `${size} px`, `<span class="sample-icon__glyph">${icon("settings", { size })}</span>`)))
  ].join("");
}

// The Cyrillic line only shows that the font carries it; the text of the product is English.
function typography(c) {
  return [
    row(c, "Size scale (the Cyrillic line is a sample of the font's coverage; the product text is English)", () => [
      ["xs", "--font-size-xs", "12px: hints"],
      ["sm", "--font-size-sm", "13px: labels, tooltip"],
      ["md", "--font-size-md", "14px: body, buttons"],
      ["title", "--font-size-title", "18px: dialog titles"]
    ].map(([k, token, use]) => fig(c, `${token}, ${use}`, `<span class="sample-type sample-type--${k}">Quiet Tab, \u0422\u0438\u0445\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 0123456789</span>`)), {}),
    row(c, "Weights", () => [
      ["400", "regular"], ["600", "--font-weight-control"], ["700", "--font-weight-title"]
    ].map(([w, name]) => fig(c, `${w}, ${name}`, `<span class="sample-type sample-type--md" style="font-weight:${w}">Quiet Tab 0123456789</span>`))),
    row(c, "Digits", () => [
      fig(c, "tabular (--font-numeric): the interface", `<span class="sample-type sample-type--md sample-digits--tabular">1111 0000 1234567890</span>`),
      fig(c, "ordinary (--font-numeric-weather): weather values", `<span class="sample-type sample-type--md sample-digits--weather">1111 0000 1234567890</span>`)
    ])
  ].join("");
}

function radiiAndShadows(c) {
  const radii = ["--radius-control", "--radius-popover", "--radius-modal", "--radius-tile", "--radius-drop-highlight", "--radius-status-chip", "--radius-pill"];
  const shadows = ["--shadow-tile-near", "--shadow-tile-far", "--shadow-tile", "--shadow-thumb", "--shadow-tooltip", "--shadow-popover", "--shadow-status", "--shadow-modal"];
  return [
    row(c, "Radius by role", () => radii.map((t) => fig(c, t, `<div class="sample-box" style="border-radius:var(${t})"></div>`))),
    row(c, "Shadows", () => shadows.map((t) => fig(c, t, `<div class="sample-box sample-box--shadow" style="box-shadow:var(${t})"></div>`)), {
      note: "The tile shadow is none in the dark theme: lightness shows elevation there."
    })
  ].join("");
}

// A frame that is a page of its own size: the glow and the grain over the page colour, with a few tiles in the corners where the glow is.
function pageFrames(c) {
  const corner = (cls, inner, w, h) => `<div class="sample-corner ${cls}"><div class="desktop" data-edit="false"><div class="desktop-grid" style="--grid-columns:${w};--rows:${h}">${inner}</div></div></div>`;
  const frame = (off) => {
    const tl =
      linkTile({ label: "Example", domain: "example.com", w: 2, h: 1 }) +
      linkTile({ label: "Notes", domain: "notes.example", w: 1, h: 1, filled: "#1f6feb" }).replace("--x:0;--y:0", "--x:2;--y:0") +
      chromeTile("edit").replace("--x:0;--y:0", "--x:3;--y:0");
    const br =
      weatherTile(c, { metric: "temperature", w: 1, h: 1 }) +
      weatherTile(c, { metric: "precipitation", w: 1, h: 1 }).replace("--x:0;--y:0", "--x:1;--y:0") +
      chromeTile("add").replace("--x:0;--y:0", "--x:2;--y:0") +
      chromeTile("settings").replace("--x:0;--y:0", "--x:3;--y:0");
    return `<div class="sample-screen"${off ? ' style="--page-texture:0"' : ""}><div class="sample-screen__wall"></div>${corner("sample-corner--tl", tl, 4, 1)}${corner("sample-corner--br", br, 4, 1)}</div>`;
  };
  return row(
    c,
    "The page: glow and grain (html::before and html::after)",
    () => [fig(c, "texture on", frame(false), "sample-fig--wide"), fig(c, "texture off (--page-texture: 0)", frame(true), "sample-fig--wide")],
    { note: "A frame of 16:10 draws the glow as a 1280 by 800 window does: the radii are in the units of the frame. Two weak corners; the centre stays calm." }
  );
}

// The bright wallpaper of a moment (docs/visual-language-moments.md decision 1): the same frame, its attribute data-page-moment in the place of <html>'s, and the frame's own wall element in the
// place of <body>'s two layers; the glow's two layers go to 0 under it, as on the page. Each frame holds what the product draws in that moment.
function wallpaperFrames(c) {
  const frame = (moment, inner) => `<div class="sample-screen" data-page-moment="${moment}"><div class="sample-screen__wall"></div>${inner}</div>`;
  const corner = (inner, w, h) => `<div class="sample-corner sample-corner--tl"><div class="desktop" data-edit="false"><div class="desktop-grid" style="--grid-columns:${w};--rows:${h}">${inner}</div></div></div>`;
  const unreadable = `<div class="grid-unreadable"><p class="status status--error status--full" role="alert" aria-live="assertive">${esc(P("Your grid couldn't be read."))}</p>${button(P("Reset grid"), { iconName: "refresh", attrs: { "data-grid-action": "reset" } })}</div>`;
  const empty = chromeTile("edit") + chromeTile("add", { x: 1 }) + chromeTile("settings", { x: 2 });
  return row(
    c,
    "The page: the wallpaper of a moment (data-page-moment)",
    () => [
      fig(c, "wizard", frame("wizard", wizard(c, 1)), "sample-fig--wide"),
      fig(c, "unreadable grid", frame("unreadable", unreadable), "sample-fig--wide"),
      fig(c, "empty grid", frame("empty", corner(empty, 3, 1)), "sample-fig--wide")
    ],
    { note: "The bright wallpaper stands behind the first-run wizard, the screen of an unreadable grid and a grid with only the three system tiles; the glow gives way to it. The frame draws it in its own units, so the hues fill it as they fill a 1280 by 800 window." }
  );
}

const TOKEN_GROUPS = [
  ["Weather tones", /^--tone-/],
  ["Tile and chip fill", /^--(?:tile-fill-|chip-fill-lightness|chip-fill-saturation)/],
  ["Page texture", /^--page-/],
  ["Radius", /^--radius-/],
  ["Elevation and backdrop", /^--(?:shadow-|surface-backdrop)/],
  ["Typography", /^--(?:font-|line-height-)/],
  ["Icon stroke", /^--icon-stroke/],
  ["Layout and spacing", /^--(?:control-|form-|modal-|title-margin|surface-|viewport-|list-row-|space-|status-chip-|tile-remove-|tooltip-gap)/],
  ["Colour", /^--/]
];
const SWATCH = /^--(?:color-|tone-|wizard-chip|chip-fill-included|icon-backdrop|letter-fill|icon-outline|focus|soft-ring|segment-(?:track|thumb)|tile-edge|bg$|panel$|text$|muted$|border|primary|danger$|soft-fill|page-glow-(?:cool|violet|warm|peach))/;

// A data: URI is shown cut: the table is a reading aid, and the page holds no URI of a remote address even as text.
const shown = (value) => value.replace(/url\("data:[^"]*"\)/g, "[inline data image]");

function tokenTables(c, tokens) {
  const groups = TOKEN_GROUPS.map(([title]) => ({ title, rows: [] }));
  for (const token of tokens) groups[TOKEN_GROUPS.findIndex(([, re]) => re.test(token.name))].rows.push(token);
  return groups
    .filter((g) => g.rows.length > 0)
    .map((g) => {
      c.row = g.title;
      const rows = g.rows
        .map((t) => {
          const own = c.theme === "dark" ? t.dark : null;
          const value = own ?? t.light ?? "";
          const note = c.theme === "dark" ? (own === null ? "as light" : "dark") : "";
          c.registry.add(`${c.comp}\u0000${g.title}\u0000${t.name}`);
          return `<tr data-token="${t.name}"><th scope="row"><code>${t.name}</code></th><td class="sample-tokens__preview">${SWATCH.test(t.name) ? `<span class="sample-swatch" style="background:var(${t.name})"></span>` : ""}</td><td><code>${esc(shown(value))}</code>${note ? ` <span class="sample-tokens__note">${note}</span>` : ""}</td></tr>`;
        })
        .join("");
      return `<div class="sample-group"><h3 class="sample-h3">${esc(g.title)}</h3><table class="sample-tokens"><tbody>${rows}</tbody></table></div>`;
    })
    .join("");
}

// ===========================================================================================================================
// The window with steps and its parts (docs/window-shell.md decision 7): the builders of src/windowShell.js make the nodes.

// What the builders touch of the DOM, and nothing more: a call that is not here throws, so a new one in windowShell.js stops the build.
const REFLECTED = { id: "id", name: "name", type: "type", value: "value", href: "href", target: "target", rel: "rel", htmlFor: "for", ariaDisabled: "aria-disabled", ariaBusy: "aria-busy" };
const BOOLEAN = ["checked", "disabled", "inert", "hidden", "readOnly"];
const dashed = (key) => key.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);

class FakeElement {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = new Map();
    this.styles = new Map();
    this.children = [];
    this.parent = null;
    this.raw = "";
    this.scrollTop = 0;
    this.isConnected = false; // the shell measures and scrolls only what is on a screen
    const setProperty = (name, value) => this.styles.set(name, String(value));
    this.style = new Proxy({ setProperty }, { set: (_, key, value) => (setProperty(dashed(key), value), true) });
    this.classList = { add: (...names) => (this.className = [this.className, ...names].filter(Boolean).join(" ")) };
    this.dataset = new Proxy({}, {
      get: (_, key) => this.attrs.get(`data-${dashed(key)}`),
      set: (_, key, value) => Boolean(this.attrs.set(`data-${dashed(key)}`, String(value))),
      deleteProperty: (_, key) => this.attrs.delete(`data-${dashed(key)}`) || true
    });
  }
  get className() { return this.attrs.get("class") ?? ""; }
  set className(value) { this.attrs.set("class", value); }
  set innerHTML(value) { this.raw = value; }
  get textContent() { return this.children.map((child) => (typeof child === "string" ? child : child.textContent)).join(""); }
  set textContent(value) { this.replaceChildren(...(value === "" ? [] : [String(value)])); }
  get parentNode() { return this.parent; }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] ?? null; }
  get firstElementChild() { return this.children.find((child) => typeof child !== "string") ?? null; }
  get nextSibling() { return this.parent?.children[this.parent.children.indexOf(this) + 1] ?? null; }
  get childElementCount() { return this.children.filter((child) => typeof child !== "string" && child.tagName !== "#comment").length; }
  getAttribute(name) { return this.attrs.get(name) ?? null; }
  setAttribute(name, value) { this.attrs.set(name, String(value)); }
  removeAttribute(name) { this.attrs.delete(name); }
  toggleAttribute(name, on) { if (on) this.attrs.set(name, ""); else this.attrs.delete(name); }
  adopt(nodes) {
    return nodes.map((node) => {
      if (typeof node === "string") return node;
      node.remove();
      node.parent = this;
      return node;
    });
  }
  append(...nodes) {
    const adopted = this.adopt(nodes); // first: it replaces the list of the old parent, which may be this node
    this.children.push(...adopted);
  }
  prepend(...nodes) {
    const adopted = this.adopt(nodes);
    this.children.unshift(...adopted);
  }
  replaceChildren(...nodes) {
    for (const child of this.children) if (typeof child !== "string") child.parent = null;
    this.children = [];
    this.append(...nodes);
  }
  insertBefore(node, before) {
    const [adopted] = this.adopt([node]);
    this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, adopted);
  }
  after(...nodes) {
    const adopted = this.parent.adopt(nodes);
    this.parent.children.splice(this.parent.children.indexOf(this) + 1, 0, ...adopted);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
    this.parent = null;
  }
  all() { return this.children.flatMap((child) => (typeof child === "string" ? [] : [child, ...child.all()])); }
  has(name) { return this.className.split(" ").includes(name); }
  contains(node) { return node === this || this.all().includes(node); }
  querySelector(selector) {
    if (!/^\.[\w-]+$/.test(selector)) throw new Error(`build-sample-page: the stand-in DOM does not read the selector ${selector}`);
    return this.all().find((node) => node.has(selector.slice(1))) ?? null;
  }
  querySelectorAll(selector) {
    if (selector !== ":scope > :is(.window__body, .window__foot)") throw new Error(`build-sample-page: the stand-in DOM does not read the selector ${selector}`);
    return this.children.filter((child) => typeof child !== "string" && (child.has("window__body") || child.has("window__foot")));
  }
  addEventListener() {}
  focus() {}
  scrollIntoView() {}
}
for (const [property, attribute] of Object.entries(REFLECTED)) {
  Object.defineProperty(FakeElement.prototype, property, {
    get() { return this.attrs.get(attribute) ?? ""; },
    set(value) { if (value === null) this.attrs.delete(attribute); else this.attrs.set(attribute, String(value)); }
  });
}
for (const property of BOOLEAN) {
  Object.defineProperty(FakeElement.prototype, property, {
    get() { return this.attrs.has(property.toLowerCase()); },
    set(value) { this.toggleAttribute(property.toLowerCase(), value); }
  });
}

// Runs `make` with the stand-in in the place of the browser's globals. Timers wait in a queue: `flush` runs them (the text of a working button).
function withFakeDom(make, { wide = false } = {}) {
  const timers = [];
  const fake = {
    document: { createElement: (tag) => new FakeElement(tag), createComment: () => new FakeElement("#comment"), activeElement: null, addEventListener() {} },
    window: { innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    matchMedia: () => ({ matches: wide, addEventListener() {} }),
    Node: FakeElement,
    setTimeout: (run) => timers.push(run),
    clearTimeout() {}
  };
  const before = Object.fromEntries(Object.keys(fake).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  try {
    for (const [key, value] of Object.entries(fake)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    return make(() => timers.splice(0).forEach((run) => run()));
  } finally {
    for (const [key, descriptor] of Object.entries(before)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

// The nodes as markup. Ids and radio names get the counter and the theme of the page: the shell names its own by the step, and both themes hold the same steps.
function writeCard(c, root) {
  const nodes = [root, ...root.all()];
  const ids = new Map(nodes.filter((node) => node.id).map((node) => [node.id, c.id(node.id.replace(/-\d+.*$/, ""))]));
  const names = new Map();
  const nameOf = (name) => names.get(name) ?? names.set(name, c.id(name)).get(name);
  const value = (node, key, text) => {
    if (["id", "for", "aria-labelledby", "aria-describedby", "aria-controls"].includes(key)) return text.split(" ").map((id) => ids.get(id) ?? id).join(" ");
    return key === "name" && node.type === "radio" ? nameOf(text) : text;
  };
  const write = (node) => {
    if (typeof node === "string") return esc(node);
    if (node.tagName === "#comment") return "";
    const attrs = [...node.attrs].sort(([a], [b]) => (b === "class") - (a === "class"));
    if (node.styles.size) attrs.push(["style", [...node.styles].map(([k, v]) => `${k}:${v}`).join(";")]);
    const written = attrs.map(([key, text]) => (text === "" && !["value", "data-working"].includes(key) ? ` ${key}` : ` ${key}="${esc(value(node, key, text))}"`)).join("");
    if (node.tagName === "input") return `<input${written}>`;
    return `<${node.tagName}${written}>${node.raw.replace(/ xmlns="[^"]*"/g, "")}${node.children.map(write).join("")}</${node.tagName}>`;
  };
  return write(root);
}

// One card with the steps opened one in another, the last of them shown. `after` gets the shown screen once it is on.
// `movable`: as in the product, every window but a confirmation and the first run has the handle beside its close button.
function windowCard(c, steps, after = () => {}, { dialog, close = true, above = () => null, wide = null, movable = close && !dialog?.startsWith("confirm") } = {}) {
  return withFakeDom((flush) => {
    const root = new FakeElement("div");
    if (dialog) root.dataset.dialog = dialog; // the sheet keys the parts of a window on its kind
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-labelledby", c.id("window-title"));
    const shell = createWindowShell(root, { onClose() {}, close, movable, above: above(), wide });
    if (wide) root.dataset.scrolls = "false"; // the shell measures it in the product
    if (movable) root.dataset.movable = "true"; // the same: every card here has room to go, or is wide
    let shown = null;
    steps.forEach((step, at) => {
      const go = wide === "nav" && at === 1 ? shell.choose : shell.open; // a section takes the place of the one beside the tiles
      go({ ...step, build: (screen) => ((shown = screen), { ...step.build(screen), focus: () => null }) });
    });
    after(shown, root, flush);
    return writeCard(c, root);
  }, { wide: wide !== null });
}

// The words of the steps of src/settingsScreen.js (settingsStep and the ones after it).
const SAMPLE_VERSION = "0.3.0";
const settingsSample = () => ({
  name: "settings",
  title: P("Settings"),
  build({ body }) {
    const tiles = createSectionTiles([
      { name: P("Appearance"), value: P("System"), icon: "contrast" },
      { name: P("City"), value: "Berlin", icon: "mapPin" },
      { name: P("Backup and import"), value: P("Export, import"), icon: "download", wide: true },
      { name: P("About"), value: P("Version ${version}", { version: SAMPLE_VERSION }), icon: "info", wide: true }
    ]);
    body.append(tiles);
    return {
      first: () => ({ step: appearanceSample(), tile: tiles.children[0] }),
      current: (name) => tiles.setCurrent({ appearance: P("Appearance"), backup: P("Backup and import") }[name] ?? null)
    };
  }
});
const themePicture = (look) => {
  const picture = createNode("span", "theme-picture");
  picture.dataset.look = look;
  for (let i = 0; i < 6; i += 1) picture.append(createNode("i"));
  return picture;
};
const appearanceSample = () => ({
  name: "appearance",
  title: P("Appearance"),
  build({ body }) {
    const options = [["system", P("System")], ["light", P("Light")], ["dark", P("Dark")]].map(([value, text]) => ({ value, text, picture: themePicture(value) }));
    body.append(createPictureChoice({ legend: P("Theme"), name: "theme", options, value: "system" }), createNode("p", "window__note", P("System follows your computer.")));
  }
});
const backupSample = () => ({
  name: "backup",
  title: P("Backup and import"),
  build({ body }) {
    body.append(createRowGroup([
      { text: P("Export grid"), note: P("Save your grid to a file"), open: () => {} },
      { text: P("Import grid"), note: P("From a Quiet Tab file"), open: () => {} },
      { text: P("Import bookmarks"), note: P("From a browser's HTML file"), open: () => {} }
    ]));
  }
});
const fileSample = (name, title, text, label, glyph, lines = []) => ({
  name,
  title,
  build(screen) {
    const about = createWindowText(text);
    const button = createWindowButton(label, { icon: glyph });
    const list = createNode("ol", "numbered-lines");
    list.append(...lines.map((line) => createNode("li", null, line)));
    describeBy(button, about, ...list.children);
    screen.body.append(about, ...(lines.length ? [list] : []));
    screen.act(button);
  }
});
const exportSample = () => fileSample("export", P("Export grid"), P("The file holds your links, their pictures and your city as plain text \u2014 keep it private."), P("Export grid"), "download");
const importSample = () => fileSample("import", P("Import grid"), P("Choose a file made by Export grid. If your grid has links you added or edited, you'll see what the file holds first."), P("Choose file\u2026"), "upload");
const bookmarksSample = () => fileSample("bookmarks", P("Import bookmarks"), P("Bookmarks come as an HTML file that a browser exports."), P("Choose file\u2026"), "upload",
  [P("Open Bookmark manager in Chrome"), P("Click the three dots"), P("Choose Export bookmarks")]);
// createFolderRow and foldersStep of src/settingsScreen.js. A row: [name, the folder it is in, level, number, "" | "checked" | "mixed", state].
const folderRowSample = ([name, inside, level, number, mark, state = ""]) => {
  const row = createNode("label", "row folder-row");
  row.style.setProperty("--level", level);
  const box = createNode("input", "folder-row__input");
  box.type = "checkbox";
  box.checked = mark === "checked";
  const states = [mark === "mixed" && "mixed", state === "focus" && "focus"].filter(Boolean).join(" ");
  if (states) box.dataset.sampleState = states;
  if (state) row.dataset.sampleState = state;
  const words = createNode("span", "row__words", name);
  if (inside) words.append(createNode("span", "sr-only", P(", in ${inside}", { inside })));
  row.append(box, createNode("span", "folder-row__box"), words, createNode("span", "sr-only", ", "), createNode("span", "row__end", number));
  return row;
};
const foldersSample = (rows, text) => ({
  name: "bookmarks-choice",
  title: P("Import bookmarks"),
  build(screen) {
    const file = createWindowText("bookmarks.html: 54 bookmarks in 5 folders.");
    const about = createNode("p", "window__note", text());
    about.setAttribute("role", "status");
    const list = createNode("div", "row-group folder-list");
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", P("Folders to add"));
    list.append(...rows.map(folderRowSample));
    describeBy(list, file, about);
    const add = createWindowButton(P("Add"), { icon: "plus" });
    add.disabled = rows.every(([, , , , mark]) => !mark);
    screen.body.append(file, list, about, screen.lines);
    screen.act(createWindowButton(P("Export current grid first"), { icon: "download", kind: "soft" }), add, { text: about }).dataset.stack = "";
  }
});
const folderSampleRows = (marks, states = []) => [
  ["All bookmarks", "", 0], ["Bookmarks bar", "", 0], ["Work", "Bookmarks bar", 1], ["Clients", "Work", 2], ["Recipes", "", 0], ["Travel", "", 0]
].map(([name, inside, level], i) => [i ? name : P(name), inside, level, marks[i][0], marks[i][1], states[i]]);
const ALL_MARKED = [["54", "checked"], ["21", "checked"], ["15", "checked"], ["12", "checked"], ["19", "checked"], ["14", "checked"]];
const SOME_MARKED = [["12 of 54", "mixed"], ["12 of 21", "mixed"], ["12 of 15", "mixed"], ["12", "checked"], ["19", ""], ["14", ""]];
const NONE_MARKED = ALL_MARKED.map(([number]) => [number, ""]);
const willAdd = (links) => () => `${P("${what} ${verb}.", { what: links, verb: P("will be added") })} ${P("There's no undo.")}`;
const choiceSample = (mark) => ({
  name: "import-choice",
  title: P("Import grid"),
  build({ body, foot }) {
    const file = createWindowText(P("${name}: ${holds}.", { name: "quiet-tab-grid.json", holds: "11 links, 2 pictures, city Tbilisi" }));
    const about = createNode("p", "window__note");
    about.setAttribute("role", "status");
    about.textContent = mark === "add"
      ? `${P("${what} ${verb}.", { what: "3 links", verb: P("will be added") })} ${P("Already on your grid: ${n}.", { n: "8 links" })}`
      : P("Your links${more} are replaced on all your devices, and the pictures on this computer. This can't be undone.", { more: ", weather tiles and city" });
    const actions = createWindowActions(...(mark === "add"
      ? [createWindowButton(P("Add"), { icon: "plus" })]
      : [createWindowButton(P("Export current grid first"), { icon: "download", kind: "soft" }), createWindowButton(P("Replace"), { icon: "refresh", kind: "danger" })]));
    actions.dataset.stack = "";
    const options = [{ value: "add", text: P("Add missing links") }, { value: "replace", text: P("Replace my grid") }];
    const choice = createRowChoice({ legend: P("What to do with the file"), name: "import", options, value: mark });
    describeBy(choice, file, about);
    body.append(file, choice, about);
    foot.append(actions);
  }
});

// The parts that the steps of Settings do not use. The title and the words of the rows are the page's own.
const partStep = (fill) => ({
  name: "parts",
  title: "Parts",
  build(screen) {
    screen.body.append(...fill());
  }
});
function sampleField(c, { value = "", clear = false, error = "" } = {}) {
  const input = createNode("input");
  Object.assign(input, { id: c.id("window-field"), type: "text", value });
  if (!value) input.setAttribute("placeholder", "Tbilisi");
  const field = createWindowField({ label: P("City"), input, icon: "mapPin", clear: clear ? { name: P("Clear city"), press() {} } : undefined });
  if (error) field.setError(error);
  return field;
}
// The city picker (src/cityPicker.js) in the step `City` of the settings. Its answers come from the network, so a state with suggestions or a line gets them here.
const BERLIN = { name: "Berlin", admin1: "Land Berlin", country: "Germany" };
const CITIES = [BERLIN, { name: "Bern", admin1: "Canton of Bern", country: "Switzerland" }, { name: "Bergen", admin1: "Vestland", country: "Norway" }];
const pickerSample = ({ city = { name: "Tbilisi", country: "Georgia" }, value = "", found = null, works = -1, line = "", failed = false, locating = false, error = "", state = "", saving = false, surface = "change", note: withNote = true } = {}) => ({
  name: "city",
  title: P("City"),
  build(screen) {
    const picker = createCityPicker(screen, { surface, city, pick() {} });
    const part = (name) => picker.node.querySelector(`.${name}`);
    const [here, list, note] = part("city-picker__place").children;
    const locate = here.children[0];
    if (locating) picker.work(locate);
    if (saving) picker.save(true);
    if (value) picker.input.setAttribute("value", value);
    part("window-field__clear").hidden = !value;
    here.hidden = Boolean(value);
    if (found) {
      list.hidden = false;
      list.append(...found.map((one, i) => createSuggestion(one, i === works)));
      if (works >= 0) {
        picker.node.toggleAttribute("data-busy", true);
        for (const option of [...list.children, part("window-field__clear")]) option.ariaDisabled = "true";
        list.children[works].toggleAttribute("data-working", true);
      }
    }
    note.className = failed ? "window__note window__error" : "window__note";
    note.textContent = line;
    part("city-picker__place").toggleAttribute("data-empty", Boolean(value) && !found && !line);
    if (state) (found ? list.children[1] : locate).dataset.sampleState = state;
    screen.body.append(picker.node);
    if (error) screen.fail(error, picker.input);
    else if (withNote && !value && !locating && !saving) screen.body.append(createNode("p", "window__note", cityNote({ city, tiles: true })));
  }
});
function cityPickerRow(c) {
  const card = (label, options) => fig(c, label, windowCard(c, [settingsSample(), pickerSample(options)]));
  const typed = { value: "Ber", found: CITIES };
  return row(c, "City picker", () => [
    card("a chosen city", {}),
    card("no city", { city: null }),
    card("hover on Use my location", { state: "hover" }),
    card("focus on Use my location", { state: "focus" }),
    card("the first letter: the place keeps its height", { value: "B" }),
    card("searching", { value: "Ber", line: P("Searching\u2026") }),
    card("suggestions", typed),
    card("hover on a suggestion", { ...typed, state: "hover" }),
    card("focus on a suggestion", { ...typed, state: "focus" }),
    card("a picked suggestion is being saved", { ...typed, works: 0 }),
    card("nothing found", { value: "Qwz", line: P("City \"${name}\" was not found", { name: "Qwz" }), failed: true }),
    card("no connection", { value: "Ber", line: P("Can't reach the weather service. Check your connection and try again."), failed: true }),
    card("finding a position", { locating: true }),
    card("a position that failed", { error: `${P("Couldn't get your location.")} ${P("Search for a city instead.")}` }),
    card("a saving that failed", { ...typed, error: P("Couldn't save your city. Try again in a moment.") }),
    fig(c, "the first run saves the marked city", windowCard(c, [settingsSample(), pickerSample({ saving: true })], (shown, root, flush) => flush()))
  ], { note: "One block in the city window, in the settings and in the first run. Nothing opens over the window: the suggestions stand in the place of Use my location." });
}

function stageSample() {
  const tile = createNode("div");
  tile.innerHTML = gridBox(linkTile({ label: "Example", domain: "example.com", w: 2, h: 1 }), { w: 2, h: 1 });
  const stage = createTileStage();
  stage.show(tile, { w: 2, h: 1 });
  return stage;
}
function weatherStage(c, options) {
  const tile = createNode("div");
  tile.innerHTML = gridBox(weatherTile(c, options), options);
  const stage = createTileStage();
  stage.show(tile, options);
  return stage;
}

// A confirmation (src/confirmWindows.js, docs/confirmations.md).
const confirmSample = (title, word, danger, parts) => ({
  name: "confirm",
  title,
  build({ body, foot }) {
    body.append(...parts());
    foot.append(createWindowButton(word, { kind: danger ? "danger" : "primary" }));
  }
});
const deleteSample = (low) => confirmSample(P("Delete link?"), P("Delete"), true, () => [...(low ? [] : [stageSample()]), createNode("p", "confirm__name", "Example"), createWindowText(P("This deletes the link from your grid."))]);
const hideSample = (c) => confirmSample(P("Hide temperature?"), P("Hide"), false, () => [weatherStage(c, { metric: "temperature", w: 2, h: 1 }), createWindowText(P("This hides the tile from your grid. You can add it again from Add."))]);
// The two small grids, drawn by the code of the product from ten tiles and the fills of the sheet.
// `long`: links down to the fortieth row, so the grid of today ends under the fade (the height is known only in the browser, so the cut is said here).
function pairSample(long = false) {
  const link = (id, x, y, w, h, fill) => ({ id, type: "favorite", grid: { x, y, w, h }, fill });
  const hue = (value) => `hsl(${value} calc(0.7 * var(--tile-fill-saturation) * 100%) var(--tile-fill-lightness))`;
  const items = [
    link("a", -5, 0, 1, 1, hue(210)), link("b", -3, 0, 2, 1, hue(140)), link("c", 1, 1, 1, 1), link("d", 4, 0, 1, 2, hue(20)), link("e", -5, 3, 1, 1), link("f", -2, 3, 1, 1, hue(280)),
    { id: "weather:temperature", type: "weather-metric", enabled: true, grid: { x: 1, y: 3, w: 2, h: 1 }, fill: "var(--tone-green)" },
    ...["edit", "add", "settings"].map((role, i) => ({ id: `chrome:${role}`, type: "chrome", role, grid: { x: i - 1, y: 6, w: 1, h: 1 }, fill: role === "edit" ? "var(--color-accent)" : undefined }))
  ];
  if (long) for (let y = 9; y <= 40; y += 1) items.push(link(`g${y}`, (y % 5) - 2, y, 1, 1, hue(y * 40)));
  const { picture, draw } = createGridPair(() => ({ items, columns: 14, rows: long ? 41 : 9, fills: new Map(items.map(({ id, fill = "var(--color-surface-tile)" }) => [id, fill])) }));
  picture.clientWidth = 318;
  draw();
  if (long) picture.children[0].dataset.cut = "true";
  return picture;
}
const tidySample = (long) => confirmSample(P("Tidy up the grid?"), P("Tidy up"), false, () => [
  pairSample(long),
  createWindowText(P("All tiles move into one compact, centered block. They keep their order; a small tile may move up to fill a gap.")),
  createWindowText(P("The grid changes on all your devices. You will have about 10 seconds to undo it."))
]);
const sizeSample = (c, marked) => confirmSample(P("Size for all tiles"), P("Change sizes"), false, () => sizeForAllParts(c, marked));
const resetSample = () => confirmSample(P("Reset grid?"), P("Reset grid"), true, () => [createWindowText(P("Your links and their pictures will be removed."))]);
function statedButtons() {
  return ["", "hover", "pressed", "focus", "disabled"].map((state) => createWindowActions(...[["primary", P("Add")], ["soft", P("Export grid")], ["danger", P("Replace")]].map(([kind, text]) => {
    const button = createWindowButton(text, { kind });
    if (state === "disabled") button.disabled = true;
    else if (state) button.dataset.sampleState = state;
    return button;
  })));
}

// Every part that changes under the pointer or in keyboard focus, in the state named: the arrow and the × in the head, the parts in the body.
// In a choice the pointer is over the label and the focus on the radio, as in the sheet; the option taken is not the marked one.
function statedParts(c, state) {
  return {
    name: "parts",
    title: "Parts",
    build(screen) {
      const tiles = createSectionTiles([{ name: P("Appearance"), value: P("Dark"), icon: "contrast" }, { name: P("About"), value: SAMPLE_VERSION, icon: "info" }]);
      const rows = createRowGroup([{ text: P("Export grid"), open: () => {} }]);
      const options = [["system", P("System")], ["light", P("Light")], ["dark", P("Dark")]].map(([value, text]) => ({ value, text, picture: themePicture(value) }));
      const icons = [["favicon", P("Site"), "info"], ["letter", P("Letter"), "pencil"]].map(([value, text, glyph]) => ({ value, text, picture: createIconNode(glyph, { size: 20 }) }));
      const choices = [
        createRowChoice({ legend: P("Color"), name: "color", value: "none", options: [{ value: "none", text: P("None") }, { value: "auto", text: P("Auto") }] }),
        createPictureChoice({ legend: P("Theme"), name: "theme", options, value: "system" }),
        createPictureChoice({ look: "icon", legend: P("Icon"), name: "icon", options: icons, value: "favicon" })
      ];
      const field = sampleField(c, { value: "Tbilisi", clear: true });
      screen.body.append(tiles, rows, ...choices, field);
      const second = (choice) => choice.children[2]; // after the legend and the marked option
      for (const node of [tiles.children[0], rows.children[0].children[0], field.querySelector(".window-field__clear"), ...choices.map((choice) => (state === "hover" ? second(choice) : second(choice).children[0]))]) {
        node.dataset.sampleState = state;
      }
    }
  };
}

// The parts of Add link and Edit link (src/linkWindow.js): the stage with a tile that has no address yet, the rows with their values and the groups of Size and text.
function linkStage() {
  const tile = createNode("button", "favorite-tile");
  tile.dataset.w = "1";
  tile.dataset.h = "1";
  tile.innerHTML = `<span class="link-globe">${icon("globe", { size: 28 })}</span>`;
  const stage = createTileStage();
  stage.show(tile, { w: 1, h: 1 });
  return stage;
}
function linkRows() {
  const value = createNode("span", "row__value link-value");
  const dot = createNode("span", "link-dot");
  const { hue, saturation } = tileFillChannels("#3366cc");
  dot.style.setProperty("--tile-hue", String(hue));
  dot.style.setProperty("--tile-saturation", String(saturation));
  value.append(dot, P("Custom"));
  return createRowGroup([
    { text: P("Icon"), value: P("Site"), open: () => {} },
    { text: P("Color"), value, open: () => {} },
    { text: P("Size and text"), value: P("1\u00d71"), open: () => {} }
  ], { label: P("Tile") });
}
const linkFirstSample = (c) => ({
  name: "link",
  title: P("Add link"),
  build(screen) {
    const field = (text, placeholder) => {
      const input = createNode("input");
      Object.assign(input, { id: c.id("link-field"), type: "text" });
      input.setAttribute("placeholder", placeholder);
      return createWindowField({ label: text, input });
    };
    screen.side(linkStage());
    screen.body.append(field(P("Link"), "https://example.com"), field(P("Name"), P("Optional")), linkRows());
    screen.foot.append(createWindowButton(P("Add")));
  }
});
const PICTURE_RULES = "PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame.";
const PICTURE_STAYS = "The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.";
const PICTURE_MISSING = "This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.";
const ICON_LINES = { favicon: "The site's own icon. If it has none, the first letter of the name.", letter: "The first letter of the name." };
// The step Icon with `Site` or `Letter`: the line under the choice; with `Picture`: nothing chosen (with a file that did not fit), a chosen file, a file that is not on this computer; and `Emoji`.
const linkIconSample = (c, state) => ({
  name: "icon",
  title: P("Icon"),
  build({ body }) {
    const art = (name, text = "") => createNode("span", `link-art link-art--${name}`, text);
    const icons = [["favicon", P("Site"), art("favicon", "G")], ["letter", P("Letter"), art("letter", "G")], ["emoji", P("Emoji"), art("emoji", "\u{1F680}")], ["custom", P("Picture"), art("custom")]]
      .map(([value, text, picture]) => ({ value, text, picture }));
    const hint = (name, text) => createNode("p", `window__note link-hint link-hint--${name}`, P(text));
    const button = (text, reading) => {
      const node = createWindowButton(P(text), { icon: "upload", kind: "soft" });
      node.toggleAttribute("data-working", reading);
      return node;
    };
    const card = (name, thumb) => {
      const node = createNode("div", "link-card");
      const picture = createNode("span", "link-card__thumb");
      picture.append(thumb);
      const remove = createNode("button", "icon-button");
      remove.type = "button";
      remove.setAttribute("aria-label", P("Remove picture"));
      remove.innerHTML = icon("x", { size: 18 });
      node.append(picture, createNode("span", "link-card__name", name), remove);
      return node;
    };
    const input = (text, { placeholder, ...attributes } = {}) => {
      const node = createNode("input");
      Object.assign(node, { id: c.id("link-field"), type: "text", ...attributes });
      if (placeholder) node.setAttribute("placeholder", placeholder);
      return createWindowField({ label: P(text), input: node });
    };
    const choice = createPictureChoice({ look: "icon", legend: P("Icon"), name: "link-icon", options: icons, value: state === "emoji" || ICON_LINES[state] ? state : "custom" });
    body.append(linkStage(), choice);
    if (ICON_LINES[state]) {
      body.append(hint("note", ICON_LINES[state]));
    } else if (state === "emoji") {
      const field = input("Emoji", { value: "\u{1F680}" });
      body.append(field, hint("emoji", "Type or paste one emoji."));
    } else if (state === "file") {
      body.append(card("team-logo-final-v3-transparent-background.png", art("custom")), hint("stays", PICTURE_STAYS));
    } else if (state === "missing") {
      body.append(card(P("Not on this computer"), createNode("span", "favorite-letter", "G")), hint("missing", PICTURE_MISSING), button("Choose file\u2026", false));
    } else {
      const address = input("Picture address", { placeholder: "https://example.com/icon" });
      const error = createNode("p", "window__note window__error link-file-error", state === "error" ? P("This picture looks empty. Choose another one.") : "");
      body.append(address, button(state === "reading" ? "Reading the file\u2026" : "Choose file\u2026", state === "reading"), error, hint("rules", PICTURE_RULES));
    }
  }
});
const linkSizeSample = (c) => ({
  name: "size",
  title: P("Size and text"),
  build({ body }) {
    const html = (markup) => {
      const node = createNode("div");
      node.innerHTML = markup;
      return node;
    };
    const dimmed = (markup) => markup.replaceAll("<input ", "<input disabled ");
    const label = (text) => {
      const row = createNode("div", "link-label");
      row.append(createNode("span", null, text), createNode("span", "link-label__why", P("Not on 1\u00d71")));
      return row;
    };
    const sizes = sizeOptions().map(([value, text, , aria]) => [value, text, "", aria]);
    body.append(
      linkStage(),
      html(segmented(c, "size", sizes, "1x1")),
      label(P("On tile")),
      html(dimmed(chipGroup(c, [["showName", P("Name"), P("Name on tile"), true], ["showLink", P("Link"), P("Link on tile"), true]]))),
      label(P("Alignment")),
      html(dimmed(segmented(c, "textAlign", [["left", P("Left")], ["center", P("Center")], ["right", P("Right")]], "center")))
    );
  }
});

// The window of Edit weather (src/weatherWindow.js): the tile outside edit mode on the stage, the three switches, Save and the line about the city.
const weatherSample = (c, { w, h, city = "Tbilisi" }) => ({
  name: "weather",
  title: P("Temperature"),
  build({ body, foot, lines, side }) {
    // The group is a node of the card, so that its label is found by the id the card gives it; only its options are markup.
    const radios = (markup, attribute, value) => {
      const node = createNode("div", "segmented");
      node.setAttribute("role", "radiogroup");
      node.setAttribute(attribute, value);
      node.innerHTML = markup.replace(/^<div[^>]*>|<\/div>$/g, "");
      return node;
    };
    let tile = createNode("div", "weather-tile");
    if (city) {
      const model = weatherModel({ metric: "temperature", w, h });
      Object.assign(tile.dataset, { w: String(w), h: String(h), weatherTone: model.tone });
      tile.innerHTML = `<span class="weather-tile__glyph" aria-hidden="true" data-metric="temperature">${icon(METRIC_GLYPHS.temperature, { size: 16 })}</span><div class="weather-tile__values"><span class="weather-tile__primary">${esc(model.primary)}</span></div>${h === 2 ? `<span class="weather-tile__city" data-text="${esc(city)}">${esc(city)}</span>` : ""}`;
    } else {
      const [, inner] = hintTile(w, h).match(/^<button[^>]*>(.*)<\/button>$/s);
      tile = createNode("button", "city-hint-tile");
      Object.assign(tile.dataset, { w: String(w), h: String(h) });
      tile.innerHTML = inner;
    }
    const stage = createTileStage();
    stage.show(tile, { w, h });
    const limits = weatherLimits({ w, h, city, hint: !city });
    const group = (name, text, options, selected, reason) => {
      const id = `weather-${name}-0`; // made unique by the card
      const { row, why, room } = createReasonLabel(id, text);
      room.dataset.longest = name === "cityLabel" ? "Only on tiles 2 high" : "No city yet";
      why.textContent = reason;
      const markup = segmented(c, name, options, selected);
      return [row, radios(reason ? markup.replaceAll("<input ", "<input disabled ") : markup, "aria-labelledby", id)];
    };
    const sizes = sizeOptions().map(([value, text, , aria]) => [value, text, "", aria]);
    side(stage);
    body.append(
      radios(segmented(c, "size", sizes, `${w}x${h}`), "aria-label", P("Size")),
      ...group("textAlign", P("Alignment"), alignOptions(), "center", limits.align),
      ...group("cityLabel", P("City name"), labelOptions(), "shown", limits.name)
    );
    const line = createNode("p", "city-line", cityLine(city));
    line.dataset.weatherDialogCity = "";
    foot.append(lines, createWindowButton(P("Save")), line);
  }
});

// The step Color, with the colours of two other links, and the step Custom color: the pair of themes, the switch, the row of the value and its line.
function linkFill(node, hex) {
  const { hue, saturation } = tileFillChannels(hex);
  node.style.setProperty("--tile-hue", String(hue));
  node.style.setProperty("--tile-saturation", String(saturation));
  return node;
}
const linkColorSample = (c) => ({
  name: "color",
  title: P("Color"),
  build({ body }) {
    // One group for the rows and the squares, as in the product, so one mark; `writeCard` gives it a name of its own in each card and theme.
    const name = "backgroundColorSource";
    const marked = "#2e7d32";
    // the tile of the stage has the marked colour, as in the product
    const stage = linkStage();
    const tile = linkFill(stage.querySelector(".favorite-tile"), marked);
    tile.dataset.fill = "color";
    body.append(stage, createRowChoice({
      legend: P("Color"),
      name,
      value: marked,
      options: [{ value: "none", text: P("None") }, { value: "auto", text: P("Auto"), note: P("From the site's icon") }, { value: "manual", text: P("Custom color"), open: () => {} }]
    }));
    const squares = createNode("div", "link-squares");
    for (const hex of ["#3366cc", "#2e7d32", "#aa3355"]) {
      const square = createNode("label", "link-square");
      const { hue, saturation } = tileFillChannels(hex);
      const input = createNode("input");
      Object.assign(input, { type: "radio", name, value: hex, checked: hex === marked });
      input.setAttribute("aria-label", hex);
      const fill = createNode("span", "link-dot link-square__fill");
      fill.style.setProperty("--tile-hue", String(hue));
      fill.style.setProperty("--tile-saturation", String(saturation));
      square.append(input, fill, createIconNode("check", { size: 16 }));
      squares.append(square);
    }
    body.append(createNode("div", "link-label", P("In your grid")), squares);
  }
});
const linkCustomSample = (c, error) => ({
  name: "custom-color",
  title: P("Custom color"),
  build({ body, side }) {
    const pair = createNode("div", "link-pair");
    for (const theme of ["light", "dark"]) {
      const tile = linkFill(createNode("button", "favorite-tile"), "#3366cc");
      Object.assign(tile.dataset, { w: "1", h: "1", fill: "color" });
      tile.append(createNode("span", "favorite-letter", "G"));
      const stage = createTileStage();
      stage.dataset.sample = theme;
      stage.show(tile, { w: 1, h: 1 });
      pair.append(stage);
    }
    const label = createNode("label", "link-label", P("Color value"));
    // the switch as the direct child of the body: its gaps are those of `.segmented`
    const markup = segmented(c, "colorFormat", [["hex", "HEX"], ["rgb", "RGB"], ["hsl", "HSL"]], "hex");
    const formats = createNode("div", "segmented");
    formats.setAttribute("role", "radiogroup");
    formats.setAttribute("aria-label", P("Color format"));
    formats.innerHTML = markup.slice(markup.indexOf(">") + 1, markup.lastIndexOf("</div>"));
    const button = (name, label, glyph) => {
      const node = createNode("button", `icon-button color-button ${name}`);
      node.type = "button";
      node.setAttribute("aria-label", P(label));
      node.innerHTML = icon(glyph, { size: 18 });
      return node;
    };
    const swatch = createNode("input", "favorite-color-input");
    Object.assign(swatch, { type: "color" });
    swatch.setAttribute("value", "#3366cc");
    swatch.setAttribute("aria-label", P("Open the color window"));
    const value = createNode("input", "favorite-input color-value");
    Object.assign(value, { id: c.id("link-color-value"), type: "text" });
    value.setAttribute("value", error ? "blue-ish" : "#3366cc");
    if (error) value.setAttribute("aria-invalid", "true");
    label.htmlFor = value.id;
    const copy = button("color-copy", "Copy color", "copy");
    if (error) copy.setAttribute("aria-disabled", "true");
    const row = createNode("div", "link-color-row");
    row.append(swatch, value, copy, button("color-pick", "Pick a color from the screen", "pipette"));
    const line = error
      ? createNode("p", "window__note window__error link-hint link-color-error", P("Can't read this color. Use HEX, RGB or HSL."))
      : createNode("p", "window__note link-hint link-color-hint", P("Softened so the tile reads well in light and dark."));
    side(pair);
    body.append(label, formats, row, line);
  }
});

function windows(c) {
  const card = (label, steps, after) => fig(c, label, windowCard(c, steps, after));
  const wideCard = (label, wide, steps, after, options = {}) => fig(c, label, `<div class="sample-scroll">${windowCard(c, steps, after, { ...options, wide })}</div>`, "sample-fig--wide");
  const linkCard = (label, steps, after) => fig(c, label, windowCard(c, steps, after, { dialog: "add-link" }));
  const confirmCard = (kind, label, step, after) => fig(c, label, cellBox(72, windowCard(c, [step], after, { dialog: kind })));
  const weatherCard = (label, size) => fig(c, label, windowCard(c, [weatherSample(c, size)], () => {}, { dialog: "edit-weather" }));
  // As src/linkWindow.js marks a write that has lasted 200ms.
  const writing = (shown, root, flush, words = P("Adding\u2026")) => {
    shown.busy(shown.foot.querySelector(".window-button"), words);
    flush();
    shown.body.dataset.writing = "";
    root.setAttribute("aria-busy", "true");
  };
  const work = (shown, root, flush) => {
    const button = shown.body.querySelector(".window-button");
    shown.busy(button, P("Exporting\u2026"));
    flush();
  };
  const under = [settingsSample(), backupSample()];
  return [
    row(c, "Edit weather", () => [
      weatherCard("1\u00d71: both groups dimmed, with the reason", { w: 1, h: 1 }),
      weatherCard("2\u00d72: everything works", { w: 2, h: 2 }),
      weatherCard("no city: what needs one is dimmed", { w: 2, h: 2, city: "" })
    ]),
    row(c, "Steps of Settings", () => [
      card("first screen", [settingsSample()]),
      card("Appearance", [settingsSample(), appearanceSample()]),
      card("Backup and import", under),
      // The window of a 320px page with the title at its size under a browser font of 24px. Measured in Chrome with this page: "Appearance"
      // is 157px wide and has 146px beside the three buttons, so the product takes the title under them.
      card("a 320px page, only the title drawn as at a browser font of 24px: \"Appearance\" does not fit beside the buttons", [settingsSample(), appearanceSample()], (shown, root) => {
        root.style.setProperty("width", "288px");
        root.querySelector(".window__title").style.setProperty("font-size", "1.6875rem");
        root.querySelector(".window__head").dataset.below = "";
      }),
      card("Export grid with a result", [...under, exportSample()], (shown) => shown.say(P("${n} exported.", { n: "8 links" }))),
      card("Import grid with an error", [...under, importSample()], (shown) => shown.fail(P("This file is too big to be a Quiet Tab grid file."), shown.body.querySelector(".window-button"))),
      card("the choice: Add missing links", [...under, importSample(), choiceSample("add")]),
      card("the choice: Replace my grid", [...under, importSample(), choiceSample("replace")]),
      card("Import bookmarks", [...under, bookmarksSample()]),
      card("the folders: everything marked", [...under, bookmarksSample(), foldersSample(folderSampleRows(ALL_MARKED), willAdd("54 links"))]),
      card("the folders: one marked, hover and focus on a row", [...under, bookmarksSample(), foldersSample(folderSampleRows(SOME_MARKED, ["", "", "focus", "", "hover"]), willAdd("12 links"))]),
      card("the folders: none marked", [...under, bookmarksSample(), foldersSample(folderSampleRows(NONE_MARKED), () => P("Choose what to add."))]),
      card("a working button", [...under, exportSample()], work)
    ]),
    row(c, "Wide windows", () => [
      wideCard("Settings, Appearance", "nav", [settingsSample(), appearanceSample()]),
      wideCard("Settings, the folders of a bookmarks file", "nav", [...under, bookmarksSample(), foldersSample(folderSampleRows(ALL_MARKED), willAdd("54 links"))], (shown, root) => (root.dataset.scrolls = "true")), // more folders than room
      wideCard("Add link", "stage", [linkFirstSample(c)], () => {}, { dialog: "add-link" }),
      wideCard("Custom color", "stage", [linkFirstSample(c), linkCustomSample(c, false)], () => {}, { dialog: "add-link" }),
      wideCard("Edit weather", "stage", [weatherSample(c, { w: 2, h: 2 })], () => {}, { dialog: "edit-weather" })
    ], { note: "On a page of 48em by 24.5em and more. What stays is on the left, the step is on the right, the buttons are at the lower edge." }),
    row(c, "Field", () => [
      card("field at rest", [partStep(() => [sampleField(c)])]),
      card("field with a clear button", [partStep(() => [sampleField(c, { value: "Tbilisi", clear: true })])]),
      card("field with an error", [partStep(() => [sampleField(c, { error: P("Couldn't save your city. Try again in a moment.") })])])
    ]),
    cityPickerRow(c),
    row(c, "Choices, rows, buttons and the stage", () => [
      card("picture choice with icons", [partStep(() => [createPictureChoice({
        look: "icon", legend: P("Icon"), name: "icon", value: "letter",
        options: [["favicon", P("Site"), "info"], ["letter", P("Letter"), "pencil"], ["emoji", P("Emoji"), "sun"], ["custom", P("Custom"), "upload"]].map(([value, text, glyph]) => ({ value, text, picture: createIconNode(glyph, { size: 20 }) }))
      })])]),
      card("a choice with an option that opens a step", [partStep(() => [createRowChoice({
        legend: P("Color"), name: "color", value: "manual",
        options: [{ value: "none", text: P("None") }, { value: "auto", text: P("Auto") }, { value: "manual", text: P("Custom color"), open: () => {} }]
      })])]),
      card("rows: a ring, a value, a disabled one", [partStep(() => {
        const group = createRowGroup([
          { text: "Looking for the city", note: "The ring turns while the answer is awaited", end: ["ring"] },
          { text: P("Version"), value: SAMPLE_VERSION },
          { text: "A row that opens", open: () => {} },
          { text: "A disabled row", note: "It keeps the focus", open: () => {} },
          { text: P("Source code"), href: "#sample-rows" }
        ]);
        group.children[3].children[0].set({ disabled: true });
        return [group];
      })]),
      card("buttons: rest, hover, pressed, focus, disabled", [partStep(statedButtons)]),
      card("focus on a section tile and a row, hover on a row", [partStep(() => {
        const tiles = createSectionTiles([{ name: P("Appearance"), value: P("Dark"), icon: "contrast" }, { name: P("About"), value: SAMPLE_VERSION, icon: "info" }]);
        const group = createRowGroup([{ text: P("Export grid"), open: () => {} }, { text: P("Import grid"), open: () => {} }]);
        tiles.children[0].dataset.sampleState = "focus";
        group.children[0].children[0].dataset.sampleState = "focus";
        group.children[1].children[0].dataset.sampleState = "hover";
        return [tiles, group];
      })]),
      card("stage with a tile", [partStep(() => [stageSample()])])
    ], { note: "The stage shows one tile at its real size; another size takes 420ms, none with reduced motion." }),
    row(c, "Add link and Edit link", () => [
      linkCard("Add link", [linkFirstSample(c)]),
      linkCard("Add link while it writes", [linkFirstSample(c)], writing),
      linkCard("Icon: Site", [linkFirstSample(c), linkIconSample(c, "favicon")]),
      linkCard("Icon: Letter", [linkFirstSample(c), linkIconSample(c, "letter")]),
      linkCard("Icon: a picture, with a file that did not fit", [linkFirstSample(c), linkIconSample(c, "error")]),
      linkCard("Icon: a file being read", [linkFirstSample(c), linkIconSample(c, "reading")]),
      linkCard("Icon: a chosen file", [linkFirstSample(c), linkIconSample(c, "file")]),
      linkCard("Icon: a file that is not on this computer", [linkFirstSample(c), linkIconSample(c, "missing")]),
      linkCard("Icon: emoji", [linkFirstSample(c), linkIconSample(c, "emoji")]),
      linkCard("Color, with the colours of the grid", [linkFirstSample(c), linkColorSample(c)]),
      linkCard("Custom color", [linkFirstSample(c), linkColorSample(c), linkCustomSample(c, false)]),
      linkCard("Custom color: a value that does not read", [linkFirstSample(c), linkColorSample(c), linkCustomSample(c, true)]),
      linkCard("Size and text at 1\u00d71: dimmed, with the reason", [linkFirstSample(c), linkSizeSample(c)])
    ]),
    row(c, "Confirmations", () => [
      confirmCard("confirm-delete", "Delete link?", deleteSample()),
      confirmCard("confirm-delete", "Delete link? in a low page, without the picture", deleteSample(true)),
      confirmCard("confirm-delete", "Delete link? while it writes", deleteSample(), (shown, root, flush) => writing(shown, root, flush, P("Deleting\u2026"))),
      confirmCard("confirm-hide-weather", "Hide temperature?", hideSample(c)),
      confirmCard("confirm-hide-weather", "Hide temperature? while it writes", hideSample(c), (shown, root, flush) => writing(shown, root, flush, P("Hiding\u2026"))),
      confirmCard("confirm-tidy", "Tidy up the grid?", tidySample()),
      confirmCard("confirm-tidy", "Tidy up the grid? with links far down", tidySample(true)),
      confirmCard("confirm-tidy", "Tidy up the grid? while it writes", tidySample(), (shown, root, flush) => writing(shown, root, flush, P("Tidying up\u2026"))),
      confirmCard("confirm-size-for-all", "Size for all tiles: 2\u00d71 marked", sizeSample(c, "2x1")),
      confirmCard("confirm-size-for-all", "Size for all tiles: 2\u00d72 marked", sizeSample(c, "2x2")),
      confirmCard("confirm-reset-grid", "Reset grid?", resetSample())
    ]),
    moveMenu(c),
    row(c, "The states of the parts", () => [["the parts under the pointer", "hover"], ["the parts in keyboard focus", "focus"]].map(([caption, state]) =>
      card(caption, [settingsSample(), statedParts(c, state)], (shown, root) => {
        for (const part of ["window__back", "window__move", "window__close"]) root.querySelector(`.${part}`).dataset.sampleState = state;
      })
    ), { note: "Every part with a state at once; in use one control has it. A picture and an icon of a choice have no look of their own under the pointer." })
  ].join("");
}

// ===========================================================================================================================
// 4. The sample page's own style: classes with the prefix sample-, apart from the product's

const SAMPLE_CSS = `
.sample-body { margin: 0; }
.sample-page { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
@media (max-width: 899px) { .sample-page { grid-template-columns: minmax(0, 1fr); } }
.sample-intro { margin: 0; padding: 20px 24px; background: #f3f1ed; color: #15130f; font: 14px/1.5 Onest, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
.sample-intro h1 { margin: 0 0 6px; font-size: 20px; }
.sample-intro p { margin: 4px 0; max-width: 78ch; }
.sample-intro code { font: 12px/1.4 ui-monospace, Menlo, monospace; background: #e0dcd4; padding: 1px 4px; border-radius: 4px; }
.sample-theme { min-width: 0; padding: 24px 20px 64px; overflow-x: clip; }
.sample-h1 { margin: 0 0 4px; font-size: 22px; font-weight: 700; }
.sample-section { margin: 0 0 40px; }
.sample-h2 { margin: 40px 0 8px; padding-top: 16px; border-top: 1px solid var(--color-border); font-size: 18px; font-weight: 700; }
.sample-h3 { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: var(--color-text-muted); }
.sample-note { margin: 0 0 12px; max-width: 70ch; color: var(--color-text-muted); font-size: 12px; line-height: 1.45; }
.sample-note code, .sample-tokens code { font: 11px/1.4 ui-monospace, Menlo, monospace; }
.sample-group { margin: 0 0 24px; }
.sample-row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 20px 24px; }
.sample-fig { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; max-width: 100%; margin: 0; min-width: 0; }
.sample-fig--wide { width: 100%; }
.sample-scroll { max-width: 100%; overflow-x: auto; }
.sample-fig--wide > .sample-stage--modal { overflow-x: auto; }
.sample-state { font-size: 11px; line-height: 1.3; color: var(--color-text-muted); }
.sample-tilebox { padding: 12px 12px 12px; }
.sample-tilebox .desktop { min-height: 0; padding: 0; }
.sample-theme .desktop[data-edit="true"] .desktop-grid > [data-widget-id] { animation: none !important; }
.sample-theme .wait-ring { animation-play-state: paused; }
.sample-ctx { position: relative !important; inset: auto !important; top: auto !important; left: auto !important; transform: none !important; z-index: auto !important; display: block; width: auto; max-height: none; }
.sample-ctx.desktop-dialog { box-sizing: border-box; min-width: min(320px, 100%); max-width: 100%; }
.sample-stage { position: relative; isolation: isolate; overflow: hidden; box-sizing: border-box; width: 100%; max-width: 100%; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-bg); }
.sample-stage--dialog { display: grid; place-items: center; padding: 24px 16px; min-width: min(468px, 100%); }
.sample-stage--dialog .desktop-backdrop { position: absolute; }
.sample-stage--dialog .desktop-dialog { position: relative; top: auto; left: auto; transform: none; max-height: none; }
.sample-theme .onboarding-wizard { position: relative; display: grid; place-items: center; padding: 24px 16px; }
.sample-desk { box-sizing: border-box; width: 360px; max-width: 100%; padding: 16px; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-bg); }
.sample-desk .grid-unreadable { min-height: 180px; }
.sample-stage--modal { min-width: min(468px, 100%); }
.sample-stage--tooltip, .sample-stage--menu { display: grid; place-items: center; width: 280px; height: 208px; padding: 0; }
.sample-anchor { position: relative; }
.sample-anchor .tooltip { position: absolute; }
.sample-anchor.top, .sample-anchor.bottom { margin-top: 8px; }
.sample-anchor.menu .add-menu { position: absolute; top: calc(100% + 8px); left: 0; }
.sample-anchor .sample-tilebox { padding: 0; }
.sample-stage--menu { align-items: start; justify-items: start; height: 352px; padding: 24px 0 0 24px; }
.sample-fig .desktop-status { position: relative; left: auto; bottom: auto; transform: none; }
.sample-fig .grid-bar { position: static; }
.sample-box { width: 72px; height: 72px; background: var(--color-surface); border: 1px solid var(--color-border); }
.sample-box--shadow { border-color: transparent; }
.sample-swatch { display: block; width: 32px; height: 20px; border: 1px solid var(--color-border-control); border-radius: 4px; }
.sample-type { display: block; }
.sample-type--xs { font-size: var(--font-size-xs); }
.sample-type--sm { font-size: var(--font-size-sm); }
.sample-type--md { font-size: var(--font-size-md); }
.sample-type--title { font-size: var(--font-size-title); font-weight: var(--font-weight-title); }
.sample-digits--tabular { font-variant-numeric: var(--font-numeric); }
.sample-digits--weather { font-variant-numeric: var(--font-numeric-weather); }
.sample-icon { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 64px; margin: 0; }
.sample-icon__glyph { display: inline-flex; }
.sample-tokens { width: 100%; border-collapse: collapse; font-size: 12px; }
.sample-tokens th, .sample-tokens td { padding: 3px 8px 3px 0; border-bottom: 1px solid var(--color-border); text-align: left; vertical-align: middle; font-weight: 400; }
.sample-tokens th { width: 38%; word-break: break-all; }
.sample-tokens__preview { width: 44px; }
.sample-tokens td:last-child code { word-break: break-all; }
.sample-tokens__note { margin-left: 6px; padding: 0 5px; border-radius: 6px; background: var(--color-fill-soft); color: var(--color-text-muted); font-size: 10px; }
.sample-screen { position: relative; isolation: isolate; overflow: hidden; container-type: size; width: 100%; aspect-ratio: 16 / 10; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-bg); }
.sample-screen::before, .sample-screen::after, .sample-screen__wall::before, .sample-screen__wall::after { position: absolute; }
.sample-screen__wall { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.sample-theme .sample-screen > .onboarding-wizard { position: absolute; padding: 0; }
.sample-screen .grid-unreadable { position: absolute; inset: 0; min-height: 0; }
.sample-corner { position: absolute; }
.sample-corner .desktop { min-height: 0; padding: 0; }
.sample-corner--tl { top: 16px; left: 16px; }
.sample-corner--br { right: 16px; bottom: 16px; }
.sample-theme .window.window { position: relative; top: auto; left: auto; transform: none; max-width: 100%; max-height: none; }
.sample-theme .window.window[data-look="wide"] { max-width: none; }
.sample-theme .tile-stage .sample-tilebox { padding: 0; }
[data-sample-theme="light"] { color-scheme: light; }
[data-sample-theme="dark"] { color-scheme: dark; }
`;

// ===========================================================================================================================
// 5. The page

function themeContainer(theme, registry, tokens) {
  const c = makeContext(theme, registry);
  const sections = [
    ["foundations-tokens", "Tokens", 'Every custom property of <code>src/design-tokens.css</code>, in this theme. A value marked <em>as light</em> is not set by the dark block. Swatches are the live colours.', () => tokenTables(c, tokens)],
    ["foundations-type", "Typography", "One family, Onest. Sizes, weights and digits come from the tokens.", () => typography(c)],
    ["foundations-shape", "Radius and shadow", "", () => radiiAndShadows(c)],
    ["foundations-icons", "Icons", "The paths of <code>src/icons.js</code> (rules: <code>docs/icons.md</code>), drawn at the creation size: stroke 2, and 1.5 from 20 px.", () => iconsSection(c)],
    ["foundations-page", "Page layers", "", () => pageFrames(c) + wallpaperFrames(c)],
    ["button", "Buttons", "<code>.button</code>, <code>.button--primary</code>. Capsules, 40px.", () => buttons(c)],
    ["field", "Fields", "<code>.favorite-input</code>.", () => fields(c)],
    ["color-input", "Colour input", "<code>.favorite-color-input</code>; its row with <code>.color-value</code> and <code>.color-button</code> is drawn in the step Custom color below.", () => colorInput(c)],
    ["segmented", "Segmented control", "<code>.segmented</code>, <code>.segmented__option</code>: a capsule track with a thumb.", () => segments(c)],
    ["chip", "Chip group", "<code>.chip-group</code>, <code>.chip</code>: the On tile row.", () => chips(c)],
    ["five", "Components drawn ahead", "<code>.icon-bar</code>, <code>.action-strip</code>, <code>.tag</code> and <code>.counter</code> are drawn ahead: the strip has its first screen, \"Grid tidied.\" with Undo; no screen of the product builds the other three yet, and the words here are placeholders.", () => fiveComponents(c)],
    ["tooltip", "Tooltip", "<code>.tooltip</code>.", () => tooltips(c)],
    ["add-menu", "Add menu", "<code>.add-menu</code>, <code>.add-menu__item</code>.", () => addMenu(c)],
    ["status", "Status chip", "<code>.desktop-status</code>.", () => statusChips(c)],
    ["grid-actions", "Action panel", "<code>.grid-actions</code> in <code>.grid-bar</code>: edit mode only, in the middle, 16px above the bottom edge of the window.", () => actionPanel(c)],
    ["grid-unreadable", "Unreadable grid", "<code>.grid-unreadable</code>: one line and one button where the grid would be.", () => unreadableGrid(c)],
    ["tile", "Tiles", "Link, weather, the three system tiles and the hint tile, on the real grid rules: rest, hover, keyboard focus and edit mode.", () => tiles(c)],
    ["wizard", "Starter tiles of the first run", "<code>.starter-tiles</code>, <code>.starter-tile</code>.", () => starters(c)],
    ["window", "Window with steps and its parts", "<code>.window</code> with <code>.window__head</code>, <code>.window__body</code> and <code>.window__foot</code>, made by the builders of <code>src/windowShell.js</code>; here the cards stand in the flow of the page.", () => windows(c)],
    ["dialog", "Dialogs and windows", "<code>.desktop-dialog</code>, <code>.desktop-backdrop</code>, <code>.onboarding-wizard</code>.", () => dialogs(c)]
  ];
  const body = sections
    .map(([id, title, note, make]) => {
      c.comp = id;
      c.row = "";
      const inner = make();
      return `<section class="sample-section"><h2 class="sample-h2" id="${`sample-${id}-${theme}`}">${esc(title)}</h2>${note ? `<p class="sample-note">${note}</p>` : ""}${inner}</section>`;
    })
    .join("");
  const name = theme === "light" ? "Light" : "Dark";
  return `<div class="sample-theme" data-sample-theme="${theme}" data-sample-cell="72" style="--cell-size:72px;--grid-gap:8px;--grid-pad:16px"><header><h1 class="sample-h1">${name} theme</h1></header>${body}</div>`;
}

// A value that was never set shows up as the word null, undefined or NaN, or as [object Object], in a text or an attribute of the page (a waiting tile once drew the null of its model). The build stops and names the place.
export function assertNoNullText(html) {
  const markup = html.replace(/<style[\s\S]*?<\/style>/g, "");
  const found = /.{0,40}(?:\b(?:null|undefined|NaN)\b|\[object Object\]).{0,40}/i.exec(markup);
  if (found) throw new Error(`build-sample-page: the word null, undefined or NaN, or [object Object], is in the markup of the page: ${found[0]}. To fix: a builder in scripts/build-sample-page.mjs wrote a value that is not set; then run \`${COMMAND}\``);
}

export function buildSamplePage({ root = REPO } = {}) {
  SRC = readProductSource(root);
  faviconUri = sampleFaviconUri();
  const sheets = readSheets(root);
  const { css, dropped } = translateSheets(sheets);
  const tokens = readTokens(sheets["design-tokens.css"]);
  const registry = new Set();
  const light = themeContainer("light", registry, tokens);
  const lightStates = registry.size;
  const lightComponents = new Set([...registry].map((k) => k.split("\u0000")[0]));
  const dark = themeContainer("dark", new Set(), tokens);
  const intro = `<header class="sample-intro"><h1>Quiet Tab: component sample</h1><p>Every component of <code>docs/design-system.md</code>, drawn by the real stylesheets, in the light and the dark theme side by side. Hover, pressed and keyboard focus are shown beside rest, each captioned. The page is generated: <code>${COMMAND}</code> rebuilds it after a change of a stylesheet, of <code>src/icons.js</code> or of <code>src/windowShell.js</code>.</p><p>The two themes are two containers. The system theme of the viewer changes nothing. Open the page from its place in the repository: the font is read from <code>../src/fonts/</code>.</p><p>Narrow the window to see the narrow variants of the dialogs and windows: their widths follow the width of the window.</p></header>`;
  const html = `<!doctype html>
<!-- Generated by ${COMMAND}. Do not edit by hand: change a stylesheet, src/icons.js, src/windowShell.js or scripts/build-sample-page.mjs, then rebuild. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quiet Tab component sample</title>
<style>
${css}
</style>
<style>
${SAMPLE_CSS.trim()}
</style>
</head>
<body class="sample-body">
${intro}
<main class="sample-page">
${light}
${dark}
</main>
</body>
</html>
`;
  assertNoNullText(html);
  return { html, components: lightComponents.size, states: lightStates, tokens: tokens.length, dropped };
}

// ===========================================================================================================================
// 6. Command line

function main(argv) {
  if (argv.includes("--selftest")) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "quiet-tab-sample-"));
    try {
      const first = path.join(dir, "first.html");
      const second = path.join(dir, "second.html");
      fs.writeFileSync(first, buildSamplePage().html);
      fs.writeFileSync(second, buildSamplePage().html);
      if (!fs.readFileSync(first).equals(fs.readFileSync(second))) throw new Error("two builds are not the same bytes");
      const onDisk = path.join(REPO, OUTPUT);
      if (fs.existsSync(onDisk) && !fs.readFileSync(onDisk).equals(fs.readFileSync(first))) throw new Error(`${OUTPUT} is stale: run \`${COMMAND}\``);
      console.log("ok");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    return;
  }
  const { html, components, states, tokens, dropped } = buildSamplePage();
  fs.writeFileSync(path.join(REPO, OUTPUT), html);
  console.log(`${OUTPUT}: ${components} components, ${states} states, ${tokens} tokens per theme, ${html.length} bytes`);
  for (const d of dropped) console.log(`left out: ${d.prelude} (${d.reason})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
