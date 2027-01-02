# The state of `newtab.js`: who owns it, and a ratchet against new shared state

## Status

`implemented`. No UI change and no change of `src/`: the page is byte for byte the same. Run 94.

## Intake log

| Date | Raw note (owner) | Verdict | Reference |
|------|------------------|---------|-----------|
| 2026-12-31 | The page script is split by screens over several runs. The first run moves no code: it makes a map "top-level variable → the screen that owns it", the rules of a screen module, and a test that lets nobody add new shared state to `newtab.js`. Behaviour does not change. | `confirmed` | Owner's plan of the split |

Data compatibility: not required (no-users policy, `agent-config/CLAUDE.md`); the storage is not touched.

## Current state (`main` at `de2302e`)

- `src/newtab.js` has 4715 lines: 36 imports, 217 function declarations, 114 top-level `const` and 93 top-level `let`, no `var`, no `class`. One more `let` that lives as long as the page, `backgroundPressed`, is declared inside the block `if (favoritesRoot) { … }` at the end of the file. Every part of the page (the grid, the weather, the first run, the windows, edit mode, drag) reads and writes these variables directly.
- A scan by name (each variable looked up in every top-level function and statement) finds that 43 of the 93 variables are read or written by the code of another screen than the one they belong to. The widest: `favoritesBusy` is read from 8 other screens, `desktopDialogRoot` from 8, `widgetsState` is read from 5 and written from 2, `desktopUi` is written from 3.
- Nothing stops a new feature from adding variable 95. Three other modules keep `let` at their top level: `src/cityPicker.js`, `src/favoritesShared.js`, `src/windowShell.js`.

## Decisions

1. **Eleven owners.** Every top-level binding of `newtab.js` that can hold state belongs to exactly one screen of this list:

   | Screen | What it is |
   | --- | --- |
   | `core` | The storage wiring, the read and the heal of the grid, mutations, the render, the row offset, the return of the tab, the start of the page, the wiring of the theme |
   | `status` | The status line with its chip, the live region |
   | `tooltip` | The one tooltip of the page |
   | `tiles` | The nodes of a link tile and of the system tiles, the pictures of links |
   | `weather` | The weather tiles, the load and the retry of the forecast, the city and its saving |
   | `firstRun` | The wizard of the first run and the grid that Chrome Sync brings while it is open |
   | `settings` | The settings window, the files (export, import, bookmarks) |
   | `windows` | The host of the windows (link, weather, confirmations), the click guard after a close, the reveal of an added link |
   | `gridActions` | The panel of edit mode: Tidy up, Size for all, the grid lines |
   | `editFocus` | Edit mode, the Add menu, the focus after a render, the Tab trap |
   | `drag` | The pointer drag of a tile |

   The owner of a variable is the screen whose code writes it in the ordinary course; a variable that two screens write belongs to the one that declares its meaning (for example `widgetsState` is `core`, although the wizard and the link window assign it). The full assignment is the appendix. It is a decision of this spec, not a measurement: the later runs of the split may move a row, in the same diff as the code.

2. **What counts as state.** A top-level binding of `newtab.js` is on the map when it is:
   - a `let` or a `var` (class `state`);
   - a `const` whose initializer is neither a function nor a plain value (class `binding`): an object or an array literal, a call, `new`, a DOM node, a store, a service, a name of another binding.

   Not on the map: a function declaration, a `const` whose initializer is an arrow function or a `function` expression (with or without `async`), and a `const` whose whole initializer is one string literal, one template literal without `${`, or one number literal, with an optional leading `-` (a plain value cannot change). A top-level binding is one declared outside every function and class, whatever its indentation, and that includes a declaration inside a block of the top level (`if`, `for`, a bare `{}`): such a binding lives as long as the page, like `backgroundPressed` today. A declaration with several names or a destructuring pattern lists every name. A `let` or a `const` declared in the head of a `for` (`for (const node of list)`) is not a top-level binding: it lives for one turn of the loop. A `var` in the head of a `for` is one: it belongs to the whole module. A `class` declared at the top level is refused outright (there is none today): its static fields would be state under a third keyword.

   Reason for the second class: a `const` that holds a `Set`, a node or an object is shared state under another keyword, and without it the ratchet is walked around with one word.

