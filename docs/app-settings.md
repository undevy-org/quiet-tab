# App settings: the settings window, a third system tile, About

## Status

`implemented`

> **Amended by `docs/app-theme.md`** (run 73): the window has two sections, `Appearance` (the theme) and then `About`; Tab has one stop more; a choice of the theme is the one thing the window writes.

> **Amended by `docs/title-group-spacing.md`** (run 74): the first section stands 20px under the title, as two sections do; the head keeps its height.

> **Amended by `docs/tile-groups.md`** (run 77): decision 1: the look of the three system tiles.

> **Amended by `docs/grid-backup.md`** (run 80): decision 7: a third section, `Backup`, between `Appearance` and `About`; Tab has two stops more.

Run №70 (`app-settings`), idea 6, the first of two plans. The second plan (the theme) is a later run.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One new item id, `chrome:edit`; no field and no meta version changes.

Its base is `main` at `65bb154`, where runs №68 (`docs/visual-style-fill.md`) and №69 (`docs/tidy-up.md`) are merged. What this spec takes from the two was checked there on 2026-12-24.

Amends:
- `docs/post-onboarding-grid.md`: the island table, rule R2, decision 3 (a fresh desk has seven system items), decision 7 (members); decision 4 here.
- `docs/vertical-center.md`, Terms: the default block has seven tiles, and its height `b` changes; decision 3 here.
- `docs/tidy-up.md`: every place that names the Settings tile as the way into and out of edit mode, and its three examples with the system tiles; decision 6 here.
- `docs/visual-language-foundation.md` decision 9 and `docs/visual-language-moments.md`: the pressed yellow tile is `Edit grid`; the empty grid is a grid with the three system tiles only.
- `docs/small-defects.md` decision 7 and `docs/city-modal-focus-copy.md`: the words of the announcement, see Texts.

Visual reference: private repo `superpowers/mockups/2026-12-23-app-settings/` (tiles, starting blocks, window). The window there has three rows, the fourth (K11) came later. This spec wins on conflict.

Related: `docs/layers-low-window.md`, `docs/tab-return-refresh.md`, `docs/stale-tab-empty-state.md`, `docs/backlog-closeout.md`, `docs/onboarding-wizard.md`, `docs/design-system.md`; code: `src/desktopLayout.js`, `src/onboardingLayout.js`, `src/widgetsStore.js`, `src/widgetsService.js`, `src/widgetsShared.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/icons.js`, `src/surfaces.css`, `src/newtab.css`, `manifest.json`.

> **Amended by `docs/window-shell.md`** (run 85): decisions 7 and 8: the window has a first screen of section tiles and steps; About is a step.

## Problem

