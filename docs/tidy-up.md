# Tidy Up: gather the grid into one compact block

## Status

`implemented`

> **Amended by `docs/confirmations.md`** (run 89): decision 9: the window has one button and no `Cancel`, opens on the close button, shows the grid now and after, and says while it writes.

> **Amended by `docs/app-settings.md`** (run 70): every place that names the Settings tile as the way into and out of edit mode means `Edit grid`, and
> the three examples with the system tiles change; see its decision 6.
>
> **Amended by `docs/late-links.md`** (run 72), decision 10: links that Chrome Sync has not brought yet are kept by the tidy and by `Undo`; one that comes
> in between makes the grid a changed one. A late link shown away from its stored cell gets back the cell it was shown in.
>
> **Amended by `docs/size-for-all.md`** (run 76): the panel holds a second button, `Size for all…` (decision 1); the double-click guard covers its dialog
> too (decision 9); the strip has a second text, `Sizes changed.`, and `Size for all…` takes the focus after an action of that button (decision 10).
> One size for all tiles is no longer a non-goal.

Run №69 (`tidy-up`), idea 8. It also brings the home of actions over the whole grid: the action panel of edit mode.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No field, key or meta version changes; only the stored `grid` of the tiles is rewritten.

Amends: `docs/vertical-center.md` decision 4 (the row offset is computed again after a tidy and put back by Undo, decision 8 here), `docs/layers-low-window.md` decision 12 (the room at the bottom of the page has a second part, decision 3), `docs/visual-language-moments.md` decision 5 and Ruling 3 (`.action-strip` gets its first consumer) and its package limit, `docs/visual-language-font-glow.md` AS-VLG-01 (the package limit, decision 11).

Related: `docs/centered-grid.md`, `docs/drag-scroll-target.md`, `docs/widget-drag-limits.md`, `docs/tab-return-refresh.md`, `docs/unreadable-grid-reset.md`, `docs/design-system.md`; code: `src/desktopLayout.js`, `src/widgetsService.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/newtab.html`, `src/newtab.css`, `src/icons.js`.

Visual reference: no mockup. The look is made of components that exist: `.button`, `.desktop-dialog`, `.action-strip` (its sample in `docs/design-system-sample.html` already says "Grid tidied." and "Undo").

## Problem

After links are added, deleted, moved and resized the grid has gaps and stray tiles. A tile that no longer fits after a change of size goes to the first free place on the right or below; a dragged tile stays wherever it was dropped. The only way back to order is to move the tiles one by one.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | The button lives in a panel of actions over the whole grid, shown in edit mode. The panel is designed once, for the later actions too. | decisions 1, 2, 3 |
| K2 | 2026-12-06 | The order stays: rows from top to bottom, in a row from left to right, as the grid is shown now. | decision 4 |
| K3 | 2026-12-06 | Density: reading order, but a gap is taken by the nearest next tile that fits it. No inner gaps; a ragged edge of the last row is fine. | decision 5 |
| K4 | 2026-12-06, 2026-12-22 | A compact block in the center: not wider than 12 columns or the current columns, close to the proportion of the screen; vertically by the first-placement rule of `docs/vertical-center.md` decision 2, with no ceiling. | decisions 6, 7 |
| K5 | 2026-12-06 | A confirm dialog first; then the line "Grid tidied. Undo" for about 10 seconds. Undo brings the previous grid back from a snapshot in the memory of the page; if the grid has changed in another tab or on another device meanwhile, Undo says honestly that it cannot. | decisions 9, 10 |
| K6 | 2026-12-06 | The confirm names both facts: the grid changes on all devices, and, only with fewer than 12 columns, that the result will look different on a wide screen. | decision 9 |
| K7 | 2026-12-06 | The person is told beforehand about everything that will happen, limits included. | decision 9, Texts |
| K8 | 2026-12-23 | The limit of the extension package rises from 260 000 to 280 000 bytes. Tidy Up goes without the visible lattice. | decision 11, Non-goals |
| K9 | 2026-12-23 | The panel stands at the bottom of the window, in the middle ("Leave it at the bottom"). A grid taller than the window starts at the very top, so a panel at the top would always cover its first row, and no scroll could free it. | decision 3 |

