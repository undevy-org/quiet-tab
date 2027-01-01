# Page services: the status line, the tooltip and the tile nodes leave `newtab.js`

## Status

`implemented`. No change of behaviour: the code moved, it was not rewritten. Run 95.

## Why

`src/newtab.js` is one file of 4715 lines. Run 94 (`docs/newtab-state-map.md`) mapped its top-level state to eleven screens and
wrote the rules of a screen module. This run is the first that moves code: the three screens that many others call and that
call little themselves. Moving them first gives them a fixed interface before the screens that use them are cut out.

| Screen of the map | Lines in `newtab.js` | Called by (screens of 10) | Calls |
|---|---|---|---|
| `status` | 91 | 8 | `core` 1 name, `weather` 1, `gridActions` 1, `drag` 1 |
| `tooltip` | 157 | 5 | `core` 1 name |
| `tiles` | 223 | 6 | `core` 3 names, `weather` 2 |

Numbers: the inventory of run 94, `main` at `a4475da`.

For a person nothing changes: no text, no look, no order of focus, no timing.

Data compatibility: not required (nothing stored changes).

## Decisions

1. **Three modules, one per screen.** `src/statusLine.js` exports `createStatusLine(deps)`, `src/pageTooltip.js` exports
   `createPageTooltip(deps)`, `src/tileNodes.js` exports `createTileNodes(deps)`. Each follows the seven rules of
   `docs/newtab-state-map.md` ("Rules of a screen module"). `newtab.js` calls each factory once.

2. **The code moves, it is not rewritten.** The body of every moved function stays the same statement for statement, except
   what the move itself needs: a name of another screen becomes a call of `deps`, a top-level `let` becomes a `let` of the
   closure, a name that other screens used becomes a property of the returned object. No behaviour is fixed, improved or
   simplified on the way; a defect seen in the moved code becomes a row of the backlog.

3. **What moves.**
   - `status`: `writeActionRoom`, `writeStatusReserve`, `showDesktopStatus`, the `ResizeObserver` of the chip, `announce`,
     `rootPx`, `ensureFailureShown` as a general question (decision 5), the constants `DESKTOP_STATUS_MS` and
     `ANNOUNCE_FALLBACK_MS`, and the state `desktopStatusTimer`, `layoutFailureChipShown`, `desktopStatusPersistent`,
     `announcePending`, `announceLine`.
   - `tooltip`: the tooltip node and its four set-up statements, `openTooltipScrollWindow`, `tooltipScrollWindowOpen`,
     `hideTooltip`, `hideTooltipIfVisible`, `otherTileBoxes`, `showTooltipFor`, `tooltipTriggerOf`, `keyboardOwnsTooltip`, the
     eleven listeners of the tooltip (on `#favorites`, on the tooltip node and the `resize` of the window),
     `keyboardTooltipTileId`, `restoreKeyboardTooltip`, the constant `TOOLTIP_FOCUS_SCROLL_MS`, and the state
     `tooltipTrigger`, `tooltipOwner`, `suppressTooltipOnFocus`, `ignoreScrollUntil`, `ignoreNextScroll`, `scrollWindowToken`.
   - `tiles`: `createFavoriteLetterNode`, `getDefaultFaviconChecker`, `attachDefaultFaviconCheck`, `createFavoriteEmojiNode`,
     `createFavoriteIconNode`, `markTextAlign`, `createFavoriteTile`, `createIconButton`, `displayedSize`, `loadBrowserImage`,
     `decodePicture`, `createBrowserCanvas`, `createChromeTile`, `createRemoveBadge`, `isPictureMissing`, the constants
     `PICTURE_COPY` and `CHROME_TILES`, and the state `defaultFaviconChecker` and `brokenPictures`. `PICTURE_SLOW_READ_MS`
     stays in `newtab.js`: only the link window uses it.
   - A helper that only moved code uses moves with it. A helper that code left in `newtab.js` also uses stays in `newtab.js`
     and is passed through `deps`, or, if it is pure, moves to the pure module where its kind already lives and is imported by
     both. `createStatus` (the paragraph of the unreadable grid) stays: it belongs to `core`.

