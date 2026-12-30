# Bookmarks import: links from the bookmarks file of a browser

## Status

`implemented` 2026-12-27 (run №84)

> **Amended by `docs/wide-windows.md`** (run 91): in the wide look the error of a file stands over the button (decision 3), and the buttons and the text about what will be added stand in the foot, with a list that the page does not limit (decision 4).

> **Amended by `docs/movable-windows.md`** (run 90): one more stop in the head of the settings, `Move window` ("Controls"); a press outside does nothing while the marks on the folders are other than those the step opened with.

Run №84 (`bookmarks-import`), idea 5, part 2. The section `Backup and import` of the settings gets a row `Import bookmarks`, which opens a step. The step reads the HTML file that a browser exports, shows its folders, and adds the links of the marked ones to the grid.

Kier's answers of 2026-12-26 to Q-55, Q-56 and Q-57 are K6 to K9; his decisions about the new look of the windows are K10 to K13. No open question is left.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or meta version is added or changed.

Its base is `main` `89d2462` (with `docs/window-shell.md`). Part A was written on `8d5f59c`.

**Built in two parts, merged as one.** Part A reads the file, counts the room and writes the links; it touches no window. Part B is the row, the steps and the documents. It is built on the shell of the windows of run №85 (`window-shell`, idea 18), which is merged. How a step opens and closes, where the focus goes, what Escape does, how a window scrolls: all this is decided in `docs/window-shell.md`, the spec of run №85, and only used here ("What this needs from the shell").

Amends:
- `docs/grid-backup.md`: K6 and the non-goal about a bookmarks file end here; a file is told by its content and not by the row that was pressed, and the filter of the system dialog names both kinds (decision 3); `Add missing links` gets a second limit, the room in Chrome Sync, for bookmarks only (decision 5).
- `docs/window-shell.md` (run №85): its step `Backup and import` gets a third row, its step `Import grid` opens a bookmarks file too (decision 3), and the head of a window is no landmark for a screen reader ("What this needs from the shell").
- `docs/design-system.md`: the steps of `Import bookmarks`, the row with a checkbox, the block of numbered lines, and the sample page.
- `docs/privacy.md`, `store/privacy-disclosure.md`, `store/listing.md`, `README.md`: see "Documents".
- `test/vocabulary.test.js`: the word "bookmark" stays forbidden for a link, a tile and the grid. It is allowed for the bookmarks of a browser, string by string, on the allowlist.

Related: `docs/grid-backup.md`, `docs/link-dialog-validation.md`, `docs/late-links.md`, `docs/unreadable-grid-reset.md`; code: `src/bookmarksFile.js` (new), `src/gridFile.js`, `src/storeUtils.js`, `src/favoritesShared.js`, `src/widgetsService.js`, `src/widgetsStore.js`, `src/newtab.js`, `src/surfaces.css`, `src/windowShell.js` (one attribute).

Visual reference: private notes, `superpowers/mockups/2026-12-26-settings-redesign/`: `design-language.md` and the frames `now/png/Backup`, `Bookmarks`, `Folders` and `Bm*`. Where a picture and this text differ, this text is right. The pictures of `superpowers/mockups/2026-12-26-bookmarks-import/` show the look before the shell and are no reference any more; its prototype is one for the behaviour.

## Problem

A person who installs Quiet Tab has their links in the browser already, as bookmarks. Today they are added to the grid one by one, by hand.

## Kier's decisions

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | The second source of an import is the HTML file of bookmarks that any browser exports. Bookmarks go only the way of `Add missing links`: folders become a flat list, duplicates are skipped, 200 links are the limit, the total is shown. | decisions 4, 5, 6 |
| K2 | 2026-12-06 | No direct access to the bookmarks of Chrome (`chrome.bookmarks`, a new permission with a warning at the install) and no formats of other speed dials. | Non-goals |
| K3 | 2026-12-06 | How to choose what to take (for example one folder) and the warning about the limit are for the spec. | decisions 4, 5 |
| K4 | 2026-12-06 | The consequences are told before the action. | decision 5 |
| K5 | 2026-12-26 | "Yes, start it", to the question whether to write the spec of the rest of idea 5 now, as the pair of the first run of idea 7 (translated). Later on the same day, to the question when to write the code, before the new look of the windows (idea 18) or after it: "Before, run 84 alone" (translated). Replaced on the same day by K13. | the order of the runs |
| K6 | 2026-12-26 | Q-55 (the way in): "55 and 57 by the recommendations" (translated): a row of its own `Import bookmarks…`, a note about where to get the file under the list, the section `Backup and import`. K10 moves the note into the step. | decision 1 |
| K7 | 2026-12-26 | Q-56 (what to take): "56 - A2" (translated): a list of folders with check marks, and at first everything is marked. The recommendation was to mark nothing. | decision 4 |
| K8 | 2026-12-26 | Q-57 (the size of the new tiles): by the recommendation, 2×1 with the name (the same answer as K6). | decision 6 |
| K9 | 2026-12-26 | "If something concerns the texts, do not write to me about it. Decide questions about texts yourself, without involving me." (translated) So the author of the spec decides the texts here. | "Texts" |
| K10 | 2026-12-26 | In the new look the row opens a step, and the file is chosen there; the errors of the file stand in it. The first screen of the settings has no explanations: they live in the steps. | decisions 1, 3 |
| K11 | 2026-12-26 | No `Cancel` on the steps of an import: the arrow back and the cross are the ways out. | decisions 1, 4 |
| K12 | 2026-12-26 | The height of a window is fixed only while the size of a tile is chosen; errors and results may change it. | decision 4 |
| K13 | 2026-12-26 | Runs go in pairs, and this one goes with idea 18 (run №85). It starts first, with the part without windows, builds its steps on the shell of №85 and is merged second. | "Status" |

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. New links take the free places nearest to the center, by the rule of Add link, as with `Add missing links`. So the links of a folder stand near each other, but not as a row of their own. Cost: a person who wants groups arranges the tiles by hand.
- R2. The icon of a link is `Site`, as in Add link. The icons inside the file are not read: they are untrusted pictures, and a synced link could not carry them. Cost: a site that this Chrome has never opened shows the letter until it is opened.
- R3. A name over 100 characters is cut and ends with "…", and a bookmark without a name gets the name of its site. In a grid file such a link is refused, but there the person wrote the names; here they are titles of pages. Cost: the end of a long title is lost.
- R4. One address in the file twice gives one link, the first one. A grid file may hold a pair on purpose, a bookmarks file holds it by accident. Cost: the second name is lost.
- R5. The import counts the room in Chrome Sync beforehand and takes only what fits, leaving 3,000 bytes free. The room is 100 KB; whether 200 links fit in it depends on their length. Measured next to six links (name / address in characters, how many were added): 40 / 52: 194, the grid is full first; 50 / 70: 187; 60 / 82: 180; 80 / 142: 156; 100 / 200: 139. Without the count the write of longer ones would fail as a whole, and the person would have to guess how many to unmark. Cost: about 3,000 bytes that the import does not fill, six or seven links.
- R6. When not everything fits, `Add` still works and takes the first ones in the order of the file. With everything marked at first (K7) this is what a large file shows when the step opens, so the text says before the press how many are added, how many have no room, and that the first ones are taken. Cost: a person who does not read it fills the grid with links they did not want most, and deletes them by hand or goes back through an exported file.
- R7. `Export current grid first` stands in the step whenever the grid has links: the exported file with `Replace my grid` is the only way back from an import. Cost: one more button.
- R8. A folder in which no bookmark can be added has no row. Cost: a person may look for an empty folder.
- R9. The step with the folders opens with the focus on `All bookmarks`, not on `Add`. Everything is marked and there is no undo, so no key that is still held or pressed twice may import. Cost: a person with a keyboard makes a few more presses (Shift+Tab leads round to `Add`).

