# Grid lines: the cells are seen in edit mode

## Status

`implemented`

Run №83 (`grid-lines`), idea 13, part B. In edit mode a faint contour shows every cell that a tile can stand on, and a switch in the action panel turns the contours off. The place under a dragged tile gets a clearer look, and the two switches `On tile` of the link dialogs take the look of the new switch. Part A, the vertical center, is `docs/vertical-center.md` (run №66).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One new value of the page's own `localStorage`; no key that exists changes.

Its base is `main` `038fcc9`.

Amends:
- `docs/tidy-up.md` decision 1 and `docs/size-for-all.md` decision 1: the action panel holds a third control, the switch `Grid lines`. The non-goal "the visible lattice of the grid and its switch" of `docs/tidy-up.md`, and the same one of `docs/vertical-center.md`, are done here.
- `docs/visual-style-fill.md` decisions 5 and 12, `docs/visual-language-controls.md` decision 3 and `docs/tile-text-options.md` decision 4 with its Ruling 7: the mark of an `On tile` chip is an eye, open or crossed out, in a slot of 16 px, and not a check mark in one of 12 px.
- `docs/widget-drag-limits.md` decision 3 and AS-DL-07, `docs/design-system-followup.md` (the drag scenario, point d), `docs/architecture.md` (the grid): a taken place is told by stripes and a solid red edge over the tiles, and not by a dashed edge under them. Which place is taken does not change.
- `docs/app-theme.md`, `docs/privacy.md`, `store/privacy-disclosure.md`: the copy of the theme is no longer the only value in `localStorage`.
- `docs/design-system.md`: the new tokens, the third control of the panel, the mark and the slot of a chip, the two looks of the highlight. `docs/design-system-sample.html`, built by `scripts/build-sample-page.mjs`: the panel with the switch on and off, the chips with the eyes, a piece of the grid with its contours, a free place and a taken one.

Related: `docs/centered-grid.md`, `docs/drag-scroll-target.md`, `docs/tile-groups.md`, `docs/design-system.md`; code: `src/newtab.js`, `src/newtab.css`, `src/controls.css`, `src/surfaces.css`, `src/design-tokens.css`, `scripts/build-sample-page.mjs`.

Visual reference: private notes, `superpowers/mockups/2026-12-26-grid-lines/`, the sheets `v2-*.png`. Where a picture differs from this spec, the spec is right.

Nothing waits for Kier, neither before the code nor before the merge: the store picture is checked without him (K9, decision 8).

> **Amended by `docs/window-shell.md`** (run 85): decision 6 and AS-GRL-16: the name is `Import grid`, without the three dots.

## Problem

The tiles stand on a grid that nobody sees. While they stand side by side it is clear where they are. On a large screen, with small tiles placed in different parts of it, a person cannot tell whether two of them stand in one row or in one column without moving them.

## Kier's decisions

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-22 | "a barely visible, low-contrast, thin, maybe even dashed line that makes a lattice" (translated) | decision 1 |
| K2 | 2026-12-22 | The lines are seen the whole edit mode while they are on; turned off, they are not seen while a tile is dragged either. | decisions 2, 5 |
| K3 | 2026-12-22 | They are on by default. | decision 6 |
| K4 | 2026-12-22 | The switch lives in the action panel of edit mode, next to `Tidy up`. The choice is remembered. | decisions 4, 6 |
| K5 | 2026-12-26 | Q-52, on the four looks he was shown: "Variant D: a dashed contour of every cell. Finish it and play with the colours and the contrast, so that it does not look like the highlight of the place during a move, or rethink the highlight itself. The lines must not be very noticeable. So neither of the two axes stands out, as that becomes impossible." (translated) | decisions 1, 10 |
| K6 | 2026-12-26 | Q-53: "It must be the same button with two states, on and off, as in `On tile: Name, Link`. Only all of them have to be rethought: instead of the check mark I want an eye, and for the one that is off a crossed-out eye. We do so here, and change the icons in the settings window." (translated) The settings window is read as the link dialogs with the row `On tile`: the only place in the product with this button. | decisions 4, 11 |
| K7 | 2026-12-26 | Q-54: "A, I agree." The store picture `3-edit-link.png` is taken again in this run, and he approves the frame before the merge. (The approval is taken back by K9; the picture is still taken again.) | decision 8 |
| K8 | 2026-12-26 | "Yes, I approve", to the question whether the new look of the lines, of the highlight and of the buttons is approved as on the pictures, or with quieter red stripes on a taken place (translated). He had seen all the sheets `v2-*.png` and the two sentences of "Texts" and had no objection. | decisions 1, 4, 10, 11; "Texts" |
| K9 | 2026-12-26 | "Let us cancel my part here. I will not approve this. Just take it and check it yourself, without involving me." (translated) Said about the frame of the store picture of this run, before the merge. It changes K7: nobody waits for his approval of `3-edit-link.png`. | decision 8 |

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. The choice is kept on this computer, in `localStorage`, and is not synced. The lines are useful on a large monitor and may be too much on a laptop, so one value for all devices would be wrong for one of them. It is read at once, before edit mode can start, and it takes nothing of the quota of Chrome Sync. Cost: a person with two computers turns the lines off twice. Moving the value to Chrome Sync later is a small change.
- R2. A choice that could not be written says nothing: the lines do what was asked, only a new tab does not know it. Cost: the person presses the switch once more.
- R3. The lines appear and go at once, without a fade, as the panel does. Cost: one property.
- R4. The switch announces nothing of its own: a screen reader reads the new state of a toggle button by itself. Cost: one string.
- R5. The contour alone could not be made both quiet and unlike the highlight of a taken place, which was dashed too. So both are changed: the contour is smaller than a cell and faint, and no state of the highlight is dashed any more. Cost: one rule of the highlight.
- R6. The highlight of a taken place lies over the tiles. Under them, where it was, a tile that takes the whole place hides it completely, so nothing said that the drop would be refused. Cost: one line.

