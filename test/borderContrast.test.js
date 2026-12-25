import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { themeBlocks } from "./themeBlocks.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const tokenCss = await read("../src/design-tokens.css");
const sources = {
  "controls.css": await read("../src/controls.css"),
  "surfaces.css": await read("../src/surfaces.css"),
  "newtab.css": await read("../src/newtab.css"),
};
const designSystem = await read("../docs/design-system.md");

function token(scope, name) {
  const m = scope.match(new RegExp(`${name}:\\s*([^;]+);`));
  assert.ok(m, `${name} is declared`);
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

const { light, dark } = themeBlocks(tokenCss);

describe("AS-CT-01: --color-border-control clears 3:1 in both themes", () => {
  for (const [label, scope, oldBorder] of [["light", light, "#e2ded6"], ["dark", dark, "#38342d"]]) {
    const declared = () => rgba(token(scope, "--color-border-control")).slice(0, 3);
    it(`${label}: against the panel and the page (unrounded)`, () => {
      for (const name of ["--color-surface", "--color-bg"]) {
        const r = ratio(declared(), rgba(token(scope, name)).slice(0, 3));
        assert.ok(r >= 3, `${name} ${r.toFixed(3)}`);
      }
    });
    it(`${label}: --color-border keeps its decorative value`, () => {
      assert.equal(token(scope, "--color-border"), oldBorder);
    });
    it(`${label}: the soft ring clears 3:1 on the focused field fill (--color-fill-soft)`, () => {
      const fill = rgba(token(scope, "--color-fill-soft")).slice(0, 3);
      const ring = rgba(token(scope, "--soft-ring"));
      const panel = rgba(token(scope, "--color-surface")).slice(0, 3);
      // The ring is drawn outside the field, so it sits on the panel and on the fill-soft focused background.
      assert.ok(ratio(over(ring, fill), fill) >= 3, `fill ${ratio(over(ring, fill), fill).toFixed(2)}`);
      assert.ok(ratio(over(ring, panel), panel) >= 3, `panel ${ratio(over(ring, panel), panel).toFixed(2)}`);
    });
  }
  it("--border-control is an alias of the token", () => {
    assert.equal(token(light, "--border-control"), "var(--color-border-control)");
  });
});

function rules(css) {
  const out = [];
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    out.push({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2] });
  }
  return out;
}

