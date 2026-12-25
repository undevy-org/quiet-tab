# Grid backup: export the grid to a file and import it

## Status

`draft`

Run №80 (`grid-backup`), idea 5, part 1. A new section `Backup` in the settings window saves the whole setup to one file and reads it back: links, weather and system tiles, the city, and the pictures people chose from their own files. Import either adds the links that are missing or replaces the grid.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or meta version is added. The file has a format number of its own.

Amends: `docs/app-settings.md` decision 7 and `docs/app-theme.md` (a third section, two more Tab stops), `docs/icon-upload.md` (pictures travel in this file, a separate file of icons is not needed; "Storage format", Writing: an import writes the links first, see decision 7 here).

Related: `docs/icon-upload.md` (run №78, not merged yet: see "To check after №78"), `docs/late-links.md`, `docs/unreadable-grid-reset.md`, `docs/tab-return-refresh.md`, `docs/new-device-onboarding.md`, `docs/design-system.md`; code: `src/gridFile.js` (new), `src/widgetsService.js`, `src/widgetsStore.js`, `src/widgetsShared.js`, `src/iconPictureStore.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/surfaces.css`, `src/icons.js`.

Visual reference: private notes, `superpowers/mockups/2026-12-25-grid-backup/`: `settings-*.png`, `import-*.png`, `replace-*.png`. Everything is built from existing components. Where a picture and this text differ, this text is right.

## Problem

Links live only in Chrome's own storage. Without Chrome sync they are lost with the extension or the profile, and there is no copy a person can keep. A picture chosen from a file never leaves its computer, even with sync. There is no way to carry a setup to another browser profile.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | Import over an existing grid asks. Two ways with an honest text: `Replace my grid` (it says that the grid is replaced on all devices and that this cannot be undone, with `Export current grid first` beside it) and `Add missing links` (with a total: added, already there, no room). | decisions 4, 5, 6 |
| K2 | 2026-12-06 | An empty or starter grid is replaced at once, without a question. | decision 3 |
| K3 | 2026-12-06 | One file with the whole setup: links, weather and system tiles with places and settings, the city, the pictures. No weather cache and no service marks. Before saving, a short text says that personal data is inside. | decisions 1, 2 |
| K4 | 2026-12-06 | The buttons stand in the settings window. | decision 1 |
| K5 | 2026-12-06 | The consequences of each way are told before the action. | decision 4, Texts |
| K6 | 2026-12-25 | This part reads only our own file. A browser's bookmarks file is a later part, and no text promises it. | Non-goals |
| K7 | 2026-12-25 | Nothing changes on the store screenshots, the README pictures and the promo; the package fits its limit. | "Pictures that do not change", AS-GBK-25, AS-GBK-26 |
| K8 | 2026-12-25 | Q-43: the section looks like `About`, two rows with an icon at the end; not two buttons side by side, not rows without icons. | decision 1 |
| K9 | 2026-12-25 | Q-44: the import window has two choices and one action button, `Add missing links` is marked; not two action buttons. | decision 4 |
| K10 | 2026-12-25 | Q-45: the theme is not in the file. | decision 2 |
| K11 | 2026-12-25 | Q-39 (`docs/icon-upload.md`): a link keeps its picture and mark with `Site`, `Letter` and `Emoji` too. It follows (not said by Kier) that the file carries them for such links as well. | decisions 2, 7 |

K8-K11: "Да, все семь" to the recommendations, with the pictures of the variants (chat of the coordinating session, no message id).

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. Links are compared by address, the way the extension already finds duplicates. A link that is on the grid is never changed by `Add missing links`, also when its name in the file differs. Cost: a person who wants the file's names uses Replace.
- R2. `Add missing links` also brings back pictures that links of the grid lack on this computer, if the file holds them. This is how pictures reach a second computer. Cost: one more number in the text.
- R3. `Add missing links` touches no weather tile, no system tile and no city. Cost: none seen.
- R4. A file without a city leaves the current city on Replace. Cost: a grid from someone else keeps your city.
- R5. A link that cannot be read is skipped and counted; the rest of the file is imported. Cost: a damaged file is imported in part, and the text says so.
- R6. Added links take free places by the rule of Add link, with the size they have in the file. Their places in the file are not used: they are about another grid. Cost: the order of the file is kept, its layout is not.
- R7. The file is not encrypted. The text says so in plain words. Cost: a person who shares the file shares the links.

