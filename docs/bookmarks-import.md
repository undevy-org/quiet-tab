# Bookmarks import: links from the bookmarks file of a browser

## Status

`draft`

Run №84 (`bookmarks-import`), idea 5, part 2. The settings window gets a row `Import bookmarks…`. It reads the HTML file that a browser exports, shows its folders, and adds the links of the marked ones to the grid.

Kier's answers of 2026-12-26 to Q-55, Q-56 and Q-57 are K6 to K9. No open question is left.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or meta version is added or changed.

Its base is `main` `038fcc9`.

Amends:
- `docs/grid-backup.md`: K6 and the non-goal about a bookmarks file end here; the section `Backup` is `Backup and import` (decision 1); a file is told by its content and not by the row that was pressed (decision 3); `Add missing links` gets a second limit, the room in Chrome Sync, for bookmarks only (decision 5).
- `docs/app-settings.md` decision 7, `docs/app-theme.md`, `docs/architecture.md` (the settings window): one more row, one more Tab stop, a new name of the section.
- `docs/design-system.md`: the window `Import bookmarks` and the row of a folder, and the row of the sample page.
- `docs/privacy.md`, `store/privacy-disclosure.md`, `store/listing.md`, `README.md`: see "Documents".
- `test/vocabulary.test.js`: the word "bookmark" stays forbidden for a link, a tile and the grid. It is allowed for the bookmarks of a browser, string by string, on the allowlist.

Related: `docs/grid-backup.md`, `docs/link-dialog-validation.md`, `docs/late-links.md`, `docs/unreadable-grid-reset.md`; code: `src/bookmarksFile.js` (new), `src/gridFile.js`, `src/storeUtils.js`, `src/widgetsService.js`, `src/widgetsStore.js`, `src/desktopUiState.js`, `src/newtab.js`, `src/surfaces.css`.

Visual reference: private notes, `superpowers/mockups/2026-12-26-bookmarks-import/`. Where a picture and this text differ, this text is right.

## Problem

A person who installs Quiet Tab has their links in the browser already, as bookmarks. Today they are added to the grid one by one, by hand.

