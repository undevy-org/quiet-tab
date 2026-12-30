# Wide windows

## Status

`implemented` 2026-12-29 (run №91)

> **Amended by `docs/movable-windows.md`** (run 90): a window that a person has moved is narrow also on a page that holds the wide look, and the section on the right stays open whoever opened it (decision 2); the handle stands before the close button in the right head row (decision 3); one more stop of Tab there (decision 10).

The windows this spec builds on are on `main`: the first run and the city, the link window, the weather window and the confirmations (`docs/first-run-city.md`, `docs/link-window.md`, `docs/weather-window.md`, `docs/confirmations.md`).

Moving a window aside (`docs/movable-windows.md`) comes after this spec and builds on it (Kier, 2026-12-27). This run adds no handle, no drag and no menu.

Nothing is open with Kier.

Data compatibility: not required (no-users policy, `agent-config/CLAUDE.md`). No storage key or shape changes.

## Problem

Every window of the product is one column, 360 px wide. On a desktop page the settings and the windows of a tile hide what a change does behind a step, and the person goes in and out to compare.

## Decisions of Kier

| # | Date | Decision |
|---|---|---|
| K1 | 2026-12-27 | Windows adapt to the page. Today's 360 px becomes one breakpoint; wide windows where they make sense. |
| K2 | 2026-12-27 | Settings: the section tiles stay on the left, the section is on the right. |
| K3 | 2026-12-27 | `Add link`, `Edit link` and `Edit weather`: the tile on the left, the controls on the right. One direction in every wide window. |
| K4 | 2026-12-27 | The buttons of a wide window stay at its lower edge. |
| K5 | 2026-12-27 | The first run stays two steps. |
| K6 | 2026-12-27 | The city window opened from a tile stays 360 px. |
| K7 | 2026-12-27 | No confirmation becomes wide. |
| K8 | 2026-12-27 | The preview of the first run: the weather as a 2×2 block, the links arranged around it by one rule, animated, the whole figure scaled down when there are many, so that everything fits. |
| K9 | 2026-12-27 | The preview is made as the grid is today, so that the logic of the grid is not rebuilt. It replaces the 2×2 block and the rings of K8; of K8 stay the motion and the scaling. |
| K10 | 2026-12-27 | A press on another section of the wide settings drops the changed marks on folders without a question, as the arrow back does. |

Accepted frames (private notes, branch `docs/adaptive-windows-mockups`): `superpowers/mockups/2026-12-27-adaptive-windows/`, `round2/` and `round3/`, for the layout. Where a frame and this text differ, the text holds; where the text is silent, the frame holds.

## Decisions

### 1. Which windows are wide

| Wide | Stays 360 px |
|---|---|
| the settings with all their steps | the city window (title `City`) |
| `Add link`, `Edit link` with their steps | `Delete link?`, `Hide …?`, `Tidy up the grid?`, `Size for all tiles`, `Reset grid?` |
| `Edit weather` | the `Add` menu, every message on the grid |
| the first run | |

### 2. When a window is wide

A wide window is shown when the page matches `(min-width: 48em) and (min-height: 24.5em)`: 768×392 px at the usual font size of the browser. The shell holds the answer in one place, `root.dataset.look` (`wide` or `narrow`): every rule of the wide look hangs on it, not on a media query of its own. Otherwise the window is the narrow one, exactly as it is today. The units are `em`, so a large browser font keeps the narrow window on a page that would not hold the wide one. *(Amended by `docs/movable-windows.md`: a window that a person has moved is narrow too, on every page, until `Center` of its menu or a new opening.)*

The page may cross this line while a window is open (a resize, a zoom). The window changes its look and keeps: the step, the draft and the typed text, the marked choices, a running work, and the focus on the same control. If that control is not there in the new look (a section tile, decision 4), the focus goes to the default control of the step. *(Amended by `docs/movable-windows.md`: a move by a person changes the look in the same way, by the same code.)*

### 3. The frame