## Terms

- **The file**: the JSON file of `Export grid`.
- **Starter grid**: no link at all, or only starter links of the first-run wizard that were never edited (a new place is not an edit), and no link still on its way from Chrome sync.
- **Mark**: the fingerprint of a picture in the link (`iconUpload`, `docs/icon-upload.md`, "Storage format").

## Decisions

1. **The section `Backup`** stands in the settings window between `Appearance` and `About`, in both doors to that window, also in edit mode. It looks like `About`: one card with two rows, 44 px high, each a button over the full width: `Export grid` (icon `download`) and `Import grid…` (icon `upload`). Under the card, always visible, stands the note about personal data. Under it is a line for the result (`role="status"`) and the place of an error (`role="alert"`). Both take no room while empty. A held Enter is one press. A new action clears the previous result and error.

2. **The file.** `Export grid` makes a download through a link of the page: no new permission. The name is `quiet-tab-grid-YYYY-MM-DD.json` with the local date.

   ```json
   { "app": "quiet-tab", "format": 1, "exportedAt": "2026-12-25T10:00:00.000Z",
     "items": [ "the tiles, as they are stored" ],
     "city": { "version": 1, "name": "…", "country": "…", "latitude": 0, "longitude": 0 },
     "images": { "<mark>": { "name": "photo.png", "data": "data:image/webp;base64,…" } } }
   ```

   - `items` are all tiles of the grid, hidden weather tiles too. Only known fields are written. `city` is `null` when none is chosen.
   - `images` holds each picture once under its mark, also when two links share it. Only pictures of links on the grid are in it, whatever icon the link shows now: a picture kept under `Site`, `Letter` or `Emoji` is in it too (K11).
   - Not in the file: the weather cache, the marks of the first run and of hidden hints. The theme is not in it either.
   - What could not be included is said in the result: links still on their way from Chrome sync, pictures that are not on this computer.
   - With no link there is nothing to export: an error instead of a file.
   - A grid that cannot be read, or was written by a newer version, is not exported: the usual message about it.

3. **Choosing a file.** `Import grid…` opens the system dialog for one `.json` file. Closing it changes nothing. The file is read on the page and goes nowhere. An error stands under the section, and the settings window stays.
   - A starter grid is replaced at once: the settings window closes and the result is shown. "Starter" is checked in the stored grid, not in the page.
   - Otherwise the settings window gives way to the window `Import grid`.
   - An unreadable or newer grid is not touched: the usual message, no import. This holds for the screen of an unreadable grid too, reached through "Options".

4. **The window `Import grid`.** From top to bottom: the title; the name of the file with what it holds; two choice rows, `Add missing links` and `Replace my grid`; a text about the marked one (`role="status"`, the description of the group); with Replace, the button `Export current grid first`; `Cancel` and the action.
   - `Add missing links` is marked at the start and has the focus. The action is `Add` (primary, icon `plus`); with Replace it is `Replace` (danger, icon `refresh`).
   - With nothing to add, neither link nor picture, `Add` is disabled and the text says so.
   - `Export current grid first` does what `Export grid` does. The window stays open with the result line and the focus where it was. It is an offer, not a condition.
   - Cancel, Escape and a click on the backdrop close the window without a change; the focus goes to the Settings tile. The settings window does not come back.
   - The numbers are counted when the window opens. The action counts again on the stored grid, and the final message tells what was really done.

5. **Add missing links.** The links go in one write, under the lock of the grid:
   - a link of the file whose address is on the grid is left out; so is a second link of the file with the same address, and a link that is on its way from Chrome sync;
   - the others are added in the order of the file, up to 200 links in all; the rest is counted as "no room";
   - a link keeps its id if the id is free, else it gets a new one;
   - nothing else on the grid moves.

