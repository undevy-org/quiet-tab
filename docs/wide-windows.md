# Wide windows

## Status

`draft`

The product code of this spec starts after these runs are on `main`: the link window, the weather window, the confirmations and the movable windows (`docs/link-window.md`, `docs/weather-window.md`, `docs/confirmations.md`, `docs/movable-windows.md`). The first-run city run is on `main`.

Open with Kier: Q1 (below). Everything else is decided.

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

Accepted frames (private notes): `superpowers/mockups/2026-12-27-adaptive-windows/`, `round2/` and `round3/`, for the layout. Where a frame and this text differ, the text holds.

## Decisions

### 1. Which windows are wide

| Wide | Stays 360 px |
|---|---|
| the settings with all their steps | the city window (title `City`) |
| `Add link`, `Edit link` with their steps | `Delete link?`, `Hide …?`, `Tidy up the grid?`, `Size for all tiles`, `Reset grid?` |
| `Edit weather` | the `Add` menu, the handle menu, every message on the grid |
| the first run | |

### 2. When a window is wide

A wide window is shown when the page matches `(min-width: 48em) and (min-height: 24.5em)`: 768×392 px at the usual font size of the browser. Otherwise the window is the narrow one, exactly as it is today. The units are `em`, so a large browser font keeps the narrow window on a page that would not hold the wide one.

The page may cross this line while a window is open (a resize, a zoom). The window changes its look and keeps: the step, the draft and the typed text, the marked choices, a running work, and the focus on the same control. If that control is not there in the new look (a section tile, decision 4), the focus goes to the default control of the step.

### 3. The frame

| | Value (px at the usual font size; all four sizes are in `rem`, so they grow with a large browser font) |
|---|---|
| Size | 720 × 440 (45rem × 27.5rem); never higher than the page height less 32 px |
| Padding, radius | 20 px, 28 px, as today |
| Left column | 336 (21rem) |
| Between the columns | 20 |
| Right column | the rest (324): a head row, the body, the foot |

The height does not change between steps. The left column holds the title and one thing that stays while the right column changes; when its content does not fit, it scrolls by itself. The right head row holds, from left to right: the arrow back (only on a step deeper than the first screen of the right column), the handle of `docs/movable-windows.md`, the close button.

The body of the right column scrolls by itself. The foot stays at the lower edge (K4); it holds the buttons of the step and, above them, the error of a write. While the body scrolls, the two lines of the shell part it from the head row and the foot, as in every window (`data-scrolls`), and a focused control and an error are never under them (rule 6 of the shell). A wide window never scrolls as a whole: when less than 7.5rem would be left for the right body, the foot scrolls with the body.

A step that changes fades its right body and foot, 120 ms, as today; the left column does not blink.

### 4. Settings

The left column: the title `Settings` and the four section tiles (`Appearance`, `City`, `Backup and import`, `About`) as four rows one under another, each in the form of the wide tile of the shell (icon at the left, name and value, at least 64 px). The tile of the shown section has `aria-current="true"` and a 2 px edge in the text colour, so it is not told by colour alone.

The right column shows the chosen section. Its head is the name of the section, an `h3`, and the body is a group named by it. The settings open on `Appearance`, with the focus on its tile. A press on another tile shows that section in place of the current one, with every deeper step of the current one taken off the stack; the focus stays on the tile. What a left step had not written (a chosen file, the marks on folders) is dropped, as by the arrow back. A press on the tile of the shown section, when a deeper step is open in the right column, returns to the section.

A step deeper than a section (`Export grid`, `Import grid`, `Import bookmarks`, the folders and so on) opens in the right column with the arrow back. Escape goes one level back there; on a section it closes the window.

The section tiles are held exactly when the arrow back is held: while the grid or the theme is being written. A work that lets the person leave today (reading a file, an export, saving a city) lets them press another tile too, with the same result as the arrow back. A press on a tile is a change of step, so the 300 ms guard of the shell (rule 4) holds after it.

Narrow look and wide look are the same stack: the narrow first screen (the tiles) is the left column, a narrow section step is the right column. Crossing to the narrow look while a section is shown leaves that section open, with the arrow back to the tiles; from the narrow first screen to the wide look shows `Appearance`.

### 5. `Add link` and `Edit link`

