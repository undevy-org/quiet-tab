# Grid backup: export the grid to a file and import it

## Status

`implemented`

Run №80 (`grid-backup`), idea 5, part 1. A new section `Backup` in the settings window saves the whole setup to one file and reads it back: links, weather and system tiles, the city, and the pictures people chose from their own files. Import either adds the links that are missing or replaces the grid.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or meta version is added. The file has a format number of its own.

Amends: `docs/app-settings.md` decision 7 and `docs/app-theme.md` (a third section, two more Tab stops), `docs/icon-upload.md` (pictures travel in this file, a separate file of icons is not needed; "Storage format": "Writing", "Functions" and the table of `src/iconPictureStore.js` get the rule and the function of decision 7 here, in the same pull request as the code), `docs/late-links.md` decision 1 (an edit keeps a link it has not read: Replace is the one exception, decision 6 here).

Related: `docs/icon-upload.md` (run №78, merged; checked against its code, see "Checked against №78"), `docs/unreadable-grid-reset.md`, `docs/tab-return-refresh.md`, `docs/new-device-onboarding.md`, `docs/onboarding-wizard.md`, `docs/post-onboarding-grid.md`, `docs/design-system.md`; code: `src/gridFile.js` (new), `src/widgetsService.js`, `src/widgetsStore.js`, `src/widgetsShared.js`, `src/iconPictureStore.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/surfaces.css`, `src/icons.js`.

Visual reference: private notes, `superpowers/mockups/2026-12-25-grid-backup/`: `settings-*.png`, `import-*.png`, `replace-*.png`. Everything is built from existing components. Where a picture and this text differ, this text is right.

> **Amended by `docs/window-shell.md`** (run 85): decisions 1, 3, 4, "Texts" and "Controls": export and import are steps of the settings window.
>
> **Amended by `docs/bookmarks-import.md`** (run 84): K6 and the first non-goal end: a browser's bookmarks file is imported too. A file is told by its content, not by the row that was pressed, and the filter of the system dialog names both kinds (decision 3).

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
| K12 | 2026-12-25 | The text of Replace says exactly what is replaced where: links, weather tiles and city on all devices, the pictures on this computer only. The form without a city follows from it (not said by Kier). | decision 4, Texts |

K8-K11: "Да, все семь" to the recommendations, with the pictures of the variants. K12: "Да, меняем" to "Меняем текст замены сетки при импорте на точный?" (chat of the coordinating session, no message id).

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. Links of the file are compared with those of the grid by address, as the first-run wizard does. Add link lets one address stand on the grid twice, so the file may hold it twice too: both links are added when the grid has none of them. A link that is on the grid is never changed by `Add missing links`, also when its name in the file differs. Cost: a person who wants the file's names uses Replace.
- R2. `Add missing links` also brings back pictures that links of the grid lack on this computer, if the file holds them. This is how pictures reach a second computer. Cost: one more number in the text.
- R3. `Add missing links` touches no weather tile, no system tile and no city. Cost: none seen.
- R4. A file without a city leaves the current city on Replace. Cost: a grid from someone else keeps your city.
- R5. A link that cannot be read is skipped and counted; the rest of the file is imported. Cost: a damaged file is imported in part, and the text says so.
- R6. Added links take free places by the rule of Add link, with the size they have in the file. Their places in the file are not used: they are about another grid. Cost: the order of the file is kept, its layout is not.
- R7. The file is not encrypted. The text says so in plain words. Cost: a person who shares the file shares the links.
- R8. The texts of Edit link about a picture that is missing here stay as run №78 wrote them ("…until you choose the same file there"), though the file of this run is now a second way. They are Kier's words, their advice still works, and Edit link stands on a store picture. Cost: a person may choose files by hand where one import would do.
- R9. "Empty" in K2 means "no links". So on a grid without links the weather tiles, also moved or hidden ones, and the city are replaced without a question. Cost: a person who has set up only the weather sets it up again.
- R10. Without a single link there is nothing to export, and a file without a link that can be read is not imported, though it may hold a city and weather tiles. Together with K2 this means that no import ever leaves a grid without links. Cost: a setup of weather alone cannot be carried over.

## Terms

- **The file**: the JSON file of `Export grid`.
- **Starter grid**: no link still on its way from Chrome sync, and either no link at all or only links that differ in nothing but their place from what step 2 of the first-run wizard writes: address, name, `Site` icon without a picture, an icon address or an emoji, no color, all options of the text at their defaults, never edited, and the sizes the wizard gives (those of its layout for that number of links, or 2×1 for all). A link with the address of a starter link and anything of the person's own is not one; a link added by hand that equals the wizard's in every listed field cannot be told apart from it and counts as one. In any doubt the grid is not a starter grid, and the import asks.
- **Mark**: the fingerprint of a picture in the link (`iconUpload`, `docs/icon-upload.md`, "Storage format").

## Decisions

