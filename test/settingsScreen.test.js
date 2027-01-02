// docs/settings-screen.md: the settings window and its files, moved into src/settingsScreen.js. The factory is run with stand-ins
// (the window itself is proved by the E2E set, Accepted exception 1). Nothing here draws a node.
import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createSettingsScreen } from "../src/settingsScreen.js";
import { importedPaths } from "./topLevel.js";

const importedWithoutDocument = typeof document === "undefined";

// Every function the factory reads from deps, each a spy: a call of any of them is visible.
function build(over = {}) {
  const spies = [
    "gearTileId", "layoutResetMessage", "busy", "runDesktopMutation", "renderFavorites", "takeStoredDesk", "showDesktopStatus", "shownText",
    "failureChipShown", "decodePicture", "createBrowserCanvas", "knownCity", "dropShownCity", "holdCityFor", "storedLocation",
    "openDesktopDialog", "closeDesktopDialog", "desktopShell", "desktopDialogRoot"
  ];
  const calls = []; // of the methods of the objects handed over
  const object = (name, methods) => Object.fromEntries(methods.map((method) => [method, mock.fn(() => calls.push(`${name}.${method}`))]));
  const deps = {
    chromeApi: { runtime: object("chromeApi", ["getManifest"]) },
    widgetsStore: object("widgetsStore", ["assertWritable", "getState", "getRoom"]),
    iconPictures: object("iconPictures", ["read"]),
    widgetsService: object("widgetsService", ["replaceGrid", "addMissing", "restorePictures"]),
    weatherLocationStore: object("weatherLocationStore", ["getLocation"]),
    weatherCacheStore: object("weatherCacheStore", ["clearCache"]),
    theme: { state: { theme: "system" }, ...object("theme", ["choose", "refresh"]) },
    cityStep: { name: "city", title: "City" },
    ...Object.fromEntries(spies.map((name) => [name, mock.fn()])),
    ...over
  };
  const called = () => [...spies.filter((name) => deps[name].mock.callCount() > 0), ...calls];
  return { deps, called, screen: createSettingsScreen(deps) };
}

