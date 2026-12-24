# One size for all tiles

## Status

`draft`

Run №76 (`size-for-all`), idea 9. A second action in the panel of edit mode: every link and every weather tile takes one chosen size, and the grid is packed at once.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No field, key or meta version changes; only the stored `grid` of the tiles is rewritten.

Depends on: `docs/tidy-up.md` (the panel, the packing, the snapshot, the strip with `Undo`), `docs/title-group-spacing.md` (run №74, the distances of a window title), `docs/tile-text-align.md` (run №75, which owns the rule of the stored alignment). Both runs are merged before this one starts.

Amends `docs/tidy-up.md`: the panel holds two buttons (decision 1); the strip has a second text and a second button to give the focus to (decision 10); the double-click guard covers a second dialog (decision 9).

Related: `docs/tile-size-1x2.md`, `docs/tile-text-options.md`, `docs/late-links.md`, `docs/app-settings.md`, `docs/design-system.md`; code: `src/desktopLayout.js`, `src/widgetsService.js`, `src/favoritesShared.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/newtab.css`, `src/icons.js`, a new pure module `src/sizeForAll.js`.

Visual reference: no mockup. The dialog is made of components that exist: the card of a confirm, the `Size` row of the tile forms, the footer.

## Problem

The size of a tile is chosen in its own form. To make a grid of thirty links even, the form has to be opened thirty times, and each change of size may push the tile away from its place, so the grid has to be tidied after that.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | Links and weather tiles change. The system tiles stay 1×1. | decision 2 |
| K2 | 2026-12-06 | All four sizes, with the same control as in the tile forms. | decision 3 |
| K3 | 2026-12-06 | `Size for all…` stands in the action panel of edit mode. After the change of size the grid is packed at once by the packing of Tidy up: one action, one confirm, one Undo for the sizes and the places. | decisions 1, 6, 7 |
| K4 | 2026-12-06 | The confirm names the chosen size, says that all links and weather tiles change and are arranged in a compact block in their current order, and that the grid changes on all devices. Further lines stand there only when they are true for this grid: a narrow window, a grid longer than one screen, text that will be hidden, with the promise that it comes back. | decisions 4, 5 |
| K5 | 2026-12-06 | `Sizes changed. Undo` for about 10 seconds. If the grid has changed in another tab or on another device, Undo says honestly that it cannot. | decision 7 |
| K6 | 2026-12-06 | The person is told beforehand about everything that will happen, limits included. | decisions 4, 5 |
| K7 | 2026-12-24 | One window: the choice of the size on top, the text of the confirm under it, `Cancel` and `Change sizes` at the bottom. | decision 3 |
| K8 | 2026-12-24 | When it opens, the size that most of the links and weather tiles have now is marked. | decision 3 |
| K9 | 2026-12-24 | Empty cells stay. The order of the tiles does not change and the system tiles are not moved to the end. | decision 6, Accepted exceptions |
| K10 | 2026-12-24 | The window does not mention that the text of a link may move. | decision 8 |

K7 to K10 are his answer "Yes, all seven" to the questions about ideas 1 and 9, each with a recommendation; four of the seven were about this one.

**Ruling** (chosen by the author, not said by Kier):
- R1. A hidden weather tile keeps its size, as it keeps its place in Tidy up: the action concerns what is on the grid now. Kier was told of this default on 2026-12-24 and did not object; it is not a decision of his.
- R2. When nothing would change, the primary button is disabled and the text says why. The window still opens, because another size may be wanted. This is how a window here shows an action with nothing to do: the unchanged `Save` of `Edit weather` (`docs/design-system.md`, "Disabled"). The other pattern, a line in the chip instead of a window (`The grid is already tidy.`), is for a press that has nothing to open, and decision 1 uses it.
- R3. The card keeps one height for all four sizes, so nothing moves under the pointer while sizes are compared.

## Terms

- **C**, **R**, **on the grid**, **the strip**, **the chip**, **the row offset O**: as in `docs/tidy-up.md`.
- **Resizable tile**: a link or a weather tile on the grid. `Edit grid`, `Add` and `Settings` are the **system tiles**, always 1×1.
- **The chosen size**: the size marked in the dialog.
- **The result**: the packing of decision 6 for the chosen size and the present window.

## Decisions

