# Text alignment in a tile: left, center, right

## Status

`implemented`

> **Amended by `docs/confirmations.md`** (run 89): the sign in the corner is only on a tile with old data; without data `Retry` stands where the value of the tile would stand.

> **Amended by `docs/link-window.md`**: the row `Alignment` of the link windows stands in the step `Size and text`; at 1×1 it is dimmed and says why.

> **Amended by `docs/weather-window.md`** (run 88): decision 3 and K7, only for `Edit weather`: `Alignment` is a switch under its label, dimmed at 1×1 and without a city; `Save` does not wait for a change.

Run №75 (`tile-text-align`), idea 1. The section "The rule of the stored alignment" is owned by this spec; `docs/size-for-all.md` (run №76) refers to it.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One optional field is added to a link item and to a weather item; an item without it is valid.

Written on `main` at `2ec0a89` and checked again on `97aab46`, with run №74 (`title-group-spacing`, `docs/title-group-spacing.md`) merged: it changed the distances under the titles of the windows that have a subtitle and in `Settings`; the three forms of this spec are as they were.

**The look of 2×1 and 2×2 links changes for everyone** (K13): they are centered now, the icon together with the text. This is the decision, not a regression.

Amends:
- `docs/link-tile-polish.md`: decision 2 and AS-LP-03, the text of a 2×2 link is no longer at the left.
- `docs/tile-size-1x2.md`: a 1×2 link and a 1×2 weather tile are centered by default, no longer always.
- `docs/tile-size-1x2.md` (decision 7) and `docs/weather-tile-retry.md` (decision 2): the retry sign in the right upper corner, and `docs/visual-language-moments.md` (decision 3): the small ring in its place. At `Right` in a 1×2 and a 2×2 tile they are in the left upper corner (R1).
- `docs/tile-text-options.md`: decision 3 (a tile with no text: the icon is centered by default, no longer always), decision 4 (the rows of the link form) and decision 5 (the rows of Edit weather, what enables `Save`).
- `docs/design-system.md`: the radio groups, the rows of the two dialogs, the text of a tile, the corner sign of a weather tile.
- `docs/privacy.md` and `docs/architecture.md`: the list of what an item stores.

Related code: `createFavoriteTile`, `createWeatherMetricTile`, `createFavoriteForm`, `readFavoriteFormPayload`, `buildDialogContent` (`src/newtab.js`), `src/newtab.css`, `src/widgetsShared.js`, `src/widgetsStore.js`, `src/widgetsService.js`.

## Problem

The place of the content in a tile is fixed and differs from tile to tile: a 2×1 link is at the left, a 2×2 link has its text at the left under a centered icon, a 1×2 link and weather are centered. A person who wants another place cannot have it.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | Links and weather tiles have the setting; system tiles do not. | the rule, 1 |
| K2 | 2026-12-06 | ~~Only the text moves; the icon and the glyph stay.~~ Cancelled by K13. | |
| K3 | 2026-12-06 | The setting belongs to one tile, not to the whole grid. | the rule, 1 |
| K4 | 2026-12-06 | ~~By default a tile looks as it does today.~~ Cancelled by K13. | |
| K5 | 2026-12-06 | ~~The text of a 2×1 link moves inside the space right of the icon.~~ Cancelled by K13. | |
| K6 | 2026-12-06 | ~~In a weather tile only the values and the city line move.~~ Cancelled by K13. That `Center` does not differ from today by a pixel still holds for weather. | decision 2 |
| K7 | 2026-12-06 | The row is in the form at every size. | decision 3 |
| K8 | 2026-12-06 | Left, center and right are literal. Right-to-left writing is out. | non-goals |
| K9 | 2026-12-24 | ~~The default of a 1×2 link is center, of the other links left.~~ Replaced by K13: center everywhere. | |
| K10 | 2026-12-24 | In a 2×1 weather tile the glyph and the number move together. Now a part of K13. | decision 2 |
| K11 | 2026-12-24 | A 1×1 tile is always centered. The row is there and the choice is kept for a larger size. | the rule, 4 |
| K12 | 2026-12-24 | The row is named `Alignment`, has `Left`, `Center`, `Right`, and is the last row of the form. | decision 3 |
| K13 | 2026-12-24 | One rule for all: the icon moves together with the text, and the default is center. In his words (translated): "Let it move together with the text. I suggest one rule for all. Then by default we simply make it centered." | the rule, 2; decisions 1 and 2 |