## Kier's decisions

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | The second source of an import is the HTML file of bookmarks that any browser exports. Bookmarks go only the way of `Add missing links`: folders become a flat list, duplicates are skipped, 200 links are the limit, the total is shown. | decisions 4, 5, 6 |
| K2 | 2026-12-06 | No direct access to the bookmarks of Chrome (`chrome.bookmarks`, a new permission with a warning at the install) and no formats of other speed dials. | Non-goals |
| K3 | 2026-12-06 | How to choose what to take (for example one folder) and the warning about the limit are for the spec. | decisions 4, 5 |
| K4 | 2026-12-06 | The consequences are told before the action. | decision 5 |
| K5 | 2026-12-26 | "Yes, start it", to the question whether to write the spec of the rest of idea 5 now, as the pair of the first run of idea 7 (translated). Later on the same day, to the question when to write the code, before the new look of the windows (idea 18) or after it: "Before, run 84 alone" (translated). So the order is this run, idea 18, idea 7, and there is no pair. | the order of the runs; "Accepted exceptions" |
| K6 | 2026-12-26 | Q-55 (the way in): "55 and 57 by the recommendations" (translated): a row of its own `Import bookmarks…`, a note about where to get the file under the list, the section `Backup and import`. | decision 1 |
| K7 | 2026-12-26 | Q-56 (what to take): "56 - A2" (translated): a list of folders with check marks, and at first everything is marked. The recommendation was to mark nothing. | decision 4 |
| K8 | 2026-12-26 | Q-57 (the size of the new tiles): by the recommendation, 2×1 with the name (the same answer as K6). | decision 6 |
| K9 | 2026-12-26 | "If something concerns the texts, do not write to me about it. Decide questions about texts yourself, without involving me." (translated) So the author of the spec decides the texts here. | "Texts" |

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. New links take the free places nearest to the center, by the rule of Add link, as with `Add missing links`. So the links of a folder stand near each other, but not as a row of their own. Cost: a person who wants groups arranges the tiles by hand.
- R2. The icon of a link is `Site`, as in Add link. The icons inside the file are not read: they are untrusted pictures, and a synced link could not carry them. Cost: a site that this Chrome has never opened shows the letter until it is opened.
- R3. A name over 100 characters is cut and ends with "…", and a bookmark without a name gets the name of its site. In a grid file such a link is refused, but there the person wrote the names; here they are titles of pages. Cost: the end of a long title is lost.
- R4. One address in the file twice gives one link, the first one. A grid file may hold a pair on purpose, a bookmarks file holds it by accident. Cost: the second name is lost.
- R5. The import counts the room in Chrome Sync beforehand and takes only what fits, leaving 3,000 bytes free. The room is 100 KB; whether 200 links fit in it depends on their length. Measured next to six links (name / address in characters, how many were added): 40 / 52: 194, the grid is full first; 50 / 70: 187; 60 / 82: 180; 80 / 142: 156; 100 / 200: 139. Without the count the write of longer ones would fail as a whole, and the person would have to guess how many to unmark. Cost: about 3,000 bytes that the import does not fill, six or seven links.
- R6. When not everything fits, `Add` still works and takes the first ones in the order of the file. With everything marked at first (K7) this is what a large file shows when the window opens, so the text says before the press how many are added, how many have no room, and that the first ones are taken. Cost: a person who does not read it fills the grid with links they did not want most, and deletes them by hand or goes back through an exported file.
- R7. `Export current grid first` stands in the window whenever the grid has links: the exported file with `Replace my grid` is the only way back from an import. Cost: one more button.
- R8. A folder in which no bookmark can be added has no row. Cost: a person may look for an empty folder.
- R9. The window opens with the focus on `All bookmarks`, not on `Add`. Everything is marked and there is no undo, so no key that is still held or pressed twice may import. Cost: a person with a keyboard makes one more press (Shift+Tab leads to `Add`).

## Terms

- **The file**: the HTML file of bookmarks that a browser exports, "Netscape Bookmark File Format". All browsers named here write it with the first line `<!DOCTYPE NETSCAPE-Bookmark-file-1>`.
- **The grid file**: the JSON file of `Export grid` (`docs/grid-backup.md`).
- **A folder's row** stands for the folder and everything inside it, on every level.
- **Room**: how many more links fit, by both limits: 200 links on the grid and the bytes of Chrome Sync.

## Decisions

1. **The way in (K6).** The section `Backup` of the settings window is called `Backup and import`. Its card has a third row, `Import bookmarks…`, under `Import grid…`, with the same look and the icon `upload`. Under the note about the grid file stands a second note: what the file is and where to get it in Chrome.
   - The row opens the system dialog for one file, `.html`, `.htm` or `.zip` (a ZIP is offered so that it can be explained, decision 3). Closing the dialog changes nothing.
   - While a file is read, the window is busy as with `Import grid…`.

