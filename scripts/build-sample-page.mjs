// Builds docs/design-system-sample.html: every component of docs/design-system.md, drawn by the real stylesheets, in the light and the dark theme side by side.
//
//   Command: node scripts/build-sample-page.mjs          (writes the page and prints the number of components and states)
//            node scripts/build-sample-page.mjs --selftest (two builds into a temporary folder must be the same bytes; prints `ok`)
//   Rebuild after a change of src/design-tokens.css, controls.css, surfaces.css, windows.css, newtab.css, src/icons.js, src/windowShell.js or another src/ file imported below (test/designSampleSource.test.js fails on a stale page),
//   and after a change of the markup of a builder in src/newtab.js: that markup is copied below and edited here by hand; no test sees a miss.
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
// The markup is copied from the builders of src/newtab.js (createFavoriteTile, createWeatherMetricTile, createChromeTile, createCityHintTile, createRemoveBadge,
// createSegmentedOption, createToggleGroup, createFavoriteForm, createFormRow, createTwoToneTitle, createCityLocationDescription, createCityForm, buildDialogContent,
// buildOnboardingWizard, buildOnboardingStep2, fillAddMenu, showTooltipFor) as they stand at the commit copied from `626ca4f` (main). A change of a builder
// that changes the markup or a class is a change of this file, and the page is rebuilt (no test sees a changed builder: compare the look with the page).
// The windows with steps are not copied: the builders of src/windowShell.js run here on a small stand-in for the DOM, and what they made is written out. Only what a
// step puts into its body (the step objects of src/newtab.js, which runs on load and cannot be imported) is written again below, with the product's texts through `P`.
// The text of a tile (letter, name and host lines, weather values) comes from the pure functions the product uses (favoriteTileText, describeWeatherMetric,
// splitTwoToneTitle, tileFillChannels), and the icons from src/icons.js, imported.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isLightColor } from "../src/colorValue.js";
import { tileFillChannels, fallbackColorForDomain } from "../src/favoriteColor.js";
import { getFavoriteLetter } from "../src/favoriteIcon.js";
import { favoriteTileText, favoriteTileName, splitTwoToneTitle } from "../src/favoritesShared.js";
import { createIconNode, ICON_PATHS, LARGE_ICON_MIN } from "../src/icons.js";
import { ONBOARDING_STARTER_LINKS } from "../src/onboardingStarters.js";
import { sampleTiles, sizeForAllText } from "../src/sizeForAll.js";
import { describeWeatherMetric } from "../src/weatherTiles.js";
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
// Controls (createSegmentedOption, createSegmentedControl, createToggleGroup, createFormRow, createIconButton)

function button(label, { variant = "", iconName = "", state = "", disabled = false, type = "button", attrs = {} } = {}) {
  const cls = ["button", variant].filter(Boolean).join(" ");
  return `<button type="${type}" class="${cls}"${A(attrs)}${S(state)}${A({ disabled })}>${iconName ? icon(iconName) : ""}${esc(label)}</button>`;
}

// The two marks of a chip (createOptionLabel): the style shows one of them.
const eyes = () => icon("eye", { size: 16 }) + icon("eyeOff", { size: 16 });

function segmentedOption(name, { value, text, glyph = "", checked = false, aria = "", hover = false, focus = false, chip = false, type }) {
  const kind = chip ? "eye" : glyph;
  const input = `<input type="${type}" name="${esc(name)}"${A({ value: chip ? undefined : value, checked, "aria-label": aria || undefined })}${S(focus ? "focus" : "")}>`;
  const mark = kind ? `<i class="${chip ? "chip__glyph" : `segmented__glyph segmented__glyph--${kind}`}" aria-hidden="true">${chip ? eyes() : ""}</i>` : "";
  const content = `<i class="segmented__content">${mark}<span>${esc(text)}</span></i>`;
  const label = `<b class="${kind ? `segmented__label segmented__label--${kind}` : "segmented__label"}" data-text="${esc(text)}">${content}</b>`;
  return `<label class="${chip ? "chip" : "segmented__option"}"${S(hover ? "hover" : "")}>${input}${label}</label>`;
}

// options: [value, text, glyph, aria]; selected: value; hover: value | null; focus: whether the selected option's radio has the focus (the ring of the whole group).
// `field` is the real name of the field (iconMode, backgroundColorSource, size, cityLabel): the stylesheets key on it (`:has(input[name="iconMode"]:checked)`). It is
// used inside a <form>, where a radio group is the form's own; elsewhere the group gets a name of its own, so that two samples never share one.
function segmented(c, group, options, selected, { hover = null, focus = false, labelId = "", field = "" } = {}) {
  const name = field || c.id(`seg-${group}`);
  const items = options.map(([value, text, glyph, aria]) =>
    segmentedOption(name, { value, text, glyph, aria, type: "radio", checked: value === selected, hover: value === hover, focus: focus && value === selected })
  );
  const cls = group === "iconMode" || group === "icon" ? "segmented segmented--icon" : "segmented"; // createFavoriteForm adds the class to the Icon row
  return `<div class="${cls}" role="radiogroup"${A({ "aria-labelledby": labelId || undefined })}>${items.join("")}</div>`;
}

// items: [name, text, aria, checked, state]; state: "" | "hover" | "focus"
function chipGroup(c, items, { labelId = "" } = {}) {
  const chips = items.map(([name, text, aria, checked, state]) =>
    segmentedOption(c.id(`chip-${name}`), { text, aria, checked, type: "checkbox", chip: true, hover: state === "hover", focus: state === "focus" })
  );
  return `<div class="chip-group" role="group"${A({ "aria-labelledby": labelId || undefined })}>${chips.join("")}</div>`;
}

// The option lists of the product (SIZE_OPTIONS and the three createSegmentedControl calls of createFavoriteForm and the weather dialog).
const sizeOptions = () => [
  ["1x1", P("1\u00d71"), "size-1x1", P("1\u00d71, 1 wide, 1 high")],
  ["1x2", P("1\u00d72"), "size-1x2", P("1\u00d72, 1 wide, 2 high")],
  ["2x1", P("2\u00d71"), "size-2x1", P("2\u00d71, 2 wide, 1 high")],
  ["2x2", P("2\u00d72"), "size-2x2", P("2\u00d72, 2 wide, 2 high")]
];
const iconOptions = () => [["favicon", P("Site")], ["letter", P("Letter")], ["emoji", P("Emoji")], ["custom", P("Custom")]];
const colorOptions = () => [["none", P("None")], ["auto", P("Auto")], ["manual", P("Manual")]];
const alignOptions = () => [["left", P("Left")], ["center", P("Center")], ["right", P("Right")]];
const labelOptions = () => [["shown", P("Shown")], ["hidden", P("Hidden")]];

function formRow(c, labelText, control, { extra = "" } = {}) {
  const labelId = c.id("row-label");
  const built = typeof control === "function" ? control(labelId) : control;
  return `<div class="favorite-form__row${extra ? ` ${extra}` : ""}"><span class="favorite-form__row-label" id="${labelId}">${esc(labelText)}</span>${built}</div>`;
}

function textInput({ value = "", placeholder = "", state = "", labelId = "", aria = "", describedBy = "", invalid = false }) {
  return `<input class="favorite-input" type="text"${A({ value: value || undefined, placeholder: placeholder || undefined, "aria-labelledby": labelId || undefined, "aria-label": aria || undefined, "aria-describedby": describedBy || undefined, "aria-invalid": invalid ? "true" : undefined })}${S(state)}>`;
}

const colorHint = () => P("Softened so the tile reads well in light and dark.");

// ---------------------------------------------------------------------------------------------------------------------------
// Containers that give a control the ancestor its focus rule needs, without floating

const inDialog = (inner) => `<div class="desktop-dialog sample-ctx" role="group" aria-label="Dialog card">${inner}</div>`;
const inCityCard = (inner) => `<div class="city-modal sample-ctx"><div class="city-modal__dialog">${inner}</div></div>`;
const inCityBare = (inner) => `<div class="city-modal sample-ctx sample-ctx--bare">${inner}</div>`;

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
  // No value (loading, an error tile that retries): the waiting ring stands in its place (docs/visual-language-moments.md decision 3).
  const primary = model.primary === null ? `<span class="weather-tile__primary weather-tile__primary--wait"><span class="wait-ring" aria-hidden="true"></span></span>` : `<span class="weather-tile__primary">${esc(model.primary)}</span>`;
  const values = `<div class="weather-tile__values">${primary}${model.secondary ? `<span class="weather-tile__secondary">${esc(model.secondary)}</span>` : ""}</div>`;
  // the city line follows the product (createWeatherMetricTile): a tall tile whose result names a city shows it, an error tile included; a loading tile has no result yet, so no city
  const cityLine = h === 2 && result !== "loading" ? `<span class="weather-tile__city" data-text="${esc(city)}">${esc(city)}</span>` : "";
  // Retrying: a stale tile (it keeps its values) shows the ring in the corner, an error tile has its ring in the place of the value; otherwise the refresh glyph.
  const retryGlyph = !retryable ? "" : model.busy ? (model.primary !== null ? `<span class="wait-ring wait-ring--corner" aria-hidden="true"></span>` : "") : `<span class="weather-tile__retry" aria-hidden="true">${icon("refresh", { size: w === 2 && h === 2 ? 14 : 12 })}</span>`;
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

