// The wizard of the first run and the grid that Chrome Sync brings while it is open (the screen `firstRun` of docs/newtab-state-map.md,
// docs/first-run-screen.md). newtab.js hands in the stores, the services, the root of the grid and what the screen asks of other screens.

import { cityLabel, createCityPicker } from "./cityPicker.js";
import { shouldShowOnboardingWizard } from "./cityPrompt.js";
import { viewportRows } from "./desktopLayout.js";
import { FAVICON_SIZE, getFaviconUrl, getFavoriteLetter } from "./favoriteIcon.js";
import { createGridPreview } from "./gridPreview.js";
import { createIconNode } from "./icons.js";
import { ONBOARDING_STARTER_LINKS } from "./onboardingStarters.js";
import { ONBOARDING_SYNCED_KEY, markOnboardingSynced } from "./onboardingStore.js";
import { ARRIVAL_RECHECK_MS, ARRIVAL_WAIT_MS, arrivalDecision, hasLinks, snapshotArea } from "./onboardingSync.js";
import {
  ONBOARDING_FINISH_ERRORS,
  checkedStarterInputs,
  defaultStarterChecks,
  onboardingFinishErrorForAddFailure
} from "./onboardingWizard.js";
import { weatherErrorMessage } from "./weatherApi.js";
import { createWeatherLocationStore } from "./weatherStore.js";
import { weatherMetricKey } from "./widgetsShared.js";
import { WIDGETS_META_KEY, createWidgetsStore, inspectWidgetsMeta } from "./widgetsStore.js";
import { createNode, createWindowActions, createWindowButton, createWindowShell } from "./windowShell.js";

