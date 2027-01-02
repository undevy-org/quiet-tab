// docs/windows-grid-actions.md: the host of the windows, the click guard after a close and the reveal of an added link, moved into
// src/windowsScreen.js. The factory is run with stand-ins (the windows themselves are proved by the E2E set). Nothing here draws a node.
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ADD_TILE_SELECTOR, DIALOG_BACKDROP_GUARD_MS, createWindowsScreen } from "../src/windowsScreen.js";
import { importedPaths } from "./topLevel.js";

const importedWithoutDocument = typeof document === "undefined";

// A deps object that records every name read from it and gives a spy for each, so that any call is visible.
function build() {
  const spies = new Map();
  const deps = new Proxy({}, {
    get(_, name) {
      if (!spies.has(name)) spies.set(name, mock.fn());
      return spies.get(name);
    }
  });
  const listeners = [];
  globalThis.document = { addEventListener: (...args) => listeners.push(args) };
  let screen;
  try {
    screen = createWindowsScreen(deps);
  } finally {
    delete globalThis.document;
  }
  const called = () => [...spies].filter(([, spy]) => spy.mock.callCount() > 0).map(([name]) => name);
  return { screen, listeners, called };
}

describe("the windows screen", () => {
  it("is imported where there is no document; the factory calls nothing of deps and adds the two capture listeners of document (AS-WGA-06)", () => {
    assert.equal(importedWithoutDocument, true);
    const { listeners, called } = build();
    assert.deepEqual(listeners.map(([type, , capture]) => [type, capture]), [["click", true], ["mousedown", true]]);
    assert.deepEqual(called(), []);
  });

  it("returns exactly the eighteen names of decision 5, and the two constants newtab.js reads by name", () => {
    assert.deepEqual(Object.keys(build().screen), [
      "armPostCloseClickGuard", "postCloseGuardActive", "clearPostCloseClickGuard", "createOptionLabel", "readSize", "refreshAutoAccent",
      "applyJustAdded", "isSafelyInsideWindow", "cleanTileCopy", "createStageTile", "syncCityShown", "openDesktopDialog", "closeDesktopDialog",
      "dialogRoot", "dialogShell", "syncWeatherWindow", "openColorPick", "dialogOpener"
    ]);
    assert.equal(ADD_TILE_SELECTOR, '[data-widget-id="chrome:add"]');
    assert.equal(DIALOG_BACKDROP_GUARD_MS, 300);
  });

  it("with no window open the questions answer nothing and a sync does nothing", () => {
    const { screen } = build();
    assert.equal(screen.dialogRoot(), null);
    assert.equal(screen.dialogShell(), null);
    assert.equal(screen.openColorPick(), null);
    assert.equal(screen.syncWeatherWindow(), undefined);
  });

  it("the click guard: armed it swallows a pointer click and a press for 300 ms, not a keyboard click; cleared it swallows nothing", (t) => {
    let now = 1000;
    t.mock.method(performance, "now", () => now);
    const { screen, listeners } = build();
    const [[, click], [, mousedown]] = listeners;
    const swallowed = (listener, detail) => {
      const event = { detail, preventDefault: mock.fn(), stopPropagation: mock.fn() };
      listener(event);
      return [event.preventDefault.mock.callCount(), event.stopPropagation.mock.callCount()];
    };
    assert.equal(screen.postCloseGuardActive(), false);
    assert.deepEqual(swallowed(click, 1), [0, 0]);
    screen.armPostCloseClickGuard();
    now = 1299;
    assert.equal(screen.postCloseGuardActive(), true);
    assert.deepEqual(swallowed(click, 1), [1, 1]);
    assert.deepEqual(swallowed(click, 0), [0, 0]);
    assert.deepEqual(swallowed(mousedown, 1), [1, 0]);
    now = 1300;
    assert.equal(screen.postCloseGuardActive(), false);
    assert.deepEqual(swallowed(click, 1), [0, 0]);
    assert.deepEqual(swallowed(mousedown, 1), [0, 0]);
    screen.armPostCloseClickGuard();
    screen.clearPostCloseClickGuard();
    assert.equal(screen.postCloseGuardActive(), false);
    assert.deepEqual(swallowed(click, 1), [0, 0]);
  });

  it("readSize reads the four sizes and nothing else", () => {
    const { readSize } = build().screen;
    assert.deepEqual(["1x1", "2x1", "1x2", "2x2"].map(readSize), [{ w: 1, h: 1 }, { w: 2, h: 1 }, { w: 1, h: 2 }, { w: 2, h: 2 }]);
    assert.deepEqual(["3x1", "1x1 ", "", null, undefined].map(readSize), [null, null, null, null, null]);
  });
});