**Ruling** (chosen by the author, not said by Kier; R1 became K9):
- R2. An already tidy grid gets a line that says so, not a confirm that promises a change.
- R3. The Undo line stays when edit mode is left, and its time stands still while the pointer or the focus is on it.
- R4. The confirm also says that the change can be undone.
- R5. The tiles do not fly to their new places; the grid is redrawn at once, as after every other change.
- R6. The width of the block is always an even number of columns.
- R7. The Undo line follows the grid's own data: a renamed or recoloured link does not block Undo and is not reverted by it.
- R8. "No inner gaps" (K3) cannot always be kept together with "the order stays" (K2) and unchanged sizes: when no narrow tile is left, a gap of one column stays (see Accepted exceptions). The order and the sizes win.
- R9. The panel is not the `.icon-bar` that was drawn ahead for it: that one holds icons with a pressed state, and an icon alone would not tell what this action does.
- R10. A second `Tidy up` on the tidy grid and a dialog closed without saving do not take Undo away: the strip stays. A try to change the tiles that failed, and any message in the chip, do end it (decision 10).

## Terms

- **C**, **R**: the current columns (`effectiveColumns`) and the rows of the first screen (`viewportRows`).
- **On the grid**: links, weather tiles that are not hidden, Settings, Add. Weather tiles that wait for a city are on the grid too: they have a cell although only the hint tile is drawn.
- **Row offset O**: displayed row = stored row + O (`docs/vertical-center.md` decision 3).
- **The strip**: the line with `Undo` at the bottom of the window. **The chip**: the page status line `#desktop-status`.

## Decisions

1. **The action panel.** One element after the grid in the document, shown only while edit mode is on. It is a `role="group"` with the name "Grid actions", on `--panel` with `--shadow-popover`, radius `--radius-modal` (as the strip), a 1 px transparent edge (forced colors draw it), 5 px padding, 8 px between buttons. It holds one button now (**amended by `docs/size-for-all.md`:** two, `Size for all…` after it), `Tidy up`: the ordinary `.button` with an icon and a visible label, never stretched by the narrow-window rule. It is not built from `.icon-bar` (R9). **Amended by `docs/grid-lines.md`** (run 83): the panel holds a third control, the switch `Grid lines`, after the two buttons (its decision 4).

   The panel is a wrapping row, not wider than `min(560px, window width - 32px)`, so that a switch and a second action can be added later without a new design. Nothing is reserved or drawn for them now.

2. **What the panel does and does not touch.**
   - A press on the panel never leaves edit mode and never starts a drag.
   - It is not painted and takes no pointer events while a tile is being dragged, so the place under it can be seen and used. It comes back when the drag ends, however it ends.
   - Under a dialog, the city window or the Add menu it lies lower than they do, and so does the strip; while a dialog or the city window is open it is `inert`.
   - Its appearing and going never change C, R, the cell size, O or a stored value.
   - While a write is in flight a press on `Tidy up` does nothing, as a press on a tile does.

3. **Room for the panel.** The panel is fixed 16 px above the bottom edge of the window. While it is shown the page has room for it below the grid: its height plus 16 px, measured, so it follows the browser font and a wrapped panel. The chip and the strip stand above the panel in edit mode and at the place of the chip, 16 px from the bottom, outside it. While the strip is shown it has room below the grid exactly as the chip has today, in and outside edit mode. Everything that counts the room of the chip now counts the panel and whichever of the two is shown: the bottom padding of the page, `scroll-padding-bottom` and the check that a tile is safely inside the window.
   - A tile under the panel or the strip can always be scrolled out from under it.
   - When edit mode starts and the panel, or the strip above it, would cover a part of the Settings tile, the page scrolls by the least amount that frees it, at once. In every other case entering edit mode moves nothing.
   - A drag does not use this room: it neither lets a grid that fits the window scroll, nor moves the page when the drag starts or ends. If the page is already scrolled into the room when a drag starts, exactly that much is held until the end of the drag (the hold of `docs/drag-scroll-target.md`).
   - Leaving edit mode, or the end of the strip, takes its room away; a page scrolled to its very end moves by at most that room. If the strip ends while a tile is dragged, its room is kept until the drag ends, so the page does not move under the tile.

4. **Order.** The tiles are taken as the grid shows them at the current columns: by displayed row, then by displayed column. Tiles that a narrow window has wrapped are taken where they are seen. Hidden weather tiles do not take part and keep their stored placeholder.

