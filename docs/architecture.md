# Architecture

## Overview

Quiet Tab is a Manifest V3 extension with no service worker. The new tab page
(`src/newtab.js`) owns rendering directly. The page is one full-viewport,
macOS-style desktop grid: links, the four weather tiles and three fixed "chrome"
tiles (Edit grid, Add and Settings) are widgets placed on 2D cells (widgets store and
service); live weather data has its own small service/store pair. The widgets
layout, the chosen weather city and the theme persist to `chrome.storage.sync` (a copy of the theme to `localStorage`, which also keeps, on this computer only, whether the grid lines of edit mode are on); the weather
forecast cache, a per-device "city prompt dismissed" flag and the pictures of
links chosen from files persist to `chrome.storage.local`. The whole setup can be
saved to a file and read back (`docs/grid-backup.md`).

The variables of `src/newtab.js` are mapped to the screens that own them, and no new shared state may be added there:
the map, the rules of a screen module and the test that holds both are described in `docs/newtab-state-map.md`.

## Components

| File | Responsibility |
| --- | --- |
| `src/newtab.js` | Renders the desktop grid (links, weather tiles, the "Set a city" hint tile, the Edit grid, Add and Settings tiles), edit mode (jiggle, − badges, pointer drag with drop highlight and autoscroll, the showing of the action panel), the Add menu, the reveal of the desk after the first run, the read and the heal of the grid, mutations, the start of the page and the Reset of an unreadable grid, and wires the screen modules to the services. The windows and their host are in `windowsScreen.js`, the buttons and the actions of the action panel in `gridActionsScreen.js`. The only file that touches the page DOM, apart from `statusLine.js`, `pageTooltip.js`, `tileNodes.js`, `weatherScreen.js`, `firstRunScreen.js`, `settingsScreen.js`, `windowsScreen.js`, `gridActionsScreen.js`, `windowShell.js` and `linkWindow.js`, which work inside the card they are given, and `cityPicker.js`, which works inside its own block (`icons.js` only builds icon nodes). |
| `src/statusLine.js` | The page status line with its chip (`#desktop-status`) and the polite live region (`#desktop-live`): the 8 s clear, persistent messages, the control added to the failure chip, `--status-reserve` and `--action-room` on `:root`. `newtab.js` hands in the two nodes and what the line asks of the rest of the page (`docs/page-services.md`). |
| `src/pageTooltip.js` | The shared tooltip of the page: its node, its listeners on the grid, on itself and on the window, who owns it (keyboard or pointer) and its return after a render. `newtab.js` hands in the root of the grid and the question whether a tooltip may be shown. |
| `src/tileNodes.js` | The nodes of a link tile, of the three system tiles and of the remove badge, the icon of a link with its letter and the check for the default favicon, the loaders of pictures, and `PICTURE_COPY`. `newtab.js` hands in where pictures come from and what the tiles read from the page. |
| `src/cityPicker.js` | The city picker (`docs/first-run-city.md`), one block in the city window, in the settings and in the first run: the row of the chosen city, the field with its suggestions and lines, `Use my location`, the keyboard, the roles and what a screen reader hears. It searches and looks up a position through `weatherApi.js`; it stores nothing, a pick goes to the caller. Also `cityLabel`, `suggestionParts`, `createSuggestion` and `cityNote` (the line under the block in the settings). |
| `src/windowShell.js` | The window with steps (`docs/window-shell.md`): `createWindowShell` (the head, the steps one level in another and the way back, focus, Escape, quick presses, work, size and place; with `wide` also the look of two columns on a page of at least 48em x 24.5em, `docs/wide-windows.md`; with `movable` also the handle, the drag by the head, the arrow keys and the menu that move the window aside, and with `isDirty` what a press on the backdrop does while there are unsaved changes, `docs/movable-windows.md`), the builders of the parts of a step (section tiles, row group, row choice, picture choice, field, buttons, text, stage) and `describeBy`; `createNode` for the whole page. DOM only: no storage, no state of the app, no text of a feature; imports `icons.js` only. Its look is `src/windows.css`, linked after `surfaces.css`, tokens only. |
| `src/weatherScreen.js` | The weather screen: the nodes of a weather tile and of the hint tile, the load at open and the retry of the forecast, the city as this tab knows it, the block and the steps of the city, the saving of a picked city. Its state lives in the factory; `newtab.js` hands in the weather service, the store of the city, the root of the grid and what the screen asks of other screens (`docs/weather-screen.md`). |
| `src/firstRunScreen.js` | The first run: the wizard (city, then starter links) with its picture of the grid, Finish and the island of the marked starters, and the arrival of a grid from another device while the wizard is open. Its state lives in the factory; `newtab.js` hands in the stores and services, the root of the grid and what the screen reads from and asks of other screens (`docs/first-run-screen.md`). |
| `src/settingsScreen.js` | The settings screen: the steps of the settings window (the sections, `Appearance`, `Backup and import`, `About`), the export of the grid to a file, and the import of a grid file or a bookmarks file. `newtab.js` hands in the stores and services, the theme object, the window and what the screen reads from and asks of other screens (`docs/settings-screen.md`). |
| `src/windowsScreen.js` | The windows screen: the one host of the windows (the backdrop, the one open dialog, the focus in and out, `inert` on the grid), the opening of Add link, Edit link, Edit weather and the five confirmations with what each needs from the page, the controls of the windows, the click guard after a close, the ring of an added link and the colour of a link. Its state lives in the factory; `newtab.js` hands in the stores and services, the root of the grid and what the screen reads from and asks of other screens (`docs/windows-grid-actions.md`). |
| `src/gridActionsScreen.js` | The panel of edit mode: Tidy up with its strip and Undo, Size for all with its picture, the switch `Grid lines` and its choice in `localStorage`; the write after a confirmed delete of a link, the hide and the return of a weather tile. Its state lives in the factory; `newtab.js` hands in the stores and services, the root of the grid and what the panel reads from and asks of other screens (`docs/windows-grid-actions.md`). |
| `src/gridPreview.js` | The picture of the grid in the wide first run (`docs/wide-windows.md` decision 7): the island of the marked starters from `onboardingLayout.js`, scaled into its place, and the motion of its tiles. It draws no tile itself: `firstRunScreen.js` gives it `drawTile`. No storage, no request. |
| `src/linkWindow.js` | The window of Add link and Edit link (`docs/link-window.md`), in the shell of `windowShell.js`: the first screen with the live tile, the fields, three rows and the one button, the steps `Icon`, `Color`, `Custom color` and `Size and text`, the errors and where they are shown, the read of a chosen file, the wait and the write. DOM only: the tile, storage, announcements, the file reader and the screen picker are handed in by `windowsScreen.js`. |
| `src/confirmWindows.js` | The five confirmations (`docs/confirmations.md`), one step each in the shell of `windowShell.js`: the one button and its look while it writes, the picture that goes in a low window, and the two small grids of `Tidy up the grid?` (`gridPair` and `pairStep` are pure). DOM only: the tile, the texts and the write are handed in by `windowsScreen.js`. |
| `src/weatherWindow.js` | The window of Edit weather (`docs/weather-window.md`), in the same shell: the live tile on a stage, the switches of the size, `Alignment` and `City name`, `Save` and the line about the city; what cannot be shown (`weatherLimits`) and what a save sends (`changed`). Takes the sizes, the alignments, the caption with a reason from `linkWindow.js`. DOM only: the tile, the city, storage and the look of a write are handed in by `windowsScreen.js`; it asks for no forecast. |
| `src/linkDraft.js` | The draft of that window, pure: what is typed and chosen, the checks before a write (`draftFault`), what is sent to the service (`draftPayload`), what a save would store, as one string to compare for unsaved changes (`draftResult`), the link to draw on the stage (`draftTile`), the squares of colours and their mark (`mergeSquares`, `colorMark`) and what a size cannot show (`sizeLimits`). No DOM, no storage, no requests. |
| `src/desktopLayout.js` | Pure grid engine: grid metrics and the (always even) column count for a viewport width, grid validation (`isValidGrid` with signed `x` and `y`), the stored/displayed frames (columns: `originColumn`, `toStored`, `toDisplayed`; rows: `originRow`, `rowOffset`, `shiftRows`), the displayed layout (`displayLayout`, a stateless anchored repack of the stored grids for the current column count), placement rules (`canPlace`, `placeResized`, `placeNew` nearest to the center, `cellFromPoint`), the default block (`placeMissing`) and the first-placement rule (`firstPlacementRow`, `defaultBlockRows`). Also Tidy up (`docs/tidy-up.md`): the width of the block (`tidyWidth`), the packer (`packSizes`), the whole new layout (`tidyLayout`) and `isTidy`; both take an optional `size` that every link and weather tile (`isResizable`) gets (`docs/size-for-all.md`). |
| `src/sizeForAll.js` | Pure, for the dialog of `Size for all…` (`docs/size-for-all.md`): the size marked at first (`commonSize`), the tiles of the picture (`sampleTiles`, at most 12) and the caption of a size (`sizeForAllText`). No DOM, no storage. |
| `src/desktopUiState.js` | Pure UI state for edit mode, the Add menu, the open dialog and an active drag, the Escape layering (`escapeLayer`) and the tab-return re-read rules (`deskRefreshBlocker`: which layer is up; `deskRefreshDecision`: skip, pending, again or apply). Also `healNotice` (`silent` or `reset`: whether a heal says `Your grid was reset in another tab.`). |
| `src/widgetsStore.js` | Validates, reads, and writes persisted widgets state (links, weather metrics and chrome tiles, each with a `grid`), sharded across `chrome.storage.sync` keys; reads are lenient about a missing or malformed `grid`, a write keeps the ids whose items have not come yet. Also holds `ensureWidgetsLayout` (defaults and self-heal), `inspectWidgetsMeta` (`missing\|valid\|newer\|invalid`; a v1/v2 meta is `invalid`), `resetUnreadableWidgets` and the write guard (`assertWritable`) that refuses `newer` and `invalid` metas (only `valid` and `missing` are writable). `getUploads` gives the marks of the pictures of all stored links, or nothing while they are not all known. A replacement from a grid file is one `set`: the city with it, `null` for the removed item keys. Also `newSystemItem`, `ENSURED_IDS` (the seven system ids) and `hasEverySystemTile` (a state has an item for each of them, a hidden metric counts). |
| `src/widgetsService.js` | Add/update/delete for links, the order of the writes of a link's own picture and the removal of unused pictures (see "Pictures of links"), `writeAutoAccent` (the colour sampled from a favicon, an emoji or the link's own picture, written only if the link is still the Auto link it was sampled from: `written`, `equal` or `changed`, `docs/small-defects.md` decision 4), `updateWeatherMetric` (size, shown/hidden, city label), `moveWidget` (drop at a cell, `PlacementError` when the block is taken), `tidy` (every shown tile into one block, with `size` every link and weather tile on the grid takes it too; only `grid` is written; returned with what `undoTidy` needs), `undoTidy` (the previous grids, only if the stored tiles are still the ones the tidy wrote), the two ways of an import (`missingLinks` and `addMissing`, `replaceGrid`) and `restorePictures` (the pictures of a grid file, after its links). Every mutation but the last two, which do not depend on the window, takes the current column count. A mutation runs under the mutation lock, checks `assertWritable` first, applies the action to the displayed layout of fresh storage and persists the displayed grid of every widget. |
| `src/widgetsShared.js` | Shared widget constants (types, weather metric ids, caps, lock name, newer-version message). |
| `src/widgetsLayout.js` | `placeTooltip` (edge-aware tooltip placement), `tooltipOverlapsTrigger` (does the placed tooltip cover its trigger), `tooltipCoversTile` (does it cover any other tile) and `tooltipPassesThrough` (must it be pass-through, by overlap, by a gap under 8px or by covering another tile). |
| `src/favoritesShared.js` | Shared favorites constants (icon modes, color sources, the link and name limits) and helpers, including the emoji recogniser `toEmoji(text)` and `keepOneEmoji(text, caret)` (`docs/emoji-icon.md` decisions 3 and 4), the pure `favoriteTileText(item, { w, h })` that says which lines (name, host) a link tile draws and `favoriteTileName(item, size, editing)` that builds its accessible name (`Open <label>` / `Edit <label>`, with `, <domain>` added when the host is the only line drawn and the label is not already the host). |
| `src/favoriteIcon.js` | Chooses a favicon, custom image, the link's own picture, emoji or letter icon for a tile (`letter` takes the first grapheme of the name; a link whose own picture is not on this computer draws the letter). (The default-globe check on top of it lives in `defaultFavicon.js` and `tileNodes.js`; see `docs/favicon-globe-fallback.md`.) |
| `src/defaultFavicon.js` | Tells Chrome's grey default `_favicon` globe from a real icon: pure exact-pixel comparison (`isDefaultFaviconPixels`), a per-page-load checker (one sentinel image, 2 s timeout, fail open) and an in-memory verdict cache. |
| `src/favoriteColor.js` | Derives a tile's colour from its domain or a sampled icon, and `tileFillChannels(hex)`, the hue and saturation that `newtab.js` sets on a filled tile (the theme tokens pick the lightness). A colour is read from a link's favicon only while its colour source is `auto`. |
| `src/colorValue.js` | Pure, for the colour of the link window (`docs/manual-color.md`, `docs/link-window.md`): `readColor` (HEX, RGB or HSL text to `#rrggbb`, or `null`), `writeColor` and `gridColors` (the own colours of the other links, the most used first, at most 8 unless the caller asks for more). |
| `src/iconPicture.js` | From a chosen file to a picture (`docs/icon-upload.md`): `redrawPicture` (the whole picture on a 128×128 canvas, a still WebP; refuses a file that is too large, unreadable or blank), `fingerprintOf` (the first 8 bytes of the SHA-256 of the file), `readPicture`, and `createLatestRead` (only the latest choice counts, one Add or Save waits for it). The image loader and the canvas are passed in. |
| `src/gridFile.js` | Pure: the file of `Export grid` and `Import grid` (`docs/grid-backup.md`): its name, `writeGridFile`, `readGridFile` (checks everything, field lists per kind of tile) and `isStarterGrid` (a grid with nothing of the person's own is replaced without a question). |
| `src/bookmarksFile.js` | Pure but for the browser's `DOMParser`, which is passed in: the bookmarks file of a browser (`docs/bookmarks-import.md`). `readBookmarks` (one pass over the tags of an untrusted file; the parser gets a flat list written by the module, no tag of the file), `folderRows` (the rows to mark with their numbers) and `chosenLinks` (the links of the marked folders, each address once). |
| `src/iconPictureStore.js` | The pictures of links on this computer, one store per page over a passed storage area: `load` (into the memory of the page), `get`, `read` (from the storage, for export and import), `put` and `sweep` (removes every picture whose mark is not in the given set). |
| `src/browserGeolocation.js` | Wraps `navigator.geolocation.getCurrentPosition` with a deadline race and maps failures to `BrowserLocationError` codes (`denied`, `unavailable`, `timeout`, `unsupported`). |
| `src/cityLocation.js` | Pure helpers: `roundCoordinate` (two decimals) and `locationErrorMessage`, the text of a failed `Use my location`, with its end for the first run and for the two other places. |
| `src/weatherApi.js` | Calls Open-Meteo's forecast, air-quality, and geocoding endpoints, reverse-geocodes coordinates via Nominatim (`reverseGeocodeCoordinates`), normalizes responses, maps UV index and US AQI values to scale labels, and classifies failures (`details.kind`) into fixed user-facing texts via `weatherErrorMessage`. |
| `src/weatherStore.js` | Validates, reads, and writes the chosen location and the forecast cache, and reads/writes the per-device city-prompt-dismissed flag. |
| `src/cityPrompt.js` | Pure rules for whether the onboarding wizard may open on this page load (`onboardingWizardPossible` / `shouldShowOnboardingWizard`; no wizard over a grid with a link or with the synced mark). |
| `src/onboardingWizard.js` / `src/onboardingStore.js` | Pure helpers of the first-run two-step wizard (city, then starter links; its UI is in `firstRunScreen.js`), the `quietTabOnboardingWizardComplete` local flag, the synced `quietTabOnboardingComplete` mark and the one capped read of both areas before the first render (`readOnboardingFlags`). |
| `src/onboardingSync.js` | Pure: what the open wizard does with a grid that Chrome Sync brings (`arrivalDecision`, `hasLinks`, the 300 ms and 5 s limits) and `snapshotArea`, a storage area over the answer of one read. |
| `src/theme.js` | The chosen theme (`docs/app-theme.md`): the format of the stored value (`parseTheme`), `applyTheme` (the attribute `data-theme` of `<html>`, without a fade) and `createTheme`: a choice, its copy, its saving half a second later, the comparison with Chrome Sync, the event of another tab, a failed saving. |
| `src/themeBoot.js` | A classic script in the `<head>`, before the style sheets: reads the copy of the theme and sets `data-theme` before the first drawing. |
| `src/onboardingLayout.js` | Pure: the island table per starter-link count (k = 0…8), `isFreshDesk(items)` and `islandPlacements({ k, linkIds, rows, columns })` for wizard Finish. |
| `src/weatherService.js` | Serves a fresh cached forecast or fetches and caches a new one (`initialize`); stores a picked city and its forecast (`selectLocation`). |
| `src/weatherShared.js` | Shared weather constants (the 30 minute cache rule, `WEATHER_CACHE_TTL_MS`). |
| `src/weatherPresentation.js` | Formats readings and picks each tile's color tone. |
| `src/weatherTiles.js` | Pure presentation of one weather tile (label, primary and secondary text, tone, description) for the loading, ready, stale and error states; for error and stale it also carries the retry phase (`ready`, `retrying`, `cooldown`) and the busy text. |
| `src/weatherUiState.js` | Pure state of the weather tiles: the retry sub-state (attempt in flight, earliest next attempt, outcome of a result), `weatherRefreshDue` (when a returning tab refreshes the weather), `hasShownWeatherTile` and `weatherAppearanceDecision`, `rememberOnline` and `onlineReplayDecision` (the memory of an `online` that arrived while a load or an attempt was in flight). |
| `src/icons.js` | The static SVG icons, drawn by this project (`docs/icons.md`). |
| `src/mutationLock.js` | Serializes mutations with the Web Locks API, with a promise-chain fallback. |
| `src/storeUtils.js` | Shared validation, cloning and value-equality (`isSameValue`) helpers. |

## Widgets Storage

Widgets sync across devices via `chrome.storage.sync`, which caps a single
key at 8KB — too small to hold all 200 possible links in one blob. Storage
is sharded instead (layout version 3):

- `quietTabWidgetsMeta` — `{ version: 3, order: [id, ...], createdAt, updatedAt, late? }`.
  `order` is the stable iteration order and the tie-break of the repack (never
  trust `chrome.storage`'s object-key iteration order); it is not the layout.
  The optional `late` holds places in `order` (numbers, to keep the key under
  8KB): the tiles that had not come from Chrome Sync when the grid was last
  edited (`docs/late-links.md`).
  Version 1 also stored `columns` and `position`; both are gone. Version 2 counted
  `x` from the left column; version 3 counts it from the center line (below).
- `` `quietTabWidget:<id>` `` — one key per widget, each with a `type` and a
  `grid: { x, y, w, h }` (cell coordinates; `w` and `h` are 1 or 2; `x` is a
  signed integer counted in columns from the center line of the grid, `y` a
  signed integer counted in rows from the middle row of the window, see
  "Centered frame"):
  - `favorite`: a link (URL, label, icon mode, color); the icon mode is `favicon`,
    `letter`, `emoji` or `custom`, and the optional `emoji` (a string of 1 to 32
    UTF-16 units, not checked against the Unicode set) holds the last emoji saved
    with `emoji` (`docs/emoji-icon.md` decision 5); the optional `iconUpload` (16
    lowercase hexadecimal digits) is the mark of the link's own picture, see
    "Pictures of links"; the colour has a source,
    `backgroundColorSource` of `none` (the default of a new link: a neutral tile, the
    stored `backgroundColor` is not painted), `auto` (the colour sampled from the
    favicon, from the emoji of an emoji link or from the link's own picture, else
    taken from the domain) or `manual`, and the optional `manualColor` holds
    the last colour saved with `manual` (`docs/visual-language-foundation.md`
    decision 7); optionally `showName` and
    `showLink` (booleans, stored only when `false`: the tile hides its name or its
    host line; a missing key means shown, `docs/tile-text-options.md`) and
    `textAlign` (`left` or `right`: the side where the icon and the text stand; a
    missing key means centered, `docs/tile-text-align.md`);
  - `weather-metric` — `{ id, type, enabled, grid }` with one of four fixed ids
    (`weather:temperature`, `weather:precipitation`, `weather:airQuality`,
    `weather:uv`); hidden is `enabled: false` (no cell, its grid is a placeholder).
    A metric stores only its place, size and shown/hidden flag, plus optionally
    `showCity: false` (stored only when `false`: a tall tile hides its city line; the
    city itself stays in its own key) and `textAlign` as above; the values come from the weather cache at
    render time;
  - `chrome`: `{ id, type, role, grid }`, `chrome:edit` (role `edit`),
    `chrome:add` (`add`) and `chrome:settings` (`settings`), always 1×1. They can be moved but never deleted or hidden.

Caps: 200 links, 4 metrics, 3 chrome tiles (207 widgets in all).

### Pictures of links

A file chosen for a link is redrawn (`src/iconPicture.js`) and only the redraw is
kept (`docs/icon-upload.md`, "Storage format"):

- in `chrome.storage.sync`, the link's `iconUpload`: the first 8 bytes of the
  SHA-256 of the file, as 16 hexadecimal digits;
- in `chrome.storage.local`, one key per mark, `` quietTabIcon:<mark> ``, holding
  `{ name, data }`: the file name (at most 255 characters) and a
  `data:image/webp;base64,` URL of a still 128×128 picture. Links with the same
  file share the key; there is no list and no version.

With `iconMode: "custom"` and a mark the picture is drawn and the stored
`customIconUrl` waits. A link whose picture is not on this computer, or whose
local value does not begin as above, draws the letter; that is a normal state.
The pictures are read with the grid, before it is drawn. All writes happen under
the mutation lock, the picture first and the links second; a refused local write
is tried once more after unused pictures are removed; after a refused sync write
the new picture is removed again, unless a stored link already uses it or not all
marks are known. A save that put a picture or dropped a mark, a
delete included, removes every picture whose mark is on no stored item; nothing
is removed while the meta is not valid or an item of the order has no key. A
read never removes. **Reset grid** removes all of them, after the removal from
sync has succeeded. The pictures of a grid file are the one case of a picture
written later than its link, in a second hold of the lock, and only for a mark
that is on a stored link at that moment (`docs/grid-backup.md` decision 7).

### Grid file

`Export grid` writes all tiles, the city and the pictures of the links into one
JSON file with its own format number (not the meta version). `Import grid`
either adds the links whose address the grid lacks, or replaces the grid. Both
write the links in one `set` under the mutation lock; Replace takes the whole
stored order, links still on their way included, and empties old keys with
`null` in the same `set`, so Chrome takes it whole or not at all. Pictures
follow; after the links are written nothing fails the import.

### Bookmarks file

`Import bookmarks` adds the links of the marked folders of a file that a browser
exports (`docs/bookmarks-import.md`). It writes through the same path as `Add
missing links`, with one more limit: a link is taken only while Chrome Sync has
room for it and 3,000 bytes stay free. The room is counted when the folders open
and again under the mutation lock, so the numbers told after the press are those
of the write; the first links that fit are taken, in the order of the file. What
a file is, its first 4,096 bytes say, in both import steps; each kind has a size
limit of its own (64 MB, 12 MB) that is checked before the whole file is read.

**Reading a grid.** An item whose other fields are valid but whose `grid` is
missing, malformed or out of range is kept and shown "unplaced": the read drops
the bad grid, never the item or its key. Items with invalid other fields are left
out of the read state as before. Writing an invalid grid is rejected.

**Centered frame.** The center line is the boundary before column
`originColumn(C) = floor(C / 2)`, which for the even `C` below is exactly the
middle of the window. Displayed column = stored `x` + origin; every write stores
displayed − origin for the `C` it was computed at (`toStored`/`toDisplayed`). A
fresh install therefore stores the default row at `x` −4..3 (temperature −4,
precipitation −3..−2, air quality −1..0, UV 1, Edit grid 2, Add 3, Settings 4). The
row is nine cells wide, so it stands half a cell to the right of the center line.

Rows work the same way (`docs/vertical-center.md`). With `R` rows on the first
screen (`viewportRows`), the origin row is `floor(R / 2)` and displayed row =
stored `y` + O, one row offset for the whole page: `O = clamp(T + floor(R / 2),
0, max(0, R − H)) − T`, where `T` and `H` are the top stored row and the height
in rows of the tiles on the grid as packed for the current columns (`rowOffset`).
So a grid that fits stands where it was put, counted from the middle; one that
sticks out at the top or bottom is moved back into the first screen; one taller
than the screen starts at displayed row 0 and scrolls down. An empty grid has
`O = floor(R / 2)`. O is never written.

The page holds O from render to render. It is computed at the first render after
a load; on a resize that changes `R`, the column count or the cell size; when a
state re-read from storage (not this tab's own successful write) has other tiles
on the grid, or other cells or sizes, for these columns; after a heal of a cleared
storage; after onboarding Finish; and after a tidy or a change of all sizes (Undo puts back the O held before
it, `docs/tidy-up.md` decision 8). The page's other changes and renders keep it,
except that a tile that would stand above displayed row 0 raises O. A resize that
comes while a drop is being written is applied when the write ends.

**Displayed layout.** The grid shows `displayLayout(stored widgets, C)`, where
`C` is the column count that fits the viewport (even, 2 or more, no upper limit,
from `document.documentElement.clientWidth`; the cell size, gap and padding come
from the same width and are set by `newtab.js`, not by CSS media queries; a width
that would fit an odd count gives one edge column to the margins). Widgets are
taken in `(y, x, order)` order; each is tried at its anchored cell (stored `x` +
origin) and keeps it if the block fits and is free, else takes the first free
block scanning its own row from the nearest column that fits (`clamp(anchored, 0,
C − w)`) to the right, then the rows below from column 0. Unplaced widgets follow
by the new-tile rule. A late link (one that came after the last edit, `late` above) is
placed after all the others that have a stored cell: at its own cell if that is free,
else at the free place nearest to it, so it moves none of them (`docs/late-links.md`
decision 4). It is a pure function of the stored grids and `C` that
returns displayed columns and stored rows: viewport
changes never write; widening or narrowing the window adds or removes columns on
both sides and the tiles keep their distance from the center, and a row that does
not fit a narrow window wraps from the left.

**Placement.** A new link, a restored metric and an unplaced widget take the free
block nearest to the center line in the first row that has one, searching from
the grid's top row `T` down (row 0 on an empty grid; `min |x + w/2 −
C/2|`, ties to the right). A resized tile keeps its cell when the block fits, else
scans its own row from its own column to the right, then the rows below. The
defaults and the self-heal (`placeMissing`, stored frame in and out, over 12
reference columns) lay the missing tiles out as one contiguous row block, in the
default order, at the position nearest to the center. When all seven are absent the
block takes the first-placement rule: for a block of `h` rows (`defaultBlockRows`,
the displayed height of the seven tiles at the page's column count) in a window of
`R` rows its top is stored at `floor((R − h) / 2) − floor(R / 2)`, so it is
centered in that window at any height (stored row 0 without a valid screen), and
the free row nearest to that one is taken, above first. A self-heal of 1..6 tiles
searches from the grid's top row down. A stored `y` is changed only by a later
action on the tiles, never by the window.

**Writes.** Every explicit action (drag, add, edit, resize, delete, hide,
restore) is a read-modify-write under the mutation lock: read fresh storage,
compute the displayed layout for the current `C`, apply the action to it (a drop
on a block that is taken in fresh storage is rejected) and persist the displayed
grid of every widget in one batched `set()`, then remove the keys of deleted
widgets. A write removes only what the edit has read and dropped (one exception, Replace of an import: see "Grid file"). Editing while the window is narrow therefore re-bases the stored layout
to the narrow arrangement. Rows are written as stored rows, so a grid shown shifted
is not rewritten with the rows of this window; a drop passes the page's O and the
service converts the target. An id in `meta.order` whose item has
not come from another device yet, or cannot be read, waits: `getState()` gives it in
`waiting`, not as an item, every write but that Replace keeps it at its place in `order` and leaves its
key alone, and it counts towards the 200 links (`docs/late-links.md`). There
is no `storage.onChanged` listener (one exception: while the first-run wizard is open, see Onboarding wizard): a tab that is open while another writes shows
stale data until its own next action, until it is shown again (see Concurrency) or until a reload.

**Bootstrap.** Before the first read, `newtab.js` reads the raw meta
(`inspectWidgetsMeta`: `missing|valid|newer|invalid`) and then runs, under the same
mutation lock as every mutation:

1. `ensureWidgetsLayout()`: adds any missing weather metric and chrome tile as one
   block (see Placement) with the default sizes (temperature 1×1, precipitation
   2×1, air quality 2×1, UV 1×1, Edit grid, Add and Settings 1×1), item keys before the
   meta; idempotent. The call receives the first screen of this boot,
   `ensureWidgetsLayout(sync, { screen })` with `screen = { rows, columns }` from
   `firstScreen()` in `newtab.js`. On a fresh install this creates temperature
   (−4,Y0), precipitation (−3,Y0), air quality (−1,Y0), UV (1,Y0), Edit grid
   (2,Y0), Add (3,Y0), Settings (4,Y0), with `Y0` by the first-placement rule (see Placement; 0 at
   1280×800, where `R` = 9 and the block is one row, shown in row 4). Without a valid
   `screen` `Y0` is 0; a partial self-heal starts at the grid's top row.
   It writes nothing for a newer or invalid meta. A write failure is non-fatal: the
   grid renders without the missing tiles and the page status line says so until the
   next open retries.
2. `getState()`.

There is no migration (removed in run 40, `docs/remove-migrations.md`): keys of
earlier versions (the favorites-only `quietTabFavoritesMeta`,
`quietTabFavorite:<id>` and `quietTabFavorites`) are neither read nor deleted, and
a v1 or v2 widgets meta is read as `invalid`.

A meta whose `version` is newer than this build understands (written by a newer
version on another device) is never touched: the ensure step writes and deletes
nothing, every service mutation fails first with the newer-version message
(`assertWritable`), and the grid is locked read-only with that message, also after a
resize. Every write is likewise refused while the stored meta is invalid (malformed,
or a v1/v2 meta of an older build), with a message to reload the tab (the reload shows the Reset grid screen): from such a meta a read is empty, so a write would
orphan every stored widget. A build from before the centered grid reads a v3 meta the
same way (newer, read-only), as a build from before the desktop grid does with a v2 or
v3 meta. An invalid meta is left alone by the ensure step. The page then shows `Your grid couldn't be read.` and a `Reset grid` button instead of an empty grid; the boot stops there like the newer-version lock (no first read, no weather, no wizard). The button opens the `confirm-reset-grid` dialog; its confirm button calls `resetUnreadableWidgets` under the mutation lock, which erases the meta and every `quietTabWidget:` key only while the meta is still unreadable (then the pictures of this computer), and the page then loads again as a fresh install (`docs/unreadable-grid-reset.md`).

`manifest.json` pins the extension id with a `key` (see "Extension id" below), so
separate "Load unpacked" installs from different directories get the same id on
every machine. Chrome Sync still applies only to a browser signed into the same
Google account with sync enabled; it is not a property of the id.

## Weather

The chosen location (`quietTabWeatherLocation`: name, country, latitude,
longitude) is stored in `chrome.storage.sync`. The last forecast
(`quietTabWeatherCache`) and the city-prompt flag (`quietTabWeatherPromptDismissed`)
are stored in `chrome.storage.local`. Only the exact value `true` counts as
dismissed; the flag is per device and not synced.

Weather values are not part of the widgets store. Each metric tile in the grid is
matched to the forecast by its metric id at render time; the grid re-renders when
the forecast arrives. A 2-wide tile shows the primary and secondary values, a
2-high one larger type and the city name (unless the tile's `showCity` is `false`); type sizes follow the cell size.

1. `initialize()` reads the location. With none set, no weather tile is drawn and
   the first shown metric's cell holds one "Set a city" hint tile (unless all four
   metrics are hidden); the other metrics' cells stay reserved. In normal mode the
   hint opens the city window; in edit mode it stands for its metric.
2. If the cache belongs to the same location and is under 30 minutes old, it
   is shown without any network request (`isCacheFresh`: `0 <= now - fetchedAt < 30
   minutes`; a cache stamped in the future, the clock having moved back, is not fresh).
3. Otherwise the service fetches the forecast and air quality in parallel and
   caches the result. If that fails but an older cache for the same location
   exists, the tiles show it marked as stale (dashed border). With no cache the
   tiles show an unavailable state and their descriptions carry the user-safe error text.
   Failures are classified, never echoed: `weatherApi.js` tags each `WeatherApiError`
   with `details.kind` (`network`, `timeout`, `http`, `notFound`, `storage`, otherwise unknown) and
   wraps a rejected `fetch` as `network`; `weatherErrorMessage(error)` turns the kind
   into a fixed calm text, so `result.error` and the city picker's lines never
   hold a browser or developer message. A rejected write of the city (`setLocation`) is
   wrapped by the service as kind `storage`: `Couldn't save your city. Try again in a moment.`
   The boot load runs under the same 15 s guard as the city change and the retry: a hung
   request ends in the retryable error tiles. A stale tile's tooltip and description say how
   old the data is (`Couldn't refresh — showing saved data. Updated 2 h ago. ...`; relative,
   computed at render, the tile face is unchanged), and the temperature sentence of a stale
   tile reads `Last known: 21°.` (a ready tile: `Currently 21°.`). Before the cache is written, `initialize()`
   re-reads the stored city and skips the write when it is no longer the one the forecast was
   fetched for (no foreign cache). `docs/weather-reliability.md`.
4. A city is set only by a pick in the city picker (`src/cityPicker.js`): a suggestion of the search
   (Open-Meteo's geocoding returns English place names, with coordinates) or a found position.
   **Use my location** asks the browser for a position, rounds it, reverse-geocodes it via Nominatim,
   shows the city as a single suggestion and picks it. No typed name is geocoded on the way to storage.
   The picker stands in three places (next section). In the city window and in the settings the pick
   saves: the forecast is fetched first, then the city and the cache are written, so a failed forecast
   leaves the old city. In the first run the pick only marks the city and `Continue` saves it, the city
   first and then the forecast. A pick of the city that is stored already (the same coordinates, read
   from storage at that moment) writes nothing and asks for no forecast.

### Weather requests need a shown tile

A request to Open-Meteo for the stored city is made only while the displayed state has a shown
weather tile (an enabled `weather-metric` item, `hasShownWeatherTile`; the "Set a city" hint stands
in a metric's cell, so it counts). The boot does not start the load itself: `renderFavorites`
schedules, from a microtask, one hook (`checkWeatherTileAppeared`) that asks the pure
`weatherAppearanceDecision` whether a shown tile has appeared since its last look (the first render
of a tab with a tile is that change). The first appearance starts the load at open (`startWeather`,
also offline and after a failed read of the city); every later one (a metric restored through the
Add menu, a re-read that applies another tab's change, a heal) starts the automatic attempt of a
return, which asks `weatherRefreshDue` and the 3 s pause itself, so a held `ready` result that is not
due is shown with no request. Nothing starts while a city change runs, and an automatic attempt never
starts while another load is in flight (`weatherLoadInFlight`, one flag of the load at open and of
every attempt; a manual Retry press supersedes). `startWeather` and `retryWeather` both return at
once with no shown tile. Choosing or changing the city is the user's own act and is not gated; a
request already in flight when the last tile is hidden finishes and keeps its cache write.
`docs/layers-weather-polish.md` decisions 9 and 10, `docs/privacy.md`.

### Retry from a tile

An error or stale tile in normal mode is one native button, `Retry <Metric>`. Pressing it runs
ONE attempt for every tile, through `weatherService.initialize()` (with the run-48 cache guard): it re-reads the
city, serves a cache that another tab refreshed in the meantime (no request: a cross-tab effect;
there is no `onChanged` listener) or fetches again. There is no way to force a refresh of a fresh
tile; a tile whose data has become 30 minutes old is refreshed when the tab is shown again (next
subsection). `retryWeather()` in `weatherScreen.js` wraps the call in the same 15 s `withTimeout` as a city
change; a thrown or timed-out attempt never replaces the tiles' result and its late answer is
dropped by a token. The generation rule is the one of boot and city change: a successful city
change bumps the token and the generation and resets the retry state, so a late result cannot
overwrite the new city. While an attempt runs, and for 3 s after it failed, further presses are
ignored (`aria-disabled`, never `disabled`, so focus stays); the end of the pause updates the
existing nodes in place, without a re-render. A failure shows the result's user-safe text in
`#desktop-status` (it never displaces the persistent ensure message, and is then spoken through
`#desktop-live`), a success announces `Weather updated`. If the city was removed elsewhere
(`no-location`) the hint tile replaces the metric tiles and takes focus. Nothing is stored for
retry; a retry only writes the cache that `initialize()` already writes.

### Refresh on return

When a tab becomes visible again (`visibilitychange` to `visible`), and when the browser reports `online` while the tab is
visible, the page starts the same attempt as a retry press, but only while a weather tile is shown (see above), if the shown weather is due: an error, a stale result, or a
`ready` result whose data is 30 minutes old or more (`weatherRefreshDue`; the 30 minutes is `WEATHER_CACHE_TTL_MS` in
`weatherShared.js`). Nothing is polled or repeated on a timer, and once a tab has loaded, a hidden tab starts no attempt. A
return does not try while `navigator.onLine` is `false`; an `online` event ignores the 3 s pause after a failed attempt; an
attempt in flight blocks both. An `online` that arrives while the load at open or an attempt is in flight is remembered
once (the current weather generation, taken in `onBrowserOnline` before the attempt is asked) and, when that load or attempt
ends as the current one, one more automatic attempt starts at once (the 3 s pause ignored) if the remembered generation is
the one that ended; the memory is cleared in every outcome, a failing replay never starts another, and a return of the tab
remembers nothing (`docs/backlog-closeout.md` decision 2). The automatic attempt is silent: it never writes `#desktop-status` and never calls
`announce`, and a `ready` tile shows no busy state. `docs/tab-return-refresh.md`.

### Onboarding wizard (first run), city window and city picker

- **First-run rule.** The decision is taken once per page load, **before** the first
  grid render. `onboardingWizardPossible` checks the same gates as the old first-run
  city prompt except it does not require an unset city; `shouldShowOnboardingWizard`
  also requires `quietTabOnboardingWizardComplete` false, `quietTabWeatherPromptDismissed`
  false, no link in the stored order and `quietTabOnboardingComplete` not set in
  `chrome.storage.sync`. The flags of both areas come from one capped read (250 ms,
  `readOnboardingFlags`); a failed or late read means no wizard. When it
  opens, `#onboarding-wizard` shows step 1 (city) then step 2 (starter links) in a window of
  `windowShell.js` without a close button, with a stepper of two marks over the title; step 2 is a
  deeper step with its own `Back` button and no arrow. The starter links are tiles, each a native
  checkbox. In the wide look the left column shows the grid that Finish will write for the marked
  links (`src/gridPreview.js`); a value of the weather appears there only from what the grid itself
  holds, so the preview makes no request of its own. Finish
  writes `quietTabOnboardingWizardComplete` and never writes the weather dismissed flag.
  Reload or a new tab before completion reopens step 1 (no persisted step or checkbox
  draft), unless links or the synced mark have arrived meanwhile. Spec: `docs/onboarding-wizard.md`.
- **The mark for other devices.** When Finish closes the wizard it also writes
  `quietTabOnboardingComplete: true` to `chrome.storage.sync` (`markOnboardingSynced`), after the
  local flag has been tried, without waiting for it; a failure is silent. Nothing else writes it
  and nothing removes it. Spec: `docs/new-device-onboarding.md`.
- **A grid that arrives under the open wizard.** From `showOnboardingWizard` to
  `hideOnboardingWizard` the page listens to `chrome.storage.sync.onChanged`; it also checks once
  right after it starts listening and on a return to the tab. A check (`checkArrival`) reads the
  whole sync area in one call and then the local flag, writes nothing, and `arrivalDecision` says:
  stay, look again after 300 ms (links in the grid the wizard opened over), wait up to 5 s (a grid
  in parts, or the mark before its links), reload (a newer or unreadable meta; also no Edit grid
  item after the 5 s), or close and show the stored grid and city. After an arrival the local flag
  is set, the status chip says `Your grid is here, synced by Chrome.` for 8 seconds (in a hidden
  tab from the moment it is shown) and focus that was in the wizard goes to the grid container.
  When another tab of this browser finished, the wizard closes without the message. `Continue`
  makes the same check before it saves the city (a grid can also arrive in the middle of a search,
  a lookup or that save), and Finish makes it before it writes;
  `addFavorites` with `ownIds` asks once more under the mutation lock and writes nothing over a
  link that the wizard did not add. A weather request for the arrived city can start while the tab
  is hidden.
- **Finish island.** Finish makes one `widgetsService.addFavorites(inputs, { columns, island: { rows } })`
  call (also with zero links) in `layOutFinishIsland` (`src/firstRunScreen.js`). On a fresh desk (no favorite, all
  seven system tiles at their default sizes, all metrics enabled, temperature first; `isFreshDesk`) that fits
  the window (`W <= columns`), the one `setState` writes the system tiles and the new links in the cells of
  the fixed island table (`src/onboardingLayout.js`, `islandPlacements`), centered with the stored `dx` and
  `dy` (the first-placement rule for the island's height `H`, `firstPlacementRow(rows, H)`);
  otherwise the links go by `placeNew` as 2×1 and nothing else moves. A call
  that adds nothing and applies no island is a no-op (no write). With zero links a failed call is swallowed
  (the desk keeps the boot strip) and no heal runs, so a wiped storage stays unwritten. Reload and resize
  never re-pack. CSS: `scroll-margin: 6px` on `.desktop-grid > [data-widget-id]` keeps a focused tile's ring
  in the window. Spec: `docs/post-onboarding-grid.md`. A grid that has links from
  elsewhere gets nothing (above).
- **The city window.** A desktop dialog of kind `city` (`.desktop-dialog[data-dialog="city"]`) on
  the same shell as the settings, opened only by the `Set a city` tile: the title `City`, the close
  button, the picker, no other buttons. The focus starts in the field. After a save it closes and
  the focus goes to the weather tile that took the place of the hint. It never opens by itself and
  never writes `quietTabWeatherPromptDismissed`.
- **The section `City` of the settings** is a step with the same picker and a line under it that
  says what the choice does (`cityNote`). After a save the window stays and the focus is in the
  empty field. `Edit weather` has no way to the city window: under its button it shows one line,
  `Weather for <name>. Change the city in Settings.` (`No city yet. Choose one in Settings.`).
- **The picker.** From top to bottom: the chosen city (a row in a group named `Your city`, not a
  button), the field, and under it one of `Use my location` (while the field is empty), the
  suggestions, or one line (`Searching…`, nothing found, no connection); then the error of an act.
  Nothing opens over the window. A search starts from two characters, 250 ms after the last key,
  asks for six cities at most, drops a late answer and ends after 15 s; Enter searches at once.
  `docs/first-run-city.md`, decisions 1 to 4.
- **Saving.** In the city window and in the settings the picked suggestion shows a ring and the
  rest waits (`readOnly` and `aria-disabled`, nothing is natively `disabled`), but the window can be
  left: the saving lives longer than its window (`storeCity` / `saveCity`, under a 15 s limit). Its
  result then goes to the one message line of the grid once that line can be shown; a failure waits
  for a free line, and a success that an open block shows is not repeated. A new pick replaces the
  saving that runs, and so does `Replace my grid` from a grid file that has a city. Closing the tab
  drops it. On step 1 `Continue` holds the window while it saves (`Saving…`).
- **Keyboard and roles.** The field is a `combobox` (`aria-controls=city-picker-list`,
  `aria-expanded` equal to "the list has options"), the list a `listbox` named `City suggestions`,
  each suggestion a `button[role=option][tabindex=-1]`, so the list never adds a stop of Tab.
  ArrowDown goes into the list, ArrowUp from the first option returns. Enter in the field takes the
  first suggestion only when the list belongs to the typed text, otherwise it searches at once. The
  suggestions stay when the focus goes elsewhere; a pick, clear, Escape and another text take them
  away. A double click on a suggestion or on `Use my location` is one press.
- **What a screen reader hears.** The outcome of a search is polite; an error of an act is an
  alert; a saved city is told politely and once (`City set to <name>, <country>`).
- **Dismissal and background.** The city window closes by the close button, Escape and the
  backdrop, with the 300 ms guard of every dialog; the grid under it is `inert`. While the first
  run is open the desk is also veiled: `#favorites[data-veiled]` is `visibility: hidden`, one screen
  high with no scroll, so no tile is painted, hit-testable, focusable or in the accessibility tree
  (the tiles stay in the DOM); the city window and the settings never veil. The desk uses the same
  veil/reveal as `docs/first-run-empty-desk.md`: on close, unless reduced motion is on,
  `#favorites[data-reveal]` runs one `desk-reveal` fade (opacity 0 to 1, 200 ms, ease-out), ended by
  the desk's own `animationend` with a 400 ms fallback timer. On the first run Escape and the
  backdrop press `Continue` when a city is marked, `Skip` when none is, and `Finish` on step 2.
- **Focus.** The city window and the step `City` put the focus into the field; step 1 of the first
  run takes no focus when it opens. On completion of the first run the focus goes to the Edit grid
  tile when the wizard had it.
- **Low windows and place** are those of the window with steps (`docs/window-shell.md`); the picker
  adds only that new suggestions and the error of an act are scrolled into view.

## Desktop grid UI

Tiles take one of four footprints (1×1, 1×2, 2×1, 2×2; chrome tiles 1×1 only), exposed on the DOM as `data-w` / `data-h`.

- **Normal mode.** A link tile opens its URL; the hint tile opens the city window;
  Edit grid enters edit mode; Add opens the add-link dialog; Settings opens the
  settings window. A click on the background does nothing.
- **Edit mode** (Edit grid, `aria-pressed`): tiles jiggle (not with reduced
  motion), links and weather tiles get a − badge (links: Delete link? confirm; weather:
  Hide <metric>? confirm, `confirm-hide-weather`, the close button focused, one write on Hide), a tap on a link or weather tile opens its edit dialog (link: the link window with its
  steps, `docs/link-window.md`; weather: the window with the live tile, size, alignment and city name, `docs/weather-window.md`), and any tile can be dragged.
  The whole window is the drop area: the pointer anywhere (side margins, above the
  grid, below the last row) targets the nearest allowed cell, `x` within the columns
  and the displayed row from 0 (nothing goes above the visible top) to `maxDropRow` (every row of the first screen, `viewportRows`; below
  it at most one row below the lowest other tile; a tile may always stay in its own
  row or move up). A drop highlight is always drawn on that cell: a free place has a solid
  edge and a plain fill, under the tiles; an occupied one has stripes and a solid edge in the error colour, over the
  tiles that take it, under the dragged tile and the − badges (`docs/grid-lines.md` decision 10). While dragging the grid is as high as that
  area needs, so a drop inside the window never scrolls. An occupied drop returns
  the tile and writes nothing. Escape, a viewport change, a pointer cancel, a
  window blur, leaving the window or leaving edit mode cancels a drag. Edit grid, a
  background click or Escape leaves edit mode.
- **The action panel** (`#grid-actions`, edit mode): `Tidy up` (`docs/tidy-up.md`), `Size for all…` (`docs/size-for-all.md`) and the switch `Grid lines`
  (`docs/grid-lines.md`).
  The switch (a `button` with `aria-pressed`, the chip of `On tile` with its eyes) shows or hides a dashed contour of every cell in edit mode: one static
  CSS layer under the tiles, no element per cell, no change of the layout, no write of the grid. The choice is `quietTabGridLines` (`on` or `off`) in the
  page's `localStorage`: not synced, on unless it reads `off`, read before edit mode can start and at each `storage` event of this key or of a cleared
  storage, so another tab of this browser takes it at once. A write that fails says nothing, and the choice then lives as long as the page.
  `Size for all…` opens the dialog `Size for all tiles` (`confirm-size-for-all`) with the size most tiles have marked; with no link or
  weather tile on the grid the status chip says so instead. The dialog has a picture of up to 12 tiles at the marked size, the size control
  and a caption. The picture is made of copies of what the grid has drawn (icons included, the letter while an image has not come), so
  opening the dialog and choosing a size make no request; it is `inert` and `aria-hidden`, and a new size keeps its nodes, so CSS moves
  them. `Change sizes` runs the same write as Tidy up with the chosen size: one mutation that packs the stored grid and writes only `grid`.
  Both actions share one strip with `Undo` and one snapshot: only the last write can be undone, and Undo puts back the place and the size of
  every tile, nothing else of it.
- **Add.** In edit mode with at least one hidden metric, Add opens a menu
  (`role="menu"`, "Add link" and one item per hidden metric under the caption `Weather tiles`, one list);
  otherwise it opens the add-link dialog. A new link and a restored metric take the
  free block nearest to the center line, from the grid's top row down (focus returns to the Add tile after an
  add).
- **Dialogs.** One at a time, `role="dialog"`, `aria-modal`, focus trapped, the
  grid inert; a write failure inside a dialog is shown in its alert line (a window
  with steps, such as Add link and Edit link, shows it in a line of its own); a failed
  drag, delete, hide, restore or reset is shown in the page status line (`role="alert"`,
  cleared by the next action or after 8 s; a persistent message, such as the ensure failure, has no 8 s timer) and nothing is persisted.
  A press on the backdrop of a dialog never takes the focus, and it does not close a window that has unsaved changes
  (`docs/movable-windows.md` decisions 8 and 9).
- **Layers and the low window** (`docs/layers-low-window.md`). The page status
  chip (`#desktop-status`) is not painted while any modal layer is in the DOM (a
  dialog or the first run): `body:has(.desktop-dialog, .onboarding-wizard)`
  makes it `opacity: 0; pointer-events: none`, so it stays in the accessibility
  tree and keeps its box. While it exists, `statusLine.js` writes `--status-reserve`
  (its height plus the bottom offset, 0 when hidden) from a `ResizeObserver` and, at once, from
  `showDesktopStatus` when it shows a text (the same value, so a reveal that follows reads it); it
  feeds only the `.desktop` bottom padding and the root `scroll-padding-bottom`,
  never a layout input or storage. The action panel of edit mode and the strip above it
  (`#grid-bar`, `docs/tidy-up.md` decision 3) have the same kind of room, `--action-room`; a drag does not use it
  (the property is 0 on `.desktop` while a tile is dragged), and the chip stands above the panel. A window that is
  taller than the page scrolls by the rules of the shell (`docs/window-shell.md`); `scroll-margin: 5px` keeps the ring of a focused
  control in view. A dialog closes in one of two modes: without a write that moves
  anything (Cancel, Escape, backdrop, failure, Add link) focus returns with
  `preventScroll`; after a successful Save, Delete, Hide or a gone-link recovery
  the target is also brought in by the nearest edge when it is not safely inside
  the window and above the chip.
- **Rows on the page.** `.desktop-grid` carries `--row-offset` (O, see Widgets
  Storage, "Centered frame") next to `--grid-columns`; a drag whose grid moved by
  rows under it is cancelled.
- **DOM order and focus.** Tiles are in `(y, x)` order of the displayed layout,
  each − badge right after its tile; after a delete or hide focus moves to the next
  tile, else the previous, else Edit grid.
- **Escape order** (one document handler): drag, tooltip, onboarding wizard, dialog, Add menu,
  edit mode, layout-failure chip. A window that is being dragged or has the menu of its handle open takes Escape before this handler and keeps it
  (`docs/movable-windows.md`). Where a city picker is on the screen, one level comes first:
  Escape clears its typed text and suggestions (not while it saves a pick or looks up a position).
  In a window with steps the dialog layer then goes one step back, and closes on the first
  screen; a held key does one level only.

## Settings window and the second door

The `Settings` tile (`chrome:settings`) opens a dialog of kind `settings` over the grid, in and outside edit mode. It is a window
with steps (`src/windowShell.js`): a head (the title of the shown step, an arrow `Back` on every step but the first and a close
button named `Close`) over the body of that step. The first screen holds four section tiles: `Appearance` (see Theme below),
`City` (the chosen city as its value, or `Not chosen`; its step is the city picker, see above),
`Backup and import` with the steps `Export grid`, `Import grid` and `Import bookmarks` (see "Grid file" and "Bookmarks file"; a
file that was read opens the choice as a next step, not a dialog of its own; both import steps take both kinds of file) and `About` with four rows: `Version` (read from `chrome.runtime.getManifest()`), and the
links `Privacy policy`, `Source code` and `Weather data by Open-Meteo`, which open a new tab. The steps are objects in
`settingsScreen.js` (the step `City` is the one of `weatherScreen.js`) that the shell builds when they are opened; a step under a deeper one is kept with its nodes, scroll and focus.

**The wide look** (`docs/wide-windows.md`). On a page of at least 768 x 392 px (in `em`, so the line moves with the browser font)
the settings, the link windows, `Edit weather` and the first run are 720 x 440 px in two columns. In the settings the four tiles
stay on the left and a tile puts its section on the right (`shell.choose`), `Appearance` from the start; in the link and weather
windows the live tile stands on the left, in the first run a preview of the grid. The shell alone knows the line: it sets
`data-look` on the card and moves the same nodes between the two layouts, so a draft, a focus and a running work outlive a new
size of the page. The city window and the confirmations are always narrow.

**Moving a window** (`docs/movable-windows.md`). The settings, the link windows, `Edit weather` and the city window can be moved
aside: by their head, by the arrow keys on the handle beside the close button, or by its menu. The place is a distance from the
middle of the page, kept for as long as the window is open and stored nowhere; a moved window is narrow also on a wide page, and
where there is less than 16 px of room on both axes there is no handle. The confirmations and the first run do not move. All of it
is in `windowShell.js`; a window only says `movable` and `isDirty`.

Opening the window writes nothing and makes no request. The focus starts on the first control of the step; Tab goes round the
arrow, the handle `Move window`, the close button and the controls of the step. Escape goes one step back and closes on the first screen; the close button
and the backdrop close from any step (the backdrop not while `Import bookmarks` has changed marks); the focus goes back to the Settings tile (on the unreadable-grid screen to `Reset grid`)
and edit mode stays as it was. While a grid file is made or read the window can be left, and the result is dropped; while the
grid is written, nothing closes it. For 300 ms after a step is shown a pointer does nothing on a control, and after a pointer
close the second click of a double click does nothing under it. A message of a failed start stays in place. The second door is
`options_ui` in the manifest (`src/newtab.html?settings`, in a tab): a load by exactly this query opens the window after the
first screen is drawn, also when there is no grid to draw, does not open the first-run wizard and writes no first-run flag;
closing the window removes the query with `history.replaceState`. Specs: `docs/window-shell.md`, `docs/app-settings.md`.

## Theme

`System`, `Light` and `Dark`, three pictures in the step `Appearance` of the settings window (`src/theme.js`, `docs/app-theme.md`). `System` is pure CSS: no attribute, the media
query decides. A choice is `<html data-theme="light|dark">`. It is one string, `<choice> <time in ms>`, under the key `quietTabTheme` in `chrome.storage.sync`, with a copy
under the same key in `localStorage`, because `chrome.storage` answers later than the first drawing; `themeBoot.js` reads the copy. The key is outside the data of the grid:
it works with a grid that cannot be read, `Reset grid` leaves it, and it never waits for the lock.

- **A choice** is shown and copied at once and saved half a second after the last one. The later choice wins everywhere; a saving reads the synced value first.
- **Another tab** of this browser takes it at once by the `storage` event of `localStorage`, in every state of the page. **Another device** takes it when a tab opens or is
  returned to, and when the grid of another device arrives under the first-run wizard; there is no listener of `chrome.storage` for it.
- **A failed saving** leaves the theme here and shows a line in the step `Appearance`; the next opening of a tab or return to it tries again. A slow or silent storage is not a failure.
- **A value that cannot be read** counts as none, and an unknown one in Chrome Sync is replaced only by a choice made here.

## Tooltips

One `#tooltip` element (`role="tooltip"`, `position: fixed`) lives on `body`,
outside every scrolling container, and is shared by the weather tiles, the
1×1 "Set a city" hint and the three system tiles (their `data-tooltip-label` is their name). In normal mode only, it shows on pointer hover and on
keyboard focus (`:focus-visible`), copies the text of the tile's hidden
description node (`[data-tooltip-text]`) or, for the 1×1 hint and the system tiles, which have no text
node, its `data-tooltip-label` (`docs/typography-copy.md` decision 6), and is
placed by `placeTooltip`: above the tile when there is room, otherwise below,
centered on the tile and clamped to an 8px margin inside the viewport. A tooltip the pointer opened is hoverable (WCAG 1.4.13): it stays open while the
pointer is on the tile, on the tooltip or on the 8px bridge strip between them, and `showTooltipFor(trigger, owner)` records who owns it (`keyboard` or
`pointer`) when it is shown. A tooltip the keyboard owns, one that overlaps its trigger or leaves less than the gap over it
(`tooltipOverlapsTrigger`, `tooltipPassesThrough`), and one that covers another tile of the grid (`tooltipCoversTile`, given the boxes of the other tiles, decided when the tooltip is shown) is pass-through and does not take presses; see "The tooltip" in `docs/design-system.md`. It hides on leave,
blur, Escape, any scroll of the document (arrow keys, Page Down, the scrollbar; except the scroll that focusing a tile
itself causes, which the 250 ms of the focus or one frame after it covers), wheel, touch scroll, window resize, entering
edit mode or a drag, and every grid render. A render brings it back for a tile that is the focused element and matches
`:focus-visible` (the text is the new node's); a tooltip that was open for the pointer, one closed by a window resize,
one for a tile that another tab carried wholly out of the window, and one in edit mode or during a drag are not brought
back (`docs/backlog-closeout.md` decisions 6 and 7). Its text, like
the status chip and the lines of the first run and of the city block, is set with `text-wrap: pretty`, so no lone word ends it.

## Concurrency

Multiple new tab pages can exist at once. Widgets mutations (and the bootstrap)
are serialized
with the Web Locks API using one extension-wide lock name. A promise-chain
fallback provides deterministic behavior in environments without Web Locks
and in Node.js tests.

Apart from the open first-run wizard (see Onboarding wizard), an open tab never listens to changes of `chrome.storage` (a theme or a choice of the grid lines made in another tab comes by the `storage` event of `localStorage`, see Theme and Desktop grid UI); it re-reads the grid once when it is shown again (`refreshDeskOnReturn`, `docs/tab-return-refresh.md`): the raw meta is inspected (a `newer` or `invalid` one leaves the tab as it is), `getState()` is read, and the pure `deskRefreshDecision` says what to do with the result: show it (an equal state draws nothing; the row offset is computed again only when the tiles are placed differently, a state without Edit grid is healed by `healClearedDesk` under the busy lock); drop it and wait while a layer is up (an open dialog, edit mode with a drag or the Add menu, the first-run wizard, a write in flight) or before the first render, the postponed re-read then starting one animation frame after the last layer is gone; or, when this tab's own state changed during the read, drop it and read once more. When its next mutation (Save, Delete, a drop) targets a link that another tab deleted, the service throws `LinkGoneError`; `runDesktopMutation` then re-reads storage without writing, redraws from it, closes the dialog, focuses the neighbouring tile and shows the message in the alert status (`recoverFromGoneLink`). If that re-read finds no Edit grid tile (another tab cleared the whole storage), the recovery heals the desk with `ensureWidgetsLayout` for the first screen of that moment, reads the state again and focuses Edit grid; a failing heal leaves the grid as it is until a reload (`docs/stale-tab-empty-state.md`). Since run 30 one helper (`healClearedDesk`) serves every write: a missing weather metric id also raises `LinkGoneError`, a state returned by any mutation without an Edit grid tile (Add link into a cleared storage) is healed, the heal always re-reads, a successful heal says `Your grid was reset in another tab.`, except this tab's own retry of an ensure that failed at load (the shown state has no Edit grid tile): that heal is silent and also hides a persistent ensure or `Reload` chip (`docs/backlog-closeout.md` decision 3), and a failed one shows a persistent message, leaves edit mode and focuses `#favorites` (`docs/stale-tab-recovery-followups.md`). A re-read that finds a healthy state (one with the Edit grid tile) hides the `Reload` chip of an earlier failed heal, also when nothing else on the grid differs, and says nothing in its place; a loud heal replaces it with the reset notice; in both a focus that was on `Reload` goes to the Edit grid tile without scrolling (`changeStatusKeepFocus`, `docs/small-defects.md` decision 6). The colour of a link sampled from its favicon is written by `writeAutoAccent` under the lock; when it answers `changed` (the link was deleted or changed elsewhere, or here while the favicon was awaited) a visible tab re-reads its grid exactly as on a return, so the other tab's choice appears, and a hidden tab leaves it to its own return (decision 4). The failure chip carries a Reload button and Escape (the lowest `escapeLayer` layer, `status`) dismisses it, the reset notice uses the neutral `desktop-status--info` tone, the first-run wizard heals after writing its starter links, and a heal drops a weather city the storage no longer has (`docs/stale-tab-closeout.md`).

## Stylesheets (new tab)

The new tab page loads CSS in dependency order from `src/newtab.html`:

| File | Role |
| --- | --- |
| `design-tokens.css` | Color, typography, spacing, radius, shadow, and focus tokens (light/dark), including Phase 2 grid/page chrome tokens (`--radius-tile`, `--space-grid-*`, status chip, weather cell type). |
| `controls.css` | Overlay controls: buttons, inputs, segmented groups (above 451 px each option lays its label out in the bold face in every state, so the group keeps its height whatever is chosen; `docs/layers-weather-polish.md` decision 12), add-menu rows, city field, and each control's own base focus style. |
| `surfaces.css` | Dialog cards, backdrops, the Add menu, the busy cursor, the focus rings scoped to `.desktop-dialog`, the folder rows, the city picker, and the first run with its stepper and starter tiles. The parts of the window with steps are in `windows.css`, linked after it. |
| `newtab.css` | Desktop grid, tiles, weather presentation, tooltip, page chrome (Phase 2: grid radii, shadows, spacing, and typography via tokens). |

Public spec: [`docs/design-system.md`](design-system.md) (the visual language: every token in `design-tokens.css` in both themes, the vendored font Onest, tiles, the page glow and grain, icons, controls and surfaces, and the token-only rule for the other stylesheets).

## Extension id

`manifest.json` pins the extension id with a `key` (the public key, base64 of the DER, one line; no `BEGIN`/`END`
lines). The key comes from the Chrome Web Store Developer Dashboard (draft listing, Package tab, "View public key"),
so the id is the one the Store assigns: `dbcdpffdgfbjmdlomgheeijfkkjkhmma`. Chrome derives the id from the key (first 16 bytes of the SHA-256 of
the DER, each nibble mapped to `a`-`p`), so every unpacked copy of the repository gets the same id on every machine;
without a `key` an unpacked extension gets an id derived from its folder path.

The id is used in one place: `initiatorDomains` of `rules/nominatim-user-agent.json`. The rule sets the identifying
`User-Agent` on requests to `nominatim.openstreetmap.org`. `declarativeNetRequestWithHostAccess` already keeps it from
firing for pages on hosts the extension has no permission for, but a page on one of the permitted hosts (the Open-Meteo
ones) could still trigger it; `initiatorDomains` limits it to requests whose initiator is this extension.
`test/manifest.test.js` derives the id from the key and requires the rule to name exactly that id; E2E
`dg-63-nominatim-ua-wire.mjs` sends requests from the new tab page, from an ordinary page and from an Open-Meteo-host
page to a local server standing in for Nominatim and reads the `User-Agent` there.

Changing the key changes the id, so the key and the rule are changed together, and the key in the E2E harness
(`PROD_KEY`) with them.

**Publishing:** remove `key` from the `manifest.json` in the zip before uploading to the Web Store (the Store already holds the key of this listing and assigns the same id, so
nothing needs to be reconciled). Do not remove it from the repository.

## Security Boundaries

- An imported grid file is not trusted (`docs/grid-backup.md` decision 8). A file
  over 12 MB is refused unread; only listed fields of each kind of tile are taken
  and pass the validators of the storage; link and icon addresses must be `http:`
  or `https:`, and the stored domain is made from the address; a picture is taken
  only as `data:image/webp;base64,` text and only its redraw is stored; the import
  loads no address from the file; its texts go to the page as text nodes, and a
  message of Chrome is never shown. An exported file is not encrypted.
- User-provided text (favorite labels, city names) is rendered with DOM text
  nodes, never `innerHTML`. The only `innerHTML` use is `icons.js` inserting
  its own static SVG paths.
- Favorite and custom-icon URLs must use `http:` or `https:`; anything else
  is rejected during normalization.
- The text of the colour field is not trusted (`docs/manual-color.md` decision 3):
  at most 64 characters are read, with regular expressions and no CSS parser, and
  only the resulting `#rrggbb` reaches a style or the storage.
- The screen picker (`EyeDropper`) needs no permission: Chrome draws it, and the
  page gets one colour after a click, nothing else of the screen. The clipboard is
  only written, on a press of Copy, and never read.
- Images given by address are never sampled into a canvas, since arbitrary hosts
  rarely send CORS headers.
- A picture given by address is requested from its host when the tile that
  shows it is drawn: on the grid, and in Add link and Edit link for the preview,
  before the link is saved (`docs/privacy.md`).
- A file chosen as a link's picture is read on the page and sent nowhere (its
  redraw also goes into a grid file the person exports). It is
  loaded as an image from a `data:` URL (in an SVG no script runs and no outside
  address loads; its text never enters the page), drawn on a canvas, and only that
  redraw is stored and shown; Auto colour samples the redraw. The file name is
  written only as text and is not synced.
- Persisted state is schema-validated: on read, a malformed widget is left out
  (a widget whose only fault is its `grid` is kept, unplaced), a malformed meta reads as an empty grid (the page then shows the Reset grid screen), and a malformed location or cache reads as unset; on
  write, invalid state is rejected with an error.
- The extension has no content scripts, remote code, background worker, or
  broad host permissions; host access is Open-Meteo's three public endpoints and
  Nominatim (`nominatim.openstreetmap.org`) for reverse geocoding when the user
  activates **Use my location**. The `declarativeNetRequestWithHostAccess`
  permission only lets one static rule set the identifying `User-Agent` header
  on requests to that host that the extension itself makes (see "Extension id").
