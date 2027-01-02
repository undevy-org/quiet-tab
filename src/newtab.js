import { fallbackColorForDomain } from "./favoriteColor.js";
import { createIconPictureStore } from "./iconPictureStore.js";
import { createIconNode } from "./icons.js";
import { createNode } from "./windowShell.js";
import {
  canPlace, cellFromPoint, clampDropCell, displayLayout, effectiveColumns, gridMetrics, maxDropRow, rowOffset, shiftRows, viewportRows
} from "./desktopLayout.js";
import { holdReleasable, isTidy, pageHoldHeight } from "./desktopLayout.js";
import {
  createDesktopUiState,
  endDrag,
  enterEditMode,
  escapeLayer,
  exitEditMode,
  closeMenu,
  deskRefreshBlocker,
  deskRefreshDecision,
  healNotice,
  openMenu,
  startDrag,
  updateDrag
} from "./desktopUiState.js";
import { isSameValue } from "./storeUtils.js";
import { createTheme } from "./theme.js";
import { createStatusLine } from "./statusLine.js";
import { createPageTooltip } from "./pageTooltip.js";
import { PICTURE_COPY, createTileNodes } from "./tileNodes.js";
import { HIDE_COPY, METRIC_GLYPHS, METRIC_LABELS, createWeatherScreen, metricName } from "./weatherScreen.js";
import { commonSize, sampleTiles, sizeForAllText } from "./sizeForAll.js";
import { createWidgetsService } from "./widgetsService.js";
import {
  INVALID_WIDGETS_MESSAGE,
  WIDGETS_META_KEY,
  createWidgetsStore,
  ensureWidgetsLayout,
  hasEverySystemTile,
  inspectWidgetsMeta,
  resetUnreadableWidgets
} from "./widgetsStore.js";
import { NEWER_WIDGETS_MESSAGE, weatherMetricKey } from "./widgetsShared.js";
import { createWeatherService } from "./weatherService.js";
import { onboardingWizardPossible } from "./cityPrompt.js";
import { createOnboardingStore, readOnboardingFlags } from "./onboardingStore.js";
import { hasLinks } from "./onboardingSync.js";
import { createFirstRunScreen } from "./firstRunScreen.js";
import { createSettingsScreen } from "./settingsScreen.js";
import { ADD_TILE_SELECTOR, DIALOG_BACKDROP_GUARD_MS, createWindowsScreen } from "./windowsScreen.js";
import { createWeatherCacheStore, createWeatherLocationStore, createWeatherPromptStore } from "./weatherStore.js";
const favoritesRoot = document.querySelector("#favorites");
const gridBar = document.querySelector("#grid-bar");
const gridActions = document.querySelector("#grid-actions");
const statusLine = createStatusLine({
  chip: document.querySelector("#desktop-status"),
  live: document.querySelector("#desktop-live"),
  gridBar,
  keepHoldAcrossChipRelease,
  endTidyStrip,
  scheduleCityMessage,
  windowLiveLine: () => windowsScreen.dialogRoot()?.querySelector("[data-live]")
});

const ENSURE_FAILED_MESSAGE =
  "Couldn't add the weather and settings tiles — Chrome Sync may be full or unavailable. Free up sync space, then reload this tab to try again.";

function rootPx(name) { return statusLine.rootPx(name); }
function writeActionRoom() { return statusLine.writeActionRoom(); }
function showDesktopStatus(text, options) { return statusLine.showDesktopStatus(text, options); }
function ensureFailureShown() { return statusLine.persistentMessageIs(ENSURE_FAILED_MESSAGE); }
function announce(text, options) { return statusLine.announce(text, options); }

const pageTooltip = createPageTooltip({
  root: favoritesRoot,
  mayShow: () => !(desktopUi.editMode || dragSession)
});

function tooltipScrollWindowOpen() { return pageTooltip.tooltipScrollWindowOpen(); }
function hideTooltip() { return pageTooltip.hideTooltip(); }
function hideTooltipIfVisible() { return pageTooltip.hideTooltipIfVisible(); }
function keyboardTooltipTileId() { return pageTooltip.keyboardTooltipTileId(); }
function restoreKeyboardTooltip(id) { return pageTooltip.restoreKeyboardTooltip(id); }

function createStatus(text, { error = false, live = "polite", full = false } = {}) {
  const status = createNode(
    "p",
    `${error ? "status status--error" : "status"}${full ? " status--full" : ""}`,
    text
  );

  status.setAttribute("role", error ? "alert" : "status");
  status.setAttribute("aria-live", live);
  return status;
}


const chromeApi = globalThis.chrome;
const localStorageArea = chromeApi?.storage?.local;
const syncStorageArea = chromeApi?.storage?.sync;
const faviconBaseUrl =
  typeof chromeApi?.runtime?.getURL === "function"
    ? chromeApi.runtime.getURL("/_favicon/")
    : "";

function hasStorageArea(area) {
  return area && typeof area.get === "function" && typeof area.set === "function";
}

const widgetsStore = hasStorageArea(syncStorageArea)
  ? createWidgetsStore(syncStorageArea)
  : null;

// The pictures of links kept on this computer (docs/icon-upload.md): one store for the page, read with the grid.
const iconPictures = hasStorageArea(localStorageArea) ? createIconPictureStore(localStorageArea) : null;
const iconSources = { faviconBaseUrl, getPicture: (mark) => iconPictures?.get(mark) ?? null };

const widgetsService = widgetsStore
  ? createWidgetsService({
      store: widgetsStore,
      defaultBackgroundColor: fallbackColorForDomain,
      pictures: iconPictures
    })
  : null;

const weatherLocationStore = hasStorageArea(syncStorageArea)
  ? createWeatherLocationStore(syncStorageArea)
  : null;
const weatherCacheStore = hasStorageArea(localStorageArea)
  ? createWeatherCacheStore(localStorageArea)
  : null;
const weatherPromptStore = hasStorageArea(localStorageArea) ? createWeatherPromptStore(localStorageArea) : null;
const onboardingStore = hasStorageArea(localStorageArea) ? createOnboardingStore(localStorageArea) : null;
const weatherService =
  weatherLocationStore && weatherCacheStore
    ? createWeatherService({
        locationStore: weatherLocationStore,
        cacheStore: weatherCacheStore
      })
    : null;

let widgetsState = null;
function setGridState(state) { widgetsState = state; } // the request of another screen: this is the state of the grid
// Edit mode / menu / dialog / drag (pure state, desktopUiState.js). Normal mode only until the later tasks wire it.
let desktopUi = createDesktopUiState();
function setDesktopUi(ui) { desktopUi = ui; } // the request of another screen: this is the state of the page UI
let favoritesError = "";
let favoritesBusy = false;
let favoritesGeneration = 0;
// The grid re-read on a return of the tab (docs/tab-return-refresh.md decision 5): a return that came while a layer was up (kept for the first
// moment after the last layer), a re-read in flight and one queued behind it, and the one animation frame that starts the pending one.
let deskRefreshPending = false;
let deskRefreshRunning = false;
let deskRefreshQueued = false;
let deskRefreshFrame = 0;
// Selectors to try, in order, once the next non-busy render has finished, so keyboard focus
// never falls back to <body> after a re-render replaced the control that had it.
let pendingFocus = null;
let widgetsEnsureFailed = false;
let widgetsNewer = false;
let widgetsUnreadable = false; // the meta is unreadable (docs/unreadable-grid-reset.md): the page shows the screen with Reset grid and does nothing else
// The second click of a double click on a button of the wizard or of a window arrives after the node is gone (or the step has
// switched) and lands on the tile or row under it (docs/onboarding-wizard-polish.md decision 1). A pointer click (detail > 0) in this window after the close is swallowed;
// keyboard activation (detail 0) is not guarded.
// The host of the windows, the click guard after a close and the reveal of an added link (docs/windows-grid-actions.md).
const windowsScreen = createWindowsScreen({
  favoritesRoot,
  gridBar,
  rootPx,
  showDesktopStatus,
  ensureFailureShown,
  announce,
  hideTooltip,
  iconPictures,
  iconSources,
  widgetsService,
  weatherService,
  gridState: () => widgetsState,
  setGridState: (state) => setGridState(state),
  desktopUi: () => desktopUi,
  setDesktopUi: (ui) => setDesktopUi(ui),
  busy: () => favoritesBusy,
  editTileId: () => EDIT_TILE_ID,
  openedAsOptions: () => openedAsOptions,
  itemById: (id) => itemById(id),
  resetGrid: () => resetGrid(),
  currentColumns: () => currentColumns(),
  renderFavorites: () => renderFavorites(),
  refreshDeskOnReturn: () => refreshDeskOnReturn(),
  runDesktopMutation: (mutate, options) => runDesktopMutation(mutate, options),
  focusedWidgetId: () => focusedWidgetId(),
  scheduleDeferredDeskRefresh: () => scheduleDeferredDeskRefresh(),
  closeAddMenu: () => closeAddMenu(),
  focusWidgetTarget: (targets, options) => focusWidgetTarget(targets, options),
  prefersReducedMotion: () => prefersReducedMotion(),
  getDefaultFaviconChecker: () => tileNodes.getDefaultFaviconChecker(),
  isPictureMissing: (item) => isPictureMissing(item),
  createFavoriteIconNode: (model, item) => tileNodes.createFavoriteIconNode(model, item),
  createFavoriteTile: (item, cell, icon) => createFavoriteTile(item, cell, icon),
  displayedSize: (item) => tileNodes.displayedSize(item),
  loadBrowserImage: (src) => tileNodes.loadBrowserImage(src),
  decodePicture: (src) => decodePicture(src),
  createBrowserCanvas: (width, height) => createBrowserCanvas(width, height),
  PICTURE_COPY,
  HIDE_COPY,
  metricName,
  effectiveWeatherResult: () => effectiveWeatherResult(),
  knownCity: () => knownCity(),
  createWeatherMetricTile: (item, cell, view, editing) => createWeatherMetricTile(item, cell, view, editing),
  createCityHintTile: (cell, item, editing) => createCityHintTile(cell, item, editing),
  scheduleCityMessage: () => scheduleCityMessage(),
  cityWindowStep: () => weatherScreen.cityWindowStep,
  settingsWindowStep: () => settingsScreen.settingsStep,
  tidyCopy: () => TIDY_COPY,
  tidyButton: () => tidyButton,
  sizeForAllButton: () => sizeForAllButton,
  windowRows: () => windowRows(),
  drawnFills: () => drawnFills(),
  copyDrawnIcon: (item) => copyDrawnIcon(item),
  syncSizeForAllDialog: (root, spoken) => syncSizeForAllDialog(root, spoken),
  confirmTidy: (size) => confirmTidy(size),
  confirmDeleteFavorite: (id) => confirmDeleteFavorite(id),
  hideWeatherMetric: (metricId) => hideWeatherMetric(metricId)
});

function armPostCloseClickGuard() { return windowsScreen.armPostCloseClickGuard(); }
function postCloseGuardActive() { return windowsScreen.postCloseGuardActive(); }
function createOptionLabel(text, kind) { return windowsScreen.createOptionLabel(text, kind); }
function readSize(value) { return windowsScreen.readSize(value); }
function applyJustAdded(tile, id) { return windowsScreen.applyJustAdded(tile, id); }
function isSafelyInsideWindow(node) { return windowsScreen.isSafelyInsideWindow(node); }
function cleanTileCopy(tile, size) { return windowsScreen.cleanTileCopy(tile, size); }
function openDesktopDialog(dialog, options) { return windowsScreen.openDesktopDialog(dialog, options); }
function closeDesktopDialog(options) { return windowsScreen.closeDesktopDialog(options); }
const weatherScreen = createWeatherScreen({
  weatherService,
  weatherLocationStore,
  root: favoritesRoot,
  renderFavorites: () => renderFavorites(),
  gridState: () => widgetsState,
  gridNewer: () => widgetsNewer,
  gridUnreadable: () => widgetsUnreadable,
  busy: () => favoritesBusy,
  focusedWidgetId: () => focusedWidgetId(),
  editTileId: () => EDIT_TILE_ID,
  showDesktopStatus,
  announce,
  persistentShown: () => statusLine.persistentShown(),
  chipHidden: () => statusLine.chipHidden(),
  markTextAlign: (tile, item, cell) => tileNodes.markTextAlign(tile, item, cell),
  closeDesktopDialog: () => closeDesktopDialog(),
  windowOpen: () => Boolean(windowsScreen.dialogRoot()),
  refreshWeatherWindow: () => windowsScreen.syncWeatherWindow(),
  syncCityShown: () => windowsScreen.syncCityShown(),
  tidyStripShown: () => Boolean(tidyStrip),
  editMode: () => desktopUi.editMode,
  focusWidgetTarget: (targets, options) => focusWidgetTarget(targets, options)
});

function effectiveWeatherResult() { return weatherScreen.effectiveWeatherResult(); }
function createWeatherMetricTile(item, cell, view, editing) { return weatherScreen.createWeatherMetricTile(item, cell, view, editing); }
function createCityHintTile(cell, item, editing) { return weatherScreen.createCityHintTile(cell, item, editing); }
function scheduleWeatherAppearanceCheck() { return weatherScreen.scheduleWeatherAppearanceCheck(); }
function retryWeather(options) { return weatherScreen.retryWeather(options); }
function onBrowserOnline() { return weatherScreen.onBrowserOnline(); }
function readStoredCity() { return weatherScreen.readStoredCity(); }
function scheduleCityMessage() { return weatherScreen.scheduleCityMessage(); }
function currentLocation() { return weatherScreen.currentLocation(); }
function knownCity() { return weatherScreen.knownCity(); }
function forgetWeather() { return weatherScreen.forgetWeather(); }
function takeStoredCity(city) { return weatherScreen.takeStoredCity(city); }

