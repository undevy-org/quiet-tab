# Text alignment in a tile: left, center, right

## Status

`draft`

Run №75 (`tile-text-align`), idea 1. The section "The rule of the stored alignment" is owned by this spec; `docs/size-for-all.md` (run №76) refers to it.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One optional field is added to a link item and to a weather item; an item without it is valid.

Written on `main` at `2ec0a89`. Run №74 (`title-group-spacing`, `docs/title-group-spacing.md`) is merged before this one: it changes the distances under the titles of the windows, not the forms.

Amends:
- `docs/tile-size-1x2.md`: the text of a 1×2 link is centered by default, no longer always.
- `docs/tile-text-options.md`: decision 4 (the rows of the link form) and decision 5 (the rows of Edit weather, what enables `Save`).
- `docs/design-system.md`: the radio groups, the rows of the two dialogs, the text of a tile.
- `docs/privacy.md` and `docs/architecture.md`: the list of what an item stores.

Related code: `createFavoriteTile`, `createWeatherMetricTile`, `createFavoriteForm`, `buildDialogContent` (`src/newtab.js`), `src/newtab.css`, `src/widgetsShared.js`, `src/widgetsStore.js`, `src/widgetsService.js`.

## Problem

The place of the text in a tile is fixed: a link is left, except 1×2, which is centered; weather is centered. A person who wants a tall link with its name on the left, or a weather number in line with the links beside it, cannot have it.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | Links and weather tiles have the setting; system tiles do not. | the rule, 1 |
| K2 | 2026-12-06 | Only the text moves; the icon and the glyph stay where they are. | decisions 1 and 2 |
| K3 | 2026-12-06 | The setting belongs to one tile, not to the whole grid. | the rule, 1 |
| K4 | 2026-12-06 | By default a tile looks as it does today. | the rule, 2 |
| K5 | 2026-12-06 | The text of a 2×1 link moves inside the space right of the icon. | decision 1 |
| K6 | 2026-12-06 | In a weather tile the values and the city line move. `Center` does not differ from today by a pixel. | decision 2 |
| K7 | 2026-12-06 | The row is in the form at every size. | decision 3 |
| K8 | 2026-12-06 | Left, center and right are literal. Right-to-left writing is out. | non-goals |
| K9 | 2026-12-24 | The default of a 1×2 link is center, and the form shows `Center` for it. | the rule, 2 |
| K10 | 2026-12-24 | In a 2×1 weather tile the glyph and the number move together: at the left edge, in the middle (as today) or at the right edge, always at the same distance from each other. This changes K2 and K6 for the 2×1 weather tile only; at the other sizes the glyph stays, and so does the icon of a 2×1 link. | decision 2 |
| K11 | 2026-12-24 | A 1×1 weather tile is always centered. The row is there and the choice is kept for a larger size (as K7 says of a 1×1 link). | decision 2 |
| K12 | 2026-12-24 | The row is named `Alignment`, has `Left`, `Center`, `Right`, and is the last row of the form. | decision 3 |

**Rulings** (chosen by the author, not said by Kier):
- R1. The choice is stored also when it equals the default (the rule, 3). The idea said "stored only when it differs". With that a 2×1 link on which the person chose `Left` would jump to the center when made 1×2.
- R2. A value that does not fit the tile starts at the left edge also at `Right` (decision 2): the number is worth more than its unit.

## The rule of the stored alignment

1. **The field.** A link item and a `weather-metric` item may carry `textAlign`: `"left"`, `"center"` or `"right"`. System tiles never carry it. Any other value makes the item malformed, as for every optional field.
2. **No field: the default.** The default is a function of the kind and the shown size of the tile, not a stored value:

   | Kind | 1×1 | 2×1 | 1×2 | 2×2 |
   |------|-----|-----|-----|-----|
   | link | left (no text is drawn) | left | center | left |
   | weather | center | center | center | center |

   A tile without the field follows this table at whatever size it has now. When its size changes, by any path, its text moves to the default of the new size.