6. **Replace my grid.** One write, under the lock of the grid. The new tiles, the new order, the city, and the emptying of the old keys go to Chrome sync in a single `set`. Chrome takes such a write whole or not at all, so the grid is never half replaced, and the room of the old tiles is free for the new ones.
   - Tiles stand where they stood, on any window width. Tiles that overlap in an edited file are moved apart by the usual rule; a tile without a valid place gets a free one.
   - Weather and system tiles come from the file; a system tile the file lacks gets its usual place.
   - The city of the file is taken; the weather of the old city is not shown for it.
   - Pictures of the old grid that no link uses are removed from this computer.
   - The page scrolls to the top. Edit mode stays as it was.
   - A failed write changes nothing. The window stays with the usual message about Chrome sync, and the next press tries again. When a starter grid was being replaced, the settings window stays with that message.
   - The emptied keys are removed right after the write. If that fails, nothing is said: an empty key takes about 30 bytes and is in no order.

7. **Pictures** follow the links, in a second hold of the lock: for every link on the stored grid, with any icon, whose mark is in the file and whose picture is not on this computer, the picture is stored under the mark of the file, unchanged. Both ways use this one rule, and R2 comes with it.
   - The links are written first and the pictures after them, unlike a save in Edit link, where both go in one hold of the lock with the picture first. A link whose picture is missing is a normal state that the extension already explains (`docs/icon-upload.md` decision 7), and the room of the old pictures must be free before the new ones come: 200 old and 200 new ones do not fit together. A picture is written only for a link that is already stored, so no other tab takes it for an unused one.
   - A picture that cannot be read or stored is counted in the final message; the others go on. A second import with `Add missing links` brings it again.
   - Both ways draw the grid once, after the pictures.

8. **A file is not trusted.** Whatever is in it:
   - larger than 12 MB: refused before it is read;
   - not JSON, without `app` and `format`, or without a list of tiles: refused as not ours; with a `format` above 1: refused with advice to update;
   - only known fields are taken from a tile, and each tile passes the validators of the storage; a link is accepted with an `http:` or `https:` address only, the address of its icon likewise;
   - names are cut off nowhere: a link with a name over 100 characters, or one longer than 7,000 characters as JSON (a key of Chrome sync holds 8 KB), counts as one that cannot be read;
   - an id outside `A-Z a-z 0-9 _ -`, longer than 64 characters, or used twice is replaced by a new one;
   - a place more than 1,000 cells away from the center is not taken: the tile gets a free place;
   - at most 200 links are read; the rest counts as links that cannot be read;
   - a city outside the ranges of latitude and longitude is ignored;
   - a picture is accepted only as text that begins with `data:image/webp;base64,`, and only the copy redrawn by the rules of `docs/icon-upload.md` decision 3 is stored; the import loads no address from the file;
   - every text of the file goes to the page through text nodes.

9. **Other tabs and devices.** Another open tab shows the new grid at its next return, as after any change. On another device a replaced grid arrives as a new grid does; if the first-run wizard is open there, it gives way to it. A dialog open in another tab on a link that is gone answers as it does for a deleted link. `Undo` of Tidy up or Size for all, pressed after an import, answers with its usual refusal.

## Texts

