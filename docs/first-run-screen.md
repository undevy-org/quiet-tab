# The first run leaves `newtab.js`

## Status

`implemented`. No change of behaviour: the code moves, it is not rewritten. Run 97.

## Why

`src/newtab.js` is one file of 3728 lines. Run 94 (`docs/newtab-state-map.md`) mapped its top-level state to eleven screens
and wrote the rules of a screen module; run 95 (`docs/page-services.md`) moved the three page services out, run 96
(`docs/weather-screen.md`) the weather screen. This run moves the second whole screen: `firstRun`, the two-step wizard of
the first run and the grid that Chrome Sync brings while the wizard is open.

| Screen of the map | Units in `newtab.js` | State rows | Binding rows | Touched from other screens |
|---|---|---|---|---|
| `firstRun` | 29 functions of the inventory (28 of them move) and 2 small names, about 550 lines | 20 | 2 | 5 of the 20 state names are read outside the screen, none is written there |

Numbers: a scan of `main` at `80dd070`.

For a person nothing changes: no text, no look, no order of focus, no timing, no read or write of the storage more or less.

Data compatibility: not required (nothing stored changes).

## Decisions

1. **One module.** `src/firstRunScreen.js` exports `createFirstRunScreen(deps)` and follows the seven rules of
   `docs/newtab-state-map.md` ("Rules of a screen module"). `newtab.js` calls the factory once. The module imports the pure
   and service modules this code uses today (`cityPrompt.js`, `onboardingWizard.js`, `onboardingStarters.js`,
   `onboardingStore.js`, `onboardingSync.js`, `gridPreview.js`, `cityPicker.js`, `windowShell.js`, `favoriteIcon.js`,
   `icons.js`, `weatherApi.js`, `weatherStore.js`, `widgetsStore.js`, `widgetsShared.js`, `desktopLayout.js`, and whatever
   else `newtab.js` imports for this code today). It imports neither `newtab.js` nor another screen module
   (`statusLine.js`, `pageTooltip.js`, `tileNodes.js`, `weatherScreen.js`): the table `METRIC_LABELS` of the weather
   screen comes through `deps`.

2. **The code moves, it is not rewritten.** The body of every moved function stays the same statement for statement, except
   what the move itself needs: a name of another screen becomes a call of `deps`, a top-level `let` becomes a `let` of the
   closure, a name that other screens used becomes a property of the returned object. No behaviour is fixed, improved or
   simplified on the way; a defect seen in the moved code becomes a row of the backlog.

3. **What moves.**
   - State, all 20 names: `onboardingWizardShownThisLoad`, `onboardingWizardRoot`, `onboardingWizardHadFocus`,
     `wizardShell`, `wizardWorks`, `wizardStepAt`, `onboardingStarterChecks`, `onboardingStartersCommitted`,
     `onboardingFlagWriteFailedOnce`, `wizardPreview`, `wizardCityStep`, `wizardStartersStep`, `onboardingHealOutcome`,
     `arrivalCreatedAt`, `onboardingOwnIds`, `arrivalHeld`, `arrivalAgain`, `arrivalWake`, `arrivalRun`,
     `arrivalMessageWaits`, with their comments.
   - The two steps `cityWizardStep` and `startersStep` (the two binding rows).
   - Functions of the inventory: `promptLiveState`, `maybeShowOnboardingWizard`, `syncWizardStep`, `holdWizard`,
     `drawPreviewTile`, `createPreviewMetric`, `showWizardPreview`, `createWizardButton`, `showStarters`, `continueWizard`,
     `createOnboardingStarterIcon`, `lockStarters`, `pressWizard`, `buildOnboardingWizard`, `hideOnboardingWizard`,
     `showWizardHealOutcome`, `layOutFinishIsland`, `showFinishError`, `closeFinishedWizard`, `closeOnboardingWizard`,
     `finishOnboardingWizard`, `readStoredDesk`, `checkArrival`, `runArrivalChecks`, `arrivalPause`, `showArrivedDesk`,
     `showArrivalMessage`, `showOnboardingWizard`.
   - The two small names beside them: `wizardFresh` and `onSyncChanged`.