5. **Packing.** The block is W columns wide (decision 6). Its cells are looked through row by row, from left to right. The first free cell takes the first tile of the order that fits there; that tile leaves the order; the search goes on from the next free cell. Sizes never change.

   Because the rows are filled from the top, only the width decides whether a tile fits: a gap is always one column wide, and it takes the next tile that is one column wide (1×1 or 1×2). If no such tile is left, the gap stays empty (see Accepted exceptions).

   Example, C = 14, R = 9, the order A 2×1, B 2×2, C 1×1, D 2×1, E 2×1, F 1×2, Settings, Add gives W = 6 (F moved up to fill the gap after C):

   ```
   A A B B C F
   D D B B S F
   E E +
   ```

6. **Width.** N is the number of cells of all tiles on the grid. W is an even number from 2 to `min(12, C)`, and not above N rounded up to even (two tiles in a very low window would otherwise stand off the center). For each W take `H = ceil(N / W)`; the W is chosen whose proportion W : H is nearest to C : R, measured as `max(W·R, H·C) / min(W·R, H·C)`, the smallest wins, a tie goes to the wider. W depends only on the sizes of the tiles and on the window, never on their order; so tidying twice in the same window changes nothing the second time. An even W stands exactly on the center line.

   | Window | C | R | N = 2 | 8 | 12 | 20 | 30 | 60 | 100 | 408 |
   |---|---|---|---|---|---|---|---|---|---|---|
   | 1280×800 | 14 | 9 | 2 | 4 | 4 | 6 | 8 | 10 | 12 | 12 |
   | 1920×1080 | 22 | 13 | 2 | 4 | 4 | 6 | 8 | 10 | 12 | 12 |
   | 2560×1440 | 30 | 17 | 2 | 4 | 4 | 6 | 8 | 10 | 12 | 12 |
   | 1024×600 | 12 | 7 | 2 | 4 | 4 | 6 | 8 | 10 | 12 | 12 |
   | 768×1024 | 8 | 12 | 2 | 2 | 4 | 4 | 4 | 6 | 8 | 8 |
   | 500×800 | 6 | 10 | 2 | 2 | 2 | 4 | 4 | 6 | 6 | 6 |
   | 320×568 | 4 | 9 | 2 | 2 | 2 | 4 | 4 | 4 | 4 | 4 |

7. **Place.** The left column of the block is stored column `-W / 2`. Its top row is the first-placement rule for the real height of the packed block: stored row `floor((R - h) / 2) - floor(R / 2)`. The six default tiles (N = 8) give, in 1280×800, stored cells: Temperature (-2, -1), Precipitation (-1, -1), UV (1, -1), Air quality (-2, 0), Settings (0, 0), Add (1, 0); in 320×568: Temperature (-1, -2), UV (0, -2), Precipitation (-1, -1), Air quality (-1, 0), Settings (-1, 1), Add (0, 1).

   A block taller than the first screen starts at the top and scrolls down. After a tidy that wrote, the page is scrolled to its top, at once, so that the block is seen from its first row. After Undo, and when nothing was written, the page is not scrolled by the code; a page that became shorter ends where the browser puts it.

8. **The write.** Tidy up is one mutation under the mutation lock, like every other: it checks that the grid may be written, reads the stored state, packs that state (not the one the tab shows) for the C and R of the window and writes only the `grid` of the tiles. **Tidy** means one thing everywhere in this document: the stored `grid` of every tile on the grid equals the result of the packing, cell for cell. Then nothing is written.
   - The row offset O is computed again after every confirmed tidy, also when nothing had to be written, and after `The grid is already tidy.` on the button. The tidy joins the list of `docs/vertical-center.md` decision 4.
   - Undo does not compute O: it puts back the O that was held before the tidy, because O may have been held at a value the rule would not give (after a drop, for example). If the window has other C, R or cell size than at the tidy, O is computed again.
   - A newer version, an unreadable grid and a failed write behave as for every other mutation, with the messages that exist.
   - A cleared storage (a state without the Settings tile) is never packed and never compared, by the tidy or by Undo: nothing is written by either, the default grid comes back by the healing that exists, with its notice, and there is no strip.

