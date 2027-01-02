# The windows and the actions of the grid leave `newtab.js`

## Status

`implemented`. No change of behaviour: the code moves, it is not rewritten. Run 99.

## Why

`src/newtab.js` is one file of 2852 lines. Run 94 (`docs/newtab-state-map.md`) mapped its top-level state to eleven screens
and wrote the rules of a screen module; runs 95 to 98 moved the three page services, the weather screen, the first run and
the settings out (`docs/page-services.md`, `docs/weather-screen.md`, `docs/first-run-screen.md`,
`docs/settings-screen.md`). This run moves two screens of the map that call each other:

| Screen of the map | What it is | Lines in `newtab.js` | State rows | Binding rows |
|---|---|---|---|---|
| `windows` | The host of the windows (link, weather, confirmations), the click guard after a close, the reveal of an added link | about 640, in four places (174 to 211, 275 to 448, 550 to 607, 657 to 1029) | 10 | 0 |
| `gridActions` | The panel of edit mode: Tidy up, Size for all, the grid lines; the confirmed delete of a link, the hide and the return of a weather tile | about 250, in three places (line 64, 1048 to 1267, 1300 to 1329) | 2 | 6 |

Numbers: a scan of `main` at `96ea0c7`.

For a person nothing changes: no text, no look, no order of focus, no timing, no read or write of the storage more or less.

Data compatibility: not required (nothing stored changes).

## Decisions

1. **One run, two modules.** `windows` names 10 names of `gridActions` and `gridActions` names 6 of `windows`
   (`agent-config/reference/screens.md` of run 94, confirmed on `96ea0c7`: the window builder takes the texts, the
   pictures and the actions of the three confirmations of the panel; the panel opens and closes windows, reads the open
   window and arms the click guard). Two runs one after the other would each pay a full E2E run, the 62 breakages and a
   design review, and the first would add about sixteen one-line pass-ons to `newtab.js` that the second deletes. So
   both screens move in one run. They stay two modules, one per screen of the map: `src/windowsScreen.js` exports
   `createWindowsScreen(deps)` and `src/gridActionsScreen.js` exports `createGridActionsScreen(deps)`, and both follow
   the seven rules of `docs/newtab-state-map.md` ("Rules of a screen module"). Neither imports the other, `newtab.js`
   or another screen module (`statusLine.js`, `pageTooltip.js`, `tileNodes.js`, `weatherScreen.js`,
   `firstRunScreen.js`, `settingsScreen.js`): what one needs of the other comes through `deps`, as a function that
   `newtab.js` passes and that reads the other object at the moment of use. Each module imports the pure modules and the
   shared components its code uses today (`linkWindow.js`, `weatherWindow.js`, `confirmWindows.js`, `windowShell.js`,
   `desktopUiState.js`, `sizeForAll.js`, `desktopLayout.js`, `iconPicture.js`, `favoriteIcon.js`, `favoritesShared.js`,
   `colorValue.js`, `icons.js`, `widgetsShared.js`, `widgetsStore.js`, and whatever else `newtab.js` imports for this
   code today). An import of `newtab.js` that no code of `newtab.js` uses after the move is removed.

2. **The code moves, it is not rewritten.** The body of every moved function, listener and constant stays the same
   statement for statement, with its comments and in the same order, except what the move itself needs: a name of
   another screen becomes a call of `deps`, a name that other screens used becomes a property of the returned object,
   and an assignment to the state of another screen becomes a call of a function of its owner (decision 5). No behaviour
   is fixed, improved or simplified on the way; a defect seen in the moved code becomes a row of the backlog.