## Terms

- **The lines**: the contours of the cells, all together. In texts for people: `Grid lines`.
- **The highlight**: `.drop-highlight`, the place where the dragged tile would land; free or taken.
- **Step**: the cell plus the gap: 80, 72 or 62 px (`gridMetrics`).
- **C**, **R**: the current columns and the whole rows of the window (`windowRows`).
- **The panel**: `#grid-actions`, the action panel of edit mode.

## Decisions

1. **The look.** A dashed contour in every cell, 1 px thick, of 24 dashes, the gap being five thirds of the dash. So a dash with its gap is about 9.8, 8.5 and 6.8 px long for cells of 72, 64 and 56 px. It is drawn 3 px inside the edge of the cell, 4 px with a cell of 56, with a corner of 14 px, so it is smaller than a tile and does not show from under one. No line, row or column stands out (K5).
   - The colour is a new token `--grid-line`: the text colour of the theme at 16%. With `prefers-contrast: more` it is 40%. In forced colors it is `CanvasText` at 40%, also when more contrast is asked for at the same time.
   - The shape is one more token, `--grid-line-shape`: one small SVG inside the style sheet, one for the three sizes of a cell. No file, no request.
   - The numbers of "Contrast" are the measure of "not very noticeable": a dash is 1.3:1 to 1.7:1 to the page beside it, everywhere, and the whole drawing has at most half the ink of the variant D that Kier chose from.

2. **Where they are.** The lines fill the width of the C columns and the height of R rows or of the grid, whichever is more. So they cover the whole first screen when the grid is small, and the whole grid when it is taller than the window.
   - Every cell a tile can be dropped on in the window has its contour, at every width and height of the window, for all three sizes of a cell. The contours of one window are all alike; in all three sizes they have the same number of dashes.
   - The strip at the edges where no whole cell fits has no contour: it would promise a place that is not one.
   - While a tile is dragged the grid is as high as the rows where it can be dropped (`docs/drag-scroll-target.md`), so a row below the last one has its contours too, from the start of the drag to its end.
   - They scroll with the grid and follow a resize as the tiles do.
   - They change nothing in the layout: no scroll appears or grows, no tile moves, C, R, the row offset, `--action-room`, `--status-reserve` and `--drag-hold` are what they are without the lines.

3. **The layer.** The lines lie on the page, over its glow and grain, under everything else: the tiles, their shadows, the remove buttons, the highlight, the panel, the strip, the chip, menus and dialogs. Under an open dialog they are dimmed with the page.
   - They are only a picture. They are not in the accessibility tree and take no pointer events of their own: a press on a line is a press on the empty grid. In edit mode it ends edit mode, as today; outside edit mode it starts nothing.
   - They do not jiggle, and nothing about them moves with reduced motion or without it.
   - They are one static layer drawn once, not an element for each cell. Moving a dragged tile draws nothing of them again; only the start and the end of a drag change the height of the layer.