const tileNodes = createTileNodes({
  faviconBaseUrl,
  iconSources,
  currentColumns,
  editMode: () => desktopUi.editMode,
  busy: () => favoritesBusy,
  gridState: () => widgetsState,
  addMenuRoot: () => addMenuRoot,
  hiddenMetrics: () => hiddenMetrics(),
  metricLabels: () => METRIC_LABELS
});

function createFavoriteLetterNode(item, source) { return tileNodes.createFavoriteLetterNode(item, source); }
function isPictureMissing(item) { return tileNodes.isPictureMissing(item); }
function createFavoriteTile(item, cell, icon) { return tileNodes.createFavoriteTile(item, cell, icon); }
function createIconButton(className, text, iconName) { return tileNodes.createIconButton(className, text, iconName); }
function decodePicture(src) { return tileNodes.decodePicture(src); }
function createBrowserCanvas(width, height) { return tileNodes.createBrowserCanvas(width, height); }
function createChromeTile(item) { return tileNodes.createChromeTile(item); }
function createRemoveBadge(item) { return tileNodes.createRemoveBadge(item); }


const firstRunScreen = createFirstRunScreen({
  weatherPromptStore,
  onboardingStore,
  iconPictures,
  weatherService,
  widgetsService,
  syncStorageArea,
  faviconBaseUrl,
  root: favoritesRoot,
  metricLabels: METRIC_LABELS,
  gridState: () => widgetsState,
  setGridState: (state) => setGridState(state),
  gridNewer: () => widgetsNewer,
  busy: () => favoritesBusy,
  windowOpen: () => Boolean(windowsScreen.dialogRoot()),
  openedAsOptions: () => openedAsOptions,
  editTileId: () => EDIT_TILE_ID,
  editTileSelector: () => EDIT_TILE_SELECTOR,
  layoutResetMessage: () => LAYOUT_RESET_MESSAGE,
  dialogBackdropGuardMs: () => DIALOG_BACKDROP_GUARD_MS,
  revealDesk: () => revealDesk(),
  focusGridContainer: (options) => focusGridContainer(options),
  scheduleDeferredDeskRefresh: () => scheduleDeferredDeskRefresh(),
  leaveEditModeAfterFailedHeal: () => leaveEditModeAfterFailedHeal(),
  showLayoutRestoreFailure: () => showLayoutRestoreFailure(),
  healClearedDesk: (state) => healClearedDesk(state),
  viewportWidth: () => viewportWidth(),
  currentColumns: () => currentColumns(),
  renderFavorites: () => renderFavorites(),
  setFavoritesBusy: (busy) => setFavoritesBusy(busy),
  startFavoritesAction: (options) => startFavoritesAction(options),
  syncPageMoment: () => syncPageMoment(),
  takeStoredDesk: (desk) => takeStoredDesk(desk),
  markRowOffsetStale: () => markRowOffsetStale(),
  showDesktopStatus,
  hideTooltip,
  createChromeTile,
  attachDefaultFaviconCheck: (image, url, makeLetter) => tileNodes.attachDefaultFaviconCheck(image, url, makeLetter),
  effectiveWeatherResult,
  createWeatherMetricTile,
  knownCity,
  storeCity: (city, options) => weatherScreen.storeCity(city, options),
  cancelCityAttempt: () => weatherScreen.cancelCityAttempt(),
  cityRead: () => weatherScreen.cityRead(),
  storedLocation: () => weatherScreen.storedLocation(),
  openCityBlock: () => weatherScreen.openCityBlock(),
  setCityBlock: (block) => weatherScreen.setCityBlock(block),
  cleanTileCopy: (tile, size) => cleanTileCopy(tile, size),
  createStageTile: (link, size, icon, chosen) => windowsScreen.createStageTile(link, size, icon, chosen),
  armPostCloseClickGuard: () => windowsScreen.armPostCloseClickGuard(),
  clearPostCloseClickGuard: () => windowsScreen.clearPostCloseClickGuard(),
  refreshAutoAccent: (id) => windowsScreen.refreshAutoAccent(id),
  closeAddMenu: () => closeAddMenu(),
  focusAfterRenderWithoutScroll: (targets) => focusAfterRenderWithoutScroll(targets),
  refreshTheme: () => theme.refresh()
});

function promptLiveState() { return firstRunScreen.promptLiveState(); }
function maybeShowOnboardingWizard(flags) { return firstRunScreen.maybeShowOnboardingWizard(flags); }
function readStoredDesk() { return firstRunScreen.readStoredDesk(); }
function pressWizard() { return firstRunScreen.pressWizard(); }
function wizardFresh() { return firstRunScreen.wizardFresh(); }

// Reveal (docs/first-run-empty-desk.md, decision 4): the veil goes away, and unless motion is reduced the whole desk fades in
// once (CSS `desk-reveal`, 200 ms). The animation lives on the persistent #favorites, so a re-render during the fade neither
// restarts nor cancels it. Only the desk's own animationend ends it (child animations bubble); a timer is the fallback.
const REVEAL_FALLBACK_MS = 400;
let revealTimer = 0;

function endReveal() {
  clearTimeout(revealTimer);
  if (favoritesRoot) delete favoritesRoot.dataset.reveal;
}

function revealDesk() {
  if (!favoritesRoot || favoritesRoot.dataset.veiled !== "true") return; // nothing was veiled (change mode): no fade
  delete favoritesRoot.dataset.veiled;
  if (prefersReducedMotion()) return;
  favoritesRoot.dataset.reveal = "true";
  clearTimeout(revealTimer);
  revealTimer = setTimeout(endReveal, REVEAL_FALLBACK_MS);
}

if (favoritesRoot) {
  favoritesRoot.addEventListener("animationend", (event) => {
    if (event.target === favoritesRoot && event.animationName === "desk-reveal") endReveal();
  });
}

// The page takes the grid and the city of one read; the caller renders. False: no grid to show, nothing is touched.
function takeStoredDesk({ metaKind, itemIds, state, city }) {
  if (metaKind !== "valid" || !itemIds.includes(EDIT_TILE_ID)) return false;
  clearEnsureChipOnHealthyRead(state);
  widgetsState = state;
  rowOffsetStale = true;
  if (!isSameValue(city, weatherScreen.storedLocation())) takeStoredCity(city);
  return true;
}


const itemById = (id) => widgetsState?.items.find((item) => item.id === id) ?? null;

// This load came through "Options" (options_ui in the manifest): it opens the window and never the first-run wizard, also after the window is closed.
const openedAsOptions = location.search === "?settings";

// docs/app-theme.md. `async`: without Chrome storage a call is a failed one and never throws here.
const theme = createTheme({
  root: document.documentElement,
  copy: () => localStorage,
  sync: { get: async (key) => syncStorageArea.get(key), set: async (items) => syncStorageArea.set(items) },
  onChange: () => windowsScreen.dialogShell()?.update()
});

const ignoreHeldEnter = (event) => event.repeat && event.key === "Enter" && event.preventDefault();

// The settings window and its files (docs/settings-screen.md).
const settingsScreen = createSettingsScreen({
  chromeApi,
  widgetsStore,
  iconPictures,
  widgetsService,
  weatherLocationStore,
  weatherCacheStore,
  theme,
  cityStep: weatherScreen.cityStep,
  gearTileId: () => GEAR_TILE_ID,
  layoutResetMessage: () => LAYOUT_RESET_MESSAGE,
  busy: () => favoritesBusy,
  runDesktopMutation: (mutate, options) => runDesktopMutation(mutate, options),
  renderFavorites: () => renderFavorites(),
  takeStoredDesk: (desk) => takeStoredDesk(desk),
  showDesktopStatus,
  shownText: () => statusLine.shownText(),
  failureChipShown: () => statusLine.failureChipShown(),
  decodePicture,
  createBrowserCanvas,
  knownCity,
  dropShownCity: () => weatherScreen.dropShownCity(),
  holdCityFor: (write) => weatherScreen.holdCityFor(write),
  storedLocation: () => weatherScreen.storedLocation(),
  openDesktopDialog: (dialog, options) => openDesktopDialog(dialog, options),
  closeDesktopDialog: () => closeDesktopDialog(),
  desktopShell: () => windowsScreen.dialogShell(),
  desktopDialogRoot: () => windowsScreen.dialogRoot()
});

function openSettings() { return settingsScreen.openSettings(); }


// The Reset grid confirm (docs/unreadable-grid-reset.md decision 6): the one removal, then a reload on any result, which runs the normal first load. A
// failing get or remove closes the dialog (with the post-close guard) and says so in the page status line; the screen stays.
async function resetGrid() {
  if (favoritesBusy) return;
  const generation = startFavoritesAction({ render: false });
  try {
    await resetUnreadableWidgets(syncStorageArea, { onReset: () => iconPictures?.sweep(new Set()) });
    location.reload();
    return true; // the window stays held until the page is gone
  } catch {
    // The busy flag is released without a render (docs/layers-weather-polish.md decision 5): the screen is not rebuilt and its alert is not inserted again.
    if (generation === favoritesGeneration) setFavoritesBusy(false);
    closeDesktopDialog({ restoreFocusTo: null }); // the close of this kind focuses the screen's button itself
    showDesktopStatus(RESET_FAILED_MESSAGE);
  }
}

// ---- Tidy up (docs/tidy-up.md decisions 8 to 10) ------------------------------------------------------------------------------------
const TIDY_COPY = [
  "All tiles move into one compact, centered block. They keep their order; a small tile may move up to fill a gap.",
  "The grid changes on all your devices. You will have about 10 seconds to undo it.",
  "This window is narrow, so the block will be narrow on a wide screen too."
];
const ALREADY_TIDY_MESSAGE = "The grid is already tidy.";
const TIDY_STRIP_MS = 10000;
const tidyButton = createIconButton("button", "Tidy up", "layoutDashboard");
tidyButton.type = "button";
tidyButton.addEventListener("click", pressTidy);
const sizeForAllButton = createIconButton("button", "Size for all…", "scaling");
sizeForAllButton.type = "button";
sizeForAllButton.addEventListener("click", pressSizeForAll);

// The switch of the grid lines (docs/grid-lines.md decisions 4 to 6). The choice is read before edit mode can start, so nothing flashes; where localStorage refuses, it lives as long as the page.
const GRID_LINES_KEY = "quietTabGridLines";
let gridLines = true;
const gridLinesButton = createNode("button", "chip");
gridLinesButton.type = "button";
gridLinesButton.append(createOptionLabel("Grid lines", "eye"));
gridActions.append(tidyButton, sizeForAllButton, gridLinesButton);

function showGridLines() {
  gridLinesButton.setAttribute("aria-pressed", String(gridLines));
  favoritesRoot?.toggleAttribute("data-grid-lines", gridLines);
}

function readGridLines() {
  try {
    gridLines = localStorage.getItem(GRID_LINES_KEY) !== "off";
  } catch { /* it cannot be read: what this page holds */ }
  showGridLines();
}

gridLinesButton.addEventListener("click", () => {
  gridLines = !gridLines;
  try {
    localStorage.setItem(GRID_LINES_KEY, gridLines ? "on" : "off");
  } catch { /* this page only, and nothing is said */ }
  showGridLines();
});
// Only its own key (chosen in another tab) and null (the storage was cleared): the event of another key must not bring back a value this tab could not write over.
window.addEventListener("storage", (event) => {
  if (event.key === GRID_LINES_KEY || event.key === null) readGridLines();
});
readGridLines();
const gridStrip = document.querySelector("#grid-strip");
// The shown strip: { undo, resized, button, row, at, until, timer }: the service's snapshot and answer, the panel button of the action, the row offset held before
// the write and the window it was held for, the end.
let tidyStrip = null;
const windowRows = () => viewportRows(document.documentElement.clientHeight, viewportWidth());

// The fill of every tile the grid draws, by the id of its item: `Set a city` stands in the place of a weather tile (docs/confirmations.md decision 5).
const drawnFills = () => new Map([...favoritesRoot.querySelectorAll(".desktop-grid > [data-widget-id]")]
  .map((tile) => [tile.dataset.metricId ?? tile.dataset.widgetId, getComputedStyle(tile).backgroundColor]));

// The icon as the grid has drawn it, so the picture requests nothing; the letter while the image has not come (docs/size-for-all.md decision 4).
function copyDrawnIcon(item) {
  const drawn = favoritesRoot.querySelector(`.desktop-grid > [data-widget-id="${CSS.escape(item.id)}"]`)?.firstElementChild;
  const come = drawn && (drawn.tagName !== "IMG" || (drawn.naturalWidth && drawn.dataset.iconCheck !== "pending"));
  return come ? drawn.cloneNode(true) : createFavoriteLetterNode(item, "letter");
}

// The picture (docs/size-for-all.md decision 4): copies of tiles in rows of four cells, with no id and only the data of the look. A new size keeps a tile's
// node, so its box moves (CSS), and its first child while the fresh copy equals it, so an icon is not loaded again.
function syncSizeStage(stage, size, columns) {
  applyGridMetrics(); // the grid does it a frame after a resize, when the shell has already put the window in the middle by the height of the picture
  const view = weatherService ? effectiveWeatherResult() : undefined;
  const noCity = view?.status === "no-location"; // as the grid
  const tiles = sampleTiles(widgetsState.items, columns, !noCity)
    .map((item) => [item, item.type === "favorite" ? createFavoriteTile(item, size, copyDrawnIcon(item)) : noCity ? createCityHintTile(size, item, false) : createWeatherMetricTile(item, size, view, false)])
    .filter(([, fresh]) => fresh);
  const shown = tiles.map(([item, fresh]) => item.id + fresh.className).join();
  if (stage.dataset.tiles !== shown) stage.replaceChildren(); // a narrower window reads the grid in another order
  stage.dataset.tiles = shown;
  const perRow = 4 / size.w;
  stage.style.setProperty("--stage-columns", String(Math.min(tiles.length, perRow) * size.w)); // a block smaller than the picture stands in its middle
  stage.style.setProperty("--stage-rows", String(Math.ceil(tiles.length / perRow) * size.h));
  tiles.forEach(([item, fresh], i) => {
    cleanTileCopy(fresh, size);
    const old = stage.children[i];
    if (!old) stage.append(fresh);
    else {
      if (old.firstChild.isEqualNode(fresh.firstChild)) fresh.firstChild.replaceWith(old.firstChild);
      old.replaceChildren(...fresh.childNodes);
      for (const name of old.getAttributeNames()) old.removeAttribute(name);
      for (const { name, value } of fresh.attributes) old.setAttribute(name, value);
    }
    placeTile(old ?? fresh, { x: (i % perRow) * size.w, y: Math.floor(i / perRow) * size.h, ...size });
  });
}

