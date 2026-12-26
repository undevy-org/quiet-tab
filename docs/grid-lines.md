# Grid lines: the cells are seen in edit mode

## Status

`draft`

Run №83 (`grid-lines`), idea 13, part B. In edit mode faint lines show the cells that the tiles stand on, and a switch in the action panel turns them off. Part A, the vertical center, is `docs/vertical-center.md` (run №66).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One new value of the page's own `localStorage`; no key that exists changes.

Its base is `main` `038fcc9`.

Amends:
- `docs/tidy-up.md` decision 1 and `docs/size-for-all.md` decision 1: the action panel holds a third control, the switch `Grid lines`. The non-goal "the visible lattice of the grid and its switch" of `docs/tidy-up.md`, and the same one of `docs/vertical-center.md`, are done here.
- `docs/app-theme.md`, `docs/privacy.md`, `store/privacy-disclosure.md`: the copy of the theme is no longer the only value in `localStorage`.

Related: `docs/centered-grid.md`, `docs/drag-scroll-target.md`, `docs/tile-groups.md`, `docs/design-system.md`; code: `src/newtab.js`, `src/newtab.css`, `src/design-tokens.css`, `scripts/build-sample-page.mjs`.

Visual reference: private notes, `superpowers/mockups/2026-12-26-grid-lines/`, the variant A of every sheet. Where a picture differs from this spec, the spec is right.

**Waiting for Kier.** Three choices are written by the recommendation and marked `[Q-52]`, `[Q-53]`, `[Q-54]`. No code before his answers.

## Problem

The tiles stand on a grid that nobody sees. While they stand side by side it is clear where they are. On a large screen, with small tiles placed in different parts of it, a person cannot tell whether two of them stand in one row or in one column without moving them.

## Kier's decisions

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-22 | "a barely visible, low-contrast, thin, maybe even dashed line that makes a lattice" (translated) | decision 1 |
| K2 | 2026-12-22 | The lines are seen the whole edit mode while they are on; turned off, they are not seen while a tile is dragged either. | decisions 2, 5 |
| K3 | 2026-12-22 | They are on by default. | decision 6 |
| K4 | 2026-12-22 | The switch lives in the action panel of edit mode, next to `Tidy up`. The choice is remembered. | decisions 4, 6 |
| K5 | waiting, Q-52 | The look of the lines; whether the center line stands out. | decision 1 |
| K6 | waiting, Q-53 | The look of the switch. | decision 4 |
| K7 | waiting, Q-54 | The store picture `3-edit-link.png`. | decision 8 |

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. The choice is kept on this computer, in `localStorage`, and is not synced. The lines are useful on a large monitor and may be too much on a laptop, so one value for all devices would be wrong for one of them. It is read at once, before edit mode can start, and it takes nothing of the quota of Chrome Sync. Cost: a person with two computers turns the lines off twice. Moving the value to Chrome Sync later is a small change.
- R2. A choice that could not be written says nothing: the lines do what was asked, only a new tab does not know it. Cost: the person presses the switch once more.
- R3. The lines appear and go at once, without a fade, as the panel does. Cost: one property.
- R4. The switch announces nothing of its own: a screen reader reads the new state of a toggle button by itself. Cost: one string.

## Terms

- **The lines**: the lattice of this document. In texts for people: `Grid lines`.
- **Step**: the cell plus the gap: 80, 72 or 62 px (`gridMetrics`).
- **C**, **R**: the current columns and the whole rows of the window (`windowRows`).
- **The panel**: `#grid-actions`, the action panel of edit mode.

## Decisions

1. **The look** `[Q-52]`. Solid lines 1 px thick in the middle of every gap between two cells and around the whole grid, half a gap outside the outer cells. All lines are equal: neither the center line nor any other stands out. (R is odd in half of the windows, so there is no center line between rows, and only the vertical one could stand out.)
   - The colour is a new token `--grid-line`: the text colour of the theme at 12%. With `prefers-contrast: more` it is 40%. In forced colors it is `CanvasText` at 40%.
   - The numbers of "Contrast" are the measure of "barely visible": at least 1.2:1 and at most 1.5:1 to the page beside the line, everywhere.

