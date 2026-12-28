# One size for all tiles

## Status

`implemented`

> **Amended by `docs/weather-window.md`** (run 88): R2: `Save` of `Edit weather` no longer waits for a change, so it is not the example any more; the disabled `Change sizes` stays.
> **Amended by `docs/confirmations.md`** (run 89): decision 3: no `Cancel`, no icon on the button and no shapes in the switch, other distances; decision 4: the picture is 4 px lower at cells of 56 px and gives way in a low window by another formula, and its weather tiles look as outside edit mode.

Run №76 (`size-for-all`), idea 9. A second action in the panel of edit mode: every link and every weather tile takes one chosen size, and the grid is packed at once.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No field, key or meta version changes; only the stored `grid` of the tiles is rewritten.

Depends on: `docs/tidy-up.md` (the panel, the packing, the snapshot, the strip with `Undo`), `docs/title-group-spacing.md` (run №74, the distances of a window title), `docs/tile-text-align.md` (run №75, which owns the rule of the stored alignment and the look of a tile). Run №74 is merged (`main` `97aab46`), and this spec was checked on it. Run №75 is merged before this one is finished.

Amends `docs/tidy-up.md`: the panel holds two buttons (decision 1); the strip has a second text and a second button to give the focus to (decision 10); the double-click guard covers a second dialog (decision 9).

Related: `docs/tile-size-1x2.md`, `docs/tile-text-options.md`, `docs/late-links.md`, `docs/app-settings.md`, `docs/design-system.md`; code: `src/desktopLayout.js`, `src/widgetsService.js`, `src/favoritesShared.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/newtab.css`, `src/design-tokens.css`, `src/icons.js`, a new pure module `src/sizeForAll.js`.

Visual reference: the variant C that Kier chose on 2026-12-24 (K11). It lives in the private notes, `superpowers/mockups/2026-12-24-size-for-all/`: `variants.html` is what he saw, `c-*.png` are frames of the prototype. Where they differ from this spec, the spec is right.

## Problem

The size of a tile is chosen in its own form. To make a grid of thirty links even, the form has to be opened thirty times, and each change of size may push the tile away from its place, so the grid has to be tidied after that.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | Links and weather tiles change. The system tiles stay 1×1. | decision 2 |
| K2 | 2026-12-06 | All four sizes, with the same control as in the tile forms. | decision 3 |
| K3 | 2026-12-06 | `Size for all…` stands in the action panel of edit mode. After the change of size the grid is packed at once by the packing of Tidy up: one action, one confirm, one Undo for the sizes and the places. | decisions 1, 6, 7 |
| K4 | 2026-12-06 | The confirm names the chosen size, says that all links and weather tiles change and are arranged in a compact block in their current order, and that the grid changes on all devices. Further lines stand there only when they are true for this grid: a narrow window, a grid longer than one screen, text that will be hidden, with the promise that it comes back. K11 replaces these paragraphs with a picture and a short caption. | decisions 4, 5 |
| K5 | 2026-12-06 | `Sizes changed. Undo` for about 10 seconds. If the grid has changed in another tab or on another device, Undo says honestly that it cannot. | decision 7 |
| K6 | 2026-12-06 | The person is told beforehand about everything that will happen, limits included. | decisions 4, 5 |
| K7 | 2026-12-24 | One window for the choice and the confirm: the choice of the size, the text under it, `Cancel` and `Change sizes` at the bottom. K11 puts the picture above the choice. | decision 3 |
| K8 | 2026-12-24 | When it opens, the size that most of the links and weather tiles have now is marked. | decision 3 |
| K9 | 2026-12-24 | Empty cells stay. The order of the tiles does not change and the system tiles are not moved to the end. | decision 6, Accepted exceptions |
| K10 | 2026-12-24 | The window does not mention that the text of a link may move. By the later rule of run №75 it does not move at all. | decision 8 |
| K11 | 2026-12-24 | The look of the window. He turned down a window of text ("instead of a wall of text, some beautiful, clear graphics", something to try live) and chose the third of three live drafts, in his words (translated): "C. A piece of the grid. Together with all the animations and the rest of it, the way it looks and works now, this is simply stunning!" | decisions 3 to 5 |

K7 to K10 are his answer "Yes, all seven" to the questions about ideas 1 and 9, each with a recommendation; four of the seven were about this one. K11 is his answer to the three drafts.

