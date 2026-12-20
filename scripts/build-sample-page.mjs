// Builds docs/design-system-sample.html: every component of docs/design-system.md, drawn by the real stylesheets, in the light and the dark theme side by side.
//
//   Command: node scripts/build-sample-page.mjs          (writes the page and prints the number of components and states)
//            node scripts/build-sample-page.mjs --selftest (two builds into a temporary folder must be the same bytes; prints `ok`)
//   Rebuild after any change of src/design-tokens.css, controls.css, surfaces.css, newtab.css or src/icons.js: test/designSampleSource.test.js fails on a stale page.
//
// The page is static: no script, no request (the font is the vendored one, by a relative path). The four stylesheets are read, not copied by hand:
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
// that changes the markup or a class is a change of this file, and the page is rebuilt (the review lens checks the look against the page).
// The text of a tile (letter, name and host lines, weather values) comes from the pure functions the product uses (favoriteTileText, describeWeatherMetric,
// splitTwoToneTitle, tileFillChannels), and the icons from src/icons.js, imported.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tileFillChannels, fallbackColorForDomain } from "../src/favoriteColor.js";
import { getFavoriteLetter } from "../src/favoriteIcon.js";
import { favoriteTileText, splitTwoToneTitle } from "../src/favoritesShared.js";
import { ICON_PATHS, LARGE_ICON_MIN } from "../src/icons.js";
import { describeWeatherMetric } from "../src/weatherTiles.js";

export const SOURCE_COMMIT = "626ca4f";
export const COMMAND = "node scripts/build-sample-page.mjs";
export const OUTPUT = "docs/design-system-sample.html";
const SHEETS = ["design-tokens.css", "controls.css", "surfaces.css", "newtab.css"];
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ===========================================================================================================================
// 1. The stylesheets: read, parse, translate

const norm = (s) => s.replace(/\s+/g, " ").trim();

// A statement is { decl } or { prelude, body: [statements] }. Comments are dropped; quotes and parentheses (a data: URI holds `;`, `{` and `)`) are skipped.
export function parseCss(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "");
  let i = 0;
  function statements() {
    const out = [];
    let buffer = "";
    let parens = 0;
    let quote = "";
    while (i < text.length) {
      const ch = text[i];
      if (quote) {
        buffer += ch;
        if (ch === "\\") buffer += text[++i];
        else if (ch === quote) quote = "";
        i += 1;
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "(") parens += 1;
      else if (ch === ")") parens -= 1;
      if (parens === 0 && !quote && ch === "{") {
        i += 1;
        out.push({ prelude: norm(buffer), body: statements() });
        buffer = "";
        continue;
      }
      if (parens === 0 && !quote && ch === ";") {
        if (buffer.trim()) out.push({ decl: norm(buffer) });
        buffer = "";
        i += 1;
        continue;
      }
      if (parens === 0 && !quote && ch === "}") {
        if (buffer.trim()) out.push({ decl: norm(buffer) });
        i += 1;
        return out;
      }
      buffer += ch;
      i += 1;
    }
    if (buffer.trim()) out.push({ decl: norm(buffer) });
    return out;
  }
  return statements();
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
  [/:focus(?![\w-])/g, "focus"]
];

