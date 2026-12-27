import {
  extractImageBackgroundColor,
  fallbackColorForDomain,
  tileFillChannels
} from "./favoriteColor.js";
import {
  DEFAULT_FAVICON_SENTINEL_PAGE,
  DEFAULT_FAVICON_TIMEOUT_MS,
  createDefaultFaviconChecker
} from "./defaultFavicon.js";
import { BOOKMARKS_FILE_MAX_BYTES, chosenLinks, folderRows, readBookmarks } from "./bookmarksFile.js";
import { GRID_FILE_MAX_BYTES, GridFileError, gridFileName, isStarterGrid, readGridFile, writeGridFile } from "./gridFile.js";
import { gridColors, isLightColor, readColor, writeColor } from "./colorValue.js";
import { createIconPictureStore } from "./iconPictureStore.js";
import { createLatestRead, readPicture, redrawPicture } from "./iconPicture.js";
import { FAVICON_SIZE, getFaviconUrl, getFavoriteIconModel, getFavoriteLetter } from "./favoriteIcon.js";
import { favoriteTileName, favoriteTileText, keepOneEmoji, splitTwoToneTitle, toEmoji } from "./favoritesShared.js";
import { createIconNode } from "./icons.js";
import {
  createNode, createPictureChoice, createRowChoice, createRowGroup, createSectionTiles, createWindowActions, createWindowButton, createWindowShell,
  createWindowText, describeBy
} from "./windowShell.js";
import { createLinkWindow } from "./linkWindow.js";
import {
  canPlace, cellFromPoint, clampDropCell, displayLayout, effectiveColumns, gridMetrics, maxDropRow, rowOffset, shiftRows, viewportRows
} from "./desktopLayout.js";
import { holdReleasable, isTidy, pageHoldHeight } from "./desktopLayout.js";
import {
  closeDialog,
  createDesktopUiState,
  endDrag,
  enterEditMode,
  escapeLayer,
  exitEditMode,
  closeMenu,
  deskRefreshBlocker,
  deskRefreshDecision,
  healNotice,
  dialogRowScrollDelta,
  isSwapSecondPress,
  openDialog,
  openMenu,
  startDrag,
  updateDrag
} from "./desktopUiState.js";
import { isSameValue } from "./storeUtils.js";
import { createTheme } from "./theme.js";
import { commonSize, sampleTiles, sizeForAllText } from "./sizeForAll.js";
import { createWidgetsService, missingLinks } from "./widgetsService.js";
import {
  ENSURED_IDS,
  INVALID_WIDGETS_MESSAGE,
  WIDGETS_META_KEY,
  createWidgetsStore,
  ensureWidgetsLayout,
  hasEverySystemTile,
  inspectWidgetsMeta,
  resetUnreadableWidgets
} from "./widgetsStore.js";
import { placeTooltip, tooltipPassesThrough } from "./widgetsLayout.js";
import { MAX_FAVORITE_WIDGETS, NEWER_WIDGETS_MESSAGE, SYNC_WRITE_ERROR, weatherMetricKey } from "./widgetsShared.js";
import { getBrowserPosition, BrowserLocationError } from "./browserGeolocation.js";
import { locationErrorMessage, roundCoordinate } from "./cityLocation.js";
import { reverseGeocodeCoordinates, searchCities, WeatherApiError, weatherErrorMessage } from "./weatherApi.js";
import { createWeatherService } from "./weatherService.js";
import { onboardingWizardPossible, shouldShowOnboardingWizard } from "./cityPrompt.js";
import {
  ONBOARDING_FINISH_ERRORS,
  checkedStarterInputs,
  defaultStarterChecks,
  onboardingFinishErrorForAddFailure,
  progressPillCount,
  step2GuardActive
} from "./onboardingWizard.js";
import { ONBOARDING_STARTER_LINKS } from "./onboardingStarters.js";
import { ONBOARDING_SYNCED_KEY, createOnboardingStore, markOnboardingSynced, readOnboardingFlags } from "./onboardingStore.js";
import { ARRIVAL_RECHECK_MS, ARRIVAL_WAIT_MS, arrivalDecision, hasLinks, snapshotArea } from "./onboardingSync.js";
import { createWeatherCacheStore, createWeatherLocationStore, createWeatherPromptStore } from "./weatherStore.js";
import { describeWeatherMetric } from "./weatherTiles.js";
import {
  cityFieldErrorAttributes,
  cityModalMode,
  citySuggestions,
  closeCityModal as closeCityModalState,
  createInitialWeatherUiState,
  finishWeatherRetry,
  hasShownWeatherTile,
  hideSuggestions,
  isCityModalOpen,
  isSuggestionsOpen,
  onlineReplayDecision,
  openCityModal as openCityModalState,
  rememberOnline,
  resetWeatherRetry,
  showSuggestions,
  startWeatherRetry,
  weatherAppearanceDecision,
  weatherRefreshDue,
  weatherRetryOutcome,
  weatherRetryPhase
} from "./weatherUiState.js";
const favoritesRoot = document.querySelector("#favorites");
const desktopStatus = document.querySelector("#desktop-status");

const ENSURE_FAILED_MESSAGE =
  "Couldn't add the weather and settings tiles — Chrome Sync may be full or unavailable. Free up sync space, then reload this tab to try again.";

const desktopLive = document.querySelector("#desktop-live");
const DESKTOP_STATUS_MS = 8000;
let desktopStatusTimer = 0;
let layoutFailureChipShown = false; // the chip with the Reload button is up: Escape dismisses it (the `status` layer)
let desktopStatusPersistent = false; // the shown message is a `persist` one (the ensure failure): a retry failure must not displace it

// docs/layers-low-window.md decision 12: --status-reserve (px) on :root is the distance from the window bottom to the chip's
// top while the chip exists (border box height + --status-chip-offset-bottom), 0 when it is hidden. The chip is
// position: fixed, so it takes no room by itself; the CSS uses the property for .desktop padding-bottom and the root
// scroll-padding-bottom only, never for any layout input (columns, viewportRows) and nothing is written to storage.
// docs/tidy-up.md decision 3: --action-room (px) is the same distance for the action panel and the strip above it, 0 while neither is shown.
const gridBar = document.querySelector("#grid-bar");
const gridActions = document.querySelector("#grid-actions");
const rootPx = (name) => Number.parseFloat(document.documentElement.style.getPropertyValue(name)) || 0;
function writeActionRoom() {
  const { height } = gridBar.getBoundingClientRect();
  document.documentElement.style.setProperty("--action-room", height > 0 ? `${height + Number.parseFloat(getComputedStyle(gridBar).bottom)}px` : "0px");
}

function writeStatusReserve(height) {
  const offset = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--status-chip-offset-bottom")) || 0;
  document.documentElement.style.setProperty("--status-reserve", desktopStatus.hidden || height <= 0 ? "0px" : `${height + offset}px`);
}

// Page-level status line (role="alert"), text only. It clears after 8 s or at the next action. `persist` skips the
// 8 s clear (the ensure failure: an Edit grid, Add or Settings tile may be missing, so its explanation stays until the next action).
// `tone: "info"` is the neutral look (a reset notice); every other call is the danger look, set on each call so it never sticks.
// docs/layers-weather-polish.md decision 2: a non-empty text writes the reserve at once (a forced layout), so a caller that reveals something right
// after showing the chip reads the reserve of the chip it shows; the observer below writes the same value one tick later. The hide path writes
// nothing here: keepHoldAcrossChipRelease runs first and reads the reserve of the shown chip.
function showDesktopStatus(text, { persist = false, tone = "error" } = {}) {
  if (!desktopStatus) return;
  if (text === "" && !desktopStatus.hidden) keepHoldAcrossChipRelease();
  if (text !== "") endTidyStrip(); // the chip and the strip are never shown together (docs/tidy-up.md decision 10)
  clearTimeout(desktopStatusTimer);
  layoutFailureChipShown = false;
  desktopStatus.classList.toggle("desktop-status--info", tone === "info");
  desktopStatus.textContent = text;
  desktopStatus.hidden = text === ""; // the only place the chip is hidden: keepHoldAcrossChipRelease depends on the call above
  desktopStatusPersistent = persist && text !== "";
  if (text !== "") writeStatusReserve(desktopStatus.getBoundingClientRect().height); // the observer's border-box height, so both writes agree to the pixel (offsetHeight rounds)
  if (text !== "" && !persist) desktopStatusTimer = setTimeout(() => showDesktopStatus(""), DESKTOP_STATUS_MS);
}

const ensureFailureShown = () => desktopStatusPersistent && desktopStatus?.textContent === ENSURE_FAILED_MESSAGE;

if (desktopStatus && typeof ResizeObserver === "function") {
  new ResizeObserver((entries) => {
    const entry = entries[entries.length - 1];
    writeStatusReserve(entry.borderBoxSize?.[0]?.blockSize ?? desktopStatus.offsetHeight);
  }).observe(desktopStatus);
}

// Polite live region for outcomes that have no visible change at the focused element.
// The region is cleared at once and the text is set on the next frame (timer fallback for a hidden tab), so an identical
// string is a fresh mutation and is read again. A later call replaces the pending text; announce("") only clears.
const ANNOUNCE_FALLBACK_MS = 50;
let announcePending = null; // { frame, timer } of the text waiting for its frame
function announce(text) {
  if (!desktopLive) return;
  const cancelPending = () => {
    if (!announcePending) return;
    cancelAnimationFrame(announcePending.frame);
    clearTimeout(announcePending.timer);
    announcePending = null;
  };
  cancelPending();
  desktopLive.textContent = "";
  if (text === "") return;
  const pending = { frame: 0, timer: 0 };
  const setText = () => {
    if (announcePending !== pending) return;
    cancelPending();
    desktopLive.textContent = text;
  };
  pending.frame = requestAnimationFrame(setText);
  pending.timer = setTimeout(setText, ANNOUNCE_FALLBACK_MS);
  announcePending = pending;
}

// One shared tooltip for every trigger, appended to body so no scrolling container clips it.
const tooltipLayer = createNode("div", "tooltip");
tooltipLayer.id = "tooltip";
tooltipLayer.setAttribute("role", "tooltip");
tooltipLayer.hidden = true;
document.body.appendChild(tooltipLayer);

let tooltipTrigger = null;
// Who opened the tooltip, remembered when it is shown: "keyboard" (focus-visible focus) or "pointer". Never worked out again later (decision 6, Ruling 8).
let tooltipOwner = null;
let suppressTooltipOnFocus = false;
// The scroll that a tooltip's own focus (or the render that brought it back) causes must not hide it (docs/backlog-closeout.md decision 7).
// The window is the clock (250 ms) or a flag held until the next frame, whichever still covers the event: the scroll event of a scroll caused by a
// focus comes in the next frame's scroll steps, before that frame's animation-frame callbacks, so the flag (cleared by such a callback, it covers
// every scroll event up to then, not one event) covers a frame that a busy thread delayed past the 250 ms. A hidden tab runs no callbacks: the flag then stays until its first frame (accepted, exception 12).
const TOOLTIP_FOCUS_SCROLL_MS = 250;
let ignoreScrollUntil = 0;
let ignoreNextScroll = false;
let scrollWindowToken = 0;

function openTooltipScrollWindow() {
  ignoreScrollUntil = performance.now() + TOOLTIP_FOCUS_SCROLL_MS; // the browser may scroll the tile into view
  ignoreNextScroll = true;
  const token = (scrollWindowToken += 1);
  requestAnimationFrame(() => {
    if (token === scrollWindowToken) ignoreNextScroll = false;
  });
}
const tooltipScrollWindowOpen = () => ignoreNextScroll || performance.now() < ignoreScrollUntil;

function hideTooltip() {
  tooltipLayer.hidden = true;
  tooltipTrigger = null;
  tooltipOwner = null;
}

function hideTooltipIfVisible() {
  if (tooltipLayer.hidden) return false;
  hideTooltip();
  return true;
}

// The boxes of every other tile of the grid (a link, a weather tile, a system tile, the hint tile), for the tooltip that covers one of them.
function otherTileBoxes(trigger) {
  return [...(favoritesRoot?.querySelectorAll(".desktop-grid > [data-widget-id]") ?? [])]
    .filter((tile) => tile !== trigger)
    .map((tile) => {
      const r = tile.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    });
}

function showTooltipFor(trigger, owner) {
  if (desktopUi.editMode || dragSession) return; // tooltips are for normal mode only
  // the text is the trigger's data-tooltip-label (a tile with no text node: the 1×1 city hint) or the [data-tooltip-text] child of a weather tile
  const text = trigger.dataset.tooltipLabel ?? trigger.querySelector("[data-tooltip-text]")?.textContent;
  if (!text) return;
  tooltipTrigger = trigger;
  tooltipOwner = owner;
  tooltipLayer.textContent = text;
  tooltipLayer.style.visibility = "hidden";
  tooltipLayer.hidden = false;
  const t = trigger.getBoundingClientRect();
  const w = tooltipLayer.getBoundingClientRect();
  const { left, top, side } = placeTooltip({
    trigger: { top: t.top, bottom: t.bottom, left: t.left, width: t.width },
    tooltip: { width: w.width, height: w.height },
    viewport: { width: window.innerWidth, height: window.innerHeight }
  });
  tooltipLayer.style.left = `${left}px`;
  tooltipLayer.style.top = `${top}px`;
  tooltipLayer.dataset.side = side; // the strip of the tooltip's ::before faces the trigger
  // Not hoverable (pass-through, as on the base): a tooltip the keyboard owns, one the clamp left over its trigger, one with less than the gap
  // between it and the trigger (its strip would cover the tile's edge), and one that covers another tile (stage 5; it closes when the pointer
  // leaves the trigger, the pointerout of #favorites). Only a tooltip the pointer opened is hoverable (decision 6, Ruling 8).
  tooltipLayer.toggleAttribute(
    "data-passthrough",
    owner === "keyboard" ||
      tooltipPassesThrough({
        trigger: { top: t.top, bottom: t.bottom, left: t.left, width: t.width },
        tooltip: { left, top, width: w.width, height: w.height },
        others: otherTileBoxes(trigger)
      })
  );
  tooltipLayer.style.visibility = "";
}

const tooltipTriggerOf = (event) =>
  event.target instanceof Element ? event.target.closest("[data-tooltip-trigger]") : null;

favoritesRoot?.addEventListener("pointerover", (event) => {
  const trigger = tooltipTriggerOf(event);
  if (trigger && trigger !== tooltipTrigger) showTooltipFor(trigger, "pointer");
});
// A tooltip the keyboard owns stays while the focus stays, whatever the pointer does, and it takes no pointer events (decision 6).
const keyboardOwnsTooltip = () => tooltipOwner === "keyboard";

// The trigger keeps the tooltip when the pointer goes onto it (the strip included); the tooltip's own pointerout closes it when the pointer
// goes anywhere but the trigger or itself. No timer (Ruling 8).
favoritesRoot?.addEventListener("pointerout", (event) => {
  const trigger = tooltipTriggerOf(event);
  if (!trigger || trigger !== tooltipTrigger || trigger.contains(event.relatedTarget) || keyboardOwnsTooltip()) return;
  if (tooltipLayer.contains(event.relatedTarget)) return;
  hideTooltip();
});
tooltipLayer.addEventListener("pointerout", (event) => {
  if (tooltipLayer.contains(event.relatedTarget) || tooltipTrigger?.contains(event.relatedTarget) || keyboardOwnsTooltip()) return;
  hideTooltip();
});
favoritesRoot?.addEventListener("focusin", (event) => {
  if (suppressTooltipOnFocus) return;
  const trigger = tooltipTriggerOf(event);
  if (!trigger || !trigger.matches(":focus-visible")) return;
  openTooltipScrollWindow();
  requestAnimationFrame(() => {
    if (document.activeElement === trigger) showTooltipFor(trigger, "keyboard");
  });
});
favoritesRoot?.addEventListener("focusout", (event) => {
  if (tooltipTriggerOf(event) === tooltipTrigger) hideTooltip();
});
favoritesRoot?.addEventListener(
  "scroll",
  () => {
    if (!tooltipScrollWindowOpen()) hideTooltip();
  },
  true
);
favoritesRoot?.addEventListener("wheel", hideTooltip, { passive: true });
favoritesRoot?.addEventListener("touchmove", hideTooltip, { passive: true });
window.addEventListener("resize", hideTooltip);
// The tooltip is outside #favorites, so a wheel turn or a touch move over it needs its own listener
tooltipLayer.addEventListener("wheel", hideTooltip, { passive: true });
tooltipLayer.addEventListener("touchmove", hideTooltip, { passive: true });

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
// Edit mode / menu / dialog / drag (pure state, desktopUiState.js). Normal mode only until the later tasks wire it.
let desktopUi = createDesktopUiState();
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
let weatherResult = null;
let weatherLocation = null;
let weatherLocationError = "";
let weatherLocationKnown = false;
let weatherChanging = false;
let weatherGeneration = 0;
let weatherRetryToken = 0; // a retry result applies only while this and weatherGeneration are the values it started with
let weatherRetryTimer = 0; // the end of the cooldown (updates the existing retry nodes in place)
// Weather requests only while a weather tile is shown (docs/layers-weather-polish.md decisions 9 and 10). The hook `checkWeatherTileAppeared`
// remembers whether the displayed state had a shown tile at its last look (initially none, so the first render of a tab with a tile is the
// change that starts the load at open), `weatherOpenLoadStarted` is the tab flag "the load at open has started" (set by the hook, never
// cleared) and `weatherLoadInFlight` is the one flag shared by the load at open, the automatic attempt and the manual attempt: while it is set
// the hook and an automatic attempt start nothing, a manual press supersedes (the pressed attempt owns the flag then).
let weatherTileShown = false;
let weatherOpenLoadStarted = false;
let weatherLoadInFlight = false;
// An `online` that arrived while the load at open or an attempt was in flight (docs/backlog-closeout.md decision 2): the weather generation that was
// current then, or null for no memory (0, the generation of the load at open, is a valid value). Taken in onBrowserOnline, consumed once by the end of
// that load or attempt (replayRememberedOnline).
let weatherOnlineMemory = null;
let weatherAppearanceQueued = false;
let widgetsEnsureFailed = false;
let widgetsNewer = false;
let widgetsUnreadable = false; // the meta is unreadable (docs/unreadable-grid-reset.md): the page shows the screen with Reset grid and does nothing else
let activeCityForm = null; // { cancelPending, renderSuggestions, refresh, place, focusField, caretToEnd, dispose, choose, chosen, recentlyChosen } of the mounted city form
let weatherUi = createInitialWeatherUiState();
let weatherBusy = false;
let weatherFormGeneration = 0;
// The city modal (present in the DOM only while open) and what it needs across renders.
let cityModalRoot = null;
let cityModalOpener = null; // selector of the control that opened it, looked up again at close time
let cityModalHintMetricId = null; // data-metric-id of the hint tile that opened it (the hint is gone once the first city is set)
let cityAttempt = null; // { stale } of the newest changeCity attempt
let cityModalError = "";
let cityModalErrorInvalid = false; // the message is about the typed value (the empty submit, a city that was not found): aria-invalid; docs/backlog-closeout.md decision 13
let locationStatusNode = null;
let locating = false;
let locationAbortController = null;
let locationStatusFrame = 0;
let locationReverseTimer = 0;
const LOCATION_LINK_LABEL = "use your location";
const LOCATION_BUSY_LABEL = "Finding your location\u2026";
const LOCATION_REVERSE_TIMEOUT_MS = 8000;
let cityModalOpenedAt = 0;
let cityModalHadFocus = false; // D14: focus was inside the modal at some point since it opened
const CITY_MODAL_BACKDROP_GUARD_MS = 300;
// The second click of a double click on a button of the wizard or the city modal arrives after the node is gone (or the step has
// switched) and lands on the tile or row under it (docs/onboarding-wizard-polish.md decision 1). A pointer click (detail > 0) in this window after the close is swallowed;
// keyboard activation (detail 0) is not guarded.
const POST_CLOSE_CLICK_GUARD_MS = 300;
let postCloseGuardUntil = 0;

function armPostCloseClickGuard() {
  postCloseGuardUntil = performance.now() + POST_CLOSE_CLICK_GUARD_MS;
}

// True while the window after a close or a pick runs: the one read of `postCloseGuardUntil` that is not a listener (`backgroundPressed`).
function postCloseGuardActive() {
  return performance.now() < postCloseGuardUntil;
}

// A modal that opens again means the person is acting on purpose: its own buttons must not be swallowed by the guard of the previous close.
function clearPostCloseClickGuard() {
  postCloseGuardUntil = 0;
}