1. **The button.** `Size for all…` is the second button of the action panel, after `Tidy up`: the same secondary `.button` with an icon (`scaling` of the vendored Lucide set) and a visible label. Everything `docs/tidy-up.md` says about the panel (decisions 1 to 3 and 12) holds for it. In a window where both do not fit in one line, the panel wraps to two lines, and the room below the grid follows its height.
   - While a write is in flight a press does nothing, as a press on `Tidy up` does.
   - If there is no resizable tile on the grid, no dialog opens: the chip says, in its neutral look, `There are no links or weather tiles on the grid.` The focus stays on the button.

2. **What changes.** Every resizable tile takes the chosen size, whatever it had. The system tiles stay 1×1. Nothing else of a tile is written: not its name, address, colour, icon, the choice of `On tile`, the city label or the alignment.
   - A hidden weather tile keeps its stored size and place (R1). It comes back at the size it had.
   - Without a city the weather tiles are on the grid (only the hint tile is drawn): they change too, and the reserved cells are part of the block.

3. **The dialog.** A press opens the dialog `Size for all tiles`. From the top: the title in one tone; the row `Size` with the four options of the tile forms (`createSizeControl`, the same names, marks and behaviour in a narrow window); the text of decision 4; `Cancel` and the primary `Change sizes` with the icon of the panel button.
   - **Marked at first:** the size that most resizable tiles are shown at now. A tie goes to the first of 1×1, 1×2, 2×1, 2×2.
   - **The focus** is on the marked option. The Tab order is the group (one stop), `Cancel`, `Change sizes`. Enter on an option does nothing: only the button changes the grid.
   - **Distances:** the title has no paragraph under it, so by `docs/title-group-spacing.md` it has the usual 12px under it. The text starts 12px under the row (the row, as in the tile forms, has 10px of its own above and below the control); its paragraphs stand 8px apart, as in `Tidy up the grid?`; 16px to the buttons.
   - In a window too low for it the dialog opens at its title, and the footer is always in view.
   - The guards of `Tidy up the grid?` hold here too: the second click of a double click on the panel button neither confirms, nor closes, nor chooses a size; after the dialog closes the second click on its button does nothing to what lies under it.
   - Cancel, Escape and the backdrop close it and write nothing. However it closes, the focus goes to `Size for all…`.

4. **The text** follows the chosen size at once. It is built from the paragraphs of Texts, in that order, each only when it is true:
   - **What happens** and **All devices, 10 seconds** are always there, except when there is nothing to change. If no tile would change its size and only the places would, it says so in other words.
   - **Hidden text**: decision 5.
   - **More than one screen**: when the result has more rows than R. The number in the sentence is the number of the resizable tiles.
   - **Narrow window**: when C is less than 12.
   - **Nothing to change** stands alone, instead of all the others: the stored grid already equals the result, cell for cell. `Change sizes` is disabled then.

   The hidden text, the length and the narrow window are counted for the present window, so they follow a resize while the dialog is open.

   **One height (R3).** The card is as high as the longest of the four texts needs. When another size is chosen, neither the card, nor the options, nor the buttons move. A shorter text leaves empty room above the buttons.

   **Assistive technology.** The text of the chosen size is the description of the dialog; the other three are not in the accessibility tree. When another size is chosen, the paragraphs about hidden text and about more than one screen, or the one that nothing changes, are announced politely; if there is none of them, nothing is announced beyond the option itself.

5. **Hidden text.** The sentence compares what each tile shows now, at the size it is shown at, with what it will show at the chosen size. It names only what is seen now and will not be seen:

   | Part | Seen at | Named |
   |---|---|---|
   | name of a link | 2×1, 1×2, 2×2, while `On tile` has it | `names` |
   | address of a link | 1×2, 2×2, while `On tile` has it; 2×1 when the name is off | `addresses` |
   | city of a weather tile | 1×2, 2×2, while a city is stored and the city label is shown | `the city` |
   | second line of Precipitation and Air quality | 2×1, 1×2, 2×2, while a city is stored | `the second line` |

   So the sentence can be there at 1×1 and at 2×1, never at 1×2 and 2×2. The choices of `On tile` and of the city label are not changed, which is why the text comes back. Without a stored city nothing is said about weather: only the hint tile is drawn. With a city the kind of the tile decides about the second line, not the data of the moment (Accepted exceptions).

