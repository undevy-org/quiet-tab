# The settings and the files leave `newtab.js`

## Status

`implemented`. No change of behaviour: the code moves, it is not rewritten. Run 98.

## Why

`src/newtab.js` is one file of 3244 lines. Run 94 (`docs/newtab-state-map.md`) mapped its top-level state to eleven screens
and wrote the rules of a screen module; runs 95 to 97 moved the three page services, the weather screen and the first run
out (`docs/page-services.md`, `docs/weather-screen.md`, `docs/first-run-screen.md`). This run moves the third whole
screen: `settings`, the window of the Settings tile with its sections (Appearance, Backup and import, About), the export
of the grid to a file, the import of a grid file and the import of a bookmarks file.

| Screen of the map | Units in `newtab.js` | State rows | Binding rows | Touched from other screens |
|---|---|---|---|---|
| `settings` | 11 functions of the inventory and 26 top-level constants and arrow functions, about 430 lines (615 to 1046) | 0 | 12 | 5 names are used outside the screen: `openSettings`, `settingsStep`, `theme`, `openedAsOptions`, `ignoreHeldEnter` |

Numbers: a scan of `main` at `0cd07be`.

For a person nothing changes: no text, no look, no order of focus, no timing, no read or write of the storage more or less.

Data compatibility: not required (nothing stored changes).

## Decisions

1. **One module.** `src/settingsScreen.js` exports `createSettingsScreen(deps)` and follows the seven rules of
   `docs/newtab-state-map.md` ("Rules of a screen module"). `newtab.js` calls the factory once. The module imports the pure
   and service modules this code uses today (`bookmarksFile.js`, `gridFile.js`, `iconPicture.js`, `windowShell.js`,
   `widgetsService.js` for `missingLinks`, `widgetsStore.js` and `widgetsShared.js` for their constants, and whatever else
   `newtab.js` imports for this code today). It imports neither `newtab.js` nor another screen module (`statusLine.js`,
   `pageTooltip.js`, `tileNodes.js`, `weatherScreen.js`, `firstRunScreen.js`) and not `theme.js`: the theme comes through
   `deps` (decision 4). An import of `newtab.js` that no code of `newtab.js` uses after the move is removed.

2. **The code moves, it is not rewritten.** The body of every moved function, step and constant stays the same statement
   for statement, with its comments and in the same order, except what the move itself needs: a name of another screen
   becomes a call of `deps`, and a name that other screens used becomes a property of the returned object. No behaviour is
   fixed, improved or simplified on the way; a defect seen in the moved code becomes a row of the backlog.

3. **What moves**, all of it into the closure of the factory (no constant of this code stays at the top level of the new
   file, so the module text is the old text two spaces deeper):
   - the functions of the inventory: `openSettings`, `createThemePicture`, `exportGrid`, `chooseFile`, `readFile`,
     `openFile`, `importSummary`, `redrawFilePicture`, `importGrid`, `runImport`, `createFolderRow`;
   - the steps of the window: `settingsStep`, `appearanceStep`, `backupStep`, `aboutStep`, `fileStep` with `exportStep`,
     `importStep` and `bookmarksStep`, `importChoiceStep`, `foldersStep`;
   - the tables and the small names beside them: `ABOUT_LINKS`, `THEMES`, `appVersion`, `themeName`, `numberOf`,
     `countOf`, `sentences`, `unread`, `GRID_READ_ERROR`, `OWN_MESSAGES`, `ownMessage`, `fullBecause`, `createSaveFirst`.

4. **What stays in `newtab.js`, although the inventory counted it as `settings`.**
   - `theme`, the object of `createTheme`, with its comment and the import of `theme.js`. It is the wiring of a page
     service that has its own module already: the start block, the return to the tab, the `storage` listener and the first
     run call it, and its `onChange` reads the shell of the open window. It stays, its owner on the map becomes `core`,
     its text does not change, and the settings screen gets the object through `deps`.
   - `openedAsOptions`: no code of the settings reads it. The start block, the close of a window and the first run do. It
     stays, its owner becomes `core`.
   - `ignoreHeldEnter`: no code of the settings calls it. The Add menu and the listeners of the start block do. It stays;
     the reference of the screens names it under `core`.
   - `itemById` and the state of the open window that stand above the first line of the settings: they are `windows` and
     `core` on the map and stay.