// Rules that the page leaves out, each with its reason. Matched against the whole selector list of a rule.
const DROPPED = [
  { match: /^body:has\(/, reason: "hides the status chip while any dialog is in the document; here a dialog and a chip are shown side by side" }
];

function twinOf(selector) {
  let twin = selector;
  for (const [pattern, state] of STATE_TWINS) twin = twin.replace(pattern, `[data-sample-state~="${state}"]`);
  return twin;
}

// One selector of a rule: the container mapping, the dark prefix, then the twin of its states.
function translateSelector(selector, dark) {
  let s = selector;
  if (/^html::(before|after)$/.test(s)) s = s.replace("html", ".sample-screen");
  s = s.replace(/^(?:html|body)(?![\w-])/, THEME).replaceAll(":root", THEME);
  if (dark) s = s.startsWith(THEME) ? s.replace(THEME, DARK) : `${DARK} ${s}`;
  const twin = twinOf(s);
  return twin === s ? [s] : [s, twin];
}

function viewportUnitsToContainer(decl) {
  return /^--page-(?:glow-image|grain-mask):/.test(decl) ? decl.replaceAll("vmax", "cqmax") : decl;
}

function translate(statements, { dark = false } = {}, dropped = []) {
  const out = [];
  for (const node of statements) {
    if (node.decl !== undefined) {
      out.push(node);
      continue;
    }
    const { prelude, body } = node;
    if (prelude.startsWith("@media") || prelude.startsWith("@supports")) {
      if (prelude.includes("prefers-color-scheme")) {
        if (!/^@media \(prefers-color-scheme: dark\)$/.test(prelude)) throw new Error(`build-sample-page: unhandled query ${prelude}`);
        out.push(...translate(body, { dark: true }, dropped));
        continue;
      }
      const inner = translate(body, { dark }, dropped);
      if (inner.length > 0) out.push({ prelude, body: inner });
    } else if (prelude.startsWith("@keyframes")) {
      out.push(node);
    } else if (prelude.startsWith("@font-face")) {
      out.push({ prelude, body: body.map((d) => ({ decl: d.decl.replaceAll('url("./fonts/', 'url("../src/fonts/') })) });
    } else if (prelude.startsWith("@")) {
      throw new Error(`build-sample-page: unhandled at-rule ${prelude}`);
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

export function translateSheets(sheets) {
  const dropped = [];
  const css = SHEETS.map((name) => serialize(translate(parseCss(sheets[name]), {}, dropped))).join("\n\n");
  if (/prefers-color-scheme|:root/.test(css)) throw new Error("build-sample-page: a system-theme query or :root survived the translation");
  return { css, dropped };
}

// The custom properties of the tokens file, in source order: { name, light, dark } (dark is null where the dark block does not set it).
export function readTokens(tokensCss) {
  const tree = parseCss(tokensCss);
  const rootBlock = tree.find((n) => n.prelude === ":root");
  const darkBlock = tree.find((n) => n.prelude === "@media (prefers-color-scheme: dark)").body.find((n) => n.prelude === ":root");
  const customs = (block) => block.body.filter((d) => d.decl.startsWith("--")).map((d) => [d.decl.slice(0, d.decl.indexOf(":")), d.decl.slice(d.decl.indexOf(":") + 1).trim()]);
  const light = new Map(customs(rootBlock));
  const dark = new Map(customs(darkBlock));
  return [...new Set([...light.keys(), ...dark.keys()])].map((name) => ({ name, light: light.get(name) ?? null, dark: dark.get(name) ?? null }));
}

// ===========================================================================================================================
// 2. Markup helpers

// The product writes a long dash in some weather strings; the sample page is a public file with a plain hyphen there.
const esc = (s) => String(s).replace(/\u2014/g, "-").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const S = (state) => (state ? ` data-sample-state="${state}"` : "");
const A = (attrs) =>
  Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join("");

// createIconNode, from the paths of src/icons.js. The xmlns attribute is left out: the HTML parser does not need it, and the page holds no remote address.
function icon(name, { size = 18, className = "" } = {}) {
  const inner = ICON_PATHS[name];
  if (!inner) throw new Error(`Unknown icon: ${name}`);
  let cls = className ? `icon ${className}` : "icon";
  if (size >= LARGE_ICON_MIN) cls += " icon--lg";
  return `<span class="${cls}" aria-hidden="true"><svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${inner}</svg></span>`;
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

function component(c, id, title, note, make) {
  c.comp = id;
  const body = make();
  return `<section class="sample-section" aria-labelledby="${c.id("sample-h")}">${body ? "" : ""}<h2 class="sample-h2" id="${`sample-h-${id}-${c.theme}`}">${esc(title)}</h2>${note ? `<p class="sample-note">${note}</p>` : ""}${body}</section>`;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Controls (createSegmentedOption, createSegmentedControl, createToggleGroup, createFormRow, createIconButton)

function button(label, { variant = "", iconName = "", state = "", disabled = false } = {}) {
  const cls = ["button", variant].filter(Boolean).join(" ");
  return `<button type="button" class="${cls}"${S(state)}${A({ disabled })}>${iconName ? icon(iconName) : ""}${esc(label)}</button>`;
}

function segmentedOption(c, name, { value, text, glyph = "", checked = false, aria = "", hover = false, focus = false, chip = false, type }) {
  const kind = chip ? "check" : glyph;
  const input = `<input type="${type}" name="${esc(name)}"${A({ value: chip ? undefined : value, checked, "aria-label": aria || undefined })}${S(focus ? "focus" : "")}>`;
  const mark = kind ? `<i class="${chip ? "chip__glyph" : `segmented__glyph segmented__glyph--${kind}`}" aria-hidden="true"></i>` : "";
  const content = `<i class="segmented__content">${mark}<span>${esc(text)}</span></i>`;
  const label = `<b class="${kind ? `segmented__label segmented__label--${kind}` : "segmented__label"}" data-text="${esc(text)}">${content}</b>`;
  return `<label class="${chip ? "chip" : "segmented__option"}"${S(hover ? "hover" : "")}>${input}${label}</label>`;
}

// options: [value, text, glyph, aria]; selected: value; hover: value | null; focus: whether the selected option's radio has the focus (the ring of the whole group).
function segmented(c, group, options, selected, { hover = null, focus = false, labelId = "" } = {}) {
  const name = c.id(`seg-${group}`);
  const items = options.map(([value, text, glyph, aria]) =>
    segmentedOption(c, name, { value, text, glyph, aria, type: "radio", checked: value === selected, hover: value === hover, focus: focus && value === selected })
  );
  return `<div class="segmented" role="radiogroup"${A({ "aria-labelledby": labelId || undefined })}>${items.join("")}</div>`;
}

// items: [name, text, aria, checked, state]; state: "" | "hover" | "focus"
function chipGroup(c, items, { labelId = "" } = {}) {
  const chips = items.map(([name, text, aria, checked, state]) =>
    segmentedOption(c, c.id(`chip-${name}`), { text, aria, checked, type: "checkbox", chip: true, hover: state === "hover", focus: state === "focus" })
  );
  return `<div class="chip-group" role="group"${A({ "aria-labelledby": labelId || undefined })}>${chips.join("")}</div>`;
}

const SIZE_OPTIONS = [
  ["1x1", "1\u00d71", "size-1x1", "1\u00d71, 1 wide, 1 high"],
  ["1x2", "1\u00d72", "size-1x2", "1\u00d72, 1 wide, 2 high"],
  ["2x1", "2\u00d71", "size-2x1", "2\u00d71, 2 wide, 1 high"],
  ["2x2", "2\u00d72", "size-2x2", "2\u00d72, 2 wide, 2 high"]
];
const ICON_OPTIONS = [["favicon", "From site"], ["letter", "Letter"], ["custom", "Custom"]];
const COLOR_OPTIONS = [["none", "None"], ["auto", "Auto"], ["manual", "Manual"]];
const LABEL_OPTIONS = [["shown", "Shown"], ["hidden", "Hidden"]];

function formRow(c, labelText, control, { extra = "", labelled = true } = {}) {
  const labelId = c.id("row-label");
  const built = typeof control === "function" ? control(labelId) : control;
  return `<div class="favorite-form__row${extra ? ` ${extra}` : ""}"><span class="favorite-form__row-label" id="${labelId}">${esc(labelText)}</span>${built}</div>`;
}

function textInput(c, { value = "", placeholder = "", state = "", labelId = "", aria = "" }) {
  return `<input class="favorite-input" type="text"${A({ value: value || undefined, placeholder: placeholder || undefined, "aria-labelledby": labelId || undefined, "aria-label": aria || undefined })}${S(state)}>`;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Containers that give a control the ancestor its focus rule needs, without floating

const inDialog = (inner) => `<div class="desktop-dialog sample-ctx" role="group" aria-label="Dialog card">${inner}</div>`;
const inCityCard = (inner) => `<div class="city-modal sample-ctx"><div class="city-modal__dialog">${inner}</div></div>`;
const inCityBare = (inner) => `<div class="city-modal sample-ctx sample-ctx--bare">${inner}</div>`;

// ---------------------------------------------------------------------------------------------------------------------------
// Tiles (createFavoriteTile, createWeatherMetricTile, createChromeTile, createCityHintTile, createRemoveBadge)

const CELL = 72;
const place = (cell) => `--x:${cell.x ?? 0};--y:${cell.y ?? 0};--w:${cell.w};--h:${cell.h}`;

function gridBox(inner, { w, h, edit = false, cols, rows }) {
  return `<div class="sample-tilebox"><div class="desktop" data-edit="${edit}"><div class="desktop-grid" style="--grid-columns:${cols ?? w};--rows:${rows ?? h}">${inner}</div></div></div>`;
}

function linkTile(c, { label, domain, w, h, filled = null, state = "", edit = false, showName = true, showLink = true }) {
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
  const letter = `<span class="favorite-letter" data-icon-source="letter" aria-hidden="true">${esc(getFavoriteLetter(item))}</span>`;
  let text = "";
  let noText = "";
  if (lines.name || lines.host) {
    text = `<span class="favorite-tile__text">${lines.name ? `<span class="favorite-tile__label">${esc(label)}</span>` : ""}${lines.host ? `<span class="favorite-tile__host">${esc(domain)}</span>` : ""}</span>`;
  } else if (w === 2 || h === 2) noText = ' data-tile-text="none"';
  const action = edit ? "edit" : "open";
  const name = `${edit ? "Edit" : "Open"} ${label}`;
  const tile = `<button type="button" class="favorite-tile" data-favorite-action="${action}" data-widget-id="${esc(domain)}" title="${esc(label)}" aria-label="${esc(name)}" style="${style}${place({ w, h })}" data-w="${w}" data-h="${h}"${filled ? ' data-fill="color"' : ""}${noText}${S(state)}>${letter}${text}</button>`;
  return tile;
}

function removeBadge(label, { w, h, state = "" }) {
  return `<button type="button" class="tile-remove" data-remove-for="${esc(label)}" aria-label="Delete ${esc(label)}" style="${place({ w: 1, h: 1 })}"${S(state)}>${icon("minus", { size: 12 })}</button>`;
}

const METRIC_GLYPHS = { temperature: "thermometer", precipitation: "droplet", airQuality: "wind", uv: "sun" };
const METRIC_NAMES = { temperature: "Temperature", precipitation: "Precipitation", airQuality: "Air quality", uv: "UV index" };
const WEATHER_DATA = {
  temperature: 21, uvIndex: 3, uvIndexMax: 6, precipitationProbabilityMax: 10, temperatureTodayAt15: 24, temperatureYesterdayAt15: 22,
  precipitationStartHour: null, usAqi: 40, pm2_5: 9, fetchedAt: 0
};

// result: "ready" | "stale" | "error" | "loading"; retry: "ready" | "retrying" | "cooldown" (error and stale only)
function weatherTile(c, { metric, w, h, result = "ready", retry = "ready", state = "", edit = false, tone, city = "Tbilisi", forceTone = false }) {
  const size = w === 2 ? "wide" : h === 2 ? "tall" : "square";
  const view =
    result === "loading" ? null : result === "error" ? { status: "error", error: "no connection", data: null, location: { name: city } } : { status: result, data: WEATHER_DATA, location: { name: city } };
  const model = describeWeatherMetric({ metricKey: metric, result: view, size, retry });
  const retryable = !edit && model.retry !== null;
  const tag = edit || retryable ? "button" : "div";
  let attrs = "";
  if (edit) attrs = ` type="button" aria-label="Edit ${esc(METRIC_NAMES[metric])}"`;
  else if (retryable) attrs = ` type="button" data-favorite-action="retry-weather" data-retry="${model.retry}" aria-label="Retry ${esc(model.label)}"${model.retry !== "ready" ? ' aria-disabled="true"' : ""}`;
  else attrs = ` tabindex="0" role="group" aria-label="${esc(model.label)}"`;
  const cls = retryable ? "weather-tile weather-tile--retry" : "weather-tile";
  const toneName = tone ?? model.tone;
  const descId = c.id(`weather-desc-${metric}`);
  const glyph = `<span class="weather-tile__glyph" aria-hidden="true">${icon(METRIC_GLYPHS[metric], { size: 16 })}</span>`;
  const values = `<div class="weather-tile__values"><span class="weather-tile__primary">${esc(model.primary)}</span>${model.secondary ? `<span class="weather-tile__secondary">${esc(model.secondary)}</span>` : ""}</div>`;
  const cityLine = h === 2 && model.primary !== "\u2014" ? `<span class="weather-tile__city">${esc(city)}</span>` : "";
  const retryGlyph = retryable ? `<span class="weather-tile__retry" aria-hidden="true">${icon("refresh", { size: w === 2 && h === 2 ? 14 : 12 })}</span>` : "";
  const toneAttr = (toneName && !forceTone) || (forceTone && tone) ? ` data-weather-tone="${esc(toneName)}"` : "";
  return `<${tag} class="${cls}" data-widget-id="${esc(`weather:${metric}`)}"${attrs}${toneAttr}${model.stale ? ' data-stale="true"' : ""}${model.busy ? ' aria-busy="true"' : ""} aria-describedby="${descId}" data-tooltip-trigger style="${place({ w, h })}" data-w="${w}" data-h="${h}"${S(state)}>${glyph}${values}${cityLine}<span class="sr-only" id="${descId}" data-tooltip-text>${esc(model.description)}</span>${retryGlyph}</${tag}>`;
}

function chromeTile(role, { state = "", pressed = false } = {}) {
  const settings = role === "settings";
  return `<button type="button" class="chrome-tile" data-widget-id="chrome:${role}" data-chrome-role="${role}" aria-label="${settings ? "Settings" : "Add link"}"${settings ? ` aria-pressed="${pressed}"` : ""} style="${place({ w: 1, h: 1 })}" data-w="1" data-h="1"${S(state)}>${icon(settings ? "settings" : "plus", { size: 20 })}</button>`;
}

function hintTile(w, h, { state = "" } = {}) {
  let inner;
  if (w === 2) inner = "Set a city";
  else if (h === 2) inner = `${icon("mapPin", { size: 18 })}<span class="city-hint-tile__text">Set a city</span>`;
  else inner = icon("mapPin");
  return `<button type="button" class="city-hint-tile" data-favorite-action="set-city" data-widget-id="weather:hint" aria-label="Set a city" style="${place({ w, h })}" data-w="${w}" data-h="${h}"${S(state)}>${inner}</button>`;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Dialogs and surfaces

function twoToneTitle(c, className, text, leadWords, { id = "", tabindex = false } = {}) {
  const { lead, tail } = splitTwoToneTitle(text, leadWords);
  return `<h2 class="${className}"${A({ id: id || undefined, tabindex: tabindex ? "-1" : undefined })}><span class="two-tone-title__lead">${esc(lead)}</span> <span class="two-tone-title__tail">${esc(tail)}</span></h2>`;
}

function footer(...buttons) {
  return `<div class="favorite-form__footer">${buttons.join("")}</div>`;
}
const cancelButton = (state = "") => button("Cancel", { iconName: "x", state });

function errorSlot(c, text = "") {
  return `<div class="desktop-dialog__error" id="${c.id("desktop-dialog-error")}" role="alert" data-dialog-error${text ? "" : " hidden"}>${esc(text)}</div>`;
}

function dialogStage(inner, { tall = false } = {}) {
  return `<div class="sample-stage sample-stage--dialog"><div class="desktop-backdrop"></div>${inner}</div>`;
}

function confirmDialog(c, { title, body, action, leadWords, scrolls = false }) {
  const titleId = c.id("desktop-dialog-title");
  const bodyId = c.id("desktop-dialog-body");
  const t = title.replace(/^<h2 /, `<h2 id="${titleId}" `);
  return `<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" aria-describedby="${bodyId}"${scrolls ? ' data-scrolls="true"' : ""}>${t}<p class="desktop-dialog__body" id="${bodyId}">${esc(body)}</p>${errorSlot(c)}${footer(cancelButton(), action)}</div>`;
}

function addLinkDialog(c) {
  const titleId = c.id("desktop-dialog-title");
  const colorHintId = c.id("favorite-form-color-hint");
  const rows = [
    formRow(c, "Link", (id) => textInput(c, { value: "https://example.com", labelId: id })),
    formRow(c, "Name", (id) => textInput(c, { placeholder: "Optional", labelId: id })),
    formRow(c, "Icon", (id) => segmented(c, "iconMode", ICON_OPTIONS, "favicon", { labelId: id })),
    formRow(c, "Color", (id) => `<div class="favorite-form__color-controls">${segmented(c, "color", COLOR_OPTIONS, "manual", { labelId: id }).replace('role="radiogroup"', `role="radiogroup" aria-describedby="${colorHintId}"`)}<p class="favorite-form__hint" id="${colorHintId}">Softened so the tile reads well in light and dark.</p></div>`),
    formRow(c, "Manual color", (id) => `<input class="favorite-color-input" type="color" value="#24292f" aria-label="Manual color">`, { extra: "favorite-form__row--manual-color" }),
    formRow(c, "Size", (id) => segmented(c, "size", SIZE_OPTIONS, "1x1", { labelId: id })),
    formRow(c, "On tile", (id) => chipGroup(c, [["showName", "Name", "Name on tile", true, ""], ["showLink", "Link", "Link on tile", true, ""]], { labelId: id }))
  ];
  return `<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" data-dialog="add-link"><h2 class="desktop-dialog__title" id="${titleId}">Add link</h2><form class="favorite-form" data-favorite-form="add" novalidate>${rows.join("")}${errorSlot(c)}${footer(cancelButton(), button("Add", { variant: "button--primary", iconName: "check" }))}</form></div>`;
}

function editWeatherDialog(c) {
  const titleId = c.id("desktop-dialog-title");
  const valueId = c.id("city-field-value");
  const hintId = c.id("city-field-hint");
  const cityRow = formRow(c, "City", (labelId) => `<button type="button" class="city-field" data-weather-action="open-city-modal" aria-labelledby="${labelId} ${valueId} ${hintId}"><span data-weather-dialog-city id="${valueId}">Tbilisi, Georgia</span><span class="city-field__hint" id="${hintId}">Change</span></button>`);
  const rows = [
    cityRow,
    formRow(c, "City label", (id) => segmented(c, "cityLabel", LABEL_OPTIONS, "shown", { labelId: id })),
    formRow(c, "Size", (id) => segmented(c, "size", SIZE_OPTIONS, "1x1", { labelId: id }))
  ];
  return `<div class="desktop-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" data-dialog="edit-weather"><h2 class="desktop-dialog__title" id="${titleId}">Temperature</h2><form class="favorite-form" data-weather-size-form novalidate>${rows.join("")}${errorSlot(c)}${footer(cancelButton(), button("Save", { variant: "button--primary", iconName: "check", disabled: true }))}</form></div>`;
}

// The city form (createCityForm): the field, the clear button, the suggestion list, the error slot and the actions.
function cityForm(c, { mode, value = "", suggestions = [], error = "", rowState = {} }) {
  const inputId = c.id("weather-city-input");
  const listId = c.id("weather-city-suggestions");
  const errorId = c.id("weather-city-error");
  const open = suggestions.length > 0;
  const rows = suggestions.map((text, i) => `<button type="button" class="weather-form__suggestion" role="option" tabindex="-1" data-weather-action="select-city"${S(rowState[i] ?? "")}>${esc(text)}</button>`).join("");
  const actions =
    mode === "onboarding"
      ? `<div class="city-modal__actions">${button("Skip", { iconName: "x" })}${button("Continue", { variant: "button--primary", iconName: "arrowRight", disabled: value === "" })}</div>`
      : `<div class="city-modal__actions">${button("Cancel", { iconName: "x" })}${button("Save", { variant: "button--primary", iconName: "check", disabled: value === "" })}</div>`;
  return `<form class="weather-form" data-weather-form="city" novalidate><div class="weather-form__field"><input class="favorite-input" name="city" type="text" id="${inputId}" placeholder="Search for a city" aria-label="City" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-controls="${listId}" aria-expanded="${open}"${value ? ` value="${esc(value)}"` : ""}${error ? ` aria-describedby="${errorId}" aria-invalid="true"` : ""}><button type="button" class="icon-button weather-form__clear" aria-label="Clear city"${value ? "" : " hidden"}>${icon("x")}</button><div class="weather-form__suggestions" id="${listId}" role="listbox" aria-label="City suggestions" tabindex="-1">${rows}</div></div><div class="city-modal__feedback"><p class="status status--error status--full" id="${errorId}" role="alert" data-city-modal-error${error ? "" : " hidden"}>${esc(error)}</p></div>${actions}</form>`;
}

function cityDescription(variant) {
  const onboarding = variant === "onboarding";
  const cls = onboarding ? "onboarding-wizard__step-description" : "city-modal__description";
  const link = `<button type="button" class="city-location-link" data-weather-action="use-location">use your location</button>`;
  return `<p class="${cls}"><span data-city-location-words>${onboarding ? "Enter a city, " : "Search for a city or "}</span><span class="city-location-group">${link}<span data-city-location-words>${onboarding ? "," : "."}</span></span><span data-city-location-words>${onboarding ? " or skip for now." : ""}</span></p>`;
}

function cityModal(c) {
  const titleId = c.id("city-modal-title");
  return `<div class="city-modal" data-mode="change"><div class="city-modal__backdrop"></div><div class="city-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}"><h2 class="city-modal__title" id="${titleId}">Change city</h2>${cityDescription("change")}${cityForm(c, { mode: "change", value: "Tbi", suggestions: ["Tbilisi, Georgia", "Tbilisi, Tbilisi, Georgia", "Tbilisskaya, Krasnodar Krai, Russia"], rowState: {} })}</div></div>`;
}

const STARTERS = [
  { label: "ChatGPT", checked: true },
  { label: "YouTube", checked: true },
  { label: "GitHub", checked: false }
];

function starterRow(c, { label, checked, state = "", disabled = false }) {
  const letter = getFavoriteLetter({ label, domain: "" });
  return `<li><label class="onboarding-wizard__starter"><input type="checkbox"${A({ checked, disabled })} aria-label="Add ${esc(label)} to your grid"${S(state)}><span class="onboarding-wizard__starter-surface"><span class="onboarding-wizard__starter-icon onboarding-wizard__starter-icon--letter" aria-hidden="true">${esc(letter)}</span><span class="onboarding-wizard__starter-label">${esc(label)}</span><span class="onboarding-wizard__starter-check" aria-hidden="true"></span></span></label></li>`;
}

function wizard(c, step) {
  const t1 = c.id("onboarding-step1-title");
  const t2 = c.id("onboarding-step2-title");
  const progress = `<div class="onboarding-wizard__progress" role="img" aria-label="Step ${step} of 2"><span class="onboarding-wizard__pill${step === 1 ? " onboarding-wizard__pill--active" : ""}"></span><span class="onboarding-wizard__pill${step === 2 ? " onboarding-wizard__pill--active" : ""}"></span></div>`;
  let body;
  if (step === 1) {
    body = `<div class="onboarding-wizard__step" data-onboarding-step="1">${twoToneTitle(c, "onboarding-wizard__step-title", "Where should we show weather?", 4, { id: t1, tabindex: true })}${cityDescription("onboarding")}${cityForm(c, { mode: "onboarding" })}</div>`;
  } else {
    const rows = STARTERS.map((s) => starterRow(c, s)).join("");
    body = `<div class="onboarding-wizard__step" data-onboarding-step="2">${twoToneTitle(c, "onboarding-wizard__step-title", "Add starter links", 2, { id: t2 })}<p class="onboarding-wizard__step-description">Keep the ones you want on your grid.</p><ul class="onboarding-wizard__starters">${rows}</ul><p class="status status--error status--full" role="alert" data-onboarding-finish-error hidden></p><div class="city-modal__actions">${button("Back", { iconName: "arrowLeft" })}${button("Finish", { variant: "button--primary", iconName: "check" })}</div></div>`;
  }
  return `<div class="onboarding-wizard city-modal" id="${c.id("onboarding-wizard")}"><div class="city-modal__backdrop"></div><div class="city-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="${step === 1 ? t1 : t2}">${progress}${body}</div></div>`;
}

// ===========================================================================================================================
// 3. The components

function buttons(c) {
  const variants = [
    ["Secondary", "", "Cancel", "x"],
    ["Primary", "button--primary", "Save", "check"],
    ["Danger", "button--danger", "Delete", "trash2"]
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
      variants.map(([title, variant, label, iconName]) => fig(c, `${title.toLowerCase()} focus`, inDialog(button(label, { variant, iconName, state: "focus" }))))
    , { note: "In a dialog the focus is the soft fill with a 2px ring; hover, pressed and disabled are the same as on the page." })
  );
  return rows.join("");
}

function fields(c) {
  return [
    row(c, "Text field (on the page)", () => [
      fig(c, "rest", textInput(c, { value: "https://example.com", aria: "Link" })),
      fig(c, "placeholder", textInput(c, { placeholder: "Optional", aria: "Name" })),
      fig(c, "focus", textInput(c, { value: "https://example.com", aria: "Link", state: "focus" }))
    ]),
    row(c, "Text field (in a dialog)", () => [
      fig(c, "focus", inDialog(textInput(c, { value: "https://example.com", aria: "Link", state: "focus" })))
    ]),
    row(c, "Error under a field and the hint line", () => [
      fig(c, "dialog error", inDialog(`<div class="desktop-dialog__error">Enter a link that starts with https://</div>`)),
      fig(c, "status error", `<p class="status status--error status--full">Weather is unavailable right now.</p>`),
      fig(c, "hint", `<p class="favorite-form__hint" style="display:block">Softened so the tile reads well in light and dark.</p>`)
    ]),
    row(c, "Form row", () => [
      fig(c, "label and control", inDialog(`<div class="favorite-form" style="width:100%"><div class="favorite-form__row"><span class="favorite-form__row-label" id="${c.id("row-label")}">Link</span>${textInput(c, { value: "https://example.com", aria: "Link" })}</div></div>`))
    ])
  ].join("");
}

function iconButtons(c) {
  const clear = (opts = {}) => `<button type="button" class="icon-button"${A({ "aria-label": "Clear city", disabled: opts.disabled })}${S(opts.state)}>${icon("x")}</button>`;
  return [
    row(c, "Clear button of the city field", () => [
      fig(c, "rest", inCityCard(clear())),
      fig(c, "focus", inCityCard(clear({ state: "focus" }))),
      fig(c, "disabled", inCityCard(clear({ disabled: true })))
    ])
  ].join("");
}

function colorInput(c) {
  const input = (state) => `<input class="favorite-color-input" type="color" value="#24292f" aria-label="Manual color"${S(state)}>`;
  return row(c, "Colour field of the Manual color row", () => [fig(c, "rest", input("")), fig(c, "focus (dialog)", inDialog(input("focus")))]);
}

function segments(c) {
  const demos = [
    ["Two options (City label)", "cityLabel", LABEL_OPTIONS, "shown", "hidden"],
    ["Three options (Icon, Color)", "icon", ICON_OPTIONS, "favicon", "letter"],
    ["Four options with the footprint glyph (Size)", "size", SIZE_OPTIONS, "1x1", "2x1"]
  ];
  const out = demos.map(([title, group, options, selected, other]) =>
    row(c, title, () => [
      fig(c, "selected, rest", `<div style="width:300px">${segmented(c, group, options, selected)}</div>`),
      fig(c, "hover on an unselected option", `<div style="width:300px">${segmented(c, group, options, selected, { hover: other })}</div>`),
      fig(c, "focus on the page (option outline)", `<div style="width:300px">${segmented(c, group, options, selected, { focus: true })}</div>`),
      fig(c, "focus in a dialog (ring of the group)", inDialog(`<div style="width:100%">${segmented(c, group, options, selected, { focus: true })}</div>`))
    ])
  );
  out.push(
    row(c, "The Color row with its hint (Auto or Manual chosen)", () => [
      fig(c, "hint shown", inDialog(`<div class="favorite-form" style="width:100%"><div class="favorite-form__row"><span class="favorite-form__row-label" id="${c.id("row-label")}">Color</span><div class="favorite-form__color-controls">${segmented(c, "colorrow", COLOR_OPTIONS, "auto")}<p class="favorite-form__hint" style="display:block">Softened so the tile reads well in light and dark.</p></div></div></div>`))
    ])
  );
  return out.join("");
}

function chips(c) {
  const group = (a, b) => chipGroup(c, [["showName", "Name", "Name on tile", ...a], ["showLink", "Link", "Link on tile", ...b]]);
  return [
    row(c, "Chip group (On tile)", () => [
      fig(c, "both included", `<div style="width:300px">${group([true, ""], [true, ""])}</div>`),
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

function titles(c) {
  return row(c, "Two-tone title", () => [
    fig(c, "confirm: lead and tail", inDialog(twoToneTitle(c, "desktop-dialog__title", "Delete link? Example", 2))),
    fig(c, "confirm: one lead word", inDialog(twoToneTitle(c, "desktop-dialog__title", "Reset grid?", 1))),
    fig(c, "tail of two lines, then an ellipsis", inDialog(twoToneTitle(c, "desktop-dialog__title", "Delete link? A very long name of a link that does not fit one line and goes on and on", 2))),
    fig(c, "wizard step", inCityCard(twoToneTitle(c, "onboarding-wizard__step-title", "Where should we show weather?", 4)))
  ]);
}

function tooltips(c) {
  const stage = (side, tileState) => {
    const tile = weatherTile(c, { metric: "temperature", w: 1, h: 1, state: tileState });
    const place = side === "top" ? "bottom:calc(100% + var(--tooltip-gap));top:auto" : "top:calc(100% + var(--tooltip-gap))";
    const text = describeWeatherMetric({ metricKey: "temperature", result: { status: "ready", data: WEATHER_DATA, location: { name: "Tbilisi" } }, size: "square" }).description;
    return `<div class="sample-stage sample-stage--tooltip"><div class="sample-anchor ${side}">${gridBox(tile, { w: 1, h: 1 })}<div class="tooltip" id="${c.id("tooltip")}" role="tooltip" data-side="${side}" style="left:50%;${place};transform:translateX(-50%)">${esc(text)}</div></div></div>`;
  };
  return row(c, "Tooltip", () => [fig(c, "above the tile", stage("top", "hover")), fig(c, "below the tile", stage("bottom", "hover"))], {
    note: "The one shared tooltip, opened by the pointer: the tile under it shows its hover edge. Above the trigger when it fits, below otherwise."
  });
}

function addMenu(c) {
  const menu = (id, label, items, itemState) =>
    `<div class="add-menu" id="${c.id("add-menu")}" role="menu" aria-label="${esc(label)}">${items.map(([action, text], i) => `<button type="button" class="add-menu__item" role="menuitem" tabindex="-1" data-menu-action="${action}"${S(itemState[i] ?? "")}>${esc(text)}</button>`).join("")}</div>`;
  const stage = (itemState) =>
    `<div class="sample-stage sample-stage--menu"><div class="sample-anchor menu">${gridBox(chromeTile("add"), { w: 1, h: 1 })}${menu("add", "Add", [["add-link", "Add link"], ["add-weather", "Add weather tile\u2026"]], itemState)}</div></div>`;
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
    return `<span class="favorite-form__row-label sr-only" id="${l}">City</span><button type="button" class="city-field" data-weather-action="open-city-modal"${A({ disabled: opts.disabled })}${S(opts.state)} aria-labelledby="${l} ${v} ${h}"><span data-weather-dialog-city id="${v}"${empty ? " data-empty" : ""}>${esc(value)}</span>${empty ? `<span class="city-field__hint" id="${h}" hidden></span>` : `<span class="city-field__hint" id="${h}">Change</span>`}</button>`;
  };
  return row(c, "City field (the City row of Edit weather)", () => [
    fig(c, "rest", inDialog(field("Tbilisi, Georgia", false))),
    fig(c, "no city", inDialog(field("Set a city", true))),
    fig(c, "focus", inDialog(field("Tbilisi, Georgia", false, { state: "focus" }))),
    fig(c, "disabled", inDialog(field("Tbilisi, Georgia", false, { disabled: true })))
  ]);
}

function suggestions(c) {
  const list = (rowState) =>
    `<div class="sample-list"><div class="weather-form__suggestions" role="listbox" aria-label="City suggestions" tabindex="-1">${["Tbilisi, Georgia", "Tbilisi, Tbilisi, Georgia", "Tbilisskaya, Russia"].map((t, i) => `<button type="button" class="weather-form__suggestion" role="option" tabindex="-1"${S(rowState[i] ?? "")}>${esc(t)}</button>`).join("")}</div></div>`;
  return row(c, "Suggestion rows of the city search", () => [
    fig(c, "rest", inCityBare(list({}))),
    fig(c, "hover", inCityBare(list({ 1: "hover" }))),
    fig(c, "pressed", inCityBare(list({ 1: "pressed" }))),
    fig(c, "focus", inCityBare(list({ 1: "focus" })))
  ]);
}

function locationLink(c) {
  const link = (opts = {}) => `<p class="city-modal__description"><span data-city-location-words>Search for a city or </span><span class="city-location-group"><button type="button" class="city-location-link" data-weather-action="use-location"${opts.aria ? ' aria-disabled="true"' : ""}${S(opts.state)}>use your location</button><span data-city-location-words>.</span></span></p>`;
  return row(c, "Description with the location link", () => [
    fig(c, "rest", inCityCard(link())),
    fig(c, "focus", inCityCard(link({ state: "focus" }))),
    fig(c, "waiting for the answer", inCityCard(link({ aria: true })))
  ]);
}

function statusChips(c) {
  return row(c, "Status chip", () => [
    fig(c, "error", `<div class="desktop-status" id="${c.id("desktop-status")}" role="alert">Couldn't save your changes. Try again.</div>`),
    fig(c, "info", `<div class="desktop-status desktop-status--info" role="status">The grid was reset.</div>`),
    fig(c, "failure with Reload", `<div class="desktop-status" role="alert">The grid could not be restored.${button("Reload", { variant: "desktop-status__reload" }).replace('class="button desktop-status__reload"', 'class="button desktop-status__reload"')}</div>`),
    fig(c, "Reload focus", `<div class="desktop-status" role="alert">The grid could not be restored.<button type="button" class="button desktop-status__reload" data-sample-state="focus">${"Reload"}</button></div>`)
  ]);
}

function tiles(c) {
  const link = (extra) => linkTile(c, { label: "Example", domain: "example.com", ...extra });
  const filledColor = "#1f6feb";
  const out = [];

  const states = (label, make, { w, h }) =>
    row(c, label, () => [
      fig(c, "rest", gridBox(make({}), { w, h })),
      fig(c, "hover", gridBox(make({ state: "hover" }), { w, h })),
      fig(c, "focus", gridBox(make({ state: "focus" }), { w, h })),
      fig(c, "edit mode", gridBox(make({ edit: true }) + removeBadge("Example", { w, h }), { w, h, edit: true }))
    ]);

  out.push(row(c, "Link, neutral: sizes", () => [[1, 1], [1, 2], [2, 1], [2, 2]].map(([w, h]) => fig(c, `${w}\u00d7${h}`, gridBox(link({ w, h }), { w, h })))));
  out.push(states("Link, neutral: states (2\u00d71)", (extra) => link({ w: 2, h: 1, ...extra }), { w: 2, h: 1 }));
  out.push(row(c, "Link, filled by its colour: sizes", () => [[1, 1], [1, 2], [2, 1], [2, 2]].map(([w, h]) => fig(c, `${w}\u00d7${h}`, gridBox(link({ w, h, filled: filledColor }), { w, h })))));
  out.push(states("Link, filled: states (2\u00d71)", (extra) => link({ w: 2, h: 1, filled: filledColor, ...extra }), { w: 2, h: 1 }));

  out.push(
    row(c, "Weather: sizes and metrics (the tone comes from the data)", () => [
      fig(c, "temperature 1\u00d71", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1 }), { w: 1, h: 1 })),
      fig(c, "precipitation 2\u00d71", gridBox(weatherTile(c, { metric: "precipitation", w: 2, h: 1 }), { w: 2, h: 1 })),
      fig(c, "UV index 1\u00d72", gridBox(weatherTile(c, { metric: "uv", w: 1, h: 2 }), { w: 1, h: 2 })),
      fig(c, "air quality 2\u00d72", gridBox(weatherTile(c, { metric: "airQuality", w: 2, h: 2 }), { w: 2, h: 2 })),
      fig(c, "no tone (loading) 1\u00d71", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "loading" }), { w: 1, h: 1 }))
    ])
  );
  const toneFigs = [["green"], ["yellow"], ["orange"], ["red"], ["purple"], ["maroon"], ["rain-1"], ["rain-2"], ["rain-3"], ["rain-4"], ["rain-5"]];
  out.push(
    row(c, "Weather: the tone scale", () =>
      toneFigs.map(([tone]) => fig(c, tone, gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, tone, forceTone: true }), { w: 1, h: 1 })))
    )
  );
  const wStates = (make) => (extra) => make(extra);
  out.push(
    row(c, "Weather: states (a toned 1\u00d71 tile)", () => [
      fig(c, "rest", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1 }), { w: 1, h: 1 })),
      fig(c, "hover", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, state: "hover" }), { w: 1, h: 1 })),
      fig(c, "focus", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, state: "focus" }), { w: 1, h: 1 })),
      fig(c, "edit mode", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, edit: true }) + removeBadge("Temperature", { w: 1, h: 1 }), { w: 1, h: 1, edit: true })),
      fig(c, "stale (dashed edge)", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "stale" }), { w: 1, h: 1 })),
      fig(c, "error: retry ready", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "error" }), { w: 1, h: 1 })),
      fig(c, "error: retry hover", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "error", state: "hover" }), { w: 1, h: 1 })),
      fig(c, "error: retrying", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "error", retry: "retrying" }), { w: 1, h: 1 })),
      fig(c, "error: cooldown", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "error", retry: "cooldown" }), { w: 1, h: 1 })),
      fig(c, "stale: retry ready", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "stale" }), { w: 1, h: 1 })),
      fig(c, "stale: retry cooldown", gridBox(weatherTile(c, { metric: "temperature", w: 1, h: 1, result: "stale", retry: "cooldown" }), { w: 1, h: 1 }))
    ])
  );
  void wStates;

  out.push(
    row(c, "Settings and Add", () => [
      fig(c, "Settings: rest", gridBox(chromeTile("settings"), { w: 1, h: 1 })),
      fig(c, "Settings: hover", gridBox(chromeTile("settings", { state: "hover" }), { w: 1, h: 1 })),
      fig(c, "Settings: focus", gridBox(chromeTile("settings", { state: "focus" }), { w: 1, h: 1 })),
      fig(c, "Settings: edit mode on (pressed)", gridBox(chromeTile("settings", { pressed: true }), { w: 1, h: 1, edit: true })),
      fig(c, "Add: rest", gridBox(chromeTile("add"), { w: 1, h: 1 })),
      fig(c, "Add: hover", gridBox(chromeTile("add", { state: "hover" }), { w: 1, h: 1 })),
      fig(c, "Add: focus", gridBox(chromeTile("add", { state: "focus" }), { w: 1, h: 1 })),
      fig(c, "Add: edit mode", gridBox(chromeTile("add"), { w: 1, h: 1, edit: true }))
    ])
  );
  out.push(
    row(c, "Hint tile (Set a city)", () => [
      fig(c, "1\u00d71 rest", gridBox(hintTile(1, 1), { w: 1, h: 1 })),
      fig(c, "2\u00d71 rest", gridBox(hintTile(2, 1), { w: 2, h: 1 })),
      fig(c, "1\u00d72 rest", gridBox(hintTile(1, 2), { w: 1, h: 2 })),
      fig(c, "1\u00d71 focus", gridBox(hintTile(1, 1, { state: "focus" }), { w: 1, h: 1 }))
    ])
  );
  out.push(
    row(c, "Remove badge (edit mode)", () => [
      fig(c, "rest", gridBox(link({ w: 1, h: 1, edit: true }) + removeBadge("Example", { w: 1, h: 1 }), { w: 1, h: 1, edit: true })),
      fig(c, "focus", gridBox(link({ w: 1, h: 1, edit: true }) + removeBadge("Example", { w: 1, h: 1, state: "focus" }), { w: 1, h: 1, edit: true }))
    ])
  );
  return out.join("");
}