**Rulings** (chosen by the author, not said by Kier):
- R1. At `Right` the corner sign of a 1×2 and a 2×2 weather tile (retry, or the small ring) stands in the left upper corner (decision 2). The glyph comes to the right one, and they would overlap in the smallest cell.
- R2. Not only the boxes but what is drawn stands on one line: the empty margin inside a weather glyph is taken off (decision 2).

## The rule of the stored alignment

1. **The field.** A link item and a `weather-metric` item may carry `textAlign`. System tiles never carry it. The values are `"left"`, `"center"` and `"right"`; any other value makes the item malformed, as for every optional field.
2. **No field means center.** This is the one default, for both kinds and every size. It does not depend on the size, so no change of size changes the alignment, chosen or not.
3. **Only left and right are written.** Saving `Center` removes the field. The page never writes `"center"`; an item that holds it is valid and is drawn as one without the field.
4. **At 1×1 the tile is drawn centered** whatever is stored. The stored value stays and is seen when the tile gets a larger size.
5. **Only a change is sent.** A form sends the alignment when it differs from what the form opened with, else the stored value (or its absence) stays as it is, also when another tab has changed it meanwhile.
6. **Who writes it.** Only the link form and Edit weather. Every other write (move, a change of size, Tidy up, Undo, hide and restore of a weather tile, late colour, a change of size of all tiles) carries the field over untouched and never adds, changes or removes it.

## Decisions

1. **A link tile.** The icon, the name and the address are one group and stand at one side together.

   | Size | `Left` and `Right` | `Center` (the default) |
   |------|--------------------|------------------------|
   | 1×1 | as `Center` | as today |
   | 2×1 | the icon and the line stand at the chosen edge as a pair, 12px from it; the 8px between them do not change | the pair is in the middle of the tile. **New look** |
   | 1×2 | the icon and every line stand 6px from the chosen edge (3px in the smallest cell, 56px) | as today |
   | 2×2 | the icon and every line stand 12px from the chosen edge | the icon as today, the lines centered under it. **New look** |

   - Only the horizontal place changes. The vertical places, the sizes, the wrapping, the ellipsis and the number of lines are those of today at every alignment.
   - A name of several lines that is cut ends with a whole ellipsis at every alignment, except at 1×2 and `Center`, where the tile is as today. The browser adds the ellipsis after it has aligned the line, so at `Right`, and in a 2×2 tile at `Center`, the last line of a cut name keeps room for it and may end a few pixels before the edge, as the address does when it is cut. A name that fits has no such room, at every zoom of the browser.
   - A name that does not fit a 2×1 tile fills it: the pair reaches both margins of 12px, the name ends with an ellipsis, and the tile looks as today at every alignment.
   - The distances are those of the box of the icon (28, 32 or 40px). An emoji or a picture that is not square is smaller than its box, and what is drawn then stands further in, as today.
   - A tile that draws no text (both `On tile` switches off) is a group of one icon: it follows the same table, and is centered by default as today.

2. **A weather tile.** The glyph, the values and the city line are one group and stand at one side together.

   | Size | `Left` and `Right` | `Center` (the default) |
   |------|--------------------|------------------------|
   | 1×1 | as `Center` | as today |
   | 2×1 | the glyph and the values stand at the chosen edge as a pair, 10px from it, counted to the box of the glyph (the empty margin of the drawing stays); the distance between them does not change | as today |
   | 1×2 | the glyph, the value, the second value and the lines of the city stand 8px from the chosen edge | as today |
   | 2×2 | the glyph, the values and the city line stand 10px from the chosen edge | as today |

   - At 1×2 the width in which the second value wraps is that of today: at `Left` and `Right` the values move, they do not get narrower. At every size the number of lines and the vertical places are those of `Center`, for every value.
   - `Center` has no style rule of its own: the tile is drawn by the rules it has today.
   - At 1×2 and 2×2 the outer edge of the strokes of the glyph stands on the line of the text within 1px, at both edges: the drawings have empty margins of different width, and they do not count.
   - A tile with a 1px border (a stale value) has these distances counted from inside the border, so 1px more.
   - A ring that stands in for the value while it loads stands where the value will.
   - The corner sign (retry, or the small ring) is in the right upper corner as today. At `Right` in a 1×2 and a 2×2 tile it is in the left upper corner, at the same distances. It never touches the glyph or the value.
   - A tile drawn outside the grid (the picture of `docs/size-for-all.md`) looks the same: these rules, and those of decision 1, depend on the tile alone, not on the grid around it or on the id of the tile.
   - The city line keeps its ellipsis, and it is whole at `Left` and `Right`: a cut city of two lines (1×2) follows the rule for a cut name in decision 1. A city that fills the line looks the same at every alignment.
   - The number is always whole. The end of the longest air quality unit is cut in the smallest cells (see Measured).
   - The accessible name and the description of the tile do not change.
   - The tile `Set a city` (weather without a city) looks the same at every alignment. The choice made in its form is kept and shows when there is a city.