1. **The section `Backup`** stands in the settings window between `Appearance` and `About`, in both doors to that window, also in edit mode. It looks like `About`: one card with two rows, 44 px high, each a button over the full width: `Export grid` (icon `download`) and `Import grid…` (icon `upload`). Under the card, always visible, stands the note about personal data. Under it is a line for the result (`role="status"`) and the place of an error (`role="alert"`). Both take no room while empty; a new text is scrolled into view. An error is also the description of the row that was pressed, as long as it is shown (the way of `docs/icon-upload.md` decision 3). A held Enter is one press. A new action clears the previous result and error. *(Amended by `docs/window-shell.md`: there is no section `Backup`: the step `Backup and import` leads to the steps `Export grid` and `Import grid`.)*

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
   - What could not be included is said in the result: links still on their way from Chrome sync (links only, not weather or system tiles), pictures that are not on this computer.
   - The pictures are read from the storage for the export, not taken from the memory of the page. If they cannot be read, there is no file and the error is that of a grid that cannot be read: a file without them would call them "not on this computer".
   - With no link there is nothing to export: an error instead of a file. If links are still on their way, the error says that instead.
   - While the file is being made, the two rows do nothing, the pressed one has `aria-busy="true"`, the wait cursor stands over both, and a second press makes no second file. Closing the window cancels the export: no download.
   - A grid that cannot be read, or was written by a newer version, is not exported: the usual message about it.

3. **Choosing a file.** `Import grid…` opens the system dialog for one `.json` file. Closing it changes nothing. The file is read on the page and goes nowhere. An error stands under the section, and the settings window stays. *(Amended by `docs/window-shell.md`: the row and the step are named `Import grid`, without the three dots; the button `Choose file…` opens the dialog of the system, and an error stands under it. Amended by `docs/bookmarks-import.md`: the dialog names `.json`, `.html`, `.htm` and `.zip`; a bookmarks file opens the folders to mark.)*
   - A starter grid is replaced at once: the settings window closes and the result is shown. "Starter" (Terms) is checked in the stored grid, not in the page.
   - Otherwise the settings window gives way to the window `Import grid`.
   - While the file and the storage are being read, the two rows do nothing, the pressed one has `aria-busy="true"` and the wait cursor stands over both. Closing the window meanwhile cancels the import, for a starter grid too: nothing is written and nothing opens.
   - While a starter grid is being replaced, the settings window is busy as the import window is in decision 4: ×, Escape, the backdrop and the two rows do nothing. The theme and the links of About still answer.
   - An unreadable or newer grid is not touched: the usual message, no import. This holds for the screen of an unreadable grid too, reached through "Options".

4. **The window `Import grid`.** From top to bottom: the title; the name of the file with what it holds; two choice rows, `Add missing links` and `Replace my grid`; a text about the marked one (`role="status"`, the description of the group); with Replace, the button `Export current grid first`; the line of the export result (`role="status"`) and the place of an error (`role="alert"`), without room while empty; `Cancel` and the action. *(Amended by `docs/window-shell.md`: the choice is a step, not a window: no `Cancel`, the arrow leads back. The line about the file describes the group of the choice, not the window. The wait cursor stands over the working button only, and over the whole window during a write. K4 and K8 give way to D1 and K1 there; K9 stays.)*
   - `Add missing links` is marked at the start and has the focus. The action is `Add` (primary, icon `plus`); with Replace it is `Replace` (danger, icon `refresh`).
   - With nothing to add, neither link nor picture, `Add` is disabled and the text says so.
   - `Export current grid first` does what `Export grid` does. The window stays open with the result line and the focus where it was. It is an offer, not a condition.
   - While that export runs, the action, the choice rows and the button itself do nothing (the button has `aria-busy="true"`, the wait cursor stands over all of them), so Replace never comes before the copy is made. Cancel, Escape and the backdrop close the window; then there is no download.
   - An error is also the description of the button that was pressed, as long as it is shown. A new action and a change of the marked row clear the result and the error; a new text is scrolled into view.
   - Marking `Replace my grid` brings the whole warning into view, and the marked row stays whole. `Export current grid first` and `Replace` stand under the body, in the foot of the window; in a window so low that they do not fit, Tab or scrolling brings them into view.
   - The line about the file is the description of the window. A held Enter on a button of the footer is one press: it does not open the settings window from the tile that gets the focus.
   - Cancel, Escape and a click on the backdrop close the window without a change; the focus goes to the Settings tile. The settings window does not come back.
   - While the import runs the window has `aria-busy="true"` and the wait cursor over its buttons and its choice rows; Cancel, Escape and the backdrop do nothing, and the marked row cannot be changed. It stays so however long the storage takes: there is no time limit and no message about waiting. `Export current grid first` does nothing then either: no download and no line.
   - The numbers are counted when the window opens. The action counts again on the stored grid, and the final message tells what was really done.

5. **Add missing links.** The links go in one write, under the lock of the grid:
   - a link of the file whose address is on the grid is left out and counted as already there; so is a link whose id is on its way from Chrome sync (its address is not known yet);
   - links of the file that share an address which the grid lacks are all added;
   - the others are added in the order of the file, up to 200 links in all; the rest is counted as "no room";
   - a link keeps its id if the id is free, else it gets a new one;
   - nothing else moves on the screen; the stored places follow the rule of every edit (at a narrow width the places shown are stored);
   - a failed write, or a grid that cannot be read at that moment, changes nothing: the window stays with the message, as in decision 6.