The extension has no place for its own settings. The tile with the gear is called Settings, but it only turns edit mode on and off. There is nowhere to choose a theme, to keep export and import, or to see the version. "Options" in the menu of the extension's icon and on `chrome://extensions` does not exist.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | The settings are a window over the grid on the new tab page itself, a dialog of ours with sections. | decision 7 |
| K2 | 2026-12-06 | `options_ui` is the second door: "Options" opens a new tab with that window already open. There is no second interface and no popup of the icon. | decision 9 |
| K3 | 2026-12-06 | Three system tiles, one click each: the gear opens the settings, a tile with a grid icon turns edit mode on and off, the plus adds as now. They stand side by side in one quiet style. | decisions 1, 2 |
| K4 | 2026-12-06 | The first version has the container, the theme and About: the version from `manifest.json`, links to the privacy policy and to the source code. | decision 8; the theme is the second plan |
| K5 | 2026-12-23 | The tiles are called `Settings`, `Edit grid` and `Add`. | decision 1, Texts |
| K6 | 2026-12-23 | The order is `Edit grid`, `Add`, `Settings`. | decisions 3, 4 |
| K7 | 2026-12-23 | The theme will apply at once, without `Save` and `Cancel`; so the window has only a way to close it. | decision 7 |
| K8 | 2026-12-23 | It is closed by a × in the top right corner, not by a `Close` button at the bottom. | decision 7 |
| K9 | 2026-12-23 | The three system tiles show their names in tooltips. | decision 5 |
| K10 | 2026-12-23 | The starting blocks are those of the mockup; with no links the block is 3×3 with a 1×1 temperature, with eight links 5×4 with a 2×2 first link. | decision 4 |
| K11 | 2026-12-23 | About has the line `Weather data by Open-Meteo`. A link next to the weather itself was a separate idea (14); decided on 2026-12-26: there will be none, this line is the only link to Open-Meteo in the extension. | decision 8 |

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. The new id is `chrome:edit`; it takes over everything the old Settings tile did, and `chrome:settings` becomes the new tile. The other way (keep `chrome:settings` for edit mode) would save the change of old tests, but the id would say the opposite of the name for ever. Cost: a mechanical replacement in tests.
- R2. `Edit grid` takes the cell of the old Settings, `Add` keeps its own, `Settings` stands to the right of it. Cost: the default row is nine cells wide and stands half a cell to the right of the center line.
- R3. The window opens in edit mode too and does not leave it. Cost: one condition to add if it should not.
- R4. The door is the address `newtab.html?settings`, not `#settings`. Measured in Chromium 153: with a hash Chrome takes any open Quiet Tab page for the options page and only switches to it, so no window opens; with a query it opens a tab of its own. Cost: the address bar of that tab shows the address of the extension.
- R5. In a tab opened through "Options" the first-run wizard does not open; the next ordinary new tab shows it. Two windows would compete, and the person asked for this one. Cost: a first run through "Options" is one tab later.
- R6. The accessible name of the plus becomes `Add` (it was `Add link`), so that the name, the tooltip and K5 say the same; in edit mode the same tile can also bring back a weather tile, so `Add link` was not always true. Cost: one string.
- R7. The line about Open-Meteo is a link to `https://open-meteo.com/`, not plain text. Cost: one address.
- R8. The section heading `About` is always shown, though it is the only section now: the second plan puts `Appearance` above it. Cost: one line of text.

## Terms

- **System tiles**: `Edit grid` (`chrome:edit`), `Add` (`chrome:add`), `Settings` (`chrome:settings`). Always on the grid, always 1×1, never hidden or deleted.
- **Default tiles**: the four weather tiles and the three system tiles, seven in all, nine cells.
- **The window**: the dialog `Settings`.
- **The address**: `src/newtab.html?settings`.

## Decisions

1. **Three system tiles.** All three have the look of today's Settings and Add: `--color-fill-quiet`, no edge at rest, a 20 px icon.

   | Tile | Icon | A press | `aria-pressed` |
   |---|---|---|---|
   | `Edit grid` | `grid-3x3` of the vendored Lucide set | turns edit mode on and off | yes, as Settings had |
   | `Add` | `plus` | as now: Add link, or the Add menu in edit mode with a hidden weather tile | no |
   | `Settings` | `settings` (the gear) | opens the window, in and outside edit mode | no |

   All three can be dragged in edit mode, as the two could. The limit of system tiles is 3, of all tiles 207.

2. **What moves from Settings to `Edit grid`.** Everything that today is tied to the tile `chrome:settings` as the switch of edit mode:
   - the yellow fill, the dark edge and the missing hover edge while edit mode is on;
   - the place where the focus goes when its own place is gone: after the first-run wizard, after the city window whose opener is gone, after a delete or a hide with no neighbour, after a badge that vanished, after a link that another tab deleted, after the status line, after the healing of a cleared storage;
   - the sign that the storage was cleared: a stored state without `chrome:edit`. The same sign decides whether the message about a reset is shown (`healNotice`) and whether `Tidy up` and `Undo` find the storage cleared (`isCleared` in `src/widgetsService.js`);
   - the words of the announcement, see Texts.

   A stored state that has `chrome:edit` but lacks `chrome:add` or `chrome:settings` is not a cleared storage: the missing tile is put back at the next load, in the nearest free cell, by the rule that exists.