3. **The row in the form.** `Alignment`, a radio group `Left` / `Center` / `Right`, made of the same parts as `Size` (`createFormRow`, `createSegmentedControl`). It is the last row:
   - `Add link`, `Edit link`: after `On tile`.
   - `Edit weather`: after `Size`.

   It is there at every size and also when the tile draws no text, and it is never disabled. The mark is on the stored alignment, or on `Center`. A change of `Size` or of `On tile` does not move it, and a press on the marked option means nothing. `createSizeControl` is not changed.

   `Alignment` is one long word: from a browser font of 28px up it is wider than the 100px column of the labels. The label then takes the width of the word and its control starts further right (6px at 28px, 21px at 32px), so the word never runs under the control. The other labels stay in the column.

4. **Save.**
   - `Add link` and `Edit link` send the alignment only when it differs from what the form opened with (`Center` in `Add link`).
   - `Edit weather`: `Save` is enabled when the size, the city label or the alignment differs from what the window opened with. Only what differs is sent.
   - A value outside the three is refused by the service with `Choose how the text of the tile is aligned`; the page never sends one.
   - The alignment does not take part in the layout: Save with a new alignment moves no tile.

5. **The wizard and new weather tiles** do not ask and store nothing about the alignment: they are centered.

## Texts

`Alignment`, `Left`, `Center`, `Right`, visible in `Add link`, `Edit link` and `Edit weather`. `Alignment` is also the accessible name of the group. The error text of decision 4 is not reachable from the page.

## Measured

A prototype of this spec in Chromium on `2ec0a89`. On `97aab46` it applies without a change, and the archive, the heights of the windows and the first item below were measured again: the same differences.

- **What must not change.** A grid with the four weather tiles, 1×1 and 1×2 links and 2×1 links with a line that fills them, no alignment stored, 1280×800, 500×800 and 320×600 (cells 72, 64 and 56px), light and dark: 0 pixels differ from `2ec0a89` in all six pairs.
- **Vertical places.** The top and the height of every icon, glyph and line in nine tiles of all sizes at 1280×800: the same as in `2ec0a89` at no field, `left` and `right`.
- **The new default.** In a column of 2×1 links the icons no longer stand under each other: their left edge is where the length of the name puts it (12px for a name that fills the tile, 37px for `GitHub`, more for a shorter one).
- **Archive.** `97aab46`: 272 970 bytes; prototype: 274 062. **+1 092 bytes**, no new files. The share of the run is **up to 2 000 bytes** of the limit of 300 000 (raised by run №74): the prototype and a reserve for what the reviews add.
- **Height of the windows**, px:

  | Window | 1280×800 | 500×800 | 1280×600 | 320×600 (the label stands above) |
  |---|---|---|---|---|
  | Edit weather | 316 to 376 | 316 to 376 | 316 to 376 | 391 to 476 |
  | Edit link | 519 to 579 | 519 to 579 | 519 to 577, the window is 568 and scrolls | 684 to 769, scrolled before too |
  | Edit link, Emoji and Manual color | 662 to 722 | 662 to 722 | 660 to 720, scrolled before too | 894 to 979, scrolled before too |

  The row is 60px high, 85px where the label stands above the control. `Alignment` in one line is 61px wide at a browser font of 16px, 91 at 24, 106 at 28 and 121 at 32, in a column of 100. With the rule of decision 3 the label and its control do not overlap and no option of the row is cut at 16, 20, 24, 28 and 32px, in windows 1280, 801, 500 and 320px wide.