## Terms

- **The file**: the HTML file of bookmarks that a browser exports, "Netscape Bookmark File Format". All browsers named here write it with the first line `<!DOCTYPE NETSCAPE-Bookmark-file-1>`.
- **The grid file**: the JSON file of `Export grid` (`docs/grid-backup.md`).
- **A folder's row** stands for the folder and everything inside it, on every level.
- **The shell**: the common frame of the new windows, built by run №85: the title with the arrow back and the cross, the steps, the rows, the buttons.
- **Room**: how many more links fit, by both limits: 200 links on the grid and the bytes of Chrome Sync.

## Decisions

1. **The way in (K6, K10, K11).** The step `Backup and import` of the settings has a third row, `Import bookmarks`, under `Import grid`, with the same look and the line `From a browser's HTML file`. It opens the step `Import bookmarks`.
   - The step says where the file comes from, with three numbered lines for Chrome, and has one button, `Choose file…`. The focus goes to the button and past the text, so the sentence and the lines are its description, as in the steps of `docs/window-shell.md` decision 4.
   - The button opens the system dialog for one file. Its filter is `.json,.html,.htm,.zip`, and it is the same in the step `Import grid`, because each step takes both files (decision 3); otherwise the file would be grey in the dialog. A ZIP is offered so that it can be explained. Closing the dialog changes nothing, and the focus stays on the button.
   - While the file is read, the button is busy, after 200 ms it says `Reading…`, and the other controls of the step do nothing. Leaving the step is allowed and drops the file, as the shell has it.
   - No note about bookmarks stands anywhere else.

2. **Reading.** The page reads the file on this computer and sends it nowhere. No new permission.
   - Comments go first, whole, with everything in them; one that does not end takes the rest of the file. A link in a comment is not a bookmark.
   - Then the page walks the tags and their attributes by the rules of HTML for tags, attributes and comments, so a link is taken where a browser would see one, with the exception of two places that no bookmarks file has ("Accepted exceptions"). Its white space is the five characters of HTML (tab, line feed, form feed, carriage return, space): a no-break space does not end the name of a tag. `</dl-x>` is not `</dl>`; a tag inside the value of an attribute is not a tag. Tags as loose as HTML allows are read: no space between attributes, `<A/HREF=…>`, an address without quotes. The folders come from `dl` and `h2` to `h6`. A tag that is not of the format (`a`, `h1` to `h6`, `dl`, `dt`, `dd`) is text.
   - `DOMParser`, which runs no script and loads nothing, gets no tag of the file. It gets a flat list that the page writes itself, one element with an address and a name for each bookmark and folder, with nothing in one another, and only decodes the entities. Nothing of its document is ever put into the page: only strings are taken from it, and they are shown by `textContent`.
   - A tag whose end never comes, for example after a quote that is not closed, takes the rest of the file, as in a browser.
   - From a bookmark: `HREF` and the text. From a folder: its heading (`H2` to `H6`) before a `DL`. Nothing else: `ICON`, `ICON_URI`, dates, tags, keywords, descriptions (`DD`) and separators are ignored.
   - Spaces and line breaks in a name become one space. HTML entities and any alphabet read as they should; the file is UTF-8.
   - An address is taken only when it begins with `http:` or `https:` and Add link would accept it. The scheme is asked first, because the rule of Add link completes what a person typed: it would turn `javascript:1` into the site `https://javascript:1/`. All others (`javascript:`, `chrome:`, `file:`, `data:`, `about:`, `place:` of Firefox, `ftp:`, an address that is too long) are counted as bookmarks that can't be added.
   - A name longer than 100 characters is cut to at most 100 with "…" as the last one (R3). A character here is a code point, as in the limit of Add link; the cut falls between signs as a person sees them, so a flag, a family or a skin tone is kept whole or left out.
   - The name of a folder is cut in the same way at 200: every folder inside it says the name again to a screen reader, so a name of 1 MB with 2,000 folders in it would be 2 GB of text.
   - More than 100 lists (`DL`) open at once, the outer one included, are refused as not a bookmarks file. So is any file on which the reading fails in a way that is not foreseen here: an error of the code is never shown.
   - So no file of 64 MB can hang the tab by its nesting: files made for that, of 0.1 to 4 MB, are refused within 0.1 s. `DOMParser` on the file as it is could: 16,000 lists in one another with links that are not closed (768 KB) hung the tab for 48 s. The time grows only with the number of bookmarks and folders: 20,000 bookmarks in 2,000 folders open in 0.3 s; a file made for it, 64 MB of millions of the shortest links or of addresses that are none, holds the tab for up to 40 s, in line with its size, and is then read or refused as any other.