const plainTitle = (className, text, { id = "", tabindex = false, state = "" } = {}) =>
  `<h2 class="${className}"${A({ id: id || undefined, tabindex: tabindex ? "-1" : undefined })}${S(state)}>${esc(text)}</h2>`;

function twoToneTitle(className, text, leadWords, { id = "", tabindex = false, state = "" } = {}) {
  const { lead, tail } = splitTwoToneTitle(text, leadWords);
  return `<h2 class="${className}"${A({ id: id || undefined, tabindex: tabindex ? "-1" : undefined })}${S(state)}><span class="two-tone-title__lead">${esc(lead)}</span> <span class="two-tone-title__tail">${esc(tail)}</span></h2>`;
}

function footer(...buttons) {
  return `<div class="favorite-form__footer">${buttons.join("")}</div>`;
}
const cancelButton = (state = "") => button(P("Cancel"), { iconName: "x", state });

function errorSlot(id, text = "") {
  return `<div class="desktop-dialog__error" id="${id}" role="alert" data-dialog-error${text ? "" : " hidden"}>${esc(text)}</div>`;
}

function dialogStage(inner) {
  return `<div class="sample-stage sample-stage--dialog"><div class="desktop-backdrop"></div>${inner}</div>`;
}

// `body`: one text, or the list of the Tidy up dialog, which has a paragraph for each and no error slot (buildDialogContent).
function confirmDialog(c, { title, body, action, scrolls = false }) {
  const titleId = c.id("desktop-dialog-title");
  const texts = [body].flat().map((text) => ({ text, id: c.id("desktop-dialog-body") }));
  const t = title.replace(/^<h2 /, `<h2 id="${titleId}" `);
  return `<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" aria-describedby="${texts.map(({ id }) => id).join(" ")}"${Array.isArray(body) ? ' data-dialog="confirm-tidy"' : ""}${scrolls ? ' data-scrolls="true"' : ""}>${t}${texts.map(({ text, id }) => `<p class="desktop-dialog__body" id="${id}">${esc(text)}</p>`).join("")}${Array.isArray(body) ? "" : errorSlot(c.id("desktop-dialog-error"))}${footer(cancelButton(), action)}</div>`;
}

// The Emoji row of createFavoriteForm: the field and the hint of macOS under it; invalid: the error is described before the hint (showDialogError).
function emojiRow(c, { value = "", errorId = "" } = {}) {
  const hintId = c.id("favorite-form-emoji-hint");
  const field = (id) => textInput({ value, labelId: id, invalid: Boolean(errorId), describedBy: [errorId, hintId].filter(Boolean).join(" ") });
  return formRow(c, P("Emoji"), (id) => `<div class="favorite-form__control-column">${field(id)}<p class="favorite-form__emoji-hint" id="${hintId}">${esc(P("Press Control + Command + Space to pick one."))}</p></div>`, { extra: "favorite-form__row--emoji" });
}

// The row `Picture` (createPictureControl), with its parts hidden as `draw` hides them. kind: "none" before a choice, "picture" a stored picture on the card,
// "missing" a stored mark without its picture on this computer, "refused" a chosen file that cannot be used, "reading" a file that is being read. `removeState`: the drawn state of Remove picture. `url`: a refused address in the field.
function pictureRow(c, { kind = "none", errorId = "", url = "", removeState = "" } = {}) {
  const [rulesId, missingId, staysId, fileErrorId] = ["picture-rules", "picture-missing", "picture-stays", "picture-error"].map((name) => c.id(name));
  const has = kind === "picture" || kind === "missing";
  const elsewhere = has ? ` ${P("Another file, or removing the picture, takes it off your other devices too.")}` : "";
  const stays = `${P("The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.")}${elsewhere}`;
  const missing = P("This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.");
  const thumb = kind === "picture" ? `<img alt="" src="${faviconUri}">` : kind === "missing" ? `<span class="favorite-letter" data-icon-source="letter" aria-hidden="true">E</span>` : "";
  const name = kind === "picture" ? "example.png" : kind === "missing" ? P("Not on this computer") : "";
  const hint = (className, id, text, hidden) => `<p class="favorite-form__emoji-hint ${className}" id="${id}"${A({ hidden })}>${esc(text)}</p>`;
  const control = (labelId) => {
    const input = textInput({ value: url, placeholder: P("https://example.com/icon"), labelId, invalid: Boolean(url), describedBy: url ? errorId : "" });
    const field = has ? input.replace("<input ", "<input hidden ") : input;
    const card = `<div class="picture-card"${A({ hidden: !has })}><span class="picture-card__thumb">${thumb}</span><span class="picture-card__name" title="${esc(name)}">${esc(name)}</span><button type="button" class="icon-button"${S(removeState)} aria-label="${esc(P("Remove picture"))}" aria-describedby="${kind === "missing" ? missingId : staysId}">${icon("x")}</button></div>`;
    const choose = `<button type="button" class="button picture-choose" aria-describedby="${kind === "refused" ? `${fileErrorId} ` : ""}${kind === "missing" ? missingId : `${rulesId} ${staysId}`}"${A({ hidden: kind === "picture", "aria-busy": kind === "reading" ? "true" : undefined })}>${icon("upload")}${esc(P(kind === "reading" ? "Reading the file\u2026" : "Choose file\u2026"))}</button>`;
    const error = kind === "refused" ? `<p class="picture-error" id="${fileErrorId}" role="alert">${esc(P("Chrome can't open this picture. Choose a PNG, JPEG, WebP, GIF or SVG file."))}</p>` : "";
    const rules = hint("picture-rules", rulesId, P("PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame."), has);
    const texts = rules + hint("picture-missing", missingId, missing, kind !== "missing") + hint("picture-stays", staysId, stays, kind === "missing");
    return `<div class="favorite-form__control-column">${field}${card}<input type="file" accept="image/*" hidden>${choose}${error}${texts}</div>`;
  };
  return formRow(c, P("Picture"), control, { extra: "favorite-form__row--custom-icon" });
}

// The row Color with Manual chosen: the stylesheet shows the row under it only then.
const colorRow = (c, hintId = c.id("favorite-form-color-hint")) =>
  formRow(c, P("Color"), (id) => `<div class="favorite-form__control-column favorite-form__color-controls">${segmented(c, "color", colorOptions(), "manual", { labelId: id, field: "backgroundColorSource" }).replace('role="radiogroup"', `role="radiogroup" aria-describedby="${hintId}"`)}<p class="favorite-form__hint" id="${hintId}">${esc(colorHint())}</p></div>`);

// The row Manual color (docs/manual-color.md). error: a value that does not read, its text in the place of the preview; picker: false where Chrome has no EyeDropper; states: the state class of a part.
function manualColorRow(c, { value = "#24292f", text = value, format = "hex", error = false, copied = false, circles = [], marked = "", states = {}, picker = true } = {}) {
  const errorId = c.id("color-error");
  const part = (className, name, icons, extra = {}) => `<button type="button" class="icon-button color-button ${className}"${A({ "aria-label": P(name), title: P(name), ...extra })}${S(states[className] ?? "")}>${icons}</button>`;
  const field = `<input class="favorite-color-input" type="color" value="${value}" aria-label="${esc(P("Manual color"))}"${S(states.swatch ?? "")}>`
    + `<input class="favorite-input color-value" type="text" value="${esc(text)}"${A({ "aria-label": P("Color value"), "aria-invalid": error ? "true" : null, "aria-describedby": error ? errorId : null })}>`
    + part("color-copy", "Copy color", icon("copy") + icon("check"), { "aria-disabled": error ? "true" : null, "data-copied": copied ? "" : null });
  const formats = segmented(c, "colorFormat", [["hex", P("HEX")], ["rgb", P("RGB")], ["hsl", P("HSL")]], format).replace('role="radiogroup"', `role="radiogroup" aria-label="${esc(P("Color format"))}"`);
  const { hue, saturation } = tileFillChannels(value);
  const preview = `<div class="color-preview" aria-hidden="true" style="--tile-hue:${hue};--tile-saturation:${saturation}"><span class="color-preview__theme" data-sample="light">${esc(P("Light"))}</span><span class="color-preview__theme" data-sample="dark">${esc(P("Dark"))}</span></div>`;
  const group = c.id("grid-color");
  const swatches = circles.map((hex) => `<label class="color-swatch"${A({ "data-mark": isLightColor(hex) ? "dark" : null })}${S(states[hex] === "focus" ? "" : states[hex] ?? "")} style="--swatch:${hex}"><input type="radio" name="${group}" value="${hex}" aria-label="${hex}"${A({ checked: hex === marked })}${S(states[hex] === "focus" ? "focus" : "")}>${icon("check", { size: 16 })}</label>`).join("");
  return formRow(c, P("Manual color"), `<div class="favorite-form__control-column color-control"><div class="color-line">${field}</div><div class="color-line">${formats}${picker ? part("color-pick", "Pick a color from the screen", icon("pipette")) : ""}</div>`
    + (error ? `<p class="color-error" id="${errorId}">${esc(P("Can't read this color. Use HEX, RGB or HSL."))}</p>` : preview)
    + (circles.length > 0 ? `<div class="color-swatches" role="radiogroup" aria-label="${esc(P("Colors in your grid"))}">${swatches}</div>` : "") + "</div>", { extra: "favorite-form__row--manual-color" });
}

