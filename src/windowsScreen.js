// The host of the windows (link, weather, confirmations), the click guard after a close and the reveal of an added link (docs/windows-grid-actions.md).
import { readColor } from "./colorValue.js";
import { createConfirmWindow, createGridPair } from "./confirmWindows.js";
import { closeDialog, openDialog } from "./desktopUiState.js";
import { extractImageBackgroundColor, fallbackColorForDomain } from "./favoriteColor.js";
import { getFavoriteIconModel } from "./favoriteIcon.js";
import { toEmoji } from "./favoritesShared.js";
import { readPicture } from "./iconPicture.js";
import { createIconNode } from "./icons.js";
import { createLinkWindow, SIZES, startWriting } from "./linkWindow.js";
import { commonSize } from "./sizeForAll.js";
import { createWeatherWindow } from "./weatherWindow.js";
import { weatherMetricKey } from "./widgetsShared.js";
import {
  createNode, createTileStage, createWindowShell, createWindowText
} from "./windowShell.js";

export const ADD_TILE_SELECTOR = '[data-widget-id="chrome:add"]';
export const DIALOG_BACKDROP_GUARD_MS = 300; // the backdrop ignores clicks this long after a dialog opens

export function createWindowsScreen(deps) {
  const {
    favoritesRoot, gridBar, rootPx, showDesktopStatus, ensureFailureShown, announce, hideTooltip, iconPictures, iconSources,
    widgetsService, weatherService, gridState, setGridState, desktopUi, setDesktopUi, busy, editTileId, openedAsOptions, itemById, resetGrid,
    currentColumns, renderFavorites, refreshDeskOnReturn, runDesktopMutation, focusedWidgetId, scheduleDeferredDeskRefresh,
    closeAddMenu, focusWidgetTarget, prefersReducedMotion,
    getDefaultFaviconChecker, isPictureMissing, createFavoriteIconNode, createFavoriteTile, displayedSize, loadBrowserImage, decodePicture,
    createBrowserCanvas, PICTURE_COPY, HIDE_COPY, metricName,
    effectiveWeatherResult, knownCity, createWeatherMetricTile, createCityHintTile, scheduleCityMessage, cityWindowStep, settingsWindowStep,
    tidyCopy, tidyButton, sizeForAllButton, windowRows, drawnFills, copyDrawnIcon, syncSizeForAllDialog, confirmTidy,
    confirmDeleteFavorite, hideWeatherMetric
  } = deps;

  // The second click of a double click on a button of the wizard or of a window arrives after the node is gone (or the step has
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

  const PICTURE_SLOW_READ_MS = 300; // decision 2: the button names the wait only when it is long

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

  // The label of an option: the slot of its eye, if it has one, and its text, one unit. `eye` is the mark of a chip (docs/grid-lines.md decisions 4 and 11), shared by the chips of `On tile` and the switch
  // `Grid lines`: both eyes are in the slot and the style shows one of them.
  function createOptionLabel(text, kind) {
    const chip = kind === "eye";
    const eye = { eyeOpen: "eye", eyeClosed: "eyeOff" }[kind]; // a segment with one eye (City name)
    const content = createNode("i", "segmented__content");
    if (kind) {
      const mark = createNode("i", chip ? "chip__glyph" : "segmented__eye");
      mark.setAttribute("aria-hidden", "true");
      if (chip) mark.append(createIconNode("eye", { size: 16 }), createIconNode("eyeOff", { size: 16 }));
      if (eye) mark.append(createIconNode(eye, { size: 16 }));
      content.appendChild(mark);
    }
    content.appendChild(createNode("span", null, text));
    const label = createNode("b", chip ? "segmented__label segmented__label--eye" : eye ? "segmented__label segmented__label--one-eye" : "segmented__label");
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

  // docs/emoji-icon.md decision 2: the hint names the keys of the user's own system.
  function emojiPickerHint() {
    const platform = navigator.userAgentData?.platform;
    if (platform === "macOS") return "Press Control + Command + Space to pick one.";
    if (platform === "Windows") return "Press Windows + period to pick one.";
    return "Type or paste one emoji.";
  }

  let colorPick = null; // the open screen picker of the link window: its AbortController

  function createColorButton(className, name, icon) {
    const button = createNode("button", "icon-button");
    button.classList.add("color-button", className);
    button.type = "button";
    button.setAttribute("aria-label", name);
    button.title = name; // the tooltip layer of the page serves the grid only
    button.append(createIconNode(icon));
    return button;
  }

  function readSize(value) {
    const match = /^([12])x([12])$/.exec(String(value ?? ""));
    return match ? { w: Number(match[1]), h: Number(match[2]) } : null;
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
    const item = gridState()?.items.find((entry) => entry.id === id);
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
        setGridState(result.state);
        renderFavorites();
      } else if (result.outcome === "changed" && document.visibilityState === "visible") {
        void refreshDeskOnReturn();
      }
    } catch {
      // Auto-accent is best-effort; a canvas/CORS failure keeps the fallback accent
      // and must never disturb the displayed icon.
    }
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

  let desktopDialogRoot = null;
  let desktopShell = null; // of the open window, if its kind has one
  let linkWindow = null; // the open Add link or Edit link window (docs/link-window.md)
  let weatherWindow = null; // the open Edit weather window (docs/weather-window.md)
  let desktopDialogOpener = null; // { id, badge } of the tile or − badge that opened the dialog, looked up again at close
  let desktopDialogOpenedAt = 0;

  // The window of Add link (`item` null) and Edit link: what it cannot know is handed to it.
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
        announce: (text) => announce(text, { inWindow: true }),
        segmented: createSegmentedControl,
        toggles: createToggleGroup,
        items: () => gridState()?.items ?? [],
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

  // A tile made for a stage: only its look stays, nothing that names it, opens it, describes it or greys it out.
  function cleanTileCopy(tile, size) {
    for (const node of tile.querySelectorAll("[id]")) node.removeAttribute("id");
    for (const key of Object.keys(tile.dataset)) if (!/^(fill|tileText|textAlign|weatherTone|stale|retry)$/.test(key)) delete tile.dataset[key];
    for (const name of ["title", "role", "tabindex", "aria-label", "aria-describedby", "aria-disabled", "aria-busy"]) tile.removeAttribute(name);
    tile.disabled = false;
    tile.dataset.w = String(size.w);
    tile.dataset.h = String(size.h);
    return tile;
  }

  // The tile of the stage: the one of the grid. `chosen`: the file of sourcesWith.
  function createStageTile(link, size, icon, chosen) {
    const sources = sourcesWith(chosen);
    return cleanTileCopy(createFavoriteTile(link, size, icon ?? createFavoriteIconNode(getFavoriteIconModel(link, sources), link)), size);
  }

  // The window of Edit weather: what it cannot know is handed to it.
  function openWeatherWindow(root, item) {
    weatherWindow = createWeatherWindow({
      item,
      root,
      deps: {
        title: metricName(item.id),
        size: displayedSize(item),
        drawTile: ({ w, h, ...choices }) => createStageMetric({ ...item, ...choices }, { w, h }),
        city: () => knownCity()?.name ?? "",
        hint: () => effectiveWeatherResult()?.status === "no-location",
        segmented: createSegmentedControl,
        writing: (screen, button, text) => startWriting(root, screen, button, text),
        close: closeDesktopDialog,
        save: (input) => saveWeather(root, item, input)
      }
    });
    desktopShell = weatherWindow.shell;
    return weatherWindow.step;
  }

  // { ok, message, gone }: after a stored write the window is closed here; no message: the page was busy with another write.
  async function saveWeather(root, item, input) {
    let message = "";
    const ok = await runDesktopMutation(
      (columns) => widgetsService.updateWeatherMetric(item.id, input, { columns }),
      { renderPending: false, onFailure: (text) => { message = text; } }
    );
    if (message) renderFavorites(); // a render during the write has left the tiles disabled
    const gone = !root.isConnected; // the gone-tile recovery of the write has closed the window already
    if (ok) closeDesktopDialog({ reveal: true });
    return { ok, message, gone };
  }

  // { ok: true, id } | { ok: false, message, field } | { ok: false, gone: true }
  async function saveLink(root, item, payload) {
    const previousIds = new Set((gridState()?.items ?? []).map((entry) => entry.id));
    let failure = null;
    const ok = await runDesktopMutation(
      (columns) => (item ? widgetsService.updateFavorite(item.id, payload, { columns }) : widgetsService.addFavorite(payload, { columns })),
      { renderPending: false, onFailure: (message, field) => { failure = { ok: false, message, field }; } }
    );
    if (failure) renderFavorites(); // a render during the write (a resize, a weather answer) has left the tiles disabled
    if (!ok) return failure ?? { ok: false, gone: !root.isConnected };
    // A new link is the LAST favorite the stored result has and the state before did not.
    const added = gridState()?.items.findLast((entry) => entry.type === "favorite" && !previousIds.has(entry.id));
    return { ok: true, id: item?.id ?? added?.id };
  }

  function finishLinkSave(item, id) {
    const healed = gridState()?.items.some((entry) => entry.id === editTileId()); // not after a failed heal: the alert speaks
    if (item || healed) announce(item ? "Link saved" : "Link added");
    closeDesktopDialog({ reveal: Boolean(item) });
    void refreshAutoAccent(id); // reads the icon only for a link whose colour is Auto
    if (!item && id && healed) revealAddedTile(id);
  }

  // A weather tile for a stage, as the grid shows it outside edit mode; `Set a city` stands for it while there is no city.
  function createStageMetric(item, size) {
    const view = weatherService ? effectiveWeatherResult() : undefined;
    return cleanTileCopy(view?.status === "no-location" ? createCityHintTile(size, item, false) : createWeatherMetricTile(item, size, view, false), size);
  }

  function stageOf(tile, size) {
    const stage = createTileStage();
    stage.show(tile, size);
    return stage;
  }

  function openConfirm(root, confirm) {
    const { shell, step } = createConfirmWindow(root, confirm, { onClose: () => closeDesktopDialog(), isBusy: () => busy() });
    desktopShell = shell;
    return step;
  }

  // One branch per dialog kind (desktopUiState DIALOG_KINDS); a window of the shell gives its first step back. Strings only through text nodes.
  function buildDialogContent(root, dialog) {
    switch (dialog.kind) {
      case "add-link":
        openLinkWindow(root, null);
        break;
      case "edit-link": {
        const item = itemById(dialog.id);
        if (item?.type !== "favorite") throw new Error("Link not found");
        openLinkWindow(root, item);
        break;
      }
      case "confirm-delete": {
        const item = itemById(dialog.id);
        if (item?.type !== "favorite") throw new Error("Link not found");
        const size = displayedSize(item);
        return openConfirm(root, {
          title: "Delete link?",
          picture: stageOf(createStageTile(item, size, copyDrawnIcon(item)), size),
          parts: [createNode("p", "confirm__name", item.label.trim() || item.domain), createWindowText("This deletes the link from your grid.")],
          action: "delete",
          words: ["Delete", "Deleting\u2026"],
          danger: true,
          run: () => confirmDeleteFavorite(item.id)
        });
      }
      case "confirm-reset-grid":
        return openConfirm(root, {
          title: "Reset grid?",
          parts: [createWindowText("Your links and their pictures will be removed.")],
          action: "reset-grid",
          words: ["Reset grid", "Resetting\u2026"],
          danger: true,
          run: resetGrid
        });
      case "confirm-tidy": {
        const { picture, draw } = createGridPair(() => ({ items: gridState().items, columns: currentColumns(), rows: windowRows(), fills: drawnFills() }));
        const parts = tidyCopy().map((text) => createWindowText(text));
        return openConfirm(root, {
          title: "Tidy up the grid?",
          picture,
          parts,
          action: "tidy",
          words: ["Tidy up", "Tidying up\u2026"],
          sync() {
            draw();
            // The line about a narrow window; an empty one adds nothing to the description.
            parts[2].hidden = currentColumns() >= 12;
            parts[2].textContent = parts[2].hidden ? "" : tidyCopy()[2];
          },
          run: () => confirmTidy()
        });
      }
      case "confirm-size-for-all": {
        const texts = createNode("div", "size-for-all__texts");
        for (const [value] of SIZES) {
          const text = createWindowText("");
          text.classList.add("size-for-all__text");
          text.dataset.size = value;
          texts.append(text);
        }
        const stage = createNode("div", "size-stage"); // only a picture (docs/size-for-all.md decision 4)
        stage.inert = true;
        stage.setAttribute("aria-hidden", "true");
        const { w, h } = commonSize(gridState().items, currentColumns());
        const sizes = createSegmentedControl("size", SIZES, `${w}x${h}`);
        sizes.setAttribute("aria-label", "Size");
        sizes.addEventListener("change", () => syncSizeForAllDialog(root, true));
        const marked = () => sizes.querySelector(":checked");
        return openConfirm(root, {
          title: "Size for all tiles",
          parts: [stage, sizes, texts],
          texts: [], // the caption of the marked size, see syncSizeForAllDialog
          action: "size-for-all",
          words: ["Change sizes", "Changing\u2026"],
          focus: marked,
          sync: () => syncSizeForAllDialog(root),
          run: () => confirmTidy(readSize(marked().value))
        });
      }
      case "city":
      case "settings":
        desktopShell = createWindowShell(root, { onClose: () => closeDesktopDialog(), isBusy: () => busy(), movable: true, wide: dialog.kind === "settings" ? "nav" : null });
        return dialog.kind === "city" ? cityWindowStep() : settingsWindowStep();
      case "confirm-hide-weather": {
        const item = itemById(dialog.id);
        if (item?.type !== "weather-metric" || item.enabled !== true) throw new Error("Weather tile not found");
        const size = displayedSize(item);
        return openConfirm(root, {
          title: HIDE_COPY[weatherMetricKey(item.id)].title,
          picture: stageOf(createStageMetric(item, size), size),
          parts: [createWindowText("This hides the tile from your grid. You can add it again from Add.")],
          action: "hide",
          words: ["Hide", "Hiding\u2026"],
          run: () => hideWeatherMetric(item.id)
        });
      }
      case "edit-weather": {
        const item = itemById(dialog.id);
        if (item?.type !== "weather-metric" || item.enabled !== true) throw new Error("Weather tile not found");
        return openWeatherWindow(root, item);
      }
      default:
        throw new Error(`Unknown dialog: ${dialog.kind}`);
    }
  }

  // This tab has learned of a city, or of none: an open window follows.
  function syncCityShown() {
    desktopShell?.update();
  }

  // The second click of a double click on a backdrop does not close.
  function ignoreSecondClick(backdrop) {
    backdrop.addEventListener("click", (event) => { if (event.detail > 1) event.stopImmediatePropagation(); }, true);
  }

  // `opener`: { id, badge } of the control to refocus at close (a tile or its − badge), looked up again at close time.
  function openDesktopDialog(dialog, { opener = focusedWidgetId() } = {}) {
    if (!favoritesRoot || desktopDialogRoot) return false;
    closeAddMenu();
    // docs/app-settings.md decision 7: the settings window and the city window leave the message of a failed start in place
    if (!["city", "settings"].includes(dialog.kind) || !ensureFailureShown()) showDesktopStatus("");
    desktopDialogOpener = opener ?? null;
    setDesktopUi(openDialog(desktopUi(), dialog));
    const root = createNode("div", "desktop-dialog");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "desktop-dialog-title");
    root.dataset.dialog = dialog.kind;
    let step;
    try {
      step = buildDialogContent(root, dialog);
    } catch (error) {
      setDesktopUi(closeDialog(desktopUi()));
      desktopDialogOpener = null;
      throw error;
    }
    const live = createNode("p", "sr-only"); // for `announce`: it is in the window before its text
    live.dataset.live = "";
    live.setAttribute("role", "status");
    root.prepend(live);
    if (dialog.kind === "confirm-reset-grid") quietUnreadableAlert();
    const backdrop = createNode("div", "desktop-backdrop");
    backdrop.addEventListener("click", () => {
      if (Date.now() - desktopDialogOpenedAt < DIALOG_BACKDROP_GUARD_MS || busy()) return;
      desktopShell.outside();
    });
    // docs/tidy-up.md decision 9, docs/app-settings.md decision 7: the second click of a slow double click on the opener can land on the backdrop; the shell guards its own steps
    ignoreSecondClick(backdrop);
    // The second press of a double click on whatever opened the dialog can land on a part of it that is not a control and would move the focus to body: in the
    // first 300 ms its default is cancelled, so the focus stays where this function put it (docs/backlog-closeout.md decision 11). Clicks and presses on
    // controls are not touched. The same while a window writes (docs/confirmations.md decision 9). A press on the backdrop never takes the focus
    // (docs/movable-windows.md decision 9).
    const keepFocus = (event) => {
      if (!busy() && Date.now() - desktopDialogOpenedAt >= DIALOG_BACKDROP_GUARD_MS) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target && !target.closest("input, button, label, select, textarea, a")) event.preventDefault();
    };
    backdrop.addEventListener("mousedown", (event) => event.preventDefault());
    root.addEventListener("mousedown", keepFocus);
    desktopDialogRoot = root;
    desktopDialogOpenedAt = Date.now();
    hideTooltip();
    favoritesRoot.inert = true;
    gridBar.inert = true;
    document.body.append(backdrop, root);
    if (linkWindow) linkWindow.focus();
    else desktopShell.open(step); // it puts the focus itself
    return true;
  }

  // `restoreFocusTo`: a widget id, an { id, badge } target, a list of those (first present wins), or null for none.
  // A weather dialog falls back to its metric's tile (the hint that opened it is gone once a city is set), Edit weather then to
  // `Set a city` and `Edit grid` (docs/weather-window.md decision 7).
  // docs/layers-low-window.md decision 7: a close never scrolls the page by itself. `reveal: false` (the ×, Escape, backdrop, a failed
  // write, the close after Add link) focuses the target with preventScroll; `reveal: true` (after a successful write that can move or
  // remove the target: Save, Delete, Hide, a gone-link recovery) also brings the target in by the nearest edge when it is not safely inside.
  function closeDesktopDialog({ restoreFocusTo = desktopDialogOpener, reveal = false } = {}) {
    colorPick?.abort();
    const fallback = [desktopUi().dialog?.id ?? null, desktopUi().dialog?.kind === "city" ? editTileId() : null]; // the metric of Set a city may be gone by the save (docs/city-modal-focus-copy.md decision 1)
    if (desktopUi().dialog?.kind === "edit-weather") fallback.push("weather:hint", editTileId());
    const panelButton = { "confirm-tidy": tidyButton(), "confirm-size-for-all": sizeForAllButton() }[desktopUi().dialog?.kind]; // the one that opened a confirm of the panel
    const wasOpen = desktopDialogRoot !== null;
    const tooltip = desktopUi().dialog?.kind === "city"; // Set a city says its name again after a close from the keyboard (docs/typography-copy.md decision 6)
    if (linkWindow) linkWindow.dispose(); // its shell too
    else desktopShell?.dispose();
    desktopShell = null;
    linkWindow = null;
    weatherWindow = null;
    document.querySelectorAll(".desktop-dialog, .desktop-backdrop").forEach((node) => node.remove());
    desktopDialogRoot = null;
    if (favoritesRoot) favoritesRoot.inert = false;
    gridBar.inert = false;
    setDesktopUi(closeDialog(desktopUi()));
    desktopDialogOpener = null;
    if (panelButton) {
      panelButton.focus({ preventScroll: true });
    }
    if (wasOpen) {
      armPostCloseClickGuard();
      if (openedAsOptions() && location.search) history.replaceState(history.state, "", location.pathname); // a reload does not open the window again
      // Without the tile (an unreadable grid) the focus goes to the button of that screen; the tile, when there is one, takes it below.
      favoritesRoot?.querySelector('[data-grid-action="reset"]')?.focus({ preventScroll: true });
    }
    if (restoreFocusTo) focusWidgetTarget([restoreFocusTo, fallback].flat(), { preventScroll: true, reveal, tooltip });
    scheduleCityMessage();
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

  return {
    armPostCloseClickGuard,
    postCloseGuardActive,
    clearPostCloseClickGuard,
    createOptionLabel,
    readSize,
    refreshAutoAccent,
    applyJustAdded,
    isSafelyInsideWindow,
    cleanTileCopy,
    createStageTile,
    syncCityShown,
    openDesktopDialog,
    closeDesktopDialog,
    dialogRoot: () => desktopDialogRoot,
    dialogShell: () => desktopShell,
    syncWeatherWindow: () => weatherWindow?.sync(),
    openColorPick: () => colorPick,
    dialogOpener: () => desktopDialogOpener
  };
}