document.addEventListener(
  "click",
  (event) => {
    if (event.detail > 0 && performance.now() < postCloseGuardUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
  true
);
// The press of a double click moves the focus before its click is swallowed (backlog 99): inside the window the default of
// mousedown is cancelled, so the focus stays where the code put it. A keyboard activation has no mousedown. The cancel applies to
// a press on ANY target in the window, also a deliberate press on another control: accepted (docs/city-modal-focus-copy.md,
// Accepted exceptions), the click of such a press is swallowed anyway.
document.addEventListener(
  "mousedown",
  (event) => {
    if (performance.now() < postCloseGuardUntil) event.preventDefault();
  },
  true
);
const CITY_REQUEST_TIMEOUT_MS = 15000;

function effectiveWeatherResult() {
  // Changing an existing city shows loading; the first city keeps the hint tile until the request finishes.
  if (weatherChanging && currentLocation()) return null;
  if (weatherResult) return weatherResult;
  if (weatherLocationError) return { status: "error", location: null, data: null, error: weatherLocationError };
  if (weatherLocationKnown && !weatherLocation) return { status: "no-location", location: null, data: null, error: null };
  return null;
}
const currentLocation = () => weatherResult?.location ?? weatherLocation;

function createFavoriteLetterNode(item, source) {
  const span = createNode("span", "favorite-letter", getFavoriteLetter(item));
  span.dataset.iconSource = source;
  span.setAttribute("aria-hidden", "true"); // the tile's aria-label already names the link (docs/favicon-letter-pending.md)
  return span;
}

// One checker per page load, created on first use (docs/favicon-globe-fallback.md); null without the favicon endpoint.
let defaultFaviconChecker;
function getDefaultFaviconChecker() {
  if (defaultFaviconChecker !== undefined) return defaultFaviconChecker;
  defaultFaviconChecker = faviconBaseUrl
    ? createDefaultFaviconChecker({
        sentinelUrl: getFaviconUrl({ baseUrl: faviconBaseUrl, pageUrl: DEFAULT_FAVICON_SENTINEL_PAGE, size: FAVICON_SIZE }),
        loadImage: loadBrowserImage,
        createCanvas: createBrowserCanvas,
        timeoutMs: DEFAULT_FAVICON_TIMEOUT_MS
      })
    : null;
  return defaultFaviconChecker;
}

// docs/icon-upload.md decision 7: the link has a picture of its own that is not on this computer.
const isPictureMissing = (item) => getFavoriteIconModel(item, iconSources).missingPicture === true;

const PICTURE_COPY = {
  choose: "Choose file\u2026",
  reading: "Reading the file\u2026",
  rules: "PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame.",
  stays: "The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.",
  elsewhere: "Another file, or removing the picture, takes it off your other devices too.",
  missing: "This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.",
  missingName: "Not on this computer",
  missingTitle: "Its picture isn't on this computer. Edit the link to choose it here."
};
const PICTURE_SLOW_READ_MS = 300; // decision 2: the button names the wait only when it is long

// Shared by the grid tile and the onboarding row so the rules cannot drift. Call it BEFORE `image.src` is set and
// before the node is inserted. A known "default" verdict returns the letter node to use instead of the image; a
// known "real" verdict or a failed checker returns null and leaves the image as it is; an unknown URL shows the
// neutral chip (`data-icon-check="pending"`, set now, before insertion; no globe pixel) until its first `load` has been classified.
function attachDefaultFaviconCheck(image, url, makeLetter) {
  const checker = getDefaultFaviconChecker();
  if (!checker || checker.failed) return null;
  const verdict = checker.verdictFor(url);
  if (verdict === "default") return makeLetter();
  if (verdict === "real") return null;
  image.dataset.iconCheck = "pending";
  image.addEventListener(
    "load",
    async () => {
      const result = await checker.check(url, image);
      if (!image.isConnected) return;
      if (result === "default") image.replaceWith(makeLetter());
      else image.dataset.iconCheck = "done";
    },
    { once: true }
  );
  return null;
}

// Marks of own pictures that are here but that Chrome could not decode: their letter is final (see pictureHasArrived).
const brokenPictures = new Set();

// docs/emoji-icon.md decision 6: the emoji is text in the icon cell; the tile's aria-label already names the link.
function createFavoriteEmojiNode(emoji) {
  const span = createNode("span", "favorite-emoji", emoji);
  span.setAttribute("aria-hidden", "true");
  return span;
}

function createFavoriteIconNode(model, item) {
  if (model.type === "emoji") return createFavoriteEmojiNode(model.emoji);

  if (model.type === "image") {
    const image = createNode("img", "favorite-icon");
    image.alt = "";
    // Its own picture is here already (docs/icon-upload.md decision 8): neither lazy nor decoded late, so the cell is never empty.
    if (!model.own) image.loading = "lazy";
    image.decoding = model.own ? "sync" : "async";
    image.dataset.iconSource = model.own ? "upload" : item.iconMode === "custom" ? "custom" : "favicon";
    image.addEventListener("error", () => {
      image.replaceWith(createFavoriteLetterNode(item, "letter"));
      if (model.own) brokenPictures.add(item.iconUpload);
    });
    if (item.iconMode !== "custom") {
      const letter = attachDefaultFaviconCheck(image, model.src, () => createFavoriteLetterNode(item, "letter"));
      if (letter) return letter;
    }
    image.src = model.src;
    return image;
  }

  return createFavoriteLetterNode(item, "letter");
}

// docs/tile-text-align.md decision 1: only left and right are marked, and never on a 1×1 tile (it is always centered and keeps the choice for a larger size).
function markTextAlign(tile, item, cell) {
  if ((cell.w > 1 || cell.h > 1) && item.textAlign && item.textAlign !== "center") tile.dataset.textAlign = item.textAlign;
}

// Spec § Tile content by size: the lines come from favoriteTileText (docs/tile-text-options.md decision 2); text only via text nodes.
function createFavoriteTile(item, cell, icon = createFavoriteIconNode(getFavoriteIconModel(item, iconSources), item)) {
  const button = createNode("button", "favorite-tile");
  const editing = desktopUi.editMode;

  button.type = "button";
  button.dataset.favoriteAction = editing ? "edit" : "open";
  button.dataset.favoriteId = item.id;
  button.dataset.widgetId = item.id;
  // docs/icon-upload.md decision 7: the second line says why the letter is there; it is the tile's description, not its name.
  button.title = isPictureMissing(item) ? `${item.label}\n${PICTURE_COPY.missingTitle}` : item.label;
  button.setAttribute("aria-label", favoriteTileName(item, cell, editing)); // docs/tile-text-options.md decision 3: the host joins the name when it is the only text
  // The colour of a tile (docs/visual-language-foundation.md decisions 2, 4 and 5): a tile whose source is auto or manual is filled with a soft colour made
  // from its stored colour (the hue and the saturation are variables, the theme tokens in the CSS pick the lightness); a tile whose source is none stays the card
  // colour and carries the soft colour of its domain for the letter circle and the pending chip.
  if (item.backgroundColorSource === "auto" || item.backgroundColorSource === "manual") {
    const { hue, saturation } = tileFillChannels(item.backgroundColor);
    button.dataset.fill = "color";
    button.style.setProperty("--tile-hue", String(hue));
    button.style.setProperty("--tile-saturation", String(saturation));
  } else {
    const { hue, saturation } = tileFillChannels(fallbackColorForDomain(item.domain));
    button.style.setProperty("--chip-hue", String(hue));
    button.style.setProperty("--chip-saturation", String(saturation));
  }
  button.appendChild(icon);
  // Which lines the tile draws is decided by favoriteTileText (docs/tile-text-options.md decision 2): a 1×1 tile none, a 2×1 tile one line
  // (the name, or the host in its place), a 1×2 and a 2×2 tile the name and the host as the switches allow. A size that has a text box
  // and draws no line is marked.
  const lines = favoriteTileText(item, cell);
  if (lines.name || lines.host) {
    const text = createNode("span", "favorite-tile__text");
    if (lines.name) text.appendChild(createNode("span", "favorite-tile__label", item.label)).dataset.text = item.label;
    if (lines.host) text.appendChild(createNode("span", "favorite-tile__host", item.domain));
    button.appendChild(text);
  } else if (cell.w === 2 || cell.h === 2) {
    button.dataset.tileText = "none";
  }
  markTextAlign(button, item, cell);

  button.disabled = favoritesBusy;
  button.setAttribute("aria-disabled", String(favoritesBusy));
  return button;
}

// One option of a segmented control (variant "segment") or one chip of the On tile row (variant "chip"): label.segmented__option / label.chip > input + b.segmented__label[data-text] > i.segmented__content (glyph + the one text span).
// The glyph and the text are one unit (content), centred in a label that is as wide as the bold face needs: data-text feeds the bold-face reserve
// (controls.css .segmented__label::after); the visible text stays one textContent node (docs/layers-weather-polish.md decision 12). The label and the
// unit are <b> and <i> (styled back to normal in controls.css), not <span>, so that the text span stays the option's first span and its only one.
function createSegmentedOption(input, text, glyph, variant = "segment") {
  const chip = variant === "chip";
  const kind = chip ? "eye" : glyph; // a chip always carries the two eyes; the caller's glyph is for segments only
  const option = createNode("label", chip ? "chip" : "segmented__option");
  option.append(input, createOptionLabel(text, kind));
  return option;
}

// The label of an option: the slot of its glyph and its text, one unit. `eye` is the mark of a chip (docs/grid-lines.md decisions 4 and 11), shared by the chips of `On tile` and the switch
// `Grid lines`: both eyes are in the slot and the style shows one of them.
function createOptionLabel(text, kind) {
  const chip = kind === "eye";
  const content = createNode("i", "segmented__content");
  if (kind) {
    const mark = createNode("i", chip ? "chip__glyph" : `segmented__glyph segmented__glyph--${kind}`);
    mark.setAttribute("aria-hidden", "true");
    if (chip) mark.append(createIconNode("eye", { size: 16 }), createIconNode("eyeOff", { size: 16 }));
    content.appendChild(mark);
  }
  content.appendChild(createNode("span", null, text));
  const label = createNode("b", kind ? `segmented__label segmented__label--${kind}` : "segmented__label");
  label.dataset.text = text;
  label.appendChild(content);
  return label;
}

function createSegmentedControl(name, options, selectedValue) {
  const group = createNode("div", "segmented");
  group.setAttribute("role", "radiogroup");

  for (const [value, text, glyph, accessibleName] of options) {
    const input = document.createElement("input");
    input.type = "radio";
    input.name = name;
    input.value = value;
    input.checked = value === selectedValue;
    if (accessibleName) input.setAttribute("aria-label", accessibleName); // starts with the visible text (WCAG 2.5.3)
    group.appendChild(createSegmentedOption(input, text, glyph));
  }

  return group;
}

// A group of independent on/off options (docs/tile-text-options.md decision 4, docs/visual-language-controls.md decision 3): two separate capsule chips, one checkbox in
// each. Two checkboxes are a role=group, not a radiogroup, so it is its own function; the chip itself comes from createSegmentedOption. Items: [name, visible text,
// accessible name (starts with the visible text, WCAG 2.5.3), checked]. The glyph box is always there (the width does not change with the state) and holds both eyes; CSS shows one.
function createToggleGroup(items) {
  const group = createNode("div", "chip-group");
  group.setAttribute("role", "group");

  for (const [name, text, accessibleName, checked] of items) {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.checked = checked;
    input.setAttribute("aria-label", accessibleName);
    group.appendChild(createSegmentedOption(input, text, null, "chip"));
  }

  return group;
}

let formRowIdSeq = 0;

function createFormRow(labelText, control) {
  const row = createNode("div", "favorite-form__row");
  const labelSpan = createNode("span", "favorite-form__row-label", labelText);
  labelSpan.id = `favorite-form-row-label-${formRowIdSeq++}`;
  row.append(labelSpan, control);

  if (control.tagName === "BUTTON") {
    // A button's visible text belongs to its name (WCAG 2.5.3): the row label plus every part of the control that carries an id.
    control.dataset.rowLabelId = labelSpan.id;
    const parts = [labelSpan.id, ...[...control.querySelectorAll("[id]")].map((part) => part.id)];
    control.setAttribute("aria-labelledby", parts.join(" "));
    return row;
  }

  // A control that is itself a labelled container (an input, a radiogroup, a role=group of checkboxes) takes the row label as its own name.
  const labelTarget =
    control.tagName === "INPUT" || control.getAttribute("role") === "radiogroup" || control.getAttribute("role") === "group"
      ? control
      : control.querySelector('input, [role="radiogroup"]');
  labelTarget?.setAttribute("aria-labelledby", labelSpan.id);

  return row;
}

function createIconButton(className, text, iconName) {
  const button = createNode("button", className);
  button.append(createIconNode(iconName), document.createTextNode(text));
  return button;
}

// docs/emoji-icon.md decision 2: the hint names the keys of the user's own system.
function emojiPickerHint() {
  const platform = navigator.userAgentData?.platform;
  if (platform === "macOS") return "Press Control + Command + Space to pick one.";
  if (platform === "Windows") return "Press Windows + period to pick one.";
  return "Type or paste one emoji.";
}

// The row `Picture` (docs/icon-upload.md, decisions 1, 2 and 7): the address of a picture, or a file of the user's own. Nothing is stored
// before Add or Save. `change()`: what this dialog did to the picture (undefined nothing, null taken off, else the picture read);
// `covers()`: a picture is set, so the address waits; `press()` and `drop()`: see createLatestRead.
function createPictureControl(item, urlField) {
  const stored = item?.iconUpload ?? null;
  let chosen; // undefined: as stored
  let error = null;
  let slowRead = 0;
  const read = createLatestRead();
  const node = createNode("div", "favorite-form__control-column");

  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  const chooseText = document.createTextNode(PICTURE_COPY.choose);
  const choose = createNode("button", "button picture-choose");
  choose.type = "button";
  choose.append(createIconNode("upload"), chooseText);
  const thumb = createNode("span", "picture-card__thumb");
  const name = createNode("span", "picture-card__name");
  const remove = createNode("button", "icon-button");
  remove.type = "button";
  remove.setAttribute("aria-label", "Remove picture");
  remove.append(createIconNode("x"));
  const card = createNode("div", "picture-card");
  card.append(thumb, name, remove);
  const hint = (className, text) => {
    const line = createNode("p", "favorite-form__emoji-hint", text); // the look of the Emoji hint
    line.classList.add(className);
    line.id = `${className}-${formRowIdSeq++}`;
    return line;
  };
  const rules = hint("picture-rules", PICTURE_COPY.rules);
  const missingText = hint("picture-missing", PICTURE_COPY.missing);
  // A stored mark: what happens here reaches the other computers, before and after Remove picture.
  const stays = hint("picture-stays", stored ? `${PICTURE_COPY.stays} ${PICTURE_COPY.elsewhere}` : PICTURE_COPY.stays);

  const mark = () => (chosen === undefined ? stored : chosen?.fingerprint ?? null);
  // The one place the button is described: a shown error of the file comes first (docs/icon-upload.md decision 3).
  const describeChoose = () => {
    const texts = missingText.hidden ? [rules.id, stays.id] : [missingText.id];
    choose.setAttribute("aria-describedby", [error?.id, ...texts].filter(Boolean).join(" "));
  };
  const draw = () => {
    const picture = chosen ?? (mark() ? iconPictures?.get(mark()) : null) ?? null;
    const missing = Boolean(mark()) && !picture;
    urlField.hidden = Boolean(mark());
    card.hidden = !mark();
    choose.hidden = Boolean(picture);
    rules.hidden = Boolean(mark());
    missingText.hidden = !missing;
    stays.hidden = missing;
    describeChoose();
    remove.setAttribute("aria-describedby", missing ? missingText.id : stays.id);
    if (picture) {
      const image = createNode("img");
      image.alt = "";
      image.src = picture.data;
      thumb.replaceChildren(image);
    } else if (missing) thumb.replaceChildren(createFavoriteLetterNode(item, "letter"));
    name.textContent = picture ? picture.name : PICTURE_COPY.missingName; // a file name is only ever text
    name.title = name.textContent; // the line is cut with an ellipsis
    if (desktopDialogRoot?.contains(node)) syncDialogScrolls(desktopDialogRoot);
  };
  // The error of a file (decision 3): in the page only while there is one, and then it is the dialog's only error.
  const fail = (text) => {
    error?.remove();
    error = null;
    describeChoose();
    if (!text) return;
    const root = desktopDialogRoot;
    clearDialogError(root);
    error = createNode("p", "picture-error", text);
    error.setAttribute("role", "alert");
    choose.after(error);
    error.id = `picture-error-${formRowIdSeq++}`;
    describeChoose();
    scrollDialogErrorIntoView(root, error, null);
  };
  const endReading = () => {
    clearTimeout(slowRead);
    slowRead = 0;
    choose.removeAttribute("aria-busy");
    chooseText.data = PICTURE_COPY.choose;
  };
  // The one way the row is left (another Icon option, Remove picture): the read, a waiting press and a shown error all go.
  const drop = () => {
    read.drop();
    endReading();
    fail("");
  };

  choose.addEventListener("click", () => file.click());
  file.addEventListener("change", () => {
    const [picked] = file.files;
    file.value = ""; // the same file can be chosen again
    if (!picked) return;
    fail("");
    choose.setAttribute("aria-busy", "true");
    slowRead ||= setTimeout(() => {
      chooseText.data = PICTURE_COPY.reading;
    }, PICTURE_SLOW_READ_MS);
    // A dialog closed during the read: nothing is drawn, said or focused.
    read.start(readPicture(picked, { loadImage: decodePicture, createCanvas: createBrowserCanvas }), {
      done: (picture) => {
        if (!node.isConnected) return;
        endReading();
        // The focus moves only if the person has not gone elsewhere; the address field goes away with the choice.
        const atRest = [choose, urlField, document.body, null].includes(document.activeElement);
        chosen = picture;
        draw();
        // An error of the address has no field to point at any more (as when another Icon option hides it).
        if (urlField.getAttribute("aria-invalid") === "true") clearDialogError(desktopDialogRoot);
        if (atRest) remove.focus();
        announce(`Picture chosen: ${picture.name}`);
      },
      fail: (reason) => {
        if (!node.isConnected) return;
        endReading();
        fail(reason.message);
      }
    });
  });
  remove.addEventListener("click", () => {
    drop();
    chosen = stored ? null : undefined;
    draw();
    choose.focus();
  });

  draw();
  node.append(urlField, card, file, choose, rules, missingText, stays);
  return {
    node,
    change: () => chosen,
    covers: () => Boolean(mark()),
    press: () => {
      fail("");
      return read.press();
    },
    quiet: () => fail(""),
    drop
  };
}

// Add and Save wait for a file that is being read (docs/icon-upload.md decision 2). Without one the save starts in the same task.
function submitAfterRead(root, form, save) {
  const colorReads = () => form.querySelector('input[name="backgroundColorSource"]:checked')?.value !== "manual" || form.manualColor.check();
  if (!colorReads()) return;
  const ready = form.picture.press();
  if (ready === true) return save();
  if (ready === false) return; // one press is already waiting
  root.setAttribute("aria-busy", "true");
  announce(PICTURE_COPY.reading);
  void ready.then((go) => {
    root.removeAttribute("aria-busy");
    if (go && form.isConnected && colorReads()) save(); // a closed dialog saves nothing; the colour may have been spoiled during the wait
  });
}

// The control of the row `Manual color` (docs/manual-color.md). The colour input keeps the value that is saved; the text field, the preview and the
// marked colour of the grid follow it.
let colorPick = null; // the open screen picker: its AbortController
const COLOR_COPIED_MS = 1500; // decision 2: the check mark on the Copy button
const COLOR_COPY = {
  unreadable: "Can't read this color. Use HEX, RGB or HSL.",
  pickFailed: "Couldn't pick a color. Try again.",
  copyFailed: "Couldn't copy the color. Try again."
};

function createColorButton(className, name, icon) {
  const button = createNode("button", "icon-button");
  button.classList.add("color-button", className);
  button.type = "button";
  button.setAttribute("aria-label", name);
  button.title = name; // the tooltip layer of the page serves the grid only
  button.append(createIconNode(icon));
  return button;
}

// The colours of the other links (decision 7): one radio group, or nothing.
function createGridColors(item) {
  const group = createNode("div", "color-swatches");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", "Colors in your grid");
  for (const hex of gridColors(widgetsState?.items ?? [], item?.id)) {
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "gridColor";
    input.value = hex;
    input.setAttribute("aria-label", hex);
    const swatch = createNode("label", "color-swatch");
    swatch.style.setProperty("--swatch", hex);
    if (isLightColor(hex)) swatch.dataset.mark = "dark";
    swatch.append(input, createIconNode("check", { size: 16 }));
    group.append(swatch);
  }
  return group;
}

// `check()`: the value can be saved (else the error is shown and the focus is in the field); `leave()`: `Manual` is not chosen any more;
// `quiet()`: another error of the dialog, or a save, takes the place of the one shown here.
function createColorControl(item) {
  const color = createNode("input", "favorite-color-input");
  color.name = "backgroundColor";
  color.type = "color";
  color.setAttribute("aria-label", "Manual color");
  color.value = item ? item.manualColor ?? item.backgroundColor : "#24292f";

  const text = createNode("input", "favorite-input");
  text.classList.add("color-value");
  text.name = "colorValue";
  text.type = "text";
  text.autocomplete = "off";
  text.spellcheck = false;
  text.setAttribute("aria-label", "Color value");
  const error = createNode("p", "color-error"); // in the page only while there is one
  error.id = `color-error-${formRowIdSeq++}`;
  error.setAttribute("role", "alert");
  const formats = createSegmentedControl("colorFormat", [["hex", "HEX"], ["rgb", "RGB"], ["hsl", "HSL"]], "hex");
  formats.setAttribute("aria-label", "Color format");
  const written = () => writeColor(color.value, formats.querySelector("input:checked").value);

  const node = createNode("div", "favorite-form__control-column");
  node.classList.add("color-control");
  const preview = createNode("div", "color-preview");
  preview.setAttribute("aria-hidden", "true");
  for (const [theme, name] of [["light", "Light"], ["dark", "Dark"]]) {
    const half = createNode("span", "color-preview__theme", name);
    half.dataset.sample = theme;
    preview.append(half);
  }
  const swatches = createGridColors(item);
  const copy = createColorButton("color-copy", "Copy color", "copy");
  copy.append(createIconNode("check"));
  const pick = createColorButton("color-pick", "Pick a color from the screen", "pipette");
  pick.hidden = typeof window.EyeDropper !== "function";

  let copyRun = 0; // the last press wins; a change of the value or of the format ends the mark and drops a late answer
  let copiedTimer = 0;
  const markCopied = (on) => {
    clearTimeout(copiedTimer);
    copy.toggleAttribute("data-copied", on); // both icons stay in the button: replacing the one under a press would lose the click
    if (on) copiedTimer = setTimeout(() => markCopied(false), COLOR_COPIED_MS);
  };
  const endCopy = () => {
    copyRun += 1;
    markCopied(false);
  };

  // An error stands in the place of the preview and has its height: nothing below moves under a press. One that stands already is not put in again (it would be
  // said twice). `scroll: false`: the field is being left, perhaps by a press on what would scroll away.
  const openDialog = () => (desktopDialogRoot?.contains(node) ? desktopDialogRoot : null);
  const clearError = () => {
    error.remove();
    preview.hidden = false;
    text.removeAttribute("aria-invalid");
    text.removeAttribute("aria-describedby");
  };
  const clearOtherErrors = () => {
    const root = openDialog();
    if (!root) return;
    clearDialogError(root); // it clears aria-invalid of every field, so it goes before the marks of this one
    node.closest("form").picture.quiet();
  };
  const fail = (message, { source = text, scroll = true } = {}) => {
    if (!error.isConnected || error.textContent !== message) {
      clearError();
      clearOtherErrors();
      error.textContent = message;
      preview.hidden = true;
      preview.after(error);
      if (source === text) {
        text.setAttribute("aria-invalid", "true");
        text.setAttribute("aria-describedby", error.id);
      }
    }
    if (scroll && openDialog()) scrollDialogErrorIntoView(openDialog(), error, source);
  };
  // The colour a person settled on: what an unreadable text gives way to. A part of a value that happens to read while it is typed (`#336` of `#3366cc`) is not one.
  let settled = color.value;
  const show = (hex) => {
    color.value = hex;
    const { hue, saturation } = tileFillChannels(hex);
    preview.style.setProperty("--tile-hue", hue);
    preview.style.setProperty("--tile-saturation", saturation);
    for (const input of swatches.querySelectorAll("input")) input.checked = input.value === hex;
    endCopy();
  };
  const accept = (hex) => {
    show(hex);
    copy.removeAttribute("aria-disabled");
    clearError();
  };
  const set = (hex) => {
    settled = hex;
    accept(hex);
    text.value = written();
  };
  const restore = () => set(settled);
  // Typing: a value that reads changes the colour at once and is left as typed; the field is tidied, or the error shown, on leaving it.
  text.addEventListener("input", (event) => {
    const hex = readColor(text.value);
    const pasted = ["insertFromPaste", "insertFromDrop"].includes(event.inputType);
    if (hex) {
      if (pasted) settled = hex;
      return accept(hex);
    }
    show(settled);
    copy.setAttribute("aria-disabled", "true"); // not `disabled`: it stays a stop of Tab and is heard as unavailable
    if (pasted) fail(COLOR_COPY.unreadable);
    // Every other error goes now, one of a copy or of the picker too (Copy is unavailable), not on leaving the field: some have height of their own, and leaving may be a press.
    else if (!text.hasAttribute("aria-invalid")) clearOtherErrors();
  });
  // Untouched text is not read back: HSL has whole numbers only, and the colour would drift.
  const settle = () => {
    if (text.value === written()) {
      settled = color.value;
      return true;
    }
    const hex = readColor(text.value);
    if (hex) set(hex);
    else fail(COLOR_COPY.unreadable, { scroll: false });
    return hex !== null;
  };
  text.addEventListener("change", settle);
  text.addEventListener("focusin", () => text.select()); // a press that brings the focus selects too: Chrome keeps the selection
  for (const type of ["input", "change"]) color.addEventListener(type, () => set(color.value));
  formats.addEventListener("change", restore);
  // The marked circle sends no `change`, and by Space no `click` either; it is a way out of an error all the same.
  const choose = (event) => { if (event.target.name === "gridColor" && (event.type !== "keydown" || event.key === " ")) set(event.target.value); };
  for (const type of ["change", "click", "keydown"]) swatches.addEventListener(type, choose);

  copy.addEventListener("click", async () => {
    if (copy.getAttribute("aria-disabled") === "true") return;
    clearError(); // an earlier error goes first, so the same one is said again
    endCopy();
    const run = copyRun;
    let copied = true;
    try {
      await navigator.clipboard.writeText(written());
    } catch {
      copied = false;
    }
    if (run !== copyRun || !node.isConnected) return;
    if (!copied) return fail(COLOR_COPY.copyFailed, { source: copy });
    markCopied(true);
    announce("Color copied");
  });

  pick.addEventListener("click", async () => {
    if (colorPick) return;
    const run = new AbortController();
    const backdrop = document.querySelector(".desktop-backdrop");
    // At once on an abort, not with the answer: a picker that never answers must not hold Escape and the next picker.
    const end = () => {
      if (colorPick !== run) return;
      colorPick = null;
      delete backdrop.dataset.picking;
    };
    run.signal.addEventListener("abort", end);
    colorPick = run;
    if (!text.hasAttribute("aria-invalid")) clearError(); // an error of the last try or of a copy
    backdrop.dataset.picking = "true"; // no dimming: a colour of the page is picked as it is
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const { sRGBHex } = await new EyeDropper().open({ signal: run.signal });
      const hex = readColor(sRGBHex);
      if (run.signal.aborted || !hex) return;
      set(hex);
      announce(`Color set to ${hex}`);
    } catch (reason) {
      if (run.signal.aborted || reason?.name === "AbortError") return;
      if (text.hasAttribute("aria-invalid")) restore();
      fail(COLOR_COPY.pickFailed, { source: pick });
    } finally {
      end();
    }
  });

  const value = createNode("div", "color-line");
  value.append(color, text, copy);
  const format = createNode("div", "color-line");
  format.append(formats, pick);
  node.append(value, format, preview);
  if (swatches.childElementCount > 0) node.append(swatches);
  restore();
  return {
    node,
    check: () => {
      if (settle()) return true;
      text.focus({ preventScroll: true });
      fail(COLOR_COPY.unreadable); // it stands already: only the scroll
      return false;
    },
    leave: restore,
    quiet: () => {
      if (text.hasAttribute("aria-invalid")) restore();
      else clearError();
    }
  };
}

function createFavoriteForm(item) {
  const isEdit = item !== null;
  const form = createNode("form", "favorite-form");
  form.dataset.favoriteForm = isEdit ? "edit" : "add";
  form.noValidate = true; // the service validates and its message lands in the dialog's alert slot
  if (isEdit) {
    form.dataset.favoriteId = item.id;
  }

  const url = createNode("input", "favorite-input");
  url.name = "url";
  url.type = "text";
  url.inputMode = "url";
  url.value = isEdit ? item.url : "";
  url.placeholder = "https://example.com";
  url.required = true;
  url.autocomplete = "url";

  const label = createNode("input", "favorite-input");
  label.name = "label";
  label.type = "text";
  label.value = isEdit ? item.label : "";
  label.placeholder = isEdit ? item.domain : "Optional";

  const iconMode = createSegmentedControl(
    "iconMode",
    [
      ["favicon", "Site"],
      ["letter", "Letter"],
      ["emoji", "Emoji"],
      ["custom", "Custom"]
    ],
    isEdit ? item.iconMode : "favicon"
  );
  iconMode.classList.add("segmented--icon"); // four options: its own side padding (surfaces.css, docs/emoji-icon.md decision 1)

  // The `Emoji` row, in the layout only while Emoji is chosen: the field and the hint under it (docs/emoji-icon.md decision 2).
  const emoji = createNode("input", "favorite-input");
  emoji.name = "emoji";
  emoji.type = "text";
  emoji.autocomplete = "off";
  emoji.spellcheck = false;
  emoji.value = isEdit ? item.emoji ?? "" : "";
  const emojiHint = createNode("p", "favorite-form__emoji-hint", emojiPickerHint());
  emojiHint.id = `favorite-form-emoji-hint-${formRowIdSeq++}`;
  emoji.dataset.hintId = emojiHint.id; // the description an error of the field comes on top of
  emoji.setAttribute("aria-describedby", emojiHint.id);
  emoji.dataset.iconMode = "emoji"; // the Icon option whose row holds the field
  // One emoji stays in the field after every edit, once a composition is over (docs/emoji-icon.md decision 3); the caret is the end of the
  // selection, because Chrome leaves a dropped text selected.
  const keepOne = () => {
    const kept = keepOneEmoji(emoji.value, emoji.selectionEnd);
    if (!kept || kept.value === emoji.value) return;
    emoji.value = kept.value;
    emoji.setSelectionRange(kept.caret, kept.caret);
  };
  emoji.addEventListener("input", (event) => {
    if (!event.isComposing) keepOne();
  });
  emoji.addEventListener("compositionend", keepOne);
  const emojiColumn = createNode("div", "favorite-form__control-column");
  emojiColumn.append(emoji, emojiHint);
  const emojiRow = createFormRow("Emoji", emojiColumn);
  emojiRow.classList.add("favorite-form__row--emoji");

  const customIconUrl = createNode("input", "favorite-input");
  customIconUrl.name = "customIconUrl";
  customIconUrl.type = "text";
  customIconUrl.inputMode = "url";
  customIconUrl.value = isEdit ? item.customIconUrl ?? "" : "";
  customIconUrl.placeholder = "https://example.com/icon"; // no format named (docs/tile-text-options.md decision 6); the Link field's hint is the model
  customIconUrl.dataset.iconMode = "custom";
  const picture = createPictureControl(item, customIconUrl);
  form.picture = picture;
  const customIconRow = createFormRow("Picture", picture.node);
  customIconRow.classList.add("favorite-form__row--custom-icon");
  // Another Icon option clears an error of a field it hides (docs/small-defects.md decision 5, docs/emoji-icon.md decision 4); the typed
  // text stays. Choosing Emoji shows its row, which a scrolling dialog scrolls to, as to the Manual color row.
  iconMode.addEventListener("change", () => {
    const chosen = form.querySelector('input[name="iconMode"]:checked')?.value;
    const root = desktopDialogRoot; // the open dialog; the form is inside it
    if (!root?.contains(form)) return;
    if ([customIconUrl, emoji].some((field) => field.dataset.iconMode !== chosen && field.getAttribute("aria-invalid") === "true")) clearDialogError(root);
    if (chosen === "emoji") scrollDialogRowIntoView(root, emojiRow);
    if (chosen === "custom") scrollDialogRowIntoView(root, customIconRow);
    if (chosen !== "custom") picture.drop(); // docs/icon-upload.md decision 2: the read and a waiting press are dropped
  });

  // The `Color` row (docs/visual-language-foundation.md decision 6): None, Auto, Manual; Add link starts on None, Edit link on the stored source.
  const backgroundColorSource = createSegmentedControl(
    "backgroundColorSource",
    [
      ["none", "None"],
      ["auto", "Auto"],
      ["manual", "Manual"]
    ],
    isEdit ? item.backgroundColorSource : "none"
  );

  // The hint under the control, shown (CSS) while Auto or Manual is checked; the radiogroup names it with aria-describedby only while it is shown.
  const colorHint = createNode("p", "favorite-form__hint", "Softened so the tile reads well in light and dark.");
  colorHint.id = `favorite-form-color-hint-${formRowIdSeq++}`;
  const syncColorHint = () => {
    if (form.querySelector('input[name="backgroundColorSource"]:checked')?.value === "none") backgroundColorSource.removeAttribute("aria-describedby");
    else backgroundColorSource.setAttribute("aria-describedby", colorHint.id);
  };
  backgroundColorSource.addEventListener("change", syncColorHint);

  const colorControls = createNode("div", "favorite-form__control-column favorite-form__color-controls");
  colorControls.append(backgroundColorSource, colorHint);
  const colorRow = createFormRow("Color", colorControls);

  // The `Manual color` row, in the layout only while Manual is checked (the pattern of the Custom icon row). The colour it opens with: the last manual colour, else the stored one.
  const manualColor = createColorControl(item);
  form.manualColor = manualColor;
  const manualColorRow = createFormRow("Manual color", manualColor.node);
  manualColorRow.classList.add("favorite-form__row--manual-color");
  // Leaving Manual puts back the last good colour: a text that does not read would come back with the row and without its error.
  backgroundColorSource.addEventListener("change", (event) => { if (event.target.value !== "manual") manualColor.leave(); });
  // Choosing Manual shows the row; where the dialog scrolls it may end under the sticky footer, so the dialog scrolls to it (docs/visual-language-font-glow.md decision 8).
  backgroundColorSource.addEventListener("change", () => {
    if (form.querySelector('input[name="backgroundColorSource"]:checked')?.value !== "manual") return;
    const root = desktopDialogRoot; // the open dialog; the form is inside it (a form that is not, has nothing to scroll)
    if (root?.contains(form)) scrollDialogRowIntoView(root, manualColorRow);
  });

  const footer = createNode("div", "favorite-form__footer");
  const rows = [createFormRow("Link", url), createFormRow("Name", label), createFormRow("Icon", iconMode), emojiRow, customIconRow, colorRow, manualColorRow];
  rows.push(
    createFormRow("Size", createSizeControl(isEdit ? displayedSize(item) : { w: 1, h: 1 }))
  );
  // What the tile shows (docs/tile-text-options.md decisions 2 and 4); the row stays at 1×1, where it changes nothing and is remembered for a later size.
  rows.push(createFormRow("On tile", createToggleGroup([
    ["showName", "Name", "Name on tile", isEdit ? item.showName !== false : true],
    ["showLink", "Link", "Link on tile", isEdit ? item.showLink !== false : true]
  ])));
  rows.push(createTextAlignRow(item));

  const cancel = createIconButton("button", "Cancel", "x");
  cancel.type = "button";
  cancel.dataset.favoriteAction = "cancel";
  cancel.disabled = favoritesBusy;

  const save = createIconButton(
    "button button--primary",
    isEdit ? "Save" : "Add",
    "check"
  );
  save.type = "submit";
  save.disabled = favoritesBusy;

  footer.append(cancel, save);

  form.append(...rows, createDialogErrorSlot(), footer); // both branches carry the dialog's role=alert slot above the buttons
  syncColorHint();

  return form;
}

// The dialog's write/validation message slot (spec § Write failures: inside the open modal, above its buttons).
let dialogErrorSlotSeq = 0;
function createDialogErrorSlot() {
  const error = createNode("div", "desktop-dialog__error", "");
  error.id = `desktop-dialog-error-${dialogErrorSlotSeq++}`; // stable per dialog: a field's aria-describedby points here
  error.setAttribute("role", "alert");
  error.dataset.dialogError = "";
  error.hidden = true;
  return error;
}

// Each option: value, visible label, shape glyph (docs/tile-size-followups.md decision 1), accessible name (decision 2).
const SIZE_OPTIONS = [
  ["1x1", "1×1", "size-1x1", "1×1, 1 wide, 1 high"],
  ["1x2", "1×2", "size-1x2", "1×2, 1 wide, 2 high"],
  ["2x1", "2×1", "size-2x1", "2×1, 2 wide, 1 high"],
  ["2x2", "2×2", "size-2x2", "2×2, 2 wide, 2 high"]
];

// Size radiogroup (name "size", values 1x1|1x2|2x1|2x2) shared by the link and weather edit dialogs.
function createSizeControl({ w, h }) {
  return createSegmentedControl("size", SIZE_OPTIONS, `${w}x${h}`);
}

// The `Alignment` row (docs/tile-text-align.md decision 3), the last one of the link forms and of Edit weather.
function createTextAlignRow(item) {
  return createFormRow("Alignment", createSegmentedControl("textAlign", [["left", "Left"], ["center", "Center"], ["right", "Right"]], item?.textAlign ?? "center"));
}

// The size the tile is shown at: its cell in the displayed layout (an item whose stored grid is missing or malformed
// is shown unplaced at its fallback size), else 1×1.
function displayedSize(item) {
  const cell = widgetsState ? displayLayout(widgetsState.items, currentColumns()).get(item.id) : null;
  return cell ? { w: cell.w, h: cell.h } : { w: 1, h: 1 };
}

function readSize(value) {
  const match = /^([12])x([12])$/.exec(String(value ?? ""));
  return match ? { w: Number(match[1]), h: Number(match[2]) } : null;
}

function readFavoriteFormPayload(data, item, picture) {
  const picked = data.get("backgroundColorSource");
  const backgroundColorSource = picked === "manual" || picked === "auto" ? picked : "none";
  const payload = {
    url: data.get("url"),
    label: data.get("label"),
    iconMode: data.get("iconMode"),
    backgroundColorSource,
    // A checkbox is in the form data only while it is checked: always a boolean, never undefined (the service stores false and drops true).
    showName: data.has("showName"),
    showLink: data.has("showLink")
  };
  if (data.get("textAlign") !== (item?.textAlign ?? "center")) payload.textAlign = data.get("textAlign"); // only a change is sent: another tab may have written it

  if (backgroundColorSource === "manual") {
    payload.backgroundColor = data.get("backgroundColor");
  }

  // The hidden Custom icon field takes no part in saving (docs/small-defects.md decision 5): without the key an added link has no custom icon address, an edited one keeps its own.
  // The picture likewise, and only a change of it (docs/icon-upload.md decision 4); under a picture the address is neither sent nor checked.
  if (payload.iconMode === "custom") {
    const change = picture.change();
    if (change !== undefined) payload.picture = change;
    if (!picture.covers()) payload.customIconUrl = data.get("customIconUrl");
  }
  // The hidden Emoji field likewise (docs/emoji-icon.md decision 4).
  if (payload.iconMode === "emoji") {
    payload.emoji = data.get("emoji");
  }

  return payload;
}

function loadBrowserImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image failed to load"));
    image.src = src;
  });
}