The left column: the title and the stage of the window, which takes the whole height under the title (355 px in a window of 440, 275 in one of 360), the tile at its real size in the middle. The right column: the fields, the three rows and `Add` or `Save` in the foot. In a window of 440 px at the usual font size the first screen with no error is whole without scrolling: the plan takes the room from the distances of the right column.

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

- In the middle a 2×2 block of four tiles of 1×1: temperature top left, air quality top right, precipitation bottom left, UV bottom right. On step 1 each shows its icon and name, no value. On step 2 it shows the value of the stored forecast when there is one, else as on step 1, and takes a forecast that arrives while the step is open.
- On step 2 every marked starter is a tile of 1×1 around the block, in the order of marking. The starters marked from the start count in the order of the list; an unmarked one leaves the order, marked again it goes to its end; `Back` and coming again keep the order. It is also the order in which `Finish` writes the links (today it is the order of the list).
- **The rule of places.** Cells are counted from the block, which fills columns 0-1 and rows 0-1. Around it lie rings. Ring 1 has twelve cells; its side cells are filled first, in this order: (-1,0), (2,1), (2,0), (-1,1), (0,-1), (1,2), (1,-1), (0,2). Its corners come after: (-1,-1), (2,2), (2,-1), (-1,2). Ring 2 follows only when ring 1 is full, by the same order of pairs: first the eight cells beside the two middle rows and columns, then the next eight outwards, then the four corners. The eight starters of the product fill the eight side cells.
- **Fit.** The figure is scaled down, never up, so that at rest it keeps 12 px to the edge of the preview.
- **Motion.** A marked link comes out from under the weather block to its place in 550 ms with a slight overshoot; an unmarked one goes back the same way; the others and the scale move to their new places in the same time. Only `transform` and `opacity` move. With reduced motion every change is at once. A press while something moves takes it from where it is.

### 8. The grid after `Finish`

The grid the first run writes is the figure of the preview, so that the preview tells the truth: the four weather tiles at 1×1 in the 2×2 block, the links at 1×1 in the cells of the rule above, and `Edit grid`, `Add`, `Settings` in a row of their own. This replaces the island table of `docs/post-onboarding-grid.md`, in the narrow and the wide look alike.

In cells counted from the block (column 0, row 0 is temperature):

- The row of the three is the first row under the lowest tile of the figure. They stand in columns 0, 1, 2 (`Edit grid`, `Add`, `Settings`): three cells cannot stand in the middle of two, the half goes to the right, as elsewhere.
- `W` and `H` are those of the rectangle around the figure and that row. The island is not applied when `W` is more than the columns of the page, as today.
- The stored cell of a tile is its cell here plus `dx = -floor(W / 2) - minX` and `dy = firstPlacementRow(rows, H) - minY`, where `minX`, `minY` are the leftmost column and the top row of the rectangle.

| Links | Their cells, in order | Row of the three | `W × H` |
|---|---|---|---|
| 0 | none | 2 | 3 × 3 |
| 1 | (-1,0) | 2 | 4 × 3 |
| 3 | (-1,0), (2,1), (2,0) | 2 | 4 × 3 |
| 6 | the above, (-1,1), (0,-1), (1,2) | 3 | 4 × 5 |
| 8 | the above, (1,-1), (0,2) | 3 | 4 × 5 |

Q1 decides whether this stays.

### 9. Moving a wide window

`docs/movable-windows.md` holds, with these readings for a window of width `W` (360 or 720):

- The first run is not moved and has no handle, wide or narrow.
- `Move up` and `Move down` stand in the menu when the page is narrower than `2 × W + 32` px (R1 there says 752 px for 360).
- Dragging starts from either head row: the title of the left column, the head row of the right column, and the empty places between.
- A move is kept through steps. When the window crosses the breakpoint it keeps its distance from the middle and is pulled inside the page, as for any new size.
- The city window moves as today.

### 10. Keyboard and screen readers

- Tab order: left column, then the right head row, the body, the foot; it goes round. In the link, weather and first-run windows the left column has nothing to focus, so the order is that of today.
- A wide window: the dialog is named by the title of the left column, the group of the right body by the name of its section or step. A narrow window: the dialog is named by the title of the shown step, as today.
- A control that is not there after the page crossed the line (the arrow back, a section tile) gives its focus to the default control of the step.
- A new section or step is not announced apart from the focus: the section tile says `current`; a deeper step is told by its group name when the focus enters it.