9. **Confirm.** A press on `Tidy up` looks whether the grid is tidy (decision 8), by the state this tab holds. What a narrow window shows wrapped is not what is stored, so there the dialog may open although the grid looks compact.
   - **Already tidy:** no dialog. The chip says, in its neutral look, `The grid is already tidy.` for its usual 8 seconds. The focus stays on the button. If the strip is shown at that moment, the chip stays away: the strip stays and its 10 full seconds start again, the snapshot stays, and the same words are only announced.
   - **Otherwise** the dialog `Tidy up the grid?` opens: a title in one tone, the text (see Texts), `Cancel` and the primary `Tidy up`. The focus is on `Cancel`. The line about a narrow window is there only while C is less than 12, and follows a resize while the dialog is open.
   - **Amended by `docs/size-for-all.md`:** the two guards below hold for the dialog of `Size for all…` too, where the second click chooses no size either.
   - The second click of a double click on the panel's button neither confirms nor closes the dialog: the guard of Reset grid (300 ms, and any click that is not the first of a series). After the dialog closes, the second click on its button does nothing to what lies under it (the post-close guard).
   - While the write is in flight the dialog stays open and is `aria-busy`; its buttons, Escape and the backdrop do nothing.
   - A failed write closes the dialog; the chip shows the message of the failure; the grid stays as it was; `Tidy up` can be pressed again.
   - If the stored grid turned out to be tidy by the time of the write (another tab did it), the dialog closes, the tab shows that grid and the chip says `The grid is already tidy.` There is no strip, and an earlier one is over.
   - However the dialog closes, the focus goes to `Tidy up` in the panel.
   - In a window too low for the dialog it opens at its title, not scrolled to `Cancel` (the footer with the buttons is always in view). The same for the other confirms.

10. **The strip and Undo.** (**Amended by `docs/size-for-all.md`** decision 7: the strip also serves `Size for all…`, with `Sizes changed.`, its own refusal text and the focus on that button.) After a successful tidy the strip `Grid tidied.` with the button `Undo` appears where the chip stands. It is `.action-strip` in a container with `role="status"` that is always in the document, so it is announced politely; it does not take the focus. In edit mode it follows the panel in the Tab order: Tab from `Tidy up` leads to `Undo`.
    - **How long.** 10 seconds from the moment it appears, however long the write took. While the pointer is over the strip, the focus is inside it, or the strip is not painted (below), the time stands still; 10 full seconds start again when that is over. Nothing else stops it: it runs on under the Add menu, outside edit mode and while the tab is hidden.
    - **What ends it earlier:** the start of any other change of the tiles (a drop on another cell, an add, a save in a dialog, a delete, a hide or a restore, a reset), or a message in the chip. A dialog that is closed without a change does not end it: the strip is back when the dialog is gone. The strip and the chip are never shown together. It is **not** ended by leaving or entering edit mode, a render, a resize, a scroll, weather data, a return to the tab, or a late automatic colour of a link. It is not painted while a tile is dragged or a dialog or the city window is open. A reload ends it: the snapshot lives in the page. If the strip ends while the focus is on `Undo` and the person did not press it, the focus goes where it goes after a press: to `Tidy up` in edit mode, to Settings outside it, never to the body.
    - **What Undo does.** Under the mutation lock it reads the stored state and compares it with the one the tidy wrote: the same set of tiles, each with the same cell, size and shown or hidden state. If they are equal, it writes back the `grid` every tile had in the storage before the tidy and nothing else: names, addresses, colours and icons stay as they are now. The columns are not converted, so an arrangement made in a wide window and tidied in a narrow one comes back whole. The row offset O comes back too (decision 8). A tile that had no valid stored cell gets the cell it was shown in.
    - **Cannot be undone.** If they are not equal, nothing is written, the tab shows the stored grid and the chip says, in its neutral look, `The grid has changed since it was tidied, maybe in another tab or on another device, so this can't be undone.`
    - **A failed write.** Nothing changes; the strip comes back for 10 seconds with `Couldn't undo — Chrome Sync may be full, offline or unavailable.` and `Undo`.
    - **After a press** the time stops, the strip goes at once and the snapshot lives until the answer, however late. The second click of a double click on `Undo` does nothing to what lies under it: neither a link, nor a tile, nor the background (the post-close guard). The focus goes to `Tidy up` in edit mode and to Settings outside it. After a success a screen reader is told `Previous grid restored.` There is no redo.
    - The same snapshot, comparison and strip will serve a later action that changes sizes as well: the snapshot holds the whole `grid` of each tile, size included. Only the text of the strip differs.

