# Vertical center: a tile's row is counted from the middle of the window

## Status

`implemented`

> **Amended by `docs/app-settings.md`** (run 70): Terms: the default block has seven tiles, and its height `b` changes; see its decision 3.

Run №66 (`vertical-center`), part A of the idea "a visible grid in edit mode and a vertically centered grid". Part B (the visible lattice and its switch) is a later run.

> **Amended by `docs/tidy-up.md`** (run 69): decision 4: the row offset is also computed again after a tidy, and Undo puts back the offset held before it.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The meta version stays 3 (decision 9).

Amends: `docs/unreadable-grid-reset.md` decision 2 (the ceiling is removed), `docs/vertically-centered-defaults.md` decisions 4 and 6 (the row is relative, not absolute), 5 (the search may go above row 0), 7 and 9 (a restored system tile, a new link and a restored weather tile no longer go to row 0), `docs/centered-grid.md` (the signed coordinate now covers `y`; decisions 4 and 6: the search for a place starts at the top row of the grid, not at row 0), `docs/post-onboarding-grid.md` decision 6 (`dy`).

Related: `docs/widget-drag-limits.md`, `docs/drag-scroll-target.md`, `docs/tab-return-refresh.md`, `docs/architecture.md`; code: `src/desktopLayout.js`, `src/onboardingLayout.js`, `src/widgetsService.js`, `src/widgetsStore.js`, `src/newtab.js`.

Visual reference: none. No new interface; only the rows of the tiles change.

## Problem

The column of a tile is stored from the center line of the window, the row from the top. So a grid is centered horizontally in any window and vertically only at the moment it is first written, and even then the ceiling `CEILING_REFERENCE_ROWS` keeps it near row 4. In a tall window the grid looks piled up at the top: a block of 3 rows in a window 1300 px high stands in row 3, the center is row 6, 240 px lower.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-22 | The row is stored from the center, like the column. A manual arrangement is kept. In a low window the grid is shifted so that its top is not cut off. | decisions 1, 3 |
| K2 | 2026-12-22 | The ceiling `CEILING_REFERENCE_ROWS` is removed: the default block stands in the center of a window of any height. The row is recomputed when shown; a change of the window writes nothing. | decisions 2, 3 |
| K3 | 2026-12-22 | Where a new link and a restored weather tile appear: «Рядом с плитками (Recommended)». The option read: «Поиск места начинается с верхнего ряда самой сетки, а не окна: сначала свободное место в её рядах ближе к центру, если его нет, ряд под ней. Сетка остаётся цельной на любом экране.» | decision 5 |
| K4 | 2026-12-22 | The only top tile of a shifted grid is carried lower on a laptop: «Стоят до новой вкладки (Recommended)». The option read: «Под рукой ничего не прыгает: двигается только перенесённая плитка. В следующей новой вкладке сетка подтянется к верху. На большом мониторе центр сохраняется.» | decision 4 |

**Ruling** (chosen by the author, not said by Kier):
- R1. The onboarding island follows K2 like the default block (K2 names only the default block).
- R2. A grid taller than the window starts at the top padding and scrolls down.
- R3. A grid that sticks out at the bottom but fits the window is shifted up by the smallest number of rows, the mirror of K1.
- R4. In K4, "pulls up to the top" means that the rule of decision 3 is applied again: the grid takes its place by the center, or by the top edge if it does not fit.
- R5. The meta version is not raised (decision 9).

## Terms

- **R**: the rows of the first screen, `viewportRows(clientHeight, width)`. For the offset, an R that is not an integer from 1 to 4096 counts as 1; for a first placement see decision 2.
- **Origin row**: `originRow(R) = floor(R / 2)`, the displayed row of stored row 0 when nothing is shifted.
- **Stored row**: `grid.y`, a signed integer. **Displayed row**: counted from the top padding, 0 and up.
- **T** and **H**: the top stored row and the height in rows of the tiles that are on the grid, after they are packed for the current columns.
- **Row offset O**: displayed row = stored row + O. One number for the whole page.
- **The block**: the six default tiles; `b` rows high (1 row where 8 or more columns fit, 2 rows where 4 or 6 fit, 4 rows at 2 columns). **The island**: the layout that onboarding Finish writes, 3 to 5 rows.