3. **The map is a file of the test suite**, `test/newtabStateMap.js`, and the only source: `SCREENS` (the eleven names with the line of the table above), `STATE` (one row per binding on the map: `name`, `owner`, `kind`: `state` or `binding`), `STATE_LIMIT` (two numbers: how many rows of each kind there are) and `MODULE_STATE` (decision 6). This document gives the rules and the reasons and does not repeat the rows after the run: the appendix is the input of the run, and the file is the truth from then on.

4. **The ratchet** is `test/newtabState.test.js`, part of `npm test`. It reads `src/newtab.js` as text and fails when:
   - a binding that decision 2 puts on the map is in the file and not in `STATE` (new shared state), and the message names it and says where state goes instead: into the module of its screen;
   - a row of `STATE` names a binding that is not in the file, or with the other kind (a stale row: a run that moves state out removes the row in the same diff);
   - a row has an owner that is not in `SCREENS`, a name is listed twice, or a screen of `SCREENS` is not in the table of decision 1 of this document (and the other way round);
   - `STATE_LIMIT` is not equal to the number of rows of each kind. The two numbers only go down: a diff that raises one is refused in review, and the message of the test says so.

   The numbers of this run: `state` is 94 (the 93 at the start of a line and `backgroundPressed`). `binding` is what the checker counts on `de2302e`; the scan of this spec gives 46 (the appendix lists them together with the 31 plain values, which stay off the map; with the 37 functions that is the 114). If the checker counts another number, the run names each differing binding and the rule of decision 2 that decides it; the rule wins over the count.

5. **How the test reads the file.** No parser is added (the repository has no dependencies). A small reader in `test/topLevel.js` walks the text once, skipping comments, strings, template literals (with their `${}`) and regular expressions, and tracks the depth of `{}`, `()` and `[]`; it exports `topLevelBindings(source)` that returns `{ name, keyword, kind, line, inBlock }` for every top-level declaration of decision 2 (`inBlock` is true for one inside a block of the top level) and the top-level `class` declarations. It throws when the depth at the end of the file is not zero. The test of `newtab.js` also checks the reader against the file by a second, independent count: the lines that begin at column 0 with `let `, `const ` or `var ` are exactly the declarations the reader found outside every block (same lines). A disagreement fails the test with both lists, so a construct the reader misreads cannot pass in silence.

6. **No new module-level `let` anywhere in `src/`.** `MODULE_STATE` lists the files of `src/` (the whole tree, by path, so a later `src/screens/x.js` is read too) that have a top-level `let` or `var` today, `export let` included, with the count: `src/newtab.js` 94, `src/cityPicker.js` 3, `src/favoritesShared.js` 1, `src/windowShell.js` 1. The test fails for a `.js` file under `src/` with more top-level `let` or `var` than its row allows, for a file with some and no row, and for a row whose count is higher than the file has (the counts go down with the code). A screen module keeps its state inside the factory it exports (decision 7), so that a test makes as many independent copies as it needs and a module loaded later has nothing to initialise at import.

7. **The rules of a screen module.** They are the section "Rules of a screen module" below, in the words a contributor reads. The test checks the two that a text check can hold: nothing in `src/` imports `newtab.js` (decision 8), and decision 6.

8. **Nothing imports the page script.** The test fails when a `.js` file under `src/` has an `import` (static or `import()`) whose specifier, without a query (`?…`) and a fragment (`#…`), ends with `/newtab.js`. `newtab.js` is the only place that knows every screen; a screen that needs something of the page gets it through the `deps` it is created with.

9. **Where it is written down.** `docs/architecture.md` gets one paragraph that points here; `CONTRIBUTING.md` gets one line among the conventions. `CHANGELOG.md` is not changed: nothing a user can see or do changes.

## Rules of a screen module

A screen is one part of the page that a person can name (the weather tiles, the first run, the drag). Its code lives in its own file of `src/`, and `newtab.js` only connects the screens.

