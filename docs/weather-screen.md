# The weather screen leaves `newtab.js`

## Status

`implemented`. No change of behaviour: the code moves, it is not rewritten. Run 96.

## Why

`src/newtab.js` is one file of 4301 lines. Run 94 (`docs/newtab-state-map.md`) mapped its top-level state to eleven screens
and wrote the rules of a screen module; run 95 (`docs/page-services.md`) moved the three page services out. This run moves
the first whole screen: `weather`, the weather tiles, the load and the retry of the forecast, the city and its saving.

| Screen of the map | Units in `newtab.js` | State rows | Binding rows | Touched from other screens |
|---|---|---|---|---|
| `weather` | 27 functions, about 600 lines | 19 | 5 | 13 of the 19 state names are read or written outside the screen |

Numbers: a scan of `main` at `f12b5e9`.

For a person nothing changes: no text, no look, no order of focus, no timing, no request more or less.

Data compatibility: not required (nothing stored changes).

## Decisions

1. **One module.** `src/weatherScreen.js` exports `createWeatherScreen(deps)` and follows the seven rules of
   `docs/newtab-state-map.md` ("Rules of a screen module"). `newtab.js` calls the factory once. The module imports the pure
   and service modules it needs (`weatherTiles.js`, `weatherApi.js`, `weatherUiState.js`, `cityPicker.js`,
   `widgetsShared.js`, `icons.js`, `windowShell.js` for `createNode`, and whatever else `newtab.js` imports for this code
   today); it imports
   neither `newtab.js` nor `statusLine.js`, `pageTooltip.js`, `tileNodes.js`.

2. **The code moves, it is not rewritten.** The body of every moved function stays the same statement for statement, except
   what the move itself needs: a name of another screen becomes a call of `deps`, a top-level `let` becomes a `let` of the
   closure, a name that other screens used becomes a property of the returned object. No behaviour is fixed, improved or
   simplified on the way; a defect seen in the moved code becomes a row of the backlog.

3. **What moves.**
   - State, all 19 names: `weatherResult`, `weatherLocation`, `weatherLocationError`, `weatherLocationKnown`,
     `weatherChanging`, `weatherGeneration`, `weatherRetryToken`, `weatherRetryTimer`, `weatherTileShown`,
     `weatherOpenLoadStarted`, `weatherLoadInFlight`, `weatherOnlineMemory`, `weatherAppearanceQueued`, `weatherUi`,
     `cityAttempt`, `cityPicker`, `cityHold`, `cityMessage`, `cityMessageTimer`, with their comments.
   - Functions of the inventory: `effectiveWeatherResult`, `cancelCityAttempt`, `createWeatherMetricTile`, `createWaitRing`,
     `createCityHintTile`, `buildCityStep`, `readStoredCity`, `displayedWidgetItems`, `weatherTileShownNow`,
     `scheduleWeatherAppearanceCheck`, `checkWeatherTileAppeared`, `endWeatherLoad`, `startWeather`,
     `replayRememberedOnline`, `retryWeather`, `onBrowserOnline`, `endWeatherRetryCooldown`, `withTimeout`,
     `scheduleCityMessage`, `showCityMessage`, `dropShownCity`, `dropCityChange`, `storeCity`, `saveCity`, `takeNewCity`.
   - The small names beside them: `currentLocation`, `knownCity`, `drawWeather`, `sameCity`, `metricName`, and the constants
     `CITY_REQUEST_TIMEOUT_MS`, `HINT_TILE_SELECTOR`, `WAIT_RING_TURN_MS`.
   - Two functions that the inventory gave to other screens and that only write the state of `weather`: `forgetWeather`
     (`core`) and `takeStoredCity` (`firstRun`). They move, because after the move nothing outside the module may write
     this state (rule 3).
   - The two steps `cityWindowStep` and `cityStep`.
   - The tables `METRIC_LABELS`, `HIDE_COPY` and `METRIC_GLYPHS` become constants exported by `src/weatherScreen.js`
     (as `PICTURE_COPY` of `src/tileNodes.js`): nobody changes them. `metricName` is exported beside them as a pure
     function.