describe("AS-CT-05: only the control-boundary rules use --border-control (docs/visual-language-foundation.md decision 9: .chrome-tile has no border)", () => {
  // Run 68 (docs/visual-style-fill.md decision 1): the line at rest stays on the fields one types in; .segmented, .button, .chip and the city field are told by fill.
  // Run 77 (docs/tile-groups.md K5): the edge of the hint tile is --tile-edge, not --border-control (its own test below).
  const controlBoundary = [".favorite-input", ".favorite-color-input"];
  const filled = [".segmented", ".button", ".chip", ".city-field", ".onboarding-wizard__starter-surface"];
  const all = Object.entries(sources).flatMap(([file, css]) => rules(css).map((r) => ({ ...r, file })));
  const borderDecl = (r) => r.body.match(/(?:^|[;\s])border(?:-color)?:[^;]*/)?.[0] ?? "";
  for (const selector of controlBoundary) {
    it(`${selector} draws its border with var(--border-control)`, () => {
      const rule = all.find((r) => r.selector === selector && /(?:^|[;\s])border:/.test(r.body));
      assert.ok(rule, selector);
      assert.match(borderDecl(rule), /var\(--border-control\)/);
    });
  }
  it(".city-hint-tile draws its standing dashed border with var(--tile-edge), not var(--border-control) (docs/tile-groups.md K5)", () => {
    const rule = all.find((r) => r.selector === ".city-hint-tile" && /(?:^|[;\s])border:/.test(r.body));
    assert.ok(rule);
    assert.match(borderDecl(rule), /border:\s*1px dashed var\(--tile-edge\)$/);
    assert.doesNotMatch(rule.body, /--border-control/);
  });
  for (const selector of filled) {
    it(`${selector} keeps a 1px border drawn with var(--control-edge), so its geometry holds and prefers-contrast: more gives it a line`, () => {
      const rule = all.find((r) => r.selector === selector && /(?:^|[;\s])border:/.test(r.body));
      assert.ok(rule, selector);
      assert.match(borderDecl(rule), /(1px|var\(--control-border-width\)) solid var\(--control-edge\)$/);
      assert.match(rule.body, /background:\s*var\(--(soft-fill|segment-track)\);/);
    });
  }
  it("no other rule in controls.css, surfaces.css or newtab.css uses it", () => {
    const users = all.filter((r) => /var\(--border-control\)/.test(r.body)).map((r) => r.selector);
    // Decision 3 of docs/visual-language-foundation.md removed the border colour change of the weather retry tile on hover: no hover state uses it now.
    const hoverStates = [];
    // Reset grid on the unreadable-grid screen stands alone on the page background and keeps the line: it points --control-edge at --border-control (docs/visual-style-fill.md decision 1).
    // run 65 Task 4 (docs/visual-language-moments.md decision 5): the choice row is a bordered control drawn ahead (its 1px edge is the table's). The ring of its mark is the
    // implementation's choice: the boundary of a radio, which --border-control holds at 4.14:1 (light) and 4.39:1 (dark) on the panel. No screen builds it yet.
    const modalOverlay = [
      ".grid-unreadable .button",
      ".onboarding-wizard__starter-check",
      ".choice-row",
      ".choice-row::before"
    ];
    assert.deepEqual(users.filter((s) => !controlBoundary.includes(s) && !hoverStates.includes(s) && !modalOverlay.includes(s)), []);
  });
  it("tiles have no resting border and no border colour: .chrome-tile and .weather-tile draw their edge with a transparent 1 px outline (decisions 3 and 9)", () => {
    for (const selector of [".chrome-tile", ".weather-tile"]) {
      const rule = all.find((r) => r.selector === selector && /(?:^|[;\s])border:/.test(r.body));
      assert.ok(rule, selector);
      assert.match(borderDecl(rule), /border:\s*0\s*$/);
      assert.match(rule.body, /outline:\s*1px solid transparent;/);
      assert.match(rule.body, /outline-offset:\s*-1px;/);
    }
  });
  it(".chrome-tile is the card with its shadow, and the pressed Edit grid tile is the accent with its icon and edge in --color-on-accent (decision 9)", () => {
    const chrome = all.find((r) => r.selector === ".chrome-tile" && /background:/.test(r.body));
    assert.match(chrome.body, /background:\s*var\(--color-surface-tile\);/);
    assert.match(chrome.body, /box-shadow:\s*var\(--shadow-tile\);/);
    assert.match(chrome.body, /color:\s*var\(--color-text\);/);
    const pressed = all.find((r) => r.selector === '.chrome-tile[aria-pressed="true"]');
    assert.match(pressed.body, /background:\s*var\(--color-accent\);/);
    assert.match(pressed.body, /color:\s*var\(--color-on-accent\);/);
    const edge = all.find((r) => r.selector === '.chrome-tile[aria-pressed="true"]:not(:disabled):not(:focus-visible)');
    assert.match(edge.body, /outline-color:\s*var\(--color-on-accent\);/);
  });
  it("no hover rule of .chrome-tile can repaint the pressed edge: each selector with .chrome-tile and :hover excludes [aria-pressed=\"true\"] (the hover selector is more specific than the pressed edge)", () => {
    const hovers = all.flatMap((r) => r.selector.split(",").map((x) => x.trim()).filter((x) => /\.chrome-tile/.test(x) && /:hover/.test(x)));
    assert.ok(hovers.length >= 2, `${hovers.length} hover selectors of .chrome-tile (the edge rule and the reduced-motion rule)`);
    for (const selector of hovers) assert.match(selector, /:not\(\[aria-pressed="true"\]\)/, selector);
  });
  it("the hint tile keeps its standing dashed edge and takes no hover outline (Ruling 11)", () => {
    const hint = all.find((r) => r.selector === ".city-hint-tile" && /border:/.test(r.body));
    assert.match(hint.body, /border:\s*1px dashed var\(--tile-edge\)/);
    assert.match(hint.body, /background:\s*var\(--color-surface-tile\);/);
    assert.match(hint.body, /box-shadow:\s*var\(--shadow-tile\);/);
    assert.doesNotMatch(hint.body, /outline:/);
    assert.equal(all.filter((r) => /\.city-hint-tile/.test(r.selector) && /:hover/.test(r.selector)).length, 0);
  });
  it(".segmented__option has no divider since run 62 (decision 2: the thumb says where the choice is): no border of any side", () => {
    const option = all.find((r) => r.selector === ".segmented__option");
    assert.doesNotMatch(option.body, /(?:^|[;\s])border[a-z-]*:/);
  });
});