6. **The result.** The tiles are taken in the order the grid shows them now (`docs/tidy-up.md` decision 4), each resizable one with the chosen size, and packed by the rules of `docs/tidy-up.md` decisions 5 to 7: the width, the gaps, the place. The order is read before the sizes change, so a tile that grows does not push its neighbour in front of it.
   - The links and the weather tiles keep their order among themselves exactly, because they are all of one size. A system tile may move up into a gap.
   - Applying the same size twice in the same window changes nothing the second time, and `Tidy up` right after it finds the grid tidy.

   Examples, C = 14, R = 9.

   The seven default tiles (stored cells):

   | Size | Temperature | Precipitation | Air quality | UV | Edit grid | Add | Settings |
   |---|---|---|---|---|---|---|---|
   | 1×1 | -2, -1 | -1, -1 | 0, -1 | 1, -1 | -2, 0 | -1, 0 | 0, 0 |
   | 1×2 | -2, -1 | -1, -1 | 0, -1 | 1, -1 | -2, 1 | -1, 1 | 0, 1 |
   | 2×1 | -2, -1 | 0, -1 | -2, 0 | 0, 0 | -2, 1 | -1, 1 | 0, 1 |
   | 2×2 | -3, -2 | -1, -2 | 1, -2 | -3, 0 | -1, 0 | 0, 0 | 1, 0 |

   Six links of mixed sizes with the system tiles between them, in the order A, B, C, Edit grid (`#`), Add (`+`), Settings (`*`), D, E, F; no weather tile on the grid; `.` is an empty cell:

   ```
   1×1        1×2            2×1            2×2
   A B C #    A B C # + *    A A B B C C    A A B B C C # +
   + * D E    A B C D E F    # + * D D .    A A B B C C * .
   F . . .    . . . D E F    E E F F . .    D D E E F F . .
                                            D D E E F F . .
   ```

   The left top cell is stored at (-2, -1), (-3, -1), (-3, -1) and (-4, -2).

7. **The write, the strip and Undo** are those of Tidy up (`docs/tidy-up.md` decisions 7, 8 and 10): one mutation under the lock, that packs the stored state for the C and R of the window and writes only `grid`; the page scrolls to its top after a write; O is computed again; the same failures, the same cleared storage, the same 10 seconds and the same things that end the strip. What differs:
   - The strip says `Sizes changed.`
   - `Undo` puts back the size and the place of every tile, in one write.
   - `Undo` does not touch what is not the grid. An alignment chosen after the change of sizes stays (`docs/tile-text-align.md`, "The rule of the stored alignment"), as a new name or colour does.
   - A refused `Undo` says `The grid has changed since the sizes were changed, maybe in another tab or on another device, so this can't be undone.`
   - After a press on `Undo`, and when the strip ends with the focus in it, the focus goes to `Size for all…` in edit mode, to `Edit grid` outside it.
   - If another tab has made the stored grid equal to the result by the time of the write, the dialog closes, nothing is written, the tab shows that grid and the chip says `All links and weather tiles are already 2×1.` (with the chosen size).
   - There is one strip for the panel. A new action of either button that wrote replaces the strip of the earlier one, and only the last can be undone.

8. **The alignment of the text** (`docs/tile-text-align.md`, "The rule of the stored alignment", which owns it). A tile whose alignment was chosen keeps it at every size. A tile without a choice follows the default of its new size: a link moves its text to the center at 1×2 and to the left at 2×1 and 2×2; a weather tile is centered at every size. This action writes no alignment. The dialog does not mention it (K10): nothing is hidden or lost, and the same happens when the size of one tile is changed.

9. **The package.** This run adds at most 4500 bytes and one file, `src/sizeForAll.js`. The limit of the package is the one of `docs/title-group-spacing.md`; it does not change here.

## Texts

