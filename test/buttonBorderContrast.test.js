import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [tokenCss, controlsCss, surfacesCss, newtabCss, designSystem, borderDoc, changelog] = await Promise.all([
  read("src/design-tokens.css"), read("src/controls.css"), read("src/surfaces.css"), read("src/newtab.css"),
  read("docs/design-system.md"), read("docs/border-contrast.md"), read("CHANGELOG.md")
]);
const sources = { "controls.css": controlsCss, "surfaces.css": surfacesCss, "newtab.css": newtabCss };

function token(scope, name) {
  const m = scope.match(new RegExp(`${name}:\\s*([^;]+);`));
  assert.ok(m, `${name} is declared`);
  return m[1].trim();
}
function rgb(value) {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  assert.ok(hex, value);
  return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16));
}
const lum = ([r, g, b]) => { const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (x, y) => { const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };
const stripped = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
function rules(css) {
  return [...stripped(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
}
const decl = (rule, prop) => rule.body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1].trim().replace(/\s+/g, " ");

const light = tokenCss.slice(tokenCss.indexOf(":root {"), tokenCss.indexOf("@media (prefers-color-scheme: dark)"));
const dark = tokenCss.slice(tokenCss.indexOf("@media (prefers-color-scheme: dark)"));

describe("AS-BB-01: .button keeps a 1px border whose colour is --control-edge (docs/visual-style-fill.md decisions 1 and 11); primary keeps its own", () => {
  const controlRules = rules(controlsCss);
  const button = controlRules.find((r) => r.selector === ".button");
  it(".button border is var(--control-border-width) solid var(--control-edge)", () => {
    assert.ok(button, ".button rule");
    assert.equal(decl(button, "border"), "var(--control-border-width) solid var(--control-edge)");
  });
  it(".button--primary keeps its own border color; .button--danger and .button--accent have one only inside @media (prefers-contrast: more)", () => {
    assert.equal(decl(controlRules.find((r) => r.selector === ".button--primary"), "border-color"), "var(--primary)");
    const more = stripped(controlsCss).match(/@media \(prefers-contrast: more\) \{([\s\S]*?)\n\}/)?.[1] ?? "";
    assert.equal(decl(rules(more).find((r) => r.selector === ".button--danger"), "border-color"), "var(--danger)");
    assert.equal(decl(rules(more).find((r) => r.selector === ".button--accent"), "border-color"), "var(--color-on-accent)");
    const outside = rules(stripped(controlsCss).replace(more, "")).filter((r) => /\.button--(danger|accent)/.test(r.selector) && /border/.test(r.body));
    assert.deepEqual(outside.map((r) => r.selector), []);
  });
  it(".button--danger is declared after .button", () => {
    const order = controlRules.map((r) => r.selector);
    assert.ok(order.indexOf(".button--danger") > order.indexOf(".button"));
  });
  it("no .button rule in surfaces.css or newtab.css changes the border color", () => {
    for (const [file, css] of [["surfaces.css", surfacesCss], ["newtab.css", newtabCss]]) {
      const offenders = rules(css)
        .filter((r) => /(^|[\s,>])\.button(?![\w-])|\.button--/.test(r.selector) && /(^|[;\s])border(-color)?:/.test(r.body))
        .map((r) => `${file}: ${r.selector}`);
      assert.deepEqual(offenders, []);
    }
  });
  for (const [label, scope, oldBorder] of [["light", light, "#e2ded6"], ["dark", dark, "#38342d"]]) {
    it(`${label}: --color-border-control and --color-danger clear 3:1 against the panel (unrounded)`, () => {
      const panel = rgb(token(scope, "--color-surface"));
      for (const name of ["--color-border-control", "--color-danger"]) {
        const r = ratio(rgb(token(scope, name)), panel);
        assert.ok(r >= 3, `${name} ${r.toFixed(3)}`);
      }
    });
    it(`${label}: --color-border keeps its decorative value`, () => {
      assert.equal(token(scope, "--color-border"), oldBorder);
    });
  }
});

describe("AS-BB-04 (replaced by run 62, docs/visual-language-controls.md decision 1): hover and pressed change the fill, never the edge of a secondary or danger button", () => {
  it("`.button:hover:not(:disabled)` gives the strong soft fill and no border-color; `.button:active:not(:disabled)` the next fill step and no border-color (docs/visual-style-fill.md decision 2)", () => {
    const hover = rules(controlsCss).find((r) => r.selector === ".button:hover:not(:disabled)");
    const active = rules(controlsCss).find((r) => r.selector === ".button:active:not(:disabled)");
    assert.equal(decl(hover, "background"), "var(--soft-fill-strong)");
    assert.equal(decl(active, "background"), "var(--chip-fill-included-hover)");
    assert.equal(decl(hover, "border-color"), undefined);
    assert.equal(decl(active, "border-color"), undefined);
  });
  it("no rule gives a non-primary button the primary edge on hover or press (a hovered danger button keeps its red edge)", () => {
    for (const [file, css] of Object.entries(sources)) {
      const bad = rules(css).filter((r) => /\.button(?!--primary)[^,]*:(hover|active)/.test(r.selector) && /border-color:\s*var\(--primary\)/.test(r.body));
      assert.deepEqual(bad.map((r) => r.selector), [], file);
    }
  });
});

describe("AS-BB-10: docs and changelog reflect the change", () => {
  const section = (heading) => {
    const start = designSystem.indexOf(heading);
    assert.ok(start >= 0, heading);
    const next = designSystem.indexOf("\n### ", start + heading.length);
    return designSystem.slice(start, next < 0 ? undefined : next);
  };
  it("design-system.md ### .button uses var(--color-border-control), no bare var(--color-border)", () => {
    const s = section("### `.button`");
    assert.match(s, /var\(--color-border-control\)/);
    assert.doesNotMatch(s, /var\(--color-border\)/);
  });
  it("the --color-border-control row names button", () => {
    const row = designSystem.split("\n").find((l) => l.startsWith("| `--color-border-control`"));
    assert.ok(row, "row");
    assert.match(row, /button/i);
  });
  it('"Two border roles" lists buttons and no longer says "no fill or label"', () => {
    const start = designSystem.indexOf("**Two border roles.**");
    assert.ok(start >= 0);
    const para = designSystem.slice(start, designSystem.indexOf("\n\n", start));
    assert.match(para, /button/i);
    assert.doesNotMatch(para, /no fill or label/);
  });
  it("neither doc keeps the stale phrases", () => {
    for (const [name, text] of [["design-system.md", designSystem], ["border-contrast.md", borderDoc]]) {
      assert.doesNotMatch(text, /\(has a text label\)/, name);
      assert.doesNotMatch(text, /no fill or label/, name);
    }
  });
  it("border-contrast.md counts six control-boundary surfaces and points to the button spec", () => {
    assert.doesNotMatch(borderDoc, /\bfive\b/i);
    assert.match(borderDoc, /\bsix-surface\b/);
    assert.match(borderDoc, /\bsix\b/);
    assert.match(borderDoc, /docs\/button-border-contrast\.md/);
  });
  it("test/borderContrast.test.js lists .button among the filled controls and not among the control-boundary rules (docs/visual-style-fill.md decision 1), and .chrome-tile in neither", async () => {
    const src = await read("test/borderContrast.test.js");
    const list = src.match(/const controlBoundary = \[([^\]]*)\]/)?.[1] ?? "";
    const filled = src.match(/const filled = \[([^\]]*)\]/)?.[1] ?? "";
    assert.match(filled, /"\.button"/);
    assert.doesNotMatch(list, /"\.button"/);
    assert.doesNotMatch(list + filled, /\.chrome-tile/);
    assert.doesNotMatch(src, /\.chrome-tile", "\.city-hint-tile"/);
  });
  it("CHANGELOG [Unreleased] has a Changed entry for the secondary-button outline, with the E2E name", () => {
    const start = changelog.indexOf("## [Unreleased]");
    const end = changelog.indexOf("\n## [", start + 1);
    const block = changelog.slice(start, end < 0 ? undefined : end);
    const changed = block.slice(block.indexOf("### Changed"));
    assert.ok(block.includes("### Changed"));
    assert.match(changed, /Cancel/);
    assert.match(changed, /dg-51-button-border-contrast\.mjs/);
  });
});

describe("AS-VLM-11 (run 65, docs/visual-language-moments.md decision 4): .button--accent, the yellow button of the first-run wizard", () => {
  const controlRules = rules(controlsCss);
  const by = (selector) => controlRules.find((r) => r.selector.split(",").map((x) => x.trim()).includes(selector));
  it("the hover and pressed fills are the literals of the spec, declared once in :root (the same in both themes)", () => {
    assert.equal(token(light, "--color-accent-hover"), "#e6c02f");
    assert.equal(token(light, "--color-accent-pressed"), "#d6b01c");
    assert.equal(token(light, "--color-accent"), "#f2ce3c");
    assert.equal(token(light, "--color-on-accent"), "#15130f");
    for (const name of ["--color-accent", "--color-on-accent", "--color-accent-hover", "--color-accent-pressed"]) assert.doesNotMatch(dark, new RegExp(`${name}:`), `${name} is not redeclared in the dark block`);
  });
  it("the text holds 12.08:1 on the fill, 10.55:1 on the hover fill and 8.91:1 (at least 8.9) on the pressed fill", () => {
    const on = rgb(token(light, "--color-on-accent"));
    const want = { "--color-accent": 12.08, "--color-accent-hover": 10.55, "--color-accent-pressed": 8.91 };
    for (const [name, r] of Object.entries(want)) {
      const got = ratio(on, rgb(token(light, name)));
      assert.ok(Math.abs(got - r) < 0.02, `${name} ${got.toFixed(3)}`);
      assert.ok(got >= 8.9, `${name} holds 8.9`);
    }
  });
  it(".button--accent: the fill is the accent, the text is --color-on-accent, no edge of its own at rest (docs/visual-style-fill.md decision 1), after .button", () => {
    const rule = by(".button--accent");
    assert.ok(rule, ".button--accent rule");
    assert.equal(decl(rule, "background"), "var(--color-accent)");
    assert.equal(decl(rule, "border-color"), undefined);
    assert.equal(decl(rule, "color"), "var(--color-on-accent)");
    const order = controlRules.map((r) => r.selector);
    assert.ok(order.indexOf(".button--accent") > order.indexOf(".button"), "after .button (its fill and colour would win otherwise)");
  });
  it("hover and pressed change the fill only (the edge stays); pressed comes after hover, and hover after the shared pressed rule of .button", () => {
    const hover = by(".button--accent:hover:not(:disabled)");
    const active = by(".button--accent:active:not(:disabled)");
    assert.ok(hover && active, "hover and pressed rules");
    assert.equal(decl(hover, "background"), "var(--color-accent-hover)");
    assert.equal(decl(active, "background"), "var(--color-accent-pressed)");
    for (const rule of [hover, active]) assert.equal(decl(rule, "border-color"), undefined, `${rule.selector} sets no edge`);
    const order = controlRules.map((r) => r.selector);
    const at = (sel) => order.findIndex((s) => s.split(",").map((x) => x.trim()).includes(sel));
    assert.ok(at(".button--accent:active:not(:disabled)") > at(".button--accent:hover:not(:disabled)"), "pressed after hover");
    assert.ok(at(".button--accent:hover:not(:disabled)") > at(".button:active:not(:disabled)"), "after the shared pressed rule (same specificity: order decides)");
  });
  it("disabled is the shared opacity (no rule of its own for the accent), and a focused accent button keeps its fill", () => {
    assert.equal(decl(by(".button:disabled"), "opacity"), "var(--control-disabled-opacity)");
    assert.deepEqual(controlRules.filter((r) => /button--accent/.test(r.selector) && /opacity/.test(r.body)).map((r) => r.selector), []);
    const focus = rules(surfacesCss).find((r) => r.selector === ".city-modal .button--accent:focus-visible");
    assert.ok(focus, "the focus rule of the city window shell");
    assert.equal(decl(focus, "background"), "var(--color-accent)");
  });
  it("forced colors: the accent button has no rule of its own there, the system draws it as it draws .button--primary", () => {
    // every forced-colors @media block, cut at its own closing brace (not the rest of the file)
    const blocks = (css) => [...css.matchAll(/@media \(forced-colors: active\) \{/g)].map((m) => {
      let depth = 1, i = m.index + m[0].length;
      while (depth > 0 && i < css.length) { depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0; i += 1; }
      return css.slice(m.index, i);
    });
    const all = [...blocks(controlsCss), ...blocks(surfacesCss)];
    assert.ok(all.length >= 1 && all.some((b) => /onboarding-wizard__pill--active/.test(b)), "the blocks are found (the strip's forced rule is inside one)");
    for (const block of all) assert.doesNotMatch(block, /button--accent/);
  });
  it("the readers of the accent outside the wizard are the listed ones (no accent button rule in newtab.css; the sheets' readers are the wizard's and those of the components drawn ahead)", () => {
    assert.deepEqual(rules(newtabCss).filter((r) => /button--accent/.test(r.selector)), []);
    const readers = (css) => rules(css).filter((r) => /var\(--color-accent(-hover|-pressed)?\)/.test(r.body)).map((r) => r.selector).sort();
    // run 65 Task 4 (decision 5): the pressed button of the icon bar (surfaces.css) and the counter (controls.css) read the accent too, drawn ahead with no consumer yet; neither is a .button
    assert.deepEqual(readers(surfacesCss), [".city-modal .button--accent:focus-visible", ".icon-bar__button[aria-pressed=\"true\"]", ".onboarding-wizard__pill--active"]);
    assert.deepEqual(readers(controlsCss), [".button--accent", ".button--accent:hover:not(:disabled)", ".button--accent:active:not(:disabled)", ".counter"].sort());
  });
});