6. **Replace my grid.** One write, under the lock of the grid. The new tiles, the new order, the city, and the emptying of the old keys go to Chrome sync in a single `set`. Chrome takes such a write whole or not at all, so the grid is never half replaced, and the room of the old tiles is free for the new ones, but for about 50 bytes each.
   - The order of the tiles is that of the file, also when the grid has tiles with the same ids in another order: at a narrow width the order decides which tile gives way.
   - Tiles stand where they stood, on any window width. Tiles that overlap in an edited file are moved apart by the usual rule; a tile without a valid place gets a free one.
   - Weather and system tiles come from the file; one that the file lacks gets its usual place, a weather tile shown, in the same write.
   - A link that was on its way from Chrome sync is replaced too, though this tab has not read it: the whole grid is replaced. This is the one exception to `docs/late-links.md` decision 1.
   - The city of the file is taken; the weather of the old city is not shown for it. The stored weather is matched with a city by its name alone, so when the new city differs from the old one in name, country or coordinates, the stored weather of this computer is removed after the write. If that fails, nothing is said.
   - Pictures of the old grid that no link uses are removed from this computer.
   - The page scrolls to the top. Edit mode stays as it was.
   - A failed write changes nothing. The window stays with the usual message about Chrome sync, and the next press tries again. If the grid cannot be read before the write, the message is "Couldn't read your grid — try again.". When a starter grid was being replaced, the settings window stays with that message.
   - The emptied keys are removed right after the write. If that fails, nothing is said: an empty key takes about 50 bytes and is in no order.

7. **Pictures** follow the links, in a second hold of the lock: for every link on the stored grid, with any icon, whose mark is in the file and whose picture is not on this computer, the picture is stored under the mark of the file, unchanged. Both ways use this one rule, and R2 comes with it.
   - The general rule, which this run adds to `docs/icon-upload.md`, "Writing": a picture may also be written later than its link, in another hold of the lock, if its mark is on a stored link, checked in that same hold. So no other tab takes it for an unused one, and a link that was deleted or got another picture meanwhile brings nothing back.
   - Why not the picture first: the room of the old pictures must be free before the new ones come, since 200 old and 200 new ones do not fit together; and with R2 no link is written at all. A link whose picture is missing is a normal state that the extension already explains (`docs/icon-upload.md` decision 7).
   - "Not on this computer" is asked of the storage, not of the memory of the page (`read(marks)` of `src/iconPictureStore.js`, new: it gives the pictures that are there and fails when the storage does; the export uses it too): another tab may have removed what this page still remembers.
   - If the storage refuses a picture, unused pictures are removed and the write is tried once more, once per import (as in `docs/icon-upload.md` decision 5).
   - A picture that cannot be read (too large, not readable, nothing visible) or stored is counted in the final message; the others go on. If it cannot be found out which pictures are missing here, none is written and all pictures of the file that links of the grid use count as not saved. A second import with `Add missing links` brings it again. Until then the stored colour of a link with `Color: Auto` stays (`docs/icon-upload.md` decision 9).
   - A picture is counted once by its mark, however many links share it, and only if a link of the file uses it. The line about the file counts those of the file. Add counts the ones that this computer lacked: before the press those to be added, after it those stored. Replace and a starter grid count all pictures of the file that are on this computer after the import, so that the number can be compared with the line about the file. Whether a picture can be used is known only when it is drawn, so it is told only after the import.
   - Both ways draw the grid once, after the pictures. They draw what was written; the grid is not read again for it.

8. **A file is not trusted.** Whatever is in it:
   - larger than 12 MB: refused before it is read;
   - not JSON, without `app` and `format`, or without a list of tiles: refused as not ours; with a `format` above 1: refused with advice to update;
   - only known fields are taken from a tile, each kind of tile (link, weather, system) having its own list, so a weather tile brings no address and a link no field of a weather tile; each tile passes the validators of the storage; a link is accepted with an `http:` or `https:` address only, the address of its icon likewise; the stored address and its domain are made from the address in the file by the rule of Add link, and a `domain` in the file is never used (a tile shows it as the address of the link); from `grid` only `x`, `y`, `w` and `h` are taken;
   - names are cut off nowhere: a link with a name over 100 characters (code points, as in Edit link), or one that takes more than 8,000 bytes in Chrome sync (a key holds 8,192 with its name; bytes, not characters, and `<` takes six), counts as one that cannot be read;
   - a value of the wrong kind, or nested however deep, makes that one tile, the city or that one picture unreadable, never the whole file;
   - an id outside `A-Z a-z 0-9 _ -`, longer than 32 characters (those that the extension makes have about 30), or used twice is replaced by a new one: the order of 200 links and the places of those still on their way stand in one key of Chrome sync, which holds 8,192 bytes; with ids of 32 characters it takes 7,972 at most, with 36 it takes 8,772. This concerns the ids of links only: those of weather and system tiles (`weather:*`, `chrome:*`) stay;
   - a place more than 1,000 cells away from the center is not taken: the tile gets a free place;
   - at most 200 links are read; the rest counts as links that cannot be read;
   - a city outside the ranges of latitude and longitude, or over the same 8,000 bytes, is ignored;
   - a picture is accepted only as text that begins with `data:image/webp;base64,`, and only the copy redrawn by the rules of `docs/icon-upload.md` decision 3 is stored; its bytes are taken from the text itself, the import loads no address from the file; the name of a picture is cut to 255 characters (by `shortName`); an entry of `images` with another key, or without such a text and a name, is not a picture of the file and is counted nowhere;
   - every text of the file goes to the page through text nodes.

