import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { describe, it } from "node:test";

describe("design system wiring", () => {
  it("loads stylesheets in token → control → surface → app order", async () => {
    const html = await readFile(new URL("../src/newtab.html", import.meta.url), "utf8");
    const hrefs = [...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(hrefs, ["design-tokens.css", "controls.css", "surfaces.css", "newtab.css"]);
  });

  it("defines core control tokens", async () => {
    const css = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    assert.match(css, /--control-height:\s*40px;/);
    assert.match(css, /--radius-control:\s*14px;/);
    assert.match(css, /--title-margin-bottom:\s*12px;/);
    assert.match(css, /--control-disabled-opacity:\s*0\.62;/);
  });
});

describe("grid / page chrome tokens (AS-DS-16)", () => {
  it("declares Phase 2 grid and page chrome tokens in design-tokens.css", async () => {
    const css = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    // run 60 (docs/visual-language-foundation.md decision 10): the radius follows the cell and the role
    assert.match(css, /--radius-tile:\s*19px;/);
    assert.match(css, /--radius-drop-highlight:\s*calc\(var\(--radius-tile\) \+ 1px\);/);
    assert.match(css, /--radius-status-chip:\s*20px;/);
    assert.match(css, /--radius-popover:\s*20px;/);
    assert.match(css, /--radius-modal:\s*28px;/);
    assert.match(css, /--radius-wizard-row:\s*13px;/);
    assert.match(css, /--shadow-status:\s*var\(--shadow-popover\);/);
    assert.match(css, /--status-chip-padding-y:\s*10px;/);
    assert.match(css, /--status-chip-padding-x:\s*14px;/);
    assert.match(css, /--status-chip-offset-bottom:\s*16px;/);
    assert.match(css, /--tile-remove-size:\s*24px;/);
    assert.match(css, /--tile-remove-offset:\s*8px;/);
    assert.match(css, /--font-size-weather-primary-cell-64:\s*16px;/);
    assert.match(css, /--font-size-weather-secondary-cell-64:\s*9px;/);
    assert.match(css, /--font-size-weather-primary-cell-56:\s*14px;/);
    assert.match(css, /--font-size-weather-secondary-cell-56:\s*9px;/);
    for (const [name, px] of [["primary-2x2-cell-72", 28], ["secondary-2x2-cell-72", 13], ["primary-2x2-cell-64", 28], ["secondary-2x2-cell-64", 12], ["primary-2x2-cell-56", 26], ["secondary-2x2-cell-56", 12]]) {
      assert.match(css, new RegExp(`--font-size-weather-${name}:\\s*${px}px;`), name);
    }
    assert.match(css, /--line-height-page:\s*1\.45;/);
    assert.match(css, /--space-grid-8:\s*8px;/);
    assert.match(css, /--space-grid-10:\s*10px;/);
    assert.match(css, /--space-grid-12:\s*12px;/);
  });
});

describe("newtab.css typography tokens (AS-DS-15)", () => {
  it("uses design tokens on body, status, and tooltip", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /body \{[^}]*font-family:\s*var\(--font-family\)/s);
    assert.match(css, /body \{[^}]*line-height:\s*var\(--line-height-page\)/s);
    assert.match(css, /\.status \{[^}]*font-size:\s*var\(--font-size-md\)/s);
    assert.match(css, /\.status \{[^}]*line-height:\s*var\(--line-height-body\)/s);
    assert.match(css, /\.desktop-status \{[^}]*font-size:\s*var\(--font-size-md\)/s);
    assert.match(css, /\.desktop-status \{[^}]*line-height:\s*var\(--line-height-body\)/s);
    assert.match(css, /\.tooltip \{[^}]*font-size:\s*var\(--font-size-sm\)/s);
  });
});

describe("newtab.css grid chrome tokens (AS-DS-17)", () => {
  it("uses Phase 2 tokens for radii, shadows, status chip, spacing, and remove badge", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /\.favorite-tile \{[^}]*border-radius:\s*var\(--radius-tile\)/s);
    assert.match(css, /\.chrome-tile \{[^}]*border-radius:\s*var\(--radius-tile\)/s);
    assert.match(css, /\.weather-tile \{[^}]*border-radius:\s*var\(--radius-tile\)/s);
    assert.match(css, /\.city-hint-tile \{[^}]*border-radius:\s*var\(--radius-tile\)/s);
    assert.match(css, /\.desktop-grid > \.drop-highlight \{[^}]*border-radius:\s*var\(--radius-drop-highlight\)/s);
    assert.match(css, /\.desktop-status \{[^}]*border-radius:\s*var\(--radius-status-chip\)/s);
    assert.match(css, /\.desktop-status \{[^}]*box-shadow:\s*var\(--shadow-status\)/s);
    assert.match(css, /\.desktop-status \{[^}]*padding:\s*var\(--status-chip-padding-y\) var\(--status-chip-padding-x\)/s);
    assert.match(css, /\.desktop-status \{[^}]*bottom:\s*var\(--status-chip-offset-bottom\)/s);
    assert.match(css, /\.tooltip \{[^}]*border-radius:\s*var\(--radius-control\)/s);
    assert.match(css, /\.tooltip \{[^}]*box-shadow:\s*var\(--shadow-tooltip\)/s);
    assert.match(css, /\.desktop-grid > \.tile-remove \{[^}]*width:\s*var\(--tile-remove-size\)/s);
    assert.match(css, /\.desktop-grid > \.tile-remove \{[^}]*height:\s*var\(--tile-remove-size\)/s);
    assert.match(css, /\.desktop-grid > \.tile-remove \{[^}]*- var\(--tile-remove-offset\)/s);
    assert.doesNotMatch(css, /border-radius:\s*(?:13|14|15|17|19)px/);
    assert.doesNotMatch(css, /\.desktop-status \{[^}]*padding:\s*10px 14px/s);
    assert.doesNotMatch(css, /\.desktop-status \{[^}]*bottom:\s*16px/s);
    assert.doesNotMatch(css, /\.desktop-status \{[^}]*box-shadow:\s*0 12px 32px/s);
    assert.doesNotMatch(css, /\.tooltip \{[^}]*box-shadow:\s*0 18px 50px/s);
  });
});