4. **What stays in `newtab.js`.** The nodes of the page that other screens own or share (`#favorites`, `#grid-bar`,
   `#grid-actions`) are looked up in `newtab.js` and passed in. `#desktop-status` and `#desktop-live` are looked up inside
   the arguments of the call, `createStatusLine({ chip: document.querySelector("#desktop-status"), ... })`, with no `const`
   of their own: a `const` would stay a row of the map. After the move no code of `newtab.js` reads or writes these two
   nodes, it asks the status line (decision 5).

5. **No screen touches the state of another (rule 3).** Every read or write of the moved state from outside becomes a call.
   The set of questions and requests is fixed here. A function that exists today keeps its name as a property of the
   returned object; the names of the new questions are the implementer's.

   | Today, from another screen | After |
   |---|---|
   | `showDesktopStatus(text, options)`, `announce(text, options)`, `writeActionRoom()`, `rootPx(name)` | the same four, returned by the status line |
   | reads `desktopStatusPersistent` | a question: is a persistent message shown |
   | `ensureFailureShown()` (persistent and the text equals one constant of `core`) | a question: is the persistent message this text; the constant stays in `core` |
   | reads `desktopStatus.textContent`, `desktopStatus.hidden` | two questions: the shown text, is the chip hidden |
   | `desktopStatus.contains(document.activeElement)` | a question: is the focus in the chip |
   | `desktopStatus.append(reload)` with `layoutFailureChipShown = true` | one request: add this control to the chip and mark it as the failure chip |
   | reads `layoutFailureChipShown` | a question: is the failure chip shown |
   | `if (!desktopStatus) return` before the control is added | a question: is there a chip |
   | `hideTooltip()`, `hideTooltipIfVisible()`, `showTooltipFor(trigger, owner)`, `openTooltipScrollWindow()`, `tooltipScrollWindowOpen()`, `keyboardTooltipTileId()`, `restoreKeyboardTooltip(id)` | the same seven, returned by the tooltip |
   | writes `suppressTooltipOnFocus` (`true`, `false`, and two computed values: `!tooltip`, `selector === EDIT_TILE_SELECTOR`) | a request that takes a boolean: stop or allow the tooltip on focus |
   | reads `tooltipLayer.hidden` | a question: is the tooltip shown |
   | `brokenPictures.has(mark)` | a question: did this picture fail to decode |
   | `createFavoriteTile`, `createIconButton`, `createChromeTile`, `createRemoveBadge`, `createFavoriteLetterNode`, `createFavoriteIconNode`, `markTextAlign`, `attachDefaultFaviconCheck`, `getDefaultFaviconChecker`, `loadBrowserImage`, `decodePicture`, `createBrowserCanvas`, `displayedSize`, `isPictureMissing` | the same fourteen, returned by the tile nodes |
   | `PICTURE_COPY` | a constant exported by `src/tileNodes.js`, imported where it is used |
   | `tile.dataset.tooltipTrigger = ""` in the tile makers | unchanged: it is a mark on a node, not state of the tooltip |

   What the three modules need from others comes through `deps` as functions: for the status line the hold of the page when
   the chip goes (`keepHoldAcrossChipRelease`), the end of the Tidy up strip (`endTidyStrip`), the wait of the city message
   (`scheduleCityMessage`), the live line of the open window; for the tooltip "may a tooltip be shown now" (not edit mode, no
   drag) and the root of the grid; for the tile nodes the favicon base address, the icon sources, the current columns, edit
   mode, the busy flag, the state of the grid (`displayedSize` reads it), the root of the Add menu (`createChromeTile` reads
   it), the hidden weather metrics and their labels. A value that changes, and every name that `newtab.js` declares below
   the call of the factory (for example `METRIC_LABELS`, `hiddenMetrics`), is passed as a function that reads it at the
   moment of use, never as a copy: a copy of a changing value goes stale, and a name declared lower cannot be read yet
   when the factory is called.

   **How `newtab.js` calls them.** The object of each factory is one top-level `const` (`statusLine`, `pageTooltip`,
   `tileNodes`); it is never destructured, because every name of a destructuring is a row of the map. For each function of
   the table that keeps its name, `newtab.js` keeps a function declaration of that name that only passes its arguments on
   (`function announce(text, options) { return statusLine.announce(text, options); }`). So the text of every call in the
   code that stays is unchanged, the source assertions and the deliberate breakages that speak of those calls keep
   holding, and a call changes once, in the run that moves its screen out. A pass-on function is not state and is not on
   the map; it is deleted when its last caller leaves `newtab.js`. The new questions have no pass-on function: the code
   that asked the variable asks the object (`statusLine.<question>()`). One exception keeps a call unchanged:
   `function ensureFailureShown()` stays in `newtab.js` and asks the status line whether the persistent message is
   `ENSURE_FAILED_MESSAGE`.