3. **Default row.** Stored columns: Temperature -4, Precipitation -3 and -2, Air quality -1 and 0, UV 1, `Edit grid` 2, `Add` 3, `Settings` 4. The first six do not move against today. The height `b` of the default block is 1 row where 10 or more columns fit, 2 rows at 8 and 6, 3 rows at 4, 5 rows at 2; it is taken from the packing, and the first placement and the height use the same start column (ties go to the right).

   | Columns | Displayed cells of the default tiles, row counted from the top of the block |
   |---|---|
   | 14 | T (3,0), P (4,0), Q (6,0), U (8,0), Edit grid (9,0), Add (10,0), Settings (11,0) |
   | 8 | T (0,0), P (1,0), Q (3,0), U (5,0), Edit grid (6,0), Add (7,0), Settings (0,1) |
   | 6 | T (0,0), P (1,0), Q (3,0), U (5,0), Edit grid (0,1), Add (1,1), Settings (2,1) |
   | 4 | T (0,0), P (1,0), U (3,0), Q (0,1), Edit grid (2,1), Add (3,1), Settings (0,2) |

4. **Starting blocks after onboarding.** This table replaces the one of `docs/post-onboarding-grid.md`. `E` is `Edit grid`, `+` is `Add`, `S` is `Settings`; the other symbols are as there: `T`, `P`, `Q`, `U` weather, a digit is the j-th added link.

   | Links | W×H | Temperature | Layout |
   |---|---|---|---|
   | 0 | 3×3 | 1×1 | `TPP` · `QQU` · `E+S` |
   | 1 | 4×3 | 1×2 | `TPP1` · `TQQ1` · `UE+S` |
   | 2 | 4×3 | 1×1 | `TPP1` · `QQU1` · `2E+S` |
   | 3 | 4×4 | 1×2 | `TPP1` · `TQQ1` · `2U33` · `2E+S` |
   | 4 | 4×4 | 1×1 | `TPP1` · `QQU1` · `2233` · `4E+S` |
   | 5 | 4×4 | 1×1 | `TPP1` · `QQU1` · `2234` · `5E+S` |
   | 6 | 5×5 | 1×1 | `TPP11` · `QQU11` · `22334` · `22334` · `56E+S` |
   | 7 | 5×5 | 1×1 | `TPP11` · `QQU11` · `22334` · `22335` · `67E+S` |
   | 8 | 5×4 | 1×1 | `TPP11` · `QQU11` · `23456` · `78E+S` |

   Rules R1, R3, R4 and R5 of that spec hold. R2 becomes: `E`, `+` and `S` are the last three cells of the last row, each 1×1. The block for eight links needs 5 columns instead of 4; in a window with 4 columns eight links go the way six and seven links go there today. A fresh desk is the seven default tiles.

5. **Tooltips.** Outside edit mode each system tile shows its name in the shared tooltip on hover and on keyboard focus, by the rules of the tooltips that exist. In edit mode there are none, as for every tile. The tooltip repeats the accessible name, so it is not a description of the button.

6. **Tidy Up.** In `docs/tidy-up.md` the tile that must not be covered by the panel (decision 3) and the tile that takes the focus (decisions 10 and 12) are `Edit grid`; the sign of a cleared storage (decision 8) is that of decision 2 here. Its examples change with the third tile:
   - decision 5, the order A 2×1, B 2×2, C 1×1, D 2×1, E 2×1, F 1×2, `Edit grid` (G), `Add`, `Settings` (S), still W = 6:

     ```
     A A B B C F
     D D B B G F
     E E + S
     ```
   - decision 7, the default tiles (N = 9). In 1280×800 stored cells: Temperature (-2, -1), Precipitation (-1, -1), UV (1, -1), Air quality (-2, 0), `Edit grid` (0, 0), `Add` (1, 0), `Settings` (-2, 1). In 320×568: Temperature (-1, -2), UV (0, -2), Precipitation (-1, -1), Air quality (-1, 0), `Edit grid` (-1, 1), `Add` (0, 1), `Settings` (-1, 2);
   - AS-TDY-20: 207 tiles. AS-TDY-21: only the three system tiles, W = 2: `Edit grid` (-1, -1), `Add` (0, -1), `Settings` (-1, 0).

   The rules of the packing do not change. The window is a dialog that changes no tile: the line with `Undo` comes back after it is closed.