3. **What moves into `src/windowsScreen.js`.**
   - The click guard: `POST_CLOSE_CLICK_GUARD_MS`, `postCloseGuardUntil`, `armPostCloseClickGuard`,
     `postCloseGuardActive`, `clearPostCloseClickGuard` and the two capturing listeners of `document` (`click`,
     `mousedown`).
   - The controls of the windows: `PICTURE_SLOW_READ_MS`, `createSegmentedOption`, `createOptionLabel`,
     `createSegmentedControl`, `createToggleGroup`, `emojiPickerHint`, `colorPick`, `createColorButton`, `readSize`.
   - The colour of a link: `drawEmojiCanvas`, `resolveAutoBackgroundColor`, `refreshAutoAccent`.
   - The reveal of an added link: `ADDED_HIGHLIGHT_MS`, `ADDED_EDGE_MARGIN_PX`, `justAdded`, `justAddedTimer`,
     `clearJustAdded`, `applyJustAdded`, `isSafelyInsideWindow`, `revealAddedTile`.
   - The host: `ADD_TILE_SELECTOR`, `DIALOG_BACKDROP_GUARD_MS`, `desktopDialogRoot`, `desktopShell`, `linkWindow`,
     `weatherWindow`, `desktopDialogOpener`, `desktopDialogOpenedAt`, `openLinkWindow`, `sourcesWith`,
     `pickScreenColor`, `cleanTileCopy`, `createStageTile`, `openWeatherWindow`, `saveWeather`, `saveLink`,
     `finishLinkSave`, `createStageMetric`, `stageOf`, `openConfirm`, `buildDialogContent`, `syncCityShown`,
     `ignoreSecondClick`, `openDesktopDialog`, `closeDesktopDialog`, `quietUnreadableAlert`.

   All of it goes into the closure of the factory, in the order of the file today, but two plain strings and numbers
   that `newtab.js` keeps reading by name: `ADD_TILE_SELECTOR` and `DIALOG_BACKDROP_GUARD_MS` are exported constants of
   the module (as `HIDE_COPY` is of `weatherScreen.js`), and `newtab.js` imports them.

   **What moves into `src/gridActionsScreen.js`:** the node `#grid-actions` (the `const gridActions` of line 64, a
   `querySelector` with no other effect), `TIDY_COPY`, `ALREADY_TIDY_MESSAGE`, `TIDY_STRIP_MS`, `tidyButton`,
   `sizeForAllButton`, `GRID_LINES_KEY`, `gridLines`, `gridLinesButton`, `showGridLines`, `readGridLines`, the `click`
   listener of the grid lines button, the `storage` listener of `window`, the first call of `readGridLines`,
   `gridStrip`, `tidyStrip`, `windowRows`, `drawnFills`, `copyDrawnIcon`, `syncSizeStage`, `syncSizeForAllDialog`,
   `pressSizeForAll`, `pressTidy`, `confirmTidy`, `undoTidy`, `tickTidyStrip`, `showTidyStrip`, `endTidyStrip`,
   `confirmDeleteFavorite`, `hideWeatherMetric`, `restoreWeatherMetric`. All of it goes into the closure of the factory,
   in the order of the file today.

4. **What stays in `newtab.js`.**
   - `itemById`, `openedAsOptions`, `theme`, `ignoreHeldEnter`, `resetGrid` and the four messages of the grid
     (`LAYOUT_RESET_MESSAGE` and the three beside it): they are `core` on the map.
   - `focusWidgetTarget`, `neighborTargets`, `handleEditModeClick`, the Add menu, `syncGridActions`, `setEditMode`,
     `tabTrapFocusables`: they are `editFocus` and move in the next run. They reach the panel and the open window
     through the two objects.
   - The start block with its listeners (the click of the grid, Escape, the Tab trap, the press on the background):
     `core`.