2. **Reading.** The page reads the file on this computer and sends it nowhere. No new permission.
   - Comments go first, whole, with everything in them; one that does not end takes the rest of the file. A link in a comment is not a bookmark.
   - Then the page walks the tags and their attributes by the rules of HTML for tags, attributes and comments, so a link is taken where a browser would see one, with the exception of two places that no bookmarks file has ("Accepted exceptions"). Its white space is the five characters of HTML (tab, line feed, form feed, carriage return, space): a no-break space does not end the name of a tag. `</dl-x>` is not `</dl>`; a tag inside the value of an attribute is not a tag. Tags as loose as HTML allows are read: no space between attributes, `<A/HREF=…>`, an address without quotes. The folders come from `dl` and `h2` to `h6`. A tag that is not of the format (`a`, `h1` to `h6`, `dl`, `dt`, `dd`) is text.
   - `DOMParser`, which runs no script and loads nothing, gets no tag of the file. It gets a flat list that the page writes itself, one element with an address and a name for each bookmark and folder, with nothing in one another, and only decodes the entities. Nothing of its document is ever put into the page: only strings are taken from it, and they are shown by `textContent`.
   - From a bookmark: `HREF` and the text. From a folder: its heading (`H2` to `H6`) before a `DL`. Nothing else: `ICON`, `ICON_URI`, dates, tags, keywords, descriptions (`DD`) and separators are ignored.
   - Spaces and line breaks in a name become one space. HTML entities and any alphabet read as they should; the file is UTF-8.
   - An address is taken only when it begins with `http:` or `https:` and Add link would accept it. The scheme is asked first, because the rule of Add link completes what a person typed: it would turn `javascript:1` into the site `https://javascript:1/`. All others (`javascript:`, `chrome:`, `file:`, `data:`, `about:`, `place:` of Firefox, `ftp:`, an address that is too long) are counted as bookmarks that can't be added.
   - Folders more than 100 deep in one another are refused as not a bookmarks file. So is any file on which the reading fails in a way that is not foreseen here: an error of the code is never shown.
   - So no file of 64 MB can hang the tab by its nesting: files made for that, of 0.1 to 4 MB, are refused within 0.1 s. `DOMParser` on the file as it is could: 16,000 lists in one another with links that are not closed (768 KB) hung the tab for 48 s. The time grows only with the number of bookmarks and folders: 20,000 bookmarks in 2,000 folders open in 0.3 s; the worst made, 64 MB of 3.9 million shortest links, is read in 10 s.

3. **Which file it is.** Both import rows take both files. The content decides: the first character that is not a space is `<` for bookmarks and `{` for a grid file. Any other content is judged by the row that was pressed.
   - A bookmarks file through `Import grid…` opens the window `Import bookmarks`. A grid file through `Import bookmarks…` does what `Import grid…` does with it.
   - Errors stand where those of `Import grid…` stand, one at a time, with the pressed row described by them. The texts are in "Texts".
   - The size is checked before the whole file is read: 64 MB for bookmarks (5,000 bookmarks with icons take 8 to 58 MB), 12 MB for a grid file, as today.
   - A grid that is unreadable or newer is not touched: the message of `Import grid…`, no window.

4. **The window `Import bookmarks` (K7).** It opens in place of the settings window. From top to bottom: the title; the name of the file with what it holds; the list of folders; the text about the choice; `Export current grid first`; the line of the export; the place of an error; `Cancel` and `Add`.
   - **The list** has one row per folder in the order of the file: a check mark, the name, the number of bookmarks that can be added, with those of the folders inside. The first row is `All bookmarks`. If the file has bookmarks outside every folder as well as folders, `Not in a folder` is the second. Each level is moved 18 px to the right, up to the fifth; deeper ones stand under the fifth.
   - Marking a row marks everything inside it; unmarking unmarks it. A row with a part of its bookmarks marked has a dash in place of the check mark, and its number says `12 of 42`. A press on it marks all.
   - A folder with an empty name is `Unnamed folder`. Folders with the same name are separate rows; a screen reader hears which folder each one is in.
   - **At first everything is marked** (K7), whatever the size of the file. So the text about the choice says at once how many links will be added and how many have no room.
   - One press on `All bookmarks` unmarks everything; then the folders that are wanted are marked. `Add` is disabled while nothing would be added.
   - The first row, `All bookmarks`, has the focus (R9). Enter does nothing on a row, held or pressed again. Space unmarks, which imports nothing.
   - The list scrolls by itself: six rows and a half, and fewer in a window lower than about 660 px or with a larger font, so that the text about the choice stays in view.
   - A click in the first 300 ms does nothing on a row and on a button, as in the other windows opened from a click. A quick second click on the same row is a second press.
   - Cancel, Escape and the backdrop close the window without a change. The focus goes to the Settings tile.