// The Icon row with Custom chosen and the row Picture under it, alone in a card as wide as the dialog.
function pictureSample(c, kind, removeState = "") {
  const iconRow = formRow(c, P("Icon"), (id) => segmented(c, "iconMode", iconOptions(), "custom", { labelId: id, field: "iconMode" }));
  return `<div style="width:420px;max-width:100%">${inDialog(`<form class="favorite-form" novalidate>${iconRow}${pictureRow(c, { kind, removeState })}</form>`)}</div>`;
}

// iconMode "custom" or "emoji" shows that row (the form's :has rules); invalid: the field of the chosen row carries the dialog's error (showDialogError).
function addLinkDialog(c, { iconMode = "favicon", invalid = false, emoji = "" } = {}) {
  const titleId = c.id("desktop-dialog-title");
  const hintId = c.id("favorite-form-color-hint");
  const errorId = c.id("desktop-dialog-error");
  const emojiInvalid = invalid && iconMode === "emoji";
  const customInvalid = invalid && !emojiInvalid;
  const rows = [
    formRow(c, P("Link"), (id) => textInput({ value: P("https://example.com"), labelId: id })),
    formRow(c, P("Name"), (id) => textInput({ placeholder: P("Optional"), labelId: id })),
    formRow(c, P("Icon"), (id) => segmented(c, "iconMode", iconOptions(), iconMode, { labelId: id, field: "iconMode" })),
    emojiRow(c, { value: emoji, errorId: emojiInvalid ? errorId : "" }),
    pictureRow(c, { errorId, url: customInvalid ? "icon" : "" }),
    colorRow(c, hintId),
    manualColorRow(c),
    formRow(c, P("Size"), (id) => segmented(c, "size", sizeOptions(), "1x1", { labelId: id, field: "size" })),
    formRow(c, P("On tile"), (id) => chipGroup(c, [["showName", P("Name"), P("Name on tile"), true, ""], ["showLink", P("Link"), P("Link on tile"), true, ""]], { labelId: id })),
    formRow(c, P("Alignment"), (id) => segmented(c, "align", alignOptions(), "center", { labelId: id, field: "textAlign" }))
  ];
  const error = invalid ? errorSlot(errorId, emojiInvalid ? P("Enter an emoji") : P("Enter a valid image URL")) : errorSlot(errorId);
  return `<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" data-dialog="add-link"><h2 class="desktop-dialog__title" id="${titleId}">${esc(P("Add link"))}</h2><form class="favorite-form" data-favorite-form="add" novalidate>${rows.join("")}${error}${footer(cancelButton(), button(P("Add"), { variant: "button--primary", iconName: "check", type: "submit" }))}</form></div>`;
}

function editWeatherDialog(c) {
  const titleId = c.id("desktop-dialog-title");
  const valueId = c.id("city-field-value");
  const hintId = c.id("city-field-hint");
  const cityRow = formRow(c, P("City"), (labelId) => `<button type="button" class="city-field" data-weather-action="open-city-modal" aria-labelledby="${labelId} ${valueId} ${hintId}"><span data-weather-dialog-city id="${valueId}">Tbilisi, Georgia</span><span class="city-field__hint sr-only" id="${hintId}">${esc(P("Change"))}</span>${icon("chevronRight", { className: "city-field__chevron" })}</button>`);
  const rows = [
    cityRow,
    formRow(c, P("City label"), (id) => segmented(c, "cityLabel", labelOptions(), "shown", { labelId: id, field: "cityLabel" })),
    formRow(c, P("Size"), (id) => segmented(c, "size", sizeOptions(), "1x1", { labelId: id, field: "size" })),
    formRow(c, P("Alignment"), (id) => segmented(c, "align", alignOptions(), "center", { labelId: id, field: "textAlign" }))
  ];
  return `<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" data-dialog="edit-weather"><h2 class="desktop-dialog__title" id="${titleId}">${esc(metricName("temperature"))}</h2><form class="favorite-form" data-weather-size-form novalidate>${rows.join("")}${errorSlot(c.id("desktop-dialog-error"))}${footer(cancelButton(), button(P("Save"), { variant: "button--primary", iconName: "check", disabled: true, type: "submit" }))}</form></div>`;
}

// The city form (createCityForm): the field, the clear button, the suggestion list, the error slot and the actions.
function cityForm(c, { mode, value = "", suggestions = [], error = "", rowState = {}, docked = false, inputState = "", buttonState = "", primaryState = "" }) {
  const inputId = c.id("weather-city-input");
  const listId = c.id("weather-city-suggestions");
  const errorId = c.id("weather-city-error");
  const open = suggestions.length > 0;
  const rows = suggestions.map((text, i) => `<button type="button" class="weather-form__suggestion" role="option" tabindex="-1" data-weather-action="select-city"${S(rowState[i] ?? "")}>${esc(text)}</button>`).join("");
  // The form is shared by the wizard's step 1 and the Change city window: Continue is the yellow button of the wizard, Save stays black (docs/visual-language-moments.md decision 4).
  const submit = (label, iconName, variant) => button(label, { variant, iconName, disabled: value === "", type: "submit", state: primaryState });
  const actions =
    mode === "onboarding"
      ? `<div class="city-modal__actions">${button(P("Skip"), { iconName: "x", state: buttonState })}${submit(P("Continue"), "arrowRight", "button--accent")}</div>`
      : `<div class="city-modal__actions">${button(P("Cancel"), { iconName: "x", state: buttonState })}${submit(P("Save"), "check", "button--primary")}</div>`;
  const input = `<input class="favorite-input" name="city" type="text" id="${inputId}" placeholder="${esc(P("Search for a city"))}" aria-label="${esc(P("City"))}" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-controls="${listId}" aria-expanded="${open}"${value ? ` value="${esc(value)}"` : ""}${error ? ` aria-describedby="${errorId}" aria-invalid="true"` : ""}${S(inputState)}>`;
  const clear = `<button type="button" class="icon-button weather-form__clear" aria-label="${esc(P("Clear city"))}"${value ? "" : " hidden"}>${icon("x")}</button>`;
  const list = `<div class="weather-form__suggestions${docked ? " weather-form__suggestions--docked" : ""}" id="${listId}" role="listbox" aria-label="${esc(P("City suggestions"))}" tabindex="-1">${rows}</div>`;
  return `<form class="weather-form" data-weather-form="city" novalidate><div class="weather-form__field">${input}${clear}${list}</div><div class="city-modal__feedback"><p class="status status--error status--full" id="${errorId}" role="alert" data-city-modal-error${error ? "" : " hidden"}>${esc(error)}</p></div>${actions}</form>`;
}

function cityDescription(variant, { state = "" } = {}) {
  const onboarding = variant === "onboarding";
  const cls = onboarding ? "onboarding-wizard__step-description" : "city-modal__description";
  const link = `<button type="button" class="city-location-link" data-weather-action="use-location"${S(state)}>${esc(P("use your location"))}</button>`;
  return `<p class="${cls}"><span data-city-location-words>${esc(onboarding ? P("Enter a city, ") : P("Search for a city or "))}</span><span class="city-location-group">${link}<span data-city-location-words>${onboarding ? "," : "."}</span></span><span data-city-location-words>${onboarding ? esc(P(" or skip for now.")) : ""}</span><span class="sr-only" data-city-location-status role="status"></span></p>`;
}