9. **Other tabs and devices.** Another open tab shows the new grid at its next return, as after any change. On another device a replaced grid arrives as a new grid does; if the first-run wizard is open there, it gives way to it. A dialog open in another tab on a link that is gone answers as it does for a deleted link. In the tab that imports, the strip with `Undo` of Tidy up or Size for all goes, as with any edit. In another tab `Undo` answers with its usual refusal if the import changed the tiles or their places; after an import of pictures alone it works.

10. **After the links are written the import has happened.** This holds for Add, for Replace and for a starter grid that is replaced at once. Whatever fails after that write (reading either storage, storing a picture, removing old keys, pictures or the stored weather):
   - the page draws the new grid, the window closes, and the focus goes to the Settings tile;
   - the chip tells the result in its tone for information (not that of an error), for the usual time, and how many pictures could not be saved. If the storage was cleared meanwhile, "Your grid was reset in another tab." stands before the result of Add (Replace writes the whole grid, there is nothing to tell); a chip with `Reload` stays, without the result;
   - no error is shown, and the import is never offered as something to repeat: `Add missing links` with the same file brings the pictures.

   When Add has no link to write, only pictures, the same holds as soon as the grid has been read. At no step is a message of Chrome or of the code shown: only the texts below and the existing messages about the grid and Chrome sync.

## Texts

*Amended by `docs/window-shell.md`: a working button says `Exporting…`, `Reading…`, `Adding…` or `Replacing…`, and `Import grid` has no three dots; every other message stays word for word in its new place.*

| Where | Text |
|---|---|
| Section heading | `Backup` |
| Rows | `Export grid`, `Import grid…` |
| Note | `The file holds your links, their pictures and your city as plain text — keep it private.` |
| Export, result | `12 links exported.` |
| … links on their way | `Not in the file, still on the way from Chrome Sync: 2 links.` |
| … pictures elsewhere | `Not in the file, not on this computer: 1 picture.` |
| Export, no link | `There are no links to export yet.` |
| Export, no link here, but some on their way | `Your links are still on the way from Chrome Sync. Try again later.` |
| Export, the grid or the pictures cannot be read | `Couldn't read your grid — try again.` |
| Import, too large | `This file is too big to be a Quiet Tab grid file.` |
| Import, not ours | `This isn't a Quiet Tab grid file.` |
| Import, newer format | `This file was made by a newer version of Quiet Tab. Update Quiet Tab to import it.` |
| Import, no link in it that can be read | `There are no links in this file.` |
| Import, the file cannot be read | `Couldn't read this file — choose it again.` |
| Import, the file is read, but the grid or the pictures of this computer cannot be; Add, Replace: the grid cannot be read before the write | `Couldn't read your grid — try again.` |
| Window title | `Import grid` |
| What the file holds | `quiet-tab-grid-2026-12-20.json: 12 links, 1 picture, city Berlin.` (parts that are zero are left out) |
| … links that cannot be read | `1 link couldn't be read.` |
| Name of the group, not visible | `What to do with the file` |
| Rows | `Add missing links`, `Replace my grid` |
| Text of Add | `4 links and 1 picture will be added. Already on your grid: 8 links. No room for 3: a grid holds up to 200 links.` (parts that are zero are left out) |
| … nothing to add | `Nothing new to add. Already on your grid: 12 links.` |
| Text of Replace | `Your links, weather tiles and city are replaced on all your devices, and the pictures on this computer. This can't be undone.` Without a city in the file: `Your links and weather tiles are replaced on all your devices, and the pictures on this computer. This can't be undone.` (K12) |
| Button | `Export current grid first` |
| Actions | `Cancel`, `Add`, `Replace` |
| After Add, in the status chip | `4 links and 1 picture added. Already on your grid: 8 links.` and the same further parts |
| After Replace, in the status chip | `12 links and 1 picture imported.` |
| … parts of both | `1 link couldn't be read.`, `1 picture couldn't be saved.` With pictures not saved and nothing added, "Nothing new to add." is left out |

One of a thing is singular: `1 link`, `2 links`. The messages about an unreadable grid, a newer grid and a failed write to Chrome sync are the existing ones, word for word.

