// The panel of edit mode (Tidy up, Size for all, the grid lines), the confirmed delete of a link, the hide and the return of a weather tile (docs/windows-grid-actions.md).
import { isTidy, viewportRows } from "./desktopLayout.js";
import { commonSize, sampleTiles, sizeForAllText } from "./sizeForAll.js";
import { NEWER_WIDGETS_MESSAGE, weatherMetricKey } from "./widgetsShared.js";
import { INVALID_WIDGETS_MESSAGE } from "./widgetsStore.js";
import { createNode } from "./windowShell.js";

export function createGridActionsScreen(deps) {
  const {
    favoritesRoot, showDesktopStatus, announce, writeActionRoom, widgetsService, weatherService, gridState, busy, desktopUi, editTileId,
    currentColumns, viewportWidth, applyGridMetrics, placeTile, renderFavorites, runDesktopMutation, focusWidgetTarget, neighborTargets,
    noteReReadState, markRowOffsetStale, pageRowOffset, setPageRowOffset, offsetWindow, windowKey, scheduleCityMessage,
    createIconButton, createFavoriteLetterNode, createFavoriteTile, createCityHintTile, createWeatherMetricTile, effectiveWeatherResult,
    currentLocation, HIDE_COPY, openDesktopDialog, closeDesktopDialog, armPostCloseClickGuard, createOptionLabel, readSize, cleanTileCopy,
    dialogRoot, dialogOpener
  } = deps;

  const gridActions = document.querySelector("#grid-actions");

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
    const tiles = sampleTiles(gridState().items, columns, !noCity)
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
      const { same, name, text, told } = sizeForAllText(gridState().items, readSize(node.dataset.size), place);
      node.replaceChildren(...(name ? [createNode("b", null, name), ` ${text}`] : [text]));
      const on = node.dataset.size === marked.value;
      node.toggleAttribute("data-off", !on);
      if (!on) {
        node.removeAttribute("id");
        continue;
      }
      node.id = "size-for-all-text";
      root.setAttribute("aria-describedby", node.id);
      if (!busy()) change.disabled = same; // a button that works keeps the focus
      if (spoken && told) announce(told);
    }
    if (held && change.disabled) marked.focus({ preventScroll: true }); // docs/size-for-all.md decision 3
  }

  function pressSizeForAll() {
    if (busy() || dialogRoot() || !gridState()) return;
    if (commonSize(gridState().items, currentColumns())) openDesktopDialog({ kind: "confirm-size-for-all" }, { opener: null });
    else showDesktopStatus("There are no links or weather tiles on the grid.", { tone: "info" });
  }

  function pressTidy() {
    if (busy() || dialogRoot() || !gridState()) return;
    if (!isTidy(gridState().items, currentColumns(), windowRows())) {
      openDesktopDialog({ kind: "confirm-tidy" }, { opener: null });
      return;
    }
    markRowOffsetStale();
    renderFavorites();
    if (tidyStrip) {
      tidyStrip.until = performance.now() + TIDY_STRIP_MS;
      announce(ALREADY_TIDY_MESSAGE);
    } else showDesktopStatus(ALREADY_TIDY_MESSAGE, { tone: "info" });
  }

  // `size`: the one of `Size for all…`; without it the tiles keep theirs.
  async function confirmTidy(size = null) {
    if (busy()) return;
    let result = null;
    const held = { row: pageRowOffset(), at: offsetWindow() }; // before the write: a resize meanwhile must not take the place of the window of the tidy
    const ok = await runDesktopMutation(async (columns) => {
      result = await widgetsService.tidy({ columns, viewportRows: windowRows(), size });
      Object.assign(held, { undo: result.undo, resized: result.resized, button: size ? sizeForAllButton : tidyButton });
      markRowOffsetStale();
      return result.state;
    });
    if (dialogRoot()) closeDesktopDialog(); // a failed heal has closed it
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
    if (busy() || !tidyStrip) return;
    const held = tidyStrip;
    armPostCloseClickGuard();
    let outcome = "";
    const ok = await runDesktopMutation(async (columns) => {
      const result = await widgetsService.undoTidy(held.undo, { columns });
      outcome = result.outcome;
      if (outcome === "changed") noteReReadState(result.state);
      else if (held.at === windowKey()) setPageRowOffset(held.row);
      else markRowOffsetStale();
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
    const rests = desktopUi().drag || dialogRoot() || gridStrip.matches(":hover, :focus-within");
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
    if (desktopUi().editMode) button.focus({ preventScroll: true });
    else focusWidgetTarget([editTileId()], { preventScroll: true });
  }

  // Delete confirm (spec § Write failures: a failure is reported in the page-level status line; the favorite stays).
  async function confirmDeleteFavorite(id) {
    if (busy()) return;
    const next = neighborTargets(id);
    const opener = dialogOpener();
    const ok = await runDesktopMutation((columns) => widgetsService.deleteFavorite(id, { columns }));
    if (!dialogRoot()) return; // closed meanwhile
    closeDesktopDialog({ restoreFocusTo: ok ? next : opener, reveal: ok });
    if (ok) announce("Link deleted");
  }

  // Hide confirm (spec § Hide confirm contract): the − on a weather tile (or on the hint, which stands for its metric) opens the
  // dialog; Hide runs this. The neighbour is read when Hide is pressed, from the opener's − badge (for the hint it is the hint tile).
  async function hideWeatherMetric(metricId) {
    if (busy()) return;
    const badge = favoritesRoot?.querySelector(`[data-remove-for="${CSS.escape(metricId)}"]`);
    const next = neighborTargets(badge?.previousElementSibling?.dataset.widgetId ?? metricId);
    const opener = dialogOpener();
    const ok = await runDesktopMutation((columns) => widgetsService.updateWeatherMetric(metricId, { enabled: false }, { columns }));
    if (!dialogRoot()) return; // closed meanwhile
    closeDesktopDialog({ restoreFocusTo: ok ? next : opener, reveal: ok });
    if (ok) announce(HIDE_COPY[weatherMetricKey(metricId)].done);
  }

  // Add menu → a hidden metric: restored at the first free block for its size, then focused (or the hint standing for it).
  async function restoreWeatherMetric(metricId) {
    const ok = await runDesktopMutation((columns) => widgetsService.updateWeatherMetric(metricId, { enabled: true }, { columns }));
    const hint = favoritesRoot?.querySelector('[data-widget-id="weather:hint"]');
    focusWidgetTarget(ok ? [metricId, hint?.dataset.metricId === metricId ? "weather:hint" : null, "chrome:add"] : "chrome:add");
  }

  return {
    windowRows,
    drawnFills,
    copyDrawnIcon,
    syncSizeForAllDialog,
    confirmTidy,
    confirmDeleteFavorite,
    hideWeatherMetric,
    restoreWeatherMetric,
    endTidyStrip,
    TIDY_COPY,
    tidyStripShown: () => Boolean(tidyStrip),
    tidyButton,
    sizeForAllButton,
    panel: gridActions
  };
}