| Where | Text | When |
|---|---|---|
| Panel, second button | `Size for all…` | edit mode |
| Dialog, title | `Size for all tiles` | always |
| Dialog, row | `Size`; `1×1`, `1×2`, `2×1`, `2×2` | always |
| What happens | `All links and weather tiles change to 2×1 and are arranged in one compact, centered block, in their current order. Edit grid, Add and Settings stay 1×1 and may move up to fill a gap.` | a tile changes its size |
| What happens | `All links and weather tiles are already 2×1. All tiles move into one compact, centered block, in their current order.` | only places change |
| All devices | `The grid changes on all your devices. You will have about 10 seconds to undo it.` | something changes |
| Hidden text, links | `At 1×1 names and addresses are hidden. They come back when you choose a larger size.` | decision 5; with `names` or `addresses` alone when only that is lost |
| Hidden text, weather | `At 1×1 weather tiles hide the city and the second line. This text comes back when you choose a larger size.` | decision 5; with `the city` or `the second line` alone when only that is lost |
| Hidden text, both | `At 1×1 names and addresses are hidden. Weather tiles hide the city and the second line. They come back when you choose a larger size.` | decision 5 |
| Hidden text at 2×1 | the same sentences with `At 2×1`, ending in `when you choose 1×2 or 2×2.` | decision 5 |
| More than one screen | `24 tiles at 2×2 need more than one screen, so the page will scroll.` | the result has more than R rows |
| Narrow window | `This window is narrow, so the block will be narrow on a wide screen too.` | fewer than 12 columns |
| Nothing to change | `All links and weather tiles are already 2×1, in one compact block.` | the stored grid equals the result |
| Dialog, buttons | `Cancel`, `Change sizes` | always; the second disabled when nothing changes |
| Strip | `Sizes changed.` and `Undo` | after a write |
| Strip | `Couldn't undo — Chrome Sync may be full, offline or unavailable.` and `Undo` | Undo could not be written |
| Chip, neutral | `All links and weather tiles are already 2×1.` | found at the write |
| Chip, neutral | `There are no links or weather tiles on the grid.` | a press with no resizable tile |
| Chip, neutral | `The grid has changed since the sizes were changed, maybe in another tab or on another device, so this can't be undone.` | Undo refused |
| Announced only | `Previous grid restored.` | after Undo |

`2×1`, `1×1` and `24` stand for the chosen size and the real number. One resizable tile: `1 tile at 2×2 needs more than one screen, so the page will scroll.`

## Controls

| Control | Name | Size | Contrast and focus |
|---|---|---|---|
| Panel button | `Size for all…` | 40px high at the default font, grows with it | as `Tidy up` |
| `Size` options | `1×1, 1 wide, 1 high` and so on, in the group `Size` | as in the tile forms | as in the tile forms |
| Dialog buttons | `Cancel`, `Change sizes` | as in every dialog | as in every dialog |

## Measured

A prototype of this spec on `main` `2ec0a89`, Chromium, 20 links of mixed sizes and the default tiles, no city:

| Window | Font | Panel, w × h | Card, h | Sideways scroll | Moves when another size is chosen |
|---|---|---|---|---|---|
| 1280×800 | 16 | 257 × 52 | 384 | no | 0px |
| 500×800 | 16 | 257 × 52 | 432 | no | 0px |
| 320×568 | 16 | 257 × 52 | 536, scrolls | no | 0px |
| 320×568 | 24 | 288 × 100, two lines | 536, scrolls | no | 0px |
| 1280×320 | 16 | 257 × 52 | 288, scrolls | no | 0px |

- `Change sizes` and `Undo` brought every size back in each of the five windows.
- 2000 random grids (1 to 40 links, five values of C, four of R, all sizes): no overlap, the links in their order in every one, the second application and `Tidy up` changed nothing in every one.
- The package: 275 883 bytes against 272 790, that is 3093 more. The share of decision 9 is this plus half as much again for what review adds.
- Empty cells inside the block (K9), counted with the packing of Tidy up as it is in `main`: for each size 1200 packings, that is five windows (C and R: 20 and 8, 16 and 8, 12 and 7, 4 and 6, 2 and 5), 1 to 60 tiles, and four places of the system tiles in the order. A cell counts when it is empty and above the last band of tiles.

  | Size | Packings with an empty cell, system tiles first | in the middle | last | spread | Most empty cells in one packing |
  |---|---|---|---|---|---|
  | 1×1 | 0 of 300 | 0 of 300 | 0 of 300 | 0 of 300 | 0 |
  | 1×2 | 0 of 300 | 0 of 300 | 0 of 300 | 0 of 300 | 0 |
  | 2×1 | 300 of 300 | 296 of 300 | 0 of 300 | 300 of 300 | 1 |
  | 2×2 | 299 of 300 | 299 of 300 | 0 of 300 | 299 of 300 | 5 |

  To repeat (no random input, under a second): `node .private/superpowers/mockups/2026-12-24-size-for-all/gaps.mjs src/desktopLayout.js`.

## Acceptance scenarios

Unless said otherwise: 1280×800 (C = 14, R = 9), default browser font, a city is stored, reduced motion on.