## Texts

Every visible string exists already. New for a screen reader: nothing.

## States of failure and emptiness

| State | What a person sees in the wide look |
|---|---|
| A write fails | the message above the button in the foot, the focus on the button, the draft whole |
| Reading a file, a slow search, a refused position | as today, in the right column; the left column does not change |
| No city | the city section and `Edit weather` as today; the preview of step 1 is the same with or without a city |
| No starter marked | the preview shows the weather block alone; `Finish` works |
| Many bookmark folders, a long error | the right body scrolls, the foot stays |

## Amends

| Document | What changes |
|---|---|
| `docs/window-shell.md` | the size (rule 6), two columns with two head rows instead of one `header`, the section tiles as a column, a step change fades the right column only |
| `docs/link-window.md`, `docs/weather-window.md` | the stage of 176 px grows in the wide look |
| `docs/first-run-city.md` | in the wide look the stepper stands in the right head row and there is a preview; the order of the starters |
| `docs/post-onboarding-grid.md`, `docs/app-settings.md` decision 4 | the island table is replaced by decision 8, and with it the rule that `Settings` and `Add` stand in the lower right corner of the figure |
| `docs/movable-windows.md` | the readings of decision 9 |

**Affected earlier scenarios.** Every E2E scenario that opens one of the wide windows on a page of 768×392 px or more, and every one of the island and the first run. The plan lists them by search and says for each: run it narrow, change it, or retire it.

**Documents that change with the code.** `.private/agent-config/reference/modules.md`, `grid-dom.md`, `weather.md`; `docs/design-system.md`; `docs/architecture.md`; `CHANGELOG.md`; the store screenshots that show a window.

## Acceptance scenarios

Until the plan names the E2E file, "Verified by" is `E2E dg-<NN>-wide-windows.mjs` for every scenario unless it says otherwise.

### AS-WDW-01 The line between narrow and wide
- Given: pages 767×800, 768×800, 1280×391, 1280×392 px, usual font.
- When: the settings are opened on each.
- Then: the window is 360 px wide on the first and third, 720 px on the second and fourth; on 1280×392 it is 360 px high and the right body scrolls; nothing scrolls sideways anywhere.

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
- Then: `Appearance` is shown first with the focus on its tile; each press, 300 ms or more after the one before, shows the section on the right with `aria-current` on its tile and the focus kept; the window does not change size or place.

### AS-WDW-05 Settings: a deeper step
- Given: the section `Backup and import`.
- When: `Import grid` is opened and Escape is pressed twice.
- Then: the first Escape returns to the section with the focus on the control that opened the step, the second closes the window.

### AS-WDW-06 Settings: crossing from the narrow look
- Given: 600×800, the settings on their first screen; then 1280×800.
- Then: `Appearance` is shown on the right. From `About` in the wide look to 600 px: `About` stays, its arrow leads to the four tiles.

### AS-WDW-07 Tiles during a work
- Given: the section `Backup and import` with a slow export; `City` with a slow save of a picked city; an import being written.
- When: another section tile is pressed.
- Then: in the first two the other section is shown, and the result comes as after the arrow back; during the write nothing happens until it ends.

### AS-WDW-08 Add and edit a link
- Given: 1280×800.
- When: a link is added, then edited through `Icon`, `Color`, `Custom color`, `Size and text` and saved.
- Then: the title and the tile stay on the left through all steps and show each choice; `Add` and `Save` are at the lower edge; on the first screen nothing scrolls; the stored link is the same as after the same actions on `main`.

### AS-WDW-09 A failed write
- Given: the storage refuses a write.
- When: `Save` is pressed in `Edit link` and in `Edit weather`.
- Then: the message stands above `Save`, the focus is on `Save`, the draft is whole.

### AS-WDW-10 Edit weather
- Given: a 2×2 weather tile, a city.
- When: the size and alignment are changed and saved.
- Then: the stage on the left follows each choice; the grid shows the saved tile.

### AS-WDW-11 First run, step 1
- Given: a fresh profile, 1280×800.
- Then: the preview shows four 1×1 weather tiles as a 2×2 block without values; the address bar keeps the focus; no request to Open-Meteo is made before `Continue`.

