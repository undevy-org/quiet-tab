// The weather tiles, the load and the retry of the forecast, the city and its saving (the screen `weather` of docs/newtab-state-map.md,
// docs/weather-screen.md). newtab.js hands in the weather service, the store of the city, the root of the grid and what the screen asks of
// other screens.

import { cityLabel, cityNote, createCityPicker } from "./cityPicker.js";
import { createIconNode } from "./icons.js";
import { WeatherApiError, weatherErrorMessage } from "./weatherApi.js";
import { describeWeatherMetric } from "./weatherTiles.js";
import {
  createInitialWeatherUiState,
  finishWeatherRetry,
  hasShownWeatherTile,
  onlineReplayDecision,
  rememberOnline,
  resetWeatherRetry,
  startWeatherRetry,
  weatherAppearanceDecision,
  weatherRefreshDue,
  weatherRetryOutcome,
  weatherRetryPhase
} from "./weatherUiState.js";
import { weatherMetricKey } from "./widgetsShared.js";
import { createNode } from "./windowShell.js";

export const METRIC_LABELS = { temperature: "Temperature", precipitation: "Precipitation", airQuality: "Air quality", uv: "UV index" };
// Hide-confirm copy per metric: the lower-case name inside the title (UV stays an acronym) and the polite announcement after the write.
export const HIDE_COPY = {
  temperature: { title: "Hide temperature?", done: "Temperature hidden" },
  precipitation: { title: "Hide precipitation?", done: "Precipitation hidden" },
  airQuality: { title: "Hide air quality?", done: "Air quality hidden" },
  uv: { title: "Hide UV index?", done: "UV index hidden" }
};
export const METRIC_GLYPHS = { temperature: "thermometer", precipitation: "droplet", airQuality: "wind", uv: "sun" };
export const metricName = (id) => METRIC_LABELS[weatherMetricKey(id)];

const CITY_REQUEST_TIMEOUT_MS = 15000;
const WAIT_RING_TURN_MS = 1600; // the same as `wait-ring-turn` in newtab.css
const HINT_TILE_SELECTOR = '[data-widget-id="weather:hint"]';

