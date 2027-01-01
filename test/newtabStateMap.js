// The state map of src/newtab.js (docs/newtab-state-map.md): which screen owns every top-level binding that can hold state.
// test/newtabState.test.js holds it against the file. A run that moves state out of newtab.js removes its rows and
// lowers the limits in the same diff.

// The eleven screens (decision 1 of the spec).
export const SCREENS = [
  { name: "core", what: "The storage wiring, the read and the heal of the grid, mutations, the render, the row offset, the return of the tab, the start of the page" },
  { name: "status", what: "The status line with its chip, the live region" },
  { name: "tooltip", what: "The one tooltip of the page" },
  { name: "tiles", what: "The nodes of a link tile and of the system tiles, the pictures of links" },
  { name: "weather", what: "The weather tiles, the load and the retry of the forecast, the city and its saving" },
  { name: "firstRun", what: "The wizard of the first run and the grid that Chrome Sync brings while it is open" },
  { name: "settings", what: "The settings window, the theme, the files (export, import, bookmarks)" },
  { name: "windows", what: "The host of the windows (link, weather, confirmations), the click guard after a close, the reveal of an added link" },
  { name: "gridActions", what: "The panel of edit mode: Tidy up, Size for all, the grid lines" },
  { name: "editFocus", what: "Edit mode, the Add menu, the focus after a render, the Tab trap" },
  { name: "drag", what: "The pointer drag of a tile" }
];