5. **No screen touches the state of another (rule 3).** The moved code has no top-level `let`, and it assigns to no
   top-level name of another screen today; after the move it reaches the others only through `deps`.

   Outside code that uses the moved names today:

   | Today, from another screen | After |
   |---|---|
   | `openSettings()` in the start block (the page opened as options) and in the click handler of the grid (the Settings tile) | the same function, returned by the settings screen |
   | `settingsStep` in the `city` and `settings` case of the window builder | a property of the returned object, read there (`settingsScreen.settingsStep`) |

   No other moved name is used outside the screen, and none is returned.

   What the moved code reads of others today, and gets through `deps`:
   - of `core`: the id of the Settings tile, `chromeApi`, the widgets store, the store of the pictures, the widgets
     service, the two weather stores (of the city, of the cache; each may be absent), the busy flag (`favoritesBusy`),
     `LAYOUT_RESET_MESSAGE`, `runDesktopMutation`, `renderFavorites`, `takeStoredDesk`, and the theme of decision 4;
   - of the status line: `showDesktopStatus`, and the two questions it asks the object today (`shownText`,
     `failureChipShown`);
   - of the tile nodes: `decodePicture`, `createBrowserCanvas`;
   - of the weather screen: `knownCity`, `dropShownCity`, the step `cityStep`, `holdCityFor`, `storedLocation`;
   - of `windows`: `openDesktopDialog`, `closeDesktopDialog`, the shell of the open window (`desktopShell`, read at every
     use: `choose`, `open`, `step`, `look`) and the root node of the open window (`desktopDialogRoot`, read once at the
     start of `importGrid`, as today).

   A value that changes, and every name that `newtab.js` declares below the call of the factory, is passed as a function
   that reads it at the moment of use, never as a copy (decision 5 of `docs/page-services.md`). A constant, a store or an
   object declared above the call that never changes may be passed as a value.

   **How `newtab.js` calls it.** The object of the factory is one top-level `const settingsScreen`; it is never
   destructured. `newtab.js` keeps a function declaration `openSettings` that only passes on, as long as code of
   `newtab.js` calls it. `settingsStep` has no pass-on. A pass-on of the weather screen, of the status line or of the tile
   nodes that only the moved code called is deleted with its last caller. The block of the call is pinned by a test that
   compares it with the exact list of its lines (as `test/firstRunScreen.test.js` does for the first run); a pin of one
   line of `deps` is cut from the call of this factory, not searched in the whole file.

6. **The order of what the page does at load does not change.** The moved code adds no listener and creates no node while
   `newtab.js` is evaluated: the work of the factory at its call is the plain objects of the steps and the tables.
   `newtab.js` calls `createSettingsScreen` at the place where the settings code stands today, below `theme` and below the
   calls of the status line, the tile nodes, the weather screen and the first run. `createTheme` is called at the same
   place of the evaluation as today. While `newtab.js` is evaluated nothing above the call uses the object. Loading the
   file alone does nothing (rule 4).

7. **The map shrinks (rule 6).** Ten binding rows of `settings` leave `test/newtabStateMap.js`: `ABOUT_LINKS`, `THEMES`,
   `settingsStep`, `appearanceStep`, `backupStep`, `aboutStep`, `OWN_MESSAGES`, `exportStep`, `importStep`,
   `bookmarksStep`. The rows `theme` and `openedAsOptions` stay with the owner `core`. The object of the factory is one new
   `binding` row owned by `settings`. `STATE_LIMIT` goes from `{ state: 43, binding: 38 }` to `{ state: 43, binding: 29 }`;
   the new file has no top-level `let`, so `MODULE_STATE` gains no entry. If the move shows that one of the ten cannot
   leave, the row stays, the limit is higher by one and the plan of the run says which name and why.