// The image of a chosen file (docs/icon-upload.md decision 3): a data: address, so no CORS mode; it rejects what Chrome cannot decode.
function decodePicture(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image failed to load"));
    image.src = src;
  });
}

function createBrowserCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// docs/emoji-icon.md decision 7: the emoji drawn on a canvas with its painted box on the centre; its colour is read as the colour of a site icon is.
function drawEmojiCanvas(emoji) {
  const canvas = createBrowserCanvas(32, 32);
  const context = canvas.getContext("2d");
  context.font = "32px sans-serif";
  const box = context.measureText(emoji);
  const x = (32 + box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2;
  const y = (32 + box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  context.fillText(emoji, x, y);
  return canvas;
}

async function resolveAutoBackgroundColor(item, sources = iconSources) {
  const fallback = item.domain ? fallbackColorForDomain(item.domain) : null; // no address yet: only an emoji or a file gives a colour
  const iconModel = getFavoriteIconModel(item, sources);

  if (iconModel.type === "emoji") {
    if (toEmoji(iconModel.emoji) === null) return fallback; // a synced emoji this browser does not know is drawn as an empty box, and its black is no colour
    return (await extractImageBackgroundColor(iconModel.emoji, { loadImage: drawEmojiCanvas, createCanvas: createBrowserCanvas })) ?? fallback;
  }

  if (!iconModel.sampleable) {
    return fallback;
  }

  let image;
  try {
    image = await loadBrowserImage(iconModel.src);
  } catch {
    return iconModel.own ? null : fallback; // null: an own picture Chrome cannot decode, the stored colour stays (docs/icon-upload.md decision 9)
  }

  // The same decision as the tile: Chrome's default globe gives the domain colour, not a colour sampled from it.
  const verdict = iconModel.own ? null : await getDefaultFaviconChecker()?.classifyImage(iconModel.src, image);
  if (verdict === "default") return fallback;

  return (
    (await extractImageBackgroundColor(iconModel.src, {
      loadImage: () => image,
      createCanvas: createBrowserCanvas
    })) ?? fallback
  );
}

// After an add or an edit with the Auto color: samples the favicon (CORS-safe sources only) and stores its color.
async function refreshAutoAccent(id) {
  if (!widgetsService || !id) {
    return;
  }

  // Only a link whose source is Auto reads its icon for colour (docs/visual-language-foundation.md decision 7): a None or Manual link makes no favicon read.
  const item = widgetsState?.items.find((entry) => entry.id === id);
  // Without the picture here the stored colour stays (docs/icon-upload.md decision 9).
  if (!item || item.backgroundColorSource !== "auto" || isPictureMissing(item)) {
    return;
  }

  // What the colour is sampled from, taken now: after the favicon arrives the service compares it with the link as it is stored (docs/small-defects.md decision 4).
  const from = { url: item.url, iconMode: item.iconMode, customIconUrl: item.customIconUrl ?? null, emoji: item.emoji ?? null, iconUpload: item.iconUpload ?? null };

  try {
    const autoColor = await resolveAutoBackgroundColor(item);
    if (autoColor === null) return;

    // The service decides, on the state it reads under the lock: it writes the colour only if the link is still the Auto link it was sampled from. "written": show it.
    // "equal": nothing to do. "changed" (changed or deleted elsewhere, or here while the favicon was awaited): nothing was written; a visible tab re-reads its grid as on
    // a return (waits while a layer is open, heals a cleared storage); a hidden tab does nothing, its own return does it.
    const result = await widgetsService.writeAutoAccent(id, from, autoColor, { columns: currentColumns() });
    if (result.outcome === "written") {
      widgetsState = result.state;
      renderFavorites();
    } else if (result.outcome === "changed" && document.visibilityState === "visible") {
      void refreshDeskOnReturn();
    }
  } catch {
    // Auto-accent is best-effort; a canvas/CORS failure keeps the fallback accent
    // and must never disturb the displayed icon.
  }
}

const METRIC_LABELS = { temperature: "Temperature", precipitation: "Precipitation", airQuality: "Air quality", uv: "UV index" };
// Hide-confirm copy per metric: the lower-case name inside the title (UV stays an acronym) and the polite announcement after the write.
const HIDE_COPY = {
  temperature: { title: "Hide temperature?", done: "Temperature hidden" },
  precipitation: { title: "Hide precipitation?", done: "Precipitation hidden" },
  airQuality: { title: "Hide air quality?", done: "Air quality hidden" },
  uv: { title: "Hide UV index?", done: "UV index hidden" }
};
const METRIC_GLYPHS = { temperature: "thermometer", precipitation: "droplet", airQuality: "wind", uv: "sun" };

const POPOVER_MAX_HEIGHT = 240;
const POPOVER_MIN_FREE = 96;
const POPOVER_GAP = 6;
const VIEWPORT_MARGIN = 16;

// The stored city as the user reads it: `name, country`, or just `name` when the country is empty (admin1 is not stored).
function cityDisplayLabel(location) {
  return [location.name, location.country].filter((part) => part).join(", ");
}

// The two-tone title of the Delete dialog, the only one (docs/visual-style-fill.md decision 8): `heading` keeps its id, classes and tabindex and holds the dark lead,
// one space and the grey tail on its own line, so its textContent is `text`. Strings go through text nodes only.
function createTwoToneTitle(heading, text, leadWords) {
  const { lead, tail } = splitTwoToneTitle(text, leadWords);
  heading.replaceChildren(createNode("span", "two-tone-title__lead", lead), document.createTextNode(" "), createNode("span", "two-tone-title__tail", tail));
  return heading;
}

function createCityLocationDescription(variant) {
  const onboarding = variant === "onboarding";
  const paragraph = createNode(
    "p",
    onboarding ? "onboarding-wizard__step-description" : "city-modal__description",
    ""
  );
  const link = document.createElement("button");
  link.type = "button";
  link.className = "city-location-link";
  link.dataset.weatherAction = "use-location";
  link.textContent = "use your location";
  const status = createNode("span", "sr-only", "");
  status.dataset.cityLocationStatus = "";
  status.setAttribute("role", "status");
  locationStatusNode = status;
  // The words around the link are nodes of their own: while the position is looked up they are hidden (they leave the
  // accessibility tree) and the link alone is the line (syncLocationLink).
  const beforeText = createNode("span", null, onboarding ? "Enter a city, " : "Search for a city or ");
  // The first character after the link (the "." or the ",") shares a no-break group with the link, so a line never starts with it or holds it alone
  // (docs/visual-language-controls.md decision 11); the rest of the sentence is a node of its own.
  const leadText = createNode("span", null, onboarding ? "," : ".");
  const group = createNode("span", "city-location-group", "");
  group.append(link, leadText);
  const afterText = createNode("span", null, onboarding ? " or skip for now." : "");
  beforeText.dataset.cityLocationWords = leadText.dataset.cityLocationWords = afterText.dataset.cityLocationWords = "";
  paragraph.append(beforeText, group, afterText, status);
  return paragraph;
}

// The city field and its error slot (docs/backlog-closeout.md decision 13): while the slot shows a message the field is described by it, and invalid when the
// message is about the typed value. One function writes both attributes; the form build, syncCityModal and clearCityError call it.
const CITY_ERROR_ID = "weather-city-error"; // one city form exists at a time
function applyCityFieldError(input, errorNode) {
  const { describedBy, invalid } = cityFieldErrorAttributes(cityModalError, cityModalErrorInvalid);
  if (describedBy) input.setAttribute("aria-describedby", errorNode.id);
  else input.removeAttribute("aria-describedby");
  if (invalid) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

function createCityForm(mode, location) {
  weatherFormGeneration += 1;
  const formGeneration = weatherFormGeneration;
  weatherUi = hideSuggestions(weatherUi);

  const form = createNode("form", "weather-form");
  form.dataset.weatherForm = "city";
  form.noValidate = true;

  const field = createNode("div", "weather-form__field");

  const input = createNode("input", "favorite-input");
  input.name = "city";
  input.type = "text";
  input.id = "weather-city-input";
  input.placeholder = "Search for a city";
  input.setAttribute("aria-label", "City");
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-haspopup", "listbox");
  input.setAttribute("aria-controls", "weather-city-suggestions");
  input.setAttribute("aria-expanded", "false"); // kept equal to isSuggestionsOpen by renderSuggestionsList
  const storedCity = (mode === "change" || mode === "onboarding") && location ? location : null;
  input.value = storedCity ? cityDisplayLabel(storedCity) : "";
  input.autocomplete = "off";
  input.disabled = weatherBusy;

  const clear = createNode("button", "icon-button weather-form__clear");
  clear.type = "button";
  clear.dataset.cityModalClear = "";
  clear.setAttribute("aria-label", "Clear city");
  clear.appendChild(createIconNode("x"));
  clear.hidden = true;

  const suggestionsList = createNode("div", "weather-form__suggestions");
  suggestionsList.id = "weather-city-suggestions";
  suggestionsList.setAttribute("role", "listbox");
  suggestionsList.setAttribute("aria-label", "City suggestions");
  // tabindex -1 on the listbox itself: a scrollable container whose options are all tabindex -1 is otherwise a Tab stop in Chromium.
  suggestionsList.setAttribute("tabindex", "-1");
  field.append(input, clear, suggestionsList);

  const errorNode = createNode("p", "status status--error status--full", cityModalError);
  errorNode.dataset.cityModalError = "";
  errorNode.id = CITY_ERROR_ID;
  errorNode.setAttribute("role", "alert");
  errorNode.hidden = cityModalError === "";
  applyCityFieldError(input, errorNode);

  const actions = createNode("div", "city-modal__actions");
  let submitButton = null;
  if (mode === "onboarding") {
    const skip = createIconButton("button", "Skip", "x");
    skip.type = "button";
    skip.dataset.onboardingAction = "skip";
    skip.disabled = weatherBusy;
    submitButton = createIconButton("button button--accent", "Continue", "arrowRight");
    submitButton.type = "submit";
    actions.append(skip, submitButton);
  } else {
    const dismiss = createIconButton("button", "Cancel", "x");
    dismiss.type = "button";
    dismiss.dataset.cityModalAction = "cancel";
    dismiss.disabled = weatherBusy;
    submitButton = createIconButton("button button--primary", "Save", "check");
    submitButton.type = "submit";
    actions.append(dismiss, submitButton);
  }

  // No reserved room: the slot is empty (height 0) until an error shows; the dialog may grow then.
  const feedback = createNode("div", "city-modal__feedback");
  feedback.append(errorNode);

  form.append(field, feedback, actions);

  // Save needs text; Clear needs text and no running request.
  function refresh() {
    const empty = input.value.trim() === "";
    if (submitButton) submitButton.disabled = weatherBusy || empty;
    clear.hidden = weatherBusy || input.value === "";
    clear.disabled = weatherBusy;
  }

  // Overlay popover while there is room below the input; otherwise docked in the dialog's flow with a scrolling dialog.
  // The free space is measured as if the popover were an overlay: the docked class and the scroll cap are dropped for the
  // measurement (layout is flushed, nothing is painted in between), so the result depends neither on the current mode nor on the
  // dialog's scroll position and the mode cannot flip back and forth. It is measured from the INPUT's bottom edge, not from
  // the field wrapper, because the wrapper contains the list while it is docked. A dialog that does not fit the viewport on
  // its own (a very low window, large zoom) scrolls in every mode, also before the first suggestion appears.
  function placePopover() {
    const dialog = field.closest(".city-modal__dialog");
    if (!dialog) return;
    const scrollTop = dialog.scrollTop;
    suggestionsList.classList.remove("weather-form__suggestions--docked");
    dialog.classList.remove("city-modal__dialog--scroll");
    const free = window.innerHeight - input.getBoundingClientRect().bottom - POPOVER_GAP - VIEWPORT_MARGIN;
    const tooTall = dialog.getBoundingClientRect().height > window.innerHeight - 2 * VIEWPORT_MARGIN;
    const docked = free < POPOVER_MIN_FREE;
    suggestionsList.classList.toggle("weather-form__suggestions--docked", docked);
    dialog.classList.toggle("city-modal__dialog--scroll", docked || tooTall);
    suggestionsList.style.maxHeight = docked ? "" : `${Math.min(POPOVER_MAX_HEIGHT, free)}px`;
    dialog.scrollTop = scrollTop;
  }

  function renderSuggestionsList() {
    suggestionsList.replaceChildren();

    if (!isSuggestionsOpen(weatherUi)) {
      input.setAttribute("aria-expanded", "false");
      placePopover();
      return;
    }
    input.setAttribute("aria-expanded", "true");

    for (const suggestion of citySuggestions(weatherUi)) {
      const labelParts = [suggestion.name, suggestion.admin1, suggestion.country].filter((part) => part);
      const label = labelParts.join(", ");
      const button = createNode("button", "weather-form__suggestion", label);
      button.type = "button";
      button.setAttribute("role", "option");
      button.setAttribute("tabindex", "-1"); // arrow-only: Tab never walks the options
      button.dataset.weatherAction = "select-city";
      button.dataset.cityName = suggestion.name;
      button.dataset.cityCountry = suggestion.country;
      button.dataset.cityLatitude = String(suggestion.latitude);
      button.dataset.cityLongitude = String(suggestion.longitude);
      suggestionsList.appendChild(button);
    }
    placePopover();
    revealWizardList(input);
  }

  renderSuggestionsList();
  const onResize = placePopover;
  window.addEventListener("resize", onResize);

  suggestionsList.addEventListener("mousedown", (event) => {
    event.preventDefault(); // the field keeps focus, so the item never gets focusin
    // A press on an item cancels the pending request: a late response must never replace the list under the pressed item
    // (the click would be lost or land on another item). The click then chooses the item; later typing gets suggestions again.
    if (event.target instanceof Element && event.target.closest(".weather-form__suggestion")) cancelPendingSuggestionRequest();
  });

  let debounceTimer = null;
  let abortController = null;

  function cancelPendingSuggestionRequest() {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    if (abortController) {
      abortController.abort();
      abortController = null;
    }
  }

  input.addEventListener("input", () => {
    const query = input.value.trim();

    cancelPendingSuggestionRequest();
    refresh();

    if (query.length < 2) {
      weatherUi = hideSuggestions(weatherUi);
      renderSuggestionsList();
      return;
    }

    debounceTimer = setTimeout(() => {
      abortController = new AbortController();
      const { signal } = abortController;

      void (async () => {
        let results = null;

        try {
          results = await searchCities(query, {
            fetchImpl: (url) => globalThis.fetch(url, { signal })
          });
        } catch {
          results = null;
        }

        if (signal.aborted || formGeneration !== weatherFormGeneration || weatherBusy || suggestionsList.contains(document.activeElement)) {
          return;
        }

        weatherUi =
          results && results.length > 0
            ? showSuggestions(weatherUi, results)
            : hideSuggestions(weatherUi);
        renderSuggestionsList();
      })();
    }, 250);
  });

  // The stored city counts as chosen while its label is untouched: Save without editing re-selects it (no geocoding).
  let chosenCity = storedCity
    ? { name: storedCity.name, country: storedCity.country, latitude: storedCity.latitude, longitude: storedCity.longitude, label: input.value }
    : null;
  let chosenAt = -Infinity; // performance.now() of the last choose()
  let pressing = false; // a pointer press that began inside the dialog and has not been released yet

  function closeList() {
    cancelPendingSuggestionRequest();
    weatherUi = hideSuggestions(weatherUi);
    renderSuggestionsList();
  }

  function closeListIfFocusLeft() {
    if (formGeneration !== weatherFormGeneration || !document.hasFocus()) return;
    if (field.contains(document.activeElement)) return;
    closeList();
  }

  // A pointer press inside the dialog (Save, Not now/Cancel, the dialog body) must not close the list before the click is
  // delivered: in docked mode the buttons would move between press and release and the click would be lost. The list closes
  // after the release instead (setTimeout 0 runs after the click event).
  const onPointerDown = (event) => {
    if (event.button !== 0) return; // a right click opens a context menu and may never deliver a pointerup
    pressing = event.target instanceof Element && Boolean(event.target.closest(".city-modal__dialog"));
  };
  const onWindowBlur = () => {
    pressing = false; // a press interrupted by leaving the window never gets its pointerup
  };
  const onPointerUp = () => {
    if (!pressing) return;
    pressing = false;
    setTimeout(closeListIfFocusLeft, 0);
  };
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("pointerup", onPointerUp, true);
  document.addEventListener("pointercancel", onPointerUp, true);
  window.addEventListener("blur", onWindowBlur);

  // Window focus loss does nothing. Moving focus to something outside the field wrapper cancels the debounce and the request
  // in flight at once (list open or not) and closes the list, unless a pointer press inside the dialog is still going on.
  field.addEventListener("focusout", (event) => {
    if (event.relatedTarget instanceof Node && field.contains(event.relatedTarget)) return;
    if (!document.hasFocus()) return;
    cancelPendingSuggestionRequest();
    if (pressing) return;
    setTimeout(closeListIfFocusLeft, 0);
  });

  // Focus entering the list (ArrowDown, Tab, a click on an item) cancels the pending request too: a response must never
  // replace the list under a focused item.
  suggestionsList.addEventListener("focusin", cancelPendingSuggestionRequest);

  // The error describes the last attempt; once the name changes it no longer describes the field. Only the slot is emptied,
  // the same node keeps role="alert", so the next failure is a fresh empty -> text change.
  function clearCityError() {
    cityModalError = "";
    cityModalErrorInvalid = false;
    errorNode.textContent = "";
    errorNode.hidden = true;
    applyCityFieldError(input, errorNode);
    placePopover();
  }

  input.addEventListener("input", () => {
    chosenCity = null; // editing drops the remembered choice
    clearCityError();
    if (locationStatusNode) locationStatusNode.textContent = "";
    revealWizardControl(input); // after the error is cleared (its slot changes the layout), so the two do not fight
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing && !weatherBusy && input.value.trim() === "") {
      event.preventDefault(); // a disabled Save blocks the implicit submit, so the field reports the empty case itself
      cityModalError = "Enter a city name";
      cityModalErrorInvalid = true;
      syncCityModal();
      if (onboardingWizardRoot) showWizardError(); // the field keeps the focus; the change-city window is left alone
      return;
    }
    if (event.key === "ArrowDown" && isSuggestionsOpen(weatherUi) && !weatherBusy) {
      event.preventDefault();
      cancelPendingSuggestionRequest();
      suggestionsList.querySelector("button")?.focus();
    }
  });

  suggestionsList.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = [...suggestionsList.querySelectorAll("button")];
    const at = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") items[at + 1]?.focus();
    else if (at <= 0) input.focus();
    else items[at - 1]?.focus();
  });

  clear.addEventListener("click", () => {
    input.value = "";
    chosenCity = null;
    clearCityError();
    closeList();
    refresh();
    input.focus();
  });

  refresh();
  activeCityForm = {
    cancelPending: cancelPendingSuggestionRequest,
    renderSuggestions: renderSuggestionsList,
    refresh,
    place: placePopover,
    focusField: () => input.focus(),
    caretToEnd: () => input.setSelectionRange(input.value.length, input.value.length),
    dispose: () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("pointercancel", onPointerUp, true);
      window.removeEventListener("blur", onWindowBlur);
    },
    choose(city) {
      closeList(); // cancels the debounce and the in-flight request; late responses are ignored (signal aborted)
      input.value = city.label;
      chosenCity = { name: city.name, country: city.country, latitude: city.latitude, longitude: city.longitude, label: city.label };
      chosenAt = performance.now();
      refresh();
      input.focus();
    },
    chosen: () => (chosenCity && chosenCity.label === input.value ? chosenCity : null),
    recentlyChosen: () => performance.now() - chosenAt < 350
  };
  return form;
}

function buildCityModal(mode, location) {
  const root = createNode("div", "city-modal");
  root.id = "city-modal";
  const backdrop = createNode("div", "city-modal__backdrop");
  backdrop.dataset.cityModalBackdrop = "";
  const dialog = createNode("div", "city-modal__dialog");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "city-modal-title");

  const title = createNode("h2", "city-modal__title", location ? "Change city" : "Set a city");
  title.id = "city-modal-title";
  title.tabIndex = -1; // takes the focus while a request runs (rescueFocusToTitle)
  dialog.appendChild(title);
  dialog.appendChild(createCityLocationDescription(mode));

  dialog.appendChild(createCityForm(mode, location));
  root.append(backdrop, dialog);
  return root;
}

// Disables the controls while a city request runs and mirrors the error slot; never rebuilds the form.
function cityFormHostRoot() {
  return cityModalRoot ?? onboardingWizardRoot;
}

function cancelLocationStatusFrame() {
  if (locationStatusFrame) {
    cancelAnimationFrame(locationStatusFrame);
    locationStatusFrame = 0;
  }
}

function clearLocationStatus() {
  cancelLocationStatusFrame();
  if (locationStatusNode) locationStatusNode.textContent = "";
}

function abortLocationLookup() {
  clearTimeout(locationReverseTimer);
  locationReverseTimer = 0;
  locationAbortController?.abort();
  locationAbortController = null;
}

function teardownLocationLookup() {
  abortLocationLookup();
  if (!locating) return;
  locating = false;
  weatherBusy = false;
  clearLocationStatus();
  releaseDescriptionHeight(); // by the node itself: the form may already be gone, then syncLocationLink below has no host
  const host = cityFormHostRoot();
  if (host) syncLocationLink(host); // brings the words back (its own release is then a no-op)
}

function focusLocationLink() {
  const link = cityFormHostRoot()?.querySelector('[data-weather-action="use-location"]');
  if (link instanceof HTMLElement) link.focus();
}

// A refused or failed `use your location`: the focus returns to the link, then the wizard's card scrolls to the error (the change-city window is left alone).
function focusLocationLinkAfterError() {
  focusLocationLink();
  if (onboardingWizardRoot) showWizardError();
}

// The paragraph whose height is pinned while locating; released through the node itself, wherever the form went.
let pinnedDescription = null;
function releaseDescriptionHeight() {
  if (pinnedDescription) pinnedDescription.style.minHeight = "";
  pinnedDescription = null;
}

function syncLocationLink(host) {
  const link = host.querySelector('[data-weather-action="use-location"]');
  if (!(link instanceof HTMLButtonElement)) return;
  // While locating, the whole description line is the status: only the link (inactive, keeps focus) is shown. The line keeps
  // the height it had just before the switch so the field below does not jump; the height is released on every exit.
  const paragraph = link.closest("p");
  if (locating) {
    if (paragraph && !pinnedDescription && paragraph.offsetHeight > 0) {
      pinnedDescription = paragraph;
      paragraph.style.minHeight = `${paragraph.offsetHeight}px`;
    }
    link.textContent = LOCATION_BUSY_LABEL;
    link.setAttribute("aria-disabled", "true");
  } else {
    link.textContent = LOCATION_LINK_LABEL;
    link.removeAttribute("aria-disabled");
    releaseDescriptionHeight();
  }
  for (const words of paragraph?.querySelectorAll("[data-city-location-words]") ?? []) words.hidden = locating;
}

function syncCityModalUi() {
  if (onboardingWizardRoot) syncOnboardingWizardUi();
  else syncCityModal();
}

async function useMyLocation(variant) {
  if (weatherBusy || locating || !weatherService) return;
  const attemptGeneration = weatherFormGeneration;

  weatherBusy = true;
  locating = true;
  cityModalError = "";
  clearLocationStatus();
  activeCityForm?.cancelPending();
  weatherUi = hideSuggestions(weatherUi);
  activeCityForm?.renderSuggestions();

  syncCityModalUi();

  cancelLocationStatusFrame();
  locationStatusFrame = requestAnimationFrame(() => {
    locationStatusFrame = 0;
    if (!locating || attemptGeneration !== weatherFormGeneration || !locationStatusNode) return;
    locationStatusNode.textContent = LOCATION_BUSY_LABEL;
  });

  const stillValid = () => locating && attemptGeneration === weatherFormGeneration;

  const finishAttempt = () => {
    locating = false;
    weatherBusy = false;
    abortLocationLookup();
    clearLocationStatus();
    syncCityModalUi();
  };

  try {
    let position;
    try {
      position = await getBrowserPosition();
    } catch (error) {
      if (!stillValid()) return;
      const code = error instanceof BrowserLocationError ? error.code : "unavailable";
      cityModalError = locationErrorMessage(variant, { source: "position", code });
      cityModalErrorInvalid = false;
      finishAttempt();
      focusLocationLinkAfterError();
      return;
    }
    if (!stillValid()) return;

    const latitude = roundCoordinate(position.latitude);
    const longitude = roundCoordinate(position.longitude);

    let city;
    try {
      locationAbortController = new AbortController();
      const { signal } = locationAbortController;
      locationReverseTimer = setTimeout(
        () => locationAbortController?.abort(),
        LOCATION_REVERSE_TIMEOUT_MS
      );
      city = await reverseGeocodeCoordinates(latitude, longitude, { signal });
    } catch (error) {
      if (!stillValid()) return;
      const kind = error instanceof WeatherApiError ? error.details?.kind : "unknown";
      cityModalError = locationErrorMessage(variant, { source: "reverse", kind });
      cityModalErrorInvalid = false;
      finishAttempt();
      focusLocationLinkAfterError();
      return;
    }
    if (!stillValid()) return;

    finishAttempt();
    if (attemptGeneration !== weatherFormGeneration) return;

    try {
      const label = cityDisplayLabel({ name: city.name, country: city.country });
      activeCityForm?.choose({
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        label
      });
      activeCityForm?.caretToEnd();
      if (locationStatusNode) locationStatusNode.textContent = `Location found: ${label}`;
    } catch {
      if (attemptGeneration !== weatherFormGeneration) return;
      cityModalError = locationErrorMessage(variant, { source: "position", code: "unavailable" });
      cityModalErrorInvalid = false;
      syncCityModalUi();
      focusLocationLinkAfterError();
    }
  } finally {
    clearTimeout(locationReverseTimer);
    locationReverseTimer = 0;
    if (attemptGeneration === weatherFormGeneration && locating) {
      locating = false;
      weatherBusy = false;
      abortLocationLookup();
      clearLocationStatus();
      syncCityModalUi();
    }
  }
}