| | Value (px at the usual font size; all four sizes are in `rem`, so they grow with a large browser font) |
|---|---|
| Size | 720 × 440 (45rem × 27.5rem); never higher than the page height less 32 px |
| Edge, padding, radius | 1 px, 20 px inside it, 28 px, as today |
| Left column | 336 (21rem) |
| Between the columns | 20 |
| Right column | the rest (322: the edge is inside the 720): a head row, the body, the foot |
| Under the title of the left column | 16 |

The height does not change between steps. The left column holds the title and one thing that stays while the right column changes; when its content does not fit, it scrolls by itself. The right head row holds, from left to right: the arrow back (only on a step deeper than the first screen of the right column), the name of the shown section or step, the close button at the right end. On the first screen of `Add link`, `Edit link` and `Edit weather` there is no name, only the close button: it would repeat the title at the left, and the body is named by that title. *(Amended by `docs/movable-windows.md`: in a window that can be moved the handle `Move window` stands right before the close button, also on a row without a name.)*

The body of the right column scrolls by itself. The foot stays at the lower edge (K4); it holds the buttons of the step and, above them, the error of a write: also that of `Finish`, of `Add` and `Replace` of an import, of `Add` of the folders, and of a file that replaces a starter grid at once (the step `Import grid`). A step without buttons in the foot keeps such an error in the body, as today (the theme, the city in the settings), and the city block keeps every message of its own in its place, also on step 1 of the first run. While the body scrolls, the two lines of the shell part it from the head row and the foot, as in every window (`data-scrolls`), and a focused control and an error are never under them (rule 6 of the shell). In the wide look the buttons of `Export grid`, `Import grid`, `Import bookmarks` and the folders (`Export current grid first`, `Add`, `Replace`) stand in the foot, and the result of an export and the error of a file stand in the body, above them; in the narrow look they stay where they are today. The list of folders is not limited by the height of the page there: only the right body scrolls, there is no scroll inside a scroll. So the text about what will be added (`54 links will be added. There's no undo.`) stands in the foot too, over its buttons: it is in view whenever `Add` is. In the choice between `Add` and `Replace` that text stays in the body, under the two rows. The order in a foot is the text, the error of a write, the buttons. A wide window never scrolls as a whole: when less than 7.5rem would be left for the right body, the foot scrolls with the body.

A step that changes fades its right body and foot, 120 ms, as today; the left column does not blink.

### 4. Settings

The left column: the title `Settings` and the four section tiles (`Appearance`, `City`, `Backup and import`, `About`) as four rows one under another, each in the form of the wide tile of the shell (icon at the left, name and value, at least 64 px). The tile of the shown section has `aria-current="true"` and a 2 px edge in the text colour, so it is not told by colour alone.

The right column shows the chosen section. Its head is the name of the section, an `h3`, and the body is a group named by it. The settings open on `Appearance`, with the focus on its tile. A press on another tile shows that section in place of the current one, with every deeper step of the current one taken off the stack; the focus stays on the tile. What a left step had not written (a chosen file, the marks on folders) is dropped, as by the arrow back. A press on the tile of the shown section, when a deeper step is open in the right column, returns to the section.

A step deeper than a section (`Export grid`, `Import grid`, `Import bookmarks`, the folders and so on) opens in the right column with the arrow back. Escape goes one level back there; on a section it closes the window.

The section tiles are held exactly when the arrow back is held: while the grid is being written. A change of theme holds nothing. A work that lets the person leave today (reading a file, an export, saving a city) lets them press another tile too, with the same result as the arrow back. A press on a tile is a change of step, so the 300 ms guard of the shell (rule 4) holds after it.

Narrow look and wide look are the same stack: the narrow first screen (the tiles) is the left column, a narrow section step is the right column. Crossing to the narrow look while a section is shown leaves that section open, with the arrow back to the tiles; from the narrow first screen to the wide look shows `Appearance`, and the focus stays on the tile it was on. An `Appearance` shown by crossing the line is not a choice of the person: crossing back returns the four tiles, unless a tile was pressed or the focus is in the right column. *(Amended by `docs/movable-windows.md`: a move of the window is no crossing of the line for this rule: the person looks at the section while they move the window, so it stays, and from then on counts as chosen by them. A move that is given up leaves no trace.)*

### 5. `Add link` and `Edit link`