describe("AS-SD-07, 08: the soft included chip holds its contrast in both themes (docs/small-defects.md decision 2)", () => {
  for (const [label, scope, wantText, wantEdge, wantHoverMin] of [["light", light, 13.57, 18.55, 11], ["dark", dark, 10.75, 14.18, 8]]) {
    const rgb = (name) => rgba(token(scope, name)).slice(0, 3);
    it(`${label}: --color-text on --color-fill-soft-strong is ${wantText}:1, --color-text on the card is ${wantEdge}:1 (the edge), the hover fill holds ${wantHoverMin}:1 or more under the text`, () => {
      assert.equal(ratio(rgb("--color-text"), rgb("--color-fill-soft-strong")).toFixed(2), wantText.toFixed(2));
      assert.equal(ratio(rgb("--color-text"), rgb("--color-surface")).toFixed(2), wantEdge.toFixed(2));
      assert.ok(ratio(rgb("--color-text"), rgb("--chip-fill-included-hover")) >= wantHoverMin, `hover ${ratio(rgb("--color-text"), rgb("--chip-fill-included-hover")).toFixed(2)}`);
    });
  }
});

describe("AS-VSF-01, 02, 13: the filled controls hold their contrast in both themes (docs/visual-style-fill.md decisions 2, 3, 11)", () => {
  const PAIRS = [
    ["--color-text", "--color-fill-soft"], ["--color-text", "--color-fill-soft-strong"], ["--color-text", "--chip-fill-included-hover"], ["--color-text", "--segment-thumb"],
    ["--color-text-muted", "--color-fill-soft"], ["--color-danger", "--color-fill-soft"], ["--color-danger", "--color-fill-soft-strong"]
  ];
  const resolve = (scope, name) => {
    const own = scope.includes(`${name}:`) ? token(scope, name) : token(light, name);
    const alias = own.match(/^var\((--[\w-]+)\)$/);
    return alias ? resolve(scope, alias[1]) : rgba(own).slice(0, 3);
  };
  for (const [label, scope] of [["light", light], ["dark", dark]]) {
    it(`${label}: the text of every filled control is at least 4.5:1 on its rest, hover and pressed fill`, () => {
      const bad = PAIRS.map(([fg, bg]) => [fg, bg, ratio(resolve(scope, fg), resolve(scope, bg))]).filter(([, , r]) => r < 4.5);
      assert.deepEqual(bad, []);
    });
    it(`${label}: the red text would fall under 4.5:1 on the shared pressed fill, so a pressed danger button stays one step lighter`, () => {
      assert.ok(ratio(resolve(scope, "--color-danger"), resolve(scope, "--chip-fill-included-hover")) < 4.5);
      const pressed = all68.find((r) => r.selector === ".button--danger:active:not(:disabled)");
      assert.match(pressed.body, /background:\s*var\(--soft-fill-strong\);/);
    });
  }
  const all68 = Object.values(sources).flatMap((css) => rules(css));
});

describe("AS-OSR-04: the starter row stays readable when it is off", () => {
  for (const [label, scope] of [["light", light], ["dark", dark]]) {
    const rgb = (name) => rgba(token(scope, name)).slice(0, 3);
    // Since run 68 (docs/visual-style-fill.md decisions 2 and 9) a row is filled: --color-fill-soft at rest, --color-fill-soft-strong under the pointer.
    for (const row of ["--color-fill-soft", "--color-fill-soft-strong"]) {
      it(`${label}: --color-text-muted on ${row} is at least 4.5:1 (the off label)`, () => {
        const r = ratio(rgb("--color-text-muted"), rgb(row));
        assert.ok(r >= 4.5, r.toFixed(3));
      });
      it(`${label}: --color-border-control on ${row} is at least 3:1 (the check border)`, () => {
        const r = ratio(rgb("--color-border-control"), rgb(row));
        assert.ok(r >= 3, r.toFixed(3));
      });
    }
    it(`${label}: --focus-ring on --color-surface is at least 3:1 (the row focus ring)`, () => {
      const r = ratio(rgb("--focus-ring"), rgb("--color-surface"));
      assert.ok(r >= 3, r.toFixed(3));
    });
  }
  it("the check draws its border with var(--border-control)", () => {
    const all = rules(sources["surfaces.css"]);
    const checks = all.filter((r) => r.selector === ".onboarding-wizard__starter-check");
    assert.ok(checks.length > 0, "the check has a rule");
    assert.ok(checks.some((r) => /(?:^|[;\s])border:[^;]*var\(--border-control\)/.test(r.body)));
  });
});