// The code of a JavaScript file without comments and without the text of its strings; the expressions of a template stay.
function codeOf(source) {
  let out = "";
  let i = 0;
  const templates = []; // the depth of braces inside each open `${}`
  const template = () => {
    while (i < source.length && source[i] !== "`") {
      if (source[i] === "\\") i += 2;
      else if (source[i] === "$" && source[i + 1] === "{") {
        i += 2;
        templates.push(0);
        out += " ";
        return;
      } else i += 1;
    }
    i += 1;
  };
  while (i < source.length) {
    const c = source[i];
    if (c === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
    } else if (c === "/" && source[i + 1] === "*") {
      i = source.indexOf("*/", i + 2) + 2;
    } else if (c === '"' || c === "'") {
      i += 1;
      while (i < source.length && source[i] !== c) i += source[i] === "\\" ? 2 : 1;
      i += 1;
      out += " ";
    } else if (c === "`") {
      i += 1;
      template();
    } else if (c === "/" && /(?:^|[(,=:[!&|?{};+*%<>-]|\breturn)\s*$/.test(out)) {
      let inClass = false;
      i += 1;
      while (i < source.length && (inClass || source[i] !== "/")) {
        if (source[i] === "\\") i += 1;
        else if (source[i] === "[") inClass = true;
        else if (source[i] === "]") inClass = false;
        i += 1;
      }
      i += 1;
      out += " ";
    } else if (c === "}" && templates.length && templates.at(-1) === 0) {
      templates.pop();
      i += 1;
      out += " ";
      template();
    } else {
      if (templates.length && c === "{") templates[templates.length - 1] += 1;
      if (templates.length && c === "}") templates[templates.length - 1] -= 1;
      out += c;
      i += 1;
    }
  }
  return out;
}

// A whole identifier that is not a property after a dot (a spread `...name` is a use of the name).
const usesName = (code, name) => new RegExp(`(?<![\\w$]|(?<!\\.\\.)\\.)${name}(?![\\w$])`).test(code);

describe("the source of the windows screen (AS-WGA-04, AS-WGA-05, AS-WGA-08, AS-WGA-09)", () => {
  // Decision 3 of the spec without the names newtab.js passes on, those only deps name and the two constants it imports.
  const MOVED_NAMES = [
    "POST_CLOSE_CLICK_GUARD_MS", "postCloseGuardUntil", "clearPostCloseClickGuard", "PICTURE_SLOW_READ_MS", "createSegmentedOption", "createSegmentedControl",
    "createToggleGroup", "emojiPickerHint", "colorPick", "createColorButton", "drawEmojiCanvas", "resolveAutoBackgroundColor",
    "refreshAutoAccent", "ADDED_HIGHLIGHT_MS", "ADDED_EDGE_MARGIN_PX", "justAdded", "justAddedTimer", "clearJustAdded",
    "revealAddedTile", "desktopDialogRoot", "desktopShell", "linkWindow", "weatherWindow", "desktopDialogOpener",
    "desktopDialogOpenedAt", "openLinkWindow", "sourcesWith", "pickScreenColor", "createStageTile", "openWeatherWindow",
    "saveWeather", "saveLink", "finishLinkSave", "createStageMetric", "stageOf", "openConfirm",
    "buildDialogContent", "syncCityShown", "ignoreSecondClick", "quietUnreadableAlert"
  ];
  const PASSED_ON = [
    "armPostCloseClickGuard", "postCloseGuardActive", "applyJustAdded", "isSafelyInsideWindow",
    "openDesktopDialog", "closeDesktopDialog"
  ];
  // Names of the module that newtab.js neither passes on nor uses: their only users are the deps of the other screens.
  const DEPS_ONLY = ["createOptionLabel", "readSize", "cleanTileCopy"];
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  // a key of an object literal is no use of a name
  const withoutKeys = (code) => code.replace(/([{,]\s*)[\w$]+\s*:/g, "$1");

  it("newtab.js uses none of the moved names as a variable", async () => {
    const code = codeOf(await read("newtab.js"));
    // the reader swallowed nothing: the brackets still pair, and what stands at the end of the file is still there
    for (const [open, close] of [["{", "}"], ["(", ")"], ["[", "]"]]) assert.equal(code.split(open).length, code.split(close).length, `${open}${close}`);
    assert.ok(usesName(code, "windowsScreen") && usesName(code, "onTabVisibilityChange"));
    assert.deepEqual([...MOVED_NAMES, ...DEPS_ONLY].filter((name) => usesName(withoutKeys(code), name)), []);
    const module = codeOf(await read("windowsScreen.js"));
    assert.deepEqual([...MOVED_NAMES, ...PASSED_ON, ...DEPS_ONLY].filter((name) => !usesName(module, name)), [], "every name is a name of the module");
  });

  it("a name newtab.js passes on is its one-line pass-on to the object and nothing else", async () => {
    const page = await read("newtab.js");
    for (const name of PASSED_ON) {
      const declared = page.match(new RegExp(`^(?:function|const|let) ${name}\\b.*$`, "gm"));
      assert.equal(declared?.length, 1, name);
      assert.match(declared[0], new RegExp(`^function ${name}\\(([\\w, ]*)\\) \\{ return windowsScreen\\.${name}\\(\\1\\); \\}$`), name);
    }
  });

  it("no top-level name of newtab.js stands bare in the module: a forgotten one would throw only when a window reaches that line", async () => {
    const page = await read("newtab.js");
    const module = codeOf(await read("windowsScreen.js"));
    const imported = (source) => [...source.matchAll(/^import\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(",").map((name) => name.trim()).filter(Boolean));
    const declared = (source) => [...source.matchAll(/^ *(?:export )?(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1]);
    const handed = module.match(/const \{([^}]*)\} = deps;/)[1].split(",").map((entry) => entry.split(":").at(-1).trim());
    const own = new Set([...imported(module), ...declared(module), ...handed]);
    const panel = codeOf(await read("gridActionsScreen.js")); // what has left newtab.js for the panel is as foreign as it was there
    const foreign = [...new Set([...imported(page), ...[...page.matchAll(/^(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1]), ...[...panel.matchAll(/^  (?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1])])].filter((name) => !own.has(name));
    assert.ok(["favoritesBusy", "widgetsState", "statusLine", "weatherScreen", "tileNodes", "settingsScreen", "EDIT_TILE_ID", "gridActionsScreen", "ignoreHeldEnter", "createTheme"].every((name) => foreign.includes(name)), "the list holds the names that became dependencies or stayed");
    const code = withoutKeys(module);
    assert.deepEqual(foreign.filter((name) => usesName(code, name)), []);
  });

  it("the module imports neither the page script nor another screen module", async () => {
    const paths = importedPaths(await read("windowsScreen.js"));
    assert.ok(paths.length > 0);
    assert.deepEqual(paths.filter((path) => /\/(newtab|statusLine|pageTooltip|tileNodes|weatherScreen|firstRunScreen|settingsScreen|gridActionsScreen)\.js$/.test(path)), []);
  });

  it("the module has no top-level state of its own: every `let` stands inside the factory", async () => {
    assert.doesNotMatch(await read("windowsScreen.js"), /^(?:export )?(?:let|var) /m);
  });

  it("newtab.js creates the screen once, in one object, above the weather screen and below the grid state (AS-WGA-09)", async () => {
    const page = await read("newtab.js");
    assert.equal(page.split("createWindowsScreen(").length, 2, "the factory is called once");
    const call = page.indexOf("\nconst windowsScreen = createWindowsScreen({\n");
    assert.ok(call > -1);
    for (const state of ["let widgetsState ", "let desktopUi ", "let favoritesBusy ", "let widgetsUnreadable "]) {
      const at = page.indexOf(`\n${state}`);
      assert.ok(at > -1 && at < call, state);
    }
    assert.ok(call < page.indexOf("createWeatherScreen({"), "above the weather screen");
  });

  // The pins of the module read the names taken from deps: what stands behind each of them is said here.
  it("newtab.js hands the screen exactly these deps (AS-WGA-08)", async () => {
    const page = await read("newtab.js");
    const start = page.indexOf("const windowsScreen = createWindowsScreen({\n");
    assert.ok(start > -1);
    const lines = page.slice(start, page.indexOf("\n});", start)).split("\n").slice(1);
    assert.deepEqual(lines, [
      "  favoritesRoot,",
      "  gridBar,",
      "  rootPx,",
      "  showDesktopStatus,",
      "  ensureFailureShown,",
      "  announce,",
      "  hideTooltip,",
      "  iconPictures,",
      "  iconSources,",
      "  widgetsService,",
      "  weatherService,",
      "  gridState: () => widgetsState,",
      "  setGridState: (state) => setGridState(state),",
      "  desktopUi: () => desktopUi,",
      "  setDesktopUi: (ui) => setDesktopUi(ui),",
      "  busy: () => favoritesBusy,",
      "  editTileId: () => EDIT_TILE_ID,",
      "  openedAsOptions: () => openedAsOptions,",
      "  itemById: (id) => itemById(id),",
      "  resetGrid: () => resetGrid(),",
      "  currentColumns: () => currentColumns(),",
      "  renderFavorites: () => renderFavorites(),",
      "  refreshDeskOnReturn: () => refreshDeskOnReturn(),",
      "  runDesktopMutation: (mutate, options) => runDesktopMutation(mutate, options),",
      "  focusedWidgetId: () => focusedWidgetId(),",
      "  scheduleDeferredDeskRefresh: () => scheduleDeferredDeskRefresh(),",
      "  closeAddMenu: () => closeAddMenu(),",
      "  focusWidgetTarget: (targets, options) => focusWidgetTarget(targets, options),",
      "  prefersReducedMotion: () => prefersReducedMotion(),",
      "  getDefaultFaviconChecker: () => tileNodes.getDefaultFaviconChecker(),",
      "  isPictureMissing: (item) => isPictureMissing(item),",
      "  createFavoriteIconNode: (model, item) => tileNodes.createFavoriteIconNode(model, item),",
      "  createFavoriteTile: (item, cell, icon) => createFavoriteTile(item, cell, icon),",
      "  displayedSize: (item) => tileNodes.displayedSize(item),",
      "  loadBrowserImage: (src) => tileNodes.loadBrowserImage(src),",
      "  decodePicture: (src) => decodePicture(src),",
      "  createBrowserCanvas: (width, height) => createBrowserCanvas(width, height),",
      "  PICTURE_COPY,",
      "  HIDE_COPY,",
      "  metricName,",
      "  effectiveWeatherResult: () => effectiveWeatherResult(),",
      "  knownCity: () => knownCity(),",
      "  createWeatherMetricTile: (item, cell, view, editing) => createWeatherMetricTile(item, cell, view, editing),",
      "  createCityHintTile: (cell, item, editing) => createCityHintTile(cell, item, editing),",
      "  scheduleCityMessage: () => scheduleCityMessage(),",
      "  cityWindowStep: () => weatherScreen.cityWindowStep,",
      "  settingsWindowStep: () => settingsScreen.settingsStep,",
      "  tidyCopy: () => gridActionsScreen.TIDY_COPY,",
      "  tidyButton: () => gridActionsScreen.tidyButton,",
      "  sizeForAllButton: () => gridActionsScreen.sizeForAllButton,",
      "  windowRows: () => gridActionsScreen.windowRows(),",
      "  drawnFills: () => gridActionsScreen.drawnFills(),",
      "  copyDrawnIcon: (item) => gridActionsScreen.copyDrawnIcon(item),",
      "  syncSizeForAllDialog: (root, spoken) => gridActionsScreen.syncSizeForAllDialog(root, spoken),",
      "  confirmTidy: (size) => gridActionsScreen.confirmTidy(size),",
      "  confirmDeleteFavorite: (id) => gridActionsScreen.confirmDeleteFavorite(id),",
      "  hideWeatherMetric: (metricId) => gridActionsScreen.hideWeatherMetric(metricId)"
    ]);
  });
});