8. **Tests move with the code (rule 5).** A source assertion (`test/newtabSource.test.js` first of all, and any other test
   file that pins moved text or that `npm test` shows red after the move) reads the new file and keeps its meaning. For
   every moved name the implementer looks for every slice of the kind `topLevelFunction("<name>")` in `test/*.test.js`: on
   a one-line pass-on such a slice stays green and proves less, so it is moved too; the same holds for the helpers `fn`,
   `functionBody`, `between`, `betweenIn` and `functionText` and for a slice made with `code.search` and
   `indexOf("\n}\n")`. A check of the kind "exactly N places" or "one place" counts `newtab.js` and the new file together.
   The lists of screen modules that no red test will point at get the new file too (those that name
   `firstRunScreen.js` in `test/newtabSource.test.js`, `test/dialogTitles.test.js` and `test/statusLine.test.js`, and any
   other list that names it). A test reads the text of the module without the two spaces of the factory (the helper
   `moduleSource` of `test/newtabSource.test.js`, or the same thing in the file that needs it). None is deleted or
   loosened, and an assertion of the kind "newtab.js does not contain X" keeps holding for `newtab.js` and is also held
   for the new file. The module gets its own test file that runs the factory with test `deps` and hand-made stand-ins (no
   browser, no new dependency): at least the import without a `document`, the call of the factory that asks nothing of
   `deps` and creates nothing, the returned object with exactly `openSettings` and `settingsStep`, `openSettings` asking
   the window for the kind `settings` with the Settings tile as the opener, and the name and the title of `settingsStep`.

9. **The E2E stand.** The checks that read the head of the run by the name of the file or by a frame of the stack
   (`visual-moments`, `window-shell-2`, and any other that the search by `newtab.js` and `firstRunScreen` in
   `e2e/scenarios` and `e2e/lib` shows to depend on moved code) also take the new file, with the same expected numbers;
   the check of the packed files (`visual-font-1`) and `test/buildZip.test.js` count one file more (69). An adapted check
   of a stack frame is proved by a breakage that has no frame of `newtab.js` in its stack. Every deliberate breakage whose
   patch no longer applies to the head of the run is re-made against the new file with the same breakage; before the
   merge the breakages are applied to the head of the run (`mutants.mjs --ref`).

10. **The live defects of the screen.** The rows of `tasks/backlog.md` about the settings and the files (239, 299, 311,
    312, 323, 368, 377 and the stand rows 288, 396, 405) are read against the moved code. None is fixed here
    (decision 2); a row that the move makes wrong (a file name, a function name, a line) is corrected in the closing of
    the run. Row 395 is not about code and is closed by this run (decision 12).

11. **Documents.** `docs/architecture.md` names the module (a row of its own, and the row of `src/newtab.js` and the
    paragraph about the steps of the shell say where the steps of the settings are); the comments of
    `scripts/build-sample-page.mjs` that name `settingsStep`, `createFolderRow`, `foldersStep` and the step objects of
    `src/newtab.js`, and its list of the modules whose markup the sample follows, name `src/settingsScreen.js`;
    `docs/newtab-state-map.md` and the list of the screens in `test/newtabStateMap.js` are changed where they name an
    owner or a content that this run changes (the theme is wiring of `core` now, and the row of `settings` no longer
    names it); the line of `README.md` about `src/newtab.js` no longer gives it the steps of the settings window, and
    names the new file where the list of the files does;
    `agent-config/reference/modules.md` and `screens.md` (private) are brought up to date, and any other reference file
    that sends the reader to `newtab.js` for moved code. `CHANGELOG.md` gets no line: behaviour does not change.