### AS-SFA-01 The button in the panel
- Given: the default tiles and three links.
- When: edit mode is entered and left.
- Then: in edit mode the panel holds `Tidy up` and `Size for all…` in this order, in one line, 8px apart, 40px high, each with its icon; no tile moves when the panel appears; outside edit mode neither is in the Tab order or the accessibility tree.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-02 The four sizes
- Given: the grid of the example of decision 6 (six links of mixed sizes, the three system tiles, the weather tiles hidden), once for each size.
- When: `Size for all…`, the size, `Change sizes`.
- Then: every tile stands in the cell of the example; every link has the chosen size, the system tiles are 1×1; names, addresses, colours and `On tile` are as before; one write was made; the strip `Sizes changed.` with `Undo` is shown; edit mode is on; the page is at its top.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-03 The default tiles
- Given: only the seven default tiles.
- When: each size is applied.
- Then: the stored cells are those of the table of decision 6; at 1×2 and 2×2 the weather tiles show the city.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-04 The dialog
- Given: three links at 2×1, two at 1×1 and one at 2×2, the weather tiles hidden; the same with two at 2×1 and two at 1×1.
- When: the dialog opens.
- Then: title, row, texts and buttons are those of Texts, in this order; 2×1 is marked, in the second case 1×1; the focus is on the marked option; the title is one text in one tone and has 12px under it; the paragraphs stand 8px apart; the description of the dialog is the text of the marked size and nothing more. Tab leads to `Cancel`, then to `Change sizes`. Cancel, Escape and the backdrop close it, write nothing and return the focus to `Size for all…`.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-05 The text follows the size
- Given: links at 2×2 with name and address, one with the name off; Precipitation at 2×2 with its city, Air quality at 2×1.
- When: each size is chosen with the pointer, then with the arrow keys.
- Then: at 1×1 the sentence names names, addresses, the city and the second line; at 2×1 addresses and the city, and its end is `when you choose 1×2 or 2×2.`; at 1×2 and 2×2 there is no such sentence. The card, the options and the buttons do not move by a pixel. The paragraphs that decision 4 names for it are announced, once for each choice; the one about what happens is not.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-06 Only what is really lost is named
- Given: grids where (a) every link is 1×1; (b) every link has the address off; (c) every link has the name off and is 2×1; (d) the city label of every weather tile is off; (e) no city is stored; (f) a link at 2×2, a hidden Precipitation at 2×2, the other weather tiles hidden too.
- When: 1×1 and 2×1 are chosen.
- Then: (a) no sentence about links; (b) only `names`, and only at 1×1; (c) only `addresses`, and only at 1×1; (d) no `the city`; (e) and (f) nothing about weather.
- Verified by: unit tests of `src/sizeForAll.js`; E2E `dg-111-size-for-all.mjs` for (a), (e) and (f)