// While a city request runs the controls are disabled: when the focus is on body, outside `root` or on a disabled control,
// the (tabindex -1) title takes it, so the focus never drops to body.
function rescueFocusToTitle(root, titleSelector) {
  const title = root.querySelector(titleSelector);
  const active = document.activeElement;
  const focusLost =
    !active ||
    active === document.body ||
    !root.contains(active) ||
    (active instanceof HTMLElement && active.matches("input, button") && active.disabled);
  if (title instanceof HTMLElement && focusLost) title.focus();
}

function syncCityModal() {
  const host = cityFormHostRoot();
  if (!host) return;
  for (const control of host.querySelectorAll("input, button")) {
    if (control.dataset.weatherAction === "select-city") continue;
    const isLocateLink = control.dataset.weatherAction === "use-location";
    control.disabled = weatherBusy && !(locating && isLocateLink);
  }
  syncLocationLink(host);
  activeCityForm?.refresh();
  if (!onboardingWizardRoot) {
    host.querySelector('[role="dialog"]')?.setAttribute("aria-busy", String(weatherBusy && !locating));
  }
  if (weatherBusy && !locating && onboardingWizardRoot && onboardingStep === 1) {
    rescueFocusToTitle(onboardingWizardRoot, "#onboarding-step1-title");
  }
  if (weatherBusy && !locating && cityModalRoot && !onboardingWizardRoot) {
    rescueFocusToTitle(cityModalRoot, "#city-modal-title"); // change mode: the disabled controls must not leave the focus on body
  }
  const errorNode = host.querySelector("[data-city-modal-error]");
  if (errorNode) {
    errorNode.textContent = cityModalError;
    errorNode.hidden = cityModalError === "";
    const cityInput = host.querySelector(CITY_INPUT_SELECTOR);
    if (cityInput) applyCityFieldError(cityInput, errorNode);
  }
  activeCityForm?.place();
}

// While a city request runs a press on the backdrop or on empty dialog space would move the focus to body (the controls are
// disabled): its default is cancelled, so the focus stays where the busy rescue put it (the title).
function keepFocusWhileBusy(event) {
  // A press on the background while the position is looked up is cancelled too: the link (aria-disabled, never `disabled`)
  // keeps the focus and is itself excluded below, so pressing it still works as a plain focus.
  // The same busy states that set aria-busy on the dialog (and so the pointer-events rule in surfaces.css).
  if (!weatherBusy && !(favoritesBusy && onboardingStep === 2 && onboardingWizardRoot)) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input:not(:disabled), button:not(:disabled)")) return;
  event.preventDefault();
}

// One listener per event on the modal root (backdrop, dismiss button, suggestions, submit).
function attachCityModalListeners(root) {
  root.addEventListener("mousedown", keepFocusWhileBusy);
  root.addEventListener("focusin", () => {
    cityModalHadFocus = true;
  });

  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const locateLink = target.closest('[data-weather-action="use-location"]');
    if (locateLink instanceof HTMLElement) {
      if (locateLink.getAttribute("aria-disabled") === "true" || weatherBusy && !locating) return;
      void useMyLocation("change");
      return;
    }
    if (weatherBusy) return;
    // The second click of a double click on an item lands on what was under the popover: the backdrop or a covered button
    // (for Save the submit is cancelled too). A keyboard activation (detail 0) is never such a click: Enter on Save saves.
    if (
      event.detail > 0 &&
      activeCityForm?.recentlyChosen() &&
      (target.matches("[data-city-modal-backdrop]") || target.closest('[data-city-modal-action], button[type="submit"]'))
    ) {
      event.preventDefault();
      return;
    }
    // A drag from the field that ends over the backdrop targets the modal root, not the backdrop: ignored.
    if (target.matches("[data-city-modal-backdrop]")) {
      if (performance.now() - cityModalOpenedAt >= CITY_MODAL_BACKDROP_GUARD_MS) hideCityModal();
      return;
    }
    if (target.closest("[data-city-modal-action]")) {
      hideCityModal();
      return;
    }
    const suggestion = target.closest('[data-weather-action="select-city"]');
    if (suggestion instanceof HTMLElement) {
      activeCityForm?.choose({
        name: suggestion.dataset.cityName,
        country: suggestion.dataset.cityCountry ?? "",
        latitude: Number(suggestion.dataset.cityLatitude),
        longitude: Number(suggestion.dataset.cityLongitude),
        label: suggestion.textContent
      });
      return;
    }
  });

  root.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.dataset.weatherForm !== "city") return;
    event.preventDefault();
    if (weatherBusy || !weatherService) return;
    if (locationStatusNode) locationStatusNode.textContent = "";
    const cityName = String(new FormData(form).get("city") ?? "").trim();
    if (!cityName) {
      cityModalError = "Enter a city name";
      cityModalErrorInvalid = true;
      syncCityModal();
      form.querySelector(CITY_INPUT_SELECTOR)?.focus();
      return;
    }
    if (isUnchangedCitySave(activeCityForm?.chosen() ?? null, cityName)) {
      hideCityModal(); // exactly Cancel: nothing is written or requested
      return;
    }
    const picked = activeCityForm?.chosen();
    if (picked) {
      changeCity((isStale) => weatherService.selectLocation({
        name: picked.name, country: picked.country, latitude: picked.latitude, longitude: picked.longitude
      }, { persist: "after-forecast", isStale }));
      return;
    }
    changeCity((isStale) => weatherService.setCity(cityName, { persist: "after-forecast", isStale }));
  });
}

let cityModalShownThisLoad = false; // the automatic prompt never reopens a modal that was already shown this page load
let onboardingWizardShownThisLoad = false;
let onboardingWizardRoot = null;
let onboardingWizardHadFocus = false;
let onboardingWizardOpenedAt = 0;
let onboardingStep = 1;
let onboardingStep2EnteredAt = 0;
/** @type {boolean[]} */
let onboardingStarterChecks = defaultStarterChecks();
let onboardingFinishError = "";
// True only after a successful addFavorites call with at least one link (a retry after a flag-write failure must not add the links again);
// a zero-link Finish never sets it, its call is an idempotent layout no-op the second time.
let onboardingStartersCommitted = false;
let onboardingFlagWriteFailedOnce = false;

function showCityModal(mode, openerSelector) {
  // One modal at a time; the only stacking is the change-mode city modal over the weather edit dialog (spec § Weather
  // edit modal). The first-run modal never opens over a desktop dialog.
  const overWeatherDialog = mode === "change" && desktopDialogRoot !== null && desktopUi.dialog?.kind === "edit-weather";
  if (
    cityModalRoot ||
    onboardingWizardRoot ||
    (desktopDialogRoot && !overWeatherDialog) ||
    isCityModalOpen(weatherUi) ||
    !weatherService ||
    !document.body
  )
    return false;
  cityModalError = "";
  clearPostCloseClickGuard();
  let root = null;
  try {
    root = buildCityModal(mode, weatherLocationError ? null : currentLocation());
    attachCityModalListeners(root); // before any focus() so the focusin below is seen
    document.body.appendChild(root);
  } catch (error) {
    // Nothing half-open: a failed build must not leave the UI state "open" and block every later open.
    root?.remove();
    activeCityForm?.dispose?.(); // the form's document and window listeners must not outlive it
    activeCityForm = null;
    throw error;
  }
  cityModalRoot = root;
  activeCityForm?.place();
  cityModalShownThisLoad = true;
  weatherUi = openCityModalState(weatherUi, mode);
  cityModalOpener = openerSelector;
  cityModalHintMetricId =
    openerSelector === HINT_TILE_SELECTOR ? (favoritesRoot?.querySelector(HINT_TILE_SELECTOR)?.dataset.metricId ?? null) : null;
  cityModalHadFocus = false;
  cityModalOpenedAt = performance.now();
  hideTooltip();
  closeAddMenu();
  if (favoritesRoot) favoritesRoot.inert = true;
  gridBar.inert = true;
  if (overWeatherDialog) {
    desktopDialogRoot.inert = true; // the dialog under the city modal is not interactive until the city modal closes
    cityModalRoot.classList.add("city-modal--stacked");
  }
  if (mode === "change") cityModalRoot.querySelector(CITY_INPUT_SELECTOR)?.focus(); // first-run never steals focus
  if (mode === "change") activeCityForm?.caretToEnd(); // the prefilled text is not selected
  return true;
}

// A request still running when the code tears its layer down must not persist or leave the busy state behind: its finally block no longer owns it.
function cancelCityAttempt() {
  if (!cityAttempt) return false;
  cityAttempt.stale = true;
  cityAttempt = null;
  weatherBusy = false;
  weatherChanging = false;
  return true;
}

function hideCityModal() {
  if (!cityModalRoot) return;
  const mode = cityModalMode(weatherUi);
  const attemptCancelled = cancelCityAttempt();
  teardownLocationLookup();
  activeCityForm?.cancelPending();
  activeCityForm?.dispose?.();
  activeCityForm = null;
  weatherFormGeneration += 1; // late suggestion responses are ignored
  cityModalRoot.remove();
  cityModalRoot = null;
  armPostCloseClickGuard();
  revealDesk(); // before focus is restored: Edit grid must be visible when applyPendingFocus runs
  weatherUi = closeCityModalState(weatherUi);
  cityModalError = "";
  cityModalHadFocus = false;
  if (desktopDialogRoot) {
    // Stacked over the weather dialog: the grid stays inert under the dialog, the dialog becomes interactive again.
    desktopDialogRoot.inert = false;
    syncWeatherDialogCity();
  } else if (favoritesRoot) favoritesRoot.inert = false;
  gridBar.inert = Boolean(desktopDialogRoot);
  if (attemptCancelled) renderFavorites();
  if (mode === "change") {
    pendingFocus = [cityModalOpener, EDIT_TILE_SELECTOR].filter(Boolean);
    applyPendingFocus();
  }
  cityModalOpener = null;
  cityModalHintMetricId = null;
  scheduleDeferredDeskRefresh();
}

// Success of a change-mode city request: the caller, not hideCityModal, picks the focus target and speaks.
// From the hint tile the hint is gone by now: focus goes to the tile of the hint's metric (Edit grid when it has none).
function finishCityChange() {
  if (!cityModalRoot) return;
  if (cityModalHintMetricId && cityModalOpener === HINT_TILE_SELECTOR) {
    cityModalOpener = `[data-widget-id="${CSS.escape(cityModalHintMetricId)}"]`;
  }
  hideCityModal();
  const location = currentLocation();
  if (location) announce(`City set to ${cityDisplayLabel(location)}`);
}

// Save without a change is Cancel: a chosen city with the stored coordinates, or (no choice) the stored label as text.
// Spec decision 2: this is not a repeat request; Retry on an error tile is the only way to re-request the forecast.
// Coordinates are compared as they are stored (a suggestion is stored unrounded, "use your location" is rounded by
// roundCoordinate before it becomes the choice, so both sides share one rounding).
function isUnchangedCitySave(picked, cityName) {
  const stored = weatherLocationError ? null : currentLocation();
  if (!stored) return false;
  if (picked) return picked.latitude === stored.latitude && picked.longitude === stored.longitude;
  return cityName === cityDisplayLabel(stored);
}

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

// Live-state inputs for onboardingWizardPossible / shouldShowOnboardingWizard (dismissal flag read separately, capped).
function promptLiveState() {
  const items = widgetsState?.items ?? [];
  return {
    locationRead: weatherLocationKnown && !weatherLocationError,
    hasLocation: Boolean(weatherLocation),
    anyMetricEnabled: items.some((item) => item.type === "weather-metric" && item.enabled === true),
    weatherAvailable: Boolean(weatherService && weatherPromptStore && onboardingStore),
    gridLocked: widgetsNewer
  };
}

// The one decision point of the page load, taken before the first grid render (docs/onboarding-wizard.md decision 1).
function maybeShowOnboardingWizard(flags) {
  if (openedAsOptions || onboardingWizardRoot || cityModalRoot || desktopDialogRoot || onboardingWizardShownThisLoad) return;
  const show = shouldShowOnboardingWizard({
    ...promptLiveState(),
    ...flags,
    wizardShownThisLoad: onboardingWizardShownThisLoad
  });
  if (show) showOnboardingWizard();
}

// Locked rows leave the tab order: the list itself becomes the keyboard stop that scrolls them (named, or axe flags it).
function setStartersLocked(list, locked) {
  if (locked) {
    list.dataset.startersLocked = "true";
    list.setAttribute("tabindex", "0");
    list.setAttribute("aria-label", "Starter links");
  } else {
    delete list.dataset.startersLocked;
    list.removeAttribute("tabindex");
    list.removeAttribute("aria-label");
  }
}

function syncOnboardingWizardUi() {
  if (!onboardingWizardRoot) return;
  const dialog = onboardingWizardRoot.querySelector('[role="dialog"]');
  const pills = onboardingWizardRoot.querySelectorAll(".onboarding-wizard__pill");
  const activeCount = progressPillCount(onboardingStep);
  pills.forEach((pill, index) => {
    pill.classList.toggle("onboarding-wizard__pill--active", index < activeCount);
  });
  onboardingWizardRoot.dataset.onboardingStep = String(onboardingStep);
  const step1 = onboardingWizardRoot.querySelector('[data-onboarding-step="1"]');
  const step2 = onboardingWizardRoot.querySelector('[data-onboarding-step="2"]');
  if (step1 && step2) {
    const onStep1 = onboardingStep === 1;
    step1.hidden = !onStep1;
    step2.hidden = onStep1;
    step1.inert = !onStep1;
    step2.inert = onStep1;
    dialog?.setAttribute("aria-labelledby", onStep1 ? "onboarding-step1-title" : "onboarding-step2-title");
  }
  const finishError = onboardingWizardRoot.querySelector("[data-onboarding-finish-error]");
  if (finishError) {
    finishError.textContent = onboardingFinishError;
    finishError.hidden = onboardingFinishError === "";
  }
  syncCityModal();
  const finishBusy = favoritesBusy && onboardingStep === 2;
  const finishBtn = onboardingWizardRoot.querySelector('[data-onboarding-action="finish"]');
  if (finishBtn instanceof HTMLButtonElement) finishBtn.disabled = finishBusy;
  const backBtn = onboardingWizardRoot.querySelector('[data-onboarding-action="back"]');
  if (backBtn instanceof HTMLButtonElement) backBtn.disabled = finishBusy;
  // Once the links are written (a later Finish only writes the flag) the rows are locked: a new check would be lost silently.
  onboardingWizardRoot.querySelectorAll('[data-onboarding-step="2"] input[type="checkbox"]').forEach((box) => {
    if (box instanceof HTMLInputElement) box.disabled = finishBusy || onboardingStartersCommitted;
  });
  const list = onboardingWizardRoot.querySelector(".onboarding-wizard__starters");
  if (list instanceof HTMLElement) {
    // Only a committed write locks the list. While Finish is busy but nothing is committed yet, the rows are merely disabled for
    // the moment and the list keeps no tab stop (decided: a stop that would vanish after the write is worse than none).
    setStartersLocked(list, onboardingStartersCommitted);
  }
  onboardingWizardRoot.querySelector(".onboarding-wizard__progress")?.setAttribute("aria-label", `Step ${progressPillCount(onboardingStep)} of 2`);
  if (dialog) dialog.setAttribute("aria-busy", String((weatherBusy && !locating) || finishBusy));
  syncWizardScrolls(); // after the step swap and the card's scroll class (syncCityModal placed the list): the row is pinned exactly while the card scrolls
}

function onboardingBackdropAllowed() {
  return performance.now() - onboardingWizardOpenedAt >= CITY_MODAL_BACKDROP_GUARD_MS;
}

function onboardingStep2ActionsAllowed() {
  return onboardingStep !== 2 || !step2GuardActive(onboardingStep2EnteredAt);
}

function goToOnboardingStep2() {
  onboardingStep = 2;
  onboardingStep2EnteredAt = performance.now();
  armPostCloseClickGuard(); // the second click of a double click on Skip/Continue lands on the row under the button
  if (!onboardingStartersCommitted) onboardingFinishError = ""; // locked rows keep their explanation
  syncOnboardingWizardUi();
  resetWizardScroll(); // a change of step starts at the top, then the focus goes where it goes
  // a disabled row cannot take focus: with every row locked the focus goes to Finish
  const firstBox = onboardingWizardRoot?.querySelector('[data-onboarding-step="2"] input[type="checkbox"]:not(:disabled)');
  (firstBox ?? onboardingWizardRoot?.querySelector('[data-onboarding-action="finish"]'))?.focus();
  if (onboardingFinishError) showWizardError(); // step 2 opens with the error that locked rows keep: it is the only explanation on the step (Ruling 11)
}

function resetWizardScroll() {
  const card = onboardingWizardRoot?.querySelector(".city-modal__dialog");
  if (card) card.scrollTop = 0;
}

function goToOnboardingStep1({ focusTitle = false } = {}) {
  onboardingStep = 1;
  armPostCloseClickGuard(); // the second click of a double click on Back lands on Skip, which sits at the same place
  if (!onboardingStartersCommitted) onboardingFinishError = "";
  syncOnboardingWizardUi();
  resetWizardScroll();
  if (focusTitle) {
    const title = onboardingWizardRoot?.querySelector("#onboarding-step1-title");
    if (title instanceof HTMLElement) {
      title.tabIndex = -1;
      title.focus();
    }
  }
}

function createOnboardingStarterIcon(row) {
  const letter = getFavoriteLetter({ label: row.label, domain: row.domain });
  const fallback = () => {
    const span = createNode("span", "onboarding-wizard__starter-icon onboarding-wizard__starter-icon--letter", letter);
    span.setAttribute("aria-hidden", "true"); // the row's visible label and the checkbox name carry the link
    return span;
  };
  if (!faviconBaseUrl) return fallback();
  const icon = createNode("img", "onboarding-wizard__starter-icon");
  const url = getFaviconUrl({ baseUrl: faviconBaseUrl, pageUrl: row.url, size: FAVICON_SIZE });
  icon.alt = "";
  icon.addEventListener("error", () => icon.replaceWith(fallback()));
  const known = attachDefaultFaviconCheck(icon, url, fallback);
  if (known) return known;
  icon.src = url;
  return icon;
}

function buildOnboardingStep2() {
  const panel = createNode("div", "onboarding-wizard__step");
  panel.dataset.onboardingStep = "2";
  const title = createNode("h2", "onboarding-wizard__step-title", "Add starter links");
  title.id = "onboarding-step2-title";
  title.dataset.onboardingStepTitle = "";
  const description = createNode("p", "onboarding-wizard__step-description", "Keep the ones you want on your grid.");
  const list = createNode("ul", "onboarding-wizard__starters");
  for (let i = 0; i < ONBOARDING_STARTER_LINKS.length; i += 1) {
    const row = ONBOARDING_STARTER_LINKS[i];
    const item = createNode("li");
    const label = createNode("label", "onboarding-wizard__starter");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = onboardingStarterChecks[i] === true;
    box.dataset.onboardingStarterIndex = String(i);
    box.setAttribute("aria-label", `Add ${row.label} to your grid`);
    const surface = createNode("span", "onboarding-wizard__starter-surface");
    const check = createNode("span", "onboarding-wizard__starter-check");
    check.setAttribute("aria-hidden", "true");
    surface.append(createOnboardingStarterIcon(row), createNode("span", "onboarding-wizard__starter-label", row.label), check);
    label.append(box, surface);
    item.appendChild(label);
    list.appendChild(item);
  }
  const finishError = createNode("p", "status status--error status--full", onboardingFinishError);
  finishError.dataset.onboardingFinishError = "";
  finishError.setAttribute("role", "alert");
  finishError.hidden = onboardingFinishError === "";
  const actions = createNode("div", "city-modal__actions");
  const back = createIconButton("button", "Back", "arrowLeft");
  back.type = "button";
  back.dataset.onboardingAction = "back";
  const finish = createIconButton("button button--accent", "Finish", "check");
  finish.type = "button";
  finish.dataset.onboardingAction = "finish";
  actions.append(back, finish);
  panel.append(title, description, list, finishError, actions);
  return panel;
}

function buildOnboardingWizard() {
  const root = createNode("div", "onboarding-wizard city-modal");
  root.id = "onboarding-wizard";
  const backdrop = createNode("div", "city-modal__backdrop");
  backdrop.dataset.onboardingBackdrop = "";
  const dialog = createNode("div", "city-modal__dialog");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "onboarding-step1-title");
  const progress = createNode("div", "onboarding-wizard__progress");
  progress.setAttribute("role", "img"); // the pills are decoration; the step is named for assistive technology only
  progress.setAttribute("aria-label", "Step 1 of 2");
  progress.append(createNode("span", "onboarding-wizard__pill onboarding-wizard__pill--active"), createNode("span", "onboarding-wizard__pill"));
  const step1 = createNode("div", "onboarding-wizard__step");
  step1.dataset.onboardingStep = "1";
  const title1 = createNode("h2", "onboarding-wizard__step-title", "Where should we show weather?");
  title1.id = "onboarding-step1-title";
  title1.dataset.onboardingStepTitle = "";
  title1.tabIndex = -1;
  const description1 = createCityLocationDescription("onboarding");
  const syncNote = createNode("p", "onboarding-wizard__sync-note", "Already use Quiet Tab? Your grid will appear when Chrome syncs it.");
  step1.append(title1, description1, createCityForm("onboarding", weatherLocationError ? null : currentLocation()));
  step1.lastChild.prepend(syncNote); // in the form: its pinned row rises no higher than its top
  const step2 = buildOnboardingStep2();
  dialog.append(progress, step1, step2);
  root.append(backdrop, dialog);
  return root;
}

function attachOnboardingWizardListeners(root) {
  root.addEventListener("mousedown", keepFocusWhileBusy);
  root.addEventListener("focusin", () => {
    onboardingWizardHadFocus = true;
  });
  root.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.type !== "checkbox") return;
    const index = Number(target.dataset.onboardingStarterIndex);
    if (!Number.isInteger(index)) return;
    onboardingStarterChecks[index] = target.checked;
    if (onboardingFinishError) {
      onboardingFinishError = "";
      syncOnboardingWizardUi();
    }
    revealWizardControl(target); // measured after the Finish error has left the layout; click and Space both end here
  });
  root.addEventListener("click", (event) => {
    const focus = document.activeElement; // a click that leaves the focus on the city field brings it into view (a row does it in its change, Ruling 12)
    if (event.detail > 0 && focus instanceof HTMLInputElement && focus.matches(CITY_INPUT_SELECTOR)) revealWizardControl(focus);
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (
      event.detail > 0 &&
      activeCityForm?.recentlyChosen() &&
      (target.matches("[data-onboarding-backdrop]") || target.closest('[data-onboarding-action], button[type="submit"]'))
    ) {
      event.preventDefault();
      return;
    }
    if (target.closest('[data-onboarding-action="finish"]')) {
      if (!onboardingStep2ActionsAllowed() || favoritesBusy) return;
      void finishOnboardingWizard();
      return;
    }
    if (target.closest('[data-onboarding-action="back"]')) {
      if (!onboardingStep2ActionsAllowed() || favoritesBusy) return;
      goToOnboardingStep1({ focusTitle: true });
      return;
    }
    if (target.closest('[data-onboarding-action="skip"]')) {
      if (onboardingStep !== 1 || weatherBusy) return;
      goToOnboardingStep2();
      return;
    }
    if (target.matches("[data-onboarding-backdrop]")) {
      if (!onboardingBackdropAllowed() || weatherBusy || favoritesBusy) return;
      if (!onboardingStep2ActionsAllowed()) return;
      if (onboardingStep === 1) goToOnboardingStep2();
      else void finishOnboardingWizard();
      return;
    }
    const locateLink = target.closest('[data-weather-action="use-location"]');
    if (locateLink instanceof HTMLElement) {
      if (locateLink.getAttribute("aria-disabled") === "true" || weatherBusy && !locating) return;
      void useMyLocation("onboarding");
      return;
    }
    if (weatherBusy) return;
    const suggestion = target.closest('[data-weather-action="select-city"]');
    if (suggestion instanceof HTMLElement) {
      activeCityForm?.choose({
        name: suggestion.dataset.cityName,
        country: suggestion.dataset.cityCountry ?? "",
        latitude: Number(suggestion.dataset.cityLatitude),
        longitude: Number(suggestion.dataset.cityLongitude),
        label: suggestion.textContent
      });
    }
  });
  root.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.dataset.weatherForm !== "city" || onboardingStep !== 1) return;
    event.preventDefault();
    if (weatherBusy || !weatherService) return;
    if (locationStatusNode) locationStatusNode.textContent = "";
    const cityName = String(new FormData(form).get("city") ?? "").trim();
    if (!cityName) {
      cityModalError = "Enter a city name";
      cityModalErrorInvalid = true;
      syncCityModal();
      form.querySelector(CITY_INPUT_SELECTOR)?.focus();
      showWizardError();
      return;
    }
    const picked = activeCityForm?.chosen();
    if (picked) {
      changeCity(
        (isStale) =>
          weatherService.selectLocation(
            { name: picked.name, country: picked.country, latitude: picked.latitude, longitude: picked.longitude },
            { isStale, beforeSave: checkArrival }
          ),
        { onSuccess: goToOnboardingStep2 }
      );
      return;
    }
    // checkArrival: not over the city of a grid that is arriving (docs/new-device-onboarding.md decision 6)
    changeCity((isStale) => weatherService.setCity(cityName, { isStale, beforeSave: checkArrival }), { onSuccess: goToOnboardingStep2 });
  });
}

// `arrived`: the shown grid is another device's, and the next key of a person who was typing must not press a tile.
function hideOnboardingWizard({ completed = false, arrived = false } = {}) {
  if (!onboardingWizardRoot) return;
  const focusWasInside = onboardingWizardHadFocus || onboardingWizardRoot.contains(document.activeElement);
  syncStorageArea.onChanged?.removeListener(onSyncChanged);
  teardownLocationLookup();
  activeCityForm?.cancelPending();
  activeCityForm?.dispose?.();
  activeCityForm = null;
  weatherFormGeneration += 1;
  wizardScrollObserver?.disconnect();
  wizardScrollObserver = null;
  onboardingWizardRoot.remove();
  onboardingWizardRoot = null;
  arrivalWake?.();
  armPostCloseClickGuard();
  onboardingStep = 1;
  onboardingStep2EnteredAt = 0;
  onboardingStarterChecks = defaultStarterChecks();
  onboardingFinishError = "";
  onboardingWizardHadFocus = false;
  revealDesk();
  weatherUi = closeCityModalState(weatherUi);
  cityModalError = "";
  if (favoritesRoot) favoritesRoot.inert = false;
  if (arrived) {
    if (focusWasInside) focusGridContainer({ ring: false });
  } else if (focusWasInside || completed) {
    pendingFocus = [EDIT_TILE_SELECTOR];
    // Finish closes the wizard while favoritesBusy, so this call returns at once and renderFavorites() applies the focus later: the
    // flag rides on the pending value, a later assignment of pendingFocus drops it (docs/onboarding-wizard-polish.md decision 2).
    pendingFocus.preventScroll = true;
    applyPendingFocus();
  }
  scheduleDeferredDeskRefresh();
}

// The heal of a cleared storage that Finish performed (kept until the wizard closes: the first Finish may stop on the completion flag).
let onboardingHealOutcome = null;
function showWizardHealOutcome() {
  const outcome = onboardingHealOutcome;
  onboardingHealOutcome = null;
  if (!outcome) return;
  if (outcome.failed) {
    leaveEditModeAfterFailedHeal();
    showLayoutRestoreFailure();
  } else {
    showDesktopStatus(LAYOUT_RESET_MESSAGE, { tone: "info" });
  }
}

