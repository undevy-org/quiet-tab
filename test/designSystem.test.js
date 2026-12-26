import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import { describe, it } from "node:test";
import { themeBlocks } from "./themeBlocks.js";

describe("design system wiring", () => {
  it("loads stylesheets in token → control → surface → app order", async () => {
    const html = await readFile(new URL("../src/newtab.html", import.meta.url), "utf8");
    const hrefs = [...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(hrefs, ["design-tokens.css", "controls.css", "surfaces.css", "windows.css", "newtab.css"]); // windows.css: docs/window-shell.md
  });

  it("defines core control tokens", async () => {
    const css = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    assert.match(css, /--control-height:\s*40px;/);
    assert.match(css, /--radius-control:\s*14px;/);
    assert.match(css, /--title-margin-bottom:\s*12px;/);
    assert.match(css, /--title-group-gap:\s*4px;/);
    assert.match(css, /--title-group-margin-bottom:\s*20px;/);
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
    assert.match(css, /\.desktop-status \{[^}]*bottom:\s*calc\(var\(--status-chip-offset-bottom\) \+ var\(--action-room, 0px\)\)/s);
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
    assert.match(css.slice(danger, css.indexOf("}", danger)), /\{\s*color: var\(--danger\);/);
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

  it("a title and the paragraph right under it are one group in every window (docs/title-group-spacing.md)", async () => {
    const css = await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
    const body = (selector) => css.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";
    assert.match(body(":is(.city-modal, .desktop-dialog) h2:has(+ p)"), /^\s*margin-bottom: var\(--title-group-gap\);\s*$/, "by structure, for windows to come too");
    for (const selector of [".city-modal__description", ".onboarding-wizard__step-description"]) {
      assert.match(body(selector), /margin: 0 0 var\(--title-group-margin-bottom\);/, selector);
    }
    assert.match(body(".onboarding-wizard__sync-note"), /margin: calc\(var\(--title-group-gap\) - var\(--title-group-margin-bottom\)\) 0 var\(--title-group-margin-bottom\);/);
  });

  it("the first section of the settings window stands 20px under the title, and the head keeps its height (docs/title-group-spacing.md decision 5)", async () => {
    const css = await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
    const body = (selector) => css.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";
    assert.match(body(".settings-head + .settings-section"), /margin-top: calc\(var\(--title-group-margin-bottom\) - var\(--title-margin-bottom\)\);/);
    assert.match(body(".settings-head"), /padding: var\(--surface-modal-padding\) var\(--surface-modal-padding\) var\(--title-margin-bottom\);/);
    assert.match(body('.desktop-dialog[data-dialog="settings"]'), /scroll-padding-top: calc\([^;]*\+ var\(--title-margin-bottom\)\);/);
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

  it("the starter label uses --font-size-sm; the hint of the city field has no look of its own (it is read out only, docs/visual-style-fill.md decision 6)", async () => {
    const css = await read("surfaces.css");
    assert.match(css, /\.onboarding-wizard__starter-label \{[^}]*font-size:\s*var\(--font-size-sm\);/s);
    assert.doesNotMatch(css, /\.city-field__hint/);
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

  it("the starter icon letter is centred in its chip by a line of its own size, not by the 17.4 px it inherits", async () => {
    const surfaces = await read("surfaces.css");
    assert.match(surfaces, /\.onboarding-wizard__starter-icon--letter \{[^}]*line-height:\s*1;/s);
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
  const split = themeBlocks;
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
    "--color-surface-tile": ["#ffffff", "#2d2a23"],
    "--tile-shade": ["1", "0"],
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
    "--tone-green": ["#ddf1da", "#22331f"],
    "--tone-yellow": ["#fbefbc", "#3a331a"],
    "--tone-orange": ["#fde5c8", "#3c2b1a"],
    "--tone-red": ["#fbdcd8", "#3e2522"],
    "--tone-purple": ["#ede1f9", "#30263d"],
    "--tone-maroon": ["#efcacf", "#45212a"],
    "--tone-rain-1": ["#eef4fe", "#1d2838"],
    "--tone-rain-2": ["#dfeafc", "#202e47"],
    "--tone-rain-3": ["#cfe0fa", "#223454"],
    "--tone-rain-4": ["#bfd5f7", "#253a60"],
    "--tone-rain-5": ["#adc9f5", "#28406c"]
  };
  const SAME = {
    "--color-accent": "#f2ce3c",
    "--color-on-accent": "#15130f",
    // run 65, decision 4: the hover and the pressed fill of .button--accent, the same in both themes (10.55:1 and 8.91:1 with --color-on-accent)
    "--color-accent-hover": "#e6c02f",
    "--color-accent-pressed": "#d6b01c",
    "--color-text-on-fill": "color-mix(in srgb, var(--color-text-muted) 50%, var(--color-text))",
    "--tile-edge": "color-mix(in srgb, var(--color-text) 64%, transparent)",
    // run 61, Ruling 13: the two layers of the resting tile shadow are tokens, declared once; the dark theme sets --shadow-tile to none and lists the ring alone
    "--shadow-tile-near": "0 1px 2px rgb(60 50 30 / 8%)",
    "--shadow-tile-far": "0 6px 18px rgb(60 50 30 / 10%)",
    "--radius-pill": "999px",
    // run 81 (docs/manual-color.md decisions 6 and 7): the band shows both themes at once, so its tokens do not follow the theme; nor does the mark on a circle
    "--sample-light-lightness": "88%",
    "--sample-light-saturation": "0.85",
    "--sample-light-text": "#15130f",
    "--sample-dark-lightness": "24%",
    "--sample-dark-saturation": "0.45",
    "--sample-dark-text": "#f5f2ec",
    "--swatch-mark-ink": "#15130f",
    "--swatch-mark-paper": "#ffffff"
  };

  it("every token of the table of decision 1 and of the tone and fill tables has its light and its dark value", async () => {
    const { light, dark } = split(strip(await read("design-tokens.css")));
    for (const [name, [l, d]] of Object.entries(TABLE)) {
      assert.deepEqual(declared(light, name), [l], `${name} light`);
      assert.notEqual(d, l, `${name}: the table row has two different values`);
      assert.deepEqual(declared(dark, name), [d], `${name} dark`);
    }
  });

  it("the band Light / Dark draws the fill and the text of a tile of each theme: its tokens equal the tile tokens (docs/manual-color.md decision 6)", async () => {
    const sets = split(strip(await read("design-tokens.css")));
    for (const theme of ["light", "dark"]) {
      for (const [band, tile] of [["lightness", "--tile-fill-lightness"], ["saturation", "--tile-fill-saturation"], ["text", "--color-text"]]) {
        assert.deepEqual(declared(sets.light, `--sample-${theme}-${band}`), declared(sets[theme], tile), `${theme} ${band}`);
      }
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
    assert.deepEqual(numericRules.sort(), [".favorite-input.color-value { normal }", ".weather-tile__values { var(--font-numeric-weather) }", "body { var(--font-numeric) }"]);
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
  const darkBlock = (css) => themeBlocks(css).dark;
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

  it("prefers-contrast: more switches the page texture off in the tokens file; the grid line colour and the two control edges are the only other tokens that block sets (docs/visual-style-fill.md decision 11, docs/grid-lines.md decision 1)", async () => {
    const more = moreBlock(await read());
    assert.match(more, /--page-texture:\s*0;/);
    assert.deepEqual([...more.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => `${m[1]}: ${m[2]}`), ["--page-texture: 0", "--grid-line: color-mix(in srgb, var(--color-text) 40%, transparent)", "--control-edge: var(--color-border-control)", "--control-edge-selected: var(--color-text)"], more);
  });

  it("no token of the page texture is set to a remote address", async () => {
    const css = await read();
    for (const m of css.matchAll(/--page-[\w-]+:[^;]*;/g)) assert.doesNotMatch(m[0].replace(/xmlns='http:\/\/www\.w3\.org\/2000\/svg'/g, ""), /https?:\/\//, m[0].slice(0, 60));
  });
});

describe("the wallpaper tokens (run 65, decision 1, AS-VLM-01, 07)", () => {
  const read = async () => (await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const rootBlock = (css) => /:root \{([\s\S]*?)\n\}/.exec(css)[1];
  const darkBlock = (css) => themeBlocks(css).dark;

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

  it("prefers-contrast: more sets no wallpaper token: --page-texture 0 switches the wallpaper off too (it is multiplied into both layers)", async () => {
    const more = /@media \(prefers-contrast: more\) \{\s*:root \{([\s\S]*?)\}/.exec(await read())?.[1] ?? "";
    assert.match(more, /--page-texture:\s*0;/);
    assert.deepEqual([...more.matchAll(/(--[\w-]+):/g)].map((m) => m[1]).filter((n) => !n.startsWith("--control-edge")), ["--page-texture", "--grid-line"], "nothing of the wallpaper: the grid line colour and the control edges are the only other tokens of the block");
  });
});

describe("the waiting ring tokens (run 65, decision 3, AS-VLM-08, 10)", () => {
  const read = async () => (await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const rootBlock = (css) => /:root \{([\s\S]*?)\n\}/.exec(css)[1];
  const darkBlock = (css) => themeBlocks(css).dark;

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
  const declared = (scope, name) => [...scope.matchAll(new RegExp(`${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());

  it("--wizard-chip-fill and --wizard-chip-fill-hover: one step from the row at rest and on hover, the same two aliases in both themes (docs/visual-style-fill.md decision 9)", async () => {
    const css = strip(await read("design-tokens.css"));
    const { light, dark } = themeBlocks(css);
    assert.deepEqual(declared(light, "--wizard-chip-fill"), ["var(--soft-fill-strong)"]);
    assert.deepEqual(declared(light, "--wizard-chip-fill-hover"), ["var(--chip-fill-included-hover)"]);
    assert.deepEqual(declared(dark, "--wizard-chip-fill"), []);
    assert.deepEqual(declared(dark, "--wizard-chip-fill-hover"), []);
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
    const { light, dark } = themeBlocks(css);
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
  const split = themeBlocks;
  const declared = (scope, name) => [...scope.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim());
  // [token, light, dark]; a dark value of `null` means the token is declared once, in :root, and not in the dark block
  const NEW = [
    // Run 68 (docs/visual-style-fill.md decisions 1 and 3): one track fill in both themes, a lighter dark thumb, a two-layer light shadow, no edge on the thumb.
    ["--segment-track", "var(--color-fill-soft)", null],
    ["--segment-thumb", "var(--color-surface)", "#4b463d"],
    ["--control-edge", "transparent", null],
    ["--control-edge-selected", "transparent", null],
    ["--shadow-thumb", "0 1px 2px rgb(60 50 30 / 16%), 0 3px 8px rgb(60 50 30 / 10%)", "none"],
    ["--color-title-tail", "var(--color-text-muted)", null],
    ["--font-weight-title", "700", null],
    ["--font-weight-title-tail", "500", null],
    ["--tooltip-gap", "8px", null]
  ];

  it("declares the tokens of the segmented control and the titles with the light and the dark values of the table", async () => {
    assert.equal(NEW.length, 9);
    const { light, dark } = split(strip(await read("design-tokens.css")));
    for (const [name, l, d] of NEW) {
      assert.deepEqual(declared(light, name), [l], `${name} light`);
      assert.deepEqual(declared(dark, name), d === null ? [] : [d], `${name} dark`);
    }
  });

  it("the thumb's shadow token is the whole box-shadow of the thumb, so that `none` is valid in the dark theme", async () => {
    const { light, dark } = split(strip(await read("design-tokens.css")));
    assert.equal(declared(light, "--shadow-thumb").length, 1);
    assert.match(strip(await read("controls.css")), /box-shadow:\s*var\(--shadow-thumb\);/, "no other shadow is listed next to the token");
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

// Run 65, Task 4 (docs/visual-language-moments.md decision 5, Rulings 3 and 4, AS-VLM-14 in the part of the rules of the sheets): five components drawn ahead, in the product's sheets, on tokens.
describe("run 65 Task 4: the five components of decision 5 (AS-VLM-14)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const rulesOf = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: norm(m[1]), body: m[2] }));
  const decl = (rule, prop) => rule?.body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1].trim().replace(/\s+/g, " ");
  const one = (rules, selector) => {
    const found = rules.filter((r) => r.selector.split(",").map((x) => norm(x)).includes(selector));
    assert.ok(found.length >= 1, `a rule for ${selector}`);
    return found[0]; // the first is the base rule; a later one of the same selector is in a media block (read there)
  };
  // the blocks of one at-rule query, cut at the balanced closing brace
  const mediaBlocks = (css, query) => {
    const text = strip(css);
    const out = [];
    let from = 0;
    for (;;) {
      const at = text.indexOf(`@media ${query} {`, from);
      if (at < 0) return out;
      let depth = 1, i = at + `@media ${query} {`.length;
      while (depth > 0 && i < text.length) { depth += text[i] === "{" ? 1 : text[i] === "}" ? -1 : 0; i += 1; }
      out.push(text.slice(at, i));
      from = i;
    }
  };

  // colours, from the tokens file: a theme is a map of token to value, the dark one over the light one
  const hex = (v) => { const m = /^#([0-9a-f]{6})$/i.exec(v); assert.ok(m, `a hex colour: ${v}`); return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
  const lum = ([r, g, b]) => { const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const themes = async () => {
    const css = strip(await read("design-tokens.css"));
    const { light, dark } = themeBlocks(css);
    const map = (scope) => Object.fromEntries([...scope.matchAll(/(?<![\w-])(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], norm(m[2])]));
    const lightMap = map(light);
    const darkMap = { ...lightMap, ...map(dark) };
    const resolver = (m) => {
      const resolve = (name) => { let v = m[name]; assert.ok(v, `${name} is declared`); const alias = /^var\((--[\w-]+)\)$/.exec(v); return alias ? resolve(alias[1]) : v; };
      return resolve;
    };
    return { light: resolver(lightMap), dark: resolver(darkMap), lightMap, darkMap };
  };
  const round2 = (x) => Number(x.toFixed(2));

  it("controls.css holds .counter, .tag and .choice-row, surfaces.css holds .icon-bar and .action-strip, and newtab.css holds none of the five", async () => {
    const controls = rulesOf(await read("controls.css")).map((r) => r.selector).join("\n");
    const surfaces = rulesOf(await read("surfaces.css")).map((r) => r.selector).join("\n");
    const newtab = rulesOf(await read("newtab.css")).map((r) => r.selector).join("\n");
    for (const cls of ["counter", "tag", "choice-row"]) assert.match(controls, new RegExp(`(?:^|[\\s,])\\.${cls}(?![\\w-])`, "m"), `.${cls} in controls.css`);
    for (const cls of ["icon-bar", "action-strip"]) assert.match(surfaces, new RegExp(`(?:^|[\\s,])\\.${cls}(?![\\w-])`, "m"), `.${cls} in surfaces.css`);
    assert.doesNotMatch(newtab, /\.(?:counter|tag|choice-row|icon-bar|action-strip)(?![\w-])/);
  });

  it(".counter: a capsule at least 24px high that grows with the font, 10px sides, the accent with --color-on-accent, small, 600, digits of one width", async () => {
    const rule = one(rulesOf(await read("controls.css")), ".counter");
    assert.equal(decl(rule, "min-height"), "24px");
    assert.equal(decl(rule, "height"), undefined, "no fixed height: the browser font may be 24px");
    assert.equal(decl(rule, "padding"), "2px 9px", "9px and the 1px edge: 10px at the sides of the spec");
    assert.equal(decl(rule, "white-space"), "nowrap");
    assert.equal(decl(rule, "border-radius"), "var(--radius-pill)");
    assert.equal(decl(rule, "background"), "var(--color-accent)");
    assert.equal(decl(rule, "color"), "var(--color-on-accent)");
    assert.equal(decl(rule, "font-size"), "var(--font-size-sm)");
    assert.equal(decl(rule, "font-weight"), "var(--font-weight-control)");
    assert.equal(decl(rule, "font-variant-numeric"), undefined, "the digits of one width come from the body's --font-numeric, inherited (the font pin allows two readers of it)");
    assert.equal(decl(rule, "border"), "1px solid transparent", "a transparent edge: forced colors draw it");
    const t = await themes();
    assert.equal(t.light("--font-weight-control"), "600");
    assert.equal(round2(ratio(hex(t.light("--color-on-accent")), hex(t.light("--color-accent")))), 12.08);
  });

  it(".tag: a capsule at least 22px high, 9px sides, --color-fill-soft or a tone, --color-text, extra small, 600; four tones: none, green, orange, red", async () => {
    const rules = rulesOf(await read("controls.css"));
    const rule = one(rules, ".tag");
    assert.equal(decl(rule, "min-height"), "22px");
    assert.equal(decl(rule, "height"), undefined);
    assert.equal(decl(rule, "padding"), "2px 8px", "8px and the 1px edge: 9px at the sides of the spec");
    assert.equal(decl(rule, "white-space"), "nowrap", "a label of one word, as the counter's");
    assert.equal(decl(rule, "border-radius"), "var(--radius-pill)");
    assert.equal(decl(rule, "background"), "var(--color-fill-soft)");
    assert.equal(decl(rule, "color"), "var(--color-text)");
    assert.equal(decl(rule, "font-size"), "var(--font-size-xs)");
    assert.equal(decl(rule, "font-weight"), "var(--font-weight-control)");
    assert.equal(decl(rule, "border"), "1px solid transparent");
    for (const tone of ["green", "orange", "red"]) assert.equal(decl(one(rules, `.tag[data-tone="${tone}"]`), "background"), `var(--tone-${tone})`, tone);
    assert.equal(rules.filter((r) => /\.tag\[data-tone/.test(r.selector)).length, 3, "no fourth tone");
    assert.equal(rules.filter((r) => /\.tag\b/.test(r.selector) && /(?:^|[;\s])color:/.test(r.body)).length, 1, "the text colour is one rule: every tone keeps --color-text");
  });

  it(".tag: the text holds 14.43:1 or more in the light theme and 12.04:1 or more in the dark one on every fill (computed from the tokens)", async () => {
    const t = await themes();
    for (const [theme, want] of [["light", 14.43], ["dark", 12.04]]) {
      const text = hex(t[theme]("--color-text"));
      const worst = Math.min(...["--color-fill-soft", "--tone-green", "--tone-orange", "--tone-red"].map((n) => ratio(text, hex(t[theme](n)))));
      assert.ok(round2(worst) >= want, `${theme} ${worst.toFixed(3)} against ${want}`);
      assert.ok(round2(worst) < want + 0.05, `${theme}: the table's figure is the worst case, ${worst.toFixed(3)}`);
    }
  });

  it(".choice-row: at least 48px, --radius-control, a 1px --border-control edge, a 20px round mark at the end; chosen: a 2px --color-text edge that moves nothing, 600, a filled mark with a check", async () => {
    const rules = rulesOf(await read("controls.css"));
    const row = one(rules, ".choice-row");
    assert.equal(decl(row, "min-height"), "48px");
    assert.equal(decl(row, "height"), undefined);
    assert.equal(decl(row, "border-radius"), "var(--radius-control)");
    assert.equal(decl(row, "border"), "1px solid var(--border-control)");
    assert.equal(decl(row, "background"), "var(--panel)");
    assert.equal(decl(row, "color"), "var(--text)");
    const mark = one(rules, ".choice-row::before");
    assert.equal(decl(mark, "width"), "20px");
    assert.equal(decl(mark, "height"), "20px");
    assert.equal(decl(mark, "border-radius"), "50%");
    const chosen = one(rules, ".choice-row:has(input:checked)");
    assert.equal(decl(chosen, "border-width"), "2px");
    assert.equal(decl(chosen, "border-color"), "var(--text)");
    assert.equal(decl(chosen, "font-weight"), "var(--font-weight-control)");
    // the edge grows by 1px and the padding gives 1px back on every side: the content does not move
    assert.equal(decl(row, "padding"), "12px 14px");
    assert.equal(decl(chosen, "padding"), "11px 13px", "one px less than the row's on each side");
    assert.equal(decl(one(rules, ".choice-row:has(input:checked)::before"), "background"), "var(--text)");
    assert.equal(decl(one(rules, ".choice-row:has(input:checked)::before"), "border-color"), "var(--text)");
    assert.equal(decl(one(rules, ".choice-row:has(input:checked)::after"), "background"), "var(--panel)", "the check is the panel's colour on the filled mark");
    assert.match(decl(one(rules, ".choice-row::after"), "clip-path"), /^polygon\(/, "the check mark is a cut-out box, empty until the row is chosen");
    assert.equal(decl(one(rules, ".choice-row::after"), "width"), "20px");
    assert.equal(decl(one(rules, ".choice-row::after"), "margin-inline-start"), "-20px", "over the mark, taking no room");
  });

  it(".choice-row: hover fills --color-fill-soft (not a disabled row), focus is the ring of the dialogs, disabled is the shared opacity with no hover, the native radio is the target", async () => {
    const css = await read("controls.css");
    const rules = rulesOf(css);
    const hover = rules.filter((r) => /\.choice-row/.test(r.selector) && /:hover/.test(r.selector) && !/:checked/.test(r.selector));
    assert.equal(hover.length, 1, "one plain hover rule (the chosen one under the pointer is the forced-colors rule)");
    assert.match(hover[0].selector, /:not\(:has\(input:disabled\)\)/, "no hover on a disabled row");
    assert.equal(decl(hover[0], "background"), "var(--color-fill-soft)");
    const focus = one(rules, ".choice-row:has(input:focus-visible)");
    assert.equal(decl(focus, "outline"), "2px solid transparent");
    assert.equal(decl(focus, "outline-offset"), "2px");
    assert.equal(decl(focus, "box-shadow"), "0 0 0 2px var(--focus-overlay-ring)");
    const disabled = one(rules, ".choice-row:has(input:disabled)");
    assert.equal(decl(disabled, "opacity"), "var(--control-disabled-opacity)");
    assert.equal(decl(disabled, "cursor"), "default");
    assert.match(css, /\.segmented__option input,\s*\.chip input,\s*\.choice-row input \{[^}]*position: absolute;[^}]*clip: rect\(0, 0, 0, 0\);/s, "the radio is hidden by the shared rule of the chip's, and still the one Tab stop");
    assert.equal((strip(css).match(/clip: rect\(0, 0, 0, 0\)/g) ?? []).length, 1, "no second copy of the hiding rule");
  });

  it(".choice-row: the text holds 14.18:1 or more on the panel and 12.59:1 or more on the hovered fill, in both themes (computed)", async () => {
    const t = await themes();
    for (const [name, fill, want] of [["panel", "--panel", 14.18], ["hover", "--color-fill-soft", 12.59]]) {
      const worst = Math.min(...["light", "dark"].map((th) => ratio(hex(t[th]("--color-text")), hex(t[th](fill)))));
      assert.equal(round2(worst), want, name);
    }
  });

  it(".choice-row: the bold text has its reserve, so the chosen row wraps as the others do", async () => {
    const rules = rulesOf(await read("controls.css"));
    const text = one(rules, ".choice-row__text");
    assert.equal(decl(text, "display"), "grid");
    assert.equal(decl(one(rules, ".choice-row__label"), "grid-area"), "1 / 1", "the visible text and its reserve share one cell (an unplaced text would take the next row and double the height)");
    assert.equal(decl(one(rules, ".choice-row__text::after"), "grid-area"), "1 / 1");
    const reserve = one(rules, ".choice-row__text::after");
    assert.equal(decl(reserve, "content"), "attr(data-text)");
    assert.equal(decl(reserve, "visibility"), "hidden");
    assert.equal(decl(reserve, "font-weight"), "var(--font-weight-control)");
  });

  it(".icon-bar: a bar of 40px square buttons, 6px inside, on --panel with --shadow-popover; pressed is the accent with an --color-on-accent icon and a 1px edge; hover of the rest is --color-fill-soft; focus is the ring", async () => {
    const rules = rulesOf(await read("surfaces.css"));
    const bar = one(rules, ".icon-bar");
    assert.equal(decl(bar, "padding"), "5px", "5px and the 1px edge: 6px inside");
    assert.equal(decl(bar, "background"), "var(--panel)");
    assert.equal(decl(bar, "box-shadow"), "var(--shadow-popover)");
    assert.equal(decl(bar, "border"), "1px solid transparent");
    assert.equal(decl(bar, "border-radius"), "var(--radius-popover)");
    const button = one(rules, ".icon-bar__button");
    assert.equal(decl(button, "width"), "40px");
    assert.equal(decl(button, "height"), "40px");
    assert.equal(decl(button, "border"), "1px solid transparent", "the pressed edge takes no room");
    assert.equal(decl(button, "border-radius"), "var(--radius-control)");
    const pressed = one(rules, '.icon-bar__button[aria-pressed="true"]');
    assert.equal(decl(pressed, "background"), "var(--color-accent)");
    assert.equal(decl(pressed, "color"), "var(--color-on-accent)");
    assert.equal(decl(pressed, "border-color"), "var(--color-on-accent)");
    const hover = one(rules, '.icon-bar__button:hover:not([aria-pressed="true"])');
    assert.equal(decl(hover, "background"), "var(--color-fill-soft)");
    const focus = one(rules, ".icon-bar__button:focus-visible");
    assert.equal(decl(focus, "outline"), "2px solid transparent");
    assert.equal(decl(focus, "box-shadow"), "0 0 0 2px var(--focus-overlay-ring)");
    const t = await themes();
    assert.equal(round2(ratio(hex(t.light("--color-on-accent")), hex(t.light("--color-accent")))), 12.08);
  });

  it(".action-strip: --radius-modal, --shadow-popover on --panel with --action-strip-image over it, wraps, one 36px .button--primary that is never stretched", async () => {
    const rules = rulesOf(await read("surfaces.css"));
    const strip_ = one(rules, ".action-strip");
    assert.equal(decl(strip_, "border-radius"), "var(--radius-modal)");
    assert.equal(decl(strip_, "box-shadow"), "var(--shadow-popover)");
    assert.equal(decl(strip_, "background-color"), "var(--panel)");
    assert.equal(decl(strip_, "background-image"), "var(--action-strip-image)");
    assert.equal(decl(strip_, "background-origin"), "border-box", "the image spans the transparent edge, or the edge shows the repeat of its other end");
    assert.equal(decl(strip_, "flex-wrap"), "wrap");
    assert.equal(decl(strip_, "border"), "1px solid transparent");
    assert.equal(decl(strip_, "height"), undefined);
    const button = one(rules, ".action-strip .button");
    assert.equal(decl(button, "min-height"), "36px");
    assert.equal(decl(button, "width"), "auto", "the narrow-window rule .button { width: 100% } does not reach it");
    const text = one(rules, ".action-strip__text");
    assert.equal(decl(text, "color"), "var(--text)");
  });

  it("--action-strip-image runs warm, peach, violet, then the surface at 82 %; the hue share is 70 % light and 32 % dark; the text holds 12.57:1 (light) and 5.97:1 (dark) at the worst stop", async () => {
    const t = await themes();
    const stripImage = (map) => norm(map["--action-strip-image"] ?? "");
    for (const [theme, map, share, want] of [["light", t.lightMap, 70, 12.57], ["dark", t.darkMap, 32, 5.97]]) {
      const image = stripImage(map);
      assert.match(image, /^linear-gradient\(90deg, /, theme);
      const stops = [...image.matchAll(/color-mix\(in srgb, var\((--page-glow-[a-z]+)\) (\d+)%, var\(--color-surface\)\)(?: (\d+)%)?/g)];
      assert.deepEqual(stops.map((m) => m[1]), ["--page-glow-warm", "--page-glow-peach", "--page-glow-violet"], `${theme}: the order of the hues`);
      for (const m of stops) assert.equal(Number(m[2]), share, `${theme}: the share of ${m[1]}`);
      assert.match(image, /var\(--color-surface\) 82%\)$/, `${theme}: the surface at 82 % of the width`);
      assert.doesNotMatch(image, /#[0-9a-f]{3,8}\b|rgba?\(/i, "no colour of its own");
      const surface = hex(t[theme]("--color-surface"));
      const text = hex(t[theme]("--color-text"));
      const worst = Math.min(...stops.map((m) => ratio(text, hex(t[theme](m[1])).map((c, i) => c * share / 100 + surface[i] * (1 - share / 100)))));
      assert.equal(round2(worst), want, `${theme} ${worst.toFixed(3)}`);
    }
  });

  it("with prefers-contrast: more the strip is plain (no image); in forced colors every one of the five has a system edge, and the chosen row and the pressed icon use Highlight and HighlightText", async () => {
    const controls = await read("controls.css");
    const surfaces = await read("surfaces.css");
    assert.match(mediaBlocks(surfaces, "(prefers-contrast: more)").join("\n"), /\.action-strip \{\s*background-image: none;/);
    const forced = [...mediaBlocks(controls, "(forced-colors: active)"), ...mediaBlocks(surfaces, "(forced-colors: active)")].join("\n");
    assert.match(forced, /\.choice-row:has\(input:checked\) \{[^}]*forced-color-adjust: none;[^}]*background: Highlight;[^}]*color: HighlightText;/s);
    assert.match(forced, /\.icon-bar__button\[aria-pressed="true"\] \{[^}]*forced-color-adjust: none;[^}]*background: Highlight;[^}]*color: HighlightText;/s);
    for (const [file, css, sel] of [["controls.css", controls, ".counter"], ["controls.css", controls, ".tag"], ["surfaces.css", surfaces, ".icon-bar"], ["surfaces.css", surfaces, ".action-strip"]]) {
      assert.equal(decl(one(rulesOf(css), sel), "border"), "1px solid transparent", `${sel} in ${file}: forced colors paint a transparent edge`);
    }
    assert.doesNotMatch(forced, /\.button--accent/, "the accent button has no rule of its own there");
    // the plain hover rule is (0,3,1) and beats the chosen rule (0,2,1): a chosen row under the pointer needs its own Highlight rule
    assert.match(forced, /\.choice-row:has\(input:checked\):hover:not\(:has\(input:disabled\)\) \{\s*background: Highlight;/);
  });

  it("--action-strip-image is the one new token, and docs/design-system.md names it (the token pin reads the document)", async () => {
    const t = await themes();
    const decls = Object.keys(t.lightMap).filter((n) => /action-strip/.test(n));
    assert.deepEqual(decls, ["--action-strip-image"]);
    assert.match(await readFile(new URL("../docs/design-system.md", import.meta.url), "utf8"), /`--action-strip-image`/);
  });
});

// Run 65, Task 5 (docs/visual-language-moments.md AS-VLM-14): the document says where yellow is and is not, and carries the five components with their sizes and contract.
describe("docs/design-system.md: yellow and the five components", () => {
  const doc = () => readFile(new URL("../docs/design-system.md", import.meta.url), "utf8");

  it("has the principle of yellow, with the two places and what yellow is never", async () => {
    const text = await doc();
    const principle = text.slice(text.indexOf("9. **Yellow is rare.**"), text.indexOf("## Stylesheet map")).replace(/\s+/g, " ");
    assert.ok(principle.length > 0, "principle 9");
    assert.match(principle, /first-run wizard/);
    assert.match(principle, /three places only/);
    assert.match(principle, /pressed Edit grid tile/);
    assert.match(principle, /never the main button of another dialog/);
    assert.match(principle, /never a status/);
  });

  it("marks three of the five components as having no consumer yet, names the consumers of the strip and of the choice row and gives their sizes, tokens and the markup contract", async () => {
    const text = await doc();
    const from = text.indexOf("### Five components, drawn ahead (three with no consumer yet)");
    const section = text.slice(from, text.indexOf("### Form chrome"));
    assert.ok(from > 0 && section.length > 0, "the section");
    for (const name of ["`.choice-row`", "`.icon-bar`", "`.action-strip`", "`.tag`", "`.counter`"]) assert.ok(section.includes(name), name);
    assert.match(section, /The strip has its consumer now: "Grid tidied\." with Undo/);
    assert.match(section, /The choice row has its own too: the three themes of the settings window/);
    assert.match(section, /The other three wait in[^.]*\.css` and `surfaces\.css`\. No code in `src\/` creates them/);
    for (const literal of ["**48px**", "**20px**", "**40px**", "**4px**", "`--radius-popover`", "**36px**", "**22px**", "**24px**", "12.57:1", "12.08:1", "`data-text`", "`.choice-row__label`", "`fieldset`", "`aria-pressed`"]) {
      assert.ok(section.includes(literal), literal);
    }
    assert.match(section, /Neither the counter nor the tag wraps/);
    assert.doesNotMatch(section, /quiet-tab-notes|\.private\//, "a public document names no private notes");
  });

  it("says in one phrase how .button--accent looks in forced colors", async () => {
    assert.match((await doc()).replace(/\s+/g, " "), /In forced colors the system draws `\.button--accent` as it draws any button: hover and pressed are the system's, and what differs is the focus and the disabled state/);
  });

  it("lists the yellow outside the wizard among the accepted exceptions", async () => {
    const text = await doc();
    assert.match(text.slice(text.indexOf("## Accepted exceptions")), /The pressed icon of `\.icon-bar` and the `\.counter` \| yellow outside the wizard/);
  });
});

// Run 68 (docs/visual-style-fill.md decision 13): a card on a fraction of a pixel sets its texts and icons apart. The pixels are measured by E2E dg-103 g15.
describe("dialog cards stand on whole pixels (AS-VSF-15)", () => {
  const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
  const sheet = async (name) => strip(await readFile(new URL(`../src/${name}`, import.meta.url), "utf8"));
  const ROUNDED = /top: round\(down, 50%, 1px\);\s*left: round\(down, 50%, 1px\);\s*transform: translate\(round\(-50%, 1px\), round\(-50%, 1px\)\);/;

  it("the dialog card: the older centring first, then the rounded one", async () => {
    const rule = (await sheet("surfaces.css")).match(/\.desktop-dialog \{\s*position: fixed;[^}]*\}/)[0];
    assert.match(rule, ROUNDED);
    assert.ok(rule.indexOf("transform: translate(-50%, -50%);") >= 0 && rule.indexOf("transform: translate(-50%, -50%);") < rule.search(ROUNDED), "Chrome before 125 keeps the plain translate");
  });

  it("the city window and the wizard: the flex centre stays outside @supports, the rounded centre is inside", async () => {
    const css = await sheet("surfaces.css");
    assert.match(css.match(/\.city-modal \{[^}]*\}/)[0], /align-items: center;\s*justify-content: center;/);
    const block = css.slice(css.indexOf("@supports (top: round(down, 50%, 1px))"));
    assert.match(block, /^@supports[^{]*\{\s*\.city-modal \{\s*align-items: flex-start;\s*justify-content: flex-start;\s*\}\s*\.city-modal__dialog \{/);
    assert.match(block.slice(0, 500), ROUNDED);
  });

  it("the texts of a card have a whole line, a control keeps its own", async () => {
    assert.match(await sheet("surfaces.css"), /:is\(\.city-modal, \.desktop-dialog\) :is\(h2, p\) \{\s*line-height: var\(--line-height-whole\);\s*\}/);
    assert.match(await sheet("surfaces.css"), /\.desktop-dialog__error \{[^}]*line-height: var\(--line-height-whole\);/, "the message of a dialog is a div");
    const controls = await sheet("controls.css");
    for (const selector of ["favorite-form__row-label", "segmented__label"]) assert.match(controls, new RegExp(`\\n\\.${selector} \\{[^}]*line-height: var\\(--line-height-whole\\);`), selector);
  });
});

// Run 73 (docs/app-theme.md decision 6, AS-THM-18): the dark theme of the system and the chosen one are one theme.
describe("the two ways to a theme", () => {
  const read = async (name) => (await readFile(new URL(`../src/${name}`, import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const list = (scope) => [...scope.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => `${m[1]}: ${m[2].replace(/\s+/g, " ")}`);

  it("the dark tokens of the system theme, of a chosen Dark and of a chosen Light under a dark system with forced colors are the same list", async () => {
    const { dark, chosen, forced } = themeBlocks(await read("design-tokens.css"));
    assert.ok(list(dark).length > 40, `${list(dark).length} tokens`);
    assert.deepEqual(list(chosen), list(dark));
    assert.deepEqual(list(forced), list(dark)); // R6: under forced colors the tokens go by the system
  });

  it("the query of the system theme stands in design-tokens.css only: once for the system theme, once for a chosen Light with forced colors", async () => {
    for (const [name, times] of [["design-tokens.css", 2], ["controls.css", 0], ["surfaces.css", 0], ["newtab.css", 0]]) {
      assert.equal((await read(name)).match(/prefers-color-scheme/g)?.length ?? 0, times, name);
    }
  });

  it("the dark blocks have the weight of :root and stand before the block of more contrast and the cells, which win", async () => {
    const css = await read("design-tokens.css");
    const order = ['@media (prefers-color-scheme: dark)', '\n  :root:where([data-theme="dark"]) {', '\n  :root:where([data-theme="light"]) {', "@media (prefers-contrast: more)", ':root[data-cell="56"]'].map((s) => css.indexOf(s));
    assert.ok(order.every((at, i) => at > 0 && at > (order[i - 1] ?? 0)), order.join());
  });

  it("a chosen theme sets color-scheme, so that the browser draws its own parts in it", async () => {
    const css = (await read("design-tokens.css")).replace(/\s+/g, " ");
    const at = ["light", "dark"].map((theme) => css.indexOf(`:root[data-theme="${theme}"] { color-scheme: ${theme}; }`));
    // Chrome shades some system colours by the scheme: under forced colors the page is as without a choice (R6)
    at.push(css.indexOf("@media (forced-colors: active) { :root[data-theme] { color-scheme: light dark; } }"));
    assert.ok(at.every((n, i) => n > 0 && n > (at[i - 1] ?? 0)), at.join());
  });
});

// Run 77 (docs/tile-groups.md decisions 1 to 3 and 9, AS-TG-13, AS-TG-14): one card for every neutral tile, softer tones, and the shadow of a tile's own colour.
// The values, the layers and the contrast figures are literals of the spec.
describe("the card, the tones and the coloured shadow of a tile (run 77)", () => {
  const read = async (name) => (await readFile(new URL(`../src/${name}`, import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const SUPPORTS = "@supports (color: oklch(from red l c h)) {";
  // the block of the query, cut at the balanced closing brace
  const supportsBlock = (css) => {
    const at = css.indexOf(SUPPORTS);
    assert.ok(at > 0 && css.indexOf(SUPPORTS, at + 1) === -1, "one @supports block of the coloured layers");
    let depth = 1, i = at + SUPPORTS.length;
    while (depth > 0 && i < css.length) { depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0; i += 1; }
    return css.slice(at, i);
  };
  const NEW = [
    "--color-surface-tile", "--tile-shade", "--tone-green", "--tone-yellow", "--tone-orange", "--tone-red", "--tone-purple", "--tone-maroon",
    "--tone-rain-1", "--tone-rain-2", "--tone-rain-3", "--tone-rain-4", "--tone-rain-5"
  ];

  it("all three dark lists hold the new tokens with their dark values, and none holds --color-fill-quiet", async () => {
    const { dark, chosen, forced, light } = themeBlocks(await read("design-tokens.css"));
    const want = {
      "--color-surface-tile": "#2d2a23", "--tile-shade": "0", "--tone-green": "#22331f", "--tone-yellow": "#3a331a", "--tone-orange": "#3c2b1a", "--tone-red": "#3e2522",
      "--tone-purple": "#30263d", "--tone-maroon": "#45212a", "--tone-rain-1": "#1d2838", "--tone-rain-2": "#202e47", "--tone-rain-3": "#223454", "--tone-rain-4": "#253a60", "--tone-rain-5": "#28406c"
    };
    assert.deepEqual(Object.keys(want), NEW);
    for (const [label, list] of [["system dark", dark], ["chosen dark", chosen], ["forced", forced]]) {
      for (const [name, value] of Object.entries(want)) {
        assert.deepEqual([...list.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, "g"))].map((m) => m[1].trim()), [value], `${label} ${name}`);
      }
    }
    for (const scope of [light, dark, chosen, forced]) assert.doesNotMatch(scope, /--color-fill-quiet/);
  });

  it("the coloured layers: one @supports block on the toned and filled tiles, both layers with --tile-shade, and the two composed tokens (decision 3)", async () => {
    const block = supportsBlock(await read("design-tokens.css"));
    const rules = [...block.slice(SUPPORTS.length).matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    assert.equal(rules.length, 1, "one rule");
    assert.deepEqual(rules[0][1].split(",").map(norm), ['[data-fill="color"]', '[data-weather-tone]:not([data-weather-tone="neutral"])']);
    assert.deepEqual(rules[0][2].split(";").map(norm).filter(Boolean), [
      "--shadow-tile-near: 0 1px 2px oklch(from var(--tile-fill) 0.55 calc(c * 1.6) h / calc(0.16 * var(--tile-shade)))",
      "--shadow-tile-far: 0 6px 18px oklch(from var(--tile-fill) 0.6 calc(c * 1.6) h / calc(0.22 * var(--tile-shade)))",
      "--shadow-tile: var(--shadow-tile-near), var(--shadow-tile-far)",
      "--shadow-added: var(--shadow-tile), 0 0 0 3px var(--focus-ring)"
    ]);
  });

  it("no oklch(from ...) stands outside @supports (color: oklch(from red l c h)) in any sheet of src (AS-TG-14: an older Chrome would lose the shadow and the ring)", async () => {
    const sheets = (await readdir(new URL("../src/", import.meta.url))).filter((file) => file.endsWith(".css"));
    assert.ok(sheets.includes("design-tokens.css") && sheets.includes("newtab.css"), sheets.join());
    for (const file of sheets) {
      let css = await read(file);
      if (css.includes(SUPPORTS)) css = css.replace(supportsBlock(css), "");
      assert.doesNotMatch(css, /oklch\(\s*from/, file);
    }
  });

  // contrast, computed from the tokens without the glow and the grain (the table of the section Contrast)
  const hex = (v) => { const m = /^#([0-9a-f]{6})$/i.exec(v); assert.ok(m, `a hex colour: ${v}`); return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
  const lum = ([r, g, b]) => { const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const figures = async () => {
    const { light, dark } = themeBlocks(await read("design-tokens.css"));
    const get = (scope, name) => { const m = new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`).exec(scope); assert.ok(m, name); return hex(m[1].trim()); };
    const out = {};
    for (const [theme, scope] of [["light", light], ["dark", dark]]) {
      const text = get(scope, "--color-text"), muted = get(scope, "--color-text-muted"), page = get(scope, "--color-bg");
      const card = get(scope, "--color-surface-tile");
      const tones = NEW.filter((n) => n.startsWith("--tone-")).map((n) => get(scope, n));
      // --tile-edge is --color-text at 64 % over the fill
      const edge = (fill) => text.map((v, i) => v * 0.64 + fill[i] * 0.36);
      const fixed = (x) => Number(x.toFixed(2));
      out[theme] = {
        text: fixed(ratio(text, card)), muted: fixed(ratio(muted, card)),
        tonesText: [Math.min(...tones.map((t) => ratio(text, t))), Math.max(...tones.map((t) => ratio(text, t)))].map(fixed),
        edgeFill: fixed(Math.min(...[card, ...tones].map((f) => ratio(edge(f), f)))),
        edgePage: fixed(Math.min(...[card, ...tones].map((f) => ratio(edge(f), page)))),
        cardPage: fixed(ratio(card, page)),
        tonesPage: [Math.min(...tones.map((t) => ratio(t, page))), Math.max(...tones.map((t) => ratio(t, page)))].map(fixed)
      };
    }
    return out;
  };

  it("the card and the tones hold the contrast figures of the spec for text, muted text, the edge and the page", async () => {
    assert.deepEqual(await figures(), {
      light: { text: 18.55, muted: 6.53, tonesText: [11, 16.79], edgeFill: 4.5, edgePage: 4.94, cardPage: 1.13, tonesPage: [1.02, 1.5] },
      dark: { text: 12.81, muted: 5.66, tonesText: [9.21, 13.3], edgeFill: 4.82, edgePage: 7.89, cardPage: 1.3, tonesPage: [1.25, 1.8] }
    });
  });
});