4. **What stays in `newtab.js`, although the inventory counted it as `firstRun`.**
   - `takeStoredDesk`: it writes the state of the grid and the mark of a stale row offset, both state of `core`, and no
     state of the first run; the import of a grid file (`settings`) and the start block call it too. It stays, its owner
     becomes `core`, its text does not change, and the module gets it through `deps`.
   - `revealDesk`, `endReveal`, `REVEAL_FALLBACK_MS`, `revealTimer` and the `animationend` listener that stand between the
     state of the wizard and its functions: they are `core` on the map and stay.
   - The `keydown` handlers of the start block (Escape by layers, the Tab trap), `currentDeskDecision`, `syncPageMoment`,
     `renderDesktop`, `beginPointerDrag`, `onTabVisibilityChange` and the decision point of the page load: they stay and
     ask the module (decision 5).

5. **No screen touches the state of another (rule 3).** Every read of the moved state from outside becomes a call, and
   every write of foreign state from the moved code becomes a request of its owner. A function that exists today keeps its
   name as a property of the returned object; the names of the new questions and requests are the implementer's.

   Outside code that reads the state of the first run today:

   | Today, from another screen | After |
   |---|---|
   | `promptLiveState()`, `maybeShowOnboardingWizard(flags)`, `readStoredDesk()` in the start block; `pressWizard()` and `wizardFresh()` in the Escape handler | the same five, returned by the first-run screen |
   | `onboardingWizardRoot` in `currentDeskDecision`, `syncPageMoment`, `beginPointerDrag`, the Escape handler | a question: the root node of the open wizard, or `null`; the code that read the variable reads the answer |
   | `onboardingWizardRoot ?? desktopDialogRoot` in the Tab trap | the same question |
   | `wizardWorks` and `wizardShell.depth` in the Escape handler | two questions: "is a work holding the wizard" and the depth of its shell. The condition of the handler keeps its three parts in the same order |
   | `wizardPreview?.refresh()` in `renderDesktop` | a request: refresh the picture of the grid, if there is one |
   | `if (onboardingWizardRoot) onSyncChanged();` and `if (arrivalMessageWaits) showArrivalMessage();` in `onTabVisibilityChange` | one request, "the tab is shown again", whose body is these two statements in this order. `onSyncChanged` and `showArrivalMessage` have no caller outside the module after this and are not returned |

   Nothing outside the module writes any of the 20 names today, and nothing does after the move.

   Foreign state that the moved code writes or reads today:

   | Today, in the moved code | After |
   |---|---|
   | `widgetsState = await widgetsService.getState()` and `widgetsState = outcome.state` in `layOutFinishIsland` | a request of `core`: "the state of the grid is this"; the reads of `widgetsState` are the question that the weather screen already gets ("the state of the grid") |
   | `rowOffsetStale = true` in `finishOnboardingWizard` | a request of `core`: "the row offset is stale" |
   | `pendingFocus = [EDIT_TILE_SELECTOR]`, `pendingFocus.preventScroll = true`, `applyPendingFocus()` in `hideOnboardingWizard` | a request of `editFocus`: "focus this after the next render, without a scroll", which sets the same value with the same flag and calls `applyPendingFocus()` as today. The comment of the three lines moves with the request or stays with the call, whichever keeps it true |
   | reads of `widgetsNewer`, `favoritesBusy`, `desktopDialogRoot`, `openedAsOptions` | questions, each read at the moment of use |
   | `theme.refresh()` | a request of `settings` |

   What else the module needs from others comes through `deps`:
   - of `core`: the three stores of the prompt, of the first run and of the pictures (each may be absent), the weather
     service and the widgets service (may be absent), the sync storage area, the base URL of favicons, the root of the
     grid, `revealDesk`, `focusGridContainer`, `scheduleDeferredDeskRefresh`, `leaveEditModeAfterFailedHeal`,
     `showLayoutRestoreFailure`, `healClearedDesk`, `viewportWidth`, `currentColumns`, `renderFavorites`,
     `setFavoritesBusy`, `startFavoritesAction`, `syncPageMoment`, `takeStoredDesk`, the id and the selector of the Edit
     grid tile, `LAYOUT_RESET_MESSAGE`;
   - of the status line: `showDesktopStatus`;
   - of the tooltip: `hideTooltip`;
   - of the tile nodes: `createChromeTile`, `attachDefaultFaviconCheck`;
   - of the weather screen: `effectiveWeatherResult`, `createWeatherMetricTile`, `knownCity`, `storeCity`,
     `cancelCityAttempt`, the four questions and requests that the wizard uses today (`cityRead`, `storedLocation`,
     `openCityBlock`, `setCityBlock`), the table `METRIC_LABELS`;
   - of `windows`: `cleanTileCopy`, `createStageTile`, `armPostCloseClickGuard`, `clearPostCloseClickGuard`,
     `refreshAutoAccent`, `DIALOG_BACKDROP_GUARD_MS`;
   - of `editFocus`: `closeAddMenu`.

   A value that changes, and every name that `newtab.js` declares below the call of the factory, is passed as a function
   that reads it at the moment of use, never as a copy (decision 5 of `docs/page-services.md`). A constant or a store
   declared above the call that never changes may be passed as a value.

   **How `newtab.js` calls it.** The object of the factory is one top-level `const firstRunScreen`; it is never
   destructured. For each of the five functions that keeps its name, `newtab.js` keeps a function declaration of that name
   that only passes its arguments on, as long as code of `newtab.js` still calls it; a name with no caller left gets none.
   The new questions and requests have no pass-on: the code asks the object (`firstRunScreen.<name>`). A pass-on of the
   weather screen, of the status line, of the tooltip or of the tile nodes that only the moved code called is deleted with
   its last caller. The block of the call is pinned by a test that compares it with the exact list of its lines
   (as `test/weatherScreen.test.js` does for the weather screen).