Documents that change with the code: `docs/privacy.md` (what the file holds, that it is made and read on the computer only), `store/privacy-disclosure.md`, `store/listing.md` (one line), `README.md` (one line of the list of features, no picture), `docs/architecture.md`, `docs/design-system.md` and the sample page, `CHANGELOG.md`. The sentences there that say a chosen picture stays on its computer (`store/listing.md`, and the same claim in `docs/privacy.md` and `store/privacy-disclosure.md` where it stands) are amended: the picture also goes into the file that the person exports.

## Controls

*Amended by `docs/window-shell.md`: the controls of the steps are those of that document.*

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
- Then: the stored tiles and the city are equal to those of the first profile, the time stamps of the grid itself aside; the pictures are on the tiles; the grid looks the same at 1280 px; no key of the old grid is left and no key is `null`; the chip says "8 links and 1 picture imported."; all is the same after a reload. With the page scrolled down and the edit mode on, it is at the top after Replace and the edit mode is still on. The same file over the first grid itself, whose links were put in another order meanwhile: the stored order is that of the file.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-03 Add missing links
- Given: the grid of 8, a file with 12 links, 8 of them the same addresses with other names, one of the others with an id that a link of the grid has, two of the others with one and the same address.
- When: the file is chosen; Add is pressed.
- Then: before: "4 links will be added. Already on your grid: 8 links."; after: 12 links, the 8 with their old names and places, the 4 with the names, looks and sizes of the file in free places and with unique ids, both links with the same address among them; weather tiles and the city are unchanged; the chip says "4 links added. Already on your grid: 8 links."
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
- Given: in turn: (a) no link; (b) three untouched starter links; (c) a new installation opened through "Options"; (d) three starter links, one of them renamed; (e) no link here and one on its way from Chrome sync; (f) one link `https://github.com/` added through Add link with its own name and its own picture and never edited since; (g) the starter links of (b), moved; (h) one of them with another size; (i) no link, the weather tiles moved and one hidden, another city.
- When: a file is chosen.
- Then: in (a), (b), (c), (g) and (i) the grid is replaced at once, the settings window closes and the chip tells the result; in (d), (e), (f) and (h) the window `Import grid` opens and nothing is changed: in (f) the picture is still stored. (b) is made by the wizard itself, for every number of links from 1 to 8 in the unit test. After (c), a new tab opens without the first-run wizard.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-07 Export current grid first
- Given: the import window.
- When: Replace my grid is marked, then Export current grid first, then Replace.
- Then: the button is there only with Replace; the download holds the grid as it was; the window stays with "8 links exported." between the button and the footer; choosing the other row clears that line; Replace then works. In a second run reading Chrome sync is held: a press on Replace right after the export button writes nothing, before and after the read ends, the download holds the old grid, and only the next press replaces. In a third run Escape during the held read closes the window, and no download comes.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-08 Nothing to export, and a failed read
- Given: a grid without links; in a second run, a grid whose storage cannot be read at this moment; in a third, `chrome.storage.local` fails at the start of the page and at the export, with two pictures on the grid; in a fourth, no link here and two on their way.
- When: Export grid.
- Then: "There are no links to export yet."; "Couldn't read your grid — try again." in the second and the third; "Your links are still on the way from Chrome Sync. Try again later." in the fourth; no download; the next press after the fault works, with both pictures in the file. With a picture that is not on this computer the result also says "Not in the file, not on this computer: 1 picture."
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-09 Files that are not ours
- Given: the settings window.
- When: these are chosen in turn: a picture named `.json`, an empty file, `[]`, `{}`, a file with `format` 2, a file with no link, a file over 12 MB, a file that was removed after it was chosen, no file (the system dialog closed), a good file.
- Then: the texts of the table (for the removed file "Couldn't read this file — choose it again.", for no file none), each right under the section and announced, one at a time, and it is the description of Import grid… while it is shown; the window and the storage are unchanged; the good file after them opens the import window and the error is gone.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-10 A hostile file
- Given: a file with links to `javascript:`, `data:` and `file:`, a name with `<img onerror>`, an icon address `javascript:`, a picture with a name of 300 characters, unknown fields, a weather tile and a system tile with `url`, `customIconUrl` and `iconUpload` (`javascript:` among them), a link with `role`, `enabled` and `showCity`, each known field in turn as 100,000 nested arrays, the id `__proto__`, an id of 33 characters and one of 10,000, two equal ids, a name of 101 characters, a link of 9 KB, a place at 10^9, sizes 0 and 99, a link to `https://evil.example/` with the `domain` `google.com`, no weather tile of one kind, a city at latitude 500, in a second file a city with a name of 2,700 `<` (over 8,000 bytes in Chrome sync, under them in characters), and in `images` an SVG, an outside address, a broken WebP, a key that is not a mark, and a `name` and a `data` of 100,000 nested arrays. In a third file 200 links, each with its own id of 64 characters; in a fourth, of 32.
- When: Replace.
- Then: only links with `http:` and `https:` are on the grid; the name is shown as text; no script runs and no request leaves the page for anything in `images`; no unknown field is stored, and no field of another kind of tile; the nested values cost at most their own tile or picture; the 200 links of the third file are all imported, those of the fourth keep their ids, and a rename works after each, also (unit test) while all 200 are still on their way (the edit there is a move of a system tile, not a rename); the tile and the storage have the domain `evil.example`; the missing weather tile is there, shown; the city with the long name does not make the write fail; ids are unique and of the allowed form; every tile has a place within 1,000 cells; the city is unchanged; nothing but redrawn WebP is stored, with a name of at most 255 characters; the number of links that could not be read is told.
- Verified by: E2E `dg-115-grid-backup.mjs` and unit tests of `gridFile`