The left column: the title and the stage of the window, which takes the whole height under the title (356 px in a window of 440, 276 in one of 360), the tile at its real size in the middle. The right column: the fields, the three rows and `Add` or `Save` in the foot. In a window of 440 px at the usual font size the first screen with no error is whole without scrolling: the room comes from distances only. In every step of this window the body starts 12 px under the head row (20 in the other windows) and the foot has 12 px over its buttons (16 in the others); if that is not enough, the distances between the fields and rows shrink next. The heights of the fields, the rows and the button, and the type sizes, are those of the narrow window. Every other distance inside a right column is the one of the narrow window.

The steps `Icon`, `Color`, `Custom color` and `Size and text` open in the right column with their name in its head row and the arrow back; the title and the stage stay on the left. On `Custom color` the pair of light and dark takes the place of the stage, at the same height. Every rule of `docs/link-window.md` about the draft, errors, focus and writing holds.

### 6. `Edit weather`

The left column: the title (the name of the metric) and the stage, which takes the whole height under it. The right column: the size, `Alignment`, `City name`, then in the foot the error of a write, `Save` and the line about the city. Every rule of `docs/weather-window.md` holds.

### 7. The first run

Two steps (K5), no close button, as today. The left column: the title of the step and the preview of the grid. The right column: two marks of the step in its head row, right-aligned, then the content of `docs/first-run-city.md` and in the foot its two buttons.

| Step | Title (left) | Right column |
|---|---|---|
| 1 | `Where should we show weather?` | the city block, the line about Chrome Sync; `Skip`, `Continue` |
| 2 | `Add starter links` | `Keep the ones you want on your grid.`, the eight starter tiles in four columns; `Back`, `Finish` |

In the narrow look there is no preview, and the first run is as today.

**The preview** takes the whole height of the left column under the title. It is a picture: `inert`, `aria-hidden`, no request to any service. Its tiles are drawn with the 72 px cell and 8 px gap on every page and then scaled.

- It draws the island of the grid (the table `ISLANDS` of `src/onboardingLayout.js`; `docs/app-settings.md` decision 4) for `k` links: the same cells, sizes and places of the weather tiles, the links and `Edit grid`, `Add`, `Settings`. On step 1 `k` is 0; on step 2 it is the number of marked starters, and the links stand in the order of the list, as `Finish` writes them.
- **What a tile shows.** A link and a system tile look as the grid draws them after `Finish` at the same size: the link has its icon and the text lines of its size, `Edit grid`, `Add` and `Settings` their icons. A weather tile with a value looks as on the grid too. A weather tile without a value has no colour of a value: it shows the icon of the metric and its name (`Temperature`, `Precipitation`, `Air quality`, `UV index`), beside each other on a tile two cells wide, the name under the icon on a tile one cell wide. A link shows its letter until its icon is there, as on the grid.
- **The name of a metric** is a rule of the preview alone: a tile of the grid with one cell has no text line of its own that the preview could take, and the line of a tile 1 × 2 (11 px) would break `Temperature`. It is 10 px on all four tiles, at every size and for every `k`, on both steps, with at least 4 px to the edge of the tile: one line, whole, never cut or broken. Like the text of the tiles of the grid it does not grow with the browser font. The narrowest place is `Temperature` on one cell: 60.4 px in the 64 px it has.
- **When there is a value.** On step 1 never, also with a stored city. On step 2 a weather tile shows what the same tile of the grid would show at that moment: the value of the forecast the page holds, else icon and name. While the first request runs there is no value, also when an old forecast is stored; the old one appears when the request has failed, with its value and the dashed edge as on the grid, without the sign of a retry. A forecast that comes while the step is open is taken when the grid takes it, that is within its wait of 15 s; a later answer changes nothing in the open window. The city is the one the tiles of the grid show in this tab, never one only marked in the block (`Skip` saves nothing).
- **The city.** Under the figure of step 1 stands the name of the city marked in the city block, also of one stored before (`Berlin, Germany`): one line, centred, 14 px from the lower edge of the preview, 12 px type at the usual font size, cut with an ellipsis when it is too long. No city marked, no line. Step 2 has none.
- **Fit.** On step 1 the room of this line, and 8 px over it, is kept free with and without a city, so the figure does not move when a city is marked; the figure stands in the middle of the preview on both steps. The figure is scaled down, never up, so that at rest it keeps at least 12 px to every edge of the preview; a small island keeps its size where this room allows it, and has more. The largest island is 5 × 5 cells.
- **Motion.** When `k` changes, every tile that stays moves, and grows or shrinks, from its old cell to its new one in 550 ms with a slight overshoot (`cubic-bezier(0.25, 1.25, 0.4, 1)`, the curve of the accepted frames: it reaches its place before half of the time and passes it by 2% of the way at most); a new link appears from the middle of the figure, a removed one goes back there; the scale changes in the same time. The words and icons inside a tile are not stretched while it changes its size. With reduced motion every change is at once. A press while something moves takes it from where it is.