function dialogs(c) {
  const del = confirmDialog(c, { title: twoToneTitle(c, "desktop-dialog__title", "Delete link? Example", 2), body: "This deletes the link from your grid.", action: button("Delete", { variant: "button--danger", iconName: "trash2" }) });
  const hide = confirmDialog(c, { title: twoToneTitle(c, "desktop-dialog__title", "Hide temperature?", 1), body: "This hides the tile from your grid. You can add it again from Add.", action: button("Hide", { variant: "button--primary", iconName: "eyeOff" }) });
  const reset = confirmDialog(c, { title: twoToneTitle(c, "desktop-dialog__title", "Reset grid?", 1), body: "Your links will be removed.", action: button("Reset grid", { variant: "button--danger", iconName: "refresh" }) });
  const scrolling = confirmDialog(c, { title: twoToneTitle(c, "desktop-dialog__title", "Hide temperature?", 1), body: "This hides the tile from your grid. You can add it again from Add.", action: button("Hide", { variant: "button--primary", iconName: "eyeOff" }), scrolls: true });
  return [
    row(c, "Dialog card: Add link (a form: rows, chips, footer)", () => [fig(c, "card, backdrop, shadow", dialogStage(addLinkDialog(c)))], { note: "The card is centred over its backdrop inside the frame; in the product both are fixed to the window." }),
    row(c, "Dialog card: Edit weather (a city field row)", () => [fig(c, "card", dialogStage(editWeatherDialog(c)))]),
    row(c, "Confirm dialogs (two-tone title, body, footer)", () => [
      fig(c, "Delete (danger)", dialogStage(del)),
      fig(c, "Hide (primary)", dialogStage(hide)),
      fig(c, "Reset grid (danger)", dialogStage(reset))
    ]),
    row(c, "Footer divider (a card that scrolls)", () => [fig(c, "data-scrolls: footer with its line", dialogStage(scrolling))]),
    row(c, "Change city window (city modal with suggestions)", () => [fig(c, "window, suggestions open", `<div class="sample-stage sample-stage--modal sample-stage--list">${cityModal(c)}</div>`)]),
    row(c, "First-run wizard", () => [
      fig(c, "step 1: city", `<div class="sample-stage sample-stage--modal">${wizard(c, 1)}</div>`),
      fig(c, "step 2: starter links", `<div class="sample-stage sample-stage--modal">${wizard(c, 2)}</div>`)
    ])
  ].join("");
}