describe("overlay control CSS (AS-DS-10)", () => {
  it("uses control-height tokens and forbids legacy magic heights in controls.css", async () => {
    // declarations only: a comment such as "min-height, not height: ..." must not trip the pins below
    const css = (await readFile(new URL("../src/controls.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.match(css, /min-height:\s*var\(--control-height\)/);
    // run 49 (docs/typography-copy.md decision 3): the option grows with a wrapped label, so it has `min-height`, not `height`.
    // `height:` alone also matches inside `min-height:`, so the pins carry a left guard `(?<![-\w])`.
    assert.match(css, /(?<![-\w])min-height:\s*calc\(var\(--control-height\) - 2 \* var\(--control-border-width\)\)/);
    assert.match(css, /\.segmented__option \{[^}]*(?<![-\w])min-height:\s*calc\(var\(--control-height\) - 2 \* var\(--control-border-width\)\)/s);
    assert.doesNotMatch(css, /\.segmented__option \{[^}]*(?<![-\w])height\s*:/si, ".segmented__option has no standalone height (neither height: 38px nor height: calc(...) beside the min-height)");
    assert.doesNotMatch(css, /height:\s*34px/);
    assert.doesNotMatch(css, /min-height:\s*44px/);
    assert.doesNotMatch(css, /\.add-menu__item[^}]*min-height:\s*36px/);
  });

  it("declares .button--danger after .button so the modifier wins the equal-specificity cascade", async () => {
    const css = await readFile(new URL("../src/controls.css", import.meta.url), "utf8");
    const base = css.search(/^\.button \{/m);
    const danger = css.search(/^\.button--danger \{/m);
    assert.ok(base > -1 && danger > base, `.button at ${base}, .button--danger at ${danger}`);
    assert.match(css.slice(danger, css.indexOf("}", danger)), /border-color: var\(--danger\);\s*color: var\(--danger\);/);
  });

  it("keeps vertical padding on suggestion rows so a wrapped city name does not touch the row edges", async () => {
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    const css = await readFile(new URL("../src/controls.css", import.meta.url), "utf8");
    assert.match(tokens, /--list-row-padding-y:\s*8px;/);
    assert.match(css, /\.weather-form__suggestion \{[^}]*padding: var\(--list-row-padding-y\) var\(--control-padding-x\);/s);
  });

  it("modal titles use title-margin-bottom token in surfaces.css", async () => {
    const css = await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
    assert.match(css, /\.desktop-dialog__title\s*\{[^}]*margin:\s*0 0 var\(--title-margin-bottom\)/s);
    assert.match(css, /\.city-modal__title\s*\{[^}]*margin:\s*0 0 var\(--title-margin-bottom\)/s);
  });
});

// Run 49 (docs/typography-copy.md decisions 1 and 2, AS-TYP-01, AS-TYP-02): overlay text is 14 px at the default font size and
// follows the browser's font size (rem); tiles and the cell stay in px. The pins that `body` takes `var(--font-size-md)` and that `html` sets
// no size live in test/newtabSource.test.js (one place, as the spec gives it); the `.segmented__option` min-height pins are the rewritten ones
// of AS-DS-10 above.
describe("typography tokens in rem and the 14 px body (run 49)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  // Every declaration that sets a text size, in whatever form: `font-size`, a `--font-size-*` custom property, and the `font` shorthand
  // (its size is the token before an optional /line-height). The last declaration of a rule may have no `;`.
  const fontSizeDeclarations = (css) => {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const out = [];
    for (const m of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = m[1].trim().replace(/\s+/g, " ");
      for (const d of m[2].matchAll(/(?:^|[;\s])(font-size|--font-size-[\w-]+|font)\s*:\s*([^;]*?)\s*(?:;|$)/gi)) out.push({ selector, property: d[1].toLowerCase(), value: d[2] });
    }
    return out;
  };
  // `15px`, `15px !important`, `calc(15px + 0px)`, `600 15px/1.2 system-ui` all hold a px length
  const usesPx = (value) => /\d\s*px\b/i.test(value);

  it("the px detector finds a size in every form it can be written in (so the tests below cannot be walked around)", () => {
    const sample = [
      ".last { color: red; font-size: 15px }", // no terminating semicolon
      ".important { font-size: 15px !important; }",
      ".calc { font-size: calc(15px + 0px); }",
      ".shorthand { font: 600 15px/1.2 system-ui; }",
      ".custom { --font-size-big: 21px; }",
      ".upper { font-size: 15PX; }",
      ".upperprop { FONT-SIZE: 15px; }", // CSS property names are case-insensitive
      ".rem { font-size: 0.9rem; }",
      ".token { font-size: var(--font-size-md) }",
      ".inherit { font: inherit; }",
      "/* .comment { font-size: 99px; } */"
    ].join("\n");
    const found = fontSizeDeclarations(sample);
    assert.deepEqual(found.filter((d) => usesPx(d.value)).map((d) => d.selector), [".last", ".important", ".calc", ".shorthand", ".custom", ".upper", ".upperprop"]);
    assert.deepEqual(found.filter((d) => !usesPx(d.value)).map((d) => d.selector), [".rem", ".token", ".inherit"]);
  });

  it("declares the four overlay sizes in rem: xs 0.75, sm 0.8125, md 0.875, title 1.125 (12, 13, 14 and 18 px at 16 px)", async () => {
    const css = await read("design-tokens.css");
    assert.match(css, /--font-size-xs:\s*0\.75rem;/);
    assert.match(css, /--font-size-sm:\s*0\.8125rem;/);
    assert.match(css, /--font-size-md:\s*0\.875rem;/);
    assert.match(css, /--font-size-title:\s*1\.125rem;/);
    assert.doesNotMatch(css, /--font-size-(?:xs|sm|md|title):\s*[\d.]+px/);
  });

  it("no font size in design-tokens.css, controls.css or surfaces.css is in px, except the weather tile tokens and the starter icon letter", async () => {
    const px = [];
    for (const file of ["design-tokens.css", "controls.css", "surfaces.css"]) {
      for (const d of fontSizeDeclarations(await read(file))) {
        if (!usesPx(d.value)) continue;
        const weatherToken = file === "design-tokens.css" && /^--font-size-weather-/.test(d.property);
        const starterLetter = file === "surfaces.css" && d.selector === ".onboarding-wizard__starter-icon--letter";
        if (!weatherToken && !starterLetter) px.push(`${file}: ${d.selector} { ${d.property}: ${d.value} }`);
      }
    }
    assert.deepEqual(px, [], "overlay text follows the browser font size");
  });

  it("the two literal sizes of surfaces.css use tokens: the starter label --font-size-sm, the city field hint --font-size-xs", async () => {
    const css = await read("surfaces.css");
    assert.match(css, /\.onboarding-wizard__starter-label \{[^}]*font-size:\s*var\(--font-size-sm\);/s);
    assert.match(css, /\.city-field__hint \{[^}]*font-size:\s*var\(--font-size-xs\);/s);
  });

  it("the tooltip, the page status chip and the page-level error text size themselves with tokens only, so they scale with the font (Ruling of decision 2)", async () => {
    const rules = fontSizeDeclarations(await read("newtab.css")).filter((d) => d.property === "font-size");
    const sizeOf = (selector) => rules.filter((d) => d.selector.split(",").map((x) => x.trim()).includes(selector));
    for (const [selector, token] of [[".tooltip", "--font-size-sm"], [".desktop-status", "--font-size-md"], [".status", "--font-size-md"]]) {
      const found = sizeOf(selector);
      assert.ok(found.length > 0, `${selector} sets a font-size`);
      for (const d of found) assert.equal(d.value, `var(${token})`, `${selector} font-size`);
    }
  });

  it("the starter icon letter stays in px (12 px in a fixed 22 px box) and so do the weather tile tokens", async () => {
    const surfaces = await read("surfaces.css");
    assert.match(surfaces, /\.onboarding-wizard__starter-icon--letter \{[^}]*font-size:\s*12px;/s);
    const tokens = await read("design-tokens.css");
    for (const name of ["primary-cell-64", "secondary-cell-64", "primary-cell-56", "secondary-cell-56", "primary-2x2-cell-72", "secondary-2x2-cell-72", "primary-2x2-cell-64", "secondary-2x2-cell-64", "primary-2x2-cell-56", "secondary-2x2-cell-56"]) {
      assert.match(tokens, new RegExp(`--font-size-weather-${name}:\\s*\\d+px;`), name);
    }
  });

  it("tile text keeps explicit px sizes in newtab.css (it never inherits the body size)", async () => {
    const css = await read("newtab.css");
    const tile = fontSizeDeclarations(css).filter((d) => d.property === "font-size" && usesPx(d.value));
    assert.ok(tile.length >= 10, `newtab.css still sizes tile text in px (${tile.length} declarations)`);
    assert.match(css, /\.favorite-letter[^{}]*\{[^}]*font-size:\s*15px;/s);
    assert.match(css, /\.city-hint-tile \{[^}]*font-size:\s*13px;/s);
  });
});

// Run 60 (docs/visual-language-foundation.md decisions 1, 4, 5, 8, 10, 11; AS-VLF-01, AS-VLF-12).
describe("visual language tokens (run 60)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const split = (css) => {
    const start = css.indexOf("@media (prefers-color-scheme: dark)");
    const end = css.indexOf("\n}\n", start);
    return { light: css.slice(0, start), dark: css.slice(start, end) };
  };
  const declared = (scope, name) => [...scope.matchAll(new RegExp(`${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());

  // The table of decision 1 and the tone and fill tables: [light, dark], every row has two different values, so each is declared in its own block.
  const TABLE = {
    "--color-bg": ["#f3f1ed", "#151310"],
    "--color-surface": ["#ffffff", "#25221d"],
    "--color-text": ["#15130f", "#f5f2ec"],
    "--color-text-muted": ["#625d55", "#a9a297"],
    "--color-border": ["#e2ded6", "#38342d"],
    "--color-border-control": ["#827c72", "#8d867a"],
    "--color-primary": ["#15130f", "#f5f2ec"],
    "--color-primary-hover": ["#34302a", "#dcd8d0"],
    "--color-on-primary": ["#ffffff", "#151310"],
    "--color-danger": ["#b3261e", "#ff8f85"],
    "--color-fill-soft": ["#ece9e3", "#2f2b25"],
    "--color-fill-soft-strong": ["#e0dcd4", "#3a362f"],
    "--color-fill-quiet": ["#e8e5df", "#1e1b17"],
    "--focus-ring": ["#15130f", "#f5f2ec"],
    "--soft-ring": ["rgb(21 19 15 / 55%)", "rgb(245 242 236 / 60%)"],
    "--icon-backdrop": ["transparent", "#efece6"],
    "--icon-outline": ["transparent", "#46413a"],
    "--letter-fill": ["rgb(0 0 0 / 6%)", "rgb(255 255 255 / 12%)"],
    "--shadow-tile": ["var(--shadow-tile-near), var(--shadow-tile-far)", "none"],
    "--tile-fill-lightness": ["88%", "24%"],
    "--tile-fill-saturation": ["0.85", "0.45"],
    "--chip-fill-lightness": ["86%", "30%"],
    "--chip-fill-saturation": ["0.85", "0.4"],
    "--tone-green": ["#cfeccd", "#26402a"],
    "--tone-yellow": ["#f8e9a6", "#4a4018"],
    "--tone-orange": ["#fbd7b0", "#4d3218"],
    "--tone-red": ["#f9c9c4", "#522622"],
    "--tone-purple": ["#e4d3f5", "#3b2a52"],
    "--tone-maroon": ["#e3b4ba", "#5c1f29"],
    "--tone-rain-1": ["#e3edfc", "#1b2940"],
    "--tone-rain-2": ["#cfe0fa", "#1f3354"],
    "--tone-rain-3": ["#bcd3f7", "#213a63"],
    "--tone-rain-4": ["#a8c5f4", "#264476"],
    "--tone-rain-5": ["#93b7f0", "#2a4d85"]
  };
  const SAME = {
    "--color-accent": "#f2ce3c",
    "--color-on-accent": "#15130f",
    // run 65, decision 4: the hover and the pressed fill of .button--accent, the same in both themes (10.55:1 and 8.91:1 with --color-on-accent)
    "--color-accent-hover": "#e6c02f",
    "--color-accent-pressed": "#d6b01c",
    "--color-text-on-fill": "color-mix(in srgb, var(--color-text-muted) 50%, var(--color-text))",
    "--tile-edge": "color-mix(in srgb, var(--color-text) 60%, transparent)",
    // run 61, Ruling 13: the two layers of the resting tile shadow are tokens, declared once; the dark theme sets --shadow-tile to none and lists the ring alone
    "--shadow-tile-near": "0 1px 2px rgb(60 50 30 / 8%)",
    "--shadow-tile-far": "0 6px 18px rgb(60 50 30 / 10%)",
    "--radius-pill": "999px"
  };

  it("every token of the table of decision 1 and of the tone and fill tables has its light and its dark value", async () => {
    const { light, dark } = split(strip(await read("design-tokens.css")));
    for (const [name, [l, d]] of Object.entries(TABLE)) {
      assert.deepEqual(declared(light, name), [l], `${name} light`);
      assert.notEqual(d, l, `${name}: the table row has two different values`);
      assert.deepEqual(declared(dark, name), [d], `${name} dark`);
    }
  });

  it("the accent, the on-accent colour, the fill text and the tile edge are one expression in both themes (declared once, in :root)", async () => {
    const { light, dark } = split(strip(await read("design-tokens.css")));
    for (const [name, value] of Object.entries(SAME)) {
      assert.deepEqual(declared(light, name), [value], name);
      assert.deepEqual(declared(dark, name), [], `${name} is not redeclared in the dark block`);
    }
    assert.deepEqual(declared(light, "--focus"), ["rgb(0 0 0 / 24%)"]);
    assert.deepEqual(declared(dark, "--focus"), ["rgb(255 255 255 / 28%)"]);
  });

  it("--shadow-tile resolves to the two layers of decision 9 of run 62 (8 % and 10 %; the layers are tokens, declared once)", async () => {
    const { light, dark } = split(strip(await read("design-tokens.css")));
    const near = declared(light, "--shadow-tile-near")[0];
    const far = declared(light, "--shadow-tile-far")[0];
    assert.equal(declared(light, "--shadow-tile")[0].replace("var(--shadow-tile-near)", near).replace("var(--shadow-tile-far)", far), "0 1px 2px rgb(60 50 30 / 8%), 0 6px 18px rgb(60 50 30 / 10%)");
    assert.deepEqual(declared(dark, "--shadow-tile"), ["none"]);
  });

  it("the legacy aliases keep pointing at the semantic names", async () => {
    const css = strip(await read("design-tokens.css"));
    for (const [alias, name] of [["--bg", "--color-bg"], ["--panel", "--color-surface"], ["--text", "--color-text"], ["--muted", "--color-text-muted"], ["--border", "--color-border"], ["--border-control", "--color-border-control"], ["--primary", "--color-primary"], ["--primary-hover", "--color-primary-hover"], ["--primary-contrast", "--color-on-primary"], ["--danger", "--color-danger"], ["--soft-fill", "--color-fill-soft"], ["--soft-fill-strong", "--color-fill-soft-strong"]]) {
      assert.match(css, new RegExp(`${alias}:\\s*var\\(${name}\\);`), alias);
    }
  });

  it("the overlay shadows and the backdrop keep their values of the base (decision 1)", async () => {
    const css = strip(await read("design-tokens.css"));
    assert.match(css, /--surface-backdrop:\s*rgb\(0 0 0 \/ 50%\);/);
    assert.match(css, /--shadow-modal:\s*0 24px 70px rgb\(0 0 0 \/ 32%\);/);
    assert.match(css, /--shadow-popover:\s*0 12px 32px rgb\(0 0 0 \/ 18%\);/);
    assert.match(css, /--shadow-tooltip:\s*0 18px 50px rgb\(0 0 0 \/ 10%\);/);
    assert.match(css, /--shadow-status:\s*var\(--shadow-popover\);/);
  });

  it("the tile radius follows the cell: 15, 17 and 19 px under three :root[data-cell] rules, the default is 19 px", async () => {
    const css = strip(await read("design-tokens.css"));
    for (const [cell, px] of [["56", "15"], ["64", "17"], ["72", "19"]]) {
      assert.match(css, new RegExp(`:root\\[data-cell="${cell}"\\]\\s*\\{\\s*--radius-tile:\\s*${px}px;\\s*\\}`), `data-cell ${cell}`);
    }
    assert.match(css, /--radius-tile:\s*19px;/);
    assert.match(css, /--radius-drop-highlight:\s*calc\(var\(--radius-tile\) \+ 1px\);/);
  });

  it("the radius literals of a tile (15, 17, 19 px and the old 13 and 14 px) live only in design-tokens.css, never in a border-radius of the other sheets", async () => {
    for (const file of ["newtab.css", "surfaces.css", "controls.css"]) {
      const css = strip(await read(file));
      assert.doesNotMatch(css, /border-radius:\s*(?:13|14|15|17|19)px/, file);
    }
    const tokens = strip(await read("design-tokens.css"));
    assert.match(tokens, /--radius-wizard-row:\s*13px;/, "--radius-wizard-row is declared as 13px");
  });

  it("the first-run wizard rows take --radius-wizard-row, not --radius-tile, and keep the ordinary arc (L0-01)", async () => {
    const css = strip(await read("surfaces.css"));
    const rule = css.match(/\.onboarding-wizard__starter-surface \{[^}]*\}/)[0];
    assert.match(rule, /border-radius:\s*var\(--radius-wizard-row\);/);
    assert.doesNotMatch(rule, /--radius-tile|corner-shape/);
  });

  it("one @supports (corner-shape: squircle) block per sheet lists the tiles, the highlight, the dialog cards and the popovers, and no control (decision 11)", async () => {
    const block = (css) => css.match(/@supports \(corner-shape: squircle\) \{([\s\S]*?)\n\}\n/);
    const selectors = (css) => block(css)[1].match(/([^{}]+)\{/)[1].split(",").map((x) => x.trim()).sort();
    const grid = strip(await read("newtab.css"));
    const surfaces = strip(await read("surfaces.css"));
    assert.equal([...grid.matchAll(/@supports \(corner-shape: squircle\)/g)].length, 1);
    assert.equal([...surfaces.matchAll(/@supports \(corner-shape: squircle\)/g)].length, 1);
    assert.deepEqual(selectors(grid), [".chrome-tile", ".city-hint-tile", ".desktop-grid > .drop-highlight", ".favorite-tile", ".weather-tile"]);
    assert.deepEqual(selectors(surfaces), [".add-menu", ".city-modal__dialog", ".desktop-dialog", ".weather-form__suggestions"]);
    assert.match(block(grid)[1], /corner-shape:\s*squircle;/);
    assert.match(block(surfaces)[1], /corner-shape:\s*squircle;/);
    assert.doesNotMatch(strip(await read("controls.css")), /corner-shape/);
    assert.doesNotMatch(surfaces.replace(block(surfaces)[0], ""), /corner-shape/);
    assert.doesNotMatch(grid.replace(block(grid)[0], ""), /corner-shape/);
  });
});

// Run 61 (docs/visual-language-font-glow.md decision 1, AS-VLG-01, AS-VLG-03, AS-VLG-04): the vendored font Onest. The sizes and the unicode ranges are literals of the
// spec (K11 and the Google Fonts CSS for family=Onest:wght@100..900), not read from the files under test.
describe("the vendored font Onest (run 61)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const FILES = [
    { file: "onest-cyrillic-ext.woff2", bytes: 10504, range: "U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F" },
    { file: "onest-cyrillic.woff2", bytes: 15828, range: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
    { file: "onest-latin-ext.woff2", bytes: 28428, range: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" },
    { file: "onest-latin.woff2", bytes: 33808, range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }
  ];
  const faces = (css) => [...strip(css).matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  const prop = (body, name) => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();

  it("src/fonts holds the four files of K11 with their byte sizes and the OFL text", async () => {
    for (const { file, bytes } of FILES) assert.equal((await stat(new URL(`../src/fonts/${file}`, import.meta.url))).size, bytes, file);
    assert.equal((await stat(new URL("../src/fonts/OFL.txt", import.meta.url))).size, 4384);
    assert.match(await read("fonts/OFL.txt"), /SIL OPEN FONT LICENSE Version 1\.1/i);
    assert.match(await read("fonts/OFL.txt"), /Copyright 2021 The Onest Project Authors/);
  });

  it("design-tokens.css declares four @font-face rules, one per subset, each with the unicode-range of Google's CSS", async () => {
    const css = await read("design-tokens.css");
    const found = faces(css);
    assert.equal(found.length, 4, "exactly four @font-face rules");
    for (const { file, range } of FILES) {
      const rules = found.filter((body) => body.includes(`url("./fonts/${file}")`));
      assert.equal(rules.length, 1, `${file} is declared once`);
      assert.equal(prop(rules[0], "unicode-range"), range, `${file} range`);
      assert.equal(prop(rules[0], "font-family"), '"Onest"');
      assert.equal(prop(rules[0], "font-style"), "normal");
      assert.equal(prop(rules[0], "font-weight"), "100 900", "the whole weight axis of the variable file");
      assert.equal(prop(rules[0], "font-display"), "block", "block, never swap: no flash of the system font (Ruling 2)");
      assert.match(prop(rules[0], "src"), /^url\("\.\/fonts\/onest-[a-z-]+\.woff2"\) format\("woff2"\)$/);
    }
  });

  it("every url() in every sheet is a file of the package or an inline svg: nothing is remote", async () => {
    for (const sheet of ["design-tokens.css", "controls.css", "surfaces.css", "newtab.css"]) {
      // a quoted data URI is one target: its own inner url(%23n) (the grain tile's filter reference) is part of the image, not a request
      const targets = [...strip(await read(sheet)).matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
      for (const target of targets) assert.ok(target.startsWith("./fonts/") || target.startsWith("data:image/svg+xml"), `${sheet}: ${target.slice(0, 40)}`);
    }
    for (const sheet of ["controls.css", "surfaces.css", "newtab.css"]) assert.doesNotMatch(strip(await read(sheet)), /@font-face|@import/, sheet);
    // the only address in the tokens is the SVG namespace of the grain tile (an identifier inside a data URI, never requested)
    assert.doesNotMatch(strip(await read("design-tokens.css")).replace(/xmlns='http:\/\/www\.w3\.org\/2000\/svg'/g, ""), /@import|https?:\/\//);
  });

  it("--font-family starts with Onest and keeps the system stack behind it; --font-numeric is tabular-nums and body uses it; the weather values use the ordinary digits of --font-numeric-weather", async () => {
    const tokens = strip(await read("design-tokens.css"));
    assert.match(tokens, /--font-family:\s*"Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;/);
    assert.match(tokens, /--font-numeric:\s*tabular-nums;/);
    const app = strip(await read("newtab.css"));
    const body = [...app.matchAll(/(?:^|\})\s*body\s*\{([^}]*)\}/g)].map((m) => m[1]).join("\n");
    assert.match(body, /font-family:\s*var\(--font-family\);/);
    assert.match(body, /font-variant-numeric:\s*var\(--font-numeric\);/);
    // run 64, decision 3 (K4): the values of all four weather tiles have ordinary digits, through one token with one user; no other rule sets font-variant-numeric
    assert.match(tokens, /--font-numeric-weather:\s*normal;/);
    assert.doesNotMatch(tokens, /--font-numeric-air-quality/, "the exception of the air quality tile is replaced by the weather token");
    const numericRules = [];
    for (const sheet of ["controls.css", "surfaces.css", "newtab.css"]) for (const m of strip(await read(sheet)).matchAll(/([^{}]+)\{([^{}]*font-variant-numeric:[^{}]*)\}/g)) numericRules.push(`${m[1].trim()} { ${/font-variant-numeric:\s*([^;]+);/.exec(m[2])[1].trim()} }`);
    assert.deepEqual(numericRules.sort(), [".weather-tile__values { var(--font-numeric-weather) }", "body { var(--font-numeric) }"]);
    for (const sheet of ["controls.css", "surfaces.css", "newtab.css"]) {
      const families = [...strip(await read(sheet)).matchAll(/font-family:\s*([^;]+);/g)].map((m) => m[1].trim());
      for (const f of families) assert.equal(f, "var(--font-family)", `${sheet}: no second family`);
    }
  });

  it("newtab.html preloads only the latin file, as a font, crossorigin, before the stylesheets", async () => {
    const html = await read("newtab.html");
    const links = [...html.matchAll(/<link[^>]*rel="preload"[^>]*>/g)].map((m) => m[0]);
    assert.equal(links.length, 1, "one preload link");
    assert.match(links[0], /as="font"/);
    assert.match(links[0], /type="font\/woff2"/);
    assert.match(links[0], /\bcrossorigin\b/);
    assert.match(links[0], /href="\.\/fonts\/onest-latin\.woff2"/);
    assert.ok(html.indexOf(links[0]) < html.indexOf('<link rel="stylesheet"'), "before the first stylesheet");
    assert.doesNotMatch(html, /https?:\/\//, "no remote address in the page");
  });
  it("the segmented option's side padding follows the browser font: 8 px at 16, 6 at 20, 4 from 24 (run 61 fix round)", async () => {
    const css = strip(await read("controls.css"));
    const rule = /\.segmented__option \{([^}]*)\}/.exec(css)[1];
    assert.match(rule, /padding:\s*4px clamp\(4px, calc\(16px - 0\.5rem\), 8px\);/);
    const f = (rem) => Math.min(8, Math.max(4, 16 - 0.5 * rem));
    assert.deepEqual([16, 20, 24, 32].map(f), [8, 6, 4, 4]);
  });
});

describe("the icon stroke token (run 61, decision 5, AS-VLG-15)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

  it("design-tokens.css declares --icon-stroke: 2 and --icon-stroke-lg: 1.5 as unitless numbers", async () => {
    const tokens = strip(await read("design-tokens.css"));
    assert.match(tokens, /--icon-stroke:\s*2;/);
    assert.match(tokens, /--icon-stroke-lg:\s*1\.5;/);
  });

  it("newtab.css sets the stroke of an icon from the tokens: .icon svg and .icon--lg svg", async () => {
    const app = strip(await read("newtab.css"));
    assert.match(app, /\.icon svg \{[^}]*stroke-width:\s*var\(--icon-stroke\);/);
    assert.match(app, /\.icon--lg svg \{[^}]*stroke-width:\s*var\(--icon-stroke-lg\);/);
    // Both rules have the same specificity: the large one wins only by standing later.
    assert.ok(app.indexOf(".icon--lg svg {") > app.indexOf(".icon svg {"), ".icon--lg svg must come after .icon svg");
  });

  it("no sheet sets a literal stroke-width on an icon", async () => {
    for (const sheet of ["controls.css", "surfaces.css", "newtab.css"]) {
      for (const m of strip(await read(sheet)).matchAll(/stroke-width:\s*([^;]+);/g)) {
        assert.match(m[1].trim(), /^var\(--icon-stroke(-lg)?\)$/, `${sheet}: ${m[0]}`);
      }
    }
  });
});

describe("the page glow and grain tokens (run 61, decisions 3 and 4, AS-VLG-09 to 13)", () => {
  const read = async () => (await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  // the body of the first rule whose selector is exactly `selector` (the :root block of the light theme) and of the same rule inside a media query
  const rootBlock = (css) => /:root \{([\s\S]*?)\n\}/.exec(css)[1];
  const darkBlock = (css) => /@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\n  \}/.exec(css)[1];
  const moreBlock = (css) => /@media \(prefers-contrast: more\) \{\s*:root \{([\s\S]*?)\}/.exec(css)?.[1] ?? "";

  it("declares the switch, the strengths, the four hues and the images in the light theme", async () => {
    const root = rootBlock(await read());
    assert.match(root, /--page-texture:\s*1;/);
    assert.match(root, /--page-glow-strength:\s*0\.35;/);
    assert.match(root, /--page-glow-cool:\s*#96b4ff;/);
    assert.match(root, /--page-glow-violet:\s*#cdb9f5;/);
    assert.match(root, /--page-glow-warm:\s*#f7d650;/);
    assert.match(root, /--page-glow-peach:\s*#fabe96;/);
    assert.match(root, /--page-grain-strength:\s*0\.035;/);
    assert.match(root, /--page-glow-image:/);
    assert.match(root, /--page-grain-image:/);
    assert.match(root, /--page-grain-mask:/);
  });

  it("the dark theme keeps the hues and dims the glow to 0.35 * 0.42 = 0.147; its grain starts at 0.05", async () => {
    const dark = darkBlock(await read());
    assert.match(dark, /--page-glow-strength:\s*0\.147;/);
    assert.match(dark, /--page-grain-strength:\s*0\.05;/);
    assert.doesNotMatch(dark, /--page-glow-(cool|violet|warm|peach):/, "the hues are the same in both themes");
  });

  it("the grain strength stays at or under the ceiling of decision 4 (0.035 light, 0.05 dark): design review may only lower it", async () => {
    const css = await read();
    const light = parseFloat(/--page-grain-strength:\s*([\d.]+);/.exec(rootBlock(css))[1]);
    const dark = parseFloat(/--page-grain-strength:\s*([\d.]+);/.exec(darkBlock(css))[1]);
    assert.ok(light > 0 && light <= 0.035, `light ${light}`);
    assert.ok(dark > 0 && dark <= 0.05, `dark ${dark}`);
  });

  it("the glow is four radial gradients on the mockup geometry whose colours come from the hue tokens through color-mix", async () => {
    const root = rootBlock(await read());
    const image = /--page-glow-image:([\s\S]*?);\s*--/.exec(root)[1].replace(/\s+/g, " ");
    assert.equal((image.match(/radial-gradient\(/g) ?? []).length, 4);
    assert.match(image, /radial-gradient\(60vmax 46vmax at 0% 0%, color-mix\(in srgb, var\(--page-glow-cool\) 85%, transparent\), transparent 62%\)/);
    assert.match(image, /radial-gradient\(40vmax 30vmax at 22% 0%, color-mix\(in srgb, var\(--page-glow-violet\) 55%, transparent\), transparent 65%\)/);
    assert.match(image, /radial-gradient\(62vmax 48vmax at 100% 100%, color-mix\(in srgb, var\(--page-glow-warm\) 90%, transparent\), transparent 62%\)/);
    assert.match(image, /radial-gradient\(40vmax 30vmax at 76% 100%, color-mix\(in srgb, var\(--page-glow-peach\) 50%, transparent\), transparent 66%\)/);
  });

  it("the grain is the 220 px fractal noise tile of the mockup as an inline data URI (no network, no image file)", async () => {
    const root = rootBlock(await read());
    const image = /--page-grain-image:\s*(url\([^;]*\));/.exec(root)[1];
    assert.match(image, /^url\("data:image\/svg\+xml,/);
    assert.match(image, /width='220'/);
    assert.match(image, /height='220'/);
    assert.match(image, /feTurbulence type='fractalNoise' baseFrequency='\.9' numOctaves='2' stitchTiles='stitch'/);
    assert.match(image, /feColorMatrix values='0 0 0 0 \.5  0 0 0 0 \.5  0 0 0 0 \.5  0 0 0 \.9 0'/);
    assert.doesNotMatch(image, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/, "the only address in the tile is the SVG namespace");
  });

  it("the grain mask is the same four ellipses in black at the same alphas, so the grain exists only where the glow does", async () => {
    const root = rootBlock(await read());
    const mask = /--page-grain-mask:([\s\S]*?);\s*(?:--|$)/.exec(root)[1].replace(/\s+/g, " ");
    assert.equal((mask.match(/radial-gradient\(/g) ?? []).length, 4);
    assert.match(mask, /radial-gradient\(60vmax 46vmax at 0% 0%, rgb\(0 0 0 \/ 85%\), transparent 62%\)/);
    assert.match(mask, /radial-gradient\(40vmax 30vmax at 22% 0%, rgb\(0 0 0 \/ 55%\), transparent 65%\)/);
    assert.match(mask, /radial-gradient\(62vmax 48vmax at 100% 100%, rgb\(0 0 0 \/ 90%\), transparent 62%\)/);
    assert.match(mask, /radial-gradient\(40vmax 30vmax at 76% 100%, rgb\(0 0 0 \/ 50%\), transparent 66%\)/);
  });

  it("prefers-contrast: more switches the page texture off in the tokens file, and it is the only token that block sets", async () => {
    const more = moreBlock(await read());
    assert.match(more, /--page-texture:\s*0;/);
    assert.equal((more.match(/--[\w-]+:/g) ?? []).length, 1, more);
  });

  it("no token of the page texture is set to a remote address", async () => {
    const css = await read();
    for (const m of css.matchAll(/--page-[\w-]+:[^;]*;/g)) assert.doesNotMatch(m[0].replace(/xmlns='http:\/\/www\.w3\.org\/2000\/svg'/g, ""), /https?:\/\//, m[0].slice(0, 60));
  });
});

describe("the wallpaper tokens (run 65, decision 1, AS-VLM-01, 07)", () => {
  const read = async () => (await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const rootBlock = (css) => /:root \{([\s\S]*?)\n\}/.exec(css)[1];
  const darkBlock = (css) => /@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\n  \}/.exec(css)[1];

  it("the light theme declares the strength 0.95, the grain 0.05, the fade 400ms and the shadow of the wizard card", async () => {
    const root = rootBlock(await read());
    assert.match(root, /--page-wallpaper-strength:\s*0\.95;/);
    assert.match(root, /--page-wallpaper-grain-strength:\s*0\.05;/);
    assert.match(root, /--page-wallpaper-fade:\s*400ms;/);
    assert.match(root, /--shadow-moment:\s*0 24px 70px rgb\(60 50 30 \/ 18%\);/);
  });

  it("the dark theme dims the wallpaper to 0.4, raises its grain to 0.07 and has no shadow on the card (the fill shows the height)", async () => {
    const dark = darkBlock(await read());
    assert.match(dark, /--page-wallpaper-strength:\s*0\.4;/);
    assert.match(dark, /--page-wallpaper-grain-strength:\s*0\.07;/);
    assert.match(dark, /--shadow-moment:\s*none;/);
    assert.doesNotMatch(dark, /--page-wallpaper-fade:|--page-wallpaper-image:/, "the fade and the image are the same in both themes");
  });

  it("the wallpaper image is the four radial gradients of decision 1 on the four hue tokens of run 61, opaque to transparent, with no colour or address of its own", async () => {
    const root = rootBlock(await read());
    const image = /--page-wallpaper-image:([\s\S]*?);\s*--/.exec(root)[1].replace(/\s+/g, " ");
    assert.equal((image.match(/radial-gradient\(/g) ?? []).length, 4);
    assert.match(image, /radial-gradient\(80vmax 70vmax at 0% 10%, var\(--page-glow-cool\), transparent 68%\)/);
    assert.match(image, /radial-gradient\(60vmax 50vmax at 30% -10%, var\(--page-glow-violet\), transparent 70%\)/);
    assert.match(image, /radial-gradient\(70vmax 60vmax at 100% 65%, var\(--page-glow-warm\), transparent 68%\)/);
    assert.match(image, /radial-gradient\(70vmax 46vmax at 62% 112%, var\(--page-glow-peach\), transparent 70%\)/);
    assert.doesNotMatch(image, /#[0-9a-f]{3,8}\b|rgba?\(|url\(|https?:/i);
  });

  it("the ceilings of run 61 stay the contract of the ordinary page: glow 0.35 and 0.147, grain 0.035 and 0.05, and the wallpaper's own values are new tokens", async () => {
    const css = await read();
    assert.match(rootBlock(css), /--page-glow-strength:\s*0\.35;/);
    assert.match(rootBlock(css), /--page-grain-strength:\s*0\.035;/);
    assert.match(darkBlock(css), /--page-glow-strength:\s*0\.147;/);
    assert.match(darkBlock(css), /--page-grain-strength:\s*0\.05;/);
  });

  it("prefers-contrast: more still sets one token only, --page-texture 0, which switches the wallpaper off too (it is multiplied into both layers)", async () => {
    const more = /@media \(prefers-contrast: more\) \{\s*:root \{([\s\S]*?)\}/.exec(await read())?.[1] ?? "";
    assert.match(more, /--page-texture:\s*0;/);
    assert.equal((more.match(/--[\w-]+:/g) ?? []).length, 1, more);
  });
});

describe("the waiting ring tokens (run 65, decision 3, AS-VLM-08, 10)", () => {
  const read = async () => (await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const rootBlock = (css) => /:root \{([\s\S]*?)\n\}/.exec(css)[1];
  const darkBlock = (css) => /@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\n  \}/.exec(css)[1];

  it("--wait-ring-image is one conic gradient of the six hues of decision 3 and back to the first, the same in both themes", async () => {
    const css = await read();
    const image = /--wait-ring-image:([\s\S]*?);\s*--/.exec(rootBlock(css))?.[1].replace(/\s+/g, " ").trim();
    assert.equal(image, "conic-gradient(#f2c21a, #f58a4b, #e86fc0, #9a7bf0, #5c8dff, #35b98f, #f2c21a)");
    assert.doesNotMatch(darkBlock(css), /--wait-ring-/, "the ring is the same in the dark theme");
  });

  it("--wait-ring-mask is a radial gradient: transparent to 58 %, solid from 72 to 88 %, transparent at the rim", async () => {
    const mask = /--wait-ring-mask:([\s\S]*?);\s*--/.exec(rootBlock(await read()))?.[1].replace(/\s+/g, " ").trim();
    assert.equal(mask, "radial-gradient(circle closest-side, transparent 58%, #000 72%, #000 88%, transparent 100%)");
  });
});

describe("the wizard chip tokens (run 61, decision 10, AS-VLG-19)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const darkStart = (css) => css.indexOf("@media (prefers-color-scheme: dark)");
  const declared = (scope, name) => [...scope.matchAll(new RegExp(`${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());

  it("--wizard-chip-fill and --wizard-chip-fill-hover: the light values are the soft fills as before, the dark values move off --soft-fill", async () => {
    const css = strip(await read("design-tokens.css"));
    const dark = css.slice(darkStart(css), css.indexOf("\n}\n", darkStart(css)));
    const light = css.slice(0, darkStart(css));
    assert.deepEqual(declared(light, "--wizard-chip-fill"), ["var(--soft-fill)"]);
    assert.deepEqual(declared(light, "--wizard-chip-fill-hover"), ["var(--soft-fill-strong)"]);
    assert.deepEqual(declared(dark, "--wizard-chip-fill"), ["var(--soft-fill-strong)"]);
    assert.deepEqual(declared(dark, "--wizard-chip-fill-hover"), ["#46413a"]);
  });

  it("the starter letter and the pending chip are painted with the two tokens, at rest and on a hovered row; no chip rule keeps --soft-fill", async () => {
    const css = strip(await read("surfaces.css"));
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2].replace(/\s+/g, " ").trim() }));
    const chip = rules.filter((r) => /starter-icon--letter|data-icon-check="pending"\]/.test(r.selector) && /background:/.test(r.body) && !/opacity: 0\.4/.test(r.body));
    assert.ok(chip.length >= 4, `the four chip fills are found (${chip.length})`);
    const hover = chip.filter((r) => /:hover/.test(r.selector));
    const rest = chip.filter((r) => !/:hover/.test(r.selector));
    assert.equal(hover.length, 2, "the letter and the pending chip on a hovered row");
    assert.equal(rest.length, 2, "the letter and the pending chip at rest");
    for (const r of rest) assert.match(r.body, /background: var\(--wizard-chip-fill\);/, r.selector);
    for (const r of hover) assert.match(r.body, /background: var\(--wizard-chip-fill-hover\);/, r.selector);
    for (const r of chip) assert.doesNotMatch(r.body, /--soft-fill/, r.selector);
  });
});