4. **What stays in `newtab.js`, although the inventory counted it as `weather`.**
   - `onTabVisibilityChange`: it is the handler of the return to the tab. Of the five statements after its check of the visibility one is about
     the weather (a call of `retryWeather`); the others start the re-read of the grid and of the theme and wake the first
     run and the message of an arrived grid. It stays, its
     owner is `core`, its text does not change.
   - `syncCityShown`: its body is `desktopShell?.update()`, the state of `windows`. It stays and is passed in through
     `deps`.
   - `hiddenMetrics`: it reads the items of the grid for the Add menu and the tile nodes and touches no state of
     `weather`. It stays and imports `METRIC_LABELS`.
   - The listeners of `visibilitychange` and `online`, the click handler of `retry-weather` and `set-city`, the calls of
     `readStoredCity` at load: they stand in the start block of `core` and call the same names as today.

5. **No screen touches the state of another (rule 3).** Every read or write of the moved state from outside becomes a call.
   A function that exists today keeps its name as a property of the returned object; the names of the new questions and
   requests are the implementer's.

   | Today, from another screen | After |
   |---|---|
   | `effectiveWeatherResult()`, `createWeatherMetricTile(...)`, `createCityHintTile(...)`, `scheduleWeatherAppearanceCheck()`, `retryWeather(options)`, `onBrowserOnline()`, `readStoredCity()`, `cancelCityAttempt()`, `scheduleCityMessage()`, `dropShownCity()`, `storeCity(city, options)`, `currentLocation()`, `knownCity()`, `forgetWeather()`, `takeStoredCity(city)` | the same fifteen, returned by the weather screen |
   | `promptLiveState` reads `weatherLocationKnown && !weatherLocationError` | a question: was the city read without an error |
   | `promptLiveState`, `takeStoredDesk`, `importGrid`, `dropCityClearedElsewhere` read `weatherLocation` | a question: the value of `weatherLocation` itself (the city as stored, or `null`). It is neither `currentLocation()` nor `knownCity()`, which also look at the result and at the error |
   | `importGrid` writes `cityHold = write.then(dropCityChange, () => {})` | a request that takes the promise of the write and does the same inside: a saving of a city waits for its end, and a later act wins. `dropCityChange` has no caller outside the module after this and is not returned |
   | the first run writes `cityPicker = picker` and `cityPicker = null` | a request: this is the open block of the city, or none |
   | the first run and the start block read `cityPicker` (`.city`, `.node`, `.accept`, `.rest`, `.escape`, the value itself) | a question: the open block of the city (the object, or `null`); the code that read the variable reads the answer |
   | `cityWindowStep`, `cityStep` | two properties of the returned object, read where the variable was read |
   | `METRIC_LABELS`, `HIDE_COPY`, `METRIC_GLYPHS`, `metricName` | exports of `src/weatherScreen.js`, imported by `newtab.js` |
   | `tile.dataset.favoriteAction = "retry-weather"`, `"set-city"` in the tile makers | unchanged: a mark on a node |

   Once `forgetWeather` and `takeStoredCity` have moved, nothing outside the module writes any of the 19 names except
   through the two requests of the table (`cityHold`, `cityPicker`). The reads that stay outside are those of
   `weatherLocation`, `weatherLocationError`, `weatherLocationKnown` and `cityPicker`: the questions of the table.

   What the module needs from others comes through `deps`:
   - of `core`: the weather service and the store of the city (both may be absent), the root of the grid, `renderFavorites`,
     the state of the grid with its two flags "newer" and "unreadable", the busy flag, `focusedWidgetId`, the id of the Edit
     grid tile;
   - of the status line: `showDesktopStatus`, `announce`, "is a persistent message shown", "is the chip hidden";
   - of the tile nodes: `markTextAlign`;
   - of `windows`: `closeDesktopDialog`, "is a window open", the refresh of the open Edit weather window
     (`weatherWindow?.sync()`), `syncCityShown`;
   - of `gridActions`: "is the Tidy up strip shown";
   - of `editFocus`: edit mode, `focusWidgetTarget`.

   A value that changes, and every name that `newtab.js` declares below the call of the factory, is passed as a function
   that reads it at the moment of use, never as a copy (decision 5 of `docs/page-services.md`). The weather service, the
   store of the city and the root of the grid are declared above the call and never change: they may be passed as values.

   **How `newtab.js` calls it.** The object of the factory is one top-level `const weatherScreen`; it is never
   destructured. For each of the fifteen functions that keeps its name, `newtab.js` keeps a function declaration of that
   name that only passes its arguments on, as long as code of `newtab.js` still calls it; a name with no caller left gets
   none. The new questions, the requests and the two steps have no pass-on: the code asks the object
   (`weatherScreen.<name>`). The pass-on functions of the status line and of the tile nodes that only the moved code
   called are deleted with their last caller.