// The dialog of `Size for all…` (docs/size-for-all.md decisions 3 to 5): a caption for every size, the one of the marked size shown. `spoken`: the person chose another size.
function syncSizeForAllDialog(root, spoken = false) {
  const marked = root.querySelector('[name="size"]:checked');
  const place = { columns: currentColumns(), rows: windowRows(), city: Boolean(currentLocation()) };
  const change = root.querySelector('[data-dialog-action="size-for-all"]');
  const held = document.activeElement === change; // read before the button is disabled
  syncSizeStage(root.querySelector(".size-stage"), readSize(marked.value), place.columns);
  for (const node of root.querySelectorAll(".size-for-all__text")) {
    const { same, name, text, told } = sizeForAllText(widgetsState.items, readSize(node.dataset.size), place);
    node.replaceChildren(...(name ? [createNode("b", null, name), ` ${text}`] : [text]));
    const on = node.dataset.size === marked.value;
    node.toggleAttribute("data-off", !on);
    if (!on) {
      node.removeAttribute("id");
      continue;
    }
    node.id = "size-for-all-text";
    root.setAttribute("aria-describedby", node.id);
    if (!favoritesBusy) change.disabled = same; // a button that works keeps the focus
    if (spoken && told) announce(told);
  }
  if (held && change.disabled) marked.focus({ preventScroll: true }); // docs/size-for-all.md decision 3
}

function pressSizeForAll() {
  if (favoritesBusy || windowsScreen.dialogRoot() || !widgetsState) return;
  if (commonSize(widgetsState.items, currentColumns())) openDesktopDialog({ kind: "confirm-size-for-all" }, { opener: null });
  else showDesktopStatus("There are no links or weather tiles on the grid.", { tone: "info" });
}

function pressTidy() {
  if (favoritesBusy || windowsScreen.dialogRoot() || !widgetsState) return;
  if (!isTidy(widgetsState.items, currentColumns(), windowRows())) {
    openDesktopDialog({ kind: "confirm-tidy" }, { opener: null });
    return;
  }
  rowOffsetStale = true;
  renderFavorites();
  if (tidyStrip) {
    tidyStrip.until = performance.now() + TIDY_STRIP_MS;
    announce(ALREADY_TIDY_MESSAGE);
  } else showDesktopStatus(ALREADY_TIDY_MESSAGE, { tone: "info" });
}

// `size`: the one of `Size for all…`; without it the tiles keep theirs.
async function confirmTidy(size = null) {
  if (favoritesBusy) return;
  let result = null;
  const held = { row: pageRowOffset, at: offsetWindow }; // before the write: a resize meanwhile must not take the place of the window of the tidy
  const ok = await runDesktopMutation(async (columns) => {
    result = await widgetsService.tidy({ columns, viewportRows: windowRows(), size });
    Object.assign(held, { undo: result.undo, resized: result.resized, button: size ? sizeForAllButton : tidyButton });
    rowOffsetStale = true;
    return result.state;
  });
  if (windowsScreen.dialogRoot()) closeDesktopDialog(); // a failed heal has closed it
  if (!ok) return;
  if (result.outcome === "empty") showDesktopStatus("There are no links or weather tiles on the grid.", { tone: "info" });
  if (result.outcome === "tidy") {
    showDesktopStatus(size ? `All links and weather tiles are already ${size.w}×${size.h}.` : ALREADY_TIDY_MESSAGE, { tone: "info" });
  }
  if (result.outcome !== "written") return;
  window.scrollTo(0, 0);
  showTidyStrip(held, result.resized ? "Sizes changed." : "Grid tidied.");
}

async function undoTidy() {
  if (favoritesBusy || !tidyStrip) return;
  const held = tidyStrip;
  armPostCloseClickGuard();
  let outcome = "";
  const ok = await runDesktopMutation(async (columns) => {
    const result = await widgetsService.undoTidy(held.undo, { columns });
    outcome = result.outcome;
    if (outcome === "changed") noteReReadState(result.state);
    else if (held.at === windowKey()) pageRowOffset = held.row;
    else rowOffsetStale = true;
    return result.state;
  }, {
    onFailure: (message) => {
      renderFavorites();
      if (message === NEWER_WIDGETS_MESSAGE || message === INVALID_WIDGETS_MESSAGE) showDesktopStatus(message); // a second try would not help
      else showTidyStrip(held, "Couldn't undo — Chrome Sync may be full, offline or unavailable.");
    }
  });
  if (!ok) return;
  if (outcome === "written") announce("Previous grid restored.");
  if (outcome === "changed") {
    const since = held.resized ? "the sizes were changed" : "it was tidied";
    showDesktopStatus(`The grid has changed since ${since}, maybe in another tab or on another device, so this can't be undone.`, { tone: "info" });
  }
}

// The time stands still while the pointer or the focus is on the strip, or it is not painted; 10 full seconds start again after that.
function tickTidyStrip() {
  const rests = desktopUi.drag || windowsScreen.dialogRoot() || gridStrip.matches(":hover, :focus-within");
  if (rests) tidyStrip.until = performance.now() + TIDY_STRIP_MS;
  if (performance.now() >= tidyStrip.until) endTidyStrip();
  else tidyStrip.timer = setTimeout(tickTidyStrip, 200);
}

function showTidyStrip(held, text) {
  showDesktopStatus("");
  const strip = createNode("div", "action-strip");
  const undo = createNode("button", "button button--primary", "Undo");
  undo.type = "button";
  undo.addEventListener("click", () => void undoTidy());
  strip.append(createNode("p", "action-strip__text", text), undo);
  gridStrip.replaceChildren(strip);
  tidyStrip = { ...held, until: performance.now() + TIDY_STRIP_MS, timer: setTimeout(tickTidyStrip, 200) };
  writeActionRoom();
}

// Its own time, a press on Undo, the start of another change of the tiles, or a message in the chip. A focus inside goes to its panel button, outside edit mode to Edit grid.
function endTidyStrip() {
  if (!tidyStrip) return;
  const { button, timer } = tidyStrip;
  clearTimeout(timer);
  tidyStrip = null;
  scheduleCityMessage();
  const hadFocus = gridStrip.contains(document.activeElement);
  gridStrip.replaceChildren();
  writeActionRoom();
  if (!hadFocus) return;
  if (desktopUi.editMode) button.focus({ preventScroll: true });
  else focusWidgetTarget([EDIT_TILE_ID], { preventScroll: true });
}

// Focuses the first present, enabled target: a widget id string (its tile) or { id, badge } (the tile or its − badge).
// Without options the plain focus() scrolls the target in, as before; `preventScroll` focuses without it, and `reveal` then scrolls by
// the nearest edge (instant) only when the target is not at least ADDED_EDGE_MARGIN_PX inside the window and above the chip reserve.
function focusWidgetTarget(targets, { preventScroll = false, reveal = false, tooltip = false } = {}) {
  for (const target of [targets].flat()) {
    if (!target) continue;
    const { id, badge } = typeof target === "string" ? { id: target, badge: false } : target;
    const selector = badge ? `[data-remove-for="${CSS.escape(id)}"]` : `.desktop-grid > [data-widget-id="${CSS.escape(id)}"]`;
    const node = favoritesRoot?.querySelector(selector);
    if (!(node instanceof HTMLElement) || node.matches(":disabled")) continue;
    pageTooltip.suppressOnFocus(!tooltip);
    try {
      if (preventScroll) node.focus({ preventScroll: true });
      else node.focus();
    } finally {
      pageTooltip.suppressOnFocus(false);
    }
    if (reveal && !isSafelyInsideWindow(node)) node.scrollIntoView({ block: "nearest", behavior: "auto" });
    return true;
  }
  return false;
}

// Spec § DOM order and focus: after a delete or hide, focus goes to the next tile in DOM order, else the previous,
// else Edit grid — read from the displayed (y, x) order before the action.
function neighborTargets(domId) {
  const ids = [...(favoritesRoot?.querySelectorAll(".desktop-grid > [data-widget-id]") ?? [])].map((tile) => tile.dataset.widgetId);
  const index = ids.indexOf(domId);
  return [...(index === -1 ? [] : [ids[index + 1], ids[index - 1]]), EDIT_TILE_ID].filter((id) => id && id !== domId);
}

// Delete confirm (spec § Write failures: a failure is reported in the page-level status line; the favorite stays).
async function confirmDeleteFavorite(id) {
  if (favoritesBusy) return;
  const next = neighborTargets(id);
  const opener = windowsScreen.dialogOpener();
  const ok = await runDesktopMutation((columns) => widgetsService.deleteFavorite(id, { columns }));
  if (!windowsScreen.dialogRoot()) return; // closed meanwhile
  closeDesktopDialog({ restoreFocusTo: ok ? next : opener, reveal: ok });
  if (ok) announce("Link deleted");
}

// Hide confirm (spec § Hide confirm contract): the − on a weather tile (or on the hint, which stands for its metric) opens the
// dialog; Hide runs this. The neighbour is read when Hide is pressed, from the opener's − badge (for the hint it is the hint tile).
async function hideWeatherMetric(metricId) {
  if (favoritesBusy) return;
  const badge = favoritesRoot?.querySelector(`[data-remove-for="${CSS.escape(metricId)}"]`);
  const next = neighborTargets(badge?.previousElementSibling?.dataset.widgetId ?? metricId);
  const opener = windowsScreen.dialogOpener();
  const ok = await runDesktopMutation((columns) => widgetsService.updateWeatherMetric(metricId, { enabled: false }, { columns }));
  if (!windowsScreen.dialogRoot()) return; // closed meanwhile
  closeDesktopDialog({ restoreFocusTo: ok ? next : opener, reveal: ok });
  if (ok) announce(HIDE_COPY[weatherMetricKey(metricId)].done);
}

// Add menu → a hidden metric: restored at the first free block for its size, then focused (or the hint standing for it).
async function restoreWeatherMetric(metricId) {
  const ok = await runDesktopMutation((columns) => widgetsService.updateWeatherMetric(metricId, { enabled: true }, { columns }));
  const hint = favoritesRoot?.querySelector('[data-widget-id="weather:hint"]');
  focusWidgetTarget(ok ? [metricId, hint?.dataset.metricId === metricId ? "weather:hint" : null, "chrome:add"] : "chrome:add");
}

// Edit-mode taps (spec § Edit mode): − badges, link and weather tiles (the hint stands for its metric). Chrome tiles are
// handled by the caller (Edit grid exits, Add opens the add flow, Settings opens the window) and never open an edit dialog.
function handleEditModeClick(target) {
  if (favoritesBusy || !widgetsService || !widgetsState || windowsScreen.dialogRoot()) return;
  const badge = target.closest(".tile-remove");
  if (badge instanceof HTMLElement) {
    const item = itemById(badge.dataset.removeFor);
    if (item?.type === "favorite") {
      openDesktopDialog({ kind: "confirm-delete", id: item.id }, { opener: { id: item.id, badge: true } });
    } else if (item?.type === "weather-metric" && item.enabled === true) {
      openDesktopDialog({ kind: "confirm-hide-weather", id: item.id }, { opener: { id: item.id, badge: true } });
    }
    return;
  }
  const tile = target.closest(".desktop-grid > [data-widget-id]");
  if (!(tile instanceof HTMLElement)) return;
  const item = itemById(tile.dataset.metricId ?? tile.dataset.widgetId);
  const opener = { id: tile.dataset.widgetId, badge: false };
  if (item?.type === "favorite") openDesktopDialog({ kind: "edit-link", id: item.id }, { opener });
  else if (item?.type === "weather-metric" && item.enabled === true) openDesktopDialog({ kind: "edit-weather", id: item.id }, { opener });
}

// ---- Add tile and Add menu (spec § Add menu (edit mode), AS-30) ----
let addMenuRoot = null;
let addMenuDismissPress = null; // the pointerdown that closed the menu: it never also exits edit mode

// Always temperature, precipitation, air quality, UV index (docs/confirmations.md decision 11).
const hiddenMetrics = () => Object.keys(METRIC_LABELS)
  .map((key) => widgetsState?.items.find((item) => item.type === "weather-metric" && weatherMetricKey(item.id) === key))
  .filter((item) => item && item.enabled !== true);