12. **One document says what the window does (row 395 of the backlog).** `docs/grid-backup.md` describes, in its
    decision about `Replace my grid` and in its accepted exception 17, a sticky footer of the import window that the
    window has not had since it moved to the shell with steps. The two places are rewritten to what the built window does
    today, measured on the stand in a window so low that the card scrolls (640 by 400 and 1280 by 320) with
    `Replace my grid` chosen; if the exception describes nothing that happens today, it says so, and it
    names row 299 of the backlog only if the measurement shows that the defect of that row is still there; the numbers
    of the measurement go into the record of the run, and a row 299 that the measurement makes wrong is corrected in the
    closing of the run. No file of `src/` changes for this.

## Scope

- New: `src/settingsScreen.js`, `test/settingsScreen.test.js`.
- Changed: `src/newtab.js`, `test/newtabStateMap.js`, the source tests of decision 8, the number of packed files in
  `test/buildZip.test.js` (68 becomes 69), `docs/architecture.md`, `docs/newtab-state-map.md`, `README.md`, the two places of
  `docs/grid-backup.md` (decision 12), the comments of `scripts/build-sample-page.mjs`, this document's status. In the private repo: the stand checks and the breakages of decision 9, the reference files of
  decision 11.
- Not changed: `src/newtab.html`, every `.css`, `manifest.json`, `icons/`, `package.json`, `src/theme.js`, every other
  module of `src/`.

## Non-goals

- Any change a person can see or hear, any change of timing or of the reads and writes of the storage, any fix of a
  defect of the moved code.
- Moving any other screen, a part of `core`, the theme service or the pure modules of the files that exist already.
- Splitting the module into the window and the files: one screen of the map is one module.
- Loading the module on demand (block C of the roadmap).
- New E2E scenarios: the behaviour has scenarios already, and they are the proof.

## Acceptance scenarios

### AS-SET-01: the page behaves as before

- Given the build of this run and the build of `origin/main`.
- When the full E2E set runs with `--base origin/main`.
- Then every check passes, and the number of checks is the number of the same set on `origin/main` (26664 at `0cd07be`)
  unless a check of decision 9 was adapted, in which case the plan names each changed check.
- Verified by: the full E2E run (`E2E-PASS`). This covers the Settings window narrow and wide, its four sections, the
  theme with a failed saving and a choice in another tab, the city from the window, Export grid with its three messages,
  Import grid with a starter grid and with the choice between Add and Replace, the errors of a file, Import bookmarks with
  the folders and the room that is left, a write that fails, Escape, the backdrop and the close while a work runs, the
  page opened as options, and the status after an import.

### AS-SET-02: the speed and the weight stay inside the budget

- Given the same two builds.
- When the speed gate of the full run measures the first paint, the frame with all tiles, the JS heap and the package.
- Then no value is over its budget and no time is worse than the base by more than 1.10.
- Verified by: the `speedGate.mjs` entry of the same full run.

### AS-SET-03: the deliberate breakages are still caught

- Given the 62 breakages of `e2e/mutants/`, those that no longer apply re-made (decision 9).
- When `mutants.mjs check --ref <head of the run>` runs, and then `run --set new --ref <head of the run>`.
- Then all 62 patches apply to the head and touch only `src/`, and all 62 are caught; each re-made one is caught by the
  scenarios its entry of `mutants.json` names, unchanged.
- Verified by: the two commands, once, on the head that the code review passed; a later commit in `src/` repeats it for
  the breakages of the changed files.

### AS-SET-04: the module keeps the rules

- Given the new file.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes with the limits of decision 7: no top-level `let` in the new file and 9 fewer
  binding rows for `newtab.js` (10 leave, 1 comes).
- And when a top-level `let` is added to the new file, or a `let` to the top of `newtab.js`, the same test fails and names
  it.
- Verified by: `npm test`; the second step by mutation on the real files, with the file restored after.

### AS-SET-05: nothing of the moved code is reached from outside

