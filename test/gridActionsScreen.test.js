// docs/windows-grid-actions.md: the panel of edit mode, the confirmed delete of a link and the hide and return of a weather tile,
// moved into src/gridActionsScreen.js. The factory is run with stand-ins (the panel itself is proved by the E2E set).
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createGridActionsScreen } from "../src/gridActionsScreen.js";
import { importedPaths } from "./topLevel.js";

const importedWithoutDocument = typeof document === "undefined";

// A node that records what is done to it.
function fakeNode(name) {
  const node = { name, attributes: new Map(), appended: [], heard: [] };
  node.append = (...children) => node.appended.push(...children);
  node.addEventListener = (type) => node.heard.push(type);
  node.setAttribute = (key, value) => node.attributes.set(key, value);
  node.toggleAttribute = (key, on) => node.attributes.set(key, on);
  return node;
}

// The factory with stand-ins for the document, the window and localStorage; the deps record every name read and called.
// The two makers of buttons give nodes, every other dep answers nothing.
function build(stored = null) {
  const made = { createIconButton: (className, text) => fakeNode(text), createOptionLabel: (text) => fakeNode(text) };
  const favoritesRoot = fakeNode("favorites");
  const spies = new Map();
  const deps = new Proxy({}, {
    get(_, name) {
      if (name === "favoritesRoot") return favoritesRoot;
      if (!spies.has(name)) spies.set(name, mock.fn(made[name]));
      return spies.get(name);
    }
  });
  const panel = fakeNode("#grid-actions");
  const strip = fakeNode("#grid-strip");
  const heard = [];
  const read = [];
  globalThis.document = { querySelector: (selector) => ({ "#grid-actions": panel, "#grid-strip": strip })[selector], createElement: (tag) => fakeNode(tag) };
  globalThis.window = { addEventListener: (type) => heard.push(type) };
  globalThis.localStorage = { getItem: (key) => (read.push(key), stored) };
  let screen;
  try {
    screen = createGridActionsScreen(deps);
  } finally {
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.localStorage;
  }
  const called = () => [...spies].filter(([, spy]) => spy.mock.callCount() > 0).map(([name, spy]) => [name, spy.mock.callCount()]);
  return { screen, panel, strip, favoritesRoot, heard, read, called };
}