5. **No screen touches the state of another (rule 3).**

   The moved code assigns to the state of `core` in four places today. Each becomes a call of a one-line function of
   the owner in `newtab.js`, as `setGridState` and `markRowOffsetStale` of run 97 are:

   | Today, in the moved code | After |
   |---|---|
   | `widgetsState = result.state` in `refreshAutoAccent` | the existing `setGridState` |
   | `desktopUi = openDialog(desktopUi, dialog)` and the two `desktopUi = closeDialog(desktopUi)` in the host | a new `setDesktopUi(ui)` of `core`; the moved code reads the value through `deps` at the moment of use |
   | `rowOffsetStale = true` in `pressTidy`, `confirmTidy` and `undoTidy` | the existing `markRowOffsetStale` |
   | `pageRowOffset = held.row` in `undoTidy` | a new `setPageRowOffset(row)` of `core` |

   Outside code that reads the state of the two screens today gets a question of the owner instead:

   | Today, from another screen | After |
   |---|---|
   | `desktopDialogRoot` (the live line of the status, `windowOpen` of the weather and of the first run, the root of the settings, `handleEditModeClick`, `activateAddTile`, `leaveEditModeAfterFailedHeal`, `recoverFromGoneLink`, `beginPointerDrag`, the Tab trap of the start block; and the moved code of the panel: `pressSizeForAll`, `pressTidy`, `confirmTidy`, `tickTidyStrip`, `confirmDeleteFavorite`, `hideWeatherMetric`) | `dialogRoot()` of the windows screen: the root node of the open window or `null` |
   | `desktopShell` (`theme.onChange`, the settings, Escape in the start block) | `dialogShell()` of the windows screen: the shell of the open window or `null` |
   | `weatherWindow?.sync()` (`renderFavorites`, the weather screen) | `syncWeatherWindow()` of the windows screen, which does exactly this |
   | `colorPick` (Escape in the start block: the test and `abort()`) | `openColorPick()` of the windows screen: the open picker (its `AbortController`) or `null` |
   | `desktopDialogOpener` (read by `confirmDeleteFavorite` and `hideWeatherMetric`, which are the other moved screen) | `dialogOpener()` of the windows screen |
   | `tidyStrip` (`tidyStripShown` of the weather screen) | `tidyStripShown()` of the grid actions screen: a boolean |
   | `tidyButton`, `sizeForAllButton` (the `keydown` listeners of the start block, the focus at the close of a confirmation of the panel) | the properties `tidyButton` and `sizeForAllButton` of the grid actions screen (nodes that never change) |
   | the node `#grid-actions` (`syncGridActions`, `setEditMode`) | the property `panel` of the grid actions screen |

   Functions of the two screens that other code calls today are returned by their object under the same names:
   of the windows screen `armPostCloseClickGuard`, `postCloseGuardActive`, `clearPostCloseClickGuard`,
   `createOptionLabel`, `readSize`, `refreshAutoAccent`, `applyJustAdded`, `isSafelyInsideWindow`, `cleanTileCopy`,
   `createStageTile`, `syncCityShown`, `openDesktopDialog`, `closeDesktopDialog`; of the grid actions screen
   `windowRows`, `drawnFills`, `copyDrawnIcon`, `syncSizeForAllDialog`, `confirmTidy`, `confirmDeleteFavorite`,
   `hideWeatherMetric`, `restoreWeatherMetric`, `endTidyStrip`, and the table `TIDY_COPY` as a property. A moved name
   that nothing outside its module uses is not returned. So the object of the windows screen has exactly these
   eighteen names: the thirteen functions above and `dialogRoot`, `dialogShell`, `syncWeatherWindow`, `openColorPick`,
   `dialogOpener`; and the object of the grid actions screen exactly these fourteen: the nine functions above,
   `TIDY_COPY`, `tidyStripShown`, `tidyButton`, `sizeForAllButton`, `panel`.

   What the moved code reads of others it gets through `deps`: of `core` the grid state, the busy flag, the state of
   the page UI (`desktopUi`), the root of the grid and the bar, the stores and the services, `iconSources`,
   `EDIT_TILE_ID`, `openedAsOptions`, `itemById`, `resetGrid`, `currentColumns`, `viewportWidth`, `applyGridMetrics`,
   `placeTile`, `renderFavorites`, `refreshDeskOnReturn`, `runDesktopMutation`, `focusedWidgetId`,
   `scheduleDeferredDeskRefresh`, `noteReReadState`, `windowKey`, the row offset and its window; of `editFocus`
   `closeAddMenu`, `focusWidgetTarget`, `neighborTargets`; of `drag` `prefersReducedMotion`; of the status line
   `rootPx`, `announce`, `showDesktopStatus`, `ensureFailureShown`, `writeActionRoom`; of the tooltip `hideTooltip`; of
   the tile nodes the makers of tiles and pictures the code names today; of the weather screen
   `effectiveWeatherResult`, `knownCity`, `currentLocation`, `createWeatherMetricTile`, `createCityHintTile`,
   `scheduleCityMessage`, `cityWindowStep`, and the exports `metricName` and `HIDE_COPY` (passed by `newtab.js`, which
   imports them already) and the export `PICTURE_COPY` of the tile nodes (passed the same way); of the settings screen
   `settingsStep`. The grid actions screen gets of the windows screen `openDesktopDialog`, `closeDesktopDialog`,
   `armPostCloseClickGuard`, `createOptionLabel`, `readSize`, `cleanTileCopy`, `dialogRoot` and `dialogOpener`; the
   windows screen gets of the grid actions screen `TIDY_COPY`, `windowRows`, `drawnFills`, `copyDrawnIcon`,
   `syncSizeForAllDialog`, `confirmTidy`, `confirmDeleteFavorite`, `hideWeatherMetric` and the two buttons.

   A value that changes, and every name that `newtab.js` declares below the call of the factory, is passed as a function
   that reads it at the moment of use, never as a copy (decision 5 of `docs/page-services.md`). A constant, a store, a
   node or an object declared above the call that never changes may be passed as a value.

   **How `newtab.js` calls them.** Each object is one top-level `const` (`windowsScreen`, `gridActionsScreen`), never
   destructured. For a returned function that code of `newtab.js` still calls, `newtab.js` keeps a one-line function
   declaration with the old name that only passes on; a name whose only users are the `deps` of other factories gets no
   pass-on, the `deps` line calls the object. A pass-on of an earlier screen (the status line, the tile nodes, the
   weather screen) that only the moved code called is deleted with its last caller. The block of each of the two calls
   is pinned by a test that compares it with the exact list of its lines (as `test/settingsScreen.test.js` does); a pin
   of one line of `deps` is cut from the call of its own factory, not searched in the whole file. The calls of the
   factories of the earlier screens change where they name a moved name (`windowLiveLine` and `endTidyStrip` of the
   status line; `closeDesktopDialog`, `windowOpen`, `refreshWeatherWindow`, `syncCityShown`, `tidyStripShown` of the
   weather screen; `windowOpen`, `dialogBackdropGuardMs`, `cleanTileCopy`, `createStageTile`, the two guards and
   `refreshAutoAccent` of the first run; `openDesktopDialog`, `closeDesktopDialog`, `desktopShell`,
   `desktopDialogRoot` of the settings), and the exact lists of their tests change with them, each line to the new
   source and nothing else.

