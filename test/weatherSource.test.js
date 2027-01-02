import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

import { suggestionParts } from "../src/cityPicker.js";

async function source() {
  return readFile(new URL("../src/newtab.js", import.meta.url), "utf8");
}

// src/settingsScreen.js without the two spaces of its factory.
async function settings() {
  return (await readFile(new URL("../src/settingsScreen.js", import.meta.url), "utf8")).replace(/^  /gm, "");
}

// src/windowsScreen.js without the two spaces of its factory.
async function windows() {
  return (await readFile(new URL("../src/windowsScreen.js", import.meta.url), "utf8")).replace(/^  /gm, "");
}

// src/weatherScreen.js without the two spaces of the factory, so that a slice of a function ends where the function ends.
// src/firstRunScreen.js without the two spaces of its factory.
async function firstRun() {
  return (await readFile(new URL("../src/firstRunScreen.js", import.meta.url), "utf8")).replace(/^  /gm, "");
}

async function screen() {
  return (await readFile(new URL("../src/weatherScreen.js", import.meta.url), "utf8")).replace(/^  /gm, "");
}

async function picker() {
  return readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8");
}

async function html() {
  return readFile(new URL("../src/newtab.html", import.meta.url), "utf8");
}

async function css() {
  const base = new URL("../src/", import.meta.url);
  const [surfaces, controls, app] = await Promise.all([
    readFile(new URL("surfaces.css", base), "utf8"),
    readFile(new URL("controls.css", base), "utf8"),
    readFile(new URL("newtab.css", base), "utf8")
  ]);
  return surfaces + controls + app;
}

const fn = (code, name) => {
  const start = code.indexOf(`function ${name}(`);
  assert.ok(start > -1, name);
  return code.slice(start, code.indexOf("\n}\n", start));
};