7. **The window.** A new kind of our dialog, built from `.desktop-dialog`: the same width, card, backdrop, layer and centring. *(Amended by `docs/window-shell.md`: the head, the sections, the focus at opening, Escape and the order of Tab are those of that document; the doors, the closing, the messages and the inert page stay as written here.)*
   - **Head.** The title `Settings` in one tone and, at its right end, the close button: a × 36×36 with the look of the clear button of the city search after run №68 (no fill at rest, muted icon; on hover and on focus a fill and the full icon colour; on focus also the ring of the dialogs). When the window is lower than its content the content scrolls and the head stays at the top of the card, on the fill of the card, with a 1 px line under it; a focused row is never hidden behind it.
   - **Sections.** One column of sections. A section is an `h3` heading (13 px, 600, muted) and a list in one soft fill with 1 px lines between its rows; a row is at least 44 px high, its text wraps, nothing is cut. Sections stand 20 px apart. There are no tabs and no side menu.
   - **Opening.** By the tile, by the address. The focus is on the close button. While another dialog, the city window, the wizard or a write is there, a press on the tile does nothing, as for the other tiles.
   - **Closing.** The ×, Escape, the backdrop. The focus goes back to the tile `Settings`, without scrolling the page. Edit mode stays as it was. If that tile is not on the page, the focus goes to `Reset grid` on the screen of the unreadable grid, and nowhere where there is nothing to focus.
   - **Tab** goes round inside the window: the ×, `Privacy policy`, `Source code`, `Weather data by Open-Meteo`. The trap of the dialogs must count links; today it counts only buttons and inputs.
   - **A double click** on the tile opens the window and nothing else: for 300 ms after it opens, and for any click of a series that is not the first, neither the links, nor the ×, nor the backdrop answer to a pointer. The backdrop of every dialog has the 300 ms today; the rule about a series only the dialog of `Tidy up` has, and this window gets it too. After a pointer has closed the window, by the × or by the backdrop, the second click of a double click does nothing to what lies under it: no link, no tile, no way out of edit mode (the post-close guard). The keyboard is not held back.
   - **Messages.** Opening and closing the window leave a message of a failed start in place; it ends as it does today. Any other message in the status line goes, as with every dialog.
   - The window writes nothing. While it is open the grid behind it is inert, and a re-read of the grid waits until it is closed, as with every dialog.

8. **About.** The section has four rows, in this order: *(Amended by `docs/window-shell.md`: the four rows stand in the step `About`; the rows and the links are the same.)*
   - `Version` and the value of `version` from the manifest of the running extension, never a copy of the number in the code;
   - `Privacy policy`, a link to `https://github.com/undevy-org/quiet-tab/blob/main/docs/privacy.md`;
   - `Source code`, a link to `https://github.com/undevy-org/quiet-tab`;
   - `Weather data by Open-Meteo`, a link to `https://open-meteo.com/`.

   A link is the whole row, with a muted 16 px icon of an outgoing link at its end; it opens a new tab, the window stays open in this one. The links are ordinary `a` elements with `target="_blank"` and `rel="noopener noreferrer"`. Opening the window makes no request.

9. **The second door.** The manifest gets `options_ui` with `page: "src/newtab.html?settings"` and `open_in_tab: true`; no new permission.
   - A page loaded by the address opens the window right after the first drawing of the grid, as if the tile `Settings` had opened it, and also when there is no grid to draw: a newer version, an unreadable grid, a failed read, no Chrome storage. A message of a failed start is shown as in every load and is still there after the window is closed.
   - The first-run wizard does not open in that load, and its flags are not written (R5).
   - Closing the window by any way removes `?settings` from the address in place, with no new step in the history and no reload. So a reload after that does not open the window, and the next "Options" opens it in a new tab. While the window is open, a reload opens it again, and "Options" switches to that tab.
   - Any other query opens nothing. The tile never changes the address.

10. **Package.** This run adds at most 7000 bytes and no file, under the limit of 280 000 bytes.

## Texts

| Where | Text | When |
|---|---|---|
| Tile, name and tooltip | `Edit grid` | always; the tooltip outside edit mode |
| Tile, name and tooltip | `Add` | the same (the name was `Add link`) |
| Tile, name and tooltip | `Settings` | the same |
| Announced only | `Editing grid. Activate Edit grid to finish.` | edit mode is turned on (it said `Settings`) |
| Window, title | `Settings` | always |
| Window, name of the × | `Close` | not visible |
| Section heading | `About` | always |
| Row | `Version` and the number, for example `0.2.0` | always |
| Row, link | `Privacy policy` | always |
| Row, link | `Source code` | always |
| Row, link | `Weather data by Open-Meteo` | always |
| End of the name of the three links | `(opens in a new tab)` | not visible |