6. **The order of what the page does at load does not change.** The moved code adds no listener and creates no node while
   `newtab.js` is evaluated; the only work of the factory at its call is the first value of the marks of the starter links
   (`defaultStarterChecks()`, pure). `newtab.js` calls `createFirstRunScreen` at the place where the state of the wizard
   stands today, below the calls of the status line, the tooltip, the weather screen and the tile nodes. While `newtab.js`
   is evaluated nothing above that line calls a pass-on of the first-run screen. Loading the file alone does nothing
   (rule 4).

7. **The map shrinks (rule 6).** The 20 state rows and the 2 binding rows of `firstRun` leave `test/newtabStateMap.js`;
   the object of the factory is one new `binding` row owned by `firstRun`. `STATE_LIMIT` goes from
   `{ state: 63, binding: 39 }` to `{ state: 43, binding: 38 }`; the new file has no top-level `let`, so `MODULE_STATE`
   gains no entry. If the move shows that one of the 22 cannot leave, the row stays, the limit is higher by one and the
   plan of the run says which name and why.

8. **Tests move with the code (rule 5).** A source assertion (`test/newtabSource.test.js` first of all, and any other test
   file that pins moved text or that `npm test` shows red after the move) reads the new file and keeps its meaning. For
   every moved name the implementer looks for every slice of the kind `topLevelFunction("<name>")` in `test/*.test.js`: on
   a one-line pass-on such a slice stays green and proves less, so it is moved too; the same holds for the helpers `fn` and
   `functionBody`, `between`, `betweenIn` and `functionText` and for a slice made with `code.search` and
   `indexOf("\n}\n")`. A check of the kind "exactly N places" or "one place" (the flag `preventScroll`, the mark
   `dataset.veiled`) counts `newtab.js` and the new file together, as the check of `test/newtabSource.test.js` about the
   weather does. The lists of screen modules that no red test will point at get the new file too: the three of
   `test/newtabSource.test.js`, the one of `test/dialogTitles.test.js` and the one of `test/statusLine.test.js`. A test reads the text of the module
   without the two spaces of the factory (the helper `moduleSource` of `test/newtabSource.test.js`, or the same thing in
   the file that needs it). An assertion that pins, in code that stays, a read of moved state that became a question is
   rewritten to the question and keeps its strictness. None is deleted or loosened, and an assertion of the kind
   "newtab.js does not contain X" keeps holding for `newtab.js` and is also held for the new file. The module gets its own
   test file that runs the factory with test `deps` and hand-made stand-ins (no browser, no new dependency): at least the
   import without a `document`, the questions of decision 5 while no wizard is open (the root is `null`, no work, the
   requests "refresh the picture" and "the tab is shown again" do nothing and do not throw), `promptLiveState` in its five
   fields from the answers of `deps`, and `maybeShowOnboardingWizard` leaving without a wizard when the page was opened as
   options or a window is open.

9. **The E2E stand.** The checks that read the head of the run by the name of the file or by a frame of the stack
   (`visual-moments`, `window-shell-2`, and any other that the search by `newtab.js` in `e2e/scenarios` and `e2e/lib`
   shows to depend on moved code) also take the new file, with the same expected numbers; the check of the packed files
   (`visual-font-1`) and `test/buildZip.test.js` count one file more (68). Every deliberate breakage whose patch no longer
   applies to the head of the run is re-made against the new file with the same breakage; before the merge the breakages
   are applied to the head of the run (`mutants.mjs --ref`).