| Where | Text |
|---|---|
| Section heading | `Backup` |
| Rows | `Export grid`, `Import grid…` |
| Note | `The file holds your links, their pictures and your city as plain text — keep it private.` |
| Export, result | `12 links exported.` |
| … links on their way | `Not in the file, still on the way from Chrome Sync: 2 links.` |
| … pictures elsewhere | `Not in the file, not on this computer: 1 picture.` |
| Export, no link | `There are no links to export yet.` |
| Export, the storage cannot be read | `Couldn't read your grid — try again.` |
| Import, too large | `This file is too big to be a Quiet Tab grid file.` |
| Import, not ours | `This isn't a Quiet Tab grid file.` |
| Import, newer format | `This file was made by a newer version of Quiet Tab. Update Quiet Tab to import it.` |
| Import, no link in it that can be read | `There are no links in this file.` |
| Import, the file or the storage cannot be read | `Couldn't read this file — choose it again.` |
| Window title | `Import grid` |
| What the file holds | `quiet-tab-grid-2026-12-20.json: 12 links, 1 picture, city Berlin.` (parts that are zero are left out) |
| … links that cannot be read | `1 link couldn't be read.` |
| Name of the group, not visible | `What to do with the file` |
| Rows | `Add missing links`, `Replace my grid` |
| Text of Add | `4 links and 1 picture will be added. Already on your grid: 8 links. No room for 3: a grid holds up to 200 links.` (parts that are zero are left out) |
| … nothing to add | `Nothing new to add. Already on your grid: 12 links.` |
| Text of Replace | `Your links, pictures, weather tiles and city are replaced on all your devices. This can't be undone.` Without a city in the file it begins `Your links, pictures and weather tiles are replaced` |
| Button | `Export current grid first` |
| Actions | `Cancel`, `Add`, `Replace` |
| After Add, in the status chip | `4 links and 1 picture added. Already on your grid: 8 links.` and the same further parts |
| After Replace, in the status chip | `12 links and 1 picture imported.` |
| … parts of both | `1 link couldn't be read.`, `1 picture couldn't be saved.` |

One of a thing is singular: `1 link`, `2 links`. The messages about an unreadable grid, a newer grid and a failed write to Chrome sync are the existing ones, word for word.

Documents that change with the code: `docs/privacy.md` (what the file holds, that it is made and read on the computer only), `store/privacy-disclosure.md`, `store/listing.md` (one line), `README.md` (one line of the list of features, no picture), `docs/architecture.md`, `docs/design-system.md` and the sample page, `CHANGELOG.md`.

## Controls

| Control | Name | Focus | Contrast | Target |
|---|---|---|---|---|
| Export grid, Import grid… | their text | the ring of a row of About | tokens of a row of About; hover as its links | full width, 44 px |
| Add missing links, Replace my grid | their text; group `What to do with the file`, described by the text under it | the ring of a choice row | tokens of a choice row | full width, 48 px |
| Export current grid first | its text | the ring of `.button` | tokens of `.button` | 40 px high |
| Cancel, Add, Replace | their text | the ring of `.button` | tokens of `.button`, `--primary`, `--danger` | 40 px high |

The `input type="file"` is never in the page. Tab order of the settings window: Close, the theme, Export grid, Import grid…, the three links of About. Tab order of the import window: the marked row, Export current grid first (with Replace), Cancel, the action. A radio group is one stop.

## Pictures that do not change

This run adds nothing to the grid, to a tile, to a link form, to the edit mode or to the first-run wizard. What changes on screen: the settings window, the new import window, the text of the status chip after an import.

| File | What it shows | Is any changed place on it |
|---|---|---|
| `store/screenshots/1-grid-light.png`, `2-grid-dark.png` | the grid | no |
| `store/screenshots/3-edit-link.png` | edit mode with the Edit link dialog | no |
| `store/screenshots/4-first-run.png` | the wizard, step 2 | no |
| `docs/screenshot.png`, `docs/screenshot-dark.png` | the grid | no |
| `store/promo/promo-small-440x280.png`, `promo-marquee-1400x560.png` | the promo picture | no |

The settings window is on none of them. The settings tile keeps its icon, name and place. AS-GBK-25 checks this on the pixels.

## Acceptance scenarios

"The grid of 8" is eight links, the four weather tiles, the three system tiles and the city Tbilisi.