1. **One factory.** The module exports `create<Name>(deps)` and, if needed, pure helpers and constants. Everything the screen remembers lives in the closure of the factory. The module has no top-level `let` and no top-level object, `Map`, `Set` or node that it changes.
2. **Everything foreign comes through `deps`.** The grid state, the render, a mutation, the status line, another screen: the module does not reach for them, `newtab.js` passes functions in (`getState`, `render`, `runMutation`, `showStatus`, and so on). The module imports only pure modules, stores, services, the clients of the network and the wrappers of the browser (`weatherApi.js`, `browserGeolocation.js`) and the shared components (`windowShell.js`, `linkWindow.js`, `weatherWindow.js`, `confirmWindows.js`, `cityPicker.js`, `gridPreview.js` are shared components, not screen modules), never `newtab.js` and never another screen module.
3. **State has one owner.** Another screen reads it through a function the owner returns (`isOpen()`, `city()`), and changes it only by asking the owner (`close()`, `forget()`). No screen assigns a variable of another.
4. **No work at import.** Loading the file does nothing: no listener, no node in the page, no read of the storage. The factory does the work when `newtab.js` calls it, so a screen can be loaded when it is first opened.
5. **Its own tests.** The module is tested with the `deps` of the test, without the page; the source pins of `test/newtabSource.test.js` that speak of its code move with it.
6. **The map shrinks with the code.** A run that moves a screen out of `newtab.js` removes its rows from `test/newtabStateMap.js` and lowers the two limits in the same diff.
7. **A new feature is a new module.** It does not add a `let`, an object or a node to the top of `newtab.js`; the test refuses it.

## Scope

- New: `test/newtabStateMap.js`, `test/topLevel.js`, `test/topLevel.test.js` (the reader on its own fixtures), `test/newtabState.test.js` (the ratchet on the real files).
- Changed: `docs/architecture.md` (one paragraph), `CONTRIBUTING.md` (one line), this document's status.
- Not changed: `src/`, `manifest.json`, `icons/`, `package.json`, `CHANGELOG.md`, every other test.

## Non-goals

- Moving, renaming or reordering any code of `src/`.
- A check of who reads whose state inside `newtab.js`: the numbers of "Current state" are a one-time scan, and the split itself removes the cross-reads.
- A rule for the top-level `const` of other modules than `newtab.js`.
- A lint of function size, of the number of lines of `newtab.js` or of its imports.
- A parser of JavaScript: the reader knows only what decision 5 names.

## Acceptance scenarios

Every scenario is verified by `npm test`; there is nothing to see in the browser, so no scenario of the E2E stand and no design review belong to this run. A "mutation" is a temporary edit that is never committed.

### AS-NSM-01 The map matches the file

- Given `main` with this run.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes: the `state` rows of `STATE` are exactly the 94 top-level `let` of `src/newtab.js` (93 outside every block and `backgroundPressed`), the `binding` rows are exactly the top-level `const` of decision 2, `STATE_LIMIT` equals both counts, and every owner is one of the eleven screens, each of which owns at least one row.
- Verified by: `npm test`; the count 93 is also checked by hand with `grep -c '^let ' src/newtab.js`.

### AS-NSM-02 New state in `newtab.js` is refused

- Given the tree of AS-NSM-01.
- When one of these lines is added to `src/newtab.js`, each alone: `let added = 0;` at column 0; the same line indented by two spaces at the top level; `var added = 0;`; `const added = new Map();`; `const added = [];`; `const added = { n: 0 };`; `const added = document.createElement("div");`; `const added = (() => { let n = 0; return () => n++; })();`; `let a = 1, added = 2;`; `const { added } = someObject;`; `let added = 0;` inside the block `if (favoritesRoot) { … }` and inside a new bare block `{ … }` at the top level; `class Added { static items = new Map(); }`; `for (var added = 0; added < 0; added++) {}` and `for (var added of []) {}`; `let of = 0;` (the name is `of`); a bare block with `let added = 0;` on the line after a call that has no semicolon (`focus()` then `{ let added = 0; }`).
- Then the test fails each time and, but for the class, the message contains `added` and the words `test/newtabStateMap.js`. The indented line fails by the column check of decision 5 (the message shows the line), the class with a message that a class is not declared at the top of `newtab.js`, the others as a binding that is not on the map.
- Verified by: the cases run as mutations by the implementer and again by the code reviewer; the reader's classification of the same seventeen sources is a unit test of `test/topLevel.test.js`.

### AS-NSM-03 What is not state is not refused

