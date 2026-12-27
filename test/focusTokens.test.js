import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { themeBlocks } from "./themeBlocks.js";

const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
const controlsCss = await readFile(new URL("../src/controls.css", import.meta.url), "utf8");
const windowsCss = await readFile(new URL("../src/windows.css", import.meta.url), "utf8");
const overlayCss = await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8") + controlsCss + css;
const tokenCss = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");

function block(source, selectorStart) {
  const start = source.indexOf(selectorStart);
  assert.ok(start >= 0, selectorStart);
  return source.slice(start, source.indexOf("}", start));
}
function token(scope, name) {
  const m = scope.match(new RegExp(`${name}:\\s*([^;]+);`));
  assert.ok(m, name);
  return m[1].trim();
}
function rgba(value) {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
  const fn = value.match(/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*(\d+)%)?\s*\)$/);
  assert.ok(fn, value);
  return [Number(fn[1]), Number(fn[2]), Number(fn[3]), fn[4] === undefined ? 1 : Number(fn[4]) / 100];
}
const lum = ([r, g, b]) => { const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const over = ([r, g, b, a], [br, bg, bb]) => [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a)];
const ratio = (x, y) => { const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };

describe("focus color tokens", () => {
  const { light, dark } = themeBlocks(tokenCss);
  for (const [label, scope] of [["light", light], ["dark", dark]]) {
    const panel = rgba(token(scope, "--color-surface")).slice(0, 3);
    it(`${label}: the soft ring reaches 3:1 against the panel`, () => {
      assert.ok(ratio(over(rgba(token(scope, "--soft-ring")), panel), panel) >= 3);
    });
    it(`${label}: the tile focus ring token reaches 3:1 against the page and the panel (WCAG 1.4.11)`, () => {
      const bg = rgba(token(scope, "--color-bg")).slice(0, 3);
      const ring = rgba(token(scope, "--focus-ring"));
      assert.ok(ratio(over(ring, bg), bg) >= 3, `page ${ratio(over(ring, bg), bg).toFixed(2)}`);
      assert.ok(ratio(over(ring, panel), panel) >= 3, `panel ${ratio(over(ring, panel), panel).toFixed(2)}`);
    });
  }
});

describe("every tile type uses the tile focus ring token", () => {
  // The outline rule for `selector` (a selector may also head other rules, e.g. the favorite hover/focus border).
  const rule = (selector) => {
    const bodies = [];
    for (let at = css.indexOf(`${selector} {`); at >= 0; at = css.indexOf(`${selector} {`, at + 1)) bodies.push(css.slice(at, css.indexOf("}", at)));
    assert.ok(bodies.length > 0, selector);
    return bodies.find((b) => /outline:/.test(b)) ?? bodies[0];
  };
  for (const selector of [
    ".favorite-tile:focus-visible",
    ".chrome-tile:focus-visible",
    ".desktop-grid > .tile-remove:focus-visible",
    ".weather-tile:focus-visible,\n.city-hint-tile:focus-visible",
    '.desktop[data-edit="true"] .desktop-grid > [data-widget-id]:focus-visible'
  ]) {
    it(`${selector.split("\n")[0]} draws a solid ring in var(--focus-ring)`, () => {
      assert.match(rule(selector), /outline: \d+px solid var\(--focus-ring\);/);
    });
  }
  it("the reduced-motion edit ring is 3 px (over the 2 px dashed edit outline)", () => {
    assert.match(rule('.desktop[data-edit="true"] .desktop-grid > [data-widget-id]:focus-visible'), /outline: 3px solid var\(--focus-ring\);/);
  });
});

