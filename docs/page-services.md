# Page services: the status line, the tooltip and the tile nodes leave `newtab.js`

## Status

draft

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
     `decodePicture`, `createBrowserCanvas`, `createChromeTile`, `createRemoveBadge`, the constants `PICTURE_COPY` and
     `CHROME_TILES`, and the state `defaultFaviconChecker` and `brokenPictures`.
   - A helper that only moved code uses moves with it. A helper that code left in `newtab.js` also uses stays in `newtab.js`
     and is passed through `deps`, or, if it is pure, moves to the pure module where its kind already lives and is imported by
     both. `createStatus` (the paragraph of the unreadable grid) stays: it belongs to `core`.

4. **What stays in `newtab.js`.** The nodes of the page that other screens own or share (`#favorites`, `#grid-bar`,
   `#grid-actions`) are looked up in `newtab.js` and passed in. `#desktop-status` and `#desktop-live` are looked up in
   `newtab.js` and passed to `createStatusLine`; after the move no code of `newtab.js` reads or writes these two nodes, it
   asks the status line (decision 5).

5. **No screen touches the state of another (rule 3).** Every read or write of the moved state from outside becomes a call.
   The names of the returned functions are the implementer's, the set of questions and requests is fixed here:

   | Today, from another screen | After |
   |---|---|
   | `showDesktopStatus(text, options)`, `announce(text, options)`, `writeActionRoom()`, `rootPx(name)` | the same four, returned by the status line |
   | reads `desktopStatusPersistent` | a question: is a persistent message shown |
   | `ensureFailureShown()` (persistent and the text equals one constant of `core`) | a question: is the persistent message this text; the constant stays in `core` |
   | reads `desktopStatus.textContent`, `desktopStatus.hidden` | two questions: the shown text, is the chip hidden |
   | `desktopStatus.contains(document.activeElement)` | a question: is the focus in the chip |
   | `desktopStatus.append(reload)` with `layoutFailureChipShown = true` | one request: add this control to the chip and mark it as the failure chip |
   | reads `layoutFailureChipShown` | a question: is the failure chip shown |
   | `hideTooltip()`, `hideTooltipIfVisible()`, `showTooltipFor(trigger, owner)`, `openTooltipScrollWindow()`, `tooltipScrollWindowOpen()`, `keyboardTooltipTileId()`, `restoreKeyboardTooltip(id)` | the same seven, returned by the tooltip |
   | writes `suppressTooltipOnFocus = true / false` | a request: stop or allow the tooltip on focus |
   | reads `tooltipLayer.hidden` | a question: is the tooltip shown |
   | `brokenPictures.has(mark)` | a question: did this picture fail to decode |
   | `PICTURE_COPY` | a constant exported by `src/tileNodes.js`, imported where it is used |
   | `tile.dataset.tooltipTrigger = ""` in the tile makers | unchanged: it is a mark on a node, not state of the tooltip |

   What the three modules need from others comes through `deps` as functions: for the status line the hold of the page when
   the chip goes (`keepHoldAcrossChipRelease`), the end of the Tidy up strip (`endTidyStrip`), the wait of the city message
   (`scheduleCityMessage`), the live line of the open window; for the tooltip "may a tooltip be shown now" (not edit mode, no
   drag) and the root of the grid; for the tile nodes the favicon base address, the icon sources, the current columns, edit
   mode, the busy flag, the hidden weather metrics and their labels. Values that change are passed as functions that read
   them at the moment of use, never as a copy.

6. **The order of what the page does at load does not change.** Today the tooltip node is appended to `body` and the tooltip
   listeners are added while `newtab.js` is evaluated, before every listener that stands below them in the file. After the
   move `newtab.js` calls `createPageTooltip` and `createStatusLine` at the place where their first moved statement stood, so
   every node is created and every listener is added in the same order relative to the ones that stay. The factory does this
   work when it is called; loading the three files alone does nothing (rule 4).

7. **The map shrinks (rule 6).** The 18 rows of `status`, `tooltip` and `tiles` leave `test/newtabStateMap.js`. The three
   objects the factories return are three new top-level `const` of `newtab.js` and get three rows of kind `binding`, owned by
   their screens. `STATE_LIMIT` goes from `{ state: 94, binding: 46 }` to `{ state: 82, binding: 43 }`; the three new files
   have no top-level `let`, so `MODULE_STATE` gains no entry and its line of `src/newtab.js` follows `STATE_LIMIT.state` as
   today. If the move shows that one of the 18 cannot leave (for example a value that `newtab.js` itself must own), the row
   stays, the limit is higher by one and the plan of the run says which name and why.

8. **Tests move with the code (rule 5).** A source assertion of `test/newtabSource.test.js`, `test/weatherSource.test.js`
   or `test/layersLowWindowSource.test.js` that pins moved text reads the new file and keeps its meaning; none is deleted or
   loosened, and an assertion of the kind "newtab.js does not contain X" keeps holding for `newtab.js` and is also held for
   the new file where X could now appear. Each new module gets its own test file that runs the factory with test `deps` and
   hand-made stand-ins for the few nodes it touches (no browser, no new dependency): at least the state that moved and the
   questions of decision 5.

9. **The E2E stand.** Scenarios that read the text of `src/newtab.js` or count calls by the stack frame `src/newtab.js`
   (`visual-moments`, `tab-return`, `various-defects`, `window-shell-2`, `lib/smallDefects.mjs`) are checked against the
   move: where a check is tied to the file name and the code it means has moved, the check follows the code and keeps its
   strictness. The three deliberate breakages whose patch touches moved lines (`link-align-2x1-ignored`,
   `link-manual-fill-ignored`, `sets-tooltip-edit-mode`) are re-made against the new files with the same breakage.

10. **Documents.** `docs/architecture.md` names the three modules; `agent-config/reference/modules.md` and
    `agent-config/reference/screens.md` (private) are brought up to date. `docs/newtab-state-map.md` is the record of run 94
    and is not edited. `CHANGELOG.md` gets no line: behaviour does not change.

## Scope

- New: `src/statusLine.js`, `src/pageTooltip.js`, `src/tileNodes.js`, their three test files.
- Changed: `src/newtab.js`, `test/newtabStateMap.js`, the source tests of decision 8, `docs/architecture.md`, this
  document's status.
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

- Given the 62 breakages of `e2e/mutants/`, three of them re-made (decision 9).
- When `mutants.mjs check` runs against the head of this run, and the set of breakages runs on the new scenario set.
- Then all 62 patches apply and touch only `src/`, and all 62 are caught; the three re-made ones are caught by the same
  scenarios as before.
- Verified by: `node e2e/tools/mutants.mjs check` and `run --set new`.

### AS-PSV-04: the three modules keep the rules

- Given the three new files.
- When `npm test` runs.
- Then `test/newtabState.test.js` passes with the limits of decision 7: no top-level `let` in the three files, 12 fewer
  state rows and 3 fewer binding rows for `newtab.js`.
- And when a top-level `let` is added to one of the three files, or a `let` to the top of `newtab.js`, the same test fails
  and names it.
- Verified by: `npm test`; the second step by mutation on the real files, with the file restored after.

### AS-PSV-05: nothing of the moved state is reached from outside

- Given `src/newtab.js` after the move.
- When its text is searched for the 12 moved state names, for `tooltipLayer` and `brokenPictures`, and for `desktopStatus` and `desktopLive`.
- Then the 12 names, `tooltipLayer` and `brokenPictures` do not occur, and `desktopStatus` and `desktopLive` occur only where the node is
  looked up and passed to `createStatusLine`.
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