- Given the tree of AS-NSM-01.
- When one of these is added to `src/newtab.js`, each alone: `function added() {}`; `const added = () => 1;`; `const added = async (a, { b = () => {} } = {}) => a;`; `const added = function () {};`; `const ADDED_MS = 300;`; `const ADDED = "a { b";`; `` const ADDED = `a ( b`; ``; `const ADDED = -1;`; a `let added = 0;` inside an existing function, inside an arrow function and inside a method of an object literal; the text `let added = 0;`, indented, inside a comment, inside a string and inside a template literal that spans lines.
- Then the test passes each time.
- Verified by: unit tests of the reader on these sources; the first, the fifth and the function-local case also as mutations of the real file.

### AS-NSM-04 A row without its binding is refused

- Given the tree of AS-NSM-01.
- When a `let` of the map is removed from `src/newtab.js` together with its uses (for example `resizeFrame` becomes a local of its statement), or renamed everywhere, and `test/newtabStateMap.js` is not changed.
- Then the test fails and names the stale row. After the row is removed and `STATE_LIMIT.state` is lowered to 93 the test passes; with the row removed and the limit left at 94 it fails and names the limit.
- Verified by: mutation, all three steps.

### AS-NSM-05 The limits and the owners are held

- Given the tree of AS-NSM-01.
- When, each alone: a row is added for a new `let` and `STATE_LIMIT.state` is raised to 95 (the test passes: this is the case that review refuses, and the failing message of AS-NSM-02 has already said that the limits only go down); a row's owner is changed to `misc`; a row is repeated; a row's kind is changed from `state` to `binding`; the row of a screen is removed from the table of decision 1 of this document.
- Then the second to the fifth case fail, each with a message that names the row or the screen.
- Verified by: mutation for each; the comparison with this document reads the table under the heading `## Decisions` by its first column.

### AS-NSM-06 No new module-level `let` in `src/`

- Given the tree of AS-NSM-01.
- When, each alone: `let added = 0;` is added at the top of `src/theme.js` (a file without a row); the same in `src/cityPicker.js` (a file with a row); a new file `src/added.js` with a top-level `let`; a new file `src/screens/added.js` with one; `export let added = 0;` in `src/theme.js`; the count of the row of `src/windowShell.js` is raised by one without a change of the file.
- Then the test fails each time and names the file and both counts. A new file without a top-level `let` or `var` passes.
- Verified by: mutation.

### AS-NSM-07 Nothing imports the page script

- Given the tree of AS-NSM-01.
- When `import "./newtab.js";`, `await import("./newtab.js")` or `import "./newtab.js?x";` is added to any file of `src/` other than `newtab.js`.
- Then the test fails and names the file. On the unchanged tree it passes, although four modules name `newtab.js` in a comment (only the specifier of an import counts), and it has looked at every `.js` file under `src/` (the message of the passing assertion is not enough: the test asserts that the list of files it read has at least the 44 entries of `de2302e` and contains `src/newtab.js`).
- Verified by: mutation in `src/theme.js`.

### AS-NSM-08 The reader is not fooled and does not fail in silence

- Given `test/topLevel.js`.
- When it reads sources with: a `}` inside a string, a template literal and a regular expression (`/[}]/`, `/\//`, a division `a / b / c` on one line); a `//` inside a string and inside a regular expression; a nested template `` `${ `${"}"}` }` ``; a block comment with `let x`; a class with a field; an arrow function whose body is an object literal in parentheses; a label and an object literal at the start of a statement; a `const` with a number or a string and a comment after it that holds an apostrophe and backticks (as `WAIT_RING_TURN_MS` and `ADDED_EDGE_MARGIN_PX` have), and one whose string stands on the next line (as `ENSURE_FAILED_MESSAGE`): all three are plain values.
- Then the top-level bindings it returns are exactly the expected ones for each source, and for a source with an unclosed brace it throws an error that names the line where the depth last was zero.
- And on `src/newtab.js` of `de2302e` it ends at depth zero, returns 93 `let`, 114 `const`, no `var` and no `class` outside every block, inside blocks one `let` (`backgroundPressed`) and two `const` that are functions, and its lines outside blocks equal the column-0 lines of decision 5.
- Verified by: `test/topLevel.test.js` and `test/newtabState.test.js`.

### AS-NSM-09 Nothing else moved