- **Weather values**, `-12°`, `100%` with `15:00`, `500` with `350.5 PM2.5`, `11`, each alignment, each size, cells 72, 64 and 56px. Everything fits its tile except the unit of the air quality value: at 2×2 it is cut by 4px at 64px and 18px at 56px at `Left`, by 0 and 8px at `Right` and at `Center`, as today; at 2×1 by 11px at 56px at every alignment, as today (the box of the values cuts it, 1px is outside the tile). A stale tile adds its 1px of border. The corner sign overlaps neither the value nor the glyph.
- **The retry sign.** 576 stale weather tiles: every size and alignment, usual and largest values, windows 1280, 500 and 320 wide (cells 72, 64, 56px), root font 16 and 24px. The sign is inside its tile, the point of its center belongs to the tile, and it overlaps nothing. At `Right` the least gap to the value is 9.5, 5.9 and 3.3px at 2×1 (the group ends at the right edge, the sign stands above it), 26px at 1×2 and 2×2, where the sign is at the left; the glyph is 13px away or more in tiles higher or wider than 1×1. The root font changes nothing: the tiles are in pixels.
- **Edit mode.** The round remove button covers a corner of the glyph of a 1×2 weather tile at `Left`: up to 4.7px of it in cells of 72 and 64px, 7.5px at 56px. It covers no other icon or glyph that it does not cover today. It never meets the retry sign or the small ring: a tile has neither in edit mode (576 stale tiles checked, no sign), and outside edit mode there is no remove button.
- **Storage.** `"textAlign":"right"` adds 20 bytes to an item. The longest possible link (a manual colour with its `manualColor`) was 6 978 bytes, now 6 998 of the 8 192 allowed for one key.

## Acceptance scenarios

All widths are of the window; light and dark theme where a look is checked. "The edge" is the distance of decisions 1 and 2.

### AS-TTA-01 What looks as before
- Given: a grid with no `textAlign`: weather tiles at the four sizes; links at 1×1 and 1×2; a 2×1 link whose name fills the tile; links of all sizes with both `On tile` switches off; 1280×800, 500×800 and 320×600.
- When: the page is opened with the build before the change and with this one.
- Then: the grid is the same pixel by pixel.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-02 A link, three alignments
- Given: links at 2×1, 1×2 and 2×2 with a short name and the address (a 2×1 tile draws only the name), without the field and stored with `left`, `center` and `right`.
- When: the page is opened at 1280, 500 and 320px.
- Then: at `left` and `right` the icon and every drawn line stand at the edge (±1px); at 2×1 the pair does, and the distance inside it is 8px at all three. Without the field the group is in the middle of the tile (±1px), and `center` is the same pixel by pixel. The vertical places are those of the build before the change.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-03 A long name, one line, no text
- Given: 2×1, 1×2 and 2×2 with a name of 100 characters; a link with only the name; a link with only the address; a link with both switches off; a 1×1 link. Each with `left`, `right` and without the field.
- When: the page is opened.
- Then: the long name ends with a whole ellipsis (none of its dots is cut off; 1×2 without the field is as before) in as many lines as before, and nothing sticks out of the tile more than before; the 2×1 tile with it is the same at all three. A single line stands with its icon. The icon without text stands at the edge at 2×1, 1×2 and 2×2, and in the middle without the field. The 1×1 link is the same at all three, pixel by pixel.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-04 Weather, three alignments
- Given: the four weather tiles at the four sizes, the city shown and hidden, stored with `left`, `center` and `right`; the air quality at 1×2 with `8.4`, `12.3`, `55.5`, `99.9` and `350.5 PM2.5`; the same grid without a city.
- When: the page is opened at 1280, 500 and 320px.
- Then: the glyph, the values and the city line stand as the table of decision 2 says (the text ±1px; at 1×2 and 2×2 the outer edge of the strokes of the glyph within 1px of the line of the text, at 2×1 the box of the glyph, for each of the four glyphs). At 2×1 the distance inside the pair is the same at all three. `center` is the same as no field, pixel by pixel. The 1×1 tile is the same at all three, pixel by pixel. The vertical places and the number of lines do not change. Without a city `Set a city` is the same at all three, pixel by pixel.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-05 The largest values
- Given: `-12°`, `100%` with `15:00`, `500` with `350.5 PM2.5`, a long city name; cells 72, 64 and 56px; `left` and `right`.
- When: the page is opened.
- Then: every number is whole and inside the tile. Only the end of the unit of the air quality value may be cut, and by no more than in Measured.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-06 Weather states
- Given: weather tiles at the four sizes with `left`, `right` and without the field: no value yet and a request that does not answer; a stale value; a failed request with the retry sign; cells 72 and 56px.
- When: each state is on the screen, then the values arrive.
- Then: the large ring stands with the glyph at the chosen side (at 1×1 in the middle), where the value then appears. The corner sign is in the right upper corner; at `right` in 1×2 and 2×2 it is in the left one. It overlaps neither the glyph nor the value. A press on a tile with the retry sign asks again as before, also a press on the sign. In edit mode there is no corner sign, so the remove button at the left upper corner stands alone.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-07 The row
- Given: `Add link`, `Edit link` (with every icon and colour choice) and `Edit weather`.
- When: they are opened.
- Then: the last row is `Alignment` with `Left`, `Center`, `Right`. `Add link` and a tile without the field show `Center`, at every size and for both kinds. A tile with the field shows the stored value. The other rows, their order and their heights are as before.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-08 Choosing and saving
- Given: a 2×1 link without the field.
- When: the person chooses `Right` and saves; opens the form again; chooses `Center` and saves.
- Then: the icon and the name move at once after each Save, no other tile moves. The form shows `Right` the second time. The item holds `right`, then has no field. After a reload the tile looks the same.
- Verified by: E2E `dg-110-tile-text-align.mjs`, unit `test/widgetsService.test.js`