### AS-GBK-11 The write fails
- Given: the write to Chrome sync fails; in a second run, the file is too heavy for the area; in a third, reading Chrome sync fails before the write: when the file is chosen, and (Add, Replace) when the action is pressed.
- When: Replace; the same with Add; the same with a starter grid.
- Then: the sync area, the city and the pictures are exactly as before; the usual message is in the open window (in the third run "Couldn't read your grid — try again.", at the choice of the file in the settings window, for a starter grid too), never a text of Chrome; for a starter grid it is also the description of Import grid…; the focus is where it was; when the fault is gone the next press succeeds.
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
- Given: a file with three pictures on links with `Color: Auto`; the write of the second one fails, also when it is tried again. In a second run every write of a picture fails until an unused picture is removed.
- When: Replace; in the second run Add.
- Then: all links are there; the chip ends with "1 picture couldn't be saved."; that tile shows the letter and its explanation, and its stored colour is the one of the file, also after a reload; an import with Add brings the picture. In the second run all three pictures are stored and the unused one is gone.
- Given (after the write, decision 10): the same file; from the moment the links are written, in turn: reading `chrome.storage.local` fails; writing it fails; reading `chrome.storage.sync` fails; all of these at once.
- When: Replace; Add; a starter grid; and, for the first fault, Add on a grid that has the links and lacks only the pictures.
- Then: each time the tiles on the page are those now stored, all three system tiles among them; no window is open; the chip says "3 links imported." or "3 links added." and "3 pictures couldn't be saved."; with only pictures it says "Already on your grid: 3 links. 3 pictures couldn't be saved."; the text of the fault is nowhere on the page; after a reload the grid is the same, and Add with the same file brings the three pictures.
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
- Given: Tbilisi with loaded weather; a file with Berlin; a second file without a city; a third with Berlin and all weather tiles hidden; a fourth with a city named Tbilisi at other coordinates, imported over Tbilisi with loaded weather.
- When: Replace with each in turn.
- Then: after the first the tiles show Berlin and never a value of Tbilisi under it; after the second the city is still Berlin; the text of Replace names the city only when the file has one; after the third no request to Open-Meteo is made; after the fourth the weather is asked for the new coordinates and no old value is shown, also after a reload.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-19 Two tabs
- Given: tab B is open on the old grid, with Edit link open in a second run; tab A has the import window open.
- When: B adds one of the links of the file, then A presses Add; then A replaces the grid and B is shown again.
- Then: A's chip counts that link as already there and it is on the grid once; B shows the new grid on its return; Save in B's dialog on a link that is gone gives the usual answer and brings nothing back. In a third run B clears the storage while the import window of A is open: after Add the chip of A says "Your grid was reset in another tab. 2 links added."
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
- Then: the stops are those of Controls, each once, in both directions; the arrows change the text and the action, and the text is announced; Enter and Space on Import grid… open the system dialog, a held Enter opens it once; Escape, Cancel and a click on the backdrop each close the import window, and the focus is on the Settings tile, also after a finished import. The line about the file is the description of the import window. A held Enter on Add imports once, opens no window after it and leaves the result in the chip; the next press opens the settings.
- Verified by: E2E `dg-115-grid-backup.mjs` (Escape inside the system dialog: design review only, E2E cannot drive it)

### AS-GBK-23 Narrow and low windows, large font, long name
- Given: windows 1280×800, 1280×600, 500×800, 320×568 and 640×400; font 16 and 24 px; both themes; a file name of 120 characters without a space.
- When: the settings window and the three states of the import window are shown, with an error and with a result.
- Then: nothing goes past the card and the page has no horizontal scroll; Close, Cancel and the action are visible; a focused stop is never under a sticky edge; an error or a result is scrolled into view; with the choice of Replace the whole warning and Export current grid first are in view; the long name breaks inside the card; at 1280×800 with font 16 the settings window needs no scroll.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-24 Quick and repeated actions
- Given: the settings window, then the import window.
- When: a double click on the Settings tile when it lies where ×, Export grid or Import grid… will be; a double click on Export grid; a double click on the action; Escape and a click on the backdrop while the import runs; a press in the first 300 ms of the import window; Tidy up with its `Undo` strip shown, then an import in the same tab, and in another run in another tab.
- Then: the first opens the window and nothing else; at most one download per press and no error; one import; while it runs the cursor over each button and each choice row is `wait`, Escape and the backdrop leave the window and a click on a row leaves the marked one; the early press does nothing; in the same tab the strip is gone, in the other one `Undo` gives its usual refusal; the imported grid stays.
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-GBK-25 The pictures of the store and the README stay true
- Given: the build of `main` before this run and the build of this run, the same data (`store/screenshots/layout.json`), stopped motion, the site icons answered by the test itself (from the network their edges differ from one capture to the next).
- When: the four scenes of the store are shown in both, at 1280×800: the grid light, the grid dark, edit mode with Edit link, step 2 of the first-run wizard.
- Then: each pair is equal in every pixel, and the text of the page is equal. The check compares this run with what was before it: with a base that already has `src/gridFile.js` (every later run) it says so and compares nothing, so that a later change of the grid does not make it red.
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