**Ruling** (chosen by the author, not said by Kier):
- R1. A hidden weather tile keeps its size, as it keeps its place in Tidy up: the action concerns what is on the grid now. Kier was told of this default on 2026-12-24 and did not object; it is not a decision of his.
- R2. When nothing would change, the primary button is disabled and the text says why. The window still opens, because another size may be wanted. This is how a window here shows an action with nothing to do: the unchanged `Save` of `Edit weather` (`docs/design-system.md`, "Disabled"). The other pattern, a line in the chip instead of a window (`The grid is already tidy.`), is for a press that has nothing to open, and decision 1 uses it.
- R3. The card keeps one height for all four sizes, so nothing but the tiles of the picture moves while sizes are compared.
- R4. What the draft left open, and Kier was told on 2026-12-24 without an objection: up to 12 tiles in the picture, the weather brought forward; one `Set a city` tile without a city; no movement under reduced motion; one row of the picture in a low window; the two conditional sentences of the caption; the promise of K4 that hidden text comes back is no longer said, and the words about the compact block are no longer said when sizes change.
- R5. The icons in the picture are copies of what the grid has drawn (decision 4), so the window requests nothing from any site.
- R6. When only the places changed, the strip says `Grid tidied.` though the person pressed `Change sizes`: the words name what happened, and K5 speaks of a change of size.

## Terms

- **C**, **R**, **on the grid**, **the strip**, **the chip**, **the row offset O**: as in `docs/tidy-up.md`.
- **Resizable tile**: a link or a weather tile on the grid. `Edit grid`, `Add` and `Settings` are the **system tiles**, always 1×1.
- **The chosen size**: the size marked in the dialog.
- **The result**: the packing of decision 6 for the chosen size and the present window.
- **The picture**: the sample of tiles in the dialog (decision 4). **The caption**: the text under the choice (decision 5).

## Decisions

1. **The button.** `Size for all…` is the second button of the action panel, after `Tidy up`: the same secondary `.button` with an icon (`scaling` of the vendored Lucide set) and a visible label. Everything `docs/tidy-up.md` says about the panel (decisions 1 to 3 and 12) holds for it. In a window where both do not fit in one line, the panel wraps to two lines, and the room below the grid follows its height. **Amended by `docs/grid-lines.md`** (run 83): after it the panel holds a third control, the switch `Grid lines`.
   - While a write is in flight a press does nothing, as a press on `Tidy up` does.
   - If there is no resizable tile on the grid, no dialog opens: the chip says, in its neutral look, `There are no links or weather tiles on the grid.` The focus stays on the button.

2. **What changes.** Every resizable tile takes the chosen size, whatever it had. The system tiles stay 1×1. Nothing else of a tile is written: not its name, address, colour, icon, the choice of `On tile`, the city label or the alignment.
   - A hidden weather tile keeps its stored size and place (R1). It comes back at the size it had.
   - Without a city the weather tiles are on the grid (only the hint tile is drawn): they change too, and the reserved cells are part of the block.

3. **The dialog.** A press opens the dialog `Size for all tiles`. From the top: the title in one tone; the picture (decision 4); the four options of the tile forms (`createSizeControl`: the same names, marks and behaviour in a narrow window), here as wide as the card, with the group name `Size` for assistive technology and no visible label; the caption (decision 5); `Cancel` and the primary `Change sizes` with the icon of the panel button.
   - **Marked at first:** the size that most resizable tiles are shown at now. A tie goes to the first of 1×1, 1×2, 2×1, 2×2.
   - **The focus** is on the marked option. The Tab order is the group (one stop), `Cancel`, `Change sizes`. Enter on an option does nothing: only the button changes the grid. The focus of every other window at its opening is as it was: `Add link` opens on its first field, not on its size.
   - **Distances:** the title has 12px under it (`--title-margin-bottom`), then comes the picture. The 4px of a title and its subtitle (`docs/title-group-spacing.md`) do not apply: that rule is for a paragraph right after the title, and here the text, the caption, stands under the options. 14px from the picture to the options, 12px to the caption, 16px to the buttons.
   - **One height (R3).** The four captions share one place, as high as the longest of them. When another size is chosen, neither the card, nor the picture, nor the options, nor the buttons move or change their size. A shorter caption leaves empty room above the buttons.
   - In a window too low for the card the dialog opens at its title and scrolls, and the footer is always in view. The picture gives way first (decision 4).
   - The guards of `Tidy up the grid?` hold here too: the second click of a double click on the panel button neither confirms, nor closes, nor chooses a size; after the dialog closes the second click on its button does nothing to what lies under it.
   - When a resize makes `Change sizes` disabled while it has the focus, the focus goes to the marked option.
   - Cancel, Escape and the backdrop close it and write nothing. However it closes, the focus goes to `Size for all…`.