// After a failed Finish the buttons come back enabled: put the focus back on Finish (it was lost when the pressed button was disabled for
// the request; the alert text announces the failure) unless the person already moved it inside the wizard (backlog 77).
function restoreWizardFocusAfterFinishError() {
  const finish = onboardingWizardRoot?.querySelector('[data-onboarding-action="finish"]');
  if (!(finish instanceof HTMLButtonElement) || finish.disabled) return;
  const active = document.activeElement;
  if (active && active !== document.body && onboardingWizardRoot.contains(active)) return;
  finish.focus();
}

// The one Finish widgets call, also for zero links: on a fresh desk that fits it lays the system tiles and the new links out as the
// island (docs/post-onboarding-grid.md). columns, rows and freshness are read now, not at load. False: refused, the storage has another device's links.
async function layOutFinishIsland(inputs) {
  let addedIds;
  try {
    addedIds = await widgetsService.addFavorites(inputs, {
      columns: currentColumns(),
      island: { rows: viewportRows(document.documentElement.clientHeight, viewportWidth()) },
      ownIds: onboardingOwnIds
    });
  } catch (error) {
    // k = 0: the layout is cosmetic and nothing was selected, so Finish goes on (decision 9); k >= 1 keeps the inline error
    if (inputs.length >= 1) throw error;
    return true;
  }
  if (addedIds === null) return false;
  // k = 0: no heal (a wiped storage must stay unwritten, dg-71 AS-STC-03)
  if (inputs.length === 0) return true;
  // the links are written: a failing re-read or heal must not make a retry add them again (decision 9)
  onboardingStartersCommitted = true;
  onboardingOwnIds.push(...addedIds);
  let outcome;
  try {
    widgetsState = await widgetsService.getState();
    // the storage may have been cleared in another tab while the wizard was open: heal it like Add link does (the starters stay)
    outcome = await healClearedDesk(widgetsState);
    widgetsState = outcome.state;
  } catch {
    // the links are saved but this tab cannot read them back: Finish goes on and the persistent "Reload this tab" message says so,
    // instead of the add error (a retry would not add anything: committed) and a stale desk without it (backlog 76)
    outcome = { state: widgetsState, healed: false, failed: true };
  }
  if (outcome.healed) arrivalCreatedAt = widgetsState.createdAt;
  if (outcome.healed || outcome.failed) onboardingHealOutcome = outcome;
  for (const id of addedIds) {
    const item = widgetsState.items.find((row) => row.id === id);
    if (item?.backgroundColorSource === "auto") void refreshAutoAccent(id);
  }
  return true;
}

// The wizard stays with the error; no check ran while Finish was writing, so one runs now.
function showFinishError(text) {
  onboardingFinishError = text;
  setFavoritesBusy(false);
  syncOnboardingWizardUi();
  renderFavorites();
  restoreWizardFocusAfterFinishError();
  showWizardError();
  arrivalHeld = false;
  void checkArrival();
}

// The end of Finish shows the grid and the city that are stored now.
async function closeFinishedWizard() {
  const desk = onboardingHealOutcome?.failed ? null : await readStoredDesk();
  if (desk?.metaKind === "newer" || desk?.metaKind === "invalid") {
    location.reload();
    return;
  }
  const arrived = desk !== null && takeStoredDesk(desk) && hasLinks(desk.order, onboardingOwnIds);
  void markOnboardingSynced(syncStorageArea);
  closeOnboardingWizard({ completed: true, arrived });
  showWizardHealOutcome();
  if (arrived) showArrivalMessage();
}

function closeOnboardingWizard(options) {
  hideOnboardingWizard(options);
  setFavoritesBusy(false); // after the hide: Finish closes the wizard while busy
  renderFavorites();
  if (options.arrived) void theme.refresh(); // the theme comes with the grid
}

// Finish on step 2: the check for an arrived grid, the one widgets call, the completion flag, the close.
async function finishOnboardingWizard() {
  if (!onboardingWizardRoot || onboardingStep !== 2 || favoritesBusy) return;
  onboardingFinishError = "";
  const checks = onboardingWizardRoot.querySelectorAll('[data-onboarding-step="2"] input[type="checkbox"]');
  for (let i = 0; i < checks.length; i += 1) {
    const box = checks[i];
    if (box instanceof HTMLInputElement) onboardingStarterChecks[i] = box.checked;
  }
  const inputs = checkedStarterInputs(onboardingStarterChecks);
  startFavoritesAction({ render: false });
  syncOnboardingWizardUi();
  try {
    if ((await checkArrival()) === "gone") return;
    arrivalHeld = true;
    if (!onboardingStartersCommitted && widgetsService) {
      let written = await layOutFinishIsland(inputs);
      if (!written) {
        // refused under the lock: the check again, and one more try if the links have gone
        arrivalHeld = false;
        const outcome = await checkArrival();
        if (outcome === "gone") return;
        arrivalHeld = true;
        if (outcome === "stay") written = await layOutFinishIsland(inputs);
        if (!written && inputs.length >= 1) throw new Error("refused");
      }
      rowOffsetStale = true;
    }
    try {
      await onboardingStore.markComplete();
    } catch {
      if (!onboardingFlagWriteFailedOnce) {
        onboardingFlagWriteFailedOnce = true;
        showFinishError(ONBOARDING_FINISH_ERRORS.flag);
        return;
      }
    }
    await closeFinishedWizard();
  } catch (error) {
    showFinishError(onboardingFinishErrorForAddFailure(error));
  }
}

// The grid that Chrome Sync brings while the wizard is open (docs/new-device-onboarding.md decisions 4 to 10).
let arrivalCreatedAt = null; // of the grid the wizard was opened over
let onboardingOwnIds = []; // the links this wizard has written
let arrivalHeld = false; // Finish is writing: no check runs
let arrivalAgain = false; // the storage changed while a check ran
let arrivalWake = null; // ends the pause of a check that waits
let arrivalRun = null;
let arrivalMessageWaits = false; // for the tab to be shown

// The whole area in one read is one moment of it; then the local mark: a tab that finishes writes the grid first.
async function readStoredDesk() {
  try {
    const values = await syncStorageArea.get(null);
    const area = snapshotArea(values);
    const metaKind = inspectWidgetsMeta(values);
    const state = await createWidgetsStore(area).getState();
    await iconPictures?.load(state.items); // before anything is decided about these links (docs/icon-upload.md decision 8)
    return {
      metaKind,
      state,
      order: metaKind === "valid" ? values[WIDGETS_META_KEY].order : [],
      itemIds: state.items.map((item) => item.id),
      city: await createWeatherLocationStore(area).getLocation(),
      syncedMark: values[ONBOARDING_SYNCED_KEY] === true,
      localMark: await onboardingStore.isComplete()
    };
  } catch {
    return { metaKind: "failed" };
  }
}

// The page takes the grid and the city of one read; the caller renders. False: no grid to show, nothing is touched.
function takeStoredDesk({ metaKind, itemIds, state, city }) {
  if (metaKind !== "valid" || !itemIds.includes(EDIT_TILE_ID)) return false;
  clearEnsureChipOnHealthyRead(state);
  widgetsState = state;
  rowOffsetStale = true;
  if (!isSameValue(city, weatherLocation)) {
    forgetWeather();
    weatherLocation = city;
    weatherTileShown = false;
    weatherOpenLoadStarted = false;
  }
  return true;
}

const onSyncChanged = () => {
  if (!arrivalHeld) void checkArrival();
};

// "stay", "failed" (no read, the wizard stays) or "gone" (closed or reloading). One runs at a time; calls meanwhile make one more and get its answer.
function checkArrival() {
  arrivalAgain = true;
  arrivalWake?.();
  arrivalRun ??= runArrivalChecks().finally(() => {
    arrivalRun = null;
  });
  return arrivalRun;
}

async function runArrivalChecks() {
  let waitFrom = 0;
  let recheckFrom = 0;
  while (onboardingWizardRoot) {
    arrivalAgain = false;
    const desk = await readStoredDesk();
    if (!onboardingWizardRoot) break;
    const now = performance.now();
    const decision = arrivalDecision({
      ...desk,
      keyTileId: EDIT_TILE_ID,
      ownIds: onboardingOwnIds,
      sameGrid: desk.state?.createdAt === arrivalCreatedAt,
      waited: waitFrom > 0 && now - waitFrom >= ARRIVAL_WAIT_MS,
      rechecked: recheckFrom > 0 && now - recheckFrom >= ARRIVAL_RECHECK_MS
    });
    if (decision === "reload") {
      cancelCityAttempt();
      arrivalHeld = true;
      location.reload();
      break;
    }
    if (decision === "adopt" || decision === "close-quietly") {
      showArrivedDesk(desk, { quiet: decision === "close-quietly" });
      break;
    }
    waitFrom = decision === "wait" ? waitFrom || now : 0;
    recheckFrom = decision === "recheck" ? recheckFrom || now : 0;
    if (arrivalAgain) continue;
    if (decision === "stay") return desk.metaKind === "failed" ? "failed" : "stay";
    await arrivalPause(waitFrom ? waitFrom + ARRIVAL_WAIT_MS - now : recheckFrom + ARRIVAL_RECHECK_MS - now);
  }
  return "gone";
}

function arrivalPause(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => arrivalWake?.(), ms);
    arrivalWake = () => {
      clearTimeout(timer);
      arrivalWake = null;
      resolve();
    };
  });
}

// Decision 7. `quiet`: another tab of this browser has finished.
function showArrivedDesk(desk, { quiet }) {
  cancelCityAttempt();
  takeStoredDesk(desk);
  closeOnboardingWizard({ arrived: true });
  if (quiet) return;
  showArrivalMessage();
  onboardingStore.markComplete().catch(() => {}); // the synced mark is not ours to write
}

function showArrivalMessage() {
  arrivalMessageWaits = document.visibilityState !== "visible";
  if (!arrivalMessageWaits) showDesktopStatus("Your grid is here, synced by Chrome.", { tone: "info" });
}

function showOnboardingWizard() {
  if (onboardingWizardRoot || cityModalRoot || desktopDialogRoot || !document.body) return false;
  onboardingWizardShownThisLoad = true;
  onboardingStep = 1;
  onboardingStep2EnteredAt = 0;
  onboardingStarterChecks = defaultStarterChecks();
  onboardingFinishError = "";
  onboardingStartersCommitted = false;
  onboardingFlagWriteFailedOnce = false;
  onboardingOwnIds = [];
  arrivalHeld = false;
  arrivalCreatedAt = widgetsState?.createdAt ?? null;
  cityModalError = "";
  clearPostCloseClickGuard();
  let root = null;
  try {
    root = buildOnboardingWizard();
    attachOnboardingWizardListeners(root);
    document.body.appendChild(root);
  } catch (error) {
    root?.remove();
    activeCityForm?.dispose?.();
    activeCityForm = null;
    throw error;
  }
  onboardingWizardRoot = root;
  syncPageMoment();
  if (favoritesRoot) favoritesRoot.dataset.veiled = "true";
  activeCityForm?.place();
  weatherUi = openCityModalState(weatherUi, "onboarding");
  onboardingWizardHadFocus = false;
  onboardingWizardOpenedAt = performance.now();
  hideTooltip();
  closeAddMenu();
  if (favoritesRoot) favoritesRoot.inert = true;
  syncOnboardingWizardUi();
  watchWizardScrolls(root);
  syncStorageArea.onChanged?.addListener(onSyncChanged);
  void checkArrival();
  return true;
}

// R6: a 2-wide tile uses the `wide` model, a 1×2 tile the `tall` model (docs/tile-size-1x2.md decision 6); a 2-high
// tile gets the city name unless its showCity is false (decision 5 of docs/tile-text-options.md). Type sizes come from CSS keyed on data-w/data-h.
function createWeatherMetricTile(item, cell, view) {
  const size = cell.w === 2 ? "wide" : cell.h === 2 ? "tall" : "square";
  const editing = desktopUi.editMode;
  // The age sentence of a stale description is for normal mode (tooltip and description); edit mode stays as it was, so no `now` there
  // (docs/weather-reliability.md AS-WRL-04).
  const model = describeWeatherMetric({ metricKey: weatherMetricKey(item.id), result: view, size, retry: weatherRetryPhase(weatherUi, Date.now()), now: editing ? undefined : Date.now() });
  if (!model) return null;

  // Edit mode: the tile becomes a button named "Edit <metric name>"; a tap opens the weather edit dialog.
  // An error or stale tile in normal mode is one native button "Retry <metric name>" (one shared attempt, see retryWeather).
  const retryable = !editing && model.retry !== null;
  const tile = createNode(editing || retryable ? "button" : "div", "weather-tile");
  tile.dataset.widgetId = item.id;
  if (editing) {
    tile.type = "button";
    tile.setAttribute("aria-label", `Edit ${METRIC_LABELS[weatherMetricKey(item.id)]}`);
  } else if (retryable) {
    tile.type = "button";
    tile.classList.add("weather-tile--retry");
    tile.dataset.favoriteAction = "retry-weather";
    tile.dataset.retry = model.retry;
    tile.setAttribute("aria-label", `Retry ${model.label}`);
    if (model.retry !== "ready") tile.setAttribute("aria-disabled", "true"); // not `disabled`: focus must stay on the tile
  } else {
    tile.tabIndex = 0;
    tile.setAttribute("role", "group");
    tile.setAttribute("aria-label", model.label);
  }
  if (model.tone) tile.dataset.weatherTone = model.tone;
  markTextAlign(tile, item, cell);
  if (model.stale) tile.dataset.stale = "true";
  if (model.busy) tile.setAttribute("aria-busy", "true");

  // Spec § Tile content by size: every size leads with the metric glyph (decorative; the name is the aria-label).
  const glyph = createNode("span", "weather-tile__glyph");
  glyph.setAttribute("aria-hidden", "true");
  glyph.dataset.metric = weatherMetricKey(item.id); // the inner space of the drawing differs by metric (docs/tile-text-align.md)
  glyph.appendChild(createIconNode(METRIC_GLYPHS[weatherMetricKey(item.id)], { size: 16 }));
  tile.appendChild(glyph);

  const values = createNode("div", "weather-tile__values");
  // No value (the first load, an error tile that retries): the waiting ring stands in its place, in a box of one line of the value (docs/visual-language-moments.md decision 3).
  const primary = createNode("span", model.primary === null ? "weather-tile__primary weather-tile__primary--wait" : "weather-tile__primary");
  if (model.primary === null) primary.appendChild(createWaitRing());
  else primary.textContent = model.primary;
  values.appendChild(primary);
  if (model.secondary) values.appendChild(createNode("span", "weather-tile__secondary", model.secondary));
  tile.appendChild(values);
  const cityName = view?.location?.name;
  // The city line stands on a tall tile only while the tile's city label is not Hidden (docs/tile-text-options.md decision 5): a missing showCity means shown.
  if (item.showCity !== false && cell.h === 2 && cityName) tile.appendChild(createNode("span", "weather-tile__city", cityName)).dataset.text = cityName;
  const description = createNode("span", "sr-only", model.description);
  description.id = `weather-desc-${weatherMetricKey(item.id)}`;
  description.dataset.tooltipText = "";
  tile.setAttribute("aria-describedby", description.id);
  tile.dataset.tooltipTrigger = "";
  tile.appendChild(description);
  if (retryable) {
    if (model.busy) {
      // An attempt is running. A tile with values shows the ring in the corner, in the box of the glyph it replaces; an error tile has its ring in the place of the value and
      // nothing in the corner (docs/visual-language-moments.md decision 3). Edit mode is not retryable: its corner stays empty.
      if (model.primary !== null) tile.appendChild(createWaitRing("corner"));
    } else {
      // A direct child of the tile (never of .weather-tile__values, which clips): the corner glyph that says "press to try again".
      const retryGlyph = createNode("span", "weather-tile__retry");
      retryGlyph.setAttribute("aria-hidden", "true");
      retryGlyph.appendChild(createIconNode("refresh", { size: cell.w === 2 && cell.h === 2 ? 14 : 12 }));
      tile.appendChild(retryGlyph);
    }
  }
  return tile;
}

const WAIT_RING_TURN_MS = 1600; // the same as `wait-ring-turn` in newtab.css

// The waiting ring of the weather tiles (docs/visual-language-moments.md decision 3): decorative, the name and the description of the tile say what it says.
function createWaitRing(place = "") {
  const ring = createNode("span", place === "corner" ? "wait-ring wait-ring--corner" : "wait-ring");
  ring.setAttribute("aria-hidden", "true");
  // Every ring turns in the phase of the document clock, in and out of edit mode, so a render in the middle of a wait does not set it back: a negative delay of the
  // clock's remainder of one turn. Reading the clock does not flush style (getAnimations() does, and a flush in the first render lays the names out before the Cyrillic file is requested).
  ring.style.animationDelay = `${-((document.timeline.currentTime ?? 0) % WAIT_RING_TURN_MS)}ms`;
  return ring;
}

// Spec § Weather / city: the hint takes the first enabled metric's cell and size; the map-pin glyph at 1×1 (the plus
// belongs to Add), text when 2-wide, pin above text at 1×2 (docs/tile-size-1x2.md decision 4).
function createCityHintTile(cell, item) {
  const button = createNode("button", "city-hint-tile");
  button.type = "button";
  if (!desktopUi.editMode) button.dataset.favoriteAction = "set-city"; // edit mode: it behaves as its metric (weather dialog)
  button.dataset.widgetId = "weather:hint";
  button.dataset.metricId = item.id;
  button.setAttribute("aria-label", "Set a city");
  if (cell.w === 2) button.textContent = "Set a city";
  else if (cell.h === 2) button.append(createIconNode("mapPin", { size: 18 }), createNode("span", "city-hint-tile__text", "Set a city"));
  else button.appendChild(createIconNode("mapPin"));
  // The 1×1 tile shows only the pin, so the shared tooltip says what it is (docs/typography-copy.md decision 6). The label is a data attribute, not a
  // child node: the tile has no text. Kept after the chain above, which stays one statement; the 2×1, 2×2 and 1×2 hints show their words and get no trigger.
  if (cell.w === 1 && cell.h === 1) {
    button.dataset.tooltipTrigger = "";
    button.dataset.tooltipLabel = "Set a city";
  }
  return button;
}

// The three system tiles (docs/app-settings.md decisions 1 and 5): role -> the name, which is the tooltip too, and the icon.
const CHROME_TILES = { edit: ["Edit grid", "grid3x3"], add: ["Add", "plus"], settings: ["Settings", "settings"] };

function createChromeTile(item) {
  const [label, icon] = CHROME_TILES[item.role];
  const button = createNode("button", "chrome-tile");
  button.type = "button";
  button.dataset.widgetId = item.id;
  button.dataset.chromeRole = item.role;
  button.dataset.tooltipTrigger = "";
  button.dataset.tooltipLabel = label;
  button.setAttribute("aria-label", label);
  if (item.role === "edit") button.setAttribute("aria-pressed", String(desktopUi.editMode));
  else if (item.role === "add" && desktopUi.editMode && hiddenMetrics().length > 0) {
    button.setAttribute("aria-haspopup", "menu"); // spec § Add menu: it opens the Add menu instead of the dialog
    button.setAttribute("aria-expanded", String(addMenuRoot !== null));
    if (addMenuRoot !== null) button.setAttribute("aria-controls", "add-menu");
  }
  // The Enter that pressed a button of the closing window, still held, does not open the settings.
  if (item.role === "settings") button.addEventListener("keydown", ignoreHeldEnter);
  button.appendChild(createIconNode(icon, { size: 20 }));
  return button;
}

function createRemoveBadge(item) {
  const hidden = item.type === "weather-metric";
  const label = hidden ? METRIC_LABELS[weatherMetricKey(item.id)] : item.label;
  const badge = createNode("button", "tile-remove");
  badge.type = "button";
  badge.dataset.removeFor = item.id;
  badge.setAttribute("aria-label", hidden ? `Hide ${label}` : `Delete ${label}`);
  badge.appendChild(createIconNode("minus", { size: 12 }));
  return badge;
}

// ---- A new link's tile that is off screen is scrolled to and ringed for 2 s (docs/link-dialog-validation.md decision 4) ----
const ADDED_HIGHLIGHT_MS = 2000;
const ADDED_EDGE_MARGIN_PX = 6; // the tiles' scroll-margin: a tile closer to an edge than this has its ring cut
let justAdded = null; // { id, startedAt }: lives across re-renders so the fade continues instead of restarting
let justAddedTimer = 0;

function clearJustAdded() {
  clearTimeout(justAddedTimer);
  justAddedTimer = 0;
  justAdded = null;
  for (const tile of favoritesRoot?.querySelectorAll("[data-just-added]") ?? []) {
    tile.removeAttribute("data-just-added");
    tile.style.removeProperty("--added-delay");
  }
}

// Called by every render for each favorite tile: only the highlighted id, and only while its 2 s have not passed.
function applyJustAdded(tile, id) {
  if (!justAdded || justAdded.id !== id) return;
  const elapsed = performance.now() - justAdded.startedAt;
  if (elapsed >= ADDED_HIGHLIGHT_MS) {
    clearJustAdded();
    return;
  }
  tile.dataset.justAdded = "true";
  tile.style.setProperty("--added-delay", `${-Math.round(elapsed)}ms`);
  tile.addEventListener("animationend", (event) => {
    if (event.target === tile && event.animationName.startsWith("tile-added")) clearJustAdded(); // tile-added or tile-added-lifted (two sets of keyframes, decision 13)
  });
}

// Safely inside: ADDED_EDGE_MARGIN_PX from the top and from the bottom edge, which is the window height minus the chip reserve while a
// chip is shown (docs/layers-low-window.md decision 7) and the room of the action panel and the strip (docs/tidy-up.md decision 3).
function isSafelyInsideWindow(node) {
  const rect = node.getBoundingClientRect();
  const reserve = rootPx("--status-reserve") + rootPx("--action-room");
  return rect.top >= ADDED_EDGE_MARGIN_PX && rect.bottom <= document.documentElement.clientHeight - reserve - ADDED_EDGE_MARGIN_PX;
}

// After the dialog is closed and the desk rendered: nothing when the tile is safely inside the window.
function revealAddedTile(id) {
  const tile = favoritesRoot?.querySelector(`.desktop-grid > [data-widget-id="${CSS.escape(id)}"]`);
  if (!(tile instanceof HTMLElement)) return;
  if (isSafelyInsideWindow(tile)) return;
  clearJustAdded();
  justAdded = { id, startedAt: performance.now() };
  justAddedTimer = setTimeout(clearJustAdded, ADDED_HIGHLIGHT_MS);
  applyJustAdded(tile, id);
  tile.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

const DIALOG_SCROLL_MARGIN_PX = 5; // the scroll-margin of a dialog control (surfaces.css); the wizard's layout keeps 6px of room above its row so that the whole-pixel rounding of scrollTop never leaves less than these 5
const ADD_TILE_SELECTOR = '[data-widget-id="chrome:add"]';
const DIALOG_BACKDROP_GUARD_MS = 300; // the backdrop ignores clicks this long after a dialog opens, and so do the two buttons of the Reset grid and Tidy up dialogs (guardDialogPresses)
let desktopDialogRoot = null;
let desktopShell = null; // of the open window, if its kind has one
let linkWindow = null; // the open Add link or Edit link window (docs/link-window.md)
let desktopDialogOpener = null; // { id, badge } of the tile or − badge that opened the dialog, looked up again at close
let desktopDialogOpenedAt = 0;
let desktopDialogScrollObserver = null; // keeps data-scrolls on the open dialog equal to "it scrolls" (docs/layers-low-window.md decision 13)

const itemById = (id) => widgetsState?.items.find((item) => item.id === id) ?? null;
const metricName = (id) => METRIC_LABELS[weatherMetricKey(id)];
const WEATHER_DIALOG_CITY_SELECTOR = '[data-dialog="edit-weather"] [data-weather-action="open-city-modal"]';

function createDialogFooter(...buttons) {
  const footer = createNode("div", "favorite-form__footer");
  footer.append(...buttons);
  return footer;
}

function createDialogCancel() {
  const cancel = createIconButton("button", "Cancel", "x");
  cancel.type = "button";
  cancel.dataset.favoriteAction = "cancel"; // openDesktopDialog wires every Cancel the same way
  return cancel;
}

// The window of the Settings tile (docs/app-settings.md decisions 7 to 9).
const ABOUT_LINKS = [
  ["Privacy policy", "https://github.com/undevy-org/quiet-tab/blob/main/docs/privacy.md"],
  ["Source code", "https://github.com/undevy-org/quiet-tab"],
  ["Weather data by Open-Meteo", "https://open-meteo.com/"]
];
// This load came through "Options" (options_ui in the manifest): it opens the window and never the first-run wizard, also after the window is closed.
const openedAsOptions = location.search === "?settings";
// The new link window (docs/link-window.md) is opened only under this key while it is being built.
const newLinkWindow = new URLSearchParams(location.search).get("link-window") === "new";

function openSettings() {
  openDesktopDialog({ kind: "settings" }, { opener: { id: GEAR_TILE_ID, badge: false } });
}

const THEMES = [["system", "System"], ["light", "Light"], ["dark", "Dark"]];

// docs/app-theme.md. `async`: without Chrome storage a call is a failed one and never throws here.
const theme = createTheme({
  root: document.documentElement,
  copy: () => localStorage,
  sync: { get: async (key) => syncStorageArea.get(key), set: async (items) => syncStorageArea.set(items) },
  onChange: () => desktopShell?.update()
});

const appVersion = () => chromeApi?.runtime?.getManifest?.().version;
const themeName = () => THEMES.find(([value]) => value === theme.state.theme)[1];

// The steps of the settings window (docs/window-shell.md).
const settingsStep = {
  name: "settings",
  title: "Settings",
  build({ body }) {
    const version = appVersion();
    const tiles = createSectionTiles([
      { name: "Appearance", value: themeName(), icon: "contrast", open: () => desktopShell.open(appearanceStep) },
      { name: "Backup and import", value: "Export, import", icon: "download", open: () => desktopShell.open(backupStep) },
      { name: "About", value: version ? `Version ${version}` : "", icon: "info", wide: true, open: () => desktopShell.open(aboutStep) }
    ]);
    body.append(tiles);
    return { update: () => tiles.setValue("Appearance", themeName()) };
  }
};

function createThemePicture(value) {
  const picture = createNode("span", "theme-picture");
  picture.dataset.look = value;
  for (let i = 0; i < 6; i += 1) picture.append(createNode("i"));
  return picture;
}

const appearanceStep = {
  name: "appearance",
  title: "Appearance",
  build(screen) {
    const group = createPictureChoice({
      legend: "Theme",
      name: "theme",
      options: THEMES.map(([value, text]) => ({ value, text, picture: createThemePicture(value) })),
      value: theme.state.theme,
      change: (value) => theme.choose(value)
    });
    screen.body.append(group, createNode("p", "window__note", "System follows your computer."));
    let failed = false;
    const update = () => {
      group.set(theme.state.theme);
      if (failed === Boolean(theme.state.failed)) return;
      failed = !failed;
      if (failed) screen.fail("Couldn't save the theme for your other devices.", group);
      else screen.clear();
    };
    update();
    return { update };
  }
};

const backupStep = {
  name: "backup",
  title: "Backup and import",
  build({ body }) {
    body.append(createRowGroup([
      { text: "Export grid", note: "Save your grid to a file", open: () => desktopShell.open(exportStep) },
      { text: "Import grid", note: "From a Quiet Tab file", open: () => desktopShell.open(importStep) },
      { text: "Import bookmarks", note: "From a browser's HTML file", open: () => desktopShell.open(bookmarksStep) }
    ]));
  }
};

const aboutStep = {
  name: "about",
  title: "About",
  build({ body }) {
    const version = appVersion();
    body.append(createRowGroup([
      ...(version ? [{ text: "Version", value: version }] : []),
      ...ABOUT_LINKS.map(([text, href]) => ({ text, href }))
    ]));
  }
};

// The file of a grid (docs/grid-backup.md).
const numberOf = (n) => n.toLocaleString("en-US");
const countOf = (n, one) => `${numberOf(n)} ${one}${n === 1 ? "" : "s"}`;
const sentences = (...parts) => parts.filter(Boolean).join(" ");
const unread = (n) => n > 0 && `${countOf(n, "link")} couldn't be read.`;
const GRID_READ_ERROR = "Couldn't read your grid \u2014 try again.";
const OWN_MESSAGES = [NEWER_WIDGETS_MESSAGE, INVALID_WIDGETS_MESSAGE, SYNC_WRITE_ERROR];
// Never a text of Chrome: a message of ours, else the one for the step.
const ownMessage = (error, other) => (error instanceof GridFileError || OWN_MESSAGES.includes(error.message) ? error.message : other);

const ignoreHeldEnter = (event) => event.repeat && event.key === "Enter" && event.preventDefault();

// A text, numbered lines where there are any, and one button, described by them.
const fileStep = (name, title, text, label, icon, press, lines = []) => ({
  name,
  title,
  build(screen) {
    const about = createWindowText(text);
    const list = createNode("ol", "numbered-lines");
    list.append(...lines.map((line) => createNode("li", null, line)));
    const button = createWindowButton(label, { icon, press: (node) => press(screen, node) });
    describeBy(button, about, ...list.children); // the focus skips the text
    screen.body.append(about, ...(lines.length ? [list] : []), createWindowActions(button));
  }
});
const exportStep = fileStep("export", "Export grid", "The file holds your links, their pictures and your city as plain text \u2014 keep it private.", "Export grid", "download", exportGrid);
const importStep = fileStep("import", "Import grid", "Choose a file made by Export grid. If your grid has links you added or edited, you'll see what the file holds first.", "Choose file\u2026", "upload", (screen, button) => chooseFile(screen, button, false));
const bookmarksStep = fileStep("bookmarks", "Import bookmarks", "Bookmarks come as an HTML file that a browser exports.", "Choose file\u2026", "upload", (screen, button) => chooseFile(screen, button, true),
  ["Open Bookmark manager in Chrome", "Click the three dots", "Choose Export bookmarks"]);

async function exportGrid(screen, button) {
  screen.clear();
  const end = screen.busy(button, "Exporting\u2026");
  try {
    await widgetsStore.assertWritable();
    const { items, waiting = [] } = await widgetsStore.getState();
    const links = items.filter((item) => item.type === "favorite").length;
    const late = waiting.filter((id) => !ENSURED_IDS.includes(id)).length;
    if (links === 0) {
      throw new GridFileError(late > 0 ? "Your links are still on the way from Chrome Sync. Try again later." : "There are no links to export yet.");
    }
    const marks = [...new Set(items.map((item) => item.iconUpload).filter(Boolean))];
    const images = await iconPictures.read(marks);
    const city = await weatherLocationStore.getLocation();
    if (!screen.current()) return;
    const now = new Date();
    const link = createNode("a");
    link.href = URL.createObjectURL(new Blob([writeGridFile({ items, city, images, now })], { type: "application/json" }));
    link.download = gridFileName(now);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000); // the download reads the address after the click
    const away = marks.length - images.size;
    screen.say(sentences(
      `${countOf(links, "link")} exported.`,
      late > 0 && `Not in the file, still on the way from Chrome Sync: ${countOf(late, "link")}.`,
      away > 0 && `Not in the file, not on this computer: ${countOf(away, "picture")}.`
    ));
  } catch (error) {
    if (screen.current()) screen.fail(ownMessage(error, GRID_READ_ERROR), button);
  } finally {
    end();
  }
}