### AS-GBK-01 Export
- Given: 1280×800, the grid of 8, two links with one and the same picture, a hidden weather tile, a weather cache, the theme Dark.
- When: Settings, Export grid.
- Then: one download named `quiet-tab-grid-<local date>.json`; it has `app`, `format` 1, all 15 tiles with their places, sizes and settings, the city, one entry in `images`; it has no weather cache, no first-run mark and no theme; the line says "8 links exported."; the window stays, the focus stays on the row; storage is unchanged; the manifest has no new permission.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-02 There and back
- Given: the file of AS-GBK-01 and a second profile with another grid of 3 links and another city.
- When: Import grid…, the file, Replace my grid, Replace.
- Then: the stored tiles and the city are equal to those of the first profile, the time stamps of the grid itself aside; the pictures are on the tiles; the grid looks the same at 1280 px; no key of the old grid is left and no key is `null`; the chip says "8 links and 1 picture imported."; all is the same after a reload.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-03 Add missing links
- Given: the grid of 8, a file with 12 links, 8 of them the same addresses with other names, one of the others with an id that a link of the grid has.
- When: the file is chosen; Add is pressed.
- Then: before: "4 links will be added. Already on your grid: 8 links."; after: 12 links, the 8 with their old names and places, the 4 with the names, looks and sizes of the file in free places and with unique ids; weather tiles and the city are unchanged; the chip says "4 links added. Already on your grid: 8 links."
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-04 No room
- Given: 198 links on the grid, a file with 5 other links; then a grid of 200.
- When: the file is chosen; Add.
- Then: "2 links will be added. No room for 3: a grid holds up to 200 links."; 200 links are stored, the first two of the file among them; with 200 the text is "No room for 5: a grid holds up to 200 links." and Add is disabled.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-05 Nothing to add
- Given: the grid of 8 and its own file.
- When: the file is chosen.
- Then: "Nothing new to add. Already on your grid: 8 links."; Add is disabled and is not a Tab stop; Replace can still be chosen.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-06 Empty and starter grid
- Given: in turn: (a) no link; (b) three untouched starter links; (c) a new installation opened through "Options"; (d) three starter links, one of them renamed; (e) no link here and one on its way from Chrome sync.
- When: a file is chosen.
- Then: in (a), (b) and (c) the grid is replaced at once, the settings window closes and the chip tells the result; in (d) and (e) the window `Import grid` opens. After (c), a new tab opens without the first-run wizard.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-07 Export current grid first
- Given: the import window.
- When: Replace my grid is marked, then Export current grid first, then Replace.
- Then: the button is there only with Replace; the download holds the grid as it was; the window stays with "8 links exported."; Replace then works.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-08 Nothing to export, and a failed read
- Given: a grid without links; in a second run, a grid whose storage cannot be read at this moment.
- When: Export grid.
- Then: "There are no links to export yet."; "Couldn't read your grid — try again."; no download; the next press after the fault works.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-09 Files that are not ours
- Given: the settings window.
- When: these are chosen in turn: a picture named `.json`, an empty file, `[]`, `{}`, a file with `format` 2, a file with no link, a file over 12 MB, a good file.
- Then: the texts of the table, each right under the section and announced, one at a time; the window and the storage are unchanged; the good file after them opens the import window and the error is gone.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-10 A hostile file
- Given: a file with links to `javascript:`, `data:` and `file:`, a name with `<img onerror>`, an icon address `javascript:`, unknown fields, the id `__proto__`, an id of 10,000 characters, two equal ids, a name of 101 characters, a link of 9 KB, a place at 10^9, sizes 0 and 99, a city at latitude 500, and in `images` an SVG, an outside address, a broken WebP and a key that is not a mark.
- When: Replace.
- Then: only links with `http:` and `https:` are on the grid; the name is shown as text; no script runs and no request leaves the page for anything in `images`; no unknown field is stored; ids are unique and of the allowed form; every tile has a place within 1,000 cells; the city is unchanged; nothing but redrawn WebP is stored; the number of links that could not be read is told.
- Verified by: E2E `dg-115-grid-backup.mjs` and unit tests of `gridFile`

