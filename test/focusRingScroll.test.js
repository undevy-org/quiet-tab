import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

// Source assertions for the city-modal focus ring when focus scrolls a list or the dialog (docs/docked-list-focus-ring.md).
// The behavior itself is measured by the E2E scenario dg-52-docked-list-focus-ring.mjs.

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
// Comments only: a string is matched first and kept, so the slash-star inside "image/*" opens no comment.
const stripJs = (js) => js.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, (match, string) => string ?? "");

async function allCss() {
  const names = ["design-tokens.css", "controls.css", "surfaces.css", "newtab.css"];
  return Object.fromEntries(await Promise.all(names.map(async (n) => [n, strip(await read(`../src/${n}`))])));
}

// Rules as { selector, body } pairs, flat (the @media blocks of these files hold no focus rules).
const rules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

const MARGIN_SELECTOR = ".city-modal :is(button, input, .weather-form__suggestion)";

describe("city modal focus ring when focus scrolls (scroll-margin)", () => {
  it("has a resting rule on the modal controls that keeps scroll-margin at least ring + 1 px", async () => {
    const { "surfaces.css": css } = await allCss();
    const rule = rules(css).find((r) => r.selector === MARGIN_SELECTOR);
    assert.ok(rule, `no rule for ${MARGIN_SELECTOR}`);
    const value = rule.body.match(/scroll-margin:\s*(\d+(?:\.\d+)?)px\s*;/);
    assert.ok(value, "scroll-margin must be a px literal (not calc/var)");
    const ring = 2 + 2; // forced-colors outline: width 2 + offset 2 (the box-shadow ring is 2)
    assert.ok(Number(value[1]) >= ring + 1, `scroll-margin ${value[1]}px is below ring (${ring}) + 1`);
    assert.equal(value[1], "5");
    assert.doesNotMatch(rule.body, /outline|box-shadow|background/);
  });

  it("is not placed inside a :focus-visible rule (the scroll happens at the moment of focus)", async () => {
    const { "surfaces.css": css } = await allCss();
    const inFocus = rules(css).filter((r) => r.selector.includes(":focus-visible") && /scroll-margin/.test(r.body));
    assert.deepEqual(inFocus.map((r) => r.selector), []);
  });

  it("uses no scroll-snap anywhere in src/*.css, and scroll-padding only on html (the chip reserve) on .desktop-dialog (the sticky footer) and on the first-run wizard's card (the same, run 64), the settings window (its sticky head)", async () => {
    // Run 46 (docs/layers-low-window.md decisions 12 and 13) added the first two scroll-padding rules; run 64 (docs/small-defects.md decision 1) the third, for the wizard's card
    // only: the change-city window (`.city-modal__dialog` alone) still has none.
    for (const [name, css] of Object.entries(await allCss())) {
      assert.doesNotMatch(css, /scroll-snap/, name);
      for (const rule of rules(css).filter((r) => /scroll-padding/.test(r.body))) {
        assert.ok(["html", ".desktop-dialog", ".onboarding-wizard .city-modal__dialog", '.desktop-dialog[data-dialog="settings"]'].includes(rule.selector), `${name}: scroll-padding in ${rule.selector}`);
      }
    }
  });

  it("keeps the suggestion list scrolling and the ring rules unchanged", async () => {
    const { "surfaces.css": css } = await allCss();
    const list = rules(css).find((r) => r.selector === ".weather-form__suggestions");
    assert.ok(list);
    assert.match(list.body, /overflow-y:\s*auto;/);
    assert.doesNotMatch(list.body, /overflow:\s*visible/);
    const focus = rules(css).find((r) => r.selector === ".city-modal :is(button, input, .weather-form__suggestion):focus-visible");
    assert.ok(focus);
    assert.match(focus.body, /outline:\s*2px solid transparent;/);
    assert.match(focus.body, /outline-offset:\s*2px;/);
    const row = rules(css).find((r) => r.selector === ".city-modal .weather-form__suggestion:focus-visible");
    assert.ok(row);
    assert.match(row.body, /box-shadow:\s*0 0 0 2px var\(--focus-overlay-ring\);/);
  });

  it("leaves the popover thresholds and the docked decision as they are", async () => {
    const js = stripJs(await read("../src/newtab.js"));
    assert.match(js, /const POPOVER_MAX_HEIGHT = 240;/);
    assert.match(js, /const POPOVER_MIN_FREE = 96;/);
    assert.match(js, /const POPOVER_GAP = 6;/);
    assert.match(js, /const docked = free < POPOVER_MIN_FREE;/);
  });

  it("is documented in the changelog and the design system", async () => {
    const changelog = await read("../CHANGELOG.md");
    const unreleased = changelog.slice(changelog.indexOf("## [Unreleased]"), changelog.indexOf("\n## [", changelog.indexOf("## [Unreleased]") + 1));
    assert.match(unreleased, /focus ring[\s\S]*?dg-52-docked-list-focus-ring\.mjs/);
    const doc = await read("../docs/design-system.md");
    const item4 = doc.slice(doc.indexOf("4. Overlay focus"), doc.indexOf("5. Run `npm test`"));
    assert.match(item4, /scroll-margin/);
    const row = doc.split("\n").find((l) => l.startsWith("| `.weather-form__suggestions`"));
    assert.ok(row);
    assert.match(row, /scroll-margin/);
  });
});