### AS-GBK-29 Slow answers
- Given: a call of the storage that is held by the test longer than any timer of the page and then succeeds: in turn (a) the `set` of the links, for Replace, Add and a starter grid; (b) the read after the file is chosen, with a grid of 8 and with a starter grid; (c) the read of an export from the settings window.
- When: (a) the action is pressed, or the file is chosen for a starter grid; meanwhile Escape, a click on the backdrop, on × or Cancel, a second press; (b) the file is chosen; meanwhile a press on each row; then in one run nothing, in another × is pressed before the read ends; (c) Export grid is pressed again, and in one run the window is closed.
- Then: (a) the window stays and is busy, there is no message, one write in all, and then the usual result; (b) no second dialog and no download; without × the import goes on as usual; after × nothing opens, nothing is written and no message comes, for the starter grid too; in (a) `Export current grid first` gives no download and no line; in (c) the pressed row has `aria-busy="true"`, the wait cursor stands over both rows, there is one file, and after the close none.
- Verified by: E2E `dg-115-grid-backup.mjs`

## Affected earlier scenarios

Nineteen scenarios were run with the prototype over `main` `f9605aa` on 2026-12-26: 6,618 of 6,674 checks passed, no error; every red one is in this list.

- `dg-105`: the list of sections, the number of buttons and of rows (g5), the Tab circle (g7, g17: two stops more after the theme), the number of texts, icons and rings in the contrast check (g18; each value holds its limit). The window is taller, so the cell under its × is another one: g9 puts the Settings tile there, and in the test's grid that cell is taken by Edit grid. The double click itself is safe: checked on the prototype with the Settings tile under ×, Export grid and Import grid….
- `dg-108`: the list of sections and the Tab circle (g6); g16 looks for cut text in every `role="status"` and takes the new empty line for a cut one: an empty line is left out.
- `dg-109`: the list of windows and of what opens them gets `import-grid` (g1); g6 counts the stops of Tab in a low window (two more) and compares the height of the settings window with that of `main` (687 px instead of 503).
- `dg-111` g4b: the full round of Tab in the settings window has two stops more.
- `dg-97` g1: one more file in the package.
- Green without a change: `dg-01`, `23`, `56`, `59`, `65`, `89`, `90`, `96`, `98b`, `99`, `100`, `106`, `112b` (it opens the settings window), `113`. `dg-100` g14 compares the sample page with the source: the page was built again.

- Unit tests: `test/newtabSource.test.js` (the kinds of windows in the condition of `guardDialogPresses`, who builds a choice row, who calls `closeDesktopDialog`, the ring of a row of About), `test/buildZip.test.js` (51 files).

No expectation is weakened: a changed one is replaced by the number of this spec.

## Measured

On the prototype (private notes, `prototype.patch`) over `main` `f9605aa` (with №77 and №78), 2026-12-26, Chromium 153; the sizes of the windows and of the package are those of the finished code:
- `chrome.storage.sync.set` with many keys is atomic: over the total quota, with one key over 8 KB or over 512 keys it writes nothing. `null` for an old key frees its room within the same `set`: with 98,060 bytes in use, 14 new keys of 7 KB fail without it and pass with it (2026-12-25, `probe.mjs`).
- A key of Chrome sync is counted in bytes of UTF-8, and `<`, U+2028 and U+2029 take six each (`getBytesInUse`). The heaviest link a person can make has about 4,700.
- Faults after the links are written, at each of the places of decision 10, for Replace, Add and an empty grid: the page shows the new grid, the window is closed, the chip tells the pictures that were not saved. The links that the wizard writes, 0 to 8 of them, with its layout and without it, are a starter grid; any other value of any field is not.
- Replace of 200 links by 200: about 70 ms. With 200 pictures of 26,087 characters over 200 others (a file of 5.3 MB): about 0.9 s.
- Pictures kept under `Site`, `Letter` and `Emoji` are exported and come back in all three ways of AS-GBK-28; a link of `Letter` set to `Custom` shows its own picture at once.
- The second try after a refused write, a write that fails for good, a broken picture on a link with `Color: Auto`, a name of 300 characters: as decisions 7 and 8 say.
- The settings window is 687 px high at 1280×800, without a scroll. The import window is 296 px with Add and 388 px with Replace; at 320×568 316 and 428 px without a scroll; at 640×400 Replace scrolls, with its buttons visible.
- **Kier's condition K7.** All eight pictures (four of the store, two of the README, two of the promo) were captured by the script that makes them, from `main` and from `main` with the prototype, with the site icons answered by the test: the files are equal byte for byte. With icons from the network two captures of one and the same `main` differ at the edges of icons already.
- The package: `main` 288,753 bytes, 50 files; with this run **298,010**, 51 files: **9,257** more (the prototype 295,978). The limit is 300,000. The prototype of №79 adds 3,256 to the same `main`, so the second of the two raises the limit (Q-25 of the private notes).