### AS-WDW-12 First run, the preview
- Given: step 2.
- When: 0, 1, 3 and 8 starters are marked, one is unmarked.
- Then: each marked tile stands in the cell of the rule of places, the whole figure is inside the preview with 12 px to each edge; the already placed tiles keep their cells when one more is marked; a moving tile is seen between its places at half time; with reduced motion there is none. Twenty tiles fit by the same rule: unit test of the placement function, no product path.

### AS-WDW-13 The grid matches the preview
- Given: a fresh profile; 0, 3 and 8 starters marked, at 1280×800 and at 500×800.
- When: a city is chosen; the fifth starter is marked, then the first is unmarked and marked again; `Finish`.
- Then: the cells are those of decision 8, every weather tile and link stands as in the preview, `meta.order` follows the order of marking. Without a city (`Skip`): `Set a city` stands in the temperature cell and the other three cells of the block are empty.

### AS-WDW-14 Narrow is unchanged
- Given: 500×800 and 320×600.
- When: every window of the table of decision 1 is opened.
- Then: each is as on `main`; the first run has no preview.

### AS-WDW-15 What stays narrow
- Given: 1280×800.
- When: the city window and every confirmation are opened.
- Then: each is as on `main`.

### AS-WDW-16 Keyboard round
- Given: 1280×800, the settings on `Appearance`, then `Edit link`.
- When: a full round of Tab and a full round of Shift+Tab.
- Then: the order of decision 10, the focus never leaves the window, the handle and the close button are in it once.

### AS-WDW-17 Moving
- Given: the settings at 800×600, 768×600 and 1600×900.
- When: the handle menu is opened and the window is dragged by each head row.
- Then: at 800 and 768 px the menu has all five items (at 768 there are exactly 16 px at each side); at 1600 px only the three sideways items; the window stays whole on the page.

### AS-WDW-18 A low wide page
- Given: 1280×400 px; the folders of an import with 40 folders, and `Edit link` with a write error.
- Then: the foot is whole, the body scrolls between the two lines, a focused checkbox is never under the foot, the stage of `Edit link` is whole.

### AS-WDW-20 Crossing the line during a slow work
- Given: 1280×800; `Adding…` of the first run, and a city search, each slowed past the time a button shows its working text.
- When: the page becomes 600 px wide while it works.
- Then: the work ends with the same result, message and focus as without the resize; the window is held as long as before.

### AS-WDW-19 Both themes
- Verified by: design review only (the look of the two columns, the edge of the current tile and the lines of the scroll in both themes).

## Review focus

- Scenarios: crossing the breakpoint during a running work and on a deeper step; the settings stack when it crosses; Q1.
- Visual: the current section tile; the right body of `Add link` without a scroll; the preview under the first-run title; the figure with one link.
- Accessibility: the name of the dialog and of the right group; focus when a focused control disappears at the breakpoint; 32 px font stays narrow.

## Accepted exceptions

1. A wide window is 440 px high also when its content is short: the columns stay calm between steps.
2. A section tile does not announce the new section by itself (decision 10).
3. The preview does not show `Edit grid`, `Add`, `Settings`, which the grid has under the figure.
4. The preview does not show the size or colours a link will have after `Auto` works on it.
5. A press on another section drops what the left one had not written, without a question, as the arrow back.
6. Without a city the grid has one tile `Set a city` where the preview shows four.
7. On the grid of the first run Tab meets the links above the block before the weather, and the weather as temperature, air quality, precipitation, UV (today: temperature, precipitation, air quality, UV).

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
| R6 | The links stand in the order of marking, so those already placed do not move. | one sort |
| R7 | The body is parted by the lines of the shell; the soft fade of the frames is not taken. | one rule of the shell for all windows |

## Open question

**Q1. What grid does the first run make?** The preview is drawn as the figure of K8. Recommended and written above (decision 8): the grid after `Finish` is that figure, with `Edit grid`, `Add`, `Settings` in a row under it. It gives up what was confirmed for today's island: `Settings` and `Add` in the lower right corner. The other way: the grid keeps the island of today, and the preview is only a picture of the choice; then decision 8, AS-WDW-13 and accepted exception 3 go.