// Normal mode, or nothing hidden: the add-link dialog. Edit mode with >= 1 hidden metric: the Add menu. A second
// activation while the menu is open keeps the one menu (Review focus 3).
function activateAddTile() {
  if (favoritesBusy || !widgetsService || !widgetsState || windowsScreen.dialogRoot()) return;
  if (!desktopUi.editMode || hiddenMetrics().length === 0) {
    openDesktopDialog({ kind: "add-link" });
    return;
  }
  if (addMenuRoot) {
    focusMenuItem(0);
    return;
  }
  // A key pressed on Add after the page was scrolled away from it: the tile comes back first, the menu stands at it.
  const tile = favoritesRoot.querySelector(ADD_TILE_SELECTOR);
  const box = tile?.getBoundingClientRect();
  if (box && (box.bottom <= 0 || box.top >= window.innerHeight)) tile.scrollIntoView({ block: "center" });
  const menu = createNode("div", "add-menu");
  menu.id = "add-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Add");
  menu.addEventListener("keydown", onAddMenuKeydown);
  menu.addEventListener("keydown", ignoreHeldEnter); // the Enter that opened the menu, still held
  menu.addEventListener("click", onAddMenuClick);
  // The focus stays on an item: a press beside the items, or the second one of a double click on Add, does not take it.
  menu.addEventListener("mousedown", (event) => {
    if (event.detail > 1 || !event.target.closest('[role="menuitem"]')) event.preventDefault();
  });
  addMenuRoot = menu;
  hideTooltip();
  document.body.appendChild(menu);
  syncAddTileExpanded();
  desktopUi = openMenu(desktopUi, "add");
  fillAddMenu();
  placeAddMenu();
  focusMenuItem(0);
}

// One list (docs/confirmations.md decision 11): Add link, a line, the hidden weather tiles under their caption.
function fillAddMenu() {
  const entry = (text, icon, action, metricId) => {
    const node = createNode("button", "add-menu__item");
    node.type = "button";
    node.tabIndex = -1;
    node.setAttribute("role", "menuitem");
    node.dataset.menuAction = action;
    if (metricId) node.dataset.metricId = metricId;
    node.append(createIconNode(icon, { size: 18 }), createNode("span", null, text));
    return node;
  };
  const line = createNode("div", "add-menu__line");
  line.setAttribute("role", "separator");
  const group = createNode("div");
  group.setAttribute("role", "group");
  group.setAttribute("aria-labelledby", "add-menu-weather");
  const caption = createNode("div", "add-menu__caption", "Weather tiles");
  caption.id = "add-menu-weather";
  group.append(caption, ...hiddenMetrics().map(({ id }) => entry(metricName(id), METRIC_GLYPHS[weatherMetricKey(id)], "restore", id)));
  addMenuRoot.append(entry("Add link", "link", "add-link"), line, group);
}

const menuItems = () => (addMenuRoot ? [...addMenuRoot.querySelectorAll('[role="menuitem"]')] : []);

const MENU_GAP_PX = 6;
const MENU_MARGIN_PX = 8;
// How far `box` is out of the lines, 0 between them.
const nearestScroll = (box, top, bottom) => Math.min(0, box.top - top) + Math.max(0, box.bottom - bottom);

// Only the menu scrolls to the item: a scroll of the page by the browser would take the menu over its edge (docs/confirmations.md decision 11).
// The page moves when the menu is not in it: someone has scrolled away from the open menu.
function focusMenuItem(index) {
  const items = menuItems();
  if (items.length === 0) return;
  const item = items[((index % items.length) + items.length) % items.length];
  item.focus({ preventScroll: true });
  const menu = addMenuRoot.getBoundingClientRect();
  addMenuRoot.scrollTop += nearestScroll(item.getBoundingClientRect(), menu.top + MENU_GAP_PX, menu.bottom - MENU_GAP_PX);
  window.scrollBy(0, nearestScroll(menu, MENU_MARGIN_PX, window.innerHeight - MENU_MARGIN_PX));
}

// Anchored to the Add tile: below it, or above when there is no room below; where neither has room, moved into the page. Kept inside the viewport horizontally.
function placeAddMenu() {
  const anchor = favoritesRoot?.querySelector(ADD_TILE_SELECTOR);
  if (!addMenuRoot || !anchor) return;
  const a = anchor.getBoundingClientRect();
  const m = addMenuRoot.getBoundingClientRect();
  const margin = MENU_MARGIN_PX;
  const above = a.top - MENU_GAP_PX - m.height;
  const below = a.bottom + MENU_GAP_PX;
  const lowest = window.innerHeight - margin - m.height; // not under `margin`: the sheet keeps the menu lower than the page
  const top = Math.max(margin, Math.min(lowest, below > lowest && above >= margin ? above : below));
  const left = Math.max(margin, Math.min(a.left, document.documentElement.clientWidth - m.width - margin));
  addMenuRoot.style.left = `${left + window.scrollX}px`;
  addMenuRoot.style.top = `${top + window.scrollY}px`;
}

// The Add tile announces its menu only while it can open one (edit mode with >= 1 hidden metric).
function syncAddTileExpanded() {
  const tile = favoritesRoot?.querySelector(ADD_TILE_SELECTOR);
  if (!tile?.hasAttribute("aria-haspopup")) return;
  tile.setAttribute("aria-expanded", String(addMenuRoot !== null));
  if (addMenuRoot !== null) tile.setAttribute("aria-controls", "add-menu");
  else tile.removeAttribute("aria-controls");
}

function closeAddMenu({ focusAdd = false } = {}) {
  if (!addMenuRoot) return;
  addMenuRoot.remove();
  addMenuRoot = null;
  desktopUi = closeMenu(desktopUi);
  syncAddTileExpanded();
  if (focusAdd) focusWidgetTarget("chrome:add");
}

function onAddMenuKeydown(event) {
  const index = menuItems().indexOf(document.activeElement);
  if (event.key === "ArrowDown") focusMenuItem(index + 1);
  else if (event.key === "ArrowUp") focusMenuItem(index - 1);
  else if (event.key === "Home") focusMenuItem(0);
  else if (event.key === "End") focusMenuItem(-1);
  else if (event.key === "Tab") closeAddMenu({ focusAdd: true });
  else return;
  event.preventDefault();
}

function onAddMenuClick(event) {
  const entry = event.target instanceof Element ? event.target.closest('[role="menuitem"]') : null;
  if (!(entry instanceof HTMLElement) || favoritesBusy) return;
  if (event.detail > 1) return; // the second click of a double click on Add, in a menu that has come up under the pointer
  const action = entry.dataset.menuAction;
  closeAddMenu();
  if (action === "add-link") openDesktopDialog({ kind: "add-link" }, { opener: { id: "chrome:add", badge: false } });
  else if (action === "restore") {
    // The second press of a double click lands on the tile or the background under the closed menu (docs/wizard-trap-add-dblclick.md decision 2).
    armPostCloseClickGuard();
    void restoreWeatherMetric(entry.dataset.metricId);
  }
}

// An outside press closes the menu and returns focus to Add (after the press's own focus change). A press on the Add
// tile itself is a second activation and keeps the menu.
document.addEventListener(
  "pointerdown",
  (event) => {
    if (!addMenuRoot) return;
    if (!(event.target instanceof Element)) return;
    if (addMenuRoot.contains(event.target) || event.target.closest(ADD_TILE_SELECTOR)) return;
    addMenuDismissPress = event;
    closeAddMenu();
    setTimeout(() => focusWidgetTarget("chrome:add"), 0);
  },
  true
);

const LAYOUT_RESET_MESSAGE = "Your grid was reset in another tab.";
const UNREADABLE_GRID_MESSAGE = "Your grid couldn't be read.";
const RESET_FAILED_MESSAGE = "Couldn't reset your grid. Try again in a moment.";
const LAYOUT_RESTORE_FAILED_MESSAGE = "Couldn't restore your grid. Reload this tab.";

// The storage was cleared in another tab when a state has no Edit grid tile (docs/stale-tab-empty-state.md,
// docs/stale-tab-recovery-followups.md decision 1): heal it like a fresh install with `ensureWidgetsLayout` for the first screen of NOW
// (the one exception to "first screen read once at boot") and read the state again, also when nothing was written (another tab
// may have healed in between). `state` is the re-read result, else the input; `healed`: the final state has Edit grid; `failed`:
// it has none (a failed write or read; a reload heals it). A null or a healthy input is returned untouched. Never throws.
async function healClearedDesk(state) {
  if (!state || state.items.some((item) => item.id === EDIT_TILE_ID)) return { state, healed: false, failed: false };
  let result = state;
  try {
    await ensureWidgetsLayout(syncStorageArea, { screen: firstScreen() });
    result = await widgetsService.getState();
  } catch {
    // keep what we have: the grid stays as it is until a reload
  }
  const healed = result.items.some((item) => item.id === EDIT_TILE_ID);
  // a heal that succeeded spends the failed-ensure flag whatever it says: the notice was read before it (`healNoticeFor`), and a flag left true would turn the next heal's honest reset message silent
  if (healed) widgetsEnsureFailed = false;
  if (healed) await dropCityClearedElsewhere();
  rowOffsetStale = true; // a cleared storage starts over; set last, so that no render in between spends it on the old state
  return { state: result, healed, failed: !healed };
}

// After a heal of a cleared storage a city kept in this tab's memory is stale when the storage has none: drop it like a reload would
// (the "city removed elsewhere" path of the retry: the hint tile takes the metric cells). A throw while reading keeps the city (as at
// boot); a location still stored (only the widget keys were lost) stays. Never throws.
async function dropCityClearedElsewhere() {
  if (!weatherLocationStore || !weatherScreen.storedLocation()) return;
  let stored;
  try {
    stored = await weatherLocationStore.getLocation();
  } catch {
    return;
  }
  if (stored) return;
  forgetWeather();
}

// Which message a successful heal shows (docs/backlog-closeout.md decision 3, 154 (2)): the pure rule `healNotice` from the failed-ensure flag and the
// state this tab showed BEFORE the heal (each site reads it at its start, before the heal's result replaces `widgetsState`). "silent" is this tab's own
// retry of an ensure that failed at load; "reset" is a storage that another tab really cleared.
function healNoticeFor(shownState) {
  return healNotice({ ensureFailed: widgetsEnsureFailed, shownItems: shownState?.items ?? null });
}

// Runs `change` (it hides or replaces the status chip) and gives a focus that was inside the chip (on `Reload`) to the Edit grid tile without scrolling
// (docs/small-defects.md decision 6). The focus is read BEFORE `change`: hiding a focused element drops the focus to `body`.
function changeStatusKeepFocus(change) {
  const focusWasInStatus = statusLine.hasFocus();
  change();
  if (focusWasInStatus) focusWidgetTarget([EDIT_TILE_ID], { preventScroll: true });
}

// The silent branch of a successful heal, the same at the three heal sites: the flag is spent and any persistent chip is hidden (the ensure chip, or the
// `Reload` chip of an earlier failed heal), the focus by `changeStatusKeepFocus`.
function applySilentHeal() {
  widgetsEnsureFailed = false;
  changeStatusKeepFocus(() => { if (statusLine.persistentShown()) showDesktopStatus(""); });
}

// A healthy re-read that has every default tile (docs/backlog-closeout.md decision 3, 154 (4)): the ensure that failed at load has been completed
// elsewhere, so the flag is spent and the ensure chip (the persistent status with that text) is hidden. Called BEFORE applyReadDesk, which returns on
// an equal state: an equal grid is not touched, the chip still goes. A state that has Edit grid but lacks another system tile leaves both: the claim
// "couldn't add the tiles" is still true.
function clearEnsureChipOnHealthyRead(fresh) {
  if (!hasEverySystemTile(fresh.items)) return;
  widgetsEnsureFailed = false;
  if (ensureFailureShown()) showDesktopStatus("");
}

// A failed heal leaves no Edit grid to leave edit mode with and nothing to act on: drop edit mode and every transient layer (not
// `setEditMode(false)`: it announces and clears the status), keep the live region quiet (the alert speaks once). Any open dialog is
// closed first, without restoring focus (`#favorites` is inert while one is open and the opener tile does not exist).
function leaveEditModeAfterFailedHeal() {
  if (windowsScreen.dialogRoot()) closeDesktopDialog({ restoreFocusTo: null });
  desktopUi = exitEditMode(desktopUi);
  cancelDrag();
  closeAddMenu();
  hideTooltip();
  announce("");
}

function focusGridContainer({ ring = true } = {}) {
  favoritesRoot?.setAttribute("tabindex", "-1");
  favoritesRoot?.toggleAttribute("data-no-ring", !ring);
  favoritesRoot?.focus({ preventScroll: true });
}

// After the render of a failed heal: focus the desk container (never body) and say what to do, persistently.
function showLayoutRestoreFailure() {
  focusGridContainer();
  showDesktopStatus(LAYOUT_RESTORE_FAILED_MESSAGE, { persist: true });
  if (!statusLine.hasChip()) return;
  const reload = createNode("button", "button desktop-status__reload", "Reload");
  reload.type = "button";
  reload.addEventListener("click", () => location.reload());
  statusLine.addFailureControl(reload);
}

// Escape on the failure chip: hide it; if focus was inside (on Reload) it returns to the desk container, never to body.
function dismissLayoutFailureChip() {
  const focusWasInside = statusLine.hasFocus();
  showDesktopStatus("");
  if (focusWasInside) focusGridContainer();
}