## Checked against №78

`docs/icon-upload.md` is merged. Everything here that rests on it was compared with the code of `main` `f9605aa` on 2026-12-26:

| # | What this run needs | On `main` |
|---|---|---|
| 1 | the field `iconUpload`, 16 hexadecimal digits, optional | as expected |
| 2 | the key `quietTabIcon:<mark>` in `chrome.storage.local` with `{ name, data }` | as expected |
| 3 | `src/iconPictureStore.js` | `load(items)`, `get(mark)`, `put`, `sweep(used)`; `get` knows only what was loaded. This run adds `read(marks)` |
| 4 | `src/iconPicture.js` draws a picture of the file anew | `redrawPicture(blob, { loadImage, createCanvas })` gives `data` only and refuses with a `PictureError`; the `Blob` must have its type. The name is cut by `shortName`, which this run exports |
| 5 | the service alone calls `put` and `sweep`; the pictures are there when the grid is read | the service calls `put` and `sweep`; `sweep` is called by Reset grid in `src/newtab.js` too, with an empty set, which does not touch this run. `getState` of the service loads the pictures but hides a failed read, so the export reads them by `read(marks)` |
| 6 | the order of the writes | "Writing" says the picture first; this run adds the rule of decision 7 there |
| 7 | the sizes | 40,000 characters is where the quality changes, not a limit; the worst picture has 41,111, 200 of them 8.2 MB. The 12 MB of decision 8 hold |
| 8 | a missing picture is a normal state with its own texts | as expected; the texts stay (R8) |
| 9 | the mark and the picture stay with `Site`, `Letter` and `Emoji` | as expected |
| 10 | the non-goal about a file of icons; the sentences of `docs/privacy.md` and `store/*` | written without a promise of a file; this run adds its own sentences |
| 11 | the icon `upload` | is there; this run adds only `download` |
| 12 | the fields of a tile after №77 and №78 | №77 adds none, №78 adds `iconUpload` |
| 13 | keys left as `null` when a removal failed | the marks in use are collected from sync with such keys tolerated (`getUploads`); a unit test of this run holds it |
| 14 | the wait cursor of a busy window | the rule covers the buttons of every window; this run adds the choice rows of its own |

## Review focus

- **Scenarios and states:** the order of the writes and what is left after a failure of each; two tabs; a link on its way; the switch from the settings window to the import window (focus, the guard of presses); the starter grid that is replaced without a question; a fault after the links are written.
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
9. A picture that is stored here with the right beginning but cannot be drawn by Chrome counts as being on this computer: an import does not replace it. Only a storage changed by hand gives one.
10. If the page is closed between the write of the links and that of the pictures (under a second as a rule), the links are there, the pictures are not, and nobody says so at that moment. Each such tile explains it (`docs/icon-upload.md` decision 7), and `Add missing links` with the same file brings the pictures. A mark of an unfinished import would be one more stored key for this alone.
11. Whether the grid is a starter grid is read a moment before the write. A link that another tab adds within these milliseconds is replaced without a question.

12. On a new device, before Chrome sync has brought anything, the grid is a starter grid: a file replaces it without a question, and Chrome sync then decides key by key between it and the grid that arrives, as in 4.
13. A link that is on its way is known by its id only. If the file comes from another profile and has the same address under another id, Add brings it, and the address stands on the grid twice once the key arrives.
14. While Replace is being written, the emptied keys still count: 200 of them take about 9.6 KB, so a grid of more than about 92 KB does not go over another full one. Nothing is changed then, and the usual message about Chrome sync is shown. A grid made by hand is far below that.
15. On another device, or in a request that was already running, a city with the name of the old one and other coordinates may show the old weather until its stored copy ends (30 minutes), as after a change of the city today.
16. In a file changed by hand, tiles that lie on one another at the very edge of the 1,000 cells are moved apart by the usual rule and may end a few cells beyond it. The grid works; a later import of that grid gives such a tile a free place.
17. This exception describes nothing that happens today: the window is a card with steps (`docs/window-shell.md`) and has no sticky footer. `Export current grid first` stands in the foot above `Replace`, and its focus ring is whole on all four sides, also in a window so low that it scrolls (measured at 640 by 400 and 1280 by 320).

## Non-goals

- Importing files of other extensions. No text mentions it. *(A browser's bookmarks file stood here until `docs/bookmarks-import.md`.)*
- Automatic or scheduled backups, a cloud, a history of versions.
- A password or encryption of the file.
- Choosing single links of a file; merging names, looks or places of links that are already there; Undo of an import.
- The theme, the weather cache, the marks of the first run in the file.
- Anything in the first-run wizard; new screenshots or promo pictures.
- Dropping a file on the page.