2. **Where they are.** The lines fill the width of the C columns and the height of R rows or of the grid, whichever is more. So they cover the whole first screen when the grid is small, and the whole grid when it is taller than the window.
   - Every cell a tile can be dropped on in the window is framed by the lines, at every width and height of the window, for all three sizes of a cell.
   - The strip at the edges where no whole cell fits has no lines: a line there would promise a place that is not one.
   - They scroll with the grid and follow a resize as the tiles do.
   - They change nothing in the layout: no scroll appears or grows, no tile moves, C, R, the row offset, `--action-room`, `--status-reserve` and `--drag-hold` are what they are without the lines.

3. **The layer.** The lines lie on the page, over its glow and grain, under everything else: the tiles, their shadows, the remove buttons, the highlight of a drop, the panel, the strip, the chip, menus and dialogs. Under an open dialog they are dimmed with the page.
   - They are only a picture. They are not in the accessibility tree and take no pointer events of their own: a press on a line is a press on the empty grid. In edit mode it ends edit mode, as today; outside edit mode it starts nothing.
   - They do not jiggle, and nothing about them moves with reduced motion or without it.
   - They are one static layer drawn once, not an element for each cell or line. A drag draws nothing of them again.

4. **The switch** `[Q-53]`. The third control of the panel, after `Tidy up` and `Size for all…`: a button as high as the other two, with the visible label `Grid lines` and a check mark before it.
   - **On**: the check mark, the fill of an included chip of the row `On tile` (`--soft-fill-strong`, under the pointer `--chip-fill-included-hover`), the text in the text colour. **Off**: no check mark, the fill of the other buttons, the text muted. The place of the check mark stays, so the button and the panel keep their width.
   - It is a toggle button: the name is `Grid lines` in both states, the state is `aria-pressed`. Enter and Space both switch it, as they press the two buttons beside it.
   - With `prefers-contrast: more` the button that is on has the edge of a chosen chip. In forced colors it is `Highlight` with `HighlightText`, and the one that is off looks like the other buttons.
   - Where three do not fit in one line the panel wraps, to two or three lines, and the room below the grid follows its height (`docs/tidy-up.md` decision 3).

5. **Switching.** A press shows or hides the lines at once and keeps edit mode, the focus, the scroll and every tile. It writes nothing of the grid and asks for no lock, so it also works while a write is in flight and on a grid whose last write failed.
   - The strip with `Undo` stays, and its time goes on as it did. The chip stays too.
   - During a drag the panel is not painted, so the choice cannot change by a press; the lines stay as they are, on or off.

6. **The choice.** The key is `quietTabGridLines` in the `localStorage` of the page, the value `on` or `off`. No value, any other value, or a storage that cannot be read: on.
   - It is written at each press. It is read once at the start of the page, before edit mode can begin, so the lines never flash before they go.
   - **Another tab** of this browser takes a new choice at once through the `storage` event, also in edit mode, under a dialog and during a drag. Only an event of this key, or of the whole storage being cleared, is heard: the event of another key must not bring back a value that this tab could not write over.
   - **A failed write** changes nothing for the person here (R2): the choice lives as long as the page, also when edit mode is left and entered again. A new tab has the last written value.
   - `Reset grid`, a cleared grid, `Export grid` and `Import grid…` do not touch it and do not carry it.

7. **Where there are no lines.** Outside edit mode. On the screens without a grid, where edit mode does not start: `Your grid couldn't be read.`, a grid of a newer version, a grid that could not be loaded, the first-run wizard. A grid with only the three system tiles has them.

8. **Pictures** `[Q-54]`. `store/screenshots/3-edit-link.png` shows edit mode behind the dialog, so the lines and the third button are on it: it is taken again with the lines on, and Kier approves the frame before the merge. The other store pictures, the two of the README and the promo tiles do not change.

9. **The package.** This run adds no file and at most 2 000 bytes to the archive. The limit stays 340 000.

## Texts

| Where | Text | When |
|---|---|---|
| The panel, third control | `Grid lines` | edit mode |