6. **The order of what the page does at load does not change.** The moved code adds no listener and creates no node while
   `newtab.js` is evaluated; the only work of the factory at its call is the first value of the retry state
   (`createInitialWeatherUiState()`, pure). `newtab.js` calls `createWeatherScreen` at the place where
   `effectiveWeatherResult` stands today, below `createStatusLine` and above `createTileNodes`. While `newtab.js` is
   evaluated nothing above that line calls a pass-on of the weather screen (`createStatusLine` only keeps the function
   `scheduleCityMessage` and calls it later). Loading the file alone does nothing (rule 4).

7. **The map shrinks (rule 6).** The 19 state rows and the 5 binding rows of `weather` leave `test/newtabStateMap.js`; the
   object of the factory is one new `binding` row owned by `weather`. `STATE_LIMIT` goes from `{ state: 82, binding: 43 }`
   to `{ state: 63, binding: 39 }`; the new file has no top-level `let`, so `MODULE_STATE` gains no entry. If the move
   shows that one of the 24 cannot leave, the row stays, the limit is higher by one and the plan of the run says which
   name and why.

8. **Tests move with the code (rule 5).** A source assertion (`test/weatherSource.test.js` first of all, and any other test
   file that pins moved text or that `npm test` shows red after the move) reads the new file and keeps its meaning. For
   every moved name the implementer looks for every slice of the kind `topLevelFunction("<name>")` in `test/*.test.js`: on
   a one-line pass-on such a slice stays green and proves less, so it is moved too; the same holds for the helpers `fn` and
   `functionBody` and for a slice made with `code.search` and `indexOf("\n}\n")`. A test reads the text of the module
   without the two spaces of the factory (the helper `moduleSource` of `test/newtabSource.test.js`, or the same thing in
   the file that needs it): inside the factory a slice that ends at `\n}\n` would run to the end of the factory, so a
   positive check would stay green on the text of another function. An assertion that pins, in code that
   stays, a read of moved state that became a question is rewritten to the question and keeps its strictness. None is
   deleted or loosened, and an assertion of the kind "newtab.js does not contain X" keeps holding for `newtab.js` and is
   also held for the new file. The module gets its own test file that runs the factory with test `deps` and hand-made
   stand-ins (no browser, no new dependency): at least the questions and requests of decision 5, `forgetWeather`,
   `takeStoredCity`, `cancelCityAttempt`, and `effectiveWeatherResult` in its five outcomes (`null` while a known city is
   being changed, the result, the error, no city, `null`).

9. **The E2E stand.** The checks that read the head of the run by the name of the file or by a frame of the stack
   (`visual-moments`, `window-shell-2`) also take the new file, with the same expected numbers; the check of the packed
   files (`visual-font-1`) and `test/buildZip.test.js` count one file more (67). Every deliberate breakage whose patch no
   longer applies to the head of the run is re-made against the new file with the same breakage; before the merge the
   breakages are applied to the head of the run (`mutants.mjs --ref`).