11. **Package limit.** The limit of the extension package rises from 260 000 to 280 000 bytes (Kier, 2026-12-23). It replaces the number in `docs/visual-language-font-glow.md` (AS-VLG-01, AS-VLG-23 and the accepted exception) and in `docs/visual-language-moments.md`. This run adds at most 6000 bytes and no file.

12. **Leaving edit mode from the panel.** Escape on `Tidy up` leaves edit mode, as everywhere in edit mode; the panel goes, and the focus goes to Settings, never to the body. On `Undo` Escape does the same with edit mode and leaves the strip and the focus where they are; outside edit mode it does nothing.

## Texts

| Where | Text | When |
|---|---|---|
| Panel, name of the group | `Grid actions` | edit mode, not visible |
| Panel, button | `Tidy up` | edit mode |
| Dialog, title | `Tidy up the grid?` | the grid would change |
| Dialog, first paragraph | `All tiles move into one compact, centered block. They keep their order; a small tile may move up to fill a gap.` | always |
| Dialog, second paragraph | `The grid changes on all your devices. You will have about 10 seconds to undo it.` | always |
| Dialog, third paragraph | `This window is narrow, so the block will be narrow on a wide screen too.` | fewer than 12 columns |
| Dialog, buttons | `Cancel`, `Tidy up` | always |
| Strip | `Grid tidied.` and `Undo` | after a tidy |
| Strip | `Couldn't undo — Chrome Sync may be full, offline or unavailable.` and `Undo` | Undo could not be written |
| Chip, neutral | `The grid is already tidy.` | nothing to change: at a press while no strip is shown, or found at the write (an earlier strip is over) |
| Chip, neutral | `The grid has changed since it was tidied, maybe in another tab or on another device, so this can't be undone.` | Undo refused |
| Announced only | `Previous grid restored.` | after Undo |
| Announced only | `The grid is already tidy.` | nothing to change, while the strip is shown |

All paragraphs of the dialog are its description (`aria-describedby`). They are `.desktop-dialog__body`, as in the other dialogs; the line height of that class belongs to run №68 and is not set here. A failed tidy uses the existing message of a failed write.

## Controls

| Control | Name | Size | Contrast and focus |
|---|---|---|---|
| Panel button | `Tidy up` | 40 px high at the default font, grows with it | text 4.5:1 or more; the soft ring of the overlays, 3:1 or more on `--panel` |
| Confirm | `Cancel`, `Tidy up` | as in every dialog | as in every dialog |
| Strip button | `Undo` | 36 px high (`.action-strip`) | the contract of `.action-strip`; the soft ring |

The looks come from the shared components and tokens. If those change (run №68 replaces the line of a secondary button by a fill), the panel and the dialog change with them; this feature's own rules set only the surface of the panel (tokens of the popover), the soft ring of the overlays on its button and on `Undo`, and the 8 px between the paragraphs of this dialog, never the look of a button. The new icon is `layout-dashboard` of the vendored Lucide set.

## Acceptance scenarios

Unless said otherwise: 1280×800 (C = 14, R = 9), default browser font, a city is stored, reduced motion on.

### AS-TDY-01 The panel is there in edit mode only
- Given: a grid of the six default tiles and three links.
- When: edit mode is entered with Settings, then left with Settings, Escape, or a press on the background; before that the panel is pressed on its padding, and with a hidden weather tile the Add menu is opened over it in 320×300.
- Then: in edit mode the panel with one button `Tidy up` stands in the middle of the window, 16 px above its bottom edge; no tile moves when it appears or goes; the press on its padding neither leaves edit mode nor starts a drag; the menu lies above the panel; outside edit mode it is not in the Tab order or the accessibility tree. It is not there on the unreadable screen, under the newer-version message, or before the grid is drawn.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-02 Tidy a messy grid
- Given: links and weather tiles of all four sizes scattered with gaps, in the order of the example of decision 5.
- When: `Tidy up`, then `Tidy up` in the dialog.
- Then: the tiles stand exactly as in the example, the block centered (stored columns -3 to 2, top stored row -1); sizes, names and colours are as before; one write was made; the strip `Grid tidied.` with `Undo` is shown; edit mode is still on.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-03 The default tiles
- Given: only the six default tiles, in one row.
- When: the grid is tidied in 1280×800, and in another profile in 320×568.
- Then: the cells are those of decision 7.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-04 The width by the window
- Given: grids of N = 2, 8, 12, 20, 30, 60, 100, 408 cells.
- When: they are packed for each window of decision 6.
- Then: W is that of the table; the block is never wider than 12 columns or C.
- Verified by: unit tests of the packer; E2E `dg-104-tidy-up.mjs` for 1920×1080, 768×1024 and 500×800 with one grid each