4. **The picture** shows how the person's own tiles look at the marked size.
   - **What is in it.** Up to 12 resizable tiles of the grid, in the order the grid shows them. The weather tiles are brought forward to the 2nd, the 5th and the 9th place while there are both links and weather, so that both kinds are seen; when one kind runs out, the other goes on. System tiles and hidden weather tiles are not in it. Without a stored city there is one `Set a city` tile for all the weather tiles, as on the grid.
   - **How a tile looks.** As on the grid at that size, with its own name, address, icon, colour, choice of `On tile`, city label and alignment, in the size of a cell of the present window (72, 64 or 56px) with the gap of the grid; without the remove button and the jiggle of edit mode. A weather tile shows what the page has: a value, or the state of waiting or of an error.
   - **Icons.** The icon is a copy of what the grid has drawn: an image, an emoji or a letter. If the image has not come by then, it is the letter. Opening the dialog and choosing sizes make no request: no icon, no weather.
   - **Layout.** Rows of four cells, one row after another, no gaps left. A block smaller than the picture stands in its middle, also when it is one tile. The frame is as wide as the card and as high as three rows of cells with their gaps plus 8px above and 8px below (248px at 72px cells, 224 at 64, 196 at 56), with a round corner, a thin edge and the ground of the page with two hues of its glow. What does not fit is cut at the bottom under a fade to the ground. The edge lies over the fade, so it is seen along the cut side too, and it stays in forced colors.
   - **A low window.** The frame gets lower, down to one row of cells plus 12px (84px at 72px cells, 68 at 56), so that at the default font the options are in view above the footer without scrolling in every window from 320px of height.
   - **Movement.** When another size is chosen, the tiles go to their new places and sizes in 420ms, with a quick start and a soft end; the text in them changes at once. A second choice on the way starts from where the tiles are. Nothing moves when the dialog opens. With `prefers-reduced-motion: reduce` the new places are there at once.
   - **It is only a picture.** No tile in it takes the focus, a press, a hover or a tooltip; a press on it does nothing and does not close the dialog. It is not in the accessibility tree: the caption says in words what matters. It carries no id and no data of the grid, so nothing that looks a tile up finds a copy.
   - **When it is made.** At the opening, at every choice and at every resize, from the grid the page shows. A weather value that comes meanwhile is seen at the next of them.
   - **Forced colors.** The tiles have the edges they have on the grid; the ground, the glow and the fade are the system's Canvas, so the last row is cut without a fade.

5. **The caption** follows the marked size at once. It is one paragraph: the size in bold, then the sentences of Texts in their order, each only when it is true.
   - **What is seen.** Three parts of a tile are named:

     | Part | Seen at |
     |---|---|
     | `names` | 1×2, 2×1, 2×2, while `On tile` has the name |
     | `addresses` | 1×2, 2×2, while `On tile` has the address; 2×1 when the name is off |
     | `the city` | 1×2, 2×2 of a weather tile, while a city is stored and the city label is shown |

     A part is **hidden** when at least one tile shows it now, at the size it is shown at, and will not show it at the marked size. A part that is not hidden is **shown** when at least one tile will show it. The sentence names first what is shown, then what is hidden. When nothing is shown, it says what stays: the icons, the weather values. A city that becomes hidden is named also then, at every size but 1×1, where the sentence says that only the main value stays.
   - If no tile would change its size and only the places would, the sentence is `The size stays, the tiles move into one compact block.`
   - **The page will scroll**: when the result has more rows than R.
   - **The order, all devices, 10 seconds** are always said.
   - **Narrow window**: when C is less than 12.
   - **Nothing to change** stands alone, instead of all the others and without the size in bold: the stored grid already equals the result, cell for cell. `Change sizes` is disabled then. The picture stays.

   All of it is counted for the present window, so it follows a resize while the dialog is open.

   **Assistive technology.** The caption of the marked size is the description of the dialog; the other three are not in the accessibility tree. When the person chooses another size, this is announced politely, once: the sentence about what is seen (or the one about places only) and the one about scrolling when it is there; or the one that nothing changes. The opening and a resize announce nothing beyond the dialog itself.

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
   - The strip says `Sizes changed.` If no tile changed its size and only the places did, it says `Grid tidied.`, and a refused `Undo` has the text of `docs/tidy-up.md`: no words about sizes where none changed. The rest, the focus too, is the same.
   - `Undo` puts back the size and the place of every tile, in one write.
   - `Undo` does not touch what is not the grid. An alignment chosen after the change of sizes stays (`docs/tile-text-align.md`, "The rule of the stored alignment"), as a new name or colour does.
   - A refused `Undo` of changed sizes says `The grid has changed since the sizes were changed, maybe in another tab or on another device, so this can't be undone.`
   - After a press on `Undo`, and when the strip ends with the focus in it, the focus goes to `Size for all…` in edit mode, to `Edit grid` outside it.
   - If another tab has made the stored grid equal to the result by the time of the write, the dialog closes, nothing is written, the tab shows that grid and the chip says `All links and weather tiles are already 2×1.` (with the chosen size).
   - If another tab has taken the last resizable tile off the grid by the time of the write, the dialog closes, nothing is written, the tab shows that grid and the chip says `There are no links or weather tiles on the grid.`
   - There is one strip for the panel. A new action of either button that wrote replaces the strip of the earlier one, and only the last can be undone.

8. **The alignment** (`docs/tile-text-align.md`, "The rule of the stored alignment", which owns it). The default does not depend on the size, so a change of size changes no alignment, chosen or not. At 1×1 every tile is drawn centered; a chosen left or right is kept and is seen again at a larger size. This action writes no alignment, and `Undo` brings none back. The dialog does not mention it (K10); the picture shows it, because its tiles are drawn as on the grid.