### AS-SFA-07 More than one screen, and a narrow window
- Given: 24 links and the system tiles, windows 1280×800 and 768×1024.
- When: the dialog is open and the sizes are chosen; the window is resized from 1280 to 768px and back.
- Then: the line about the screen is there exactly when the result has more rows than R, with the number of the links and weather tiles on the grid; the line about the narrow window is there only with C < 12; both follow the resize. After `Change sizes` at a size with the first line the page scrolls, at a size without it does not.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-08 Nothing to change
- Given: 2×1 was applied in this window.
- When: the dialog is opened again, and another size and then 2×1 are chosen; then one tile is dragged away and the dialog is opened again.
- Then: at 2×1 the only text is `All links and weather tiles are already 2×1, in one compact block.` and `Change sizes` is disabled; at another size it is enabled. After the drag, at 2×1, the text is that of "only places change", and `Change sizes` packs the grid. `Tidy up` pressed right after a change of sizes says `The grid is already tidy.` by the rules of that spec.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-09 Undo
- Given: a messy grid of mixed sizes, one row offset held after a drop; 2×2 was applied.
- When: `Undo` is pressed; in another profile the window is narrowed to 500px before it.
- Then: every stored `grid` is the one from before, size included; in the first case every tile stands on the same pixel as before; one write; the strip is gone, the focus is on `Size for all…`; `Previous grid restored.` is announced once.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-10 Undo keeps what is not the grid
- Given: 1×2 was applied; before `Undo` a second tab renames a link and chooses an alignment for it.
- When: `Undo` in the first tab.
- Then: the sizes and the places are back; the new name and the chosen alignment are kept.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-11 Undo that is no longer possible
- Given: 2×1 was applied; in a second tab (a) one link is given another size, (b) a link is added, (c) the storage is cleared.
- When: `Undo` in the first tab.
- Then: (a) and (b) nothing is written, the tab shows the grid of the second tab, the chip has the text of Texts; (c) the default grid is restored with the existing notice.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-12 Two actions, one strip
- Given: a messy grid.
- When: `Tidy up` is confirmed, then `Size for all…` at 1×2 is confirmed within 10 seconds, then `Undo`; in another profile 1×2 is applied first and `Tidy up` is pressed within 10 seconds, then `Undo`.
- Then: in the first the strip says `Sizes changed.`, `Undo` brings back the tidied grid, not the first one, and the focus is on `Size for all…`. In the second the grid is tidy already: no dialog, no write, the strip `Sizes changed.` stays for 10 full seconds more, and `Undo` brings back the messy grid. A dialog closed with Cancel leaves the strip and its `Undo`.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-13 Alignment
- Given: three links at 2×1: one with no chosen alignment, one with a chosen left, one with a chosen right; a weather tile without a choice.
- When: 1×2 is applied, then 2×1.
- Then: at 1×2 the text of the first link is centered, of the second left, of the third right; at 2×1 the first is left again. The weather tile is centered at both. The stored alignment of every tile, also a missing one, is as before.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-14 A failed and a slow write
- Given: a storage that rejects one write; a storage that answers after 12 seconds.
- When: `Change sizes`; `Undo`.
- Then: a rejected change closes the dialog, the grid is as before, the chip has the existing message, there is no strip, the focus is on `Size for all…`, a second try works; a rejected `Undo` brings the strip back with `Couldn't undo — Chrome Sync may be full, offline or unavailable.` During a slow write the dialog is `aria-busy` and neither its buttons, nor its options, nor Escape, nor the backdrop do anything; the size that is written is the one that was marked at the press. The time is driven by the page's clock.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-15 Another tab changed the grid
- Given: a tab in edit mode with the dialog open at 2×1; in a second tab (a) a link was added, (b) 2×1 was applied.
- When: the first tab presses `Change sizes`.
- Then: (a) the new link is in the block at 2×1; (b) nothing is written, the chip says `All links and weather tiles are already 2×1.`, an earlier strip is over.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-16 Hidden weather, no city, nothing to resize
- Given: (a) Precipitation hidden at 2×1; (b) no city; (c) no links and all weather tiles hidden.
- When: 2×2 is applied; in (a) the hidden tile is then restored, in (b) a city is chosen, in (c) the button is only pressed.
- Then: (a) the restored tile is 2×1, at a place by the rule of a new tile; (b) the weather tiles appear at 2×2 in the reserved cells and no tile moves; (c) no dialog, the chip has the text of Texts, the focus stays.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-17 Narrow and low windows
- Given: 500×800, 320×568 and 1280×600, browser font 16 and 24px, a grid taller than the window.
- When: edit mode is on, the dialog is open at each size, the strip is shown.
- Then: the panel (two lines at 320px with font 24), the strip and the dialog are whole inside the window; no text is cut; nothing scrolls sideways; the dialog opens at its title and the whole text can be scrolled into view above the footer; the last row of tiles can be scrolled clear of the panel and the strip. In 1280×600 with `Edit grid` where the panel comes, entering edit mode scrolls the page until the tile is whole above it.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-18 Keyboard only
- Given: edit mode entered with Enter on `Edit grid`.
- When: Tab past the last tile to `Tidy up` and `Size for all…`; Enter; the arrow keys choose a size; Enter on the option; Tab, Tab, Enter; Tab to `Undo`, Enter; then Escape on `Size for all…`.
- Then: the ring is seen at every stop; Enter on the option changes nothing; every other step works; from `Size for all…` Tab leads to `Undo`; Escape leaves edit mode and the focus is on `Edit grid`.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-19 Quick and repeated presses
- Given: a messy grid in 1280×800 and in 320×300, where the dialog lies over the panel.
- When: a double click on `Size for all…`; a double click on `Change sizes`; a quick choice of two different sizes one after another.
- Then: the first only opens the dialog, and the marked size is still the first one; the second writes once and opens nothing; the third leaves the last chosen size marked with its own text.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-20 Many links
- Given: 200 links at 1×1 and the default tiles.
- When: 2×2 is applied, then `Undo`.
- Then: a block 12 columns wide, the page at its top; the storage holds every tile at its new size; `Undo` brings every cell and size back.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-21 Both themes, more contrast, forced colors
- Given: light and dark theme; `prefers-contrast: more`; forced colors.
- When: the panel and the dialog are shown, the disabled `Change sizes` too.
- Then: text holds 4.5:1 and the ring 3:1; in forced colors the panel and every button have a visible edge and the marked size is told from the others.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-22 The first run
- Given: a new profile.
- When: the first-run wizard is shown, then finished.
- Then: the panel is not there under the wizard; at the first entry into edit mode it has both buttons, and the dialog opens on the grid the wizard has made.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-23 The package
- Given: the built package.
- When: its size is measured.
- Then: one file more than the `main` the branch started from, at most 4500 bytes more, and not above the limit in force.
- Verified by: unit test `test/buildZip.test.js` for the files and the limit; the 4500 bytes are measured once, on the final head, and written into the pull request