- Given the base `de2302e` and the head of the run.
- When the two are compared.
- Then `git diff --stat de2302e..HEAD -- src manifest.json icons package.json CHANGELOG.md` is empty; `npm test` has every test of the base and the new ones, none skipped, none removed; `npm run check` passes; the run of the whole suite is not slower than the base by more than 2 s on the same machine (the reader walks 227 KB once).
- Verified by: the commands, their output quoted in the review of the code.

## Review focus

- The reader (decision 5): a regular expression against a division, template literals with `${}`, and the second count that must make a misread loud. A reader that returns fewer bindings than the file has makes the ratchet pass for the wrong reason.
- The classification of `const` (decision 2): the border between a function, a plain value and a binding, on the real 114 declarations. Every `const` the checker leaves off the map is named in the report of the run with its class.
- The messages: a contributor who meets the failing test for the first time must learn from it what to do (put the state into the module of the screen; the limits only go down).
- The owners of the 43 variables that several screens touch: the appendix decides, the reviewer checks that the choice follows decision 1 and is not the order of the lines in the file.
- That `src/` is untouched.

## Accepted exceptions

1. **State that the test cannot see.** A property put on a function, a node, `window` or `globalThis`; a field added to an object that is already on the map; a variable inside a long-lived closure of a function of `newtab.js`; a function declaration that is assigned another value later (`function bag() {}` and then `bag = new Map()`). The test does not look for them: the rule is in "Rules of a screen module" and the review of the code holds it.
2. **The limits are numbers in the repository.** A diff can raise them together with a new row (AS-NSM-05, first case). The test cannot compare with the base; the refusal is the reviewer's.
3. **The scan of "Current state" is by name.** A local variable with the name of a top-level one would be counted as a use. The numbers (43 of 93, the readers of each) describe the size of the work and are not pinned by a test.
4. **The three older modules keep their top-level `let`.** `MODULE_STATE` allows them at today's counts; this run does not rewrite them.
5. **A line of text that looks like a declaration.** A line that begins at column 0 with `let `, `const ` or `var ` inside a comment or a template literal fails the second count of decision 5 on purpose: the test cannot be both independent of the reader and blind to such a line. Indent it.
6. **State in another module.** `export const bag = {}` in any other file of `src/`, imported by `newtab.js` or by two screens, is shared state that no check of this run sees: decision 6 holds `let` and `var` only. Rule 1 of a screen module forbids it and the review of the code holds it.
7. **The reader is not a parser.** It tells the body of a function from a block, an object literal from a block and a regular expression from a division by the tokens around them. Ordinary code and every construct named in the scenarios are read right. A declaration that begins its line at column 0 outside every block cannot hide: the second count of decision 5 sees it. Any other (inside a block, indented, or after another statement on the same line) can be hidden by a construct written to mislead the reader, for example a division after a `}` on the same line; the review of the code holds that.
8. **`binding` is wider than "mutable".** A table that nobody changes (`METRIC_LABELS`, `THEMES`) is on the map too: the test cannot tell a table from a bag of state, and a new table belongs to the module of its screen anyway.

## Appendix: the owners on `de2302e`

The input of the run. "Written from" and "Read from" are the other screens whose code touches the variable today (the scan by name of "Current state"); they are not copied into the map.

### The 94 `let`

**`core`** (21)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `widgetsState` | `windows`, `firstRun` | `tiles`, `gridActions`, `editFocus`, `weather`, `drag` |
| `desktopUi` | `windows`, `editFocus`, `drag` | `tooltip`, `tiles`, `weather`, `gridActions` |
| `favoritesError` |  |  |
| `favoritesBusy` |  | `tiles`, `firstRun`, `settings`, `windows`, `gridActions`, `editFocus`, `drag`, `weather` |
| `favoritesGeneration` |  |  |
| `deskRefreshPending` |  |  |
| `deskRefreshRunning` |  |  |
| `deskRefreshQueued` |  |  |
| `deskRefreshFrame` |  |  |
| `widgetsEnsureFailed` |  |  |
| `widgetsNewer` |  | `firstRun`, `weather` |
| `widgetsUnreadable` |  | `weather` |
| `revealTimer` |  |  |
| `renderedColumns` |  |  |
| `renderedCell` |  |  |
| `pageRowOffset` | `gridActions` | `drag` |
| `rowOffsetStale` | `firstRun`, `gridActions` |  |
| `offsetWindow` |  | `gridActions` |
| `offsetAwaitsDrop` |  |  |
| `pageMomentTaken` |  |  |
| `resizeFrame` |  |  |

