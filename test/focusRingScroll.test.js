import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

// Source assertions for the focus ring of a window when focus scrolls it (docs/docked-list-focus-ring.md).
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

describe("window focus ring when focus scrolls (scroll-padding)", () => {
  it("the card and the body of a window keep a scroll-padding of at least ring + 1 px, so a focused control keeps its ring whole", async () => {
    const all = rules(strip(await read("../src/windows.css")));
    const ring = 2 + 3; // the widest ring of a window: the outline of a starter tile, width 2 + offset 3
    for (const selector of [".window.window", ".window__body"]) {
      const value = all.find((r) => r.selector === selector && /scroll-padding/.test(r.body))?.body.match(/scroll-padding:\s*(\d+(?:\.\d+)?)px\s*;/);
      assert.ok(value, `${selector}: scroll-padding is a px literal`);
      assert.ok(Number(value[1]) >= ring + 1, `${selector}: ${value[1]}px is below ring (${ring}) + 1`);
    }
  });

  it("uses no scroll-snap anywhere in src/*.css, and scroll-padding only on html (the chip reserve) on .desktop-dialog (the sticky footer) and on the first-run wizard's card (the same, run 64)", async () => {
    // Run 46 (docs/layers-low-window.md decisions 12 and 13) added the first two scroll-padding rules; run 64 (docs/small-defects.md decision 1) the third, for the wizard's card
    // only: the change-city window (`.city-modal__dialog` alone) still has none.
    for (const [name, css] of Object.entries(await allCss())) {
      assert.doesNotMatch(css, /scroll-snap/, name);
      for (const rule of rules(css).filter((r) => /scroll-padding/.test(r.body))) {
        assert.ok(["html", ".desktop-dialog", ".onboarding-wizard .city-modal__dialog"].includes(rule.selector), `${name}: scroll-padding in ${rule.selector}`);
      }
    }
  });

  it("the suggestion list is a part of the window with no scroll of its own, and a focused row draws its ring inside, where nothing can clip it", async () => {
    const { "surfaces.css": css } = await allCss();
    for (const rule of rules(css).filter((r) => /city-picker/.test(r.selector))) assert.doesNotMatch(rule.body, /overflow|max-height/, rule.selector);
    const windows = strip(await read("../src/windows.css"));
    const row = rules(windows).find((r) => r.selector === ".window :is(.row, .row-choice > .choice):is(:focus-visible, :has(:focus-visible))");
    assert.ok(row);
    assert.match(row.body, /outline-offset:\s*-2px;/);
    assert.match(row.body, /box-shadow:\s*inset 0 0 0 2px var\(--focus-overlay-ring\);/);
  });

  it("is documented in the changelog and the design system", async () => {
    const changelog = await read("../CHANGELOG.md");
    const unreleased = changelog.slice(changelog.indexOf("## [Unreleased]"), changelog.indexOf("\n## [", changelog.indexOf("## [Unreleased]") + 1));
    assert.match(unreleased, /focus ring[\s\S]*?dg-52-docked-list-focus-ring\.mjs/);
    const doc = await read("../docs/design-system.md");
    const item4 = doc.slice(doc.indexOf("4. Overlay focus"), doc.indexOf("5. Run `npm test`"));
    assert.match(item4, /scroll-margin/);
  });
});