4. **The switch.** The third control of the panel, after `Tidy up` and `Size for all…`: a button as high as the other two, with an eye and the visible label `Grid lines`. It is the chip of the row `On tile` (decision 11), as a button.
   - **On**: the open eye (`eye`), the fill of an included chip (`--soft-fill-strong`, under the pointer `--chip-fill-included-hover`), the text in the text colour, bold. **Off**: the crossed-out eye (`eyeOff`), the fill of the other buttons, the text and the eye muted, the weight 400. Under the pointer and while it is pressed the one that is off has, as a chip has today, the fill `--soft-fill-strong` with the text and the eye in the full text colour; so the muted colour never stands on a stronger fill. The slot of the eye and the room for the bold text stay in both states, so the button and the panel keep their width.
   - The eye and the text of the switch stand at the start of the room for the bold text, not in its middle: in the middle they moved by 0.83 px at a press, over the 0.7 px of AS-GRL-05. Off, the space on the right is 16.67 px against 15 px on the left (a text of 16 px); beside the approved picture the difference is not seen. (Decision of the orchestrator, 2026-12-26, found while building.)
   - It is a toggle button: the name is `Grid lines` in both states, the state is `aria-pressed`. Enter and Space both switch it, as they press the two buttons beside it.
   - The focus ring is that of the two buttons beside it, in both states and in every mode. In forced colors it is seen in both states too: on the button that is on it is `CanvasText`.
   - With `prefers-contrast: more` the button that is on has the edge of a chosen chip. In forced colors it is `Highlight` with `HighlightText`, and the one that is off looks like the other buttons.
   - Where three do not fit in one line the panel wraps, to two or three lines, and the room below the grid follows its height (`docs/tidy-up.md` decision 3).

5. **Switching.** A press shows or hides the lines at once and keeps edit mode, the focus, the scroll and every tile. It writes nothing of the grid and asks for no lock, so it also works while a write is in flight and on a grid whose last write failed. The guard against a double click stays as it is: for 300 ms after a dialog closes or `Undo` is pressed, a pointer press anywhere is ignored, this switch included.
   - The strip with `Undo` stays, and its time goes on as it did. The chip stays too.
   - During a drag, and until its write has answered, the panel is not painted, so the choice cannot change by a pointer press; the lines stay as they are, on or off.

6. **The choice.** The key is `quietTabGridLines` in the `localStorage` of the page, the value `on` or `off`. No value, any other value, or a storage that cannot be read: on.
   - It is written at each press. It is read once at the start of the page, before edit mode can begin, so the lines never flash before they go.
   - **Another tab** of this browser takes a new choice at once through the `storage` event, also in edit mode, under a dialog and during a drag. Only an event of this key, or of the whole storage being cleared, is heard: the event of another key must not bring back a value that this tab could not write over.
   - **A failed write** changes nothing for the person here (R2): the choice lives as long as the page, also when edit mode is left and entered again. A new tab has the last written value.
   - `Reset grid`, a cleared grid, `Export grid` and `Import grid` do not touch it and do not carry it.

7. **Where there are no lines.** Outside edit mode. On the screens without a grid, where edit mode does not start: `Your grid couldn't be read.`, a grid of a newer version, a grid that could not be loaded, the first-run wizard. A grid with only the three system tiles has them.

8. **Pictures.** `store/screenshots/3-edit-link.png` shows the dialog `Edit link` over edit mode, so the lines, the third button and the two eyes of `On tile` are on it: it is taken again with the lines on. Kier does not approve it (K9). The one who builds the run compares it with the sheet `v2-store-3.png`, whose look he approved (K8), and with this spec; the independent verifier takes it again from the final head and confirms what AS-GRL-18 says. A difference is repaired in the run. The other store pictures, the two of the README and the promo tiles do not change.

9. **The package.** This run adds no file and at most 2 000 bytes to the archive. The limit stays 340 000.

10. **The place under a dragged tile.** Its cell, size, corner and timing stay; its two looks change, so that neither is like the contour of a cell and each is told without colour.
   - **Free**: a solid 2 px edge in the text colour, as today, and a plain fill, a little stronger than today: the text colour at 14% on the page colour (`--drop-fill`). The fill is opaque, so the contours of the cells do not show inside.
   - **Taken**: a solid 2 px edge in `--danger` and diagonal stripes of the same red, 3 px wide with gaps of 6 px, over a veil of the page colour at 70%. It lies over the tiles that take the place, under the dragged one and under the remove buttons. Today it is a dashed edge under those tiles, so a tile of the same size hides it.
   - The cue that is not a colour is the stripes: only a taken place has them. They hold 3:1 to what is under them on every fill of a tile in both themes, the edge does too.
   - In forced colors a free place has a solid edge in `Highlight`; a taken one has a solid edge and stripes in `CanvasText`.
   - With the lines off the highlight is the same. A refused drop is as today: the tile goes back, nothing is written and nothing is said.

11. **The chips `On tile`.** `Name` and `Link` in `Add link` and `Edit link` get the same eyes as the switch: open while the text is shown on the tile, crossed out while it is not. One function draws the mark of all three.
   - The slot is 16 px wide instead of 12, in both states. The size of a chip, of the row and of the dialog does not change at any width of the window and size of the text; a chip and its text do not move when it is pressed by more than they do today (0.7 px, by the bold face).
   - The checkboxes, their names (`Name on tile`, `Link on tile`), Space, the Tab order, the fills, the edges and forced colors stay. The eyes are pictures (`aria-hidden`).
   - `City label` in the weather dialog is a choice of one of two, not this button, and keeps its look. So do the check marks of `Save`, `Finish` and the starter links.