6. **The order of what the page does at load does not change.**
   - The only work of the windows code while `newtab.js` is evaluated is the registration of the two capturing
     listeners of `document`. `newtab.js` calls `createWindowsScreen` where the click guard stands today (above the
     call of the weather screen), so the two listeners are registered at the same place of the evaluation, before every
     listener that is registered after them today. The factory calls nothing of `deps` while it runs.
   - The work of the grid actions code while `newtab.js` is evaluated is: the two buttons of the panel (through the
     maker of the tile nodes), the button of the grid lines (through `createOptionLabel` of the windows screen), their
     three `click` listeners, the three buttons appended to the panel, the `storage` listener of `window`, the first
     `readGridLines` (one read of `localStorage`, one attribute of the grid root and one of the button) and the lookup
     of `#grid-strip`. `newtab.js` calls `createGridActionsScreen` where `TIDY_COPY` stands today (below `resetGrid`),
     so all of it happens at the same place of the evaluation and in the same order. While it runs the factory calls of
     `deps` only these two makers.
   - Loading either file alone does nothing (rule 4).

7. **The map shrinks (rule 6).** The ten state rows of `windows` and the two of `gridActions` leave
   `test/newtabStateMap.js`, and so do the six binding rows of `gridActions` (`gridActions`, `TIDY_COPY`, `tidyButton`,
   `sizeForAllButton`, `gridLinesButton`, `gridStrip`). The two objects of the factories are two new `binding` rows,
   owned by `windows` and by `gridActions`. `STATE_LIMIT` goes from `{ state: 43, binding: 29 }` to
   `{ state: 31, binding: 25 }`; the new files have no top-level `let`, so `MODULE_STATE` gains no entry. If the move
   shows that a row cannot leave, the row stays, the limit is higher by one and the record of the run says which name
   and why.