### AS-TDY-05 Already tidy
- Given: a grid that has just been tidied.
- When: `Tidy up` is pressed again in the same window, first while the strip is shown, then after it has gone.
- Then: no dialog and no write. While the strip is shown it stays for 10 full seconds more, there is no chip, the words are announced and `Undo` still brings the old grid back. After that the chip says `The grid is already tidy.` in the neutral look; the focus stays on the button. Second case: a grid with one tile stored below the first screen is loaded (O is computed for it), and the tile is dragged to its cell of the packing. `Tidy up`: no dialog and no write, the block goes to the place of decision 7 and the page is not scrolled.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-06 The confirm
- Given: a grid that is not tidy, windows 1280×800 and 768×1024.
- When: the dialog opens.
- Then: title, paragraphs and buttons are those of Texts, the third paragraph only at 768×1024 (C = 8); the title is one text in one tone; the paragraphs stand 8 px apart; the focus is on `Cancel`; the description has every shown paragraph. A resize from 1280 to 768 px and back shows and hides the third paragraph. Cancel, Escape and the backdrop close it, write nothing and return the focus to `Tidy up`.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-07 Undo
- Given: a messy grid after a drop that left O held at a value other than the computed one; it was tidied.
- When: `Undo` is pressed; in another profile the window is made 600 px high first.
- Then: every stored `grid` is the one from before the tidy; in the first case O has the held value and every tile stands on the same pixel as before it; the strip is gone; the focus is on `Tidy up`; `Previous grid restored.` is announced once.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-08 Undo keeps what is not the grid
- Given: a tidied grid; before Undo a link is renamed in a second tab and no tile is moved there.
- When: `Undo` in the first tab.
- Then: the cells are back and the new name is kept.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-09 Undo that is no longer possible
- Given: a tidied grid; in a second tab a tile is moved, or a link is added or deleted, or a weather tile is hidden.
- When: `Undo` in the first tab.
- Then: nothing is written; the first tab shows the grid of the second; the chip has the text of decision 10.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-10 The life of the strip
- Given: the strip is shown.
- When: (a) nothing happens; (b) the pointer rests on it, or the focus is on `Undo`, for more than 10 seconds and then leaves; (c) edit mode is left and entered; (d) a tile is dropped on another cell; (e) a dialog of a tile is opened and closed with Cancel, then opened and saved; (f) a tile is held in a drag for more than 10 seconds and let go with Escape; (g) the Add menu is opened; (h) outside edit mode, with the focus on `Undo`, a return to the tab finds a cleared storage and the notice of the reset comes. The time is driven by the page's clock.
- Then: (a) it goes after 10 seconds; (b) it stays, and goes 10 seconds after both have left; (c) it stays and `Undo` works outside edit mode, the focus then goes to Settings; (d) it goes at once; (e) after Cancel it is back for 10 seconds, after the save, also a failed one, it is gone; (f) it is back after the drag for 10 seconds; (g) it stays under the menu and its time runs on; (h) the chip replaces it and the focus is on Settings.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-11 A slow write
- Given: a storage that answers a write after 12 seconds, longer than the time of the strip (10) and of the chip (8).
- When: the tidy is confirmed, and during the wait `Tidy up`, `Cancel`, Escape and the backdrop are pressed; later `Undo` is pressed and during the wait a tile and `Tidy up` are pressed.
- Then: during the first wait the dialog stays, is `aria-busy` and nothing else is sent; then the strip appears. During the second wait the strip is gone, the tidied grid stays, no dialog opens; then the previous grid is back. Each action wrote once. The strip of the tidy has its full 10 seconds after the answer. When the write of `Undo` fails after the same wait, the strip comes back with `Couldn't undo — Chrome Sync may be full, offline or unavailable.` and a second `Undo` works; when the write of the tidy fails after it, the end is that of AS-TDY-12 (a). The time is driven by the page's clock.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-12 A failed write
- Given: a storage that rejects a write once.
- When: (a) a tidy is confirmed; (b) `Undo` is pressed after a good tidy.
- Then: (a) the dialog closes, the grid is as before, the chip shows the existing message, there is no strip, the focus is on `Tidy up`, a second try works; (b) the tidied grid stays, the strip is back with `Couldn't undo — Chrome Sync may be full, offline or unavailable.` and a second `Undo` works.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-13 Another tab changed or cleared the grid
- Given: a tab in edit mode; in a second tab (a) a link was added, (b) the grid was tidied, (c) the storage was cleared.
- When: the first tab confirms a tidy.
- Then: (a) the new link is in the block; (b) nothing is written, the chip says `The grid is already tidy.`, an earlier strip is over; (c) the default grid is restored with the existing notice, no strip. The same as (c) when the storage is cleared between the tidy and `Undo`.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-14 Narrow and low windows
- Given: 500×800, 320×568 and 1280×600, browser font 16 and 24 px, a grid taller than the window.
- When: edit mode is on, the dialog is open, the strip is shown.
- Then: the panel, the strip and the dialog are whole inside the window, no text is cut and the page does not scroll sideways; the strip stands above the panel and they do not overlap; the last row of tiles can be scrolled clear of both, and outside edit mode clear of the strip.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-15 Settings is never hidden by the panel
- Given: 1280×600 (R = 7: the last row ends at 568 px, the panel starts at 532). A grid of 8 rows or more whose Settings tile stands in displayed row 6, in the middle, where the panel comes; and one whose Settings tile stands elsewhere.
- When: edit mode is entered.
- Then: in the first the page scrolls by the least amount and Settings is whole above the panel; in the second the scroll position does not change. When the strip is shown at that moment, Settings is whole above the strip.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-16 Dragging where the panel stands
- Given: 1280×600, edit mode, a grid that fills the first screen, the page at the top; and the same page scrolled to its end.
- When: a tile is dragged over the place of the panel, held near the bottom edge of the window, dropped there or let go with Escape.
- Then: the panel is not painted during the drag; the outline is seen and the drop lands there; the page does not move when the drag starts or ends; the room of the panel adds no scroll (during the drag the page is as high as it would be without the panel; the extra row of the drop area is as today); the panel is back after the drag.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-17 Keyboard only
- Given: edit mode entered with Enter on Settings.
- When: Tab goes past the last tile; `Tidy up` is pressed with Enter, Tab and Enter confirm; Tab, Enter on `Undo`; then Escape on `Tidy up`. After another tidy: Escape on `Undo`, twice.
- Then: the Tab order is the tiles, `Tidy up`, `Undo` while it is shown; the ring is seen on each; every step works; Escape on `Tidy up` leaves edit mode and the focus is on Settings. The first Escape on `Undo` leaves edit mode, the strip and the focus stay; the second changes nothing.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-18 Quick and repeated presses
- Given: a messy grid in 1280×800 and in 320×300, where the dialog lies over the panel.
- When: a double click on `Tidy up` in the panel; a double click on `Tidy up` in the dialog; a double click on `Undo` that stands over a link, outside edit mode, and over the background, in edit mode.
- Then: the first only opens the dialog; the second tidies once and opens nothing; the third undoes once, opens no link and does not leave edit mode.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-19 Without a city, and a hidden weather tile
- Given: (a) no city: the hint tile and the reserved cells of the other weather tiles; (b) two weather tiles hidden.
- When: the grid is tidied, then in (a) a city is chosen, in (b) a hidden tile is restored.
- Then: (a) the reserved cells are part of the block and the weather tiles appear in it with no tile moving; (b) the hidden tiles left no gap, and the restored one takes a place by the usual rule of a new tile.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-20 Many links
- Given: 200 links at 2×1 and the six default tiles; the page is scrolled to its end.
- When: the grid is tidied, then Undo.
- Then: a block of 12 columns that starts at the top of the page, which is scrolled to its top; the storage holds all 206 tiles; Undo brings every cell back and does not scroll the page.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-21 An almost empty grid
- Given: only Settings and Add, apart from each other.
- When: the grid is tidied.
- Then: they stand side by side on the center line, in the middle of the window.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-22 A narrow window undone in a wide one
- Given: an arrangement 14 columns wide, shown and tidied at 500 px.
- When: the window is widened to 1280 px within the time of the strip and `Undo` is pressed.
- Then: the original stored cells are back, not the ones wrapped for 500 px.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-23 Both themes, more contrast, forced colors
- Given: light and dark theme; `prefers-contrast: more`; forced colors.
- When: the panel, the dialog and the strip are shown, the buttons hovered and focused.
- Then: text holds 4.5:1 and the ring 3:1; with more contrast the strip is plain; in forced colors the panel, the strip and every button have a visible edge.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-24 The first run
- Given: a new profile.
- When: the first-run wizard is shown, then finished.
- Then: neither the panel nor the strip is there; after Finish the first entry into edit mode shows the panel.
- Verified by: E2E `dg-104-tidy-up.mjs`