// A stale tab touched a link that another tab deleted (docs/stale-link-and-host-contrast.md decision 2). All under the busy
// lock: forget a pending drop, note where focus should go (the DOM still has the tile), re-read storage, end the busy state with
// one render from the fresh state, close the dialog or restore focus, say so in the alert status. Never throws.
// The re-read writes nothing, except when it finds no Edit grid tile (`healClearedDesk`): the desk is healed, the message says the
// grid was reset and focus goes to Edit grid (the neighbour list was read from the old DOM and would find a just-created tile
// first); a failed heal ends in `showLayoutRestoreFailure`.
async function recoverFromGoneLink(generation, error) {
  pendingDrop = null;
  const notice = healNoticeFor(widgetsState);
  let neighbours = error.id ? neighborTargets(error.id) : [EDIT_TILE_ID];
  let fresh = null;
  try {
    fresh = await widgetsService.getState();
  } catch {
    // keep the old state: the message below is still shown
  }
  const outcome = await healClearedDesk(fresh);
  fresh = outcome.state;
  if (outcome.healed) neighbours = [EDIT_TILE_ID];
  if (outcome.failed) leaveEditModeAfterFailedHeal();
  finishFavoritesAction(generation, () => {
    releaseDeferredRowOffset();
    if (fresh) {
      noteReReadState(fresh);
      widgetsState = fresh;
    }
  });
  if (outcome.failed) {
    showLayoutRestoreFailure();
    return;
  }
  // The chip first (docs/layers-weather-polish.md decision 2): its reserve is current when the reveal below reads it, so the neighbour ends above the chip.
  if (outcome.healed && notice === "reset") showDesktopStatus(LAYOUT_RESET_MESSAGE, { tone: "info" });
  else {
    if (outcome.healed) applySilentHeal(); // an ensure retry of this tab: the reset notice would be untrue, the message about the gone link still is
    showDesktopStatus(error.message);
  }
  if (windowsScreen.dialogRoot()) closeDesktopDialog({ restoreFocusTo: neighbours, reveal: true });
  else focusWidgetTarget(neighbours, { preventScroll: true, reveal: true });
}

// Every explicit mutation goes through here. On failure nothing is persisted and the UI returns to the stored state.
// `renderPending: false` skips the busy re-render (a drop keeps its tile on the target while the write runs);
// `onFailure(message)` then owns the failure UI instead of the immediate re-render.
async function runDesktopMutation(action, { renderPending = true, onFailure = null } = {}) {
  if (favoritesBusy) return false;
  showDesktopStatus("");
  endTidyStrip();
  const generation = startFavoritesAction({ render: renderPending });
  const notice = healNoticeFor(widgetsState);
  try {
    const next = await action(currentColumns());
    // a state without Edit grid means the write landed in a storage another tab had cleared (an Add link): heal it, the new link stays
    const outcome = await healClearedDesk(next);
    if (outcome.failed) leaveEditModeAfterFailedHeal();
    finishFavoritesAction(generation, () => {
      widgetsState = outcome.state;
    });
    if (outcome.failed) showLayoutRestoreFailure();
    else if (outcome.healed) {
      if (notice === "silent") applySilentHeal();
      else showDesktopStatus(LAYOUT_RESET_MESSAGE, { tone: "info" });
    }
    return true;
  } catch (error) {
    if (error?.code === "link-gone") {
      await recoverFromGoneLink(generation, error);
      return false;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (onFailure) {
      setFavoritesBusy(false);
      if (generation === favoritesGeneration) onFailure(message, error?.field);
      return false;
    }
    finishFavoritesAction(generation, () => {});
    showDesktopStatus(message);
    return false;
  }
}

const EDIT_TILE_SELECTOR = '[data-widget-id="chrome:edit"]';
const EDIT_TILE_ID = "chrome:edit";
const GEAR_TILE_ID = "chrome:settings"; // the tile that opens the settings window; the switch of edit mode is EDIT_TILE_ID

// ---- the grid re-read on a return of the tab (docs/tab-return-refresh.md decisions 5 to 7) ------------------------------------------
// The one pure decision (desktopUiState.deskRefreshDecision) for the state this tab shows now: skip, pending, again or apply.
function currentDeskDecision(startedFrom) {
  return deskRefreshDecision({
    hasState: Boolean(widgetsService) && widgetsState !== null,
    locked: widgetsNewer,
    drawn: renderedColumns > 0,
    blocker: deskRefreshBlocker(desktopUi, { onboardingWizard: Boolean(firstRunScreen.openWizardRoot()), busy: favoritesBusy, dragSettling }),
    startedFrom,
    current: widgetsState
  });
}

// Reads the widgets state from storage again and shows it, unless a layer is up (then it waits, see scheduleDeferredDeskRefresh). One re-read
// at a time; a return that comes while one runs makes exactly one more after it. The reads take no lock and no timer; a failed read of any kind
// (a rejection, or a synchronous throw of a lost extension context) ends it silently; a `newer` or `invalid` meta is left alone; an equal state
// draws nothing; a state without Edit grid (another tab cleared the storage) is healed under the busy lock, which is the only write it makes.
async function refreshDeskOnReturn() {
  const startedFrom = widgetsState;
  const entry = currentDeskDecision(startedFrom);
  if (entry === "skip") return;
  if (entry === "pending") {
    deskRefreshPending = true;
    return;
  }
  if (deskRefreshRunning) {
    deskRefreshQueued = true;
    return;
  }
  deskRefreshRunning = true;
  deskRefreshPending = false; // the start consumes the pending flag; the decision after the reads may set it again
  try {
    let rawMeta;
    try {
      rawMeta = await syncStorageArea.get(WIDGETS_META_KEY);
    } catch {
      return;
    }
    const kind = inspectWidgetsMeta(rawMeta);
    if (kind === "newer" || kind === "invalid") return;
    let fresh;
    try {
      fresh = await widgetsService.getState();
    } catch {
      return;
    }
    // A layer that the user opened during a slow read wins, and a state that this tab changed meanwhile is newer than the read: either way the
    // result is thrown away (nothing was written, so nothing is lost).
    const next = currentDeskDecision(startedFrom);
    if (next === "pending") {
      deskRefreshPending = true;
      return;
    }
    if (next === "again") {
      deskRefreshQueued = true;
      return;
    }
    if (next !== "apply") return;
    if (fresh.items.some((item) => item.id === EDIT_TILE_ID)) {
      clearEnsureChipOnHealthyRead(fresh);
      applyReadDesk(fresh);
      // docs/small-defects.md decision 6: after the render (Edit grid is drawn), also when the grid did not change
      if (statusLine.failureChipShown()) changeStatusKeepFocus(() => showDesktopStatus(""));
    } else await healReadDesk(fresh);
  } finally {
    deskRefreshRunning = false;
    const queued = deskRefreshQueued;
    deskRefreshQueued = false;
    if (queued) void refreshDeskOnReturn();
  }
}

// A drawn letter can have its picture by now with an equal state: the picture was written but the sync write failed while the
// stored link already had the mark, or an earlier read of local storage failed here (docs/icon-upload.md decision 8).
const pictureHasArrived = (items) =>
  items.some((item) => item.iconMode === "custom" && item.iconUpload && !isPictureMissing(item) && !tileNodes.pictureFailed(item.iconUpload) &&
    favoritesRoot?.querySelector(`.desktop-grid > [data-widget-id="${CSS.escape(item.id)}"] > [data-icon-source="letter"]`));

// A healthy state, synchronously (nothing may change between the decision and the render): equal means nothing happens, no DOM change at all;
// a different one is the one render of the stored grids for the window's size now. If focus was on a tile that the new state no longer has, it
// goes to its neighbour by the rule of a deleted tile, read from the old DOM before the render, without scrolling; focus anywhere else stays.
function applyReadDesk(fresh) {
  if (isSameValue(fresh, widgetsState) && !pictureHasArrived(fresh.items)) return;
  const focused = focusedWidgetId();
  const neighbours = focused && !focused.badge ? neighborTargets(focused.id) : null;
  noteReReadState(fresh);
  widgetsState = fresh;
  renderFavorites();
  if (neighbours && (!document.activeElement || document.activeElement === document.body)) focusWidgetTarget(neighbours, { preventScroll: true });
}

// A state without Edit grid: the heal of recoverFromGoneLink, under the busy lock, started only after the decision said apply. The messages are
// the two that exist (the neutral reset notice, the persistent failed-heal chip). A tile that had focus is gone with the cleared storage: focus
// goes to Edit grid, forced (a neighbour list read from the old DOM would find a just-created tile first).
async function healReadDesk(state) {
  const focused = focusedWidgetId();
  const notice = healNoticeFor(widgetsState);
  const generation = startFavoritesAction({ render: false });
  let outcome;
  try {
    outcome = await healClearedDesk(state);
    if (outcome.failed) leaveEditModeAfterFailedHeal();
  } finally {
    // the busy lock is released whatever happened above
    finishFavoritesAction(generation, () => {
      if (outcome) widgetsState = outcome.state;
    });
  }
  if (outcome.failed) {
    showLayoutRestoreFailure();
    return;
  }
  if (focused) focusWidgetTarget([EDIT_TILE_ID], { preventScroll: true });
  if (outcome.healed) {
    if (notice === "silent") applySilentHeal();
    else changeStatusKeepFocus(() => showDesktopStatus(LAYOUT_RESET_MESSAGE, { tone: "info" }));
  }
}

// A return that came while a layer was up is kept; the end of the last layer (a render, or a close that renders nothing) calls this, and one
// animation frame later, if the tab is visible, the pending re-read starts through the common entry (which looks at the layers again). A render
// or a close with nothing pending costs nothing; a hidden tab keeps the flag for the next return.
function scheduleDeferredDeskRefresh() {
  if (!deskRefreshPending || deskRefreshFrame) return;
  deskRefreshFrame = requestAnimationFrame(() => {
    deskRefreshFrame = 0;
    if (!deskRefreshPending || document.visibilityState !== "visible") return;
    void refreshDeskOnReturn();
  });
}

function viewportWidth() {
  return document.documentElement.clientWidth;
}

function currentColumns() {
  return effectiveColumns(viewportWidth());
}

// The first screen of this boot (docs/vertically-centered-defaults.md decision 2): the same rows the drag uses for its drop area
// (`viewportRows` of the same two inputs) and the page's column count. Read right before `ensureWidgetsLayout` at boot, and again by `healClearedDesk` when it heals a cleared storage; nowhere else.
function firstScreen() {
  return { rows: viewportRows(document.documentElement.clientHeight, viewportWidth()), columns: currentColumns() };
}

// R4: metrics come from JS so the column count and the cell size can never disagree at a breakpoint.
function applyGridMetrics() {
  const metrics = gridMetrics(viewportWidth());
  const style = document.documentElement.style;
  style.setProperty("--cell-size", `${metrics.cell}px`);
  style.setProperty("--grid-gap", `${metrics.gap}px`);
  style.setProperty("--grid-pad", `${metrics.pad}px`);
  document.documentElement.dataset.cell = String(metrics.cell); // CSS keys the weather type size off the same cell
  return metrics;
}

function placeTile(node, cell) {
  node.style.setProperty("--x", String(cell.x));
  node.style.setProperty("--y", String(cell.y));
  node.style.setProperty("--w", String(cell.w));
  node.style.setProperty("--h", String(cell.h));
  node.dataset.w = String(cell.w);
  node.dataset.h = String(cell.h);
}

function focusedWidgetId() {
  const active = document.activeElement instanceof Element ? document.activeElement : null;
  const owner = active && favoritesRoot.contains(active) ? active.closest("[data-widget-id], [data-remove-for]") : null;
  return owner ? { id: owner.dataset.widgetId ?? owner.dataset.removeFor, badge: "removeFor" in owner.dataset } : null;
}

// A focused − badge disappears when edit mode exits: focus then falls back to the Edit grid tile, never to <body>.
function restoreFocus(target) {
  if (!target || (document.activeElement && document.activeElement !== document.body)) return;
  const selector = target.badge ? `[data-remove-for="${CSS.escape(target.id)}"]` : `[data-widget-id="${CSS.escape(target.id)}"]`;
  pageTooltip.suppressOnFocus(true);
  try {
    const node = favoritesRoot.querySelector(selector) ?? (target.badge ? favoritesRoot.querySelector(EDIT_TILE_SELECTOR) : null);
    // the node was focused before the re-render replaced it: putting the focus back must not scroll the page (docs/onboarding-wizard-polish.md
    // decision 2: a re-render right after Finish re-focused Edit grid and scrolled to it)
    node?.focus({ preventScroll: true });
  } finally {
    pageTooltip.suppressOnFocus(false);
  }
}

let renderedColumns = 0;
let renderedCell = 0;

// The row offset O of the page (docs/vertical-center.md decision 4): displayed row = stored row + O. Held from render to render and computed only
// when `rowOffsetStale` is set. `offsetWindow` is the window it was computed for: a resize compares with it, not with the last render (cancelDrag's).
let pageRowOffset = 0;
let rowOffsetStale = true;
function markRowOffsetStale() { rowOffsetStale = true; } // the request of another screen
let offsetWindow = "";
let offsetAwaitsDrop = false; // the window changed while a drop was being written
const windowKey = () => `${viewportRows(document.documentElement.clientHeight, viewportWidth())},${currentColumns()},${gridMetrics(viewportWidth()).cell}`;

// The layout in displayed rows. The only place that computes O.
function shownRows(layout) {
  if (rowOffsetStale) {
    pageRowOffset = rowOffset(layout, viewportRows(document.documentElement.clientHeight, viewportWidth()));
    offsetWindow = windowKey();
    rowOffsetStale = false;
  } else {
    // held, except that no tile may stand above the top (another tab put it higher)
    pageRowOffset = Math.max(pageRowOffset, ...[...layout.values()].map((g) => -g.y));
  }
  return shiftRows(layout, pageRowOffset);
}

// A state re-read from the storage moves the grid only if it has other tiles on it, or other cells or sizes, for these columns.
function noteReReadState(next) {
  const columns = currentColumns();
  const cells = (state) => [...displayLayout(state.items, columns)].map(([id, g]) => `${id} ${g.x} ${g.y} ${g.w} ${g.h}`).sort().join();
  if (widgetsState && cells(widgetsState) !== cells(next)) rowOffsetStale = true;
}

// A resize that came while a drop was being written: O is computed once, at the end of the write, from the state shown then.
function releaseDeferredRowOffset() {
  if (!offsetAwaitsDrop) return false;
  offsetAwaitsDrop = false;
  rowOffsetStale = true;
  return true;
}

// The page moment (docs/visual-language-moments.md decision 1): one function decides from what is drawn whether <html> carries data-page-moment and which one.
// Precedence: the first-run wizard, the unreadable screen, the empty grid (only the three system tiles drawn). The newer-version message, a failed read and "nothing yet"
// keep the ordinary page; "nothing yet" (no state and no error) is not a state at all and changes nothing. The first state of a load is applied at once; every
// later CHANGE sets data-page-fade in the same step, which switches the 400 ms crossover of the four layers on for good (never removed). Edit mode, an open
// dialog or a busy grid change nothing here: only the drawn tiles do.
let pageMomentTaken = false;
function syncPageMoment() {
  const root = document.documentElement;
  let next = null;
  if (firstRunScreen.openWizardRoot()) next = "wizard";
  else if (widgetsNewer) next = null;
  else if (widgetsUnreadable) next = "unreadable";
  else if (!widgetsState) {
    if (!favoritesError) return;
  } else {
    if (!favoritesRoot?.querySelector(".desktop-grid")) return;
    const drawn = [...favoritesRoot.querySelectorAll(".desktop-grid > [data-widget-id]")];
    next = drawn.some((tile) => !tile.dataset.widgetId.startsWith("chrome:")) ? null : "empty";
  }
  if (pageMomentTaken && (root.dataset.pageMoment ?? null) === next) return;
  if (pageMomentTaken) {
    // The boxes of the two wallpaper layers exist only once <html> has the fade attribute, so the style is read between the two writes: the layers are then at their resting
    // opacity before the moment changes it, and all four cross over (a box that appears with its end value would not transition).
    root.dataset.pageFade = "";
    void getComputedStyle(document.body, "::before").opacity;
  }
  pageMomentTaken = true;
  if (next) root.dataset.pageMoment = next;
  else delete root.dataset.pageMoment;
}

// The only render path: tiles absolutely positioned in the displayed layout (pure function of the stored grids and
// the current column count; never written by a render), in (y, x) DOM order.
function renderDesktop() {
  if (!favoritesRoot) return;
  const keyboardTooltipId = keyboardTooltipTileId(); // before the hide: the tooltip of a keyboard-focused tile comes back at the end (decision 6)
  hideTooltip();
  if (widgetsNewer) {
    favoritesRoot.replaceChildren(createStatus(NEWER_WIDGETS_MESSAGE, { error: true, live: "assertive", full: true }));
    syncPageMoment();
    return;
  }
  if (widgetsUnreadable) {
    // An unreadable meta (items L1-02 and 95): one line and one button, no grid. A meta of a newer version keeps its own message and no button.
    const block = createNode("div", "grid-unreadable");
    const reset = createIconButton("button", "Reset grid", "refresh");
    reset.type = "button";
    reset.dataset.gridAction = "reset";
    block.append(createStatus(UNREADABLE_GRID_MESSAGE, { error: true, live: "assertive", full: true }), reset);
    favoritesRoot.replaceChildren(block);
    syncPageMoment();
    return;
  }
  if (!widgetsState) {
    // Unavailable APIs or a failed read: say so instead of an empty, silently broken page.
    favoritesRoot.replaceChildren(...(favoritesError ? [createStatus(favoritesError, { error: true, live: "assertive", full: true })] : []));
    syncPageMoment();
    return;
  }

  const focusTarget = focusedWidgetId();
  // docs/drag-scroll-target.md decision 2a: scrollY is read FIRST (before anything that can force a layout, which would clamp it).
  const scrollY = window.scrollY;
  const metrics = applyGridMetrics();
  const columns = currentColumns();
  renderedColumns = columns;
  renderedCell = metrics.cell;
  const items = widgetsState.items;
  const layout = shownRows(displayLayout(items, columns));
  const view = weatherService ? effectiveWeatherResult() : undefined;

  const entries = [];
  let hintPlaced = false;
  for (const item of items) {
    const cell = layout.get(item.id);
    if (!cell) continue; // hidden metric: no cell, no tile
    let tile = null;
    if (item.type === "favorite") {
      tile = createFavoriteTile(item, cell);
      applyJustAdded(tile, item.id);
    }
    else if (item.type === "chrome") tile = createChromeTile(item, cell);
    else if (weatherService && view?.status === "no-location") {
      if (!hintPlaced) {
        tile = createCityHintTile(cell, item); // the other metrics wait for a city; their cells stay reserved
        hintPlaced = true;
      }
    } else if (weatherService) tile = createWeatherMetricTile(item, cell, view);
    if (!tile) continue;
    placeTile(tile, cell);
    const nodes = [tile];
    if (desktopUi.editMode && item.type !== "chrome") {
      const badge = createRemoveBadge(item);
      placeTile(badge, { ...cell, w: 1, h: 1 });
      nodes.push(badge);
    }
    entries.push({ cell, nodes });
  }
  entries.sort((a, b) => a.cell.y - b.cell.y || a.cell.x - b.cell.x);

  const grid = createNode("div", "desktop-grid");
  const ownRows = Math.max(1, ...entries.map(({ cell }) => cell.y + cell.h));
  grid.style.setProperty("--grid-columns", String(columns));
  grid.style.setProperty("--row-offset", String(pageRowOffset));
  grid.style.setProperty("--rows", String(ownRows));
  grid.style.setProperty("--window-rows", String(windowRows())); // the grid lines fill the window when the grid is smaller
  grid.append(...entries.flatMap(({ nodes }) => nodes));
  // A render while a drag goes on keeps the drag grid's height (docs/backlog-closeout.md decision 1): the new grid is as high as the
  // allowed drop area BEFORE it replaces the old one, so the layout that restoreFocus forces has nothing to clamp scrollY to.
  if (dragSession?.started && draggedTileIn(grid)) {
    grid.dataset.dragging = "true";
    grid.style.setProperty("--rows", String(Math.max(ownRows, dragSession.rows)));
  }
  favoritesRoot.dataset.edit = String(desktopUi.editMode);
  syncGridActions();
  favoritesRoot.replaceChildren(grid);
  syncPageMoment();
  // The page keeps the height its scroll position needs after a drag ended (the grid shrank): a bottom-padding term on .desktop,
  // set here before focus or settling can lay out and clamp. Inside the settling the pure formula; outside it can only shrink.
  const holding = dragSettling || dragHoldPx > 0;
  if (holding) {
    favoritesRoot.style.setProperty("--drag-hold", "0px"); // .desktop survives the render: the property is reset explicitly
    const root = document.documentElement;
    const naturalHeight = root.scrollHeight;
    dragHoldPx = pageHoldHeight({
      scrollY, clientHeight: root.clientHeight, naturalHeight, previousHold: dragSettling ? undefined : dragHoldPx
    });
    favoritesRoot.style.setProperty("--drag-hold", `${dragHoldPx}px`);
  }
  restoreFocus(focusTarget);
  if (pendingDrop) {
    const tile = grid.querySelector(`:scope > [data-widget-id="${CSS.escape(pendingDrop.domId)}"]`);
    if (tile) settleTileAt(tile, pendingDrop.id, pendingDrop.cell);
  }
  if (dragSession) reattachDrag();
  if (holding && window.scrollY !== scrollY) {
    window.scrollTo(0, scrollY); // the measurement clamped: put the page back, same task
    // a started drag judged its target (reattachDrag) while the page was clamped, and putting the page back in the same task sends no scroll event
    // for onWindowScroll to judge it again: judge it here, so the outline is on the cell under the pointer (docs/backlog-closeout.md AS-BC-01 (ii))
    if (dragSession?.started) updateDragTarget(dragSession);
  }
  alignJiggle(grid);
  firstRunScreen.refreshWizardPreview(); // its weather tiles say what those of the grid say
  restoreKeyboardTooltip(keyboardTooltipId); // last: the tile's rectangle is read after the page is put back
}

// The action panel is shown in edit mode only (docs/tidy-up.md decision 1); outside it a render reads no style here.
function syncGridActions() {
  if (gridActions.hidden !== desktopUi.editMode) return;
  gridActions.hidden = !desktopUi.editMode;
  writeActionRoom();
}

// Edit mode has just started: an Edit grid tile that the panel or the strip covers is freed by the least scroll (decision 3).
// Its bottom comes from the layout, not from its rectangle, which the jiggle turns.
function freeEditTile() {
  const tile = favoritesRoot.querySelector(EDIT_TILE_SELECTOR);
  if (!tile) return;
  const { left, right } = tile.getBoundingClientRect();
  const top = tile.parentElement.getBoundingClientRect().top + tile.offsetTop;
  const over = [...gridBar.children].map((node) => node.getBoundingClientRect()).filter((r) => r.height > 0 && r.left < right && left < r.right);
  const edge = Math.min(...over.map((r) => r.top));
  if (top + tile.offsetHeight > edge && top < over[0].bottom) window.scrollBy(0, Math.ceil(top + tile.offsetHeight - edge));
}

// The jiggle keeps its phase across renders (docs/backlog-closeout.md decision 5): the new nodes' animations start on the document timeline's
// origin, so each tile's phase is a function of the clock (its own animation-delay stays what CSS gave it) and not of the moment of the render.
function alignJiggle(grid) {
  if (!desktopUi.editMode || prefersReducedMotion()) return;
  for (const animation of grid.getAnimations({ subtree: true })) {
    if (animation.animationName === "tile-jiggle") animation.startTime = 0;
  }
}

// A resize only re-renders (when the column count, the cell size or the rows of the window changed); it never writes.
let resizeFrame = 0;
window.addEventListener("resize", () => {
  cancelDrag(); // Review focus 1: a viewport change cancels an active drag (tile returns, nothing written)
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    if (!widgetsState || widgetsNewer || renderedColumns === 0) return; // nothing is rendered yet: the first render (after the first-run decision) lays the grid out
    const moved = windowKey() !== offsetWindow;
    if (moved) {
      if (pendingDrop) offsetAwaitsDrop = true; // drawn with the old O until the write ends: the dropped tile keeps its row
      else rowOffsetStale = true;
    }
    if (moved || currentColumns() !== renderedColumns || gridMetrics(viewportWidth()).cell !== renderedCell) renderFavorites();
    placeAddMenu(); // after the re-render: the Add tile may have moved
  });
});