A screen reader says the name, the kind and the state in its own words, for example "Grid lines, toggle button, pressed". There is no other new text: no tooltip, no announcement, no error.

`docs/privacy.md` and `store/privacy-disclosure.md` say that this choice is kept in the page's `localStorage`, in this browser profile only, is not synced and holds no personal data.

## Controls

| Control | Name and role | Size | Contrast and focus |
|---|---|---|---|
| Switch | `Grid lines`, toggle button, `aria-pressed` | 40 px high at the default font, grows with it | text 4.5:1 or more in both states; the state is told by the check mark, not by colour alone; the soft ring of the overlays |

The Tab order in edit mode is the tiles, `Tidy up`, `Size for all…`, `Grid lines`, then `Undo` while the strip is shown. Escape on the switch ends edit mode and gives the focus to `Edit grid`, as from the other two (`docs/tidy-up.md` decision 12).

## Contrast

Measured on the prototype over `038fcc9`, Chromium of the E2E stand: the pixel of a line to the page beside it, WCAG ratio, smallest and largest, in five places of the window; the page with its glow and its grain, animation stopped. The tall grid fills three screens, at the top, in the middle and at the end of its scroll. The empty grid has the strong glow (`docs/visual-language-moments.md`). 49 635 pixels of lines in each theme. "No lines": tiles or the panel cover the place.

| Theme, window, grid | Top left | Top right | Middle | Bottom left | Bottom right |
|---|---|---|---|---|---|
| light, 1280 (cell 72), tall, top | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 | 1.28-1.30 |
| light, 1280, tall, middle | 1.28-1.29 | 1.29 | 1.28-1.29 | 1.28-1.29 | 1.28-1.30 |
| light, 1280, tall, end | 1.28-1.29 | 1.29 | 1.29 | 1.28-1.29 | 1.28-1.30 |
| light, 1280, empty | 1.26-1.29 | 1.28-1.29 | 1.27-1.29 | 1.28-1.30 | 1.28-1.29 |
| light, 560 (cell 64), tall, top | 1.29 | 1.29 | 1.28-1.29 | 1.28-1.29 | 1.29 |
| light, 560, tall, middle | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 |
| light, 560, tall, end | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 | 1.28-1.29 | 1.29 |
| light, 560, empty | 1.26-1.28 | 1.28-1.29 | 1.28-1.29 | 1.29 | 1.28-1.29 |
| light, 340 (cell 56), tall, top | no lines | no lines | 1.28-1.29 | no lines | 1.28-1.29 |
| light, 340, tall, middle | no lines | 1.28-1.29 | 1.28-1.29 | no lines | 1.28-1.29 |
| light, 340, tall, end | no lines | 1.28-1.29 | 1.28-1.29 | no lines | 1.28-1.29 |
| light, 340, empty | 1.26-1.28 | 1.27-1.29 | 1.27-1.29 | 1.28-1.29 | 1.28-1.29 |
| dark, 1280, tall, top | 1.36-1.44 | 1.36-1.37 | 1.36-1.37 | 1.36-1.37 | 1.36-1.44 |
| dark, 1280, tall, middle | 1.36-1.44 | 1.36-1.37 | 1.36-1.37 | 1.36-1.37 | 1.36-1.44 |
| dark, 1280, tall, end | 1.36-1.44 | 1.36-1.37 | 1.36-1.37 | 1.36-1.37 | 1.36-1.43 |
| dark, 1280, empty | 1.33-1.41 | 1.37-1.44 | 1.37-1.44 | 1.37-1.44 | 1.30-1.41 |
| dark, 560, tall, top | 1.36 | 1.36-1.37 | 1.36-1.37 | 1.36-1.37 | 1.36-1.41 |
| dark, 560, tall, middle | 1.36-1.43 | 1.36-1.37 | 1.36-1.37 | 1.36-1.37 | 1.36-1.43 |
| dark, 560, tall, end | 1.36-1.44 | 1.36-1.37 | 1.36-1.37 | 1.36-1.37 | 1.36-1.41 |
| dark, 560, empty | 1.33-1.43 | 1.37-1.43 | 1.38-1.44 | 1.37-1.41 | 1.31-1.42 |
| dark, 340, tall, top | no lines | no lines | 1.36-1.37 | no lines | 1.36-1.40 |
| dark, 340, tall, middle | no lines | 1.36-1.39 | 1.36-1.37 | no lines | 1.36-1.40 |
| dark, 340, tall, end | no lines | 1.36-1.38 | 1.36-1.37 | no lines | 1.37-1.40 |
| dark, 340, empty | 1.33-1.43 | 1.38-1.44 | 1.36-1.43 | 1.40-1.44 | 1.31-1.39 |