### AS-TDY-25 The package
- Given: the built package.
- When: its size is measured.
- Then: 44 files, at most 280 000 bytes, and at most 6000 bytes more than the package of the `main` the branch started from.
- Verified by: unit test `test/buildZip.test.js`; the 6000 bytes are measured once, on the final head, and written into the pull request

### Covered by unit tests only
For random sets of tiles and windows: every tile is placed once, none overlap, none stands outside the W columns; packing the result again gives the same result; a cell stays empty above a tile only if no tile one column wide was left for it. Undo compares cells, sizes, the set of tiles and hidden state, and nothing else.

## Affected earlier scenarios

- The chip stands higher in edit mode, and the page is longer there: scenarios that measure the chip, the bottom room, the scroll height or a drag near the bottom edge (`dg-05`, `19`, `37`, `43`, `44`, `55`, `66`, `67`, `70`, `71`, `86`, `87`, `92`, `95`, `96`, `101`).
- The Tab order of edit mode has one more stop at the end: `dg-03`, `23`, `32`.
- The tests and the sample page that say `.action-strip` has no consumer: `test/newtabSource.test.js`, `test/designSystem.test.js`, `test/designSampleSource.test.js`, `docs/design-system.md`, `scripts/build-sample-page.mjs`.
- The package limit: `test/buildZip.test.js` and the E2E stand's own constant.
- `docs/design-system.md` and the sample page get the panel. The store picture of Edit link is taken in edit mode, where the panel now stands, so it is taken again.