export function createFirstRunScreen(deps) {
  const {
    weatherPromptStore, onboardingStore, iconPictures, weatherService, widgetsService, syncStorageArea, faviconBaseUrl, root: favoritesRoot,
    metricLabels: METRIC_LABELS, revealDesk, focusGridContainer, scheduleDeferredDeskRefresh, leaveEditModeAfterFailedHeal,
    showLayoutRestoreFailure, healClearedDesk, viewportWidth, currentColumns, renderFavorites, setFavoritesBusy, startFavoritesAction,
    syncPageMoment, takeStoredDesk, setGridState, markRowOffsetStale, showDesktopStatus, hideTooltip, createChromeTile,
    attachDefaultFaviconCheck, effectiveWeatherResult, createWeatherMetricTile, knownCity, storeCity, cancelCityAttempt, cityRead,
    storedLocation, openCityBlock, setCityBlock, cleanTileCopy, createStageTile, armPostCloseClickGuard, clearPostCloseClickGuard,
    refreshAutoAccent, closeAddMenu, focusAfterRenderWithoutScroll, refreshTheme
  } = deps;
  let onboardingWizardShownThisLoad = false;
  let onboardingWizardRoot = null;
  let onboardingWizardHadFocus = false;
  let wizardShell = null;
  let wizardWorks = null; // ends the work that holds the wizard
  let wizardStepAt = 0; // when it was opened or its step was changed
  /** @type {boolean[]} */
  let onboardingStarterChecks = defaultStarterChecks();
  // True only after a successful addFavorites call with at least one link (a retry after a flag-write failure must not add the links again);
  // a zero-link Finish never sets it, its call is an idempotent layout no-op the second time.
  let onboardingStartersCommitted = false;
  let onboardingFlagWriteFailedOnce = false;

  // Live-state inputs for onboardingWizardPossible / shouldShowOnboardingWizard (dismissal flag read separately, capped).
  function promptLiveState() {
    const items = deps.gridState()?.items ?? [];
    return {
      locationRead: cityRead(),
      hasLocation: Boolean(storedLocation()),
      anyMetricEnabled: items.some((item) => item.type === "weather-metric" && item.enabled === true),
      weatherAvailable: Boolean(weatherService && weatherPromptStore && onboardingStore),
      gridLocked: deps.gridNewer()
    };
  }

  // The one decision point of the page load, taken before the first grid render (docs/onboarding-wizard.md decision 1).
  function maybeShowOnboardingWizard(flags) {
    if (deps.openedAsOptions() || onboardingWizardRoot || deps.windowOpen() || onboardingWizardShownThisLoad) return;
    const show = shouldShowOnboardingWizard({
      ...promptLiveState(),
      ...flags,
      wizardShownThisLoad: onboardingWizardShownThisLoad
    });
    if (show) showOnboardingWizard();
  }

  const wizardFresh = () => performance.now() - wizardStepAt < deps.dialogBackdropGuardMs();

  // The stepper over the title and the state for the styles: called when a step comes or goes.
  function syncWizardStep() {
    wizardStepAt = performance.now();
    const step = String(wizardShell.depth + 1);
    onboardingWizardRoot.dataset.onboardingStep = step;
    onboardingWizardRoot.querySelector(".onboarding-wizard__progress").setAttribute("aria-label", `Step ${step} of 2`);
  }

  // `Saving…` and `Adding…`: the button works, nothing else does.
  function holdWizard(screen, button, text) {
    const card = onboardingWizardRoot.querySelector('[role="dialog"]');
    const others = [...card.querySelectorAll(".window__foot button, .starter-tile__input")].filter((control) => control !== button);
    screen.clear();
    const end = screen.busy(button, text);
    card.setAttribute("aria-busy", "true");
    for (const control of others) control.ariaDisabled = "true"; // not `disabled`: one of them may have the focus
    wizardWorks = () => {
      wizardWorks = null;
      end();
      for (const control of others) control.ariaDisabled = null;
      card.removeAttribute("aria-busy");
    };
  }

  // The picture of the grid on the left of the wide first run (docs/wide-windows.md decision 7). `icon`: of the same link, drawn before.
  function drawPreviewTile(key, size, icon) {
    if (key.startsWith("chrome:")) return cleanTileCopy(createChromeTile({ id: key, role: key.slice("chrome:".length) }), size);
    if (key.startsWith("weather:")) return createPreviewMetric(key, size);
    const link = ONBOARDING_STARTER_LINKS[Number(key.slice("starter:".length))];
    return createStageTile({ ...link, domain: new URL(link.url).hostname, id: key, iconMode: "favicon" }, size, icon); // the domain that Finish stores
  }

  // The value the grid shows now, on step 2 alone; else the icon and the name. Made as in edit mode: a picture has nothing to press, so no sign of a retry.
  function createPreviewMetric(id, size) {
    const view = wizardShell.depth && weatherService ? effectiveWeatherResult() : null;
    const known = /^(ready|stale)$/.test(view?.status);
    const tile = createWeatherMetricTile({ id }, size, known ? view : null, true); // no city: the grid draws its hint tile then, not this one
    if (!known) {
      tile.classList.add("grid-preview__metric");
      tile.replaceChildren(tile.querySelector(".weather-tile__glyph"), createNode("span", null, METRIC_LABELS[weatherMetricKey(id)]));
    }
    return cleanTileCopy(tile, size);
  }

  let wizardPreview = null;
  function showWizardPreview() {
    if (wizardShell.depth < 0) return; // the wizard goes away: its city step says once more that the city changed
    if (wizardShell.depth) wizardPreview.show(onboardingStarterChecks.flatMap((on, index) => (on ? [index] : [])));
    else wizardPreview.show([], { city: openCityBlock()?.city ? cityLabel(openCityBlock().city) : "" });
  }

  function createWizardButton(action, text, options) {
    const button = createWindowButton(text, options);
    button.dataset.onboardingAction = action;
    return button;
  }

  let wizardCityStep = null; // { screen, next } of step 1
  const cityWizardStep = {
    name: "city",
    title: "Where should we show weather?",
    build(screen) {
      const next = createWizardButton("continue", "Continue", { press: () => void continueWizard() });
      const picker = createCityPicker(screen, {
        surface: "onboarding",
        city: knownCity(),
        enter: () => openCityBlock().city && void continueWizard(),
        pick(city) {
          const inBlock = openCityBlock().node.contains(document.activeElement);
          openCityBlock().accept(city, `${cityLabel(city)}, chosen`);
          if (inBlock) next.focus({ preventScroll: true });
        },
        change() {
          next.disabled = !openCityBlock()?.city;
          showWizardPreview();
        }
      });
      setCityBlock(picker);
      next.disabled = !picker.city;
      wizardCityStep = { screen, next };
      screen.side(wizardPreview.node, { narrow: false });
      showWizardPreview();
      screen.body.append(picker.node, createNode("p", "window__note sync-note", "Already use Quiet Tab? Your grid will appear when Chrome syncs it."));
      screen.foot.append(createWindowActions(createWizardButton("skip", "Skip", { kind: "secondary", press: showStarters }), next));
      let opened = false;
      return {
        focus() {
          if (opened) return picker.input;
          opened = true;
          return null; // the address bar keeps it
        },
        update: showWizardPreview,
        leave() {
          setCityBlock(null);
          picker.destroy();
        }
      };
    }
  };

  function showStarters() {
    openCityBlock().rest();
    const active = document.activeElement;
    wizardShell.open(startersStep, { from: onboardingWizardRoot.contains(active) ? active : null });
    syncWizardStep();
  }

  // The marked city is stored, then its forecast is asked for (docs/first-run-city.md decision 8).
  async function continueWizard() {
    if (wizardWorks) return;
    const picker = openCityBlock();
    const { screen, next } = wizardCityStep;
    picker.rest();
    holdWizard(screen, next, "Saving\u2026");
    picker.save(true);
    const done = await storeCity(picker.city, { beforeSave: checkArrival }); // not over the city of a grid that is arriving (docs/new-device-onboarding.md decision 6)
    if (!done) return; // the wizard is gone
    picker.save(false);
    wizardWorks();
    if (done.failure) picker.fail(weatherErrorMessage(done.failure), onboardingWizardRoot.contains(document.activeElement) ? document.activeElement : picker.input);
    else showStarters();
  }

  function createOnboardingStarterIcon(row) {
    const letter = getFavoriteLetter({ label: row.label, domain: row.domain });
    const fallback = () => {
      const span = createNode("span", "starter-tile__icon starter-tile__icon--letter", letter);
      span.setAttribute("aria-hidden", "true"); // the checkbox has the name
      return span;
    };
    if (!faviconBaseUrl) return fallback();
    const icon = createNode("img", "starter-tile__icon");
    const url = getFaviconUrl({ baseUrl: faviconBaseUrl, pageUrl: row.url, size: FAVICON_SIZE });
    icon.alt = "";
    icon.addEventListener("error", () => icon.replaceWith(fallback()));
    const known = attachDefaultFaviconCheck(icon, url, fallback);
    if (known) return known;
    icon.src = url;
    return icon;
  }

  let wizardStartersStep = null; // { screen, back, finish, tiles } of step 2
  const startersStep = {
    name: "starters",
    title: "Add starter links",
    back: false,
    build(screen) {
      const tiles = createNode("div", "starter-tiles");
      tiles.setAttribute("role", "group");
      tiles.setAttribute("aria-label", "Starter links");
      tiles.append(...ONBOARDING_STARTER_LINKS.map((row, index) => {
        const tile = createNode("label", "starter-tile");
        const box = createNode("input", "starter-tile__input");
        box.type = "checkbox";
        box.checked = onboardingStarterChecks[index];
        box.dataset.onboardingStarterIndex = String(index);
        box.setAttribute("aria-label", `Add ${row.label} to your grid`);
        box.addEventListener("change", () => {
          onboardingStarterChecks[index] = box.checked;
          screen.clear();
          tile.scrollIntoView({ block: "nearest" }); // one that an edge of the window cut is whole after its press (docs/small-defects.md decision 1)
          showWizardPreview();
        });
        const check = createNode("span", "starter-tile__check");
        check.append(createIconNode("check", { size: 12 }));
        tile.append(box, createOnboardingStarterIcon(row), createNode("span", "starter-tile__name", row.label), check);
        return tile;
      }));
      const back = createWizardButton("back", "Back", { kind: "secondary", press: () => wizardShell.back() && syncWizardStep() });
      const finish = createWizardButton("finish", "Finish", { press: () => void finishOnboardingWizard() });
      screen.body.append(createNode("p", "window__text starter-text", "Keep the ones you want on your grid."), tiles);
      screen.foot.append(createWindowActions(back, finish));
      screen.side(wizardPreview.node, { narrow: false });
      showWizardPreview();
      wizardStartersStep = { screen, back, finish, tiles };
    }
  };

  // The links are written and the mark of the finished first run is not: a new mark would be lost silently. The group is the stop of Tab from which the arrows scroll.
  function lockStarters() {
    const { back, tiles } = wizardStartersStep;
    tiles.dataset.startersLocked = "true";
    tiles.tabIndex = 0;
    back.disabled = true;
    for (const box of tiles.querySelectorAll("input")) box.disabled = true;
  }

  // Escape and the backdrop press the main button of the step (docs/first-run-city.md decision 8).
  function pressWizard() {
    if (wizardShell.depth) void finishOnboardingWizard();
    else if (openCityBlock().city) void continueWizard();
    else showStarters();
  }

  function buildOnboardingWizard() {
    const root = createNode("div", "onboarding-wizard");
    root.id = "onboarding-wizard";
    const backdrop = createNode("div", "onboarding-wizard__backdrop");
    backdrop.dataset.onboardingBackdrop = "";
    backdrop.addEventListener("mousedown", (event) => event.preventDefault()); // the focus stays where it is
    backdrop.addEventListener("click", (event) => {
      if (event.detail < 2 && !wizardFresh() && !wizardWorks) pressWizard();
    });
    const card = createNode("div");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "onboarding-wizard-title");
    const progress = createNode("div", "onboarding-wizard__progress");
    progress.setAttribute("role", "img"); // the marks are decoration
    progress.append(createNode("span", "onboarding-wizard__pill"), createNode("span", "onboarding-wizard__pill"));
    root.append(backdrop, card);
    root.addEventListener("focusin", () => {
      onboardingWizardHadFocus = true;
    });
    wizardShell = createWindowShell(card, { close: false, above: progress, wide: "step" });
    wizardPreview = createGridPreview({ drawTile: drawPreviewTile });
    return root;
  }

  // `arrived`: the shown grid is another device's, and the next key of a person who was typing must not press a tile.
  function hideOnboardingWizard({ completed = false, arrived = false } = {}) {
    if (!onboardingWizardRoot) return;
    const focusWasInside = onboardingWizardHadFocus || onboardingWizardRoot.contains(document.activeElement);
    syncStorageArea.onChanged?.removeListener(onSyncChanged);
    wizardShell.dispose();
    wizardShell = wizardWorks = null;
    onboardingWizardRoot.remove();
    onboardingWizardRoot = null;
    wizardPreview.dispose();
    wizardPreview = null;
    arrivalWake?.();
    armPostCloseClickGuard();
    onboardingWizardHadFocus = false;
    revealDesk();
    if (favoritesRoot) favoritesRoot.inert = false;
    if (arrived) {
      if (focusWasInside) focusGridContainer({ ring: false });
    } else if (focusWasInside || completed) {
      focusAfterRenderWithoutScroll([deps.editTileSelector()]);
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
      showDesktopStatus(deps.layoutResetMessage(), { tone: "info" });
    }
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
      setGridState(await widgetsService.getState());
      // the storage may have been cleared in another tab while the wizard was open: heal it like Add link does (the starters stay)
      outcome = await healClearedDesk(deps.gridState());
      setGridState(outcome.state);
    } catch {
      // the links are saved but this tab cannot read them back: Finish goes on and the persistent "Reload this tab" message says so,
      // instead of the add error (a retry would not add anything: committed) and a stale desk without it (backlog 76)
      outcome = { state: deps.gridState(), healed: false, failed: true };
    }
    if (outcome.healed) arrivalCreatedAt = deps.gridState().createdAt;
    if (outcome.healed || outcome.failed) onboardingHealOutcome = outcome;
    for (const id of addedIds) {
      const item = deps.gridState().items.find((row) => row.id === id);
      if (item?.backgroundColorSource === "auto") void refreshAutoAccent(id);
    }
    return true;
  }

  // The wizard stays with the error; no check ran while Finish was writing, so one runs now.
  function showFinishError(text) {
    const { screen, finish } = wizardStartersStep;
    const locked = onboardingStartersCommitted;
    if (locked) lockStarters();
    setFavoritesBusy(false);
    wizardWorks();
    renderFavorites();
    screen.fail(text, finish, { write: true });
    if (locked || !onboardingWizardRoot.contains(document.activeElement)) finish.focus();
    if (document.activeElement === finish) finish.scrollIntoView({ block: "nearest" }); // the message pushed it down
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
    if (options.arrived) void refreshTheme(); // the theme comes with the grid
  }

  // Finish on step 2: the check for an arrived grid, the one widgets call, the completion flag, the close.
  async function finishOnboardingWizard() {
    if (!wizardShell?.depth || deps.busy()) return;
    const inputs = checkedStarterInputs(onboardingStarterChecks);
    startFavoritesAction({ render: false });
    holdWizard(wizardStartersStep.screen, wizardStartersStep.finish, "Adding\u2026");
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
        markRowOffsetStale();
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
        keyTileId: deps.editTileId(),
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
    if (onboardingWizardRoot || deps.windowOpen() || !document.body) return false;
    onboardingWizardShownThisLoad = true;
    onboardingStarterChecks = defaultStarterChecks();
    onboardingStartersCommitted = false;
    onboardingFlagWriteFailedOnce = false;
    onboardingOwnIds = [];
    arrivalHeld = false;
    arrivalCreatedAt = deps.gridState()?.createdAt ?? null;
    clearPostCloseClickGuard();
    const root = buildOnboardingWizard();
    document.body.append(root);
    onboardingWizardRoot = root;
    syncPageMoment();
    if (favoritesRoot) favoritesRoot.dataset.veiled = "true";
    onboardingWizardHadFocus = false;
    hideTooltip();
    closeAddMenu();
    if (favoritesRoot) favoritesRoot.inert = true;
    wizardShell.open(cityWizardStep);
    syncWizardStep();
    syncStorageArea.onChanged?.addListener(onSyncChanged);
    void checkArrival();
    return true;
  }

  return {
    promptLiveState,
    maybeShowOnboardingWizard,
    readStoredDesk,
    pressWizard,
    wizardFresh,
    openWizardRoot: () => onboardingWizardRoot, // the root of the open wizard, or null
    wizardHoldsWork: () => Boolean(wizardWorks), // `Saving…` or `Adding…`
    wizardDepth: () => wizardShell?.depth ?? 0, // 0: step 1, or no wizard
    refreshWizardPreview: () => wizardPreview?.refresh(),
    tabShown() {
      if (onboardingWizardRoot) onSyncChanged();
      if (arrivalMessageWaits) showArrivalMessage();
    }
  };
}