8. **Tests move with the code (rule 5).** A source assertion (`test/newtabSource.test.js` first of all, and any other
   test file that pins moved text or that `npm test` shows red after the move) reads the new file and keeps its
   meaning. For every moved name the implementer looks for every slice of the kind `topLevelFunction("<name>")` in
   `test/*.test.js`: on a one-line pass-on such a slice stays green and proves less, so it is moved too; the same holds
   for the helpers `fn`, `functionBody`, `between`, `betweenIn` and `functionText` and for a slice made with
   `code.search` and `indexOf("\n}\n")`. A check of the kind "exactly N places" or "one place" counts `newtab.js` and
   the new files together; such checks that are green only because a `deps` line names the thing are found by a run of
   the tests with the read of `newtab.js` replaced by the page plus the new modules. The lists of screen modules that
   no red test will point at get the two new files (those that name `settingsScreen.js` in
   `test/newtabSource.test.js`, `test/dialogTitles.test.js`, `test/statusLine.test.js`, and any other list that names
   it). A test reads the text of a module without the two spaces of the factory. None is deleted or loosened, and an
   assertion of the kind "newtab.js does not contain X" keeps holding for `newtab.js` and is also held for the new
   files. Each module gets its own test file that runs the factory with test `deps` and hand-made stand-ins (no
   browser, no new dependency): at least the import without a `document`; the returned object with exactly the names
   of decision 5; for the windows screen the call of the factory that asks nothing of `deps`, the click guard (armed,
   active, cleared) and `readSize`; for the grid actions screen the call of the factory that asks of `deps` only the
   two makers of decision 6.

9. **The E2E stand.** The checks that read the head of the run by the name of the file or by a frame of the stack
   (`visual-moments`, `window-shell-2`, and any other that the search by `newtab.js` and `settingsScreen` in
   `e2e/scenarios` and `e2e/lib` shows to depend on moved code) also take the two new files, with the same expected
   numbers; the check of the packed files (`visual-font-1`) and `test/buildZip.test.js` count two files more (71). An
   adapted check of a stack frame is proved by a breakage that has no frame of `newtab.js` in its stack. Every
   deliberate breakage whose patch no longer applies to the head of the run is re-made against the new file with the
   same breakage; before the merge the breakages are applied to the head of the run (`mutants.mjs --ref`).

10. **The live defects of the two screens.** The rows of `tasks/backlog.md` whose place is in the moved code (226,
    230, 281, 365) and those about the windows whose place is in the shared components (342, 343, 348, 349) are read
    against the moved code. None is fixed here (decision 2); a row that the move makes wrong (a file name, a function
    name, a line) is corrected in the closing of the run.

11. **Documents.** `docs/architecture.md` names the two modules (a row each, and the row of `src/newtab.js` says what
    is left in it); the comments of `scripts/build-sample-page.mjs` that send the reader to `src/newtab.js` for moved
    code, and its list of the modules whose markup the sample follows, name the new files; `README.md` names the new
    files where the list of the files does; the line of `docs/design-system.md` that sends the reader to
    `src/newtab.js` for the strip of Tidy up names `src/gridActionsScreen.js`, and its first section's list of the
    files whose builders the sample copies gets `src/windowsScreen.js` and `src/gridActionsScreen.js`; `agent-config/reference/modules.md` and `screens.md` (private) are brought
    up to date, and any other reference file that sends the reader to `newtab.js` for moved code. `CHANGELOG.md` gets
    no line: behaviour does not change.

## Scope

- New: `src/windowsScreen.js`, `src/gridActionsScreen.js`, `test/windowsScreen.test.js`,
  `test/gridActionsScreen.test.js`.
- Changed: `src/newtab.js`, `test/newtabStateMap.js`, the source tests of decision 8, the exact lists of the calls of
  the earlier factories (decision 5), the number of packed files in `test/buildZip.test.js` (69 becomes 71),
  `docs/architecture.md`, `README.md`, two lines of `docs/design-system.md`, the comments of
  `scripts/build-sample-page.mjs`, this document's status. In the
  private repo: the stand checks and the breakages of decision 9, the reference files of decision 11.
- Not changed: `src/newtab.html`, every `.css`, `manifest.json`, `icons/`, `package.json`, every other module of
  `src/`.

## Non-goals

- Any change a person can see or hear, any change of timing or of the reads and writes of the storage, any fix of a
  defect of the moved code.
- Moving `editFocus`, `drag` or a part of `core`, or the shared components of the windows that exist already
  (`linkWindow.js`, `weatherWindow.js`, `confirmWindows.js`, `windowShell.js`).