5. **The text about the choice** (`role="status"`) is counted anew at every change, on the grid as it was when the window opened. It has one of four forms:
   - **something will be added**: how many links; how many addresses are on the grid already; how many repeat in the file; how many have no room, which of the two limits it is, and that the first ones in the file are taken; `There's no undo.` when the grid has links;
   - **nothing new**: `Nothing new to add.` with the same numbers;
   - **there is something new and no room for any of it**: only that there is no room, and which limit it is, whatever is marked;
   - **nothing is marked**: `Choose what to add.`, and how much room there is, if not everything in the file fits. This is the moment to choose folders, and the number is what to choose by. While something is marked, this sentence is not needed: the count says it.

6. **Adding.** `Add` does what `Add missing links` does (`docs/grid-backup.md` decision 5): one write, under the lock of the grid, everything counted again on the stored grid and the free bytes, both read under that lock. It changes no link that is there, no weather tile, no system tile and no city, and it never replaces a grid, also an empty or a starter one.
   - A new link: the address, the name, the icon `Site`, no color, the usual texts on the tile, **2×1** (K8), so that the name is seen. Bookmarks are often several pages of one site, and at 1×1 they would look the same.
   - The window closes and the message says what was done, in the same words as before the press. The focus goes to the Settings tile, as after `Import grid`.
   - While it runs, the window is busy: the rows, `Export current grid first`, Cancel, Escape and the backdrop do nothing. A second press adds nothing twice.
   - A failed write changes nothing. The window stays with the marks and the usual message; `Add` tries again.
   - If another tab added the same links meanwhile, the message says that they are on the grid already.

7. **`Export current grid first`** (R7) does what it does in `Import grid`: it saves the file, the window stays, the marks stay.

## Texts

New; chosen by the author of the spec (K9). The names of files and the numbers are examples; numbers from 1,000 have a comma.

| Where | Text |
|---|---|
| the section | `Backup and import` |
| the row | `Import bookmarks…` |
| the second note | `Bookmarks come as an HTML file that a browser exports. In Chrome: Bookmark manager, three dots, Export bookmarks.` |
| the title | `Import bookmarks` |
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
| the message | `56 links added.` and the same parts without `The first ones in the file are taken.` and `There's no undo.` |

Errors under the section, new:

| When | Text |
|---|---|
| any other HTML, a text, an empty file | `This isn't a bookmarks file. Export your bookmarks from the browser as an HTML file and choose that.` |
| a ZIP through `Import bookmarks…` | `This is a ZIP archive. Open it and choose the file Bookmarks.html from it.` |
| no bookmark that can be added | `There are no bookmarks in this file that can be added.` |
| over 64 MB | `This file is too big to be a bookmarks file.` |

As they are today: `Nothing new to add.`, `Couldn't read this file — choose it again.`, the messages of an unreadable and a newer grid, the message of a failed write, `Export current grid first`, `Cancel`, `Add`.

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
| `Import bookmarks…` | the text | as the other rows, at least 44 px high | the ring of a settings row |
| a folder's row: a native checkbox | `Work, in Bookmarks bar, 21`; mixed: `…, 12 of 42` and the state "mixed" | the whole row, at least 42 px high; the box 20 px | an outline of 2 px inside the row |
| `Export current grid first`, `Cancel`, `Add` | the text | as in `Import grid` | as there |

Tab goes over every row, then `Export current grid first`, `Cancel`, `Add` (when it is enabled) and round to the first row; Shift+Tab the other way, so from the first row one press leads to the last button. Space changes a row. Each row is a stop: a list of native checkboxes is what screen readers know.

## Contrast

Measured on the prototype in both themes, with `prefers-contrast: no-preference` and `more`, at rest and with the pointer on the row; the lowest of all eight:

| What | Lowest | Where | Needed |
|---|---|---|---|
| the name | 10.75 | dark, pointer | 4.5 |
| the number | 4.75 | dark, pointer | 4.5 |
| the edge of an empty box to the row | 3.03 | light, pointer | 3 |
| the edge of an empty box to its inside | 4.14 | light | 3 |
| a marked box to the row | 10.75 | dark, pointer | 3 |
| the check mark and the dash to the box | 14.18 | dark | 3 |
| the focus outline to the row | 3.75 | light, pointer | 3 |

