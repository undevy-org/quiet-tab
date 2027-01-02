// docs/weather-screen.md: the state that moved into src/weatherScreen.js and the questions and requests of decision 5, run with stand-ins
// for the service, the store of the city and the root of the grid. Nothing here draws a node.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { METRIC_LABELS, createWeatherScreen, metricName } from "../src/weatherScreen.js";
import { importedPaths } from "./topLevel.js";

const importedWithoutDocument = typeof document === "undefined";

const BERLIN = { name: "Berlin", country: "Germany", latitude: 52.5, longitude: 13.4 };
const RIGA = { name: "Riga", country: "Latvia", latitude: 56.9, longitude: 24.1 };
const pending = () => new Promise(() => {});
const settled = () => new Promise((resolve) => setImmediate(resolve));

function build({ getLocation = async () => null, selectLocation = pending, initialize = pending } = {}) {
  const deps = {
    weatherService: { initialize: mock.fn(initialize), selectLocation: mock.fn(selectLocation) },
    weatherLocationStore: { getLocation: mock.fn(getLocation) },
    root: { querySelector: () => null, querySelectorAll: () => [] },
    renderFavorites: mock.fn(),
    gridState: () => null,
    gridNewer: () => false,
    gridUnreadable: () => false,
    busy: () => false,
    focusedWidgetId: () => null,
    editTileId: () => "chrome:edit",
    showDesktopStatus: mock.fn(),
    announce: mock.fn(),
    persistentShown: () => false,
    chipHidden: () => true,
    markTextAlign: mock.fn(),
    closeDesktopDialog: mock.fn(),
    windowOpen: () => false,
    refreshWeatherWindow: mock.fn(),
    syncCityShown: mock.fn(),
    tidyStripShown: () => false,
    editMode: () => false,
    focusWidgetTarget: mock.fn()
  };
  return { deps, weather: createWeatherScreen(deps) };
}