// The input is never put into the page: the dialog of the system opens from it as it is. `bookmarks`: chosen in the step of the bookmarks; each step takes both files.
function chooseFile(screen, button, bookmarks) {
  screen.clear();
  const input = createNode("input");
  input.type = "file";
  input.accept = ".json,.html,.htm,.zip";
  input.addEventListener("change", () => input.files[0] && void openFile(screen, button, input.files[0], bookmarks));
  input.click();
}

// What a file is, its beginning says; one that begins as neither is judged by the step (docs/bookmarks-import.md decision 3).
async function readFile(file, bookmarks) {
  const textOf = (blob) => blob.text().catch(() => {
    throw new GridFileError("Couldn't read this file \u2014 choose it again.");
  });
  const start = await textOf(file.slice(0, 4096));
  if (start.startsWith("PK\x03\x04")) throw new GridFileError("This is a ZIP archive. Open it and choose the file Bookmarks.html from it.");
  const first = start.trimStart()[0];
  if (first === "<" || (bookmarks && first !== "{")) {
    if (file.size > BOOKMARKS_FILE_MAX_BYTES) throw new GridFileError("This file is too big to be a bookmarks file.");
    return { bookmarks: readBookmarks(await textOf(file)) };
  }
  if (file.size > GRID_FILE_MAX_BYTES) throw new GridFileError("This file is too big to be a Quiet Tab grid file.");
  return { content: readGridFile(await textOf(file)) };
}

// A starter grid is replaced at once by a grid file, else the next step asks what to do.
async function openFile(screen, button, file, fromBookmarks) {
  if (!screen.current() || favoritesBusy || button.ariaBusy) return;
  const end = screen.busy(button, "Reading\u2026");
  let next = null;
  try {
    const { bookmarks, content } = await readFile(file, fromBookmarks);
    await widgetsStore.assertWritable();
    const stored = await widgetsStore.getState();
    if (bookmarks) {
      const room = await widgetsStore.getRoom();
      if (screen.current()) next = foldersStep({ name: file.name, content: bookmarks, stored, room });
      return;
    }
    const plan = missingLinks(stored, content.links);
    // of Add: the pictures that links of the grid, or the added ones, need and this computer lacks
    const marks = [...new Set([...stored.items, ...plan.missing].map((item) => item.iconUpload))].filter((mark) => content.images.has(mark));
    const pictures = marks.length - (await iconPictures.read(marks)).size;
    if (!screen.current()) return;
    if (isStarterGrid(stored)) await importGrid(screen, content, true, button);
    else next = importChoiceStep({ name: file.name, content, plan, pictures });
  } catch (error) {
    if (screen.current()) screen.fail(ownMessage(error, GRID_READ_ERROR), button);
  } finally {
    end();
    if (next) desktopShell.open(next, { from: button }); // the focus may have left the button during the reading
  }
}

const fullBecause = (sync) => (sync ? "Chrome Sync, where your grid is kept, is full" : `a grid holds up to ${MAX_FAVORITE_WIDGETS} links`);

// What was added or imported (and, before the press, will be).
function importSummary(links, pictures, verb, { here = 0, over = 0, full = false, repeated = 0 } = {}, lost = 0) {
  const what = [links > 0 && countOf(links, "link"), pictures > 0 && countOf(pictures, "picture")].filter(Boolean).join(" and ");
  return sentences(
    what ? `${what} ${verb}.` : over + lost === 0 && "Nothing new to add.",
    here > 0 && `Already on your grid: ${countOf(here, "link")}.`,
    repeated > 0 && `Repeated in the file: ${countOf(repeated, "link")}.`,
    over > 0 && `No room for ${numberOf(over)}: ${fullBecause(full)}.`
  );
}

async function redrawFilePicture({ name, data }) {
  const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (char) => char.charCodeAt(0));
  const redrawn = await redrawPicture(new Blob([bytes], { type: "image/webp" }), { loadImage: decodePicture, createCanvas: createBrowserCanvas });
  return { name, data: redrawn };
}

async function importGrid(screen, content, replace, button) {
  if (favoritesBusy) return;
  const root = desktopDialogRoot;
  root.setAttribute("aria-busy", "true");
  let text;
  let ok;
  try {
    ok = await runDesktopMutation(async (columns) => {
      let done;
      try {
        done = replace ? await widgetsService.replaceGrid(content) : await widgetsService.addMissing(content, { columns });
      } catch (error) {
        throw new Error(ownMessage(error, GRID_READ_ERROR));
      }
      const { state } = done;
      if (done.cityChanged) await weatherCacheStore?.clearCache().catch(() => {});
      const { added, present, lost } = await widgetsService.restorePictures(content.images, redrawFilePicture, state.items);
      if (replace) takeStoredDesk({ metaKind: "valid", itemIds: state.items.map(({ id }) => id), state, city: content.city ?? weatherLocation });
      text = sentences(
        importSummary((replace ? content.links : done.missing).length, replace ? present : added, replace ? "imported" : "added", { ...done, repeated: content.repeated }, lost),
        unread(content.skipped),
        lost > 0 && `${countOf(lost, "picture")} couldn't be saved.`
      );
      return state;
    }, {
      onFailure: (message) => {
        renderFavorites();
        if (!screen.current()) return;
        screen.fail(message, button);
        button.scrollIntoView({ block: "nearest" }); // an error above the button pushes it down
      }
    });
  } finally {
    root.removeAttribute("aria-busy");
  }
  if (!ok) return;
  closeDesktopDialog();
  if (replace) window.scrollTo(0, 0);
  // The message of a heal of a cleared storage stays before the result, and the chip with the button Reload stays alone.
  const healed = desktopStatus?.textContent === LAYOUT_RESET_MESSAGE && LAYOUT_RESET_MESSAGE;
  if (!layoutFailureChipShown) showDesktopStatus(sentences(healed, text), { tone: "info" });
}

async function runImport(screen, content, replace, button, text) {
  screen.clear();
  const end = screen.busy(button, text);
  try {
    await importGrid(screen, content, replace, button);
  } finally {
    end();
  }
}

const createSaveFirst = (screen) => createWindowButton("Export current grid first", { icon: "download", kind: "soft", press: (button) => exportGrid(screen, button) });

const importChoiceStep = ({ name, content, plan, pictures }) => ({
  name: "import-choice",
  title: "Import grid",
  build(screen) {
    const { links, images, city, skipped } = content;
    const holds = [countOf(links.length, "link"), images.size > 0 && countOf(images.size, "picture"), city && `city ${city.name}`].filter(Boolean).join(", ");
    const file = createWindowText(sentences(`${name}: ${holds}.`, unread(skipped)));
    const about = createNode("p", "window__note");
    about.setAttribute("role", "status");
    const save = createSaveFirst(screen);
    const add = createWindowButton("Add", { icon: "plus", press: (button) => runImport(screen, content, false, button, "Adding\u2026") });
    add.disabled = plan.missing.length + pictures === 0;
    const replace = createWindowButton("Replace", { icon: "refresh", kind: "danger", press: (button) => runImport(screen, content, true, button, "Replacing\u2026") });
    const actions = createWindowActions();
    actions.dataset.stack = "";
    const show = (value) => {
      actions.replaceChildren(...(value === "add" ? [add] : [save, replace]));
      about.textContent = value === "add"
        ? importSummary(plan.missing.length, pictures, "will be added", plan)
        : `Your links${city ? ", weather tiles and city" : " and weather tiles"} are replaced on all your devices, and the pictures on this computer. This can't be undone.`;
    };
    const choice = createRowChoice({
      legend: "What to do with the file",
      name: "import",
      options: [{ value: "add", text: "Add missing links" }, { value: "replace", text: "Replace my grid" }],
      value: "add",
      change(value) {
        show(value);
        screen.say(""); // the empty line under the warning comes into view, and with it the warning; the focused row stays whole
      }
    });
    describeBy(choice, file, about); // what is in the file is heard before Replace
    screen.body.append(file, choice, about);
    screen.foot.append(actions);
    show("add");
  }
});

// A row of a folder: a native checkbox over the whole row, the drawn box, the name with the folder it is in, the number.
function createFolderRow({ name, inside, depth }) {
  const row = createNode("label", "row folder-row");
  row.style.setProperty("--level", Math.min(Math.max(depth, 1), 5) - 1);
  const box = createNode("input", "folder-row__input");
  box.type = "checkbox";
  const words = createNode("span", "row__words", name);
  if (inside) words.append(createNode("span", "sr-only", `, in ${inside}`));
  const count = createNode("span", "row__end");
  row.append(box, createNode("span", "folder-row__box"), words, createNode("span", "sr-only", ", "), count);
  return { row, box, count };
}

// The folders of a bookmarks file to mark, and what the marked ones give (docs/bookmarks-import.md decisions 4 and 5).
const foldersStep = ({ name, content, stored, room }) => ({
  name: "bookmarks-choice",
  title: "Import bookmarks",
  build(screen) {
    const { rows, counts } = folderRows(content);
    const { links, skipped } = content;
    const folders = rows.filter(({ depth, own }) => depth > 0 && own[0] !== 0).length;
    const file = createWindowText(sentences(
      `${name}: ${countOf(links.length, "bookmark")}${folders > 0 ? ` in ${countOf(folders, "folder")}` : ""}.`,
      skipped > 0 && `${countOf(skipped, "bookmark")} can't be added: Quiet Tab doesn't open ${skipped === 1 ? "its address" : "their addresses"}.`
    ));
    const about = createNode("p", "window__note");
    about.setAttribute("role", "status");
    const hasLinksNow = stored.items.some((item) => item.type === "favorite");
    const save = hasLinksNow ? createSaveFirst(screen) : null;
    let chosen;
    const add = createWindowButton("Add", {
      icon: "plus",
      press: (button) => runImport(screen, { ...chosen, images: new Map(), skipped: 0, counted: true }, false, button, "Adding\u2026")
    });
    const marked = new Set(rows[0].own); // everything
    const total = (own) => own.reduce((sum, folder) => sum + counts[folder], 0);
    const list = createNode("div", "row-group folder-list"); // not a fieldset: Chrome's time to add boxes to one grows with the square of their number (50,000: 49 s)
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "Folders to add");
    const boxes = rows.length < 2 ? [] : rows.map((folder) => {
      const { row, box, count } = createFolderRow(folder);
      box.addEventListener("change", () => {
        for (const id of folder.own) marked[box.checked ? "add" : "delete"](id);
        screen.clear();
        show();
      });
      list.append(row);
      return { box, count, own: folder.own, all: total(folder.own) };
    });
    const fits = (picked) => missingLinks(stored, picked.links, room);
    const pick = (ids) => chosenLinks(content, ids, new Date().toISOString());
    const whole = fits(pick(marked));
    const show = () => {
      for (const { box, count, own, all } of boxes) {
        const taken = total(own.filter((folder) => marked.has(folder)));
        box.checked = taken === all;
        box.indeterminate = taken > 0 && taken < all;
        count.textContent = box.indeterminate ? `${numberOf(taken)} of ${numberOf(all)}` : numberOf(all);
      }
      chosen = pick(marked);
      const plan = fits(chosen);
      add.disabled = plan.missing.length === 0;
      const none = marked.size === 0;
      const { missing, over, full } = none ? whole : plan; // with nothing marked the room is counted for the whole file
      if (over > 0 && missing.length === 0) about.textContent = `There's no room for new links: ${fullBecause(full)}.`;
      else if (none) about.textContent = sentences("Choose what to add.", over > 0 && `There's room for ${countOf(missing.length, "more link")}, not for everything.`);
      else {
        about.textContent = sentences(
          importSummary(missing.length, 0, "will be added", { ...plan, repeated: chosen.repeated }),
          over > 0 && "The first ones in the file are taken.",
          missing.length > 0 && hasLinksNow && "There's no undo."
        );
      }
    };
    show();
    // What is in the file and what will be added is heard with the first control. The arrow is one node for all steps.
    const first = boxes[0]?.box ?? save ?? screen.arrow;
    for (const node of boxes.length ? [list] : [first, add]) describeBy(node, file, about);
    const actions = createWindowActions(...[save, add].filter(Boolean));
    actions.dataset.stack = "";
    screen.body.append(...[file, boxes.length && list, about, screen.lines, actions].filter(Boolean));
    return {
      focus: () => first, // never Add: everything is marked and there is no undo
      leave: () => screen.arrow.removeAttribute("aria-describedby")
    };
  }
});

// The new window of Add link (`item` null) and Edit link: what it cannot know is handed to it.
function openLinkWindow(root, item) {
  linkWindow = createLinkWindow({
    item,
    root,
    deps: {
      drawTile: createStageTile,
      pictureCopy: PICTURE_COPY,
      slowReadMs: PICTURE_SLOW_READ_MS,
      readPicture: (file) => readPicture(file, { loadImage: decodePicture, createCanvas: createBrowserCanvas }),
      storedPicture: (mark) => iconPictures?.get(mark) ?? null,
      emojiHint: emojiPickerHint(),
      announce,
      segmented: createSegmentedControl,
      toggles: createToggleGroup,
      items: () => widgetsState?.items ?? [],
      autoColor: (tile, chosen) => resolveAutoBackgroundColor(tile, sourcesWith(chosen)),
      colorButton: createColorButton,
      pickColor: pickScreenColor,
      displayedSize,
      close: closeDesktopDialog,
      save: (payload) => saveLink(root, item, payload),
      onSaved: (id) => finishLinkSave(item, id),
      onGone: () => {} // the gone-link recovery of the write has closed the window already
    }
  });
  desktopShell = linkWindow.shell;
}

// The pictures of the page, and the file read in the window, which is not kept on this computer before the save.
function sourcesWith(chosen) {
  return chosen ? { ...iconSources, getPicture: (mark) => (mark === chosen.fingerprint ? chosen : iconSources.getPicture(mark)) } : iconSources;
}

// The screen picker of the link window, one at a time: null while one is open. The answer is a colour, or null for a closed picker.
function pickScreenColor() {
  if (colorPick) return null;
  const run = new AbortController();
  const backdrop = document.querySelector(".desktop-backdrop");
  // At once on an abort, not with the answer: a picker that never answers must not hold Escape and the next picker.
  const end = () => {
    if (colorPick !== run) return;
    colorPick = null;
    delete backdrop.dataset.picking;
  };
  run.signal.addEventListener("abort", end);
  colorPick = run;
  backdrop.dataset.picking = "true"; // no dimming: a colour of the page is picked as it is
  const open = async () => {
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const { sRGBHex } = await new EyeDropper().open({ signal: run.signal });
      return run.signal.aborted ? null : readColor(sRGBHex);
    } catch (reason) {
      if (run.signal.aborted || reason?.name === "AbortError") return null;
      throw reason;
    } finally {
      end();
    }
  };
  return { answer: open(), abort: () => run.abort() };
}

// The tile of the stage: the one of the grid, with nothing that names it, opens it or greys it out. `chosen`: the file of sourcesWith.
function createStageTile(link, size, icon, chosen) {
  const sources = sourcesWith(chosen);
  const tile = createFavoriteTile(link, size, icon ?? createFavoriteIconNode(getFavoriteIconModel(link, sources), link));
  delete tile.dataset.widgetId;
  delete tile.dataset.favoriteId;
  delete tile.dataset.favoriteAction;
  for (const name of ["title", "aria-label", "aria-disabled"]) tile.removeAttribute(name);
  tile.disabled = false;
  tile.dataset.w = String(size.w);
  tile.dataset.h = String(size.h);
  return tile;
}

// { ok: true, id } | { ok: false, message, field } | { ok: false, gone: true }
async function saveLink(root, item, payload) {
  const previousIds = new Set((widgetsState?.items ?? []).map((entry) => entry.id));
  let failure = null;
  const ok = await runDesktopMutation(
    (columns) => (item ? widgetsService.updateFavorite(item.id, payload, { columns }) : widgetsService.addFavorite(payload, { columns })),
    { dialogRoot: root, renderPending: false, onFailure: (message, field) => { failure = { ok: false, message, field }; } }
  );
  if (!ok) return failure ?? { ok: false, gone: !root.isConnected };
  // A new link is the LAST favorite the stored result has and the state before did not.
  const added = widgetsState?.items.findLast((entry) => entry.type === "favorite" && !previousIds.has(entry.id));
  return { ok: true, id: item?.id ?? added?.id };
}

function finishLinkSave(item, id) {
  const healed = widgetsState?.items.some((entry) => entry.id === EDIT_TILE_ID); // not after a failed heal: the alert speaks
  if (item || healed) announce(item ? "Link saved" : "Link added");
  closeDesktopDialog({ reveal: Boolean(item) });
  void refreshAutoAccent(id); // reads the icon only for a link whose colour is Auto
  if (!item && id && healed) revealAddedTile(id);
}

// One branch per dialog kind (desktopUiState DIALOG_KINDS). Strings only through text nodes.
function buildDialogContent(root, dialog) {
  const title = createNode("h2", "desktop-dialog__title");
  title.id = "desktop-dialog-title";

  switch (dialog.kind) {
    case "add-link": {
      if (newLinkWindow) {
        openLinkWindow(root, null);
        break;
      }
      title.textContent = "Add link";
      const form = createFavoriteForm(null);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        submitAfterRead(root, form, () => {
          const data = new FormData(form);
          const payload = { ...readFavoriteFormPayload(data, null, form.picture), ...readSize(data.get("size")) };
          const previousIds = new Set((widgetsState?.items ?? []).map((entry) => entry.id));
          void runDesktopMutation(
            (columns) => widgetsService.addFavorite(payload, { columns }),
            { dialogRoot: root }
          ).then((ok) => {
            if (ok) {
              if (widgetsState?.items.some((entry) => entry.id === EDIT_TILE_ID)) announce("Link added"); // not after a failed heal: the alert speaks
              closeDesktopDialog();
              // The new link is the LAST favorite the stored result has and the state before did not (set difference; a new item is
              // always appended, so a link another tab added in between is an earlier one).
              const added = widgetsState?.items.findLast((entry) => entry.type === "favorite" && !previousIds.has(entry.id));
              if (added) {
                void refreshAutoAccent(added.id);
                if (widgetsState?.items.some((entry) => entry.id === EDIT_TILE_ID)) revealAddedTile(added.id); // not after a failed heal
              }
            }
          });
        });
      });
      root.append(title, form);
      break;
    }
    case "edit-link": {
      const item = itemById(dialog.id);
      if (item?.type !== "favorite") throw new Error("Link not found");
      if (newLinkWindow) {
        openLinkWindow(root, item);
        break;
      }
      title.textContent = "Edit link";
      const form = createFavoriteForm(item);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        submitAfterRead(root, form, () => {
          const data = new FormData(form);
          const payload = { ...readFavoriteFormPayload(data, item, form.picture), ...readSize(data.get("size")) };
          void runDesktopMutation(
            (columns) => widgetsService.updateFavorite(item.id, payload, { columns }),
            { dialogRoot: root }
          ).then((ok) => {
            if (ok) {
              announce("Link saved");
              closeDesktopDialog({ reveal: true });
              if (payload.backgroundColorSource === "auto") void refreshAutoAccent(item.id);
            }
          });
        });
      });
      root.append(title, form);
      break;
    }
    case "confirm-delete": {
      const item = itemById(dialog.id);
      if (item?.type !== "favorite") throw new Error("Link not found");
      createTwoToneTitle(title, `Delete link? ${item.label.trim() || item.domain}`, 2);
      const body = createNode("p", "desktop-dialog__body", "This deletes the link from your grid.");
      body.id = "desktop-dialog-body";
      root.setAttribute("aria-describedby", body.id);
      const remove = createIconButton("button button--danger", "Delete", "trash2");
      remove.type = "button";
      remove.dataset.dialogAction = "delete";
      remove.addEventListener("click", () => void confirmDeleteFavorite(item.id));
      root.append(title, body, createDialogErrorSlot(), createDialogFooter(createDialogCancel(), remove));
      break;
    }
    case "confirm-reset-grid": {
      title.textContent = "Reset grid?";
      const body = createNode("p", "desktop-dialog__body", "Your links and their pictures will be removed.");
      body.id = "desktop-dialog-body";
      root.setAttribute("aria-describedby", body.id);
      const reset = createIconButton("button button--danger", "Reset grid", "refresh");
      reset.type = "button";
      reset.dataset.dialogAction = "reset-grid";
      reset.addEventListener("click", () => void resetGrid());
      root.append(title, body, createDialogErrorSlot(), createDialogFooter(createDialogCancel(), reset));
      break;
    }
    case "confirm-tidy": {
      title.textContent = "Tidy up the grid?"; // one text in one tone (docs/tidy-up.md decision 9)
      const bodies = TIDY_COPY.map((text, i) => {
        const body = createNode("p", "desktop-dialog__body", text);
        body.id = `tidy-text-${i}`;
        return body;
      });
      root.setAttribute("aria-describedby", bodies.map((body) => body.id).join(" "));
      const tidy = createIconButton("button button--primary", "Tidy up", "layoutDashboard");
      tidy.type = "button";
      tidy.dataset.dialogAction = "tidy";
      tidy.addEventListener("click", () => void confirmTidy());
      root.append(title, ...bodies, createDialogFooter(createDialogCancel(), tidy));
      syncTidyDialog(root);
      break;
    }
    case "confirm-size-for-all": {
      title.textContent = "Size for all tiles";
      const texts = createNode("div", "size-for-all__texts");
      for (const [value] of SIZE_OPTIONS) {
        const text = createNode("p", "desktop-dialog__body");
        text.classList.add("size-for-all__text");
        text.dataset.size = value;
        texts.append(text);
      }
      const change = createIconButton("button button--primary", "Change sizes", "scaling");
      change.type = "button";
      change.dataset.dialogAction = "size-for-all";
      change.addEventListener("click", () => void confirmTidy(readSize(root.querySelector('[name="size"]:checked').value)));
      const stage = createNode("div", "size-stage"); // only a picture (docs/size-for-all.md decision 4)
      stage.inert = true;
      stage.setAttribute("aria-hidden", "true");
      const sizes = createSizeControl(commonSize(widgetsState.items, currentColumns()));
      sizes.setAttribute("aria-label", "Size");
      root.append(title, stage, sizes, texts, createDialogFooter(createDialogCancel(), change));
      root.addEventListener("change", () => syncSizeForAllDialog(root, true));
      syncSizeForAllDialog(root);
      break;
    }
    case "settings":
      desktopShell = createWindowShell(root, { onClose: () => closeDesktopDialog(), isBusy: () => favoritesBusy });
      break;
    case "confirm-hide-weather": {
      const item = itemById(dialog.id);
      if (item?.type !== "weather-metric" || item.enabled !== true) throw new Error("Weather tile not found");
      title.textContent = HIDE_COPY[weatherMetricKey(item.id)].title;
      const body = createNode("p", "desktop-dialog__body", "This hides the tile from your grid. You can add it again from Add.");
      body.id = "desktop-dialog-body";
      root.setAttribute("aria-describedby", body.id);
      const hide = createIconButton("button button--primary", "Hide", "eyeOff");
      hide.type = "button";
      hide.dataset.dialogAction = "hide";
      hide.addEventListener("click", () => void hideWeatherMetric(item.id));
      root.append(title, body, createDialogErrorSlot(), createDialogFooter(createDialogCancel(), hide));
      break;
    }
    case "edit-weather": {
      const item = itemById(dialog.id);
      if (item?.type !== "weather-metric" || item.enabled !== true) throw new Error("Weather tile not found");
      title.textContent = metricName(item.id);
      // City row: the city change commits on its own in the city modal, stacked on top of this dialog.
      const cityField = createNode("button", "city-field");
      cityField.type = "button";
      cityField.dataset.weatherAction = "open-city-modal";
      const cityValue = createNode("span", null);
      cityValue.dataset.weatherDialogCity = "";
      cityValue.id = `city-field-value-${formRowIdSeq}`;
      const cityHint = createNode("span", "city-field__hint sr-only", "Change"); // read out only: on screen the chevron says it
      cityHint.id = `city-field-hint-${formRowIdSeq}`;
      cityField.append(cityValue, cityHint, createIconNode("chevronRight", { className: "city-field__chevron" }));
      cityField.addEventListener("click", () => {
        if (!weatherBusy && !favoritesBusy) showCityModal("change", WEATHER_DIALOG_CITY_SELECTOR);
      });

      const form = createNode("form", "favorite-form");
      form.dataset.weatherSizeForm = "";
      form.noValidate = true;
      // A lenient read may have dropped a malformed grid: the size shown is the displayed cell's (spec § Reading grid).
      const size = displayedSize(item);
      const initialSize = `${size.w}x${size.h}`;
      // The city label of the tile (docs/tile-text-options.md decision 5): Shown unless the item has showCity false.
      const initialLabel = item.showCity === false ? "hidden" : "shown";
      const initialAlign = item.textAlign ?? "center";
      const save = createIconButton("button button--primary", "Save", "check");
      save.type = "submit";
      save.disabled = true; // enabled only when the size, the city label or the alignment differs from what the dialog opened with
      form.addEventListener("change", () => {
        const data = new FormData(form);
        save.disabled = data.get("size") === initialSize && data.get("cityLabel") === initialLabel && data.get("textAlign") === initialAlign;
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const picked = readSize(data.get("size"));
        if (!picked || save.disabled) return;
        // Only what the dialog changed is sent (docs/tile-text-options.md decision 5): an absent key leaves the stored value alone, so a tab that opened the dialog before another
        // tab wrote the city label does not put the old label back when it changes only the size (and the other way round).
        const input = {};
        if (data.get("size") !== initialSize) { input.w = picked.w; input.h = picked.h; }
        if (data.get("textAlign") !== initialAlign) input.textAlign = data.get("textAlign");
        if (data.get("cityLabel") !== initialLabel) input.showCity = data.get("cityLabel") !== "hidden";
        void runDesktopMutation(
          (columns) => widgetsService.updateWeatherMetric(item.id, input, { columns }),
          { dialogRoot: root }
        ).then((ok) => {
          if (ok) closeDesktopDialog({ reveal: true });
        });
      });
      form.append(
        createFormRow("City", cityField),
        createFormRow("City label", createSegmentedControl("cityLabel", [["shown", "Shown"], ["hidden", "Hidden"]], initialLabel)),
        createFormRow("Size", createSizeControl(size)),
        createTextAlignRow(item),
        createDialogErrorSlot(),
        createDialogFooter(createDialogCancel(), save)
      );
      root.append(title, form);
      syncWeatherDialogCity(root);
      break;
    }
    default:
      throw new Error(`Unknown dialog: ${dialog.kind}`);
  }
}