describe("the grid actions screen", () => {
  it("is imported where there is no document; the factory calls only the two makers of buttons (AS-WGA-06)", () => {
    assert.equal(importedWithoutDocument, true);
    assert.deepEqual(build().called(), [["createIconButton", 2], ["createOptionLabel", 1]]);
  });

  it("returns exactly the fourteen names of decision 5", () => {
    const { screen, panel } = build();
    assert.deepEqual(Object.keys(screen), [
      "windowRows", "drawnFills", "copyDrawnIcon", "syncSizeForAllDialog", "confirmTidy", "confirmDeleteFavorite", "hideWeatherMetric",
      "restoreWeatherMetric", "endTidyStrip", "TIDY_COPY", "tidyStripShown", "tidyButton", "sizeForAllButton", "panel"
    ]);
    assert.equal(screen.panel, panel);
    assert.equal(screen.tidyStripShown(), false);
    assert.equal(screen.TIDY_COPY.length, 3);
  });

  it("the factory does the work of decision 6: three buttons in the panel with their presses, the stored choice of the lines, the storage listener", () => {
    const { screen, panel, favoritesRoot, heard, read } = build();
    assert.deepEqual(panel.appended.slice(0, 2), [screen.tidyButton, screen.sizeForAllButton]);
    assert.equal(panel.appended.length, 3);
    const lines = panel.appended[2];
    assert.deepEqual(lines.appended.map((node) => node.name), ["Grid lines"]);
    for (const button of panel.appended) {
      assert.deepEqual(button.heard, ["click"], button.name);
      assert.equal(button.type, "button", button.name);
    }
    assert.deepEqual(read, ["quietTabGridLines"]);
    assert.equal(lines.attributes.get("aria-pressed"), "true");
    assert.equal(favoritesRoot.attributes.get("data-grid-lines"), true);
    assert.deepEqual(heard, ["storage"]);
    assert.equal(build("off").favoritesRoot.attributes.get("data-grid-lines"), false);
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

describe("the source of the grid actions screen (AS-WGA-04, AS-WGA-05, AS-WGA-08, AS-WGA-09)", () => {
  // Decision 3 of the spec without the names newtab.js passes on.
  const MOVED_NAMES = [
    "TIDY_COPY", "ALREADY_TIDY_MESSAGE", "TIDY_STRIP_MS", "tidyButton", "sizeForAllButton", "GRID_LINES_KEY", "gridLines", "gridLinesButton",
    "gridActions", "showGridLines", "readGridLines", "gridStrip", "tidyStrip", "drawnFills", "copyDrawnIcon", "syncSizeStage",
    "syncSizeForAllDialog", "pressSizeForAll", "pressTidy", "confirmTidy", "undoTidy", "tickTidyStrip", "showTidyStrip",
    "confirmDeleteFavorite", "hideWeatherMetric"
  ];
  const PASSED_ON = ["windowRows", "endTidyStrip", "restoreWeatherMetric"];
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  // a key of an object literal is no use of a name
  const withoutKeys = (code) => code.replace(/([{,]\s*)[\w$]+\s*:/g, "$1");

  it("newtab.js uses none of the moved names as a variable", async () => {
    const code = codeOf(await read("newtab.js"));
    // the reader swallowed nothing: the brackets still pair, and what stands at the end of the file is still there
    for (const [open, close] of [["{", "}"], ["(", ")"], ["[", "]"]]) assert.equal(code.split(open).length, code.split(close).length, `${open}${close}`);
    assert.ok(usesName(code, "gridActionsScreen") && usesName(code, "onTabVisibilityChange"));
    assert.deepEqual(MOVED_NAMES.filter((name) => usesName(withoutKeys(code), name)), []);
    const module = codeOf(await read("gridActionsScreen.js"));
    assert.deepEqual([...MOVED_NAMES, ...PASSED_ON].filter((name) => !usesName(module, name)), [], "every name is a name of the module");
  });

  it("a name newtab.js passes on is its one-line pass-on to the object and nothing else", async () => {
    const page = await read("newtab.js");
    for (const name of PASSED_ON) {
      const declared = page.match(new RegExp(`^(?:function|const|let) ${name}\\b.*$`, "gm"));
      assert.equal(declared?.length, 1, name);
      assert.match(declared[0], new RegExp(`^function ${name}\\(([\\w, ]*)\\) \\{ return gridActionsScreen\\.${name}\\(\\1\\); \\}$`), name);
    }
  });

  it("no top-level name of newtab.js stands bare in the module: a forgotten one would throw only when the panel reaches that line", async () => {
    const page = await read("newtab.js");
    const module = codeOf(await read("gridActionsScreen.js"));
    const imported = (source) => [...source.matchAll(/^import\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(",").map((name) => name.trim()).filter(Boolean));
    const declared = (source) => [...source.matchAll(/^ *(?:export )?(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1]);
    const handed = module.match(/const \{([^}]*)\} = deps;/)[1].split(",").map((entry) => entry.split(":").at(-1).trim());
    const own = new Set([...imported(module), ...declared(module), ...handed]);
    const windows = codeOf(await read("windowsScreen.js")); // what has left newtab.js for the windows is as foreign as it was there
    const foreign = [...new Set([...imported(page), ...[...page.matchAll(/^(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1]), ...[...windows.matchAll(/^  (?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1])])].filter((name) => !own.has(name));
    assert.ok(["favoritesBusy", "widgetsState", "statusLine", "weatherScreen", "tileNodes", "windowsScreen", "EDIT_TILE_ID", "ignoreHeldEnter", "desktopDialogRoot"].every((name) => foreign.includes(name)), "the list holds the names that became dependencies or stayed");
    const code = withoutKeys(module);
    assert.deepEqual(foreign.filter((name) => usesName(code, name)), []);
  });

  it("the module imports neither the page script nor another screen module, and the windows screen does not import it", async () => {
    const screens = /\/(newtab|statusLine|pageTooltip|tileNodes|weatherScreen|firstRunScreen|settingsScreen|windowsScreen)\.js$/;
    const paths = importedPaths(await read("gridActionsScreen.js"));
    assert.ok(paths.length > 0);
    assert.deepEqual(paths.filter((path) => screens.test(path)), []);
    assert.deepEqual(importedPaths(await read("windowsScreen.js")).filter((path) => path.endsWith("/gridActionsScreen.js")), []);
  });

  it("the module has no top-level state of its own: every `let` stands inside the factory", async () => {
    assert.doesNotMatch(await read("gridActionsScreen.js"), /^(?:export )?(?:let|var) /m);
  });

  it("newtab.js creates the screen once, in one object, below resetGrid and above focusWidgetTarget (AS-WGA-09)", async () => {
    const page = await read("newtab.js");
    assert.equal(page.split("createGridActionsScreen(").length, 2, "the factory is called once");
    const call = page.indexOf("\nconst gridActionsScreen = createGridActionsScreen({\n");
    assert.ok(call > -1);
    const reset = page.indexOf("\nasync function resetGrid(");
    assert.ok(reset > -1 && reset < call, "below resetGrid");
    assert.ok(call < page.indexOf("\nfunction focusWidgetTarget("), "above focusWidgetTarget");
    assert.match(page, /^import \{[^}]*\bHIDE_COPY\b[^}]*\} from "\.\/weatherScreen\.js";$/m); // an import, there before any call
    // what is handed by value stands above the call
    for (const declared of ["const favoritesRoot ", "const widgetsService ", "const weatherService ", "function showDesktopStatus(", "function announce(", "function writeActionRoom("]) {
      const at = page.indexOf(`\n${declared}`);
      assert.ok(at > -1 && at < call, declared);
    }
  });

  // The pins of the module read the names taken from deps: what stands behind each of them is said here.
  it("newtab.js hands the screen exactly these deps (AS-WGA-08)", async () => {
    const page = await read("newtab.js");
    const start = page.indexOf("const gridActionsScreen = createGridActionsScreen({\n");
    assert.ok(start > -1);
    const lines = page.slice(start, page.indexOf("\n});", start)).split("\n").slice(1);
    assert.deepEqual(lines, [
      "  favoritesRoot,",
      "  showDesktopStatus,",
      "  announce,",
      "  writeActionRoom,",
      "  widgetsService,",
      "  weatherService,",
      "  gridState: () => widgetsState,",
      "  busy: () => favoritesBusy,",
      "  desktopUi: () => desktopUi,",
      "  editTileId: () => EDIT_TILE_ID,",
      "  currentColumns: () => currentColumns(),",
      "  viewportWidth: () => viewportWidth(),",
      "  applyGridMetrics: () => applyGridMetrics(),",
      "  placeTile: (node, cell) => placeTile(node, cell),",
      "  renderFavorites: () => renderFavorites(),",
      "  runDesktopMutation: (mutate, options) => runDesktopMutation(mutate, options),",
      "  focusWidgetTarget: (targets, options) => focusWidgetTarget(targets, options),",
      "  neighborTargets: (domId) => neighborTargets(domId),",
      "  noteReReadState: (state) => noteReReadState(state),",
      "  markRowOffsetStale: () => markRowOffsetStale(),",
      "  pageRowOffset: () => pageRowOffset,",
      "  setPageRowOffset: (row) => setPageRowOffset(row),",
      "  offsetWindow: () => offsetWindow,",
      "  windowKey: () => windowKey(),",
      "  scheduleCityMessage: () => scheduleCityMessage(),",
      "  createIconButton: (className, text, iconName) => createIconButton(className, text, iconName),",
      "  createFavoriteLetterNode: (item, source) => tileNodes.createFavoriteLetterNode(item, source),",
      "  createFavoriteTile: (item, cell, icon) => createFavoriteTile(item, cell, icon),",
      "  createCityHintTile: (cell, item, editing) => createCityHintTile(cell, item, editing),",
      "  createWeatherMetricTile: (item, cell, view, editing) => createWeatherMetricTile(item, cell, view, editing),",
      "  effectiveWeatherResult: () => effectiveWeatherResult(),",
      "  currentLocation: () => weatherScreen.currentLocation(),",
      "  HIDE_COPY,",
      "  openDesktopDialog: (dialog, options) => openDesktopDialog(dialog, options),",
      "  closeDesktopDialog: (options) => closeDesktopDialog(options),",
      "  armPostCloseClickGuard: () => armPostCloseClickGuard(),",
      "  createOptionLabel: (text, kind) => windowsScreen.createOptionLabel(text, kind),",
      "  readSize: (value) => windowsScreen.readSize(value),",
      "  cleanTileCopy: (tile, size) => windowsScreen.cleanTileCopy(tile, size),",
      "  dialogRoot: () => windowsScreen.dialogRoot(),",
      "  dialogOpener: () => windowsScreen.dialogOpener()"
    ]);
  });
});