3. **A choice is stored as chosen.** When the person chooses an alignment, the field is written with that value, also when it equals the default of the present size. From then on a change of size does not change the alignment. One exception, Edit weather: it writes the alignment only when it differs from what the window opened with. So a click on the option marked already, or a choice taken back before Save, writes nothing. The default of weather is center at every size, so the tile looks the same with the field and without it (decision 4).
4. **Not chosen, not written.** A form in which the alignment row was not used saves nothing about the alignment: a missing field stays missing, a stored one stays as it is.
5. **Who writes it.** Only the link form and Edit weather. Every other write (move, resize, Tidy up, Undo, hide and restore of a weather tile, late colour, a change of size of all tiles) carries the field over untouched and never adds, changes or removes it.
6. **One function answers "which alignment does this tile have".** It takes the item and a size and returns the stored value or the default. The tile and the form both ask it.

### The row of the form while the size changes

- The row shows the alignment the tile will have after Save with the size now chosen in the form.
- The tile has no stored alignment and the row was not used: a change of `Size` moves the mark in the row to the default of the new size (a link: `Left` at 1×1, 2×1 and 2×2, `Center` at 1×2).
- The alignment is stored, or the row was used in this form: the mark stays where it is, whatever size is chosen.
- "Used" means a click on an option of the row, also on the option that is marked already, or a move of the mark with the arrow keys. So a person who sees `Left` and wants it kept clicks it. Space on the marked option does nothing in the browser and does not count; by keyboard the same is done by moving the mark away and back.
- In Edit weather a click on the marked option is not a change: the exception of the rule, 3.

## Decisions

1. **A link tile.** The name and the address are aligned together, inside the box the text has today:

   | Size | The box of the text, from the left and the right edge of the tile |
   |------|------|
   | 2×1 | 48px (after the icon) and 12px |
   | 1×2 | 6px and 6px (3px and 3px in the smallest cell, 56px) |
   | 2×2 | 12px and 12px |

   The icon, the wrapping, the ellipsis and the number of lines do not change. A line that fills its box looks the same at every alignment. A tile without text (1×1, or both `On tile` switches off) looks the same at every alignment; the choice is kept for the day the text is back.

2. **A weather tile.** The values and the city line are aligned together.

   | Size | `Center` | `Left` and `Right` |
   |------|----------|--------------------|
   | 1×1 | as today | the same as `Center`: nothing moves |
   | 2×1 | as today: the glyph and the values are centered as a pair | the pair moves as a whole: at `Left` the glyph stands 10px from the left edge, at `Right` the values end 10px from the right edge; the distance between the glyph and the values is that of today |
   | 1×2 | as today | the value, the second value and the lines of the city stand 8px from the chosen edge; the glyph stays |
   | 2×2 | as today | the values and the city line stand 10px from the chosen edge; the glyph stays |

   - `Center` has no style rule of its own: the tile is drawn by the rules it has today.
   - A tile with a 1px border (a stale value) has these distances counted from inside the border, so 1px more.
   - At 1×1 the choice is stored and shows as soon as the tile gets a larger size.
   - A ring that stands in for the value while it loads stands where the value will.
   - The corner sign (retry, or the small ring) stays in the corner. The value does not touch it.
   - The city line keeps its ellipsis. A city that fills the line looks the same at every alignment.
   - Values wider than the tile: at `Left` and `Right` they start at the left (`safe` alignment), so what is cut is the end of the unit, never the number. This happens only with the longest air quality values in the smallest cells, where `Center` is cut today too (see Measured).
   - The accessible name and the description of the tile do not change.
   - The tile `Set a city` (weather without a city) looks the same at every alignment. The choice made in its form is kept and shows when there is a city.

3. **The row in the form.** `Alignment`, a radio group `Left` / `Center` / `Right`, made of the same parts as `Size` (`createFormRow`, `createSegmentedControl`). It is the last row:
   - `Add link`, `Edit link`: after `On tile`.
   - `Edit weather`: after `Size`.

   It is there at every size and also when the tile draws no text, and it is never disabled. `createSizeControl` is not changed. What the row shows is defined in "The row of the form while the size changes".