`Grid editing off`, the title `Add link` of the dialog and the item `Add link` of the Add menu do not change. `Couldn't add the weather and settings tiles…` does not change either: the three system tiles are meant by "settings tiles" there.

## Controls

| Control | Name | Size | Contrast and focus |
|---|---|---|---|
| Tile `Edit grid` | `Edit grid`, pressed or not | one cell, 56 px or more | as Settings had: the icon 4.5:1 or more on both fills, the ring of the tiles |
| Tile `Settings` | `Settings` | the same | the same, never pressed |
| × of the window | `Close` | 36×36 px | the icon 3:1 or more; the ring of the dialogs, 3:1 or more on the card |
| Links of About | `Privacy policy (opens in a new tab)`, `Source code (opens in a new tab)`, `Weather data by Open-Meteo (opens in a new tab)` | the whole row, at least 44 px high | text 4.5:1 or more at rest and on hover; the ring of the dialogs is whole, not cut by the list |

With `prefers-contrast: more` the list and the × get the line `--color-border-control`. In forced colors the list, the × and each link have a visible edge.

## Acceptance scenarios

Unless said otherwise: 1280×800, the default browser font, both themes, reduced motion on, the first run is over, a city is stored.

### AS-SET-01 The first grid
- Given: a new profile; windows of 14, 8, 6 and 4 columns.
- When: the page is opened and the wizard is not finished.
- Then: seven default items are stored at the cells of decision 3 and drawn at the cells of its table; they were written by one set of items and one of the meta; the block stands by the first-placement rule with the height `b`.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-02 Three tiles, three actions
- Given: a grid with three links.
- When: each system tile is pressed with the pointer, with Enter and with Space.
- Then: `Edit grid` turns edit mode on, is pressed and yellow, and turns it off; `Add` opens Add link; `Settings` opens the window; `Settings` and `Add` never have `aria-pressed`; the names are those of Texts; Tab visits the three in the order `Edit grid`, `Add`, `Settings`.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-03 Tooltips
- Given: outside and in edit mode; the pointer and the keyboard.
- When: each system tile is hovered, then focused with Tab.
- Then: outside edit mode the tooltip with its name is shown, whole inside the window at 320 px too, and Escape hides it; in edit mode there is none.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-04 The starting blocks
- Given: a new profile; 0 to 8 starter links checked; windows 1280×800 and 320×568.
- When: `Finish`.
- Then: the tiles stand at the cells of decision 4 where the block fits, in one write; at 4 columns the blocks of six, seven and eight links are not used and the links are added as today; the focus is on `Edit grid`.
- Verified by: unit tests of the table and its rules; E2E `dg-65-post-onboarding-grid.mjs` with the new table