- **The weakest place** is 1.26:1 (light, the blue corner of the strong glow on an empty grid), **the strongest** 1.44:1 (dark). The medians are 1.29:1 and 1.38:1.
- **Tile edges.** In edit mode a tile has the edge `--tile-edge`: 3.85:1 or more in the light theme (median 5.25:1). In the dark theme the median is 8.40:1; the only smaller values, 1.00 to 1.76, are of the yellow `Edit grid`, whose edge is dark by design and which is told from the page by its fill. So the edge of a tile is about three times as strong as a line where it is weakest, and the lines do not compete with it.
- With `prefers-contrast: more` a line is 2.55:1 in the light theme. In forced colors it is 2.5:1 on white and 3.1:1 on black.

## Acceptance scenarios

Common setup: the E2E harness, 1280×800 unless named, a fresh profile, weather fixtures. "Lines" are read by pixels at the places computed from the literals 72/8/16, 64/8/12, 56/6/8, not by asking the page for its own numbers.

### AS-GRL-01 On by default
- Given: a grid with links in different parts of the window, no stored choice.
- When: edit mode starts, then ends.
- Then: before it there are no lines; in it there are, the switch is on (`aria-pressed="true"`, the check mark is seen); after it there are none. No tile moved. Nothing was written to `localStorage` or to Chrome's storage by this.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-02 The lines are the cells
- Given: windows 320, 341, 360, 361, 500, 600, 601, 768, 1280, 1920 and 2560 px wide, 600 and 800 px high, and 1280×300; a small grid.
- Then: the lines stand in the middle of every gap (±0.5 px), C + 1 vertical ones and at least R + 1 horizontal ones; the middle one stands in the center of the window (±0.5 px); the edges of every tile are half a gap from the lines around it.
- And: after a resize across 600 and 360 px, in edit mode, the same holds without a reload.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-03 No new scroll
- Given: the windows of AS-GRL-02, an empty grid, a small one and one of 188 links.
- When: the lines are turned on and off.
- Then: the width and the height of what can be scrolled, `scrollY`, `--action-room` and the place of every tile are the same in both states; there is no sideways scroll.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-04 A grid taller than the window
- Given: 188 links; and a low window (1280×300) where the rows are shifted by the row offset.
- When: the page is scrolled to its end.
- Then: every row of the grid is framed, the first and the last too; the last row can be scrolled out from under the panel.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-05 The switch
- When: the switch is pressed by the pointer, by Enter and by Space.
- Then: each time the lines go or come at once; edit mode, the scroll, the focus (for the keys) and the width of the panel stay; `aria-pressed` follows, the name stays `Grid lines`; no stored grid value changed, no live region got a text.
- And: a double click switches twice and does nothing else.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-06 The choice is remembered
- When: the lines are turned off; edit mode is left and started again; the page is loaded again and edit mode starts.
- Then: off each time. From the start of the page to 500 ms after edit mode began no frame has a line (each frame is checked). `quietTabGridLines` is `off`; after the switch is pressed again it is `on`.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-07 A second tab
- Given: two tabs in edit mode.
- When: the switch is pressed in one; again while the other has a dialog open; again while a tile is held in the other.
- Then: the lines and the switch of the other follow at once each time; its dialog, focus and drag go on.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-08 The choice cannot be kept
- Given: (a) `localStorage` refuses to write; (b) it throws at every use; (c) the value is `yes`, empty, or `OFF`.
- Then: (a) the switch works, also after edit mode is left and started again, there is no message and no error of the page; when the theme is then changed in another tab, the lines do not come back; a new tab has the last written value. (b) The page starts, the lines are on, the switch works as long as the page lives. (c) On.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-09 Dragging
- Given: the lines on; then off.
- When: a tile is dragged over a free place, over an occupied one, to the lower edge until the page scrolls by itself, and is dropped; once more, with Escape.
- Then: on: the lines stay, the highlight lies over them and its edges are half a gap from the lines around it, over every cell where the tile can be dropped; the cell under the pointer is the same as without the lines. Off: no line at any moment. After the end the page does not jump.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-10 A press on a line
- When: in edit mode a line is pressed, in an empty place and between two tiles; then, outside edit mode, the same places.
- Then: edit mode ends, as by a press on the empty grid; outside edit mode nothing happens. Right after a dialog is closed by a double click the second click does nothing.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-11 Undo stays
- Given: the strip `Grid tidied.` with `Undo`.
- When: the switch is pressed twice.
- Then: the strip is there, it ends when it would have ended without the presses, and `Undo` brings the old grid back.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-12 Narrow windows and large text
- Given: 320×600, 360×640 and 500×800; the text of the browser at 16 and 24 px.
- Then: the three buttons are whole, none is cut, there is no sideways scroll; the panel has as many lines as it needs (two at 320 px, three at 320 px with 24 px); the last tile and `Edit grid` can be scrolled out from under it.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-13 Keyboard and assistive technology
- When: Tab goes from the last tile through the panel and back; Escape is pressed on the switch.
- Then: the order is that of "Controls", the same both ways; the ring is whole; after Escape edit mode is over and the focus is on `Edit grid`. In the accessibility tree the group `Grid actions` has three buttons, the third is `Grid lines` with its state; the lines are not in the tree.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-14 Faint, everywhere
- Given: the conditions of "Contrast": both themes, three sizes of a cell, five places, three places of the scroll, an empty grid.
- Then: a line is 1.2:1 to 1.5:1 to the page beside it; the edge of every tile except `Edit grid` is at least 2.5 times as strong as the strongest line beside it.
- And: a chosen theme gives the same as the same theme of the system, and the lines follow a change of the theme.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-15 More contrast, forced colors, reduced motion
- Then: with `prefers-contrast: more` and with forced colors (light and dark) a line is 2:1 or more; the switch shows its state in both. With reduced motion the lines are the same, and the tiles have their dashed edges as today, which cover the lines beside them. Without it the tiles jiggle and no line moves.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-16 No grid, no lines
- Given: a grid that cannot be read; one of a newer version; the first-run wizard; a grid with only the system tiles.
- Then: in the first three there are no lines, no panel and no error of the page; in the last one there are lines in edit mode.
- And: after `Reset grid`, `Export grid` and `Import grid…` (both ways) the choice is what it was, and the grid file does not hold it.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-17 Dragging stays smooth
- Given: 2560×1440, 150 links.
- When: a tile is dragged by 90 steps, with the lines and without, four times each.
- Then: the medians of the time of tasks differ by at most 15%, and no element is added for the lines.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-18 The package and the pictures
- Then: the archive grew by at most 2 000 bytes and has as many files as `main`; of the pictures only `store/screenshots/3-edit-link.png` is in the diff, with the lines and the three buttons on it, and Kier has approved it `[Q-54]`.
- Verified by: `node scripts/build-zip.mjs`, `git diff --name-only`, Kier