The window has a background of its own, so the glow of the page does not change these numbers. With `prefers-contrast: more` the list has an edge like the settings card. In forced colors a box has the edge `CanvasText`, a marked one is `Highlight` with the mark in `HighlightText`, and rows are divided by lines.

## Acceptance scenarios

All by `dg-119-bookmarks-import.mjs`. "A grid" is a readable grid with six links and a city, 1280×800, unless said otherwise. All bookmarks in the test files are invented.

### AS-BMI-01 The way in (K6)
- Given: a grid, the settings window open
- When: the person looks at it and presses `Import bookmarks…`
- Then: the sections are `Appearance`, `Backup and import`, `About`; the card has three rows; both notes stand under it; the system dialog for one file opens; closing it changes nothing. At 1280×800 the window scrolls by about 10 px, and every row can be reached
- Verified by: E2E

### AS-BMI-02 The main way
- Given: a grid that has `https://github.com/`; a file as Chrome writes it: a bookmarks bar with links, `Work` with `Clients` in it, `Recipes` with one address twice; `Travel`; three bookmarks outside
- When: the person chooses the file and presses `Add`
- Then: before the press the text tells the numbers that the message tells after it; the grid has the new links at once and after a reload; no tile that was there has moved; the grid has no link twice
- Verified by: E2E

### AS-BMI-03 Folders inside folders
- Given: the window of AS-BMI-02
- When: the person unmarks `All bookmarks`, marks `Clients`, then `Work`, then unmarks `Clients`
- Then: `Work`, `Bookmarks bar` and `All bookmarks` are mixed, then `Work` is marked, then mixed again; the numbers say `12 of 21` and the like; the text follows each step; only the links of the marked folders are added
- Verified by: E2E

### AS-BMI-04 Everything is marked at first (K7)
- Given: a file with folders, and one without
- When: each is opened; Enter is pressed twice and held; then Space
- Then: every row is marked, the text says how many links will be added, `Add` is enabled; the focus is on `All bookmarks`, not on `Add`; Enter adds nothing and the window stays; Space unmarks every row at once, the text is `Choose what to add.`, `Add` is disabled
- Verified by: E2E

### AS-BMI-05 More than 200 links
- Given: a grid with six links; a file with 1,500 bookmarks in 25 folders, with names up to 40 characters and addresses up to 50, so that Chrome Sync is not the limit
- When: the window opens; the person unmarks `All bookmarks`; marks folders with more bookmarks than there is room; presses `Add`
- Then: at once the text says how many will be added, how many have no room, and that the first ones in the file are taken; with nothing marked it says how much room there is; then the numbers of the marked folders; the first ones in the order of the file are added, 200 links in all; the message says the same numbers. On a full grid the text says that there is no room, and `Add` stays disabled whatever is marked
- Verified by: E2E

### AS-BMI-06 The room of Chrome Sync
- Given: a storage filled so that about 20 links fit; bookmarks with long names and addresses
- When: the person leaves 98 bookmarks marked and presses `Add`
- Then: the text names Chrome Sync, not the 200 links; the write succeeds; at least 2,000 bytes stay free. If less room is left at the press than when the window opened, fewer are added and the message says how many. The same file again adds at most one or two links more
- Verified by: E2E

### AS-BMI-07 Duplicates
- Given: a file whose addresses are all on the grid, one of them twice
- When: it is opened
- Then: `Nothing new to add.` with both numbers; `Add` is disabled. The same address in two marked folders is added once and counted once as repeated; with one of the folders marked it is not counted
- Verified by: E2E

### AS-BMI-08 An empty and a starter grid
- Given: a grid without links; a grid with the starter links of the wizard
- When: bookmarks are added
- Then: the same window; the links that were there stay; the city and the weather tiles do not change. Without links there is no `Export current grid first` and no `There's no undo.`
- Verified by: E2E