## Texts

| Where | Text | When |
|---|---|---|
| The panel, third control | `Grid lines` | edit mode, on and off |

A screen reader says the name, the kind and the state in its own words, for example "Grid lines, toggle button, pressed". There is no other new text: no tooltip, no announcement, no error.

Two documents of privacy change; Kier has seen both sentences (K8):

- `docs/privacy.md`, in place of the paragraph "It also keeps one value in the page's own `localStorage`…":

  > It also keeps two values in the page's own `localStorage`, in this browser profile only: a copy of the theme you chose in the settings (`quietTabTheme`, see below), so that a new tab is drawn in that theme from the start, and whether **Grid lines** is on in edit mode (`quietTabGridLines`, saved when you press it). The second one is not synced.

- `store/privacy-disclosure.md`, at `storage`, after "…so that a new tab is drawn in it from the start.":

  > Whether the user has the grid lines of edit mode on or off (`quietTabGridLines`) is kept there too, on this device only.

`store/listing.md`, the text of the store page, does not change: it does not name the tools of edit mode.

## Controls

| Control | Name and role | Size | Contrast and focus |
|---|---|---|---|
| Switch | `Grid lines`, toggle button, `aria-pressed` | 40 px high at the default font, grows with it | text and eye 4.5:1 or more in both states; the state is told by the eye, not by colour alone; the soft ring of the overlays |
| `On tile` chips | as today: checkboxes `Name on tile`, `Link on tile` | as today, 40 px | as today, with the eye in place of the check mark |

The Tab order in edit mode is the tiles, `Tidy up`, `Size for all…`, `Grid lines`, then `Undo` while the strip is shown. Escape on the switch ends edit mode and gives the focus to `Edit grid`, as from the other two (`docs/tidy-up.md` decision 12).

## Contrast

Measured on the prototype over `038fcc9`, Chromium of the E2E stand: the strongest pixel of the dashes of a cell to the same pixel without the lines, WCAG ratio; the smallest and the largest of the cells in five places of the window; the page with its glow and its grain, animation stopped. The tall grid fills three screens, at the top, in the middle and at the end of its scroll. The empty grid has the strong glow (`docs/visual-language-moments.md`). 684 cells in each theme. "Tiles": no free cell in this place.

| Theme, window, grid | Top left | Top right | Middle | Bottom left | Bottom right |
|---|---|---|---|---|---|
| light, 1280 (cell 72), tall, top | 1.39-1.41 | 1.41 | 1.41 | 1.41 | 1.40-1.41 |
| light, 1280 (cell 72), tall, middle | 1.40-1.41 | 1.41 | 1.41 | 1.41 | 1.40-1.41 |
| light, 1280 (cell 72), tall, end | 1.40-1.41 | 1.41 | 1.41 | 1.41 | 1.40-1.41 |
| light, 1280 (cell 72), empty | 1.37-1.39 | 1.40-1.41 | 1.40-1.41 | 1.40-1.41 | 1.40 |
| light, 560 (cell 64), tall, top | 1.41 | 1.41 | 1.41 | 1.41 | 1.41 |
| light, 560 (cell 64), tall, middle | 1.40-1.41 | 1.41 | 1.41-1.42 | 1.41 | 1.41 |
| light, 560 (cell 64), tall, end | 1.40-1.41 | 1.41 | 1.41-1.42 | 1.41-1.42 | 1.41 |
| light, 560 (cell 64), empty | 1.38-1.40 | 1.40-1.41 | 1.40-1.41 | 1.41 | 1.40 |
| light, 340 (cell 56), tall, top | tiles | tiles | 1.41 | tiles | 1.41 |
| light, 340 (cell 56), tall, middle | tiles | 1.41 | 1.41-1.42 | tiles | 1.41 |
| light, 340 (cell 56), tall, end | tiles | 1.41 | 1.41-1.42 | tiles | 1.41 |
| light, 340 (cell 56), empty | 1.38-1.39 | 1.39-1.40 | 1.40 | 1.40-1.41 | 1.40 |
| dark, 1280 (cell 72), tall, top | 1.60-1.63 | 1.56 | 1.56 | 1.56 | 1.58-1.63 |
| dark, 1280 (cell 72), tall, middle | 1.58-1.63 | 1.56 | 1.56 | 1.56 | 1.59-1.63 |
| dark, 1280 (cell 72), tall, end | 1.60-1.63 | 1.56 | 1.56 | 1.56 | 1.61-1.63 |
| dark, 1280 (cell 72), empty | 1.49-1.59 | 1.61-1.63 | 1.60-1.63 | 1.60-1.64 | 1.49-1.59 |
| dark, 560 (cell 64), tall, top | 1.56-1.58 | 1.56 | 1.56 | 1.56 | 1.59-1.61 |
| dark, 560 (cell 64), tall, middle | 1.56-1.63 | 1.56 | 1.56 | 1.56 | 1.56-1.63 |
| dark, 560 (cell 64), tall, end | 1.56-1.64 | 1.56 | 1.56 | 1.56 | 1.59-1.61 |
| dark, 560 (cell 64), empty | 1.51-1.63 | 1.60-1.63 | 1.63 | 1.60-1.63 | 1.53-1.61 |
| dark, 340 (cell 56), tall, top | tiles | tiles | 1.56 | tiles | 1.60 |
| dark, 340 (cell 56), tall, middle | tiles | 1.56-1.58 | 1.56 | tiles | 1.61 |
| dark, 340 (cell 56), tall, end | tiles | 1.56-1.58 | 1.56 | tiles | 1.60 |
| dark, 340 (cell 56), empty | 1.51-1.61 | 1.61-1.64 | 1.59-1.63 | 1.63 | 1.51-1.56 |