// The weather dialog's city row follows the stored city (it changes under the dialog through the stacked city modal).
function syncWeatherDialogCity(root = desktopDialogRoot) {
  if (root?.dataset.dialog !== "edit-weather") return;
  const location = weatherLocationError ? null : currentLocation();
  const field = root.querySelector('[data-weather-action="open-city-modal"]');
  const label = location ? cityDisplayLabel(location) : "";
  const value = root.querySelector("[data-weather-dialog-city]");
  const hint = field.querySelector(".city-field__hint");
  const text = label || "Set a city"; // no city: one muted line, no separate hint
  // The name is the row label plus the visible parts (single spaces, no commas); a hidden hint is left out.
  const labelledby = [field.dataset.rowLabelId, value.id, label ? hint.id : null].filter(Boolean).join(" ");
  // An attempt calls this whether or not the city changed (decision 4): a row that already says it is not written, so nothing is mutated and a screen
  // reader is not told the row again.
  if (value.textContent === text && hint.hidden === !label && value.hasAttribute("data-empty") === !label && field.getAttribute("aria-labelledby") === labelledby && (field.getAttribute("title") ?? "") === label && field.disabled === !weatherService) return;
  value.textContent = text;
  value.toggleAttribute("data-empty", !label);
  hint.hidden = !label;
  field.setAttribute("aria-labelledby", labelledby);
  if (label) field.title = label; // the full label whenever a city is stored; the accessible name comes from aria-labelledby
  else field.removeAttribute("title");
  field.disabled = !weatherService;
}

// Decision 13: `data-scrolls="true"` on the dialog while its content is taller than its box, which draws the footer's divider. A ResizeObserver on the dialog and its form
// covers every change of height: open, resize and zoom, the error slot, the Icon mode switch, a font load. The attribute changes no size (the divider replaces 1px of
// padding; a shown error's 5px margin and the footer's padding-top minus 6px net to zero), so it cannot loop.
function syncDialogScrolls(root) {
  if (root.classList.contains("window")) return; // the shell keeps its own
  root.dataset.scrolls = root.scrollHeight > root.clientHeight ? "true" : "false";
}

function watchDialogScrolls(root) {
  desktopDialogScrollObserver?.disconnect();
  const sync = () => syncDialogScrolls(root);
  sync();
  if (typeof ResizeObserver !== "function") return;
  desktopDialogScrollObserver = new ResizeObserver(sync);
  desktopDialogScrollObserver.observe(root);
  for (const content of root.querySelectorAll("form")) desktopDialogScrollObserver.observe(content);
}

// decision 1: `data-scrolls` on the wizard's card, kept by a ResizeObserver on the card and both steps; taken down when the wizard closes.
let wizardScrollObserver = null;
function syncWizardScrolls() {
  const card = onboardingWizardRoot?.querySelector(".city-modal__dialog");
  if (card) syncDialogScrolls(card);
}
function watchWizardScrolls(root) {
  wizardScrollObserver?.disconnect();
  wizardScrollObserver = null;
  const card = root.querySelector(".city-modal__dialog");
  if (!card) return;
  syncDialogScrolls(card);
  if (typeof ResizeObserver !== "function") return;
  wizardScrollObserver = new ResizeObserver(() => syncDialogScrolls(card));
  wizardScrollObserver.observe(card);
  for (const step of card.querySelectorAll("[data-onboarding-step]")) wizardScrollObserver.observe(step);
}

// The card, the step shown, its error slot (shown or not) and its row of buttons (the footer).
function wizardStepParts() {
  const card = onboardingWizardRoot?.querySelector(".city-modal__dialog");
  const step = onboardingWizardRoot?.querySelector("[data-onboarding-step]:not([hidden])");
  if (!card || !step) return null;
  return { card, step, slot: step.querySelector("[data-onboarding-finish-error], [data-city-modal-error]"), footer: step.querySelector(".city-modal__actions") };
}

// The focused control above the row of buttons (the row's own buttons are no target), else null.
function wizardFocusTarget({ card, footer }) {
  const active = document.activeElement;
  return active instanceof HTMLElement && card.contains(active) && !footer?.contains(active) ? active : null;
}

// decision 1: the focused city field or starter row ends whole between the card's top edge and the pinned row, by the least amount; of a row its own list cuts, the part the list
// shows counts. Only a card that scrolls; never from a resize or a press (Ruling 12).
function revealWizardControl(control) {
  const parts = wizardStepParts();
  if (!parts?.footer || !parts.card.classList.contains("city-modal__dialog--scroll") || !parts.step.contains(control)) return;
  syncWizardScrolls();
  const { portTop, footerTop } = dialogEdges(parts.card, parts.footer);
  const list = control.closest(".onboarding-wizard__starters");
  const cut = list ? dialogEdges(list, null) : { portTop: -Infinity, portBottom: Infinity };
  const box = control.getBoundingClientRect();
  const top = Math.max(box.top, cut.portTop);
  const bottom = Math.min(box.bottom, cut.portBottom);
  if (bottom > footerTop + 0.01) parts.card.scrollTop += Math.ceil(bottom - footerTop);
  else if (top < portTop - 0.01) parts.card.scrollTop -= Math.ceil(portTop - top);
}

// decision 1: the suggestions just drawn. A first one not whole above the row scrolls the card to the end of the last suggestion at the row (the list's padding may stay under it,
// so the card does not end its scroll) or the field 5px below the card's top edge, whichever comes first. A whole first one moves nothing.
function revealWizardList(field) {
  const parts = wizardStepParts();
  const items = parts?.step.querySelectorAll(".weather-form__suggestion");
  if (!items?.length || !parts.footer || document.activeElement !== field || !parts.card.classList.contains("city-modal__dialog--scroll")) return;
  syncWizardScrolls();
  const { portTop, footerTop } = dialogEdges(parts.card, parts.footer);
  if (items[0].getBoundingClientRect().bottom <= footerTop + 0.01) return;
  const end = Math.ceil(items[items.length - 1].getBoundingClientRect().bottom - footerTop);
  parts.card.scrollTop += Math.max(0, Math.min(end, Math.floor(field.getBoundingClientRect().top - portTop - DIALOG_SCROLL_MARGIN_PX)));
}

// Brings the error of the step shown into view as a dialog error is (`scrollDialogErrorIntoView`, the step's row is the footer): at once, by the least amount, 5px above the row.
// Called after the focus has gone where it goes; an error already whole moves nothing.
function showWizardError() {
  const parts = wizardStepParts();
  if (!parts?.slot || parts.slot.hidden) return;
  scrollDialogErrorIntoView(parts.card, parts.slot, wizardFocusTarget(parts), { footer: parts.footer, keepFirstLine: true, stayIfInView: true });
}

// A resize or zoom that puts the shown error under the row scrolls to it.
function followWizardOnResize() {
  if (!onboardingWizardRoot) return;
  activeCityForm?.place(); // the card's scroll class follows the window in its own resize listener, which runs after this one
  syncWizardScrolls();
  const parts = wizardStepParts();
  if (!parts?.footer) return;
  const { card, slot, footer } = parts;
  if (!slot || slot.hidden) return; // no error shown: nothing to follow
  if (slot.getBoundingClientRect().bottom + DIALOG_SCROLL_MARGIN_PX <= dialogEdges(card, footer).footerTop) return;
  showWizardError();
}

// The second click of a double click on a backdrop does not close; its press does not take the focus either.
function ignoreSecondClick(backdrop) {
  backdrop.addEventListener("click", (event) => { if (event.detail > 1) event.stopImmediatePropagation(); }, true);
  backdrop.addEventListener("mousedown", (event) => { if (event.detail > 1) event.preventDefault(); });
}

// `opener`: { id, badge } of the control to refocus at close (a tile or its − badge), looked up again at close time.
function openDesktopDialog(dialog, { opener = focusedWidgetId() } = {}) {
  if (!favoritesRoot || desktopDialogRoot || cityModalRoot) return false;
  closeAddMenu();
  // docs/app-settings.md decision 7: the settings window leaves the message of a failed start in place
  if (dialog.kind !== "settings" || !ensureFailureShown()) showDesktopStatus("");
  desktopDialogOpener = opener ?? null;
  desktopUi = openDialog(desktopUi, dialog);
  const root = createNode("div", "desktop-dialog");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "desktop-dialog-title");
  root.dataset.dialog = dialog.kind;
  try {
    buildDialogContent(root, dialog);
  } catch (error) {
    desktopUi = closeDialog(desktopUi);
    desktopDialogOpener = null;
    throw error;
  }
  if (dialog.kind === "confirm-reset-grid") {
    guardDialogPresses(root);
    quietUnreadableAlert();
  }
  const backdrop = createNode("div", "desktop-backdrop");
  backdrop.addEventListener("click", () => {
    if (Date.now() - desktopDialogOpenedAt < DIALOG_BACKDROP_GUARD_MS || favoritesBusy) return;
    closeDesktopDialog();
  });
  if (dialog.kind === "confirm-tidy" || dialog.kind === "confirm-size-for-all" || dialog.kind === "settings") {
    // docs/tidy-up.md decision 9, docs/app-settings.md decision 7: the second click of a slow double click on the opener lands on a control here or on the backdrop
    if (!desktopShell) guardDialogPresses(root); // the shell guards its own steps
    ignoreSecondClick(backdrop);
  }
  if (linkWindow) ignoreSecondClick(backdrop); // the same for the tile or Add that opened the link window
  // The second press of a double click on whatever opened the dialog lands on the backdrop the first click has just put over the page (or on a part of the
  // dialog that is not a control) and would move the focus to body: in the first 300 ms its default is cancelled, so the focus stays where this function put it
  // (docs/backlog-closeout.md decision 11). Clicks and presses on controls are not touched.
  const keepFocusAtOpen = (event) => {
    if (Date.now() - desktopDialogOpenedAt >= DIALOG_BACKDROP_GUARD_MS) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target && !target.closest("input, button, label, select, textarea, a")) event.preventDefault();
  };
  backdrop.addEventListener("mousedown", keepFocusAtOpen);
  root.addEventListener("mousedown", keepFocusAtOpen);
  root.querySelector('[data-favorite-action="cancel"]')?.addEventListener("click", () => {
    if (!favoritesBusy) closeDesktopDialog();
  });
  desktopDialogRoot = root;
  desktopDialogOpenedAt = Date.now();
  hideTooltip();
  favoritesRoot.inert = true;
  gridBar.inert = true;
  document.body.append(backdrop, root);
  if (desktopShell) {
    if (linkWindow) linkWindow.focus();
    else desktopShell.open(settingsStep); // it puts the focus itself
    return true;
  }
  watchDialogScrolls(root);
  // The first enabled control (a disabled city-field is skipped). In a confirm it is Cancel of the sticky footer, always in view: no scroll, so a dialog
  // taller than the window opens at its title.
  // The sizes dialog opens on the marked option.
  const first = root.querySelector(dialog.kind === "confirm-size-for-all" ? '[name="size"]:checked' : "input:not(:disabled), button:not(:disabled)");
  first?.focus({ preventScroll: dialog.kind.startsWith("confirm-") });
  return true;
}

// `restoreFocusTo`: a widget id, an { id, badge } target, a list of those (first present wins), or null for none.
// A weather dialog falls back to its metric's tile (the hint that opened it is gone once a city is set).
// docs/layers-low-window.md decision 7: a close never scrolls the page by itself. `reveal: false` (Cancel, Escape, backdrop, a failed
// write, the close after Add link) focuses the target with preventScroll; `reveal: true` (after a successful write that can move or
// remove the target: Save, Delete, Hide, a gone-link recovery) also brings the target in by the nearest edge when it is not safely inside.
function closeDesktopDialog({ restoreFocusTo = desktopDialogOpener, reveal = false } = {}) {
  colorPick?.abort();
  const fallback = desktopUi.dialog?.id ?? null;
  const wasResetConfirm = desktopUi.dialog?.kind === "confirm-reset-grid";
  const panelButton = { "confirm-tidy": tidyButton, "confirm-size-for-all": sizeForAllButton }[desktopUi.dialog?.kind]; // the one that opened a confirm of the panel
  const wasSettings = desktopUi.dialog?.kind === "settings";
  if (linkWindow) linkWindow.dispose();
  else desktopShell?.dispose();
  linkWindow = null;
  desktopShell = null;
  desktopDialogScrollObserver?.disconnect();
  desktopDialogScrollObserver = null;
  document.querySelectorAll(".desktop-dialog, .desktop-backdrop").forEach((node) => node.remove());
  desktopDialogRoot = null;
  if (favoritesRoot) favoritesRoot.inert = false;
  gridBar.inert = false;
  desktopUi = closeDialog(desktopUi);
  desktopDialogOpener = null;
  if (wasResetConfirm) {
    // Every close of the Reset grid dialog (Cancel, Escape, the backdrop, the refused removal): the second click of a double click lands on the screen's
    // button under it, so the post-close guard swallows it (decision 5 (d)); the focus goes to that button, looked up now (a render may have replaced the node).
    armPostCloseClickGuard();
    favoritesRoot?.querySelector('[data-grid-action="reset"]')?.focus({ preventScroll: true });
  }
  if (panelButton) {
    armPostCloseClickGuard();
    panelButton.focus({ preventScroll: true });
  }
  if (wasSettings) {
    armPostCloseClickGuard();
    if (openedAsOptions && location.search) history.replaceState(history.state, "", location.pathname); // a reload does not open the window again
    // Without the tile (an unreadable grid) the focus goes to the button of that screen; the tile, when there is one, takes it below.
    favoritesRoot?.querySelector('[data-grid-action="reset"]')?.focus({ preventScroll: true });
  }
  if (restoreFocusTo) focusWidgetTarget([restoreFocusTo, fallback].flat(), { preventScroll: true, reveal });
  scheduleDeferredDeskRefresh();
}

// The unreadable-grid screen's message was spoken once, at load (role=alert). When the Reset grid dialog first opens it stops being a live region (the text
// stays): every close of the dialog lifts `inert` off #favorites, which would announce an alert again. Nothing rebuilds the screen after load, so no flag is
// kept (docs/backlog-closeout.md decision 10, Ruling 9).
function quietUnreadableAlert() {
  const message = favoritesRoot?.querySelector(":scope > .grid-unreadable > p");
  message?.removeAttribute("role");
  message?.removeAttribute("aria-live");
}