### AS-BMI-09 Addresses that are not taken
- Given: bookmarks with `javascript:1`, `javascript:alert(1)`, `chrome://settings/`, `file:///x`, `data:text/html,x`, `about:blank`, `place:sort=8`, `ftp://a.example/`, an empty address, one of 5,000 characters, among good ones
- When: the file is opened and all is added
- Then: they are counted in the line about the file, and in no row; none becomes a link. A file with nothing else gives the error `There are no bookmarks in this file that can be added.`
- Verified by: E2E and unit tests

### AS-BMI-10 Names
- Given: a name in Cyrillic with `&amp;`, `&lt;b&gt;` and a line break; no name; 300 characters; an emoji at the place of the cut
- When: they are added
- Then: entities are characters, spaces are single, tags are shown as text; without a name it is the site; the long one has 100 characters with "…" at the end and no broken emoji
- Verified by: unit tests, E2E for the tile

### AS-BMI-11 The files of the browsers
- Given: one file in the form of each: Chrome, Firefox, Safari
- When: each is opened
- Then: the folders and numbers are right, by the table "The files of the browsers": bookmarks outside folders, a `DD` between the heading and the list, no outer `DL`, a folder without a name, a byte order mark at the start, the comment at the head of the Chrome file (`DO NOT EDIT!`). Bookmarks written as `HREF="…"ADD_DATE="1"`, `<A/HREF=…>` and with an address without quotes are read too
- Verified by: E2E for one file of each, in the real parser; unit tests of the folders and tags on a stand-in for it (Node has no `DOMParser`)

### AS-BMI-12 Not a bookmarks file
- Given: an ordinary HTML page with links; a text; an empty file; a ZIP; a file with the right first line and nothing in it; one over 64 MB
- When: each is chosen through `Import bookmarks…`
- Then: the settings window stays, with the text of "Texts", one at a time; the next good file clears it and opens the window
- Verified by: E2E

### AS-BMI-13 The other row
- Given: a grid file and a bookmarks file
- When: each is chosen through the row of the other
- Then: the window of that file opens, with everything it has when opened by its own row
- Verified by: E2E

### AS-BMI-14 A hostile file
- Given: a file with `script`, `img` with `onerror`, `iframe`, `style` with `@import`, `ICON` and `ICON_URI` that lead to a server; a name that is HTML; a link in a comment; 3,000 lists in one another; `<DL></dl-x><p><DT><A HREF="https://a.example/">x` 16,000 times; `<A HREF="https://a.example/">x` 118,000 times with a no-break space (U+00A0) after `<A`, alone and after one good bookmark; 50,000 folders with one bookmark in each
- When: it is opened and added
- Then: no script runs, no request leaves the page for any of these addresses, the name is shown as text; the link in the comment is not added; both deep files are refused within 1 s; the file with no-break spaces answers within 1 s, alone with `There are no bookmarks in this file that can be added.`, after the good one with that one bookmark; the 50,000 folders open within 10 s
- Verified by: E2E, unit tests

### AS-BMI-15 A big file
- Given: 26 MB, 20,000 bookmarks in 2,000 folders
- When: it is opened, `All bookmarks` is unmarked and marked again, `Add` is pressed
- Then: the window opens within 3 s, a mark answers within 0.3 s, the links are there within 3 s
- Verified by: E2E

### AS-BMI-16 The write fails, the grid cannot be read
- Given: the window with marks; Chrome refuses the write once. Separately: an unreadable grid, a grid of a newer version
- When: `Add` is pressed, and pressed again. Separately: a file is chosen
- Then: the message about Chrome Sync, the window and the marks stay, nothing changed; the second press adds. Separately: the message of `Import grid…`, no window, nothing written
- Verified by: E2E

### AS-BMI-17 Two tabs
- Given: the window is open in two tabs with the same marks
- When: `Add` is pressed in one, then in the other
- Then: the second adds nothing twice, its message says how many are on the grid already, and its grid shows the links of the first
- Verified by: E2E

### AS-BMI-18 Export first
- Given: the window with marks on a grid with links
- When: the person presses `Export current grid first`, adds, then imports the saved file with `Replace my grid`
- Then: the file is saved, the window and the marks stay; at the end the grid is what it was
- Verified by: E2E