export function createWeatherScreen(deps) {
  const {
    weatherService, weatherLocationStore, root: favoritesRoot, renderFavorites, focusedWidgetId, focusWidgetTarget,
    showDesktopStatus, announce, markTextAlign, closeDesktopDialog, syncCityShown
  } = deps;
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
  let weatherUi = createInitialWeatherUiState();
  let cityAttempt = null; // { stale } of the newest saving of a city
  let cityPicker = null; // the block of the open window, while its step has one
  let cityHold = null; // a grid file with a city is being written: a saving waits for its end
  let cityMessage = null; // { text, failed } of a finished saving, until the grid can show it
  let cityMessageTimer = 0;

  function effectiveWeatherResult() {
    // Changing an existing city shows loading; the first city keeps the hint tile until the request finishes.
    if (weatherChanging && currentLocation()) return null;
    if (weatherResult) return weatherResult;
    if (weatherLocationError) return { status: "error", location: null, data: null, error: weatherLocationError };
    if (weatherLocationKnown && !weatherLocation) return { status: "no-location", location: null, data: null, error: null };
    return null;
  }
  const currentLocation = () => weatherResult?.location ?? weatherLocation;
  const knownCity = () => (weatherLocationError ? null : currentLocation());

  // A request still running when the code tears its layer down must not persist or leave the busy state behind: its finally block no longer owns it.
  function cancelCityAttempt() {
    if (!cityAttempt) return false;
    cityAttempt.stale = true;
    cityAttempt = null;
    weatherChanging = false;
    return true;
  }

  // R6: a 2-wide tile uses the `wide` model, a 1×2 tile the `tall` model (docs/tile-size-1x2.md decision 6); a 2-high
  // tile gets the city name unless its showCity is false (decision 5 of docs/tile-text-options.md). Type sizes come from CSS keyed on data-w/data-h.
  // `editing`: false from a caller whose copy must look as outside edit mode.
  function createWeatherMetricTile(item, cell, view, editing = deps.editMode()) {
    const size = cell.w === 2 ? "wide" : cell.h === 2 ? "tall" : "square";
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
    if (retryable && !model.stale) {
      // Nothing to show: Retry in the place of the value. While it tries again the ring stands over it and the box keeps its size, so nothing moves (docs/confirmations.md decision 12).
      const again = createNode("span", "weather-tile__again");
      const parts = [createIconNode("refresh", { size: size === "square" ? 20 : 16 })];
      if (size !== "square") parts[size === "wide" ? "unshift" : "push"](createNode("span", null, "Retry"));
      if (model.busy) parts.push(createWaitRing());
      again.append(...parts);
      values.appendChild(again);
    } else {
      // No value (the first load): the waiting ring stands in its place, in a box of one line of the value (docs/visual-language-moments.md decision 3).
      const primary = createNode("span", model.primary === null ? "weather-tile__primary weather-tile__primary--wait" : "weather-tile__primary");
      if (model.primary === null) primary.appendChild(createWaitRing());
      else primary.textContent = model.primary;
      values.appendChild(primary);
    }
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
    if (retryable && model.stale) {
      // The corner of a tile with old values: the ring while an attempt runs, in the box of the glyph it replaces. Edit mode is not retryable: its corner stays empty.
      if (model.busy) tile.appendChild(createWaitRing("corner"));
      else {
        // A direct child of the tile (never of .weather-tile__values, which clips): the corner glyph that says "press to try again".
        const retryGlyph = createNode("span", "weather-tile__retry");
        retryGlyph.setAttribute("aria-hidden", "true");
        retryGlyph.appendChild(createIconNode("refresh", { size: cell.w === 2 && cell.h === 2 ? 14 : 12 }));
        tile.appendChild(retryGlyph);
      }
    }
    return tile;
  }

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
  function createCityHintTile(cell, item, editing = deps.editMode()) {
    const button = createNode("button", "city-hint-tile");
    button.type = "button";
    if (!editing) button.dataset.favoriteAction = "set-city"; // edit mode: it behaves as its metric (weather dialog)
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

  // The block of the city as a step. `saved(picker, city, changed)`: a pick is stored; `changed` is false for the city this tab showed already.
  function buildCityStep(screen, { saved, change }) {
    const picker = createCityPicker(screen, {
      surface: "change",
      city: knownCity(),
      pick: (city, option) => void saveCity(city, option, picker, (stored, changed) => saved(picker, stored, changed)),
      change
    });
    cityPicker = picker;
    screen.body.append(picker.node);
    return {
      focus: () => picker.input,
      update() {
        picker.setCity(knownCity());
        dropShownCity();
      },
      leave() {
        cityPicker = null;
        picker.destroy();
      }
    };
  }

  const cityWindowStep = {
    name: "city",
    title: "City",
    build: (screen) => buildCityStep(screen, { saved: () => closeDesktopDialog() })
  };

  const cityStep = {
    name: "city",
    title: "City",
    build(screen) {
      let changed = false;
      const note = createNode("p", "window__note city-note");
      const sync = () => {
        if (!cityPicker) return; // it is being built
        note.hidden = !cityPicker.idle;
        note.textContent = cityNote({ city: cityPicker.city, tiles: deps.gridUnreadable() || deps.gridNewer() ? null : weatherTileShownNow(), changed });
      };
      const step = buildCityStep(screen, {
        change: sync,
        saved(picker, city, isNew) {
          changed ||= isNew;
          const inBlock = document.activeElement === document.body || picker.node.contains(document.activeElement);
          picker.accept(city);
          if (inBlock) picker.input.focus({ preventScroll: true });
        }
      });
      screen.body.append(note);
      sync();
      const { update } = step;
      step.update = () => {
        update();
        sync();
      };
      return step;
    }
  };

  async function readStoredCity() {
    if (!weatherLocationStore) return;
    try {
      weatherLocation = await weatherLocationStore.getLocation();
    } catch (error) {
      weatherLocationError = weatherErrorMessage(error);
    }
    weatherLocationKnown = true;
  }

  // The displayed items: an unreadable or newer grid draws none (renderDesktop), so it has no shown weather tile.
  function displayedWidgetItems() {
    return deps.gridNewer() || deps.gridUnreadable() || !deps.gridState() ? [] : deps.gridState().items;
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
      syncCityShown(); // an open window follows the city this load applied (decision 4)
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
      if (!automatic && !deps.persistentShown()) showDesktopStatus(""); // a failure text of an earlier attempt would now contradict the hint tile
      syncCityShown(); // an open window follows the city that is gone (decision 4)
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
    if (replaced) syncCityShown(); // an open window follows the city this attempt applied (decision 4)
    if (!silentStart || replaced) renderFavorites(); // a ready tile that an attempt did not change is not redrawn

    if (failed) {
      if (!automatic) {
        if (deps.persistentShown()) {
          announce(outcome.failed); // the ensure message keeps the status line; the failure is spoken once
        } else {
          showDesktopStatus(""); // clear first so an identical text is announced again
          showDesktopStatus(outcome.failed);
        }
      }
      clearTimeout(weatherRetryTimer);
      weatherRetryTimer = setTimeout(endWeatherRetryCooldown, Math.max(0, weatherUi.retry.availableAt - Date.now()) + 10);
    } else if (!automatic) {
      if (!deps.persistentShown()) showDesktopStatus(""); // an earlier failure text would now contradict the tiles
      announce("Weather updated");
    }
    replayRememberedOnline(generation);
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

  // Another city than this tab showed is stored: its weather loads as at open, after the next render.
  function takeStoredCity(city) {
    forgetWeather();
    weatherLocation = city;
    weatherTileShown = false;
    weatherOpenLoadStarted = false;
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
    deps.refreshWeatherWindow(); // its stage tile keeps the pale sign otherwise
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

  // ---- saving a picked city, in the city window and in the settings (docs/first-run-city.md decisions 5 and 6) --------------------------
  // The grid has one line for messages and shows none under a window. A failure waits for the line; a success has been told already.
  function scheduleCityMessage() {
    clearTimeout(cityMessageTimer);
    // after whatever the running act still has to say
    if (cityMessage) cityMessageTimer = setTimeout(showCityMessage);
  }

  function showCityMessage() {
    if (!cityMessage || deps.windowOpen() || deps.busy()) return;
    const free = deps.chipHidden() && !deps.tidyStripShown();
    const { text, failed } = cityMessage;
    if (!free && failed) return;
    cityMessage = null;
    if (free) showDesktopStatus(text, failed ? {} : { tone: "info", quiet: true });
  }

  // The section or the block on the screen shows the saved city.
  function dropShownCity() {
    if (cityMessage && !cityMessage.failed) cityMessage = null;
  }

  // A later act has chosen another city.
  function dropCityChange() {
    cancelCityAttempt();
    cityMessage = null;
  }

  // The screen of a grid that cannot be read is not drawn again: its alert would be told once more.
  const drawWeather = () => deps.gridState() && !deps.gridUnreadable() && !deps.gridNewer() && renderFavorites();

  const sameCity = (a, b) => Boolean(a && b) && a.latitude === b.latitude && a.longitude === b.longitude;

  // Stores a picked city: { failure }, or { changed } (false: this tab showed it already), or null when a later act has replaced the attempt.
  async function storeCity({ name, country, latitude, longitude }, options) {
    dropCityChange(); // a new attempt replaces the one that runs
    const attempt = { stale: false };
    cityAttempt = attempt;
    const isStale = () => attempt.stale;
    const shown = knownCity();
    const save = async () => {
      if (!weatherService) throw new WeatherApiError("No storage", { kind: "storage" });
      // Another tab may have changed the city; one that cannot be read counts as another.
      const stored = await weatherLocationStore.getLocation().catch(() => null);
      if (attempt.stale) return null;
      if (sameCity(stored, { latitude, longitude })) return { stored };
      weatherChanging = true;
      drawWeather();
      return weatherService.selectLocation({ name, country, latitude, longitude }, { isStale, ...options });
    };
    let done = null;
    let failure = null;
    try {
      done = await withTimeout(save());
    } catch (error) {
      failure = error;
    }
    if (cityAttempt !== attempt) return null;
    cancelCityAttempt(); // a late answer saves nothing
    const metric = favoritesRoot.querySelector(HINT_TILE_SELECTOR)?.dataset.metricId;
    const onHint = focusedWidgetId()?.id === "weather:hint";
    const changed = !failure && !(done.stored && sameCity(done.stored, shown));
    if (changed && done.stored) takeStoredCity(done.stored);
    else if (changed) takeNewCity(done);
    drawWeather();
    if (onHint && !favoritesRoot.querySelector(HINT_TILE_SELECTOR)) focusWidgetTarget([metric, deps.editTileId()], { preventScroll: true });
    return { failure, changed };
  }

  // The saving outlives its window. `saved(city, changed)` is called while the block that started it is still open.
  async function saveCity(city, option, picker, saved) {
    const act = knownCity() ? "change" : "set";
    picker.work(option);
    const done = await storeCity(city, { persist: "after-forecast", beforeSave: () => cityHold });
    if (!done) return;
    const open = picker === cityPicker;
    if (done.failure) {
      if (open) picker.fail(weatherErrorMessage(done.failure), document.activeElement === option ? option : picker.input);
      else {
        const next = ["network", "timeout"].includes(done.failure.details?.kind) ? "Check your connection and try again." : "Try again in a moment.";
        cityMessage = { text: `Couldn't ${act} the city to ${city.name}. ${next}`, failed: true };
      }
    } else {
      const now = knownCity();
      const text = `City set to ${cityLabel(now)}`;
      if (done.changed) cityMessage = { text, failed: false };
      if (open) saved(now, done.changed);
      if (done.changed) {
        syncCityShown();
        announce(text, { inWindow: true });
      }
    }
    scheduleCityMessage();
  }

  function takeNewCity(result) {
    weatherGeneration += 1; // only a successful change makes an earlier load stale; a failed one leaves it valid
    weatherResult = result;
    weatherLocation = result.location ?? weatherLocation;
    weatherLocationError = ""; // a successful selection clears an earlier read error
    weatherRetryToken += 1; // a late retry result belongs to the old city
    weatherUi = resetWeatherRetry(weatherUi);
    weatherLoadInFlight = false; // the change superseded an open load or attempt: a late answer of the old one does not touch the flag
    clearTimeout(weatherRetryTimer);
  }

  return {
    effectiveWeatherResult,
    createWeatherMetricTile,
    createCityHintTile,
    scheduleWeatherAppearanceCheck,
    retryWeather,
    onBrowserOnline,
    readStoredCity,
    cancelCityAttempt,
    scheduleCityMessage,
    dropShownCity,
    storeCity,
    currentLocation,
    knownCity,
    forgetWeather,
    takeStoredCity,
    cityRead: () => weatherLocationKnown && !weatherLocationError,
    storedLocation: () => weatherLocation,
    // A grid file with a city is being written: a saving of a city waits for its end, and the later act wins.
    holdCityFor(write) {
      cityHold = write.then(dropCityChange, () => {});
    },
    openCityBlock: () => cityPicker,
    setCityBlock(picker) {
      cityPicker = picker;
    },
    cityWindowStep,
    cityStep
  };
}