9. **The package.** This run adds at most 6000 bytes and one file, `src/sizeForAll.js`, to the `main` last merged into the branch, the one with run №75 in it. The limit of the package is the one of `docs/title-group-spacing.md`; it does not change here.

## Texts

| Where | Text | When |
|---|---|---|
| Panel, second button | `Size for all…` | edit mode |
| Dialog, title | `Size for all tiles` | always |
| Dialog, options | `1×1`, `1×2`, `2×1`, `2×2` | always |
| Caption, the size | `2×1.` in bold | something changes |
| Caption, what is seen | `Names are shown.` `Names and addresses are shown.` `Names, addresses and the city are shown.` `Names are shown, addresses are hidden.` `Names are shown, addresses and the city are hidden.` and so on; `The city is shown.` when it is the only one | something is shown at the marked size |
| Caption, what stays | `Only icons and the main weather value stay visible.` `Only icons stay visible.` `Only the main weather value stays visible.` | nothing is shown, 1×1 |
| Caption, what stays | `Only icons and weather values stay visible.` `Only icons and weather values stay visible, the city is hidden.` `Only icons stay visible.` | nothing is shown at a larger size, there are links |
| Caption, what stays | `Weather values are shown.` `Weather values are shown, the city is hidden.` | nothing is shown at a larger size, there are only weather tiles |
| Caption, only places | `The size stays, the tiles move into one compact block.` | no tile changes its size |
| Caption, scrolling | `The page will scroll.` | the result has more than R rows |
| Caption, always | `The order stays, the grid changes on all your devices. You can undo for about 10 seconds.` | something changes |
| Caption, narrow window | `This window is narrow, so the tiles will stand in a narrow group on a wide screen too.` | fewer than 12 columns |
| Caption, nothing to change | `All links and weather tiles are already 2×1, in one compact block.` | the stored grid equals the result |
| Dialog, buttons | `Cancel`, `Change sizes` | always; the second disabled when nothing changes |
| Strip | `Sizes changed.` and `Undo` | after a write that changed a size |
| Strip | `Grid tidied.` and `Undo` | after a write that changed only places |
| Strip | `Couldn't undo — Chrome Sync may be full, offline or unavailable.` and `Undo` | Undo could not be written |
| Chip, neutral | `All links and weather tiles are already 2×1.` | found at the write |
| Chip, neutral | `There are no links or weather tiles on the grid.` | a press with no resizable tile; found at the write |
| Chip, neutral | `The grid has changed since the sizes were changed, maybe in another tab or on another device, so this can't be undone.` | Undo of changed sizes refused |
| Chip, neutral | `The grid has changed since it was tidied, maybe in another tab or on another device, so this can't be undone.` | Undo refused, only places had changed |
| Announced only | `Previous grid restored.` | after Undo |

`2×1` stands for the marked size. Without a stored city nothing is said about weather. If only the `Set a city` tile is there, the sentence about what is seen is left out.

## Controls

| Control | Name | Size | Contrast and focus |
|---|---|---|---|
| Panel button | `Size for all…` | 40px high at the default font, grows with it | as `Tidy up` |
| Options | `1×1, 1 wide, 1 high` and so on, in the group `Size` | as high as in the tile forms, the four of one width across the card | as in the tile forms |
| Picture | none: not a control, not in the accessibility tree | 248px high at 72px cells, 224 at 64, 196 at 56; one row in a low window | its tiles as on the grid |
| Dialog buttons | `Cancel`, `Change sizes` | as in every dialog | as in every dialog |

## Measured

Chromium. The table, the panel, the two distances, the options above the footer and the package are measured on the finished code (head `d5732f3`, with `main` `97aab46` in it). The other lines are measurements of a prototype of this spec and were not repeated: it ran on `main` `2ec0a89` and again on `97aab46` with run №74 merged, and the way back with `Undo`, the requests, the 200 links, the motion and the alignment gave the same results; the empty cells were counted on `2ec0a89` only, and run №74 does not touch them. The grid: 12 links of mixed sizes, three weather tiles, a city; the look of a tile is the one before run №75; with run №75 merged in (`main` `2771f34`) the table was measured again and matched. For the alignment the prototypes of the two runs were run together.

| Window | Font | Card, h | Picture, h | Sideways scroll | Moves when another size is chosen |
|---|---|---|---|---|---|
| 1280×800 | 16 | 510 | 248 | no | 0px |
| 500×800 | 16 | 526 | 224 | no | 0px |
| 360×740 | 16 | 518 | 196 | no | 0px |
| 320×568 | 24 | 536, scrolls | 196 | no | 0px |
| 1280×320 | 16 | 288, scrolls | 84 | no | 0px |
| 320×320 | 16 | 288, scrolls | 68 | no | 0px |