describe("newtab weather source", () => {
  it("renders weather as grid tiles from weatherTiles.js instead of a separate root", async () => {
    const code = await source();
    const weather = await screen();
    assert.doesNotMatch(code, /querySelector\("#weather"\)/);
    assert.doesNotMatch(code, /weatherRoot/);
    assert.doesNotMatch(weather, /querySelector\("#weather"\)|weatherRoot/);
    assert.match(weather, /from "\.\/weatherTiles\.js"/);
    assert.match(weather, /describeWeatherMetric\(\{ metricKey: weatherMetricKey\(item\.id\)/);
  });

  it("wires weatherApi/weatherStore/weatherService/weatherUiState modules", async () => {
    const code = await source();
    const weather = await screen();
    assert.match(weather, /from "\.\/weatherUiState\.js"/);
    assert.match(await firstRun(), /from "\.\/weatherApi\.js"/);
    assert.match(weather, /from "\.\/weatherApi\.js"/);
    assert.match(code, /from "\.\/weatherService\.js"/);
    assert.match(code, /from "\.\/weatherStore\.js"/);
  });

  it("initializes weather independently of the favorites boot", async () => {
    const code = await screen();
    // run 48: the boot load has the same 15 s guard as the retry and the city change
    assert.match(code, /result = await withTimeout\(weatherService\.initialize\(\)\);/);
    assert.match(code, /weatherResult = result;/);
    // run 53: the call moved from the boot to the one hook that every route of a changed state passes (decision 10)
    assert.match(code, /if \(decision\.action === "load"\) void startWeather\(\);/);
    assert.equal(code.match(/\bvoid startWeather\(/g).length, 1, "only the hook starts the load at open");
    assert.doesNotMatch(await source(), /startWeather\(/);
    assert.doesNotMatch(await firstRun(), /startWeather\(/);
    assert.doesNotMatch(await settings(), /startWeather\(/);
    assert.doesNotMatch(await windows(), /startWeather\(/);
  });

  it("saves a picked city through selectLocation and keeps the window open with the error on failure", async () => {
    const code = await source();
    const weather = await screen();
    // run 44: change mode persists after the forecast (the wizard saves first, after a check for an arriving grid: docs/new-device-onboarding.md decision 6)
    const save = fn(weather, "saveCity");
    assert.match(save, /await storeCity\(city, \{ persist: "after-forecast", beforeSave: \(\) => cityHold \}\);/);
    assert.match(save, /if \(done\.failure\) \{\s*if \(open\) picker\.fail\(weatherErrorMessage\(done\.failure\), /);
    assert.doesNotMatch(save, /closeDesktopDialog/);
    const first = await firstRun();
    const wizard = fn(first, "continueWizard");
    assert.match(wizard, /await storeCity\(picker\.city, \{ beforeSave: checkArrival \}\);/);
    assert.match(wizard, /if \(done\.failure\) picker\.fail\(weatherErrorMessage\(done\.failure\), [^\n]*\n\s*else showStarters\(\);/);
    assert.doesNotMatch(code, /weatherFormError/);
    assert.doesNotMatch(weather, /weatherFormError/);
    assert.doesNotMatch(first, /weatherFormError/);
    assert.doesNotMatch(await settings(), /weatherFormError/);
    assert.doesNotMatch(await windows(), /weatherFormError/);
  });

  it("closes the city window through the shell, with no editing state", async () => {
    const code = await source();
    const host = await windows();
    assert.match(host, /case "city":\s*case "settings":\s*desktopShell = createWindowShell\(root, \{ onClose: \(\) => closeDesktopDialog\(\), isBusy: \(\) => busy\(\), movable: true, wide: dialog\.kind === "settings" \? "nav" : null \}\);/);
    assert.doesNotMatch(code, /"edit-city"/);
    assert.doesNotMatch(code, /"cancel-edit-city"/);
    assert.doesNotMatch(code, /startEditingCity|stopEditingCity|isEditingCity/);
    assert.doesNotMatch(host, /"edit-city"|"cancel-edit-city"|startEditingCity|stopEditingCity|isEditingCity/);
    assert.doesNotMatch(await screen(), /"edit-city"|"cancel-edit-city"|startEditingCity|stopEditingCity|isEditingCity/);
    assert.doesNotMatch(await settings(), /"edit-city"|"cancel-edit-city"|startEditingCity|stopEditingCity|isEditingCity/);
  });
  it("blocks city actions while a saving or a lookup is in flight", async () => {
    const code = await picker();
    assert.match(code, /function take\(one, option, event\) \{\s*if \(working\) return;/);
    assert.match(code, /async function useMyLocation\(event\) \{\s*if \(working\) return;/);
    assert.match(code, /if \(event\.repeat \|\| working\) return;/, "Enter in the field");
    assert.match(code, /const busy = saving \|\| working !== null;[\s\S]*?input\.readOnly = busy;/);
    assert.match(code, /control\.ariaDisabled = busy \? "true" : null;/);
    assert.match(await firstRun(), /async function continueWizard\(\) \{\s*if \(wizardWorks\) return;/);
  });

  it("has no weather panel markup, and labels the desktop root as the grid", async () => {
    const markup = await html();
    assert.doesNotMatch(markup, /id="weather"/);
    assert.doesNotMatch(markup, /weather-panel/);
    assert.match(markup, /<main class="desktop" id="favorites" aria-label="Grid"/);
    assert.doesNotMatch(markup, /favorites-panel/);
    assert.doesNotMatch(markup, /data-position/);
    assert.doesNotMatch(markup, /id="app"/);
  });
  it("describes temperature, rain, air, and UV tiles in toolbar order", async () => {
    const tiles = await readFile(new URL("../src/weatherTiles.js", import.meta.url), "utf8");

    assert.deepEqual(
      [...tiles.matchAll(/tone: (\w+)\(/g)].map((match) => match[1]),
      ["temperatureTone", "rainTone", "usAqiTone", "uvTone"]
    );
    assert.deepEqual(
      [...tiles.matchAll(/metricKey === "(\w+)"/g)].map((match) => match[1]),
      ["temperature", "precipitation", "airQuality"]
    );
    assert.match(
      tiles,
      /\$\{lead\} \$\{formatTemperature\(data\.temperature\)\}°\. Today at 15:00 — \$\{formatTemperature\(data\.temperatureTodayAt15\)\}°, yesterday at 15:00 — \$\{formatTemperature\(data\.temperatureYesterdayAt15\)\}°\./
    );
    assert.match(tiles, /Chance of rain for the rest of the day — \$\{primary\}, expected from \$\{start\}\./);
    assert.match(tiles, /Chance of rain for the rest of the day — \$\{primary\}\./);
    // Default sizes moved from widgetsShared (tileSize names) to desktopLayout (grid w×h) with the desktop grid.
    const layout = await readFile(new URL("../src/desktopLayout.js", import.meta.url), "utf8");
    assert.deepEqual(
      [...layout.matchAll(/"weather:(\w+)": \{ w: (\d), h: (\d) \}/g)].map((match) => `${match[1]}:${match[2]}x${match[3]}`),
      ["temperature:1x1", "precipitation:2x1", "airQuality:2x1", "uv:1x1"]
    );
    assert.match(tiles, /US AQI \$\{data\.usAqi\} \(\$\{usAqiCategory\(data\.usAqi\)\}\), PM2\.5 \$\{formatPm25\(data\.pm2_5\)\} µg\/m³\./);
    assert.match(tiles, /Current UV index \$\{data\.uvIndex\} \(\$\{uvIndexLevel\(data\.uvIndex\)\}\)\. Today's peak/);
  });

  it("a waiting tile keeps aria-busy, its name and its description; the ring is decorative and carries no name of its own (run 65 Task 3, AS-VLM-08)", async () => {
    const code = await screen();
    const tile = code.slice(code.indexOf("function createWeatherMetricTile("), code.indexOf("function createCityHintTile("));
    assert.match(tile, /if \(model\.busy\) tile\.setAttribute\("aria-busy", "true"\);/);
    assert.match(tile, /createNode\("span", "sr-only", model\.description\)/);
    const ring = code.slice(code.indexOf("function createWaitRing("), code.indexOf("\n}\n", code.indexOf("function createWaitRing(")));
    assert.match(ring, /setAttribute\("aria-hidden", "true"\)/);
    assert.doesNotMatch(ring, /aria-label|textContent|createNode\("span", "wait-ring", /, "no name and no text on the ring");
  });

  it("builds focusable weather tiles described by a screen-reader-only text", async () => {
    const code = await screen();
    const start = code.indexOf("function createWeatherMetricTile(");
    const end = code.indexOf("function createCityHintTile(", start);
    const tile = code.slice(start, end);

    assert.ok(start > -1 && end > start);
    assert.match(tile, /tile\.tabIndex = 0;/);
    assert.match(tile, /tile\.setAttribute\("role", "group"\);/);
    assert.match(tile, /tile\.setAttribute\("aria-label", model\.label\);/);
    assert.match(tile, /createNode\("span", "sr-only", model\.description\)/);
    assert.match(tile, /description\.dataset\.tooltipText = "";/);
    assert.match(tile, /tile\.setAttribute\("aria-describedby", description\.id\);/);
    assert.match(tile, /tile\.dataset\.tooltipTrigger = "";/);
    assert.match(tile, /tile\.dataset\.widgetId = item\.id;/);
    assert.doesNotMatch(code, /function createTooltip\(/);
    assert.doesNotMatch(await source(), /function createTooltip\(/);
  });

  it("sizes weather tiles from their cell (no span or fixed tile height)", async () => {
    const styles = await css();
    assert.doesNotMatch(styles, /\.weather-tile\[data-tile-size="wide"\]\s*\{[^}]*grid-column/s);
    assert.doesNotMatch(styles, /\.weather-tile--wide/);
    assert.doesNotMatch(styles, /--weather-tile-height/);
  });
  it("leaves tooltip placement to the shared layer: no per-tile tooltip boxes or edge rules remain", async () => {
    const styles = await css();
    assert.doesNotMatch(styles, /\.weather-tile:first-child > \.tooltip/);
    assert.doesNotMatch(styles, /\.weather-tile:last-child > \.tooltip/);
    assert.doesNotMatch(styles, /\.weather-tile:nth-child\(2\) > \.tooltip/);
    assert.doesNotMatch(styles, /\.weather-status/);
  });

  it("marks stale tiles with data-stale and a dashed border instead of a floating status", async () => {
    const code = await screen();
    const styles = await css();

    assert.match(code, /if \(model\.stale\) tile\.dataset\.stale = "true";/);
    assert.match(styles, /\.weather-tile\[data-stale="true"\]\s*\{[^}]*border: 1px dashed var\(--tile-edge\);/s); // docs/visual-language-foundation.md decision 3, Ruling 11
  });
  it("wires searchCities for live city suggestions with debounce, minimum length, and request cancellation", async () => {
    const code = await picker();
    assert.match(code, /const SEARCH_LETTERS = 2;/);
    assert.match(code, /const SEARCH_DELAY_MS = 250;/);
    assert.match(code, /if \(text\.length < SEARCH_LETTERS\) drawList\(\[\], null\);\s*else if \(!event\?\.isComposing\) startSearch\(text, SEARCH_DELAY_MS\);/);
    assert.match(code, /if \(delay\) timers\.push\(setTimeout\(run, delay\)\);/);
    assert.match(code, /const calls = new AbortController\(\);/);
    assert.match(code, /searchCities\(text, \{ signal: calls\.signal \}\)/);
  });

  it("keeps the suggestion state inside one picker and guards stale async responses", async () => {
    const code = await picker();
    const block = code.slice(code.indexOf("export function createCityPicker("));
    assert.match(block, /let suggestions = \[\];\s*let listFor = null;[^\n]*\n\s*let search = null;/, "every mounted picker starts empty");
    assert.match(block, /const end = \(cities, error\) => \{\s*if \(search !== own\) return;\s*stopSearch\(\);/);
    assert.match(block, /if \(lookup !== calls\) return;/, "a position that arrives after the block was left changes nothing");
  });

  it("saves a picked city without a separate geocoding round-trip", async () => {
    const code = await screen();
    assert.match(code, /pick: \(city, option\) => void saveCity\(city, option, picker,/);
    assert.match(fn(code, "saveCity"), /await storeCity\(city, \{/);
    assert.match(fn(code, "storeCity"), /return weatherService\.selectLocation\(\{ name, country, latitude, longitude \}, \{ isStale, \.\.\.options \}\);/);
    assert.doesNotMatch(code, /geocodeCity|weatherService\.setCity/);
    assert.doesNotMatch(await source(), /geocodeCity|weatherService\.setCity/);
  });

  it("keeps the input focused when clicking a suggestion, and a press cancels the pending request", async () => {
    const code = await picker();
    assert.match(code, /list\.addEventListener\("mousedown", \(event\) => \{\s*event\.preventDefault\(\);[^\n]*\n\s*stopSearch\(\);\s*\}\);/);
  });

  it("cancels a pending suggestion request when the list is used, the block is left or Escape empties the field (Escape is central)", async () => {
    const code = await picker();
    assert.match(code, /own\.stop = \(\) => \{\s*timers\.forEach\(clearTimeout\);\s*calls\.abort\(\);\s*\};/);
    assert.match(code, /function stopSearch\(\) \{\s*search\?\.stop\(\);\s*search = null;\s*\}/);
    assert.match(code, /const rest = \(\) => \{\s*stopSearch\(\);\s*lookup\?\.abort\(\);/);
    assert.match(code, /destroy\(\) \{[^}]*?rest\(\);\s*sizes\.disconnect\(\);/);
    // the list stays when the focus leaves it (docs/first-run-city.md), and the block has no Escape handler of its own
    assert.doesNotMatch(code, /"blur"|"focusout"|"Escape"/);
    assert.match(code, /escape\(\) \{\s*if \(working \|\| \(input\.value === "" && suggestions\.length === 0\)\) return false;\s*empty\(\);\s*return true;\s*\},/);
    assert.match(await source(), /if \(!event\.repeat && !weatherScreen\.openCityBlock\(\)\?\.escape\(\)\) windowsScreen\.dialogShell\(\)\.escape\(\);/);
  });

  it("ignores a suggestion response that arrives while focus is on a list item", async () => {
    const code = await picker();
    assert.match(code, /list\.addEventListener\("focusin", stopSearch\);/);
    assert.match(code, /const end = \(cities, error\) => \{\s*if \(search !== own\) return;/);
  });

  it("a picked suggestion goes to the caller only, and Enter never takes a list of an older text", async () => {
    const code = await picker();
    assert.match(code, /option\.addEventListener\("click", \(event\) => take\(one, option, event\)\);/);
    assert.match(code, /function take\(one, option, event\) \{[\s\S]*?stopSearch\(\);\s*screen\.clear\(\);\s*pick\(one, option\);\s*\}/);
    assert.doesNotMatch(code, /weatherService|selectLocation|setLocation|chrome\.storage/, "the picker stores nothing");
    assert.match(code, /else if \(suggestions\.length && listFor === text\) take\(suggestions\[0\], list\.firstChild\);/);
  });

  it("the clear button empties the field, closes the list, cancels the request and focuses the field", async () => {
    const code = await picker();
    assert.match(code, /clear: \{ name: "Clear city", press: \(\) => working \|\| empty\(\) \}/);
    assert.match(code, /function empty\(\) \{\s*input\.value = "";\s*typed\(\);\s*input\.focus\(\);\s*\}/);
    assert.match(code, /function typed\(event\) \{\s*stopSearch\(\);/);
    assert.match(code, /if \(text\.length < SEARCH_LETTERS\) drawList\(\[\], null\);/);
  });

  it("ignores the second click of a double click on an item, but never a keyboard activation", async () => {
    const code = await picker();
    assert.match(code, /if \(event\.type === "mousedown" && event\.detail === 1\) pressedAt = event\.timeStamp;\s*if \(event\.detail < 2 \|\| swappedAt < pressedAt\) return;\s*event\.preventDefault\(\);\s*event\.stopPropagation\(\);/);
    assert.match(code, /for \(const type of \["mousedown", "click"\]\) document\.addEventListener\(type, drop, true\);/);
    assert.match(code, /function take\(one, option, event\) \{\s*if \(working\) return;\s*if \(event\?\.detail\) swappedAt = event\.timeStamp;/, "a keyboard activation has no detail and arms nothing");
    assert.match(code, /if \(event\.detail\) swappedAt = event\.timeStamp;\s*const calls = new AbortController\(\);/, "the same for Use my location");
    assert.match(code, /export function createCityPicker\([^\n]*\n\s*guardDoubleClick\(\);/);
  });

  it("disambiguates suggestions with the same name using admin1", async () => {
    assert.deepEqual(suggestionParts({ name: "Springfield", admin1: "Illinois", country: "United States" }), {
      name: "Springfield",
      note: "Illinois, United States",
      label: "Springfield, Illinois, United States"
    });
    assert.equal(suggestionParts({ name: "Tbilisi", admin1: "Tbilisi", country: "Georgia" }).label, "Tbilisi, Georgia", "a region equal to the city is not said twice");
    assert.match(await picker(), /option\.setAttribute\("aria-label", suggestionParts\(city\)\.label\);/);
  });

  it("never replaces a stale first load or an open city picker when weather results arrive late", async () => {
    const code = await screen();

    assert.doesNotMatch(code, /formHost/);
    assert.doesNotMatch(await source(), /formHost/);
    // run 48: startWeather also records the known city between the result and the render
    assert.match(code, /weatherResult = result;\s*if \(result\.location\) \{\s*weatherLocation = result\.location;\s*weatherLocationError = "";\s*syncCityShown\(\);[^\n]*\n\s*\}\s*renderFavorites\(\);/);
    assert.match(code, /if \(generation !== weatherGeneration\) \{\s*return;\s*\}/);
    // the generation moves only when the answer of a new city is applied, never as the saving starts (a failed one leaves the old load valid)
    assert.match(code, /done = await withTimeout\(save\(\)\);[\s\S]*?else if \(changed\) takeNewCity\(done\);/);
    assert.doesNotMatch(fn(code, "storeCity"), /weatherGeneration/);
    assert.match(code, /if \(weatherChanging && currentLocation\(\)\) return null;/);
    // a result that arrives under an open city step updates the block in place, it does not build a new one
    assert.match(fn(code, "buildCityStep"), /update\(\) \{\s*picker\.setCity\(knownCity\(\)\);/);
  });

  it("keeps a lone word off the end of tooltips and status messages (text-wrap: pretty, run 53 decision 8)", async () => {
    const styles = await css();
    assert.match(styles, /(?:^|\n)\.tooltip \{[^}]*\n  text-wrap: pretty;/);
    assert.match(styles, /(?:^|\n)\.desktop-status \{[^}]*\n  text-wrap: pretty;/);
    assert.match(styles, /:is\(\.city-picker, \.onboarding-wizard\) :is\(\.window__note, \.window__text\),\s*\.city-picker \+ \.window__note \{ text-wrap: pretty; \}/);
  });
});

describe("newtab weather retry source (AS-WR-13)", () => {

  it("the tile is a native button with the retry action, built without innerHTML", async () => {
    const code = await screen();
    const tile = fn(code, "createWeatherMetricTile");
    assert.match(tile, /tile\.dataset\.favoriteAction = "retry-weather";/);
    assert.match(tile, /tile\.dataset\.retry = model\.retry;/);
    assert.match(tile, /createIconNode\("refresh"/);
    assert.match(tile, /aria-label", `Retry \$\{model\.label\}`/);
    assert.doesNotMatch(tile, /innerHTML/);
    assert.doesNotMatch(tile, /\.disabled = /);
  });

  it("the click branch calls retryWeather()", async () => {
    const code = await source();
    assert.match(code, /action === "retry-weather"\) \{\s*void retryWeather\(\);/);
  });

  it("retryWeather guards before the call, uses withTimeout and a token, and never echoes error.message", async () => {
    const code = await screen();
    const retry = fn(code, "retryWeather");
    const start = retry.indexOf("startWeatherRetry(");
    const call = retry.indexOf("weatherService.initialize()");
    assert.ok(start > -1 && call > start, "startWeatherRetry before the service call");
    assert.match(retry, /await withTimeout\(weatherService\.initialize\(\)\)/);
    assert.match(retry, /const token = \+\+weatherRetryToken;/);
    assert.match(retry, /token !== weatherRetryToken/);
    assert.match(retry, /generation !== weatherGeneration/);
    assert.doesNotMatch(retry, /error\.message|String\(error\)|innerHTML/);
    assert.match(retry, /weatherLocationError = "";/);
    // Run 44 (decision 4): the "clear first" special case folded into `announce`; retryWeather only calls it.
    assert.doesNotMatch(retry, /desktopLive\.textContent = "";/);
    assert.match(retry, /announce\("Weather updated"\)/);
  });

  it("a thrown or timed-out attempt never assigns weatherResult", async () => {
    const code = await screen();
    const retry = fn(code, "retryWeather");
    const handler = retry.slice(retry.indexOf("catch (error)"), retry.indexOf("catch (error)") + 400);
    assert.ok(retry.includes("catch (error)"));
    assert.doesNotMatch(handler.split("}")[0], /weatherResult =/);
    // run 50 (decision 3): a failed read never downgrades a tile that still has data (a stale one as before, now also a ready one)
    assert.match(retry, /const downgrade = Boolean\(failed && result\?\.status === "error" && weatherResult\?\.data\);/);
  });

  it("the gone outcome clears a non-persist status line and the cooldown timer", async () => {
    const code = await screen();
    const retry = fn(code, "retryWeather");
    const gone = retry.slice(retry.indexOf('outcome === "gone"'), retry.indexOf("const failed ="));
    // run 50: only the manual path clears the status line; the automatic one never touches it (companion pin below)
    assert.match(gone, /clearTimeout\(weatherRetryTimer\);\s*if \(!automatic && !deps\.persistentShown\(\)\) showDesktopStatus\(""\);/);
  });

  it("the cooldown end updates nodes in place and never re-renders", async () => {
    const code = await screen();
    const end = fn(code, "endWeatherRetryCooldown");
    assert.doesNotMatch(end, /renderFavorites|renderDesktop/);
    assert.match(end, /weather-tile--retry/);
    assert.match(end, /removeAttribute\("aria-disabled"\)/);
    assert.match(code, /clearTimeout\(weatherRetryTimer\)/);
  });

  it("a successful city change resets the retry state after weatherLocationError, not between generation and result", async () => {
    const code = await screen();
    const take = fn(code, "takeNewCity");
    assert.match(take, /weatherGeneration \+= 1;[^\n]*\n\s*weatherResult = result;/);
    assert.match(take, /weatherLocationError = "";[^\n]*\n\s*weatherRetryToken \+= 1;[^\n]*\n\s*weatherUi = resetWeatherRetry\(weatherUi\);/);
    assert.match(code, /const CITY_REQUEST_TIMEOUT_MS = 15000;/);
  });

  it("CHANGELOG [Unreleased] has the Added entry for the weather retry (AS-WR-14)", async () => {
    const log = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");
    const unreleased = log.slice(log.indexOf("## [Unreleased]"), log.indexOf("\n## [", log.indexOf("## [Unreleased]") + 5));
    assert.match(unreleased, /### Added[\s\S]*can now be pressed\s+to try again/);
    assert.match(unreleased, /dg-54-weather-tile-retry\.mjs/);
    assert.doesNotMatch(unreleased, /fresh tile can be refreshed/i);
  });

  it("startWeather (run 48): withTimeout, location and read error set after the generation check, now passed to the tile model", async () => {
    const code = await screen();
    const start = code.indexOf("async function startWeather()");
    const body = code.slice(start, code.indexOf("\n}\n", start));
    assert.match(body, /await withTimeout\(weatherService\.initialize\(\)\)/);
    assert.match(body, /error: weatherErrorMessage\(error\)/);
    const guard = body.indexOf("generation !== weatherGeneration");
    const assign = body.indexOf("weatherLocation = result.location;");
    const clear = body.indexOf('weatherLocationError = "";');
    const render = body.lastIndexOf("renderFavorites();");
    assert.ok(guard > -1 && assign > guard && clear > guard && render > assign && render > clear, "assignments after the generation check, before render");
    assert.match(body, /if \(result\.location\) \{[\s\S]*weatherLocation = result\.location;[\s\S]*weatherLocationError = "";[\s\S]*\}/);
    assert.match(code, /const CITY_REQUEST_TIMEOUT_MS = 15000;/);
    assert.match(code, /retry: weatherRetryPhase\(weatherUi, Date\.now\(\)\), now: editing \? undefined : Date\.now\(\) \}\)/);
  });
});

describe("newtab weather on return (run 50, docs/tab-return-refresh.md, AS-TRR-01..06)", () => {
  const fn = (code, name) => {
    const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
    assert.ok(start > -1, name);
    return code.slice(start, code.indexOf("\n}\n", start));
  };
  // The text of a function without its manual-only parts: every `if (!automatic) { ... }` block (brace matched) and every one-line
  // `if (!automatic && ...) showDesktopStatus("");`.
  const withoutManualParts = (text) => {
    let out = text.replace(/if \(!automatic && [^\n;]*\) showDesktopStatus\(""\);/g, "");
    for (let at = out.indexOf("if (!automatic) {"); at > -1; at = out.indexOf("if (!automatic) {")) {
      let depth = 0;
      let i = out.indexOf("{", at);
      for (; i < out.length; i += 1) {
        if (out[i] === "{") depth += 1;
        else if (out[i] === "}" && --depth === 0) break;
      }
      out = out.slice(0, at) + out.slice(i + 1);
    }
    return out;
  };

  it("retryWeather takes the options object; the manual call site stays void retryWeather();", async () => {
    const code = await source();
    const weather = await screen();
    assert.match(weather, /async function retryWeather\(\{ automatic = false, ignorePause = false \} = \{\}\) \{/);
    assert.match(code, /action === "retry-weather"\) \{\s*void retryWeather\(\);/);
    assert.equal(code.match(/\bvoid retryWeather\(/g).length, 2, "the click branch and the return to the tab");
    assert.equal(weather.match(/\bvoid retryWeather\(/g).length, 3, "online, the tile-appears hook and the replay of a remembered online (run 59, replayRememberedOnline) start an attempt, nothing else does");
  });

  it("the gate of an automatic attempt is weatherRefreshDue on the shown result, the manual one stays error or stale", async () => {
    const retry = fn(await screen(), "retryWeather");
    assert.match(retry, /const shown = effectiveWeatherResult\(\);/);
    assert.match(retry, /const due = automatic \? weatherRefreshDue\(shown, Date\.now\(\)\) : shown\?\.status === "error" \|\| shown\?\.status === "stale";\s*if \(!due\) return;/);
    assert.match(retry, /const started = startWeatherRetry\(weatherUi, Date\.now\(\), \{ ignorePause \}\);/);
    assert.ok(retry.indexOf("weatherRefreshDue(") < retry.indexOf("startWeatherRetry("), "the due test comes before the in-flight guard");
  });

  it("the automatic attempt never writes the status line and never announces: those calls sit in !automatic branches only", async () => {
    const retry = fn(await screen(), "retryWeather");
    assert.ok(retry.includes("showDesktopStatus(") && retry.includes("announce("), "the manual path still reports");
    const rest = withoutManualParts(retry);
    assert.doesNotMatch(rest, /showDesktopStatus\(/);
    assert.doesNotMatch(rest, /announce\(/);
    assert.match(retry, /announce\("Weather updated"\)/);
  });

  it("an attempt whose shown result is ready does not render at its start (it has no retry control to show)", async () => {
    const retry = fn(await screen(), "retryWeather");
    const beforeAwait = retry.slice(0, retry.indexOf("await withTimeout("));
    assert.match(beforeAwait, /const silentStart = automatic && shown\?\.status === "ready";/);
    assert.match(beforeAwait, /if \(!silentStart\) renderFavorites\(\);/);
    assert.equal(beforeAwait.match(/renderFavorites\(\)/g).length, 1, "that is the only render before the await");
    assert.match(retry, /if \(!silentStart \|\| replaced\) renderFavorites\(\);/, "at the end it renders only when something changed");
  });

  it("a thrown or timed-out attempt on a ready tile changes nothing: the result is replaced only by the service's own answer", async () => {
    const retry = fn(await screen(), "retryWeather");
    assert.match(retry, /const replaced = Boolean\(result\) && !downgrade;/);
    assert.match(retry, /if \(replaced\) \{\s*weatherResult = result;/);
  });

  it("the gone outcome moves focus to the hint only if it was on a weather tile when the attempt started (read before the first render)", async () => {
    const retry = fn(await screen(), "retryWeather");
    const capture = retry.indexOf("const focusWasOnWeatherTile =");
    assert.ok(capture > -1 && capture < retry.indexOf("renderFavorites()"), "read before the first render");
    assert.match(retry, /const focusWasOnWeatherTile = automatic && document\.activeElement instanceof Element && document\.activeElement\.closest\("\.weather-tile"\) !== null;/);
    assert.match(retry, /if \(\(!automatic \|\| focusWasOnWeatherTile\) && \(!active \|\| active === document\.body\)\) favoritesRoot\?\.querySelector\(HINT_TILE_SELECTOR\)\?\.focus\(\);/);
  });

  it("a failed automatic attempt starts the usual pause: the same finish and the same end-of-pause timer, outside the manual branches", async () => {
    const retry = fn(await screen(), "retryWeather");
    const rest = withoutManualParts(retry);
    // as whole statements on their own lines: an unbraced `if (!automatic) …` in front of either would not be removed above and must not pass
    assert.match(rest, /^  weatherUi = finishWeatherRetry\(weatherUi, Date\.now\(\), !failed\);$/m);
    assert.match(rest, /^    weatherRetryTimer = setTimeout\(endWeatherRetryCooldown, Math\.max\(0, weatherUi\.retry\.availableAt - Date\.now\(\)\) \+ 10\);$/m);
  });

  it("the pause timer of a failed attempt is shared with the manual path (no new timer)", async () => {
    const retry = fn(await screen(), "retryWeather");
    assert.equal(retry.match(/setTimeout\(/g).length, 1);
    assert.match(retry, /weatherRetryTimer = setTimeout\(endWeatherRetryCooldown,/);
  });

  it("WEATHER_CACHE_TTL_MS has one definition, in weatherShared.js, imported by the service and the pure UI state", async () => {
    const dir = new URL("../src/", import.meta.url);
    const [shared, service, uiState] = await Promise.all(["weatherShared.js", "weatherService.js", "weatherUiState.js"].map((n) => readFile(new URL(n, dir), "utf8")));
    assert.match(shared, /export const WEATHER_CACHE_TTL_MS = 30 \* 60 \* 1000;/);
    assert.doesNotMatch(service, /const WEATHER_CACHE_TTL_MS/);
    assert.match(service, /import \{ WEATHER_CACHE_TTL_MS \} from "\.\/weatherShared\.js";/);
    assert.match(uiState, /import \{ WEATHER_CACHE_TTL_MS \} from "\.\/weatherShared\.js";/);
    assert.doesNotMatch(uiState, /weatherService\.js|weatherApi\.js/, "the pure UI state does not pull in the service or the HTTP client");
  });
});

describe("newtab weather requests only while a weather tile is shown (run 53, docs/layers-weather-polish.md decisions 9 and 10, AS-WTF-03..05)", () => {
  const fn = (code, name) => {
    const start = code.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
    assert.ok(start > -1, name);
    return code.slice(start, code.indexOf("\n}\n", start));
  };

  it("the shown-tile rule reads the displayed items only: an unreadable or newer grid draws none", async () => {
    const code = await screen();
    assert.match(fn(code, "displayedWidgetItems"), /deps\.gridNewer\(\) \|\| deps\.gridUnreadable\(\) \|\| !deps\.gridState\(\) \? \[\] : deps\.gridState\(\)\.items/);
    assert.match(fn(code, "weatherTileShownNow"), /return hasShownWeatherTile\(displayedWidgetItems\(\)\);/);
  });

  it("the load at open and every attempt start with the shown-tile gate; the city flows are not gated", async () => {
    const code = await screen();
    const page = await firstRun();
    assert.match(fn(code, "startWeather"), /^async function startWeather\(\) \{\n  if \(!weatherService \|\| !weatherTileShownNow\(\)\) \{\n    return;\n  \}/);
    const retry = fn(code, "retryWeather");
    assert.match(retry, /^async function retryWeather\([^)]*\) \{\n  if \(!weatherService \|\| !weatherTileShownNow\(\)\) return;/, "the manual and the automatic path alike");
    assert.ok(retry.indexOf("weatherTileShownNow()") < retry.indexOf("effectiveWeatherResult()"), "the gate comes before anything is read or started");
    for (const [name, text] of [["storeCity", code], ["saveCity", code], ["takeNewCity", code], ["buildCityStep", code], ["continueWizard", page]]) {
      const at = text.search(new RegExp(`function ${name}\\(`));
      assert.ok(at > -1, name);
      assert.doesNotMatch(text.slice(at, text.indexOf("\n}\n", at)), /weatherTileShownNow|hasShownWeatherTile/, `${name} is not gated (Accepted exception 6)`);
    }
    assert.doesNotMatch(await picker(), /weatherTileShownNow|hasShownWeatherTile/, "the picker searches and looks up without a tile");
  });

  it("the one hook: scheduled from renderFavorites by a microtask, the remembered value updated before anything starts, the tab flag set from the decision", async () => {
    const code = await source();
    const weather = await screen();
    assert.match(fn(code, "renderFavorites"), /renderDesktop\(\);\n  applyPendingFocus\(\);\n  scheduleDeferredDeskRefresh\(\);\n  scheduleWeatherAppearanceCheck\(\);/);
    const schedule = fn(weather, "scheduleWeatherAppearanceCheck");
    assert.match(schedule, /queueMicrotask\(\(\) => \{\s*weatherAppearanceQueued = false;\s*checkWeatherTileAppeared\(\);/);
    const hook = fn(weather, "checkWeatherTileAppeared");
    assert.match(hook, /changing: weatherChanging,/);
    assert.match(hook, /online: navigator\.onLine !== false,/);
    assert.match(hook, /loadInFlight: weatherLoadInFlight/);
    const remembered = hook.indexOf("weatherTileShown = shown;");
    assert.ok(remembered > hook.indexOf("weatherAppearanceDecision(") && remembered < hook.indexOf("void startWeather()") && remembered < hook.indexOf("void retryWeather("), "updated before it starts anything");
    assert.match(hook, /weatherOpenLoadStarted = decision\.openLoadStarted;/);
    assert.match(weather, /^let weatherTileShown = false;$/m, "the initial value is none: the first render of a tab with a tile is the change that starts the load at open");
    assert.match(weather, /^let weatherOpenLoadStarted = false;$/m);
    assert.equal(weather.match(/\bvoid startWeather\(/g).length, 1);
    assert.doesNotMatch(code, /startWeather\(/);
    assert.doesNotMatch(weather, /weatherOpenLoadStarted = true/, "the flag is only ever set from the pure decision, never cleared");
    assert.doesNotMatch(code, /weatherOpenLoadStarted = true/);
  });

  it("the shared flag: set by the load at open and by every attempt, cleared by the attempt that still owns it, by a city change when its answer is applied; an automatic attempt respects it, a manual press does not", async () => {
    const code = await screen();
    const page = await source();
    assert.match(fn(code, "endWeatherLoad"), /if \(generation === weatherGeneration\) weatherLoadInFlight = false;/);
    const start = fn(code, "startWeather");
    assert.ok(start.indexOf("weatherLoadInFlight = true;") < start.indexOf("await withTimeout(") && start.indexOf("endWeatherLoad(generation);") > start.indexOf("await withTimeout(") && start.indexOf("endWeatherLoad(generation);") < start.indexOf("generation !== weatherGeneration"));
    const retry = fn(code, "retryWeather");
    assert.match(retry, /if \(automatic && weatherLoadInFlight\) return;/);
    assert.ok(retry.indexOf("if (automatic && weatherLoadInFlight) return;") > retry.indexOf("if (!due) return;") && retry.indexOf("if (automatic && weatherLoadInFlight) return;") < retry.indexOf("startWeatherRetry("), "after the due test, before the in-flight guard of the retry state");
    assert.ok(retry.indexOf("weatherLoadInFlight = true;") > retry.indexOf("const generation = weatherGeneration;") && retry.indexOf("weatherLoadInFlight = true;") < retry.indexOf("await withTimeout("), "the attempt owns the flag from its own generation");
    assert.ok(retry.indexOf("endWeatherLoad(generation);") > retry.indexOf("await withTimeout(") && retry.indexOf("endWeatherLoad(generation);") < retry.indexOf("token !== weatherRetryToken"), "released when the attempt ends, before its result is dropped or applied");
    assert.match(fn(page, "dropCityClearedElsewhere"), /forgetWeather\(\);/);
    assert.match(fn(code, "forgetWeather"), /weatherGeneration \+= 1;[\s\S]*weatherLoadInFlight = false;[\s\S]*weatherResult = null;/, "a dropped or replaced city supersedes an open load and clears the flag itself");
    const store = fn(code, "storeCity");
    assert.ok(store.indexOf("if (cityAttempt !== attempt) return null;") < store.indexOf("takeNewCity(done)"), "only the answer of the newest attempt is applied");
    const change = fn(code, "takeNewCity");
    assert.match(change, /weatherRetryToken \+= 1;[^\n]*\n\s*weatherUi = resetWeatherRetry\(weatherUi\);\n\s*weatherLoadInFlight = false;/);
  });

  it("the boot no longer calls startWeather: the hook of its first render does", async () => {
    const code = await source();
    const boot = code.slice(code.indexOf("if (favoritesRoot) {"), code.indexOf("function handleFavoritesClick"));
    assert.doesNotMatch(boot, /startWeather\(/);
  });
});