**`status`** (5)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `desktopStatusTimer` |  |  |
| `layoutFailureChipShown` | `core` | `settings` |
| `desktopStatusPersistent` |  | `core`, `weather` |
| `announcePending` |  |  |
| `announceLine` |  |  |

**`tooltip`** (6)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `tooltipTrigger` |  |  |
| `tooltipOwner` |  |  |
| `suppressTooltipOnFocus` | `editFocus`, `core`, `drag` |  |
| `ignoreScrollUntil` |  |  |
| `ignoreNextScroll` |  |  |
| `scrollWindowToken` |  |  |

**`tiles`** (1)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `defaultFaviconChecker` |  |  |

**`weather`** (19)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `weatherResult` | `core` |  |
| `weatherLocation` | `firstRun`, `core` | `settings` |
| `weatherLocationError` | `core` | `firstRun` |
| `weatherLocationKnown` |  | `firstRun` |
| `weatherChanging` |  |  |
| `weatherGeneration` | `core` |  |
| `weatherRetryToken` | `core` |  |
| `weatherRetryTimer` |  | `core` |
| `weatherTileShown` | `firstRun` |  |
| `weatherOpenLoadStarted` | `firstRun` |  |
| `weatherLoadInFlight` | `core` |  |
| `weatherOnlineMemory` |  |  |
| `weatherAppearanceQueued` |  |  |
| `weatherUi` | `core` |  |
| `cityAttempt` |  |  |
| `cityPicker` | `firstRun` | `core` |
| `cityHold` | `settings` |  |
| `cityMessage` |  |  |
| `cityMessageTimer` |  |  |

**`firstRun`** (20)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `onboardingWizardShownThisLoad` |  |  |
| `onboardingWizardRoot` |  | `core`, `drag`, `weather` |
| `onboardingWizardHadFocus` |  |  |
| `wizardShell` |  | `core` |
| `wizardWorks` |  | `core` |
| `wizardStepAt` |  |  |
| `onboardingStarterChecks` |  |  |
| `onboardingStartersCommitted` |  |  |
| `onboardingFlagWriteFailedOnce` |  |  |
| `wizardPreview` |  | `core` |
| `wizardCityStep` |  |  |
| `wizardStartersStep` |  |  |
| `onboardingHealOutcome` |  |  |
| `arrivalCreatedAt` |  |  |
| `onboardingOwnIds` |  |  |
| `arrivalHeld` |  |  |
| `arrivalAgain` |  |  |
| `arrivalWake` |  |  |
| `arrivalRun` |  |  |
| `arrivalMessageWaits` |  | `weather` |

**`settings`** (0)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |

**`windows`** (10)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `postCloseGuardUntil` |  |  |
| `colorPick` |  | `core` |
| `justAdded` |  |  |
| `justAddedTimer` |  |  |
| `desktopDialogRoot` |  | `status`, `firstRun`, `settings`, `gridActions`, `editFocus`, `core`, `drag`, `weather` |
| `desktopShell` |  | `settings`, `weather`, `core` |
| `linkWindow` |  |  |
| `weatherWindow` |  | `core`, `weather` |
| `desktopDialogOpener` |  | `gridActions` |
| `desktopDialogOpenedAt` |  |  |

**`gridActions`** (2)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `gridLines` |  |  |
| `tidyStrip` |  | `weather` |

**`editFocus`** (4)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `pendingFocus` | `firstRun` |  |
| `addMenuRoot` |  | `tiles` |
| `addMenuDismissPress` |  | `core` |
| `backgroundPressed` (inside `if (favoritesRoot)`) |  |  |

**`drag`** (6)

| Variable | Written from other screens | Read from other screens |
| --- | --- | --- |
| `dragSession` |  | `tooltip`, `core` |
| `dropReturnTimer` |  |  |
| `dragHoldPx` | `core` |  |
| `dragSettling` |  | `core` |
| `suppressDragClick` | `core` |  |
| `pendingDrop` | `core` |  |