6. **The order of what the page does at load does not change.** Today the tooltip node is appended to `body` and the tooltip
   listeners are added while `newtab.js` is evaluated, before every listener that stands below them in the file. After the
   move `newtab.js` calls `createStatusLine`, `createPageTooltip` and `createTileNodes` at the place where the first moved
   statement of each stood, so every node is created and every listener is added in the same order relative to the ones
   that stay. The lookup of `#grid-bar` and `#grid-actions`, which stands ten lines lower today, moves above the call of
   `createStatusLine` (two lookups of nodes, no effect on the page). Everything else that a factory needs and that is
   declared lower is passed as a function (decision 5). The factory does its work when it is called; loading the three
   files alone does nothing (rule 4).

7. **The map shrinks (rule 6).** The 18 rows of `status`, `tooltip` and `tiles` leave `test/newtabStateMap.js`. The three
   objects the factories return are three new top-level `const` of `newtab.js` and get three rows of kind `binding`, owned by
   their screens. `STATE_LIMIT` goes from `{ state: 94, binding: 46 }` to `{ state: 82, binding: 43 }`; the three new files
   have no top-level `let`, so `MODULE_STATE` gains no entry and its line of `src/newtab.js` follows `STATE_LIMIT.state` as
   today. If the move shows that one of the 18 cannot leave (for example a value that `newtab.js` itself must own), the row
   stays, the limit is higher by one and the plan of the run says which name and why.

8. **Tests move with the code (rule 5).** A source assertion of `test/newtabSource.test.js`, `test/weatherSource.test.js`,
   `test/layersLowWindowSource.test.js` or `test/linkWindowSource.test.js` (it looks for the texts of `PICTURE_COPY`), and of
   any other test file that `npm test` shows red after the move, that pins moved text reads the new file and keeps its
   meaning. Two known cases: the assertion of `test/layersLowWindowSource.test.js` that wants
   `const X = document.querySelector("#desktop-status")` in `newtab.js` is rewritten for the lookup inside the call and the
   observer in `src/statusLine.js`; the test of `test/newtabSource.test.js` that builds a sandbox from `brokenPictures`,
   `createFavoriteIconNode` and `pictureHasArrived` takes each piece from the file where it now lives. A source assertion that pins, in code that stays, a read of moved state that became a question is rewritten to the
   question and keeps its strictness. None is deleted or loosened, and an assertion of the kind "newtab.js does not contain X" keeps holding for `newtab.js` and is also held for
   the new file where X could now appear. Each new module gets its own test file that runs the factory with test `deps` and
   hand-made stand-ins for the few nodes it touches (no browser, no new dependency): at least the state that moved and the
   questions of decision 5.

9. **The E2E stand.** Two checks read the head of the run by the name of the file: `visual-moments` (it counts calls whose
   stack names `src/newtab.js`) and `window-shell-2` (it counts window titles and `role="dialog"` in the text of
   `src/newtab.js`). Both also take the three new files, with the same expected numbers. The other places of the stand that
   name `src/newtab.js` read the base or a pinned build and are not touched. Every deliberate breakage whose patch no
   longer applies to the head of the run is re-made against the new files with the same breakage; three are known, their
   patch changes moved lines: `link-align-2x1-ignored`, `link-manual-fill-ignored`, `sets-tooltip-edit-mode`. The tool
   `e2e/tools/mutants.mjs` applies patches to `origin/main` only, so it gets a key `--ref <rev>` (default `origin/main`)
   for `check` and `run`, with a case in its self-test: before the merge the breakages are applied to the head of the run.