The full list is taken by a search on the head of the branch. No expectation is weakened: a changed one is replaced by the number of this spec.

## Review focus

- **Scenarios and states:** Undo against fresh data (what blocks it, what it must not revert); what ends the strip and what does not; the offset O after a tidy and after Undo; slow and failed writes; the focus after every way out.
- **Visual and layout:** the panel over a full screen of tiles, over Settings, in low and narrow windows and with a 24 px font; the panel, the strip and the chip above one another; a drag over the place of the panel.
- **Accessibility and texts:** the strip is announced and can be reached in time; the dialog says everything that will happen and nothing that will not.

## Accepted exceptions

- **A gap that nothing can fill (R8).** When only tiles two columns wide are left, a gap of one column stays empty inside the block. Example, W = 2: five tiles of 1×1 and then one of 2×1; the cell beside the fifth stays empty. Such a gap is rare when most links are 1×1 and more frequent among 2×2 links. Filling it would mean breaking the order (K2) or changing a size.
- **Undo can be refused after a change that moved nothing by hand.** Every write stores the grid as the writing window shows it. If another tab in a narrower window, or this one after it was narrowed, saves a link or its automatic colour, the block is wrapped in the storage, and Undo sees another grid. The message says "has changed since it was tidied", which is true.
- **"Already tidy" is said about the grid this tab shows.** In edit mode a tab does not re-read the storage, so another tab may have moved a tile meanwhile. Nothing is written then; the next re-read shows the other grid.
- **The last row is ragged,** so a block may look a little heavier on the left (K3).
- **A different window, a different block.** W and the top row depend on the window. A grid tidied on one screen may be offered another tidy on a screen of another size.
- **Without a city** the cells reserved for the weather tiles look like a gap in the block until a city is chosen.
- **The panel can cover tiles** of the bottom row until the page is scrolled. The chip does the same today.
- **"On another device" is what Chrome Sync has brought so far.** A change that has not arrived yet cannot be seen by Undo.

## Non-goals

- The visible lattice of the grid and its switch (part B of idea 13). (**Amended by `docs/grid-lines.md`** (run 83): done there.)
- One size for all tiles (idea 9). The panel, the snapshot and the strip leave room for it; nothing of it is built or shown. (**Amended by `docs/size-for-all.md`:** built there.)
- A redo, a history of more than one step, Undo for other changes.
- Moving tiles with an animation.
- Tidying by itself, without a press.
- The panel outside edit mode.
