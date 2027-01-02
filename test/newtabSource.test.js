import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { describe, it } from "node:test";
import vm from "node:vm";
import { themeBlocks } from "./themeBlocks.js";
import { getFavoriteIconModel } from "../src/favoriteIcon.js";

const NEWTAB_SOURCE = new URL("../src/newtab.js", import.meta.url);

async function source() {
  return readFile(NEWTAB_SOURCE, "utf8");
}

// The text of a screen module without the two spaces of its factory: the helpers that slice a top-level function read it as they read newtab.js.
async function moduleSource(name) {
  return (await readFile(new URL(`../src/${name}`, import.meta.url), "utf8")).replace(/^ {2}/gm, "");
}

// The tooltip module, without comments: the pins of the moved tooltip code read it.
async function tooltipSource() {
  return stripComments(await moduleSource("pageTooltip.js"));
}

// The weather screen module, the two spaces of its factory removed.
async function screenSource() {
  return moduleSource("weatherScreen.js");
}

// The deps handed to the first-run screen: a line with the same words is also in the calls of other screens.
function firstRunDeps(page) {
  const start = page.indexOf("const firstRunScreen = createFirstRunScreen({\n");
  assert.ok(start > -1, "the first run is created");
  return page.slice(start, page.indexOf("\n});", start) + "\n});".length);
}

// The first-run screen module (docs/first-run-screen.md), the two spaces of its factory removed.
async function firstRunSource() {
  return moduleSource("firstRunScreen.js");
}

// The settings screen module (docs/settings-screen.md), the two spaces of its factory removed.
async function settingsSource() {
  return moduleSource("settingsScreen.js");
}

// The deps handed to the settings screen, cut from its own call.
function settingsDeps(page) {
  const start = page.indexOf("const settingsScreen = createSettingsScreen({\n");
  assert.ok(start > -1, "the settings screen is created");
  return page.slice(start, page.indexOf("\n});", start) + "\n});".length);
}

// The windows screen module (docs/windows-grid-actions.md), the two spaces of its factory removed.
async function windowsSource() {
  return moduleSource("windowsScreen.js");
}

// The deps handed to the windows screen, cut from its own call.
function windowsDeps(page) {
  const start = page.indexOf("const windowsScreen = createWindowsScreen({\n");
  assert.ok(start > -1, "the windows screen is created");
  return page.slice(start, page.indexOf("\n});", start) + "\n});".length);
}

// The grid actions screen module (docs/windows-grid-actions.md), the two spaces of its factory removed.
async function gridActionsSource() {
  return moduleSource("gridActionsScreen.js");
}

// The deps handed to the grid actions screen, cut from its own call.
function gridActionsDeps(page) {
  const start = page.indexOf("const gridActionsScreen = createGridActionsScreen({\n");
  assert.ok(start > -1, "the grid actions screen is created");
  return page.slice(start, page.indexOf("\n});", start) + "\n});".length);
}

// The tile nodes module, the two spaces of its factory removed.
async function tileSource() {
  return moduleSource("tileNodes.js");
}

async function appStyles() {
  const base = new URL("../src/", import.meta.url);
  const [surfaces, controls, app] = await Promise.all([
    readFile(new URL("surfaces.css", base), "utf8"),
    readFile(new URL("controls.css", base), "utf8"),
    readFile(new URL("newtab.css", base), "utf8")
  ]);
  return surfaces + controls + app;
}

// newtab.css as text and as rules ({ selector, body } with whitespace squeezed; the innermost braces, so a rule inside an @media block is found too).
const stripCssComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const newtabCssText = () => readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
const cssRulesOf = (text) => [...stripCssComments(text).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2].replace(/\s+/g, " ").trim() }));

// Source without comments (strings are skipped, so `//` inside a URL string survives); pins on code, not on prose.
function stripComments(text) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (c === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
    } else if (c === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? text.length : end + 2;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < text.length && text[j] !== c) j += text[j] === "\\" ? 2 : 1;
      out += text.slice(i, j + 1);
      i = j + 1;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

// Text of a top-level function: from `function name(` to the closing brace in column 0.
function topLevelFunction(code, name) {
  const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
  assert.notEqual(start, -1, `function ${name} exists`);
  const end = code.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `function ${name} is closed`);
  return code.slice(start, end + 2);
}

async function allSrc() {
  const dir = new URL("../src/", import.meta.url);
  const names = (await readdir(dir)).filter((n) => /\.(js|css|html)$/.test(n));
  return Promise.all(names.map(async (name) => ({ name, text: await readFile(new URL(name, dir), "utf8") })));
}

const weatherWindowSource = async () => stripComments(await readFile(new URL("../src/weatherWindow.js", import.meta.url), "utf8"));

describe("newtab favorites source", () => {
  // docs/grid-lines.md decisions 1 to 3.
  it("draws the grid lines as one masked layer of the grid, only in edit mode, with -webkit-mask before mask, and the forced-colors tokens after the contrast ones", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    const layer = /\.desktop\[data-edit="true"\]\[data-grid-lines\] > \.desktop-grid::before \{([^}]*)\}/.exec(css)[1];
    assert.match(layer, /-webkit-mask: var\(--grid-line-shape\) 0 0 \/ var\(--step\) var\(--step\);\s*mask: var\(--grid-line-shape\) 0 0 \/ var\(--step\) var\(--step\);/);
    assert.match(layer, /height: calc\(max\(var\(--rows\), var\(--window-rows\)\) \* var\(--step\)\);/);
    assert.match(layer, /background: var\(--grid-line\);/);
    assert.match(layer, /forced-color-adjust: none;/);
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    assert.ok(tokens.lastIndexOf("@media (forced-colors: active)") > tokens.indexOf("@media (prefers-contrast: more)"), "forced colors win when both are asked for");
    assert.match(tokens.slice(tokens.lastIndexOf("@media (forced-colors: active)")), /--grid-line: color-mix\(in srgb, CanvasText 40%, transparent\);/);
  });

  // docs/grid-lines.md decision 10: the unit test of the two rules (AS-GRL-19).
  it("styles the drop highlight: free = a solid edge and a plain fill, taken = a solid --danger edge and stripes over a veil, never dashed", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    const rule = (valid) => new RegExp(`\\n\\.desktop-grid > \\.drop-highlight\\[data-valid="${valid}"\\] \\{([^}]*)\\}`).exec(css)[1];
    assert.match(rule("true"), /^\s*outline: 2px solid var\(--primary\);\s*outline-offset: -2px;\s*background: var\(--drop-fill\);\s*$/);
    assert.match(rule("false"), /^\s*z-index: 2;\s*outline: 2px solid var\(--danger\);\s*outline-offset: -2px;\s*background: var\(--drop-stripes\), var\(--drop-veil\);\s*$/);
    assert.doesNotMatch(css, /\.drop-highlight[^{}]*\{[^}]*dashed/);
    const forced = css.slice(css.lastIndexOf("@media (forced-colors: active)"));
    assert.match(forced, /\.drop-highlight\[data-valid="true"\] \{\s*outline-color: Highlight;/);
    assert.match(forced, /\.drop-highlight\[data-valid="false"\] \{\s*forced-color-adjust: none;[^\n]*\s*outline-color: CanvasText;/);
    assert.match(tokens, /--drop-veil: color-mix\(in srgb, var\(--color-bg\) 70%, transparent\);/);
    assert.match(tokens, /--drop-stripes: repeating-linear-gradient\(-45deg, var\(--drop-stripe\) 0 3px, transparent 3px 9px\);/);
    assert.match(css, /:is\(\.is-dragging, \.is-returning\) \{[^}]*pointer-events: none;[^}]*animation: none;/);
    const lum = (hex) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const { light, dark } = themeBlocks(tokens);
    for (const block of [light, dark]) {
      const bg = block.match(/--color-bg: (#[0-9a-f]{6});/)[1];
      const danger = block.match(/--color-danger: (#[0-9a-f]{6});/)[1];
      assert.ok(ratio(danger, bg) >= 3, `${danger} on ${bg}: ${ratio(danger, bg).toFixed(2)}`);
    }
  });

  it("wires the pointer drag controller (Task 9): threshold, cancels, Escape layer, one-shot click suppression", async () => {
    const code = await source();
    assert.match(
      code,
      /import \{\s*canPlace, cellFromPoint, clampDropCell, displayLayout, effectiveColumns, gridMetrics, maxDropRow, rowOffset, shiftRows, viewportRows\s*\} from "\.\/desktopLayout\.js";/
    );
    assert.match(code, /const DRAG_THRESHOLD_PX = 6;/);
    assert.match(code, /const AUTOSCROLL_EDGE_PX = 48;/);
    assert.match(code, /const AUTOSCROLL_STEP_PX = 12;/);
    assert.match(code, /function beginPointerDrag\(event, tile\)/);
    assert.match(code, /function cancelDrag\(\)/);
    assert.match(code, /event\.button !== 0 \|\| !event\.isPrimary/);
    assert.match(code, /< DRAG_THRESHOLD_PX\) return; \/\/ still a tap/);
    // Drop: moveWidget with the metric id behind the hint tile, through the atomic mutation runner; focus re-queried.
    assert.match(code, /tile\.dataset\.metricId \?\? tile\.dataset\.widgetId/);
    assert.match(code, /runDesktopMutation\(\s*\(columns\) => widgetsService\.moveWidget\(s\.id, \{ x: target\.x, y: target\.y \}, \{ columns, viewportRows: s\.viewportRows, rowOffset: s\.rowOffset \}\),/);
    assert.match(code, /focusDragTile\(s\.domId\)/);
    assert.match(code, /canPlace\(s\.layout, s\.id, \{ \.\.\.target, w: s\.cell\.w, h: s\.cell\.h \}, s\.columns, s\.viewportRows\)/);
    // Cancels: Escape layer, pointercancel, window blur, leaving the window, resize, leaving edit mode.
    assert.match(code, /if \(layer === "drag"\) \{\s*event\.preventDefault\(\);\s*cancelDrag\(\);/);
    assert.match(code, /addEventListener\("pointercancel", \(event\) => \{\s*if \(dragSession && event\.pointerId === dragSession\.pointerId\) cancelDrag\(\);/);
    assert.match(code, /window\.addEventListener\("blur", \(\) => \{\s*backgroundPressed = false;\s*cancelDrag\(\);/);
    assert.match(code, /event\.relatedTarget === null && outsideViewport\(event\)\) cancelDrag\(\)/);
    assert.match(code, /window\.addEventListener\("resize", \(\) => \{\s*cancelDrag\(\);/);
    assert.match(code, /function setEditMode\(on\) \{\s*if \(!on\) \{\s*cancelDrag\(\);\s*closeAddMenu\(\);/); // leaving edit mode also closes the Add menu
    // One-shot suppression of the click that trails a started drag.
    assert.match(code, /suppressDragClick = true;/);
    assert.match(code, /if \(!suppressDragClick \|\| event\.detail === 0\) return;\s*suppressDragClick = false;\s*event\.preventDefault\(\);\s*event\.stopPropagation\(\);/);
    // Autoscroll per animation frame.
    assert.match(code, /window\.scrollBy\(0, direction \* AUTOSCROLL_STEP_PX\)/);
    assert.match(code, /requestAnimationFrame\(autoscrollFrame\)/);
    // Drop highlight is a DOM node with a validity flag; still no innerHTML in newtab.js.
    assert.match(code, /createNode\("div", "drop-highlight"\)/);
    assert.match(code, /highlight\.dataset\.valid = String\(valid\)/);
    assert.doesNotMatch(code, /innerHTML/);
  });

  it("keeps a dropped tile on its target while the write runs; failure animates it back; flag never strands (fix round 1)", async () => {
    const code = await source();
    // No busy re-render for a drop (it would rebuild the old layout and snap the tile to its origin).
    assert.match(code, /renderPending: false,/);
    assert.match(code, /settleTileAt\(s\.tile, s\.id, cell\);/);
    assert.match(code, /if \(pendingDrop\) \{\s*const tile = grid\.querySelector/);
    // Failure (PlacementError or storage): message in #desktop-status, the tile animates back from where it is.
    assert.match(code, /onFailure: \(message\) => \{\s*releaseDeferredRowOffset\(\);[^\n]*\n\s*pendingDrop = null;\s*showDesktopStatus\(message\);[^\n]*\n\s*returnDraggedTile\(s\);/);
    assert.match(code, /if \(onFailure\) \{\s*setFavoritesBusy\(false\);\s*if \(generation === favoritesGeneration\) onFailure\(message, error\?\.field\);\s*return false;/);
    // Minor 3: a drop while another write is busy sends nothing and returns the tile (never left fixed/dragging).
    assert.match(code, /async function commitDrop\(s, target\) \{\s*if \(favoritesBusy\) \{\s*returnDraggedTile\(s\);/);
    // Click suppression cannot strand: reset on every new press (capture), on cancel and blur; keyboard clicks pass.
    assert.match(code, /"pointerdown",\s*\(\) => \{\s*suppressDragClick = false;\s*\},\s*true/);
    assert.match(code, /function cancelDrag\(\) \{\s*suppressDragClick = false;/);
    assert.match(code, /cancelDrag\(\);\s*suppressDragClick = false;\s*\}\);/);
    assert.match(code, /if \(!suppressDragClick \|\| event\.detail === 0\) return;/);
  });

  it("guards the background click (primary button only, reset on cancel) and falls back to Edit grid for a vanished badge", async () => {
    const code = await source();
    assert.match(code, /const isPrimaryPress = \(event\) => event\.button === 0 && event\.isPrimary;/);
    // The press that closed the Add menu never also exits edit mode (Task 10).
    // Run 57 (docs/wizard-trap-add-dblclick.md decision 3): a background press inside the post-close window does not start an exit either.
    assert.match(code, /backgroundPressed = desktopUi\.editMode && event !== addMenuDismissPress && !postCloseGuardActive\(\) && isPrimaryPress\(event\) && isBackground\(event\.target\);/);
    assert.match(code, /favoritesRoot\.addEventListener\("pointercancel", \(\) => \{\s*backgroundPressed = false;/);
    assert.match(code, /\?\? \(target\.badge \? favoritesRoot\.querySelector\(EDIT_TILE_SELECTOR\) : null\)/);
  });

  it("drives the desktop UI from the pure desktopUiState module, not a mode string", async () => {
    const code = await source();
    assert.match(code, /import \{\s*createDesktopUiState,\s*endDrag,\s*enterEditMode,\s*escapeLayer,\s*exitEditMode,\s*closeMenu,\s*deskRefreshBlocker,\s*deskRefreshDecision,\s*healNotice,\s*openMenu,\s*startDrag,\s*updateDrag\s*\} from "\.\/desktopUiState\.js";/); // run 50: the two re-read functions join the list
    const windows = await windowsSource();
    assert.match(windows, /import \{ closeDialog, openDialog \} from "\.\/desktopUiState\.js";/); // docs/windows-grid-actions.md: the host of the windows opens and closes them
    assert.match(code, /let desktopUi = createDesktopUiState\(\);/);
    assert.match(code, /^function setDesktopUi\(ui\) \{ desktopUi = ui; \}/m);
    assert.match(windowsDeps(code), /\n  desktopUi: \(\) => desktopUi,\n  setDesktopUi: \(ui\) => setDesktopUi\(ui\),\n/);
    assert.doesNotMatch(windows, /favoritesMode/);
    assert.doesNotMatch(windows, /favoritesUiState\.js/);
    assert.doesNotMatch(code, /favoritesMode/);
    assert.doesNotMatch(code, /favoritesUiState\.js/);
  });
  it("wires edit mode: Edit grid aria-pressed, live-region announcements, background click, Escape through escapeLayer", async () => {
    const code = await source();
    assert.match(await tileSource(), /aria-pressed/);
    assert.match(code, /desktop-live/);
    assert.match(code, /Editing grid\. Activate Edit grid to finish\./);
    assert.match(code, /Grid editing off/);
    assert.match(code, /function setEditMode\(on\)/);
    assert.match(code, /escapeLayer\(desktopUi, \{/);
    assert.match(code, /layer === "exitEdit"/);
    assert.match(code, /addEventListener\("pointerdown"/);
    assert.match(code, /addEventListener\("pointerup"/);
    assert.match(code, /!desktopUi\.drag/);
  });
  it("jiggles in edit mode and holds still with a dashed outline under prefers-reduced-motion", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /@keyframes tile-jiggle/);
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /outline: 2px dashed/);
  });
  it("never stacks a window on a window, and there is no Cancel: the close button, Escape and the backdrop leave a window", async () => {
    const code = await source();
    // The city window is a desktop dialog, so one guard covers it; the first run never opens over a dialog.
    const windows = await windowsSource();
    assert.match(windows, /if \(!favoritesRoot \|\| desktopDialogRoot\) return false;/);
    const wizard = await firstRunSource();
    assert.match(wizard, /if \(onboardingWizardRoot \|\| deps\.windowOpen\(\) \|\| !document\.body\) return false;/);
    assert.match(firstRunDeps(code), /\n  windowOpen: \(\) => Boolean\(windowsScreen\.dialogRoot\(\)\),\n/);
    assert.doesNotMatch(wizard, /data-favorite-action="cancel"|"Cancel"/);
    assert.doesNotMatch(code, /data-favorite-action="cancel"|"Cancel"/);
    assert.doesNotMatch(windows, /data-favorite-action="cancel"|"Cancel"/);
    assert.match(windows, /backdrop\.addEventListener\("click", \(\) => \{\s*if \([^)]*\(\)[^)]*\|\| busy\(\)\) return;\s*desktopShell\.outside\(\);/, "a press on the backdrop does nothing during a write");
  });
  it("renders everything into the one desktop root; the settings panel root is gone", async () => {
    const code = await source();
    assert.match(code, /querySelector\("#favorites"\)/);
    assert.doesNotMatch(code, /#favorites-panel/);
    assert.doesNotMatch(code, /favoritesPanelRoot/);
  });
  it("closes the panel on Escape and returns focus to the gear", async () => {
    const code = await source();
    assert.match(code, /addEventListener\("keydown"/);
    assert.match(code, /"Escape"/);
    assert.match(code, /\.focus\(\)/);
  });

  it("blocks favorites actions while a request is in flight", async () => {
    const code = await source();
    assert.match(code, /let favoritesBusy = false;/);
    assert.match(code, /let favoritesGeneration = 0;/);
    assert.match(code, /function startFavoritesAction\(\{ render = true \} = \{\}\) \{\s*favoritesGeneration \+= 1;\s*setFavoritesBusy\(true\);\s*if \(render\) renderFavorites\(\);/);
    assert.match(code, /function finishFavoritesAction\(generation, applyResult\)/);
    assert.match(code, /\|\| favoritesBusy\)\s*\{\s*return;/);
  });

  it("tags every icon with its source for observability", async () => {
    const code = await tileSource();
    assert.match(code, /data-icon-source|dataset\.iconSource/);
  });

  it("re-checks the item is still auto before a late auto-accent write", async () => {
    const code = await windowsSource();
    assert.match(code, /backgroundColorSource !== "auto"/);
  });

  it("only samples icon pixels for CORS-safe sources, never arbitrary custom icon URLs", async () => {
    const code = await windowsSource();
    assert.match(code, /if \(!iconModel\.sampleable\) \{\s*return fallback;/);
    assert.doesNotMatch(code, /iconModel\.type === "image" \? iconModel\.src : ""/);
    assert.doesNotMatch(await source(), /iconModel\.type === "image" \? iconModel\.src : ""/);
  });

  // docs/visual-language-foundation.md decisions 2, 3, 4 and 5 (run 60): the link tile is the card colour with a 1 px outline edge, or a soft fill made from
  // --tile-hue and --tile-saturation. The accent variable, the gradient and the accent border of the old look are gone from every class of the tile.
  it("no rule of the link tile classes has a gradient, the accent variable, a border colour of the accent or an rgba(var(...)) layer, and the name is gone from src", async () => {
    const css = await newtabCssText();
    const rules = cssRulesOf(css);
    const tileRules = rules.filter((r) => /\.favorite-(?:tile|letter|icon)/.test(r.selector));
    assert.ok(tileRules.length > 10, "the tile rules are found");
    assert.deepEqual(tileRules.filter((r) => /gradient/.test(r.body)).map((r) => r.selector), [], "no gradient in any .favorite-* rule");
    assert.deepEqual(tileRules.filter((r) => /rgba\(var\(/.test(r.body)).map((r) => r.selector), [], "no rgba(var(...)) layer in any .favorite-* rule");
    assert.deepEqual(tileRules.filter((r) => /(?:^|[;\s])border(?:-color)?\s*:[^;]*(?:var\(--favorite|rgb)/.test(r.body)).map((r) => r.selector), [], "no accent border in any .favorite-* rule");
    assert.ok(!/favorite-accent-rgb/.test(css), "--favorite-accent-rgb is not in newtab.css");
    const code = await source();
    for (const gone of ["--favorite-accent-rgb", "hexToRgbChannels", "normalizeAccentLightness"]) assert.ok(!code.includes(gone) && !(await firstRunSource()).includes(gone), `${gone} is not in newtab.js`);
    const color = await readFile(new URL("../src/favoriteColor.js", import.meta.url), "utf8");
    for (const gone of ["hexToRgbChannels", "normalizeAccentLightness", "hslToRgb", "ACCENT_MIN_LIGHTNESS", "ACCENT_MAX_LIGHTNESS"]) assert.ok(!color.includes(gone), `${gone} is not in favoriteColor.js`);
  });

  it("the resting link tile: the card colour, no border, a transparent 1 px outline at -1px, --shadow-tile, an outline-color transition (decisions 2 and 3)", async () => {
    const rule = cssRulesOf(await newtabCssText()).find((r) => r.selector === ".favorite-tile");
    assert.ok(rule, ".favorite-tile rule");
    for (const decl of ["border: 0;", "outline: 1px solid transparent;", "outline-offset: -1px;", "background: var(--color-surface-tile);", "box-shadow: var(--shadow-tile);", "transition: outline-color 160ms ease;"]) {
      assert.ok(rule.body.includes(decl), `.favorite-tile has ${decl}`);
    }
    assert.doesNotMatch(rule.body, /box-shadow:[^;]*(?:inset|rgba?\()/, "no inset highlight or accent shadow layer");
  });

  it("a filled link tile: data-fill=color takes an hsl() of --tile-hue, --tile-saturation and the two theme tokens, held in --tile-fill, and takes the shadow of the base rule (docs/tile-groups.md decision 3)", async () => {
    const rule = cssRulesOf(await newtabCssText()).find((r) => r.selector === '.favorite-tile[data-fill="color"]');
    assert.ok(rule, 'the .favorite-tile[data-fill="color"] rule');
    assert.match(rule.body, /--tile-fill: hsl\(var\(--tile-hue\) calc\(var\(--tile-saturation\) \* var\(--tile-fill-saturation\) \* 100%\) var\(--tile-fill-lightness\)\);/);
    assert.match(rule.body, /background: var\(--tile-fill\);/);
    assert.doesNotMatch(rule.body, /box-shadow/, "the shadow of .favorite-tile reaches a filled tile; its layers are set in design-tokens.css");
    assert.match(rule.body, /--letter-circle: var\(--letter-fill\);/);
  });

  it("createFavoriteTile sets data-fill, --tile-hue and --tile-saturation from tileFillChannels(item.backgroundColor) for auto and manual only, and --chip-hue and --chip-saturation from the domain colour for the rest (decisions 4 and 5)", async () => {
    const fn = (await tileSource()).match(/function createFavoriteTile\(item, cell, icon = createFavoriteIconNode\(getFavoriteIconModel\(item, iconSources\), item\)\) \{[\s\S]*?\n\}\n/)[0];
    const filled = fn.match(/if \(item\.backgroundColorSource === "auto" \|\| item\.backgroundColorSource === "manual"\) \{([\s\S]*?)\} else \{([\s\S]*?)\}\n/);
    assert.ok(filled, "the branch on the colour source");
    assert.match(filled[1], /tileFillChannels\(item\.backgroundColor\)/);
    assert.match(filled[1], /button\.dataset\.fill = "color";/);
    assert.match(filled[1], /setProperty\("--tile-hue", String\(hue\)\)/);
    assert.match(filled[1], /setProperty\("--tile-saturation", String\(saturation\)\)/);
    assert.doesNotMatch(filled[1], /--chip-/, "a filled tile carries no chip variable");
    assert.match(filled[2], /tileFillChannels\(fallbackColorForDomain\(item\.domain\)\)/);
    assert.match(filled[2], /setProperty\("--chip-hue", String\(hue\)\)/);
    assert.match(filled[2], /setProperty\("--chip-saturation", String\(saturation\)\)/);
    assert.doesNotMatch(filled[2], /dataset\.fill|--tile-/, "a neutral tile carries no fill attribute or variable");
  });

  it("the edge (decision 3): hover outside :disabled and :focus-visible, edit mode inside no-preference, the focus ring still replaces it", async () => {
    const styles = await newtabCssText();
    const rules = cssRulesOf(styles);
    const hover = rules.find((r) => r.selector === ".favorite-tile:hover:not(:disabled):not(:focus-visible)");
    assert.ok(hover, "the hover edge rule");
    assert.match(hover.body, /outline-color: var\(--tile-edge\);/);
    assert.match(stripCssComments(styles), /@media \(prefers-reduced-motion: no-preference\) \{\s*\.desktop\[data-edit="true"\] \.desktop-grid > \.favorite-tile:not\(:focus-visible\) \{\s*outline-color: var\(--tile-edge\);\s*\}\s*\}/, "the edit mode edge sits in a no-preference block");
    const ring = rules.find((r) => r.selector === ".favorite-tile:focus-visible");
    assert.ok(ring && /outline: 3px solid var\(--focus-ring\);/.test(ring.body) && /outline-offset: 2px;/.test(ring.body), "the focus ring of today");
    assert.match(ring.body, /transition: none;/, "the 160 ms colour transition belongs to the edge: the focus ring does not fade in from transparent");
  });

  it("reduced motion, edit mode: hovering a link tile gives the dashed 2 px outline its own colour back, the hover edge never repaints it (decision 3)", async () => {
    const styles = stripCssComments(await newtabCssText());
    assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.desktop\[data-edit="true"\] \.desktop-grid > \.favorite-tile:hover:not\(:disabled\):not\(:focus-visible\) \{\s*outline-color: var\(--edit-outline, currentColor\);\s*\}\s*\}/);
    const dashed = cssRulesOf(styles).find((r) => r.selector === '.desktop[data-edit="true"] .desktop-grid > [data-widget-id]' && /outline: 2px dashed var\(--edit-outline, currentColor\);/.test(r.body));
    assert.ok(dashed, "the dashed outline rule of reduced-motion edit mode names the same colour");
  });

  it("forced colors: the ring of a just-added tile has no colour transition (the resting transparent outline is CanvasText there, the ring would start black)", async () => {
    const forced = cssRulesOf(await newtabCssText()).find((r) => r.selector === '.desktop-grid > .favorite-tile[data-just-added], .desktop[data-edit="true"] .desktop-grid > .favorite-tile[data-just-added]' && /Highlight/.test(r.body));
    assert.ok(forced, "the forced-colors just-added rule");
    assert.match(forced.body, /outline: 3px solid Highlight;/);
    assert.match(forced.body, /transition: none;/);
  });

  it("the pending favicon chip comment names --letter-circle, not the old square chip colour (decision 5)", async () => {
    const css = await newtabCssText();
    const m = css.match(/(\/\* Default-favicon check in flight[\s\S]*?\*\/)\s*\.favorite-icon\[data-icon-check="pending"\]/);
    assert.ok(m, "the comment above the pending rule");
    assert.match(m[1], /--letter-circle/);
    assert.match(m[1], /domain colour/);
  });

  it("uses a black/white accent instead of blue, with a theme-aware button contrast color", async () => {
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(tokens, /--color-primary: #15130f;/);
    assert.match(tokens, /--color-on-primary: #ffffff;/);
    assert.match(tokens, /--color-primary: #f5f2ec;/, "dark primary");
    assert.match(tokens, /--color-on-primary: #151310;/, "dark on-primary");
    assert.match(tokens, /--primary: var\(--color-primary\);/);
    assert.match(tokens, /--primary-contrast: var\(--color-on-primary\);/);
    assert.doesNotMatch(tokens, /--color-primary: #1473e6/);
    assert.doesNotMatch(tokens, /--color-primary: #4d9aff/);
    const controls = await readFile(new URL("../src/controls.css", import.meta.url), "utf8");
    assert.match(controls, /\.button--primary\s*\{[^}]*color: var\(--primary-contrast\);/s);
  });

  it("sizes every tile from the cell box (no --tile-height), keeps the weather tile slots, and has no weather panel", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /\.weather-panel/);
    assert.doesNotMatch(css, /--weather-tile-height/);
    assert.doesNotMatch(css, /--weather-reserve/);
    assert.doesNotMatch(css, /--tile-height/);
    assert.match(css, /\.weather-tile__values\s*\{[^}]*max-width: 100%;[^}]*overflow: hidden;/s);
    assert.match(css, /\.weather-tile__secondary\s*\{[^}]*color: var\(--color-text\);/s);
    assert.match(css, /\.weather-tile\[data-w="2"\]\[data-h="2"\] \.weather-tile__primary\s*\{/);
    assert.match(css, /\.sr-only\s*\{/);
  });
  it("derives tile size from the displayed cell and reuses the shared icon module for the chrome tiles and the badge", async () => {
    const code = await source();
    const tiles = await tileSource();
    assert.match(code, /from "\.\/icons\.js"/);
    assert.doesNotMatch(code, /dataset\.tileSize/); // docs/tile-size-1x2.md decision 8: data-w / data-h only
    assert.match(tiles, /createIconNode\(icon, \{ size: 20 \}\)/);
    assert.match(tiles, /createIconNode\("minus", \{ size: 12 \}\)/);
    for (const text of [code, tiles, await firstRunSource(), await settingsSource(), await windowsSource(), await gridActionsSource()]) {
      assert.doesNotMatch(text, /dataset\.tileSize/);
      assert.doesNotMatch(text, /tileSpan/);
      assert.doesNotMatch(text, /"⚙"/);
      assert.doesNotMatch(text, /"‹"/);
      assert.doesNotMatch(text, /"›"/);
      assert.doesNotMatch(text, /"✎"/);
    }
  });
  it("builds icon/color/size choices as native radiogroups instead of <select>", async () => {
    const code = await windowsSource();
    assert.doesNotMatch(await source(), /createNode\("select"/);
    assert.doesNotMatch(code, /createNode\("select"/);
    assert.match(code, /function createSegmentedControl\(/);
    assert.match(code, /input\.type = "radio";/);
  });

  it("has a desktop dialog shell: modal role, add-link branch, atomic mutation runner, live region", async () => {
    const code = await source();
    const windows = await windowsSource();
    assert.match(windows, /function openDesktopDialog\(dialog, \{ opener = focusedWidgetId\(\) \} = \{\}\)/);
    assert.match(windows, /function closeDesktopDialog\(/);
    assert.match(windows, /root\.setAttribute\("aria-modal", "true"\);/);
    assert.match(windows, /case "add-link":/);
    assert.match(code, /async function runDesktopMutation\(action, \{ renderPending = true, onFailure = null \} = \{\}\)/);
    assert.match(windows, /widgetsService\.addFavorite\(payload, \{ columns \}\)/); // saveLink
    assert.match(await moduleSource("statusLine.js"), /function announce\(text, \{ inWindow = false \} = \{\}\)/);
    assert.match(code, /function announce\(text, options\) \{ return statusLine\.announce\(text, options\); \}/);
    assert.match(code, /querySelector\("#desktop-live"\)/);
    assert.match(await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8"), /role: "alert"|"role", "alert"/, "the error line of a window is the shell's");
  });

  it("clears the page status after 8 s or at the next action; the ensure failure is exempt from the timer only", async () => {
    const code = await source();
    const status = await moduleSource("statusLine.js");
    assert.match(status, /DESKTOP_STATUS_MS = 8000/);
    assert.match(status, /if \(text !== "" && !persist\) desktopStatusTimer = setTimeout\(\(\) => showDesktopStatus\(""\), DESKTOP_STATUS_MS\);/);
    assert.match(code, /if \(favoritesBusy\) return false;\n  showDesktopStatus\(""\);/);
    // Final review: a missing system tile must keep its explanation until the next action (no 8 s clear).
    assert.match(code, /if \(widgetsEnsureFailed\) showDesktopStatus\(ENSURE_FAILED_MESSAGE, \{ persist: true \}\);/);
  });

  it("Delete lives only in the confirm", async () => {
    const code = await windowsSource();
    const page = await source();
    // AS-MO-02/03: Delete lives only in the confirm-delete dialog.
    const bodyOf = (name) => {
      const start = code.indexOf(`function ${name}(`);
      assert.ok(start > -1, name);
      return code.slice(start, code.indexOf("\n}\n", start));
    };
    assert.match(bodyOf("buildDialogContent"), /action: "delete",\s*words: \["Delete", "Deleting\\u2026"\],\s*danger: true,/);
    assert.doesNotMatch(code, /\[data-favorite-action="delete"\]/);
    assert.doesNotMatch(page, /\[data-favorite-action="delete"\]/);
    assert.doesNotMatch(code, /Delete inside the edit dialog/);
    assert.doesNotMatch(page, /Delete inside the edit dialog/);
  });
  it("drops the dead min-width already overridden for every .favorite-input use site", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /min-width: min\(320px, 100%\);/);
  });

  it("drops the dead close-settings button — Escape and an outside click already close the panel", async () => {
    const code = await source();
    assert.doesNotMatch(code, /"close-settings"/);
    assert.doesNotMatch(code, /favorites-panel__footer/);

    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /\.favorites-panel__footer/);
  });

  it("links each switch of Edit weather to its visible label for assistive tech, and names the sizes, which have none", async () => {
    const code = await weatherWindowSource();
    assert.match(code, /choices\.setAttribute\("aria-labelledby", id\);/);
    assert.match(code, /sizes\.setAttribute\("aria-label", "Size"\);/);
  });

  it("the bootstrap has no migration step: early newer check, then ensureWidgetsLayout, then getState (AS-RM-05)", async () => {
    const code = await source();
    assert.match(code, /from "\.\/widgetsStore\.js"/);
    assert.match(await settingsSource(), /^import \{ ENSURED_IDS, INVALID_WIDGETS_MESSAGE \} from "\.\/widgetsStore\.js";$/m);
    assert.match(await gridActionsSource(), /^import \{ INVALID_WIDGETS_MESSAGE \} from "\.\/widgetsStore\.js";$/m);
    assert.match(code, /import \{\s*WIDGETS_META_KEY,\s*createWidgetsStore,\s*ensureWidgetsLayout,\s*hasEverySystemTile,\s*inspectWidgetsMeta,\s*resetUnreadableWidgets\s*\} from "\.\/widgetsStore\.js";/);
    const boot = code.slice(code.indexOf("if (favoritesRoot) {\n  void (async () => {"), code.indexOf("})();", code.indexOf("if (favoritesRoot)")));
    const order = ['const metaKind = inspectWidgetsMeta(rawMeta);', 'metaKind === "newer"', 'metaKind === "invalid"', "await ensureWidgetsLayout(syncStorageArea, { screen: firstScreen() });", 'ensured.meta === "invalid"', "widgetsState = await widgetsService.getState();"].map((n) => boot.indexOf(n));
    assert.ok(order.every((i) => i >= 0), order.join());
    assert.deepEqual([...order].sort((a, b) => a - b), order);
    assert.match(boot, /if \(metaKind === "newer"\) \{\s*widgetsNewer = true;\s*renderFavorites\(\);\s*await readStoredCity\(\);[^\n]*\s*return;\s*\}/);
    // run 51 (docs/unreadable-grid-reset.md decision 4): an invalid meta shows the screen, the same shape of exit, in two places
    assert.match(boot, /if \(metaKind === "invalid"\) \{\s*widgetsUnreadable = true;\s*renderFavorites\(\);\s*await readStoredCity\(\);[^\n]*\s*return;\s*\}/);
    // the second exit sits OUTSIDE the try whose catch sets widgetsEnsureFailed: a render that throws is not swallowed as an ensure failure
    assert.match(boot, /const ensured = await ensureWidgetsLayout\(syncStorageArea, \{ screen: firstScreen\(\) \}\);\s*ensuredInvalid = ensured\.meta === "invalid";\s*\} catch \{\s*widgetsEnsureFailed = true;\s*\}\s*\}\s*if \(ensuredInvalid\) \{\s*widgetsUnreadable = true;\s*renderFavorites\(\);\s*await readStoredCity\(\);[^\n]*\s*return;\s*\}/);
  });

  it("the early meta read sits in its own try whose catch sets no lock flag, and the boot goes on (AS-RM-05b)", async () => {
    const code = await source();
    const boot = code.slice(code.indexOf("if (favoritesRoot) {\n  void (async () => {"), code.indexOf("})();", code.indexOf("if (favoritesRoot)")));
    assert.match(
      boot,
      /let rawMeta = \{\};\s*try \{\s*if \(hasStorageArea\(syncStorageArea\)\) rawMeta = await syncStorageArea\.get\(WIDGETS_META_KEY\);\s*\} catch \{\s*rawMeta = \{\};\s*\}/
    );
    const early = boot.slice(boot.indexOf("let rawMeta = {};"), boot.indexOf("const metaKind = inspectWidgetsMeta(rawMeta);"));
    assert.doesNotMatch(early, /widgetsNewer|favoritesError|renderFavorites|return/);
    // the only other read, getState, has its own catch that shows the storage error text
    assert.match(boot, /widgetsState = await widgetsService\.getState\(\);\s*\} catch \(error\) \{\s*favoritesError = error instanceof Error \? error\.message : String\(error\);/);
  });

  it("no legacy tileSize is left anywhere in src/: not the field, not TILE_SIZES, not isOptionalTileSize (run 51 decision 3, AS-UGR-20)", async () => {
    for (const { name, text } of await allSrc()) {
      assert.doesNotMatch(text, /tileSize|TILE_SIZES|isOptionalTileSize/, name);
    }
  });

  it("no migration symbol or deleted message string is left anywhere in src/ (AS-RM-05)", async () => {
    const files = (await readdir(new URL("../src/", import.meta.url))).filter((name) => /\.(js|css|html)$/.test(name));
    const banned = [
      /migrateToWidgets/, /migrateWidgetsToV2/, /migrateWidgetsToV3/, /widgetsMigrationFailed/, /centerShift/, /migrateV1ToV2/, /isValidGridV2/,
      /defaultColumnsForItems/, /V1_WIDGETS_MESSAGE/, /V1_MAX_COLUMNS/, /GRID_POSITIONS/, /Couldn't move your favorites/, /still being updated to the new layout/
    ];
    for (const name of files) {
      const text = await readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
      for (const pattern of banned) assert.doesNotMatch(text, pattern, `${name}: ${pattern}`);
    }
  });

  it("shows long page messages (newer-version, storage error) in full, without the status line clamp", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /\.status--full\s*\{[^}]*-webkit-line-clamp: unset;/s);
    assert.match(css, /\.status--full\s*\{[^}]*overflow: visible;/s);
    assert.match(css, /\.status--full\s*\{[^}]*white-space: normal;/s);
    assert.match(css, /\.status--full\s*\{[^}]*display: block;/s);
    const code = await source();
    assert.match(code, /createStatus\(favoritesError, \{ error: true, live: "assertive", full: true \}\)/);
    assert.match(code, /status--full/);
  });

  it("keeps keyboard focus across re-renders: the focused tile or badge is found again by widget id", async () => {
    const code = await source();
    assert.match(code, /let pendingFocus = null;/);
    assert.match(code, /function applyPendingFocus\(\)/);
    assert.doesNotMatch(code, /pendingGearFocus/);
    assert.match(code, /function focusedWidgetId\(\)/);
    assert.match(code, /closest\("\[data-widget-id\], \[data-remove-for\]"\)/);
    assert.match(code, /function restoreFocus\(target\)/);
    const render = code.slice(code.indexOf("function renderDesktop()"), code.indexOf("// A resize only re-renders"));
    assert.ok(render.indexOf("const focusTarget = focusedWidgetId();") < render.indexOf("favoritesRoot.replaceChildren(grid);"));
    assert.ok(render.indexOf("favoritesRoot.replaceChildren(grid);") < render.indexOf("restoreFocus(focusTarget);"));
  });

  it("no longer publishes a weather reserve: weather tiles are cells of the desktop grid", async () => {
    const code = await source();
    assert.doesNotMatch(code, /ResizeObserver\(publishWeatherReserve\)/);
    assert.doesNotMatch(code, /--weather-reserve/);
    assert.match(code, /createWeatherMetricTile\(item, cell, view\)/);
  });
  it("locks the grid with the newer-version message before anything else and runs the bootstrap in order (R7)", async () => {
    const code = await source();
    assert.match(code, /if \(widgetsNewer\) \{\s*favoritesRoot\.replaceChildren\(createStatus\(NEWER_WIDGETS_MESSAGE/);
    assert.ok(code.indexOf("if (widgetsNewer)") < code.indexOf("if (widgetsUnreadable)") && code.indexOf("if (widgetsUnreadable)") < code.indexOf("if (!widgetsState) {\n    // Unavailable APIs"));
    assert.match(code, /const metaKind = inspectWidgetsMeta\(rawMeta\);/);
    assert.match(code, /metaKind === "newer"/);
    assert.match(code, /await ensureWidgetsLayout\(syncStorageArea, \{ screen: firstScreen\(\) \}\)/);
    assert.match(code, /widgetsEnsureFailed = true;/);
    const boot = code.slice(code.indexOf("if (favoritesRoot) {\n  void (async () => {"), code.indexOf("})();", code.indexOf("if (favoritesRoot)")));
    const order = ['const metaKind = inspectWidgetsMeta(rawMeta);', 'metaKind === "newer"', 'metaKind === "invalid"', "await ensureWidgetsLayout(syncStorageArea, { screen: firstScreen() });", 'ensured.meta === "invalid"', "widgetsState = await widgetsService.getState();"].map((n) => boot.indexOf(n));
    assert.ok(order.every((i) => i >= 0), order.join());
    assert.deepEqual([...order].sort((a, b) => a - b), order);
  });
  it("starts the bar at a known position before the first render", async () => {
    const html = await readFile(new URL("../src/newtab.html", import.meta.url), "utf8");
    assert.doesNotMatch(html, /id="favorites"[^>]*data-position/);
  });

  it("uses one shared tooltip layer appended to body and placed by placeTooltip", async () => {
    const code = await source();
    const tooltip = await moduleSource("pageTooltip.js");
    assert.match(tooltip, /tooltipLayer\.id = "tooltip";/);
    assert.match(tooltip, /tooltipLayer\.setAttribute\("role", "tooltip"\);/);
    assert.match(tooltip, /document\.body\.appendChild\(tooltipLayer\);/);
    assert.match(tooltip, /placeTooltip\(/);
    assert.doesNotMatch(code, /createTooltip/);
    assert.doesNotMatch(tooltip, /createTooltip/);
    assert.match(code, /pageTooltip\.suppressOnFocus\(true\);/);
    assert.match(tooltip, /suppressOnFocus\(suppress\) \{\s*suppressTooltipOnFocus = suppress;\s*\}/);
    assert.match(code, /function renderDesktop\(\) \{[\s\S]*?hideTooltip\(\);/);
  });
  it("shows tooltips in normal mode only: guard in showTooltipFor, hidden on edit toggle and drag press", async () => {
    const code = await source();
    assert.match(await moduleSource("pageTooltip.js"), /function showTooltipFor\(trigger, owner\) \{\s*if \(!mayShow\(\)\) return;/);
    assert.match(code, /mayShow: \(\) => !\(desktopUi\.editMode \|\| dragSession\)/);
    assert.match(code, /function setEditMode\(on\) \{[\s\S]*?hideTooltip\(\);/);
    assert.match(code, /function beginPointerDrag\([\s\S]*?hideTooltip\(\);[\s\S]*?dragSession = \{/);
  });

  it("styles the tooltip as a fixed layer with no per-tile edge rules", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /\.tooltip \{\s*position: fixed;/);
    assert.doesNotMatch(css, /:first-child > \.tooltip/);
    assert.doesNotMatch(css, /:nth-child\(2\) > \.tooltip/);
    assert.doesNotMatch(css, /:last-child > \.tooltip/);
    assert.doesNotMatch(css, /\[data-tooltip-trigger\]:(hover|focus-visible) > \.tooltip/);
  });
});

describe("newtab city modal source", () => {
  const between = (code, from, to) => {
    const start = code.indexOf(from);
    const end = code.indexOf(to, start + from.length);
    assert.ok(start > -1 && end > start, `${from} .. ${to}`);
    return code.slice(start, end);
  };

  it("opens the city window as a desktop dialog of its own under body, present only while open", async () => {
    const code = await windowsSource();
    const page = await source();
    const open = between(code, "function openDesktopDialog(", "function closeDesktopDialog(");
    assert.match(open, /root\.setAttribute\("role", "dialog"\);\s*root\.setAttribute\("aria-modal", "true"\);\s*root\.setAttribute\("aria-labelledby", "desktop-dialog-title"\);/);
    assert.match(open, /document\.body\.append\(backdrop, root\);/);
    assert.match(code, /return dialog\.kind === "city" \? cityWindowStep\(\) : settingsWindowStep\(\);/);
    assert.match(windowsDeps(page), /\n  cityWindowStep: \(\) => weatherScreen\.cityWindowStep,\n  settingsWindowStep: \(\) => settingsScreen\.settingsStep,\n/);
    assert.match(open, /step = buildDialogContent\(root, dialog\);[\s\S]*desktopShell\.open\(step\);/);
    assert.match(code, /desktopShell\?\.dispose\(\);\s*desktopShell = null;/);
    assert.match(code, /document\.querySelectorAll\("\.desktop-dialog, \.desktop-backdrop"\)\.forEach\(\(node\) => node\.remove\(\)\);\s*desktopDialogRoot = null;/);
  });

  it("makes the desktop inert while a window is open and restores it on close", async () => {
    const code = await windowsSource();
    const show = between(code, "function openDesktopDialog(", "function closeDesktopDialog(");
    const hide = between(code, "function closeDesktopDialog(", "\n}\n");
    assert.match(show, /favoritesRoot\.inert = true;/);
    assert.match(show, /hideTooltip\(\);/);
    assert.match(hide, /favoritesRoot\.inert = false;/);
    assert.doesNotMatch(code, /favoritesPanelRoot/);
    assert.doesNotMatch(await source(), /favoritesPanelRoot/);
  });
  it("focuses the city field outside the first opening of the first run and returns focus to the opener, looked up at close time", async () => {
    const code = await source();
    const weather = await screenSource();
    const windows = await windowsSource();
    assert.match(between(weather, "function buildCityStep(", "\n}\n"), /focus: \(\) => picker\.input,/);
    assert.match(between(await firstRunSource(), "const cityWizardStep = {", "\n};\n"), /if \(opened\) return picker\.input;\s*opened = true;\s*return null;/);
    assert.match(code, /openDesktopDialog\(\{ kind: "city", id: target\.dataset\.metricId \}, \{ opener: \{ id: "weather:hint", badge: false \} \}\);/);
    assert.match(windows, /if \(restoreFocusTo\) focusWidgetTarget\(\[restoreFocusTo, fallback\]\.flat\(\), \{ preventScroll: true, reveal, tooltip \}\);/);
    assert.match(code, /const EDIT_TILE_SELECTOR = '\[data-widget-id="chrome:edit"\]';/);
    assert.match(weather, /const HINT_TILE_SELECTOR = '\[data-widget-id="weather:hint"\]';/);
    assert.doesNotMatch(code, /CHANGE_CITY_SELECTOR/);
    assert.doesNotMatch(windows, /CHANGE_CITY_SELECTOR/);
    assert.doesNotMatch(weather, /CHANGE_CITY_SELECTOR/);
    assert.doesNotMatch(await firstRunSource(), /CHANGE_CITY_SELECTOR/);
  });
  it("orders the single Escape handler: tooltip, first run, window (the city field first)", async () => {
    const code = await source();
    const handler = between(code, 'if (event.key !== "Escape")', 'if (event.key !== "Tab"');
    const order = [
      'tooltip: pageTooltip.isShown()',
      "onboardingWizard: Boolean(firstRunScreen.openWizardRoot())",
      'layer === "tooltip"',
      'layer === "onboardingWizard"',
      'layer === "dialog"',
      'layer === "exitEdit"'
    ].map((n) => handler.indexOf(n));
    assert.ok(order.every((i) => i >= 0), order.join());
    assert.deepEqual([...order].sort((a, b) => a - b), order);
    assert.match(handler, /if \(event\.repeat \|\| firstRunScreen\.wizardHoldsWork\(\) \|\| \(firstRunScreen\.wizardDepth\(\) && wizardFresh\(\)\)\) return;\s*if \(firstRunScreen\.wizardDepth\(\) \|\| !weatherScreen\.openCityBlock\(\)\.escape\(\)\) pressWizard\(\);/);
    const wizard = await firstRunSource();
    assert.match(wizard, /wizardHoldsWork: \(\) => Boolean\(wizardWorks\),/);
    assert.match(wizard, /wizardDepth: \(\) => wizardShell\?\.depth \?\? 0,/);
    assert.match(await tooltipSource(), /isShown: \(\) => !tooltipLayer\.hidden/);
    assert.match(handler, /if \(!event\.repeat && !weatherScreen\.openCityBlock\(\)\?\.escape\(\)\) windowsScreen\.dialogShell\(\)\.escape\(\);/, "one level for one press");
  });
  it("traps Tab inside the modal; open list items are part of the cycle, hidden controls are not", async () => {
    const code = await source();
    const trap = between(code, 'if (event.key !== "Tab" || !trapRoot) return;', "});");
    assert.doesNotMatch(trap, /select-city/);
    assert.match(trap, /const controls = tabTrapFocusables\(trapRoot\)/);
    assert.match(code, /function tabTrapFocusables\(trapRoot\)[\s\S]*node\.inert \|\| node\.hidden/);
  });

  it("a pressed soft button of a window takes the next step of its fill, not while it works; the main and the red one keep theirs (docs/window-shell.md, Controls)", async () => {
    const css = stripCssComments(await readFile(new URL("../src/windows.css", import.meta.url), "utf8"));
    const rules = [...css.matchAll(/([^{}]*\.window-button[^{}]*:active[^{}]*)\{([^}]*)\}/g)].map((m) => [m[1].trim(), m[2].trim()]);
    assert.deepEqual(rules, [[".window-button:active:not(:disabled, [data-working], .window-button--primary, .window-button--danger)", "background: var(--chip-fill-included-hover);"]]);
    assert.ok(css.indexOf(".window-button:active") > css.indexOf(".window-button:hover:not(:disabled)"), "after the hover of the same strength");
  });

  it("a click brings a cut starter tile and the field of the city whole into view (docs/small-defects.md decision 1)", async () => {
    assert.match(await firstRunSource(), /onboardingStarterChecks\[index\] = box\.checked;\s*screen\.clear\(\);\s*tile\.scrollIntoView\(\{ block: "nearest" \}\);/);
    assert.match(await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8"), /input\.addEventListener\("click", \(\) => field\.scrollIntoView\(\{ block: "nearest" \}\)\);/);
  });

  it("window controls get a transparent 2px outline only while focused, plus the soft ring", async () => {
    const css = stripCssComments(await readFile(new URL("../src/windows.css", import.meta.url), "utf8"));
    assert.match(css, /\.window :is\(\.window-button, \.section-tile, \.row, \.icon-button\):focus-visible,\s*\.window \.choice:has\(:focus-visible\) \{[^}]*outline: 2px solid transparent;\s*outline-offset: 2px;\s*box-shadow: 0 0 0 2px var\(--panel\), 0 0 0 4px var\(--focus-overlay-ring\);/);
    assert.match(css, /\.window :is\(\.row, \.row-choice > \.choice\):is\(:focus-visible, :has\(:focus-visible\)\) \{[^}]*box-shadow: inset 0 0 0 2px var\(--focus-overlay-ring\);/);
    assert.doesNotMatch(css, /:focus-visible \{\s*outline: 3px/);
  });

  it("the Tab trap covers the first run or the desktop dialog, whichever is open", async () => {
    const code = await source();
    assert.match(code, /const trapRoot = firstRunScreen\.openWizardRoot\(\) \?\? windowsScreen\.dialogRoot\(\);/);
    assert.match(await firstRunSource(), /openWizardRoot: \(\) => onboardingWizardRoot,/);
  });

  it("keeps Tab on the page (preventDefault) when every modal control is disabled", async () => {
    const code = await source();
    const trap = between(code, 'if (event.key !== "Tab" || !trapRoot) return;', "});");
    assert.match(trap, /if \(controls\.length === 0\) \{\s*event\.preventDefault\(\);[^\n]*\s*return;\s*\}/);
  });

  it("the automatic wizard never reopens after it was already shown this page load", async () => {
    const code = await firstRunSource();
    assert.match(code, /let onboardingWizardShownThisLoad = false;/);
    const auto = between(code, "function maybeShowOnboardingWizard(", "\n}\n");
    assert.match(auto, /if \(deps\.openedAsOptions\(\) \|\| onboardingWizardRoot \|\| deps\.windowOpen\(\) \|\| onboardingWizardShownThisLoad\) return;/);
    const show = between(code, "function showOnboardingWizard(", "\n}\n");
    assert.match(show, /onboardingWizardShownThisLoad = true;/);
  });

  it("ignores backdrop clicks right after opening and remembers focus inside the wizard", async () => {
    const code = await firstRunSource();
    const page = await source();
    const build = between(code, "function buildOnboardingWizard()", "function hideOnboardingWizard(");
    assert.match(code, /const wizardFresh = \(\) => performance\.now\(\) - wizardStepAt < deps\.dialogBackdropGuardMs\(\);/);
    assert.match(firstRunDeps(page), /\n  dialogBackdropGuardMs: \(\) => DIALOG_BACKDROP_GUARD_MS,\n/);
    const windows = await windowsSource();
    assert.match(windows, /^export const DIALOG_BACKDROP_GUARD_MS = 300;/m);
    assert.match(page, /import \{ ADD_TILE_SELECTOR, DIALOG_BACKDROP_GUARD_MS, createWindowsScreen \} from "\.\/windowsScreen\.js";/);
    assert.match(build, /backdrop\.addEventListener\("click", \(event\) => \{\s*if \(event\.detail < 2 && !wizardFresh\(\) && !wizardWorks\) pressWizard\(\);/);
    assert.match(build, /addEventListener\("focusin", \(\) => \{\s*onboardingWizardHadFocus = true;/);
    assert.doesNotMatch(build, /addEventListener\("pointerup"/);
    assert.match(build, /backdrop\.addEventListener\("mousedown", \(event\) => event\.preventDefault\(\)\);/, "a press on the backdrop keeps the focus");
    assert.match(windows, /if \(Date\.now\(\) - desktopDialogOpenedAt < DIALOG_BACKDROP_GUARD_MS \|\| busy\(\)\) return;\s*desktopShell\.outside\(\);/, "the same for the backdrop of a window");
  });

  it("runs a city change with a timeout, clears the read error and redraws the weather", async () => {
    const code = await source();
    const weather = await screenSource();
    const change = between(weather, "async function storeCity(", "\n}\n");
    assert.match(change, /dropCityChange\(\);/);
    assert.match(change, /done = await withTimeout\(save\(\)\);/);
    assert.match(change, /else if \(changed\) takeNewCity\(done\);\s*drawWeather\(\);/);
    assert.match(between(weather, "function takeNewCity(", "\n}\n"), /weatherLocationError = "";/);
    assert.match(weather, /const CITY_REQUEST_TIMEOUT_MS = 15000;/);
    assert.match(weather, /new WeatherApiError\("Request timed out", \{ kind: "timeout" \}\)/);
    assert.doesNotMatch(code, /The request took too long/);
    assert.doesNotMatch(weather, /The request took too long/);
    const api = await readFile(new URL("../src/weatherApi.js", import.meta.url), "utf8");
    assert.match(api, /The request took too long\. Check your connection and try again\./);
  });
  it("shows only classified error text: no raw error message reaches the city picker, boot error or start result", async () => {
    const code = await source();
    const wizard = await firstRunSource();
    const weather = await screenSource();
    const picker = await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8");
    assert.equal(wizard.match(/picker\.fail\(weatherErrorMessage\(done\.failure\), /g)?.length, 1, "the first run");
    assert.equal(code.match(/picker\.fail\(/g), null, "none left in the page script");
    assert.equal(weather.match(/picker\.fail\(weatherErrorMessage\(done\.failure\), /g)?.length, 1, "the change");
    for (const text of [code, weather, wizard]) assert.doesNotMatch(text, /picker\.fail\([^\n]*failure\.message|String\(done\.failure\)/);
    assert.match(picker, /say\(error \? weatherErrorMessage\(error\) : "", Boolean\(error\)\);/);
    assert.match(picker, /throw new Error\(locationErrorMessage\(surface, failure\)\);/, "the only message the lookup passes on is classified");
    assert.match(weather, /weatherLocationError = weatherErrorMessage\(error\);/);
    for (const text of [code, weather, wizard]) assert.doesNotMatch(text, /weatherLocationError = error/);
    const start = weather.indexOf("async function startWeather()");
    assert.ok(start > -1);
    const startBody = weather.slice(start, weather.indexOf("\n}\n", start));
    assert.match(startBody, /error: weatherErrorMessage\(error\)/);
    assert.doesNotMatch(startBody, /error\.message|String\(error\)/);
    assert.doesNotMatch(picker, /innerHTML/);
  });
  it("builds the city picker and its buttons from text nodes with the approved strings, never innerHTML", async () => {
    const code = await source();
    const wizard = await firstRunSource();
    const weather = await screenSource();
    const picker = await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8");
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.doesNotMatch(picker + shell, /innerHTML/);
    assert.match(picker, /Object\.assign\(input, \{ id: "city-picker-input", name: "city", type: "text" \}\);/);
    assert.doesNotMatch(picker, /required|\.select\(\)/);
    for (const text of ['title: "Where should we show weather?"', 'createWizardButton("skip", "Skip"', 'createWizardButton("continue", "Continue"']) {
      assert.ok(wizard.includes(text), text);
    }
    assert.ok(weather.includes('button.setAttribute("aria-label", "Set a city")'), "the hint tile");
    for (const text of ['"Search for a city"', '"Use my location"', '"Your city"']) assert.ok(picker.includes(text), text);
    assert.ok(!code.includes("Current: ") && !weather.includes("Current: ") && !wizard.includes("Current: "), "Current: removed");
  });

  it("styles the windows and the first run above the panel and tooltip, with a readable placeholder", async () => {
    const css = await appStyles();
    assert.match(css, /\.onboarding-wizard \{[^}]*position: fixed;[^}]*z-index: 100;/s);
    assert.match(css, /\.desktop-backdrop \{[^}]*z-index: 100;[^}]*background: var\(--surface-backdrop\);/s);
    assert.match(css, /\.desktop-dialog \{[^}]*z-index: 101;[^}]*width: min\(var\(--surface-modal-max-width\), calc\(100vw - 2 \* var\(--viewport-margin\)\)\);[^}]*max-height: calc\(100vh - 2 \* var\(--viewport-margin\)\);\s*overflow-y: auto;/s);
    const controls = await readFile(new URL("../src/controls.css", import.meta.url), "utf8");
    assert.match(controls, /\.favorite-input::placeholder \{[^}]*color: var\(--muted\);[^}]*opacity: 1;/s);
    for (const name of ["surfaces.css", "newtab.css"]) {
      assert.doesNotMatch(await readFile(new URL(`../src/${name}`, import.meta.url), "utf8"), /::placeholder/, name);
    }
    assert.doesNotMatch(css, /\.onboarding-wizard[^{]*\{[^}]*transition/s);
  });
});

describe("newtab onboarding wizard boot source", () => {
  function bootstrap(code) {
    const start = code.indexOf("if (favoritesRoot) {\n  void (async () => {");
    assert.ok(start >= 0, "bootstrap start");
    return code.slice(start, code.indexOf("})()", start));
  }

  // docs/onboarding-wizard.md decision 1: ONE decision point, before the first render.
  const betweenIn = (code, from, to) => {
    const start = code.indexOf(from);
    assert.ok(start > -1, from);
    const end = code.indexOf(to, start + from.length);
    assert.ok(end > start, `${from} .. ${to}`);
    return code.slice(start, end);
  };
  const functionBody = (code, name) => betweenIn(code, `function ${name}(`, "\n}\n");

  it("takes the wizard decision once, in the bootstrap, BEFORE the first render: early check, capped local read, wizard, render, status, weather", async () => {
    const code = await source();
    const wizard = await firstRunSource();
    assert.equal(code.match(/(?<!\.)maybeShowOnboardingWizard\(flags\);/g)?.length, 1);
    assert.equal(code.match(/(?<!\.)maybeShowOnboardingWizard\(/g)?.length, 2); // the pass-on and the one boot call
    assert.match(code, /^function maybeShowOnboardingWizard\(flags\) \{ return firstRunScreen\.maybeShowOnboardingWizard\(flags\); \}$/m);
    assert.match(code, /^function promptLiveState\(\) \{ return firstRunScreen\.promptLiveState\(\); \}$/m);
    assert.match(code, /^function readStoredDesk\(\) \{ return firstRunScreen\.readStoredDesk\(\); \}$/m);
    const boot = bootstrap(code);
    const stateRead = boot.indexOf("widgetsState = await widgetsService.getState();");
    const location = boot.indexOf("await readStoredCity();", stateRead);
    const early = boot.indexOf("onboardingWizardPossible(promptLiveState())");
    const flag = boot.indexOf("await readOnboardingFlags(localStorageArea, syncStorageArea)");
    const call = boot.indexOf("maybeShowOnboardingWizard(flags);");
    const firstRender = boot.indexOf("\n    renderFavorites();\n", call);
    const status = boot.indexOf("if (widgetsEnsureFailed) showDesktopStatus(ENSURE_FAILED_MESSAGE, { persist: true });", firstRender);
    assert.ok(stateRead > 0 && location > stateRead, "state and city are read first");
    assert.match(await screenSource(), /async function readStoredCity\(\) \{[^}]*weatherLocation = await weatherLocationStore\.getLocation\(\);[\s\S]*?weatherLocationKnown = true;\n\}/);
    assert.ok(early > location, "the early check follows the city read");
    assert.ok(flag > early && call > flag, "early check, then the local read, then the decision");
    assert.ok(firstRender > call, "the first render comes after the decision");
    assert.ok(status > firstRender, "render, then the ensure-failure status");
    // run 53 (docs/layers-weather-polish.md decision 10): the boot no longer starts the weather by a call of its own; the hook of the render does
    assert.equal(boot.includes("startWeather("), false, "the load at open starts from the hook of the first render, not from the boot");
    assert.equal(boot.indexOf("readOnboardingFlags", firstRender), -1, "no local boot read after the first render");
    assert.doesNotMatch(code, /\.isDismissed\(\)/);
    assert.doesNotMatch(wizard, /\.isDismissed\(\)/);
    assert.match(
      boot.slice(0, firstRender),
      /try \{\s*if \(onboardingWizardPossible\(promptLiveState\(\)\) && localStorageArea\) \{\s*const flags = await readOnboardingFlags\(localStorageArea, syncStorageArea\);\s*maybeShowOnboardingWizard\(flags\);[^{}]*takeStoredDesk\(await readStoredDesk\(\)\);\s*\}\s*\} catch \{/
    );
    // docs/new-device-onboarding.md decision 8: stopped only by another device's mark or links over a grid without links: one more read, also before the render
    const again = boot.indexOf("takeStoredDesk(await readStoredDesk());");
    assert.ok(again > call && again < firstRender, "the second look at the storage is between the decision and the first render");
    assert.match(boot, /const finishedElsewhere = \(flags\.synced \|\| flags\.hasLinks\) && !flags\.dismissed && !flags\.complete;/);
  });

  it("reads onboarding local flags through onboardingStore (one limit, one get per area)", async () => {
    const code = await source();
    assert.match(code, /import \{ createOnboardingStore, readOnboardingFlags \} from "\.\/onboardingStore\.js";/);
    assert.match(await firstRunSource(), /import \{ ONBOARDING_SYNCED_KEY, markOnboardingSynced \} from "\.\/onboardingStore\.js";/);
    const storeModule = await readFile(new URL("../src/onboardingStore.js", import.meta.url), "utf8");
    assert.match(storeModule, /export async function readOnboardingFlags/);
    assert.match(storeModule, /Promise\.race\(/);
    assert.match(storeModule, /LOCAL_BOOT_KEYS/);
  });

  it("builds onboarding and prompt stores on local storage", async () => {
    const code = await source();
    const wizard = await firstRunSource();
    assert.match(code, /import \{ onboardingWizardPossible \} from "\.\/cityPrompt\.js";/);
    assert.match(wizard, /import \{ shouldShowOnboardingWizard \} from "\.\/cityPrompt\.js";/);
    assert.match(code, /const weatherPromptStore = hasStorageArea\(localStorageArea\) \? createWeatherPromptStore\(localStorageArea\) : null;/);
    assert.match(code, /const onboardingStore = hasStorageArea\(localStorageArea\) \? createOnboardingStore\(localStorageArea\) : null;/);
    assert.doesNotMatch(code, /onFirstRunDismissed/);
    assert.doesNotMatch(code, /weatherPromptStore\.dismiss/);
    assert.doesNotMatch(wizard, /onFirstRunDismissed|weatherPromptStore\.dismiss/);
  });

  it("feeds the pure rules with live state and never replaces an open modal", async () => {
    const code = await firstRunSource();
    const auto = functionBody(code, "maybeShowOnboardingWizard");
    assert.match(
      auto,
      /^function maybeShowOnboardingWizard\(flags\) \{\s*if \(deps\.openedAsOptions\(\) \|\| onboardingWizardRoot \|\| deps\.windowOpen\(\) \|\| onboardingWizardShownThisLoad\) return;/
    );
    assert.match(auto, /shouldShowOnboardingWizard\(\{\s*\.\.\.promptLiveState\(\),\s*\.\.\.flags,/);
    const live = functionBody(code, "promptLiveState");
    for (const part of [
      "locationRead: cityRead()",
      "hasLocation: Boolean(storedLocation())",
      'item.type === "weather-metric" && item.enabled === true',
      "weatherAvailable: Boolean(weatherService && weatherPromptStore && onboardingStore)",
      "gridLocked: deps.gridNewer()"
    ]) {
      assert.ok(live.includes(part), part);
    }
    const page = await source();
    for (const line of ["  openedAsOptions: () => openedAsOptions,", "  windowOpen: () => Boolean(windowsScreen.dialogRoot()),", "  gridNewer: () => widgetsNewer,", "  cityRead: () => weatherScreen.cityRead(),", "  storedLocation: () => weatherScreen.storedLocation(),"]) {
      assert.ok(firstRunDeps(page).includes(`\n${line}\n`), line);
    }
    // docs/weather-screen.md decision 5: the two questions answer with the state of the module itself
    const weather = await screenSource();
    assert.ok(weather.includes("cityRead: () => weatherLocationKnown && !weatherLocationError,"));
    assert.ok(weather.includes("storedLocation: () => weatherLocation,"));
  });

  it("the resize handler renders nothing until the first render has happened (no tile before the decision)", async () => {
    const code = await source();
    const start = code.indexOf('window.addEventListener("resize", () => {');
    assert.ok(start > -1);
    const handler = code.slice(start, code.indexOf("\n});\n", start));
    assert.match(handler, /if \(!widgetsState \|\| widgetsNewer \|\| renderedColumns === 0\) return;/);
  });

  it("veils the desk from showOnboardingWizard and clears it from hideOnboardingWizard, before focus", async () => {
    const code = await firstRunSource();
    const page = await source();
    const both = `${page}\n${code}`;
    assert.equal(both.match(/dataset\.veiled = "true"/g)?.length, 1, "one place sets the veil");
    const show = functionBody(code, "showOnboardingWizard");
    const insert = show.indexOf("onboardingWizardRoot = root;");
    const veil = show.indexOf('favoritesRoot.dataset.veiled = "true"');
    assert.ok(insert > 0 && veil > insert, "the veil is set after the wizard root is mounted");
    for (const later of ["hideTooltip();", "closeAddMenu();", "favoritesRoot.inert = true;"]) {
      assert.ok(show.indexOf(later) > veil, `${later} comes after the veil`);
    }
    assert.equal(both.match(/delete favoritesRoot\.dataset\.veiled/g)?.length, 1, "one place clears the veil");
    assert.equal(page.match(/\brevealDesk\(\)/g)?.length, 2, "revealDesk: the definition and the one handed to the first run");
    assert.match(firstRunDeps(page), /\n  revealDesk: \(\) => revealDesk\(\),\n/);
    assert.equal(code.match(/\brevealDesk\(\)/g)?.length, 1, "hideOnboardingWizard alone");
    const hide = functionBody(code, "hideOnboardingWizard");
    const reveal = hide.indexOf("revealDesk();");
    assert.ok(reveal > hide.indexOf("onboardingWizardRoot.remove();"), "after the wizard is removed");
    assert.ok(reveal < hide.indexOf("focusAfterRenderWithoutScroll("), "the veil is cleared before focus is restored");
    assert.ok(hide.includes("if (favoritesRoot) favoritesRoot.inert = false;"), "the inert line keeps its exact form");
  });

  it("reveals with one CSS fade, none with reduced motion, ended only by the desk's own animationend, with a fallback timer", async () => {
    const code = await source();
    assert.match(code, /const REVEAL_FALLBACK_MS = 400;/);
    const reveal = functionBody(code, "revealDesk");
    const clear = reveal.indexOf("delete favoritesRoot.dataset.veiled;");
    const guard = reveal.indexOf("if (prefersReducedMotion()) return;");
    const set = reveal.indexOf('favoritesRoot.dataset.reveal = "true";');
    assert.ok(clear > 0 && guard > clear && set > guard, "clear the veil, then the reduced-motion guard, then data-reveal");
    assert.equal(code.match(/dataset\.reveal = "true"/g)?.length, 1, "data-reveal is set in one place");
    assert.match(reveal, /setTimeout\(endReveal, REVEAL_FALLBACK_MS\)/);
    assert.match(code, /favoritesRoot\.addEventListener\("animationend", \(event\) => \{\s*if \(event\.target === favoritesRoot && event\.animationName === "desk-reveal"\) endReveal\(\);/);
    assert.match(functionBody(code, "endReveal"), /delete favoritesRoot\.dataset\.reveal;/);
  });

  it("styles the veil (hidden, one screen high, no scroll) and the 200 ms ease-out reveal, off with reduced motion", async () => {
    const css = await appStyles();
    assert.match(css, /\.desktop\[data-veiled="true"\] \{\s*visibility: hidden;\s*height: 100vh;\s*overflow: hidden;\s*\}/);
    assert.match(css, /@keyframes desk-reveal \{\s*from \{ opacity: 0; \}\s*to \{ opacity: 1; \}\s*\}/);
    assert.match(css, /\.desktop\[data-reveal="true"\] \{\s*animation: desk-reveal 200ms ease-out;\s*\}/);
    const reduced = css.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.desktop\[data-reveal="true"\] \{\s*animation: none;\s*\}\s*\}/);
    assert.ok(reduced, "reduced motion: no reveal animation");
  });

  it("opens the onboarding wizard from one boot path, and it takes no focus as it opens", async () => {
    const code = await firstRunSource();
    assert.equal(code.match(/showOnboardingWizard\(/g)?.length, 2); // definition + maybeShowOnboardingWizard call
    assert.match(code, /if \(show\) showOnboardingWizard\(\);/);
    assert.doesNotMatch(functionBody(code, "showOnboardingWizard"), /\.focus\(/);
    assert.match(code, /if \(opened\) return picker\.input;\s*opened = true;\s*return null; \/\/ the address bar keeps it/);
  });

  it("listens to storage changes only while the wizard is open (docs/new-device-onboarding.md decision 4)", async () => {
    const code = await firstRunSource();
    assert.doesNotMatch(await source(), /onChanged\?\.(?:add|remove)Listener\(onSyncChanged\)/);
    assert.equal(code.match(/onChanged/g)?.length, 2);
    const show = functionBody(code, "showOnboardingWizard");
    const listen = show.indexOf("syncStorageArea.onChanged?.addListener(onSyncChanged);");
    assert.ok(listen > 0 && show.indexOf("void checkArrival();") > listen, "the listener, then the check for what came before it");
    assert.match(functionBody(code, "hideOnboardingWizard"), /syncStorageArea\.onChanged\?\.removeListener\(onSyncChanged\);/);
  });

  it("tells a cleared storage by the Edit grid tile, in the check and in the take (docs/new-device-onboarding.md, docs/app-settings.md)", async () => {
    const code = await firstRunSource();
    const page = await source();
    assert.match(functionBody(code, "checkArrival") + functionBody(code, "runArrivalChecks"), /keyTileId: deps\.editTileId\(\),/);
    assert.match(firstRunDeps(page), /\n  editTileId: \(\) => EDIT_TILE_ID,\n/);
    assert.match(functionBody(page, "takeStoredDesk"), /!itemIds\.includes\(EDIT_TILE_ID\)\) return false;/);
  });

  it("onboarding backdrop guards a fresh step, a second click and work in progress, on both steps alike", async () => {
    const code = await firstRunSource();
    const build = betweenIn(code, "function buildOnboardingWizard()", "function hideOnboardingWizard(");
    assert.match(build, /if \(event\.detail < 2 && !wizardFresh\(\) && !wizardWorks\) pressWizard\(\);/);
    assert.match(functionBody(code, "syncWizardStep"), /wizardStepAt = performance\.now\(\);/);
    assert.match(functionBody(code, "pressWizard"), /if \(wizardShell\.depth\) void finishOnboardingWizard\(\);\s*else if \(openCityBlock\(\)\.city\) void continueWizard\(\);\s*else showStarters\(\);/);
  });

  it("a working step of the wizard keeps aria-busy on the card until the work ends", async () => {
    const code = await firstRunSource();
    const hold = functionBody(code, "holdWizard");
    assert.match(hold, /const end = screen\.busy\(button, text\);\s*card\.setAttribute\("aria-busy", "true"\);\s*for \(const control of others\) control\.ariaDisabled = "true";/);
    assert.match(hold, /wizardWorks = \(\) => \{\s*wizardWorks = null;\s*end\(\);\s*for \(const control of others\) control\.ariaDisabled = null;\s*card\.removeAttribute\("aria-busy"\);/);
    assert.doesNotMatch(hold, /\.disabled/, "a control that waits may have the focus");
    assert.match(functionBody(code, "finishOnboardingWizard"), /holdWizard\(wizardStartersStep\.screen, wizardStartersStep\.finish, "Adding\\u2026"\);/);
    assert.match(functionBody(code, "continueWizard"), /holdWizard\(screen, next, "Saving\\u2026"\);/);
  });

  it("keeps the focus where it is while the city request runs: nothing is disabled and a press does not move it", async () => {
    const code = await firstRunSource();
    assert.doesNotMatch(functionBody(code, "continueWizard"), /\.disabled = /);
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    const busy = shell.slice(shell.indexOf("busy(button, text"), shell.indexOf("// The control a step starts on"));
    assert.match(busy, /button\.setAttribute\("aria-busy", "true"\);/);
    assert.doesNotMatch(busy, /\.disabled = /);
    assert.match(shell, /root\.addEventListener\("mousedown", \(event\) => \(early\(event\) \|\| heldAt\(event\.target\)\) && event\.preventDefault\(\), captured\);/);
    assert.match(await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8"), /input\.readOnly = busy;/, "the field is read-only, not disabled");
  });
});

describe("newtab desktop grid source (DOM contract, normal mode)", () => {
  const css = () => readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
  const html = () => readFile(new URL("../src/newtab.html", import.meta.url), "utf8");
  const fn = (code, name) => {
    const start = code.indexOf(`function ${name}(`);
    assert.ok(start > -1, name);
    return code.slice(start, code.indexOf("\n}\n", start));
  };

  it("pins the page shell: one desktop root, a polite live region and a hidden page-level alert line", async () => {
    const markup = await html();
    assert.match(markup, /<main class="desktop" id="favorites" aria-label="Grid" data-edit="false"><\/main>/);
    assert.doesNotMatch(markup, /aria-label="Widgets"/, "the landmark is named Grid (docs/typography-copy.md decision 4; the only place this is pinned)");
    assert.match(markup, /<div class="sr-only" id="desktop-live" role="status" aria-live="polite"><\/div>/);
    assert.match(markup, /<div class="desktop-status" id="desktop-status" role="alert" hidden><\/div>/);
    assert.doesNotMatch(markup, /favorites-panel|favorites-bar|data-position/);
  });

  it("pins the scroll-margin of the tiles (post-onboarding-grid L0-05)", async () => {
    const styles = await css();
    assert.match(styles, /(^|\n)\.desktop-grid > \[data-widget-id\]\s*\{[^}]*scroll-margin:\s*6px/, "a focused tile scrolls ring + offset + 1 px clear of the window edge");
  });

  it("pins the Finish island call (docs/post-onboarding-grid.md)", async () => {
    const code = await firstRunSource();
    const finish = fn(code, "finishOnboardingWizard");
    const island = fn(code, "layOutFinishIsland");
    assert.match(finish, /let written = await layOutFinishIsland\(inputs\);/, "Finish delegates to the island function");
    assert.match(finish, /if \(\(await checkArrival\(\)\) === "gone"\) return;[^]*layOutFinishIsland\(/, "the storage is checked before anything is written");
    assert.match(island, /ownIds: onboardingOwnIds/, "a grid of another device refuses the write under the lock");
    assert.doesNotMatch(finish, /inputs\.length > 0 && widgetsService/, "the call also runs for zero links");
    assert.ok(finish.indexOf("layOutFinishIsland(inputs)") < finish.indexOf("markComplete()"), "island call before the completion flag");
    assert.equal(island.split("addFavorites(").length, 2, "exactly one addFavorites call");
    assert.match(island, /island: \{ rows: viewportRows\(document\.documentElement\.clientHeight, viewportWidth\(\)\) \}/, "island option with the first-screen rows");
    assert.match(island, /columns: currentColumns\(\)/, "columns read at Finish");
    assert.match(island, /if \(inputs\.length >= 1\) throw error;/, "k >= 1 rethrows");
    assert.equal(island.split("healClearedDesk(").length, 2, "exactly one heal");
  });

  it("Finish island: committed flag right after the call for k >= 1, none and no heal for k = 0", async () => {
    const island = fn(await firstRunSource(), "layOutFinishIsland");
    const k0Start = island.indexOf("if (inputs.length === 0) return true;");
    const committed = island.indexOf("onboardingStartersCommitted = true;");
    const heal = island.indexOf("healClearedDesk(");
    const reread = island.indexOf("widgetsService.getState()", committed);
    assert.ok(k0Start > -1 && committed > k0Start, "k = 0 branch comes first");
    const k0 = island.slice(k0Start, committed);
    assert.doesNotMatch(k0, /healClearedDesk|onboardingStartersCommitted = true/, "k = 0 never heals and never marks committed");
    assert.equal(island.split("onboardingStartersCommitted = true").length, 2, "the flag is set once");
    assert.ok(committed < reread && reread < heal, "flag, then re-read, then heal");
  });

  it("Finish island: a failing re-read after the write ends in the failed heal outcome, not in the add error (backlog 76)", async () => {
    const island = fn(await firstRunSource(), "layOutFinishIsland");
    const committed = island.indexOf("onboardingStartersCommitted = true;");
    const tail = island.slice(committed);
    assert.match(tail, /try \{[\s\S]*widgetsService\.getState\(\)[\s\S]*healClearedDesk\([\s\S]*\} catch \{[\s\S]*outcome = \{ state: deps\.gridState\(\), healed: false, failed: true \};/, "re-read and heal in a try, a catch gives the failed outcome");
    assert.match(island, /if \(addedIds === null\) return false;[^]*onboardingStartersCommitted = true;/, "a refused write commits nothing");
    assert.match(tail, /if \(outcome\.healed \|\| outcome\.failed\) onboardingHealOutcome = outcome;/, "the failed outcome is kept for the closing exits");
  });

  it("a failed Finish puts the focus back on Finish (backlog 77)", async () => {
    const code = await firstRunSource();
    const show = fn(code, "showFinishError");
    assert.match(show, /if \(locked \|\| !onboardingWizardRoot\.contains\(document\.activeElement\)\) finish\.focus\(\);/, "not when the focus is already inside the wizard, unless the list is locked");
    assert.ok(show.indexOf("wizardWorks();") < show.indexOf("finish.focus()"), "only when Finish works again");
    const finish = fn(code, "finishOnboardingWizard");
    assert.equal(finish.split("showFinishError(").length - 1, 2, "the add error and the completion-flag error");
  });

  it("pins the 56px label fit of link tiles (backlog 78)", async () => {
    const styles = await css();
    assert.match(styles, /:root\[data-cell="56"\] \.favorite-tile\[data-w="1"\]\[data-h="2"\] \{\s*padding-inline: 3px;/);
    assert.match(styles, /:root\[data-cell="56"\] \.favorite-tile\[data-w="1"\]\[data-h="2"\] \.favorite-tile__label \{\s*font-size: 10px;/);
    assert.match(styles, /:root\[data-cell="56"\] \.favorite-tile\[data-w="2"\]\[data-h="1"\] \.favorite-tile__label \{\s*font-size: 12px;/);
  });

  it("pins the DOM contract names: desktop-grid, chrome role, remove badge, per-tile cell variables", async () => {
    const code = await source();
    assert.match(code, /createNode\("div", "desktop-grid"\)/);
    assert.match(code, /grid\.style\.setProperty\("--grid-columns", String\(columns\)\);/);
    assert.match(code, /grid\.style\.setProperty\("--rows", /);
    assert.match(await tileSource(), /button\.dataset\.chromeRole = item\.role;/);
    assert.match(await tileSource(), /createNode\("button", "tile-remove"\)/);
    assert.match(await tileSource(), /badge\.dataset\.removeFor = item\.id;/);
    for (const v of ["--x", "--y", "--w", "--h"]) assert.ok(fn(code, "placeTile").includes(`setProperty("${v}"`), v);
    assert.match(fn(code, "placeTile"), /node\.dataset\.w = String\(cell\.w\);\s*node\.dataset\.h = String\(cell\.h\);/);
    assert.match(code, /favoritesRoot\.dataset\.edit = String\(desktopUi\.editMode\);/);
  });

  it("names the system tiles Edit grid (with aria-pressed), Add and Settings, the tooltip with the name, and the badges Delete / Hide", async () => {
    const code = await tileSource();
    assert.match(code, /const CHROME_TILES = \{ edit: \["Edit grid", "grid3x3"\], add: \["Add", "plus"\], settings: \["Settings", "settings"\] \};/);
    const chrome = fn(code, "createChromeTile");
    assert.match(chrome, /button\.dataset\.tooltipTrigger = "";/);
    assert.equal(chrome.match(/aria-pressed/g).length, 1, "only Edit grid is a toggle");
    assert.match(chrome, /button\.dataset\.tooltipLabel = label;\s*button\.setAttribute\("aria-label", label\);/);
    assert.match(chrome, /if \(item\.role === "edit"\) button\.setAttribute\("aria-pressed", String\(editMode\(\)\)\);/);
    assert.match(await source(), /editMode: \(\) => desktopUi\.editMode,/);
    const badge = fn(await tileSource(), "createRemoveBadge");
    assert.match(badge, /hidden \? `Hide \$\{label\}` : `Delete \$\{label\}`/);
  });

  it("leaving edit mode and losing the strip put the focus on Edit grid, without its tooltip (docs/app-settings.md decision 2)", async () => {
    const code = await source();
    assert.match(fn(code, "setEditMode"), /else if \(leavesPanel\) focusWidgetTarget\(\[EDIT_TILE_ID\], \{ preventScroll: true \}\);/);
    assert.match(await tooltipSource(), /suppressOnFocus\(suppress\) \{\s*suppressTooltipOnFocus = suppress;\s*\}/);
    assert.match(fn(code, "applyPendingFocus"), /pageTooltip\.suppressOnFocus\(selector === EDIT_TILE_SELECTOR\);\s*try \{\s*target\.focus/);
  });

  it("the settings window: text nodes, three links as literals in new tabs without an opener, the version of the running extension (docs/app-settings.md decisions 7 and 8)", async () => {
    const code = await source();
    const settings = await settingsSource();
    assert.match(settings, /\["Privacy policy", "https:\/\/github\.com\/undevy-org\/quiet-tab\/blob\/main\/docs\/privacy\.md"\],\s*\["Source code", "https:\/\/github\.com\/undevy-org\/quiet-tab"\],\s*\["Weather data by Open-Meteo", "https:\/\/open-meteo\.com\/"\]\s*\];/);
    // docs/window-shell.md: About is a step made of rows of the shell; the link attributes live in the shell
    assert.match(settings, /const version = appVersion\(\);\s*body\.append\(createRowGroup\(\[\s*\.\.\.\(version \? \[\{ text: "Version", value: version \}\] : \[\]\),\s*\.\.\.ABOUT_LINKS\.map\(\(\[text, href\]\) => \(\{ text, href \}\)\)/);
    assert.match(settings, /const appVersion = \(\) => chromeApi\?\.runtime\?\.getManifest\?\.\(\)\.version;/);
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.match(shell, /target: "_blank", rel: "noopener noreferrer"/);
    assert.match(shell, /" \(opens in a new tab\)"/);
    assert.doesNotMatch(shell, /innerHTML/);
    const open = fn(await windowsSource(), "openDesktopDialog");
    assert.match(open, /if \(!\["city", "settings"\]\.includes\(dialog\.kind\) \|\| !ensureFailureShown\(\)\) showDesktopStatus\(""\);/);
    assert.match(open, /\n  ignoreSecondClick\(backdrop\);/); // the shell guards its own steps
    // the labels of the options too (docs/size-for-all.md decision 3, docs/window-shell.md)
    assert.match(shell, /early\(event\) && event\.target\.closest\("button, a\[href\], label, input"\)/);
    assert.match(code, /closest\('\[data-chrome-role="settings"\]'\)\) \{\s*if \(!favoritesBusy\) openSettings\(\);\s*return;/);
  });

  it("the second door: every end of the boot opens the window, the wizard never opens in that load, a close cleans the address (docs/app-settings.md decision 9)", async () => {
    const code = await source();
    assert.match(windowsDeps(code), /\n  openedAsOptions: \(\) => openedAsOptions,\n/);
    assert.match(code, /const openedAsOptions = location\.search === "\?settings";/);
    // One place after the whole boot, so also after its first branch: without chrome.storage there is no widgetsService (AS-SET-12).
    assert.match(code, /if \(!widgetsService\) \{\s*favoritesError = "Chrome APIs for the grid are unavailable\.";\s*renderFavorites\(\);\s*return;/);
    assert.match(code, /\n  \}\)\(\)\.then\(\(\) => \{\s*(?:\/\/[^\n]*\s*)*if \(openedAsOptions\) openSettings\(\);\s*\}\);/);
    assert.match(fn(await windowsSource(), "closeDesktopDialog"), /if \(wasOpen\) \{\s*armPostCloseClickGuard\(\);\s*if \(openedAsOptions\(\) && location\.search\) history\.replaceState\(history\.state, "", location\.pathname\);/);
  });

  it("the switch of edit mode is chrome:edit; no SETTINGS_TILE name is left in src/ (docs/app-settings.md R1)", async () => {
    const code = await source();
    assert.match(code, /const EDIT_TILE_ID = "chrome:edit";/);
    assert.match(code, /closest\('\[data-chrome-role="edit"\]'\)\) \{\s*if \(widgetsState && !widgetsNewer\) setEditMode\(!desktopUi\.editMode\);/);
    const dir = new URL("../src/", import.meta.url);
    for (const file of (await readdir(dir)).filter((name) => name.endsWith(".js"))) {
      assert.doesNotMatch(await readFile(new URL(file, dir), "utf8"), /SETTINGS_TILE/, file);
    }
  });

  it("names a link tile Open <label> in normal mode and Edit <label> in edit mode; text only via text nodes", async () => {
    const tile = fn(await tileSource(), "createFavoriteTile");
    // the name is built by the pure favoriteTileName (docs/tile-text-options.md decision 3: the host joins the label when it is the only text drawn); the tile never builds it itself
    assert.match(tile, /button\.setAttribute\("aria-label", favoriteTileName\(item, cell, editing\)\);/);
    assert.doesNotMatch(tile, /`Edit \$\{|`Open \$\{/);
    assert.match(tile, /button\.dataset\.favoriteAction = editing \? "edit" : "open";/);
    // what the tile draws is decided by favoriteTileText (docs/tile-text-options.md decision 2); 1×1 tiles carry no text (the label is the accessible name)
    assert.match(tile, /const lines = favoriteTileText\(item, cell\);/);
    assert.match(tile, /if \(lines\.name\) text\.appendChild\(createNode\("span", "favorite-tile__label", item\.label\)\)\.dataset\.text = item\.label;/);
    assert.match(tile, /if \(lines\.host\) text\.appendChild\(createNode\("span", "favorite-tile__host", item\.domain\)\);/);
    assert.match(tile, /if \(lines\.name \|\| lines\.host\) \{/);
  });

  it("renders from displayLayout of the current column count, skips cell-less (hidden) metrics and sorts the DOM by (y, x)", async () => {
    const render = fn(await source(), "renderDesktop");
    assert.match(render, /const layout = shownRows\(displayLayout\(items, columns\)\);/);
    assert.match(render, /grid\.style\.setProperty\("--row-offset", String\(pageRowOffset\)\);/);
    assert.match(render, /const columns = currentColumns\(\);/);
    assert.match(render, /if \(!cell\) continue;/);
    assert.match(render, /entries\.sort\(\(a, b\) => a\.cell\.y - b\.cell\.y \|\| a\.cell\.x - b\.cell\.x\);/);
    assert.match(render, /if \(desktopUi\.editMode && item\.type !== "chrome"\)/);
    assert.doesNotMatch(render, /widgetsService\./, "a render never writes");
  });

  it("puts one hint tile in the first enabled metric's cell while there is no city; other metrics wait", async () => {
    const code = await source();
    const render = fn(code, "renderDesktop");
    assert.match(render, /view\?\.status === "no-location"\) \{\s*if \(!hintPlaced\) \{\s*tile = createCityHintTile\(cell, item\);/);
    const hint = fn(await screenSource(), "createCityHintTile");
    assert.match(hint, /if \(cell\.w === 2\) button\.textContent = "Set a city";\s*else if \(cell\.h === 2\) button\.append\(createIconNode\("mapPin", \{ size: 18 \}\), createNode\("span", "city-hint-tile__text", "Set a city"\)\);\s*else button\.appendChild\(createIconNode\("mapPin"\)\);/);
    assert.match(hint, /button\.setAttribute\("aria-label", "Set a city"\);/);
    assert.doesNotMatch(hint, /createIconNode\("plus"\)/, "the plus glyph belongs to the Add tile");
  });

  it("draws the drop highlight always, exactly at the judged cell (AS-FU-03 invariant, AS-DL decision 3)", async () => {
    const draw = fn(await source(), "drawDropHighlight");
    assert.doesNotMatch(draw, /Math\.(min|max)\(target\./, "the clamp happens in the target, not in the drawing");
    assert.doesNotMatch(draw, /lowest|visible|\.remove\(\)|return;/, "no case without a highlight any more");
    assert.match(draw, /highlight\.style\.setProperty\("--x", String\(target\.x\)\);/);
    assert.match(draw, /highlight\.style\.setProperty\("--y", String\(target\.y\)\);/);
    assert.match(draw, /highlight\.dataset\.valid = String\(valid\);/);
  });

  it("the drag session knows the first screen: viewportRows, the highest row, a grid exactly as high as needed (AS-DL-04)", async () => {
    const begin = fn(await source(), "beginPointerDrag");
    assert.match(begin, /viewportRows\(document\.documentElement\.clientHeight, viewportWidth\(\)\)/);
    assert.match(begin, /maxDropRow\(layout, id, cell\.h, screenRows\)/);
    assert.match(begin, /viewportRows: screenRows,/);
    assert.match(begin, /rows: Math\.max\(occupiedRows, maxY \+ cell\.h\)/);
    assert.doesNotMatch(begin, /\+ 2\b/, "no spare rows beyond the allowed area");
  });

  it("uses the wide weather model for 2-wide tiles and adds the city line only at 2 high and only while the tile's showCity is not false (R6, run 58 decision 5)", async () => {
    const tile = fn(await screenSource(), "createWeatherMetricTile");
    assert.match(tile, /const size = cell\.w === 2 \? "wide" : cell\.h === 2 \? "tall" : "square";/); // docs/tile-size-1x2.md decision 6
    // run 58 (docs/tile-text-options.md decision 5): replaces the pin on `if (cell.h === 2 && cityName)`; the old condition is the tail of the new one
    assert.match(tile, /if \(item\.showCity !== false && cell\.h === 2 && cityName\) tile\.appendChild\(createNode\("span", "weather-tile__city", cityName\)\)\.dataset\.text = cityName;/);
    assert.doesNotMatch(tile, /showCity === true|showCity \? /, "a missing field means shown: the test is `!== false`, never `=== true`");
  });

  it("leads every weather tile with its decorative metric glyph from the icons of the project, sized by CSS per tile size", async () => {
    const code = await screenSource();
    assert.match(code, /const METRIC_GLYPHS = \{ temperature: "thermometer", precipitation: "droplet", airQuality: "wind", uv: "sun" \};/);
    const tile = fn(code, "createWeatherMetricTile");
    assert.match(tile, /const glyph = createNode\("span", "weather-tile__glyph"\);\s*glyph\.setAttribute\("aria-hidden", "true"\);/);
    assert.match(tile, /glyph\.appendChild\(createIconNode\(METRIC_GLYPHS\[weatherMetricKey\(item\.id\)\]/);
    const styles = await css();
    assert.match(styles, /\.weather-tile__glyph svg \{\s*width: 14px;/);
    assert.match(styles, /\.weather-tile\[data-w="2"\]\[data-h="2"\] \.weather-tile__glyph svg \{\s*width: 24px;/);
  });

  it("forces no minimum page width, so a classic scrollbar at 320 px never scrolls sideways", async () => {
    const styles = await css();
    assert.doesNotMatch(styles, /min-width: 320px/);
  });

  it("sets the grid metrics from JS (R4), never from CSS media queries, and reserves the scrollbar gutter", async () => {
    const code = await source();
    const metrics = fn(code, "applyGridMetrics");
    assert.match(metrics, /const metrics = gridMetrics\(viewportWidth\(\)\);/);
    for (const v of ["--cell-size", "--grid-gap", "--grid-pad"]) assert.ok(metrics.includes(`style.setProperty("${v}"`), v);
    assert.match(code, /return document\.documentElement\.clientWidth;/);
    const styles = await css();
    // Run 46 (decision 12) added the chip reserve to the same rule, run 69 the room of the action panel.
    assert.match(styles, /html \{\s*scrollbar-gutter: stable;\s*(?:\/\*[\s\S]*?\*\/\s*)?scroll-padding-bottom: calc\(var\(--status-reserve, 0px\) \+ var\(--action-room, 0px\)\);\s*\}/);
    assert.doesNotMatch(styles, /--cell-size:\s*\d/, "no CSS sets a cell size");
    assert.doesNotMatch(styles, /--grid-gap:\s*\d/);
  });

  it("positions tiles absolutely from the cell variables inside a centered grid block", async () => {
    const styles = await css();
    assert.match(styles, /\.desktop \{[^}]*min-height: 100vh;[^}]*padding: var\(--grid-pad, 16px\);/s);
    assert.match(styles, /\.desktop-grid \{[^}]*position: relative;[^}]*margin: 0 auto;/s);
    assert.match(styles, /\.desktop-grid > \[data-widget-id\] \{[^}]*position: absolute;[^}]*left: calc\(var\(--x\) \* \(var\(--cell-size\) \+ var\(--grid-gap\)\)\);/s);
    assert.match(styles, /\.desktop-grid > \.tile-remove \{[^}]*width: var\(--tile-remove-size\);[^}]*height: var\(--tile-remove-size\);/s);
    assert.match(styles, /\.favorite-tile__label,\s*\.favorite-tile__host \{[^}]*text-overflow: ellipsis;/s);
    assert.doesNotMatch(styles, /grid-column: span 2/);
  });

  it("re-renders on resize only when the column count, the cell size or the rows of the window changed, and a resize never writes", async () => {
    const code = await source();
    const start = code.indexOf('window.addEventListener("resize", () => {');
    assert.ok(start > -1);
    const handler = code.slice(start, code.indexOf("\n});\n", start));
    assert.match(handler, /requestAnimationFrame/);
    assert.match(handler, /currentColumns\(\) !== renderedColumns \|\| gridMetrics\(viewportWidth\(\)\)\.cell !== renderedCell/);
    // compared with what O was computed for, not with the last render (cancelDrag renders before the comparison, SK-01)
    assert.match(handler, /const moved = windowKey\(\) !== offsetWindow;\s*if \(moved\) \{\s*if \(pendingDrop\) offsetAwaitsDrop = true;[^\n]*\n\s*else rowOffsetStale = true;\s*\}\s*if \(moved \|\| /);
    assert.match(code, /const windowKey = \(\) => `\$\{viewportRows\(document\.documentElement\.clientHeight, viewportWidth\(\)\)\},\$\{currentColumns\(\)\},\$\{gridMetrics\(viewportWidth\(\)\)\.cell\}`;/);
    assert.doesNotMatch(handler, /widgetsService|storage/);
  });

  it("in normal mode handles only link open and the hint; the background and chrome tiles do nothing yet", async () => {
    const click = fn(await source(), "handleFavoritesClick");
    assert.match(click, /if \(action === "set-city"\)/);
    assert.match(click, /\} else if \(action === "open"\) \{/);
    assert.match(click, /window\.location\.assign\(favorite\.url\);/);
    assert.doesNotMatch(click, /moveWidget|deleteFavorite|updateWeatherMetric/);
  });


  it("shows a failed ensure in the page-level status line (text only)", async () => {
    const code = await source();
    assert.match(code, /if \(widgetsEnsureFailed\) showDesktopStatus\(ENSURE_FAILED_MESSAGE, \{ persist: true \}\);/);
    assert.match(fn(await moduleSource("statusLine.js"), "showDesktopStatus"), /desktopStatus\.textContent = text;/);
  });

  it("Task 10: edit, confirm-delete and weather dialogs, the Add menu and the hide/restore actions (copy, kinds, wiring)", async () => {
    const code = await source();
    const weather = await screenSource();
    const windows = await windowsSource();
    const build = fn(windows, "buildDialogContent");
    const panel = await gridActionsSource(); // docs/windows-grid-actions.md: the confirmed actions live with the panel
    for (const kind of ["add-link", "edit-link", "confirm-delete", "confirm-hide-weather", "edit-weather", "confirm-reset-grid"]) assert.ok(build.includes(`case "${kind}":`), kind);
    // docs/confirmations.md decision 3: the title alone, the whole name (else the domain) under the tile, the sentence
    assert.match(build, /title: "Delete link\?",\s*picture: stageOf\(createStageTile\(item, size, copyDrawnIcon\(item\)\), size\),\s*parts: \[createNode\("p", "confirm__name", item\.label\.trim\(\) \|\| item\.domain\), createWindowText\("This deletes the link from your grid\."\)\],/);
    assert.match(fn(windows, "saveLink"), /widgetsService\.updateFavorite\(item\.id, payload, \{ columns \}\)/);
    // run 58 (decision 5) replaces two pins that named the size-only rule: Save compares both values with the opening ones and the payload carries only what changed (two tabs, fix round)
    assert.match(fn(windows, "saveWeather"), /widgetsService\.updateWeatherMetric\(item\.id, input, \{ columns \}\)/);
    const cityLine = await weatherWindowSource();
    assert.match(cityLine, /const input = changed\(draft, opened\);\s*if \(!input\) return deps\.close\(\);/, "an unchanged Save writes nothing (docs/weather-window.md decision 7)");
    // docs/first-run-city.md decision 7: Edit weather names the city in one line and changes it nowhere.
    assert.match(cityLine, /`Weather for \$\{city\}\. Change the city in Settings\.`/);
    assert.match(cityLine, /"No city yet\. Choose one in Settings\."/);
    assert.match(cityLine, /const line = createNode\("p", "city-line"\);[\s\S]*?line\.dataset\.weatherDialogCity = "";/);
    assert.doesNotMatch(code, /desktop-dialog__city|"text-button"/);
    assert.doesNotMatch(windows, /desktop-dialog__city|"text-button"/);
    assert.doesNotMatch(weather, /desktop-dialog__city|"text-button"/);
    assert.doesNotMatch(panel, /desktop-dialog__city|"text-button"/);
    assert.match(windows, /aria-labelledby/);
    // AS-MO-09 / AS-MO-16: weather − opens the hide confirm; titles, body, Hide, announcement.
    for (const text of ["Hide temperature?", "Hide precipitation?", "Hide air quality?", "Hide UV index?", "Temperature hidden", "Precipitation hidden", "Air quality hidden", "UV index hidden"]) {
      assert.ok(weather.includes(text), text);
    }
    assert.ok(windows.includes("This hides the tile from your grid. You can add it again from Add."));
    assert.match(build, /action: "hide",\s*words: \["Hide", "Hiding\\u2026"\],\s*run: \(\) => hideWeatherMetric\(item\.id\)/);
    assert.doesNotMatch(fn(code, "handleEditModeClick"), /hideWeatherMetric\(/);
    assert.match(fn(code, "handleEditModeClick"), /confirm-hide-weather/);
    // Size radiogroup: one shared control, values 1x1|1x2|2x1|2x2 (docs/tile-size-1x2.md decision 1).
    assert.match(
      await readFile(new URL("../src/linkWindow.js", import.meta.url), "utf8"),
      /export const SIZES = \[\s*\["1x1", "1×1", null, "1×1, 1 wide, 1 high"\],\s*\["1x2", "1×2", null, "1×2, 1 wide, 2 high"\],\s*\["2x1", "2×1", null, "2×1, 2 wide, 1 high"\],\s*\["2x2", "2×2", null, "2×2, 2 wide, 2 high"\]\s*\];/
    ); // one list for the three windows; docs/tile-size-followups.md decision 2: an accessible name that starts with the visible text
    assert.match(fn(windows, "buildDialogContent"), /createSegmentedControl\("size", SIZES,/);
    // Add link starts on 1×1 in its window (src/linkDraft.js); Edit weather says a failed write in the role=alert line of its window.
    assert.match(cityLine, /screen\.fail\(result\.message, button\);\s*button\.focus\(\);/);
    // Add menu: role=menu named Add; one list with the hidden metrics by name; one menu per activation.
    assert.match(code, /menu\.setAttribute\("role", "menu"\);\s*menu\.setAttribute\("aria-label", "Add"\);/);
    assert.match(fn(code, "fillAddMenu"), /hiddenMetrics\(\)\.map\(\(\{ id \}\) => entry\(metricName\(id\), METRIC_GLYPHS\[weatherMetricKey\(id\)\], "restore", id\)\)/);
    assert.match(fn(code, "fillAddMenu"), /node\.setAttribute\("role", "menuitem"\);/);
    assert.match(fn(code, "activateAddTile"), /if \(!desktopUi\.editMode \|\| hiddenMetrics\(\)\.length === 0\) \{\s*openDesktopDialog\(\{ kind: "add-link" \}\);/);
    assert.match(fn(code, "activateAddTile"), /if \(addMenuRoot\) \{\s*focusMenuItem\(0\);\s*return;/, "a second activation keeps the one menu");
    assert.match(code, /\} else if \(layer === "menu"\) \{\s*closeAddMenu\(\{ focusAdd: true \}\);/);
    // Hide / restore / delete go through the atomic runner; the hint's badge carries its metric id, never weather:hint.
    assert.match(fn(panel, "hideWeatherMetric"), /widgetsService\.updateWeatherMetric\(metricId, \{ enabled: false \}, \{ columns \}\)/);
    assert.match(fn(panel, "restoreWeatherMetric"), /widgetsService\.updateWeatherMetric\(metricId, \{ enabled: true \}, \{ columns \}\)/);
    assert.match(fn(panel, "confirmDeleteFavorite"), /const next = neighborTargets\(id\);[\s\S]*widgetsService\.deleteFavorite\(id, \{ columns \}\)/);
    assert.match(windowsDeps(code), /\n  editTileId: \(\) => EDIT_TILE_ID,\n/);
    assert.match(windowsDeps(code), /\n  hideWeatherMetric: \(metricId\) => gridActionsScreen\.hideWeatherMetric\(metricId\)\n/);
    assert.match(gridActionsDeps(code), /\n  editTileId: \(\) => EDIT_TILE_ID,\n/);
    assert.match(code, /^function restoreWeatherMetric\(metricId\) \{ return gridActionsScreen\.restoreWeatherMetric\(metricId\); \}$/m);
    assert.match(fn(code, "neighborTargets"), /\[ids\[index \+ 1\], ids\[index - 1\]\]\), EDIT_TILE_ID\]/);
    assert.match(fn(code, "handleEditModeClick"), /tile\.dataset\.metricId \?\? tile\.dataset\.widgetId/);
    assert.match(fn(weather, "createCityHintTile"), /if \(!editing\) button\.dataset\.favoriteAction = "set-city";/);
    // closeDesktopDialog takes a widget id, an { id, badge } target or a list; the weather dialog falls back to its metric.
    assert.match(fn(windows, "closeDesktopDialog"), /if \(restoreFocusTo\) focusWidgetTarget\(\[restoreFocusTo, fallback\]\.flat\(\), \{ preventScroll: true, reveal, tooltip \}\);/);
    assert.match(fn(windows, "closeDesktopDialog"), /const fallback = \[desktopUi\(\)\.dialog\?\.id \?\? null, desktopUi\(\)\.dialog\?\.kind === "city" \? editTileId\(\) : null\];/, "the city window ends on Edit grid when its tile is gone");
    assert.match(fn(code, "focusWidgetTarget"), /typeof target === "string" \? \{ id: target, badge: false \} : target/);
  });

  it("Task 10: the − badge has an explicit focus ring from the tile focus ring token (--focus-ring, fix wave 2)", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.match(css, /\.desktop-grid > \.tile-remove:focus-visible \{\s*outline: 3px solid var\(--focus-ring\);/);
  });


  it("run 17 (AS-VC-01): the first screen is measured once, right before ensureWidgetsLayout, with the drag's own definition of the first screen", async () => {
    const code = await source();
    const def = code.slice(code.indexOf("function firstScreen() {"));
    const body = def.slice(0, def.indexOf("\n}\n"));
    assert.ok(body.includes("document.documentElement.clientHeight"), "reads the viewport height");
    assert.match(body, /rows: viewportRows\(document\.documentElement\.clientHeight, viewportWidth\(\)\)/);
    assert.match(body, /columns: currentColumns\(\)/);
    // the same call and the same two inputs as the drag (docs/widget-drag-limits.md)
    assert.match(code, /const screenRows = viewportRows\(document\.documentElement\.clientHeight, viewportWidth\(\)\);/);
    // one definition, the boot call and the heal of a cleared storage in recoverFromGoneLink (docs/stale-tab-empty-state.md decision 2):
    // nothing else re-reads the first screen (no resize hook, no re-render)
    assert.equal(code.split("firstScreen(").length - 1, 3);
    assert.equal(fn(code, "healClearedDesk").split("firstScreen(").length - 1, 1); // the one heal helper makes the call (run 30)
    assert.equal(fn(code, "recoverFromGoneLink").split("firstScreen(").length - 1, 0);
    const boot = code.slice(code.indexOf("if (favoritesRoot) {\n  void (async () => {"), code.indexOf("})();", code.indexOf("if (favoritesRoot)")));
    const call = boot.indexOf("await ensureWidgetsLayout(syncStorageArea, { screen: firstScreen() });");
    assert.ok(call > boot.indexOf('metaKind === "invalid"') && call < boot.indexOf("widgetsState = await widgetsService.getState();"));
    // evaluated before the first render of the desk: the only renders before the call are the two early locks (the newer and the invalid meta), each returns
    const beforeCall = boot.slice(boot.indexOf("let rawMeta = {};"), call);
    assert.equal((beforeCall.match(/renderFavorites\(\)/g) ?? []).length, 2, "only the two early locks render before the call (each returns)");
  });
  it("run 15: the page works in displayed cells", async () => {
    const code = await source();
    // the page works in displayed cells: it never converts between the displayed and the stored frame itself
    assert.doesNotMatch(code, /toStored|toDisplayed|originColumn/);
  });

  it("Task 11: edit dialogs select the displayed size, never reading a stored grid that a lenient read may have dropped", async () => {
    const code = await source();
    const windows = await windowsSource();
    const build = fn(windows, "buildDialogContent");
    assert.doesNotMatch(build, /item\.grid\.[wh]/);
    const open = fn(windows, "openWeatherWindow");
    assert.doesNotMatch(open, /item\.grid\.[wh]/);
    assert.match(open, /size: displayedSize\(item\),/);
    assert.match(await weatherWindowSource(), /size: `\$\{deps\.size\.w\}x\$\{deps\.size\.h\}`,/);
    const tiles = await tileSource();
    assert.match(fn(tiles, "displayedSize"), /displayLayout\(gridState\(\)\.items, currentColumns\(\)\)\.get\(item\.id\)/);
    assert.match(code, /gridState: \(\) => widgetsState,/);
    assert.match(fn(tiles, "displayedSize"), /cell \? \{ w: cell\.w, h: cell\.h \} : \{ w: 1, h: 1 \}/);
  });

  it("Task 11: the Add menu is named Add; the Add tile announces its menu only when it can open one", async () => {
    const code = await source();
    assert.match(fn(code, "activateAddTile"), /menu\.setAttribute\("aria-label", "Add"\);/);
    const chrome = fn(await tileSource(), "createChromeTile");
    assert.match(code, /editMode: \(\) => desktopUi\.editMode,/);
    assert.match(code, /addMenuRoot: \(\) => addMenuRoot,/);
    assert.match(code, /hiddenMetrics: \(\) => hiddenMetrics\(\),/);
    assert.match(chrome, /else if \(item\.role === "add" && editMode\(\) && hiddenMetrics\(\)\.length > 0\) \{\s*button\.setAttribute\("aria-haspopup", "menu"\);/);
    assert.match(chrome, /button\.setAttribute\("aria-expanded", String\(addMenuRoot\(\) !== null\)\);/);
    assert.match(fn(code, "closeAddMenu"), /syncAddTileExpanded\(\);/);
    assert.match(fn(code, "activateAddTile"), /syncAddTileExpanded\(\);\s*desktopUi = openMenu\(desktopUi, "add"\);\s*fillAddMenu\(\);\s*placeAddMenu\(\);\s*focusMenuItem\(0\);/);
  });

  it("Task 11: add and edit (Auto color) sample the favicon accent after a successful write", async () => {
    const code = await windowsSource();
    assert.match(fn(code, "saveLink"), /const added = gridState\(\)\?\.items\.findLast\(\(entry\) => entry\.type === "favorite" && !previousIds\.has\(entry\.id\)\);\s*return \{ ok: true, id: item\?\.id \?\? added\?\.id \};/);
    assert.match(fn(code, "finishLinkSave"), /void refreshAutoAccent\(id\);/); // it returns at once for a link whose colour is not Auto
  });

  it("Task 11: weather type follows the JS-set cell size, not a viewport query; status line and dialog error spacing", async () => {
    const code = await source();
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    const styles = await appStyles();
    assert.match(fn(code, "applyGridMetrics"), /document\.documentElement\.dataset\.cell = String\(metrics\.cell\);/);
    for (const [cell, primaryToken, secondaryToken] of [
      ["64", "--font-size-weather-primary-cell-64", "--font-size-weather-secondary-cell-64"],
      ["56", "--font-size-weather-primary-cell-56", "--font-size-weather-secondary-cell-56"]
    ]) {
      assert.match(
        css,
        new RegExp(
          `:where\\(:root\\[data-cell="${cell}"\\]\\) \\.weather-tile__primary \\{ font-size: var\\(${primaryToken}\\); \\}`
        )
      );
      assert.match(
        css,
        new RegExp(
          `:where\\(:root\\[data-cell="${cell}"\\]\\) \\.weather-tile__secondary \\{ font-size: var\\(${secondaryToken}\\); \\}`
        )
      );
    }
    for (const block of css.matchAll(/@media \(max-width: \d+px\) \{[\s\S]*?\n\}/g)) assert.doesNotMatch(block[0], /weather-tile/);
    // 2x2 weather: per-cell tokens, no literal px (Ruling 6 extended, docs/visual-language-font-glow.md)
    for (const part of ["primary", "secondary"]) {
      assert.match(css, new RegExp(`\\.weather-tile\\[data-w="2"\\]\\[data-h="2"\\] \\.weather-tile__${part} \\{\\s*font-size: var\\(--font-size-weather-${part}-2x2-cell-72\\);`));
      for (const cell of ["64", "56"]) {
        assert.match(css, new RegExp(`:root\\[data-cell="${cell}"\\] \\.weather-tile\\[data-w="2"\\]\\[data-h="2"\\] \\.weather-tile__${part} \\{ font-size: var\\(--font-size-weather-${part}-2x2-cell-${cell}\\); \\}`));
      }
    }
    assert.match(css, /\.desktop-status \{[^}]*width: max-content;[^}]*max-width: min\(560px, calc\(100vw - 32px\)\);/s);
    assert.doesNotMatch(css, /--metric-(on|off)/);
    assert.doesNotMatch(css, /z-index 40/);
  });

  it("a drag target in the margins, above the grid or below the allowed rows snaps to the nearest allowed cell; only an occupied cell is invalid (AS-DL-03, 05, 07)", async () => {
    const code = await source();
    const update = fn(code, "updateDragTarget");
    assert.doesNotMatch(update, /outside/);
    assert.match(update, /const target = clampDropCell\(cellFromPoint\(\{ x: s\.lastX, y: s\.lastY \}, box, s\.metrics, s\.grab\), s\.cell, s\.columns, s\.maxY\);/);
    assert.match(update, /const valid = canPlace\(s\.layout, s\.id, \{ \.\.\.target, w: s\.cell\.w, h: s\.cell\.h \}, s\.columns, s\.viewportRows\);/);
    assert.match(update, /drawDropHighlight\(grid, target, s, valid\);/);
  });

  it("fix wave 2: the narrow Edit link footer rules are gone (no Delete there); a hidden badge is not displayed", async () => {
    const css = await appStyles();
    const gridCss = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    assert.doesNotMatch(css, /data-dialog="edit-link"\] \.favorite-form__footer/);
    assert.match(gridCss, /\.desktop-grid > \.tile-remove\[hidden\] \{ display: none; \}/);
  });

  it("never uses innerHTML in newtab.js", async () => {
    assert.doesNotMatch(await source(), /innerHTML/);
  });

  it("pins the 1×2 link tile (docs/tile-size-1x2.md)", async () => {
    const code = await source();
    const styles = await css();
    assert.match(styles, /\.favorite-tile\[data-w="1"\]\[data-h="2"\] \.favorite-tile__label\s*\{[^}]*-webkit-line-clamp: 3;/s);
  });

  it("draws the text of a link tile from favoriteTileText and marks a tile with no text (docs/tile-text-options.md decisions 2 and 3)", async () => {
    const code = await tileSource();
    assert.match(code, /import \{[^}]*\bfavoriteTileText\b[^}]*\} from "\.\/favoritesShared\.js";/);
    const tile = fn(code, "createFavoriteTile");
    assert.match(tile, /\} else if \(cell\.w === 2 \|\| cell\.h === 2\) \{\s*button\.dataset\.tileText = "none";\s*\}/, "only a size that has a text box and draws no line is marked");
    assert.doesNotMatch(tile, /item\.showName|item\.showLink/, "the tile never reads the switches itself: favoriteTileText decides");
    assert.doesNotMatch(tile, /cell\.h === 2\) text\.appendChild/, "the old size-only rule for the host line is gone");
  });

  it("a link tile is centered by its own rule, a tile with no text needs none (docs/tile-text-align.md decision 1)", async () => {
    const styles = (await css()).replace(/\/\*[\s\S]*?\*\//g, "");
    const rules = (selector) => [...styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(",").some((x) => x.trim() === selector)).map((m) => m[2]).join(";");
    assert.doesNotMatch(styles, /data-tile-text/);
    assert.match(rules(".favorite-tile"), /justify-content:\s*center;[\s\S]*text-align:\s*center;/);
    for (const selector of ['.favorite-tile[data-w="2"]', '.favorite-tile[data-w="2"][data-h="2"]']) assert.doesNotMatch(rules(selector), /justify-content|align-items|text-align/, selector);
    assert.match(rules(".favorite-tile__text"), /flex:\s*0 1 auto;/, "the pair of a 2x1 tile is as wide as its text");
  });

  it("marks left and right on both kinds of tiles through markTextAlign, not at 1x1; center has no rule, and no rule asks for the grid or the id (docs/tile-text-align.md)", async () => {
    const code = await source();
    const weather = await screenSource();
    const tiles = await tileSource();
    assert.match(topLevelFunction(tiles, "markTextAlign"), /if \(\(cell\.w > 1 \|\| cell\.h > 1\) && item\.textAlign && item\.textAlign !== "center"\) tile\.dataset\.textAlign = item\.textAlign;/);
    assert.match(topLevelFunction(tiles, "createFavoriteTile"), /markTextAlign\(button, item, cell\);/);
    assert.match(topLevelFunction(weather, "createWeatherMetricTile"), /markTextAlign\(tile, item, cell\);/);
    assert.equal(`${code}\n${tiles}\n${weather}\n${await firstRunSource()}`.match(/dataset\.textAlign/g).length, 1);
    const styles = (await css()).replace(/\/\*[\s\S]*?\*\//g, "");
    const selectors = [...styles.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((x) => x.includes("data-text-align"));
    assert.ok(selectors.length >= 4, `${selectors.length} rules`);
    for (const selector of selectors) assert.doesNotMatch(selector, /data-text-align="center"|data-widget-id|desktop-grid|#/, selector);
  });

  it("a cut name or city keeps room for its ellipsis only while it does not fit, and an unseen copy of the text tells that, never the text with the room in it (docs/tile-text-align.md decision 1)", async () => {
    const styles = await css();
    const code = await tileSource();
    assert.match(styles, /@keyframes text-cut \{ from, to \{ --text-cut: block; \} \}/);
    // `infinite`: this animation never finishes, and what waits for the end of the animations of the page skips the endless ones
    assert.match(styles, /timeline-scope: --text-copy; animation: text-cut linear infinite both; animation-timeline: --text-copy; \}/);
    assert.match(styles, /::after \{ content: attr\(data-text\) \/ ""; position: absolute; inset: -4px 0 0; padding: inherit; overflow: hidden; visibility: hidden; scroll-timeline: --text-copy; \}/);
    assert.match(styles, /@supports \(timeline-scope: --text-copy\) \{[^@]*animation-timeline: --text-copy;[^@]*scroll-timeline: --text-copy;/, "an older browser runs the animation without the timeline: the room would always be there");
    assert.doesNotMatch(styles, /scroll\(self\)/, "the room makes the text itself too long, so the text would keep the room for ever");
    assert.match(styles, /::before \{ content: "…"; display: var\(--text-cut, none\); float: right; height: 2lh; shape-outside: inset\(calc\(100% - 1lh\) 0 0\); visibility: hidden; \}/);
    assert.match(styles, /\.favorite-tile\[data-w="1"\]\[data-h="2"\] \.favorite-tile__label::before \{ height: 3lh; \}/, "a 1×2 name has three lines");
    assert.match(code, /createNode\("span", "favorite-tile__label", item\.label\)\)\.dataset\.text = item\.label;/);
  });

  it("pins the 1×2 weather tile (docs/tile-size-1x2.md)", async () => {
    const code = await screenSource();
    assert.match(fn(code, "createWeatherMetricTile"), /const size = cell\.w === 2 \? "wide" : cell\.h === 2 \? "tall" : "square";/);
    assert.match(fn(code, "createWeatherMetricTile"), /createIconNode\("refresh", \{ size: cell\.w === 2 && cell\.h === 2 \? 14 : 12 \}\)/); // the glyph of a tile that is ready or in the pause; a waiting one has the ring (run 65 Task 3)
    assert.match(await css(), /\.weather-tile\[data-w="1"\]\[data-h="2"\] \.weather-tile__city\s*\{[^}]*overflow-wrap: anywhere;/s);
  });

  it("the Size switches have words only, each with an accessible name (docs/tile-size-followups.md decision 2; the shapes of decisions 1 and 3 are gone with the old Edit weather)", async () => {
    const code = await windowsSource();
    const segmented = fn(code, "createSegmentedControl");
    assert.match(segmented, /for \(const \[value, text, glyph, accessibleName\] of options\)/);
    assert.match(segmented, /if \(accessibleName\) input\.setAttribute\("aria-label", accessibleName\);/);
    for (const name of ["newtab.js", "statusLine.js", "pageTooltip.js", "tileNodes.js", "weatherScreen.js", "firstRunScreen.js", "settingsScreen.js", "windowsScreen.js", "gridActionsScreen.js", "linkWindow.js", "weatherWindow.js", "controls.css", "surfaces.css", "newtab.css", "windows.css"]) {
      assert.doesNotMatch(await readFile(new URL(`../src/${name}`, import.meta.url), "utf8"), /segmented__glyph|--glyph-long|--glyph-short|"size-[12]x[12]"|--size-[12]/, name);
    }
    // The segment rule lives in its own 451px block.
    const surfaces = await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
    const narrow = surfaces.slice(surfaces.indexOf("@media (max-width: 451px)"));
    assert.match(narrow, /\.desktop-dialog \.segmented__option \{\s*padding: 0 5px;\s*white-space: nowrap;\s*\}/);
  });

  it("pins the forced-colors rule for the selected dialog segment (docs/tile-size-followups.md decision 6, docs/visual-language-controls.md decision 2): Highlight on HighlightText, and the thumb is not drawn", async () => {
    const surfaces = stripCssComments(await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8"));
    const rule = /@media \(forced-colors: active\) \{\s*\.desktop-dialog \.segmented__option:has\(input:checked\) \{\s*forced-color-adjust: none;[^\n]*\n\s*background: Highlight;\s*color: HighlightText;\s*\}\s*\.desktop-dialog \.segmented__option:has\(input:checked\)::before \{\s*display: none;\s*\}\s*\.desktop-dialog \.chip:has\(input:checked\) \{/; // the same block goes on with the included chip (run 62 Task 3, pinned below)
    assert.match(surfaces, rule);
  });

  it("pins the link host color: --color-text-muted on a neutral tile, --color-text-on-fill on a filled one (docs/visual-language-foundation.md decision 2)", async () => {
    const rules = cssRulesOf(await newtabCssText());
    const base = rules.find((r) => r.selector === ".favorite-tile__host" && /color:/.test(r.body));
    assert.ok(base && /(?:^|[;\s])color: var\(--color-text-muted\);/.test(base.body), "the host line is muted on the card");
    const filled = rules.find((r) => r.selector === '.favorite-tile[data-fill="color"] .favorite-tile__host');
    assert.ok(filled && /color: var\(--color-text-on-fill\);/.test(filled.body), "the host line is --color-text-on-fill on a filled tile");
  });

  it("pins the stale-tab recovery (docs/stale-link-and-host-contrast.md decision 2)", async () => {
    const code = await source();
    const run = fn(code, "runDesktopMutation");
    assert.match(run, /error\?\.code === "link-gone"/);
    assert.ok(run.indexOf('"link-gone"') < run.indexOf("if (onFailure)"), "checked before onFailure and the dialog error");
    // backlog 69: each function carries its own comment (the mutation comment above runDesktopMutation, the recovery one above recoverFromGoneLink)
    assert.match(code, /\/\/ `onFailure\(message\)` then owns the failure UI instead of the immediate re-render\.\nasync function runDesktopMutation\(/);
    assert.match(code, /\/\/ first\); a failed heal ends in `showLayoutRestoreFailure`\.\nasync function recoverFromGoneLink\(/);
    const recover = fn(code, "recoverFromGoneLink");
    assert.match(recover, /pendingDrop = null;/);
    assert.match(recover, /neighborTargets\(error\.id\)/);
    assert.match(recover, /await widgetsService\.getState\(\)/);
    assert.match(recover, /finishFavoritesAction\(generation, \(\) => \{\s*releaseDeferredRowOffset\(\);\s*if \(fresh\) \{\s*noteReReadState\(fresh\);\s*widgetsState = fresh;/);
    assert.match(recover, /fresh = outcome\.state;/);
    assert.match(recover, /const outcome = await healClearedDesk\(fresh\);/);
    assert.match(recover, /if \(outcome\.healed\) neighbours = \[EDIT_TILE_ID\];/);
    assert.match(recover, /closeDesktopDialog\(\{ restoreFocusTo: neighbours, reveal: true \}\)/);
    // run 59 (decision 3): the reset notice only where it is true; a silent heal (an ensure retry of this tab) shows the gone-link message as when nothing was healed
    assert.match(recover, /if \(outcome\.healed && notice === "reset"\) showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\);\s*else \{\s*if \(outcome\.healed\) applySilentHeal\(\);[^\n]*\n\s*showDesktopStatus\(error\.message\);\s*\}/);
    assert.ok(recover.indexOf("healClearedDesk(") < recover.indexOf("finishFavoritesAction("), "healed before the one render");
    assert.doesNotMatch(recover, /announce\(/); // the alert status announces it once
    // the heal helper (docs/stale-tab-recovery-followups.md decision 1): only without Edit grid, guarded against null, always re-reads, never throws
    const heal = fn(code, "healClearedDesk");
    assert.match(heal, /if \(!state \|\| state\.items\.some\(\(item\) => item\.id === EDIT_TILE_ID\)\) return \{ state, healed: false, failed: false \};/);
    assert.match(heal, /await ensureWidgetsLayout\(syncStorageArea, \{ screen: firstScreen\(\) \}\);\s*result = await widgetsService\.getState\(\);/);
    assert.doesNotMatch(heal, /\.changed/); // the re-read does not depend on `changed` (another tab may have healed in between)
    assert.match(heal, /\} catch \{\s*\/\/ keep what we have/);
    // a failed heal (decision 5): dialog closed without focus, edit mode and layers left, live region emptied, then focus on #favorites and the persistent message
    const leave = fn(code, "leaveEditModeAfterFailedHeal");
    assert.match(leave, /closeDesktopDialog\(\{ restoreFocusTo: null \}\)/);
    assert.ok(leave.indexOf("closeDesktopDialog(") < leave.indexOf("exitEditMode(desktopUi)"));
    assert.match(leave, /cancelDrag\(\);\s*closeAddMenu\(\);\s*hideTooltip\(\);\s*announce\(""\);/);
    assert.doesNotMatch(leave, /setEditMode\(/);
    const failure = fn(code, "showLayoutRestoreFailure");
    assert.match(failure, /focusGridContainer\(\);/);
    assert.match(failure, /showDesktopStatus\(LAYOUT_RESTORE_FAILED_MESSAGE, \{ persist: true \}\)/);
    assert.ok(failure.indexOf("focusGridContainer(") < failure.indexOf("showDesktopStatus("));
    // docs/stale-tab-closeout.md decision 1: the Reload button (a real button, textContent) after the text, the chip is dismissable
    assert.match(failure, /createNode\("button", "button desktop-status__reload", "Reload"\)/);
    assert.match(failure, /reload\.type = "button";/);
    assert.match(failure, /location\.reload\(\)/);
    assert.match(failure, /statusLine\.addFailureControl\(reload\);/);
    assert.match(await moduleSource("statusLine.js"), /addFailureControl\(control\) \{\s*desktopStatus\.append\(control\);\s*layoutFailureChipShown = true;\s*\}/);
    const added = failure.indexOf("statusLine.addFailureControl(reload)");
    assert.ok(added > -1 && failure.indexOf("showDesktopStatus(") < added, "the button after the text (showDesktopStatus resets the chip)");
    assert.match(recover, /if \(outcome\.failed\) leaveEditModeAfterFailedHeal\(\);/);
    assert.ok(recover.indexOf("leaveEditModeAfterFailedHeal(") < recover.indexOf("finishFavoritesAction("), "layers left before the render");
    assert.match(recover, /if \(outcome\.failed\) \{\s*showLayoutRestoreFailure\(\);\s*return;/);
    // the post-action check of runDesktopMutation (decision 3) and the strings (Copy)
    assert.match(run, /const outcome = await healClearedDesk\(next\);/);
    assert.match(run, /if \(outcome\.failed\) leaveEditModeAfterFailedHeal\(\);/);
    assert.match(run, /else if \(outcome\.healed\) \{\s*if \(notice === "silent"\) applySilentHeal\(\);\s*else showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\);\s*\}/); // run 59 (decision 3)
    assert.ok(run.indexOf("healClearedDesk(next)") < run.indexOf("leaveEditModeAfterFailedHeal()") && run.indexOf("leaveEditModeAfterFailedHeal()") < run.indexOf("finishFavoritesAction(generation"), "healed and layers left before the render");
    assert.ok(run.indexOf("finishFavoritesAction(generation") < run.indexOf("showLayoutRestoreFailure()"), "the failure message after the render");
    assert.match(code, /const LAYOUT_RESET_MESSAGE = "Your grid was reset in another tab\.";/);
    assert.match(code, /const LAYOUT_RESTORE_FAILED_MESSAGE = "Couldn't restore your grid\. Reload this tab\.";/);
    // "Link added" is spoken only when Edit grid is there (after a failed heal the alert speaks)
    const done = fn(await windowsSource(), "finishLinkSave");
    assert.match(done, /const healed = gridState\(\)\?\.items\.some\(\(entry\) => entry\.id === editTileId\(\)\);/);
    assert.match(done, /if \(item \|\| healed\) announce\(item \? "Link saved" : "Link added"\);/);
    const styles = await css();
    assert.match(styles, /\.desktop\[tabindex="-1"\]:focus \{\s*outline: none;\s*\}/);
  });

  it("pins the failure chip close-out (docs/stale-tab-closeout.md)", async () => {
    const code = await source();
    const weather = await screenSource();
    const styles = await css();
    // decision 2: the tone is set on every call, so it never sticks; only the reset message is neutral
    const status = await moduleSource("statusLine.js");
    const show = fn(status, "showDesktopStatus");
    assert.match(show, /tone = "error"/);
    assert.match(show, /classList\.toggle\("desktop-status--info", tone === "info"\)/);
    assert.match(show, /layoutFailureChipShown = false;/); // any new message ends the chip state
    assert.match(styles, /\.desktop-status--info \{\s*border-color: var\(--border\);\s*color: var\(--text\);\s*\}/);
    assert.match(styles, /\.desktop-status__reload \{[^}]*display: flex;/s);
    assert.match(styles, /\.desktop-status__reload:focus-visible \{\s*background: var\(--soft-fill-strong\);\s*box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);\s*outline-color: transparent;[^}]*\}/);
    // decision 1: Escape, the lowest layer, dismisses only the chip and returns focus from Reload to #favorites
    assert.match(code, /status: statusLine\.failureChipShown\(\)/);
    assert.match(status, /failureChipShown: \(\) => layoutFailureChipShown,/);
    assert.match(code, /else if \(layer === "status"\) \{\s*dismissLayoutFailureChip\(\);/);
    const dismiss = fn(code, "dismissLayoutFailureChip");
    assert.match(dismiss, /const focusWasInside = statusLine\.hasFocus\(\);/);
    assert.match(status, /hasFocus: \(\) => Boolean\(desktopStatus\?\.contains\(document\.activeElement\)\),/);
    assert.ok(dismiss.indexOf("hasFocus(") > -1 && dismiss.indexOf("hasFocus(") < dismiss.indexOf('showDesktopStatus("")'), "focus is read before the chip is emptied");
    assert.match(dismiss, /if \(focusWasInside\) focusGridContainer\(\);/);
    assert.match(fn(code, "focusGridContainer"), /setAttribute\("tabindex", "-1"\);[^}]*favoritesRoot\?\.focus\(\{ preventScroll: true \}\);/);
    // decision 3: the wizard heals after its starters are written and shows the kept outcome on both closing exits
    const wizard = await firstRunSource();
    const finish = fn(wizard, "finishOnboardingWizard");
    const island = fn(wizard, "layOutFinishIsland");
    assert.match(island, /outcome = await healClearedDesk\(deps\.gridState\(\)\);/);
    assert.match(island, /onboardingHealOutcome = outcome;/);
    assert.match(finish, /\} catch \{[^]*?showFinishError\(ONBOARDING_FINISH_ERRORS\.flag\);\s*return;\s*\}\s*\}\s*await closeFinishedWizard\(\);/, "one closing exit, also after the second failure of the flag");
    assert.match(fn(wizard, "closeFinishedWizard"), /closeOnboardingWizard\(\{ completed: true, arrived \}\);\s*showWizardHealOutcome\(\);/);
    const shown = fn(wizard, "showWizardHealOutcome");
    assert.match(shown, /leaveEditModeAfterFailedHeal\(\);\s*showLayoutRestoreFailure\(\);/);
    assert.match(shown, /showDesktopStatus\(deps\.layoutResetMessage\(\), \{ tone: "info" \}\)/);
    assert.match(firstRunDeps(code), /\n  layoutResetMessage: \(\) => LAYOUT_RESET_MESSAGE,\n/);
    // decision 4: after a heal a city kept in memory is dropped only when the storage has none; a throwing read keeps it
    const drop = fn(code, "dropCityClearedElsewhere");
    assert.match(drop, /await weatherLocationStore\.getLocation\(\)/);
    assert.match(drop, /\} catch \{\s*return;\s*\}\s*if \(stored\) return;/);
    assert.match(drop, /if \(stored\) return;\s*forgetWeather\(\);/);
    // no result and no city, with the city known to be read: effectiveWeatherResult answers no-location
    assert.match(fn(weather, "forgetWeather"), /weatherGeneration \+= 1;\s*weatherRetryToken \+= 1;[\s\S]*weatherResult = null;\s*weatherLocation = null;/);
    assert.match(fn(weather, "effectiveWeatherResult"), /if \(weatherLocationKnown && !weatherLocation\) return \{ status: "no-location"/);
    assert.match(fn(code, "healClearedDesk"), /if \(healed\) await dropCityClearedElsewhere\(\);/);
  });

  it("pins the full text color on toned weather tiles, and the muted lines of a neutral one (docs/tile-size-followups.md decision 4, docs/visual-language-foundation.md decision 8)", async () => {
    const styles = await css();
    assert.match(styles, /\.weather-tile\[data-weather-tone\]:not\(\[data-weather-tone="neutral"\]\) \.weather-tile__city,\s*\.weather-tile\[data-weather-tone\]:not\(\[data-weather-tone="neutral"\]\) \.weather-tile__glyph \{\s*color: var\(--color-text\);\s*\}/);
    assert.match(styles, /\.weather-tile__city \{[^}]*color: var\(--color-text-muted\);/s); // an untoned or neutral tile keeps the muted line
    assert.match(styles, /\.weather-tile__glyph \{[^}]*color: var\(--color-text-muted\);/s);
  });

  it("pins the weather tone fills as solid tokens with no gradient, no tone triple and no rgba layer (decision 8)", async () => {
    const styles = await css();
    for (const tone of ["green", "yellow", "orange", "red", "purple", "maroon"]) {
      assert.match(styles, new RegExp(`\\.weather-tile\\[data-weather-tone="${tone}"\\] \\{ --tile-fill: var\\(--tone-${tone}\\); \\}`));
    }
    for (let step = 1; step <= 5; step += 1) {
      assert.match(styles, new RegExp(`\\.weather-tile\\[data-weather-tone="rain-${step}"\\] \\{ --tile-fill: var\\(--tone-rain-${step}\\); \\}`));
    }
    assert.doesNotMatch(styles, /linear-gradient/);
    assert.doesNotMatch(styles, /weather-tone-rgb/);
    assert.doesNotMatch(styles, /rgba\(var\(/);
    assert.doesNotMatch(styles, /\.weather-tile\[data-weather-tone="neutral"\] \{/); // neutral is the neutral tile: no rule of its own
    assert.match(styles, /\.weather-tile\[data-weather-tone\]:not\(\[data-weather-tone="neutral"\]\) \{\s*background: var\(--tile-fill\);\s*\}/);
    assert.doesNotMatch(styles, /data-weather-tone[^{}]*\{[^}]*box-shadow/, "a toned tile keeps the shadow of .weather-tile (docs/tile-groups.md decision 3)");
  });

  it("pins the neutral weather tile: card colour, soft shadow, no border, the transparent 1 px edge outline (decisions 3 and 8)", async () => {
    const styles = await css();
    const rule = styles.match(/\n\.weather-tile \{([^}]*)\}/)?.[1] ?? "";
    assert.match(rule, /border: 0;/);
    assert.match(rule, /outline: 1px solid transparent;/);
    assert.match(rule, /outline-offset: -1px;/);
    assert.match(rule, /background: var\(--color-surface-tile\);/);
    assert.match(rule, /box-shadow: var\(--shadow-tile\);/);
    assert.match(rule, /transition: outline-color 160ms ease;/);
  });

  it("pins the edge rules: one hover rule with the disabled, aria-disabled and stale exclusions, no hover rule for the hint or the retry tile, none for a stale tile (decision 3, Ruling 11)", async () => {
    const styles = await css();
    assert.match(styles, /\.weather-tile:not\(\[data-stale="true"\]\):hover:not\(:disabled\):not\(\[aria-disabled="true"\]\):not\(:focus-visible\),\s*\.chrome-tile:hover:not\(:disabled\):not\(\[aria-disabled="true"\]\):not\(\[aria-pressed="true"\]\):not\(:focus-visible\) \{\s*outline-color: var\(--tile-edge\);/);
    // the pressed Edit grid tile keeps its --color-on-accent edge under the pointer (the hover rule is more specific than the pressed edge and excludes it), also in the reduced-motion rule
    assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{[^@]*\.chrome-tile:hover:not\(:disabled\):not\(\[aria-disabled="true"\]\):not\(\[aria-pressed="true"\]\):not\(:focus-visible\) \{\s*outline-color: var\(--edit-outline, currentColor\);/);
    // reduced motion, edit mode: the dashed outline of the pressed Edit grid tile is inside the border box in --color-on-accent (outside it would sit on the page, the colour of --color-on-accent in the dark theme)
    assert.match(styles, /\.desktop\[data-edit="true"\] \.desktop-grid > \.chrome-tile\[aria-pressed="true"\]:not\(:focus-visible\) \{\s*outline-color: var\(--color-on-accent\);\s*outline-offset: -6px;\s*\}/);
    assert.doesNotMatch(styles, /\.weather-tile--retry\[data-retry="ready"\]:hover/); // the border colour change of the retry tile is gone
    assert.doesNotMatch(styles, /\.city-hint-tile:hover/);
    assert.doesNotMatch(styles, /\.weather-tile\[data-stale="true"\]:hover/);
    const stale = styles.match(/\.weather-tile\[data-stale="true"\] \{([^}]*)\}/)?.[1] ?? "";
    assert.match(stale, /border: 1px dashed var\(--tile-edge\);/);
    assert.match(stale, /outline: none;/);
  });

  it("pins the 1×2 city hint (docs/tile-size-1x2.md decision 4)", async () => {
    const code = await screenSource();
    assert.match(fn(code, "createCityHintTile"), /else if \(cell\.h === 2\) button\.append\(createIconNode\("mapPin", \{ size: 18 \}\), createNode\("span", "city-hint-tile__text", "Set a city"\)\);/);
  });
});

// AS-MO-11 and AS-MO-15 (docs/modal-overlay-design.md): unit-only CSS and token pins.
describe("modal overlay: tokens, rows, footers, segmented (AS-MO-11, AS-MO-15)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
  const ruleBody = (css, selector) => {
    const match = [...stripCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].trim() === selector);
    assert.ok(match, `rule ${selector}`);
    return match[2];
  };

  it("the tokens of the dialog footer, of the form row and --form-footer-padding-y are gone from src/", async () => {
    for (const name of ["design-tokens.css", "controls.css", "surfaces.css", "newtab.css", "newtab.js", "statusLine.js", "pageTooltip.js", "tileNodes.js", "weatherScreen.js", "firstRunScreen.js", "settingsScreen.js", "windowsScreen.js", "gridActionsScreen.js"]) {
      assert.doesNotMatch(await read(name), /--modal-actions-margin-top|--form-footer-padding-y|--form-row|--form-label-width|favorite-form__row|\.favorite-form\b(?!__footer)/, name);
    }
  });

  it("removed rules: .city-modal__current, .desktop-dialog__city*, .text-button, .city-modal__dialog--compact", async () => {
    const css = stripCss(await appStyles());
    assert.doesNotMatch(css, /city-modal__current|desktop-dialog__city|\.text-button|city-modal__dialog--compact|--city-feedback-reserve/);
    assert.doesNotMatch(css, /\.city-modal__feedback \{[^}]*min-height/);
  });

  it("AS-MO-11 (run 62, decision 2): the one checked-option rule is in controls.css and is neither primary nor soft: the fill is the thumb; no soft checked fill is left in any sheet", async () => {
    const controls = await read("controls.css");
    const surfaces = await read("surfaces.css");
    const global = ruleBody(controls, ".segmented__option:has(input:checked)");
    assert.match(global, /color: var\(--text\);/);
    assert.match(global, /font-weight: var\(--font-weight-control\);/);
    assert.doesNotMatch(global, /background|primary|soft-fill|box-shadow/);
    const soft = [...stripCss(controls + surfaces).matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /soft-fill-strong/.test(m[2]) && /:checked/.test(m[1]));
    // docs/small-defects.md decision 2 (run 64): the included `On tile` chip is the one checked rule that paints --soft-fill-strong; a segmented option never does.
    assert.deepEqual(soft.map((m) => m[1].trim()), ['.chip:is(:has(input:checked), [aria-pressed="true"])'], "no checked rule but the included chip paints --soft-fill-strong (the dark thumb takes it through --segment-thumb)");
  });

});

describe("use my location: reverse lookup timer", () => {
  // Runs the real `useMyLocation` body in a vm with stubbed collaborators and observes when the timer and the abort controller appear.
  it("starts the 8 s Nominatim abort timer only after the position resolves, so a slow permission prompt keeps the full budget (be771e1)", async () => {
    const code = await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8");
    const start = code.indexOf("async function findMyCity(");
    assert.ok(start > -1, "findMyCity");
    const body = code.slice(start, code.indexOf("\n}\n", start) + 3);
    const timeout = Number(code.match(/const LOOKUP_LIMIT_MS = (\d+);/)?.[1]);
    assert.equal(timeout, 8000, "LOOKUP_LIMIT_MS");

    const events = [];
    let resolvePosition;
    const sandbox = {
      AbortSignal: { timeout: (ms) => (events.push(`timer:${ms}`), {}), any: () => ({}) },
      getBrowserPosition: () => new Promise((resolve) => { resolvePosition = resolve; }),
      reverseGeocodeCoordinates: async () => (events.push("reverse"), { name: "Tbilisi" }),
      roundCoordinate: (value) => value,
      locationErrorMessage: () => "error",
      BrowserLocationError: class extends Error {}
    };
    const vm = await import("node:vm");
    vm.createContext(sandbox);
    const findMyCity = vm.runInContext(`const LOOKUP_LIMIT_MS = ${timeout};\n${body}\n;findMyCity`, sandbox);

    const done = findMyCity("change", { aborted: false });
    await Promise.resolve();
    assert.deepEqual(events, [], "while the permission prompt is open: no timer and no reverse request");

    resolvePosition({ latitude: 41.7, longitude: 44.8 });
    await done;
    assert.deepEqual(events, [`timer:${timeout}`, "reverse"], "after the position: one full-budget timer, then the reverse request");
  });
});

describe("newtab onboarding step 2 starter row source (docs/onboarding-starter-rows.md)", () => {
  const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
  const surfaces = () => readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
  const cssRules = (css) => [...stripCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
  // Every top-level block that starts with `header`, in source order (a stylesheet may hold several @media (forced-colors: active) blocks).
  const mediaBlocks = (css, header, file = "surfaces.css") => {
    const text = stripCss(css);
    const blocks = [];
    let from = 0;
    for (;;) {
      const start = text.indexOf(header, from);
      if (start === -1) break;
      let depth = 0;
      let end = -1;
      for (let i = text.indexOf("{", start); i < text.length; i += 1) {
        if (text[i] === "{") depth += 1;
        if (text[i] === "}" && --depth === 0) {
          end = i;
          break;
        }
      }
      assert.ok(end > -1, `${header} block is unbalanced in ${file}`);
      blocks.push(text.slice(start, end + 1));
      from = end + 1;
    }
    assert.ok(blocks.length > 0, `${header} block not found in ${file}`);
    return blocks;
  };

  it("pin 1: the tile is one label holding the real checkbox, a check mark and the index/name contract", async () => {
    const code = await firstRunSource();
    const at = code.indexOf("const startersStep = {");
    const body = code.slice(at, code.indexOf("\n};\n", at));
    assert.match(body, /const tile = createNode\("label", "starter-tile"\);/);
    assert.match(body, /box\.type = "checkbox";/);
    assert.match(body, /box\.dataset\.onboardingStarterIndex = String\(index\);/);
    assert.match(body, /box\.setAttribute\("aria-label", `Add \$\{row\.label\} to your grid`\);/);
    assert.match(body, /check\.append\(createIconNode\("check", \{ size: 12 \}\)\);/, "the mark is an icon, which is hidden from readers");
    assert.match(body, /tile\.append\(box, createOnboardingStarterIcon\(row\), createNode\("span", "starter-tile__name", row\.label\), check\);/);
  });

  it("pin 2: no trace of the old row and preview DOM in newtab.js", async () => {
    const code = await source();
    assert.doesNotMatch(code, /onboarding-wizard__row/);
    assert.doesNotMatch(code, /onboarding-wizard__preview/);
    assert.doesNotMatch(code, /createOnboardingStarterPreview/);
    assert.doesNotMatch(await firstRunSource(), /onboarding-wizard__row|onboarding-wizard__preview|createOnboardingStarterPreview/);
  });

  it("pin 3: the icon is decorative (alt empty) and an error swaps in the letter icon", async () => {
    const code = await firstRunSource();
    const start = code.indexOf("function createOnboardingStarterIcon(");
    assert.ok(start > -1, "createOnboardingStarterIcon");
    const body = code.slice(start, code.indexOf("\n}\n", start));
    assert.match(body, /^\s*icon\.alt = "";/m);
    assert.match(body, /icon\.addEventListener\("error", \(\) => icon\.replaceWith\(fallback\(\)\)\);/);
    assert.match(body, /starter-tile__icon starter-tile__icon--letter/);
  });

  it("pin 4-enabled: the check mark ignores the pointer, the real input covers the tile, is transparent and stays focusable", async () => {
    const all = cssRules(await surfaces());
    assert.match(all.find((r) => r.selector === ".starter-tile__check").body, /pointer-events:\s*none;/);
    const input = all.find((r) => r.selector === ".starter-tile__input");
    assert.ok(input, "input rule");
    for (const d of [/opacity:\s*0;/, /position:\s*absolute;/, /inset:\s*0;/, /width:\s*100%;/, /height:\s*100%;/, /cursor:\s*inherit;/]) assert.match(input.body, d);
    for (const rule of all.filter((r) => r.selector.includes(".starter-tile__input"))) {
      assert.doesNotMatch(rule.body, /display:\s*none|visibility:\s*hidden/, rule.selector);
    }
    assert.match(all.find((r) => r.selector === ".starter-tile").body, /cursor:\s*pointer;/);
  });

  it("pin 4b: no selector of the old .onboarding-wizard__row / __preview family is left in surfaces.css", async () => {
    const selectors = cssRules(await surfaces()).flatMap((r) => r.selector.split(","));
    assert.deepEqual(selectors.filter((s) => /^\s*\.onboarding-wizard__(row|preview)/.test(s)), []);
    assert.doesNotMatch(stripCss(await surfaces()), /\.onboarding-wizard__(row|preview)/);
  });

  // Splits a selector list on commas. Limitation: a comma inside `:not(a, b)` would be split wrongly (no such selector exists today).
  const selectorList = (css) => cssRules(css).flatMap((r) => r.selector.split(",").map((s) => ({ selector: s.trim(), body: r.body })));

  it("SRP pin 1: hover marks an enabled tile, only inside @media (hover: hover), and no starter rule has a transition (AS-SRP-01, 06)", async () => {
    const css = await surfaces();
    const HOVERED = ".onboarding-wizard:not(:has(.window-button[data-working])) .starter-tile:hover:not(:has(:disabled))";
    const block = mediaBlocks(css, "@media (hover: hover)").find((b) => b.includes(HOVERED));
    assert.ok(block, "the hover rule is inside a (hover: hover) block");
    assert.match(cssRules(block).find((r) => r.selector === HOVERED).body, /border-color:\s*var\(--text\);/);
    let outside = stripCss(css);
    for (const media of mediaBlocks(css, "@media (hover: hover)")) outside = outside.replace(media, "");
    assert.deepEqual(cssRules(outside).filter((r) => /starter-tile[^,]*:hover/.test(r.selector)).map((r) => r.selector), [], "no starter hover rule outside the media block");
    const starter = cssRules(css).filter((r) => r.selector.includes(".starter-tile"));
    assert.ok(starter.length >= 1, "starter rules found");
    for (const rule of starter) assert.doesNotMatch(rule.body, /transition/, `${rule.selector} must not carry a transition`);
  });

  it("SRP pin 3: an unchecked tile is muted and dashed, a checked one is solid with its mark, and no starter rule uses a filter", async () => {
    const all = cssRules(await surfaces());
    const off = all.find((r) => r.selector === ".starter-tile");
    assert.match(off.body, /border:\s*1px dashed var\(--tile-edge\);/);
    assert.match(off.body, /(?:^|[;\s])color:\s*var\(--muted\);/);
    const on = all.find((r) => r.selector === ".starter-tile:has(:checked)");
    assert.match(on.body, /border:\s*2px solid var\(--text\);/);
    assert.match(on.body, /(?:^|[;\s])color:\s*var\(--text\);/);
    assert.match(all.find((r) => r.selector === ".starter-tile:not(:has(:checked)) > .starter-tile__check").body, /display:\s*none;/);
    for (const rule of all.filter((r) => r.selector.includes(".starter-tile"))) assert.doesNotMatch(rule.body, /filter/, rule.selector);
  });

  it("ICB pin 1: --icon-backdrop is transparent in the light :root and #efece6 in the dark media block", async () => {
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    const css = stripCss(tokens);
    const { rest: lightPart, dark } = themeBlocks(css);
    const decl = (text) => [...text.matchAll(/--icon-backdrop:\s*([^;]+);/g)].map((m) => m[1].trim());
    assert.deepEqual(decl(lightPart), ["transparent"], "light value");
    assert.deepEqual(decl(dark), ["#efece6"], "dark value");
  });

  // ---- run 36 (docs/favicon-outline.md AS-FBO-06): the quiet outline of the favicon in the dark theme ----------------------------------------------------
  // The layers of a box-shadow value, split on top-level commas (a comma inside rgb()/var() does not split).
  const shadowLayers = (value) => {
    const layers = [];
    let depth = 0;
    let from = 0;
    for (let i = 0; i < value.length; i += 1) {
      if (value[i] === "(") depth += 1;
      else if (value[i] === ")") depth -= 1;
      else if (value[i] === "," && depth === 0) {
        layers.push(value.slice(from, i).trim());
        from = i + 1;
      }
    }
    layers.push(value.slice(from).trim());
    return layers;
  };
  const shadowOf = (body) => body.match(/(?:^|[;\s])box-shadow:\s*([^;}]+)/)?.[1]?.trim() ?? null;
  // a ring layer is any layer that is not inset and not `none`
  const isRingLayer = (layer) => layer !== "none" && !/^inset\b/.test(layer);

  it("FBO pin 1: --icon-outline is transparent in the light :root and #46413a in the dark media block", async () => {
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    const css = stripCss(tokens);
    const { rest: lightPart, dark } = themeBlocks(css);
    const decl = (text) => [...text.matchAll(/--icon-outline:\s*([^;]+);/g)].map((m) => m[1].trim());
    assert.deepEqual(decl(lightPart), ["transparent"], "light value");
    assert.deepEqual(decl(dark), ["#46413a"], "dark value");
  });

  it("FBO pin 2: the favicon of a marked starter has the 1 px ring from the token, and the letter and the pending place have none", async () => {
    const all = cssRules(await surfaces());
    assert.match(all.find((r) => r.selector === ":where(.starter-tile:has(:checked)) .starter-tile__icon").body, /box-shadow:\s*0 0 0 1px var\(--icon-outline\);/);
    const shadowed = all.filter((r) => r.selector.includes(".starter-tile__icon") && /box-shadow/.test(r.body));
    assert.equal(shadowed.length, 2, "the rule of a marked tile and the one that drops the ring");
    assert.match(shadowed[1].body, /box-shadow:\s*none;/);
  });

  it("FBO pin 3: no letter chip rule and no grid favicon rule has a ring layer (a shadow that is neither inset nor none)", async () => {
    const files = { "surfaces.css": await surfaces(), "newtab.css": await readFile(new URL("../src/newtab.css", import.meta.url), "utf8") };
    const offenders = [];
    for (const [file, css] of Object.entries(files)) {
      for (const r of selectorList(css)) {
        if (!(r.selector.includes("--letter") || r.selector.includes(".favorite-icon"))) continue;
        const value = shadowOf(r.body);
        if (value !== null && shadowLayers(value).some(isRingLayer)) offenders.push(`${file}: ${r.selector}`);
      }
    }
    assert.deepEqual(offenders, [], "the ring belongs to the starter favicon img only");
  });

  it("FBO pin 4: no rule for the favicon img inside (hover: hover) or forced-colors blocks sets a box-shadow (the browser drops it in forced colors)", async () => {
    const css = await surfaces();
    const blocks = [...mediaBlocks(css, "@media (hover: hover)"), ...mediaBlocks(css, "@media (forced-colors: active)")];
    const offenders = blocks.flatMap((b) => selectorList(b)).filter((r) => r.selector.includes(".starter-tile__icon") && shadowOf(r.body) !== null).map((r) => r.selector);
    assert.deepEqual(offenders, [], "no box-shadow for the favicon img in these blocks");
  });

  it("ICB pin 2: the favicon of a starter takes var(--icon-backdrop) in one rule, the letter and the pending place their own fill, and no hover rule sets a background", async () => {
    const css = await surfaces();
    const BACKGROUND = /(?:^|[;\s])background(?:-color|-image)?\s*:/;
    const icons = cssRules(css).filter((r) => r.selector.includes(".starter-tile__icon") && BACKGROUND.test(r.body));
    assert.equal(icons.length, 2);
    assert.match(icons[0].body, /background:\s*var\(--icon-backdrop\);/);
    assert.match(icons[1].body, /background:\s*var\(--soft-fill-strong\);/);
    const hover = cssRules(mediaBlocks(css, "@media (hover: hover)").join("\n")).filter((r) => r.selector.includes(".starter-tile"));
    assert.deepEqual(hover.filter((r) => BACKGROUND.test(r.body)).map((r) => r.selector), []);
  });

  it("ICB pin 3: no rule for the starter icon (except --letter) or an img sets a background inside any @media (forced-colors: active) block", async () => {
    const forced = mediaBlocks(await surfaces(), "@media (forced-colors: active)").flatMap((b) => cssRules(b));
    const offenders = forced.flatMap((r) => r.selector.split(",").map((s) => s.trim()).filter((s) => ((s.includes(".starter-tile__icon") && !s.includes("--letter")) || /\bimg\b/.test(s)) && /(?:^|[;\s])background(?:-color|-image)?:/.test(r.body)));
    assert.deepEqual(offenders, [], "forced colors replace the backdrop; nothing is added there");
    const adjust = forced.flatMap((r) => r.selector.split(",").map((s) => s.trim()).filter((s) => (s.includes(".starter-tile__icon") || /\bimg\b/.test(s)) && /(?:^|[;\s])forced-color-adjust\s*:/.test(r.body)));
    assert.deepEqual(adjust, [], "forced-color-adjust must stay at its default for the starter icon and img (it would keep the dark backdrop)");
  });

  it("SRP pin 4: the tiles are muted by the design-system disabled token while the wizard works or once the links are written; the pointer shows wait over a busy card", async () => {
    const all = cssRules(await surfaces());
    const working = all.find((r) => r.selector.split(",").map((s) => s.trim()).includes(".onboarding-wizard:has(.window-button[data-working]) .starter-tile"));
    assert.ok(working, "the tiles while a button works");
    assert.match(working.body, /opacity:\s*var\(--control-disabled-opacity\);/);
    const locked = all.find((r) => r.selector === ".starter-tile:has(:disabled)");
    assert.match(locked.body, /opacity:\s*var\(--control-disabled-opacity\);/);
    assert.match(locked.body, /cursor:\s*default;/);
    const windows = stripCss(await readFile(new URL("../src/windows.css", import.meta.url), "utf8"));
    assert.match(windows, /\.window\[aria-busy="true"\],\s*\.window\[aria-busy="true"\] \* \{\s*cursor: wait;\s*\}/);
  });

  it("SRP pin 5: forced colors give the progress pills a border and Highlight, mark a checked tile with Highlight and have no filter rule", async () => {
    // Rules may live in any of the @media (forced-colors: active) blocks.
    const forced = mediaBlocks(await surfaces(), "@media (forced-colors: active)").flatMap((b) => cssRules(b));
    const rule = (selector) => forced.find((r) => r.selector.split(",").map((s) => s.trim()).includes(selector));
    assert.match(rule(".onboarding-wizard__pill").body, /border:\s*1px solid CanvasText;/);
    assert.match(rule(".onboarding-wizard__pill:first-child").body, /background:\s*Highlight;/);
    assert.match(rule(".starter-tile").body, /border-color:\s*CanvasText;/);
    assert.match(rule(".starter-tile:has(:checked)").body, /border-color:\s*Highlight;/);
    assert.match(rule(".starter-tile__check").body, /background:\s*Highlight;\s*color:\s*HighlightText;/);
    assert.deepEqual(forced.filter((r) => /filter/.test(r.body)).map((r) => r.selector), [], "no filter rule in the forced-colors blocks");
  });

  it("SRP pin 6: the off name stays --muted and the focus of the checkbox draws a ring around the tile", async () => {
    const all = cssRules(await surfaces());
    assert.match(all.find((r) => r.selector === ".starter-tile").body, /(?:^|[;\s])color:\s*var\(--muted\);/);
    const focus = all.find((r) => r.selector.split(",").map((s) => s.trim()).includes(".starter-tile:has(:focus-visible)"));
    assert.ok(focus, "focus rule");
    assert.match(focus.body, /outline:\s*2px solid var\(--focus-ring\);\s*outline-offset:\s*3px;/);
  });

  // ---- run 37 (docs/favicon-letter-pending.md): the pending chip and the hidden letter ---------------------------------------------------------
  // Specificity as [ids, classes + attributes + pseudo-classes (a :not() argument counts), types + pseudo-elements].
  const specificity = (selector) => {
    let sel = selector.replace(/:not\(([^)]*)\)/g, " $1 ");
    const attrs = (sel.match(/\[[^\]]*\]/g) ?? []).length;
    sel = sel.replace(/\[[^\]]*\]/g, "");
    const ids = (sel.match(/#[\w-]+/g) ?? []).length;
    const classes = (sel.match(/\.[\w-]+/g) ?? []).length;
    const pseudoElements = (sel.match(/::[\w-]+/g) ?? []).length;
    const pseudoClasses = (sel.replace(/::[\w-]+/g, "").match(/:[\w-]+/g) ?? []).length;
    const types = (sel.replace(/[.#:][\w-]+/g, " ").match(/(?:^|[\s+>~])([a-z][\w-]*)/gi) ?? []).length;
    return [ids, classes + attrs + pseudoClasses, types + pseudoElements];
  };
  const outranks = (a, b) => {
    const x = specificity(a);
    const y = specificity(b);
    for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  };
  const pushOut = (body) => Number(body.match(/(?:^|[;\s])object-position:\s*(\d+)px\s+0(?:px)?;/)?.[1] ?? NaN);

  it("PLP pin 1: the specificity function reads the real selectors as expected", () => {
    assert.deepEqual(specificity(".favorite-icon"), [0, 1, 0]);
    assert.deepEqual(specificity('.favorite-icon[data-icon-check="pending"]'), [0, 2, 0]);
  });

  it("PLP pin 2: the pending chip of a starter is one rule with the letter, no visibility, no motion, the content pushed out", async () => {
    const all = cssRules(await surfaces());
    const pending = all.filter((r) => r.selector.includes("data-icon-check") && r.selector.includes("starter-tile"));
    assert.deepEqual(pending.map((r) => r.selector), ['.starter-tile__icon:is(span, [data-icon-check="pending"])'], "ALL pending rules of a starter");
    const [chip] = pending;
    assert.match(chip.body, /object-position:\s*100px 0;/, "pushed out by more than the box (30 px)");
    assert.doesNotMatch(chip.body, /visibility|transition|animation|filter/, "no visibility (the first-run veil must hide the chip), motion or filter");
    assert.deepEqual(all.filter((r) => r.selector.includes("starter-tile") && /object-position/.test(r.body)).map((r) => r.selector), [chip.selector], "object-position appears on no other starter rule");
  });

  it("PLP pin 3: the grid pending chip is one rule, the letter's fill and radius, no visibility, no motion, content pushed out; the old hidden rule is gone", async () => {
    const css = stripCss(await readFile(new URL("../src/newtab.css", import.meta.url), "utf8"));
    const rules = cssRules(css);
    const pending = rules.filter((r) => r.selector.split(",").some((s) => s.includes("data-icon-check")));
    assert.deepEqual(pending.map((r) => r.selector), ['.favorite-icon[data-icon-check="pending"]'], "ALL data-icon-check rules of newtab.css");
    const chip = pending[0].body;
    const letter = rules.find((r) => r.selector === ".favorite-letter" && /border-radius/.test(r.body)).body;
    const decl = (body, prop) => body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+);`))?.[1]?.trim();
    assert.equal(decl(chip, "background"), decl(letter, "background"), "the chip fill is the letter's fill");
    assert.equal(decl(chip, "border-radius"), decl(letter, "border-radius"), "the chip radius is the letter's radius");
    assert.ok(pushOut(chip) >= 40, "content pushed out by at least the biggest box (40 px)");
    assert.doesNotMatch(chip, /visibility|transition|animation|opacity|filter/, "no visibility (veil), motion, opacity or filter");
    assert.ok(specificity(pending[0].selector)[1] > specificity(".favorite-icon")[1], "outranks the bare .favorite-icon rule");
    const veil = rules.find((r) => r.selector === '.desktop[data-veiled="true"]');
    assert.ok(veil && /visibility:\s*hidden/.test(veil.body), "the veil still hides the desk with visibility: hidden (the chip inherits it)");
  });

  it("PLP pin 4: both letter nodes are aria-hidden (the name is carried by the tile aria-label and the row label)", async () => {
    const code = await firstRunSource();
    const tiles = await tileSource();
    const grid = tiles.slice(tiles.indexOf("function createFavoriteLetterNode("), tiles.indexOf("\n}\n", tiles.indexOf("function createFavoriteLetterNode(")));
    assert.match(grid, /^\s*span\.setAttribute\("aria-hidden", "true"\);/m, "the grid letter");
    const row = code.slice(code.indexOf("function createOnboardingStarterIcon("), code.indexOf("\n}\n", code.indexOf("function createOnboardingStarterIcon(")));
    assert.match(row, /const fallback = \(\) => \{[^}]*\bspan\.setAttribute\("aria-hidden", "true"\);[^}]*return span;/, "the wizard fallback letter (block form, the attribute is set inside the fallback body)");
  });

  // ---- run 38 (docs/light-letter-fill.md): one themed fill for the grid letter and the pending chip ------------------------------------------------
  const BG = /(?:^|[;\s])background(?:-color|-image)?\s*:/;
  const newtabCss = () => readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
  const GRID_CHIP = '.favorite-icon[data-icon-check="pending"]';

  it("LLF pin 1: --letter-fill is rgb(0 0 0 / 6%) in the light :root and rgb(255 255 255 / 12%) in the dark media block, once each", async () => {
    const tokens = await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8");
    const css = stripCss(tokens);
    const { rest, dark } = themeBlocks(css);
    const lightPart = rest.replace(/\[data-sample="(?:light|dark)"\] \{[^}]*\}/g, ""); // the pair of themes: its own test, designSystem.test.js
    const decl = (text) => [...text.matchAll(/--letter-fill:\s*([^;]+);/g)].map((m) => m[1].trim());
    assert.deepEqual(decl(lightPart), ["rgb(0 0 0 / 6%)"], "light value");
    assert.deepEqual(decl(dark), ["rgb(255 255 255 / 12%)"], "dark value");
  });

  it("LLF pin 2 (run 60, decision 5): the grid letter and the grid pending chip take ONE fill, var(--letter-circle, var(--letter-fill)), and no other .favorite-letter rule sets a background; the circle is the domain colour on a neutral tile and --letter-fill on a filled one", async () => {
    const rules = cssRules(await newtabCss());
    const FILL = /(?:^|[;\s])background:\s*var\(--letter-circle, var\(--letter-fill\)\);/;
    const letter = rules.filter((r) => r.selector === ".favorite-letter" && BG.test(r.body));
    assert.equal(letter.length, 1, "exactly one .favorite-letter rule with a background");
    assert.match(letter[0].body, FILL);
    const chip = rules.filter((r) => r.selector === GRID_CHIP && BG.test(r.body));
    assert.equal(chip.length, 1, "exactly one pending chip rule with a background");
    assert.match(chip[0].body, FILL);
    const others = rules.filter((r) => r.selector.includes(".favorite-letter") && r.selector !== ".favorite-letter" && BG.test(r.body)).map((r) => r.selector);
    assert.deepEqual(others, [], "no other rule with .favorite-letter in its selector sets a background");
    const base = rules.find((r) => r.selector === ".favorite-tile");
    assert.match(base.body, /--letter-circle:\s*hsl\(var\(--chip-hue, 0\) calc\(var\(--chip-saturation, 0\) \* var\(--chip-fill-saturation\) \* 100%\) var\(--chip-fill-lightness\)\);/, "the neutral tile: the domain colour of decision 5");
    const filled = rules.find((r) => r.selector === '.favorite-tile[data-fill="color"]');
    assert.match(filled.body, /--letter-circle:\s*var\(--letter-fill\);/, "the filled tile: --letter-fill");
  });

  it("LLF pin 2b (run 60, decision 5, Ruling 12): the letter and the pending chip are both circles, one border-radius: 50%", async () => {
    const rules = cssRules(await newtabCss());
    const letter = rules.find((r) => r.selector === ".favorite-letter" && /border-radius/.test(r.body));
    const chip = rules.find((r) => r.selector === GRID_CHIP && /border-radius/.test(r.body));
    assert.match(letter.body, /(?:^|[;\s])border-radius:\s*50%;/);
    assert.match(chip.body, /(?:^|[;\s])border-radius:\s*50%;/);
    assert.ok(!/7px/.test(letter.body + chip.body), "the 7 px square is gone");
  });

  it("LLF pin 3: no rule of newtab.css keeps the old 12% white fill literal, in any spelling", async () => {
    const offenders = cssRules(await newtabCss())
      .filter((r) => /rgba?\(\s*255\s*[, ]\s*255\s*[, ]\s*255\s*(?:[,/]\s*(?:12%|0?\.12)\s*)\)/.test(r.body))
      .map((r) => r.selector);
    assert.deepEqual(offenders, [], "the grid letter fill lives only in --letter-fill");
  });

  it("LLF pin 4: the wizard letter and chip take the strong soft fill, not the letter fill of the tiles", async () => {
    const rules = cssRules(await surfaces());
    const letter = rules.find((r) => r.selector === '.starter-tile__icon:is(span, [data-icon-check="pending"])');
    assert.ok(letter, "the wizard letter rule");
    assert.match(letter.body, /(?:^|[;\s])background:\s*var\(--soft-fill-strong\);/);
    assert.ok(!/letter-fill/.test(stripCss(await surfaces())), "surfaces.css does not use --letter-fill");
  });
});

describe("default favicon fallback source pins (run 32, docs/favicon-globe-fallback.md)", () => {
  // Text of one top-level function: from its header to the next top-level declaration.
  function functionText(code, name) {
    const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
    assert.notEqual(start, -1, `function ${name} exists`);
    const rest = code.slice(start + 1);
    const next = rest.search(/^(?:async )?function |^const |^let |^\/\/ /m);
    return next === -1 ? code.slice(start) : code.slice(start, start + 1 + next);
  }

  const CHECK_HELPER = "attachDefaultFaviconCheck";

  // Text between the `{` at `open` and its matching `}` (strings and comments are not special-cased: the pinned code has no braces in them).
  function balancedBlock(text, open) {
    let depth = 0;
    for (let i = open; i < text.length; i += 1) {
      if (text[i] === "{") depth += 1;
      else if (text[i] === "}") {
        depth -= 1;
        if (depth === 0) return { start: open, end: i, text: text.slice(open, i + 1) };
      }
    }
    return null;
  }

  it("custom-untouched: every checker use in createFavoriteIconNode sits inside the if (item.iconMode !== \"custom\") block", async () => {
    const body = functionText(await tileSource(), "createFavoriteIconNode");
    const header = body.match(/if\s*\(\s*item\.iconMode\s*!==\s*"custom"\s*\)\s*\{/);
    assert.ok(header, 'an if (item.iconMode !== "custom") { ... } block');
    const block = balancedBlock(body, header.index + header[0].length - 1);
    assert.ok(block, "the block is balanced");
    const uses = [...body.matchAll(new RegExp(`${CHECK_HELPER}\\(|getDefaultFaviconChecker\\(|defaultFaviconChecker`, "g"))].map((m) => m.index);
    assert.ok(uses.length >= 1, "the checker is consulted");
    for (const use of uses) {
      assert.ok(use > block.start && use < block.end, `the checker use at ${use} is inside the iconMode !== custom block [${block.start}, ${block.end}]`);
    }
    // A dataset.iconSource guard is not the custom condition: the same use must not be reachable only through it.
    assert.match(body.slice(block.start, block.end), new RegExp(`${CHECK_HELPER}\\(`), "the helper itself is called inside the block");
  });

  it("attribute-before-insert: the pending attribute is written before the load listener and before the node is returned", async () => {
    const code = await tileSource();
    const helper = functionText(code, CHECK_HELPER);
    const pending = helper.search(/dataset\.iconCheck\s*=\s*"pending"|setAttribute\(\s*"data-icon-check",\s*"pending"\s*\)/);
    const load = helper.search(/addEventListener\(\s*"load"/);
    assert.notEqual(pending, -1, "pending is assigned");
    assert.notEqual(load, -1, "a load listener decides later");
    assert.ok(pending < load, "pending is set synchronously, before the load listener");
    // The onboarding row is pinned by "onboarding-uses-checker"; the grid tile is the one whose order matters here.
    const body = functionText(code, "createFavoriteIconNode");
    const call = body.search(new RegExp(`${CHECK_HELPER}\\(`));
    const ret = body.search(/return (?:image|icon);/);
    assert.notEqual(call, -1, `createFavoriteIconNode calls ${CHECK_HELPER}`);
    assert.notEqual(ret, -1, "createFavoriteIconNode returns the image node");
    assert.ok(call < ret, "the check is attached before the node is returned");
  });

  it("error-handler-kept: the error listener still swaps the image for the letter in the grid and in the onboarding rows", async () => {
    const code = await firstRunSource();
    assert.match(
      functionText(await tileSource(), "createFavoriteIconNode"),
      /addEventListener\("error",\s*\(\)\s*=>\s*\{\s*image\.replaceWith\(createFavoriteLetterNode\(item, "letter"\)\);/
    );
    assert.match(
      functionText(code, "createOnboardingStarterIcon"),
      /addEventListener\("error",\s*\(\)\s*=>\s*icon\.replaceWith\(fallback\(\)\)\)/
    );
  });

  it("connected-guard: after the last await the handler returns on a detached node before every effect (replaceWith / done)", async () => {
    const helper = functionText(await tileSource(), CHECK_HELPER);
    const awaits = [...helper.matchAll(/\bawait\b/g)].map((m) => m.index);
    assert.ok(awaits.length >= 1, "the decision awaits the checker");
    const afterAwait = helper.slice(awaits[awaits.length - 1]);
    const guards = [...afterAwait.matchAll(/if\s*\(\s*!\w+\.isConnected\s*\)\s*return\b/g)].map((m) => m.index);
    const effects = [...afterAwait.matchAll(/\.replaceWith\(|dataset\.iconCheck\s*=\s*"done"/g)].map((m) => m.index);
    assert.ok(guards.length >= 1, "an isConnected early return after the last await");
    assert.ok(effects.length >= 1, "the handler replaces the image or sets done");
    if (guards.length >= effects.length) {
      // Variant A: one guard per effect, each before its effect.
      effects.forEach((effect, i) => assert.ok(guards[i] < effect, `guard ${i} precedes effect ${i}`));
    } else {
      // Variant B (accepted): ONE shared early return that comes before every effect, so no effect can run on a detached node.
      assert.equal(guards.length, 1, "either one guard per effect or exactly one shared guard");
      assert.ok(guards[0] < Math.min(...effects), "the shared guard precedes every effect");
    }
  });

  it("onboarding-url-helper: the onboarding row URL comes from getFaviconUrl with FAVICON_SIZE, not a hand-written size=32 string", async () => {
    const code = await firstRunSource();
    const body = functionText(code, "createOnboardingStarterIcon");
    assert.doesNotMatch(body, /size=32/);
    assert.doesNotMatch(body, /encodeURIComponent\(row\.url\)/);
    assert.match(body, /getFaviconUrl\(\{\s*baseUrl:\s*faviconBaseUrl,\s*pageUrl:\s*row\.url,\s*size:\s*FAVICON_SIZE\s*\}\)/);
    const imported = code.match(/import\s*\{([^}]*)\}\s*from\s*"\.\/favoriteIcon\.js";/);
    assert.ok(imported, "an import from ./favoriteIcon.js");
    const names = imported[1].split(",").map((n) => n.trim());
    assert.ok(names.includes("FAVICON_SIZE"), "FAVICON_SIZE is imported");
    assert.ok(names.includes("getFaviconUrl"), "getFaviconUrl is imported");
  });

  it("sentinel-url: getDefaultFaviconChecker builds the sentinel URL with getFaviconUrl, DEFAULT_FAVICON_SENTINEL_PAGE and FAVICON_SIZE", async () => {
    const body = functionText(await tileSource(), "getDefaultFaviconChecker");
    assert.match(body, /getFaviconUrl\(\s*\{[^}]*\bpageUrl:\s*DEFAULT_FAVICON_SENTINEL_PAGE\b[^}]*\}\s*\)/);
    assert.match(body, /getFaviconUrl\(\s*\{[^}]*\bsize:\s*FAVICON_SIZE\b[^}]*\}\s*\)/);
  });

  it("lazy-kept: the grid tile image still loads lazily", async () => {
    const body = functionText(await tileSource(), "createFavoriteIconNode");
    assert.match(body, /\.loading\s*=\s*"lazy"|setAttribute\(\s*"loading",\s*"lazy"\s*\)/);
  });

  it("onboarding-uses-checker: the onboarding row consults the checker through the shared helper", async () => {
    const code = await firstRunSource();
    const body = functionText(code, "createOnboardingStarterIcon");
    assert.match(body, new RegExp(`${CHECK_HELPER}\\(\\s*icon,`));
    const tiles = await tileSource();
    const helper = functionText(tiles, CHECK_HELPER);
    assert.match(helper, /\.verdictFor\(/);
    assert.match(helper, /\.check\(/);
    assert.match(tiles, /from "\.\/defaultFavicon\.js";/);
  });

  it("accent-uses-checker: the auto accent classifies the loaded image and samples that same image", async () => {
    const body = functionText(await windowsSource(), "resolveAutoBackgroundColor");
    assert.match(body, /await loadBrowserImage\(iconModel\.src\)/);
    assert.match(body, /\.classifyImage\(\s*iconModel\.src,\s*image\s*\)/);
    assert.match(body, /=== "default"\)?\s*\{?\s*return fallback;/);
    assert.match(body, /loadImage:\s*(?:async\s*)?\(\)\s*=>\s*image\b/);
    assert.doesNotMatch(body, /loadImage:\s*loadBrowserImage/);
  });

  // docs/emoji-icon.md decision 7
  it("an emoji link samples its emoji drawn on a canvas, centred by its painted box, with the domain colour as the fallback", async () => {
    const code = await windowsSource();
    const resolve = functionText(code, "resolveAutoBackgroundColor");
    assert.match(resolve, /if \(iconModel\.type === "emoji"\) \{\s*if \(toEmoji\(iconModel\.emoji\) === null\) return fallback;[^\n]*\s*return \(await extractImageBackgroundColor\(iconModel\.emoji, \{ loadImage: drawEmojiCanvas, createCanvas: createBrowserCanvas \}\)\) \?\? fallback;\s*\}/);
    assert.ok(resolve.indexOf('iconModel.type === "emoji"') < resolve.indexOf("!iconModel.sampleable"), "an emoji is not sampleable as an image: it is handled first");
    const draw = functionText(code, "drawEmojiCanvas");
    assert.match(draw, /createBrowserCanvas\(32, 32\)/);
    assert.match(draw, /context\.font = "32px sans-serif";/);
    assert.match(draw, /context\.measureText\(emoji\)/);
    assert.match(draw, /const x = \(32 \+ box\.actualBoundingBoxLeft - box\.actualBoundingBoxRight\) \/ 2;/);
    assert.match(draw, /const y = \(32 \+ box\.actualBoundingBoxAscent - box\.actualBoundingBoxDescent\) \/ 2;/);
    assert.match(draw, /context\.fillText\(emoji, x, y\);/);
  });
});

describe("onboarding wizard polish source pins (run 42, docs/onboarding-wizard-polish.md)", () => {
  function functionText(code, name) {
    const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
    assert.notEqual(start, -1, `function ${name} exists`);
    const rest = code.slice(start + 1);
    const next = rest.search(/^(?:async )?function |^const |^let |^\/\/ /m);
    return next === -1 ? code.slice(start) : code.slice(start, start + 1 + next);
  }

  it("AS-OWP-01: a document capture listener swallows pointer clicks for 300 ms after a close (decision 1)", async () => {
    const code = await windowsSource();
    assert.match(code, /const POST_CLOSE_CLICK_GUARD_MS = 300;/);
    assert.match(functionText(code, "armPostCloseClickGuard"), /postCloseGuardUntil = performance\.now\(\) \+ POST_CLOSE_CLICK_GUARD_MS;/);
    const listener = code.match(/document\.addEventListener\(\s*"click",\s*\(event\) => \{([\s\S]*?)\},\s*true\s*\);/);
    assert.ok(listener, "a capture-phase click listener on document");
    assert.match(listener[1], /event\.detail > 0 && performance\.now\(\) < postCloseGuardUntil/);
    assert.match(listener[1], /event\.preventDefault\(\);/);
    assert.match(listener[1], /event\.stopPropagation\(\);/);
  });

  it("AS-OWP-01/03: both close functions arm the guard once the node is removed", async () => {
    const code = await windowsSource();
    const wizard = await firstRunSource();
    const hide = functionText(wizard, "hideOnboardingWizard");
    assert.equal(hide.split("armPostCloseClickGuard();").length, 2, "hideOnboardingWizard arms the guard exactly once");
    assert.ok(hide.indexOf("onboardingWizardRoot.remove();") > -1 && hide.indexOf("onboardingWizardRoot.remove();") < hide.indexOf("armPostCloseClickGuard();"), "armed after the node is removed");
    const close = functionText(code, "closeDesktopDialog");
    const removal = close.indexOf("forEach((node) => node.remove());");
    const shell = close.indexOf("if (wasOpen) {\n    armPostCloseClickGuard();");
    assert.ok(removal > -1 && shell > removal, "every window arms it after the node is removed");
  });

  it("AS-OWP-14: a step change guards the next press too (a double click on Skip/Continue/Back)", async () => {
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.match(shell, /const PRESS_GUARD_MS = 300;/);
    assert.match(shell, /return repeated \|\| \(event\.detail > 0 && Date\.now\(\) - changedAt < PRESS_GUARD_MS\);/);
    assert.match(shell, /changedAt = Date\.now\(\);/);
    const code = await firstRunSource();
    assert.match(functionText(code, "showStarters"), /wizardShell\.open\(startersStep,/, "the wizard changes its step through the shell");
    assert.match(code, /press: \(\) => wizardShell\.back\(\) && syncWizardStep\(\)/);
  });

  it("AS-OWP-01: opening the wizard clears the guard of the previous close", async () => {
    const code = await windowsSource();
    assert.match(functionText(code, "clearPostCloseClickGuard"), /postCloseGuardUntil = 0;/);
    assert.match(functionText(await firstRunSource(), "showOnboardingWizard"), /clearPostCloseClickGuard\(\);/);
  });

  it("AS-OWP-05: the preventScroll flag travels on the pendingFocus value and only the wizard close sets it", async () => {
    const code = await source();
    const wizard = await firstRunSource();
    const hideWizard = functionText(wizard, "hideOnboardingWizard");
    assert.match(hideWizard, /\} else if \(focusWasInside \|\| completed\) \{\s*focusAfterRenderWithoutScroll\(\[deps\.editTileSelector\(\)\]\);\s*\}/);
    assert.equal(wizard.split("focusAfterRenderWithoutScroll(").length, 2, "only the wizard close asks for it");
    assert.match(firstRunDeps(code), /\n  editTileSelector: \(\) => EDIT_TILE_SELECTOR,\n/);
    assert.match(functionText(code, "focusAfterRenderWithoutScroll"), /pendingFocus = targets;\s*(?:\/\/[^\n]*\s*)*pendingFocus\.preventScroll = true;\s*applyPendingFocus\(\);/);
    assert.doesNotMatch(functionText(await windowsSource(), "closeDesktopDialog"), /\.preventScroll = true/);
    const apply = functionText(code, "applyPendingFocus");
    assert.match(apply, /const selectors = pendingFocus;\s*const preventScroll = selectors\.preventScroll === true;\s*pendingFocus = null;/);
    assert.match(apply, /target\.focus\(\{ preventScroll \}\);/);
    assert.equal(`${code}\n${wizard}\n${await windowsSource()}\n${await gridActionsSource()}`.split("preventScroll = true").length, 2, "one place sets the flag");
    // a re-render that happens after the focus (the node is replaced) restores it without scrolling too
    assert.match(functionText(code, "restoreFocus"), /node\?\.focus\(\{ preventScroll: true \}\);/);
  });

  it("AS-OWP-07: the starter checkboxes are disabled once the links are committed, and the list says so", async () => {
    const code = await firstRunSource();
    const lock = functionText(code, "lockStarters");
    assert.match(lock, /tiles\.dataset\.startersLocked = "true";/);
    assert.match(lock, /for \(const box of tiles\.querySelectorAll\("input"\)\) box\.disabled = true;/);
    assert.match(functionText(code, "showFinishError"), /const locked = onboardingStartersCommitted;\s*if \(locked\) lockStarters\(\);/);
    assert.match(stripCssComments(await appStyles()), /\.starter-tile:has\(:disabled\) \{[^}]*cursor: default;/);
  });

  it("AS-OWP-13: after the commit there is no way Back, so the error stays, and Finish takes the focus", async () => {
    const code = await firstRunSource();
    assert.match(functionText(code, "lockStarters"), /back\.disabled = true;/);
    assert.match(functionText(code, "showFinishError"), /screen\.fail\(text, finish, \{ write: true \}\);\s*if \(locked \|\| !onboardingWizardRoot\.contains\(document\.activeElement\)\) finish\.focus\(\);/);
  });

  it("AS-OWP-09: the progress is an image with a step label, not hidden", async () => {
    const code = await firstRunSource();
    const build = functionText(code, "buildOnboardingWizard");
    assert.match(build, /progress\.setAttribute\("role", "img"\);/);
    assert.doesNotMatch(build, /progress\.setAttribute\("aria-hidden"/);
    const sync = functionText(code, "syncWizardStep");
    assert.match(sync, /const step = String\(wizardShell\.depth \+ 1\);/);
    assert.match(sync, /\.onboarding-wizard__progress"\)\.setAttribute\("aria-label", `Step \$\{step\} of 2`\);/);
    assert.match(functionText(code, "showOnboardingWizard"), /wizardShell\.open\(cityWizardStep\);\s*syncWizardStep\(\);/, "labelled from the opening");
  });
});

describe("link dialog validation source pins (run 43, docs/link-dialog-validation.md)", () => {
  function functionText(code, name) {
    const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
    assert.notEqual(start, -1, `function ${name} exists`);
    const rest = code.slice(start + 1);
    const next = rest.search(/^(?:async )?function |^const |^let |^\/\/ /m);
    return next === -1 ? code.slice(start) : code.slice(start, start + 1 + next);
  }
  const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
  const norm = (text) => text.replace(/\s+/g, " ").trim();
  const cssRules = (css) => [...stripCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: norm(m[1]), body: norm(m[2]), index: m.index }));
  // Text of an at-rule block (`header { ... }`) starting at the first `header` found at or after `from`.
  function atBlock(css, header, from = 0) {
    const start = css.indexOf(header, from);
    assert.notEqual(start, -1, `${header} exists`);
    let depth = 0;
    for (let i = css.indexOf("{", start); i < css.length; i += 1) {
      if (css[i] === "{") depth += 1;
      else if (css[i] === "}") {
        depth -= 1;
        if (depth === 0) return { start, end: i, text: css.slice(start, i + 1) };
      }
    }
    assert.fail(`${header} is not closed`);
  }
  const newtabCss = async () => stripCss(await readFile(new URL("../src/newtab.css", import.meta.url), "utf8"));
  const RING = "0 0 0 3px var(--focus-ring)";
  // The two layer tokens of --shadow-tile (light theme): the keyframes of every tile in the light theme list them, then the ring (decision 13, and Ruling 13 of
  // docs/visual-language-font-glow.md: tokens instead of the layers written out; the values of the tokens are pinned in designSystem.test.js).
  const LAYER_NEAR = "var(--shadow-tile-near)";
  const LAYER_FAR = "var(--shadow-tile-far)";

  it("the limits are constants in favoritesShared.js, imported and used by the service (decision 2)", async () => {
    const shared = await readFile(new URL("../src/favoritesShared.js", import.meta.url), "utf8");
    const service = await readFile(new URL("../src/widgetsService.js", import.meta.url), "utf8");
    assert.match(shared, /export const LINK_URL_MAX_LENGTH = 2000;/);
    assert.match(shared, /export const LINK_LABEL_MAX_LENGTH = 100;/);
    assert.match(service, /import \{[^}]*\bLINK_URL_MAX_LENGTH\b[^}]*\} from "\.\/favoritesShared\.js";/);
    assert.match(service, /import \{[^}]*\bLINK_LABEL_MAX_LENGTH\b[^}]*\} from "\.\/favoritesShared\.js";/);
    assert.match(service, /\.slice\(0, LINK_LABEL_MAX_LENGTH\)/, "the label fallback (the host) is cut to the name limit");
    assert.equal((service.match(/LINK_URL_MAX_LENGTH/g) ?? []).length >= 3, true, "used for the link, the normalized href and the icon link");
    for (const message of [
      "That link is too long (up to 2000 characters)",
      "That name is too long (up to 100 characters)",
      "That icon link is too long (up to 2000 characters)"
    ]) {
      assert.equal(service.includes(message), true, message);
    }
  });

  it("a failed write says its message in the chip, or hands it to the window that asked (onFailure)", async () => {
    const run = functionText(await source(), "runDesktopMutation");
    assert.match(run, /showDesktopStatus\(message\);/);
    assert.match(run, /onFailure/);
    assert.doesNotMatch(run, /dialogRoot|showDialogError/, "the old error slot of a dialog is gone");
  });

  it("the Add tile carries aria-controls = the menu id while the menu is open and drops it when it closes", async () => {
    const code = await source();
    assert.match(code, /menu\.id = "add-menu";/);
    assert.match(functionText(await tileSource(), "createChromeTile"), /setAttribute\("aria-controls", "add-menu"\)/);
    const sync = functionText(code, "syncAddTileExpanded");
    assert.match(sync, /setAttribute\("aria-controls", "add-menu"\)/);
    assert.match(sync, /removeAttribute\("aria-controls"\)/);
  });

  it("decision 4: ADDED_HIGHLIGHT_MS, the attribute, --added-delay, animationend filter, smooth scroll that falls back to auto", async () => {
    const code = await windowsSource();
    assert.match(code, /const ADDED_HIGHLIGHT_MS = 2000;/);
    assert.match(code, /dataset\.justAdded = "true"|setAttribute\("data-just-added", "true"\)/);
    assert.match(code, /style\.setProperty\("--added-delay", /);
    assert.match(code, /animationName\.startsWith\("tile-added"\)/, "the jiggle's animationend must not end the highlight; both sets of keyframes (tile-added, tile-added-lifted) end it");
    assert.match(code, /scrollIntoView\(\{ block: "center", behavior: prefersReducedMotion\(\) \? "auto" : "smooth" \}\)/);
    assert.match(code, /ADDED_HIGHLIGHT_MS/);
    assert.equal((code.match(/scrollIntoView\(/g) ?? []).length >= 1, true);
  });

  it("the new link is the LAST favorite of the set difference, not the first (two tabs adding at once)", async () => {
    const save = functionText(await windowsSource(), "saveLink");
    assert.doesNotMatch(save, /\.find\(\(entry\) => entry\.type === "favorite" && !previousIds\.has\(entry\.id\)\)/);
    assert.match(save, /findLast\([^;]*!previousIds\.has/);
  });

  it("CSS: two sets of tile-added keyframes (decision 13): the ring alone, and the two layer tokens of --shadow-tile then the ring; var(--shadow-tile) is never inside a list and no colour is written out", async () => {
    const css = await newtabCss();
    const ringOnly = norm(atBlock(css, "@keyframes tile-added {").text);
    assert.match(ringOnly, /0%, 60% \{ box-shadow: 0 0 0 3px var\(--focus-ring\); \}/, "full strength until 60 %");
    assert.match(ringOnly, /100% \{ box-shadow: 0 0 0 3px transparent; \}/, "faded to transparent");
    assert.ok(!ringOnly.includes(LAYER_NEAR) && !ringOnly.includes("--shadow-tile"), "the ring-alone set lists no resting layer");
    const lifted = norm(atBlock(css, "@keyframes tile-added-lifted").text);
    assert.match(lifted, /60%/);
    assert.match(lifted, /100% \{[^}]*transparent/);
    assert.equal(lifted.includes(RING), true, "the ring layer");
    assert.ok(lifted.indexOf(LAYER_NEAR) < lifted.indexOf(LAYER_FAR) && lifted.indexOf(LAYER_FAR) < lifted.indexOf("0 0 0 3px"), "the two resting layers come first, the ring layer last");
    for (const text of [ringOnly, lifted]) assert.ok(!/rgba?\(/.test(text), "no colour literal in a keyframe: the layers are tokens (Ruling 13)");
    for (const text of [ringOnly, lifted]) assert.ok(!/box-shadow:[^;}]*var\(--shadow-tile\)/.test(text), "no var(--shadow-tile) inside a keyframe box-shadow list (a none would drop the ring)");
    assert.ok(!/RESTING|favorite-accent/.test(lifted + ringOnly), "no accent layer of the old look");
  });

  it("CSS: every tile, filled ones too, takes the keyframes of its theme (--added-keyframes), and no rule picks them by the fill (docs/tile-groups.md decision 5)", async () => {
    const css = await newtabCss();
    const plain = cssRules(css).find((r) => r.selector === ".desktop-grid > [data-just-added]");
    assert.match(plain.body, /animation: var\(--added-keyframes\) 2000ms linear forwards;/);
    assert.doesNotMatch(css, /\[data-fill="color"\][^{]*\[data-just-added\]/, "no rule for a filled tile that was just added");
    const named = cssRules(css).filter((rule) => rule.selector.includes("data-just-added") && /(?:^|[;\s])animation-name:/.test(rule.body));
    assert.deepEqual(named.map((rule) => rule.selector), [], "the name is in the shorthand of the two rules");
    const { light, dark } = themeBlocks(await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8"));
    assert.match(light, /--added-keyframes: tile-added-lifted;/);
    assert.match(dark, /--added-keyframes: tile-added;/);
  });

  it("CSS: the ring (an extra box-shadow layer) exists only behind [data-just-added]", async () => {
    const css = await newtabCss();
    const rules = cssRules(css).filter((rule) => rule.body.includes("0 0 0 3px var(--focus-ring)"));
    const keyframeStep = /^(?:(?:\d+%|from|to)(?:, )?)+$/;
    const outside = rules.filter((rule) => !keyframeStep.test(rule.selector) && !rule.selector.includes("data-just-added"));
    assert.deepEqual(outside.map((rule) => rule.selector), [], "no other rule draws this ring");
    // with reduced motion the ring comes from --shadow-added (design-tokens.css), so the rules that take that list are behind the attribute too
    const taking = cssRules(css).filter((rule) => rule.body.includes("var(--shadow-added)")).map((rule) => rule.selector);
    assert.ok(taking.length >= 1, "at least one rule draws it for [data-just-added]");
    assert.deepEqual(taking.filter((selector) => !selector.includes("data-just-added")), [], "no other rule takes the list with the ring");
    const run = cssRules(css).find((rule) => rule.selector === ".desktop-grid > [data-just-added]");
    assert.ok(run, "the rule .desktop-grid > [data-just-added]");
    assert.match(run.body, /animation: var\(--added-keyframes\) 2000ms linear forwards;/);
    assert.match(run.body, /animation-delay: var\(--added-delay\);/);
  });

  it("CSS: edit mode runs BOTH animations with a per-animation delay list, placed after the jiggle rules and before the reduced-motion block (N-1)", async () => {
    const css = await newtabCss();
    const rules = cssRules(css);
    const EDIT = '.desktop[data-edit="true"] .desktop-grid > [data-just-added]';
    const jiggle = rules.find((rule) => rule.selector === '.desktop[data-edit="true"] .desktop-grid > [data-widget-id]:nth-child(2n)');
    const reduced = css.indexOf("@media (prefers-reduced-motion: reduce)", css.indexOf("@keyframes tile-jiggle"));
    const edit = rules.find((rule) => rule.selector === EDIT);
    const editOdd = rules.find((rule) => rule.selector === `${EDIT}:nth-child(2n)`);
    assert.ok(edit, EDIT);
    assert.ok(editOdd, `${EDIT}:nth-child(2n)`);
    assert.match(edit.body, /animation: tile-jiggle 0\.28s ease-in-out infinite, var\(--added-keyframes\) 2000ms linear forwards;/);
    assert.match(edit.body, /animation-delay: 0s, var\(--added-delay\);/);
    assert.match(editOdd.body, /animation-delay: -0\.14s, var\(--added-delay\);/);
    assert.equal(jiggle.index < edit.index && edit.index < editOdd.index && editOdd.index < reduced, true, "order: jiggle rules, edit just-added rules, reduced-motion block");
  });

  it("CSS: the reduced-motion edit-mode block keeps animation: none for [data-just-added] (the dashed outline stays, N-1)", async () => {
    const css = await newtabCss();
    const block = atBlock(css, "@media (prefers-reduced-motion: reduce)", css.indexOf("@keyframes tile-jiggle")).text;
    const rule = cssRules(block.slice(block.indexOf("{") + 1)).find((r) => r.selector.includes('.desktop[data-edit="true"] .desktop-grid > [data-just-added]') && /animation: none;/.test(r.body));
    assert.ok(rule, "a rule with animation: none whose selector list covers the edit-mode [data-just-added]");
  });

  it("CSS: reduced motion shows a static ring: the list of the theme (--shadow-added) on every link tile, filled ones too (decision 13, docs/tile-groups.md decision 5)", async () => {
    const css = await newtabCss();
    const hoverAt = css.indexOf(".favorite-tile:hover:not(:disabled)");
    assert.notEqual(hoverAt, -1);
    const reducedBlocks = [];
    for (let from = 0; ; ) {
      const at = css.indexOf("@media (prefers-reduced-motion: reduce)", from);
      if (at === -1) break;
      const block = atBlock(css, "@media (prefers-reduced-motion: reduce)", at);
      reducedBlocks.push(block);
      from = block.end;
    }
    const hit = reducedBlocks
      .map((block) => ({ block, rules: cssRules(block.text.slice(block.text.indexOf("{") + 1)) }))
      .find((entry) => entry.rules.some((r) => r.selector === ".desktop-grid > .favorite-tile[data-just-added]"));
    assert.ok(hit, ".desktop-grid > .favorite-tile[data-just-added] inside a reduced-motion block");
    const all = hit.rules.filter((r) => r.selector === ".desktop-grid > .favorite-tile[data-just-added]");
    assert.equal(all.length, 1);
    assert.match(all[0].body, /animation: none;/);
    assert.match(all[0].body, /box-shadow: var\(--shadow-added\);/, "the list of the theme, and of the fill of the tile");
    assert.deepEqual(hit.rules.filter((r) => /data-fill/.test(r.selector)).map((r) => r.selector), [], "no second rule for a filled tile");
    const { light, dark } = themeBlocks(await readFile(new URL("../src/design-tokens.css", import.meta.url), "utf8"));
    assert.ok(light.includes(`--shadow-added: var(--shadow-tile-near), var(--shadow-tile-far), ${RING};`), "light: the two layers, and the ring last");
    assert.ok(dark.includes(`--shadow-added: ${RING};`), "dark: the ring alone");
    assert.ok(hit.rules.every((r) => !/var\(--shadow-tile\)/.test(r.body)), "no var(--shadow-tile) in a list");
    assert.equal(hit.block.start > hoverAt, true, "placed after the hover / focus-visible rule");
  });

  it("CSS: forced colors replace the box-shadow ring with a solid 3px Highlight outline (not weaker than the dashed edit outline)", async () => {
    const css = await newtabCss();
    const forced = atBlock(css, "@media (forced-colors: active)").text;
    const rules = cssRules(forced.slice(forced.indexOf("{") + 1)).filter((r) => r.selector.includes("data-just-added"));
    assert.equal(rules.length > 0, true, "a forced-colors rule for [data-just-added]");
    assert.equal(rules.some((r) => /outline: 3px solid Highlight;/.test(r.body) && /outline-offset: 0;/.test(r.body)), true);
  });

  it("CSS: the forced-colors outline comes after the reduced-motion edit-mode block so it wins in edit mode (L0-06)", async () => {
    const css = await newtabCss();
    const forcedAt = css.indexOf("@media (forced-colors: active)");
    const reducedAt = css.indexOf("@media (prefers-reduced-motion: reduce)", css.indexOf("@keyframes tile-jiggle"));
    const outlineAt = css.indexOf("outline: 3px solid Highlight");
    assert.notEqual(outlineAt, -1);
    assert.equal(outlineAt > reducedAt && forcedAt !== -1, true);
  });
});

// Run 44 (docs/city-modal-focus-copy.md): source pins written red-first (TDD); the behaviour itself is measured by E2E dg-84.
describe("city modal focus and copy source (run 44, docs/city-modal-focus-copy.md)", () => {
  const norm = (text) => text.replace(/\s+/g, " ").trim();
  const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
  const cssRules = (css) => [...stripCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1].split(",").map(norm), body: norm(m[2]) }));
  const ruleFor = (css, selector) => cssRules(css).find((r) => r.selectors.includes(selector));
  const strippedSource = async () => stripComments(await source());
  const surfaces = () => readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");

  // Expands a 1-4 value px shorthand (or the -inline pair) to [top, right, bottom, left]; null when absent.
  // The announce function evaluated against stubbed rAF / timers / live region (behavioural pins, not text pins).
  async function createAnnounceHarness() {
    const code = stripComments(await moduleSource("statusLine.js"));
    const body = topLevelFunction(code, "announce");
    const helpers = [...code.matchAll(/^(?:let|const|var) [^\n]*announce[^\n]*$/gim)].map((m) => m[0]).join("\n");
    const history = [];
    const region = {
      value: "previous",
      get textContent() {
        return this.value;
      },
      set textContent(next) {
        this.value = next;
        history.push(next);
      }
    };
    const frames = new Map();
    const timers = new Map();
    let ids = 0;
    const sandbox = {
      desktopLive: region,
      requestAnimationFrame: (cb) => (frames.set(++ids, cb), ids),
      cancelAnimationFrame: (id) => frames.delete(id),
      setTimeout: (cb, ms) => (timers.set(++ids, { cb, ms }), ids),
      clearTimeout: (id) => timers.delete(id)
    };
    vm.createContext(sandbox);
    const announce = vm.runInContext(`${helpers}\n${body}\n;announce`, sandbox);
    return {
      announce,
      region,
      history,
      timers,
      runFrames() {
        const pending = [...frames.entries()];
        frames.clear();
        pending.forEach(([, cb]) => cb(0));
      },
      runTimers() {
        const pending = [...timers.entries()];
        timers.clear();
        pending.forEach(([, { cb }]) => cb());
      }
    };
  }

  // ---- Decision 4 / AS-CMF-10: announce re-reads a repeated string ----
  it("AS-CMF-10: announce clears the region at once and sets the text on the next frame (an equal string mutates twice)", async () => {
    const h = await createAnnounceHarness();
    h.region.value = "Link deleted";
    h.announce("Link deleted");
    assert.equal(h.region.textContent, "", "cleared synchronously");
    assert.deepEqual(h.history, [""], "the only write before the frame is the clear");
    h.runFrames();
    assert.equal(h.region.textContent, "Link deleted", "the text arrives on the frame");
  });

  it("AS-CMF-10: if requestAnimationFrame never fires (hidden tab) a ~50 ms timer sets the text", async () => {
    const h = await createAnnounceHarness();
    h.announce("Weather updated");
    assert.equal(h.region.textContent, "");
    assert.ok(h.timers.size >= 1, "a fallback timer is scheduled");
    for (const { ms } of h.timers.values()) assert.ok(ms >= 30 && ms <= 100, `fallback delay is about 50 ms, got ${ms}`);
    h.runTimers();
    assert.equal(h.region.textContent, "Weather updated");
  });

  it("AS-CMF-10: a second announce before the frame replaces the first; the first text is never set", async () => {
    const h = await createAnnounceHarness();
    h.announce("first");
    h.announce("second");
    h.runFrames();
    h.runTimers();
    assert.equal(h.region.textContent, "second");
    assert.ok(!h.history.includes("first"), "the replaced text never reaches the region");
  });

  it('AS-CMF-10: announce("") clears at once and cancels a pending text', async () => {
    const h = await createAnnounceHarness();
    h.announce("pending");
    h.announce("");
    assert.equal(h.region.textContent, "");
    h.runFrames();
    h.runTimers();
    assert.equal(h.region.textContent, "");
    assert.ok(!h.history.includes("pending"));
  });

  it("AS-CMF-10: desktopLive is written only inside announce; the call site keeps announce(\"Weather updated\")", async () => {
    const code = await strippedSource();
    const weather = stripComments(await screenSource());
    // the region and announce live in statusLine.js (docs/page-services.md); the module writes it as desktopLive and, in announce, as its alias announceLine
    const status = stripComments(await moduleSource("statusLine.js"));
    const body = topLevelFunction(status, "announce");
    assert.ok(body.endsWith("announcePending = pending;\n}"), "the slice is the body of announce and stops at its end");
    assert.match(body, /announceLine\.textContent = text;/);
    const write = /(?:desktopLive|announceLine)\??\.textContent\s*=(?!=)/;
    assert.doesNotMatch(status.replace(body, ""), write, "no other assignment to the live region in the module");
    assert.doesNotMatch(code, write, "no assignment to the live region in newtab.js");
    assert.doesNotMatch(weather, write, "no assignment to the live region in weatherScreen.js");
    assert.doesNotMatch(stripComments(await firstRunSource()), write, "no assignment to the live region in firstRunScreen.js");
    assert.doesNotMatch(stripComments(await settingsSource()), write, "no assignment to the live region in settingsScreen.js");
    assert.doesNotMatch(stripComments(await windowsSource()), write, "no assignment to the live region in windowsScreen.js");
    assert.doesNotMatch(stripComments(await gridActionsSource()), write, "no assignment to the live region in gridActionsScreen.js");
    assert.match(weather, /announce\("Weather updated"\)/);
  });

  // ---- Decision 1 / 3: announcement phrase, the service option in change mode only ----
  it("AS-CMF-01/22: the success of a city change announces `City set to <Name, Country>` via announce", async () => {
    const code = stripComments(await screenSource());
    assert.match(code, /const text = `City set to \$\{cityLabel\(now\)\}`;/, "the label is cityLabel of the stored location");
    assert.match(code, /announce\(text, \{ inWindow: true \}\);/);
  });

  it("AS-CMF-05/08/09: persist: after-forecast is passed once, in change mode, and never in the wizard", async () => {
    const code = await strippedSource();
    const weather = stripComments(await screenSource());
    const wizard = stripComments(await firstRunSource());
    assert.equal(weather.split('persist: "after-forecast"').length - 1, 1);
    assert.equal(code.split('persist: "after-forecast"').length - 1, 0);
    assert.equal(wizard.split('persist: "after-forecast"').length - 1, 0);
    assert.match(topLevelFunction(weather, "saveCity"), /persist: "after-forecast"/);
    // docs/new-device-onboarding.md decision 6: the city is saved after a check for an arriving grid, and not by an attempt that the arrival has cancelled
    assert.match(topLevelFunction(wizard, "continueWizard"), /await storeCity\(picker\.city, \{ beforeSave: checkArrival \}\);/);
    const change = topLevelFunction(weather, "storeCity");
    assert.match(change, /if \(cityAttempt !== attempt\) return null;/, "a cancelled attempt changes nothing");
    assert.ok(change.indexOf("if (cityAttempt !== attempt) return null;") < change.indexOf("takeStoredCity(") && change.indexOf("} catch (error) {") < change.indexOf("if (cityAttempt !== attempt)"), "neither its answer nor its error");
  });

  it("AS-CMF-08: storeCity owns a stale flag: it hands isStale to the service and a new attempt raises it", async () => {
    const code = stripComments(await screenSource());
    const change = topLevelFunction(code, "storeCity");
    assert.match(change, /const attempt = \{ stale: false \};\s*cityAttempt = attempt;\s*const isStale = \(\) => attempt\.stale;/);
    assert.match(change, /\{ isStale, \.\.\.options \}/);
    assert.match(change, /await withTimeout\(save\(\)\)/);
    assert.match(change, /^async function storeCity\([^\n]*\n\s*dropCityChange\(\);/, "a new attempt replaces the one that runs");
    assert.match(topLevelFunction(code, "cancelCityAttempt"), /cityAttempt\.stale = true;/);
  });

  it("AS-CMF-08: an attempt that has ended, also by a timeout, is stale: a late answer saves nothing", async () => {
    const change = topLevelFunction(stripComments(await screenSource()), "storeCity");
    const caught = change.indexOf("} catch (error) {");
    const cancel = change.indexOf("cancelCityAttempt();", caught);
    assert.ok(caught > -1 && cancel > caught, "the attempt is cancelled after its result or its failure");
  });

  it("AS-CMF-11: the line about the city in Edit weather is muted (the placeholder token), not the text colour", async () => {
    const rule = ruleFor(await surfaces(), ".city-line");
    assert.ok(rule, "a rule for the city line");
    assert.match(rule.body, /color: var\(--muted\)/);
  });

  // ---- Decision 5 / AS-CMF-11, AS-CMF-22: the City field with no city ----
  it("AS-CMF-22: `No city set` is not a string literal anywhere in src/ (code, markup)", async () => {
    for (const { name, text } of await allSrc()) {
      const code = name.endsWith(".js") ? stripComments(text) : name.endsWith(".css") ? stripCss(text) : text;
      assert.doesNotMatch(code, /["'`][^"'`\n]*No city set[^"'`\n]*["'`]/, `${name} must not contain a "No city set" literal`);
      if (name.endsWith(".html")) assert.doesNotMatch(code, /No city set/, `${name} must not show the text`);
    }
  });

  it("AS-CMF-11: with no city the line of Edit weather says so and where to choose one", async () => {
    const code = await weatherWindowSource();
    assert.match(code, /export const cityLine = \(city\) => \(city \? `Weather for \$\{city\}\. Change the city in Settings\.` : "No city yet\. Choose one in Settings\."\);/);
    assert.match(code, /line\.dataset\.weatherDialogCity = "";/, "on the window's line");
  });

  // ---- Decision 6 / AS-CMF-13..15: the description becomes the status while locating ----
  it("AS-CMF-13/14: while locating the row shows the busy label and it is announced", async () => {
    const picker = stripComments(await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8"));
    assert.match(picker, /fillRow\(locate, working === locate \? \{ name: "Finding your location\\u2026", end: "ring" \} : \{ name: "Use my location", end: "mapPin" \}\);/);
    assert.match(picker, /told\.textContent = "Finding your location\\u2026";/);
  });

  // ---- checkpoint minors L1-01 / L2-01 (run 44): busy-phase focus
  it("L1-01: a press on a non-interactive spot of a busy window or wizard cannot move the focus to body", async () => {
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.match(shell, /const held = \(\) => isBusy\(\) \|\| top\(\)\?\.working > 0;/, "a work of the step counts (Saving, Adding)");
    assert.match(shell, /root\.addEventListener\("mousedown", \(event\) => \(early\(event\) \|\| heldAt\(event\.target\)\) && event\.preventDefault\(\), captured\);/);
    assert.match(await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8"), /node\.addEventListener\("mousedown", \(event\) => event\.target\.closest\("\[aria-disabled=true\]"\) && event\.preventDefault\(\)\);/);
    // disabled controls swallow the press: pointer-events none lets it land on the container
    assert.match(await surfaces(), /\.desktop-dialog\[aria-busy="true"\] :disabled[^{]*\{[^}]*pointer-events: none/);
  });

  // ---- Decision 7 / AS-CMF-17: focus ring of the location link ----
  // ---- Decision 8 / AS-CMF-18: a locked starter list is a keyboard scroll stop ----
  it("AS-CMF-18: the starter group gets a tab stop only when the list is locked", async () => {
    const code = stripComments(await firstRunSource());
    const page = await strippedSource();
    assert.equal(page.split("tiles.tabIndex").length, 1, "none left in the page script");
    assert.match(topLevelFunction(code, "lockStarters"), /tiles\.tabIndex = 0;/);
    assert.equal(code.split("tiles.tabIndex").length, 2, "one place");
    assert.equal(code.split("lockStarters(").length, 3, "the definition and the committed write");
    const at = code.indexOf("const startersStep = {");
    const build = code.slice(at, code.indexOf("\n};\n", at));
    assert.doesNotMatch(build, /tabindex|tabIndex/, "the unlocked list has no static tab stop");
    assert.match(build, /tiles\.setAttribute\("aria-label", "Starter links"\);/);
    assert.match(topLevelFunction(page, "tabTrapFocusables"), /\[data-starters-locked="true"\]/, "the trap takes the locked group");
  });

  it("AS-CMF-18: the locked list has a visible, unclipped focus ring (an outline outside the list box) in a focus token", async () => {
    const rule = cssRules(await surfaces()).find((r) => r.selectors.includes(".starter-tiles:focus-visible"));
    assert.ok(rule, "a :focus-visible rule for the locked list");
    assert.match(rule.body, /outline: 2px solid var\(--focus-[a-z-]*ring\)/);
    assert.match(rule.body, /outline-offset: 3px;/, "outside the list box");
    assert.doesNotMatch(rule.body, /inset/);
  });

  // ---- Decision 9 / AS-CMF-19: the second press does not move focus ----
  it("AS-CMF-19: a capture mousedown listener checks the guard window before preventing default", async () => {
    const code = stripComments(await windowsSource());
    const call = code.search(/document\.addEventListener\(\s*"mousedown"/);
    assert.notEqual(call, -1, "a document mousedown listener");
    let depth = 0;
    let end = call;
    for (let i = code.indexOf("(", call); i < code.length; i += 1) {
      if (code[i] === "(") depth += 1;
      if (code[i] === ")" && --depth === 0) {
        end = i;
        break;
      }
    }
    const listener = code.slice(call, end + 1);
    assert.match(listener, /(?:,\s*true\s*\)$|capture:\s*true)/, "capture phase");
    const windowCheck = listener.search(/performance\.now\(\)\s*<\s*postCloseGuardUntil|postCloseGuardUntil\s*>\s*performance\.now\(\)/);
    const prevent = listener.search(/\b\w+\.preventDefault\(\)/);
    assert.ok(windowCheck !== -1 && prevent !== -1, "both the window check and preventDefault exist");
    assert.ok(windowCheck < prevent, "the time check comes before preventDefault");
    assert.doesNotMatch(listener, /\.detail/, "mousedown is guarded by time alone (the first press has detail 1 too)");
  });
});

// Run 45 (docs/city-suggestion-list.md): source pins written red-first (TDD); the behaviour itself is measured by E2E dg-85.
describe("city suggestion list source pins (run 45, docs/city-suggestion-list.md)", () => {
  const strippedSource = async () => stripComments(await source());
  const surfaces = () => readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
  const picker = async () => stripComments(await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8"));

  it("AS-CSL-01: the city input is an ARIA 1.2 combobox with a listbox popup controlled by city-picker-list", async () => {
    const code = await picker();
    for (const pair of ['role: "combobox"', '"aria-autocomplete": "list"', '"aria-haspopup": "listbox"', '"aria-controls": "city-picker-list"']) assert.ok(code.includes(pair), pair);
    assert.match(code, /createWindowField\(\{ label: "City", labelHidden: true, input,/, "the existing name stays");
  });

  it("AS-CSL-01: the suggestion list is a listbox named City suggestions with the id aria-controls points at", async () => {
    const code = await picker();
    assert.match(code, /list\.id = "city-picker-list";\s*list\.setAttribute\("role", "listbox"\);\s*list\.setAttribute\("aria-label", "City suggestions"\);/);
  });

  it("AS-CSL-02: every suggestion button is a role=option with tabindex -1 and picks its city on click", async () => {
    const code = await picker();
    assert.match(code, /const option = createNode\("button", "row"\);\s*option\.type = "button";\s*option\.setAttribute\("role", "option"\);\s*option\.setAttribute\("tabindex", "-1"\);/);
    assert.match(code, /option\.addEventListener\("click", \(event\) => take\(one, option, event\)\);/);
  });

  it("AS-CSL-02: aria-expanded says whether there are suggestions, written with every change of the list", async () => {
    const code = await picker();
    assert.match(code, /function drawState\(\) \{[\s\S]*?input\.setAttribute\("aria-expanded", String\(suggestions\.length > 0\)\);/);
    assert.match(code, /list\.hidden = suggestions\.length === 0;/);
  });

  it("AS-CSL-04: tabTrapFocusables excludes role=option buttons from its candidates by selector", async () => {
    const code = await strippedSource();
    const trap = topLevelFunction(code, "tabTrapFocusables");
    // Run 57 (docs/wizard-trap-add-dblclick.md decision 1): the locked starter list joins the selector; the option exclusion stays.
    assert.match(trap, /querySelectorAll\(['"]input, a\[href\], button:not\(\[role="option"\]\), \[data-starters-locked="true"\]['"]\)/, "options are not trap candidates");
  });

  it("AS-WTA-01/04: the locked starter list is the one part added to the trap candidates; the disabled, hidden and inert filter stays", async () => {
    const code = await strippedSource();
    const trap = topLevelFunction(code, "tabTrapFocusables");
    const selector = trap.match(/querySelectorAll\('([^']*)'\)/);
    assert.ok(selector, "the candidate selector is a single-quoted literal");
    assert.equal(selector[1], 'input, a[href], button:not([role="option"]), [data-starters-locked="true"]', "exactly the old selector plus the links of the settings window and the locked list, no tabindex selector");
    assert.match(trap, /if \(el\.disabled \|\| el\.hidden\) return false;/);
    assert.match(trap, /if \(node\.inert \|\| node\.hidden\) return false;/);
  });

  it("AS-SFA-04: a radio group is one stop of the trap, its marked radio; a group with none marked stays whole", async () => {
    const code = await strippedSource();
    const trap = topLevelFunction(code, "tabTrapFocusables");
    assert.match(trap, /return controls\.filter\(\(el\) => el\.type !== "radio" \|\| el\.checked \|\| !controls\.some\(\(other\) => other\.name === el\.name && other\.checked\)\);/);
  });

});

describe("drag scrolling source pins (run 47, docs/drag-scroll-target.md)", () => {
  const LAYOUT_READ = /scrollHeight|clientHeight|offsetHeight|getBoundingClientRect|scrollY|pageYOffset|innerHeight/;

  // The one window `scroll` listener: its inline handler, or the named top-level function it points at.
  function scrollHandler(code) {
    const matches = [...code.matchAll(/window\.addEventListener\("scroll",/g)];
    assert.equal(matches.length, 1, "exactly one window scroll listener");
    const rest = code.slice(matches[0].index + matches[0][0].length);
    const end = rest.indexOf("{ passive: true })");
    assert.notEqual(end, -1, "the scroll listener is passive");
    const argument = rest.slice(0, end);
    const named = argument.match(/^\s*([A-Za-z_$][\w$]*)\s*,\s*$/);
    return { index: matches[0].index, text: named ? topLevelFunction(code, named[1]) : argument };
  }

  it("registers one passive window scroll listener at boot next to the other drag listeners, never per drag", async () => {
    const code = stripComments(await source());
    const { index } = scrollHandler(code);
    assert.match(code, /window\.addEventListener\("scroll",[\s\S]*?\{ passive: true \}\);/);
    assert.doesNotMatch(code, /removeEventListener\("scroll"/);
    const pointermove = code.indexOf('window.addEventListener("pointermove", onDragPointerMove)');
    assert.notEqual(pointermove, -1);
    assert.ok(Math.abs(index - pointermove) < 1500, "registered in the same wiring block as pointermove/pointerup/pointercancel/blur");
    for (const name of ["beginPointerDrag", "onDragPointerMove", "cancelDrag", "returnDraggedTile"]) {
      assert.doesNotMatch(topLevelFunction(code, name), /addEventListener\("scroll"/, `${name} does not attach a scroll listener`);
    }
  });

  it("the scroll handler updates the target only for a started drag and otherwise only the lazy release", async () => {
    const { text } = scrollHandler(stripComments(await source()));
    assert.match(text, /dragSession\?\.started/);
    assert.match(text, /updateDragTarget\(dragSession\)/);
    assert.match(text, /holdReleasable\(/);
    assert.doesNotMatch(text, /createNode|drop-highlight|data-dragging|dataset\.dragging|renderFavorites|renderDesktop/, "never creates, moves or redraws anything itself");
    assert.ok(text.indexOf("updateDragTarget(") < text.indexOf("holdReleasable("), "drag target first, release only in the no-drag branch");
  });

  it("the scroll handler reads no layout when there is no hold and no started drag", async () => {
    const { text } = scrollHandler(stripComments(await source()));
    const firstRead = text.search(LAYOUT_READ);
    assert.notEqual(firstRead, -1, "the release condition reads the layout");
    const before = text.slice(0, firstRead);
    assert.match(before, /hold/i, "a hold guard precedes the first layout read");
    assert.match(before, /return/, "the guard leaves early");
  });

  it("onDragPointerUp recomputes the target before it reads the drag state", async () => {
    const up = topLevelFunction(stripComments(await source()), "onDragPointerUp");
    const started = up.indexOf("if (!s.started) return");
    const update = up.indexOf("updateDragTarget(s)");
    const read = up.indexOf("desktopUi.drag");
    assert.ok(started !== -1 && update !== -1 && read !== -1);
    assert.ok(started < update && update < read, "tap exit, then updateDragTarget(s), then desktopUi.drag");
  });

  it("renderDesktop: scrollY first (before applyGridMetrics), hold cleared after replaceChildren, measured, set, scrollTo last", async () => {
    const render = topLevelFunction(stripComments(await source()), "renderDesktop");
    const earlyExitEnd = render.indexOf("const focusTarget");
    assert.notEqual(earlyExitEnd, -1);
    const exits = render.slice(0, earlyExitEnd);
    assert.doesNotMatch(exits, /drag-hold|pageHoldHeight|scrollTo|scrollY/, "the early exits (widgetsNewer, no widgetsState) do not touch the hold");
    const at = (re, from = 0) => {
      const i = render.slice(from).search(re);
      assert.notEqual(i, -1, `renderDesktop contains ${re}`);
      return from + i;
    };
    const readScroll = at(/(?:const|let) \w+ = (?:window\.)?(?:scrollY|pageYOffset)/);
    const metrics = at(/applyGridMetrics\(\)/);
    const replace = at(/favoritesRoot\.replaceChildren\(grid\)/);
    const clear = at(/(?:setProperty\("--drag-hold", "0px"\)|removeProperty\("--drag-hold"\))/, replace);
    const measure = at(/scrollHeight/, clear);
    const compute = at(/pageHoldHeight\(/, measure);
    const set = at(/setProperty\("--drag-hold"/, compute);
    const focus = at(/restoreFocus\(focusTarget\)/, replace);
    const settle = at(/settleTileAt\(tile, pendingDrop\.id/, replace);
    const reattach = at(/reattachDrag\(\)/, replace);
    const scrollTo = at(/scrollTo\(0, /, set);
    assert.ok(readScroll < metrics, "scrollY is read before applyGridMetrics");
    assert.doesNotMatch(render.slice(earlyExitEnd, readScroll), /applyGridMetrics|replaceChildren|scrollHeight|getBoundingClientRect|offsetHeight/, "no layout-forcing statement before the scrollY read");
    assert.ok(metrics < replace && replace < clear && clear < measure && measure < compute && compute < set, "render, clear, measure, compute, set");
    assert.ok(set < scrollTo && focus < scrollTo && settle < scrollTo && reattach < scrollTo, "scrollTo comes after restoreFocus, settleTileAt and reattachDrag");
    assert.equal(render.lastIndexOf("scrollTo("), scrollTo, "no scrollTo after the restoring one");
    assert.equal(render.indexOf("scrollTo("), scrollTo, "exactly one scrollTo in renderDesktop");
    assert.equal(render.slice(scrollTo).includes("pageHoldHeight("), false);
  });

  it("the hold is not released by a drag start or by opening a dialog", async () => {
    const code = stripComments(await source());
    const windows = stripComments(await windowsSource());
    for (const [name, text] of [["beginPointerDrag", code], ["openDesktopDialog", windows]]) {
      assert.doesNotMatch(topLevelFunction(text, name), /--drag-hold|pageHoldHeight|holdReleasable/, `${name} does not release or touch the hold`);
    }
  });

  it("the hold is a bottom-padding term of .desktop next to --status-reserve", async () => {
    const css = stripComments(await readFile(new URL("../src/newtab.css", import.meta.url), "utf8"));
    const rule = css.match(/\n\.desktop \{([^}]*)\}/);
    assert.ok(rule, ".desktop rule exists");
    assert.match(rule[1], /padding-bottom: calc\([^;]*var\(--status-reserve, 0px\)[^;]*var\(--drag-hold, 0px\)[^;]*\);/);
    assert.doesNotMatch(css, /min-height: calc\([^;]*--drag-hold/, "not a min-height (would absorb a later chip)");
  });

  it("AUTOSCROLL_STEP_PX is unchanged and the autoscroll frame keeps its own target update", async () => {
    const code = stripComments(await source());
    assert.match(code, /const AUTOSCROLL_STEP_PX = 12;/);
    assert.match(topLevelFunction(code, "autoscrollFrame"), /window\.scrollBy\(0, direction \* AUTOSCROLL_STEP_PX\)[\s\S]*updateDragTarget\(/);
  });

  it("a chip cleared while a drop settles hands its reserve to the hold in the same task (checkpoint L2-01)", async () => {
    const code = stripComments(await source());
    const status = topLevelFunction(stripComments(await moduleSource("statusLine.js")), "showDesktopStatus");
    assert.match(status, /text === "" && !desktopStatus\.hidden\) keepHoldAcrossChipRelease\(\)/);
    const keep = topLevelFunction(code, "keepHoldAcrossChipRelease");
    assert.match(keep, /if \(!dragSettling\) return;/);
    assert.match(keep, /dragHoldPx \+= reserve;[\s\S]*"--drag-hold"[\s\S]*"--status-reserve", "0px"/);
  });
});

// Run 49 (docs/typography-copy.md decisions 1, 3, 4, 6): source pins of the typography and copy changes. The existing pins on the
// 1×1 and 1×2 hint (one unbroken if / else if / else chain) stay as they are; the trigger is a separate statement after the chain.
describe("typography and copy source pins (run 49)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");

  it("body takes the dialog body size, var(--font-size-md), and html sets no size, so rem stays the browser's root size (decision 1)", async () => {
    const css = (await read("newtab.css")).replace(/\/\*[\s\S]*?\*\//g, ""); // a comment between the blocks must not hide or fake a rule
    // `}` before `body {`: the `html,\nbody { min-height }` block above it is not the rule
    assert.match(css, /\}\s*body \{[^}]*font-size:\s*var\(--font-size-md\);/);
    assert.doesNotMatch(css, /html[^{}]*\{[^}]*(?<![-\w])font-size/, "html keeps the browser's root size: rem stays 16 px at the default");
  });

  it("a segmented option keeps a bold-face reserve above 451 px and 4 px of vertical room; the nowrap block has no reserve (run 53, decision 12)", async () => {
    const controls = (await readFile(new URL("../src/controls.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    const surfaces = (await readFile(new URL("../src/surfaces.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    const segmented = topLevelFunction(await windowsSource(), "createOptionLabel");
    // the label is a grid whose one cell holds the visible text and the hidden bold copy; the text itself is one textContent node (createNode's third argument)
    assert.match(segmented, /label\.dataset\.text = text;/);
    assert.match(segmented, /createNode\("i", "segmented__content"\)/);
    assert.match(segmented, /createNode\("b", chip \? "segmented__label segmented__label--eye" : eye \? "segmented__label segmented__label--one-eye" : "segmented__label"\)/);
    assert.match(segmented, /content\.appendChild\(mark\);\s*\}\s*content\.appendChild\(createNode\("span", null, text\)\);/);
    assert.doesNotMatch(segmented, /innerHTML/);
    assert.match(controls, /\.segmented__label \{\s*position: relative;\s*z-index: 1;[^\n]*\n\s*display: grid;\s*font-weight: inherit;/);
    assert.match(controls, /\.segmented__content \{\s*grid-area: 1 \/ 1;\s*font-style: normal;[^}]*display: flex;[^}]*justify-self: center;\s*align-self: center;/);
    assert.match(controls, /\.segmented__label--one-eye \{\s*--glyph-room: calc\(16px \+ var\(--control-gap-icon\)\);\s*\}/, "the room of the one eye in the reserve");
    // the reserve: only outside the nowrap block, in the exact complement of its query, bold in every state, hidden, no alternative text
    const reserve = controls.slice(controls.indexOf("@media not all and (max-width: 451px)"));
    assert.match(reserve, /^@media not all and \(max-width: 451px\) \{\s*\.segmented__label::after \{\s*grid-area: 1 \/ 1;\s*content: attr\(data-text\);\s*content: attr\(data-text\) \/ "";\s*padding-inline-start: var\(--glyph-room, 0\);\s*visibility: hidden;\s*font-weight: var\(--font-weight-control\);\s*\}\s*\}/);
    assert.equal(controls.split("segmented__label::after").length - 1, 1, "one reserve rule, inside the media query");
    // its twin for the switch of the action panel, at every width (docs/grid-lines.md decision 4): the same declarations
    const twin = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    const declarations = (text) => text.match(/segmented__label::after \{([^}]*)\}/)[1].replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();
    assert.equal(declarations(twin.slice(twin.indexOf(".grid-actions .chip .segmented__label::after"))), declarations(reserve), "the panel's copy of the reserve is the one of controls.css");
    assert.doesNotMatch(surfaces, /segmented__label/, "the nowrap block (surfaces.css) has no rule of the reserve: it has no reserve");
    // 4 px above and below a label that wraps
    assert.match(controls, /\.segmented__option \{[^}]*padding: 4px clamp\(4px, calc\(16px - 0\.5rem\), 8px\);/s);
    assert.match(surfaces, /@media \(max-width: 451px\) \{\s*\.desktop-dialog \.segmented__option \{\s*padding: 0 5px;\s*white-space: nowrap;\s*\}/);
  });

  it("the 1×1 hint sets data-tooltip-trigger and data-tooltip-label \"Set a city\" in a separate statement after the chain, only for 1×1 (decision 6)", async () => {
    const hint = stripComments(topLevelFunction(await screenSource(), "createCityHintTile"));
    const chain = 'else button.appendChild(createIconNode("mapPin"));';
    const at = hint.indexOf(chain);
    assert.notEqual(at, -1, "the if / else if / else chain is still one unbroken statement");
    const before = hint.slice(0, at + chain.length);
    const after = hint.slice(at + chain.length);
    assert.doesNotMatch(before, /tooltip/i, "neither the 2×1, 2×2 nor the 1×2 branch gets a trigger, and nothing in the chain does");
    const trigger = /(?:dataset\.tooltipTrigger = ""|setAttribute\("data-tooltip-trigger", ""\))/;
    const label = /(?:dataset\.tooltipLabel = "Set a city"|setAttribute\("data-tooltip-label", "Set a city"\))/;
    // the guard may be written either way round; the block is the one statement after the chain
    const guarded = after.match(/if \(\s*(?:cell\.w === 1 && cell\.h === 1|cell\.h === 1 && cell\.w === 1)\s*\)\s*\{([^}]*)\}/);
    assert.ok(guarded, "a separate if (cell.w === 1 && cell.h === 1) block follows the chain");
    assert.match(guarded[1], trigger);
    assert.match(guarded[1], label);
    assert.match(after, /return button;\s*\}\s*$/, "the function still ends with the return");
  });

  it("the hint keeps its accessible name and gets no aria-describedby and no native title (decision 6)", async () => {
    const hint = stripComments(topLevelFunction(await screenSource(), "createCityHintTile"));
    assert.match(hint, /button\.setAttribute\("aria-label", "Set a city"\);/);
    assert.doesNotMatch(hint, /aria-describedby|setAttribute\("title"|\.title\s*=/);
    assert.doesNotMatch(hint, /data-tooltip-text|tooltipText/, "no text node is added: dg-21 asserts the 1×1 tile has no text");
  });

  it("showTooltipFor reads trigger.dataset.tooltipLabel first and the [data-tooltip-text] child second (decision 6)", async () => {
    const show = topLevelFunction(await tooltipSource(), "showTooltipFor");
    assert.match(show, /const text = trigger\.dataset\.tooltipLabel \?\? trigger\.querySelector\("\[data-tooltip-text\]"\)\?\.textContent;/);
    assert.match(show, /if \(!mayShow\(\)\) return;/, "edit mode and drag still show no tooltip");
    assert.match(await source(), /mayShow: \(\) => !\(desktopUi\.editMode \|\| dragSession\)/);
  });

  it("the texts of newtab.js follow decisions 4 and 5: the em dash, tiles, links and the grid", async () => {
    const code = await source();
    assert.match(code, /const ENSURE_FAILED_MESSAGE =\s*"Couldn't add the weather and settings tiles \u2014 Chrome Sync may be full or unavailable\. Free up sync space, then reload this tab to try again\.";/);
    assert.match(code, /favoritesError = "Chrome APIs for the grid are unavailable\.";/);
    const windows = await windowsSource();
    assert.equal(`${code}\n${windows}`.split('throw new Error("Link not found")').length - 1, 2, "the two stale-link guards of the drop and the edit say Link not found");
    assert.doesNotMatch(code, /Favorite not found|favorites are unavailable|Chrome APIs for favorites/);
    assert.doesNotMatch(windows, /Favorite not found|favorites are unavailable|Chrome APIs for favorites/);
  });

  it("only the hint tile, the system tiles and showTooltipFor know the tooltip label: the weather tiles are unchanged (decision 6)", async () => {
    let code = stripComments(await source()); // a comment that names the label elsewhere is no use of it
    let weather = stripComments(await screenSource());
    weather = weather.replace(topLevelFunction(weather, "createCityHintTile"), "");
    let tiles = stripComments(await tileSource());
    tiles = tiles.replace(topLevelFunction(tiles, "createChromeTile"), "");
    let tooltip = await tooltipSource();
    tooltip = tooltip.replace(topLevelFunction(tooltip, "showTooltipFor"), "");
    for (const text of [code, weather, tiles, tooltip, stripComments(await moduleSource("statusLine.js")), stripComments(await firstRunSource()), stripComments(await settingsSource()), stripComments(await windowsSource()), stripComments(await gridActionsSource())]) assert.doesNotMatch(text, /tooltipLabel|data-tooltip-label/);
  });
});

describe("a held Enter (docs/confirmations.md decision 9)", () => {
  it("one listener on the grid and on the two buttons of the panel, none on a tile of its own: whatever gets the focus from a closing window is not pressed", async () => {
    const code = stripComments(await source());
    assert.match(code, /for \(const node of \[favoritesRoot, gridActionsScreen\.tidyButton, gridActionsScreen\.sizeForAllButton\]\) node\.addEventListener\("keydown", ignoreHeldEnter\);/);
    assert.doesNotMatch(stripComments(await gridActionsSource()), /ignoreHeldEnter/);
    assert.match(code, /menu\.addEventListener\("keydown", ignoreHeldEnter\);/, "the menu of Add stands outside the grid");
    assert.equal(code.split("ignoreHeldEnter").length - 1, 3, "the function and the two places that use it");
  });
});

describe("tab return listeners (run 50, docs/tab-return-refresh.md decision 1)", () => {
  it("exactly one visibilitychange and one online listener in src/, both in newtab.js, registered once", async () => {
    const files = await allSrc();
    const count = (re) => files.filter(({ name }) => name.endsWith(".js")).map(({ name, text }) => [name, (stripComments(text).match(re) ?? []).length]).filter(([, n]) => n > 0);
    assert.deepEqual(count(/addEventListener\("visibilitychange"/g), [["newtab.js", 1]]);
    assert.deepEqual(count(/addEventListener\("online"/g), [["newtab.js", 1]]);
    const code = stripComments(await source());
    assert.match(code, /document\.addEventListener\("visibilitychange", onTabVisibilityChange\);/);
    assert.match(code, /window\.addEventListener\("online", onBrowserOnline\);/);
  });

  it("no timers, no storage listener, no pageshow or focus trigger, and the visibility is read only from document.visibilityState", async () => {
    for (const { name, text } of await allSrc()) {
      if (!name.endsWith(".js")) continue;
      const code = stripComments(text);
      assert.doesNotMatch(code, /setInterval\(/, name);
      // docs/new-device-onboarding.md decision 4: one listener, there only while the wizard is open
      assert.equal((code.match(/onChanged/g) ?? []).length, name === "firstRunScreen.js" ? 2 : 0, name);
      assert.doesNotMatch(code, /"pageshow"/, name);
      assert.doesNotMatch(code, /addEventListener\("focus"/, name);
      assert.doesNotMatch(code, /document\.hidden/, name);
    }
  });

  it("both handlers return at once unless document.visibilityState is visible; a return does not try offline, online ignores the pause", async () => {
    const code = stripComments(await source());
    const tab = topLevelFunction(code, "onTabVisibilityChange");
    const online = topLevelFunction(stripComments(await screenSource()), "onBrowserOnline");
    assert.match(tab, /if \(document\.visibilityState !== "visible"\) return;/);
    assert.match(online, /if \(document\.visibilityState !== "visible"\) return;/);
    assert.match(tab, /if \(navigator\.onLine !== false\) void retryWeather\(\{ automatic: true \}\);/);
    assert.match(online, /void retryWeather\(\{ automatic: true, ignorePause: true \}\);/);
    assert.doesNotMatch(online, /navigator\.onLine/);
  });
});

// The one statement of run 64 (docs/small-defects.md decision 6, row 185) that a healthy re-read makes on the status line: it hides the Reload chip and keeps its focus.
const HIDE_RELOAD_CHIP = /if \(statusLine\.failureChipShown\(\)\) changeStatusKeepFocus\(\(\) => showDesktopStatus\(""\)\);/;
describe("grid re-read on return source pins (run 50, docs/tab-return-refresh.md decisions 5 to 7)", () => {
  const strippedFn = async (name) => topLevelFunction(stripComments(await source()), name);
  const REREAD = ["currentDeskDecision", "refreshDeskOnReturn", "applyReadDesk", "healReadDesk", "scheduleDeferredDeskRefresh"];

  // The block that opens at the `{` at index `open`, up to its matching `}` (the text of strings is skipped, so a brace in a string does not count).
  function blockAt(code, open) {
    assert.equal(code[open], "{", "the block opens at a brace");
    let depth = 0;
    for (let i = open; i < code.length; i += 1) {
      const c = code[i];
      if (c === '"' || c === "'" || c === "`") {
        i += 1;
        while (i < code.length && code[i] !== c) i += code[i] === "\\" ? 2 : 1;
      } else if (c === "{") depth += 1;
      else if (c === "}") {
        depth -= 1;
        if (depth === 0) return code.slice(open, i + 1);
      }
    }
    return assert.fail("the block is balanced");
  }

  // The `finally` block of refreshDeskOnReturn: from its `{` to the matching `}`, not the rest of the function after it.
  const finallyBlock = (re) => {
    const at = re.indexOf("} finally {");
    assert.notEqual(at, -1, "the function has a finally");
    return blockAt(re, at + "} finally ".length);
  };

  it("the decision is one pure function called through one helper: skip, pending, again or apply", async () => {
    const code = stripComments(await source());
    const helper = topLevelFunction(code, "currentDeskDecision");
    assert.match(helper, /return deskRefreshDecision\(\{/);
    assert.match(helper, /hasState: Boolean\(widgetsService\) && widgetsState !== null,/);
    assert.match(helper, /locked: widgetsNewer,/);
    assert.match(helper, /drawn: renderedColumns > 0,/);
    assert.match(helper, /blocker: deskRefreshBlocker\(desktopUi, \{ onboardingWizard: Boolean\(firstRunScreen\.openWizardRoot\(\)\), busy: favoritesBusy, dragSettling \}\),/);
    assert.match(helper, /startedFrom,/);
    assert.match(helper, /current: widgetsState/);
    assert.match(code, /import \{ isSameValue \} from "\.\/storeUtils\.js";/);
  });

  it("refreshDeskOnReturn captures startedFrom before its first await, decides at entry and again after the reads", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    const captured = re.indexOf("const startedFrom = widgetsState;");
    assert.ok(captured > -1 && captured < re.indexOf("await "), "startedFrom is captured before the first await");
    const calls = [...re.matchAll(/currentDeskDecision\(startedFrom\)/g)].map((m) => m.index);
    assert.equal(calls.length, 2, "at entry and after the reads");
    assert.ok(calls[0] < re.indexOf("await "), "the first decision is before any await");
    assert.ok(calls[1] > re.indexOf("await widgetsService.getState()"), "the second decision is after the reads");
  });

  it("the raw meta is inspected before getState(); a newer or invalid meta stops the re-read with nothing written, drawn or said", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    const raw = re.indexOf("await syncStorageArea.get(WIDGETS_META_KEY)");
    const kind = re.indexOf("inspectWidgetsMeta(rawMeta)");
    const state = re.indexOf("widgetsService.getState()");
    assert.ok(raw > -1 && kind > raw && state > kind, "meta read, inspected, then getState()");
    assert.match(re, /if \(kind === "newer" \|\| kind === "invalid"\) return;/);
    assert.ok(re.indexOf('if (kind === "newer"') < state, "the stop comes before getState()");
  });

  it("a failed read ends silently: each read is in its own try, the catch returns and says nothing", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    assert.match(re, /try \{\s*rawMeta = await syncStorageArea\.get\(WIDGETS_META_KEY\);\s*\} catch \{\s*return;\s*\}/);
    assert.match(re, /try \{\s*fresh = await widgetsService\.getState\(\);\s*\} catch \{\s*return;\s*\}/);
    assert.doesNotMatch(re.replace(HIDE_RELOAD_CHIP, ""), /showDesktopStatus\(|announce\(|showLayoutRestoreFailure\(/, "the one hiding of the Reload chip (run 64, decision 6) is the only status call");
  });

  it("the flags: pending is set only where the decision says pending and consumed by the start; running and queued are cleared in a finally", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    const sets = [...re.matchAll(/deskRefreshPending = true;/g)];
    assert.equal(sets.length, 2, "at entry and after the reads");
    for (const m of sets) assert.match(re.slice(Math.max(0, m.index - 60), m.index), /=== "pending"\) \{\s*$/, "only under a pending decision");
    assert.equal(re.split("deskRefreshPending = false;").length - 1, 1, "cleared once, where a re-read starts");
    assert.ok(re.indexOf("deskRefreshPending = false;") > re.indexOf("deskRefreshRunning = true;"), "the start consumes it");
    const fin = finallyBlock(re);
    assert.match(fin, /deskRefreshRunning = false;/);
    assert.match(fin, /deskRefreshQueued = false;/);
    assert.equal(re.split("deskRefreshRunning = false;").length - 1, 1, "running is cleared in the finally only");
    assert.equal(re.split("deskRefreshQueued = false;").length - 1, 1, "queued is cleared in the finally only");
  });

  it("only the call that set running clears it: the entry stops (skip, pending, a queued call) come before the try", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    const running = re.indexOf("deskRefreshRunning = true;");
    const tryAt = re.indexOf("try {", running);
    assert.ok(running > -1 && tryAt > running, "running is set, then the try opens");
    const before = re.slice(0, running);
    assert.match(before, /if \(entry === "skip"\) return;/);
    assert.match(before, /if \(deskRefreshRunning\) \{\s*deskRefreshQueued = true;\s*return;\s*\}/);
    assert.equal(before.includes("finally"), false);
    assert.equal(re.slice(running).split("finally").length - 1, 1, "one finally, the one of the call that started");
    assert.match(finallyBlock(re), /if \(queued\) void refreshDeskOnReturn\(\);/, "one queued re-read starts after it, through the entry");
  });

  it("an again result queues the re-read, a pending one sets the flag: the result of an older read is thrown away", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    assert.match(re, /if \(next === "again"\) \{\s*deskRefreshQueued = true;\s*return;\s*\}/);
    assert.match(re, /if \(next === "pending"\) \{\s*deskRefreshPending = true;\s*return;\s*\}/);
    assert.match(re, /if \(next !== "apply"\) return;/);
  });

  it("no await between the apply decision and the render of a healthy state; the heal runs only after it, once", async () => {
    const re = await strippedFn("refreshDeskOnReturn");
    const second = re.lastIndexOf("currentDeskDecision(startedFrom)");
    const healthy = re.indexOf("applyReadDesk(fresh)");
    const heal = re.indexOf("await healReadDesk(fresh)");
    assert.ok(second > -1 && healthy > second && heal > healthy, "decision, then the healthy apply, then the heal");
    assert.equal(re.slice(second, healthy).includes("await"), false, "no await between the apply decision and the apply of a healthy state");
    assert.equal(re.split("healReadDesk(").length - 1, 1, "one heal call");
    const apply = await strippedFn("applyReadDesk");
    assert.equal(apply.includes("await"), false);
    assert.match(apply, /if \(isSameValue\(fresh, widgetsState\) && !pictureHasArrived\(fresh\.items\)\) return;/); // docs/icon-upload.md decision 8
    assert.ok(apply.indexOf("isSameValue(") < apply.indexOf("renderFavorites()"), "an equal state returns before any render");
    assert.match(apply, /widgetsState = fresh;\s*renderFavorites\(\);/);
  });

  it("the heal is the existing helper, under the busy lock, after the decision; focus goes to Edit grid; the messages are the existing two", async () => {
    const heal = await strippedFn("healReadDesk");
    assert.equal(heal.split("healClearedDesk(").length - 1, 1);
    const start = heal.indexOf("startFavoritesAction({ render: false })");
    const call = heal.indexOf("healClearedDesk(");
    const leave = heal.indexOf("leaveEditModeAfterFailedHeal()");
    const finish = heal.indexOf("finishFavoritesAction(generation");
    assert.ok(start > -1 && start < call && call < leave && leave < finish, "locked, healed, layers left, then the one render");
    assert.match(heal, /widgetsState = outcome\.state;/);
    assert.match(heal, /if \(outcome\.failed\) \{\s*showLayoutRestoreFailure\(\);\s*return;\s*\}/);
    assert.match(heal, /if \(focused\) focusWidgetTarget\(\[EDIT_TILE_ID\], \{ preventScroll: true \}\);/, "focus moves to Edit grid only if a tile had it");
    assert.match(heal, /showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\)/);
    assert.ok(finish < heal.indexOf("focusWidgetTarget("), "focus after the render");
  });

  it("focus after an apply that removed the focused tile: the neighbour by the deleted-tile rule, read from the old DOM, without scrolling", async () => {
    const apply = await strippedFn("applyReadDesk");
    assert.match(apply, /const focused = focusedWidgetId\(\);/);
    assert.match(apply, /const neighbours = focused && !focused\.badge \? neighborTargets\(focused\.id\) : null;/);
    assert.ok(apply.indexOf("neighborTargets(") < apply.indexOf("renderFavorites()"), "read before the render");
    assert.match(apply, /if \(neighbours && \(!document\.activeElement \|\| document\.activeElement === document\.body\)\) focusWidgetTarget\(neighbours, \{ preventScroll: true \}\);/, "focus moves only if it was lost with the tile");
  });

  it("the re-read is silent and starts no timer: no announce, no status line, no setTimeout/setInterval (the heal may show its two messages)", async () => {
    for (const name of ["refreshDeskOnReturn", "applyReadDesk", "currentDeskDecision", "scheduleDeferredDeskRefresh"]) {
      assert.doesNotMatch((await strippedFn(name)).replace(HIDE_RELOAD_CHIP, ""), /announce\(|showDesktopStatus\(|setTimeout\(|setInterval\(/, name);
    }
    assert.doesNotMatch(await strippedFn("healReadDesk"), /announce\(|setTimeout\(|setInterval\(/, "healReadDesk");
  });

  it("the re-read never calls firstScreen() itself, never writes by itself and listens to no storage change", async () => {
    for (const name of ["refreshDeskOnReturn", "applyReadDesk", "healReadDesk", "currentDeskDecision"]) {
      const text = await strippedFn(name);
      assert.doesNotMatch(text, /firstScreen\(/, name);
      assert.doesNotMatch(text, /ensureWidgetsLayout\(|updateFavorite\(|addFavorite\(|deleteFavorite\(|moveWidget\(|setState\(|storage\.sync\.set|syncStorageArea\.set/, name);
    }
  });

  it("scheduleDeferredDeskRefresh plans one frame at most, only for a standing flag; the frame looks at the flag and at the visibility", async () => {
    const sch = await strippedFn("scheduleDeferredDeskRefresh");
    assert.match(sch, /if \(!deskRefreshPending \|\| deskRefreshFrame\) return;/);
    assert.equal(sch.split("requestAnimationFrame(").length - 1, 1);
    assert.match(sch, /deskRefreshFrame = requestAnimationFrame\(\(\) => \{\s*deskRefreshFrame = 0;\s*if \(!deskRefreshPending \|\| document\.visibilityState !== "visible"\) return;\s*void refreshDeskOnReturn\(\);\s*\}\);/);
    assert.ok(sch.indexOf("if (!deskRefreshPending || deskRefreshFrame) return;") < sch.indexOf("requestAnimationFrame("), "returns at once when nothing is pending");
  });

  it("scheduleDeferredDeskRefresh is called from renderFavorites and from the two closes that render nothing", async () => {
    const code = stripComments(await source());
    const wizard = stripComments(await firstRunSource());
    const windows = stripComments(await windowsSource());
    for (const [name, text] of [["renderFavorites", code], ["closeDesktopDialog", windows], ["hideOnboardingWizard", wizard]]) {
      assert.equal(topLevelFunction(text, name).split("scheduleDeferredDeskRefresh();").length - 1, 1, name);
    }
    assert.match(firstRunDeps(code), /\n  scheduleDeferredDeskRefresh: \(\) => scheduleDeferredDeskRefresh\(\),\n/);
    assert.equal(code.split("scheduleDeferredDeskRefresh(").length - 1, 4, "the definition, the call of renderFavorites and those handed to the windows and the first run, nowhere else");
    assert.match(windowsDeps(code), /\n  scheduleDeferredDeskRefresh: \(\) => scheduleDeferredDeskRefresh\(\),\n/);
    assert.equal(windows.split("scheduleDeferredDeskRefresh(").length - 1, 1, "the close of a window alone");
    assert.equal(wizard.split("scheduleDeferredDeskRefresh(").length - 1, 1, "the close of the wizard alone");
  });

  it("the tab handler starts the weather attempt and the grid re-read; the hidden tab does neither", async () => {
    const tab = topLevelFunction(stripComments(await source()), "onTabVisibilityChange");
    assert.ok(tab.indexOf('document.visibilityState !== "visible"') < tab.indexOf("void refreshDeskOnReturn();"));
    assert.match(tab, /void refreshDeskOnReturn\(\);/);
    assert.equal(topLevelFunction(stripComments(await screenSource()), "onBrowserOnline").includes("refreshDeskOnReturn"), false, "online refreshes the weather only");
  });

  it("the new functions exist and nothing else in src/ names them", async () => {
    const code = stripComments(await source());
    for (const name of REREAD) topLevelFunction(code, name);
    for (const { name, text } of await allSrc()) {
      if (name === "newtab.js" || !name.endsWith(".js")) continue;
      // the first run is handed scheduleDeferredDeskRefresh for its close (docs/first-run-screen.md decision 5): the destructuring and the one call
      if (name === "firstRunScreen.js") {
        assert.doesNotMatch(stripComments(text), /refreshDeskOnReturn/, name);
        assert.equal(stripComments(text).match(/scheduleDeferredDeskRefresh/g).length, 2, name);
        continue;
      }
      // the host of the windows is handed both (docs/windows-grid-actions.md decision 5): the destructuring and the one call of each
      if (name === "windowsScreen.js") {
        assert.equal(stripComments(text).match(/refreshDeskOnReturn/g).length, 2, name);
        assert.equal(stripComments(text).match(/scheduleDeferredDeskRefresh/g).length, 2, name);
        continue;
      }
      assert.doesNotMatch(stripComments(text), /refreshDeskOnReturn|scheduleDeferredDeskRefresh/, name);
    }
  });
});

// Run 51 (docs/unreadable-grid-reset.md decisions 4 to 6, 9; AS-UGR-22): the screen for an unreadable grid and the Reset grid dialog.
describe("run 51: the screen for an unreadable grid and the reset (AS-UGR-22)", () => {
  const code = async () => stripComments(await source());
  const widgetsStoreSource = () => readFile(new URL("../src/widgetsStore.js", import.meta.url), "utf8");

  it("renderDesktop checks widgetsNewer, then widgetsUnreadable, then !widgetsState, before applyGridMetrics and any scroll read; the screen is built with createStatus and createIconButton, no innerHTML", async () => {
    const render = topLevelFunction(await code(), "renderDesktop");
    const at = (needle) => {
      const i = render.indexOf(needle);
      assert.notEqual(i, -1, needle);
      return i;
    };
    assert.ok(at("if (widgetsNewer)") < at("if (widgetsUnreadable)") && at("if (widgetsUnreadable)") < at("if (!widgetsState)") && at("if (!widgetsState)") < at("applyGridMetrics()") && at("if (widgetsUnreadable)") < at("window.scrollY"));
    const branch = render.slice(at("if (widgetsUnreadable)"), at("if (!widgetsState)"));
    assert.match(branch, /createNode\("div", "grid-unreadable"\)/);
    assert.match(branch, /createIconButton\("button", "Reset grid", "refresh"\)/);
    assert.match(branch, /dataset\.gridAction = "reset"/);
    assert.match(branch, /createStatus\(UNREADABLE_GRID_MESSAGE, \{ error: true, live: "assertive", full: true \}\)/);
    assert.match(branch, /favoritesRoot\.replaceChildren\(block\);\s*syncPageMoment\(\);\s*return;/);
    assert.doesNotMatch(branch, /innerHTML/);
    assert.match(await code(), /const UNREADABLE_GRID_MESSAGE = "Your grid couldn't be read\.";/);
  });

  it("the dialog case names the title, the sentence, the red button and its write, and has no picture", async () => {
    const build = topLevelFunction(stripComments(await windowsSource()), "buildDialogContent");
    const from = build.indexOf('case "confirm-reset-grid":');
    const body = build.slice(from, build.indexOf("});", from));
    assert.match(body, /title: "Reset grid\?",\s*parts: \[createWindowText\("Your links and their pictures will be removed\."\)\],\s*action: "reset-grid",\s*words: \["Reset grid", "Resetting\\u2026"\],\s*danger: true,\s*run: resetGrid/);
    assert.doesNotMatch(body, /picture:/);
    assert.match(windowsDeps(await code()), /\n  resetGrid: \(\) => resetGrid\(\),\n/);
  });

  it("the guards of decision 5: a pointer click in the first 300 ms and a click with detail > 1 do nothing (the shell, for every confirmation), every close arms the post-close guard", async () => {
    const src = await code();
    const windows = stripComments(await windowsSource());
    assert.match(src, /openDesktopDialog\(\{ kind: "confirm-reset-grid" \}, \{ opener: null \}\)/);
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.match(shell, /event\.detail > 0 && Date\.now\(\) - changedAt < PRESS_GUARD_MS/);
    assert.match(shell, /const PRESS_GUARD_MS = 300;/);
    assert.match(shell, /event\.detail > 1 &&/);
    assert.match(shell, /addEventListener\("mousedown", \(event\) => \(early\(event\) \|\| heldAt\(event\.target\)\) && event\.preventDefault\(\), captured\);/);
    assert.match(topLevelFunction(windows, "openConfirm"), /createConfirmWindow\(root, confirm, \{ onClose: \(\) => closeDesktopDialog\(\), isBusy: \(\) => busy\(\) \}\);\s*desktopShell = shell;/);
    const close = topLevelFunction(windows, "closeDesktopDialog");
    assert.match(close, /if \(wasOpen\) \{\s*armPostCloseClickGuard\(\);[\s\S]*?favoritesRoot\?\.querySelector\('\[data-grid-action="reset"\]'\)\?\.focus\(\{ preventScroll: true \}\);/);
    // the close button, Escape and the backdrop all end in closeDesktopDialog, and so does the catch of resetGrid
    assert.match(topLevelFunction(src, "resetGrid"), /catch \{[^\n]*\n\s*if \(generation === favoritesGeneration\) setFavoritesBusy\(false\);\s*closeDesktopDialog\(\{ restoreFocusTo: null \}\);/);
  });

  it("resetGrid begins with the busy check, holds the window until the page is gone, reloads on both results and shows the failure text only in its catch", async () => {
    const src = await code();
    const reset = topLevelFunction(src, "resetGrid");
    assert.match(reset, /^async function resetGrid\(\) \{\s*if \(favoritesBusy\) return;/);
    assert.match(reset, /startFavoritesAction\(\{ render: false \}\);\s*try/);
    assert.match(reset, /await resetUnreadableWidgets\(syncStorageArea, \{ onReset: \(\) => iconPictures\?\.sweep\(new Set\(\)\) \}\);\s*location\.reload\(\);\s*return true;/);
    const tryPart = reset.slice(0, reset.indexOf("catch"));
    assert.doesNotMatch(tryPart, /RESET_FAILED_MESSAGE|showDesktopStatus/);
    assert.match(reset.slice(reset.indexOf("catch")), /if \(generation === favoritesGeneration\) setFavoritesBusy\(false\);\s*closeDesktopDialog\(\{ restoreFocusTo: null \}\);\s*showDesktopStatus\(RESET_FAILED_MESSAGE\);/);
    assert.match(src, /const RESET_FAILED_MESSAGE = "Couldn't reset your grid\. Try again in a moment\.";/);
    assert.equal(src.split("RESET_FAILED_MESSAGE").length - 1, 2, "defined once, used once");
  });

  it("resetUnreadableWidgets is called once in newtab.js (from resetGrid), and its body reads the area once, with get(null), under the widgets lock", async () => {
    const src = await code();
    assert.equal(src.split("resetUnreadableWidgets(").length - 1, 1);
    assert.equal(topLevelFunction(src, "resetGrid").split("resetUnreadableWidgets(").length - 1, 1);
    const store = stripComments(await widgetsStoreSource());
    const fnBody = store.slice(store.indexOf("export function resetUnreadableWidgets"));
    const fnEnd = fnBody.slice(0, fnBody.indexOf("\n}\n") + 3);
    assert.equal(fnEnd.split(".get(").length - 1, 1, "one get in the function");
    assert.match(fnEnd, /storageArea\.get\(null\)/);
    assert.match(fnEnd, /withWidgetsMutationLock\(/);
  });

  it("the click on the screen's button opens the dialog only for an unreadable grid and not while busy", async () => {
    assert.match(await code(), /function handleFavoritesClick\(event\) \{\s*if \(!\(event\.target instanceof Element\)\) \{\s*return;\s*\}\s*if \(event\.target\.closest\('\[data-grid-action="reset"\]'\)\) \{\s*if \(widgetsUnreadable && !favoritesBusy\) openDesktopDialog\(/);
  });

  it("the CSS: the screen's block is centered, its button keeps its width, the soft focus ring replaces the plain one, and nothing is nowrap for the dialog", async () => {
    const styles = await appStyles();
    assert.match(styles, /\.grid-unreadable \{[^}]*display: flex;[^}]*flex-direction: column;[^}]*align-items: center;[^}]*justify-content: center;[^}]*text-align: center;[^}]*\}/s);
    assert.match(styles, /\.grid-unreadable \.button \{\s*width: auto;\s*\}/);
    assert.match(styles, /\.grid-unreadable \.button:focus-visible \{\s*background: var\(--soft-fill-strong\);\s*box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);\s*outline-color: transparent;[^}]*\}/);
    assert.doesNotMatch(styles, /confirm-reset-grid[^{]*\{[^}]*white-space:\s*nowrap/);
    assert.doesNotMatch(styles, /\.grid-unreadable[^{]*\{[^}]*white-space:\s*nowrap/);
  });

  it("resetUnreadableWidgets is called from nowhere but the handler of the confirm button (AS-UGR-18)", async () => {
    for (const { name, text } of await allSrc()) {
      if (name === "widgetsStore.js" || name === "newtab.js" || !name.endsWith(".js")) continue;
      assert.doesNotMatch(stripComments(text), /resetUnreadableWidgets/, name);
    }
  });
});

describe("run 53: code with no visible effect is pinned (AS-QDL-06, decision 6)", () => {
  const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
  const stripped = async (name) => topLevelFunction(stripComments(await source()), name);

  it("healReadDesk holds the busy lock in a try and releases it in a finally", async () => {
    const heal = await stripped("healReadDesk");
    const start = heal.indexOf("startFavoritesAction({ render: false })");
    const tryAt = heal.indexOf("try {");
    const call = heal.indexOf("await healClearedDesk(state)");
    const fin = heal.indexOf("} finally {");
    const finish = heal.indexOf("finishFavoritesAction(generation");
    assert.ok(start > -1 && start < tryAt && tryAt < call && call < fin && fin < finish, "locked, try, heal, finally, release");
  });

  it("the load computes const metaKind = inspectWidgetsMeta(rawMeta) once and has no second call on rawMeta", async () => {
    const code = await source();
    const boot = code.slice(code.indexOf("if (favoritesRoot) {\n  void (async () => {"), code.indexOf("})();", code.indexOf("if (favoritesRoot)")));
    assert.equal(boot.split("inspectWidgetsMeta(rawMeta)").length - 1, 1, "one call in the load");
    assert.equal(boot.split("const metaKind = inspectWidgetsMeta(rawMeta);").length - 1, 1);
    assert.match(boot, /metaKind === "newer"/);
    assert.match(boot, /metaKind === "invalid"/);
    // refreshDeskOnReturn keeps its own call on its own variable
    assert.match(await stripped("refreshDeskOnReturn"), /const kind = inspectWidgetsMeta\(rawMeta\);/);
  });

  it("downgrade is a boolean", async () => {
    assert.match(await screenSource(), /const downgrade = Boolean\(failed && result\?\.status === "error" && weatherResult\?\.data\);/);
  });

  it("the comments of firstPlacementRow, viewportRows and resetUnreadableWidgets are the new text (pins on the strings, not on the logic)", async () => {
    const layout = await read("../src/desktopLayout.js");
    const first = layout.slice(layout.indexOf("// The first-placement rule"), layout.indexOf("export function firstPlacementRow"));
    assert.ok(first.length > 0);
    assert.match(first, /a block of `blockRows` is centered in the window it is written in \(an odd free row goes below\)/);
    assert.match(layout, /a NaN \/ Infinity height gives a non-integer, which `placeMissing` rejects: row 0\)\.\nexport function viewportRows\(/);
    assert.doesNotMatch(layout, /CEILING_REFERENCE_ROWS|centeredDefaultRow/);
    assert.match(layout, /a stored `grid\.y` is signed and counts from the window's middle row/);
    const store = await read("../src/widgetsStore.js");
    const reset = store.slice(store.indexOf("// resetUnreadableWidgets:"), store.indexOf("export function resetUnreadableWidgets"));
    assert.ok(reset.length > 0);
    assert.doesNotMatch(reset, /Accepted exception 2/);
    assert.match(reset, /The one window left open is between that `get` and the `remove`/);
  });
});

describe("run 53 task 2: layers (AS-QDL-01, AS-QDL-02, AS-QDL-03, AS-QDL-05)", () => {
  const stripped = async (name) => topLevelFunction(stripComments(await source()), name);
  const surfaces = () => readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");

  it("decision 2: showDesktopStatus writes --status-reserve at once for a non-empty text, after the text and the unhide; the hide path writes nothing there", async () => {
    const status = stripComments(await moduleSource("statusLine.js"));
    const show = topLevelFunction(status, "showDesktopStatus");
    const hide = show.indexOf("desktopStatus.hidden = text === \"\";");
    const write = show.indexOf('if (text !== "") writeStatusReserve(desktopStatus.getBoundingClientRect().height);');
    assert.ok(hide > -1 && write > hide, "the write comes after the unhide");
    assert.ok(show.indexOf("keepHoldAcrossChipRelease();") < show.indexOf("desktopStatus.textContent = text;"), "the hold takes the reserve of the shown chip first");
    assert.doesNotMatch(show, /--status-reserve|"0px"/, "no literal write of the reserve, no 0px before keepHoldAcrossChipRelease");
    const writer = topLevelFunction(status, "writeStatusReserve");
    assert.match(writer, /setProperty\("--status-reserve", desktopStatus\.hidden \|\| height <= 0 \? "0px" : `\$\{height \+ offset\}px`\)/);
    assert.match(writer, /--status-chip-offset-bottom/);
    const keep = await stripped("keepHoldAcrossChipRelease");
    assert.match(keep, /dragHoldPx \+= reserve;[\s\S]*root\.style\.setProperty\("--status-reserve", "0px"\)/, "keepHoldAcrossChipRelease is unchanged");
  });

  it("decision 2: recoverFromGoneLink shows the chip before it closes the dialog or focuses the neighbour, in both branches", async () => {
    const recover = await stripped("recoverFromGoneLink");
    const chip = recover.indexOf('if (outcome.healed && notice === "reset") showDesktopStatus(LAYOUT_RESET_MESSAGE, { tone: "info" });');
    assert.ok(chip > -1);
    assert.equal(recover.split("showDesktopStatus(").length - 1, 2, "one place shows the chip (the healed and the plain message)");
    assert.ok(chip > recover.indexOf("if (outcome.failed) {\n    showLayoutRestoreFailure();"), "after the failed exit");
    assert.ok(chip < recover.indexOf("closeDesktopDialog({ restoreFocusTo: neighbours, reveal: true })"), "before the dialog closes with a reveal");
    assert.ok(chip < recover.indexOf("focusWidgetTarget(neighbours, { preventScroll: true, reveal: true })"), "before the focus without a dialog");
  });

  it("decision 2: the heal branch of runDesktopMutation shows the chip before the link window closes and the tile is revealed", async () => {
    const code = stripComments(await source());
    const windows = stripComments(await windowsSource());
    const run = topLevelFunction(code, "runDesktopMutation");
    assert.match(run, /else if \(outcome\.healed\) \{\s*if \(notice === "silent"\) applySilentHeal\(\);\s*else showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\);\s*\}\s*return true;/);
    const save = topLevelFunction(windows, "saveLink");
    assert.ok(save.includes("runDesktopMutation(") && !save.includes("closeDesktopDialog("), "the write, which shows the chip, does not close the window");
    const done = topLevelFunction(windows, "finishLinkSave");
    assert.ok(done.indexOf("closeDesktopDialog(") < done.indexOf("revealAddedTile(id)"), "the close, then the reveal");
  });

  it("decision 5: the catch of resetGrid releases the busy flag without a render", async () => {
    const reset = await stripped("resetGrid");
    const handler = reset.slice(reset.indexOf("catch"));
    assert.doesNotMatch(handler, /renderFavorites\(|finishFavoritesAction\(|renderDesktop\(|startFavoritesAction\(/, "nothing is rebuilt");
    assert.match(handler, /if \(generation === favoritesGeneration\) setFavoritesBusy\(false\);/);
    assert.match(handler, /closeDesktopDialog\(\{ restoreFocusTo: null \}\);\s*showDesktopStatus\(RESET_FAILED_MESSAGE\);/, "the rest of the catch stays");
  });
});

describe("Add menu restore guard source pins (run 57, docs/wizard-trap-add-dblclick.md decisions 2 and 3)", () => {
  it("AS-WTA-05: postCloseGuardActive is a read-only helper of the one guard window", async () => {
    const code = stripComments(await windowsSource());
    const helper = topLevelFunction(code, "postCloseGuardActive");
    assert.match(helper, /return performance\.now\(\) < postCloseGuardUntil;/);
    assert.doesNotMatch(helper, /postCloseGuardUntil =/, "it only reads");
    assert.equal(`${stripComments(await source())}\n${code}`.split("const POST_CLOSE_CLICK_GUARD_MS =").length, 2, "no second window constant");
  });

  it("AS-WTA-05: the restore branch of onAddMenuClick arms the guard exactly once, before the restore", async () => {
    const code = stripComments(await source());
    const handler = topLevelFunction(code, "onAddMenuClick");
    assert.equal(handler.split("armPostCloseClickGuard();").length, 2, "armed exactly once in the handler");
    assert.match(handler, /else if \(action === "restore"\) \{\s*armPostCloseClickGuard\(\);\s*void restoreWeatherMetric\(entry\.dataset\.metricId\);\s*\}/);
  });

  it("AS-WTA-07: the add-link branch does not arm the guard; the second click of a double click presses nothing (docs/confirmations.md decision 11)", async () => {
    const code = stripComments(await source());
    const handler = topLevelFunction(code, "onAddMenuClick");
    const addLink = handler.slice(handler.indexOf('if (action === "add-link")'), handler.indexOf('else if (action === "restore")'));
    assert.match(addLink, /openDesktopDialog\(\{ kind: "add-link" \}/);
    assert.doesNotMatch(addLink, /armPostCloseClickGuard/);
    assert.match(handler, /favoritesBusy\) return;\s*if \(event\.detail > 1\) return;\s*const action/);
    assert.match(topLevelFunction(code, "activateAddTile"), /menu\.addEventListener\("mousedown", \(event\) => \{\s*if \(event\.detail > 1 \|\| !event\.target\.closest\('\[role="menuitem"\]'\)\) event\.preventDefault\(\);/);
  });

  it("AS-WTA-05: the outside-press part of the Add menu listener has no guard in it", async () => {
    const code = stripComments(await source());
    const start = code.indexOf("addMenuDismissPress = event;");
    assert.notEqual(start, -1, "the outside press listener exists");
    const listener = code.slice(code.lastIndexOf("document.addEventListener(", start), code.indexOf("\n);", start));
    const outside = listener.slice(listener.indexOf("if (!(event.target instanceof Element)) return;"));
    assert.doesNotMatch(outside, /postCloseGuard|armPostCloseClickGuard/);
    assert.match(outside, /if \(addMenuRoot\.contains\(event\.target\) \|\| event\.target\.closest\(ADD_TILE_SELECTOR\)\) return;/);
  });
});

describe("run 58 task 3: the `On tile` switches (docs/tile-text-options.md decision 4, AS-TTO-06..08, 20)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");

  it("createToggleGroup builds div.chip-group[role=group] of checkbox inputs with an accessible name, each chip from the shared createSegmentedOption with the chip variant (the two eyes come from the variant) (run 62 Task 3, decision 3: no .segmented)", async () => {
    const code = await windowsSource();
    const group = stripComments(topLevelFunction(code, "createToggleGroup"));
    assert.match(group, /createNode\("div", "chip-group"\)/);
    assert.doesNotMatch(group, /segmented/, "the group is no longer a segmented control");
    assert.match(group, /group\.setAttribute\("role", "group"\)/);
    assert.match(group, /input\.type = "checkbox";/);
    assert.match(group, /input\.setAttribute\("aria-label", accessibleName\);/);
    assert.match(group, /group\.appendChild\(createSegmentedOption\(input, text, null, "chip"\)\);/);
    assert.doesNotMatch(group, /innerHTML/);
    assert.doesNotMatch(group, /radio/);
    // the option is built in one place, for both groups; the radio loop and its aria-label line stay in createSegmentedControl
    const option = stripComments(topLevelFunction(code, "createSegmentedOption"));
    assert.match(option, /function createSegmentedOption\(input, text, glyph, variant = "segment"\)/);
    assert.match(option, /const chip = variant === "chip";/);
    assert.match(option, /const kind = chip \? "eye" : glyph;/);
    assert.match(option, /createNode\("label", chip \? "chip" : "segmented__option"\)/);
    assert.match(option, /option\.append\(input, createOptionLabel\(text, kind\)\);/);
    assert.doesNotMatch(option, /optionClass/);
    const label = stripComments(topLevelFunction(code, "createOptionLabel"));
    assert.match(label, /createNode\("i", chip \? "chip__glyph" : "segmented__eye"\)/);
    assert.match(label, /mark\.setAttribute\("aria-hidden", "true"\);/);
    assert.match(label, /if \(chip\) mark\.append\(createIconNode\("eye", \{ size: 16 \}\), createIconNode\("eyeOff", \{ size: 16 \}\)\);/);
    const control = stripComments(topLevelFunction(code, "createSegmentedControl"));
    assert.match(control, /for \(const \[value, text, glyph, accessibleName\] of options\)/);
    assert.match(control, /group\.appendChild\(createSegmentedOption\(input, text, glyph\)\);/);
    assert.ok(code.indexOf("function createToggleGroup(") > code.indexOf("function createSegmentedControl("), "next to createSegmentedControl");
  });

  it("the eye of a chip is a 16 px slot with no box that holds both icons; the style shows the open one while the chip is included (a checked box or a pressed switch), the other one while it is not, and the reserve counts its room (controls.css)", async () => {
    const controls = stripCss(await read("controls.css"));
    assert.match(controls, /\.chip \{[^}]*--glyph-eye: 16px;/s, "the one place of the 16 px");
    assert.match(controls, /\.chip__glyph \{[^}]*width: var\(--glyph-eye\);[^}]*height: var\(--glyph-eye\);\s*\}/s);
    assert.doesNotMatch(controls.match(/\.chip__glyph \{[^}]*\}/)[0], /border/, "no box in either state (docs/visual-style-fill.md decision 5)");
    assert.match(controls, /\.chip:not\(:has\(input:checked\), \[aria-pressed="true"\]\) \.chip__glyph > :first-child,\s*\.chip:is\(:has\(input:checked\), \[aria-pressed="true"\]\) \.chip__glyph > :last-child \{\s*display: none;\s*\}/);
    assert.doesNotMatch(controls, /\.chip__glyph::after/, "no check mark is left in a chip");
    assert.match(controls, /\.segmented__label--eye \{\s*--glyph-room: calc\(var\(--glyph-eye\) \+ var\(--control-gap-icon\)\);\s*\}/);
    assert.doesNotMatch(controls, /segmented__glyph--check|segmented__label--check|--glyph-check/, "the old selectors of the check mark are gone");
  });

  it("the ring of a focused chip: 2 px --focus-overlay-ring around the capsule plus the transparent outline, no inner ring and no ring on the group; a checked chip keeps its outline visible in forced colors (surfaces.css)", async () => {
    const surfaces = stripCss(await read("surfaces.css"));
    assert.match(surfaces, /\.desktop-dialog \.chip:has\(input:focus-visible\) \{\s*outline: 2px solid transparent;[^}]*outline-offset: 2px;\s*box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);\s*\}/);
    assert.match(surfaces, /@media \(forced-colors: active\) \{[^@]*\.desktop-dialog \.chip:has\(input:checked\):has\(input:focus-visible\) \{\s*outline-color: CanvasText;\s*\}/);
    const ring = surfaces.match(/\.desktop-dialog \.chip:has\(input:focus-visible\) \{[^}]*\}/)[0];
    assert.doesNotMatch(ring, /--focus:|var\(--focus\)|--focus-ring/, "the translucent --focus token cannot reach 3:1, and the inner solid ring is retired");
    assert.doesNotMatch(surfaces, /segmented--toggle/, "no rule of the old toggle group is left in surfaces.css");
    assert.doesNotMatch(await read("controls.css"), /segmented--toggle/, "none in controls.css either");
  });

  it("no seam rule is left: the two chips are separate capsules, so no rule names a border colour or an inset stroke on an option, and exactly one dialog-only selected-option rule is left (the forced-colors one)", async () => {
    const surfaces = stripCss(await read("surfaces.css"));
    assert.doesNotMatch(surfaces, /border-right-color/, "the dead border-right-color of the seam rule is gone");
    assert.doesNotMatch(surfaces, /inset 1px 0 0 0|inset 0 1px 0 0|inset 0 -1px 0 0/, "no inset stroke drawn over a thumb");
    const dialogOnly = [...surfaces.matchAll(/\.desktop-dialog \.segmented__option:has\(input:checked\) \{([^}]*)\}/g)].map((m) => m[1]);
    assert.equal(dialogOnly.length, 1, "exactly one dialog-only selected-option rule is left");
    assert.ok(/Highlight/.test(dialogOnly[0]), "and it is the forced-colors one (Highlight)");
  });

  it("the 16 px of the eye is written once: the box and the reserve both read --glyph-eye", async () => {
    const controls = stripCss(await read("controls.css"));
    assert.equal(controls.split("--glyph-eye:").length - 1, 1, "one declaration");
    assert.equal(controls.split("var(--glyph-eye)").length - 1, 3, "width, height and the reserve");
    assert.doesNotMatch(controls.slice(controls.indexOf(".segmented__label--eye")), /16px/, "no second copy of the number after the declaration");
  });
});

describe("run 58 task 4: the city label of the weather tiles (docs/tile-text-options.md decision 5, AS-TTO-12..14)", () => {
  it("Edit weather (docs/weather-window.md decisions 1, 5 and 7): the stage, the sizes, Alignment and City name stand in this order; City name is Shown/Hidden preselected from showCity; Save is never disabled and sends only what changed", async () => {
    const code = await weatherWindowSource();
    assert.match(code, /screen\.side\(stage\);\s*screen\.body\.append\(sizes, alignment\.row, alignment\.choices, cityName\.row, cityName\.choices\);/);
    assert.match(code, /const CITY_NAME = \[\["shown", "Shown", "eyeOpen"\], \["hidden", "Hidden", "eyeClosed"\]\];/);
    assert.match(code, /cityLabel: item\.showCity === false \? "hidden" : "shown"/);
    assert.match(code, /textAlign: item\.textAlign \?\? "center",/);
    assert.doesNotMatch(code, /button\.disabled/, "Save always works; changed() (test/weatherWindow.test.js) says what it writes");
    assert.match(code, /if \(writing\) return;/, "a second Save during a write writes nothing");
  });
});

describe("run 58 task 5: the plain image (docs/tile-text-options.md decision 6, AS-TTO-15, 16, 22)", () => {
  it("a custom icon is a plain <img> of the typed link: the letter on error, no canvas or network read of the image, and the globe check only for a favicon", async () => {
    const node = stripComments(topLevelFunction(await tileSource(), "createFavoriteIconNode"));
    assert.match(node, /image\.addEventListener\("error", \(\) => \{\s*image\.replaceWith\(createFavoriteLetterNode\(item, "letter"\)\);/);
    assert.match(node, /image\.dataset\.iconSource = model\.own \? "upload" : item\.iconMode === "custom" \? "custom" : "favicon";/);
    assert.match(node, /if \(item\.iconMode !== "custom"\) \{\s*const letter = attachDefaultFaviconCheck/);
    assert.match(node, /image\.src = model\.src;/);
    assert.doesNotMatch(node, /canvas|drawImage|getImageData|fetch\(|XMLHttpRequest|crossOrigin|createImageBitmap/, "the image is never read: no canvas, no request of our own, no CORS mode");
  });
});

describe("run 59 task 3: the render path (docs/backlog-closeout.md decisions 1, 5, 6, 7; AS-BC-01 to AS-BC-05)", () => {
  const renderOf = async () => topLevelFunction(stripComments(await source()), "renderDesktop");

  it("decision 1: a render while a drag has started gives the new grid max(own rows, dragSession.rows) and data-dragging BEFORE replaceChildren, from the condition reattachDrag uses", async () => {
    const render = await renderOf();
    const rule = render.indexOf("if (dragSession?.started && draggedTileIn(grid)) {");
    assert.notEqual(rule, -1, "the rule is guarded by a started drag and the one predicate");
    const replace = render.indexOf("favoritesRoot.replaceChildren(grid);");
    assert.ok(rule < replace, "the new grid is made as high as the drag grid before it replaces the old one");
    const block = render.slice(rule, render.indexOf("}", rule) + 1);
    assert.match(block, /grid\.dataset\.dragging = "true";/);
    assert.match(block, /grid\.style\.setProperty\("--rows", String\(Math\.max\(ownRows, dragSession\.rows\)\)\);/);
    assert.doesNotMatch(block, /dragHoldPx|dragSettling|pendingDrop/, "the rule neither reads nor writes the hold state");
    assert.match(render, /const ownRows = Math\.max\(1, \.\.\.entries\.map\(\(\{ cell \}\) => cell\.y \+ cell\.h\)\);/);
  });

  it("decision 1 and AS-BC-02 (c): the drag-height rule and reattachDrag take their condition from ONE predicate (the dragged tile in the new grid, edit mode on)", async () => {
    const code = stripComments(await source());
    const predicate = topLevelFunction(code, "draggedTileIn");
    assert.match(predicate, /if \(!dragSession \|\| !desktopUi\.editMode \|\| dragSession\.rowOffset !== pageRowOffset\) return null;/);
    assert.match(predicate, /grid\.querySelector\(`:scope > \[data-widget-id="\$\{CSS\.escape\(dragSession\.domId\)\}"\]`\)/);
    const reattach = topLevelFunction(code, "reattachDrag");
    assert.match(reattach, /const tile = grid \? draggedTileIn\(grid\) : null;\s*if \(!tile\) \{\s*stopDragFrame\(s\);\s*dragSession = null;\s*desktopUi = endDrag\(desktopUi\);\s*return;/);
    assert.equal((code.match(/draggedTileIn\(/g) ?? []).length, 3, "defined once, used by the render rule and by reattachDrag");
  });

  it("decision 1: a started drag whose page the hold branch clamped judges its target again after putting the page back", async () => {
    const render = await renderOf();
    const put = render.indexOf("window.scrollTo(0, scrollY);");
    assert.notEqual(put, -1);
    assert.match(render.slice(put, put + 700), /if \(dragSession\?\.started\) updateDragTarget\(dragSession\);/);
  });

  it("decision 5: after the render in edit mode only the tile-jiggle animations of the new grid get startTime 0; reduced motion and normal mode call nothing", async () => {
    const code = stripComments(await source());
    const align = topLevelFunction(code, "alignJiggle");
    assert.match(align, /if \(!desktopUi\.editMode \|\| prefersReducedMotion\(\)\) return;/);
    assert.match(align, /grid\.getAnimations\(\{ subtree: true \}\)/);
    assert.match(align, /if \(animation\.animationName === "tile-jiggle"\) animation\.startTime = 0;/);
    assert.equal((align.match(/startTime/g) ?? []).length, 1, "nothing else is aligned (the tile-added ring keeps its own start)");
    const render = topLevelFunction(code, "renderDesktop");
    assert.ok(render.indexOf("scrollTo(0, scrollY)") < render.indexOf("alignJiggle(grid);"), "after the grid is attached and the page is put back");
    assert.ok(render.indexOf("alignJiggle(grid);") < render.indexOf("restoreKeyboardTooltip("), "before the tooltip read of the tile's rectangle");
  });

  it("decision 6: the tooltip's tile is remembered before the first hideTooltip() and shown again at the very end, for keyboard focus only", async () => {
    const code = stripComments(await source());
    const render = topLevelFunction(code, "renderDesktop");
    const remember = render.indexOf("const keyboardTooltipId = keyboardTooltipTileId();");
    assert.notEqual(remember, -1);
    assert.ok(remember < render.indexOf("hideTooltip();"), "remembered before the hide");
    const scrollTo = render.indexOf("scrollTo(0, scrollY)");
    const restore = render.indexOf("restoreKeyboardTooltip(keyboardTooltipId);");
    assert.ok(restore > render.indexOf("restoreFocus(focusTarget)") && restore > scrollTo, "after restoreFocus and after the scrollTo of the hold branch");
    assert.match(render, /restoreKeyboardTooltip\(keyboardTooltipId\);\s*\}$/, "nothing but the closing brace follows: it is the last statement of renderDesktop");
    const tooltip = await tooltipSource();
    const which = topLevelFunction(tooltip, "keyboardTooltipTileId");
    assert.match(which, /document\.activeElement !== trigger \|\| !trigger\.matches\(":focus-visible"\)/, "the tile is the focused element and matches :focus-visible");
    assert.match(which, /tooltipLayer\.hidden/);
    const back = topLevelFunction(tooltip, "restoreKeyboardTooltip");
    assert.match(back, /tile\.dataset\.widgetId !== id/);
    assert.match(back, /!tile\.matches\("\[data-tooltip-trigger\]"\)/, "only a tooltip trigger gets its tooltip back");
    assert.match(back, /!tile\.matches\(":focus-visible"\)/);
    assert.match(back, /if \(!mayShow\(\)\) return;/);
    assert.match(code, /mayShow: \(\) => !\(desktopUi\.editMode \|\| dragSession\)/);
    // checkpoint L1-01: a tile wholly outside the window (another tab carried it away; restoreFocus does not scroll to it) gets no tooltip; the test is
    // the intersection of its rectangle with the window and comes before the scroll window opens and before the show
    assert.match(back, /const box = tile\.getBoundingClientRect\(\);\s*const root = document\.documentElement;\s*if \(box\.bottom <= 0 \|\| box\.top >= root\.clientHeight \|\| box\.right <= 0 \|\| box\.left >= root\.clientWidth\) return;\s*openTooltipScrollWindow\(\);\s*showTooltipFor\(tile, "keyboard"\);/);
    // a window resize is not covered: its listener hides the tooltip before the render, so nothing is remembered and the resize handler stays as it is
    assert.match(tooltip, /window\.addEventListener\("resize", hideTooltip\);/);
  });

  it("decision 7: a document scroll hides the tooltip unless the clock window or the one-shot flag covers it; a focus and the restore open the window; an animation-frame callback closes the flag", async () => {
    const code = await tooltipSource();
    assert.match(code, /const tooltipScrollWindowOpen = \(\) => ignoreNextScroll \|\| performance\.now\(\) < ignoreScrollUntil;/);
    const open = topLevelFunction(code, "openTooltipScrollWindow");
    assert.match(open, /ignoreScrollUntil = performance\.now\(\) \+ TOOLTIP_FOCUS_SCROLL_MS;/);
    assert.match(open, /ignoreNextScroll = true;/);
    assert.match(open, /requestAnimationFrame\(\(\) => \{\s*if \(token === scrollWindowToken\) ignoreNextScroll = false;\s*\}\);/);
    assert.match(code, /const TOOLTIP_FOCUS_SCROLL_MS = 250;/);
    const handler = topLevelFunction(stripComments(await source()), "onWindowScroll");
    assert.ok(handler.indexOf("if (!tooltipScrollWindowOpen()) hideTooltip();") !== -1 && handler.indexOf("if (!tooltipScrollWindowOpen()) hideTooltip();") < handler.indexOf("dragSession?.started"), "the hide comes first, then the drag target and the hold release as before");
    // the older listener of #favorites (scroll in a nested scroller, wheel, touchmove) stays, on the same window
    assert.match(code, /favoritesRoot\?\.addEventListener\(\s*"scroll",\s*\(\) => \{\s*if \(!tooltipScrollWindowOpen\(\)\) hideTooltip\(\);\s*\},\s*true\s*\);/);
    assert.match(code, /favoritesRoot\?\.addEventListener\("wheel", hideTooltip, \{ passive: true \}\);/);
    assert.match(code, /favoritesRoot\?\.addEventListener\("touchmove", hideTooltip, \{ passive: true \}\);/);
    // the focusin handler opens the window (the scroll its focus causes) before it schedules the show
    assert.match(code, /openTooltipScrollWindow\(\);\s*requestAnimationFrame\(\(\) => \{\s*if \(document\.activeElement === trigger\) showTooltipFor\(trigger, "keyboard"\);/);
  });
});

describe("run 59 task 4: weather and the return of the tab (docs/backlog-closeout.md decisions 2, 3, 4; AS-BC-06 to AS-BC-09)", () => {
  const code = async () => stripComments(await source());
  const weather = async () => stripComments(await screenSource());

  it("decision 2: onBrowserOnline asks the memory rule BEFORE retryWeather (with the tab visible and a weather tile shown), so the load at open and every attempt are covered by one place", async () => {
    const online = topLevelFunction(await weather(), "onBrowserOnline");
    const visible = online.indexOf('document.visibilityState !== "visible"');
    const remember = online.indexOf("weatherOnlineMemory = rememberOnline(weatherOnlineMemory, { loadInFlight: weatherLoadInFlight, generation: weatherGeneration });");
    const retry = online.indexOf("void retryWeather({ automatic: true, ignorePause: true });");
    assert.ok(visible !== -1 && visible < remember && remember < retry, "visible, then the memory, then the ordinary attempt");
    assert.match(online, /if \(weatherTileShownNow\(\)\) weatherOnlineMemory = rememberOnline\(/, "only while a weather tile is shown");
    assert.match(await weather(), /let weatherOnlineMemory = null;/, "no memory is null, 0 is a generation");
  });

  it("decision 2: the replay asks onlineReplayDecision, clears the memory whatever it says, checks the visibility and the network itself and calls the same automatic attempt", async () => {
    const replay = topLevelFunction(await weather(), "replayRememberedOnline");
    assert.match(replay, /const decision = onlineReplayDecision\(weatherOnlineMemory, generation\);\s*weatherOnlineMemory = decision\.memory;\s*if \(!decision\.replay\) return;/);
    assert.match(replay, /document\.visibilityState !== "visible" \|\| navigator\.onLine === false/);
    assert.match(replay, /void retryWeather\(\{ automatic: true, ignorePause: true \}\);/);
  });

  it("decision 2: the load at open consumes the memory after its result is applied and rendered, only as the current generation (the superseded early return clears nothing)", async () => {
    const start = topLevelFunction(await weather(), "startWeather");
    const superseded = start.indexOf("if (generation !== weatherGeneration) {");
    const render = start.lastIndexOf("renderFavorites();");
    const consume = start.indexOf("replayRememberedOnline(generation);");
    assert.ok(superseded !== -1 && superseded < render && render < consume, "after the early return and after the render");
    assert.equal((start.match(/replayRememberedOnline\(/g) ?? []).length, 1);
    assert.ok(consume > start.indexOf("weatherResult = result;"), "after the result is applied");
  });

  it("decision 2: an attempt consumes the memory at the very end for every outcome that is still current; the gone branch clears it with one line; the superseded early return clears nothing", async () => {
    const retry = topLevelFunction(await weather(), "retryWeather");
    const superseded = retry.indexOf("if (token !== weatherRetryToken || generation !== weatherGeneration) return;");
    const gone = retry.indexOf('if (outcome === "gone") {');
    const clear = retry.indexOf("weatherOnlineMemory = null;");
    const consume = retry.indexOf("replayRememberedOnline(generation);");
    assert.ok(superseded !== -1 && superseded < gone && gone < clear && clear < retry.indexOf("return;", clear), "the gone branch clears the memory before its own return");
    assert.ok(consume > retry.indexOf("if (failed) {") && consume > superseded, "the replay point follows the failure and success handling");
    assert.equal(retry.slice(consume).split("\n").length <= 3, true, "it is the last statement of retryWeather");
    assert.equal((retry.match(/weatherOnlineMemory = null;/g) ?? []).length, 1);
    assert.equal((retry.match(/replayRememberedOnline\(/g) ?? []).length, 1);
  });

  it("decision 3: the three heal sites take the notice from healNotice, read from the state the tab showed BEFORE the heal", async () => {
    const all = await code();
    assert.match(topLevelFunction(all, "healNoticeFor"), /return healNotice\(\{ ensureFailed: widgetsEnsureFailed, shownItems: shownState\?\.items \?\? null \}\);/);
    const read = topLevelFunction(all, "healReadDesk");
    assert.ok(read.indexOf("const notice = healNoticeFor(widgetsState);") !== -1 && read.indexOf("const notice = healNoticeFor(widgetsState);") < read.indexOf("healClearedDesk(state)"), "healReadDesk: before the heal");
    const run = topLevelFunction(all, "runDesktopMutation");
    assert.ok(run.indexOf("const notice = healNoticeFor(widgetsState);") !== -1 && run.indexOf("const notice = healNoticeFor(widgetsState);") < run.indexOf("await action(currentColumns())"), "runDesktopMutation: before the write");
    const recover = topLevelFunction(all, "recoverFromGoneLink");
    assert.ok(recover.indexOf("const notice = healNoticeFor(widgetsState);") !== -1 && recover.indexOf("const notice = healNoticeFor(widgetsState);") < recover.indexOf("healClearedDesk(fresh)"), "recoverFromGoneLink: before the heal");
    assert.equal((all.match(/healNoticeFor\(/g) ?? []).length, 4, "defined once, used at the three sites");
  });

  it("decision 3: a silent heal at each site shows no reset message (recoverFromGoneLink shows its own text) and runs applySilentHeal; a reset heal shows today's message", async () => {
    const all = await code();
    assert.match(topLevelFunction(all, "healReadDesk"), /if \(outcome\.healed\) \{\s*if \(notice === "silent"\) applySilentHeal\(\);\s*else changeStatusKeepFocus\(\(\) => showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\)\);\s*\}/, "run 64 decision 6: the loud heal still shows its message, now with the focus kept");
    assert.match(topLevelFunction(all, "runDesktopMutation"), /else if \(outcome\.healed\) \{\s*if \(notice === "silent"\) applySilentHeal\(\);\s*else showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\);\s*\}/);
    assert.match(topLevelFunction(all, "recoverFromGoneLink"), /if \(outcome\.healed && notice === "reset"\) showDesktopStatus\(LAYOUT_RESET_MESSAGE, \{ tone: "info" \}\);\s*else \{\s*if \(outcome\.healed\) applySilentHeal\(\);\s*showDesktopStatus\(error\.message\);\s*\}/);
    assert.equal((all.match(/applySilentHeal\(\)/g) ?? []).length, 4, "defined once, used at the three sites");
  });

  it("decision 3, branch review M1: a heal that succeeded spends the failed-ensure flag in healClearedDesk, after `healed` is known and before the city is dropped", async () => {
    const fn = topLevelFunction(await code(), "healClearedDesk");
    assert.equal((fn.match(/widgetsEnsureFailed = false;/g) ?? []).length, 1, "one statement");
    assert.match(fn, /if \(healed\) widgetsEnsureFailed = false;\s*if \(healed\) await dropCityClearedElsewhere\(\);\s*rowOffsetStale = true;\s*return \{ state: result, healed, failed: !healed \};/, "under `healed` only: a failed heal keeps the flag");
    assert.ok(fn.indexOf("const healed =") < fn.indexOf("widgetsEnsureFailed = false;"), "after healed is known");
  });

  it("decision 3 and L0-28, run 64 decision 6: the one helper reads the focus BEFORE the change, runs it, then puts the focus on Edit grid without scrolling; the silent branch spends the flag and hides any persistent chip through it", async () => {
    const all = await code();
    const helper = topLevelFunction(all, "changeStatusKeepFocus");
    const read = helper.indexOf("const focusWasInStatus = statusLine.hasFocus();");
    const change = helper.indexOf("change();");
    const focus = helper.indexOf("focusWidgetTarget([EDIT_TILE_ID], { preventScroll: true });");
    assert.ok(read !== -1 && change !== -1 && focus !== -1, "all three statements exist");
    assert.ok(read < change && change < focus, "read the focus, change the chip, then move the focus");
    assert.match(helper, /if \(focusWasInStatus\) focusWidgetTarget/, "only a focus that was inside the chip moves");
    const silent = topLevelFunction(all, "applySilentHeal");
    assert.ok(silent.indexOf("widgetsEnsureFailed = false;") !== -1 && silent.indexOf("widgetsEnsureFailed = false;") < silent.indexOf("changeStatusKeepFocus("), "the flag is spent first");
    assert.match(silent, /changeStatusKeepFocus\(\(\) => \{ if \(statusLine\.persistentShown\(\)\) showDesktopStatus\(""\); \}\);/, "any persistent chip: the ensure chip and the Reload chip");
    const status = stripComments(await moduleSource("statusLine.js"));
    assert.match(status, /hasFocus: \(\) => Boolean\(desktopStatus\?\.contains\(document\.activeElement\)\),/);
    assert.match(status, /persistentShown: \(\) => desktopStatusPersistent,/);
    assert.doesNotMatch(silent, /focusWidgetTarget|document\.activeElement/, "no second copy of the focus logic");
  });

  it("run 64 decision 6 (row 185): a healthy re-read hides the Reload chip AFTER applyReadDesk (Edit grid is drawn; an equal state returns early and the chip still goes), by the chip flag alone, with its focus kept", async () => {
    const all = await code();
    const reread = topLevelFunction(all, "refreshDeskOnReturn");
    const apply = reread.indexOf("applyReadDesk(fresh);");
    const hide = reread.indexOf('if (statusLine.failureChipShown()) changeStatusKeepFocus(() => showDesktopStatus(""));');
    assert.ok(apply !== -1 && hide > apply, "the chip goes after applyReadDesk");
    assert.ok(hide < reread.indexOf("await healReadDesk(fresh)"), "in the healthy branch, before the heal branch");
    assert.equal((reread.match(/failureChipShown/g) ?? []).length, 1, "one use of the flag: only the Reload chip, never the ensure chip or the persistent flag");
    assert.doesNotMatch(applyReadDeskText(all), /layoutFailureChipShown|failureChipShown|showDesktopStatus|changeStatusKeepFocus/, "applyReadDesk itself is untouched");
    assert.match(topLevelFunction(all, "clearEnsureChipOnHealthyRead"), /if \(!hasEverySystemTile\(fresh\.items\)\) return;/, "the ensure chip keeps its own rule");
    const loud = topLevelFunction(all, "healReadDesk");
    assert.ok(loud.indexOf("showLayoutRestoreFailure();") < loud.indexOf("changeStatusKeepFocus("), "a failed heal returns before: the chip stays as on the base");
  });

  it("decision 3, 154 (4): a healthy re-read with every default tile spends the flag and hides the ensure chip BEFORE the equal-state check of applyReadDesk", async () => {
    const all = await code();
    const reread = topLevelFunction(all, "refreshDeskOnReturn");
    const clear = reread.indexOf("clearEnsureChipOnHealthyRead(fresh);");
    const apply = reread.indexOf("applyReadDesk(fresh);");
    assert.ok(clear !== -1 && clear < apply, "the clear precedes applyReadDesk (which returns on an equal state)");
    const fn = topLevelFunction(all, "clearEnsureChipOnHealthyRead");
    assert.match(fn, /if \(!hasEverySystemTile\(fresh\.items\)\) return;\s*widgetsEnsureFailed = false;\s*if \(ensureFailureShown\(\)\) showDesktopStatus\(""\);/);
    assert.match(all, /function ensureFailureShown\(\) \{ return statusLine\.persistentMessageIs\(ENSURE_FAILED_MESSAGE\); \}/);
    assert.match(stripComments(await moduleSource("statusLine.js")), /persistentMessageIs: \(text\) => desktopStatusPersistent && desktopStatus\?\.textContent === text,/);
    assert.doesNotMatch(applyReadDeskText(all), /widgetsEnsureFailed|hasEverySystemTile/, "applyReadDesk itself is untouched");
  });

  it("decision 4: the window leaves an unchanged line alone, and follows the replaced and gone branches of retryWeather, every render of the weather tiles and the end of a pause", async () => {
    const all = await code();
    const screen = await weather();
    const windows = stripComments(await windowsSource());
    assert.match(await weatherWindowSource(), /if \(line\.textContent !== text\) line\.textContent = text;/, "the only write is behind the comparison");
    const retry = topLevelFunction(screen, "retryWeather");
    assert.match(retry, /weatherLocation = null;\s*weatherLocationError = "";\s*clearTimeout\(weatherRetryTimer\);\s*if \(!automatic && !deps\.persistentShown\(\)\) showDesktopStatus\(""\);\s*syncCityShown\(\);\s*weatherOnlineMemory = null;/, "the gone branch");
    assert.match(retry, /if \(replaced\) \{\s*weatherResult = result;[\s\S]*?\}\s*if \(!failed\) weatherLocationError = "";\s*if \(replaced\) syncCityShown\(\);/, "the replaced branch");
    assert.match(topLevelFunction(windows, "syncCityShown"), /desktopShell\?\.update\(\);/);
    assert.match(topLevelFunction(all, "renderFavorites"), /windowsScreen\.syncWeatherWindow\(\);/);
    assert.match(topLevelFunction(screen, "endWeatherRetryCooldown"), /deps\.refreshWeatherWindow\(\);/);
    assert.match(all, /refreshWeatherWindow: \(\) => windowsScreen\.syncWeatherWindow\(\),/);
    assert.match(windows, /syncWeatherWindow: \(\) => weatherWindow\?\.sync\(\),/);
  });

  it("decision 4: a load at open that applies a city also syncs an open Edit weather dialog's city row", async () => {
    const start = topLevelFunction(await weather(), "startWeather");
    assert.match(start, /if \(result\.location\) \{\s*weatherLocation = result\.location;\s*weatherLocationError = "";\s*syncCityShown\(\);\s*\}\s*renderFavorites\(\);/);
  });
});

describe("run 59 task 5: the Add menu, the dialog press, the city field and the unreadable alert (docs/backlog-closeout.md decisions 10 to 13; AS-BC-10 to AS-BC-13)", () => {
  const code = async () => stripComments(await source());
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");

  it("decision 11: openDesktopDialog keeps the focus from a press on the card while a press is not taken (docs/confirmations.md decision 9), and from every press on the backdrop (docs/movable-windows.md decision 9)", async () => {
    const open = topLevelFunction(stripComments(await windowsSource()), "openDesktopDialog");
    assert.match(open, /const keepFocus = \(event\) => \{\s*if \(!busy\(\) && Date\.now\(\) - desktopDialogOpenedAt >= DIALOG_BACKDROP_GUARD_MS\) return;\s*const target = event\.target instanceof Element \? event\.target : null;\s*if \(target && !target\.closest\("input, button, label, select, textarea, a"\)\) event\.preventDefault\(\);\s*\};/);
    assert.match(open, /backdrop\.addEventListener\("mousedown", \(event\) => event\.preventDefault\(\)\);/);
    assert.match(open, /root\.addEventListener\("mousedown", keepFocus\);/);
    assert.equal((open.match(/DIALOG_BACKDROP_GUARD_MS/g) ?? []).length, 2, "the existing constant is used (the backdrop click guard and this one), no new one");
    // the backdrop's own click guard is as before; what the press does is the shell's to say
    assert.match(open, /backdrop\.addEventListener\("click", \(\) => \{\s*if \(Date\.now\(\) - desktopDialogOpenedAt < DIALOG_BACKDROP_GUARD_MS \|\| busy\(\)\) return;\s*desktopShell\.outside\(\);\s*\}\);/);
    assert.equal(`${await code()}\n${stripComments(await windowsSource())}\n${stripComments(await gridActionsSource())}`.split("const DIALOG_BACKDROP_GUARD_MS =").length, 2, "no second constant");
  });

  it("decision 13: the error of a window has a stable id, and the shell describes the control with it and takes it back", async () => {
    const shell = await read("windowShell.js");
    assert.match(shell, /error\.id = `window-error-\$\{entry\.step\.name\}`;/);
    assert.match(shell, /describeError\(fault\.control, other\.id, false\);\s*describeError\(fault\.control, line\.id, true\);/);
    assert.match(shell, /if \(described\) for \(const \{ id \} of \[note, error, writeError\]\) describeError\(described, id, false\);\s*described = null;\s*fault = null;/);
    assert.match(shell, /if \(control\) describeError\(\(described = control\), note\.id, true\);/, "a result describes its button too (docs/wide-windows.md AS-WDW-09)");
    assert.match(shell, /const ids = on \? \[errorId, \.\.\.own\] : own;/, "the error comes first, the control's own description stays");
    assert.match(shell, /else control\.removeAttribute\("aria-describedby"\);/);
  });

  it("decision 10: the screen's paragraph loses role and aria-live when the Reset grid dialog first opens; no module flag; the screen is still built with an assertive alert", async () => {
    const all = await code();
    const windows = stripComments(await windowsSource());
    const quiet = topLevelFunction(windows, "quietUnreadableAlert");
    assert.match(quiet, /favoritesRoot\?\.querySelector\(":scope > \.grid-unreadable > p"\);\s*message\?\.removeAttribute\("role"\);\s*message\?\.removeAttribute\("aria-live"\);/);
    assert.equal((`${all}\n${windows}`.match(/quietUnreadableAlert\(\)/g) ?? []).length, 2, "the definition and one call, from the Reset grid branch of openDesktopDialog");
    assert.match(topLevelFunction(windows, "openDesktopDialog"), /if \(dialog\.kind === "confirm-reset-grid"\) quietUnreadableAlert\(\);/);
    assert.doesNotMatch(`${all}\n${windows}`, /alertSpoken|unreadableAlert(?:Spoken|Done)|\b(?:let|var) \w*(?:[Uu]nreadable|[Rr]eset|[Ss]creen|[Gg]rid|[Qq]uiet|[Ss]poken|[Aa]nnounced)\w*[Aa]lert\w* = (?:false|true|0|1)\b|\b(?:let|var) \w*[Aa]lert\w*(?:Unreadable|Reset|Screen|Grid|Quiet|Spoken|Announced|Once|Done)\w* = (?:false|true|0|1)\b/, "no boolean or counter flag for the screen's alert (a node or a function named for the alert is not one)");
    assert.match(all, /block\.append\(createStatus\(UNREADABLE_GRID_MESSAGE, \{ error: true, live: "assertive", full: true \}\), reset\);/);
    assert.match(all, /favoritesRoot\.replaceChildren\(createStatus\(NEWER_WIDGETS_MESSAGE, \{ error: true, live: "assertive", full: true \}\)\);/, "the newer screen keeps its alert");
  });
});

describe("run 59 task 6: the 50/50 footer buttons may shrink and the dialog segments take a narrower padding at an enlarged font (docs/backlog-closeout.md decisions 8 and 9; AS-BC-14, AS-BC-15)", () => {
  const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
  const norm = (text) => text.replace(/\s+/g, " ").trim();
  const readCss = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const cssRules = (css) => [...stripCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: norm(m[1]), body: norm(m[2]), index: m.index }));
  const decls = (rule) => rule.body.split(";").map((d) => d.trim()).filter(Boolean);
  // The top-level block that starts with `header` (its text between the braces) and where it starts; exactly one such block.
  const mediaBlock = (css, header) => {
    const text = stripCss(css);
    const hits = [];
    for (let from = text.indexOf(header); from !== -1; from = text.indexOf(header, from + 1)) {
      let depth = 0;
      let end = -1;
      for (let i = text.indexOf("{", from); i < text.length; i += 1) {
        if (text[i] === "{") depth += 1;
        if (text[i] === "}" && --depth === 0) { end = i; break; }
      }
      assert.ok(end > -1, `${header} is unbalanced`);
      hits.push({ start: from, inner: text.slice(text.indexOf("{", from) + 1, end) });
    }
    assert.equal(hits.length, 1, `exactly one ${header} block`);
    return hits[0];
  };
  // A rule at the top level of the stylesheet (not inside an @media block): the selector compared whole, never by substring.
  const topRules = (css, selector) => {
    let text = stripCss(css);
    for (const m of [...text.matchAll(/@media[^{]*\{/g)].reverse()) {
      let depth = 0;
      let end = -1;
      for (let i = m.index + m[0].length - 1; i < text.length; i += 1) {
        if (text[i] === "{") depth += 1;
        if (text[i] === "}" && --depth === 0) { end = i; break; }
      }
      text = text.slice(0, m.index) + text.slice(end + 1);
    }
    return cssRules(text).filter((r) => r.selector === selector);
  };

  it("decision 8: the buttons of a window share the row: flex: 1 (the footer of the old dialogs is gone)", async () => {
    assert.doesNotMatch(await readCss("controls.css") + await readCss("surfaces.css"), /favorite-form__footer/);
    const own = topRules(await readCss("windows.css"), ".window-button");
    assert.equal(own.length, 1, "one window button rule");
    assert.ok(decls(own[0]).includes("flex: 1"));
  });

  it("decision 9 (run 62 Task 3): a (max-width: 14.4rem) block after the 451 px block with two rules, the segments' 1px and the chips' 4px, and nothing else in it", async () => {
    const css = await readCss("surfaces.css");
    const narrow = mediaBlock(css, "@media (max-width: 451px)");
    const enlarged = mediaBlock(css, "@media (max-width: 14.4rem)");
    assert.ok(enlarged.start > narrow.start, "the rem block comes after the 451 px block, so it wins at the same specificity");
    const rules = cssRules(enlarged.inner);
    assert.deepEqual(rules.map((r) => [r.selector, decls(r)]), [
      [".desktop-dialog .segmented__option", ["padding-inline: 1px"]],
      [".desktop-dialog .chip", ["padding-inline: 4px"]]
    ], "the side padding only: a font of 33 px and more makes 14.4rem wider than 451 px, and the vertical 4 px of the wide block must survive");
    assert.doesNotMatch(enlarged.inner, /padding:/, "no shorthand in the block");
    // the 451 px block: the segments' 5 px padding and no wrapping, and the chips' 8 px (docs/visual-language-controls.md decision 3, Ruling 14)
    const base = cssRules(narrow.inner).find((r) => r.selector === ".desktop-dialog .segmented__option");
    assert.deepEqual(decls(base), ["padding: 0 5px", "white-space: nowrap"]);
    const chip = cssRules(narrow.inner).filter((r) => r.selector === ".desktop-dialog .chip");
    assert.equal(chip.length, 1, "one chip rule in the 451 px block");
    assert.deepEqual(decls(chip[0]), ["padding-inline: 8px", "white-space: nowrap"], "8px at 451px, a label never wraps in a chip below it");
    assert.equal(cssRules(narrow.inner).length, 2, "the 451 px block has the segment's rule and the chip's rule");
  });

  it("decision 9 (run 62 Task 3): the chips and the segments take their side padding from the same two thresholds, with no .segmented--toggle override; the chip's 14px is the base rule", async () => {
    const css = await readCss("surfaces.css");
    assert.doesNotMatch(css, /segmented--toggle/);
    const padRules = cssRules(css).filter((r) => (r.selector.includes("segmented__option") || r.selector.includes(".chip")) && decls(r).some((d) => /^padding(?:-inline)?:/.test(d)));
    assert.deepEqual(padRules.map((r) => [r.selector, decls(r).find((d) => d.startsWith("padding"))]), [
      [".desktop-dialog .segmented__option", "padding: 0 5px"],
      [".desktop-dialog .chip", "padding-inline: 8px"],
      [".desktop-dialog .segmented__option", "padding-inline: 1px"],
      [".desktop-dialog .chip", "padding-inline: 4px"]
    ], "the padding rules of the dialogs' options, in source order: 5 and 8 px at 451 px, 1 and 4 px at 14.4rem");
    const controls = stripCss(await readCss("controls.css"));
    const chipRule = [...controls.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => norm(m[1]) === ".chip");
    assert.ok(chipRule, ".chip rule in controls.css");
    assert.match(norm(chipRule[2]), /padding: 4px var\(--control-padding-x-button\);/, "14px at the default width, 4px above and below a label that wraps");
  });
});

function applyReadDeskText(code) {
  return topLevelFunction(code, "applyReadDesk");
}

// docs/visual-language-foundation.md decision 7 (run 60, Task 5): a link whose colour source is not Auto makes no favicon read for colour.
describe("the Auto colour of a link (run 60, decision 7)", () => {

  it("refreshAutoAccent returns before any favicon read unless the item is Auto, then hands the decision to the service on the snapshot taken before the await (decision 4 of run 64)", async () => {
    const f = stripComments(topLevelFunction(await windowsSource(), "refreshAutoAccent"));
    const firstCheck = f.search(/!item \|\| item\.backgroundColorSource !== "auto"/);
    const snapshot = f.search(/const from = \{ url: item\.url, iconMode: item\.iconMode, customIconUrl: item\.customIconUrl \?\? null, emoji: item\.emoji \?\? null, iconUpload: item\.iconUpload \?\? null \};/);
    const read = f.indexOf("resolveAutoBackgroundColor(item)");
    const write = f.indexOf("widgetsService.writeAutoAccent(id, from, autoColor,");
    assert.ok(firstCheck > -1 && snapshot > -1 && read > -1 && write > -1, "the check, the snapshot, the read and the service call exist");
    assert.ok(firstCheck < snapshot && snapshot < read, "the source check and the snapshot stand before the favicon read");
    assert.ok(read < write, "the service call comes after the await of the colour");
    assert.match(f.slice(firstCheck, read), /return;/, "a link that is not Auto returns before the read");
    assert.equal(/updateFavorite/.test(f), false, "the late colour no longer goes through the general update");
    assert.equal(/current\.backgroundColorSource|gridState\(\)\?\.items\.find/.test(f.slice(read)), false, "the decision after the await is not made on the state of this tab");
  });

  it("refreshAutoAccent shows a written colour, does nothing for an equal one, and for a changed or deleted link re-reads the grid only in a visible tab", async () => {
    const f = stripComments(topLevelFunction(await windowsSource(), "refreshAutoAccent"));
    assert.match(f, /if \(result\.outcome === "written"\) \{\s*setGridState\(result\.state\);\s*renderFavorites\(\);\s*\} else if \(result\.outcome === "changed" && document\.visibilityState === "visible"\) \{\s*void refreshDeskOnReturn\(\);\s*\}/);
    assert.match(windowsDeps(await source()), /\n  setGridState: \(state\) => setGridState\(state\),\n/);
    assert.match(f, /\} catch \{/, "the silent catch stays");
    assert.equal((f.match(/renderFavorites\(\)/g) ?? []).length, 1, "the grid is drawn from this function only for a written colour (the returned state of another tab is never drawn here)");
    assert.equal((f.match(/refreshDeskOnReturn\(\)/g) ?? []).length, 1);
  });
});

describe("the page layers of the glow and the grain (run 61, decisions 3 and 4, AS-VLG-09, 13, 14)", () => {
  const rules = async () => cssRulesOf(await newtabCssText());
  const ruleFor = (list, selector) => list.filter((r) => r.selector === selector);

  it("html has no background of its own, so the body background still reaches the canvas under the layers (Ruling 7)", async () => {
    const list = await rules();
    for (const r of list.filter((x) => /(^|,\s*)html(,|$)/.test(x.selector) && !/::/.test(x.selector))) assert.doesNotMatch(r.body, /(^|[; ])background(-color|-image)?\s*:/, `${r.selector} { ${r.body} }`);
  });

  it("html::before and html::after are inert, fixed, full-window layers behind everything", async () => {
    const list = await rules();
    const both = ruleFor(list, "html::before, html::after").filter((r) => /content:/.test(r.body));
    assert.equal(both.length, 1, "one shared rule of the two layers");
    const body = both[0].body;
    assert.match(body, /content:\s*"";/);
    assert.match(body, /position:\s*fixed;/);
    assert.match(body, /inset:\s*0;/);
    assert.match(body, /z-index:\s*-1;/);
    assert.match(body, /pointer-events:\s*none;/);
  });

  it("the glow layer paints the glow image at the strength times the switch, the grain layer the noise tile through the mask at its strength times the switch", async () => {
    const list = await rules();
    const before = ruleFor(list, "html::before");
    const after = ruleFor(list, "html::after");
    assert.equal(before.length, 1);
    assert.equal(after.length, 1);
    assert.match(before[0].body, /background-image:\s*var\(--page-glow-image\);/);
    assert.match(before[0].body, /opacity:\s*calc\(var\(--page-glow-strength\) \* var\(--page-texture\)\);/);
    assert.match(after[0].body, /background-image:\s*var\(--page-grain-image\);/);
    assert.match(after[0].body, /background-repeat:\s*repeat;/);
    assert.match(after[0].body, /mask-image:\s*var\(--page-grain-mask\);/);
    assert.match(after[0].body, /-webkit-mask-image:\s*var\(--page-grain-mask\);\s*mask-image:\s*var\(--page-grain-mask\);/, "the prefixed mask comes first, for Chrome before 120");
    assert.match(after[0].body, /opacity:\s*calc\(var\(--page-grain-strength\) \* var\(--page-texture\)\);/);
  });

  it("neither layer has an animation, a transition, will-change, a blend mode, a filter or contain (the properties that make a full-window layer costly)", async () => {
    const list = await rules();
    for (const r of list.filter((x) => /html::(before|after)/.test(x.selector) && !/forced/.test(x.selector))) {
      if (r.body === "display: none;") continue; // the forced-colors rule below
      assert.doesNotMatch(r.body, /animation|transition|will-change|mix-blend-mode|filter|backdrop-filter|contain\s*:|isolation|transform/, `${r.selector} { ${r.body} }`);
    }
  });

  it("forced colors hide both layers, and no prefers-reduced-motion rule mentions them (nothing animates)", async () => {
    const css = stripCssComments(await newtabCssText());
    const forced = /@media \(forced-colors: active\) \{([\s\S]*?)\n\}/g;
    const blocks = [...css.matchAll(forced)].map((m) => m[1].replace(/\s+/g, " "));
    assert.ok(blocks.some((b) => /html::before,\s*html::after \{ display: none; \}/.test(b)), blocks.join(" | "));
    for (const m of css.matchAll(/@media \(prefers-reduced-motion[^)]*\) \{([\s\S]*?)\n\}/g)) assert.doesNotMatch(m[1], /html::(before|after)/);
  });

  it("the layers read only tokens: no colour, image or address is written in newtab.css for them", async () => {
    const list = await rules();
    for (const r of list.filter((x) => /html::(before|after)/.test(x.selector))) assert.doesNotMatch(r.body, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|url\(|gradient\(/i, `${r.selector} { ${r.body} }`);
  });
});

describe("run 65 Task 1: the wallpaper layers, the wizard card and the page moment (docs/visual-language-moments.md decision 1, AS-VLM-01 to 07, 17, 19, 20)", () => {
  const rules = async () => cssRulesOf(await newtabCssText());
  const surfaces = () => readFile(new URL("../src/surfaces.css", import.meta.url), "utf8");
  const ruleFor = (list, selector) => list.filter((r) => r.selector === selector);

  it("body::before and body::after are inert, fixed, full-window layers behind everything that start at opacity 0", async () => {
    const list = await rules();
    const both = ruleFor(list, "body::before, body::after").filter((r) => /position:/.test(r.body));
    assert.equal(both.length, 1, "one shared rule of the two layers");
    const exists = ruleFor(list, "html[data-page-moment] body::before, html[data-page-moment] body::after, html[data-page-fade] body::before, html[data-page-fade] body::after");
    assert.equal(exists.length, 1, "the boxes exist only on a page that has had a moment");
    assert.match(exists[0].body, /^content: "";$/);
    assert.doesNotMatch(both[0].body, /content:/, "an ordinary page has no box for the layers");
    for (const re of [/position:\s*fixed;/, /inset:\s*0;/, /z-index:\s*-1;/, /pointer-events:\s*none;/, /opacity:\s*0;/]) assert.match(both[0].body, re);
  });

  it("the wallpaper layer paints --page-wallpaper-image and the grain layer --page-grain-image with no mask; each is at its strength times the switch only under data-page-moment", async () => {
    const list = await rules();
    const before = ruleFor(list, "body::before");
    const after = ruleFor(list, "body::after");
    assert.equal(before.length, 1);
    assert.equal(after.length, 1);
    assert.match(before[0].body, /background-image:\s*var\(--page-wallpaper-image\);/);
    assert.match(after[0].body, /background-image:\s*var\(--page-grain-image\);/);
    assert.doesNotMatch(after[0].body, /mask/, "the wallpaper's grain has no mask (decision 1)");
    assert.match(ruleFor(list, "html[data-page-moment] body::before")[0]?.body ?? "", /opacity:\s*calc\(var\(--page-wallpaper-strength\) \* var\(--page-texture\)\);/);
    assert.match(ruleFor(list, "html[data-page-moment] body::after")[0]?.body ?? "", /opacity:\s*calc\(var\(--page-wallpaper-grain-strength\) \* var\(--page-texture\)\);/);
  });

  it("with the attribute the glow's two layers go to 0", async () => {
    const rule = ruleFor(await rules(), "html[data-page-moment]::before, html[data-page-moment]::after");
    assert.equal(rule.length, 1);
    assert.match(rule[0].body, /opacity:\s*0;/);
  });

  it("the transition of opacity lives only under html[data-page-fade] and only where motion is allowed, on all four layers; no bare layer rule has one", async () => {
    const css = stripCssComments(await newtabCssText());
    const block = /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/g;
    const found = [...css.matchAll(block)].flatMap((m) => cssRulesOf(m[1])).filter((r) => /page-fade/.test(r.selector));
    assert.equal(found.length, 1, "one rule of the fade");
    assert.equal(found[0].selector, "html[data-page-fade]::before, html[data-page-fade]::after, html[data-page-fade] body::before, html[data-page-fade] body::after");
    assert.match(found[0].body, /^transition:\s*opacity var\(--page-wallpaper-fade\);$/);
    // a change of the theme turns the fade off, on these layers too (docs/app-theme.md decision 7)
    const off = "html[data-theme-switch]::before, html[data-theme-switch]::after, html[data-theme-switch] *, html[data-theme-switch] *::before, html[data-theme-switch] *::after { transition: none !important; }";
    const r0 = (x) => `${x.selector} { ${x.body} }`;
    assert.equal(cssRulesOf(css).filter((x) => r0(x) === off).length, 1, "the rule that turns it off");
    for (const r of cssRulesOf(css).filter((x) => /(html|body)(\[[^\]]*\])*::(before|after)/.test(x.selector) && !/page-fade/.test(x.selector) && r0(x) !== off)) assert.doesNotMatch(r.body, /transition|animation/, `${r.selector} { ${r.body} }`);
  });

  it("no rule of the four layers uses a filter, a backdrop filter, a blend mode, will-change, contain or a transform (AS-VLM-17)", async () => {
    for (const r of (await rules()).filter((x) => /(html|body)(\[[^\]]*\])*(\s+body)?::(before|after)/.test(x.selector))) assert.doesNotMatch(r.body, /filter|mix-blend-mode|will-change|contain\s*:|isolation|transform/, `${r.selector} { ${r.body} }`);
  });

  it("forced colors do not draw the two wallpaper layers, in a rule of their own next to the glow's (which stays as it is)", async () => {
    const css = stripCssComments(await newtabCssText());
    const blocks = [...css.matchAll(/@media \(forced-colors: active\) \{([\s\S]*?)\n\}/g)].map((m) => m[1].replace(/\s+/g, " "));
    assert.ok(blocks.some((b) => /body::before,\s*body::after \{ display: none; \}/.test(b)), blocks.join(" | "));
    assert.ok(blocks.some((b) => /html::before,\s*html::after \{ display: none; \}/.test(b)), "the glow's rule stays");
  });

  it("the layers read only tokens", async () => {
    for (const r of (await rules()).filter((x) => /body(\s*)::(before|after)|body::(before|after)/.test(x.selector))) assert.doesNotMatch(r.body, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|url\(|gradient\(/i, `${r.selector} { ${r.body} }`);
  });

  it("the unreadable message is written in --color-text, not in the danger red (Ruling 5)", async () => {
    const rule = ruleFor(await rules(), ".grid-unreadable > .status--error");
    assert.equal(rule.length, 1);
    assert.match(rule[0].body, /color:\s*var\(--color-text\);/);
  });

  it("only the wizard's backdrop is transparent and only its card has a transparent edge and the moment shadow; more contrast gives both back the ordinary look", async () => {
    const text = stripCssComments(await surfaces());
    const list = cssRulesOf(text);
    assert.match(ruleFor(list, ".desktop-backdrop")[0].body, /background:\s*var\(--surface-backdrop\);/, "every other window keeps black 50 %");
    const backdrop = ruleFor(list, ".onboarding-wizard__backdrop");
    assert.doesNotMatch(backdrop[0].body, /background/, "no fill: transparent");
    assert.equal(backdrop.length, 2, "one rule and one inside the contrast media query");
    const card = ruleFor(list, ".onboarding-wizard > .window.window");
    assert.equal(card.length, 2);
    assert.match(card[0].body, /border-color:\s*transparent;/);
    assert.match(card[0].body, /box-shadow:\s*var\(--shadow-moment\);/);
    const more = /@media \(prefers-contrast: more\) \{\s*\.onboarding-wizard__backdrop([\s\S]*?)\n\}/.exec(text)?.[1] ?? "";
    assert.match(more, /^ \{ background: var\(--surface-backdrop\); \}/);
    assert.match(more, /\.onboarding-wizard > \.window\.window \{[^}]*border-color: var\(--border\);[^}]*box-shadow: var\(--shadow-modal\);/);
  });

  it("one function decides the page moment from what is drawn, sets the attribute and the fade attribute, and is called after every outcome of renderDesktop and when the wizard opens and closes", async () => {
    const code = stripComments(await source());
    const wizard = stripComments(await firstRunSource());
    assert.equal((code.match(/function syncPageMoment\(/g) ?? []).length, 1);
    const fn = topLevelFunction(code, "syncPageMoment");
    assert.match(fn, /dataset\.pageMoment/);
    assert.match(fn, /dataset\.pageFade = ""/);
    assert.equal((code.match(/dataset\.pageFade/g) ?? []).length, 1, "the fade attribute is set in one place");
    assert.equal((code.match(/dataset\.pageMoment/g) ?? []).length >= 2, true);
    const render = topLevelFunction(code, "renderDesktop");
    assert.ok((render.match(/syncPageMoment\(/g) ?? []).length >= 4, "the three early returns and the end of the grid");
    assert.match(topLevelFunction(wizard, "showOnboardingWizard"), /syncPageMoment\(\)/);
    // the wizard is removed first and both closing paths draw the grid afterwards, so the moment is chosen by that render and never by the hide itself
    assert.doesNotMatch(topLevelFunction(wizard, "hideOnboardingWizard"), /syncPageMoment\(/);
    assert.match(topLevelFunction(wizard, "closeOnboardingWizard"), /hideOnboardingWizard\(options\);\s*setFavoritesBusy\(false\);\s*renderFavorites\(\);/, "the grid is rendered right after the hide");
    assert.equal(code.split("hideOnboardingWizard(").length - 1, 0);
    assert.doesNotMatch(wizard, /dataset\.pageFade|dataset\.pageMoment/);
    assert.equal(wizard.split("hideOnboardingWizard(").length - 1, 2, "the definition and closeOnboardingWizard: there is no other way to close it");
  });

  it("the moment is never chosen from the screens of a newer version and of a failed read, and the first state of the page is taken without the fade attribute", async () => {
    const fn = topLevelFunction(stripComments(await source()), "syncPageMoment");
    assert.match(fn, /else if \(widgetsNewer\) next = null;/);
    assert.match(fn, /else if \(widgetsUnreadable\) next = "unreadable"/);
    assert.match(fn, /"wizard"/);
    assert.match(fn, /"empty"/);
    assert.match(fn, /pageMomentTaken/, "a flag that the first state was taken");
  });
});


// Run 62, Task 1 (docs/visual-language-controls.md decisions 1, 7 and 13; AS-VLC-01, 02, 03, 23): capsule buttons, the edge of each variant on hover, the busy cursor.
describe("run 62 Task 1: capsule buttons and `cursor: wait` only while busy", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const rulesOf = async (name) => cssRulesOf(await read(name));
  const decl = (rule, prop) => rule.body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1].trim();

  it(".button is a capsule: border-radius var(--radius-pill), and its height, padding, weight and gap are the ones of the base (AS-VLC-01)", async () => {
    const button = (await rulesOf("controls.css")).find((r) => r.selector === ".button");
    assert.ok(button, ".button rule");
    assert.equal(decl(button, "border-radius"), "var(--radius-pill)");
    assert.equal(decl(button, "min-height"), "var(--control-height)");
    assert.equal(decl(button, "padding"), "0 var(--control-padding-x-button)");
    assert.equal(decl(button, "font-weight"), "var(--font-weight-control)");
    assert.equal(decl(button, "gap"), "var(--control-gap-icon)");
    assert.equal(decl(button, "border"), "var(--control-border-width) solid var(--control-edge)");
  });

  it("the fields, the icon button and the rows keep the 14px radius: only .button became a capsule (decision 4)", async () => {
    const all = [...(await rulesOf("controls.css")), ...(await rulesOf("surfaces.css"))];
    all.push(...(await rulesOf("windows.css")));
    for (const selector of [".favorite-input", ".favorite-color-input", ".icon-button", ".add-menu__item", ".row-group"]) {
      const rule = all.find((r) => r.selector === selector && /border-radius:/.test(r.body));
      assert.ok(rule, selector);
      assert.equal(decl(rule, "border-radius"), "var(--radius-control)", selector);
    }
  });

  it("hover and pressed: a secondary button changes the fill and never the edge; the old primary-coloured hover edge is gone (AS-VLC-02)", async () => {
    const all = await rulesOf("controls.css");
    const by = (selector) => all.find((r) => r.selector.split(",").map((x) => x.trim()).includes(selector));
    const hover = by(".button:hover:not(:disabled)");
    const active = by(".button:active:not(:disabled)");
    assert.ok(hover, "hover rule");
    assert.ok(active, "pressed rule");
    assert.equal(decl(hover, "background"), "var(--soft-fill-strong)");
    assert.equal(decl(active, "background"), "var(--chip-fill-included-hover)");
    for (const rule of [hover, active]) assert.equal(decl(rule, "border-color"), undefined, `${rule.selector} sets no edge: the variant's own edge stays`);
    for (const state of ["hover", "active"]) {
      const primary = by(`.button--primary:${state}:not(:disabled)`);
      assert.ok(primary, `primary ${state} rule`);
      assert.equal(decl(primary, "background"), "var(--primary-hover)");
      assert.equal(decl(primary, "border-color"), "var(--primary-hover)");
    }
    // no rule of the stylesheets that mentions a button in :hover or :active gives a non-primary button the primary edge
    const bad = all.filter((r) => /\.button(?!--primary)\b[^,]*:(hover|active)/.test(r.selector) && /border-color:\s*var\(--primary\)/.test(r.body)).map((r) => r.selector);
    assert.deepEqual(bad, []);
    const order = all.map((r) => r.selector);
    assert.ok(order.indexOf(".button:active:not(:disabled)") > order.indexOf(".button:hover:not(:disabled)"), "pressed after hover (same specificity: order decides)");
    assert.ok(all.indexOf(by(".button--primary:hover:not(:disabled)")) > all.indexOf(hover), "primary after the shared rule");
    assert.doesNotMatch(stripCssComments(await read("controls.css")), /\.button[^{}]*\{[^}]*transition/, "no transition on a button");
  });

  it("`.button:disabled` shows the ordinary arrow and keeps the disabled opacity; no rule gives a disabled button `cursor: wait` (AS-VLC-03)", async () => {
    const controls = await rulesOf("controls.css");
    const disabled = controls.find((r) => r.selector === ".button:disabled");
    assert.ok(disabled, ".button:disabled");
    assert.equal(decl(disabled, "cursor"), "default");
    assert.equal(decl(disabled, "opacity"), "var(--control-disabled-opacity)");
    const waiting = [...controls, ...(await rulesOf("surfaces.css")), ...(await rulesOf("newtab.css"))]
      .filter((r) => /(^|[\s,>])\.button\b[^,{]*:disabled/.test(r.selector) && /cursor:\s*wait/.test(r.body)).map((r) => r.selector);
    assert.deepEqual(waiting, [], "a busy window shows the cursor itself, over everything in it");
  });

  it("the busy container shows `cursor: wait` and takes the pointer events of its disabled controls: the windows of the shell and the desktop dialog (decision 7)", async () => {
    const css = stripCssComments(await read("surfaces.css")).replace(/\s+/g, " ");
    assert.match(css, /\.desktop-dialog\[aria-busy="true"\] \{ cursor: wait; \}/);
    assert.match(css, /\.desktop-dialog\[aria-busy="true"\] :disabled \{ pointer-events: none; \}/);
    const windows = stripCssComments(await read("windows.css")).replace(/\s+/g, " ");
    assert.match(windows, /\.window\[aria-busy="true"\], \.window\[aria-busy="true"\] \* \{ cursor: wait; \}/);
    assert.match(windows, /\.window-button\[aria-busy="true"\] \{ cursor: wait; \}/);
  });

  it("while the location answer is awaited the working row keeps the busy cursor by a rule of its own; the card is not aria-busy", async () => {
    const rules = await rulesOf("surfaces.css");
    const working = rules.find((r) => r.selector.split(",").map((x) => x.trim()).includes(".city-picker .row[data-working]") && decl(r, "cursor"));
    assert.ok(working, "a cursor rule of the working row");
    assert.equal(decl(working, "cursor"), "wait");
    assert.doesNotMatch(await read("cityPicker.js"), /aria-busy/);
  });

  it("a confirmation sets aria-busy while it writes, through the look of the link window; Edit weather does not disable a button for a write", async () => {
    const code = await source();
    assert.match(await readFile(new URL("../src/confirmWindows.js", import.meta.url), "utf8"), /const end = startWriting\(root, screen, button, working\);/);
    for (const text of [code, await windowsSource(), await gridActionsSource()]) assert.equal((text.match(/(?:desktopDialogRoot|dialogRoot\(\))\??\.setAttribute\("aria-busy"/g) ?? []).length, 0, "no other place sets it on a dialog");
  });

  it(".row[aria-disabled] and .icon-button:disabled keep cursor default", async () => {
    const all = [...(await rulesOf("controls.css")), ...(await rulesOf("windows.css"))];
    for (const selector of ['.row[aria-disabled="true"]', ".icon-button:disabled"]) {
      const rule = all.find((r) => r.selector === selector);
      assert.ok(rule, selector);
      assert.equal(decl(rule, "cursor"), "default", selector);
    }
  });
});

// Run 62, Task 2 (docs/visual-language-controls.md decision 2, AS-VLC-04, 05): the segmented control is a capsule track with a thumb. Every pin reads the CSS WITHOUT comments and
// finds a rule by its whole selector LIST, so a selector group that still carries an old look (`a, b { ... }`) is found too.
describe("run 62 Task 2: the capsule track and its thumb (AS-VLC-04, AS-VLC-05)", () => {
  const srcCss = async (name) => stripCssComments(await readFile(new URL(`../src/${name}`, import.meta.url), "utf8"));
  const rulesIn = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1].split(",").map((x) => x.trim().replace(/\s+/g, " ")), body: m[2].replace(/\s+/g, " ").trim() }));
  const ruleWith = (rules, selector) => rules.filter((r) => r.selectors.includes(selector));
  const decls = (rule) => rule.body.split(";").map((d) => d.trim()).filter(Boolean);
  const declOf = (rule, prop) => decls(rule).find((d) => d.startsWith(`${prop}:`))?.slice(prop.length + 1).trim();

  it("the track: a pill, the --segment-track fill, a 1px --control-edge border, overflow hidden, 40px high", async () => {
    const controls = rulesIn(await srcCss("controls.css"));
    const [track] = ruleWith(controls, ".segmented");
    assert.ok(track, ".segmented rule");
    assert.equal(declOf(track, "border-radius"), "var(--radius-pill)");
    assert.equal(declOf(track, "background"), "var(--segment-track)");
    assert.equal(declOf(track, "border"), "var(--control-border-width) solid var(--control-edge)");
    assert.equal(declOf(track, "overflow"), "hidden");
    assert.equal(declOf(track, "min-height"), "var(--control-height)");
    assert.equal(declOf(track, "--segment-thumb-inset"), "3px", "the inset is a length written once, here");
    assert.equal((await srcCss("controls.css")).split("--segment-thumb-inset:").length - 1, 1, "declared once");
  });

  it("no divider: no option and no rule of the group sets a border-right, and the last-child rule is gone", async () => {
    const all = [...rulesIn(await srcCss("controls.css")), ...rulesIn(await srcCss("surfaces.css"))].filter((r) => r.selectors.some((s) => s.includes("segmented__option")));
    assert.ok(all.length > 5);
    assert.deepEqual(all.filter((r) => decls(r).some((d) => /^border-(right|left|inline(-start|-end)?)(-color|-width|-style)?:/.test(d))).map((r) => r.selectors.join(",")), [], "no divider declaration on an option");
    assert.deepEqual(all.filter((r) => r.selectors.some((s) => /segmented__option(:has\([^)]*\)|:[a-z-]+)*::after$/.test(s))).map((r) => r.selectors.join(",")), [], "no ::after pseudo-element on an option (it could draw a divider)");
    assert.deepEqual(all.filter((r) => r.selectors.some((s) => s.endsWith(":last-child"))).map((r) => r.selectors.join(",")), [], "no :last-child rule on an option");
  });

  it("the selected option: --text colour, weight --font-weight-control, and no fill of its own (the thumb is the fill)", async () => {
    const all = [...rulesIn(await srcCss("controls.css")), ...rulesIn(await srcCss("surfaces.css"))];
    const checked = all.filter((r) => r.selectors.includes(".segmented__option:has(input:checked)"));
    assert.equal(checked.length, 1, "one rule of the selected option, in controls.css");
    assert.equal(declOf(checked[0], "color"), "var(--text)");
    assert.equal(declOf(checked[0], "font-weight"), "var(--font-weight-control)");
    assert.equal(declOf(checked[0], "background"), undefined);
    assert.equal(declOf(checked[0], "box-shadow"), undefined);
    const dropMedia = (css, header) => { let out = css; for (let i = out.indexOf(header); i >= 0; i = out.indexOf(header)) { let d = 0; let j = out.indexOf("{", i); for (; j < out.length; j += 1) { if (out[j] === "{") d += 1; else if (out[j] === "}" && --d === 0) break; } out = out.slice(0, i) + out.slice(j + 1); } return out; };
    const outsideForced = [...rulesIn(dropMedia(await srcCss("controls.css"), "@media (forced-colors")), ...rulesIn(dropMedia(await srcCss("surfaces.css"), "@media (forced-colors"))];
    const dialogScoped = outsideForced.filter((r) => r.selectors.some((s) => s.startsWith(".desktop-dialog .segmented__option:has(input:checked)") && !s.includes("::before")));
    const forced = (await srcCss("surfaces.css")).match(/@media \(forced-colors: active\) \{[^@]*?\.desktop-dialog \.segmented__option:has\(input:checked\) \{[^}]*\}/);
    assert.ok(forced, "the forced-colors rule of the selected option");
    assert.equal(dialogScoped.filter((r) => decls(r).some((d) => /^(background|box-shadow):/.test(d))).length, 0, "no dialog-only fill or ring outside the forced-colors blocks: the old direction B block is gone");
    assert.doesNotMatch(await srcCss("surfaces.css"), /soft-fill-strong\)?;\s*color: var\(--text\);\s*font-weight/, "no direction B rule");
  });

  it("the thumb: ::before of the selected option, inset by the one length, pill, --segment-thumb fill, 1px --control-edge-selected border, --shadow-thumb, no transition", async () => {
    const controls = rulesIn(await srcCss("controls.css"));
    const [thumb] = ruleWith(controls, ".segmented__option:has(input:checked)::before");
    assert.ok(thumb, "the thumb rule");
    assert.equal(declOf(thumb, "content"), '""');
    assert.equal(declOf(thumb, "position"), "absolute");
    assert.equal(declOf(thumb, "inset"), "var(--segment-thumb-inset)");
    assert.equal(declOf(thumb, "border-radius"), "var(--radius-pill)");
    assert.equal(declOf(thumb, "background"), "var(--segment-thumb)");
    assert.equal(declOf(thumb, "border"), "1px solid var(--control-edge-selected)");
    assert.equal(declOf(thumb, "box-shadow"), "var(--shadow-thumb)");
    assert.equal(declOf(thumb, "pointer-events"), "none", "the whole option stays the hit target");
    const everything = [...rulesIn(await srcCss("controls.css")), ...rulesIn(await srcCss("surfaces.css"))].filter((r) => r.selectors.some((s) => s.includes("segmented")));
    assert.deepEqual(everything.filter((r) => decls(r).some((d) => /^(transition|animation)/.test(d))).map((r) => r.selectors.join(",")), [], "no transition or animation on the group, the options or the thumb (Ruling 3)");
  });

  it("the label is above the thumb (positioned, z-index 1); an unselected option takes --text on hover; the option is positioned for the thumb", async () => {
    const controls = rulesIn(await srcCss("controls.css"));
    const [label] = ruleWith(controls, ".segmented__label");
    assert.equal(declOf(label, "position"), "relative");
    assert.equal(declOf(label, "z-index"), "1");
    const [hover] = ruleWith(controls, ".segmented__option:hover");
    assert.ok(hover, "the hover rule");
    assert.equal(declOf(hover, "color"), "var(--text)");
    assert.equal(declOf(ruleWith(controls, ".segmented__option")[0], "position"), "relative");
  });

  it("forced colors: the selected option is Highlight on HighlightText and the thumb is not drawn", async () => {
    const css = await srcCss("surfaces.css");
    const from = css.lastIndexOf("@media (forced-colors: active) {", css.indexOf(".desktop-dialog .segmented__option:has(input:checked) {"));
    assert.ok(from >= 0, "the forced-colors block that holds .desktop-dialog .segmented__option:has(input:checked)");
    let depth = 0;
    let end = css.indexOf("{", from);
    for (; end < css.length; end += 1) { if (css[end] === "{") depth += 1; else if (css[end] === "}" && --depth === 0) break; }
    const block = css.slice(from, end + 1); // this @media block only, not the rest of the file
    assert.match(block, /\.desktop-dialog \.segmented__option:has\(input:checked\) \{\s*forced-color-adjust: none;\s*background: Highlight;\s*color: HighlightText;\s*\}/);
    assert.match(block, /\.desktop-dialog \.segmented__option:has\(input:checked\)::before \{\s*display: none;\s*\}/);
  });
});

// Run 62, Task 3 (docs/visual-language-controls.md decision 3, AS-VLC-07, AS-VLC-08): the `On tile` row is two chips. Every pin reads the CSS WITHOUT comments and finds a rule by its
// whole selector LIST, so a selector group that still carries an old look is found too. The forced-colors blocks are cut out by brace balance.
describe("run 62 Task 3: the chip group and the chip (AS-VLC-07, AS-VLC-08)", () => {
  const srcCss = async (name) => stripCssComments(await readFile(new URL(`../src/${name}`, import.meta.url), "utf8"));
  const rulesIn = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1].split(",").map((x) => x.trim().replace(/\s+/g, " ")), body: m[2].replace(/\s+/g, " ").trim() }));
  const ruleWith = (rules, selector) => rules.filter((r) => r.selectors.includes(selector));
  const decls = (rule) => rule.body.split(";").map((d) => d.trim()).filter(Boolean);
  const declOf = (rule, prop) => decls(rule).find((d) => d.startsWith(`${prop}:`))?.slice(prop.length + 1).trim();
  const dropMedia = (css, header) => { let out = css; for (let i = out.indexOf(header); i >= 0; i = out.indexOf(header)) { let d = 0; let j = out.indexOf("{", i); for (; j < out.length; j += 1) { if (out[j] === "{") d += 1; else if (out[j] === "}" && --d === 0) break; } out = out.slice(0, i) + out.slice(j + 1); } return out; };
  const mediaInner = (css, header) => { const i = css.indexOf(header); assert.ok(i >= 0, header); let d = 0; let j = css.indexOf("{", i); const open = j; for (; j < css.length; j += 1) { if (css[j] === "{") d += 1; else if (css[j] === "}" && --d === 0) break; } return css.slice(open + 1, j); };

  it("the group is a flex row with the 8px footer gap and each chip takes an equal share", async () => {
    const controls = rulesIn(await srcCss("controls.css"));
    const [group] = ruleWith(controls, ".chip-group");
    assert.ok(group, ".chip-group rule");
    assert.equal(declOf(group, "display"), "flex");
    assert.equal(declOf(group, "gap"), "var(--form-footer-gap)");
  });

  it(".chip: a capsule of --control-height with a 1px --control-edge border on the soft fill, muted text, equal share (flex 1, min-width 0), 14px side padding, 4px above and below, weight 400, no transition", async () => {
    const [chip] = ruleWith(rulesIn(await srcCss("controls.css")), ".chip");
    assert.ok(chip, ".chip rule");
    assert.equal(declOf(chip, "border-radius"), "var(--radius-pill)");
    assert.equal(declOf(chip, "border"), "var(--control-border-width) solid var(--control-edge)");
    assert.equal(declOf(chip, "min-height"), "var(--control-height)");
    assert.equal(declOf(chip, "box-sizing"), "border-box");
    assert.equal(declOf(chip, "flex"), "1");
    assert.equal(declOf(chip, "min-width"), "0");
    assert.equal(declOf(chip, "padding"), "4px var(--control-padding-x-button)");
    assert.equal(declOf(chip, "background"), "var(--soft-fill)");
    assert.equal(declOf(chip, "color"), "var(--muted)");
    assert.equal(declOf(chip, "cursor"), "pointer");
    assert.equal(declOf(chip, "font-weight"), undefined, "an excluded chip is the regular weight");
    const both = [...rulesIn(await srcCss("controls.css")), ...rulesIn(await srcCss("surfaces.css"))].filter((r) => r.selectors.some((s) => s.includes(".chip")));
    assert.deepEqual(both.filter((r) => decls(r).some((d) => /^(transition|animation)/.test(d))).map((r) => r.selectors.join(",")), [], "no transition or animation on a chip");
  });

  it("an included chip (:has(input:checked)) is soft: --soft-fill-strong fill, --control-edge-selected border, --text text, weight --font-weight-control; its hover is --chip-fill-included-hover and nothing else, an excluded chip's hover is --soft-fill-strong with --text (docs/visual-style-fill.md decision 2)", async () => {
    const controls = rulesIn(await srcCss("controls.css"));
    const whole = (selector) => controls.filter((r) => r.selectors.join(", ") === selector); // a `:is()` list holds a comma
    const [on] = whole('.chip:is(:has(input:checked), [aria-pressed="true"])');
    assert.ok(on, "the included rule");
    assert.equal(declOf(on, "border-color"), "var(--control-edge-selected)");
    assert.equal(declOf(on, "background"), "var(--soft-fill-strong)");
    assert.equal(declOf(on, "color"), "var(--text)");
    assert.equal(declOf(on, "font-weight"), "var(--font-weight-control)");
    for (const rule of controls.filter((r) => r.selectors.some((x) => x.includes(".chip")))) {
      assert.doesNotMatch(decls(rule).join(";"), /--primary/, `${rule.selectors.join(",")}: an included chip no longer takes the main button's colours`);
    }
    const [hover] = ruleWith(controls, ".chip:hover");
    assert.equal(declOf(hover, "background"), "var(--soft-fill-strong)");
    assert.equal(declOf(hover, "color"), "var(--text)");
    const [onHover] = whole('.chip:is(:has(input:checked), [aria-pressed="true"]):hover');
    assert.ok(onHover, "the hover rule of an included chip exists (without it the included chip would keep its rest fill on hover)");
    assert.equal(declOf(onHover, "background"), "var(--chip-fill-included-hover)");
    assert.deepEqual(decls(onHover), ["background: var(--chip-fill-included-hover)"], "edge and text stay as at rest: the hover rule changes the fill only");
  });

  it("the checkbox is visually hidden but not removed (the whole chip is the hit target), and the label keeps the bold-face reserve and sits above nothing (the shared .segmented__label)", async () => {
    const controls = rulesIn(await srcCss("controls.css"));
    const hidden = controls.find((r) => r.selectors.includes(".chip input"));
    assert.ok(hidden, "the hidden-input rule names .chip input");
    assert.equal(declOf(hidden, "position"), "absolute");
    assert.equal(declOf(hidden, "width"), "1px");
    assert.equal(declOf(hidden, "clip"), "rect(0, 0, 0, 0)");
    assert.equal(declOf(ruleWith(controls, ".chip")[0], "position"), "relative");
    // the bold-face reserve: the shared rule outside the nowrap block, hidden, bold, fed by data-text, with no alternative text
    const css = await srcCss("controls.css");
    const reserveRules = rulesIn(mediaInner(css, "@media not all and (max-width: 451px)")).filter((r) => r.selectors.includes(".segmented__label::after"));
    assert.equal(reserveRules.length, 1, "one reserve rule, inside the complement of the nowrap query");
    const reserve = reserveRules[0];
    assert.deepEqual(decls(reserve).filter((d) => d.startsWith("content:")), ["content: attr(data-text)", 'content: attr(data-text) / ""'], "the fallback first, then the form with an empty alternative text");
    assert.equal(declOf(reserve, "visibility"), "hidden");
    assert.equal(declOf(reserve, "font-weight"), "var(--font-weight-control)");
    assert.equal(declOf(reserve, "grid-area"), "1 / 1");
    assert.equal(declOf(reserve, "padding-inline-start"), "var(--glyph-room, 0)");
  });

  it("the padding steps: 8px and no wrapping in the 451px block, 4px in the 14.4rem block, both for .desktop-dialog .chip", async () => {
    const css = await srcCss("surfaces.css");
    const narrow = rulesIn(mediaInner(css, "@media (max-width: 451px)")).find((r) => r.selectors.includes(".desktop-dialog .chip"));
    assert.deepEqual(decls(narrow), ["padding-inline: 8px", "white-space: nowrap"]);
    const enlarged = rulesIn(mediaInner(css, "@media (max-width: 14.4rem)")).find((r) => r.selectors.includes(".desktop-dialog .chip"));
    assert.deepEqual(decls(enlarged), ["padding-inline: 4px"]);
  });

  it("forced colors: an included chip is Highlight on HighlightText with forced-color-adjust none, and its focus outline is CanvasText (the transparent outline would stay transparent under none)", async () => {
    const css = await srcCss("surfaces.css");
    const blocks = [...css.matchAll(/@media \(forced-colors: active\) \{/g)].map((m) => mediaInner(css.slice(m.index), "@media (forced-colors: active) {"));
    const chipBlock = blocks.find((b) => b.includes(".desktop-dialog .chip:has(input:checked)"));
    assert.ok(chipBlock, "a forced-colors block with the included chip");
    const rules = rulesIn(chipBlock);
    const [on] = ruleWith(rules, ".desktop-dialog .chip:has(input:checked)");
    assert.equal(declOf(on, "forced-color-adjust"), "none");
    assert.equal(declOf(on, "background"), "Highlight");
    assert.equal(declOf(on, "border-color"), "Highlight");
    assert.equal(declOf(on, "color"), "HighlightText");
    const [ring] = ruleWith(rules, ".desktop-dialog .chip:has(input:checked):has(input:focus-visible)");
    assert.equal(declOf(ring, "outline-color"), "CanvasText");
    const outside = rulesIn(dropMedia(css, "@media (forced-colors"));
    assert.deepEqual(outside.filter((r) => r.selectors.some((s) => s.includes(".chip")) && decls(r).some((d) => /Highlight|CanvasText|ButtonText/.test(d))).map((r) => r.selectors.join(",")), [], "no system colour outside the forced-colors blocks");
  });
});

describe("the hoverable tooltip and the Add menu (run 62, decisions 6 and 8)", () => {
  const tooltipPart = (code) => {
    const start = code.indexOf("const tooltipLayer = createNode");
    const end = code.indexOf("function keyboardTooltipTileId(", start);
    assert.ok(start > -1 && end > start, "the tooltip part of pageTooltip.js");
    return code.slice(start, end);
  };
  const ruleBody = (rules, selector) => {
    const r = rules.filter((x) => x.selector === selector);
    assert.equal(r.length, 1, `exactly one rule for ${selector}, found ${r.length}`);
    return r[0].body;
  };

  it(".tooltip takes pointer events; only a [data-passthrough] tooltip lets them through", async () => {
    const rules = cssRulesOf(await newtabCssText());
    assert.match(ruleBody(rules, ".tooltip"), /(^|; )pointer-events: auto;/);
    assert.doesNotMatch(ruleBody(rules, ".tooltip"), /pointer-events: none/);
    assert.match(ruleBody(rules, ".tooltip[data-passthrough]"), /pointer-events: none;/);
  });

  it("the strip between the tile and the tooltip is the tooltip's ::before, as high as --tooltip-gap, on the side that faces the trigger", async () => {
    const rules = cssRulesOf(await newtabCssText());
    const base = ruleBody(rules, ".tooltip::before");
    assert.match(base, /content: "";/);
    assert.match(base, /position: absolute;/);
    assert.match(base, /height: var\(--tooltip-gap\);/);
    assert.match(base, /left: 0;/);
    assert.match(base, /right: 0;/);
    assert.doesNotMatch(base, /pointer-events: none/, "the strip is hit-testable");
    // the tooltip above its trigger (side top): the strip hangs below it; the tooltip below its trigger (side bottom): the strip stands above it
    assert.match(ruleBody(rules, '.tooltip[data-side="top"]::before'), /bottom: calc\(-1px - var\(--tooltip-gap\)\);/);
    assert.match(ruleBody(rules, '.tooltip[data-side="bottom"]::before'), /top: calc\(-1px - var\(--tooltip-gap\)\);/);
  });

  it("showTooltipFor writes the side of placeTooltip to data-side and marks a tooltip that would overlap its trigger as pass-through", async () => {
    const code = await tooltipSource();
    assert.match(code, /import \{ placeTooltip, tooltipPassesThrough \} from "\.\/widgetsLayout\.js";/);
    const show = topLevelFunction(code, "showTooltipFor");
    assert.match(show, /const \{ left, top, side \} = placeTooltip\(/);
    assert.match(show, /tooltipLayer\.dataset\.side = side;/);
    assert.match(show, /tooltipPassesThrough\(/);
    assert.match(show, /tooltipLayer\.toggleAttribute\(\s*"data-passthrough",\s*owner === "keyboard" \|\|\s*tooltipPassesThrough\(/);
    assert.ok(show.indexOf("tooltipLayer.style.left") < show.indexOf("tooltipPassesThrough("), "the overlap and the gap are tested on the placed box");
  });

  it("a pointer tooltip that covers another tile is pass-through: showTooltipFor passes the boxes of the other tiles of the grid, the trigger left out (stage 5)", async () => {
    const code = await tooltipSource();
    const show = topLevelFunction(code, "showTooltipFor");
    assert.match(show, /others: otherTileBoxes\(trigger\)/);
    const boxes = topLevelFunction(code, "otherTileBoxes");
    assert.match(boxes, /querySelectorAll\("\.desktop-grid > \[data-widget-id\]"\)/);
    assert.match(boxes, /\.filter\(\(tile\) => tile !== trigger\)/);
    assert.match(boxes, /getBoundingClientRect\(\)/);
  });

  it("a pass-through pointer tooltip closes when the pointer leaves its trigger: the pointerout of #favorites hides it whatever the tooltip's attribute (stage 5)", async () => {
    const code = await tooltipSource();
    const m = /favoritesRoot\?\.addEventListener\("pointerout", \(event\) => \{([\s\S]*?)\n\}\);/.exec(code);
    assert.ok(m, "the pointerout listener of favoritesRoot exists");
    assert.match(m[1], /hideTooltip\(\);/);
    assert.doesNotMatch(m[1], /passthrough/i, "the close does not depend on the pass-through attribute");
  });

  it("every call of showTooltipFor in newtab.js names its owner, \"pointer\" or \"keyboard\" (a call without one would leave the owner undefined, round 2)", async () => {
    const code = await tooltipSource();
    const calls = [...code.matchAll(/(?<!function )\bshowTooltipFor\(([^)]*)\)/g)].map((m) => m[1].trim());
    assert.ok(calls.length >= 3, `the pointer, the focus and the restore call it: ${calls.length}`);
    for (const args of calls) assert.match(args, /^[\w.]+,\s*"(pointer|keyboard)"$/, `showTooltipFor(${args}) names no owner`);
    // newtab.js may call the tooltip too: every call there names its owner as well
    const passed = [...stripComments(await source()).matchAll(/(?<!function )\bshowTooltipFor\(([^)]*)\)/g)].map((m) => m[1].trim());
    for (const args of passed) assert.match(args, /^[\w.]+,\s*"(pointer|keyboard)"$/, `newtab.js: showTooltipFor(${args}) names no owner`);
    assert.ok(calls.some((c) => /"pointer"/.test(c)) && calls.filter((c) => /"keyboard"/.test(c)).length >= 2, "the pointer call and both keyboard calls exist");
  });

  it("the trigger keeps the tooltip when the pointer goes onto it; the tooltip closes when the pointer leaves it for anything but its trigger; there is no timer", async () => {
    const part = tooltipPart(await tooltipSource());
    assert.match(part, /favoritesRoot\?\.addEventListener\("pointerout", \(event\) => \{[\s\S]*?[^.]trigger\.contains\(event\.relatedTarget\)[\s\S]*?keyboardOwnsTooltip\(\)[\s\S]*?tooltipLayer\.contains\(event\.relatedTarget\)[\s\S]*?hideTooltip\(\);/);
    assert.match(part, /tooltipLayer\.addEventListener\("pointerout", \(event\) => \{[\s\S]*?tooltipLayer\.contains\(event\.relatedTarget\)[\s\S]*?tooltipTrigger\?\.contains\(event\.relatedTarget\)[\s\S]*?hideTooltip\(\);/);
    assert.doesNotMatch(part, /setTimeout|setInterval/, "no grace timer (Ruling 8)");
  });

  it("the owner of a tooltip is remembered when it is shown (pointer or keyboard), never worked out from :focus-visible later; a tooltip the keyboard owns ignores the pointer and takes none", async () => {
    const part = tooltipPart(await tooltipSource());
    assert.match(part, /let tooltipOwner = null;/);
    assert.match(part, /function showTooltipFor\(trigger, owner\) \{/);
    assert.match(part, /tooltipOwner = owner;/);
    assert.match(part, /function hideTooltip\(\) \{[^}]*tooltipOwner = null;/);
    assert.match(part, /if \(trigger && trigger !== tooltipTrigger\) showTooltipFor\(trigger, "pointer"\);/);
    assert.match(part, /if \(document\.activeElement === trigger\) showTooltipFor\(trigger, "keyboard"\);/);
    assert.match(part, /const keyboardOwnsTooltip = \(\) => tooltipOwner === "keyboard";/);
    assert.doesNotMatch(part, /keyboardOwnsTooltip = [^;]*focus-visible/, "the owner is not read from :focus-visible when the pointer leaves");
    assert.equal((part.match(/keyboardOwnsTooltip\(\)/g) ?? []).length, 2, "both pointerout handlers ask it");
    assert.equal((part.match(/showTooltipFor\(/g) ?? []).length, 3, "the definition and the two callers; each names its owner");
  });

  it("a wheel turn or a touch move over the tooltip hides it as over the grid; Escape and the focus rules are unchanged", async () => {
    const code = stripComments(await source());
    const part = tooltipPart(await tooltipSource());
    assert.match(part, /tooltipLayer\.addEventListener\("wheel", hideTooltip, \{ passive: true \}\);/);
    assert.match(part, /tooltipLayer\.addEventListener\("touchmove", hideTooltip, \{ passive: true \}\);/);
    assert.match(part, /favoritesRoot\?\.addEventListener\("focusout", \(event\) => \{\s*if \(tooltipTriggerOf\(event\) === tooltipTrigger\) hideTooltip\(\);/);
    assert.match(code, /if \(layer === "tooltip"\) \{\s*hideTooltipIfVisible\(\);/);
  });

  it("the tooltip is not a control: it has no click, press or focus handler and no tabindex", async () => {
    for (const code of [stripComments(await source()), await tooltipSource()]) {
      assert.doesNotMatch(code, /tooltipLayer\.addEventListener\("(?:click|pointerdown|mousedown|keydown|focus)"/);
      assert.doesNotMatch(code, /tooltipLayer\.tabIndex|tooltipLayer\.setAttribute\("tabindex"/);
    }
  });

  it("the Add menu is one list: Add link, a separator, the hidden weather tiles in a group named by its caption (docs/confirmations.md decision 11)", async () => {
    const code = stripComments(await source());
    const fill = topLevelFunction(code, "fillAddMenu");
    assert.doesNotMatch(fill, /aria-haspopup|aria-expanded|ariaHasPopup|ariaExpanded/);
    assert.match(fill, /line\.setAttribute\("role", "separator"\);/);
    assert.match(fill, /group\.setAttribute\("role", "group"\);\s*group\.setAttribute\("aria-labelledby", "add-menu-weather"\);/);
    assert.match(fill, /addMenuRoot\.append\(entry\("Add link", "link", "add-link"\), line, group\);/);
    assert.match(code, /const hiddenMetrics = \(\) => Object\.keys\(METRIC_LABELS\)/);
    assert.match(await screenSource(), /export const METRIC_LABELS = \{ temperature: "Temperature", precipitation: "Precipitation", airQuality: "Air quality", uv: "UV index" \};/);
    assert.match(code, /import \{[^}]*\bMETRIC_LABELS\b[^}]*\} from "\.\/weatherScreen\.js";/);
    const activate = topLevelFunction(code, "activateAddTile");
    assert.doesNotMatch(activate, /aria-haspopup/);
    assert.match(stripComments(await tileSource()), /button\.setAttribute\("aria-haspopup", "menu"\);/, "the Add tile keeps announcing its menu");
  });

  it("row 202 (decision 10): the plus of the Add tile is moved by half a CSS pixel in both axes, by one rule for the plus of a .chrome-tile alone; no other rule moves an icon", async () => {
    const rules = cssRulesOf(await newtabCssText());
    const moving = rules.filter((r) => /\btransform:\s*translate\(/.test(r.body) && /\.icon\b/.test(r.selector));
    assert.equal(moving.length, 1, `one rule shifts an icon: ${JSON.stringify(moving)}`);
    assert.match(moving[0].selector, /\.chrome-tile\[data-widget-id="chrome:add"\] \.icon svg/);
    assert.match(moving[0].body, /(?:^|; )transform: translate\(0\.5px, 0\.5px\);/);
    const stroke = rules.find((r) => r.selector === ".icon--lg svg");
    assert.equal(stroke?.body, "stroke-width: var(--icon-stroke-lg);", "the stroke rule by creation size is not changed for any icon");
  });

});

// Run 64, Task 1 (docs/small-defects.md decision 1, AS-SD-01..06): the first-run wizard's button row stays at the bottom of a card that scrolls. The behaviour is measured by
// E2E dg-99 (g1..g6); here the structural facts of src/ that keep the change inside the wizard and tidy.
describe("window scroll: errors, suggestions and a new step (run 64, decision 1; docs/first-run-city.md)", () => {

  // The list over a card that does not scroll reaches past its bottom edge, which counts in its scrollHeight, so data-scrolls says "true" there after a resize. A row pinned then
  // is measured against the window without the card's transform (docs/visual-style-fill.md decision 13) and climbs 40px over the city field. E2E: dg-53 AS-MO-17.
  it("a window scrolls to an error where one appears: the shell reveals it, and the city picker puts it before the focused control", async () => {
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.match(shell, /!quiet && current\(\) && top\(\) === entry && reveal\(node\);/);
    assert.match(shell, /fail\(text, control, \{ write = false \} = \{\}\) \{[\s\S]*?fault = \{ text, control, write \};\s*show\(tellFault\(\)\);/);
    const picker = await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8");
    assert.match(picker, /screen\.fail\(text, control\);[\s\S]*?screen\.lines\.querySelector\("\.window__error"\)[\s\S]*?screen\.scroller\(\)\.scrollTop \+= Math\.ceil\(by\);/);
  });

  it("new suggestions are brought into view once, after the window has its new height, and never by scrollIntoView", async () => {
    const picker = stripComments(await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8"));
    assert.match(picker, /appeared = cities\.length > 0 && list\.getBoundingClientRect\(\)\.height !== before;/);
    assert.match(picker, /const sizes = new ResizeObserver\(\(\) => \{\s*if \(!node\.isConnected\) return;[\s\S]*?if \(!appeared \|\| list\.hidden\) return;\s*appeared = false;/);
    assert.match(picker, /if \(first\.top < port\.top \|\| first\.bottom > port\.bottom\) screen\.scroller\(\)\.scrollTop \+= Math\.floor\(field\.getBoundingClientRect\(\)\.top - port\.top - RING_PX\);/);
    assert.equal(picker.match(/scrollIntoView/g).length, 1, "only the click on the field, never the suggestions");
    assert.match(picker, /input\.addEventListener\("click", \(\) => field\.scrollIntoView\(/);
  });

  it("a new step starts at the top: its scroll position is set before the focus", async () => {
    const shell = await readFile(new URL("../src/windowShell.js", import.meta.url), "utf8");
    assert.match(shell, /scroll: \{ body: 0, main: 0, card: 0 \}/);
    assert.match(shell, /entry\.body\.scrollTop = entry\.scroll\.body;\s*main\.scrollTop = entry\.scroll\.main;\s*root\.scrollTop = entry\.scroll\.card;/);
    const open = shell.slice(shell.indexOf("function open(step"), shell.indexOf("function choose(step"));
    assert.ok(open.indexOf("show(top());") > -1 && open.indexOf("show(top());") < open.indexOf("control?.focus("), "swap and reset, then focus");
  });
});

// Run 64, Task 3 (docs/small-defects.md decisions 3 and 9; AS-SD-09, 18): ordinary digits on the weather values, the retry glyph in the pause at the disabled opacity.
describe("run 64 Task 3: ordinary weather digits and the retry glyph in the pause (AS-SD-09, AS-SD-18)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const rulesOf = async (name) => cssRulesOf(await read(name));
  const decl = (rule, prop) => rule.body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1].trim();

  it("`.weather-tile__values` sets font-variant-numeric to the token --font-numeric-weather, once, and no rule exempts one tile", async () => {
    const rules = await rulesOf("newtab.css");
    const values = rules.filter((r) => r.selector === ".weather-tile__values");
    assert.equal(values.length, 1, "one rule for the box of the values");
    assert.equal(decl(values[0], "font-variant-numeric"), "var(--font-numeric-weather)");
    const touching = rules.filter((r) => /weather-tile__(values|primary|secondary)/.test(r.selector) && /font-variant-numeric/.test(r.body)).map((r) => r.selector);
    assert.deepEqual(touching, [".weather-tile__values"], "no tile and no line has a rule of its own for the digits");
  });

  it("the glyph in the pause has the disabled opacity of every disabled control, and it is the only opacity rule of the retry glyph", async () => {
    const rules = await rulesOf("newtab.css");
    const pause = rules.filter((r) => r.selector === '.weather-tile--retry[data-retry="cooldown"] :is(.weather-tile__retry, .weather-tile__again)');
    assert.equal(pause.length, 1, "one rule for the pause");
    assert.equal(decl(pause[0], "opacity"), "var(--control-disabled-opacity)");
    const withOpacity = rules.filter((r) => /\.weather-tile__(?:retry|again)\b/.test(r.selector) && /(?:^|[;\s])opacity:/.test(r.body)).map((r) => r.selector);
    assert.deepEqual(withOpacity, ['.weather-tile--retry[data-retry="cooldown"] :is(.weather-tile__retry, .weather-tile__again)'], "the ready and retrying glyph keep full strength");
  });
});

// Run 65, Task 2 (docs/visual-language-moments.md decision 4, Accepted exception 1; AS-VLM-11, 12): the yellow strip and the two yellow buttons of the first-run wizard, and nowhere else.
describe("run 65 Task 2: the strip of the first-run wizard (AS-VLM-11, 12)", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const decl = (rule, prop) => rule?.body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1].trim();

  it("the active pill of the strip is the text colour (the other pill, the size and the name stay), and forced colors keep Highlight", async () => {
    const rules = cssRulesOf(await read("surfaces.css"));
    const rest = rules.find((r) => r.selector === ".onboarding-wizard__pill");
    assert.equal(decl(rest, "height"), "4px");
    assert.equal(decl(rest, "background"), "var(--soft-fill)");
    const active = rules.find((r) => r.selector.split(",").map((s) => s.trim()).includes('.onboarding-wizard[data-onboarding-step="2"] .onboarding-wizard__pill'));
    assert.equal(decl(active, "background"), "var(--text)");
    assert.match(stripComments(await firstRunSource()), /setAttribute\("aria-label", `Step \$\{step\} of 2`\)/);
    assert.match(await read("surfaces.css"), /\.onboarding-wizard\[data-onboarding-step="2"\] \.onboarding-wizard__pill \{ background: Highlight; \}/);
  });

});

// Run 65, Task 3 (docs/visual-language-moments.md decision 3, AS-VLM-08, 09, 10, 18): the waiting ring replaces the three dots and the spinning refresh glyph.
describe("run 65 Task 3: the waiting ring of the weather tiles (AS-VLM-08, 09, 10, 18)", () => {
  const rules = async () => cssRulesOf(await newtabCssText());
  const ruleFor = (list, selector) => list.filter((r) => r.selector === selector);
  const decl = (rule, prop) => rule?.body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1].trim();

  it("the loading tile (and the edit-mode tile of a retry) draws one aria-hidden span.wait-ring inside .weather-tile__primary", async () => {
    const code = stripComments(await screenSource());
    const ring = topLevelFunction(code, "createWaitRing");
    assert.match(ring, /createNode\("span", place === "corner" \? "wait-ring wait-ring--corner" : "wait-ring"\)/);
    assert.match(ring, /setAttribute\("aria-hidden", "true"\)/);
    const tile = topLevelFunction(code, "createWeatherMetricTile");
    assert.match(tile, /model\.primary === null/);
    assert.match(tile, /primary\.appendChild\(createWaitRing\(\)\)/);
    assert.doesNotMatch(tile, /"…"|\\u2026/, "no dots in the tile");
  });

  it("a stale tile that retries gets the ring in the corner in place of the glyph, an error tile that retries none, a tile ready or in the pause the glyph; edit mode no corner mark", async () => {
    const tile = topLevelFunction(stripComments(await screenSource()), "createWeatherMetricTile");
    assert.match(tile, /if \(retryable && model\.stale\) \{\s*if \(model\.busy\) tile\.appendChild\(createWaitRing\("corner"\)\);\s*else \{[\s\S]*createNode\("span", "weather-tile__retry"\)/);
  });

  it("a tile without data has Retry in the place of the value, the sign alone on 1x1; the ring of an attempt stands over it in a box of the same size (docs/confirmations.md decision 12)", async () => {
    const tile = topLevelFunction(stripComments(await screenSource()), "createWeatherMetricTile");
    assert.match(tile, /if \(retryable && !model\.stale\) \{\s*const again = createNode\("span", "weather-tile__again"\);/);
    assert.match(tile, /size: size === "square" \? 20 : 16/);
    assert.match(tile, /if \(size !== "square"\) parts\[size === "wide" \? "unshift" : "push"\]\(createNode\("span", null, "Retry"\)\);/);
    const list = await rules();
    assert.match(ruleFor(list, '.weather-tile--retry[data-retry="retrying"] .weather-tile__again > :not(.wait-ring)')[0].body, /visibility: hidden;/);
    assert.match(ruleFor(list, ".weather-tile__again > .wait-ring")[0].body, /position: absolute;/);
    // On 2×2 its box is the line of the value in every cell size, so the city does not move.
    const large = '.weather-tile[data-w="2"][data-h="2"] .weather-tile__again';
    assert.match(ruleFor(list, large)[0].body, /--value-size: var\(--font-size-weather-primary-2x2-cell-72\);\s*height: calc\(var\(--line-height-page\) \* var\(--value-size\)\);/);
    for (const cell of [64, 56]) assert.match(ruleFor(list, `:root[data-cell="${cell}"] ${large}`)[0].body, new RegExp(`--value-size: var\\(--font-size-weather-primary-2x2-cell-${cell}\\);`));
  });

  it("the phase of every ring is a function of the document clock: a negative animation-delay of the clock's remainder of one turn, set at creation, no style flush", async () => {
    const code = stripComments(await screenSource());
    assert.doesNotMatch(stripComments(await source()), /alignWaitRings/);
    const fnText = topLevelFunction(code, "createWaitRing");
    assert.match(fnText, /ring\.style\.animationDelay = `\$\{-\(\(document\.timeline\.currentTime \?\? 0\) % WAIT_RING_TURN_MS\)\}ms`;/);
    assert.match(code, /const WAIT_RING_TURN_MS = 1600;/);
    assert.doesNotMatch(code, /alignWaitRings/, "getAnimations() flushes style in the first render and lays the names out before the Cyrillic file is requested");
    assert.doesNotMatch(fnText, /editMode/, "in and out of edit mode");
  });

  it("the ring is a conic image cut by the radial mask (both names), 1.6s linear and endless, 20px and 32px on the 2x2 tile", async () => {
    const list = await rules();
    const ring = ruleFor(list, ".wait-ring").filter((r) => /var\(--wait-ring-image\)/.test(r.body));
    assert.equal(ring.length, 1, "one rule paints the ring; the settings below only change the image");
    assert.equal(decl(ring[0], "background-image"), "var(--wait-ring-image)");
    assert.equal(decl(ring[0], "-webkit-mask-image"), "var(--wait-ring-mask)");
    assert.equal(decl(ring[0], "mask-image"), "var(--wait-ring-mask)");
    assert.equal(decl(ring[0], "animation"), "wait-ring-turn 1.6s linear infinite");
    assert.equal(decl(ring[0], "width"), "20px");
    assert.equal(decl(ring[0], "height"), "20px");
    const big = ruleFor(list, '.weather-tile[data-w="2"][data-h="2"] .wait-ring');
    assert.equal(big.length, 1);
    assert.equal(decl(big[0], "width"), "32px");
    assert.equal(decl(big[0], "height"), "32px");
    assert.match(stripCssComments(await newtabCssText()), /@keyframes wait-ring-turn \{\s*to \{\s*transform: rotate\(360deg\);/);
  });

  it("the box of the ring in the place of the value is one line high and adds nothing to it: a centred flex box of 1lh, never a baseline box", async () => {
    const list = await rules();
    const box = ruleFor(list, ".weather-tile__primary--wait");
    assert.equal(box.length, 1);
    assert.equal(decl(box[0], "display"), "flex");
    assert.equal(decl(box[0], "align-items"), "center");
    assert.equal(decl(box[0], "justify-content"), "center");
    assert.equal(decl(box[0], "height"), "1lh");
  });

  it("the corner ring has the box of the glyph it replaces: 12px at 4px, 14px at 6px on the 2x2 tile", async () => {
    const list = await rules();
    const corner = ruleFor(list, ".wait-ring--corner");
    assert.equal(corner.length, 1);
    assert.equal(decl(corner[0], "position"), "absolute");
    assert.equal(decl(corner[0], "top"), "4px");
    assert.equal(decl(corner[0], "right"), "4px");
    assert.equal(decl(corner[0], "width"), "12px");
    assert.equal(decl(corner[0], "height"), "12px");
    assert.equal(decl(corner[0], "pointer-events"), "none");
    const big = ruleFor(list, '.weather-tile[data-w="2"][data-h="2"] .wait-ring--corner');
    assert.equal(big.length, 1);
    assert.deepEqual(["top", "right", "width", "height"].map((p) => decl(big[0], p)), ["6px", "6px", "14px", "14px"]);
  });

  it("reduced motion stops the ring and the stale values still dim to 0.7; more contrast and forced colors draw one hue from transparent to currentColor and CanvasText", async () => {
    const css = stripCssComments(await newtabCssText());
    const media = (query) => [...css.matchAll(new RegExp(`@media ${query.replace(/[()]/g, "\\$&")} \\{([\\s\\S]*?)\\n\\}`, "g"))].map((m) => m[1]).join("\n");
    const reduce = media("(prefers-reduced-motion: reduce)");
    assert.match(reduce, /\.wait-ring \{\s*animation: none;/);
    assert.match(reduce, /\.weather-tile--retry\[data-retry="retrying"\]\[data-stale="true"\] \.weather-tile__values \{\s*opacity: 0\.7;/);
    assert.match(media("(prefers-contrast: more)"), /\.wait-ring \{\s*background-image: conic-gradient\(from 0deg, transparent, currentColor\);/);
    assert.match(media("(forced-colors: active)"), /\.wait-ring \{\s*forced-color-adjust: none;[^\n]*\n\s*background-image: conic-gradient\(from 0deg, transparent, CanvasText\);/, "forced colors set a gradient to none, so the ring opts out of the adjustment and uses a system colour");
    assert.ok(css.lastIndexOf("@media (forced-colors: active)") > css.indexOf("@keyframes tile-jiggle"), "after the first forced-colors block, which the outline test of run 59 reads");
  });

  it("the spin of the refresh glyph is gone: no weather-retry-spin, no animation on .weather-tile__retry", async () => {
    const css = stripCssComments(await newtabCssText());
    assert.doesNotMatch(css, /weather-retry-spin/);
    assert.doesNotMatch(css, /\.weather-tile__retry[^{]*\{[^}]*animation/);
  });
});

// Run 65, Task 4 (docs/visual-language-moments.md decision 5, Ruling 3, AS-VLM-15): five components are drawn ahead in the sheets. The strip has its screen since run 69 (docs/tidy-up.md decision 10), the choice row of run 73 left with docs/window-shell.md decision 6, the other three have none.
describe("run 65 Task 4: no screen uses three of the four components yet (AS-VLM-15)", () => {
  const names = ["counter", "tag", "icon-bar", "action-strip"];
  const word = (name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`);
  // the bare words counter and tag are plain English (a variable, a tag name); only a class use counts: classList.*("x"), className, class="..." or a createElement-style class string
  const asClass = (name) => new RegExp(`(?:classList\\.\\w+\\([^)]*|className[^;\\n]*|class=["'][^"']*|["'\`][\\w -]*)(?<![\\w-])${name}(?![\\w-])`);

  it("newtab.js and newtab.html name none of the three classes (nor their parts); only showTidyStrip builds the strip", async () => {
    const code = stripComments(await source());
    const panel = stripComments(await gridActionsSource()); // docs/windows-grid-actions.md: the strip is built with the panel
    const html = (await readFile(new URL("../src/newtab.html", import.meta.url), "utf8")).replace(/<!--[\s\S]*?-->/g, "");
    assert.equal((`${code}\n${panel}`.match(/action-strip/g) ?? []).length, 2);
    assert.equal((topLevelFunction(panel, "showTidyStrip").match(/action-strip/g) ?? []).length, 2);
    assert.doesNotMatch(html, word("action-strip"));
    // docs/window-shell.md decision 6: the old choice row and its builder are gone
    assert.doesNotMatch(code + panel + html, word("choice-row"));
    assert.doesNotMatch(code + panel, word("icon-bar"));
    assert.doesNotMatch(html, word("icon-bar"));
    for (const name of ["counter", "tag"]) {
      assert.doesNotMatch(code, asClass(name), `newtab.js: class ${name}`);
      assert.doesNotMatch(panel, asClass(name), `gridActionsScreen.js: class ${name}`);
      assert.doesNotMatch(html, asClass(name), `newtab.html: class ${name}`);
    }
    assert.match('el.classList.add("tag"); x.className = "a counter"; <i class="b tag">', asClass("tag"), "the class reader reads the three forms");
    assert.match('x.className = "a counter"', asClass("counter"));
  });

  it("the rules exist all the same: the sheets of the product hold the four (Ruling 3, so a consumer needs no rule of its own)", async () => {
    const styles = stripCssComments(await appStyles());
    for (const name of names) assert.match(styles, new RegExp(`\\.${name}(?![\\w-])`), name);
  });

  it("no other script of the package builds one either", async () => {
    const dir = new URL("../src/", import.meta.url);
    for (const file of (await readdir(dir)).filter((f) => f.endsWith(".js") && f !== "newtab.js")) {
      const code = stripComments(await readFile(new URL(file, dir), "utf8"));
      for (const name of ["choice-row", "icon-bar", ...(file === "gridActionsScreen.js" ? [] : ["action-strip"])]) assert.doesNotMatch(code, word(name), `${file}: ${name}`);
    }
  });
});

describe("run 66 task 3: the row offset of the page (docs/vertical-center.md decisions 3, 4, 8, 10)", () => {
  const code = async () => stripComments(await source());
  const fnOf = async (name) => topLevelFunction(await code(), name);
  const panel = async () => stripComments(await gridActionsSource());
  const panelFn = async (name) => topLevelFunction(await panel(), name);
  const count = (text, needle) => text.split(needle).length - 1;

  it("has one offset, computed in one place from the window of the render and held otherwise", async () => {
    const all = await code();
    const shown = await fnOf("shownRows");
    assert.equal(count(all, "let pageRowOffset = 0;"), 1);
    assert.equal(count(all, "rowOffset(layout"), 1, "the one computation");
    assert.equal(count(shown, "rowOffset(layout, viewportRows(document.documentElement.clientHeight, viewportWidth()))"), 1);
    assert.equal(count(all, "pageRowOffset = "), 4, "the declaration, the two writes of shownRows and, since run 69, the Undo that puts it back");
    assert.match(await panelFn("undoTidy"), /else if \(held\.at === windowKey\(\)\) setPageRowOffset\(held\.row\);\s*else markRowOffsetStale\(\);/);
    assert.match(all, /^function setPageRowOffset\(row\) \{ pageRowOffset = row; \}/m);
    assert.equal(count(await panel(), "setPageRowOffset(held.row)"), 1, "the Undo alone");
    assert.equal(count(await panel(), "pageRowOffset = "), 0);
    assert.match(gridActionsDeps(all), /\n  pageRowOffset: \(\) => pageRowOffset,\n  setPageRowOffset: \(row\) => setPageRowOffset\(row\),\n  offsetWindow: \(\) => offsetWindow,\n  windowKey: \(\) => windowKey\(\),\n/);
    assert.equal(count(shown, "pageRowOffset = "), 2);
    assert.match(shown, /if \(rowOffsetStale\) \{[\s\S]*offsetWindow = windowKey\(\);\s*rowOffsetStale = false;/);
    // the one exception to holding it: a tile would stand above the top
    assert.match(shown, /pageRowOffset = Math\.max\(pageRowOffset, \.\.\.\[\.\.\.layout\.values\(\)\]\.map\(\(g\) => -g\.y\)\);/);
    assert.match(shown, /return shiftRows\(layout, pageRowOffset\);/);
    assert.equal(count(all, "shownRows("), 2, "the definition and renderDesktop");
  });

  it("asks for a new offset only at the moments of decision 4", async () => {
    const all = await code();
    // load (the declaration), a re-read that moves tiles, a heal, onboarding Finish, a resize, the end of a drop write that a resize crossed;
    // since run 69 (docs/tidy-up.md decision 8) also "already tidy" on the button, a confirmed tidy, and an Undo in another window;
    // since run 71 the grid of another device that the page takes whole
    assert.match(all, /let rowOffsetStale = true;/);
    assert.equal(count(all, "rowOffsetStale = true"), 7);
    for (const name of ["takeStoredDesk", "noteReReadState", "healClearedDesk", "markRowOffsetStale", "releaseDeferredRowOffset"]) {
      assert.equal(count(await fnOf(name), "rowOffsetStale = true"), 1, name);
    }
    // the three moments of the panel ask through markRowOffsetStale (docs/windows-grid-actions.md decision 5)
    for (const name of ["pressTidy", "confirmTidy", "undoTidy"]) assert.equal(count(await panelFn(name), "markRowOffsetStale()"), 1, name);
    assert.equal(count(await panel(), "markRowOffsetStale()"), 3);
    assert.equal(count(await panel(), "rowOffsetStale = true"), 0);
    assert.match(gridActionsDeps(all), /\n  markRowOffsetStale: \(\) => markRowOffsetStale\(\),\n/);
    const start = all.indexOf('window.addEventListener("resize", () => {\n  cancelDrag();');
    assert.equal(count(all.slice(start, all.indexOf("\n});\n", start)), "rowOffsetStale = true"), 1);
    assert.match(await fnOf("healClearedDesk"), /await dropCityClearedElsewhere\(\);\s*rowOffsetStale = true;/);
    const wizard = stripComments(await firstRunSource());
    assert.match(topLevelFunction(wizard, "finishOnboardingWizard"), /await layOutFinishIsland\(inputs\);[^]*throw new Error\("refused"\);\s*\}\s*markRowOffsetStale\(\);/);
    assert.equal(count(wizard, "markRowOffsetStale()"), 1, "only Finish asks");
    assert.equal(count(wizard, "rowOffsetStale = true"), 0);
    assert.match(firstRunDeps(all), /\n  markRowOffsetStale: \(\) => markRowOffsetStale\(\),\n/);
  });

  it("compares the tiles of a re-read state with the shown ones: id, cell and size for the current columns", async () => {
    const all = await code();
    const note = await fnOf("noteReReadState");
    assert.match(note, /displayLayout\(state\.items, columns\)/);
    assert.match(note, /`\$\{id\} \$\{g\.x\} \$\{g\.y\} \$\{g\.w\} \$\{g\.h\}`/);
    assert.match(note, /\.sort\(\)/, "the order of the items does not move the grid");
    assert.match(note, /if \(widgetsState && cells\(widgetsState\) !== cells\(next\)\) rowOffsetStale = true;/);
    assert.equal(count(all, "noteReReadState("), 4, "the definition, the two re-reads and the line that hands it to the panel");
    assert.match(gridActionsDeps(all), /\n  noteReReadState: \(state\) => noteReReadState\(state\),\n/);
    assert.equal(count(stripComments(await gridActionsSource()), "noteReReadState("), 1, "an Undo that finds another grid (run 69)");
    assert.equal(count(topLevelFunction(stripComments(await gridActionsSource()), "undoTidy"), "noteReReadState("), 1, "and it is the Undo's");
    assert.match(await fnOf("applyReadDesk"), /noteReReadState\(fresh\);\s*widgetsState = fresh;/);
    assert.match(await fnOf("recoverFromGoneLink"), /noteReReadState\(fresh\);\s*widgetsState = fresh;/);
    assert.doesNotMatch(await fnOf("runDesktopMutation"), /noteReReadState|rowOffsetStale/, "an own write keeps the offset");
    assert.doesNotMatch(topLevelFunction(stripComments(await windowsSource()), "refreshAutoAccent"), /noteReReadState|rowOffsetStale/);
  });

  it("waits with a resize during the write of a drop until the write ends, and drops with the offset of the drop", async () => {
    const all = await code();
    assert.equal(count(all, "releaseDeferredRowOffset("), 4);
    const commit = await fnOf("commitDrop");
    assert.match(await fnOf("beginPointerDrag"), /rowOffset: pageRowOffset,/, "the drop is judged and written with the offset the drag was drawn with");
    assert.match(commit, /viewportRows: s\.viewportRows, rowOffset: s\.rowOffset \}/);
    assert.match(await fnOf("releaseDeferredRowOffset"), /if \(!offsetAwaitsDrop\) return false;\s*offsetAwaitsDrop = false;\s*rowOffsetStale = true;\s*return true;/, "spent once: the next drop keeps the offset");
    assert.match(commit, /onFailure: \(message\) => \{\s*releaseDeferredRowOffset\(\);\s*pendingDrop = null;/);
    assert.match(commit, /pendingDrop = null;\s*if \(releaseDeferredRowOffset\(\) \|\| pageRowOffset !== s\.rowOffset\) renderFavorites\(\);/, "also when the render of the write raised the offset");
    assert.match(await fnOf("draggedTileIn"), /dragSession\.rowOffset !== pageRowOffset\) return null;/, "a drag ends when the grid moves under it");
    assert.match(await fnOf("recoverFromGoneLink"), /releaseDeferredRowOffset\(\);/);
    assert.match(await fnOf("beginPointerDrag"), /const layout = shiftRows\(displayLayout\(widgetsState\.items, columns\), pageRowOffset\);/);
  });

  it("adds no style or size read of a tile to compute it (decision 10)", async () => {
    const all = await code();
    const key = all.slice(all.indexOf("const windowKey = "), all.indexOf("\n", all.indexOf("const windowKey = ")));
    for (const text of [await fnOf("shownRows"), await fnOf("noteReReadState"), key]) {
      assert.doesNotMatch(text, /getComputedStyle|getAnimations|getBoundingClientRect|offsetWidth|offsetHeight|scrollHeight/);
    }
  });
});

// docs/emoji-icon.md decision 2 (run 67, Task 2): the hint under the Emoji field.
describe("the hint of the Emoji field (run 67, emoji-icon decision 2)", () => {
  const code = async () => stripComments(await source());

  it("the hint names the keys of the user's own system, from userAgentData only", async () => {
    const hint = topLevelFunction(stripComments(await windowsSource()), "emojiPickerHint");
    assert.match(hint, /const platform = navigator\.userAgentData\?\.platform;/);
    assert.match(hint, /if \(platform === "macOS"\) return "Press Control \+ Command \+ Space to pick one\.";/);
    assert.match(hint, /if \(platform === "Windows"\) return "Press Windows \+ period to pick one\.";/);
    assert.match(hint, /return "Type or paste one emoji\.";/);
    assert.doesNotMatch(hint, /userAgent\b|navigator\.platform/);
  });

});

describe("the emoji of a tile (docs/emoji-icon.md decision 6)", () => {
  it("is a node of its own class, hidden from assistive technology, holding the emoji as a text node", async () => {
    const js = await tileSource();
    const body = js.match(/function createFavoriteEmojiNode\(emoji\) \{([\s\S]*?)\n\}/)?.[1] ?? "";
    assert.match(body, /createNode\("span", "favorite-emoji", emoji\)/);
    assert.match(body, /setAttribute\("aria-hidden", "true"\)/);
    assert.doesNotMatch(body, /innerHTML|favorite-letter/);
    assert.match(js, /if \(model\.type === "emoji"\) return createFavoriteEmojiNode\(model\.emoji\);/);
  });

  it("takes the three cell sizes of the icon and the font sizes 24, 28 and 34px, never wraps and is cut 4px outside the cell", async () => {
    const css = await readFile(new URL("../src/newtab.css", import.meta.url), "utf8");
    const rule = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").some((s) => s.trim() === selector)).map((m) => m[2]).join(";");
    const base = rule(".favorite-emoji");
    for (const declaration of [/width:\s*28px/, /height:\s*28px/, /font-size:\s*24px/, /white-space:\s*nowrap/, /overflow:\s*clip;/, /overflow-clip-margin:\s*4px/]) assert.match(base, declaration);
    assert.doesNotMatch(base, /background|box-shadow|border/);
    const tall = rule('.favorite-tile[data-w="1"][data-h="2"] .favorite-emoji');
    assert.match(tall, /width:\s*32px/);
    assert.match(tall, /font-size:\s*28px/);
    const big = rule('.favorite-tile[data-h="2"][data-w="2"] .favorite-emoji');
    assert.match(big, /width:\s*40px/);
    assert.match(big, /font-size:\s*34px/);
    assert.doesNotMatch(big, /align-self/, "the tile centers its icon, or puts it at the chosen side (docs/tile-text-align.md)");
  });
});

describe("run 69: the action panel (docs/tidy-up.md decisions 1-3)", () => {
  const code = async () => stripComments(await source());
  const fnOf = async (name) => topLevelFunction(await code(), name);

  it("the bar stands after the grid and outside it, the panel hidden and named, the strip's live region always there", async () => {
    const html = await readFile(new URL("../src/newtab.html", import.meta.url), "utf8");
    assert.match(html, /<\/main>\s*<div class="grid-bar" id="grid-bar">\s*<div class="grid-actions" id="grid-actions" role="group" aria-label="Grid actions" hidden><\/div>\s*<div class="grid-strip" id="grid-strip" role="status"><\/div>\s*<\/div>/);
  });

  it("a render outside edit mode reads no style for the panel: it returns before the measurement", async () => {
    assert.match(await fnOf("syncGridActions"), /^[^{]*\{\s*if \(gridActionsScreen\.panel\.hidden !== desktopUi\.editMode\) return;\s*gridActionsScreen\.panel\.hidden = !desktopUi\.editMode;\s*writeActionRoom\(\);\s*\}$/);
    const panel = stripComments(await gridActionsSource());
    assert.match(panel, /^const gridActions = document\.querySelector\("#grid-actions"\);$/m);
    assert.match(panel, /panel: gridActions\n/);
    const render = await fnOf("renderDesktop");
    assert.ok(render.indexOf("syncGridActions();") < render.indexOf("const holding ="), "the room is right before the hold of a drag is measured");
  });

  it("the room never enters the layout inputs", async () => {
    for (const name of ["currentColumns", "shownRows", "applyGridMetrics", "beginPointerDrag"]) assert.doesNotMatch(await fnOf(name), /action-room|gridBar/, name);
  });

  it("the bar is inert under a dialog, the city window included", async () => {
    assert.match(topLevelFunction(stripComments(await windowsSource()), "openDesktopDialog"), /gridBar\.inert = true;/);
    assert.match(topLevelFunction(stripComments(await windowsSource()), "closeDesktopDialog"), /gridBar\.inert = false;/);
  });

  it("the strip ends with every change of the tiles and with every text of the chip; a drag holds the room the page is scrolled into (decisions 3, 10)", async () => {
    assert.match(await fnOf("runDesktopMutation"), /endTidyStrip\(\);/);
    assert.match(topLevelFunction(stripComments(await moduleSource("statusLine.js")), "showDesktopStatus"), /if \(text !== ""\) endTidyStrip\(\);/);
    assert.match(await fnOf("onDragPointerMove"), /holdActionRoom\(\);\s*desktopUi = startDrag\(/);
  });

  it("Undo goes back to the offset and the window of the moment before the write of the tidy (decision 8)", async () => {
    const confirm = topLevelFunction(stripComments(await gridActionsSource()), "confirmTidy");
    const held = confirm.indexOf("const held = { row: pageRowOffset(), at: offsetWindow() };");
    assert.ok(held > 0 && held < confirm.indexOf("runDesktopMutation("));
  });
});

// Run 73 (docs/app-theme.md). What the module does is test/theme.test.js; here is how the page uses it.
describe("the theme on the page", () => {
  const code = async () => stripComments(await source());

  it("is read in the same task as the grid, after the grid has asked, and nothing waits for it", async () => {
    const text = await code();
    assert.match(text, /if \(openedAsOptions\) openSettings\(\);\s*\}\);\s*void theme\.refresh\(\);/);
    assert.doesNotMatch(text, /await theme\./);
    assert.doesNotMatch(stripComments(await settingsSource()), /await theme\./);
  });

  it("another tab is heard by the event of localStorage; there is no more listener of chrome.storage than before; a return reads in every state", async () => {
    const text = await code();
    assert.match(text, /window\.addEventListener\("storage", theme\.onStorage\);/);
    assert.equal((`${text}\n${stripComments(await firstRunSource())}\n${stripComments(await settingsSource())}\n${stripComments(await windowsSource())}\n${stripComments(await gridActionsSource())}`.match(/onChanged\?\.addListener/g) ?? []).length, 1, "the wizard's own (docs/new-device-onboarding.md)");
    assert.match(topLevelFunction(text, "onTabVisibilityChange"), /^[^{]*\{\s*if \(document\.visibilityState !== "visible"\) return;[\s\S]*\n  void theme\.refresh\(\);/);
  });

  it("without Chrome storage a call is rejected and does not throw", async () => {
    assert.match(await code(), /sync: \{ get: async \(key\) => syncStorageArea\.get\(key\), set: async \(items\) => syncStorageArea\.set\(items\) \}/);
  });

  it("a write of the import leaves neither the button nor the card busy, however it ends", async () => {
    const text = stripComments(await settingsSource());
    assert.match(text, /const end = screen\.busy\(button, text\);\s*try \{\s*await importGrid\(screen, content, replace, button\);\s*\} finally \{\s*end\(\);\s*\}/);
    const write = text.slice(text.indexOf("async function importGrid("), text.indexOf("const importChoiceStep"));
    assert.match(write, /\} finally \{\s*root\.removeAttribute\("aria-busy"\);\s*\}/);
  });

  // Retired (docs/window-shell.md decisions 4 and 6): the pins of createAppearanceSection (legend, radios, polite line, arrow repeat, scroll kept on a press). The group is createPictureChoice of the shell, its behaviour is dg-120 g10 (the held arrow too) and g11.
  it("the step Appearance: the three themes as a picture choice, the choice saved by the theme, the error on the group", async () => {
    const text = stripComments(await settingsSource());
    const step = text.slice(text.indexOf("const appearanceStep = {"), text.indexOf("const backupStep = {"));
    assert.match(step, /createPictureChoice\(\{\s*legend: "Theme",\s*name: "theme",/);
    assert.match(step, /change: \(value\) => theme\.choose\(value\)/);
    assert.match(step, /screen\.fail\("Couldn't save the theme for your other devices\.", group\)/);
    assert.match(await code(), /onChange: \(\) => windowsScreen\.dialogShell\(\)\?\.update\(\)/);
    assert.match(text, /const THEMES = \[\["system", "System"\], \["light", "Light"\], \["dark", "Dark"\]\];/);
  });

  it("the grid of another device that closes the wizard brings its theme: on both ways, and not when a person closes it", async () => {
    const wizard = stripComments(await firstRunSource());
    assert.match(topLevelFunction(wizard, "closeOnboardingWizard"), /renderFavorites\(\);\s*if \(options\.arrived\) void refreshTheme\(\);/);
    assert.match(firstRunDeps(await code()), /\n  refreshTheme: \(\) => theme\.refresh\(\)\n\}\);/);
    assert.match(topLevelFunction(wizard, "showArrivedDesk"), /closeOnboardingWizard\(\{ arrived: true \}\)/);
  });
});

// docs/grid-lines.md decisions 4 to 6.
describe("newtab.js: the switch Grid lines", () => {
  const code = async () => stripComments(await gridActionsSource()); // docs/windows-grid-actions.md: the switch lives with the panel

  it("is a button with the label of a chip, the third of the panel, told by aria-pressed", async () => {
    const text = await code();
    assert.match(text, /const gridLinesButton = createNode\("button", "chip"\);\s*gridLinesButton\.type = "button";\s*gridLinesButton\.append\(createOptionLabel\("Grid lines", "eye"\)\);/);
    assert.match(topLevelFunction(text, "showGridLines"), /gridLinesButton\.setAttribute\("aria-pressed", String\(gridLines\)\);\s*favoritesRoot\?\.toggleAttribute\("data-grid-lines", gridLines\);/);
  });

  it("reads and writes localStorage only inside try, and hears only the event of its own key or of a cleared storage", async () => {
    const text = await code();
    assert.match(topLevelFunction(text, "readGridLines"), /try \{\s*gridLines = localStorage\.getItem\(GRID_LINES_KEY\) !== "off";\s*\} catch \{\s*\}/);
    assert.match(text, /try \{\s*localStorage\.setItem\(GRID_LINES_KEY, gridLines \? "on" : "off"\);\s*\} catch/);
    assert.equal((`${text}\n${stripComments(await source())}`.match(/localStorage\.\w+Item\(GRID_LINES_KEY/g) ?? []).length, 2);
    assert.match(text, /if \(event\.key === GRID_LINES_KEY \|\| event\.key === null\) readGridLines\(\);\s*\}\);\s*readGridLines\(\);/);
  });

  it("the ring is that of the buttons beside it, CanvasText on the pressed one in forced colors (newtab.css)", async () => {
    const css = (await readFile(new URL("../src/newtab.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    const controls = (await readFile(new URL("../src/controls.css", import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.match(controls, /\.button:focus-visible,\s*button\.chip:focus-visible \{\s*outline: 3px solid var\(--focus\);\s*outline-offset: 2px;\s*\}/);
    assert.doesNotMatch(css, /\.grid-actions \.chip:focus-visible \{/, "one rule of the ring, no second copy");
    assert.match(css, /\.grid-bar :is\(\.button, \.chip\):focus-visible \{\s*box-shadow: 0 0 0 2px var\(--focus-overlay-ring\);\s*outline-color: transparent;\s*\}/);
    assert.match(css, /@media \(forced-colors: active\) \{[\s\S]*\.grid-actions \.chip\[aria-pressed="true"\],\s*\.grid-actions \.chip\[aria-pressed="true"\]:hover \{\s*forced-color-adjust: none;[^}]*\}\s*\.grid-actions \.chip\[aria-pressed="true"\]:focus-visible \{\s*outline-color: CanvasText;/);
  });
});

describe("newtab.js: Size for all (docs/size-for-all.md decisions 1, 3 and 5)", () => {
  const code = async () => stripComments(await gridActionsSource()); // docs/windows-grid-actions.md: the dialog's code lives with the panel

  it("the second button of the action panel, after Tidy up, with the icon scaling", async () => {
    const text = await code();
    assert.match(text, /createIconButton\("button", "Size for all…", "scaling"\)/);
    assert.match(text, /gridActions\.append\(tidyButton, sizeForAllButton, gridLinesButton\);/);
  });

  it("a press opens the dialog only while there is a tile to resize, else the chip says so", async () => {
    const press = topLevelFunction(await code(), "pressSizeForAll");
    assert.match(press, /if \(busy\(\) \|\| dialogRoot\(\) \|\| !gridState\(\)\) return;/);
    assert.match(press, /commonSize\(gridState\(\)\.items, currentColumns\(\)\)/);
    const handed = gridActionsDeps(stripComments(await source()));
    for (const line of ["  busy: () => favoritesBusy,", "  gridState: () => widgetsState,", "  dialogRoot: () => windowsScreen.dialogRoot(),"]) assert.ok(handed.includes(`\n${line}\n`), line);
    assert.match(press, /showDesktopStatus\("There are no links or weather tiles on the grid\.", \{ tone: "info" \}\);/);
  });

  it("the picture frame is inert and hidden from assistive technology, the captions are text nodes, only a choice is announced and never an empty text", async () => {
    const text = await code();
    const windows = stripComments(await windowsSource());
    assert.match(windows, /stage\.inert = true;\s*stage\.setAttribute\("aria-hidden", "true"\);/);
    const sync = topLevelFunction(text, "syncSizeForAllDialog");
    assert.match(sync, /createNode\("b", null, name\)/);
    assert.match(sync, /if \(spoken && told\) announce\(told\);/);
    assert.doesNotMatch(sync, /innerHTML/);
  });
});

// docs/icon-upload.md (run 78): the row Picture and the tile. The pure part of the payload is run; the rest pins the wiring.
describe("icon upload: the chosen file and the tile", () => {
  const code = async () => stripComments(await source());
  const fn = async (name) => topLevelFunction(await code(), name);
  it("decodes a chosen file without a CORS mode", async () => {
    const decode = topLevelFunction(stripComments(await tileSource()), "decodePicture");
    assert.match(decode, /image\.onerror = \(\) => reject\(/);
    assert.doesNotMatch(decode, /crossOrigin/);
  });

  it("reads the pictures wherever the grid is read, before anything is decided, and Reset grid removes them all (decisions 6 and 8)", async () => {
    const all = await code();
    assert.match(all, /createIconPictureStore\(localStorageArea\)/);
    assert.match(all, /createWidgetsService\(\{[^}]*pictures: iconPictures\s*\}\)/);
    assert.match(topLevelFunction(stripComments(await firstRunSource()), "readStoredDesk"), /const state = await createWidgetsStore\(area\)\.getState\(\);\s*await iconPictures\?\.load\(state\.items\);/);
    assert.match(await fn("resetGrid"), /onReset: \(\) => iconPictures\?\.sweep\(new Set\(\)\)/);
    assert.match(await fn("applyReadDesk"), /if \(isSameValue\(fresh, widgetsState\) && !pictureHasArrived\(fresh\.items\)\) return;/);
  });

  it("the tile: the second tooltip line, its own picture not lazy, the same source everywhere, the colour (decisions 7 to 9)", async () => {
    const tiles = stripComments(await tileSource());
    const tile = topLevelFunction(tiles, "createFavoriteTile");
    assert.match(tile, /button\.title = isPictureMissing\(item\) \? `\$\{item\.label\}\\n\$\{PICTURE_COPY\.missingTitle\}` : item\.label;/);
    assert.match(tile, /getFavoriteIconModel\(item, iconSources\)/);
    const icon = topLevelFunction(tiles, "createFavoriteIconNode");
    assert.match(icon, /if \(!model\.own\) image\.loading = "lazy";/);
    const refresh = topLevelFunction(stripComments(await windowsSource()), "refreshAutoAccent");
    assert.match(refresh, /item\.backgroundColorSource !== "auto" \|\| isPictureMissing\(item\)/);
    // the link window adds the file read in it to the same sources
    const colour = topLevelFunction(stripComments(await windowsSource()), "resolveAutoBackgroundColor");
    assert.match(colour, /resolveAutoBackgroundColor\(item, sources = iconSources\)/);
    assert.match(colour, /getFavoriteIconModel\(item, sources\)/);
  });
});

// A node with what createFavoriteIconNode touches (no DOM in this repo).
function fakeNode(tag = "div", className = "", text = "") {
  const listeners = {};
  const node = {
    tag, className, textContent: text, dataset: {},
    replaceWith: (item) => (node.replacedWith = item),
    setAttribute: () => {},
    addEventListener: (type, listener) => (listeners[type] = listener),
    fire: (type) => listeners[type]?.()
  };
  return node;
}

describe("icon upload: the busy cursor and Auto for an own picture, run", () => {
  const code = async () => stripComments(await source());
  const fn = async (name) => topLevelFunction(await code(), name);
  const statement = async (pattern) => (await code()).match(pattern)[0];
  const MARK = "0123456789abcdef";

  it("every button of a busy desktop dialog shows the wait cursor", async () => {
    const css = async (file) => (await readFile(new URL(`../src/${file}`, import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    const surfaces = await css("surfaces.css");
    assert.match(surfaces, /(^|\n)\.desktop-dialog\[aria-busy="true"\] button \{\s*cursor: wait;\s*\}/);
    assert.doesNotMatch(surfaces, /\.desktop-dialog\[aria-busy="true"\] (input|\.favorite-input)/, "the fields keep their cursor");
  });

  it("Auto writes nothing for an own picture that cannot be loaded; the domain colour stays the answer elsewhere (decision 9)", async () => {
    const run = async ({ item, loads }) => {
      const written = [];
      const sandbox = {
        getFavoriteIconModel,
        iconSources: { faviconBaseUrl: "ext://favicon/", getPicture: () => ({ data: "data:image/webp;base64,AAAA" }) },
        fallbackColorForDomain: () => "#domain",
        loadBrowserImage: async () => {
          if (!loads) throw new Error("cannot decode");
          return {};
        },
        getDefaultFaviconChecker: () => null,
        extractImageBackgroundColor: async () => null, // no colour of its own
        createBrowserCanvas: null,
        isPictureMissing: () => false,
        gridState: () => ({ items: [{ id: "a", url: "https://a.example", domain: "a.example", backgroundColorSource: "auto", ...item }] }),
        widgetsService: { writeAutoAccent: async (_id, _from, color) => (written.push(color), { outcome: "equal" }) },
        currentColumns: () => 12,
        document: {}
      };
      vm.createContext(sandbox);
      const moved = stripComments(await windowsSource());
      const refresh = vm.runInContext(`${topLevelFunction(moved, "resolveAutoBackgroundColor")}\n${topLevelFunction(moved, "refreshAutoAccent")}\n;refreshAutoAccent`, sandbox);
      await refresh("a");
      return written;
    };
    const own = { iconMode: "custom", iconUpload: MARK };
    assert.deepEqual(await run({ item: own, loads: false }), [], "an own picture that cannot be loaded");
    assert.deepEqual(await run({ item: own, loads: true }), ["#domain"], "a picture with no colour of its own");
    assert.deepEqual(await run({ item: { iconMode: "favicon" }, loads: false }), ["#domain"], "a favicon that fails to load");
    assert.deepEqual(await run({ item: { iconMode: "custom", customIconUrl: "https://i.example/a.png" }, loads: false }), ["#domain"], "an address");
  });

  it("an equal state is redrawn only for a letter whose picture has arrived, not for one Chrome cannot decode", async () => {
    const known = new Map();
    const drawn = new Map();
    const item = { id: "a", iconMode: "custom", iconUpload: MARK, label: "A", domain: "a.example" };
    const sandbox = {
      getFavoriteIconModel,
      iconSources: { getPicture: (mark) => known.get(mark) ?? null },
      createNode: (tag, className) => fakeNode(tag, className),
      createFavoriteEmojiNode: null,
      createFavoriteLetterNode: (_item, from) => Object.assign(fakeNode("span"), { dataset: { iconSource: from } }),
      attachDefaultFaviconCheck: () => null,
      CSS: { escape: (value) => value },
      favoritesRoot: { querySelector: (selector) => (drawn.get(item.id)?.dataset.iconSource === "letter" && selector.includes('[data-icon-source="letter"]') ? drawn.get(item.id) : null) }
    };
    vm.createContext(sandbox);
    const tiles = stripComments(await tileSource());
    const parts = [
      tiles.match(/^const isPictureMissing = .*$/m)[0],
      tiles.match(/^const brokenPictures = new Set\(\);/m)[0],
      `const tileNodes = { ${tiles.match(/^\s*pictureFailed: .*$/m)[0]} };`,
      topLevelFunction(tiles, "createFavoriteIconNode"),
      await statement(/^const pictureHasArrived = [\s\S]*?;$/m)
    ];
    const { draw, arrived } = vm.runInContext(`${parts.join("\n")}\n;({ draw: (item) => createFavoriteIconNode(getFavoriteIconModel(item, iconSources), item), arrived: pictureHasArrived })`, sandbox);

    drawn.set(item.id, draw(item));
    assert.equal(arrived([item]), false, "still missing");
    known.set(MARK, { data: "data:image/webp;base64,AAAA" });
    assert.equal(arrived([item]), true, "missing, then arrived");

    const image = draw(item);
    drawn.set(item.id, image);
    assert.equal(arrived([item]), false, "nothing missing");
    image.fire("error");
    drawn.set(item.id, image.replacedWith);
    assert.equal(arrived([item]), false, "a picture that cannot be decoded");
  });
});

// docs/grid-backup.md: what the page does with the file of a grid. The behaviour is the E2E scenario dg-115; here, what a run cannot show.
describe("newtab.js: Export grid and Import grid (docs/grid-backup.md)", () => {
  const code = async () => stripComments(await source());
  const moved = async () => stripComments(await settingsSource()); // the screen of the files (docs/settings-screen.md)

  it("Backup stands between Appearance and About", async () => {
    assert.match(await moved(), /section\(appearanceStep,[^\n]*\n\s*section\(cityStep,[^\n]*\n\s*section\(backupStep,[^\n]*\n\s*section\(aboutStep,/); // the tiles of the first screen
    assert.match(settingsDeps(await code()), /\n  cityStep: weatherScreen\.cityStep,\n/);
  });

  it("the file input is never put into the page (decision 3)", async () => {
    const choose = topLevelFunction(await moved(), "chooseFile");
    assert.match(choose, /input\.type = "file";/);
    assert.match(choose, /input\.accept = "\.json,\.html,\.htm,\.zip";/);
    assert.doesNotMatch(choose, /append|insert|replaceWith|prepend/);
  });

  it("a file is told by its first 4,096 bytes, and its size is checked before the whole of it is read (docs/bookmarks-import.md decision 3)", async () => {
    const read = topLevelFunction(await moved(), "readFile");
    const at = (text) => {
      assert.equal(read.split(text).length, 2, `once: ${text}`);
      return read.indexOf(text);
    };
    const order = ["textOf(file.slice(0, 4096))", 'startsWith("PK\\x03\\x04")', "file.size > BOOKMARKS_FILE_MAX_BYTES", "readBookmarks(await textOf(file))", "file.size > GRID_FILE_MAX_BYTES", "readGridFile(await textOf(file))"].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.equal(read.match(/textOf\(file/g).length, 3, "no other read");
  });

  it("no message of Chrome reaches the page: a text of ours, else the one for the step (decision 3)", async () => {
    const text = await moved();
    assert.match(text, /const OWN_MESSAGES = \[NEWER_WIDGETS_MESSAGE, INVALID_WIDGETS_MESSAGE, SYNC_WRITE_ERROR\];/);
    for (const name of ["exportGrid", "openFile", "importGrid"]) {
      const body = topLevelFunction(text, name);
      assert.match(body, /ownMessage\(error, GRID_READ_ERROR\)/, name);
      assert.doesNotMatch(body, /error\.message/, name);
    }
  });

  it("the cache of the old city goes right after the write: before the pictures, which take their time, and before the new grid is drawn", async () => {
    const run = topLevelFunction(await moved(), "importGrid");
    const clear = run.indexOf("if (done.cityChanged) await weatherCacheStore?.clearCache().catch(() => {});");
    assert.ok(clear > -1 && clear < run.indexOf("restorePictures(") && clear < run.indexOf("takeStoredDesk("));
    assert.match(run, /if \(!failureChipShown\(\)\) showDesktopStatus\(sentences\(healed, text\), \{ tone: "info" \}\);/);
    assert.match(settingsDeps(await code()), /\n  failureChipShown: \(\) => statusLine\.failureChipShown\(\),\n/);
  });

  // Retired (docs/window-shell.md decision 3): the window Import grid, its class shared with the themes and its guard of the next click; the choice is a step of the settings window.
  it("closing the settings window, from any step, guards the next click", async () => {
    assert.match(topLevelFunction(stripComments(await windowsSource()), "closeDesktopDialog"), /const wasOpen = desktopDialogRoot !== null;[\s\S]*?if \(wasOpen\) \{\s*armPostCloseClickGuard\(\);/);
  });
});

// docs/page-services.md decision 8: the whole-file absences pinned above for newtab.js covered the code that now stands in the three modules; they hold there too.
describe("the modules that left newtab.js keep the absences pinned for it", () => {
  const ABSENT = [
    /innerHTML|insertAdjacentHTML|outerHTML/, /favoritesMode/, /favoritesUiState\.js/, /data-favorite-action="cancel"|"Cancel"/, /#favorites-panel/, /favoritesPanelRoot/,
    /iconModel\.type === "image" \? iconModel\.src : ""/, /createNode\("select"/, /\[data-favorite-action="delete"\]/, /Delete inside the edit dialog/, /"close-settings"/,
    /favorites-panel__footer/, /pendingGearFocus/, /ResizeObserver\(publishWeatherReserve\)/, /--weather-reserve/, /createTooltip/, /CHANGE_CITY_SELECTOR/,
    /The request took too long/, /picker\.fail\([^\n]*failure\.message|String\(done\.failure\)/, /weatherLocationError = error/, /\.isDismissed\(\)/, /onFirstRunDismissed/,
    /weatherPromptStore\.dismiss/, /desktop-dialog__city|"text-button"/, /toStored|toDisplayed|originColumn/, /onboarding-wizard__row/, /onboarding-wizard__preview/,
    /createOnboardingStarterPreview/, /removeEventListener\("scroll"/, /Favorite not found|favorites are unavailable|Chrome APIs for favorites/, /alignWaitRings/,
    /desktop-status__reload/, /geocodeCity|weatherService\.setCity/, /formHost/, /weatherOpenLoadStarted = true/, /querySelector\("#weather"\)/, /(?:createNode\("[\w-]+", |className = |classList\.add\()"[^"]*(?<![\w-])(?:counter|tag)(?![\w-])/, /weatherRoot/, /weatherFormError/, /"edit-city"|"cancel-edit-city"/, /startEditingCity|stopEditingCity|isEditingCity/
  ];
  for (const name of ["statusLine.js", "pageTooltip.js", "tileNodes.js", "weatherScreen.js", "firstRunScreen.js", "settingsScreen.js", "windowsScreen.js", "gridActionsScreen.js"]) {
    it(`${name} holds none of them`, async () => {
      const text = await moduleSource(name);
      for (const pattern of ABSENT) assert.doesNotMatch(text, pattern);
    });
  }

  // docs/settings-screen.md decision 8: the absences pinned for newtab.js outside the list above, which the code of the settings could break.
  for (const name of ["settingsScreen.js", "windowsScreen.js", "gridActionsScreen.js"]) {
    it(`${name} holds none of the other absences pinned for newtab.js`, async () => {
      const text = stripComments(await moduleSource(name));
      for (const pattern of [
        /(?:desktopDialogRoot|dialogRoot)(?:\(\))?\??\.setAttribute\("aria-busy"/, /tooltipLayer/, name === "gridActionsScreen.js" ? /(?<![\w-])(?:choice-row|icon-bar)(?![\w-])/ : /(?<![\w-])(?:action-strip|choice-row|icon-bar)(?![\w-])/, // the strip is built by the panel
        /alertSpoken|unreadableAlert(?:Spoken|Done)/
      ]) assert.doesNotMatch(text, pattern);
    });
  }
});
