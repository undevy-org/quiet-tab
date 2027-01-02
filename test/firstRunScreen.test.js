// docs/first-run-screen.md: the wizard of the first run and the arrival of a grid, moved into src/firstRunScreen.js. The factory is run with
// stand-ins while no wizard is open (the wizard itself is proved by the E2E set, Accepted exception 1). Nothing here draws a node.
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createFirstRunScreen } from "../src/firstRunScreen.js";
import { importedPaths } from "./topLevel.js";

const importedWithoutDocument = typeof document === "undefined";

const ELIGIBLE_FLAGS = { flagRead: true, dismissed: false, completeRead: true, complete: false, syncedRead: true, synced: false, hasLinks: false };
const GRID = { items: [{ type: "weather-metric", enabled: true }] };

// Every name the factory reads from deps, each a spy: a call of any of them is visible.
function build(over = {}) {
  const spies = [
    "revealDesk", "focusGridContainer", "scheduleDeferredDeskRefresh", "leaveEditModeAfterFailedHeal", "showLayoutRestoreFailure", "healClearedDesk",
    "viewportWidth", "currentColumns", "renderFavorites", "setFavoritesBusy", "startFavoritesAction", "syncPageMoment", "takeStoredDesk",
    "setGridState", "markRowOffsetStale", "showDesktopStatus", "hideTooltip", "createChromeTile", "attachDefaultFaviconCheck",
    "effectiveWeatherResult", "createWeatherMetricTile", "knownCity", "storeCity", "cancelCityAttempt", "openCityBlock", "setCityBlock",
    "cleanTileCopy", "createStageTile", "armPostCloseClickGuard", "clearPostCloseClickGuard", "refreshAutoAccent", "closeAddMenu",
    "focusAfterRenderWithoutScroll", "refreshTheme"
  ];
  const listeners = { add: mock.fn(), remove: mock.fn() };
  const deps = {
    weatherPromptStore: {},
    onboardingStore: { isComplete: mock.fn(), markComplete: mock.fn() },
    iconPictures: null,
    weatherService: {},
    widgetsService: {},
    syncStorageArea: { get: mock.fn(), onChanged: { addListener: listeners.add, removeListener: listeners.remove } },
    faviconBaseUrl: "",
    root: { addEventListener: mock.fn(), querySelector: mock.fn() },
    metricLabels: {},
    gridState: () => null,
    gridNewer: () => false,
    busy: () => false,
    windowOpen: () => false,
    openedAsOptions: () => false,
    editTileId: () => "chrome:edit",
    editTileSelector: () => "[data-widget-id]",
    layoutResetMessage: () => "reset",
    dialogBackdropGuardMs: () => 300,
    cityRead: () => true,
    storedLocation: () => null,
    ...Object.fromEntries(spies.map((name) => [name, mock.fn()])),
    ...over
  };
  const called = () => spies.filter((name) => deps[name].mock?.callCount() > 0);
  return { deps, listeners, called, screen: createFirstRunScreen(deps) };
}