function starters(c) {
  const list = (items) => `<ul class="onboarding-wizard__starters sample-starters">${items.map((i) => starterRow(c, i)).join("")}</ul>`;
  return [
    row(c, "Starter rows of the first-run wizard", () => [
      fig(c, "checked", list([{ label: "ChatGPT", checked: true }])),
      fig(c, "unchecked", list([{ label: "GitHub", checked: false }])),
      fig(c, "hover (unchecked)", list([{ label: "GitHub", checked: false, state: "hover" }])),
      fig(c, "hover (checked)", list([{ label: "ChatGPT", checked: true, state: "hover" }])),
      fig(c, "focus", list([{ label: "ChatGPT", checked: true, state: "focus" }])),
      fig(c, "disabled (busy)", list([{ label: "ChatGPT", checked: true, disabled: true }]))
    ]),
    row(c, "Progress pills of the first-run wizard", () => [
      fig(c, "step 1", `<div class="onboarding-wizard__progress sample-pills"><span class="onboarding-wizard__pill onboarding-wizard__pill--active"></span><span class="onboarding-wizard__pill"></span></div>`),
      fig(c, "step 2", `<div class="onboarding-wizard__progress sample-pills"><span class="onboarding-wizard__pill"></span><span class="onboarding-wizard__pill onboarding-wizard__pill--active"></span></div>`)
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

function typography(c) {
  return [
    row(c, "Size scale", () => [
      ["xs", "--font-size-xs", "12px: hints"],
      ["sm", "--font-size-sm", "13px: labels, tooltip"],
      ["md", "--font-size-md", "14px: body, buttons"],
      ["title", "--font-size-title", "18px: dialog titles"]
    ].map(([k, token, use]) => fig(c, `${token}, ${use}`, `<span class="sample-type sample-type--${k}">Quiet Tab, Тихая вкладка 0123456789</span>`)), {}),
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
      linkTile(c, { label: "Example", domain: "example.com", w: 2, h: 1 }) +
      linkTile(c, { label: "Notes", domain: "notes.example", w: 1, h: 1, filled: "#1f6feb" }).replace("--x:0;--y:0", "--x:2;--y:0") +
      chromeTile("settings").replace("--x:0;--y:0", "--x:3;--y:0");
    const br =
      weatherTile(c, { metric: "temperature", w: 1, h: 1 }) +
      weatherTile(c, { metric: "precipitation", w: 1, h: 1 }).replace("--x:0;--y:0", "--x:1;--y:0") +
      chromeTile("add").replace("--x:0;--y:0", "--x:2;--y:0");
    return `<div class="sample-screen"${off ? ' style="--page-texture:0"' : ""}>${corner("sample-corner--tl", tl, 4, 1)}${corner("sample-corner--br", br, 3, 1)}</div>`;
  };
  return row(
    c,
    "The page: glow and grain (html::before and html::after)",
    () => [fig(c, "texture on", frame(false), "sample-fig--wide"), fig(c, "texture off (--page-texture: 0)", frame(true), "sample-fig--wide")],
    { note: "A frame of 16:10 draws the glow as a 1280 by 800 window does: the radii are in the units of the frame. Two weak corners; the centre stays calm." }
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
// 4. The sample page's own style: classes with the prefix sample-, apart from the product's

const SAMPLE_CSS = `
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
.sample-theme .weather-tile--retry[data-retry="retrying"] .weather-tile__retry .icon { animation-play-state: paused; }
.sample-ctx { position: relative !important; inset: auto !important; top: auto !important; left: auto !important; transform: none !important; z-index: auto !important; display: block; width: auto; max-height: none; }
.sample-ctx.city-modal { padding: 0; }
.sample-ctx.desktop-dialog { box-sizing: border-box; min-width: min(320px, 100%); max-width: 100%; }
.sample-ctx.city-modal > .city-modal__dialog { width: min(var(--surface-modal-max-width), 100%); }
.sample-ctx--bare { background: transparent; }
.sample-ctx--bare .weather-form__suggestions { position: static; width: 280px; }
.sample-list { padding: 0; }
.sample-stage { position: relative; isolation: isolate; overflow: hidden; box-sizing: border-box; width: 100%; max-width: 100%; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-bg); }
.sample-stage--dialog { display: grid; place-items: center; padding: 24px 16px; min-width: min(468px, 100%); }
.sample-stage--dialog .desktop-backdrop { position: absolute; }
.sample-stage--dialog .desktop-dialog { position: relative; top: auto; left: auto; transform: none; max-height: none; }
.sample-stage--modal .city-modal { position: relative; inset: auto; }
.sample-stage--list { padding-bottom: 96px; }
.sample-stage--modal { min-width: min(468px, 100%); }
.sample-stage--tooltip, .sample-stage--menu { display: grid; place-items: center; width: 280px; height: 200px; padding: 0; }
.sample-anchor { position: relative; }
.sample-anchor .tooltip { position: absolute; }
.sample-anchor.top, .sample-anchor.bottom { margin-top: 8px; }
.sample-anchor.menu .add-menu { position: absolute; top: calc(100% + 8px); left: 0; }
.sample-anchor .sample-tilebox { padding: 0; }
.sample-stage--menu { align-items: start; justify-items: center; padding-top: 24px; }
.sample-fig .desktop-status { position: relative; left: auto; bottom: auto; transform: none; }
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
.sample-screen::before, .sample-screen::after { position: absolute; }
.sample-corner { position: absolute; }
.sample-corner .desktop { min-height: 0; padding: 0; }
.sample-corner--tl { top: 16px; left: 16px; }
.sample-corner--br { right: 16px; bottom: 16px; }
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
    ["foundations-page", "Page layers", "", () => pageFrames(c)],
    ["button", "Buttons", "<code>.button</code>, <code>.button--primary</code>, <code>.button--danger</code>. Capsules, 40px.", () => buttons(c)],
    ["field", "Fields", "<code>.favorite-input</code>, <code>.favorite-form__row</code>, <code>.favorite-form__hint</code>.", () => fields(c)],
    ["icon-button", "Icon button", "<code>.icon-button</code>.", () => iconButtons(c)],
    ["color-input", "Colour input", "<code>.favorite-color-input</code>.", () => colorInput(c)],
    ["segmented", "Segmented control", "<code>.segmented</code>, <code>.segmented__option</code>: a capsule track with a thumb.", () => segments(c)],
    ["chip", "Chip group", "<code>.chip-group</code>, <code>.chip</code>: the On tile row.", () => chips(c)],
    ["title", "Two-tone title", "<code>.two-tone-title__lead</code>, <code>.two-tone-title__tail</code>.", () => titles(c)],
    ["city-field", "City field", "<code>.city-field</code>.", () => cityFields(c)],
    ["suggestions", "Suggestion rows", "<code>.weather-form__suggestion</code> in <code>.weather-form__suggestions</code>.", () => suggestions(c)],
    ["location", "Location link", "<code>.city-location-group</code>, <code>.city-location-link</code>.", () => locationLink(c)],
    ["tooltip", "Tooltip", "<code>.tooltip</code>.", () => tooltips(c)],
    ["add-menu", "Add menu", "<code>.add-menu</code>, <code>.add-menu__item</code>.", () => addMenu(c)],
    ["status", "Status chip", "<code>.desktop-status</code>.", () => statusChips(c)],
    ["tile", "Tiles", "Link, weather, Settings, Add and the hint tile, on the real grid rules: rest, hover, keyboard focus and edit mode.", () => tiles(c)],
    ["wizard", "First-run wizard parts", "<code>.onboarding-wizard__starter</code>, <code>.onboarding-wizard__pill</code>.", () => starters(c)],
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
  return `<div class="sample-theme" data-sample-theme="${theme}" data-cell="72" style="--cell-size:72px;--grid-gap:8px;--grid-pad:16px"><header><h1 class="sample-h1">${name} theme</h1></header>${body}</div>`;
}

export function buildSamplePage({ root = REPO } = {}) {
  const sheets = readSheets(root);
  const { css, dropped } = translateSheets(sheets);
  const tokens = readTokens(sheets["design-tokens.css"]);
  const registry = new Set();
  const light = themeContainer("light", registry, tokens);
  const lightStates = registry.size;
  const lightComponents = new Set([...registry].map((k) => k.split("\u0000")[0]));
  const dark = themeContainer("dark", new Set(), tokens);
  const intro = `<header class="sample-intro"><h1>Quiet Tab: component sample</h1><p>Every component of <code>docs/design-system.md</code>, drawn by the real stylesheets, in the light and the dark theme side by side. Hover, pressed and keyboard focus are shown beside rest, each captioned. The page is generated: <code>${COMMAND}</code> rebuilds it after a change of a stylesheet or of <code>src/icons.js</code>.</p><p>The two themes are two containers. The system theme of the viewer changes nothing. Open the page from its place in the repository: the font is read from <code>../src/fonts/</code>.</p></header>`;
  const html = `<!doctype html>
<!-- Generated by ${COMMAND}. Do not edit by hand: change a stylesheet, src/icons.js or scripts/build-sample-page.mjs, then rebuild. -->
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