4. **Save.**
   - `Add link` and `Edit link` send the alignment only when the row was used in this form.
   - `Edit weather`: `Save` is enabled when the size, the city label or the alignment differs from what the window opened with. Only what differs is sent, so a tab opened earlier does not write back an alignment another tab has changed.
   - A value outside the three is refused by the service with `Choose how the text of the tile is aligned`; the page never sends one.
   - The alignment does not take part in the layout: Save with a new alignment moves no tile.

5. **The wizard and new weather tiles** do not ask and store nothing about the alignment.

## Texts

`Alignment`, `Left`, `Center`, `Right`, visible in `Add link`, `Edit link` and `Edit weather`. `Alignment` is also the accessible name of the group. The error text of decision 4 is not reachable from the page.

## Measured

A prototype of this spec in Chromium on `2ec0a89`.

- **Nothing chosen.** A grid with all four weather tiles and links at every size, 1280×800, 1100×700, 500×800 and 320×600 (cells 72, 72, 64 and 56px), light and dark: 0 pixels differ from `2ec0a89` in all eight pairs.
- **Archive.** `2ec0a89`: 272 790 bytes; prototype: 274 051. **+1 261 bytes**, no new files. The share of the run is **up to 2 000 bytes** of the limit of 300 000 (raised by run №74): the prototype and a reserve for what the reviews add.
- **Height of the windows**, px:

  | Window | 1280×800 | 500×800 | 1280×600 | 320×600 (the label stands above) |
  |---|---|---|---|---|
  | Edit weather | 316 to 376 | 316 to 376 | 316 to 376 | 391 to 476 |
  | Edit link | 519 to 579 | 519 to 579 | 519 to 577, the window is 568 and scrolls | 684 to 769, scrolled before too |
  | Edit link, Emoji and Manual color | 662 to 722 | 662 to 722 | 660 to 720, scrolled before too | 894 to 979, scrolled before too |

  The row is 60px high, 85px where the label stands above the control. `Alignment` fits the 100px column of the labels in one line.
- **Weather values**, `-12°`, `100%` with `15:00`, `500` with `350.5 PM2.5`, `11`, each alignment, each size, cells 72, 64 and 56px. Everything fits its side except the air quality value: at 2×2 its unit is cut by 4px at 64px and 18px at 56px at `Left`, by 0 and 8px at `Right`; at 2×1 it is cut by 1px at 56px, as `Center` is today. At 2×2 and 56px `Center` is cut by 8px today. The value and the retry sign never overlap.
- **Storage.** `"textAlign":"center"` adds 21 bytes to an item. The longest possible link was 6 958 bytes, now 6 979 of the 8 192 allowed for one key.

## Acceptance scenarios

All widths are of the window; light and dark theme where a look is checked.