- **The weakest place** is 1.37:1 (light, the blue corner of the strong glow on an empty grid), **the strongest** 1.64:1 (dark).
- **Quieter than what Kier chose.** The variant D of the sheet `lines-spread`, measured the same way: 1.56 to 1.61:1 in the light theme and 1.69 to 1.93:1 in the dark one. The ink of a cell (the mean of ratio minus one over its step) is 46% of that variant in both themes: the dashes are weaker, shorter and on a smaller contour.
- **Tile edges.** In edit mode a tile has the edge `--tile-edge`: 3.85:1 or more in the light theme. In the dark theme it is 5.11:1 or more; the only smaller values, from 1.00, are of the yellow `Edit grid`, whose edge is dark by design and which is told from the page by its fill. A tile has a whole edge, a fill and a shadow, a cell only dashes, so the lines do not compete with it.
- With `prefers-contrast: more` a dash is 2.53:1 in the light theme and 3.55:1 in the dark one; in forced colors 2.85:1 on white and 3.66:1 on black.
- **The highlight**, over an empty place and over every fill a tile can have:

| | Light | Dark |
|---|---|---|
| Free: the edge to the page | 16.45 | 16.60 |
| Free: the fill to the page | 1.34 | 1.45 |
| Taken: the edge to what is inside it | 5.24-6.01 | 3.96-7.94 |
| Taken: the edge to the page | 5.79 | 8.41 |
| Taken: a stripe to what is between the stripes | 3.87-4.31 | 3.10-5.48 |

The smallest numbers of the dark theme are of a place taken by the yellow `Edit grid`.

## Acceptance scenarios

Common setup: the E2E harness, 1280×800 unless named, a fresh profile, weather fixtures. "Lines" are read by pixels at the places computed from the literals 72/8/16, 64/8/12, 56/6/8 (a contour is 3 px inside its cell, 4 px with a cell of 56 px), not by asking the page for its own numbers.