### AS-BMI-19 Quick and repeated actions
- Given: the window; a slow storage
- When: `Add` is pressed three times; the file is chosen by a double click whose second click falls on the page; rows, Escape and the backdrop are pressed while it runs; a slow double click on `Import bookmarks…`; two quick clicks on one row
- Then: one write; nothing changes and the window stays until the end; a click in the first 300 ms presses neither `Add` nor a row; the two quick clicks unmark and mark
- Verified by: E2E

### AS-BMI-20 Keyboard, the full circle
- Given: the settings window and the window `Import bookmarks`, the second with `Add` disabled and enabled
- When: a full circle of Tab and of Shift+Tab from the first and from the last stop; Space on rows; Enter on `Add`; Escape
- Then: the stops are those of "Controls" and the focus never leaves the window; the focused row is scrolled into view with its whole outline; after `Add`, Cancel and Escape the focus is on the Settings tile
- Verified by: E2E

### AS-BMI-21 Screen reader
- Given: the window of AS-BMI-02
- When: the tree of accessibility is read, at first and after `Clients` is unmarked
- Then: a dialog named `Import bookmarks`, described by the line about the file; a group `Folders to add`, described by the text about the choice; checkboxes with the names of "Controls" and the states true, false, mixed; the text about the choice is a status
- Verified by: E2E

### AS-BMI-22 Narrow and low windows, large font
- Given: 320×640, 500×800, 1280×600, 1280×420, a font of 24 px, a folder name of 200 characters without a space
- When: the window is open
- Then: nothing is cut or scrolls sideways, a long name wraps, the footer is seen; at 1280×420 the title, two rows and a half and the text about the choice fit, and the rest is reached by a scroll of at most 30 px. The text about the choice is in view at every one of these sizes when the window opens, with the long text of AS-BMI-05 too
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
- Then: it has one more file, `src/bookmarksFile.js`, no new permission, and fits in 340,000 bytes. The settings window and the import are on none of the pictures of the store, the README and the promo: none is taken again
- Verified by: unit test of the package; the pictures: design review only (a person compares)

## Affected earlier scenarios

Every scenario that names the section `Backup`, walks the Tab stops of the settings window or measures it. The first five were run on the prototype: 2,013 of 2,082 checks passed. All 69 failures follow from the new name, the third row, the second note or the new height; none showed a defect. The last two rows were found by a search and by the unit tests.

| Scenario | Why | New expectation |
|---|---|---|
| `dg-105` g5, g7, g17, g18 | the name of the section; two rows, seven Tab stops, six icons, the number of texts; at 1280×800 the window does not scroll | `Backup and import`; three rows, eight stops, seven icons, one text more; at 1280×800 it scrolls by about 10 px |
| `dg-108` g6 | the name of the section; the Tab circle | the new name; `Import bookmarks…` after `Import grid…` |
| `dg-109` g1, g6 | the list of the kinds of windows; the section is found by its name; the card is 687 px high; seven stops | `import-bookmarks` is in the list, and the gaps of its title are measured too; the new name; 768 px, the height of the window less its margins; eight stops |
| `dg-111` g4b | the Tab circle of the settings window | one stop more |
| `dg-115` g1, g9, g22 | the name, two rows; an error stands at most 16 px under the first note; the Tab circle | the new name, three rows; at most 16 px under the second note, which is now the last; one stop more |
| `dg-97` g1 | the number of files in the package | one more |
| `dg-100` g14 | the sample page | the new samples |

## Documents