### AS-SET-05 The window
- Given: a grid with links and weather.
- When: `Settings` is pressed.
- Then: the window is as in decision 7: the title, the ×, the heading `About`, four rows with the texts of Texts; the version equals the one in the manifest of the build; the focus is on the ×; the grid behind is inert; nothing is written and no request is sent.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-06 Every way to close it
- Given: the window opened by the tile, outside and in edit mode; a page scrolled down so that the tile is at the edge of the window.
- When: it is closed with the ×, with Escape, with the backdrop.
- Then: the window is gone, the focus is on `Settings`, the page has not scrolled, edit mode is as before; a second Escape in edit mode leaves edit mode.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-07 Keyboard inside
- Given: the window is open.
- When: Tab and Shift+Tab are pressed more times than there are controls.
- Then: the focus goes round the × and the three links in the order of decision 8 and never leaves the window; each shows its ring whole.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-08 The links
- Given: the window is open more than 300 ms.
- When: each link is pressed, by click and by Enter.
- Then: a new tab with the address of decision 8 is opened (the request is answered by the test); the window stays open in the first tab; the opened page has no `opener`.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-09 Quick and repeated presses
- Given: a grid whose `Settings` tile lies under the place of `Source code`, one under the place of the ×, and one with a link tile under the ×.
- When: a double click on `Settings`; with the window open more than 300 ms, a double click on the ×, and a double click on the backdrop over a link tile and, in edit mode, over the background; Enter pressed twice quickly on `Settings`.
- Then: the first leaves the window open and opens no tab; the second and the third close the window, open nothing under it and leave edit mode as it was; the last opens the window, and the second Enter closes it, because the focus is on the ×.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-10 The second door
- Given: the extension with a tab of Quiet Tab already open.
- When: the options page is opened by `chrome.runtime.openOptionsPage()`; the window is closed; the page is reloaded; the options page is opened again; it is opened once more with the window still open.
- Then: a new tab opens with the window; after closing, the focus is on `Settings`, the address has no query and the history has no new step; after the reload there is no window; the second time a tab with the window is there again; the third time Chrome switches to that tab and opens no other.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-11 The second door on the first run
- Given: a new profile.
- When: the page is opened by the address, the window is closed, then an ordinary new tab is opened.
- Then: in the first tab the window is open over the default tiles and there is no wizard before or after closing; no first-run flag is stored; in the second tab the wizard is shown.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-12 The second door without a grid
- Given: (a) a stored meta of a newer version; (b) an unreadable meta; (c) a storage whose reads all fail; (d) a storage that rejects the writes of the start.
- When: the page is opened by the address and the window is closed.
- Then: the window opens in all four; nothing is written in (a), (b), (c); after closing the ordinary screen or message of that state is there, in (b) with the focus on `Reset grid`, in (c) the message of the failed read without a grid, in (d) with the status line of the failed start.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-13 A slow start
- Given: a storage that answers the first read after 12 seconds.
- When: the page is opened by the address.
- Then: until the answer the page is as in any slow load, without the window and without an error; after it the grid and the window are shown. The time is driven by the page's clock.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-14 Something else is happening
- Given: (a) a write that takes 12 seconds; (b) the line with `Undo` after a tidy; (c) a link added in another tab while the window is open and this tab was hidden.
- When: (a) `Settings` is pressed during the write and after it; (b) the window is opened and closed; (c) the tab is shown again and the window is closed.
- Then: (a) the press during the write does nothing, the later one opens the window; (b) the line is back with its `Undo`, and it works; (c) the new link appears after the window is closed.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-15 A cleared storage
- Given: an open tab; in a second tab the storage is cleared.
- When: the first tab is shown again; in another profile it adds a link; in another the storage has all but `chrome:settings`.
- Then: in the first two the seven default tiles are back with the message that exists and the focus rule of decision 2, in the second with the new link; in the third there is no message, and the missing tile is back after a reload.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-16 Drag and tidy
- Given: 1280×800, edit mode; the default tiles in their default row, nothing moved. Apart from it, a second new profile in 320×568 in the same state.
- When: in each the grid is tidied; in 1280×800 edit mode is then left and `Undo` is pressed; then, there and in edit mode again, `Settings` is dragged to a free cell one row below and `Edit grid` to a free cell one row above.
- Then: the tidied cells are those of decision 6, for both windows; in 1280×800 after `Undo` the default row is back and the focus is on `Edit grid`; the drag of `Settings` opens no window, the drag of `Edit grid` does not leave edit mode, both new cells are stored.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-17 Narrow, low, large font
- Given: 500×800, 320×568, 1280×600 and 1280×240; browser font 16, 24 and 32 px.
- When: the window is open and Tab walks through it.
- Then: the card is whole inside the window with its margins, nothing is cut and nothing scrolls sideways; where the content is higher than the card, it scrolls under the head, the × stays in view, a focused row is whole and not behind the head.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-18 Themes and contrast
- Given: light and dark theme; `prefers-contrast: more`; forced colors.
- When: the window and the three tiles are shown, hovered, focused, `Edit grid` pressed.
- Then: the ratios and edges of Controls hold; the × at rest, on hover and on focus looks like the clear button of the city search.
- Verified by: E2E `dg-105-app-settings.mjs`; design review for the look

### AS-SET-19 Almost empty and full
- Given: (a) only the three system tiles; (b) 200 links and the seven default tiles.
- When: the page is opened, then `Settings` is pressed.
- Then: (a) the page has the wallpaper of the empty grid; (b) all 207 are drawn; the window opens in both.
- Verified by: E2E `dg-105-app-settings.mjs`