### AS-GRL-01 On by default
- Given: a grid with links in different parts of the window, no stored choice.
- When: edit mode starts, then ends.
- Then: before it there are no lines; in it there are, the switch is on (`aria-pressed="true"`, the open eye is seen); after it there are none. No tile moved. Nothing was written to `localStorage` or to Chrome's storage by this.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-02 The lines are the cells
- Given: windows 320, 341, 360, 361, 500, 600, 601, 768, 1280, 1920 and 2560 px wide, 600 and 800 px high, and 1280×300; a small grid.
- Then: C contours stand in a row and at least R in a column, each inside its cell on all four sides by 3 px (±0.5 px) with a cell of 72 or 64 px and by 4 px (±0.5 px) with a cell of 56 px (windows of 360 px and narrower); the gap between the two middle columns stands in the center of the window (±0.5 px); no contour shows outside a tile that stands still in its cell. Each contour has 24 dashes; the contours of one window are alike, none stands out.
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
- Then: every free cell of the grid has its contour, in the first row and in the last one too; the last row can be scrolled out from under the panel.
- And: while a tile is dragged to the row below the last one, the free cells of that row have contours too. The drag is cancelled with Escape and the page is scrolled back to where the drag began: the grid and what can be scrolled are as high as before the drag, and no contour is left below the grid. (Until it is scrolled back the page may stay higher, by the hold of `docs/drag-scroll-target.md`.)
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-05 The switch
- When: the switch is pressed by the pointer, by Enter and by Space.
- Then: each time the lines go or come at once, and the eye opens or is crossed out; edit mode, the scroll, the focus (for the keys), the width of the panel and the place of every eye and text (±0.7 px) stay; `aria-pressed` follows, the name stays `Grid lines`; no stored grid value changed, no live region got a text.
- And: the button is as high as the two beside it (40 px at the default font). In both states, at rest, under the pointer and pressed, in both themes, its text and its eye are 4.5:1 or more to its fill.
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
- And: a tab outside edit mode shows nothing when the switch is pressed in the other, and has the new choice when its edit mode starts. When the other tab clears the whole `localStorage`, the lines are on again.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-08 The choice cannot be kept
- Given: (a) `localStorage` refuses to write; (b) it throws at every use; (c) the value is `yes`, empty, or `OFF`.
- Then: (a) the switch works, also after edit mode is left and started again, there is no message and no error of the page; when the theme is then changed in another tab, the lines do not come back; a new tab has the last written value. (b) The page starts, the lines are on, the switch works as long as the page lives. (c) On.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-09 Dragging
- Given: the lines on; then off.
- When: a tile is dragged over a free place, over an occupied one, to the lower edge until the page scrolls by itself, and is dropped; once more, with Escape.
- Then: on: the lines stay, the highlight lies over them, on the edges of its cells, and no contour is seen inside a free one (inside a taken one the veil dims the contour of an empty cell); the cell under the pointer is the same as without the lines. Off: no line at any moment. After the end the page does not jump.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-10 A press on a line
- When: in edit mode a dash is pressed, and a gap between two contours; then, outside edit mode, the same places.
- Then: edit mode ends, as by a press on the empty grid; outside edit mode nothing happens. Right after a dialog is closed by a double click the second click does nothing.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-11 Undo stays
- Given: the strip `Grid tidied.` with `Undo`.
- When: the switch is pressed twice.
- Then: the strip is there, it ends when it would have ended without the presses, and `Undo` brings the old grid back.
- And: the switch works while a write of the grid has not answered yet: by Enter during the write of a drop (the panel is not painted then), and by the pointer during the write of `Undo`, once the 300 ms in which every pointer press after `Undo` is ignored are over. It works on a grid whose last write failed, and the chip with its message, or the strip `Couldn't undo…`, stays with its text. The switch writes nothing of the grid.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-12 Narrow windows and large text
- Given: 320×600, 360×640 and 500×800, and the low window 320×300; the text of the browser at 16 and 24 px.
- Then: the three buttons are whole, none is cut, there is no sideways scroll; the panel has as many lines as it needs (two at 320 px, three at 320 px with 24 px); the last tile and `Edit grid` can be scrolled out from under it, at 320×300 with a text of 16 px also while the strip with `Undo` stands above the panel.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-13 Keyboard and assistive technology
- When: Tab goes from the last tile through the panel and back; Escape is pressed on the switch.
- Then: the order is that of "Controls", the same both ways; the ring is whole; after Escape edit mode is over and the focus is on `Edit grid`. In the accessibility tree the group `Grid actions` has three buttons, the third is `Grid lines` with its state; the lines are not in the tree.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-14 Faint, everywhere
- Given: the conditions of "Contrast": both themes, three sizes of a cell, five places, three places of the scroll, an empty grid.
- Then: the strongest pixel of a contour is 1.3:1 to 1.7:1 to the page; the edge of every tile except `Edit grid` is at least twice as strong as the strongest contour of the window.
- And: a chosen theme gives the same as the same theme of the system, and the lines follow a change of the theme.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-15 More contrast, forced colors, reduced motion
- Then: with `prefers-contrast: more` and with forced colors (light and dark) a dash is 2:1 or more; the switch shows its state in both by its eye and by its fill or edge, and its focus ring is seen, read by pixels, both on and off, in both palettes of forced colors. With both requests at once the lines are those of forced colors. With reduced motion the lines are the same, and the tiles have their dashed edges as today: every tile but the pressed `Edit grid` has it 2 px thick, in the full colour of the text and outside the tile, where no contour is; `Edit grid` has its own, inside. Without it the tiles jiggle and no line moves.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-16 No grid, no lines
- Given: a grid that cannot be read; one of a newer version; one that could not be loaded; the first-run wizard; a grid with only the system tiles.
- Then: in the first four there are no lines, no panel and no error of the page; in the last one there are lines in edit mode.
- And: after `Reset grid`, `Export grid` and `Import grid` (both ways) the choice is what it was, and the grid file does not hold it.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-17 Dragging stays smooth
- Given: 2560×1440, 150 links.
- When: a tile is dragged by 90 steps with the lines and without, in six pairs one after the other, the order inside a pair changing each time.
- Then: the median of the six ratios of the time of tasks, with the lines to without, is at most 1.15 (less is fine), and no element is added for the lines.
- Verified by: E2E `dg-118-grid-lines.mjs`