### AS-TTA-09 The size does not move the mark
- Given: a 2×1 link without the field, its form open; the same in `Add link`.
- When: the size is changed to 1×2, 2×2, 1×1 and 1×2, `On tile` is switched off and on, and the form is saved; the row is not touched.
- Then: the mark stays on `Center` all the time. The saved item has no `textAlign`, and the tile is centered.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-10 A choice survives the size
- Given: (a) a 2×1 link stored with `right`, the row not touched; (b) a 2×1 link without the field, `Left` chosen before the size; (c) a 2×1 link without the field, the marked `Center` clicked, then the mark moved with the arrow keys to `Right` and back.
- When: the size is changed to 1×2 and saved.
- Then: the mark stays where it was. Stored: `right`, `left`, no field; the 1×2 tile is drawn so.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-11 Other ways to change a tile
- Given: a link and a weather tile with `right`, and the same without the field.
- When: they are dragged to another place, given every size in the form, tidied up, the change is undone; the weather tile is hidden and brought back; the name of the link is edited; a link with `Auto` colour gets its colour late.
- Then: the stored value (or its absence) is the same after each step, and the tile is drawn by it at every size.
- Verified by: E2E `dg-110-tile-text-align.mjs`, unit `test/widgetsService.test.js`

### AS-TTA-12 Edit weather, Save
- Given: a weather tile without the field, its window open.
- When: nothing is changed; `Center` is clicked; `Left` is chosen; `Center` is chosen again; `Right` is chosen and saved. The window is opened again, `Center` is chosen and saved.
- Then: `Save` is disabled, disabled, enabled, disabled, enabled. The item gets `right` and nothing else changes in it; the second time the field is gone.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-13 Two tabs
- Given: two tabs, a form of the same tile open in the first.
- When: the second tab stores `right`; the first changes only the name (a link) or only the size (weather) and saves.
- Then: `right` is kept.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-14 A wrong value and a failed write
- Given: an item with `textAlign: "middle"`; and a write to the storage that fails.
- When: the page is opened; `Right` is chosen and saved.
- Then: the item is treated as any item with a malformed field: a link is not drawn and its key stays as it is; a weather tile comes back as a new one, its key written again without the field. After the failed write the window stays open with the usual error, the choice is still marked, the tile has not changed, and Save works when the storage does.
- Verified by: unit `test/widgetsStore.test.js`; E2E `dg-110-tile-text-align.mjs`