### Affected earlier scenarios

Found by a run of 40 scenarios on the prototype (17 520 of 17 581 checks passed): every scenario that names the panel or its buttons, compares pixels in edit mode, drags, or uses `localStorage`. 33 stayed green. Seven have checks that no longer hold, all of them because of the third button, the new height of the panel at 320 px or the lines themselves:

| Scenario | Why | New expectation |
|---|---|---|
| `dg-104` g1, g17 | two buttons in the panel; Tab goes from the last of them to `Undo` | three buttons; `Grid lines` stands before `Undo` |
| `dg-104` g18, `dg-111` g19 | at 320×300 the panel has two lines, so `Tidy up` and `Size for all…` stand 48 px higher and the second click of a double click falls on another place of the dialog | another point of the same button is pressed, so that the second click falls on the button of the dialog as before; what must not happen stays the same |
| `dg-111` g1, g17, g18, g21, g22 | two buttons; at 320 px with a text of 24 px two lines, 288×100; Tab; the count of the elements with an edge | three buttons, 8 px apart; three lines, 288×148; `Grid lines` before `Undo`; one element more |
| `dg-112b` g6 | the order of the Tab stops in edit mode equals the build before | equal, except for `Grid lines` after `Size for all…` |
| `dg-55` g8 | at 320×600 the page can be scrolled by 36 px at rest | 84 px: the panel is one line, 48 px, higher |
| `dg-95` AS-BC-12 | the press "beside the panel" is 145 px left of the middle, and the panel now takes 190 px on each side | the press is 205 px left of the middle |
| `dg-98b` g22 | `prefers-contrast: more` changes exactly four custom properties | also the tokens of the lines |
| `dg-100` g7 | the page under the backdrop of `Change city`, opened from edit mode, equals an older build | the lines are hidden for this picture, as the panel is; `dg-118` checks them |