// ---- Pointer drag (edit mode only). Spec § Drag details, § Placement rules, § DOM order and focus. ----
const DRAG_THRESHOLD_PX = 6;
const AUTOSCROLL_EDGE_PX = 48;
const AUTOSCROLL_STEP_PX = 12;
const DROP_RETURN_MS = 180;
// { id (widget to move: the metric id for the hint tile), domId (rendered tile), tile, cell, layout, columns, metrics, rowOffset,
//   pointerId, startX, startY, lastX, lastY, baseLeft, baseTop, grab, started, frame, viewportRows, maxY, rows }
let dragSession = null;
let dropReturnTimer = 0;
// Page-height hold (docs/drag-scroll-target.md decision 2): extra px under the grid after a drag ended on a scrolled page, so the
// browser does not clamp scrollY and the dropped tile lands on its outline. `dragSettling` is armed at the end of a started drag
// and disarmed once the render that ends the drop has happened.
let dragHoldPx = 0;
let dragSettling = false;

// A chip that goes away while a drop settles (a write starts by clearing the status) would shorten the page by its reserve
// before the render measures the hold, and the browser would clamp the scroll position first. The hold takes over that room
// in the same task; the render then measures it again from scratch.
function keepHoldAcrossChipRelease() {
  if (!dragSettling) return;
  const root = document.documentElement;
  const reserve = rootPx("--status-reserve");
  if (reserve <= 0) return;
  dragHoldPx += reserve;
  favoritesRoot?.style.setProperty("--drag-hold", `${dragHoldPx}px`);
  root.style.setProperty("--status-reserve", "0px");
}

// The start of a drag takes the room of the panel and the strip out of the page (newtab.css): what the page is scrolled into it is held until the end.
function holdActionRoom() {
  if (window.scrollY === 0) return;
  const { scrollHeight, clientHeight } = document.documentElement;
  dragHoldPx += pageHoldHeight({ scrollY: window.scrollY, clientHeight, naturalHeight: scrollHeight - rootPx("--action-room") });
  favoritesRoot.style.setProperty("--drag-hold", `${dragHoldPx}px`);
}
// One-shot: the click that trails a started drag (same press) is swallowed, so Edit grid never toggles after a drag.
let suppressDragClick = false;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
const dragGridOf = () => favoritesRoot?.querySelector(".desktop-grid") ?? null;

function beginPointerDrag(event, tile) {
  if (!desktopUi.editMode || event.button !== 0 || !event.isPrimary || dragSession || dropReturnTimer) return;
  if (favoritesBusy || windowsScreen.dialogRoot() || firstRunScreen.openWizardRoot() || !widgetsState) return;
  const grid = dragGridOf();
  if (!grid || tile.parentElement !== grid) return;
  hideTooltip();
  const id = tile.dataset.metricId ?? tile.dataset.widgetId; // the hint tile stands for the first enabled metric
  const columns = currentColumns();
  const layout = shiftRows(displayLayout(widgetsState.items, columns), pageRowOffset);
  const cell = layout.get(id);
  if (!cell) return; // hidden metrics have no tile and never reach moveWidget
  const metrics = gridMetrics(viewportWidth());
  const origin = grid.getBoundingClientRect();
  const step = metrics.cell + metrics.gap;
  const grabCell = cellFromPoint({ x: event.clientX, y: event.clientY }, origin, metrics);
  const clamp = (v, max) => Math.min(max, Math.max(0, v));
  // The whole first screen is the drop area: `maxY` is the highest top row of the dragged block (maxDropRow), and the
  // drag grid is exactly as high as that area needs (at least the grid at rest), so a drop inside the window never scrolls.
  const screenRows = viewportRows(document.documentElement.clientHeight, viewportWidth());
  const maxY = maxDropRow(layout, id, cell.h, screenRows);
  const occupiedRows = Math.max(0, ...[...layout.values()].map((g) => g.y + g.h));
  dragSession = {
    id, domId: tile.dataset.widgetId, tile, cell, layout, columns, metrics, rowOffset: pageRowOffset,
    pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY,
    baseLeft: origin.left + cell.x * step, baseTop: origin.top + cell.y * step,
    grab: { x: clamp(grabCell.x - cell.x, cell.w - 1), y: clamp(grabCell.y - cell.y, cell.h - 1) },
    started: false, frame: 0,
    viewportRows: screenRows, maxY,
    rows: Math.max(occupiedRows, maxY + cell.h)
  };
}