### AS-GBK-11 The write fails
- Given: the write to Chrome sync fails; in a second run, the file is too heavy for the area.
- When: Replace; in a third run Add; in a fourth a starter grid.
- Then: the sync area, the city and the pictures are exactly as before; the usual message is in the open window; the focus is on the button that was pressed; when the fault is gone the next press succeeds.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-12 A full grid over a full grid
- Given: 200 links with long addresses that take more than half of the 100 KB; a file with 200 other links of the same weight.
- When: Replace.
- Then: it succeeds with one `set`; the area holds only the new grid.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-13 The removal of the old keys fails
- Given: `remove` of Chrome sync fails.
- When: Replace.
- Then: the new grid is shown and the result is told as usual; after a reload the grid is the same; the next Replace works.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-14 Pictures on a second computer
- Given: the grid of 8 with two marks from Chrome sync, no picture on this computer; the file from the first computer.
- When: the file is chosen; Add.
- Then: "2 pictures will be added. Already on your grid: 8 links."; the tiles show the pictures, no link has changed; the same file chosen again gives "Nothing new to add. Already on your grid: 8 links."
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-15 A picture that cannot be stored
- Given: a file with three pictures; the write of the second one fails.
- When: Replace.
- Then: all links are there; the chip ends with "1 picture couldn't be saved."; that tile shows the letter and its explanation; an import with Add brings the picture.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-16 200 pictures over 200 pictures
- Given: 200 links with pictures of 40,000 characters each; a file with 200 other pictures of that size.
- When: Replace.
- Then: all 200 new pictures are stored and none of the old ones; the import takes less than 5 seconds; the window has `aria-busy="true"` meanwhile.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-17 Places on another width
- Given: a file made at 1920 px with tiles in the outer columns; a window of 500 px.
- When: Replace; then the window is widened to 1920 px.
- Then: at 500 px the tiles are packed as usual; at 1920 px every tile is where it was in the first grid.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-18 City and weather
- Given: Tbilisi with loaded weather; a file with Berlin; a second file without a city; a third with Berlin and all weather tiles hidden.
- When: Replace with each in turn.
- Then: after the first the tiles show Berlin and never a value of Tbilisi under it; after the second the city is still Berlin; the text of Replace names the city only when the file has one; after the third no request to Open-Meteo is made.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-19 Two tabs
- Given: tab B is open on the old grid, with Edit link open in a second run; tab A has the import window open.
- When: B adds one of the links of the file, then A presses Add; then A replaces the grid and B is shown again.
- Then: A's chip counts that link as already there and it is on the grid once; B shows the new grid on its return; Save in B's dialog on a link that is gone gives the usual answer and brings nothing back.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-20 An unreadable or newer grid
- Given: a stored grid that cannot be read; then one of a newer version; "Options".
- When: Export grid; Import grid… with a good file.
- Then: the existing message in both cases, no download, storage unchanged.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-21 Links on their way
- Given: the order names a link whose key has not come.
- When: Export grid; then Add with a file that has that link; then Replace.
- Then: the export says "Not in the file, still on the way from Chrome Sync: 1 link."; Add does not add it a second time; after Replace with a file without it, it is not in the order.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-22 Keyboard, the full circle
- Given: the settings window with each theme marked in turn; the import window with Add marked, with Replace marked and with Add disabled.
- When: Tab and Shift+Tab go through the whole circle, starting at the first and at the last stop; the arrows change the marked row; Enter and Space press the buttons; Escape.
- Then: the stops are those of Controls, each once, in both directions; the arrows change the text and the action, and the text is announced; Enter and Space on Import grid… open the system dialog, a held Enter opens it once; Escape closes the window and the focus is on the Settings tile, also after a finished import.
- Verified by: E2E `dg-115-grid-backup.mjs` (Escape inside the system dialog: design review only, E2E cannot drive it)