describe("the weather screen", () => {
  beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
  afterEach(() => mock.timers.reset());

  it("is imported where there is no document, and the factory touches none (AS-WSC-06)", () => {
    assert.equal(importedWithoutDocument, true);
    const { deps } = build();
    assert.equal(typeof document, "undefined");
    assert.equal(deps.weatherService.initialize.mock.callCount(), 0);
    assert.equal(deps.weatherLocationStore.getLocation.mock.callCount(), 0);
    assert.equal(deps.renderFavorites.mock.callCount(), 0);
  });

  it("names a metric by the id of its tile", () => {
    assert.equal(metricName("weather:uv"), METRIC_LABELS.uv);
  });

  it("two screens share no state", () => {
    const first = build().weather;
    const second = build().weather;
    first.takeStoredCity(BERLIN);
    assert.equal(second.storedLocation(), null);
  });

  it("knows nothing of the city until it is read: no result", () => {
    const { weather } = build();
    assert.equal(weather.cityRead(), false);
    assert.equal(weather.storedLocation(), null);
    assert.equal(weather.currentLocation(), null);
    assert.equal(weather.effectiveWeatherResult(), null);
  });

  it("with the city read and none stored the result is no-location", async () => {
    const { weather } = build();
    await weather.readStoredCity();
    assert.equal(weather.cityRead(), true);
    assert.deepEqual(weather.effectiveWeatherResult(), { status: "no-location", location: null, data: null, error: null });
  });

  it("a city that cannot be read is an error, not a known city", async () => {
    const { weather } = build({ getLocation: async () => { throw new Error("no"); } });
    await weather.readStoredCity();
    assert.equal(weather.cityRead(), false);
    const result = weather.effectiveWeatherResult();
    assert.equal(result.status, "error");
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);
    assert.equal(weather.knownCity(), null);
  });

  it("a saved city: the result of the service is the result of the tiles", async () => {
    const result = { status: "ready", location: BERLIN, data: {}, error: null };
    const { weather } = build({ selectLocation: async () => result });
    assert.deepEqual(await weather.storeCity(BERLIN), { failure: null, changed: true });
    assert.equal(weather.effectiveWeatherResult(), result);
    assert.equal(weather.currentLocation(), BERLIN);
    assert.equal(weather.storedLocation(), BERLIN);
  });

  it("while a known city changes there is no result; the first city keeps what stood", async () => {
    const result = { status: "ready", location: BERLIN, data: {}, error: null };
    const { weather } = build({ selectLocation: async (city) => (city.name === "Berlin" ? result : pending()) });
    await weather.storeCity(BERLIN);
    assert.equal(weather.effectiveWeatherResult(), result);
    void weather.storeCity(RIGA);
    await settled();
    assert.equal(weather.effectiveWeatherResult(), null);
    assert.equal(weather.cancelCityAttempt(), true);
    assert.equal(weather.effectiveWeatherResult(), result, "the old result stands again");

    const first = build().weather;
    await first.readStoredCity();
    void first.storeCity(RIGA);
    await settled();
    assert.equal(first.effectiveWeatherResult()?.status, "no-location");
    first.cancelCityAttempt();
  });

  it("a stored city taken from elsewhere is shown and known; forgetting it leaves none", async () => {
    const { weather } = build();
    await weather.readStoredCity();
    weather.takeStoredCity(BERLIN);
    assert.equal(weather.storedLocation(), BERLIN);
    assert.equal(weather.knownCity(), BERLIN);
    weather.forgetWeather();
    assert.equal(weather.storedLocation(), null);
    assert.equal(weather.currentLocation(), null);
    assert.equal(weather.effectiveWeatherResult()?.status, "no-location");
  });

  it("cancels the saving that runs, once, and the cancelled one answers null", async () => {
    let answer;
    const { weather, deps } = build({ selectLocation: () => new Promise((resolve) => { answer = resolve; }) });
    assert.equal(weather.cancelCityAttempt(), false);
    const saving = weather.storeCity(BERLIN);
    await settled();
    assert.equal(deps.weatherService.selectLocation.mock.callCount(), 1);
    const { isStale } = deps.weatherService.selectLocation.mock.calls[0].arguments[1];
    assert.equal(isStale(), false);
    assert.equal(weather.cancelCityAttempt(), true);
    assert.equal(isStale(), true);
    assert.equal(weather.cancelCityAttempt(), false);
    answer({ status: "ready", location: BERLIN, data: {}, error: null });
    assert.equal(await saving, null);
    assert.equal(weather.storedLocation(), null);
  });

  it("a grid file with a city, once written, drops the saving that runs; a write that fails drops nothing", async () => {
    const { weather } = build({ getLocation: pending });
    void weather.storeCity(BERLIN);
    weather.holdCityFor(Promise.reject(new Error("quota")));
    await settled();
    assert.equal(weather.cancelCityAttempt(), true);

    void weather.storeCity(BERLIN);
    weather.holdCityFor(Promise.resolve());
    await settled();
    assert.equal(weather.cancelCityAttempt(), false);
  });

  it("holds the block of the city that is open, and can be given another", () => {
    const { weather } = build();
    assert.equal(weather.openCityBlock(), null);
    const block = {};
    weather.setCityBlock(block);
    assert.equal(weather.openCityBlock(), block);
    weather.setCityBlock(null);
    assert.equal(weather.openCityBlock(), null);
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

describe("the source of the weather screen (AS-WSC-05)", () => {
  const STATE_NAMES = [
    "weatherResult", "weatherLocation", "weatherLocationError", "weatherLocationKnown", "weatherChanging", "weatherGeneration",
    "weatherRetryToken", "weatherRetryTimer", "weatherTileShown", "weatherOpenLoadStarted", "weatherLoadInFlight", "weatherOnlineMemory",
    "weatherAppearanceQueued", "weatherUi", "cityAttempt", "cityPicker", "cityHold", "cityMessage", "cityMessageTimer"
  ];
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");

  it("the reader of the code keeps identifiers and drops comments and strings", () => {
    const code = codeOf('// weatherUi\n/* cityHold */ const a = "cityPicker" + `cityMessage ${weatherResult} x`; b.weatherLocation; weatherLocationStore(); [...cityAttempt]; /["\']/.test(a);');
    for (const name of ["weatherUi", "cityHold", "cityPicker", "cityMessage", "weatherLocation"]) assert.equal(usesName(code, name), false, name);
    assert.equal(usesName(code, "weatherResult"), true);
    assert.equal(usesName(code, "cityAttempt"), true);
    assert.match(code, /\.test\(a\);/);
  });

  it("newtab.js uses none of the 19 names of the moved state", async () => {
    assert.equal(STATE_NAMES.length, 19);
    const code = codeOf(await read("newtab.js"));
    // the reader swallowed nothing: the brackets still pair, and what stands at the end of the file is still there
    for (const [open, close] of [["{", "}"], ["(", ")"], ["[", "]"]]) assert.equal(code.split(open).length, code.split(close).length, `${open}${close}`);
    assert.ok(usesName(code, "weatherScreen") && usesName(code, "onTabVisibilityChange"));
    assert.deepEqual(STATE_NAMES.filter((name) => usesName(code, name)), []);
    const module = codeOf(await read("weatherScreen.js"));
    assert.deepEqual(STATE_NAMES.filter((name) => !usesName(module, name)), [], "every name is a state of the module");
  });

  // The pins of the module read `deps.x()`: what stands behind each of them is said here.
  it("newtab.js hands the screen exactly these deps", async () => {
    const page = await read("newtab.js");
    const start = page.indexOf("const weatherScreen = createWeatherScreen({\n");
    assert.ok(start > -1);
    const lines = page.slice(start, page.indexOf("\n});", start)).split("\n").slice(1);
    assert.deepEqual(lines, [
      "  weatherService,",
      "  weatherLocationStore,",
      "  root: favoritesRoot,",
      "  renderFavorites: () => renderFavorites(),",
      "  gridState: () => widgetsState,",
      "  gridNewer: () => widgetsNewer,",
      "  gridUnreadable: () => widgetsUnreadable,",
      "  busy: () => favoritesBusy,",
      "  focusedWidgetId: () => focusedWidgetId(),",
      "  editTileId: () => EDIT_TILE_ID,",
      "  showDesktopStatus,",
      "  announce,",
      "  persistentShown: () => statusLine.persistentShown(),",
      "  chipHidden: () => statusLine.chipHidden(),",
      "  markTextAlign: (tile, item, cell) => tileNodes.markTextAlign(tile, item, cell),",
      "  closeDesktopDialog: () => closeDesktopDialog(),",
      "  windowOpen: () => Boolean(windowsScreen.dialogRoot()),",
      "  refreshWeatherWindow: () => windowsScreen.syncWeatherWindow(),",
      "  syncCityShown: () => windowsScreen.syncCityShown(),",
      "  tidyStripShown: () => gridActionsScreen.tidyStripShown(),",
      "  editMode: () => desktopUi.editMode,",
      "  focusWidgetTarget: (targets, options) => focusWidgetTarget(targets, options)"
    ]);
  });

  it("the module imports neither the page script nor another screen module", async () => {
    const paths = importedPaths(await read("weatherScreen.js"));
    assert.ok(paths.length > 0);
    assert.deepEqual(paths.filter((path) => /\/(newtab|statusLine|pageTooltip|tileNodes)\.js$/.test(path)), []);
  });
});