### AS-GRL-18 The package and the pictures
- Then: the archive grew by at most 2 000 bytes and has as many files as `main`; of the pictures only `store/screenshots/3-edit-link.png` is in the diff, with the lines, the three buttons of the panel and the two eyes of `On tile` on it, nothing cut off, a PNG of 1280×800 as before.
- And: the same picture taken again from the final head shows the same; the other pictures taken again show what they show on `main`.
- Verified by: `node scripts/build-zip.mjs`, `git diff --name-only`, the capture of `3-edit-link.png` and of the other pictures by the independent verifier

### AS-GRL-19 The place under a dragged tile
- Given: links on every kind of fill (none, a grey, a light and a dark colour), the system tiles, both themes, forced colors; the lines on, then off.
- When: a 1×1 tile is held over a free cell, then over a cell that one tile takes completely; a 2×2 tile over a place that is taken in part.
- Then: a free place has a solid edge and a plain fill and no stripes. A taken one has a solid edge in the error colour and stripes, both seen where the other tile stands; the stripes are at least 3:1 to what is between them and the edge at least 3:1 to the page beside it and to what is between the stripes inside it, on every fill. The remove button and the dragged tile lie over it. Neither has a dashed edge.
- And: which places are free or taken, the drop and the return of the tile are as in `main`; after the end no highlight is left.
- Verified by: E2E `dg-118-grid-lines.mjs`, a unit test of the two rules

### AS-GRL-20 The eyes of `On tile`
- Given: `Add link` and `Edit link`; 1280, 451, 400 and 320 px wide; the text of the browser at 16 and 24 px; both themes, more contrast, forced colors.
- When: `Name` and `Link` are switched by the pointer and by Space.
- Then: an included chip has the open eye, an excluded one the crossed-out eye, each whole and in the colour of the text; never both, never none. The size of the chip, the row and the dialog is the same in all states and equal to that of `main`; the text moves by at most 0.7 px.
- And: the names, roles and states for assistive technology, the Tab order and what is saved are those of `main`. There is no check mark in a chip. `City label`, `Save` and `Finish` look as before.
- Verified by: E2E `dg-118-grid-lines.mjs`

### Affected earlier scenarios

Found by a run of 54 scenarios on the prototype of this look (18 642 of 18 769 checks passed): every scenario that names the panel or its buttons, reads a chip or the highlight, compares pixels in edit mode, drags, or uses `localStorage`. 42 stayed green. Twelve have checks that no longer hold, all of them because of the third button, the new height of the panel at 320 px, the lines, the eye or the new look of a taken place; no check showed a defect:

| Scenario | Why | New expectation |
|---|---|---|
| `dg-104` g1, g17 | two buttons in the panel; Tab goes from the last of them to `Undo` | three buttons; `Grid lines` stands before `Undo` |
| `dg-104` g18, `dg-111` g19 | at 320×300 the panel has two lines, so `Tidy up` and `Size for all…` stand 48 px higher and the second click of a double click falls on another place of the dialog | another point of the same button is pressed, so that the second click falls on the button of the dialog as before; what must not happen stays the same |
| `dg-111` g1, g17, g18, g21, g22 | two buttons; at 320 px with a text of 24 px two lines, 288×100; Tab; the count of the elements with an edge | three buttons, 8 px apart; three lines, 288×148; `Grid lines` before `Undo`; one element more |
| `dg-112b` g6 | the order of the Tab stops in edit mode equals the build before | equal, except for `Grid lines` after `Size for all…` |
| `dg-55` g8 | at 320×600 the page can be scrolled by 36 px at rest | 84 px: the panel is one line, 48 px, higher |
| `dg-55` g7, `dg-18` (two checks) | a taken place has a dashed outline | a solid edge in the error colour and stripes; the place and the refusal stay. Their checks of a free place by "the outline is not dashed" stay green for any place, so they read "no stripes" instead |
| `dg-95` AS-BC-12 | the press "beside the panel" is 145 px left of the middle, and the panel now takes 190 px on each side | the press is 205 px left of the middle |
| `dg-98b` g22 | `prefers-contrast: more` changes exactly four custom properties | also the tokens of the lines |
| `dg-100` g7 | the page under the backdrop of `Change city`, opened from edit mode, equals an older build | the lines are hidden for this picture, as the panel is; `dg-118` checks them |
| `dg-59` g12 | the markup of the grid equals an older build | equal, except for the attribute `data-grid-lines` on the root, which says that the lines are on. Found by the full run on the finished code, not by the run on the prototype |
| `dg-94` g5, g6; `dg-98` g7, g8; `dg-98b` g21; `dg-99` g7; `dg-103` g5, g14 | a chip has a check mark, drawn by CSS in a slot of 12 px, and an excluded one has an empty slot; the text of a chip is read from its first `span` | an open eye or a crossed-out one in a slot of 16 px, the reserve for the bold face 22 px instead of 18; the text is read from the element of the text; sizes, fills, texts, edges and focus stay |