describe("the settings screen", () => {
  it("is imported where there is no document; the factory creates no node and calls nothing of deps (AS-SET-06)", () => {
    assert.equal(importedWithoutDocument, true);
    const { called } = build(); // a node or a listener made here would throw: there is no document and no window
    assert.equal(typeof document, "undefined");
    assert.equal(typeof window, "undefined");
    assert.deepEqual(called(), []);
  });

  it("returns exactly openSettings and settingsStep, with the name and the title of the step", () => {
    const { screen } = build();
    assert.deepEqual(Object.keys(screen), ["openSettings", "settingsStep"]);
    assert.equal(screen.settingsStep.name, "settings");
    assert.equal(screen.settingsStep.title, "Settings");
    assert.equal(typeof screen.settingsStep.build, "function");
  });

  it("openSettings asks the window for the kind settings, with the Settings tile as the opener, read at the moment of the call", () => {
    let tile = "chrome:settings";
    const { screen, deps, called } = build({ gearTileId: mock.fn(() => tile) });
    screen.openSettings();
    tile = "chrome:other";
    screen.openSettings();
    assert.deepEqual(deps.openDesktopDialog.mock.calls.map((call) => call.arguments), [
      [{ kind: "settings" }, { opener: { id: "chrome:settings", badge: false } }],
      [{ kind: "settings" }, { opener: { id: "chrome:other", badge: false } }]
    ]);
    assert.deepEqual(called(), ["gearTileId", "openDesktopDialog"]);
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

describe("the source of the settings screen (AS-SET-04, AS-SET-05, AS-SET-08)", () => {
  // Decision 3 of the spec without openSettings, which newtab.js passes on.
  const MOVED_NAMES = [
    "createThemePicture", "exportGrid", "chooseFile", "readFile", "openFile", "importSummary", "redrawFilePicture", "importGrid", "runImport",
    "createFolderRow", "settingsStep", "appearanceStep", "backupStep", "aboutStep", "fileStep", "exportStep", "importStep", "bookmarksStep",
    "importChoiceStep", "foldersStep", "ABOUT_LINKS", "THEMES", "appVersion", "themeName", "numberOf", "countOf", "sentences", "unread",
    "GRID_READ_ERROR", "OWN_MESSAGES", "ownMessage", "fullBecause", "createSaveFirst"
  ];
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");

  it("newtab.js uses none of the moved names as a variable; the one read is settingsScreen.settingsStep", async () => {
    const code = codeOf(await read("newtab.js"));
    // the reader swallowed nothing: the brackets still pair, and what stands at the end of the file is still there
    for (const [open, close] of [["{", "}"], ["(", ")"], ["[", "]"]]) assert.equal(code.split(open).length, code.split(close).length, `${open}${close}`);
    assert.ok(usesName(code, "settingsScreen") && usesName(code, "onTabVisibilityChange"));
    assert.deepEqual(MOVED_NAMES.filter((name) => usesName(code, name)), []);
    assert.deepEqual(code.match(/[\w$]*\??\.settingsStep(?![\w$])/g), ["settingsScreen.settingsStep"]);
    const module = codeOf(await read("settingsScreen.js"));
    assert.deepEqual(MOVED_NAMES.filter((name) => !usesName(module, name)), [], "every name is a name of the module");
  });

  it("no top-level name of newtab.js stands bare in the module: a forgotten one would throw only when the window reaches that line", async () => {
    const page = await read("newtab.js");
    const module = codeOf(await read("settingsScreen.js"));
    const imported = (source) => [...source.matchAll(/^import\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(",").map((name) => name.trim()).filter(Boolean));
    const declared = (source) => [...source.matchAll(/^ *(?:export )?(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1]);
    const handed = module.match(/const \{([^}]*)\} = deps;/)[1].split(",").map((entry) => entry.split(":").at(-1).trim());
    const own = new Set([...imported(module), ...declared(module), ...handed]);
    const foreign = [...new Set([...imported(page), ...[...page.matchAll(/^(?:async )?(?:function|const|let) ([\w$]+)/gm)].map((m) => m[1])])].filter((name) => !own.has(name));
    assert.ok(["favoritesBusy", "statusLine", "weatherScreen", "tileNodes", "GEAR_TILE_ID", "LAYOUT_RESET_MESSAGE", "openedAsOptions", "ignoreHeldEnter", "createTheme"].every((name) => foreign.includes(name)), "the list holds the names that became dependencies or stayed");
    // a key of an object literal is no use of a name
    const code = module.replace(/([{,]\s*)[\w$]+\s*:/g, "$1");
    assert.deepEqual(foreign.filter((name) => usesName(code, name)), []);
  });

  it("the module imports neither the page script, nor another screen module, nor theme.js", async () => {
    const paths = importedPaths(await read("settingsScreen.js"));
    assert.ok(paths.length > 0);
    assert.deepEqual(paths.filter((path) => /\/(newtab|statusLine|pageTooltip|tileNodes|weatherScreen|firstRunScreen|theme)\.js$/.test(path)), []);
  });

  it("the module has no top-level state of its own: every `let` stands inside the factory", async () => {
    assert.doesNotMatch(await read("settingsScreen.js"), /^(?:export )?(?:let|var) /m);
  });

  it("newtab.js keeps one object of the factory and passes openSettings on", async () => {
    const page = await read("newtab.js");
    assert.equal(page.split("createSettingsScreen(").length, 2, "the factory is called once");
    assert.match(page, /^function openSettings\(\) \{ return settingsScreen\.openSettings\(\); \}$/m);
  });

  // The pins of the module read the names taken from deps: what stands behind each of them is said here.
  it("newtab.js hands the screen exactly these deps (AS-SET-08)", async () => {
    const page = await read("newtab.js");
    const start = page.indexOf("const settingsScreen = createSettingsScreen({\n");
    assert.ok(start > -1);
    const lines = page.slice(start, page.indexOf("\n});", start)).split("\n").slice(1);
    assert.deepEqual(lines, [
      "  chromeApi,",
      "  widgetsStore,",
      "  iconPictures,",
      "  widgetsService,",
      "  weatherLocationStore,",
      "  weatherCacheStore,",
      "  theme,",
      "  cityStep: weatherScreen.cityStep,",
      "  gearTileId: () => GEAR_TILE_ID,",
      "  layoutResetMessage: () => LAYOUT_RESET_MESSAGE,",
      "  busy: () => favoritesBusy,",
      "  runDesktopMutation: (mutate, options) => runDesktopMutation(mutate, options),",
      "  renderFavorites: () => renderFavorites(),",
      "  takeStoredDesk: (desk) => takeStoredDesk(desk),",
      "  showDesktopStatus,",
      "  shownText: () => statusLine.shownText(),",
      "  failureChipShown: () => statusLine.failureChipShown(),",
      "  decodePicture,",
      "  createBrowserCanvas,",
      "  knownCity,",
      "  dropShownCity: () => weatherScreen.dropShownCity(),",
      "  holdCityFor: (write) => weatherScreen.holdCityFor(write),",
      "  storedLocation: () => weatherScreen.storedLocation(),",
      "  openDesktopDialog: (dialog, options) => openDesktopDialog(dialog, options),",
      "  closeDesktopDialog: () => closeDesktopDialog(),",
      "  desktopShell: () => windowsScreen.dialogShell(),",
      "  desktopDialogRoot: () => windowsScreen.dialogRoot()"
    ]);
  });
});