### AS-TTA-01 Nothing chosen, nothing changed
- Given: a grid with links at 1×1, 2×1, 1×2 and 2×2, four weather tiles at the four sizes, no item with `textAlign`; 1280×800, 500×800 and 320×600.
- When: the page is opened with the build before the change and with this one.
- Then: the grid is the same pixel by pixel.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-02 A link, three alignments
- Given: links at 2×1, 1×2 and 2×2 with a short name and the address (a 2×1 tile draws only the name), stored with `left`, `center` and `right`.
- When: the page is opened at 1280, 500 and 320px.
- Then: the drawn lines stand at the left edge, in the middle or at the right edge of the box of decision 1 (±1px). The icon is at the same place at all three. Nothing sticks out of the tile more than before the change.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-03 A long name, one line, no text
- Given: the three sizes with a name of 100 characters; a link with only the name; a link with only the address; a link with both switches off; a 1×1 link. Each with `right`.
- When: the page is opened.
- Then: the long name ends with an ellipsis in as many lines as before. The single line stands at the right. The tiles without text look like the same tiles without the field, pixel by pixel.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-04 Weather, three alignments
- Given: the four weather tiles at the four sizes, the city shown and hidden, stored with `left`, `center` and `right`; the same grid without a city.
- When: the page is opened at 1280, 500 and 320px.
- Then: the values and the city line stand as the table of decision 2 says (±1px). `Center` is the same as no field, pixel by pixel. The 1×1 tile is the same at all three, pixel by pixel. The glyph is at the same place at 1×2 and 2×2; at 2×1 it moves with the values, and the distance between them is the same at all three. Without a city `Set a city` is the same at all three, pixel by pixel.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-05 The largest values
- Given: `-12°`, `100%` with `15:00`, `500` with `350.5 PM2.5`, a long city name; cells 72, 64 and 56px; `left` and `right`.
- When: the page is opened.
- Then: every number is whole and inside the tile. Only the end of the unit of the air quality value may be cut, and by no more than in Measured.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-06 Weather states
- Given: weather tiles with `left` and `right`: no value yet and a request that does not answer; a stale value; a failed request with the retry sign.
- When: each state is on the screen, then the values arrive.
- Then: the large ring stands at the chosen side, at 1×1 in the middle, where the value then appears; at 2×1 the glyph stands beside it. The corner sign is in the corner and does not overlap the value. A press on a tile with the retry sign asks again as before.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-07 The row
- Given: `Add link`, `Edit link` (with every icon and colour choice) and `Edit weather`.
- When: they are opened.
- Then: the last row is `Alignment` with `Left`, `Center`, `Right`. `Add link` shows `Left`. For a tile without the field the mark is on its default: `Center` for a 1×2 link and for every weather tile, else `Left`. For a tile with the field it is on the stored value. The other rows, their order and their heights are as before.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-08 Choosing and saving
- Given: a 2×1 link without the field.
- When: the person chooses `Right` and saves; opens the form again; chooses `Left` and saves.
- Then: the text moves at once after each Save, no other tile moves. The form shows `Right` the second time. The item holds `right`, then `left` (the field is not removed). After a reload the tile looks the same.
- Verified by: E2E `dg-110-tile-text-align.mjs`, unit `test/widgetsService.test.js`

### AS-TTA-09 The mark follows the size
- Given: a 2×1 link without the field, its form open; the same in `Add link`.
- When: the size is changed to 1×2, 2×2, 1×1 and 1×2, and saved; the row is not touched.
- Then: the mark goes `Center`, `Left`, `Left`, `Center`. The saved item has no `textAlign`, and the tile is centered.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-10 The mark stays
- Given: (a) a 2×1 link without the field, the person clicks `Left`, which is marked already; (b) the same, but the mark is moved with the arrow keys to `Center` and back; (c) a 2×1 link stored with `right`, the row not touched.
- When: the size is changed to 1×2 and saved.
- Then: the mark stays, and the tile keeps that alignment. Stored: `left`, `left`, `right`.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-11 Other ways to change a tile
- Given: a link and a weather tile with `right`, and the same without the field.
- When: they are moved, resized with the handle, tidied up, the change is undone; the weather tile is hidden and brought back; the name of the link is edited; a link with `Auto` colour gets its colour late.
- Then: the stored value (or its absence) is the same after each step. A link without the field that becomes 1×2 is centered, and left again at 2×1.
- Verified by: E2E `dg-110-tile-text-align.mjs`, unit `test/widgetsService.test.js`

### AS-TTA-12 Edit weather, Save
- Given: a weather tile without the field, its window open.
- When: nothing is changed; `Center` is clicked; `Left` is chosen; `Center` is chosen again; `Right` is chosen and saved.
- Then: `Save` is disabled, disabled, enabled, disabled, enabled. The item gets `right` and nothing else changes in it.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-13 Two tabs
- Given: two tabs, a form of the same tile open in the first.
- When: the second tab stores `right`; the first changes only the name (a link) or only the size (weather) and saves.
- Then: `right` is kept.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-14 A wrong value and a failed write
- Given: an item with `textAlign: "middle"`; and a write to the storage that fails.
- When: the page is opened; `Right` is chosen and saved.
- Then: the item is treated as any item with a malformed field. After the failed write the window stays open with the usual error, the choice is still marked, the tile has not changed, and Save works when the storage does.
- Verified by: unit `test/widgetsStore.test.js`; E2E `dg-110-tile-text-align.mjs`