- Moving the controls of the windows (`createSegmentedControl` and those beside it) to a shared component of their
  own: they are `windows` on the map and move with it; another home is another change.
- Loading the modules on demand (block C of the roadmap).
- New E2E scenarios: the behaviour has scenarios already, and they are the proof.

## Acceptance scenarios

### AS-WGA-01: the page behaves as before

- Given the build of this run and the build of `origin/main`.
- When the full E2E set runs with `--base origin/main`.
- Then every check passes, and the number of checks is the number of the same set on `origin/main` (26664 at
  `96ea0c7`) unless a check of decision 9 was adapted, in which case the plan names each changed check.
- Verified by: the full E2E run (`E2E-PASS`). This covers Add link and Edit link with their steps, the pictures, the
  emoji, the colours and the screen picker; Edit weather; the five confirmations (delete, hide, reset, tidy, size for
  all) with a failed write and a gone tile; the city window and the settings window opened through the host; the
  backdrop, Escape, the double click and the click guard after a close; the focus after every close, narrow and wide,
  low and high; the ring of an added link that is off screen; the panel of edit mode, Tidy up with its strip and Undo,
  Size for all with its picture, the grid lines in two tabs; the keyboard on all of them.

### AS-WGA-02: the speed and the weight stay inside the budget

- Given the same two builds.
- When the speed gate of the full run measures the first paint, the frame with all tiles, the JS heap and the package.
- Then no value is over its budget and no time is worse than the base by more than 1.10.
- Verified by: the `speedGate.mjs` entry of the same full run.

### AS-WGA-03: the deliberate breakages are still caught

- Given the 62 breakages of `e2e/mutants/`, those that no longer apply re-made (decision 9).
- When `mutants.mjs check --ref <head of the run>` runs, and then `run --set new --ref <head of the run>`.
- Then all 62 patches apply to the head and touch only `src/`, and all 62 are caught; each re-made one is caught by
  the scenarios its entry of `mutants.json` names, unchanged.
- Verified by: the two commands, once, on the head that the code review passed; a later commit in `src/` repeats it
  for the breakages of the changed files.

### AS-WGA-04: the modules keep the rules

- Given the two new files.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes with the limits of decision 7: no top-level `let` in the new files, 12 fewer
  state rows and 4 fewer binding rows for `newtab.js` (6 leave, 2 come).
- And when a top-level `let` is added to either new file, or a `let` to the top of `newtab.js`, the same test fails
  and names it.
- Verified by: `npm test`; the second step by mutation on the real files, with the file restored after.

### AS-WGA-05: nothing of the moved code is reached from outside

- Given `src/newtab.js` after the move.
- When its text is searched for the moved names of decision 3.
- Then none occurs as a variable but the pass-ons of decision 5 and the two imported constants: comments and strings
  are taken out first, a match is a whole identifier, and neither a property name after a dot
  (`windowsScreen.openDesktopDialog` is a read of the object) nor the key of an object literal
  (`closeDesktopDialog: () => ...` in the `deps` of another factory) counts. A `deps` line that is a shorthand property
  of a moved name today (`armPostCloseClickGuard,`) becomes a key with its value.
- And neither new file imports `newtab.js` or a screen module, the other new file included.
- And no top-level name or import of `newtab.js` occurs in a new file as a bare identifier, unless the file imports it
  or declares it itself (a property after a dot and the key of an object literal do not count): a forgotten one would throw only when a window reaches
  that line.
- Verified by: a source test added by this run for the names and the bare identifiers, for each file; the import ban
  on `newtab.js` by the existing test of run 94; the ban between screen modules by a source test of this run for both
  files.

### AS-WGA-06: loading a module does nothing

- Given each new file.
- When it is imported in the unit test, where no `document` exists.
- Then the import does not throw, and nothing is created until the factory is called. The call of
  `createWindowsScreen` adds the two listeners of `document` and calls no function of `deps`. The call of
  `createGridActionsScreen` does the work of decision 6 and calls of `deps` only the two makers.
- Verified by: `test/windowsScreen.test.js` and `test/gridActionsScreen.test.js`.

### AS-WGA-07: the moved code is the same code

- Given the diff of `src/` of this run.
- When each moved unit is compared with its text on `origin/main`.
- Then the differences are only those decision 2 allows, and the units of each module stand in the order they have in
  `newtab.js` today.