### 8. The grid after `Finish`

It does not change: the island table (`docs/app-settings.md` decision 4), the order of the links and the rules of `docs/post-onboarding-grid.md` hold. The preview reads the same table and has no table of its own.

### 9. What moving builds on

`docs/movable-windows.md` comes after this run and gives the narrow look to a window that a person moves. It needs from this run, and only this:

- one switch of the look, `root.dataset.look`, that another rule of the shell can hold at `narrow` on a page that would hold the wide window;
- the change of look keeps what decision 2 lists, whatever causes it, not only a new size of the page;
- two head rows in the wide look, the close button at the right end of the right one.

### 10. Keyboard and screen readers

- Tab order: left column, then the right head row, the body, the foot; it goes round. In the link, weather and first-run windows the left column has nothing to focus, so the order is that of today. *(Amended by `docs/movable-windows.md`: in a window that can be moved the right head row is the arrow back, `Move window`, the close button.)*
- A wide window: the dialog is named by the title of the left column, the group of the right body by the name of its section or step. A narrow window: the dialog is named by the title of the shown step, as today.
- A control that is not there after the page crossed the line (the arrow back, a section tile) gives its focus to the default control of the step.
- A new section or step is not announced apart from the focus: the section tile says `current`; a deeper step is told by its group name when the focus enters it.

## Texts

Every visible string exists already. New for a screen reader: nothing.

## States of failure and emptiness

| State | What a person sees in the wide look |
|---|---|
| A write fails | the message above the button in the foot, the focus on the button, the draft whole; the theme and the city block as today (decision 3) |
| Reading a file, a slow search, a refused position | as today, in the right column; the left column does not change |
| No city | the city section and `Edit weather` as today; the preview of step 1 has no name of a city under the figure |
| No starter marked | the preview shows the island of no links; `Finish` works |
| Many bookmark folders, a long error | the right body scrolls, the foot stays, with the text about what will be added over its buttons |

## Amends

| Document | What changes |
|---|---|
| `docs/window-shell.md` | the size (rule 6), two columns with two head rows instead of one `header`, the result of an export and the error of a file above their button and not under it (decisions 2 and 4), the section tiles as a column, a step change fades the right column only; in the wide settings the first screen stays in the document beside the shown section (rule 1); the order of Tab (rule 2); Escape on a section closes although the stack has a level under it (rule 3) |
| `docs/bookmarks-import.md` | decision 3: in the wide look the error of a file stands over the button; decision 4: there the buttons and the text about what will be added stand in the foot, and the list is not limited by the page |
| `docs/link-window.md`, `docs/weather-window.md` | the stage of 176 px grows and the card is wider than 360 px in the wide look (decision 13 of the first, 10 of the second) |
| `docs/first-run-city.md` | in the wide look the stepper stands in the right head row and there is a preview |

**Affected earlier scenarios.** Every E2E scenario that opens one of the wide windows on a page of 768×392 px or more, and every one of the island and the first run. The plan lists them by search and says for each: run it narrow, change it, or retire it.

**Documents that change with the code.** `.private/agent-config/reference/modules.md`, `grid-dom.md`, `weather.md`; `docs/design-system.md`; `docs/architecture.md`; `CHANGELOG.md`; the store screenshots that show a window.

## Acceptance scenarios

"Verified by" is `E2E dg-126-wide-windows.mjs` for every scenario unless it says otherwise.