3. **Which file it is.** Both import steps take both files. The content decides, in this order, and the first answer counts:
   1. The first bytes of a ZIP (`PK\x03\x04`): the text about the ZIP, in both steps and at any size.
   2. The kind: the first character after a byte order mark and white space is `<` for bookmarks and `{` for a grid file. Any other content, an empty file too, is judged by the step in which it was chosen, as a bookmarks file in `Import bookmarks` and as a grid file in `Import grid`.
   3. The size, by the limit of that kind, or for any other content by that of the step, before the whole file is read: 64 MB for bookmarks (5,000 bookmarks with icons take 8 to 58 MB), 12 MB for a grid file, as today.
   4. For bookmarks, the first line: after a byte order mark and white space the file begins with `<!DOCTYPE NETSCAPE-Bookmark-file-1`, in capital or small letters. Any other HTML is not a bookmarks file, with links in it or without.
   5. A file with that first line and no bookmark that can be added, also with nothing else in it: `There are no bookmarks in this file that can be added.`

   What follows from it:
   - A bookmarks file in `Import grid` opens the step with the folders (decision 4). A grid file in `Import bookmarks` does what it does in `Import grid`: it opens the choice, or replaces a starter grid at once; if that write fails, the message stands in the step in which the file was chosen. The arrow back leads to the step in which the file was chosen.
   - Errors stand in the step, under `Choose file…`, one at a time; the button is described by the error, and another file can be chosen at once. The texts are in "Texts".
   - A grid that is unreadable or newer is not touched: the message of `Import grid` in the same place, and no step with folders.

4. **The step with the folders (K7, K11, K12).** It has the title `Import bookmarks` too and follows the step with the file. From top to bottom: the name of the file with what it holds; the list of folders; the text about the choice; the place of the result of the export and of an error; `Export current grid first`; `Add`. The two buttons are as wide as the step, one under the other. In a low window they do not stay at the bottom edge, where they would cover the list and the text: they are reached by scrolling (S12).
   - **The list** has one row per folder in the order of the file: a check mark, the name, the number of bookmarks that can be added, with those of the folders inside. The first row is `All bookmarks`. If the file has bookmarks outside every folder as well as folders, `Not in a folder` is the second. Each level is moved 18 px to the right, up to the fifth; deeper ones stand under the fifth.
   - A file without folders has no list: the line about the file, the text and the buttons.
   - Marking a row marks everything inside it; unmarking unmarks it. A row with a part of its bookmarks marked has a dash in place of the check mark, and its number says `12 of 42`. A press on it marks all.
   - The line about the file counts first the bookmarks that can be added, the same number as in `All bookmarks`; those that can't be added are not in it and are named after it.
   - A folder with an empty name is `Unnamed folder`. Folders with the same name are separate rows; a screen reader hears which folder each one is in.
   - **At first everything is marked** (K7), whatever the size of the file. So the text about the choice says at once how many links will be added and how many have no room.
   - One press on `All bookmarks` unmarks everything; then the folders that are wanted are marked. `Add` is disabled while nothing would be added.
   - The first row, `All bookmarks`, has the focus (R9); in a file without folders, where there is no list, it is on `Export current grid first`, and on an empty grid on the arrow back: never on `Add`. Enter does nothing on a row, held or pressed again. Space unmarks, which imports nothing.
   - The list scrolls by itself: six rows and a half, and fewer in a low window or with a larger font, so that the text about the choice stays in view; always a number of one-line rows and a half, at least three and a half, so that the cut one says there is more (a name in two lines moves the cut, and Chrome before 125 can end the list between two rows). A name can make a row higher than the list; while such a row has the focus, its check mark and its number stay in view. Everything else scrolls as the shell scrolls.
   - A click in the first 300 ms does nothing on a row and on a button, as in the other windows opened from a click. A quick second click on the same row is a second press: the text about the choice may change the height (K12), but a row stays under the pointer. For that the top edge of the window goes one way while this step is shown: up, when the text needs more room than it ever had in this step, and never down again when the text gets shorter; the place under a shorter window stays free. It is counted anew when the step changes or the page is resized. The one case left, a text longer than all before it, is in "Accepted exceptions".
   - A change of a mark clears the line with the result of the export or with an error, as a change of the choice does in `Import grid`.
   - The arrow back leads to the step with the file. The marks are not kept: a file chosen again starts with everything marked. The cross closes the window without a change.

5. **The text about the choice** (`role="status"`) is counted anew at every change, on the grid as it was when the step opened. It has one of four forms:
   - **something will be added**: how many links; how many addresses are on the grid already; how many repeat in the file; how many have no room, which of the two limits it is, and that the first ones in the file are taken; `There's no undo.` when the grid has links;
   - **nothing new**: `Nothing new to add.` with the same numbers;
   - **there is something new and no room for any of it**: only that there is no room, and which limit it is. With something marked this is asked of what is marked, with nothing marked of the whole file;
   - **nothing is marked**: `Choose what to add.`, and how much room there is, if not everything in the file fits. This is the moment to choose folders, and the number is what to choose by. While something is marked, this sentence is not needed: the count says it.

   **How the room is counted.** The new links are taken in the order of the file, each address once, up to the first one that does not fit; none after it is tried, also a shorter one. Two limits end the count: 200 links on the grid, and the bytes of Chrome Sync less the 3,000 that stay free (R5). The one that ends it first is named. With nothing marked the number is counted over the whole file. When the bytes are the limit, it is an estimate for any other choice, because links differ in length; as soon as something is marked, the text counts exactly that.

6. **Adding.** `Add` does what `Add missing links` does (`docs/grid-backup.md` decision 5): one write, under the lock of the grid, everything counted again, by the same count as in decision 5, on the stored grid and the free bytes, both read under that lock. It changes no link that is there, no weather tile, no system tile and no city, and it never replaces a grid, also an empty or a starter one.
   - A new link: the address, the name, the icon `Site`, no color, the usual texts on the tile, **2×1** (K8), so that the name is seen. Bookmarks are often several pages of one site, and at 1×1 they would look the same.
   - The window closes and the message says what was done, in the same words as before the press. The focus goes to the Settings tile, as after `Import grid`.
   - While it runs, the window is busy, and after 200 ms the button says `Adding…`: the rows, `Export current grid first`, the arrow back, the cross, Escape and the backdrop do nothing. A second press adds nothing twice.
   - A failed write changes nothing. The step stays with the marks and the usual message; `Add` tries again.
   - If another tab added the same links meanwhile, the message says that they are on the grid already.

7. **`Export current grid first`** (R7) does what it does in `Import grid`: it saves the file, the step stays, the marks stay.

## What this needs from the shell

The mechanics are those of `docs/window-shell.md`; this spec invents none. Compared with the finished spec and code on `main` `89d2462`: everything is there.