### AS-SET-20 The package
- Given: the built package.
- When: it is measured.
- Then: as many files as the base of this run (44 on `65bb154`; this run adds none), at most 280 000 bytes, at most 7000 more than that base; the manifest has `options_ui` of decision 9 and the same permissions as before.
- Verified by: unit tests `test/buildZip.test.js` and the manifest test; the difference by `node scripts/build-zip.mjs` on both heads

## Affected earlier scenarios

Every scenario and library that names `chrome:settings` as the switch of edit mode gets `chrome:edit` by one mechanical replacement; the seeds get the third tile in one place, the seed builder of the harness. An expectation is changed by hand only where this spec changes it:

- lists of tiles, their number, their cells, their Tab order, the healing of one missing tile (`dg-35`): `09`, `10`, `dg-01`, `dg-15`, `dg-22`, `dg-23`, `dg-31`, `dg-32`, `dg-46`, `dg-54`, `dg-56`, `dg-57`, `dg-59`, `dg-68`, `dg-70`, `dg-71`, `dg-81`, `dg-88`, `dg-90`, `dg-91`, `dg-95`, `dg-96`, `dg-100`, `dg-101`;
- the starting blocks: `dg-65`, `dg-91`;
- the words and names: `dg-01`, `dg-03`, `dg-23`, `dg-56`, `dg-92`, `dg-99`;
- the set of icons and the stroke of the gear, which stays the gear of the tile `Settings`: `dg-97b`, `dg-98b`;
- Tidy Up: `dg-104`;
- the first free cell of the seeded row, which `Settings` now takes: `dg-08`, `dg-17`, `dg-28`, `dg-29`; the number of tiles: `dg-24`, `dg-55`; the words of the announcement: `dg-84`.

About 40 scenarios in all. The list is taken by a search for the ids, classes, words and sizes that this spec changes, and by a run of what the search finds, on the head of the branch. No expectation is weakened: a changed one is replaced by the number of this spec.

The pictures of the store, of the README and of the promo show the grid, so they are taken again with three system tiles.

## Review focus

- **Scenarios and states:** what is left without the switch it was tied to (focus, healing, the notice); the order of the window, the messages of a failed start and the wizard in a tab opened through "Options"; the double click that lands on a link.
- **Visual and layout:** are the three icons told apart at a glance, the grid icon at device scale 1 above all (its lines are thin and many); the starting blocks, the one for three links first, since it is the default; one section in a window that is made for several.
- **Accessibility and texts:** `Edit grid` against `Settings` for a person who knew the gear as the way to edit; the trap with links; the head over a scrolled content.

## Accepted exceptions

- **The default row stands half a cell to the right** of the center line: nine cells cannot stand evenly on an even number of columns. The blocks of odd width already do the same.
- **In windows of 8 and of 4 columns `Settings` is alone in the last row** of the default tiles, not beside the other two. It is the usual wrapping; after the first run or a tidy the grid has another shape.
- **A tidied block of the default tiles has `Settings` alone in its last row** (a ragged edge, K3 of `docs/tidy-up.md`).
- **The tall temperature and a 2×2 first link do not fit together** with three system tiles in the block for three links; the first link is 1×2 there.
- **The address bar of a tab opened through "Options"** shows the address of the extension, before and after closing. Chrome shows it for every page that is not the new tab.
- **"Options" can leave several tabs** if it is opened again after each closing. They are ordinary tabs of Quiet Tab.
- **The links lead to pages in English on other sites** (GitHub, Open-Meteo); they need the network.

## Non-goals

- **The theme** (System, Light, Dark): the second plan of idea 6. It adds the section `Appearance` above `About`, with three `.choice-row`s that apply at once. This run leaves room for it by the form of the sections and by the close button without `Save`; it draws no empty place, stores nothing and does not touch the dark tokens.
- Export and import (idea 5), a file of icons (idea 3), a time zone.
- A popup of the extension's icon, a shortcut key for the window.
- Hiding or deleting system tiles; two tiles instead of three.
- Any change of what `Add` does.
- New words about sync or data in About. A link to Open-Meteo next to the weather itself: decided against on 2026-12-26 (K11).