### AS-GBK-23 Narrow and low windows, large font, long name
- Given: windows 1280×800, 1280×600, 500×800, 320×568 and 640×400; font 16 and 24 px; both themes; a file name of 120 characters without a space.
- When: the settings window and the three states of the import window are shown, with an error and with a result.
- Then: nothing goes past the card and the page has no horizontal scroll; Close, Cancel and the action are visible; a focused stop is never under a sticky edge; an error or a result is scrolled into view; the long name breaks inside the card; at 1280×800 with font 16 the settings window needs no scroll.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-24 Quick and repeated actions
- Given: the settings window, then the import window.
- When: a double click on the Settings tile when it lies where ×, Export grid or Import grid… will be; a double click on Export grid; a double click on the action; Escape while the import runs; a press in the first 300 ms of the import window; `Undo` of Tidy up after an import.
- Then: the first opens the window and nothing else; at most one download per press and no error; one import; the early press does nothing; `Undo` gives its usual refusal and the imported grid stays.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-25 The pictures of the store and the README stay true
- Given: the build of `main` before this run and the build of this run, the same data (`store/screenshots/layout.json`), stopped motion.
- When: the four scenes of the store are shown in both, at 1280×800: the grid light, the grid dark, edit mode with Edit link, step 2 of the first-run wizard.
- Then: each pair is equal in every pixel, and the text of the page is equal.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-26 The package
- Given: the build.
- When: `npm run zip`.
- Then: one more file (`src/gridFile.js`) and not larger than the limit in `test/buildZip.test.js` (300,000 bytes on 2026-12-25). About 6,500 bytes for this run is a guide, not a limit: code and texts are not cut for bytes.
- Verified by: `test/buildZip.test.js`, `dg-97`

### AS-GBK-27 Every field survives
- Given: a link and a weather tile with every field that the storage accepts.
- When: they are written to a file and read back.
- Then: nothing is lost. A field that the validator of the storage knows and the file does not fails the test.
- Verified by: unit test of `gridFile`

### AS-GBK-28 A picture kept under another icon
- Given: four links with a picture each; their icons are `Custom`, `Site`, `Letter` and `Emoji`.
- When: Export grid; in turn on other profiles: Replace; Add on a grid without these links; Add on a grid that has the links and lacks the pictures; then the icon of each link is set to `Custom` in Edit link.
- Then: the file has four pictures; after each import the four links have their icon and their mark, and the four pictures are stored; the texts count four pictures; with `Custom` each link shows its own picture without choosing a file.
- Verified by: E2E `dg-115-grid-backup.mjs`

## Affected earlier scenarios

Tried with the prototype on 2026-12-25.

- `dg-105`: the list of sections (g5), the rows (g5), the Tab circle (g7, g17: two stops more after the theme), the number of texts in the contrast check (g18). The window is taller, so the cell under its × is another one: g9 puts the Settings tile there, and in the test's grid that cell is taken by Edit grid. The double click itself is safe: checked on the prototype with the Settings tile under ×, Export grid and Import grid….
- `dg-108`: the list of sections and the Tab circle (g6); g16 looks for cut text in every `role="status"` and takes the new empty line for a cut one: an empty line is left out.
- `dg-109`: the list of windows and of what opens them gets `import-grid` (g1); g6 counts the stops of Tab in a low window: two more.
- `dg-111` g4b: the full round of Tab in the settings window has two stops more.
- `dg-97` g1: one more file in the package.
- Green without a change: `dg-65`, `dg-90`, `dg-106`.
- Not tried: `dg-01`, `23`, `56`, `59`, `89`, `96`, `98b`, `99`, `100`. They open the settings window or take its rows; `dg-100` g14 compares the sample page with the source, and the page is built again.

No expectation is weakened: a changed one is replaced by the number of this spec.

## Measured

On a prototype (private notes, `prototype.patch`) over the prototype of №78, `main` `7afe141`, Chromium 153:
- `chrome.storage.sync.set` with many keys is atomic: over the total quota, with one key over 8 KB or over 512 keys it writes nothing. `null` for an old key frees its room within the same `set`: with 98,060 bytes in use, 14 new keys of 7 KB fail without it and pass with it.
- Replace of 200 links by 200: 60 ms. With 200 pictures of 26,087 characters over 200 others (a file of 5.3 MB): 830 ms.
- Pictures kept under `Site`, `Letter` and `Emoji` are exported and come back in all three ways of AS-GBK-28.
- The settings window is 687 px high at 1280×800, without a scroll; the import window 296 px with Add and 368 px with Replace.
- The five views of AS-GBK-25 (the grid and Edit link in both themes, the wizard) are equal in every pixel with and without this run.
- The package: 291,273 bytes, 51 files. `main` has 280,074, №78 adds 5,387, this run **5,812**. The limit is 300,000; the guides are №77 2,000, №78 7,000, №79 4,000, this run 6,500 (set by the coordinator, 2026-12-25). The limit is raised only when a run does not fit.