### The 77 `const` that are not functions

By screen, in the order of the file. The checker decides for each whether it is a plain value (off the map) or a `binding` (decision 2); the owner of a `binding` is the screen of its row here.

| Screen | Constants |
| --- | --- |
| `core` | `favoritesRoot`, `gridBar`, `chromeApi`, `localStorageArea`, `syncStorageArea`, `faviconBaseUrl`, `widgetsStore`, `iconPictures`, `iconSources`, `widgetsService`, `weatherLocationStore`, `weatherCacheStore`, `weatherPromptStore`, `onboardingStore`, `weatherService`, `REVEAL_FALLBACK_MS`, `LAYOUT_RESET_MESSAGE`, `UNREADABLE_GRID_MESSAGE`, `RESET_FAILED_MESSAGE`, `LAYOUT_RESTORE_FAILED_MESSAGE`, `EDIT_TILE_SELECTOR`, `EDIT_TILE_ID`, `GEAR_TILE_ID` |
| `status` | `desktopStatus`, `ENSURE_FAILED_MESSAGE`, `desktopLive`, `DESKTOP_STATUS_MS`, `ANNOUNCE_FALLBACK_MS` |
| `tooltip` | `tooltipLayer`, `TOOLTIP_FOCUS_SCROLL_MS` |
| `tiles` | `PICTURE_COPY`, `PICTURE_SLOW_READ_MS`, `brokenPictures`, `CHROME_TILES` |
| `weather` | `CITY_REQUEST_TIMEOUT_MS`, `METRIC_LABELS`, `HIDE_COPY`, `METRIC_GLYPHS`, `WAIT_RING_TURN_MS`, `cityWindowStep`, `cityStep`, `HINT_TILE_SELECTOR` |
| `firstRun` | `cityWizardStep`, `startersStep` |
| `settings` | `ABOUT_LINKS`, `openedAsOptions`, `THEMES`, `theme`, `settingsStep`, `appearanceStep`, `backupStep`, `aboutStep`, `GRID_READ_ERROR`, `OWN_MESSAGES`, `exportStep`, `importStep`, `bookmarksStep` |
| `windows` | `POST_CLOSE_CLICK_GUARD_MS`, `ADDED_HIGHLIGHT_MS`, `ADDED_EDGE_MARGIN_PX`, `ADD_TILE_SELECTOR`, `DIALOG_BACKDROP_GUARD_MS` |
| `gridActions` | `gridActions`, `TIDY_COPY`, `ALREADY_TIDY_MESSAGE`, `TIDY_STRIP_MS`, `tidyButton`, `sizeForAllButton`, `GRID_LINES_KEY`, `gridLinesButton`, `gridStrip` |
| `editFocus` | `MENU_GAP_PX`, `MENU_MARGIN_PX` |
| `drag` | `DRAG_THRESHOLD_PX`, `AUTOSCROLL_EDGE_PX`, `AUTOSCROLL_STEP_PX`, `DROP_RETURN_MS` |

## Changed after the review of the spec

- A binding inside a block of the top level is on the map (`backgroundPressed`, `state` 94), and a top-level `class` is refused (decision 2, AS-NSM-02, AS-NSM-03, AS-NSM-08).
- The second count of decision 5 covers the declarations outside blocks; a column-0 look-alike inside a comment or a template fails on purpose (accepted exception 5).
- State exported by another module is named as an accepted exception (6).
- Decisions 6 and 8 read the whole tree of `src/` and count `export let`; two more fixtures of the reader; the list of what a screen module may import names the network clients and the shared components.
- After the check of these changes: the head of a `for` is not a binding (decision 2), and four wordings (variable 95, thirteen sources, the message of the class, the files of AS-NSM-07).

## Changed after the review of the code

- A `var` in the head of a `for` is a binding; `let of`, a bare block after a call without a semicolon and an import of `newtab.js` with a query are caught (decisions 2 and 8, AS-NSM-02, AS-NSM-07).
- A reassigned function declaration is named in accepted exception 1.
- A property named `function` and a string `"="` before a block no longer mislead the reader; what is left of that kind is accepted exception 7.
- Accepted exception 7 says exactly what the second count guarantees: a declaration that begins its line at column 0 outside every block.