// One row per binding on the map: a `let` or `var` is "state", a `const` that is neither a function nor a plain
// value is "binding" (decision 2).
export const STATE = [
  // core
  { name: "widgetsState", owner: "core", kind: "state" },
  { name: "desktopUi", owner: "core", kind: "state" },
  { name: "favoritesError", owner: "core", kind: "state" },
  { name: "favoritesBusy", owner: "core", kind: "state" },
  { name: "favoritesGeneration", owner: "core", kind: "state" },
  { name: "deskRefreshPending", owner: "core", kind: "state" },
  { name: "deskRefreshRunning", owner: "core", kind: "state" },
  { name: "deskRefreshQueued", owner: "core", kind: "state" },
  { name: "deskRefreshFrame", owner: "core", kind: "state" },
  { name: "widgetsEnsureFailed", owner: "core", kind: "state" },
  { name: "widgetsNewer", owner: "core", kind: "state" },
  { name: "widgetsUnreadable", owner: "core", kind: "state" },
  { name: "revealTimer", owner: "core", kind: "state" },
  { name: "renderedColumns", owner: "core", kind: "state" },
  { name: "renderedCell", owner: "core", kind: "state" },
  { name: "pageRowOffset", owner: "core", kind: "state" },
  { name: "rowOffsetStale", owner: "core", kind: "state" },
  { name: "offsetWindow", owner: "core", kind: "state" },
  { name: "offsetAwaitsDrop", owner: "core", kind: "state" },
  { name: "pageMomentTaken", owner: "core", kind: "state" },
  { name: "resizeFrame", owner: "core", kind: "state" },
  { name: "favoritesRoot", owner: "core", kind: "binding" },
  { name: "gridBar", owner: "core", kind: "binding" },
  { name: "chromeApi", owner: "core", kind: "binding" },
  { name: "localStorageArea", owner: "core", kind: "binding" },
  { name: "syncStorageArea", owner: "core", kind: "binding" },
  { name: "faviconBaseUrl", owner: "core", kind: "binding" },
  { name: "widgetsStore", owner: "core", kind: "binding" },
  { name: "iconPictures", owner: "core", kind: "binding" },
  { name: "iconSources", owner: "core", kind: "binding" },
  { name: "widgetsService", owner: "core", kind: "binding" },
  { name: "weatherLocationStore", owner: "core", kind: "binding" },
  { name: "weatherCacheStore", owner: "core", kind: "binding" },
  { name: "weatherPromptStore", owner: "core", kind: "binding" },
  { name: "onboardingStore", owner: "core", kind: "binding" },
  { name: "weatherService", owner: "core", kind: "binding" },
  // status
  { name: "statusLine", owner: "status", kind: "binding" },
  // tooltip
  { name: "pageTooltip", owner: "tooltip", kind: "binding" },
  // tiles
  { name: "tileNodes", owner: "tiles", kind: "binding" },
  // weather
  { name: "weatherResult", owner: "weather", kind: "state" },
  { name: "weatherLocation", owner: "weather", kind: "state" },
  { name: "weatherLocationError", owner: "weather", kind: "state" },
  { name: "weatherLocationKnown", owner: "weather", kind: "state" },
  { name: "weatherChanging", owner: "weather", kind: "state" },
  { name: "weatherGeneration", owner: "weather", kind: "state" },
  { name: "weatherRetryToken", owner: "weather", kind: "state" },
  { name: "weatherRetryTimer", owner: "weather", kind: "state" },
  { name: "weatherTileShown", owner: "weather", kind: "state" },
  { name: "weatherOpenLoadStarted", owner: "weather", kind: "state" },
  { name: "weatherLoadInFlight", owner: "weather", kind: "state" },
  { name: "weatherOnlineMemory", owner: "weather", kind: "state" },
  { name: "weatherAppearanceQueued", owner: "weather", kind: "state" },
  { name: "weatherUi", owner: "weather", kind: "state" },
  { name: "cityAttempt", owner: "weather", kind: "state" },
  { name: "cityPicker", owner: "weather", kind: "state" },
  { name: "cityHold", owner: "weather", kind: "state" },
  { name: "cityMessage", owner: "weather", kind: "state" },
  { name: "cityMessageTimer", owner: "weather", kind: "state" },
  { name: "METRIC_LABELS", owner: "weather", kind: "binding" },
  { name: "HIDE_COPY", owner: "weather", kind: "binding" },
  { name: "METRIC_GLYPHS", owner: "weather", kind: "binding" },
  { name: "cityWindowStep", owner: "weather", kind: "binding" },
  { name: "cityStep", owner: "weather", kind: "binding" },
  // firstRun
  { name: "onboardingWizardShownThisLoad", owner: "firstRun", kind: "state" },
  { name: "onboardingWizardRoot", owner: "firstRun", kind: "state" },
  { name: "onboardingWizardHadFocus", owner: "firstRun", kind: "state" },
  { name: "wizardShell", owner: "firstRun", kind: "state" },
  { name: "wizardWorks", owner: "firstRun", kind: "state" },
  { name: "wizardStepAt", owner: "firstRun", kind: "state" },
  { name: "onboardingStarterChecks", owner: "firstRun", kind: "state" },
  { name: "onboardingStartersCommitted", owner: "firstRun", kind: "state" },
  { name: "onboardingFlagWriteFailedOnce", owner: "firstRun", kind: "state" },
  { name: "wizardPreview", owner: "firstRun", kind: "state" },
  { name: "wizardCityStep", owner: "firstRun", kind: "state" },
  { name: "wizardStartersStep", owner: "firstRun", kind: "state" },
  { name: "onboardingHealOutcome", owner: "firstRun", kind: "state" },
  { name: "arrivalCreatedAt", owner: "firstRun", kind: "state" },
  { name: "onboardingOwnIds", owner: "firstRun", kind: "state" },
  { name: "arrivalHeld", owner: "firstRun", kind: "state" },
  { name: "arrivalAgain", owner: "firstRun", kind: "state" },
  { name: "arrivalWake", owner: "firstRun", kind: "state" },
  { name: "arrivalRun", owner: "firstRun", kind: "state" },
  { name: "arrivalMessageWaits", owner: "firstRun", kind: "state" },
  { name: "cityWizardStep", owner: "firstRun", kind: "binding" },
  { name: "startersStep", owner: "firstRun", kind: "binding" },
  // settings
  { name: "ABOUT_LINKS", owner: "settings", kind: "binding" },
  { name: "openedAsOptions", owner: "settings", kind: "binding" },
  { name: "THEMES", owner: "settings", kind: "binding" },
  { name: "theme", owner: "settings", kind: "binding" },
  { name: "settingsStep", owner: "settings", kind: "binding" },
  { name: "appearanceStep", owner: "settings", kind: "binding" },
  { name: "backupStep", owner: "settings", kind: "binding" },
  { name: "aboutStep", owner: "settings", kind: "binding" },
  { name: "OWN_MESSAGES", owner: "settings", kind: "binding" },
  { name: "exportStep", owner: "settings", kind: "binding" },
  { name: "importStep", owner: "settings", kind: "binding" },
  { name: "bookmarksStep", owner: "settings", kind: "binding" },
  // windows
  { name: "postCloseGuardUntil", owner: "windows", kind: "state" },
  { name: "colorPick", owner: "windows", kind: "state" },
  { name: "justAdded", owner: "windows", kind: "state" },
  { name: "justAddedTimer", owner: "windows", kind: "state" },
  { name: "desktopDialogRoot", owner: "windows", kind: "state" },
  { name: "desktopShell", owner: "windows", kind: "state" },
  { name: "linkWindow", owner: "windows", kind: "state" },
  { name: "weatherWindow", owner: "windows", kind: "state" },
  { name: "desktopDialogOpener", owner: "windows", kind: "state" },
  { name: "desktopDialogOpenedAt", owner: "windows", kind: "state" },
  // gridActions
  { name: "gridLines", owner: "gridActions", kind: "state" },
  { name: "tidyStrip", owner: "gridActions", kind: "state" },
  { name: "gridActions", owner: "gridActions", kind: "binding" },
  { name: "TIDY_COPY", owner: "gridActions", kind: "binding" },
  { name: "tidyButton", owner: "gridActions", kind: "binding" },
  { name: "sizeForAllButton", owner: "gridActions", kind: "binding" },
  { name: "gridLinesButton", owner: "gridActions", kind: "binding" },
  { name: "gridStrip", owner: "gridActions", kind: "binding" },
  // editFocus
  { name: "pendingFocus", owner: "editFocus", kind: "state" },
  { name: "addMenuRoot", owner: "editFocus", kind: "state" },
  { name: "addMenuDismissPress", owner: "editFocus", kind: "state" },
  { name: "backgroundPressed", owner: "editFocus", kind: "state" },
  // drag
  { name: "dragSession", owner: "drag", kind: "state" },
  { name: "dropReturnTimer", owner: "drag", kind: "state" },
  { name: "dragHoldPx", owner: "drag", kind: "state" },
  { name: "dragSettling", owner: "drag", kind: "state" },
  { name: "suppressDragClick", owner: "drag", kind: "state" },
  { name: "pendingDrop", owner: "drag", kind: "state" }
];

// How many rows of each kind there are. These numbers only go down: a diff that raises one is refused in review.
export const STATE_LIMIT = { state: 82, binding: 43 };

// Files of src/ with a `let` or `var` at their top level, and how many (decision 6). A new file gets no row: its state
// lives inside the factory it exports. The counts only go down.
export const MODULE_STATE = {
  "src/cityPicker.js": 3,
  "src/favoritesShared.js": 1,
  "src/newtab.js": STATE_LIMIT.state, // the same count as the state rows above
  "src/windowShell.js": 1
};