const outsideViewport = (event) =>
  event.clientX < 0 || event.clientY < 0 || event.clientX >= window.innerWidth || event.clientY >= window.innerHeight;

function onDragPointerMove(event) {
  const s = dragSession;
  if (!s || event.pointerId !== s.pointerId) return;
  if (outsideViewport(event)) {
    cancelDrag(); // the pointer left the window
    return;
  }
  s.lastX = event.clientX;
  s.lastY = event.clientY;
  if (!s.started) {
    if (Math.hypot(event.clientX - s.startX, event.clientY - s.startY) < DRAG_THRESHOLD_PX) return; // still a tap
    s.started = true;
    suppressDragClick = true;
    closeAddMenu();
    hideTooltip();
    holdActionRoom();
    desktopUi = startDrag(desktopUi, { id: s.id, grab: s.grab, size: { w: s.cell.w, h: s.cell.h }, pointerId: s.pointerId });
  }
  applyDragVisuals(s);
  if (!s.frame && edgeDirection(s.lastY) !== 0) s.frame = requestAnimationFrame(autoscrollFrame);
}

// Every scroll of the page (wheel, keys, scrollbar, autoscroll): the grid moved under a still pointer, so the target is judged
// again; with no drag it only releases the page-height hold, and only where nothing can clamp (docs/drag-scroll-target.md 1, 2b).
function onWindowScroll() {
  if (!tooltipScrollWindowOpen()) hideTooltip(); // a scroll of the document (keys, scrollbar, script) hides the tooltip; the one a focus causes does not
  if (dragSession?.started) {
    updateDragTarget(dragSession);
    return;
  }
  if (dragHoldPx === 0) return; // no hold, no drag: nothing to read
  const root = document.documentElement;
  const naturalHeight = root.scrollHeight - dragHoldPx;
  if (!holdReleasable({ scrollY: window.scrollY, clientHeight: root.clientHeight, naturalHeight })) return;
  dragHoldPx = 0;
  favoritesRoot?.style.setProperty("--drag-hold", "0px");
}

function edgeDirection(clientY) {
  if (clientY < AUTOSCROLL_EDGE_PX) return -1;
  if (clientY > window.innerHeight - AUTOSCROLL_EDGE_PX) return 1;
  return 0;
}

// While the pointer stays within 48 px of the top/bottom edge the page scrolls 12 px per frame; the target is
// recomputed from the last pointer position because the grid moved under it.
function autoscrollFrame() {
  const s = dragSession;
  if (!s) return;
  s.frame = 0;
  const direction = edgeDirection(s.lastY);
  if (direction === 0) return;
  const before = window.scrollY;
  window.scrollBy(0, direction * AUTOSCROLL_STEP_PX);
  if (window.scrollY !== before) updateDragTarget(s);
  s.frame = requestAnimationFrame(autoscrollFrame);
}

// The dragged tile is position:fixed under the pointer (it never adds scrollable overflow, so autoscroll ends at
// the page bottom); the grid is as high as the allowed drop area while dragging; the highlight is always inside it.
function applyDragVisuals(s) {
  const grid = dragGridOf();
  if (!grid) return;
  grid.dataset.dragging = "true";
  grid.style.setProperty("--rows", String(s.rows));
  s.tile.classList.add("is-dragging");
  s.tile.style.position = "fixed";
  s.tile.style.left = `${s.baseLeft + s.lastX - s.startX}px`;
  s.tile.style.top = `${s.baseTop + s.lastY - s.startY}px`;
  const badge = grid.querySelector(`[data-remove-for="${CSS.escape(s.id)}"]`);
  if (badge) badge.hidden = true;
  updateDragTarget(s);
}

function updateDragTarget(s) {
  const grid = dragGridOf();
  if (!grid) return;
  const box = grid.getBoundingClientRect();
  // The pointer anywhere in the window (margins, above the grid, below the allowed rows) targets the nearest allowed
  // cell; only an occupied cell is invalid. The clamp is part of the target, so the outline is drawn where it is judged.
  const target = clampDropCell(cellFromPoint({ x: s.lastX, y: s.lastY }, box, s.metrics, s.grab), s.cell, s.columns, s.maxY);
  const valid = canPlace(s.layout, s.id, { ...target, w: s.cell.w, h: s.cell.h }, s.columns, s.viewportRows);
  desktopUi = updateDrag(desktopUi, target, valid);
  drawDropHighlight(grid, target, s, valid);
}

// The outline is drawn at the judged cell, always (the target is already inside the grid), never moved to another one.
function drawDropHighlight(grid, target, s, valid) {
  let highlight = grid.querySelector(":scope > .drop-highlight");
  if (!highlight) {
    highlight = createNode("div", "drop-highlight");
    highlight.setAttribute("aria-hidden", "true");
    grid.prepend(highlight);
  }
  highlight.dataset.valid = String(valid);
  highlight.style.setProperty("--x", String(target.x));
  highlight.style.setProperty("--y", String(target.y));
  highlight.style.setProperty("--w", String(s.cell.w));
  highlight.style.setProperty("--h", String(s.cell.h));
}

function stopDragFrame(s) {
  if (s?.frame) cancelAnimationFrame(s.frame);
  if (s) s.frame = 0;
}

// The dragged tile's node in `grid` while a drag goes on across a render: edit mode on and the tile present in the new layout. The ONE condition
// of both reattachDrag (picks the drag up again, else cancels it) and the render's drag-height rule (docs/backlog-closeout.md decision 1).
function draggedTileIn(grid) {
  if (!dragSession || !desktopUi.editMode || dragSession.rowOffset !== pageRowOffset) return null; // the grid moved by rows: the session's cells are stale
  return grid.querySelector(`:scope > [data-widget-id="${CSS.escape(dragSession.domId)}"]`);
}

// A re-render while dragging (e.g. weather data arrived) replaced the tiles: pick up the new node and redraw.
function reattachDrag() {
  const s = dragSession;
  const grid = dragGridOf();
  const tile = grid ? draggedTileIn(grid) : null;
  if (!tile) {
    stopDragFrame(s);
    dragSession = null;
    desktopUi = endDrag(desktopUi);
    return;
  }
  s.tile = tile;
  if (s.started) applyDragVisuals(s);
}

function focusDragTile(domId) {
  const tile = favoritesRoot?.querySelector(`.desktop-grid > [data-widget-id="${CSS.escape(domId)}"]`);
  if (!(tile instanceof HTMLElement)) return;
  pageTooltip.suppressOnFocus(true);
  try {
    tile.focus();
  } finally {
    pageTooltip.suppressOnFocus(false);
  }
}

async function onDragPointerUp(event) {
  const s = dragSession;
  if (!s || event.pointerId !== s.pointerId) return;
  dragSession = null;
  stopDragFrame(s);
  if (!s.started) return; // below the threshold it is a tap: the click handler runs as before
  updateDragTarget(s); // a release in the same frame as a scroll: judge the page as it is now, from the last pointer position
  dragSettling = true;
  const drag = desktopUi.drag;
  desktopUi = endDrag(desktopUi);
  const target = drag?.target;
  if (drag?.valid && target && (target.x !== s.cell.x || target.y !== s.cell.y)) {
    await commitDrop(s, target);
    return;
  }
  if (drag?.valid) {
    renderFavorites(); // dropped on its own cell: nothing to write
    dragSettling = false;
    focusDragTile(s.domId);
    return;
  }
  returnDraggedTile(s); // rejected drop: the tile animates back, nothing is written
}

// The tile stays where it was dropped while the write runs: no busy re-render (it would rebuild the old layout and
// snap the tile to its origin). Success settles it on the committed cell; any failure animates it back.
let pendingDrop = null; // { domId, id, cell } — re-applied by renderDesktop while the write is pending

async function commitDrop(s, target) {
  if (favoritesBusy) {
    returnDraggedTile(s); // another write is running: nothing is sent, the tile goes back
    return;
  }
  const cell = { x: target.x, y: target.y, w: s.cell.w, h: s.cell.h };
  pendingDrop = { domId: s.domId, id: s.id, cell };
  settleTileAt(s.tile, s.id, cell);
  try {
    const ok = await runDesktopMutation(
      (columns) => widgetsService.moveWidget(s.id, { x: target.x, y: target.y }, { columns, viewportRows: s.viewportRows, rowOffset: s.rowOffset }),
      {
        renderPending: false,
        onFailure: (message) => {
          releaseDeferredRowOffset(); // the render at the end of the return computes it
          pendingDrop = null;
          showDesktopStatus(message); // #desktop-status, role=alert; edit mode stays on
          returnDraggedTile(s);
        }
      }
    );
    pendingDrop = null;
    // The render at the end of the write kept the tile on `cell`: draw it again when the offset is to be computed, or was raised by that render.
    if (releaseDeferredRowOffset() || pageRowOffset !== s.rowOffset) renderFavorites();
    if (ok) {
      dragSettling = false;
      focusDragTile(s.domId);
    } else if (!dropReturnTimer) {
      if (s.tile.isConnected && s.tile.classList.contains("is-settled")) returnDraggedTile(s);
      else dragSettling = false; // recovered from a gone link (already rendered) or the return already finished
    }
  } finally {
    if (!dropReturnTimer) dragSettling = false; // never left armed by a throw; the animated return clears it in its finish
  }
}

// Puts the dropped tile (and its badge) on `cell` inside the grid, out of the fixed drag state.
function settleTileAt(tile, id, cell) {
  const grid = dragGridOf();
  grid?.querySelector(":scope > .drop-highlight")?.remove();
  tile.classList.remove("is-dragging");
  tile.classList.add("is-settled");
  tile.style.position = "";
  tile.style.left = "";
  tile.style.top = "";
  placeTile(tile, cell);
  const badge = grid?.querySelector(`[data-remove-for="${CSS.escape(id)}"]`);
  if (badge) {
    placeTile(badge, { ...cell, w: 1, h: 1 });
    badge.hidden = false;
  }
}

function returnDraggedTile(s) {
  dragGridOf()?.querySelector(":scope > .drop-highlight")?.remove();
  const finish = () => {
    dropReturnTimer = 0;
    renderFavorites();
    dragSettling = false;
    focusDragTile(s.domId);
  };
  const grid = dragGridOf();
  if (prefersReducedMotion() || !grid || !s.tile.isConnected) {
    finish();
    return;
  }
  // Start from where the tile is now (under the pointer, or settled on the drop cell) and slide to its origin.
  const from = s.tile.getBoundingClientRect();
  s.tile.classList.remove("is-settled");
  s.tile.classList.add("is-returning");
  s.tile.style.position = "fixed";
  s.tile.style.left = `${from.left}px`;
  s.tile.style.top = `${from.top}px`;
  void s.tile.offsetWidth; // commit the start position so the transition runs
  const origin = grid.getBoundingClientRect();
  const step = s.metrics.cell + s.metrics.gap;
  s.tile.style.left = `${origin.left + s.cell.x * step}px`;
  s.tile.style.top = `${origin.top + s.cell.y * step}px`;
  dropReturnTimer = setTimeout(finish, DROP_RETURN_MS);
}

// Escape, pointercancel, window blur, the pointer leaving the window, a viewport resize, leaving edit mode.
function cancelDrag() {
  suppressDragClick = false; // a cancelled press never leaves a click-swallowing flag behind
  const s = dragSession;
  if (!s) return;
  dragSession = null;
  stopDragFrame(s);
  if (!s.started) return; // a pending press had changed nothing on screen
  desktopUi = endDrag(desktopUi);
  dragSettling = true;
  renderFavorites();
  dragSettling = false;
}

function tabTrapFocusables(trapRoot) {
  const controls = [...trapRoot.querySelectorAll('input, a[href], button:not([role="option"]), [data-starters-locked="true"]')].filter((el) => {
    if (el.disabled || el.hidden) return false;
    for (let node = el; node !== trapRoot; node = node.parentElement) {
      if (!node) return false;
      if (node.inert || node.hidden) return false;
    }
    return true;
  });
  // A radio group is one stop, its marked radio; a group with none marked stays whole.
  return controls.filter((el) => el.type !== "radio" || el.checked || !controls.some((other) => other.name === el.name && other.checked));
}

// The request of another screen: these selectors take the focus after the next render, without a scroll.
function focusAfterRenderWithoutScroll(targets) {
  pendingFocus = targets;
  // Finish closes the wizard while favoritesBusy, so this call returns at once and renderFavorites() applies the focus later: the
  // flag rides on the pending value, a later assignment of pendingFocus drops it (docs/onboarding-wizard-polish.md decision 2).
  pendingFocus.preventScroll = true;
  applyPendingFocus();
}

function applyPendingFocus() {
  if (!pendingFocus || favoritesBusy) {
    return;
  }

  const selectors = pendingFocus;
  const preventScroll = selectors.preventScroll === true;
  pendingFocus = null;

  for (const selector of selectors) {
    const target = document.querySelector(selector); // an opener may live in a desktop dialog, outside the grid
    if (target instanceof HTMLElement && !target.matches(":disabled")) {
      // The switch of edit mode is the place of a focus that lost its own: it shows no tooltip (docs/app-settings.md decision 5), as after every other return.
      pageTooltip.suppressOnFocus(selector === EDIT_TILE_SELECTOR);
      try {
        target.focus({ preventScroll });
      } finally {
        pageTooltip.suppressOnFocus(false);
      }
      return;
    }
  }
}