### AS-TTA-15 Keyboard and names
- Given: `Edit link` and `Edit weather`.
- When: they are walked with Tab, the arrows, Enter and Escape.
- Then: the row is one stop of Tab, after `On tile` (after `Size` in weather) and before `Cancel`. The arrows move the choice and wrap around. The group is a radio group named `Alignment`, the options are named `Left`, `Center`, `Right`. The focus ring, the size of the group and of its options (40px and 38px high) and the contrast are those of the `Size` row. Escape closes without saving, and the focus returns to the tile.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-16 Low and narrow windows, a large font
- Given: the three windows at 1280×600, 500×800 and 320×600, browser font 16, 24 and 32.
- When: they are opened and scrolled to the end.
- Then: every row can be reached, `Cancel` and `Save` stay in view as before, a focused option is not under the head or the foot. At 320px the label stands above the options. The label `Alignment` and its control do not overlap at any of the fonts, and none of the three options is cut. At 16 and 24 no text is cut and nothing scrolls sideways.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-17 Forced colors
- Given: forced colors, tiles and the row at the three alignments.
- When: they are looked at.
- Then: the icon, the text and the ring stand as in AS-TTA-02, AS-TTA-04 and AS-TTA-06, and the chosen option is told apart as in the `Size` row.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-18 First run and quick repeats
- Given: a clean profile.
- When: the wizard is finished; a link is added at 2×1 without touching the row; its form is opened, `Right` and `Left` are clicked quickly several times, and Save is pressed twice.
- Then: no item of the first run has the field, and all are centered. The added link is centered and has no field. After the double Save there is one write with the last choice.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-19 The budget
- Given: the longest link the service accepts, with `textAlign: "right"`.
- When: it is written.
- Then: it is at least 1 000 bytes under the limit of 8 192. The archive is not larger than 300 000 bytes.
- Verified by: unit `test/widgetsService.test.js`, `test/buildZip.test.js`

### AS-TTA-20 A choice at 1×1
- Given: a 1×1 weather tile and a 1×1 link without the field.
- When: `Right` is chosen in the form and saved; the size is then changed to 2×2, 2×1, 1×2 and 1×1 in the form.
- Then: the 1×1 tile does not change, the item holds `right`, and the form shows `Right` when it is opened again. At 2×2, 2×1 and 1×2 the whole group is at the right at once. Back at 1×1 the tile is centered and `right` is still stored.
- Verified by: E2E `dg-110-tile-text-align.mjs`

## Review focus

- A column of 2×1 links by default: the icons do not stand under each other (K13, accepted). Is it calm? Is a column with one chosen side calm?
- 1×1: a choice changes nothing on the tile (K11, accepted). Is the row still understood?
- 1×2 and 2×2 weather at `Left` and `Right`: glyph, number, second value and city on one line, for each of the four glyphs.
- The corner sign at the left when the tile is aligned right (R1), also while the page refreshes.
- Edit mode: the round remove button over the glyph of a 1×2 weather tile aligned left (accepted, Measured). A stale tile has no corner sign there, so at `Right` its left upper corner holds the remove button alone.
- `Edit link` in a window 600px high: it now scrolls.

## Accepted exceptions

1. The look of 2×1 and 2×2 links without a choice changes (K13). Who wants the old 2×1 look chooses `Left`; the old 2×2 look, a centered icon over text at the left, is gone.
2. In a column of centered 2×1 links the icons stand at different distances from the edge.
3. At 1×1 a choice changes nothing on the tile until it gets a larger size (K11).
4. `Edit link` scrolls in a window 600px high, where it did not.
5. A group that fills its tile looks the same at every alignment, and at 320px so does the address of most 1×2 links.
6. The end of the longest air quality unit is cut in cells of 64 and 56px (Measured).
7. In edit mode the round remove button covers a corner of the glyph of a 1×2 weather tile at `Left`. The vertical places do not change (K13), and the glyph is whole again when edit mode ends.
8. In a window where the dialog leaves no room for the `Link` field and the error together above the buttons, the error is shown and the field may be scrolled out (the low-window rule of `docs/layers-low-window.md`, decision 6; accepted exception 9 of `docs/tile-text-options.md`). It was so at 320×600; now it is so at 320×640 too, and at 320×730 both are in view.

## Non-goals

- Vertical alignment; moving the icon or the text apart from each other.
- One alignment for all tiles; a default in Settings.
- System tiles.
- Right-to-left writing.
- `createSizeControl` and the size of all tiles at once (run №76).
- A preview of the tile in the form (idea 7).