- `docs/privacy.md`: the paragraph on `Import grid…` gets a second one: `Import bookmarks…` reads the file on this computer and sends it nowhere; only the addresses and names of the folders you mark become links, stored and synced as the others; the pictures inside the file are not read; the extension has no access to the bookmarks of Chrome.
- `store/privacy-disclosure.md`: the same in one sentence at `storage`. No new permission, no new kind of data.
- `store/listing.md`: the line about export gets a neighbour: `• Bring links from your browser: export your bookmarks to a file, pick the folders, add them.` The text of the store itself changes only when Kier publishes it.
- `README.md`: the list of features; "new links start at 1×1" gets "links from bookmarks at 2×1" (K8); the table of files gets `src/bookmarksFile.js`. "Links are not Chrome bookmarks" stays true.
- `CHANGELOG.md`, `docs/architecture.md`, `docs/design-system.md` with its sample page.

## Measured

On a prototype on `main` `038fcc9` (Chromium of Playwright, Mac mini; the numbers of time under the load of other runs):

| What | Number |
|---|---|
| the package | 306,798 bytes, 52 files; `main` has 301,266 and 51: **+5,532** |
| parse and read 5,000 bookmarks, 8.2 MB | 28 ms + 15 ms |
| 20,000 bookmarks, 32.6 MB | 108 ms + 60 ms |
| 5,000 bookmarks with large icons, 58.2 MB | 159 ms + 13 ms |
| 20,000 bookmarks in 2,000 folders, 26 MB: open; one mark; all; add 197 | 0.3 to 0.9 s; 45 ms; 83 ms; 0.6 to 0.8 s |
| a link in Chrome Sync: name 20 and address 27 characters; 40 and 52; 60 and 82; 80 and 142 | 408; 453; 503; 583 bytes |
| the settings window at 1280 px wide | 776 px high; before 687 |
| the window `Import bookmarks`: a usual file; a file that does not fit | 542; 582 px high |
| the same with the long text at 320×640; 1280×600; 1280×420 | 600; 520; 388 px (scrolls by 26) |

## Review focus

- Scenarios and states: a large file with everything marked at first: is it clear before `Add` what will happen, and is an accidental import excluded; the numbers before the press and after it (AS-BMI-05, 06, 07); what is said when nothing or not everything fits; an import into a grid that changed in another tab.
- Look and layout: the list in a low window, two scrolls in one another; the settings window that now scrolls by a little at 800 px; the levels of folders at 320 px.
- Accessibility and texts: the mixed state; how the name of a row is read; whether the text about the choice is told once per change; many Tab stops.

## Accepted exceptions

- Every row is a Tab stop, so a file with 200 folders has 200 of them. Shift+Tab from the first row leads to the buttons at once.
- The settings window scrolls by about 10 px at a window height of 800 px (K6).
- A link that is in the grid but has not come from Chrome Sync yet (`docs/late-links.md`) is known by its id only, and a bookmark has no id. If its address is in the file, it is added, and there are two when the first one comes. One that comes before the press is seen. Waiting for it is no way out: an id may never come (`docs/late-links.md` R3), and then nothing could ever be imported; and to delete one of the two later would delete a link without asking.
- The file is read as UTF-8. A file in another encoding, as very old browsers wrote it, shows wrong letters in names; the addresses are right.
- `Add` with more bookmarks than room takes the first ones (R6). A large file opens in this state, because everything is marked at first (K7).
- The names in the note are those of Chrome in English; other browsers and languages call them differently.
- A site that was never opened in this Chrome shows a letter (R2).
- The window `Import bookmarks` and the second note under `Backup and import` will be made anew by idea 18, the new look of the windows (K5). So no look beyond this spec is invented for them.
- A link inside an element whose content HTML reads as text (`<SCRIPT>`, `<STYLE>`) or inside a declaration such as `<! …>` is taken as a bookmark, and a browser would not take it. Nothing is run, the address goes through the same check as any other, and no browser writes such a file.
- A file with a huge number of folders is slow, not stuck: 50,000 folders open in 3 to 4 s, and then each press of a checkbox takes about 2 s. No limit is set for it.

## Non-goals

- `chrome.bookmarks` or any new permission; formats of other speed dials (K2).
- Choosing single bookmarks; a search in the list.
- Folders on the grid: a flat list only (K1).
- Reading the ZIP of Safari.
- Undo of an import; replacing the grid by bookmarks.
- Exporting the grid as a bookmarks file.