function setEditMode(on) {
  if (!on) {
    cancelDrag();
    closeAddMenu();
  }
  hideTooltip();
  const before = desktopUi.editMode;
  desktopUi = on ? enterEditMode(desktopUi) : exitEditMode(desktopUi);
  if (desktopUi.editMode === before) return;
  showDesktopStatus("");
  announce(desktopUi.editMode ? "Editing grid. Activate Edit grid to finish." : "Grid editing off");
  const leavesPanel = gridActions.contains(document.activeElement); // Escape on its button (docs/tidy-up.md decision 12)
  renderFavorites();
  if (on) freeEditTile();
  else if (leavesPanel) focusWidgetTarget([EDIT_TILE_ID], { preventScroll: true });
}

function renderFavorites() {
  renderDesktop();
  applyPendingFocus();
  scheduleDeferredDeskRefresh();
  scheduleWeatherAppearanceCheck();
  windowsScreen.syncWeatherWindow(); // the stage follows what the weather tiles of the grid show
}
function setFavoritesBusy(nextBusy) {
  favoritesBusy = nextBusy;
  if (!nextBusy) scheduleCityMessage();
}

function startFavoritesAction({ render = true } = {}) {
  favoritesGeneration += 1;
  setFavoritesBusy(true);
  if (render) renderFavorites();
  return favoritesGeneration;
}

function finishFavoritesAction(generation, applyResult) {
  setFavoritesBusy(false);

  if (generation !== favoritesGeneration) {
    return;
  }

  applyResult();
  renderFavorites();
}

if (favoritesRoot) {
  void (async () => {
    if (!widgetsService) {
      favoritesError = "Chrome APIs for the grid are unavailable.";
      renderFavorites();
      return;
    }

    // Bootstrap order: early `newer` check, early `invalid` check, then ensure (an `invalid` result of it takes the same exit as the early
    // one), then the first read. A `newer` meta (another device or a rollback) is never written: the grid is locked read-only. An `invalid`
    // meta shows the screen with Reset grid: nothing is written, read or fetched. A rejected early read is not fatal (rawMeta = {}): ensure
    // reads the meta again, getState fails again with the storage error in its catch, and ensureWidgetsLayout has its own catch.
    let rawMeta = {};
    try {
      if (hasStorageArea(syncStorageArea)) rawMeta = await syncStorageArea.get(WIDGETS_META_KEY);
    } catch {
      rawMeta = {};
    }
    const metaKind = inspectWidgetsMeta(rawMeta);
    if (metaKind === "newer") {
      widgetsNewer = true;
      renderFavorites();
      await readStoredCity(); // the settings show it
      return;
    }
    // An unreadable meta shows the screen and nothing else is done: no write, no first read, no weather, no wizard (the same shape as the lock above).
    if (metaKind === "invalid") {
      widgetsUnreadable = true;
      renderFavorites();
      await readStoredCity();
      return;
    }

    // the early read may have failed (rawMeta = {}) and this one find an unreadable meta: the same exit, taken outside the try so that a render
    // that throws is not swallowed as an ensure failure
    let ensuredInvalid = false;
    if (hasStorageArea(syncStorageArea)) {
      try {
        const ensured = await ensureWidgetsLayout(syncStorageArea, { screen: firstScreen() });
        ensuredInvalid = ensured.meta === "invalid";
      } catch {
        widgetsEnsureFailed = true;
      }
    }
    if (ensuredInvalid) {
      widgetsUnreadable = true;
      renderFavorites();
      await readStoredCity();
      return;
    }

    try {
      widgetsState = await widgetsService.getState();
    } catch (error) {
      favoritesError = error instanceof Error ? error.message : String(error);
      renderFavorites();
      return;
    }

    await readStoredCity();

    // One decision point, before the first render: no tile is painted before the wizard when it opens (docs/onboarding-wizard.md).
    // The flags are read only when every other input already allows the wizard; an exception here means no wizard and no veil.
    try {
      if (onboardingWizardPossible(promptLiveState()) && localStorageArea) {
        const flags = await readOnboardingFlags(localStorageArea, syncStorageArea);
        maybeShowOnboardingWizard(flags);
        // Stopped only by what another device left, over a grid read without links: they may have come after that read.
        const finishedElsewhere = (flags.synced || flags.hasLinks) && !flags.dismissed && !flags.complete;
        if (finishedElsewhere && !hasLinks(widgetsState.items.map((item) => item.id))) takeStoredDesk(await readStoredDesk());
      }
    } catch {
      // the automatic wizard is best-effort; a failure must not surface as an unhandled rejection or block the render
    }

    renderFavorites();
    if (widgetsEnsureFailed) showDesktopStatus(ENSURE_FAILED_MESSAGE, { persist: true });
    // No call of startWeather here: the load at open starts from the hook of the render above (checkWeatherTileAppeared), and only when the
    // displayed state has a shown weather tile (docs/layers-weather-polish.md decision 10).
  })().then(() => {
    // Every branch above has drawn its screen: a grid, or why there is none (docs/app-settings.md decision 9).
    if (openedAsOptions) openSettings();
  });
  void theme.refresh(); // after the first read of the grid is asked; nothing waits for it

  // Normal mode: a link tile opens its URL, the hint tile opens the city modal. A click on the background does
  // nothing. The three system tiles come first, in both modes.
  function handleFavoritesClick(event) {
    if (!(event.target instanceof Element)) {
      return;
    }

    if (event.target.closest('[data-grid-action="reset"]')) {
      if (widgetsUnreadable && !favoritesBusy) openDesktopDialog({ kind: "confirm-reset-grid" }, { opener: null });
      return;
    }

    if (event.target.closest('[data-chrome-role="edit"]')) {
      if (widgetsState && !widgetsNewer) setEditMode(!desktopUi.editMode);
      return;
    }

    // Settings: the window, in both modes; like Add it waits for the end of a write.
    if (event.target.closest('[data-chrome-role="settings"]')) {
      if (!favoritesBusy) openSettings();
      return;
    }

    // Add: the add-link dialog, or in edit mode with a hidden metric the Add menu.
    if (event.target.closest(ADD_TILE_SELECTOR)) {
      activateAddTile();
      return;
    }

    if (desktopUi.editMode) {
      handleEditModeClick(event.target);
      return;
    }

    const target = event.target.closest("[data-favorite-action]");

    if (!(target instanceof HTMLElement) || favoritesBusy) {
      return;
    }

    const action = target.dataset.favoriteAction;

    if (action === "set-city") {
      openDesktopDialog({ kind: "city", id: target.dataset.metricId }, { opener: { id: "weather:hint", badge: false } });
    } else if (action === "retry-weather") {
      void retryWeather();
    } else if (action === "open") {
      const favorite = widgetsState?.items.find(
        (item) => item.id === target.dataset.favoriteId
      );

      if (favorite) {
        window.location.assign(favorite.url);
      }
    }
  }

  favoritesRoot.addEventListener("click", handleFavoritesClick);
  // The Enter that pressed a button of a closing window, still held, does not press what gets the focus.
  for (const node of [favoritesRoot, tidyButton, sizeForAllButton]) node.addEventListener("keydown", ignoreHeldEnter);

  new ResizeObserver(writeActionRoom).observe(gridBar); // the browser font, a panel or a strip that wraps (docs/tidy-up.md decision 3)

  // Background = the grid element or the root itself (gaps between tiles are background). A click needs pointerdown
  // AND pointerup on the background, so releasing a drag over it never exits.
  // Only a primary-button press of the primary pointer counts (a right click on the background never exits).
  const isBackground = (target) => target === favoritesRoot || (target instanceof Element && target.classList.contains("desktop-grid"));
  const isPrimaryPress = (event) => event.button === 0 && event.isPrimary;
  let backgroundPressed = false;
  favoritesRoot.addEventListener("pointerdown", (event) => {
    backgroundPressed = desktopUi.editMode && event !== addMenuDismissPress && !postCloseGuardActive() && isPrimaryPress(event) && isBackground(event.target);
  });
  favoritesRoot.addEventListener("pointerup", (event) => {
    if (backgroundPressed && isPrimaryPress(event) && isBackground(event.target) && !desktopUi.drag) setEditMode(false);
    backgroundPressed = false;
  });
  favoritesRoot.addEventListener("pointercancel", () => {
    backgroundPressed = false;
  });

  // Drag: a press on a tile (never on a − badge, which is a sibling of its tile) may become a drag.
  favoritesRoot.addEventListener("pointerdown", (event) => {
    const tile = event.target instanceof Element ? event.target.closest("[data-widget-id]") : null;
    if (tile instanceof HTMLElement && !event.target.closest(".tile-remove")) beginPointerDrag(event, tile);
  });
  // Native image drag would steal the pointer (pointercancel) in edit mode.
  favoritesRoot.addEventListener("dragstart", (event) => {
    if (desktopUi.editMode) event.preventDefault();
  });
  window.addEventListener("pointermove", onDragPointerMove);
  window.addEventListener("scroll", onWindowScroll, { passive: true });
  window.addEventListener("pointerup", (event) => {
    void onDragPointerUp(event);
    // The trailing click of this press (if any) is dispatched before this timeout runs; clear the flag after it.
    if (suppressDragClick) setTimeout(() => { suppressDragClick = false; }, 0);
  });
  window.addEventListener("pointercancel", (event) => {
    if (dragSession && event.pointerId === dragSession.pointerId) cancelDrag();
    if (suppressDragClick) setTimeout(() => { suppressDragClick = false; }, 0);
  });
  // The pointer left the window (relatedTarget null and the point is outside the viewport).
  document.addEventListener("pointerout", (event) => {
    if (dragSession && event.relatedTarget === null && outsideViewport(event)) cancelDrag();
  });
  window.addEventListener("blur", () => {
    backgroundPressed = false;
    cancelDrag();
    suppressDragClick = false;
  });
  // A tab shown again refreshes due weather (retryWeather, automatic) and re-reads the grid (refreshDeskOnReturn); `online` refreshes the
  // weather only; registered once, no timers.
  document.addEventListener("visibilitychange", onTabVisibilityChange);
  window.addEventListener("storage", theme.onStorage); // another tab of this browser has chosen
  window.addEventListener("online", onBrowserOnline);
  // Every new press starts clean, so a flag stranded by a lost release can never swallow the next click.
  window.addEventListener(
    "pointerdown",
    () => {
      suppressDragClick = false;
    },
    true
  );
  window.addEventListener(
    "click",
    (event) => {
      // Only a pointer click (detail > 0) is the trailing click of a drag; keyboard activation is never swallowed.
      if (!suppressDragClick || event.detail === 0) return;
      suppressDragClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    true
  );

  // One Escape handler, topmost layer first.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    // One layer per press, topmost first (desktopUiState.escapeLayer); the DOM-owned flags come from here.
    if (windowsScreen.openColorPick()) {
      event.preventDefault();
      windowsScreen.openColorPick().abort();
      return;
    }
    const layer = escapeLayer(desktopUi, {
      tooltip: pageTooltip.isShown(),
      onboardingWizard: Boolean(firstRunScreen.openWizardRoot()),
      status: statusLine.failureChipShown()
    });
    if (layer === "drag") {
      event.preventDefault();
      cancelDrag();
      return;
    }
    if (layer === "tooltip") {
      hideTooltipIfVisible();
    } else if (layer === "onboardingWizard") {
      if (event.repeat || firstRunScreen.wizardHoldsWork() || (firstRunScreen.wizardDepth() && wizardFresh())) return;
      if (firstRunScreen.wizardDepth() || !weatherScreen.openCityBlock().escape()) pressWizard();
    } else if (layer === "dialog") {
      if (windowsScreen.dialogShell()) {
        if (!event.repeat && !weatherScreen.openCityBlock()?.escape()) windowsScreen.dialogShell().escape(); // one level for one press
      } else if (!favoritesBusy) closeDesktopDialog();
    } else if (layer === "menu") {
      closeAddMenu({ focusAdd: true });
    } else if (layer === "exitEdit") {
      if (!event.repeat) setEditMode(false); // the held key that closed a window over the grid stops there
    } else if (layer === "status") {
      dismissLayoutFailureChip();
    }
  });

  // Tab inside the open modal wraps; from body or outside it enters the modal (I3).
  document.addEventListener("keydown", (event) => {
    const trapRoot = firstRunScreen.openWizardRoot() ?? windowsScreen.dialogRoot();
    if (event.key !== "Tab" || !trapRoot) return;
    const controls = tabTrapFocusables(trapRoot);
    if (controls.length === 0) {
      event.preventDefault(); // busy: nothing to enter, focus stays on body and never leaves the page
      return;
    }
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;
    if (!(active instanceof Element) || !trapRoot.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

// The two triggers of an automatic attempt (docs/tab-return-refresh.md decisions 1 and 4). Both return at once unless the tab is visible:
// a change to hidden does nothing, and a hidden tab starts no request. A return does not try while the browser says it is offline (the
// `online` event comes later); `online` ignores the 3 s pause after a failed attempt (the network has just come back). The visibility is
// read only from document.visibilityState; there are no timers. A return also starts the grid re-read (decisions 5 to 7).
function onTabVisibilityChange() {
  if (document.visibilityState !== "visible") return;
  if (navigator.onLine !== false) void retryWeather({ automatic: true });
  void refreshDeskOnReturn();
  void theme.refresh(); // in every state: no dialog, edit mode or drag holds it back
  firstRunScreen.tabShown();
}