// The city modal (createCityModal): stacked adds the class of the window that opens over the Edit weather dialog; docked is the low window (the list in the flow, the card scrolls).
function cityModal(c, { docked = false, stacked = false, titleState = "", list = true } = {}) {
  const titleId = c.id("city-modal-title");
  const suggestions = list ? ["Tbilisi, Georgia", "Tbilisi, Tbilisi, Georgia", "Tbilisskaya, Krasnodar Krai, Russia"] : [];
  const card = `city-modal__dialog${docked ? " city-modal__dialog--scroll" : ""}`;
  return `<div class="city-modal${stacked ? " city-modal--stacked" : ""}" data-mode="change"><div class="city-modal__backdrop"></div><div class="${card}" role="dialog" aria-modal="true" aria-labelledby="${titleId}"><h2 class="city-modal__title" id="${titleId}" tabindex="-1"${S(titleState)}>${esc(P("Change city"))}</h2>${cityDescription("change")}${cityForm(c, { mode: "change", value: "Tbi", suggestions, docked, inputState: "focus" })}</div></div>`;
}

const starterRows = () => ONBOARDING_STARTER_LINKS.slice(0, 3).map((row, i) => ({ row, checked: i < 2 }));

function starterRow({ row, checked, state = "", disabled = false }) {
  const letter = getFavoriteLetter({ label: row.label, domain: row.domain });
  return `<li><label class="onboarding-wizard__starter"><input type="checkbox"${A({ checked, disabled })} aria-label="${esc(P("Add ${label} to your grid", { label: row.label }))}"${S(state)}><span class="onboarding-wizard__starter-surface"><span class="onboarding-wizard__starter-icon onboarding-wizard__starter-icon--letter" aria-hidden="true">${esc(letter)}</span><span class="onboarding-wizard__starter-label">${esc(row.label)}</span><span class="onboarding-wizard__starter-check" aria-hidden="true"></span></span></label></li>`;
}

const wizardProgress = (step) =>
  `<div class="onboarding-wizard__progress" role="img" aria-label="${esc(P("Step ${n} of 2", { n: step }))}"><span class="onboarding-wizard__pill onboarding-wizard__pill--active"></span><span class="onboarding-wizard__pill${step === 2 ? " onboarding-wizard__pill--active" : ""}"></span></div>`;

function wizard(c, step, { titleState = "", value = "" } = {}) {
  const t1 = c.id("onboarding-step1-title");
  const t2 = c.id("onboarding-step2-title");
  let body;
  if (step === 1) {
    body = `<div class="onboarding-wizard__step" data-onboarding-step="1">${plainTitle("onboarding-wizard__step-title", P("Where should we show weather?"), { id: t1, tabindex: true, state: titleState })}${cityDescription("onboarding")}<p class="onboarding-wizard__sync-note">${esc(P("Already use Quiet Tab? Your grid will appear when Chrome syncs it."))}</p>${cityForm(c, { mode: "onboarding", value })}</div>`;
  } else {
    const rows = starterRows().map((s) => starterRow(s)).join("");
    body = `<div class="onboarding-wizard__step" data-onboarding-step="2">${plainTitle("onboarding-wizard__step-title", P("Add starter links"), { id: t2, state: titleState })}<p class="onboarding-wizard__step-description">${esc(P("Keep the ones you want on your grid."))}</p><ul class="onboarding-wizard__starters">${rows}</ul><p class="status status--error status--full" role="alert" data-onboarding-finish-error hidden></p><div class="city-modal__actions">${button(P("Back"), { iconName: "arrowLeft" })}${button(P("Finish"), { variant: "button--accent", iconName: "check" })}</div></div>`;
  }
  return `<div class="onboarding-wizard city-modal" id="${c.id("onboarding-wizard")}"><div class="city-modal__backdrop"></div><div class="city-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="${step === 1 ? t1 : t2}">${wizardProgress(step)}${body}</div></div>`;
}

// ===========================================================================================================================
// 3. The components

function buttons(c) {
  const variants = [
    ["Secondary", "", P("Cancel"), "x"],
    ["Primary", "button--primary", P("Save"), "check"],
    ["Danger", "button--danger", P("Delete"), "trash2"],
    ["Accent", "button--accent", P("Continue"), "arrowRight"]
  ];
  const states = [["rest", ""], ["hover", "hover"], ["pressed", "pressed"], ["focus", "focus"]];
  const rows = variants.map(([title, variant, label, iconName]) =>
    row(c, `${title} (on the page)`, () => [
      ...states.map(([name, state]) => fig(c, name, button(label, { variant, iconName, state }))),
      fig(c, "disabled", button(label, { variant, iconName, disabled: true }))
    ])
  );
  rows.push(
    row(c, "Focus in a dialog (soft fill and 2px ring)", () =>
      variants.filter(([title]) => title !== "Accent").map(([title, variant, label, iconName]) => fig(c, `${title.toLowerCase()} focus`, inDialog(button(label, { variant, iconName, state: "focus" }))))
    , { note: "In a dialog the focus is the soft fill with a 2px ring; hover, pressed and disabled are the same as on the page. The accent button stands only in the first-run wizard, a city window: its focus is in the row below." })
  );
  rows.push(
    row(c, "Focus in the city window (the primary keeps its fill)", () => [
      fig(c, "secondary focus", inCityCard(button(P("Cancel"), { iconName: "x", state: "focus" }))),
      fig(c, "primary focus", inCityCard(button(P("Save"), { variant: "button--primary", iconName: "check", state: "focus" }))),
      fig(c, "accent focus", inCityCard(button(P("Continue"), { variant: "button--accent", iconName: "arrowRight", state: "focus" })))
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
      fig(c, "focus in a dialog", inDialog(textInput({ value: P("https://example.com"), aria: P("Link"), state: "focus" }))),
      fig(c, "focus in the city window", inCityCard(textInput({ value: "Tbilisi", aria: P("City"), state: "focus" })))
    ]),
    row(c, "Error under a field and the hint line", () => [
      fig(c, "dialog error", inDialog(`<div class="desktop-dialog__error">${esc(P("Enter a valid URL"))}</div>`)),
      fig(c, "status error", `<p class="status status--error status--full" role="alert">${esc(P("Enter a city name"))}</p>`),
      fig(c, "hint", `<p class="favorite-form__hint" style="display:block">${esc(colorHint())}</p>`)
    ]),
    row(c, "Form row", () => [
      fig(c, "label and control", inDialog(`<div class="favorite-form" style="width:100%"><div class="favorite-form__row"><span class="favorite-form__row-label">${esc(P("Link"))}</span>${textInput({ value: P("https://example.com"), aria: P("Link") })}</div></div>`))
    ])
  ].join("");
}

function iconButtons(c) {
  // The clear button stands inside its field (position: absolute against .weather-form__field).
  const clear = (state) => inCityCard(`<div class="weather-form__field">${textInput({ value: "Tbilisi", aria: P("City") })}<button type="button" class="icon-button weather-form__clear"${A({ "aria-label": P("Clear city") })}${S(state)}>${icon("x")}</button></div>`);
  return row(c, "Clear button of the city field", () => [fig(c, "rest", clear("")), fig(c, "hover", clear("hover")), fig(c, "focus", clear("focus"))]);
}

function colorInput(c) {
  const input = (state) => `<input class="favorite-color-input" type="color" value="#24292f" aria-label="${esc(P("Manual color"))}"${S(state)}>`;
  const circles = ["#ffffff", "#fbbc04", "#34a853", "#ea4335", "#3366cc", "#24292f"];
  const whole = (options) => `<div style="width:420px;max-width:100%">${inDialog(`<form class="favorite-form" novalidate>${colorRow(c)}${manualColorRow(c, { circles, ...options })}</form>`)}</div>`;
  return [
    row(c, "Colour field of the Manual color row", () => [fig(c, "rest", input("")), fig(c, "focus (dialog)", inDialog(input("focus")))]),
    row(c, "The Manual color row", () => [
      fig(c, "HEX, a colour of the grid is chosen", whole({ value: "#3366cc", marked: "#3366cc" })),
      fig(c, "HSL, no other link has a manual colour", whole({ value: "#3366cc", text: "hsl(220, 60%, 50%)", format: "hsl", circles: [] })),
      fig(c, "a value that does not read: Copy is unavailable", whole({ text: "blue-ish", error: true })),
      fig(c, "hover: Copy and a circle", whole({ states: { "color-copy": "hover", "#34a853": "hover" } })),
      fig(c, "just copied; focus on the picker", whole({ copied: true, states: { "color-pick": "focus" } })),
      fig(c, "focus on a circle", whole({ value: "#fbbc04", marked: "#fbbc04", states: { "#fbbc04": "focus" } })),
      fig(c, "no EyeDropper in this Chrome: the format has the whole line", whole({ picker: false }))
    ])
  ].join("");
}