## Measured

On the prototype over `main` `038fcc9` (private notes, `prototype.patch`), Chromium of the E2E stand on a Mac:
- 96 windows, 16 widths from 320 to 2560 px and 6 heights from 120 to 1440 px: every line in the middle of its gap, the middle one within 0.5 px of the center of the window, no change of what can be scrolled;
- the panel with three buttons: 379×52 px from 412 px of width, 288×100 px at 320 px, 288×148 px at 320 px with a text of 24 px (`--action-room` 164 px);
- a drag of 90 steps at 2560×1440, scale 2, 150 links, four pairs: 259 to 280 ms of tasks with the lines, 256 to 288 ms without; a frame is 16.7 ms in the median and at the 95th percentile in both;
- the package: 302 100 bytes, 834 more than the 301 266 of `main`, no new file;
- the six pictures of the store and the README, taken by the stand from the prototype: `1`, `2` and `4` equal the ones in the repository byte for byte; the two of the README differ in about 190 pixels of 4 million, by at most 18 of 255, all of them inside one 28×24 px mark of a site, not in anything this run draws; `3-edit-link.png` changes.

Not checked: a real screen reader, Windows, a screen with a scale that is not a whole number.

## Review focus

- **Scenarios and states:** a choice that could not be written and then an event of the theme; two tabs; the drag at the lower edge with its scroll and its end; a resize during edit mode; a low window with the row offset.
- **Look and layout:** are the lines quiet next to a full grid, and still enough on a large empty screen; the lines beside the dashed edges with reduced motion; the panel at 320 px; does the switch read as a switch between two buttons that act at once.
- **Accessibility and texts:** is it clear without colour whether the lines are on; the name and the state; the Tab order.

## Accepted exceptions

1. The lines are far below 3:1, on purpose (K1). Nothing depends on them: the highlight of a drop shows where the tile goes, and whoever needs more has `prefers-contrast: more`.
2. At the edges of the window there is a strip without lines: below, less than one step and the padding; at the sides, less than two steps in all (C is always even) and the padding.
3. The last rows of lines lie under the panel when the page is not scrolled, as the tiles there do.
4. With reduced motion the dashed edge of a tile covers the lines around it; they are seen again where there is no tile.
5. On a screen with a scale that is not a whole number a line may be a little softer or stronger than its neighbour.
6. A held Enter switches the lines at the repeat of the keyboard. They are 1 px thin and under 1.5:1, far from a flash.
7. A device with the lines off says nothing to another device (R1).

## Non-goals

- Lines outside edit mode, while a size is chosen, or in a preview (idea 7).
- A choice of the colour, the strength or the kind of the lines.
- Lines through the tiles, numbers of rows and columns, guides that appear beside a dragged tile.
- The choice in the settings window or in the grid file; syncing it.
- Changing the rules of placement, of the drop area or of the row offset.