- The panel with two buttons: 257 × 52px at font 16 in every window; 288 × 100px, two lines, at 320px with font 24. At 360px and wider with font 24 it is one line, 321 × 52px.
- From the title to the picture 12px, from the picture to the options 14px: at 1280×800, 500×800 and 1280×320 with font 16, and at 320×568 with font 24.
- In 1280×320 and in 320×320 the options are whole above the footer without scrolling.
- `Change sizes` and `Undo` brought every size and place back: links with an image, an emoji, a letter, a manual colour; one tile; only weather; hidden weather; 200 links.
- With an icon served with `no-store`, the opening and the four choices made no request, not even for that icon. An image that never came was a letter.
- 200 links: no task longer than 50ms at the opening and at the choices.
- With reduced motion no transition ran; without it the tiles moved.
- With the prototype of run №75: links and weather tiles with a left, a right and no alignment, five chains of choices with 1×1 between larger sizes. Each of the 8 tiles of the picture was equal to its tile on the grid after `Change sizes`, by the size, the marks and the places of the icon and the text, 40 of 40.
- 2000 random grids (1 to 40 links, five values of C, four of R, all sizes): no overlap, the links in their order in every one, the second application and `Tidy up` changed nothing in every one.
- The package: 280 074 bytes against 274 616 of `main` `2771f34`, with run №75 in it, that is 5458 more, within the 6000 of decision 9.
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
- Then: title, picture, options, caption and buttons stand in this order, with the texts of Texts; 2×1 is marked, in the second case 1×1; the focus is on the marked option; the title has 12px under it, the picture 14px, the options 12px, the caption 16px; the group of options has the name `Size`; the description of the dialog is the caption of the marked size and nothing more. Tab leads to `Cancel`, then to `Change sizes`. A full round of Tab or of Shift+Tab stays in the dialog, with the group as one stop, also after a press on the picture or the title. Cancel, Escape and the backdrop close it, write nothing and return the focus to `Size for all…`.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-05 The caption follows the size
- Given: links at 2×2 with name and address, one with the name off; Precipitation at 2×2 with its city, Air quality at 2×1.
- When: each size is chosen with the pointer, then with the arrow keys.
- Then: at 1×1 `Only icons and the main weather value stay visible.`; at 2×1 `Names are shown, addresses and the city are hidden.`; at 1×2 and 2×2 `Names, addresses and the city are shown.` The card, the picture, the options and the buttons do not move by a pixel. For each choice one announcement is made, the sentence about what is seen named here, with the one about scrolling when it is in the caption; those about the order, the devices and the 10 seconds are not announced.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-06 The caption is true for this grid
- Given: grids where (a) every link is 1×1; (b) every link has the address off; (c) every link has the name off and is 2×1; (d) the city label of every weather tile is off; (e) no city is stored; (f) a link at 2×2, a hidden Precipitation at 2×2, the other weather tiles hidden too; (g) only weather tiles, at 2×2; (h) every link has the name and the address off; (i) as (h), with Precipitation at 2×2 with its city. In (a), (b), (c) and (h) the weather tiles are hidden, so the caption speaks only of links. In every grid the tiles are not in their packed cells.
- When: the four sizes are chosen.
- Then: (a) nothing is called hidden; at 1×1 only the places change; (b) no `addresses`; (c) at 1×2 and 2×2 `Addresses are shown.`, at 2×1 the sentence about places only, at 1×1 `Only icons stay visible.`; (d) no `the city`; (e) and (f) nothing about weather; (g) `The city is shown.` at 1×2, `Weather values are shown, the city is hidden.` at 2×1, `Only the main weather value stays visible.` at 1×1; (h) `Only icons stay visible.` at every size that changes something; (i) `The city is shown.` at 1×2, `Only icons and weather values stay visible, the city is hidden.` at 2×1, `Only icons and the main weather value stay visible.` at 1×1.
- Verified by: unit tests of `src/sizeForAll.js`; E2E `dg-111-size-for-all.mjs` for (a), (e), (g) and (i)