### AS-WDW-01 The line between narrow and wide
- Given: pages 767×800, 768×800, 1280×391, 1280×392 px, usual font.
- When: the settings are opened on each.
- Then: the window is 360 px wide on the first and third, 720 px on the second and fourth; on 1280×392 it is 360 px high, the right body of `Appearance` does not scroll, the left column scrolls and the keyboard reaches all four tiles; nothing scrolls sideways anywhere.

### AS-WDW-02 A large browser font
- Given: 1280×800 with a browser font of 32 px; 1920×1080 with 24 px.
- When: the settings and `Edit link` are opened.
- Then: on the first both are narrow and as on `main`; on the second they are wide, 1080×660 px, both columns are reachable and nothing is cut.

### AS-WDW-03 Crossing the line with a draft
- Given: `Edit link` at 1280×800 on the step `Custom color` with a typed value that does not read, the focus in the field.
- When: the page becomes 600 px wide and then 1280 px again.
- Then: the step, the text, its error and the focus are the same both times; nothing was written.

### AS-WDW-04 Settings: sections
- Given: 1280×800, a stored city.
- When: the settings are opened; `City`, `Backup and import`, `About`, `Appearance` are pressed.
- Then: `Appearance` is shown first with the focus on its tile; each press, 300 ms or more after the one before, shows the section on the right with `aria-current` on its tile and the focus kept; the window does not change size or place. When `Dark` is chosen in `Appearance`, the tile `Appearance` on the left says so at once.

### AS-WDW-05 Settings: a deeper step
- Given: 1280×800, the section `Backup and import`.
- When: `Import grid` is opened and Escape is pressed twice.
- Then: the first Escape returns to the section with the focus on the control that opened the step, the second closes the window.

### AS-WDW-06 Settings: crossing from the narrow look
- Given: 600×800, the settings on their first screen; then 1280×800.
- Then: `Appearance` is shown on the right. From `About` in the wide look to 600 px: `About` stays, its arrow leads to the four tiles. From the four tiles with the focus on `City` to the wide look and back, with nothing pressed: the four tiles again, the focus on `City`.
- A control that goes away: in the wide look the focus is on the tile `About`, the page becomes 600 px: the focus is on the first control of `About`. At 600 px `About` is open and the focus is on its arrow back, the page becomes 1280 px: there is no arrow, the focus is on the first control of `About`. Never on the page itself.

### AS-WDW-07 Tiles during a work
- Given: 1280×800; a slow export; a slow reading of a chosen file; `City` with a slow save of a picked city; an import being written.
- When: another section tile is pressed.
- Then: in the first three the other section is shown at once. The export downloads no file and says nothing; the file that was read opens no step and says nothing; the city is saved, its tile on the left shows the new name, and a save that fails is told on the grid after the window is closed. During the write of the import a press does nothing until it ends.

### AS-WDW-08 Add and edit a link
- Given: 1280×800.
- When: a link is added, then edited through `Icon`, `Color`, `Custom color`, `Size and text` and saved.
- Then: the title and the stage stay on the left through all steps and the tile shows each choice; on `Custom color` the pair of light and dark stands in the place of the stage, at its height, and the stage is back on the next step; `Add` and `Save` are at the lower edge; on the first screen nothing scrolls; the stored link is the same as after the same actions on `main`.

### AS-WDW-09 A failed write
- Given: 1280×800, the storage refuses a write.
- When: `Save` is pressed in `Edit link` and in `Edit weather`, `Finish` in the first run, `Add` with 40 folders and `Replace` with a grid file.
- Then: the message stands in the foot above the button, in view without a scroll, the focus is on the button, the draft, the marks and the choice are whole. At 600 px each message is where it is on `main`.
- A starter grid and a good file, the write refused: the same in the step `Import grid`. A file that is not of Quiet Tab there, and a finished `Export grid`: the message stands in the body, over the foot, in view without a scroll, and describes the button.

### AS-WDW-10 Edit weather
- Given: 1280×800, a 2×2 weather tile, a city.
- When: the size and alignment are changed and saved.
- Then: the stage on the left follows each choice; the grid shows the saved tile.