| # | Needed | For | In the contract |
|---|---|---|---|
| S1 | A row in the step `Backup and import`: name, a line under it, a chevron; it opens a step | decision 1 | yes: the row group, `note`, `open` |
| S2 | A step that opens from code after a wait, with data of its own, and the arrow back leads to the step it was opened from | decisions 3, 4 | yes: `shell.open(step, { from: button })`, rules 1 and 2: the focus comes back to `Choose file…`, also when it had left the button during the reading |
| S3 | A step names the control that gets the focus when it opens. Without a name it could be `Add` on an empty grid, so this step always names one. The control named so may be described by texts of the step, the arrow too | R9, "Controls" | yes: `focus`, which may give back `screen.arrow`, and `describeBy`. The arrow is one node for all steps, so this step takes its description away when it is left |
| S4 | While a write runs, the arrow back, the cross, Escape and the backdrop do nothing. Reading does not hold the window: its result is dropped | decisions 1, 6 | yes: `isBusy`, rule 5, `busy`; the backdrop and `aria-busy` on the card (the wait cursor) are the page's, as in `Import grid` |
| S5 | A click in the first 300 ms after a step has opened does nothing, also when a file has opened it | decision 4 | yes: rule 4 |
| S6 | Buttons as wide as the step, one under the other, main and second, with an icon and a text for the wait; the places of an explanation, a result and an error | decisions 1, 3, 4 | yes: `createWindowButton`, `createWindowActions` with `data-stack`, `busy`, `say`, `fail` |
| S7 | A list inside a step may scroll by itself, and a focused row is never under the title that stays on top | decision 4 | yes: rule 6, the title stands outside the scrolling body. The list that scrolls inside that body is of this run, the shell does not scroll it: the box of a row covers the whole row, so the browser brings the whole row into view with the focus (AS-BMI-20, 22) |
| S8 | Inside one step the top edge of the window does not come down when the content gets shorter, also after it had gone up for a longer one | decision 4, AS-BMI-19 | yes: rule 7, AS-WSH-08 |
| S9 | A close after the work is done: the message on the grid, the focus on the Settings tile | decision 6 | the page's, as after `Import grid` |
| S10 | What opens for a grid file in `Import grid` can be opened from another step | decision 3 | yes: "What the other specs do with it" |
| S11 | A quick second click on a row with a checkbox counts as a second press | decision 4 | yes: rule 4, every press on a checkbox counts |
| S12 | The result and the error above the two buttons, as in the frame `BmFail`, and the buttons not sticking in a low window | decision 4, AS-BMI-22 | yes: `lines` above buttons in the body |

This run brings two parts of its own, because nothing else uses them yet: the row with a checkbox, made of the shared classes `row-group` and `row`, and the block of numbered lines.

One repair of the shell comes with this run: its head, a `header`, was read as a landmark `banner` inside the dialog on every step. It gets `role="presentation"`; nothing on the screen changes (AS-BMI-21).

## Texts

New; chosen by the author of the spec (K9). The names of files and the numbers are examples; numbers from 1,000 have a comma.

| Where | Text |
|---|---|
| the row, and the line under it | `Import bookmarks`, `From a browser's HTML file` |
| the step with the file | `Bookmarks come as an HTML file that a browser exports.` Numbered: `Open Bookmark manager in Chrome`, `Click the three dots`, `Choose Export bookmarks` |
| its button; while it reads | `Choose file…`; `Reading…` |
| the title of both steps | `Import bookmarks` |
| about the file | `bookmarks.html: 1,529 bookmarks in 25 folders.` Without folders: `flat.html: 7 bookmarks.` One: `1 bookmark in 1 folder.` |
| after it | `2 bookmarks can't be added: Quiet Tab doesn't open their addresses.` One: `1 bookmark can't be added: Quiet Tab doesn't open its address.` |
| the name of the list, hidden | `Folders to add` |
| rows | `All bookmarks`, `Not in a folder`, `Unnamed folder` |
| hidden, after the name of a nested folder | `, in Work` |
| everything unmarked | `Choose what to add.` |
| after it, not everything fits | `There's room for 194 more links, not for everything.` |
| no room at all | `There's no room for new links: a grid holds up to 200 links.` or `There's no room for new links: Chrome Sync, where your grid is kept, is full.` |
| the choice | `56 links will be added. Already on your grid: 1 link. Repeated in the file: 1 link. There's no undo.` Parts that are zero are left out. |
| the choice, not everything fits | `194 links will be added. Already on your grid: 1 link. No room for 1,334: a grid holds up to 200 links. The first ones in the file are taken. There's no undo.` |
| the second limit | `No room for 80: Chrome Sync, where your grid is kept, is full.` |
| `Add` while it writes | `Adding…` |
| the message | `56 links added.` and the same parts without `The first ones in the file are taken.` and `There's no undo.` |

Errors in the step with the file, new:

| When | Text |
|---|---|
| any other HTML, a text, an empty file | `This isn't a bookmarks file. Export your bookmarks from the browser as an HTML file and choose that.` |
| a ZIP, in both steps | `This is a ZIP archive. Open it and choose the file Bookmarks.html from it.` |
| no bookmark that can be added | `There are no bookmarks in this file that can be added.` |
| over 64 MB | `This file is too big to be a bookmarks file.` |

As they are today: `Nothing new to add.`, `Couldn't read this file — choose it again.`, the messages of an unreadable and a newer grid, the message of a failed write, `Export current grid first`, `Add`. `Choose file…` and `Reading…` are the same words as in `Import grid`.

"Folders" in the line about the file counts the rows that are folders: without `All bookmarks` and `Not in a folder`.

## The files of the browsers

| Browser | What differs | Source |
|---|---|---|
| Chrome, Edge | A comment at the head. The bookmarks bar is a folder; the bookmarks of `Other` and `Mobile` stand outside every folder. `ICON` holds a PNG. In an address only the quote is escaped. | Chromium, `chrome/browser/bookmarks/bookmark_html_writer.cc`. Edge is built on Chromium; its file was not read. |
| Firefox | A `META` with a policy, `ICON_URI`, `SHORTCUTURL`, `TAGS`, `HR`, a `DD` between the heading and its list, `place:` addresses. | Firefox, `toolkit/components/places/BookmarkHTMLUtils.sys.mjs` |
| Safari | No outer `DL`: the folders stand at the top. `H3 FOLDED`, folders with an empty name, the reading list as a folder, no icons. New versions export a ZIP with `Bookmarks.html` in it. | Fixtures of `duckduckgo/apple-browsers`, `shaarli/netscape-bookmark-parser`; Apple's Safari User Guide |