10. **The live defects of the screen.** The rows of `tasks/backlog.md` about the weather tiles and the city are read
    against the moved code. None is fixed here (decision 2); a row that the move makes wrong (a file name, a function
    name) is corrected in the closing of the run.

11. **Documents.** `docs/architecture.md` names the module; `docs/design-system.md` (line 8) and the comments of
    `scripts/build-sample-page.mjs` that send the reader to `src/newtab.js` for the markup of a weather tile and of the hint
    tile name `src/weatherScreen.js`; `agent-config/reference/modules.md`, `screens.md` and
    `weather.md` (private) are brought up to date. `CHANGELOG.md` gets no line: behaviour does not change.

## Scope

- New: `src/weatherScreen.js`, `test/weatherScreen.test.js`.
- Changed: `src/newtab.js`, `test/newtabStateMap.js`, the source tests of decision 8, the number of packed files in
  `test/buildZip.test.js` (66 becomes 67), `docs/architecture.md`, `docs/design-system.md`, the comments of
  `scripts/build-sample-page.mjs`, this document's status. In the private repo: the stand
  checks and the breakages of decision 9, the reference files of decision 11.
- Not changed: `src/newtab.html`, every `.css`, `manifest.json`, `icons/`, `package.json`, every other module of `src/`.

## Non-goals

- Any change a person can see or hear, any change of timing or of the requests to Open-Meteo, any fix of a defect of the
  moved code.
- Moving any other screen, a part of `core`, or the pure weather modules that exist already.
- Splitting the module into tiles, load and city: one screen of the map is one module.
- Loading the module on demand (block C of the roadmap).
- New E2E scenarios: the behaviour has scenarios already, and they are the proof.

## Acceptance scenarios

### AS-WSC-01: the page behaves as before

- Given the build of this run and the build of `origin/main`.
- When the full E2E set runs with `--base origin/main`.
- Then every check passes, and the number of checks is the number of the same set on `origin/main` (26664 at `f12b5e9`)
  unless a check of decision 9 was adapted, in which case the plan names each changed check.
- Verified by: the full E2E run (`E2E-PASS`). This covers the four metric tiles in their states, the hint tile, the load at
  open, the manual and the automatic retry, the return to the tab and `online`, the city window and the city in the
  settings and in the first run, a city that another tab changed or removed, the import of a grid file with a city.

### AS-WSC-02: the speed and the weight stay inside the budget

- Given the same two builds.
- When the speed gate of the full run measures the first paint, the frame with all tiles, the JS heap and the package.
- Then no value is over its budget and no time is worse than the base by more than 1.10.
- Verified by: the `speedGate.mjs` entry of the same full run.

### AS-WSC-03: the deliberate breakages are still caught

- Given the 62 breakages of `e2e/mutants/`, those that no longer apply re-made (decision 9).
- When `mutants.mjs check --ref <head of the run>` runs, and then `run --set new --ref <head of the run>`.
- Then all 62 patches apply to the head and touch only `src/`, and all 62 are caught; each re-made one is caught by the
  scenarios its entry of `mutants.json` names, unchanged.
- Verified by: the two commands, once, on the head that the code review passed; a later commit in `src/` repeats it for
  the breakages of the changed files.

### AS-WSC-04: the module keeps the rules

- Given the new file.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes with the limits of decision 7: no top-level `let` in the new file, 19 fewer state
  rows and 4 fewer binding rows for `newtab.js` (5 leave, 1 comes).
- And when a top-level `let` is added to the new file, or a `let` to the top of `newtab.js`, the same test fails and names
  it.
- Verified by: `npm test`; the second step by mutation on the real files, with the file restored after.

### AS-WSC-05: nothing of the moved state is reached from outside