### AS-WDW-11 First run, step 1
- Given: a fresh profile, 1280×800.
- Then: the preview shows the island of no links, the weather tiles without values; the address bar keeps the focus; no request to Open-Meteo is made before `Continue`. No name of a city stands under the figure; after a city is marked its name stands there and the figure has not moved, a city stored before has its name there from the start, a long one ends with an ellipsis, and on a page of 1280×392 at least 8 px stay between the figure and the name. On step 2 there is no name.

### AS-WDW-12 First run, the preview
- Given: 1280×800, step 2.
- When: 0, 1, 3 and 8 starters are marked, one is unmarked.
- Then: at rest the preview is the island of that number of links, whole inside the preview with at least 12 px to every edge, and never scaled above its 72 px cells; a moving tile is seen between its places after a tenth of the time; with reduced motion there is no motion. Without a forecast, for every number of links from 0 to 8, the four names are 10 px before the figure is scaled, one line each, whole and not cut, also with a browser font of 24 px; when the forecast comes, the tile becomes that of the grid in the same place.

### AS-WDW-13 The grid matches the preview
- Given: a fresh profile with a chosen city; 0, 3 and 8 starters marked, at 1280×800.
- When: `Finish`.
- Then: every tile of the grid stands, relative to the others and at the same size, as in the preview. Without a city (`Skip`) the grid has `Set a city` in the place of the temperature, and the places of the other weather tiles are empty, as today.

### AS-WDW-14 Narrow is unchanged
- Given: 500×800 and 320×600.
- When: every window of the table of decision 1 is opened.
- Then: each is as on `main`; the first run has no preview.

### AS-WDW-15 What stays narrow
- Given: 1280×800.
- When: the city window and every confirmation are opened.
- Then: each is as on `main`.

### AS-WDW-16 Keyboard round
- Given: 1280×800; the settings on `Appearance` and on the folders of an import; `Edit link`; `Edit weather`; both steps of the first run, the second also with its tiles locked after a failed end of `Finish`.
- When: a full round of Tab and a full round of Shift+Tab, from the first stop and from the last.
- Then: the order of decision 10, the focus never leaves the window, the close button is in it once (the first run has none), nothing in a stage or in the preview is a stop. In the wide look the name of the dialog is the title of the left column (`Settings`, `Edit link`, the name of the metric, the title of the step), and the group of the right body has the name of the section or step in its head row, or that title where the head row has no name; at 600 px the dialog has the name of the shown step.

### AS-WDW-18 A low wide page
- Given: 1280×400 px; the folders of an import with 40 folders, and `Edit link` with a write error.
- Then: the foot is whole, the body scrolls between the two lines, a focused checkbox is never under the foot, the text about what will be added is whole over the buttons from the start and after a mark is changed (also at 1280×800, with 4 folders and with 40), the stage of `Edit link` is whole.

### AS-WDW-20 Crossing the line during a slow work
- Given: 1280×800; `Adding…` of the first run; a city search in the settings; `Exporting…` of `Export grid`; `Adding…` of the folders of an import; each slowed past the time a button shows its working text.
- When: the page becomes 600 px wide while it works.
- Then: the work ends with the same result, message and focus as without the resize; the window is held as long as before. A button that moves between the foot and the content is in the window once and keeps its working text. The same when the page becomes 1280 px again before the work ends.

### AS-WDW-21 A slow forecast in the preview
- Given: 1280×800, the first run, the city already stored (it came by Chrome Sync), no stored forecast, the answer with the forecast held back.
- When: `Continue`; starters are marked while it waits; then the forecast arrives, less than 15 s after it was asked for.
- Then: step 2 opens at once; before the answer the weather tiles show their icon and name and `Finish` works; after it the values appear, no tile moves and the focus stays.
- Later than 15 s: the answer comes, and is a good one, after the wait of the page has ended. Step 2 keeps icons and names, no tile moves, the focus stays, `Finish` works.
- An old stored forecast and an answer that fails: before the answer icons and names; after it the old values with the dashed edge and no sign of a retry.
- Berlin is stored with its forecast on the page, Tbilisi is marked in the block and `Skip` is pressed: step 2 shows the values of Berlin, as the grid does after `Finish`.
- Berlin is stored with its forecast on the page, Tbilisi is picked and `Continue` stores it, its forecast fails: step 2 shows icons and names, never a value of Berlin.