The way to the file in Chrome: Google Chrome Help, "Create, find and edit bookmarks" (support.google.com/chrome/answer/96816).

## Controls

| Control | Name for a screen reader | Size | Focus |
|---|---|---|---|
| `Import bookmarks` | the text and the line under it | a row of the shell | as the shell |
| `Choose file…` | the text; described by the sentence and the three lines, and before them by the error, if there is one | a button of the shell | as the shell |
| a folder's row: a native checkbox | `Work, in Bookmarks bar, 21`; mixed: `…, 12 of 42` and the state "mixed" | the whole row, at least 42 px high, on purpose less than the 48 px of the other rows: the list is long; the box 20 px | an outline of 2 px inside the row |
| `Export current grid first`, `Add` | the text | buttons of the shell | as the shell |

The order of Tab is the order of the screen: the title with its controls, then every row, `Export current grid first`, `Add` (when it is enabled); how the circle closes is the shell's. Space changes a row. Each row is a stop: a list of native checkboxes is what screen readers know. *(Amended by `docs/movable-windows.md`: the title with its controls has one stop more, `Move window`, before the cross. A press outside does nothing while the marks on the folders are other than those the step opened with; the arrow back, the cross and Escape work as before.)*

The list is a group named `Folders to add`, described by the line about the file and the text about the choice. A step opens inside an open window, whose own description is not read again, so the group carries both. In a file without folders there is no group, so the control that gets the focus (`Export current grid first`, or the arrow back on an empty grid) is described by both, and `Add` too: what can be added is heard when the step opens, also when `Add` is disabled.

## Contrast

Measured on the prototype and again on `main` `8d5f59c`, in both themes, with `prefers-contrast: no-preference` and `more`, at rest and with the pointer on the row; the lowest of all eight:

| What | Lowest | Where | Needed |
|---|---|---|---|
| the name | 10.75 | dark, pointer | 4.5 |
| the number | 4.75 | dark, pointer | 4.5 |
| the edge of an empty box to the row | 3.03 | light, pointer | 3 |
| the edge of an empty box to its inside | 4.14 | light | 3 |
| a marked box to the row | 10.75 | dark, pointer | 3 |
| the check mark and the dash to the box | 16.60 | dark | 3 |
| the focus outline to the row | 3.75 | light, pointer | 3 |

The window has a background of its own, so the glow of the page does not change these numbers. With `prefers-contrast: more` the list has an edge like the lists of the shell. The colors are the tokens of the accepted look (`--soft-fill`, `--panel`, `--text`, `--muted`); if the shell changes a token, the numbers are measured again. In forced colors a box has the edge `CanvasText`, a marked one is `Highlight` with the mark in `HighlightText`, and rows are divided by lines.

## Acceptance scenarios

All by `dg-119-bookmarks-import.mjs`. "A grid" is a readable grid with six links and a city, 1280×800, unless said otherwise. All bookmarks in the test files are invented.

### AS-BMI-01 The way in (K6, K10, K11)
- Given: a grid, the settings window open
- When: the person opens `Backup and import`, then `Import bookmarks`, presses `Choose file…` and closes the system dialog; then goes back by the arrow
- Then: the third row is `Import bookmarks` with its line; the step has the sentence, the three numbered lines and one button, and no `Cancel`; the focus is on the button, which is described by the sentence and the lines; the system dialog is for one file; closing it changes nothing and the focus is on the button; the arrow leads to `Backup and import`. On the first screen of the settings and in `Backup and import` there is no note about bookmarks
- Verified by: E2E

### AS-BMI-02 The main way
- Given: a grid that has `https://github.com/`; a file as Chrome writes it: a bookmarks bar with links, `Work` with `Clients` in it, `Recipes` with one address twice; `Travel`; three bookmarks outside
- When: the person chooses the file and presses `Add`
- Then: before the press the text tells the numbers that the message tells after it; the grid has the new links at once and after a reload; no tile that was there has moved; the grid has no link twice
- Verified by: E2E

### AS-BMI-03 Folders inside folders
- Given: the folders of AS-BMI-02
- When: the person unmarks `All bookmarks`, marks `Clients`, then `Work`, then unmarks `Clients`
- Then: `Work`, `Bookmarks bar` and `All bookmarks` are mixed, then `Work` is marked, then mixed again; the numbers say `12 of 21` and the like; the text follows each step; only the links of the marked folders are added
- Verified by: E2E

### AS-BMI-04 Everything is marked at first (K7)
- Given: a file with folders, and one without
- When: each is opened; Enter is pressed twice and held; then Space
- Then: every row is marked, no step has the focus on `Add`, the text says how many links will be added, `Add` is enabled; the focus is on `All bookmarks`; Enter adds nothing and the step stays; Space unmarks every row at once, the text is `Choose what to add.`, `Add` is disabled. In the file without folders the focus is on `Export current grid first`, and on an empty grid on the arrow back
- Verified by: E2E

### AS-BMI-05 More than 200 links
- Given: a grid with six links; a file with 1,500 bookmarks in 25 folders, with names up to 40 characters and addresses up to 50, so that Chrome Sync is not the limit
- When: the step opens; the person unmarks `All bookmarks`; marks folders with more bookmarks than there is room; presses `Add`
- Then: at once the text says how many will be added, how many have no room, and that the first ones in the file are taken; with nothing marked it says how much room there is; then the numbers of the marked folders, and with nothing marked again the first number; the first ones in the order of the file are added, 200 links in all; the message says the same numbers. On a full grid the text says that there is no room, and `Add` stays disabled whatever is marked
- Verified by: E2E

### AS-BMI-06 The room of Chrome Sync
- Given: a storage filled so that about 20 links fit; bookmarks with long names and addresses
- When: the person unmarks `All bookmarks`, marks it again, with 98 bookmarks in the file, and presses `Add`
- Then: the text names Chrome Sync, not the 200 links; with nothing marked it says `There's room for N more links, not for everything.`, and N is the number that the text names with everything marked and that the message names after `Add`; the links added are the first N new ones of the file, also when a shorter one stands after them; the write succeeds; at least 2,500 bytes stay free (3,000 less the inaccuracy of the count). If less room is left at the press than when the step opened, fewer are added and the message says how many. The same file again adds at most one link more. With a storage in which no link fits, the text says that Chrome Sync is full, marked or not, and `Add` is disabled
- Verified by: E2E