### AS-TTA-15 Keyboard and names
- Given: `Edit link` and `Edit weather`.
- When: they are walked with Tab, the arrows, Enter and Escape.
- Then: the row is one stop of Tab, after `On tile` (after `Size` in weather) and before `Cancel`. The arrows move the choice and wrap around. The group is a radio group named `Alignment`, the options are named `Left`, `Center`, `Right`. The focus ring, the size of the options (40px high) and the contrast are those of the `Size` row. Escape closes without saving, and the focus returns to the tile.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-16 Low and narrow windows, a large font
- Given: the three windows at 1280×600, 500×800 and 320×600, browser font 16 and 24.
- When: they are opened and scrolled to the end.
- Then: every row can be reached, `Cancel` and `Save` stay in view as before, a focused option is not under the head or the foot. At 320px the label stands above the options. No text is cut and nothing scrolls sideways.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-17 Forced colors
- Given: forced colors, tiles and the row at the three alignments.
- When: they are looked at.
- Then: the text and the ring stand as in AS-TTA-02, AS-TTA-04 and AS-TTA-06, and the chosen option is told apart as in the `Size` row.
- Verified by: E2E `dg-110-tile-text-align.mjs`; design review

### AS-TTA-18 First run and quick repeats
- Given: a clean profile.
- When: the wizard is finished; a link is added at 1×2 without touching the row; its form is opened, `Right` and `Left` are clicked quickly several times, and Save is pressed twice.
- Then: no item of the first run has the field. The added link is centered and has no field. After the double Save there is one write with the last choice.
- Verified by: E2E `dg-110-tile-text-align.mjs`

### AS-TTA-19 The budget
- Given: the longest link the service accepts, with `textAlign: "center"`.
- When: it is written.
- Then: it is at least 1 000 bytes under the limit of 8 192. The archive is not larger than 300 000 bytes.
- Verified by: unit `test/widgetsService.test.js`, `test/buildZip.test.js`

### AS-TTA-20 A choice at 1×1
- Given: a 1×1 weather tile without the field.
- When: `Right` is chosen in Edit weather and saved; the size is then changed to 2×2, 2×1, 1×2 and 1×1, in the form and with the resize handle.
- Then: the 1×1 tile does not change, the item holds `right`, and the form shows `Right` when it is opened again. At 2×2 and 1×2 the text is at the right at once, at 2×1 the glyph and the value are. Back at 1×1 the tile is centered and `right` is still stored.
- Verified by: E2E `dg-110-tile-text-align.mjs`

## Review focus

- 2×1 weather at `Right`: the glyph and the number at the right edge beside a 2×1 link, whose icon stays at the left (K2, K5, K10). Is it calm?
- 1×1 weather: a choice changes nothing on the tile (K11, accepted). Is the row in Edit weather still understood?
- 1×2 and 2×2 weather with `Left` and `Right`: the number is off the axis of the glyph (K2). Is it calm enough next to centered tiles?
- 1×2 weather with a city in several lines.
- The mark that moves by itself when the size changes, and that stays after a click on the marked option: is it clear?
- `Edit link` in a window 600px high: it now scrolls.

## Accepted exceptions

1. With `Left` or `Right` the number of a 1×2 or 2×2 weather tile and the text of a 1×2 or 2×2 link are off the axis of the icon: only the text moves (K2).
2. At 2×1 the glyph of a weather tile moves with the values, while the icon of a 2×1 link stays at the left edge (K10, K5). At 1×1 a press on `Left` or `Right` in Edit weather changes nothing on the tile until it gets a larger size (K11).
3. There is no way back to "not chosen". A person who wants a 1×2 tile centered again chooses `Center`.
4. `Edit link` scrolls in a window 600px high, where it did not.
5. A long line that fills its box looks the same at every alignment, and at 320px so does the address of most 1×2 links.
6. The end of the longest air quality unit is cut in cells of 64 and 56px (Measured).

## Non-goals

- Moving the icon or the glyph; vertical alignment.
- One alignment for all tiles; a default in Settings.
- System tiles.
- Right-to-left writing.
- `createSizeControl` and the size of all tiles at once (run №76).
- A preview of the tile in the form (idea 7).