10. **Documents.** `docs/architecture.md` names the three modules; `agent-config/reference/modules.md` and
    `agent-config/reference/screens.md` (private) are brought up to date. `docs/newtab-state-map.md` is the record of run 94
    and is not edited. `CHANGELOG.md` gets no line: behaviour does not change.

## Scope

- New: `src/statusLine.js`, `src/pageTooltip.js`, `src/tileNodes.js`, their three test files.
- Changed: `src/newtab.js`, `test/newtabStateMap.js`, the source tests of decision 8, the number of packed files in
  `test/buildZip.test.js` (63 becomes 66: three new files of `src/`), `docs/architecture.md`, the comment of
  `scripts/build-sample-page.mjs` that sends the reader to `src/newtab.js` for the markup of a tile, this document's status.
  In the private repo: the two stand checks and the breakages of decision 9, `e2e/tools/mutants.mjs` and its self-test,
  the reference files of decision 10.
- Not changed: `src/newtab.html`, every `.css`, `manifest.json`, `icons/`, `package.json`, every other module of `src/`.

## Non-goals

- Any change a person can see or hear, any change of timing, any fix of a defect of the moved code.
- Moving any other screen, or a part of `core`.
- Loading a module on demand: the three are imported by `newtab.js` as the others are (block C of the roadmap).
- A test that forbids a screen module to import another screen module: the rule is held by review until more modules exist.
- New E2E scenarios: the behaviour has scenarios already, and they are the proof.

## Acceptance scenarios

### AS-PSV-01: the page behaves as before

- Given the build of this run and the build of `origin/main`.
- When the full E2E set runs with `--base origin/main`.
- Then every check passes, and the number of checks is the number of the same set on `origin/main` (26664 at `a4475da`)
  unless a check of decision 9 was adapted, in which case the plan names each changed check.
- Verified by: the full E2E run (`E2E-PASS`). This covers the status chip and its reserve, the live region, the tooltip by
  pointer and by keyboard, its return after a render, the tiles of links and the system tiles at widths 1280, 500 and 320
  and height 600, the first run, edit mode, the drag, both themes.

### AS-PSV-02: the speed and the weight stay inside the budget

- Given the same two builds.
- When the speed gate of the full run measures the first paint, the frame with all tiles, the JS heap and the package.
- Then no value is over its budget and no time is worse than the base by more than 1.10.
- Verified by: the `speedGate.mjs` entry of the same full run.

### AS-PSV-03: the deliberate breakages are still caught

- Given the 62 breakages of `e2e/mutants/`, those that no longer apply re-made (decision 9).
- When `mutants.mjs check --ref <head of the run>` runs, and then `run --set new --ref <head of the run>`.
- Then all 62 patches apply to the head and touch only `src/`, and all 62 are caught; each re-made one is caught by the
  scenarios its entry of `mutants.json` names, unchanged.
- Verified by: the two commands. The whole set takes hours (about 5 on one place), so it runs once, on the head that the
  code review passed, while the design review goes on; a later commit in `src/` repeats it for the breakages of the
  changed files.

### AS-PSV-04: the three modules keep the rules

- Given the three new files.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes with the limits of decision 7: no top-level `let` in the three files, 12 fewer
  state rows and 3 fewer binding rows for `newtab.js` (6 leave, 3 come).
- And when a top-level `let` is added to one of the three files, or a `let` to the top of `newtab.js`, the same test fails
  and names it.
- Verified by: `npm test`; the second step by mutation on the real files, with the file restored after.

### AS-PSV-05: nothing of the moved state is reached from outside

- Given `src/newtab.js` after the move.
- When its text is searched for the 12 moved state names, for `tooltipLayer` and `brokenPictures`, and for `desktopStatus` and `desktopLive`.
- Then the 12 names, `tooltipLayer`, `brokenPictures`, `desktopStatus` and `desktopLive` do not occur as a variable (a
  property name after a dot, as in `dataset.tooltipTrigger`, does not count), and the selectors `"#desktop-status"` and
  `"#desktop-live"` occur once each, inside the call of `createStatusLine`.