### Covered by unit tests only
For random grids, windows and sizes: every resizable tile has the chosen size and every system tile 1×1; none overlap; the resizable tiles keep the order they were shown in; the second application changes nothing and the grid is tidy. Each combination of lost parts gives the sentence of Texts.

## Affected earlier scenarios

- `dg-104` counts one button in the panel and takes `#grid-actions button` for `Tidy up`; `dg-105` and `dg-107` press the first button of the panel.
- The Tab order of edit mode has one more stop: `dg-03`, `23`, `32`, `104`.
- The panel is wider, and at 320px with font 24 it has two lines: scenarios that measure the room at the bottom, found by a search on the head of the branch.
- `dg-109` of run №74 takes the kinds of dialogs from the code: the new kind needs an opener there.
- `dg-97` counts the files of the package and lists the modules added since: one more, `src/sizeForAll.js`.
- The sample page and `docs/design-system.md` get the dialog and the second button.

No expectation is weakened: a changed one is replaced by the number of this spec.

## Review focus

- **Scenarios and states:** the order is read before the sizes change; Undo after two actions in a row; what the dialog says against what then happens, for each conditional paragraph; a write after another tab has changed the grid.
- **Visual and layout:** the card that keeps its height, with the empty room above the buttons; the panel with two buttons in narrow windows and with a 24px font; the empty cell beside a system tile; the distances around the row and the text.
- **Accessibility and texts:** the description and the announcements when another size is chosen; the focus at the opening and after every way out; the disabled `Change sizes` with its reason.

## Accepted exceptions

- **An empty cell inside the block (K9).** The three system tiles are one column wide and stay between tiles two columns wide, so at 2×1 and 2×2 cells beside them usually stay empty, unless the system tiles are the last ones. In the packings of Measured it was one cell at 2×1 and up to five at 2×2; that is not a limit, another order can leave a few more. Filling them would mean breaking the order.
- **`The second line` on a dry day.** Precipitation has a second line only when rain is expected, Air quality only when the value has come. The dialog names the line whenever the size has room for it now and will not have it, because the tile loses it for the days to come too.
- **`They come back when you choose a larger size`** is exact for the whole text only at 1×2 and 2×2: at 2×1 a link shows its name, or its address when the name is off, and a weather tile no city. When 2×1 is chosen then, the dialog names nothing new, because nothing that is seen gets hidden.
- **Room above the buttons (R3).** With a long text at one size the others leave an empty strip in the card.
- **A link that Chrome Sync has not brought yet** is not resized: it comes later with its old size and takes the nearest free place (`docs/late-links.md`). A tile added or restored later has its own size too. This is an action done once, not a mode.
- **Without a city** the cells reserved for the weather tiles look like a gap in the block, a larger one at larger sizes, until a city is chosen.
- **A different window, a different block,** as in `docs/tidy-up.md`. "Already 2×1, in one compact block" is said about the present window.
- **The number of the sentence about the screen** counts the tiles that take the size, not the three system tiles that also need cells.

## Non-goals

- A size for a part of the tiles, or one for the links and another for the weather tiles.
- A default size for links added later.
- A preview of the grid behind the dialog.
- A change of the alignment, of `On tile` or of the city label of all tiles.
- Moving or growing tiles with an animation.
- A redo, or Undo of more than one step.
- New pictures for the store.