- Given `src/newtab.js` after the move.
- When its text is searched for the 19 moved state names.
- Then none occurs as a variable: comments and strings are taken out first, a match is a whole identifier
  (`weatherLocation` is not found in `weatherLocationStore`), and a property name after a dot does not count.
- And `src/weatherScreen.js` imports neither `newtab.js` nor another screen module.
- Verified by: a source test added by this run for the names; the import ban on `newtab.js` by the existing test of
  run 94; the ban between screen modules by review.

### AS-WSC-06: loading the module does nothing

- Given the new file.
- When it is imported in the unit test, where no `document` exists.
- Then the import does not throw, and nothing is created until the factory is called.
- Verified by: `test/weatherScreen.test.js`.

### AS-WSC-07: the moved code is the same code

- Given the diff of `src/` of this run.
- When each moved function is compared with its body on `origin/main`.
- Then the differences are only those decision 2 allows.
- Verified by: the code review, function by function.

### AS-WSC-08: a request for the stored city is made only while a weather tile is shown

- Given the invariant of `CLAUDE.md` about Open-Meteo.
- When the moved `startWeather`, `retryWeather` and `checkWeatherTileAppeared` are read after the move.
- Then `startWeather` and `retryWeather` still leave before any call of the service unless a weather tile is shown;
  `checkWeatherTileAppeared` still takes "is a tile shown" from the state of the grid at the moment of the call and gives
  it to `weatherAppearanceDecision`, which starts nothing without a shown tile; all as on `origin/main`.
- Verified by: the code review, and the scenarios of AS-WSC-01 that count the requests.

## Review focus

- Decision 2 against the diff: a "small cleanup" inside a moved body is a finding.
- Decision 5: every former outside read and write is in the table; look for one that became a second copy of the state (a
  flag kept in `newtab.js` beside the one in the module) or a value passed once instead of a function. The state of the
  grid, its two flags, edit mode, the busy flag and the open window change during the life of the page.
- The generation and the token of the retry: `forgetWeather`, `takeStoredCity` and `takeNewCity` raise them in the same
  order as today, so a late answer is dropped as today.
- `cityPicker`: the first run and the city steps share one value; after the move there is still one, inside the module.
- `cityHold`: the promise the module keeps is the same chain as today (`write.then(dropCityChange, () => {})`).
- Decision 4: `onTabVisibilityChange` is unchanged text.
- Decision 8: no source assertion lost its strictness by moving.
- Decision 9: an adapted stand check still fails on the breakage it was made for.

## Accepted exceptions

1. The unit test of the module uses hand-made stand-ins, so it proves the state, the questions and the requests, not the
   look or the real events; those are proved by the E2E set.
2. The ban on a screen module importing another screen module has no test in this run.
3. `newtab.js` gains one top-level `const` (the object); it is on the map as a `binding` row.
4. The first paint loads one more file. The gate of AS-WSC-02 judges it.
5. Two functions change their owner against the inventory of run 94 (`forgetWeather`, `takeStoredCity` come to `weather`),
   and three names stay in `newtab.js` (`onTabVisibilityChange`, `syncCityShown`, `hiddenMetrics`): decisions 3 and 4.

## Changed after the review of the spec

- Decision 5: the paragraph under the table said which names have no outside reader and was wrong; it now says what is
  written and what is read outside. `dropCityChange` is not returned (its one outside call goes into the request of
  `cityHold`): fifteen functions keep their name, not sixteen. The question about `weatherLocation` is the raw value.
- Decision 8: the slice of a function inside a factory (the two spaces), the helpers `fn` and `functionBody`; five outcomes
  of `effectiveWeatherResult`.
- AS-WSC-08: `checkWeatherTileAppeared` does not leave by itself, it passes "is a tile shown" to the pure rule.
- Decisions 1, 4, 6, 11, Scope and AS-WSC-05: the two imports named, the count of statements, the reason of the place of
  the call, `docs/design-system.md` and `scripts/build-sample-page.mjs`, how the source test matches a name.