describe("AS-CT-06: docs name the token", () => {
  const section = (heading) => {
    const start = designSystem.indexOf(heading);
    assert.ok(start >= 0, heading);
    const next = designSystem.indexOf("\n### ", start + heading.length);
    return designSystem.slice(start, next < 0 ? undefined : next);
  };
  it("design-system.md lists --color-border-control", () => {
    assert.match(designSystem, /--color-border-control/);
  });
  for (const heading of ["### `.favorite-input`", "### `.segmented` / `.segmented__option`", "### `.favorite-color-input`"]) {
    it(`${heading} does not use a bare --color-border`, () => {
      assert.doesNotMatch(section(heading).replace(/--color-border-control/g, ""), /--color-border\b/);
    });
  }
  it("the Components lines for those three name the control token", () => {
    for (const heading of ["### `.favorite-input`", "### `.segmented` / `.segmented__option`", "### `.favorite-color-input`"]) {
      assert.match(section(heading), /--color-border-control/, heading);
    }
  });
});

describe("AS-SRP-02/03 starter rows polish contrast", () => {
  // The letter icon is faded by the `opacity` of its unchecked rule (docs/starter-rows-polish.md decision 2): read it from the CSS.
  const letterOpacity = () => {
    const sel = '.onboarding-wizard__starter input[type="checkbox"]:not(:checked) + .onboarding-wizard__starter-surface .onboarding-wizard__starter-icon--letter';
    const found = rules(sources["surfaces.css"]).filter((r) => r.selector === sel);
    assert.equal(found.length, 1, `exactly one rule with selector ${sel} expected in surfaces.css, found ${found.length}`);
    const rule = found[0];
    const m = rule.body.match(/(?:^|[;\s])opacity:\s*([0-9.]+)\s*;/);
    assert.ok(m, `letter opacity rule has no numeric opacity: ${rule.body.trim()}`);
    return Number(m[1]);
  };
  // Glyph and chip are one element faded as a group: both are mixed with the backdrop at alpha.
  const letterRatio = (glyph, chip, backdrop, alpha) => ratio(over([...glyph, alpha], backdrop), over([...chip, alpha], backdrop));
  for (const [label, scope] of [["light", light], ["dark", dark]]) {
    const rgb = (name) => rgba(token(scope, name)).slice(0, 3);
    it(`${label}: --color-text and --color-text-muted on --color-fill-soft-strong are at least 4.5:1 (the hovered label)`, () => {
      for (const name of ["--color-text", "--color-text-muted"]) {
        const r = ratio(rgb(name), rgb("--color-fill-soft-strong"));
        assert.ok(r >= 4.5, `${name} ${r.toFixed(3)}`);
      }
    });
    it(`${label}: --color-border-control on --color-surface is at least 3:1 (the empty check on its own fill)`, () => {
      const r = ratio(rgb("--color-border-control"), rgb("--color-surface"));
      assert.ok(r >= 3, r.toFixed(3));
    });
    it(`${label}: the letter glyph over its chip at the CSS opacity is at least 3:1 on the row`, () => {
      const alpha = letterOpacity();
      const r = letterRatio(rgb("--color-text"), rgb("--color-fill-soft-strong"), rgb("--color-fill-soft"), alpha);
      assert.ok(r >= 3, `alpha ${alpha}: ${r.toFixed(3)}`);
    });
    it(`${label}: the letter glyph over the hovered chip (--chip-fill-included-hover) at the CSS opacity is at least 3:1 on the hovered row`, () => {
      const alpha = letterOpacity();
      const r = letterRatio(rgb("--color-text"), rgb("--chip-fill-included-hover"), rgb("--color-fill-soft-strong"), alpha);
      assert.ok(r >= 3, `alpha ${alpha}: ${r.toFixed(3)}`);
    });
  }
  it("forced colors: CanvasText over a Canvas chip at the CSS opacity is at least 3:1 (black on white and white on black)", () => {
    const alpha = letterOpacity();
    const white = [255, 255, 255];
    const black = [0, 0, 0];
    for (const [text, canvas] of [[black, white], [white, black]]) {
      const r = letterRatio(text, canvas, canvas, alpha);
      assert.ok(r >= 3, `alpha ${alpha} on rgb(${canvas}): ${r.toFixed(3)}`);
    }
  });
  it("doc: alpha 0.4 stays below 3:1 in the light theme (documents why the letter is not faded like the favicon)", () => {
    const rgb = (name) => rgba(token(light, name)).slice(0, 3);
    const r = letterRatio(rgb("--color-text"), rgb("--color-fill-soft-strong"), rgb("--color-fill-soft"), 0.4);
    assert.ok(r < 3, r.toFixed(3));
  });
});