// A double click on the screen's Reset grid button must neither confirm nor flip the dialog (docs/unreadable-grid-reset.md decision 5): the dialog is
// centered like the screen's block, so the lower part of the screen button lies under the dialog's own two buttons. A pointer click in the first
// 300 ms after the dialog opened, and any click with detail > 1 (the second click of a slow double click), does nothing on a button of the dialog,
// and the press of such a click does not move the focus off Cancel. The Tidy up dialog has it too: in a low window it opens over the button (docs/tidy-up.md decision 9). A keyboard activation (detail 0) is never delayed; after 300 ms a single click decides.
function guardDialogPresses(root) {
  const guarded = (event) =>
    (event.detail > 1 || (event.detail > 0 && Date.now() - desktopDialogOpenedAt < DIALOG_BACKDROP_GUARD_MS)) &&
    event.target instanceof Element &&
    event.target.closest("button, a[href], [role=radiogroup] label") !== null;
  root.addEventListener("click", (event) => {
    if (guarded(event)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  root.addEventListener("mousedown", (event) => {
    if (guarded(event)) event.preventDefault();
  }, true);
}

// The Reset grid confirm (docs/unreadable-grid-reset.md decision 6): the one removal, then a reload on any result, which runs the normal first load. A
// failing get or remove closes the dialog (with the post-close guard) and says so in the page status line; the screen stays.
async function resetGrid() {
  if (favoritesBusy) return;
  const generation = startFavoritesAction({ render: false });
  desktopDialogRoot?.setAttribute("aria-busy", "true");
  try {
    await resetUnreadableWidgets(syncStorageArea, { onReset: () => iconPictures?.sweep(new Set()) });
    location.reload();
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

// The line about a narrow window follows a resize; an empty one adds nothing to the description.
function syncTidyDialog(root = desktopDialogRoot) {
  const line = root?.querySelector("#tidy-text-2");
  if (!line) return;
  line.hidden = currentColumns() >= 12;
  line.textContent = line.hidden ? "" : TIDY_COPY[2];
}

// The icon as the grid has drawn it, so the picture requests nothing; the letter while the image has not come (docs/size-for-all.md decision 4).
function copyDrawnIcon(item) {
  const drawn = favoritesRoot.querySelector(`.desktop-grid > [data-widget-id="${CSS.escape(item.id)}"]`)?.firstElementChild;
  const come = drawn && (drawn.tagName !== "IMG" || (drawn.naturalWidth && drawn.dataset.iconCheck !== "pending"));
  return come ? drawn.cloneNode(true) : createFavoriteLetterNode(item, "letter");
}

// The picture (docs/size-for-all.md decision 4): copies of tiles in rows of four cells, with no id and only the data of the look. A new size keeps a tile's
// node, so its box moves (CSS), and its first child while the fresh copy equals it, so an icon is not loaded again.
function syncSizeStage(stage, size, columns) {
  const view = weatherService ? effectiveWeatherResult() : undefined;
  const noCity = view?.status === "no-location"; // as the grid
  const tiles = sampleTiles(widgetsState.items, columns, !noCity)
    .map((item) => [item, item.type === "favorite" ? createFavoriteTile(item, size, copyDrawnIcon(item)) : noCity ? createCityHintTile(size, item) : createWeatherMetricTile(item, size, view)])
    .filter(([, fresh]) => fresh);
  const shown = tiles.map(([item, fresh]) => item.id + fresh.className).join();
  if (stage.dataset.tiles !== shown) stage.replaceChildren(); // a narrower window reads the grid in another order
  stage.dataset.tiles = shown;
  const perRow = 4 / size.w;
  stage.style.setProperty("--stage-columns", String(Math.min(tiles.length, perRow) * size.w)); // a block smaller than the picture stands in its middle
  stage.style.setProperty("--stage-rows", String(Math.ceil(tiles.length / perRow) * size.h));
  tiles.forEach(([item, fresh], i) => {
    for (const node of fresh.querySelectorAll("[id]")) node.removeAttribute("id");
    for (const key of Object.keys(fresh.dataset)) if (!/^(fill|tileText|textAlign|weatherTone|stale|retry)$/.test(key)) delete fresh.dataset[key];
    fresh.removeAttribute("aria-describedby");
    fresh.disabled = false;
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
function syncSizeForAllDialog(root = desktopDialogRoot, spoken = false) {
  if (root?.dataset.dialog !== "confirm-size-for-all") return;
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
    change.disabled = same;
    if (spoken && told) announce(told);
  }
  if (held && change.disabled) marked.focus({ preventScroll: true }); // docs/size-for-all.md decision 3
}

function pressSizeForAll() {
  if (favoritesBusy || desktopDialogRoot || !widgetsState) return;
  if (commonSize(widgetsState.items, currentColumns())) openDesktopDialog({ kind: "confirm-size-for-all" }, { opener: null });
  else showDesktopStatus("There are no links or weather tiles on the grid.", { tone: "info" });
}

function pressTidy() {
  if (favoritesBusy || desktopDialogRoot || !widgetsState) return;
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
  desktopDialogRoot.setAttribute("aria-busy", "true");
  if (size) desktopDialogRoot.querySelector('[role="radiogroup"]').inert = true; // no other choice during the write
  let result = null;
  const held = { row: pageRowOffset, at: offsetWindow }; // before the write: a resize meanwhile must not take the place of the window of the tidy
  const ok = await runDesktopMutation(async (columns) => {
    result = await widgetsService.tidy({ columns, viewportRows: windowRows(), size });
    Object.assign(held, { undo: result.undo, resized: result.resized, button: size ? sizeForAllButton : tidyButton });
    rowOffsetStale = true;
    return result.state;
  });
  if (desktopDialogRoot) closeDesktopDialog(); // a failed heal has closed it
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
  const rests = desktopUi.drag || desktopDialogRoot || cityModalRoot || gridStrip.matches(":hover, :focus-within");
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
function focusWidgetTarget(targets, { preventScroll = false, reveal = false } = {}) {
  for (const target of [targets].flat()) {
    if (!target) continue;
    const { id, badge } = typeof target === "string" ? { id: target, badge: false } : target;
    const selector = badge ? `[data-remove-for="${CSS.escape(id)}"]` : `.desktop-grid > [data-widget-id="${CSS.escape(id)}"]`;
    const node = favoritesRoot?.querySelector(selector);
    if (!(node instanceof HTMLElement) || node.matches(":disabled")) continue;
    suppressTooltipOnFocus = true;
    try {
      if (preventScroll) node.focus({ preventScroll: true });
      else node.focus();
    } finally {
      suppressTooltipOnFocus = false;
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
  const opener = desktopDialogOpener;
  const ok = await runDesktopMutation((columns) => widgetsService.deleteFavorite(id, { columns }));
  if (!desktopDialogRoot) return; // closed meanwhile
  closeDesktopDialog({ restoreFocusTo: ok ? next : opener, reveal: ok });
  if (ok) announce("Link deleted");
}

// Hide confirm (spec § Hide confirm contract): the − on a weather tile (or on the hint, which stands for its metric) opens the
// dialog; Hide runs this. The neighbour is read when Hide is pressed, from the opener's − badge (for the hint it is the hint tile).
async function hideWeatherMetric(metricId) {
  if (favoritesBusy) return;
  const badge = favoritesRoot?.querySelector(`[data-remove-for="${CSS.escape(metricId)}"]`);
  const next = neighborTargets(badge?.previousElementSibling?.dataset.widgetId ?? metricId);
  const opener = desktopDialogOpener;
  const ok = await runDesktopMutation((columns) => widgetsService.updateWeatherMetric(metricId, { enabled: false }, { columns }));
  if (!desktopDialogRoot) return; // closed meanwhile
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
  if (favoritesBusy || !widgetsService || !widgetsState || desktopDialogRoot) return;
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
let addMenuSwap = null; // { x, y, t } of the pointer click that moved the menu to its second level (docs/backlog-closeout.md decision 12); null for a keyboard activation

const hiddenMetrics = () => (widgetsState?.items ?? []).filter((item) => item.type === "weather-metric" && item.enabled !== true);

// Normal mode, or nothing hidden: the add-link dialog. Edit mode with >= 1 hidden metric: the Add menu. A second
// activation while the menu is open keeps the one menu (Review focus 3).
function activateAddTile() {
  if (favoritesBusy || !widgetsService || !widgetsState || desktopDialogRoot) return;
  if (!desktopUi.editMode || hiddenMetrics().length === 0) {
    openDesktopDialog({ kind: "add-link" });
    return;
  }
  if (addMenuRoot) {
    focusMenuItem(0);
    return;
  }
  const menu = createNode("div", "add-menu");
  menu.id = "add-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Add");
  menu.addEventListener("keydown", onAddMenuKeydown);
  menu.addEventListener("click", onAddMenuClick);
  addMenuRoot = menu;
  hideTooltip();
  document.body.appendChild(menu);
  syncAddTileExpanded();
  fillAddMenu("add");
}

function fillAddMenu(kind) {
  const entries =
    kind === "add"
      ? [["add-link", "Add link", null], ["add-weather", "Add weather tile…", null]]
      : hiddenMetrics().map((item) => ["restore", metricName(item.id), item.id]);
  if (entries.length === 0) {
    closeAddMenu({ focusAdd: true });
    return;
  }
  desktopUi = openMenu(desktopUi, kind);
  addMenuRoot.setAttribute("aria-label", kind === "add" ? "Add" : "Add weather tile"); // spec Copy: the sub-flow's title
  addMenuRoot.replaceChildren(
    ...entries.map(([action, text, metricId]) => {
      const entry = createNode("button", "add-menu__item", text);
      entry.type = "button";
      entry.tabIndex = -1;
      entry.setAttribute("role", "menuitem");
      entry.dataset.menuAction = action;
      if (metricId) entry.dataset.metricId = metricId;
      return entry;
    })
  );
  placeAddMenu();
  focusMenuItem(0);
}

const menuItems = () => (addMenuRoot ? [...addMenuRoot.querySelectorAll('[role="menuitem"]')] : []);

function focusMenuItem(index) {
  const items = menuItems();
  if (items.length > 0) items[((index % items.length) + items.length) % items.length].focus();
}

// Anchored to the Add tile: below it, or above when there is no room below; kept inside the viewport horizontally.
function placeAddMenu() {
  const anchor = favoritesRoot?.querySelector(ADD_TILE_SELECTOR);
  if (!addMenuRoot || !anchor) return;
  const a = anchor.getBoundingClientRect();
  const m = addMenuRoot.getBoundingClientRect();
  const margin = 8;
  const above = a.top - POPOVER_GAP - m.height;
  const below = a.bottom + POPOVER_GAP;
  const top = below + m.height > window.innerHeight - margin && above >= margin ? above : below;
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
  addMenuSwap = null;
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
  const action = entry.dataset.menuAction;
  if (action === "add-weather") {
    addMenuSwap = event.detail > 0 ? { x: event.clientX, y: event.clientY, t: event.timeStamp } : null; // a pointer click only: the second press of a double click does nothing
    fillAddMenu("restore-weather");
    return;
  }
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
    // The second press of a double click on `Add weather tile…` (within 300 ms and 4 px of the click that opened the second level, on the menu or outside it) does
    // nothing: the post-close guard swallows its click, cancels its mousedown and keeps the background press from leaving edit mode (docs/backlog-closeout.md decision 12).
    if (isSwapSecondPress(addMenuSwap, { x: event.clientX, y: event.clientY, t: event.timeStamp })) {
      armPostCloseClickGuard();
      return;
    }
    if (!(event.target instanceof Element)) return;
    if (addMenuRoot.contains(event.target) || event.target.closest(ADD_TILE_SELECTOR)) return;
    addMenuDismissPress = event;
    closeAddMenu();
    setTimeout(() => focusWidgetTarget("chrome:add"), 0);
  },
  true
);

// The first field a service message is about; anything else leaves focus on the submit button.
function invalidFieldFor(message) {
  if (/image url/i.test(message)) return 'input[name="customIconUrl"]';
  if (/url/i.test(message)) return 'input[name="url"]';
  if (/color/i.test(message)) return 'input[name="backgroundColor"]';
  return 'button[type="submit"]';
}

// The target `showDialogError` used for the error a dialog shows now (docs/layers-weather-polish.md decision 1): the resize scrolls to it again.
const dialogErrorTargets = new WeakMap();

// `field` is the service error's `field` (docs/link-dialog-validation.md decision 3): that input gets aria-invalid and
// aria-describedby = the alert slot. An error without a field (a Sync failure, the links limit) only focuses the submit button.
function showDialogError(root, message, field) {
  const slot = root.querySelector("[data-dialog-error]");
  if (!slot) return;
  slot.textContent = message;
  slot.hidden = false;
  const named = typeof field === "string" && field !== "" ? (root.querySelector(`input[name="${CSS.escape(field)}"]:checked`) ?? root.querySelector(`input[name="${CSS.escape(field)}"]`)) : null;
  if (named instanceof HTMLInputElement && named.dataset.iconMode) {
    // the row of this field is hidden unless its Icon option is chosen: choose it so the field is visible and focusable
    const option = root.querySelector(`input[name="iconMode"][value="${named.dataset.iconMode}"]`);
    if (option instanceof HTMLInputElement) option.checked = true;
  }
  if (named) {
    named.setAttribute("aria-invalid", "true");
    named.setAttribute("aria-describedby", [slot.id, named.dataset.hintId].filter(Boolean).join(" ")); // the error, then the field's hint
  }
  const target = named ?? root.querySelector(invalidFieldFor(message)) ?? root.querySelector('button[type="submit"]');
  if (target instanceof HTMLElement && !target.matches(":disabled")) target.focus({ preventScroll: true });
  dialogErrorTargets.set(root, target);
  scrollDialogErrorIntoView(root, slot, target);
}

// The edges of the visible part of a scrolling card (viewport coordinates): the top and bottom of its scrollport and the top of its sticky footer (never below the port's bottom).
// The one read of them for every scroll that keeps a control above the footer. `footer` names another row of buttons (the wizard's: decision 1 of docs/small-defects.md).
function dialogEdges(root, footer = root.querySelector(".favorite-form__footer")) {
  const portTop = root.getBoundingClientRect().top + root.clientTop;
  const portBottom = portTop + root.clientHeight;
  const footerTop = footer ? Math.min(footer.getBoundingClientRect().top, portBottom) : portBottom;
  return { portTop, portBottom, footerTop };
}

// A window resize (a zoom fires it too) while the open `.desktop-dialog` shows its error slot (docs/layers-weather-polish.md decision 1): `data-scrolls`
// is synchronised at once (the size observer runs a frame later) and, when the slot's bottom plus its 5px margin lies below the footer's top, the dialog
// scrolls by the rule of `scrollDialogErrorIntoView` to the remembered target (the submit button when that target is hidden). A slot already above
// the footer moves nothing; the wizard, the city modal alone, the Reset grid screen and a drag are not a `.desktop-dialog`.
function followDialogErrorOnResize() {
  const root = desktopDialogRoot;
  if (!root?.isConnected) return;
  syncDialogScrolls(root);
  const slot = root.querySelector("[data-dialog-error]");
  if (!slot || slot.hidden || root.dataset.scrolls !== "true") return;
  const { footerTop } = dialogEdges(root);
  if (slot.getBoundingClientRect().bottom + DIALOG_SCROLL_MARGIN_PX <= footerTop) return;
  let target = dialogErrorTargets.get(root);
  const box = target instanceof HTMLElement ? target.getBoundingClientRect() : null;
  if (!box || (box.width === 0 && box.height === 0)) target = root.querySelector('button[type="submit"]');
  scrollDialogErrorIntoView(root, slot, target);
}

// docs/layers-low-window.md decision 6: after the focus (which did not scroll) the dialog scrolls instantly so the alert slot is above
// the sticky footer; when the focused field's top and the slot's bottom (5px margins) fit in the visible height together, both are
// in view, otherwise the slot wins and the field may be out of view. The dialog moves down only as far as the footer requires and
// up when the field (both fit) or the slot is above the top edge; what must be visible already is, nothing moves.
// `footer`, `keepFirstLine` and `stayIfInView` are the wizard's (docs/small-defects.md decision 1): an error taller than the room above the row scrolls only until its top
// reaches the top of the card; one already whole moves nothing, whatever the focused field does.
function scrollDialogErrorIntoView(root, slot, target, { footer = root.querySelector(".favorite-form__footer"), keepFirstLine = false, stayIfInView = false } = {}) {
  syncDialogScrolls(root); // the error may have made the dialog scroll: its 5px room above the divider must be in the layout now
  const { portTop, footerTop } = dialogEdges(root, footer);
  const slotRect = slot.getBoundingClientRect();
  const fieldRect = target instanceof HTMLElement ? target.getBoundingClientRect() : null;
  const margin = DIALOG_SCROLL_MARGIN_PX;
  const slotDown = slotRect.bottom + margin - footerTop; // > 0: the slot is under the footer
  if (stayIfInView && slotDown <= 0 && slotRect.top >= portTop) return;
  let delta;
  if (fieldRect && slotRect.bottom - fieldRect.top + 2 * margin <= footerTop - portTop) {
    const fieldLimit = Math.floor(fieldRect.top - margin - portTop); // the most the dialog may scroll down before the field leaves the top
    delta = Math.min(Math.max(0, Math.ceil(slotDown)), fieldLimit);
  } else if (slotDown > 0) {
    delta = Math.ceil(slotDown);
    if (keepFirstLine) delta = Math.min(delta, Math.max(0, Math.floor(slotRect.top - portTop)));
  } else {
    delta = Math.min(0, slotRect.top - margin - portTop);
  }
  if (delta !== 0) root.scrollTop = root.scrollTop + delta;
}

// docs/emoji-icon.md decision 2: the same for the `Emoji` row after `Emoji` is chosen.
// Decision 8 of docs/visual-language-font-glow.md: after `Manual` is chosen the dialog scrolls, instantly and by the least amount, so that the whole `Manual color` row
// and DIALOG_SCROLL_MARGIN_PX are above the top of the sticky footer. The arithmetic of `scrollDialogErrorIntoView` with the row in place of the alert slot; never up, nothing
// when the row is already whole or the dialog fits, no focus move (the focus stays on the Manual option) and no layout change (the row appears by CSS, no space is reserved).
// `scrollIntoView` is not used: it ignores the sticky footer, which would cover the bottom of the row.
function scrollDialogRowIntoView(root, row) {
  syncDialogScrolls(root); // the row may have made the dialog scroll: the footer is sticky only through the next frame's observer, so read it in the layout now
  if (root.dataset.scrolls !== "true") return;
  const rowRect = row.getBoundingClientRect();
  const { portTop, footerTop } = dialogEdges(root);
  const delta = dialogRowScrollDelta({ rowTop: rowRect.top, rowBottom: rowRect.bottom, portTop, footerTop, margin: DIALOG_SCROLL_MARGIN_PX });
  if (delta > 0) root.scrollTop += delta;
}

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
  if (!weatherLocationStore || !weatherLocation) return;
  let stored;
  try {
    stored = await weatherLocationStore.getLocation();
  } catch {
    return;
  }
  if (stored) return;
  forgetWeather();
}

function forgetWeather() {
  weatherGeneration += 1;
  weatherRetryToken += 1;
  weatherUi = resetWeatherRetry(weatherUi);
  weatherLoadInFlight = false; // the drop supersedes an open load or attempt: its late answer is dropped and must not leave the shared flag set
  clearTimeout(weatherRetryTimer);
  weatherResult = null;
  weatherLocation = null;
  weatherLocationError = "";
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
  const focusWasInStatus = Boolean(desktopStatus?.contains(document.activeElement));
  change();
  if (focusWasInStatus) focusWidgetTarget([EDIT_TILE_ID], { preventScroll: true });
}

// The silent branch of a successful heal, the same at the three heal sites: the flag is spent and any persistent chip is hidden (the ensure chip, or the
// `Reload` chip of an earlier failed heal), the focus by `changeStatusKeepFocus`.
function applySilentHeal() {
  widgetsEnsureFailed = false;
  changeStatusKeepFocus(() => { if (desktopStatusPersistent) showDesktopStatus(""); });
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
  if (desktopDialogRoot) closeDesktopDialog({ restoreFocusTo: null });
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
  if (!desktopStatus) return;
  const reload = createNode("button", "button desktop-status__reload", "Reload");
  reload.type = "button";
  reload.addEventListener("click", () => location.reload());
  desktopStatus.append(reload);
  layoutFailureChipShown = true;
}

// Escape on the failure chip: hide it; if focus was inside (on Reload) it returns to the desk container, never to body.
function dismissLayoutFailureChip() {
  const focusWasInside = Boolean(desktopStatus?.contains(document.activeElement));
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
  if (desktopDialogRoot) closeDesktopDialog({ restoreFocusTo: neighbours, reveal: true });
  else focusWidgetTarget(neighbours, { preventScroll: true, reveal: true });
}

// Clears the alert slot of an open dialog and aria-invalid off the fields it marked, whose description goes back to their own hint, if any: the next submit does it, so does the Icon control (docs/small-defects.md decision 5).
function clearDialogError(dialogRoot) {
  const slot = dialogRoot?.querySelector("[data-dialog-error]");
  if (!slot) return;
  slot.textContent = "";
  slot.hidden = true;
  dialogRoot.querySelector("form")?.manualColor?.quiet(); // one error text at a time (docs/manual-color.md decision 8)
  for (const input of dialogRoot.querySelectorAll('[aria-invalid="true"]')) {
    input.removeAttribute("aria-invalid");
    if (input.dataset.hintId) input.setAttribute("aria-describedby", input.dataset.hintId);
    else input.removeAttribute("aria-describedby");
  }
}

// Every explicit mutation goes through here. On failure nothing is persisted and the UI returns to the stored state.
// `renderPending: false` skips the busy re-render (a drop keeps its tile on the target while the write runs);
// `onFailure(message)` then owns the failure UI instead of the immediate re-render.
async function runDesktopMutation(action, { dialogRoot = null, renderPending = true, onFailure = null } = {}) {
  if (favoritesBusy) return false;
  showDesktopStatus("");
  endTidyStrip();
  clearDialogError(dialogRoot);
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
    if (dialogRoot?.isConnected) showDialogError(dialogRoot, message, error?.field);
    else showDesktopStatus(message);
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
    blocker: deskRefreshBlocker(desktopUi, { cityModal: Boolean(cityModalRoot), onboardingWizard: Boolean(onboardingWizardRoot), busy: favoritesBusy, dragSettling }),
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
      if (layoutFailureChipShown) changeStatusKeepFocus(() => showDesktopStatus(""));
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
  items.some((item) => item.iconMode === "custom" && item.iconUpload && !isPictureMissing(item) && !brokenPictures.has(item.iconUpload) &&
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
  suppressTooltipOnFocus = true;
  try {
    const node = favoritesRoot.querySelector(selector) ?? (target.badge ? favoritesRoot.querySelector(EDIT_TILE_SELECTOR) : null);
    // the node was focused before the re-render replaced it: putting the focus back must not scroll the page (docs/onboarding-wizard-polish.md
    // decision 2: a re-render right after Finish re-focused Edit grid and scrolled to it)
    node?.focus({ preventScroll: true });
  } finally {
    suppressTooltipOnFocus = false;
  }
}

let renderedColumns = 0;
let renderedCell = 0;

// The row offset O of the page (docs/vertical-center.md decision 4): displayed row = stored row + O. Held from render to render and computed only
// when `rowOffsetStale` is set. `offsetWindow` is the window it was computed for: a resize compares with it, not with the last render (cancelDrag's).
let pageRowOffset = 0;
let rowOffsetStale = true;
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
  if (onboardingWizardRoot) next = "wizard";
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

// The widget id of the tile whose tooltip is shown for KEYBOARD focus (the tile is the focused element and matches :focus-visible), else null.
// A tooltip that is open for the pointer is not remembered: the pointer opens it again on the next move (docs/backlog-closeout.md decision 6).
function keyboardTooltipTileId() {
  const trigger = tooltipTrigger;
  if (!trigger || tooltipLayer.hidden || document.activeElement !== trigger || !trigger.matches(":focus-visible")) return null;
  return trigger.dataset.widgetId ?? null;
}

// After the render: when the focused element is that tile's new node (same data-widget-id, still keyboard-focused) show its tooltip again
// (normal mode, no drag: showTooltipFor returns in the others), and open the scroll window, because the render may have scrolled.
function restoreKeyboardTooltip(id) {
  if (!id) return;
  const tile = document.activeElement;
  if (!(tile instanceof HTMLElement) || tile.dataset.widgetId !== id || !tile.matches("[data-tooltip-trigger]") || !tile.matches(":focus-visible")) return;
  if (desktopUi.editMode || dragSession) return;
  // A tile that another tab carried wholly out of the window (the focus does not scroll to it: restoreFocus uses preventScroll) gets no tooltip: it would
  // stand against the window edge with no tile beside it (docs/backlog-closeout.md decision 6, checkpoint L1-01).
  const box = tile.getBoundingClientRect();
  const root = document.documentElement;
  if (box.bottom <= 0 || box.top >= root.clientHeight || box.right <= 0 || box.left >= root.clientWidth) return;
  openTooltipScrollWindow();
  showTooltipFor(tile, "keyboard"); // the owner is the keyboard: the tooltip stays pass-through and closes with the focus only
}

// A resize only re-renders (when the column count, the cell size or the rows of the window changed); it never writes.
let resizeFrame = 0;
window.addEventListener("resize", () => {
  cancelDrag(); // Review focus 1: a viewport change cancels an active drag (tile returns, nothing written)
  syncTidyDialog();
  syncSizeForAllDialog();
  followDialogErrorOnResize();
  followWizardOnResize();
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
  if (favoritesBusy || desktopDialogRoot || cityModalRoot || onboardingWizardRoot || !widgetsState) return;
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
  suppressTooltipOnFocus = true;
  try {
    tile.focus();
  } finally {
    suppressTooltipOnFocus = false;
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
  if (controls.length === 0 && weatherBusy) {
    // Busy with every control disabled: the title (tabindex -1) is the one tab stop.
    const titleSelector =
      trapRoot === onboardingWizardRoot && onboardingStep === 1
        ? "#onboarding-step1-title"
        : trapRoot === cityModalRoot
          ? "#city-modal-title"
          : null;
    const title = titleSelector ? trapRoot.querySelector(titleSelector) : null;
    if (title instanceof HTMLElement) return [title];
  }
  // A radio group is one stop, its marked radio; a group with none marked stays whole.
  return controls.filter((el) => el.type !== "radio" || el.checked || !controls.some((other) => other.name === el.name && other.checked));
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
      suppressTooltipOnFocus = selector === EDIT_TILE_SELECTOR;
      try {
        target.focus({ preventScroll });
      } finally {
        suppressTooltipOnFocus = false;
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
}
function setFavoritesBusy(nextBusy) {
  favoritesBusy = nextBusy;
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
      return;
    }
    // An unreadable meta shows the screen and nothing else is done: no write, no first read, no weather, no wizard (the same shape as the lock above).
    if (metaKind === "invalid") {
      widgetsUnreadable = true;
      renderFavorites();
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
      return;
    }

    try {
      widgetsState = await widgetsService.getState();
    } catch (error) {
      favoritesError = error instanceof Error ? error.message : String(error);
      renderFavorites();
      return;
    }

    if (weatherLocationStore) {
      try {
        weatherLocation = await weatherLocationStore.getLocation();
      } catch (error) {
        weatherLocationError = weatherErrorMessage(error);
      }
      weatherLocationKnown = true;
    }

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
      if (!weatherBusy) showCityModal("change", HINT_TILE_SELECTOR);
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

  // One Escape handler, topmost layer first: tooltip, city suggestions, city modal.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    // One layer per press, topmost first (desktopUiState.escapeLayer); the DOM-owned flags come from here.
    if (colorPick) {
      event.preventDefault();
      colorPick.abort();
      return;
    }
    const layer = escapeLayer(desktopUi, {
      tooltip: !tooltipLayer.hidden,
      citySuggestions: isSuggestionsOpen(weatherUi) && Boolean(onboardingWizardRoot ?? cityModalRoot),
      onboardingWizard: Boolean(onboardingWizardRoot),
      cityModal: Boolean(cityModalRoot),
      status: layoutFailureChipShown
    });
    if (layer === "drag") {
      event.preventDefault();
      cancelDrag();
      return;
    }
    if (layer === "tooltip") {
      hideTooltipIfVisible();
    } else if (layer === "citySuggestions") {
      activeCityForm?.cancelPending();
      weatherUi = hideSuggestions(weatherUi);
      activeCityForm?.renderSuggestions();
      activeCityForm?.focusField();
    } else if (layer === "onboardingWizard") {
      if (event.repeat) return;
      if (weatherBusy || favoritesBusy) return;
      if (onboardingStep === 1) {
        goToOnboardingStep2();
        return;
      }
      if (!onboardingStep2ActionsAllowed()) return;
      void finishOnboardingWizard();
    } else if (layer === "cityModal") {
      // While a city request runs Escape does nothing at all (I1).
      if (!weatherBusy) hideCityModal();
    } else if (layer === "dialog") {
      if (desktopShell) {
        if (!event.repeat) desktopShell.escape(); // one level for one press
      } else if (!favoritesBusy) closeDesktopDialog();
    } else if (layer === "menu") {
      closeAddMenu({ focusAdd: true });
    } else if (layer === "exitEdit") {
      setEditMode(false);
    } else if (layer === "status") {
      dismissLayoutFailureChip();
    }
  });

  // Tab inside the open modal wraps; from body or outside it enters the modal (I3).
  document.addEventListener("keydown", (event) => {
    const trapRoot = onboardingWizardRoot ?? cityModalRoot ?? desktopDialogRoot;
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

const CITY_INPUT_SELECTOR = 'input[name="city"]';
const HINT_TILE_SELECTOR = '[data-widget-id="weather:hint"]';

// The displayed items: an unreadable or newer grid draws none (renderDesktop), so it has no shown weather tile.
function displayedWidgetItems() {
  return widgetsNewer || widgetsUnreadable || !widgetsState ? [] : widgetsState.items;
}

function weatherTileShownNow() {
  return hasShownWeatherTile(displayedWidgetItems());
}

// The one hook of decision 10: every route of a changed state (the first render at open, restoring a metric through the Add menu, a re-read that
// applies another tab's change, a heal, recoverFromGoneLink, a refresh on return) ends in renderFavorites, which schedules this once per
// task, from a microtask, never synchronously inside the render. The remembered value is updated before anything starts.
function scheduleWeatherAppearanceCheck() {
  if (weatherAppearanceQueued) return;
  weatherAppearanceQueued = true;
  queueMicrotask(() => {
    weatherAppearanceQueued = false;
    checkWeatherTileAppeared();
  });
}

function checkWeatherTileAppeared() {
  if (!weatherService) return;
  const shown = weatherTileShownNow();
  const decision = weatherAppearanceDecision({
    wasShown: weatherTileShown,
    shown,
    openLoadStarted: weatherOpenLoadStarted,
    changing: weatherChanging,
    online: navigator.onLine !== false,
    loadInFlight: weatherLoadInFlight
  });
  weatherTileShown = shown;
  weatherOpenLoadStarted = decision.openLoadStarted;
  if (decision.action === "load") void startWeather();
  else if (decision.action === "attempt") void retryWeather({ automatic: true });
}

// An attempt ends the shared flag only while it is still the current one: a manual press, a city change or a heal that superseded it raised
// weatherGeneration, and then the flag belongs to whoever superseded it (the change clears it itself when its answer is applied).
function endWeatherLoad(generation) {
  if (generation === weatherGeneration) weatherLoadInFlight = false;
}

// The load at open (`weatherService.initialize()`: a cache younger than 30 minutes is served with no request). Started only by the hook, and
// only while a weather tile is shown (docs/layers-weather-polish.md decision 9).
async function startWeather() {
  if (!weatherService || !weatherTileShownNow()) {
    return;
  }

  weatherLoadInFlight = true;
  const generation = weatherGeneration;
  let result;
  try {
    result = await withTimeout(weatherService.initialize());
  } catch (error) {
    result = {
      status: "error",
      location: null,
      data: null,
      error: weatherErrorMessage(error)
    };
  }

  endWeatherLoad(generation);
  // A city chosen while the first load was in flight already produced a newer result.
  if (generation !== weatherGeneration) {
    return;
  }

  weatherResult = result;
  if (result.location) {
    weatherLocation = result.location;
    weatherLocationError = "";
    syncWeatherDialogCity(); // an open Edit weather dialog follows the city this load applied (decision 4)
  }
  renderFavorites();
  replayRememberedOnline(generation);
}

// The end of a load or an attempt that is still the current one asks the pure rule about the remembered `online` (decision 2): it replays once
// when the memory is this generation, and the memory is cleared whatever the rule says. The replay checks what its two callers check (a visible tab,
// the browser not offline) and then goes through the ordinary automatic attempt, whose own guards decide the rest (a shown tile, `weatherRefreshDue`,
// no attempt already in flight); `ignorePause` as for `online`. A failing replay never starts another: only a new `online` can.
function replayRememberedOnline(generation) {
  const decision = onlineReplayDecision(weatherOnlineMemory, generation);
  weatherOnlineMemory = decision.memory;
  if (!decision.replay) return;
  if (document.visibilityState !== "visible" || navigator.onLine === false) return;
  void retryWeather({ automatic: true, ignorePause: true });
}

// One attempt for every tile, through the unchanged service (`initialize()` re-reads the city, serves a cache another tab refreshed,
// or fetches). Two ways in. Manual: a press on an error or stale tile (normal mode), `retryWeather()`. Automatic
// (docs/tab-return-refresh.md): the tab became visible again or the browser reported `online`; it starts only if the shown weather is
// due (`weatherRefreshDue`: an error, a stale result, or a ready one 30 minutes old or more) and `ignorePause` lets `online` start inside
// the 3 s pause. Both share the in-flight guard and the pause (weatherUiState), so they can never run in parallel. The same 15 s guard as
// a city change. A thrown or timed-out attempt never replaces the tiles' result. The call to the service is not cancellable: the answer of
// a timed-out attempt may still arrive and write the cache (docs/tab-return-refresh.md, Accepted exception 17), and the tiles do not change
// then; the token only drops the answer of an attempt that a newer attempt, a city change or a heal has superseded. The automatic attempt
// is silent: it never writes the status line, never announces, and a ready tile (which has no retry control, so no busy state) is not
// rendered at its start.
async function retryWeather({ automatic = false, ignorePause = false } = {}) {
  if (!weatherService || !weatherTileShownNow()) return; // no shown weather tile, no request (a press needs a tile; a return and `online` come here)
  const shown = effectiveWeatherResult();
  const due = automatic ? weatherRefreshDue(shown, Date.now()) : shown?.status === "error" || shown?.status === "stale";
  if (!due) return;
  if (automatic && weatherLoadInFlight) return; // a return or `online` never supersedes a load that is running; a manual press does
  const started = startWeatherRetry(weatherUi, Date.now(), { ignorePause });
  if (started === weatherUi) return;
  // Automatic only; read before the first render (a render recreates the tile): where the focus is as the attempt starts decides whether
  // the `gone` outcome moves it to the hint tile.
  const focusWasOnWeatherTile = automatic && document.activeElement instanceof Element && document.activeElement.closest(".weather-tile") !== null;
  weatherUi = started;
  clearTimeout(weatherRetryTimer);
  const token = ++weatherRetryToken;
  weatherGeneration += 1; // supersedes a boot load that is still in flight (a failed city read leaves one running)
  const generation = weatherGeneration;
  weatherLoadInFlight = true; // the pressed or automatic attempt owns the shared flag now (a superseded load does not clear it)
  const silentStart = automatic && shown?.status === "ready";
  if (!silentStart) renderFavorites();

  let result = null;
  let outcome;
  try {
    result = await withTimeout(weatherService.initialize());
    outcome = weatherRetryOutcome(result);
  } catch (error) {
    outcome = { failed: weatherErrorMessage(error) };
  }
  endWeatherLoad(generation);
  if (token !== weatherRetryToken || generation !== weatherGeneration) return;

  if (outcome === "gone") {
    // The city was removed elsewhere: the hint tile takes the metric cells; nothing is announced.
    weatherUi = resetWeatherRetry(weatherUi);
    weatherRetryToken += 1;
    weatherResult = result;
    weatherLocation = null;
    weatherLocationError = "";
    clearTimeout(weatherRetryTimer);
    if (!automatic && !desktopStatusPersistent) showDesktopStatus(""); // a failure text of an earlier attempt would now contradict the hint tile
    syncWeatherDialogCity(); // an open Edit weather dialog follows the city that is gone (decision 4)
    weatherOnlineMemory = null; // the memory is cleared in every outcome that is still current; after this one nothing is due
    renderFavorites();
    const active = document.activeElement;
    if ((!automatic || focusWasOnWeatherTile) && (!active || active === document.body)) favoritesRoot?.querySelector(HINT_TILE_SELECTOR)?.focus();
    return;
  }

  const failed = typeof outcome === "object";
  weatherUi = finishWeatherRetry(weatherUi, Date.now(), !failed);
  // The service's own answer replaces the result, except that a failed read never downgrades a tile that still has data
  // (a stale one, or a ready one that an automatic attempt could not refresh).
  const downgrade = Boolean(failed && result?.status === "error" && weatherResult?.data);
  const replaced = Boolean(result) && !downgrade;
  if (replaced) {
    weatherResult = result;
    if (result.location) {
      weatherLocation = result.location;
      weatherLocationError = "";
    }
  }
  if (!failed) weatherLocationError = "";
  if (replaced) syncWeatherDialogCity(); // an open Edit weather dialog follows the city this attempt applied (decision 4)
  if (!silentStart || replaced) renderFavorites(); // a ready tile that an attempt did not change is not redrawn

  if (failed) {
    if (!automatic) {
      if (desktopStatusPersistent) {
        announce(outcome.failed); // the ensure message keeps the status line; the failure is spoken once
      } else {
        showDesktopStatus(""); // clear first so an identical text is announced again
        showDesktopStatus(outcome.failed);
      }
    }
    clearTimeout(weatherRetryTimer);
    weatherRetryTimer = setTimeout(endWeatherRetryCooldown, Math.max(0, weatherUi.retry.availableAt - Date.now()) + 10);
  } else if (!automatic) {
    if (!desktopStatusPersistent) showDesktopStatus(""); // an earlier failure text would now contradict the tiles
    announce("Weather updated");
  }
  replayRememberedOnline(generation);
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
  if (onboardingWizardRoot) onSyncChanged();
  if (arrivalMessageWaits) showArrivalMessage();
}

// An `online` that arrives while the load at open or an attempt is in flight is remembered (one value, the current generation) BEFORE retryWeather is
// asked, because retryWeather leaves at two different lines for the two (the load at open at `!due`, an attempt at the in-flight line): one place covers
// both. The end of that load or attempt replays it once (replayRememberedOnline). An `online` with nothing in flight starts the attempt as before.
function onBrowserOnline() {
  if (document.visibilityState !== "visible") return;
  if (weatherTileShownNow()) weatherOnlineMemory = rememberOnline(weatherOnlineMemory, { loadInFlight: weatherLoadInFlight, generation: weatherGeneration });
  void retryWeather({ automatic: true, ignorePause: true });
}

// The end of the pause is silent: the existing retry nodes are updated in place (no re-render, so the focused node
// is not recreated and a screen reader does not announce the control again). Edit buttons are never touched.
function endWeatherRetryCooldown() {
  if (weatherRetryPhase(weatherUi, Date.now()) === "retrying") return;
  for (const tile of favoritesRoot?.querySelectorAll('.weather-tile--retry[data-retry="cooldown"]') ?? []) {
    tile.dataset.retry = "ready";
    tile.removeAttribute("aria-disabled");
  }
}

// D15: a city request that has not finished after CITY_REQUEST_TIMEOUT_MS is treated as failed; a later result is ignored.
function withTimeout(promise) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new WeatherApiError("Request timed out", { kind: "timeout" })),
      CITY_REQUEST_TIMEOUT_MS
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function changeCity(run, { onSuccess = null } = {}) {
  if (cityAttempt) cityAttempt.stale = true; // a new attempt supersedes the previous one
  const attempt = { stale: false };
  cityAttempt = attempt;
  const isStale = () => attempt.stale;
  weatherBusy = true;
  weatherChanging = true;
  // Cancel the debounce and any in-flight suggestion request and empty the list: nothing rebuilds the form now.
  activeCityForm?.cancelPending();
  weatherUi = hideSuggestions(weatherUi);
  activeCityForm?.renderSuggestions();
  cityModalError = "";
  if (onboardingWizardRoot) syncOnboardingWizardUi();
  else syncCityModal();
  renderFavorites();
  void (async () => {
    let ok = false;
    try {
      const result = await withTimeout(run(isStale));
      if (cityAttempt !== attempt) return; // superseded or torn down
      // Only a successful change makes an earlier in-flight boot load stale; a failed one leaves it valid.
      weatherGeneration += 1;
      weatherResult = result;
      weatherLocation = weatherResult.location ?? weatherLocation;
      weatherLocationError = ""; // a successful selection clears an earlier read error
      weatherRetryToken += 1; // a late retry result belongs to the old city
      weatherUi = resetWeatherRetry(weatherUi);
      weatherLoadInFlight = false; // the change superseded an open load or attempt: its answer is applied, a late answer of the old one does not touch the flag
      clearTimeout(weatherRetryTimer);
      ok = true;
    } catch (error) {
      if (cityAttempt !== attempt) return;
      attempt.stale = true; // a timeout: a result that arrives later is dropped by the service
      cityModalError = weatherErrorMessage(error);
      cityModalErrorInvalid = error?.details?.kind === "notFound"; // a WeatherApiError keeps its kind in details; only an error about the typed city is invalid
    } finally {
      // Only the newest attempt owns the busy state and the UI. An attempt that was superseded or whose modal was torn
      // down (hideCityModal marks it stale and clears the busy state itself) leaves silently.
      if (cityAttempt !== attempt) return;
      cityAttempt = null;
      weatherBusy = false;
      weatherChanging = false;
      renderFavorites();
      if (ok) {
        if (onSuccess) onSuccess();
        else finishCityChange();
      } else {
        if (onboardingWizardRoot) syncOnboardingWizardUi();
        else syncCityModal();
        (cityModalRoot ?? onboardingWizardRoot)?.querySelector(CITY_INPUT_SELECTOR)?.focus();
        if (onboardingWizardRoot) showWizardError();
      }
    }
  })();
}