The shared checks `controls.mjs`, `controlsPage.mjs` and `smallDefects.mjs` of the stand change with the last row.

## Measured

On the prototype over `main` `038fcc9` (private notes, `prototype.patch`), Chromium of the E2E stand on a Mac:
- 96 windows, 16 widths from 320 to 2560 px and 6 heights from 120 to 1440 px: the step of the drawing is the step of the grid, every tile stands on it exactly, the drawing is centered in the window within 0.5 px, no change of what can be scrolled;
- the panel with three buttons: 379×52 px from 412 px of width, 288×100 px at 320 px, 288×148 px at 320 px with a text of 24 px (`--action-room` 164 px);
- a drag of 90 steps at 2560×1440, scale 2, 150 links, four pairs: 251 to 310 ms of tasks with the lines, 282 to 338 ms without; a frame is 16.7 ms in the median and at the 95th percentile in both;
- the chips `On tile`: at 1280, 451, 400 and 320 px, with a text of 16 and 24 px, the row and the dialog have the size they have on `main`, in every state; the text moves by 0.3 to 0.7 px at a press, as on `main`; nothing is cut;
- the package: 302 674 bytes, 1 408 more than the 301 266 of `main`, no new file;
- the six pictures of the store and the README, taken by the stand from `main` and from the prototype one after the other: five are the same in every pixel (within 8 of 255), `3-edit-link.png` changes. The chips `On tile` are on no other picture; the promo tiles are built of the same grid.

Measured again on the finished code (E2E `dg-118`, `main` at `22f417e` merged in):
- the strongest pixel of a contour in 24 conditions (two themes, widths of 1280, 560 and 340 px, a tall grid at the top, in the middle and at the end, an empty grid): 1.37 to 1.42:1 in the light theme, 1.48 to 1.64:1 in the dark one; with more contrast 2.53 to 2.55 and 3.55; in forced colors 2.85 and 3.66;
- the panel: 379×52 px at 500 px of width, 328×100 px at 360 px, 288×100 px at 320 px, 288×148 px at 320 px with a text of 24 px;
- the drag of AS-GRL-17: the median of the six ratios is 1.01 to 1.03 in three runs; the only elements the page has more than `main` are those of the switch;
- the package: 309 717 bytes, 1 979 more than the 307 738 of `main`, no new file;
- the pictures: `3-edit-link.png` is the approved sheet byte for byte; the other five are the same in every pixel as the ones taken from `main` on the same day.

Not checked: a real screen reader, Windows, a screen with a scale that is not a whole number.

## Review focus

- **Scenarios and states:** a choice that could not be written and then an event of the theme; two tabs; the drag at the lower edge with its scroll and its end; a resize during edit mode; a low window with the row offset.
- **Look and layout:** are the contours quiet next to a full grid, and still enough on a large empty screen; is the highlight told from a contour at a glance, free and taken; the contours beside the dashed edges with reduced motion; the panel at 320 px; does the switch read as a switch between two buttons that act at once; the three eyes look the same.
- **Accessibility and texts:** is it clear without colour whether the lines are on, whether a text is shown on a tile, whether a place is free; the name and the state; the Tab order.

## Accepted exceptions

1. The lines are far below 3:1, on purpose (K1). Nothing depends on them: the highlight shows where the tile goes, and whoever needs more has `prefers-contrast: more`.
2. At the edges of the window there is a strip without contours: below, less than one step and the padding; at the sides, less than two steps in all (C is always even) and the padding.
3. The last rows of contours lie under the panel when the page is not scrolled, as the tiles there do.
4. Under a tile its contour is hidden, so in a full grid only the free cells show one. That is what they are for.
5. On a screen with a scale that is not a whole number a dash may be a little softer or stronger than its neighbour.
6. A held Enter switches the lines at the repeat of the keyboard. They are 1 px thin and under 1.7:1, far from a flash.
7. A device with the lines off says nothing to another device (R1).

## Non-goals

- Lines outside edit mode, in the picture of `Size for all…` or in a preview (idea 7). The page under that dialog keeps its lines, dimmed (decision 3).
- A choice of the colour, the strength or the kind of the lines.
- A drawing of the lines without contours, a line through the center, lines through the tiles, numbers of rows and columns, guides that appear beside a dragged tile.
- The choice in the settings window or in the grid file; syncing it.
- Changing the rules of placement, of the drop area or of the row offset; a text or an announcement about a taken place.
- Eyes in other controls: `City label`, the segmented groups, the starter links.