A city picked on step 1 is another path: `Continue` waits for its forecast under `Saving…`, as today, and the preview shows icons and names meanwhile; a forecast that came in that time is on step 2 at once. The plan confirms by a run that the request leaves while the first run is open with a stored city.

### AS-WDW-23 Another section drops what was not written
- Given: 1280×800, the settings. First the folders of a bookmarks file with some marks changed; then `Import grid` on the choice between `Add` and `Replace` for a chosen file, `Replace` marked.
- When: another section tile is pressed; then `Backup and import` and the same row again. Separately: with the folders open, the tile `Backup and import` itself is pressed.
- Then: the other section is shown with no question; the row opens its step from the start, without the file, the marks and the choice; nothing was written. The tile of the shown section returns to `Backup and import`, and the focus stays on that tile.

### AS-WDW-24 Crossing the line on a deeper step
- Given: 1280×800, one after another: the folders of a bookmarks file with some marks changed, the focus on a checkbox; the same with the focus on `Add`; step 2 of the first run with other starters marked than at the start, the focus on one of them; `Edit weather` with another size chosen and not saved.
- When: the page becomes 600 px wide and then 1280 px again.
- Then: both times the same step, marks, choice and focus; each button is in the window once, under the content in the narrow folders and in the foot in the wide ones; the arrow back is there in both looks of the folders, and in the wide one the tile `Backup and import` is the current one; the preview is not there at 600 px and shows the island of the marked links at 1280 px; nothing was written.

### AS-WDW-25 No city
- Given: 1280×800, no stored city, a temperature tile on the grid.
- When: the section `City` is opened; `Edit weather` is opened.
- Then: the tile `City` says `Not chosen`, the section has the empty city block of the narrow window; `Edit weather` has `Set a city` on its stage and the same controls and line as the narrow window.

### AS-WDW-22 The package
- Verified by: `test/buildZip.test.js` and the size written in the report.
- When: `npm run zip` is run.
- Then: at most 8000 bytes more than the `main` last merged into the branch, under 400 000 bytes in all.

### AS-WDW-19 Both themes
- Verified by: design review only (the look of the two columns, the edge of the current tile and the lines of the scroll in both themes).

## Review focus

- Scenarios: crossing the breakpoint during a running work and on a deeper step; the settings stack when it crosses.
- Visual: the current section tile; the right body of `Add link` without a scroll; the preview under the first-run title; the figure with one link.
- Accessibility: the name of the dialog and of the right group; focus when a focused control disappears at the breakpoint; 32 px font stays narrow.

## Accepted exceptions

1. A wide window is 440 px high also when its content is short: the columns stay calm between steps.
2. A section tile does not announce the new section by itself (decision 10).
3. A press on another section drops what the left one had not written, without a question, as the arrow back (K10).
4. Without a city the grid has one tile `Set a city` where the preview shows the weather tiles.

## Non-goals

- Wide confirmations, a wide city window.
- A third width, resizing a window by hand, remembering its place.
- New settings, new texts, new controls inside the sections.

## Rulings

Chosen by the author, not said by Kier.

| # | Ruling | Cost if wrong |
|---|---|---|
| R1 | The line is 48em × 24.5em; the sizes are in `rem`. | one media query |
| R2 | The settings open on `Appearance`. | one line |
| R3 | No numbers in the preview before a forecast exists. | the frames show sample numbers; one branch |
| R4 | The narrow first run has no preview. | a preview in 360 px would push the city field down |
| R5 | A low page under 392 px gets the narrow window, not a lower wide one. | one number |
| R6 | The body is parted by the lines of the shell; the soft fade of the frames is not taken. | one rule of the shell for all windows |
| R7 | An old forecast in the preview has its value and the dashed edge `--tile-edge`, as on the grid (K9), and no sign of a retry: the picture is `inert`, there is nothing to press. | one rule of the preview |
| R8 | The error of a theme that was not saved and every message of the city block stay in their place of today; only steps with buttons in the foot show the error of a write there. | one argument of a call per window |