### AS-BMI-07 Duplicates
- Given: a file whose addresses are all on the grid, one of them twice
- When: it is opened
- Then: `Nothing new to add.` with both numbers; `Add` is disabled. The same address in two marked folders is added once and counted once as repeated; with one of the folders marked it is not counted
- Verified by: E2E

### AS-BMI-08 An empty and a starter grid, the first run
- Given: a grid without links; a grid with the starter links of the wizard; a new profile, its settings opened by the address `?settings` before the first-run wizard was ever finished
- When: bookmarks are added; in the new profile a new tab is opened after it
- Then: the same step; the links that were there stay; the city and the weather tiles do not change. Without links there is no `Export current grid first` and no `There's no undo.` In the new profile the new tab shows the grid with the added links and no wizard, as after the import of a grid file (AS-GBK-06), and no city is asked for
- Verified by: E2E

### AS-BMI-09 Addresses that are not taken
- Given: bookmarks with `javascript:1`, `javascript:alert(1)`, `chrome://settings/`, `file:///x`, `data:text/html,x`, `about:blank`, `place:sort=8`, `ftp://a.example/`, an empty address, one of 5,000 characters, among ten good ones
- When: the file is opened and all is added
- Then: the line about the file says `10 bookmarks` and then how many can't be added; they are in no row; none becomes a link. A file with nothing else gives the error `There are no bookmarks in this file that can be added.`
- Verified by: E2E and unit tests

### AS-BMI-10 Names
- Given: a name in Cyrillic with `&amp;`, `&lt;b&gt;` and a line break; no name; 300 characters; at the place of the cut, each in a name of its own: an emoji, a flag, a family of several people joined into one sign, a hand with a skin tone
- When: they are added
- Then: entities are characters, spaces are single, tags are shown as text; without a name it is the site; the long ones have at most 100 characters with "…" at the end, and the emoji, the flag, the family and the hand are whole or not there
- Verified by: unit tests, E2E for the tile

### AS-BMI-11 The files of the browsers
- Given: one file in the form of each: Chrome, Firefox, Safari
- When: each is opened
- Then: the folders and numbers are right, by the table "The files of the browsers": bookmarks outside folders, a `DD` between the heading and the list, no outer `DL`, a folder without a name, a byte order mark at the start, the comment at the head of the Chrome file (`DO NOT EDIT!`). Bookmarks written as `HREF="…"ADD_DATE="1"`, `<A/HREF=…>` and with an address without quotes are read too
- Verified by: E2E for one file of each, in the real parser; unit tests of the folders and tags on a stand-in for it (Node has no `DOMParser`)

### AS-BMI-12 Not a bookmarks file
- Given: an ordinary HTML page with links; a text; an empty file; a ZIP, also one over 64 MB; a text over 64 MB; a file with the right first line and nothing in it; the right first line in small letters after a byte order mark and empty lines, with one good bookmark; a bookmarks file over 64 MB. Separately: a ZIP; a bookmarks file over 12 MB; 12 MB and one byte of spaces
- When: each is chosen in `Import bookmarks`, the three named separately in `Import grid`
- Then: the step stays, with the text of "Texts" under the button, one at a time, and it comes first in the description of the button: the page, the text and the empty file are not a bookmarks file, the file with nothing in it has no bookmarks that can be added, the ZIP is a ZIP at any size and in both steps; the text and the bookmarks file over 64 MB are too big to be a bookmarks file, the spaces are too big to be a grid file. The one in small letters and the bookmarks file over 12 MB open. After an error the next good file opens the folders, and after the arrow back no old error is there
- Verified by: E2E

### AS-BMI-13 The other step
- Given: a grid file and a bookmarks file
- When: each is chosen in the step of the other; then the arrow back is pressed
- Then: the attribute `accept` of the file input is `.json,.html,.htm,.zip` in both steps; what that file opens is the same as from its own step; the arrow leads to the step in which the file was chosen
- Verified by: E2E

### AS-BMI-14 A hostile file
- Given: files that all begin with the first line of a bookmarks file: one with `script`, `img` with `onerror`, `iframe`, `style` with `@import`, `ICON` and `ICON_URI` that lead to a server; a name that is HTML; a link in a comment; 3,000 lists in one another; 100 and 101 lists; a quote that is not closed in a tag before a good bookmark; `<DL></dl-x><p><DT><A HREF="https://a.example/">x` 16,000 times; `<A HREF="https://a.example/">x` 118,000 times with a no-break space (U+00A0) after `<A`, alone and after one good bookmark; 50,000 folders with one bookmark in each
- When: it is opened and added
- Then: no script runs, no request leaves the page for any of these addresses, the name is shown as text; the link in the comment is not added; both deep files are refused within 1 s, 100 lists open and 101 are refused; nothing after the quote that is not closed is a bookmark; the file with no-break spaces answers within 1 s, alone with `There are no bookmarks in this file that can be added.`, after the good one with that one bookmark; the 50,000 folders open within 10 s
- Verified by: E2E, unit tests

### AS-BMI-15 A big file
- Given: 26 MB, 20,000 bookmarks in 2,000 folders
- When: it is opened, `All bookmarks` is unmarked and marked again, `Add` is pressed
- Then: the folders are there within 3 s, a mark answers within 0.3 s, the links are there within 3 s
- Verified by: E2E

### AS-BMI-16 The write fails, the grid cannot be read
- Given: the folders with marks; Chrome refuses the write once. Separately: an unreadable grid, a grid of a newer version; a starter grid and a grid file chosen in `Import bookmarks`, when Chrome refuses the write once
- When: `Add` is pressed, a mark is changed and changed back, `Add` is pressed again. Separately: a file is chosen
- Then: the message about Chrome Sync between the text about the choice and the two buttons, the step and the marks stay, nothing changed; the change of a mark clears the message; the second press adds. Separately: the message of `Import grid` under the button, no folders, nothing written; for the starter grid the message of the failed write stands under `Choose file…` of `Import bookmarks`, the grid is what it was, and the same file chosen again replaces it
- Verified by: E2E

### AS-BMI-17 Two tabs
- Given: the folders are open in two tabs with the same marks
- When: `Add` is pressed in one, then in the other
- Then: the second adds nothing twice, its message says how many are on the grid already, and its grid shows the links of the first
- Verified by: E2E