- Given `src/newtab.js` after the move.
- When its text is searched for the moved names of decision 3, but `openSettings`.
- Then none occurs as a variable: comments and strings are taken out first, a match is a whole identifier, and a property
  name after a dot does not count (`settingsScreen.settingsStep` is the one allowed read).
- And `src/settingsScreen.js` imports neither `newtab.js`, nor another screen module, nor `theme.js`.
- And no top-level name or import of `newtab.js` occurs in the new file as a bare identifier, unless the file imports it
  or declares it itself (a property after a dot does not count): a forgotten one would throw only when the window reaches
  that line.
- Verified by: a source test added by this run for the names and the bare identifiers; the import ban on `newtab.js` by
  the existing test of run 94; the ban between screen modules and on `theme.js` by a source test of this run for this
  file.

### AS-SET-06: loading the module does nothing

- Given the new file.
- When it is imported in the unit test, where no `document` exists.
- Then the import does not throw, and nothing is created until the factory is called; the call of the factory itself
  creates no node, adds no listener and calls no function of `deps`.
- Verified by: `test/settingsScreen.test.js`.

### AS-SET-07: the moved code is the same code

- Given the diff of `src/` of this run.
- When each moved unit is compared with its text on `origin/main`.
- Then the differences are only those decision 2 allows, and the units stand in the same order.
- Verified by: the code review, unit by unit.

### AS-SET-08: the wiring of the factory is pinned

- Given the call of `createSettingsScreen` in `src/newtab.js`.
- When one of its lines is changed (a dependency that answers a constant instead of reading the value, a line removed).
- Then `npm test` fails and names the block.
- Verified by: the test of decision 5 that compares the block with the exact list of its lines; once by mutation on the
  real file, with the file restored after.

## Review focus

- Decision 2 against the diff: a "small cleanup" inside a moved body is a finding.
- Decision 5: a value passed once instead of a function. The shell and the root of the open window, the busy flag and
  the stores that may be absent are read at the moment of use; `importGrid` takes the root once at its start and uses that
  node after the write, as today.
- `importGrid`: the order of its statements is unchanged: the write, the hold of the city for a replace, the clearing of
  the cache, the pictures, `takeStoredDesk`, the text, then the close, the scroll and the status.
- `settingsStep`: the list of the sections holds the city step of the weather screen at the same place, and `update`
  drops the shown city under the same condition.
- Decision 4: `theme`, `openedAsOptions` and `ignoreHeldEnter` are unchanged text at unchanged places of the evaluation.
- Decision 6: nothing of `deps` is called by the factory itself.
- Decision 8: no source assertion lost its strictness by moving.
- Decision 9: an adapted stand check still fails on the breakage it was made for.

## Accepted exceptions

1. The unit test of the module uses hand-made stand-ins, so it proves the shape of the object and `openSettings`, not the
   window itself; the window and the files are proved by the E2E set.
2. `newtab.js` gains one top-level `const` (the object); it is on the map as a `binding` row.
3. The first paint loads one more file. The gate of AS-SET-02 judges it.
4. Three names change their owner against the inventory of run 94 (`theme`, `openedAsOptions` and `ignoreHeldEnter`
   come to `core`): decision 4.
5. The tables and the pure text helpers of the files (`countOf`, `sentences`, `importSummary`) live in the closure of the
   factory and are not exported: moving them to a pure module with its own tests is another change.

## Changed after the review of the spec

- Decision 12, decision 10 and Scope: row 395 of the backlog (the two places of `docs/grid-backup.md` about a sticky
  footer) is closed by this run.
- Decision 10: rows 311, 312 and 405 are read too.
- Decision 11 and Scope: the descriptions of the screens in `docs/newtab-state-map.md` and `test/newtabStateMap.js`, and
  the line of `README.md`.
- AS-SET-05: every top-level name and import of `newtab.js`, not only the listed dependencies.
- Decision 12: row 299 is named only if the measurement confirms it (the check of the corrections).