## Decisions

1. **The stored row is signed.** `isValidGrid` accepts any integer `y`. The packing (`displayLayout`) works in stored rows and has no upper bound on them; its order and its wrapping are unchanged.

2. **First placement.** A block of height `h` is written with its top at stored row `floor((R - h) / 2) - floor(R / 2)`. Shown in the same window it stands at displayed row `max(0, floor((R - h) / 2))`; an odd free row goes below, as before. There is no ceiling: `CEILING_REFERENCE_ROWS` is removed. This is the one rule for a first placement; other specs refer to it by the name **the first-placement rule**. It is used by:
   - `placeMissing` when all six default tiles are missing (`h = defaultBlockRows(columns)`): the first appearance, Reset grid, the heal of a cleared storage;
   - the island (`dy`, `h` = the island's height).
   
   The search around occupied rows stays (nearest row, the one above first) and may now go to negative rows. Without a valid `screen` (for the island: without a valid number of rows) the top is stored row 0.

3. **The offset.** `O = clamp(T + originRow(R), 0, max(0, R - H)) - T`. So:
   - a grid that fits where it was put stands there, counted from the center;
   - a grid that sticks out at the top is moved down until its top row is displayed row 0;
   - a grid that sticks out at the bottom and fits the window is moved up until its last row is the last row of the first screen;
   - a grid taller than the first screen starts at displayed row 0 and scrolls down.
   
   With no tile on the grid `O = originRow(R)`. A hidden weather tile has no cell and does not count for T and H.

4. **The offset is held.** The page computes O and keeps it. It is computed again only:
   - at the first render after a load (Reset grid reloads the page, so it is this case);
   - on a resize that changes R, the number of columns or the cell size (today a change of height alone does not render; now it does when R changes);
   - when the page shows a state it has re-read from the storage and not got back from its own successful write (the return to the tab, a re-read that waited for a dialog or a drag to end, the re-read after a late Auto colour found the link changed, the re-read after a link turned out to be deleted in another tab), and that state **places the tiles differently**: the set of tiles on the grid, or the cell or size of any of them, packed for the current columns, is not the one shown before. A change of anything else (a name, an address, a colour, the order of the items) keeps O;
   - after a heal of a cleared storage;
   - after onboarding Finish.
   
   Everything else keeps O: every render by itself (weather data, edit mode, focus, the busy state) and the page's own changes (drop, add, delete, resize, hide and show of a weather tile), also when they were built on fresh data of another tab, and also when they failed. The one exception: if a tile would stand above displayed row 0 (another tab put it there), O is raised to `-T` and kept. O is never written.
   
   **While a drop is being written** a resize does not compute O at once: the page draws the grid for the new window with the old O and the dropped tile stays on the row it was dropped on. O is computed once when the write ends, from the state shown then: the new one after a success; after a failure the old one, or the re-read one when the link turned out to be deleted. The drop itself is converted with the O of the moment of the drop.

5. **A new tile.** `placeNew` searches from row T of the grid, not from the top of the window: the first row from T down that has a free block, in it the block nearest to the center line, ties to the right. On an empty grid the search starts at stored row 0. The same start is used for a restored weather tile, for links added by onboarding outside the island, for tiles without a valid cell, and for `placeMissing` with one to five missing tiles.
   
   `placeResized` does not change: it searches from the tile's own row down.

6. **Dragging.** The drop area is the displayed rows from 0 to `maxDropRow`, as today, so a tile can be put in any row of the first screen of a shifted grid, and never above the visible top. The page passes its O with the drop. The service shifts the packed layout by that O into displayed rows, checks the target there (displayed row 0 or lower down, `maxDropRow`, no overlap) and stores `target row - O`; a drop without an integer O is refused (`PlacementError`). `maxDropRow` is unchanged: when a tile stands in the last row of the first screen, the row below it is a target too, and the page can scroll by that row while the drag goes on. Everything the user drops on is what the page showed.

7. **Storage gets no shift.** Every write of the service works in stored rows, so a grid shown shifted on a laptop is not rewritten with laptop rows. After a drop only the dragged tile changes its `y` (tiles that were wrapped for the current columns are written as today). A change of the window writes nothing.

8. **A page knows its offset.** `.desktop-grid` carries `--row-offset` next to `--grid-columns`. It changes nothing visible; it lets a test convert rows.

9. **The version stays 3.** The shape of the data does not change and no grid becomes unreadable. A grid written before this change has rows counted from the top; it is read as counted from the center, keeps the arrangement of its tiles and is shown lower than before (a block of row 4 at 1280×800 shows in row 8). Raising the version would leave only Reset grid, which deletes the links. No migration is written.

10. **No new work at first paint.** O is computed from numbers the render already has (`clientHeight`, the width, the packed layout). No `getComputedStyle`, `getAnimations` or size read of a tile is added.

### Rows by window height

Displayed row of the top of the block or island written in that very window, before → after. Computed with `src/desktopLayout.js` in `node`, 2026-12-22.

| Window | R | b | Block | Island, 3 rows | 4 rows | 5 rows |
|--------|---|---|-------|----------------|--------|--------|
| 1280×600 | 7 | 1 | 3 → 3 | 2 → 2 | 1 → 1 | 1 → 1 |
| 1280×800 | 9 | 1 | 4 → 4 | 3 → 3 | 2 → 2 | 2 → 2 |
| 1280×900 | 10 | 1 | 4 → 4 | 3 → 3 | 2 → 3 | 2 → 2 |
| 1280×1080 | 13 | 1 | 4 → 6 | 3 → 5 | 2 → 4 | 2 → 4 |
| 1280×1300 | 15 | 1 | 4 → 7 | 3 → 6 | 2 → 5 | 2 → 5 |
| 1280×1440 | 17 | 1 | 4 → 8 | 3 → 7 | 2 → 6 | 2 → 6 |
| 1280×2160 | 26 | 1 | 4 → 12 | 3 → 11 | 2 → 11 | 2 → 10 |
| 500×600 | 8 | 2 | 3 → 3 | 2 → 2 | 2 → 2 | 1 → 1 |
| 500×800 | 10 | 2 | 3 → 4 | 3 → 3 | 2 → 3 | 2 → 2 |
| 500×900 | 12 | 2 | 3 → 5 | 3 → 4 | 2 → 4 | 2 → 3 |
| 500×1080 | 14 | 2 | 3 → 6 | 3 → 5 | 2 → 5 | 2 → 4 |
| 500×1300 | 17 | 2 | 3 → 7 | 3 → 7 | 2 → 6 | 2 → 6 |
| 500×1440 | 19 | 2 | 3 → 8 | 3 → 8 | 2 → 7 | 2 → 7 |
| 500×2160 | 29 | 2 | 3 → 13 | 3 → 13 | 2 → 12 | 2 → 12 |

Written in a tall window, shown in another one (width 1280):

| Written | Shown at 600 | 800 | 900 | 1080 | 1440 | 2160 |
|---------|--------------|-----|-----|------|------|------|
| The block, at 2160 | 2 | 3 | 4 | 5 | 7 | 12 |
| Three tiles at 1440: rows 0, 8, 16 | 0, 8, 16 | 0, 8, 16 | 0, 8, 16 | 0, 8, 16 | 0, 8, 16 | 5, 13, 21 |

The top of a row in pixels: `16 + 80 * row` at a width above 600, `12 + 72 * row` from 361 to 600, `8 + 62 * row` up to 360.

## Where a row is read or written

Every place that treats `y` as a row from the top on `d4cc8e1`; each is either changed or named as unchanged.

| Place | Today | After |
|-------|-------|-------|
| `desktopLayout.js` `isValidGrid` | `y >= 0` | any integer |
| `blockFree`, `nearestFreeAround` | reject rows below 0 | no bound in stored rows; `canPlace` keeps the displayed bound |
| `nearestFree`, `placeNew`, unplaced items in `displayLayout` | from row 0 | from T |
| `displayLayout` | rows are displayed rows | rows are stored rows; the offset is a separate step |
| `maxDropRow`, `canPlace`, `clampDropCell`, `cellFromPoint` | displayed rows | displayed rows, unchanged |
| `centeredDefaultRow`, `CEILING_REFERENCE_ROWS` | capped row from the top | the first-placement rule; the constant is removed |
| `defaultBlockRows` | height from row 0 | unchanged result |
| `placeMissing` | centered row, or row 0 | the first-placement rule, or T |
| `placeResized` | own row down | unchanged |
| `toStored`, `toDisplayed` | shift `x` | shift `x`; the row is shifted by O |
| `onboardingLayout.js` `islandPlacements` | `dy` capped | `dy` by the first-placement rule |
| `widgetsService.js` `mutate`, `rebase`, `addFavorite(s)`, `updateFavorite`, `updateWeatherMetric` | packed rows are written | the same in stored rows |
| `widgetsService.js` `moveWidget`, `sanitizeViewportRows` | target is a stored row | target is a displayed row, converted with the page's O |
| `widgetsService.js` `placeholderGrid` (a hidden metric) | `{ x: 0, y: 0 }` | unchanged, a stored cell |
| `widgetsStore.js` `hasValidGrid`, `ensureWidgetsLayout` and the read of an item, `onboardingLayout.js` `isFreshDesk`, `desktopLayout.js` `sizeOf` | through `isValidGrid`, `placeMissing` | unchanged code, a negative `y` is valid |
| `newtab.js` `firstScreen`, the rows passed by onboarding Finish | R of the window | unchanged |
| `newtab.js` `displayedSize` | reads only `w` and `h` | unchanged |
| `newtab.js` `renderDesktop` (`--y`, `--rows`, DOM order, the kept drag height) | from the layout | from the layout plus O |
| `newtab.js` drag (`beginPointerDrag`, `reattachDrag`, `commitDrop`, `pendingDrop`) | from the layout | from the layout plus O |
| `newtab.js` resize listener | columns or cell changed | R too |
| `newtab.js` load, `applyReadDesk`, `recoverFromGoneLink`, the heals (`healClearedDesk` and its callers), Finish | n/a | compute O again by decision 4 |
| `newtab.css` `--y`, `--rows`, `.tile-remove`, `.drop-highlight` | displayed rows | unchanged |

`renderDesktop` also picks the page moment (the bright wallpaper of an empty or unreadable grid). It depends on which tiles are drawn, not on rows, so it is not affected.

## Acceptance scenarios

"The block" is measured by its Settings and Add tiles. Heights are `clientHeight`. Positions are exact to ±0.5 px. "Storage is unchanged" means that every `quietTabWidget*` value is byte-equal and no write is made.

### AS-VCT-01 The first appearance is centered at any height
- Given: an empty profile; windows 1280 wide and 600, 800, 900, 1080, 1440 and 2160 high; onboarding is not shown.
- When: a new tab opens.
- Then: the block is one row at displayed row 3, 4, 4, 6, 8, 12, its top at 256, 336, 336, 496, 656, 976 px; the stored `y` of all six is 0, 0, -1, 0, 0, -1; the page does not scroll.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-02 Narrow windows
- Given: an empty profile; windows 500×600, 500×800, 500×1440, 320×568, 320×800.
- When: a new tab opens.
- Then: the block is two rows, its top at displayed row 3, 4, 8, 3, 5 and at 228, 300, 588, 194, 318 px; no horizontal and no vertical scroll.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-03 A grid written in a tall window, shown in a low one
- Given: the storage left by the first appearance at 1280×2160.
- When: a new tab opens at 1280×600, 800, 900, 1440.
- Then: the block is at displayed row 2, 3, 4, 7, whole inside the window; storage is unchanged.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-04 The top is never cut off, and a tall grid scrolls down
- Given: the block at stored row 0, link A at stored row -8, link Z at stored row 8.
- When: a new tab opens at 1280×600, 800, 1440 and 2160.
- Then: A, the block and Z are at displayed rows 0, 8, 16 in the first three windows and 5, 13, 21 in the last; at 600 and 800 the page scrolls down to Z and its bottom padding; at scroll 0 the top of A is 16 px; at 1440 and 2160 the page does not scroll.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-05 A grid that sticks out only at the bottom moves up
- Given: the block at stored row 3 and a link at stored row 8 (6 rows together), 1280×800.
- When: a new tab opens.
- Then: the block is at displayed row 3 and the link at row 8, the last row of the first screen; the page does not scroll. At 1280×600 they are at rows 1 and 6.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-06 A live resize moves the grid and writes nothing
- Given: an open tab at 1280×1440 with the first block written there.
- When: the window becomes 1280×800, then 1280×600, then 500×800, then 1280×1440; then its height changes by 10 px without changing R.
- Then: the block is at rows 4, 3, 5 (two rows high at 500), 8; the 10 px change does not render (the tile nodes are the same); storage is unchanged; an open Add menu stays next to the Add tile.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-07 Dragging in a shifted window: only the dragged tile moves
- Given: the block at stored row 0 (displayed columns 3 to 10) and a 1×1 link A at stored row -8, stored column -7 (displayed column 0), 1280×800: A is in displayed row 0, the block in row 8.
- When: in edit mode A is dragged to displayed row 5 of its own column.
- Then: A is in row 5, the block is still in row 8 with the same rectangles; the stored `y` of A is -3 and the other items are byte-equal. Edit mode off, another drag that is dropped back, and a re-render by arriving weather data do not move the block.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-08 The next new tab takes its place by the center
- Given: the storage after AS-VCT-07.
- When: a new tab opens at 1280×800 and another at 1280×1440.
- Then: at 800 A is in row 1 and the block in row 4; at 1440 A is in row 5 and the block in row 8, where it was before the drag; storage is unchanged.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-09 The drop area starts at the visible top
- Given: the grid of AS-VCT-07 before the drag, 1280×800.
- When: A is dragged with the pointer above the grid, then over row 8 of column 0, then onto a tile of the block; in a second part A is first dropped on row 5 (stored row -3), then dragged above the grid and released.
- Then: the outline is in row 0, then in row 8 (valid), then invalid; the invalid drop returns the tile and writes nothing; the drop above the grid lands in row 0 (stored row -8). The block stands in the last row of the first screen, so during the drag the page is one row (24 px of scroll) higher than the window, as before this change; after the drag it does not scroll.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-10 A new link stands next to the tiles
- Given: the first block written at 1280×2160 (row 12).
- When: 20 links are added one by one in the same tab.
- Then: the first is in displayed row 12, column 11, the second in row 12, column 2; six links fill row 12, fourteen fill row 13; the block never moves. A new tab at 1280×800 shows all of them in two rows, 3 and 4, without scroll.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-11 A restored weather tile stands next to the tiles
- Given: the first block at 1280×1440 (row 8) with the UV tile hidden and its cell taken by a link.
- When: UV is turned on again from the Add menu.
- Then: it takes the free cell of row 8 nearest to the center line (displayed column 11), not a row above; the other tiles do not move.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-12 An empty grid of links
- Given: all weather tiles hidden; Settings and Add at stored row 0; 1280×1080.
- When: a link is added, then deleted.
- Then: it appears in displayed row 6 beside them, and after the deletion Settings and Add are where they were.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-13 Changing a tile's size
- Given: the grid of AS-VCT-07 before the drag and a 1×1 link B at stored row 0, stored column -5 (displayed column 2, left of the temperature tile), 1280×800.
- When: A is made 2×2 in Edit link; then B is made 2×1.
- Then: A keeps its top left cell, column 0 of row 0; B moves to columns 11 and 12 of row 8; no other tile moves.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-14 Onboarding Finish
- Given: an empty profile, the wizard open, windows 1280×800, 1280×1440, 1280×2160 and 500×900.
- When: Finish with zero links, and in a second pass with three links.
- Then: the island of 3 rows (zero links) has its top at displayed row 3, 7, 11, 4, and the island of 4 rows (three links) at row 2, 6, 11, 4; one write; nothing moves after it.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-15 Reset grid and a cleared storage
- Given: (a) an unreadable grid (meta `invalid`), 1280×1080 and 1280×600; (b) an open tab at 1280×1080 with the grid of AS-VCT-07, and the storage cleared by another tab.
- When: (a) Reset grid is confirmed; (b) the user returns to the tab.
- Then: (a) the block is at displayed row 6 and 3; (b) the block is at displayed row 6. The messages and the focus are as in `docs/unreadable-grid-reset.md` and `docs/tab-return-refresh.md`.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-16 Two tabs of different height
- Given: one profile with the grid of AS-VCT-07 before the drag; (a) tab one at 1280×1440, tab two at 1280×800; (b) tab one at 1280×800, tab two at 1280×1440.
- When: in tab one A is carried to displayed row 5; the user returns to tab two, then to tab one without a change; in (b) A is then renamed in tab two and the user returns to tab one.
- Then: (a) tab two shows A in row 1 and the block in row 4; tab one keeps A in row 5 and the block in row 8. (b) tab two shows A in row 5 and the block in row 8; tab one keeps A in row 5 and the block in row 8 (a new tab there would show rows 1 and 4), also after the rename, and shows the new name. The only writes are the drop and the rename.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-17 A tab opened with zero height
- Given: an empty profile and a window 1280 px wide whose `clientHeight` is 0 at load, then 800.
- When: the window gets its height.
- Then: the block is stored at row 0 and shown in row 4; it does not stay in the top row.
- Verified by: E2E `dg-101-vertical-center.mjs`; if the harness cannot make a height of 0, the storage of that case plus a unit test of R = 1

### AS-VCT-18 Many links
- Given: the block written at 1280×2160 and 200 links added after it (15 rows).
- When: a new tab opens at 1280×800, 1440, 2160.
- Then: the top row is displayed row 0, 2, 11; at 800 the page scrolls down to the last row, at 1440 and 2160 it does not scroll; adding is refused at the cap as before.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-19 Keyboard and order
- Given: the grid of AS-VCT-07, 1280×800 and 500×600.
- When: Tab goes through the page in normal and in edit mode.
- Then: the order is by displayed row, then column; the focus ring of a tile in row 0 is whole inside the window; Escape and the return of the focus after a dialog are as before; no text on the page or in an announcement changes.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-20 Quick and repeated actions
- Given: the grid of AS-VCT-07 before the drag, 1280×800.
- When: a drop is followed at once by a second drag; the window changes its height during a drag; the window changes its height while the write of a drop is pending; a write fails.
- Then: the second drag starts from the shown cell; a resize cancels the drag and nothing is written. A is dropped on row 5 with a delayed write and the window becomes 1280×600: while the write is pending A stays in row 5 and the block in row 8; after a success A is in row 0 and the block in row 3; after a failure A is in row 0 and the block in row 8. After a failure without a resize A returns to row 0 and the block has not moved.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-21 A tile that another tab put higher is never above the top
- Given: an open tab at 1280×800 with the block at stored row 0 and A at stored row -3, stored column -7 (displayed rows 4 and 1); then the storage is changed so that A is at stored row -8, and the tab does not re-read it.
- When: a 1×1 link is added in that tab.
- Then: A is in displayed row 0, the block in row 8, the new link in row 0, displayed column 7.
- Verified by: E2E `dg-101-vertical-center.mjs`

### AS-VCT-22 The top tile goes away
- Given: the grid of AS-VCT-07 before the drag, 1280×800.
- When: A is deleted; then a new tab opens.
- Then: in the first tab the block stays in row 8 with the same rectangles; in the new tab it is in row 4.
- Verified by: E2E `dg-101-vertical-center.mjs`

### Covered by unit tests only
One to five missing system tiles are put back from row T; links that onboarding adds when the island does not fit (any island at 2 columns, the islands of six and seven links at 4) are placed from row T; a first placement without a valid `screen` is stored at row 0; a drop without an integer O is refused. A new link that lands below the first screen is brought into view as today (`docs/architecture.md`, the reveal of an added link).

## Affected earlier scenarios

The seeds of the harness describe rows from the top; they convert to stored rows for the window of the scenario (9 rows at 1280×800 unless named), and so do the assertions that compare a stored `y` with a displayed row (for example in `dg-55`). Scenarios that state the old rule directly get the new expectation: `dg-36`, `dg-57`, `dg-59`, `dg-65`, `dg-91`. A scenario whose subject is the ceiling itself is retired. No expectation is weakened: a row that is the same under both rules stays a literal.

## Review focus

- **Scenarios and states:** the moments when O is computed again and when it must be held (decision 4); a render between a drop and its write; a pending drop across a resize; which re-reads compute O again and which keep it; an own change over fresh data from another tab; T when the top tile is deleted or hidden.
- **Visual and layout:** the height ladder; the top and bottom edges in low windows; no scroll where the grid fits; no jump after the first paint; 500 and 320 px.
- **Accessibility and texts:** the DOM order equals the shown order; the focus ring in row 0; no text changes.

## Accepted exceptions

- **One row off after a change of parity.** A grid written in one window and shown in another may stand one row away from the exact center (the block of 2160 at 800 is in row 3, the ideal is row 4), because whole rows are stored. It is never cut off.
- **Leftover pixels stay below.** Rows are counted from the top padding, so up to one row of height remains under the last whole row.
- **No placing above the visible top.** In a shifted window a tile cannot be dropped higher than displayed row 0. To put it higher, use a taller window or move the other tiles down.
- **The grid moves with the window.** A bar of the browser, the developer tools or the zoom that changes R moves the grid by whole rows. This is the center being kept.
- **After a drop the grid may stand off its place until the next tab** (K4).
- **A grid from before this change is shown lower once** (decision 9).

## Non-goals

- The visible lattice and its switch (part B). (**Amended by `docs/grid-lines.md`** (run 83): done there.)
- The tables of the onboarding islands: shapes and members do not change, only `dy`.
- Tidy Up and any rearranging of the user's tiles.
- Migration of stored rows.
- Animation of the shift.

## Changes after the reviews

- 2026-12-22, round 1 (stage 1 report `SR-01..08`, spec gate `L0-01..09`): decision 4 names every moment and defines "places the tiles differently" (SR-02, L0-03, L0-04); a resize during the write of a drop is defined with numbers (SR-03, L0-02); decision 6 says where the service checks a drop (SR-06); the first placement without a valid `screen` is row 0 (SR-08, L0-07); AS-VCT-09 follows the unchanged `maxDropRow` (SR-01, L0-01); AS-VCT-13, 16 and 20 have full data and literals (SR-04, SR-05, L0-06); AS-VCT-21 and 22 are new (SR-04, L0-05); AS-VCT-06 and 15 cover a live change of columns and the heal, the rest is named as unit tests (L0-08); the table of places, "Amends" and the affected assertions are completed (SR-07, L0-09).
- 2026-12-22, round 2 (`SR2-01..03`, `L0-10`, `L0-11`), wording only: the second part of AS-VCT-09 first puts A on row 5; the grid of AS-VCT-20 is the one before the drag; the state after a drop of a deleted link (decision 4); an invalid R in a first placement (Terms); "Amends"; which islands do not fit.