10. **The live defects of the screen.** The rows of `tasks/backlog.md` about the first run (245, 336, 337, 338 and the
    stand rows 236, 378, 383) are read against the moved code. None is fixed here (decision 2); a row that the move makes
    wrong (a file name, a function name) is corrected in the closing of the run.

11. **Documents.** `docs/architecture.md` names the module (the rows of `src/newtab.js` and of
    `src/onboardingWizard.js` say where the UI of the wizard is, and the paragraph about the island of Finish names
    `layOutFinishIsland` of `src/newtab.js`); the comments of `scripts/build-sample-page.mjs` that name
    `buildOnboardingWizard`, `startersStep` and the step objects of `src/newtab.js`, and its list of the modules whose
    markup the sample follows, name `src/firstRunScreen.js`; `agent-config/reference/modules.md` and `screens.md`
    (private) are brought up to date, and any other reference file that sends the reader to `newtab.js` for moved code.
    `docs/design-system.md` keeps its sentence about `syncPageMoment`, which stays. `CHANGELOG.md` gets no line: behaviour
    does not change.

## Scope

- New: `src/firstRunScreen.js`, `test/firstRunScreen.test.js`.
- Changed: `src/newtab.js`, `test/newtabStateMap.js`, the source tests of decision 8, the number of packed files in
  `test/buildZip.test.js` (67 becomes 68), `docs/architecture.md`, the comments of `scripts/build-sample-page.mjs`, this
  document's status. In the private repo: the stand
  checks and the breakages of decision 9, the reference files of decision 11.
- Not changed: `src/newtab.html`, every `.css`, `manifest.json`, `icons/`, `package.json`, every other module of `src/`.

## Non-goals

- Any change a person can see or hear, any change of timing or of the reads and writes of the storage, any fix of a
  defect of the moved code.
- Moving any other screen, a part of `core`, or the pure modules of the first run that exist already.
- Splitting the module into the wizard and the arrival of a grid: one screen of the map is one module.
- Loading the module on demand (block C of the roadmap).
- New E2E scenarios: the behaviour has scenarios already, and they are the proof.

## Acceptance scenarios

### AS-FRS-01: the page behaves as before

- Given the build of this run and the build of `origin/main`.
- When the full E2E set runs with `--base origin/main`.
- Then every check passes, and the number of checks is the number of the same set on `origin/main` (26664 at `80dd070`)
  unless a check of decision 9 was adapted, in which case the plan names each changed check.
- Verified by: the full E2E run (`E2E-PASS`). This covers the two steps of the wizard at the widths 320 and 500 and in
  the wide window, at the height 600 and in low windows, the city step with its suggestions and errors, `Skip`,
  `Continue` with a slow and a failed saving, the starter links, `Back`, `Finish` with its errors and its retry, Escape
  and the backdrop, a double press, the Tab circle in both directions, the focus after the close, the page opened as
  options, a grid that arrives from Chrome Sync while the wizard is open (adopted, closed quietly, reloaded), the message
  of an arrived grid on a hidden tab, and the heal of a storage cleared in another tab.

### AS-FRS-02: the speed and the weight stay inside the budget

- Given the same two builds.
- When the speed gate of the full run measures the first paint, the frame with all tiles, the JS heap and the package.
- Then no value is over its budget and no time is worse than the base by more than 1.10.
- Verified by: the `speedGate.mjs` entry of the same full run.

### AS-FRS-03: the deliberate breakages are still caught

- Given the 62 breakages of `e2e/mutants/`, those that no longer apply re-made (decision 9).
- When `mutants.mjs check --ref <head of the run>` runs, and then `run --set new --ref <head of the run>`.
- Then all 62 patches apply to the head and touch only `src/`, and all 62 are caught; each re-made one is caught by the
  scenarios its entry of `mutants.json` names, unchanged.
- Verified by: the two commands, once, on the head that the code review passed; a later commit in `src/` repeats it for
  the breakages of the changed files.

### AS-FRS-04: the module keeps the rules

- Given the new file.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes with the limits of decision 7: no top-level `let` in the new file, 20 fewer state
  rows and 1 fewer binding row for `newtab.js` (2 leave, 1 comes).
- And when a top-level `let` is added to the new file, or a `let` to the top of `newtab.js`, the same test fails and names
  it.