describe("the first-run screen", () => {
  it("is imported where there is no document; the factory creates no node, adds no listener and reads nothing (AS-FRS-06)", () => {
    assert.equal(importedWithoutDocument, true);
    const { deps, listeners, called } = build();
    assert.equal(typeof document, "undefined");
    assert.equal(listeners.add.mock.callCount(), 0);
    assert.equal(deps.root.addEventListener.mock.callCount(), 0);
    assert.equal(deps.syncStorageArea.get.mock.callCount(), 0);
    assert.equal(deps.onboardingStore.isComplete.mock.callCount(), 0);
    assert.deepEqual(called(), []);
  });

  it("while no wizard is open: no root, no work, step 1, and the two requests do nothing", () => {
    const { screen, called, listeners } = build();
    assert.equal(screen.openWizardRoot(), null);
    assert.equal(screen.wizardHoldsWork(), false);
    assert.equal(screen.wizardDepth(), 0);
    assert.doesNotThrow(() => screen.refreshWizardPreview());
    assert.doesNotThrow(() => screen.tabShown());
    assert.deepEqual(called(), []);
    assert.equal(listeners.remove.mock.callCount(), 0);
  });

  it("a step that never changed is not fresh once the guard of a window has passed", (t) => {
    t.mock.method(performance, "now", () => 300);
    assert.equal(build().screen.wizardFresh(), false);
    assert.equal(build({ dialogBackdropGuardMs: () => 301 }).screen.wizardFresh(), true, "the length is read through deps");
  });

  it("promptLiveState: the five fields from the answers of deps, read at the moment of the call", () => {
    let state = null;
    let newer = false;
    let read = false;
    let location = null;
    const { screen } = build({ gridState: () => state, gridNewer: () => newer, cityRead: () => read, storedLocation: () => location });
    assert.deepEqual(screen.promptLiveState(), { locationRead: false, hasLocation: false, anyMetricEnabled: false, weatherAvailable: true, gridLocked: false });
    state = GRID;
    newer = true;
    read = true;
    location = { name: "Riga" };
    assert.deepEqual(screen.promptLiveState(), { locationRead: true, hasLocation: true, anyMetricEnabled: true, weatherAvailable: true, gridLocked: true });
    for (const missing of ["weatherService", "weatherPromptStore", "onboardingStore"]) {
      assert.equal(build({ [missing]: null }).screen.promptLiveState().weatherAvailable, false, missing);
    }
    state = { items: [{ type: "weather-metric", enabled: false }, { type: "favorite", enabled: true }] };
    assert.equal(screen.promptLiveState().anyMetricEnabled, false);
  });

  it("maybeShowOnboardingWizard leaves without a wizard when the page was opened as options or a window is open", () => {
    // the premise: with these answers the wizard is due, and without a document the showing of it throws
    assert.throws(() => build({ gridState: () => GRID }).screen.maybeShowOnboardingWizard(ELIGIBLE_FLAGS), ReferenceError);
    for (const over of [{ openedAsOptions: () => true }, { windowOpen: () => true }]) {
      const { screen, called, listeners } = build({ gridState: () => GRID, ...over });
      assert.doesNotThrow(() => screen.maybeShowOnboardingWizard(ELIGIBLE_FLAGS));
      assert.equal(screen.openWizardRoot(), null);
      assert.equal(listeners.add.mock.callCount(), 0);
      assert.deepEqual(called(), []);
    }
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

describe("the source of the first-run screen (AS-FRS-05, AS-FRS-08)", () => {
  const STATE_NAMES = [
    "onboardingWizardShownThisLoad", "onboardingWizardRoot", "onboardingWizardHadFocus", "wizardShell", "wizardWorks", "wizardStepAt",
    "onboardingStarterChecks", "onboardingStartersCommitted", "onboardingFlagWriteFailedOnce", "wizardPreview", "wizardCityStep",
    "wizardStartersStep", "onboardingHealOutcome", "arrivalCreatedAt", "onboardingOwnIds", "arrivalHeld", "arrivalAgain", "arrivalWake",
    "arrivalRun", "arrivalMessageWaits"
  ];
  const STEP_NAMES = ["cityWizardStep", "startersStep"];
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");

  it("newtab.js uses none of the 20 names of the moved state, nor the two steps", async () => {
    assert.equal(STATE_NAMES.length, 20);
    const code = codeOf(await read("newtab.js"));
    // the reader swallowed nothing: the brackets still pair, and what stands at the end of the file is still there
    for (const [open, close] of [["{", "}"], ["(", ")"], ["[", "]"]]) assert.equal(code.split(open).length, code.split(close).length, `${open}${close}`);
    assert.ok(usesName(code, "firstRunScreen") && usesName(code, "onTabVisibilityChange"));
    assert.deepEqual([...STATE_NAMES, ...STEP_NAMES].filter((name) => usesName(code, name)), []);
    const module = codeOf(await read("firstRunScreen.js"));
    assert.deepEqual([...STATE_NAMES, ...STEP_NAMES].filter((name) => !usesName(module, name)), [], "every name is a name of the module");
  });

  it("the module writes no state of another screen", async () => {
    const module = codeOf(await read("firstRunScreen.js"));
    for (const name of ["widgetsState", "rowOffsetStale", "pendingFocus"]) assert.doesNotMatch(module, new RegExp(`(?<![\\w$.])${name}(?:\\.[\\w$]+)?\\s*=(?!=)`), name);
  });

  it("no top-level name of newtab.js stands bare in the module: a forgotten one would throw only when the wizard reaches that line", async () => {
    const page = await read("newtab.js");
    const module = codeOf(await read("firstRunScreen.js"));
    const imported = (source) => [...source.matchAll(/^import\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(",").map((name) => name.trim()).filter(Boolean));
    const declared = (source) => [...source.matchAll(/^ *(?:export )?(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1]);
    const handed = module.match(/const \{([^}]*)\} = deps;/)[1].split(",").map((entry) => entry.split(":").at(-1).trim());
    const own = new Set([...imported(module), ...declared(module), ...handed]);
    const foreign = [...new Set([...imported(page), ...[...page.matchAll(/^(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1])])].filter((name) => !own.has(name));
    assert.ok(["widgetsState", "widgetsNewer", "favoritesBusy", "windowsScreen", "openedAsOptions", "theme", "EDIT_TILE_ID", "EDIT_TILE_SELECTOR", "LAYOUT_RESET_MESSAGE", "DIALOG_BACKDROP_GUARD_MS", "weatherScreen", "tileNodes"].every((name) => foreign.includes(name)), "the list holds the names that became dependencies");
    // a key of an object literal is no use of a name
    const code = module.replace(/([{,]\s*)[\w$]+\s*:/g, "$1");
    assert.deepEqual(foreign.filter((name) => usesName(code, name)), []);
  });

  // Without an open wizard the condition changes nothing a stand-in can see: the run behind it leaves at once.
  it("a return to the tab reads the arrival only while the wizard is open, and shows a message that waits", async () => {
    assert.match(await read("firstRunScreen.js"), /tabShown\(\) \{\s*if \(onboardingWizardRoot\) onSyncChanged\(\);\s*if \(arrivalMessageWaits\) showArrivalMessage\(\);\s*\}/);
  });

  it("the module imports neither the page script nor another screen module", async () => {
    const paths = importedPaths(await read("firstRunScreen.js"));
    assert.ok(paths.length > 0);
    assert.deepEqual(paths.filter((path) => /\/(newtab|statusLine|pageTooltip|tileNodes|weatherScreen)\.js$/.test(path)), []);
  });

  it("the module has no top-level state of its own: every `let` stands inside the factory", async () => {
    assert.doesNotMatch(await read("firstRunScreen.js"), /^(?:export )?(?:let|var) /m);
  });

  // The pins of the module read `deps.x()` and the names taken from deps: what stands behind each of them is said here.
  it("newtab.js hands the screen exactly these deps (AS-FRS-08)", async () => {
    const page = await read("newtab.js");
    const start = page.indexOf("const firstRunScreen = createFirstRunScreen({\n");
    assert.ok(start > -1);
    const lines = page.slice(start, page.indexOf("\n});", start)).split("\n").slice(1);
    assert.deepEqual(lines, [
      "  weatherPromptStore,",
      "  onboardingStore,",
      "  iconPictures,",
      "  weatherService,",
      "  widgetsService,",
      "  syncStorageArea,",
      "  faviconBaseUrl,",
      "  root: favoritesRoot,",
      "  metricLabels: METRIC_LABELS,",
      "  gridState: () => widgetsState,",
      "  setGridState: (state) => setGridState(state),",
      "  gridNewer: () => widgetsNewer,",
      "  busy: () => favoritesBusy,",
      "  windowOpen: () => Boolean(windowsScreen.dialogRoot()),",
      "  openedAsOptions: () => openedAsOptions,",
      "  editTileId: () => EDIT_TILE_ID,",
      "  editTileSelector: () => EDIT_TILE_SELECTOR,",
      "  layoutResetMessage: () => LAYOUT_RESET_MESSAGE,",
      "  dialogBackdropGuardMs: () => DIALOG_BACKDROP_GUARD_MS,",
      "  revealDesk: () => revealDesk(),",
      "  focusGridContainer: (options) => focusGridContainer(options),",
      "  scheduleDeferredDeskRefresh: () => scheduleDeferredDeskRefresh(),",
      "  leaveEditModeAfterFailedHeal: () => leaveEditModeAfterFailedHeal(),",
      "  showLayoutRestoreFailure: () => showLayoutRestoreFailure(),",
      "  healClearedDesk: (state) => healClearedDesk(state),",
      "  viewportWidth: () => viewportWidth(),",
      "  currentColumns: () => currentColumns(),",
      "  renderFavorites: () => renderFavorites(),",
      "  setFavoritesBusy: (busy) => setFavoritesBusy(busy),",
      "  startFavoritesAction: (options) => startFavoritesAction(options),",
      "  syncPageMoment: () => syncPageMoment(),",
      "  takeStoredDesk: (desk) => takeStoredDesk(desk),",
      "  markRowOffsetStale: () => markRowOffsetStale(),",
      "  showDesktopStatus,",
      "  hideTooltip,",
      "  createChromeTile,",
      "  attachDefaultFaviconCheck: (image, url, makeLetter) => tileNodes.attachDefaultFaviconCheck(image, url, makeLetter),",
      "  effectiveWeatherResult,",
      "  createWeatherMetricTile,",
      "  knownCity,",
      "  storeCity: (city, options) => weatherScreen.storeCity(city, options),",
      "  cancelCityAttempt: () => weatherScreen.cancelCityAttempt(),",
      "  cityRead: () => weatherScreen.cityRead(),",
      "  storedLocation: () => weatherScreen.storedLocation(),",
      "  openCityBlock: () => weatherScreen.openCityBlock(),",
      "  setCityBlock: (block) => weatherScreen.setCityBlock(block),",
      "  cleanTileCopy: (tile, size) => windowsScreen.cleanTileCopy(tile, size),",
      "  createStageTile: (link, size, icon, chosen) => windowsScreen.createStageTile(link, size, icon, chosen),",
      "  armPostCloseClickGuard: () => windowsScreen.armPostCloseClickGuard(),",
      "  clearPostCloseClickGuard: () => windowsScreen.clearPostCloseClickGuard(),",
      "  refreshAutoAccent: (id) => windowsScreen.refreshAutoAccent(id),",
      "  closeAddMenu: () => closeAddMenu(),",
      "  focusAfterRenderWithoutScroll: (targets) => focusAfterRenderWithoutScroll(targets),",
      "  refreshTheme: () => theme.refresh()"
    ]);
  });
});