describe("AS-ICB-01 icon backdrop", () => {
  const OFF = '.onboarding-wizard__starter input[type="checkbox"]:not(:checked) + .onboarding-wizard__starter-surface';
  const IMG_OFF = `${OFF} img.onboarding-wizard__starter-icon`;
  const LETTER_OFF = `${OFF} .onboarding-wizard__starter-icon--letter`;
  // The favicon img is faded only by the `opacity` of its unchecked rule (0.4 today). Every starter rule with an `opacity` (except the hidden native input,
  // the letter and the busy surface, which are not the favicon's own fade) is collected: the set must be exactly that one rule, so a late override or a base
  // opacity on the img cannot go unnoticed and a checked row is really at alpha 1.
  const faviconOpacity = () => {
    const OTHER = [LETTER_OFF, '.onboarding-wizard__starter input[type="checkbox"]', `.onboarding-wizard__starter input[type="checkbox"]:disabled + .onboarding-wizard__starter-surface`];
    const found = rules(sources["surfaces.css"]).flatMap((r) => r.selector.split(",").map((s) => ({ selector: s.trim(), body: r.body }))).filter((r) => r.selector.includes("onboarding-wizard__starter") && /(?:^|[;\s])opacity:/.test(r.body) && !OTHER.includes(r.selector));
    // Run 37: the pending favicon img is the chip with the letter's 0.6 (docs/favicon-letter-pending.md), not a favicon; the letter's own contrast is
    // closed by the letter opacity pin (SRP pin 3). So exactly these two rules reach the img, and the favicon's fade is the IMG_OFF rule alone.
    const CHIP_OFF = `${IMG_OFF}[data-icon-check="pending"]`;
    assert.deepEqual(found.map((r) => r.selector).sort(), [IMG_OFF, CHIP_OFF].sort(), `the only opacity rules that can reach the favicon img are ${IMG_OFF} and the pending chip`);
    assert.match(found.find((r) => r.selector === CHIP_OFF).body, /(?:^|[;\s])opacity:\s*0\.6\s*;/, "the pending chip carries the letter's 0.6");
    const m = found.find((r) => r.selector === IMG_OFF).body.match(/(?:^|[;\s])opacity:\s*([0-9.]+)\s*;/);
    assert.ok(m, `no numeric opacity in the rule for ${IMG_OFF}`);
    return Number(m[1]);
  };
  const glyphOverBackdrop = (backdrop, under, alpha) => ratio(over([0, 0, 0, alpha], under), over([...backdrop, alpha], under));
  const row = () => rgba(token(dark, "--color-fill-soft")).slice(0, 3); // the filled row behind the icon (run 68)
  const backdrop = () => rgba(token(dark, "--icon-backdrop")).slice(0, 3);

  it("light: --icon-backdrop is the keyword transparent (rgba() does not parse it, asserted as a string)", () => {
    assert.equal(token(light, "--icon-backdrop"), "transparent");
  });
  it("dark: --icon-backdrop is #efece6, read from the dark token slice", () => {
    assert.equal(token(dark, "--icon-backdrop"), "#efece6");
  });
  it("dark: a black glyph over the backdrop, both blended with the row fill at the unchecked favicon opacity, is at least 3:1", () => {
    const alpha = faviconOpacity();
    const r = glyphOverBackdrop(backdrop(), row(), alpha);
    assert.ok(r >= 3, `alpha ${alpha}: ${r.toFixed(3)}`);
  });
  it("dark: a black glyph over the backdrop in a checked row (alpha 1) is at least 10:1", () => {
    faviconOpacity(); // fails if any opacity rule other than the unchecked one can reach the img, so alpha 1 for a checked row holds
    const r = glyphOverBackdrop(backdrop(), row(), 1);
    assert.ok(r >= 10, r.toFixed(3));
  });
});

describe("AS-FBO-06 icon outline: a quiet ring that still defines a black favicon plate", () => {
  const row = () => rgba(token(dark, "--color-fill-soft")).slice(0, 3); // the filled row behind the icon (run 68)
  const ring = () => rgba(token(dark, "--icon-outline")).slice(0, 3);
  it("light: --icon-outline is the keyword transparent (asserted as a string, rgba() does not parse it)", () => {
    assert.equal(token(light, "--icon-outline"), "transparent");
  });
  it("dark: --icon-outline is #46413a, read from the dark token slice", () => {
    assert.equal(token(dark, "--icon-outline"), "#46413a");
  });
  it("dark: the ring against the filled row is quiet but there: between 1.3:1 and 2.0:1 (computed 1.39; it was 1.67 on the panel before run 68)", () => {
    const r = ratio(ring(), row());
    assert.ok(r >= 1.3 && r <= 2.0, r.toFixed(3));
  });
  it("dark: the ring against a black plate is at least 2.0:1 (computed 2.20), so it defines the plate", () => {
    const r = ratio(ring(), [0, 0, 0]);
    assert.ok(r >= 2.0, r.toFixed(3));
  });
});