### AS-SFA-07 More than one screen, and a narrow window
- Given: 24 links at 1×1 with the three system tiles before them, the weather tiles hidden; windows 1280×800 and 768×1024.
- When: the dialog is open and the sizes are chosen; the window is resized from 1280 to 768px and back.
- Then: `The page will scroll.` is there only at 2×2, in both windows (10 rows with R = 9, 14 rows with R = 12); the sentence about the narrow window is there only with C < 12; both follow the resize, and the cells of the picture take the size of the cells of the window. The resize announces nothing. After `Change sizes` at 2×2 the bottom of the last tile is below the window, at the other sizes it is inside.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-08 Nothing to change
- Given: 2×1 was applied in this window.
- When: the dialog is opened again, and another size and then 2×1 are chosen; then one tile is dragged away and the dialog is opened again.
- Then: at 2×1 the only text is `All links and weather tiles are already 2×1, in one compact block.` and `Change sizes` is disabled; at another size it is enabled. The picture is there in both. After the drag, at 2×1, the caption has the sentence "only places", and is announced when 2×1 is chosen again after another size; `Change sizes` packs the grid, the strip says `Grid tidied.` and the focus is on `Size for all…`; `Undo` in it brings the dragged tile back to its place, with the focus on `Size for all…` again; refused after a change in another tab, it has the text of `docs/tidy-up.md`. `Tidy up` pressed right after a change of sizes says `The grid is already tidy.` by the rules of that spec.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-09 Undo
- Given: a messy grid of mixed sizes, one row offset held after a drop; 2×2 was applied.
- When: `Undo` is pressed; in another profile the window is narrowed to 500px before it.
- Then: every stored `grid` is the one from before, size included; in the first case every tile stands on the same pixel as before; one write; the strip is gone, the focus is on `Size for all…`; `Previous grid restored.` is announced once.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-10 Undo keeps what is not the grid
- Given: 1×2 was applied; before `Undo` a second tab renames a link and chooses an alignment for it.
- When: `Undo` in the first tab.
- Then: the sizes and the places are back; the new name and the alignment chosen after the change are kept.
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
- Given: three links at 2×1: one with no chosen alignment, one with a chosen left, one with a chosen right; a weather tile at 2×1 with a chosen left and one without a choice.
- When: the dialog is open at each size; 1×2 is applied, then 1×1, then 2×1.
- Then: at 1×2 and 2×1 the tiles without a choice are centered, those with a left or a right stand there, on the grid and in the picture; at 1×1 all are centered; at the last 2×1 every tile looks as at the start. The stored alignment of every tile, also a missing one, is as before after each step.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-14 A failed and a slow write
- Given: a storage that rejects one write; a storage that answers after 12 seconds.
- When: `Change sizes`; `Undo`.
- Then: a rejected change closes the dialog, the grid is as before, the chip has the existing message, there is no strip, the focus is on `Size for all…`, a second try works; a rejected `Undo` brings the strip back with `Couldn't undo — Chrome Sync may be full, offline or unavailable.` During a slow write the dialog is `aria-busy` and neither its buttons, nor its options, nor Escape, nor the backdrop do anything; the size that is written is the one that was marked at the press. When the slow change succeeds, the dialog closes and the strip `Sizes changed.` with `Undo` stays 10 full seconds from the moment it appears. After a press on `Undo` over the slow storage the strip goes at once; after 12 seconds every stored `grid` is the one from before, the focus is on `Size for all…` and `Previous grid restored.` is announced once. The time is driven by the page's clock.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-15 Another tab changed the grid
- Given: a tab in edit mode with the dialog open at 2×1; in a second tab (a) a link was added, (b) 2×1 was applied, (c) the last links and weather tiles were taken off the grid. In (b) the first tab has confirmed `Tidy up` before, and its strip is still shown when the dialog opens.
- When: the first tab presses `Change sizes`.
- Then: (a) the new link is in the block at 2×1; (b) nothing is written, the chip says `All links and weather tiles are already 2×1.`, the strip is over; (c) the dialog closes, nothing is written, the tab shows the grid without them and the chip says `There are no links or weather tiles on the grid.`
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-16 Hidden weather, no city, nothing to resize
- Given: (a) Precipitation hidden at 2×1; (b) no city; (c) no links and all weather tiles hidden.
- When: 2×2 is applied; in (a) the hidden tile is then restored, in (b) a city is chosen, in (c) the button is only pressed.
- Then: (a) the restored tile is 2×1, at a place by the rule of a new tile; (b) the weather tiles appear at 2×2 in the reserved cells and no tile moves; (c) no dialog, the chip has the text of Texts, the focus stays.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-17 Narrow and low windows
- Given: 500×800, 360×740, 320×568, 1280×600, 1280×320 and 320×320, browser font 16 and 24px, a grid taller than the window.
- When: edit mode is on, the dialog is open at each size, the strip is shown.
- Then: the panel (two lines at 320px with font 24), the strip and the dialog are whole inside the window; no text is cut, `Change sizes` in two lines included (Accepted exceptions); nothing scrolls sideways; the dialog opens at its title, both buttons are in view, and the whole caption can be scrolled into view above them; at font 16 the options are whole above the buttons without scrolling, also in 1280×320 and 320×320, where the picture shows one row; the tiles of the picture stay inside its frame at both sides; the last row of tiles can be scrolled clear of the panel and the strip. In 1280×600 with `Edit grid` where the panel comes, entering edit mode scrolls the page until the tile is whole above it.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-18 Keyboard only
- Given: edit mode entered with Enter on `Edit grid`.
- When: Tab past the last tile to `Tidy up` and `Size for all…`; Enter; the arrow keys choose a size; Enter on the option; Tab, Tab, Enter; Tab to `Undo`, Enter; then Escape on `Size for all…`.
- Then: the ring is seen at every stop; Enter on the option changes nothing; every other step works; from `Size for all…` Tab leads to `Undo`; Escape leaves edit mode and the focus is on `Edit grid`.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-19 Quick and repeated presses
- Given: a messy grid in 1280×800 and in 320×300, where the dialog lies over the panel.
- When: a double click on `Size for all…`; a double click on `Change sizes`; more than 300ms after the dialog opened, two clicks on two different options one right after the other.
- Then: the first only opens the dialog, and the marked size is still the first one; the second writes once and opens nothing; the third leaves the last chosen size marked, with its own caption and with the picture at that size.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-20 Many links
- Given: 200 links at 1×1 and the default tiles.
- When: 2×2 is applied, then `Undo`.
- Then: a block 12 columns wide, the page at its top; the storage holds every tile at its new size; `Undo` brings every cell and size back.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-21 Both themes, more contrast, forced colors
- Given: light and dark theme; `prefers-contrast: more`; forced colors.
- When: the panel and the dialog are shown, the disabled `Change sizes` too.
- Then: text holds 4.5:1, in the picture too where the fade does not cover it, and the ring 3:1; the picture has the ground and the tile colours of the theme; in forced colors the panel, every button and every tile of the picture have a visible edge and the marked size is told from the others.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-22 The first run
- Given: a new profile.
- When: the first-run wizard is shown, then finished.
- Then: the panel is not there under the wizard; at the first entry into edit mode it has both buttons, and the dialog opens on the grid the wizard has made.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-23 The package
- Given: the built package.
- When: its size is measured.
- Then: one file more than the `main` last merged into the branch (with run №75 in it), at most 6000 bytes more, and not above the limit in force.
- Verified by: unit test `test/buildZip.test.js` for the files and the limit; the 6000 bytes are measured once, on the final head, and written into the pull request