### AS-BMI-18 Export first
- Given: the folders with marks on a grid with links
- When: the person presses `Export current grid first`, adds, then imports the saved file with `Replace my grid`
- Then: the file is saved, the step and the marks stay; at the end the grid is what it was
- Verified by: E2E

### AS-BMI-19 Waiting, quick and repeated actions
- Given: the folders; a slow storage. The reading and the write each answer after 2 s, and separately at once
- When: `Add` is pressed three times; the file is chosen by a double click whose second click falls on the page; rows, the arrow back, the cross, Escape and the backdrop are pressed while it runs; the arrow back is pressed while a large file is read; a slow double click on `Choose file…`; two quick clicks at one point of a row, near its top edge and in its middle, also on `All bookmarks` at 1280×800 with the longest text (every part of it, Chrome Sync the limit), which gets shorter by the first click
- Then: after a wait of 200 ms `Choose file…` says `Reading…` and `Add` says `Adding…`, the button that works has `aria-busy="true"`, and the other controls that decisions 1 and 6 name do nothing; when the answer comes, the folders open, and the window closes with its message. With an answer at once neither word is seen. The file that was left opens no step later; one write; nothing changes and the window stays until the end; a click in the first 300 ms presses neither `Add` nor a row; the two quick clicks unmark and mark, and between them no row has moved (0 px)
- Verified by: E2E

### AS-BMI-20 Keyboard, the full circle
- Given: the step with the file, and the folders with `Add` disabled and enabled
- When: a full circle of Tab and of Shift+Tab from the first and from the last stop; Space on rows; Enter on `Add`; Escape
- Then: the stops are those of "Controls" and the focus never leaves the window; the focused row is scrolled into view with its whole outline; one that is higher than the list fills it, with its check mark and number in view; after `Add` and the cross the focus is on the Settings tile; Escape does what the shell says
- Verified by: E2E

### AS-BMI-21 Screen reader
- Given: the steps of AS-BMI-02; a file without folders: on a grid with links with something to add and with nothing new, and on an empty grid with something to add; every other step of the window
- When: the tree of accessibility is read, at first and after `Clients` is unmarked
- Then: a dialog named `Import bookmarks`, without a landmark `banner` in it, on these steps as on every other step of the window; the numbered lines are a list; a group `Folders to add`, described by the line about the file and the text about the choice; checkboxes with the names of "Controls" and the states true, false, mixed; the text about the choice is a status. Without folders there is no group, and the control with the focus (`Export current grid first`, or the arrow back on an empty grid) and `Add` are described by the line about the file and the text about the choice
- Verified by: E2E

### AS-BMI-22 Narrow and low windows, large font
- Given: 320×640, 500×800, 1280×600, 1280×420, each with the usual font of 16 px and with one of 24 px; a folder name of 200 characters without a space, on the third row or later; a file whose name has 200 characters without a space
- When: each of the two steps is open
- Then: at every size and font nothing is cut or scrolls sideways, a long name wraps (the one of the file too, and then the step opens at its top, or scrolled only as far as the row with the focus needs), every row, the text about the choice and both buttons can be reached by scrolling and by Tab. When the folders open, the title, at least two rows and the text about the choice are in view, with the long text of AS-BMI-05 too, at every size and font but one: 1280×420 with the large font has less height than they need, and there the step opens at its top, with the title and the line about the file in view. In a file that also has bookmarks that can't be added, the line about the file is longer, and with the large font the end of the text can be below the edge: it is reached by scrolling
- Verified by: E2E

### AS-BMI-23 Themes and contrast
- Given: both themes, `prefers-contrast: more`, forced colors
- When: rows are empty, marked, mixed, under the pointer, with the focus
- Then: the numbers of "Contrast" hold at every combination; in forced colors the three states differ and the focus is seen
- Verified by: E2E

### AS-BMI-24 The new tiles (K8)
- Given: a grid at 1280 and at 500 px
- When: 19 links are added
- Then: each is 2×1 with its name, on free places nearest to the center; no tile covers another; at 500 px every tile is on the grid
- Verified by: E2E

### AS-BMI-25 The package and the pictures
- Given: the package
- When: it is built
- Then: it has one more file than `main`, `src/bookmarksFile.js`, no new permission, and fits in the limit of the package, 400,000 bytes; this run adds to `main` (318,275 bytes) at most 7,500, more than the 6,000 first planned, because the steps built on the shell came out larger than the prototype. The settings and the import are on none of the pictures of the store, the README and the promo: none is taken again
- Verified by: unit test of the package (55 files, the limit); the pictures: design review only (a person compares)

## Affected earlier scenarios

The settings window and `Import grid` got their new look and new scenarios in run №85. This run changes only what follows from one more row, one more file and a bookmarks file in `Import grid`. The list is by a search on `main` `89d2462`.

| Scenario | Why | New expectation |
|---|---|---|
| `dg-120-window-shell` (AS-WSH-02, 04, 19) | the rows of `Backup and import`, the circle of Tab | three rows, one stop more |
| `dg-105-app-settings` (g5, g18) | the rows of `Backup and import`, the texts and icons counted over the steps, the circle of Tab | three rows, seven with those of `About`; two texts, one icon and one stop more |
| `dg-115-grid-backup` (g1, g22) | the rows of `Backup and import`, the circle of Tab | three rows, one stop more |
| `dg-97` g1 | the number of files in the package | one more than on `main`: 55 |
| `dg-100` g14 | the sample page | the new samples |

## Documents

- `docs/privacy.md`: the paragraph on `Import grid` gets a second one: `Import bookmarks` reads the file on this computer and sends it nowhere; only the addresses and names of the folders you mark become links, stored and synced as the others; the pictures inside the file are not read; the extension has no access to the bookmarks of Chrome.
- `store/privacy-disclosure.md`: the same in one sentence at `storage`. No new permission, no new kind of data.
- `store/listing.md`: the line about export gets a neighbour: `• Bring links from your browser: export your bookmarks to a file, pick the folders, add them.` The text of the store itself changes only when Kier publishes it.
- `README.md`: the list of features; "new links start at 1×1" gets "links from bookmarks at 2×1" (K8); the table of files gets `src/bookmarksFile.js`. "Links are not Chrome bookmarks" stays true.
- `CHANGELOG.md`, `docs/architecture.md`, `docs/design-system.md` with its sample page; `docs/grid-backup.md` and `docs/window-shell.md` get their "Amended by" lines.