function segments(c) {
  const demos = [
    ["Two options (City label)", "cityLabel", labelOptions(), "shown", "hidden"],
    ["Three options (Color)", "color", colorOptions(), "none", "auto"],
    ["Four options (Icon)", "icon", iconOptions(), "favicon", "letter"],
    ["Four options with the footprint glyph (Size)", "size", sizeOptions(), "1x1", "2x1"]
  ];
  const out = demos.map(([title, group, options, selected, other]) =>
    row(c, title, () => [
      fig(c, "selected, rest", `<div style="width:300px">${segmented(c, group, options, selected)}</div>`),
      fig(c, "hover on an unselected option", `<div style="width:300px">${segmented(c, group, options, selected, { hover: other })}</div>`),
      fig(c, "focus in a dialog (ring of the group)", inDialog(`<div style="width:266px">${segmented(c, group, options, selected, { focus: true })}</div>`))
    ])
  );
  out.push(
    row(c, "The Color row with its hint (Auto or Manual chosen)", () => [
      fig(c, "hint shown", inDialog(`<form class="favorite-form" style="width:100%"><div class="favorite-form__row"><span class="favorite-form__row-label" id="${c.id("row-label")}">${esc(P("Color"))}</span><div class="favorite-form__control-column favorite-form__color-controls">${segmented(c, "colorrow", colorOptions(), "auto", { field: "backgroundColorSource" })}<p class="favorite-form__hint">${esc(colorHint())}</p></div></div></form>`))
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

function titles(c) {
  return row(c, "Titles", () => [
    fig(c, "Delete: lead and tail", inDialog(twoToneTitle("desktop-dialog__title", P("Delete link? ${label}", { label: "Example" }), 2))),
    fig(c, "another confirm: one tone", inDialog(plainTitle("desktop-dialog__title", P("Reset grid?")))),
    fig(c, "tail of two lines, then an ellipsis", inDialog(twoToneTitle("desktop-dialog__title", P("Delete link? ${label}", { label: "A very long name of a link that does not fit one line and goes on and on" }), 2))),
    fig(c, "wizard step", inCityCard(plainTitle("onboarding-wizard__step-title", P("Where should we show weather?")))),
    fig(c, "city window title: focus", inCityCard(`<h2 class="city-modal__title" tabindex="-1" data-sample-state="focus">${esc(P("Change city"))}</h2>`)),
    fig(c, "wizard step title: focus", inCityCard(plainTitle("onboarding-wizard__step-title", P("Where should we show weather?"), { tabindex: true, state: "focus" })))
  ]);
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
  const items = () => [["add-link", P("Add link")], ["add-weather", P("Add weather tile\u2026")]];
  const menu = (itemState) =>
    `<div class="add-menu" id="${c.id("add-menu")}" role="menu" aria-label="${esc(P("Add"))}">${items().map(([action, text], i) => `<button type="button" class="add-menu__item" role="menuitem" tabindex="-1" data-menu-action="${action}"${S(itemState[i] ?? "")}>${esc(text)}</button>`).join("")}</div>`;
  const stage = (itemState) => `<div class="sample-stage sample-stage--menu"><div class="sample-anchor menu">${gridBox(chromeTile("add"), { w: 1, h: 1, edit: true })}${menu(itemState)}</div></div>`;
  return row(c, "Add menu (popover under the Add tile)", () => [
    fig(c, "rest", stage({})),
    fig(c, "item hover", stage({ 0: "hover" })),
    fig(c, "item focus", stage({ 0: "focus" }))
  ]);
}

function cityFields(c) {
  const field = (value, empty, opts = {}) => {
    const v = c.id("city-field-value");
    const h = c.id("city-field-hint");
    const l = c.id("row-label");
    return `<span class="favorite-form__row-label sr-only" id="${l}">${esc(P("City"))}</span><button type="button" class="city-field" data-weather-action="open-city-modal"${A({ disabled: opts.disabled })}${S(opts.state)} aria-labelledby="${l} ${v} ${h}"><span data-weather-dialog-city id="${v}"${empty ? " data-empty" : ""}>${esc(value)}</span>${empty ? `<span class="city-field__hint sr-only" id="${h}" hidden></span>` : `<span class="city-field__hint sr-only" id="${h}">${esc(P("Change"))}</span>`}${icon("chevronRight", { className: "city-field__chevron" })}</button>`;
  };
  return row(c, "City field (the City row of Edit weather)", () => [
    fig(c, "rest", inDialog(field("Tbilisi, Georgia", false))),
    fig(c, "no city", inDialog(field(P("Set a city"), true))),
    fig(c, "focus", inDialog(field("Tbilisi, Georgia", false, { state: "focus" }))),
    fig(c, "disabled", inDialog(field("Tbilisi, Georgia", false, { disabled: true })))
  ]);
}

function suggestions(c) {
  const names = ["Tbilisi, Georgia", "Tbilisi, Tbilisi, Georgia", "Tbilisskaya, Russia"];
  const list = (rowState) =>
    `<div class="sample-list"><div class="weather-form__suggestions" role="listbox" aria-label="${esc(P("City suggestions"))}" tabindex="-1">${names.map((t, i) => `<button type="button" class="weather-form__suggestion" role="option" tabindex="-1"${S(rowState[i] ?? "")}>${esc(t)}</button>`).join("")}</div></div>`;
  return row(c, "Suggestion rows of the city search", () => [
    fig(c, "rest", inCityBare(list({}))),
    fig(c, "hover", inCityBare(list({ 1: "hover" }))),
    fig(c, "pressed", inCityBare(list({ 1: "pressed" }))),
    fig(c, "focus", inCityBare(list({ 1: "focus" })))
  ]);
}

function locationLink(c) {
  const link = (opts = {}) => `<p class="city-modal__description"><span data-city-location-words>${esc(P("Search for a city or "))}</span><span class="city-location-group"><button type="button" class="city-location-link" data-weather-action="use-location"${opts.aria ? ' aria-disabled="true"' : ""}${S(opts.state)}>${esc(P("use your location"))}</button><span data-city-location-words>.</span></span></p>`;
  return row(c, "Description with the location link", () => [
    fig(c, "rest", inCityCard(link())),
    fig(c, "focus", inCityCard(link({ state: "focus" }))),
    fig(c, "waiting for the answer", inCityCard(link({ aria: true })))
  ]);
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

// The action panel of edit mode (#grid-actions in newtab.html, tidyButton in newtab.js): a named group of ordinary buttons.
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

// The dialog of `Size for all…` (buildDialogContent, syncSizeStage, syncSizeForAllDialog): the picture at the marked size, four captions in one place.
function sizeForAllDialog(c, marked) {
  const link = (domain, label, x, w, h) => ({ id: domain, type: "favorite", label, domain, showName: true, showLink: true, grid: { x, y: 0, w, h } });
  const items = [link("example.com", "Example", -5, 2, 1), link("example.org", "Archive", -3, 2, 1), link("example.net", "Notes", -1, 1, 1), { id: "weather:temperature", type: "weather-metric", enabled: true, grid: { x: 0, y: 0, w: 2, h: 1 } }];
  const [w, h] = [Number(marked[0]), Number(marked[2])];
  const perRow = 4 / w;
  const pictureTiles = sampleTiles(items, 14, true).map((item, i) => {
    const tile = item.type === "favorite" ? linkTile({ ...item, w, h }) : weatherTile(c, { metric: "temperature", w, h });
    return tile.replace("--x:0;--y:0;", `--x:${(i % perRow) * w};--y:${Math.floor(i / perRow) * h};`).replace(/ data-(?:widget-id|favorite-id|favorite-action|tooltip-trigger)(?:="[^"]*")?/g, "");
  });
  const texts = sizeOptions().map(([value]) => {
    const { name, text } = sizeForAllText(items, { w: Number(value[0]), h: Number(value[2]) }, { columns: 14, rows: 9, city: true });
    return `<p class="desktop-dialog__body size-for-all__text" data-size="${value}"${value === marked ? ` id="${c.id("size-for-all-text")}"` : " data-off"}>${name ? `<b>${esc(name)}</b> ` : ""}${esc(text)}</p>`;
  });
  const titleId = c.id("desktop-dialog-title");
  const describedBy = texts.join("").match(/id="([^"]+)"/)[1];
  const stage = `<div class="size-stage" inert aria-hidden="true" style="--stage-columns:${Math.min(pictureTiles.length, perRow) * w};--stage-rows:${Math.ceil(pictureTiles.length / perRow) * h}">${pictureTiles.join("")}</div>`;
  const sizes = segmented(c, "size", sizeOptions(), marked).replace('role="radiogroup"', `role="radiogroup" aria-label="${esc(P("Size"))}"`);
  return cellBox(72, dialogStage(`<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" aria-describedby="${describedBy}" data-dialog="confirm-size-for-all">${plainTitle("desktop-dialog__title", P("Size for all tiles"), { id: titleId })}${stage}${sizes}<div class="size-for-all__texts">${texts.join("")}</div>${footer(cancelButton(), button(P("Change sizes"), { variant: "button--primary", iconName: "scaling" }))}</div>`));
}

function dialogs(c) {
  const del = confirmDialog(c, { title: twoToneTitle("desktop-dialog__title", P("Delete link? ${label}", { label: "Example" }), 2), body: P("This deletes the link from your grid."), action: button(P("Delete"), { variant: "button--danger", iconName: "trash2" }) });
  const hide = confirmDialog(c, { title: plainTitle("desktop-dialog__title", P("Hide temperature?")), body: P("This hides the tile from your grid. You can add it again from Add."), action: button(P("Hide"), { variant: "button--primary", iconName: "eyeOff" }) });
  const reset = confirmDialog(c, { title: plainTitle("desktop-dialog__title", P("Reset grid?")), body: P("Your links and their pictures will be removed."), action: button(P("Reset grid"), { variant: "button--danger", iconName: "refresh" }) });
  const tidy = confirmDialog(c, {
    title: plainTitle("desktop-dialog__title", P("Tidy up the grid?")),
    body: [
      P("All tiles move into one compact, centered block. They keep their order; a small tile may move up to fill a gap."),
      P("The grid changes on all your devices. You will have about 10 seconds to undo it.")
    ],
    action: button(P("Tidy up"), { variant: "button--primary", iconName: "layoutDashboard" })
  });
  const scrolling = confirmDialog(c, { title: plainTitle("desktop-dialog__title", P("Hide temperature?")), body: P("This hides the tile from your grid. You can add it again from Add."), action: button(P("Hide"), { variant: "button--primary", iconName: "eyeOff" }), scrolls: true });
  const stacked = `<div class="sample-stage sample-stage--dialog sample-stage--stacked"><div class="desktop-backdrop"></div>${editWeatherDialog(c)}${cityModal(c, { stacked: true })}</div>`;
  return [
    row(c, "Dialog card: Add link (a form: rows, chips, footer)", () => [fig(c, "card, backdrop, shadow", dialogStage(addLinkDialog(c)))], { note: "The card is centred over its backdrop inside the frame; in the product both are fixed to the window." }),
    row(c, "The Picture row (Icon: Custom)", () => [
      fig(c, "before a choice", pictureSample(c, "none")),
      fig(c, "a stored picture", pictureSample(c, "picture")),
      fig(c, "the picture is not on this computer", pictureSample(c, "missing")),
      fig(c, "a file is refused", pictureSample(c, "refused")),
      fig(c, "a file is being read (after 300 ms)", pictureSample(c, "reading")),
      fig(c, "hover on Remove picture", pictureSample(c, "picture", "hover")),
      fig(c, "focus on Remove picture", pictureSample(c, "picture", "focus"))
    ]),
    row(c, "Dialog card: Add link with the Picture row", () => [
      fig(c, "Custom chosen: the row is in the form", dialogStage(addLinkDialog(c, { iconMode: "custom" }))),
      fig(c, "Custom chosen, the image link is refused", dialogStage(addLinkDialog(c, { iconMode: "custom", invalid: true })))
    ]),
    row(c, "Dialog card: Add link with the Emoji row", () => [
      fig(c, "Emoji chosen, the field is empty", dialogStage(addLinkDialog(c, { iconMode: "emoji" }))),
      fig(c, "Emoji chosen, filled", dialogStage(addLinkDialog(c, { iconMode: "emoji", emoji: "\u{1F680}" }))),
      fig(c, "Emoji chosen, the value is refused", dialogStage(addLinkDialog(c, { iconMode: "emoji", emoji: "A", invalid: true })))
    ]),
    row(c, "Dialog card: Edit weather (a city field row)", () => [fig(c, "card", dialogStage(editWeatherDialog(c)))]),
    row(c, "Confirm dialogs (title, body, footer)", () => [
      fig(c, "Delete (danger)", dialogStage(del)),
      fig(c, "Hide (primary)", dialogStage(hide)),
      fig(c, "Reset grid (danger)", dialogStage(reset)),
      fig(c, "Tidy up (primary, two texts)", dialogStage(tidy))
    ]),
    row(c, "Dialog card: Size for all (a picture of tiles, one place for four captions)", () => [fig(c, "2\u00d71 marked", sizeForAllDialog(c, "2x1")), fig(c, "2\u00d72 marked", sizeForAllDialog(c, "2x2"))]),
    row(c, "Footer divider (a card that scrolls)", () => [fig(c, "data-scrolls: footer with its line", dialogStage(scrolling))]),
    row(c, "Change city window (city modal)", () => [
      fig(c, "suggestions open over the card", `<div class="sample-stage sample-stage--modal sample-stage--list">${cityModal(c)}</div>`),
      fig(c, "low window: the list docked, the card scrolls", `<div class="sample-stage sample-stage--modal sample-stage--scroll">${cityModal(c, { docked: true })}</div>`),
      fig(c, "stacked over the Edit weather dialog", stacked)
    ]),
    row(c, "Focus in the city window", () => [
      fig(c, "title", `<div class="sample-stage sample-stage--modal">${cityModal(c, { titleState: "focus", list: false })}</div>`),
      fig(c, "field, Cancel and Save", `<div class="sample-stage sample-stage--modal">${cityFocusCard(c)}</div>`)
    ]),
    row(c, "First-run wizard", () => [
      fig(c, "step 1: city", `<div class="sample-stage sample-stage--modal">${wizard(c, 1)}</div>`),
      fig(c, "step 1: city chosen (Continue on)", `<div class="sample-stage sample-stage--modal">${wizard(c, 1, { value: "Tbilisi, Georgia" })}</div>`),
      fig(c, "step 1: title in focus", `<div class="sample-stage sample-stage--modal">${wizard(c, 1, { titleState: "focus" })}</div>`),
      fig(c, "step 2: starter links", `<div class="sample-stage sample-stage--modal">${wizard(c, 2)}</div>`)
    ])
  ].join("");
}

// The city card with the focus on the field (then the same card with the focus on Cancel and Save would be three more cards: the rows above show those two buttons alone).
function cityFocusCard(c) {
  const titleId = c.id("city-modal-title");
  return `<div class="city-modal" data-mode="change"><div class="city-modal__backdrop"></div><div class="city-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}"><h2 class="city-modal__title" id="${titleId}" tabindex="-1">${esc(P("Change city"))}</h2>${cityDescription("change")}${cityForm(c, { mode: "change", value: "Tbilisi", inputState: "focus" })}</div></div>`;
}

function starters(c) {
  const list = (items, attrs = "") => `<ul class="onboarding-wizard__starters sample-starters"${attrs}>${items.map((i) => starterRow(i)).join("")}</ul>`;
  const [first, , third] = starterRows();
  return [
    row(c, "Starter rows of the first-run wizard", () => [
      fig(c, "checked", list([{ ...first, checked: true }])),
      fig(c, "unchecked", list([{ ...third, checked: false }])),
      fig(c, "hover (unchecked)", list([{ ...third, checked: false, state: "hover" }])),
      fig(c, "hover (checked)", list([{ ...first, checked: true, state: "hover" }])),
      fig(c, "focus", list([{ ...first, checked: true, state: "focus" }])),
      fig(c, "disabled (busy)", list([{ ...first, checked: true, disabled: true }]))
    ]),
    row(c, "Locked starter list (the links are already written)", () => [
      fig(c, "locked, rest", list([{ ...first, checked: true, disabled: true }, { ...third, checked: false, disabled: true }], ' data-starters-locked="true" tabindex="0"')),
      fig(c, "locked, focus on the list", list([{ ...first, checked: true, disabled: true }, { ...third, checked: false, disabled: true }], ' data-starters-locked="true" tabindex="0" data-sample-state="focus"'))
    ]),
    row(c, "Progress pills of the first-run wizard", () => [
      fig(c, "step 1", `<div class="onboarding-wizard__progress sample-pills"><span class="onboarding-wizard__pill onboarding-wizard__pill--active"></span><span class="onboarding-wizard__pill"></span></div>`),
      fig(c, "step 2", `<div class="onboarding-wizard__progress sample-pills"><span class="onboarding-wizard__pill onboarding-wizard__pill--active"></span><span class="onboarding-wizard__pill onboarding-wizard__pill--active"></span></div>`)
    ])
  ].join("");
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
      ["400", "regular"], ["500", "--font-weight-title-tail"], ["600", "--font-weight-control"], ["700", "--font-weight-title"]
    ].map(([w, name]) => fig(c, `${w}, ${name}`, `<span class="sample-type sample-type--md" style="font-weight:${w}">Quiet Tab 0123456789</span>`))),
    row(c, "Digits", () => [
      fig(c, "tabular (--font-numeric): the interface", `<span class="sample-type sample-type--md sample-digits--tabular">1111 0000 1234567890</span>`),
      fig(c, "ordinary (--font-numeric-weather): weather values", `<span class="sample-type sample-type--md sample-digits--weather">1111 0000 1234567890</span>`)
    ])
  ].join("");
}

function radiiAndShadows(c) {
  const radii = ["--radius-control", "--radius-popover", "--radius-modal", "--radius-tile", "--radius-drop-highlight", "--radius-status-chip", "--radius-pill", "--radius-wizard-row"];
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
const BOOLEAN = ["checked", "disabled", "inert", "hidden"];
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
    this.style = { setProperty: (name, value) => this.styles.set(name, String(value)) };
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
  get childElementCount() { return this.children.filter((child) => typeof child !== "string").length; }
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
    get() { return this.attrs.has(property); },
    set(value) { this.toggleAttribute(property, value); }
  });
}