describe("no focus rule hides the outline without a visible replacement (fix wave 3, L3-R2-01)", () => {
  const rules = [...overlayCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim(), body: m[2] }));
  const ruleFor = (selector) => rules.find((r) => r.selector === selector);
  // Shared base rules: a transparent outline for forced colors; each control type they cover has its own ring rule.
  const replacements = {
    ".desktop-dialog :is(button, input, a):focus-visible": [
      // .settings-close and .settings-row are retired with the old settings window (docs/window-shell.md decision 6)
      ".desktop-dialog .favorite-input:focus-visible",
      ".desktop-dialog .button:focus-visible",
      ".desktop-dialog .favorite-color-input:focus-visible",
      ".desktop-dialog .color-button:focus-visible",
      ".desktop-dialog .segmented:has(input:focus-visible)"
    ]
  };
  it("every :focus-visible rule with a transparent outline draws a box-shadow ring or is a listed base rule", () => {
    const transparent = rules.filter((r) => /focus-visible|:focus\b/.test(r.selector) && /outline:[^;]*transparent/.test(r.body));
    assert.ok(transparent.length >= 3);
    for (const r of transparent) {
      if (/box-shadow:/.test(r.body)) continue;
      if (r.selector === ".folder-row:has(:focus-visible)") { // a folder of a bookmarks file is a .row: its ring is the one of every row of a window
        assert.match(block(windowsCss, ".window :is(.row, .row-choice > .choice):is(:focus-visible, :has(:focus-visible)) {"), /box-shadow: [^;]*var\(--focus-overlay-ring\)/);
        continue;
      }
      assert.ok(Object.hasOwn(replacements, r.selector), `transparent outline without a ring: ${r.selector}`);
    }
  });
  for (const [base, list] of Object.entries(replacements)) {
    for (const selector of list) {
      it(`${base.split(" ")[0]}: ${selector.split("\n")[0]} draws a 2px --soft-ring ring`, () => {
        const rule = ruleFor(selector);
        assert.ok(rule, selector);
        assert.match(rule.body, /box-shadow: 0 0 0 2px var\(--(?:soft-ring|focus-overlay-ring)\);/);
      });
    }
  }
  it("a focused text field draws the 2px --focus-overlay-ring and keeps its fill (docs/visual-style-fill.md decision 10)", () => {
    const { body } = ruleFor(".desktop-dialog .favorite-input:focus-visible");
    assert.doesNotMatch(body, /background|border/);
    assert.match(body, /box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);/);
  });
  it("the city field of the first run, a window that is no desktop dialog, has the same ring (docs/first-run-city.md, Controls: as the shell)", () => {
    const all = [...(overlayCss + windowsCss).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const ring = all.filter((m) => /(\.window|\.onboarding-wizard|\.city-picker)\b[^,{]*(\.favorite-input|input)[^,{]*:focus-visible/.test(m[1]) && /box-shadow:[^;]*0 0 0 [24]px var\(--focus-overlay-ring\)/.test(m[2]));
    assert.ok(ring.length > 0, "no rule draws the ring of a focused field outside .desktop-dialog: it keeps the 3px --focus outline of controls.css");
  });
  it("the controls of a window draw a two-layer ring with the overlay token over a transparent outline", () => {
    const body = block(windowsCss, ".window :is(.window-button, .section-tile, .row, .icon-button):focus-visible,");
    assert.match(body, /outline: 2px solid transparent;/);
    assert.match(body, /box-shadow: 0 0 0 2px var\(--panel\), 0 0 0 4px var\(--focus-overlay-ring\);/);
  });
  it("the color input keeps the soft ring while focused (it is never dimmed since run 60: the Manual color row appears only with Manual) and the segmented option has no inner --focus outline in dialogs", () => {
    const body = ruleFor(".desktop-dialog .favorite-color-input:focus-visible").body;
    assert.match(body, /box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);/);
    assert.doesNotMatch(body, /opacity/);
    assert.match(ruleFor(".desktop-dialog .segmented__option:has(input:focus-visible)").body, /outline: none;/);
  });
});

describe("run 62 Task 2: the focus ring of a segmented group follows the capsule (AS-VLC-04, AS-VLC-05)", () => {
  const rules = [...stripSegCss(overlayCss).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1].split(",").map((x) => x.trim().replace(/\s+/g, " ")), body: m[2] }));
  it("the group is a pill (the ring is its box-shadow and follows the radius) and carries the 2px soft ring plus the transparent outline", () => {
    const track = rules.find((r) => r.selectors.includes(".segmented") && /border-radius:/.test(r.body));
    assert.match(track.body, /border-radius: var\(--radius-pill\);/);
    const ring = rules.find((r) => r.selectors.includes(".desktop-dialog .segmented:has(input:focus-visible)"));
    assert.match(ring.body, /box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);/);
    assert.match(ring.body, /outline: 2px solid transparent;/);
  });
  it("in dialogs the option has no inner outline (a rule of its own), and no rule of the group sets an outline on the option except the base rule outside dialogs", () => {
    const inner = rules.filter((r) => r.selectors.some((s) => /segmented__option:has\(input:focus-visible\)$/.test(s)));
    assert.ok(inner.some((r) => r.selectors.includes(".desktop-dialog .segmented__option:has(input:focus-visible)") && /outline: none;/.test(r.body)));
    const OWN = ".desktop-dialog .segmented__option:has(input:focus-visible)";
    const BASE = ".segmented__option:has(input:focus-visible)"; // the outline outside dialogs; OWN's `outline: none` overrides it in a dialog (checked above)
    const withOutline = rules.filter((r) => r.selectors.some((sel) => sel.includes("segmented__option")) && /(^|[;\s])outline(-[a-z]+)?:/.test(r.body));
    const stray = withOutline.filter((r) => !r.selectors.every((sel) => sel === OWN || sel === BASE));
    assert.deepEqual(stray.map((r) => r.selectors.join(",")), [], "only the dialog option's own `outline: none` rule and the base rule outside dialogs may set an outline on an option (the chips draw their own ring on .chip, not on an option)");
  });
});
function stripSegCss(text) { return text.replace(/\/\*[\s\S]*?\*\//g, ""); }