- Verified by: the code review, unit by unit.

### AS-WGA-08: the wiring of the factories is pinned

- Given the calls of `createWindowsScreen` and `createGridActionsScreen` in `src/newtab.js`, and the changed calls of
  the four earlier factories.
- When one of their lines is changed (a dependency that answers a constant instead of reading the value, a line
  removed, a dependency of one screen pointed at the other object).
- Then `npm test` fails and names the block.
- Verified by: the tests of decision 5 that compare each block with the exact list of its lines; once by mutation on
  the real file for each of the two new blocks, with the file restored after.

### AS-WGA-09: the order at load is the same

- Given `src/newtab.js` after the move.
- When its text is read from the top.
- Then the call of `createWindowsScreen` stands above the call of `createWeatherScreen` and below the declarations of
  the grid state that stood above the click guard, and the call of `createGridActionsScreen` stands below `resetGrid`
  and above `focusWidgetTarget`; no statement that registers a listener or touches the page at load has changed its
  place against the others.
- Verified by: a source test of this run for the two places; the code review for the rest; the full E2E run (the click
  guard against the listeners of the grid, the grid lines before edit mode can start).

## Review focus

- Decision 2 against the diff: a "small cleanup" inside a moved body is a finding.
- Decision 5: a value passed once instead of a function. The open window, its shell, the busy flag, the grid state and
  the state of the page UI are read at the moment of use. `closeDesktopDialog` reads the kind and the id of the open
  window before it closes it, as today.
- `openDesktopDialog`: the order of its statements is unchanged: the Add menu, the status, the opener, the state, the
  content (with the state put back when the content throws), the live line, the backdrop and its guards, the tooltip,
  `inert`, the nodes, the focus.
- `closeDesktopDialog`: the order is unchanged: the picker, the fallbacks, the dispose, the nodes, `inert`, the state,
  the focus of the panel button, the click guard and the address, the focus of the target, the city message, the
  deferred re-read.
- `confirmTidy` and `undoTidy`: the row offset is held before the write and put back only for the same window.
- The two screens reach each other only through `newtab.js`; a dependency that holds the other object itself, or a
  copy of its state, is a finding.
- Decision 6: nothing of `deps` is called by `createWindowsScreen`, and only the two makers by
  `createGridActionsScreen`; the two listeners of the click guard stay the first capturing listeners of `document`
  that the page registers for `click` and `mousedown`, if they are today.
- Decision 8: no source assertion lost its strictness by moving.
- Decision 9: an adapted stand check still fails on the breakage it was made for.

## Accepted exceptions

1. The unit tests of the modules use hand-made stand-ins, so they prove the shape of the objects, the click guard and
   the work at the call, not the windows themselves; the windows and the panel are proved by the E2E set.
2. `newtab.js` gains two top-level `const` (the objects); they are on the map as `binding` rows.
3. The first paint loads two more files. The gate of AS-WGA-02 judges it.
4. `core` gains two one-line functions that another screen calls to change its state (`setDesktopUi`,
   `setPageRowOffset`). They are the price of rule 3 while the state of the page UI and the row offset live in
   `newtab.js`; the run of the core decides their last home.
5. The controls of the windows (`createOptionLabel` and those beside it) are reached by the grid actions screen through
   `deps`, although they are pure makers of nodes: moving them to a shared component is another change (Non-goals).
6. `windowRows` is returned by the grid actions screen and called by the render of the grid, because the inventory of
   run 94 gave it to `gridActions`; the run of the core may take it.

## Changed after the review of the spec

- Decision 5: the questions, the request and the nodes of the two objects have names (`dialogRoot`, `dialogShell`,
  `syncWeatherWindow`, `openColorPick`, `dialogOpener`, `tidyStripShown`, `tidyButton`, `sizeForAllButton`, `panel`),
  the two objects are listed whole, and what each of the two screens gets of the other is listed.
- Decision 5: `PICTURE_COPY` of the tile nodes comes through `deps`.
- AS-WGA-05: the key of an object literal does not count as a use of a moved name.
- Decision 11 and Scope: one line of `docs/design-system.md`.
- Decision 11 and Scope (round 2): the list of files in the first section of `docs/design-system.md` too.