### AS-SFA-24 The picture
- Given: (a) links with an image, an emoji, a letter, a manual colour, no colour, with `On tile` partly off, and weather tiles, of mixed sizes, with a city; (b) one link; (c) 200 links and the weather tiles; (d) no city; (e) all weather hidden; (f) only weather tiles; (g) a waiting and a failed forecast.
- When: the dialog is open and the four sizes are chosen.
- Then: (a) every tile of the picture has the size of a cell of the grid times the marked size, and the text, icon, colours and alignment of its tile, compared after `Change sizes` with the tile on the grid; the order is that of decision 4; (b) the tile stands in the middle; (c) 12 tiles, weather at the 2nd, 5th and 9th place; (d) one `Set a city`; (e) only links; (f) only weather; (g) the tiles show the state the grid shows. No system tile and no remove button is in it.
- Verified by: unit tests of `src/sizeForAll.js` for the choice and the order; E2E `dg-111-size-for-all.mjs`

### AS-SFA-25 Movement
- Given: motion allowed; in another profile `prefers-reduced-motion: reduce`.
- When: the dialog opens; another size is chosen; one more is chosen before the first movement has ended.
- Then: at the opening nothing moves; at a choice the tiles go from their old boxes to the new ones, are between them on the way, and stand exactly in the new ones at the end; the second choice starts from where they are and ends at its own places; the nodes of the tiles and the images of the icons are the same ones. With reduced motion the tiles stand in their new boxes in the first frame and nothing runs. The time is driven by the page's animations, not by a wait.
- Verified by: E2E `dg-111-size-for-all.mjs`

### AS-SFA-26 Only a picture
- Given: links with a site icon, with an own image served with `no-store`, and with an image that never comes; a city and weather.
- When: the dialog opens, the four sizes are chosen, tiles of the picture are pressed and hovered, Tab goes round the dialog.
- Then: no request leaves the page and none is made for an icon; the image that has not come is a letter. The presses do nothing: no page opens, no form opens, the size stays, the dialog stays; no tooltip, no hover look. No tile of the picture gets the focus or is in the accessibility tree; the page has no id twice, and every tile of the grid is found once by its data.
- Verified by: E2E `dg-111-size-for-all.mjs`

### Covered by unit tests only
For random grids, windows and sizes: every resizable tile has the chosen size and every system tile 1×1; none overlap; the resizable tiles keep the order they were shown in; the second application changes nothing and the grid is tidy. Each combination of shown and hidden parts gives the sentence of Texts.

## Affected earlier scenarios

Tried with the prototype on 2026-12-25; the full set runs before the merge.