## Measured

On a prototype (Chromium of Playwright, Mac mini; the numbers of time under the load of other runs). It has the window in the look before the shell, so its height says nothing about the steps: that is measured in part B.

| What | Number |
|---|---|
| the package, `main` `8d5f59c` | 309,717 bytes, 52 files |
| the same with part A | 313,023 bytes, 53 files: **+3,306** |
| the same with the whole prototype | 315,244 bytes: **+5,527** |
| parse and read 5,000 bookmarks, 8.2 MB | 28 ms + 15 ms |
| 20,000 bookmarks, 32.6 MB | 108 ms + 60 ms |
| 5,000 bookmarks with large icons, 58.2 MB | 159 ms + 13 ms |
| 20,000 bookmarks in 2,000 folders, 26 MB: open; one mark; all; add 197 | 0.3 to 0.9 s; 45 ms; 83 ms; 0.6 to 0.8 s |
| a link in Chrome Sync: name 20 and address 27 characters; 40 and 52; 60 and 82; 80 and 142 | 408; 453; 503; 583 bytes |

## Review focus

- Scenarios and states: a large file with everything marked at first: is it clear before `Add` what will happen, and is an accidental import excluded; the numbers before the press and after it (AS-BMI-05, 06, 07); what is said when nothing or not everything fits; an import into a grid that changed in another tab.
- Look and layout: the list in a low window, two scrolls in one another; the buttons of the step with the folders in a low window, where they do not stay at the bottom edge and are reached by scrolling: is it clear that they are there; the two steps next to those of `Import grid`; the levels of folders at 320 px.
- Accessibility and texts: the mixed state; how the name of a row is read; whether the text about the choice is told once per change; many Tab stops.

## Accepted exceptions

- Every row is a Tab stop, so a file with 200 folders has 200 of them. From the first row Shift+Tab leads round to the buttons over the controls of the title, without the rows.
- A link that is in the grid but has not come from Chrome Sync yet (`docs/late-links.md`) is known by its id only, and a bookmark has no id. If its address is in the file, it is added, and there are two when the first one comes. One that comes before the press is seen. Waiting for it is no way out: an id may never come (`docs/late-links.md` R3), and then nothing could ever be imported; and to delete one of the two later would delete a link without asking.
- The file is read as UTF-8. A file in another encoding, as very old browsers wrote it, shows wrong letters in names; the addresses are right.
- `Add` with more bookmarks than room takes the first ones (R6). A large file opens in this state, because everything is marked at first (K7).
- The numbered lines are for Chrome in English; other browsers and languages call these things differently. The sentence above them holds for all.
- A site that was never opened in this Chrome shows a letter (R2).
- A link inside an element whose content HTML reads as text (`<SCRIPT>`, `<STYLE>`) or inside a declaration such as `<! …>` is taken as a bookmark, and a browser would not take it. Nothing is run, the address goes through the same check as any other, and no browser writes such a file.
- A file with a huge number of folders is slow, not stuck: 50,000 folders open in 3 to 4 s, and then each press of a checkbox takes about 2 s. No limit is set for it.
- Which file it is, is told by its first 4,096 characters. A file that begins with more white space than that opens in its own step, and in the other one it is called a wrong file. No browser and no `Export grid` writes such a file.
- In a low window with a large font (1280×420 at 24 px) both buttons of the step with the folders are below the edge of the window, and one scrolls or tabs to them. At 320px with a font of 32 px the title `Import bookmarks` breaks inside its last word.
- When a change of the marks makes the text about the choice longer than it ever was in this step, a window that is already 16 px from the bottom goes up by the difference, one or two lines, and the rows with it. Everything is marked at first, so the text usually begins with its longest form. In a window whose content scrolls and is scrolled to its end, a shorter text moves the rows too: there is nothing under them any more.

## Non-goals

- `chrome.bookmarks` or any new permission; formats of other speed dials (K2).
- Choosing single bookmarks; a search in the list.
- Folders on the grid: a flat list only (K1).
- Reading the ZIP of Safari.
- Undo of an import; replacing the grid by bookmarks.
- Exporting the grid as a bookmarks file.

## What changed after the first review

2026-12-26, two independent readings of `b3ca4dc`: the review of the spec (I, M) and the design gate (L0).

| Finding | Change |
|---|---|
| I1 | AS-BMI-19: `Reading…`, `Adding…`, `aria-busy`, what is blocked, with a slow and an immediate answer |
| M1 | decision 2, AS-BMI-10: a name is cut between signs as a person sees them, at most 100 characters |
| M2 | decision 2, AS-BMI-14: a quote that is not closed takes the rest of the file |
| M3 | decision 2, AS-BMI-14: the limit counts open lists; 100 open, 101 do not |
| M4, L0-01 | decision 3, AS-BMI-12: the first line is the condition; which of the two texts a file with nothing in it gets |
| M5, L0-02 | decision 5, AS-BMI-05 and 06: how the room is counted, marked and not |
| M6, L0-05 | decision 3, "Texts", AS-BMI-12: the order of the checks; a ZIP is explained in both steps |
| L0-03 | AS-BMI-22: every size with both fonts; at 1280×420 with 24 px the first view does not hold everything |
| L0-04 | decision 5, AS-BMI-06: 3,000 bytes and the inaccuracy of the count |
| L0-06 | decision 4, AS-BMI-09: the first number is of bookmarks that can be added |
| L0-07 | AS-BMI-08: the first run through `?settings` |
| L0-08 | "Controls", S3: without folders the control with the focus is described |
| L0-09 | rejected by the second reader; "Controls" now says that 42 px is on purpose |
| L0-10 | decision 4, AS-BMI-16: a change of a mark clears the result and the error; the failed write of a starter grid |

After the second round, on `f9cb102` (the second review N, the design gate L0):

| Finding | Change |
|---|---|
| L0-14, L0-12 | decision 4, S8, AS-BMI-19, "Accepted exceptions": the top edge of the window does not come down inside the step, so a quick second click finds the same row |
| N1, L0-13 | AS-BMI-22: where the long name stands |
| N2 | decision 3, AS-BMI-12: the limit of the size for a file that is neither kind |
| N3 | AS-BMI-12: which files are chosen in which step |
| N4 | AS-BMI-21: a file without folders |
| L0-11 | AS-BMI-14: the test files begin with the first line |
| N5 | the code only: the name before a tag that does not end is kept |