// Runs `make` with the stand-in in the place of the browser's globals. Timers wait in a queue: `flush` runs them (the text of a working button).
function withFakeDom(make) {
  const timers = [];
  const fake = {
    document: { createElement: (tag) => new FakeElement(tag), activeElement: null },
    window: { innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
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
    if (["id", "for", "aria-labelledby", "aria-describedby"].includes(key)) return text.split(" ").map((id) => ids.get(id) ?? id).join(" ");
    return key === "name" && node.type === "radio" ? nameOf(text) : text;
  };
  const write = (node) => {
    if (typeof node === "string") return esc(node);
    const attrs = [...node.attrs].sort(([a], [b]) => (b === "class") - (a === "class"));
    if (node.styles.size) attrs.push(["style", [...node.styles].map(([k, v]) => `${k}:${v}`).join(";")]);
    const written = attrs.map(([key, text]) => (text === "" && !["value", "data-working"].includes(key) ? ` ${key}` : ` ${key}="${esc(value(node, key, text))}"`)).join("");
    if (node.tagName === "input") return `<input${written}>`;
    return `<${node.tagName}${written}>${node.raw.replace(/ xmlns="[^"]*"/g, "")}${node.children.map(write).join("")}</${node.tagName}>`;
  };
  return write(root);
}

// One card with the steps opened one in another, the last of them shown. `after` gets the shown screen once it is on.
function windowCard(c, steps, after = () => {}, { dialog } = {}) {
  return withFakeDom((flush) => {
    const root = new FakeElement("div");
    if (dialog) root.dataset.dialog = dialog; // the sheet keys the parts of a window on its kind
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-labelledby", c.id("window-title"));
    const shell = createWindowShell(root, { onClose() {} });
    let shown = null;
    for (const step of steps) {
      shell.open({ ...step, build: (screen) => ((shown = screen), step.build(screen), { focus: () => null }) });
    }
    after(shown, root, flush);
    return writeCard(c, root);
  });
}

// The words of the steps of src/newtab.js (settingsStep and the ones after it).
const SAMPLE_VERSION = "0.2.0";
const settingsSample = () => ({
  name: "settings",
  title: P("Settings"),
  build({ body }) {
    body.append(createSectionTiles([
      { name: P("Appearance"), value: P("System"), icon: "contrast" },
      { name: P("Backup and import"), value: P("Export, import"), icon: "download" },
      { name: P("About"), value: P("Version ${version}", { version: SAMPLE_VERSION }), icon: "info", wide: true }
    ]));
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
  build({ body }) {
    const about = createWindowText(text);
    const button = createWindowButton(label, { icon: glyph });
    const list = createNode("ol", "numbered-lines");
    list.append(...lines.map((line) => createNode("li", null, line)));
    describeBy(button, about, ...list.children);
    body.append(about, ...(lines.length ? [list] : []), createWindowActions(button));
  }
});
const exportSample = () => fileSample("export", P("Export grid"), P("The file holds your links, their pictures and your city as plain text \u2014 keep it private."), P("Export grid"), "download");
const importSample = () => fileSample("import", P("Import grid"), P("Choose a file made by Export grid. If your grid has links you added or edited, you'll see what the file holds first."), P("Choose file\u2026"), "upload");
const bookmarksSample = () => fileSample("bookmarks", P("Import bookmarks"), P("Bookmarks come as an HTML file that a browser exports."), P("Choose file\u2026"), "upload",
  [P("Open Bookmark manager in Chrome"), P("Click the three dots"), P("Choose Export bookmarks")]);
// createFolderRow and foldersStep of src/newtab.js. A row: [name, the folder it is in, level, number, "" | "checked" | "mixed", state].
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
  build({ body, lines }) {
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
    const actions = createWindowActions(createWindowButton(P("Export current grid first"), { icon: "download", kind: "soft" }), add);
    actions.dataset.stack = "";
    body.append(file, list, about, lines, actions);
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
function stageSample() {
  const tile = createNode("div");
  tile.innerHTML = gridBox(linkTile({ label: "Example", domain: "example.com", w: 2, h: 1 }), { w: 2, h: 1 });
  const stage = createTileStage();
  stage.show(tile, { w: 2, h: 1 });
  return stage;
}
function statedButtons() {
  return ["", "hover", "focus", "disabled"].map((state) => createWindowActions(...[["primary", P("Add")], ["soft", P("Export grid")], ["danger", P("Replace")]].map(([kind, text]) => {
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
  build({ body, foot }) {
    const field = (text, placeholder) => {
      const input = createNode("input");
      Object.assign(input, { id: c.id("link-field"), type: "text" });
      input.setAttribute("placeholder", placeholder);
      return createWindowField({ label: text, input });
    };
    body.append(linkStage(), field(P("Link"), "https://example.com"), field(P("Name"), P("Optional")), linkRows());
    foot.append(createWindowButton(P("Add")));
  }
});
const PICTURE_RULES = "PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame.";
const PICTURE_STAYS = "The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.";
const PICTURE_MISSING = "This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.";
// The step Icon with `Picture`: nothing chosen (with a file that did not fit), a chosen file, a file that is not on this computer; and `Emoji`.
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
    const choice = createPictureChoice({ look: "icon", legend: P("Icon"), name: "link-icon", options: icons, value: state === "emoji" ? "emoji" : "custom" });
    body.append(linkStage(), choice);
    if (state === "emoji") {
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
    const name = "link-color"; // the fake page tells the groups of two cards apart
    body.append(linkStage(), createRowChoice({
      legend: P("Color"),
      name,
      value: "none",
      options: [{ value: "none", text: P("None") }, { value: "auto", text: P("Auto"), note: P("From the site's icon") }, { value: "manual", text: P("Custom color"), open: () => {} }]
    }));
    const squares = createNode("div", "link-squares");
    for (const hex of ["#3366cc", "#2e7d32", "#aa3355"]) {
      const square = createNode("label", "link-square");
      const { hue, saturation } = tileFillChannels(hex);
      const checked = hex === "#2e7d32" ? " checked" : "";
      square.innerHTML = `<input type="radio" name="${name}" value="${hex}" aria-label="${hex}"${checked}><span class="link-dot link-square__fill" style="--tile-hue: ${hue}; --tile-saturation: ${saturation}"></span>${icon("check", { size: 16 })}`;
      squares.append(square);
    }
    body.append(createNode("div", "link-label", P("In your grid")), squares);
  }
});
const linkCustomSample = (c, error) => ({
  name: "custom-color",
  title: P("Custom color"),
  build({ body }) {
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
    const row = createNode("div", "link-color-row");
    row.append(swatch, value, button("color-copy", "Copy color", "copy"), button("color-pick", "Pick a color from the screen", "pipette"));
    const line = error
      ? createNode("p", "window__note window__error link-hint link-color-error", P("Can't read this color. Use HEX, RGB or HSL."))
      : createNode("p", "window__note link-hint link-color-hint", P("Softened so the tile reads well in light and dark."));
    body.append(pair, label, formats, row, line);
  }
});

function windows(c) {
  const card = (label, steps, after) => fig(c, label, windowCard(c, steps, after));
  const linkCard = (label, steps, after) => fig(c, label, windowCard(c, steps, after, { dialog: "add-link" }));
  // As src/linkWindow.js marks a write that has lasted 200ms.
  const writing = (shown, root, flush) => {
    shown.busy(shown.foot.querySelector(".window-button"), P("Adding\u2026"));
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
    row(c, "Steps of Settings", () => [
      card("first screen", [settingsSample()]),
      card("Appearance", [settingsSample(), appearanceSample()]),
      card("Backup and import", under),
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
    row(c, "Field", () => [
      card("field at rest", [partStep(() => [sampleField(c)])]),
      card("field with a clear button", [partStep(() => [sampleField(c, { value: "Tbilisi", clear: true })])]),
      card("field with an error", [partStep(() => [sampleField(c, { error: P("Enter a city name") })])])
    ]),
    row(c, "Choices, rows, buttons and the stage", () => [
      card("picture choice with icons", [partStep(() => [createPictureChoice({
        look: "icon", legend: P("Icon"), name: "icon", value: "letter",
        options: [["favicon", P("Site"), "info"], ["letter", P("Letter"), "pencil"], ["emoji", P("Emoji"), "sun"], ["custom", P("Custom"), "upload"]].map(([value, text, glyph]) => ({ value, text, picture: createIconNode(glyph, { size: 20 }) }))
      })])]),
      card("a choice with an option that opens a step", [partStep(() => [createRowChoice({
        legend: P("Color"), name: "color", value: "manual",
        options: [{ value: "none", text: P("None") }, { value: "auto", text: P("Auto") }, { value: "manual", text: P("Manual"), open: () => {} }]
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
      card("buttons: rest, hover, focus, disabled", [partStep(statedButtons)]),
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
    row(c, "The states of the parts", () => [["the parts under the pointer", "hover"], ["the parts in keyboard focus", "focus"]].map(([caption, state]) =>
      card(caption, [settingsSample(), statedParts(c, state)], (shown, root) => {
        for (const part of ["window__back", "window__close"]) root.querySelector(`.${part}`).dataset.sampleState = state;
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
.sample-state { font-size: 11px; line-height: 1.3; color: var(--color-text-muted); }
.sample-tilebox { padding: 12px 12px 12px; }
.sample-tilebox .desktop { min-height: 0; padding: 0; }
.sample-theme .desktop[data-edit="true"] .desktop-grid > [data-widget-id] { animation: none !important; }
.sample-theme .wait-ring { animation-play-state: paused; }
.sample-ctx { position: relative !important; inset: auto !important; top: auto !important; left: auto !important; transform: none !important; z-index: auto !important; display: block; width: auto; max-height: none; }
.sample-ctx.city-modal { padding: 0; }
.sample-ctx.desktop-dialog { box-sizing: border-box; min-width: min(320px, 100%); max-width: 100%; }
.sample-ctx.city-modal > .city-modal__dialog { top: auto; left: auto; transform: none; width: min(var(--surface-modal-max-width), 100%); }
.sample-ctx--bare { background: transparent; }
.sample-ctx--bare .weather-form__suggestions { position: static; width: 280px; }
.sample-list { padding: 0; }
.sample-stage { position: relative; isolation: isolate; overflow: hidden; box-sizing: border-box; width: 100%; max-width: 100%; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-bg); }
.sample-stage--dialog { display: grid; place-items: center; padding: 24px 16px; min-width: min(468px, 100%); }
.sample-stage--dialog .desktop-backdrop { position: absolute; }
.sample-stage--dialog .desktop-dialog { position: relative; top: auto; left: auto; transform: none; max-height: none; }
.sample-stage--modal .city-modal { position: relative; inset: auto; align-items: center; justify-content: center; }
.sample-stage--modal .city-modal__dialog { top: auto; left: auto; transform: none; }
.sample-stage--list .city-modal { padding-bottom: 96px; }
.sample-stage--scroll .city-modal__dialog--scroll { max-height: 360px; }
.sample-stage--stacked { min-height: 420px; }
.sample-stage--stacked .city-modal { position: absolute; inset: 0; }
.sample-desk { box-sizing: border-box; width: 360px; max-width: 100%; padding: 16px; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-bg); }
.sample-desk .grid-unreadable { min-height: 180px; }
.sample-stage--modal { min-width: min(468px, 100%); }
.sample-stage--tooltip, .sample-stage--menu { display: grid; place-items: center; width: 280px; height: 208px; padding: 0; }
.sample-anchor { position: relative; }
.sample-anchor .tooltip { position: absolute; }
.sample-anchor.top, .sample-anchor.bottom { margin-top: 8px; }
.sample-anchor.menu .add-menu { position: absolute; top: calc(100% + 8px); left: 0; }
.sample-anchor .sample-tilebox { padding: 0; }
.sample-stage--menu { align-items: start; justify-items: start; padding: 24px 0 0 24px; }
.sample-fig .desktop-status { position: relative; left: auto; bottom: auto; transform: none; }
.sample-fig .grid-bar { position: static; }
.sample-starters { width: 340px; }
.sample-pills { width: 200px; margin: 0; }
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
.sample-screen > .city-modal { position: absolute; inset: 0; padding: 0; }
.sample-screen .grid-unreadable { position: absolute; inset: 0; min-height: 0; }
.sample-corner { position: absolute; }
.sample-corner .desktop { min-height: 0; padding: 0; }
.sample-corner--tl { top: 16px; left: 16px; }
.sample-corner--br { right: 16px; bottom: 16px; }
.sample-theme .window.window { position: relative; top: auto; left: auto; transform: none; max-width: 100%; max-height: none; }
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
    ["foundations-icons", "Icons", "Lucide paths of <code>src/icons.js</code>, drawn at the creation size: stroke 2, and 1.5 from 20 px.", () => iconsSection(c)],
    ["foundations-page", "Page layers", "", () => pageFrames(c) + wallpaperFrames(c)],
    ["button", "Buttons", "<code>.button</code>, <code>.button--primary</code>, <code>.button--danger</code>, <code>.button--accent</code> (the first-run wizard only: Continue and Finish). Capsules, 40px.", () => buttons(c)],
    ["field", "Fields", "<code>.favorite-input</code>, <code>.favorite-form__row</code>, <code>.favorite-form__hint</code>.", () => fields(c)],
    ["icon-button", "Icon button", "<code>.icon-button</code>.", () => iconButtons(c)],
    ["color-input", "Colour input", "<code>.favorite-color-input</code> and the parts of its row: <code>.color-value</code>, <code>.color-button</code>, <code>.color-preview</code>, <code>.color-error</code>, <code>.color-swatch</code>.", () => colorInput(c)],
    ["segmented", "Segmented control", "<code>.segmented</code>, <code>.segmented__option</code>: a capsule track with a thumb.", () => segments(c)],
    ["chip", "Chip group", "<code>.chip-group</code>, <code>.chip</code>: the On tile row.", () => chips(c)],
    ["five", "Components drawn ahead", "<code>.icon-bar</code>, <code>.action-strip</code>, <code>.tag</code> and <code>.counter</code> are drawn ahead: the strip has its first screen, \"Grid tidied.\" with Undo; no screen of the product builds the other three yet, and the words here are placeholders.", () => fiveComponents(c)],
    ["title", "Titles", "One tone; <code>.two-tone-title__lead</code> and <code>.two-tone-title__tail</code> in the Delete dialog only.", () => titles(c)],
    ["city-field", "City field", "<code>.city-field</code>.", () => cityFields(c)],
    ["suggestions", "Suggestion rows", "<code>.weather-form__suggestion</code> in <code>.weather-form__suggestions</code>.", () => suggestions(c)],
    ["location", "Location link", "<code>.city-location-group</code>, <code>.city-location-link</code>.", () => locationLink(c)],
    ["tooltip", "Tooltip", "<code>.tooltip</code>.", () => tooltips(c)],
    ["add-menu", "Add menu", "<code>.add-menu</code>, <code>.add-menu__item</code>.", () => addMenu(c)],
    ["status", "Status chip", "<code>.desktop-status</code>.", () => statusChips(c)],
    ["grid-actions", "Action panel", "<code>.grid-actions</code> in <code>.grid-bar</code>: edit mode only, in the middle, 16px above the bottom edge of the window.", () => actionPanel(c)],
    ["grid-unreadable", "Unreadable grid", "<code>.grid-unreadable</code>: one line and one button where the grid would be.", () => unreadableGrid(c)],
    ["tile", "Tiles", "Link, weather, the three system tiles and the hint tile, on the real grid rules: rest, hover, keyboard focus and edit mode.", () => tiles(c)],
    ["wizard", "First-run wizard parts", "<code>.onboarding-wizard__starter</code>, <code>.onboarding-wizard__pill</code>.", () => starters(c)],
    ["window", "Window with steps and its parts", "<code>.window</code> with <code>.window__head</code>, <code>.window__body</code> and <code>.window__foot</code>, made by the builders of <code>src/windowShell.js</code>; here the cards stand in the flow of the page.", () => windows(c)],
    ["dialog", "Dialogs and windows", "<code>.desktop-dialog</code>, <code>.city-modal__dialog</code>, <code>.desktop-backdrop</code>.", () => dialogs(c)]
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