- `dg-104` counts one button in the panel and takes `#grid-actions button` for both the button and `Tidy up`: g1, g17 (one more stop of Tab before `Undo`), g23. The wider panel covers the `Add` tile that g5 drags, and at 320×300 the second click of g18 falls on `Cancel` of the dialog, not on `Tidy up`: the dialog stays open there too.
- `dg-95` (AS-BC-12) presses the page 90px left of the middle, "beside the panel": that place is now on the panel, which takes 129px to each side.
- `dg-97b` g12 looks at a tile in the last cell at 320px in edit mode without scrolling to the end: the panel covers it.
- `dg-100` g14 compares the sample page with the source: the page is built again.
- Green without a change: `dg-03`, `23`, `32`, `41`, `44`, `54`, `55`, `64`, `66`, `86`, `87`, `95b`, `96`, `101`, `105`, `107`.
- `dg-109` of run №74 takes the kinds of dialogs from the code: the new kind needs an opener there, and nothing else changes: the dialog adds no place that makes a window title or a `role="dialog"`. Tried with the prototype and such an opener: the scenario is green.
- `dg-97` counts the files of the package and lists the modules added since: one more, `src/sizeForAll.js`.
- `dg-22` steps from the first link with Tab and wants two tiles on the way: the second button of the panel is one more stop, so it takes two steps more.
- `dg-98b` g22 names the custom properties that `prefers-contrast: more` changes: one more, `--stage-image`.
- The sample page and `docs/design-system.md` get the dialog with its picture, the second button and the two new tokens (the ground and the fade of the picture).
- The unit tests that pin the source of `createFavoriteTile`, of the opening of the dialogs and of the write of Tidy up get the new lines.

No expectation is weakened: a changed one is replaced by the number of this spec.

## Review focus

- **Scenarios and states:** the order is read before the sizes change; Undo after two actions in a row; what the caption says against what then happens, for each conditional sentence; a tile in the picture against the same tile on the grid after `Change sizes`; a write after another tab has changed the grid.
- **Visual and layout:** the picture at the four sizes, with few and with many tiles, in both themes; the cut last row under the fade; the movement; the card that keeps its height, with the empty room above the buttons; the low window; the panel with two buttons in narrow windows and with a 24px font; the empty cell beside a system tile on the grid.
- **Accessibility and texts:** what a person who does not see the picture learns from the caption and the announcements; the focus at the opening and after every way out; the disabled `Change sizes` with its reason.

## Accepted exceptions

- **An empty cell inside the block (K9).** The three system tiles are one column wide and stay between tiles two columns wide, so at 2×1 and 2×2 cells beside them usually stay empty, unless the system tiles are the last ones. In the packings of Measured it was one cell at 2×1 and up to five at 2×2; that is not a limit, another order can leave a few more. Filling them would mean breaking the order.
- **The picture is a sample, not a plan of the result.** It has up to 12 tiles in rows of four, the weather brought forward and no system tiles; the block on the grid is wider and may have empty cells. It answers "how will my tiles look", and `Undo` answers the rest.
- **The caption does not promise that hidden text comes back** (R4), and does not name the second line of Precipitation and Air quality, which goes at 1×1. Nothing is deleted, and both are there again at a larger size.
- **The caption does not say that the tiles change places when sizes change** (R4). `The order stays` says that nothing is mixed up; the block itself is seen after the press, and `Undo` brings the places back.
- **`Size for all tiles` is said though the system tiles and the hidden weather tiles keep their size.** Kier saw this title in the draft; the system tiles have no size to choose, and the caption that nothing changes speaks of links and weather tiles.
- **`Change sizes` keeps its label when only places would change.** The sentence above it says so.
- **`Hidden` is said when one tile loses a part,** also when another tile keeps it: at 2×1 a link without a name shows its address.
- **Room above the buttons (R3).** With a long caption at one size the others leave an empty strip in the card.
- **A link that Chrome Sync has not brought yet** is not resized: it comes later with its old size and takes the nearest free place (`docs/late-links.md`). A tile added or restored later has its own size too. This is an action done once, not a mode.
- **Without a city** the cells reserved for the weather tiles look like a gap in the block, a larger one at larger sizes, until a city is chosen.
- **A different window, a different block,** as in `docs/tidy-up.md`. "Already 2×1, in one compact block" is said about the present window.
- **`Change sizes` takes two lines where it is wider than its half of the footer,** by the rule of the footer (`docs/design-system.md`, which gets the words that this may happen at the default font too): the halves stay equal and nothing is cut. At font 16 that is in windows of 320 and 360px, and both buttons are 40px high; from 400px it is one line. At font 20 it is in windows of 320, 360 and 400px, one line from 420px, and in two lines the button is 44px high beside a `Cancel` of 40px; at font 24 it takes two lines in every window and is about 52px high. The label is not shortened: `Change` alone does not say what changes.
- **A browser font above 150%** (24px). At 32px in a window 320px wide the word `Change` is a little wider than its button, and the last option of the size is cut at its end, as the segmented choices of the other dialogs do at that font (`docs/design-system.md`, the exceptions). The picture, the title, the caption and both buttons are in place, and nothing scrolls sideways.
- **A press on the picture takes the focus from the option,** as a press on any text of a dialog does. The dialog stays, and Tab brings the focus back to the marked option.

## Non-goals

- A size for a part of the tiles, or one for the links and another for the weather tiles.
- A default size for links added later.
- An exact preview of the result, in the picture or on the grid behind the dialog.
- Tiles of the picture that react to a press or a hover.
- A change of the alignment, of `On tile` or of the city label of all tiles.
- Moving or growing the tiles of the grid itself with an animation.
- A redo, or Undo of more than one step.
- New pictures for the store.