- And none of the three new files imports `newtab.js` or one of the other two.
- Verified by: a source test added by this run for the names; the import ban on `newtab.js` by the existing test of run 94;
  the ban between the three by review.

### AS-PSV-06: loading a module does nothing

- Given each of the three files.
- When it is imported in the unit test, where no `document` exists.
- Then the import does not throw, and nothing is created until the factory is called.
- Verified by: the three new test files.

### AS-PSV-07: the moved code is the same code

- Given the diff of `src/` of this run.
- When each moved function is compared with its body on `origin/main`.
- Then the differences are only those decision 2 allows.
- Verified by: the code review, function by function.

### AS-PSV-08: the order at load is kept

- Given the page at load.
- When the listeners of `#favorites`, of `window` and of `document`, and the children of `body`, are listed in the order
  they were added.
- Then the order is the order of `origin/main`.
- Verified by: the code review against decision 6, and AS-PSV-01 (the tooltip and drag scenarios depend on this order).

## Review focus

- Decision 2 against the diff: a "small cleanup" inside a moved body is a finding.
- Decision 5: every former outside read and write is listed there; look for one that became a second copy of the state
  (a flag kept in `newtab.js` beside the one in the module) or a value passed once instead of a function.
- Decision 6: the place of the two factory calls, and `deps` that name a `let` declared lower in `newtab.js` (they must be
  read inside a function, at use).
- The null cases that exist today (`#desktop-status`, `#desktop-live` or `#favorites` missing) behave as today.
- Decision 8: no source assertion lost its strictness by moving.
- Decision 9: an adapted stand check still fails on the breakage it was made for.

## Accepted exceptions

1. The unit tests of the three modules use hand-made stand-ins of nodes, so they prove the state and the questions, not the
   look or the real events; those are proved by the E2E set.
2. The ban on a screen module importing another screen module has no test in this run (Non-goals).
3. `newtab.js` gains three top-level `const` (the three objects); they are on the map as `binding` rows.
4. The first paint loads three more files. The gate of AS-PSV-02 judges it; no file is merged to save a request.

## Changed after the review of the spec

- Decision 4: the two nodes of the status line are looked up inside the call, with no `const` (a `const` would stay on the
  map and the limit would be 45, not 43). AS-PSV-05 follows.
- Decision 5: the returned functions of the tile nodes are listed; the request about the tooltip on focus takes a boolean;
  the `deps` gain the state of the grid and the root of the Add menu; how `newtab.js` calls the modules is decided (one
  `const` per object, never destructured, pass-on function declarations for the names that exist today). The reviewer's
  default was to write the object before every call; pass-on declarations were chosen because they leave every call, every
  source assertion of a call and every breakage of a call untouched until the screen of the caller moves.
- Decision 3: `isPictureMissing` moves, `PICTURE_SLOW_READ_MS` stays.
- Decision 6: names declared below a factory call come as functions; the two node lookups move above the first call; the
  place of `createTileNodes` is named.
- Decision 8: `test/linkWindowSource.test.js` and the two known rewritten assertions are named.
- Decision 9 and AS-PSV-03: which stand checks depend on the head; breakages are applied to the head of the run through a
  new key `--ref` of the tool; the count "three" became "every patch that no longer applies".
- Scope: the comment of `scripts/build-sample-page.mjs` and the private files.
- After the check of these changes (two Minor of the reviewer, his wording): AS-PSV-03 says "those that no longer apply";
  `ensureFailureShown()` stays as a function of `newtab.js`; decision 8 names the assertions of reads that became questions.

## Changed during the implementation

- Decision 5: one more question, "is there a chip" (the guard of the failure control read the node).
- `showTooltipFor` and `openTooltipScrollWindow` have no pass-on function: after the move nothing of `newtab.js` calls them.
- Scope: the count of packed files in `test/buildZip.test.js`.