- Verified by: `npm test`; the second step by mutation on the real files, with the file restored after.

### AS-FRS-05: nothing of the moved state is reached from outside

- Given `src/newtab.js` after the move.
- When its text is searched for the 20 moved state names and the two step names.
- Then none occurs as a variable: comments and strings are taken out first, a match is a whole identifier, and a property
  name after a dot does not count.
- And `src/firstRunScreen.js` imports neither `newtab.js` nor another screen module, and its text assigns to none of
  `widgetsState`, `rowOffsetStale`, `pendingFocus`.
- And no top-level name of `newtab.js` that decision 5 turns into a question, a request or a dependency occurs in the new
  file as a bare identifier (a property after a dot and a name the file imports or declares itself do not count): a
  forgotten one would throw only when the wizard reaches that line.
- Verified by: a source test added by this run for the names, the three assignments and the bare identifiers; the import ban on `newtab.js` by
  the existing test of run 94; the ban between screen modules by a source test of this run for this file.

### AS-FRS-06: loading the module does nothing

- Given the new file.
- When it is imported in the unit test, where no `document` exists.
- Then the import does not throw, and nothing is created until the factory is called; the call of the factory itself
  creates no node and adds no listener.
- Verified by: `test/firstRunScreen.test.js`.

### AS-FRS-07: the moved code is the same code

- Given the diff of `src/` of this run.
- When each moved function is compared with its body on `origin/main`.
- Then the differences are only those decision 2 allows.
- Verified by: the code review, function by function.

### AS-FRS-08: the wiring of the factory is pinned

- Given the call of `createFirstRunScreen` in `src/newtab.js`.
- When one of its lines is changed (a dependency that answers a constant instead of reading the value, a line removed).
- Then `npm test` fails and names the block.
- Verified by: the test of decision 5 that compares the block with the exact list of its lines; once by mutation on the
  real file, with the file restored after.

## Review focus

- Decision 2 against the diff: a "small cleanup" inside a moved body is a finding.
- Decision 5: every former outside read is in the first table and every write of foreign state in the second; look for
  one that became a second copy of the state (a flag kept in `newtab.js` beside the one in the module) or a value passed
  once instead of a function. The state of the grid, its flags, the busy flag, the open window and the open block of the
  city change during the life of the page.
- `layOutFinishIsland`: the two writes of the state of the grid happen at the same moments as today, and the reads after
  them (`healClearedDesk`, `arrivalCreatedAt`, the loop over the added ids) see the value just written.
- `hideOnboardingWizard`: the order of its statements is unchanged, and the pending focus carries the flag
  `preventScroll` when `applyPendingFocus` runs.
- The listener of the sync storage: the same function object is added in `showOnboardingWizard` and removed in
  `hideOnboardingWizard`.
- The Escape handler: the condition `event.repeat || wizardWorks || (wizardShell.depth && wizardFresh())` keeps its order
  and its short circuit.
- Decision 4: `takeStoredDesk` and `onTabVisibilityChange` outside the two replaced statements are unchanged text.
- Decision 8: no source assertion lost its strictness by moving.
- Decision 9: an adapted stand check still fails on the breakage it was made for.

## Accepted exceptions

1. The unit test of the module uses hand-made stand-ins, so it proves the questions and the requests while no wizard is
   open, not the wizard itself; the wizard is proved by the E2E set.
2. `newtab.js` gains one top-level `const` (the object); it is on the map as a `binding` row.
3. The first paint loads one more file. The gate of AS-FRS-02 judges it.
4. One function changes its owner against the inventory of run 94 (`takeStoredDesk` comes to `core`): decision 4.
5. `newtab.js` gains three small functions of their owners for the requests of decision 5 (the state of the grid, the
   stale row offset, the focus after the next render), unless such a function exists already.
6. Two statements of `onTabVisibilityChange` become one call (decision 5).

## Changed after the review of the spec

- Why: the count of functions (29 of the inventory, 28 move, and 2 small names).
- Decision 5: four places read `onboardingWizardRoot`, two of them without `Boolean`.
- Decision 8: the helpers `between`, `betweenIn` and `functionText`, the checks that count places, the five lists of
  screen modules.
- Decision 11 and Scope: the paragraph of `docs/architecture.md` about the island of Finish and the comments of
  `scripts/build-sample-page.mjs`.
- AS-FRS-05: no bare identifier of a name that became a dependency.