## To check after №78

`docs/icon-upload.md` is a draft of another run. Everything here that rests on it, in one list; it is checked against `main` before the first task of this run:

1. The field of a link: `iconUpload`, 16 hexadecimal digits, optional (decisions 2, 7, 8; the list of known fields).
2. The key `quietTabIcon:<mark>` in `chrome.storage.local` with `{ name, data }` (decisions 2, 8).
3. `src/iconPictureStore.js`: `load`, `get`, `put`, `sweep`. This run adds `missing(marks)`, which asks the storage and not the memory of the page.
4. `src/iconPicture.js`: `redrawPicture(blob)` gives `data` and refuses what cannot be drawn (decision 8). The mark of the file is kept, not computed again.
5. `src/widgetsService.js` alone calls `put` and `sweep`; `getState` loads the pictures; unused ones are removed after a write of the links, never while a link is on its way.
6. "Storage format", Writing, says "the picture first, the links second". This run adds the exception of decision 7 to that section.
7. The limits: 40,000 characters as a goal for one picture, 10 MB of `chrome.storage.local`. The 12 MB of decision 8 follow from them.
8. The state "not on this computer" with its tooltip and its text in Edit link (decision 7). Its text stays as №78 wrote it.
9. A link with `Site`, `Letter` or `Emoji` keeps its mark and its picture (K11; decisions 2, 7; AS-GBK-28).
10. The non-goal about a file of icons, and the sentences of `docs/privacy.md` and `store/*` that №78 writes.
11. The icon `upload` in `src/icons.js`; this run adds only `download`.
12. The size of the package and the number of its files.

## Review focus

- **Scenarios and states:** the order of the writes and what is left after a failure of each; two tabs; a link on its way; the switch from the settings window to the import window (focus, the guard of presses); the starter grid that is replaced without a question.
- **Look and layout:** three sections in the settings window at 1280×800 and lower; the import window when the marked row changes its height; a long file name; both themes.
- **Accessibility and texts:** is it clear before the press what is replaced and where; are the numbers of the text and of the result easy to compare; the announced text of the marked row; the full circle of Tab in all states.
- **Safety:** nothing of a file reaches the page or the storage unchecked; no request goes to an address in `images`.

## Accepted exceptions

1. An import cannot be undone. The text says so and offers an export first (K1).
2. An imported link with an icon by address loads that address when its tile is drawn, as any link does.
3. If a key of a link that was on its way arrives after Replace, it stays in Chrome sync outside the order and is not shown.
4. If another device writes at the same moment as Replace, Chrome sync decides key by key which one wins, as for any change.
5. A picture whose WebP is lossy is encoded once more at an import. At 40 px on the tile this is not visible.
6. A file changed by hand may hold one picture under the mark of another, or a picture of another size, which is then fitted into the square. The person sees it on their own tile and can change it.
7. The system dialog and the place of the download belong to Chrome; if Chrome asks where to save and the person cancels, the line still says "exported". The page is not told.
8. The unit "12 MB" is 12 × 1024 × 1024 bytes.

## Non-goals

- Importing a browser's bookmarks file or files of other extensions. No text mentions it.
- Automatic or scheduled backups, a cloud, a history of versions.
- A password or encryption of the file.
- Choosing single links of a file; merging names, looks or places of links that are already there; Undo of an import.
- The theme, the weather cache, the marks of the first run in the file.
- Anything in the first-run wizard; new screenshots or promo pictures.
- Dropping a file on the page.