describe("the included chip hover token (run 64, docs/small-defects.md decision 2, AS-SD-08)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const declared = (scope, name) => [...scope.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());

  it("--chip-fill-included-hover is #d0ccc4 in the light theme and #49453e in the dark theme, one declaration each", async () => {
    const css = strip(await read("design-tokens.css"));
    const start = css.indexOf("@media (prefers-color-scheme: dark)");
    const light = css.slice(0, start);
    const dark = css.slice(start, css.indexOf("\n}\n", start));
    assert.deepEqual(declared(light, "--chip-fill-included-hover"), ["#d0ccc4"]);
    assert.deepEqual(declared(dark, "--chip-fill-included-hover"), ["#49453e"]);
  });
});

describe("the design system document names every token (run 61, AS-VLG-23)", () => {
  // Every custom property declared in src/design-tokens.css is named in docs/design-system.md, as a whole name (`--radius-tile`
  // does not excuse `--radius-tile-x`). Comments are cut first, so a name that only a comment mentions is not a token.
  it("names every custom property declared in design-tokens.css", async () => {
    const css = (await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    const doc = await readFile(new URL("../docs/design-system.md", import.meta.url), "utf8");
    const declared = [...new Set([...css.matchAll(/(?:^|[;{}\s])(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]))];
    assert.ok(declared.length > 100, `the scan reads the tokens file (${declared.length} custom properties found)`);
    const named = (name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(doc);
    const missing = declared.filter((name) => !named(name));
    assert.deepEqual(missing, [], `custom properties of design-tokens.css that docs/design-system.md does not name: ${missing.join(", ")}`);
  });
});

// Run 62, Task 1 (docs/visual-language-controls.md decision 13; AS-VLC-23): the eight new tokens, in both themes; the tile shadows are still the old values (decision 9 is Task 6).
describe("visual language tokens of run 62 (controls)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const split = (css) => {
    const start = css.indexOf("@media (prefers-color-scheme: dark)");
    const end = css.indexOf("\n}\n", start);
    return { light: css.slice(0, start), dark: css.slice(start, end) };
  };
  const declared = (scope, name) => [...scope.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());
  // [token, light, dark]; a dark value of `null` means the token is declared once, in :root, and not in the dark block
  const NEW = [
    ["--segment-track", "var(--color-fill-soft)", "var(--color-fill-quiet)"],
    ["--segment-thumb", "var(--color-surface)", "var(--color-fill-soft-strong)"],
    ["--segment-thumb-edge", "var(--color-text)", null],
    ["--shadow-thumb", "0 1px 3px rgb(60 50 30 / 14%)", "none"],
    ["--color-title-tail", "var(--color-text-muted)", null],
    ["--font-weight-title", "700", null],
    ["--font-weight-title-tail", "500", null],
    ["--tooltip-gap", "8px", null]
  ];

  it("declares the eight new tokens of decision 13 with the light and the dark values of the table", async () => {
    assert.equal(NEW.length, 8);
    const { light, dark } = split(strip(await read("design-tokens.css")));
    for (const [name, l, d] of NEW) {
      assert.deepEqual(declared(light, name), [l], `${name} light`);
      assert.deepEqual(declared(dark, name), d === null ? [] : [d], `${name} dark`);
    }
  });

  it("the thumb's shadow token holds one shadow alone, so that `none` is valid in the dark theme", async () => {
    const { light, dark } = split(strip(await read("design-tokens.css")));
    assert.doesNotMatch(declared(light, "--shadow-thumb")[0], /,/);
    assert.deepEqual(declared(dark, "--shadow-thumb"), ["none"]);
  });

  it("the tile shadows are the soft values of decision 9 (8 % and 10 %), under the ceiling of Ruling 11 (10 % and 12 %)", async () => {
    const { light } = split(strip(await read("design-tokens.css")));
    assert.deepEqual(declared(light, "--shadow-tile-near"), ["0 1px 2px rgb(60 50 30 / 8%)"]);
    assert.deepEqual(declared(light, "--shadow-tile-far"), ["0 6px 18px rgb(60 50 30 / 10%)"]);
    const alpha = (v) => Number(v.match(/\/ (\d+)%\)/)[1]);
    assert.ok(alpha(declared(light, "--shadow-tile-near")[0]) <= 10 && alpha(declared(light, "--shadow-tile-far")[0]) <= 12, "no layer above the ceiling");
  });

  it("the capsule is the existing --radius-pill (999px), not a new token; the control radius stays 14px for fields", async () => {
    const { light } = split(strip(await read("design-tokens.css")));
    assert.deepEqual(declared(light, "--radius-pill"), ["999px"]);
    assert.deepEqual(declared(light, "--radius-control"), ["14px"]);
  });

  it("the tooltip gap equals the default gap of placeTooltip (8px)", async () => {
    const { light } = split(strip(await read("design-tokens.css")));
    const layout = await readFile(new URL("../src/widgetsLayout.js", import.meta.url), "utf8");
    const m = /export function placeTooltip\([^)]*\{[^}]*\bgap\s*=\s*(\d+)/.exec(layout);
    assert.ok(m, "placeTooltip has a default gap");
    assert.deepEqual(declared(light, "--tooltip-gap"), [`${m[1]}px`]);
  });

  it("the tooltip gap equals the default gap of tooltipPassesThrough (8px), the one it takes the strip height from", async () => {
    const { light } = split(strip(await read("design-tokens.css")));
    const layout = await readFile(new URL("../src/widgetsLayout.js", import.meta.url), "utf8");
    const m = /export function tooltipPassesThrough\([^)]*\{[^}]*\bgap\s*=\s*(\d+)/.exec(layout);
    assert.ok(m, "tooltipPassesThrough has a default gap");
    assert.deepEqual(declared(light, "--tooltip-gap"), [`${m[1]}px`]);
  });
});
