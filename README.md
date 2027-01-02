# Quiet Tab

A small Manifest V3 extension for Chromium-based browsers that turns the new
tab page into a quiet, full-window grid of your links and local weather
tiles — nothing else.

- **Your data stays with you.** No analytics, no accounts, no server of this project. Your links, city and theme
  sync through Chrome's own sync, if you have it on. The extension itself goes to the network for weather
  (Open-Meteo), for your city name when you press **Use my location** (OpenStreetMap), and for an image address you
  give a link yourself.
- **Light.** No background process, no scripts on the pages you visit, no third-party code libraries, no build step.
- **Checkable.** The package is a plain copy of the code here: see
  [Check the installed extension](#check-the-installed-extension).
- **Source-available, not open source.** You may read the code and use the extension. You may not sell it, change
  it or publish a copy: see [License](#license).

[<img src="https://developer.chrome.com/static/docs/webstore/branding/image/UV4C4ybeBTsZt43U4xis.png" alt="Available in the Chrome Web Store" height="58">](https://chromewebstore.google.com/detail/quiet-tab/dbcdpffdgfbjmdlomgheeijfkkjkhmma)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot.png" alt="Quiet Tab: a new tab page with a grid of link tiles in four sizes and local weather tiles" width="1280">
</picture>

## Features

- A full-window, macOS-style grid: links, weather tiles and three fixed
  tiles (Edit grid, Add and Settings) sit on a 2D grid of 1×1, 2×1, 1×2 or 2×2 cells. The
  number of columns follows the window (an even count, 2 or more); the tiles
  start in the middle of the window, a new tile joins the others (the first free
  cell from the top row of your grid down, nearest the middle), a narrower window
  repacks the tiles for display only, and widening it restores your arrangement
  around the middle.
- Edit mode (turned on by the Edit grid tile; Edit grid again, Escape or a click
  on the background turns it off): tiles jiggle, a − badge deletes a link or
  hides a weather tile, and any tile can be dragged to a free cell.
- Add, edit and delete links (address, name, icon, color) through small dialogs;
  new links start at 1×1 (links from bookmarks at 2×1) and can be resized when editing. In edit mode the Add
  tile also restores hidden weather tiles.
- The Settings tile opens a settings window over the grid with four sections, each one step inside the same window:
  Appearance (the theme: System, Light or Dark), City (the city of the weather tiles), Backup and import (export and import of the grid, import of bookmarks) and About (the version,
  the privacy policy, the source code and the source of the weather data). "Options" in the extension's menu opens a new tab
  with that window.
- Exports your grid to one file (links, weather tiles, city and your pictures, not encrypted) and imports it back:
  add the missing links or replace the grid.
- Adds links from the bookmarks file (HTML) that Chrome, Firefox or Safari exports: you mark the folders and see how many
  links will be added.
- Opens saved links in the current tab.
- Uses site favicons, or a letter, one emoji or a custom picture in their place: an image address, or a file from your
  computer, which the extension sends nowhere (it goes only into the grid file you export yourself).
- Shows current weather for a city you choose as tiles in the same grid:
  temperature, UV index (with a WHO-scale level label), today's rain
  probability, and air quality. Each weather tile can be resized, hidden, and
  moved together with your links.
- Performs no background polling and has no analytics.

## Performance

Measured on 2026-12-30: Chromium 153 headless, Apple M4 Pro, macOS 15.7.4, window 1440×900, a grid of 28 tiles,
no city chosen (so no weather is requested), median of 20 new tabs after one warm-up tab.

| What | Value |
|---|---|
| First paint of a new tab | 56 ms |
| All 28 tiles in the page | 101 ms (slowest of 20: 118 ms) |
| JavaScript memory of the page, after garbage collection | 1.9 MB |
| Package (`npm run zip`) | about 343 KB |

The memory figure is the JavaScript heap of the page, not the whole memory of its Chrome process.

## Check the installed extension

Nothing in the package is compiled or minified.

1. Find the installed copy: open `chrome://version`, take **Profile Path**, then
   `Extensions/dbcdpffdgfbjmdlomgheeijfkkjkhmma/<version folder>`.
2. Check out the tag of that version: `git checkout v<version>`.
3. Compare the code:

   ```bash
   for d in src rules; do diff -r "$d" "<installed folder>/$d"; done
   ```

   No output means the installed code is the code of that tag.

Two things differ by design. Chrome re-encodes the PNG icons on install, so their bytes differ while the pictures
look the same. `manifest.json` gets `update_url` from the store and may be formatted differently; its values are
those of the repository, and there is a `_metadata` folder added by the store. Tagged versions are on the
[releases page](https://github.com/undevy-org/quiet-tab/releases); a version without a tag cannot be checked
this way.

## Contact

Report a bug or ask a question in [Issues](https://github.com/undevy-org/quiet-tab/issues). For a security
problem see [SECURITY.md](SECURITY.md). Code changes from others are not accepted.

## Install

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome or another Chromium-based browser.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the repository directory.
6. Open a new tab.

The first launch opens a short first run over the grid: a city for the weather
tiles (you can skip it), then a few starter links. You can set a city later with
the "Set a city" tile, and change it in Settings, section City.

## Permissions And Privacy

The manifest requests only:

- `storage` to persist your links, your chosen weather city and the theme via
  Chrome Sync, and locally a short-lived weather cache, one prompt flag and the
  pictures you choose from files;
- `favicon` to display site favicons on link tiles;
- `declarativeNetRequestWithHostAccess` to set a `User-Agent` header that
  identifies Quiet Tab on requests to Nominatim, as the OpenStreetMap usage
  policy asks (Chrome does not let a page set that header itself). The one
  static rule (`rules/nominatim-user-agent.json`) matches only
  `nominatim.openstreetmap.org`, only requests that Quiet Tab itself makes
  (`initiatorDomains` is the extension id), only changes that one header, and
  reads no page, request or response content;
- host access to Open-Meteo's forecast, air-quality, and geocoding
  endpoints to fetch weather for the city you choose, and to Nominatim
  (OpenStreetMap) when you tap **Use my location** to find your city from the
  browser's position.

Links, the chosen weather city and the theme are stored in `chrome.storage.sync`,
so they follow you to any other Chromium browser signed into the same Google
account with sync enabled and running this same extension — that's Chrome's
own built-in sync, not a project-run service. Links are not Chrome
bookmarks. A short-lived weather cache, a flag noting that you closed the
first-run city prompt and a flag noting that you finished the first-run wizard
are stored in `chrome.storage.local`, on this browser profile only. The last one
has a copy in `chrome.storage.sync`, so your other devices do not show the wizard
again.

A picture you choose from a file for a link is kept in `chrome.storage.local` too,
redrawn small, with its file name. It does not follow you: another browser shows
the first letter of the link's name until you choose the same file there or
import a grid file that holds it.

There is no remote content feed of any kind — no news, no analytics, no
telemetry. See [Privacy](docs/privacy.md) for details. City names from
**Use my location** use [OpenStreetMap](https://www.openstreetmap.org/copyright)
data via Nominatim.

## Development

Requirements: Node.js 20 or newer.

```bash
npm test
npm run check
```

Both must pass before a release. The project does not accept pull requests: see
[CONTRIBUTING.md](CONTRIBUTING.md).

## Project Layout

```text
manifest.json         Manifest V3 configuration
src/newtab.html        New tab page markup
src/newtab.css         Grid, tile and page chrome styles
src/design-tokens.css  Design tokens; controls.css, surfaces.css and windows.css style overlays
src/newtab.js          Renders the grid, edit mode, drag and the Add menu, and wires the screens
src/settingsScreen.js  The settings window: its sections, the theme choice, export and import
src/windowsScreen.js   The host of the windows: link, weather and confirmations
src/gridActionsScreen.js  The panel of edit mode: Tidy up, Size for all, grid lines
src/cityPicker.js      The city picker of the city window, the settings and the first run
src/windowShell.js     The window with steps and the parts its screens are made of
src/windows.css        Their look
src/desktop*.js        Grid engine and pure UI state (edit mode, dialogs, drag)
src/widgets*.js        Widgets persistence, service, shared constants, tooltip placement
src/favorite*.js       Link tile icon/color logic, shared constants
src/linkWindow.js      The window of Add link and Edit link; linkDraft.js is what it holds, checks and sends
src/weatherWindow.js   The window of Edit weather
src/gridFile.js        The file of Export grid and Import grid: written, checked and read
src/bookmarksFile.js   The bookmarks file of a browser: read, its folders, the links of the marked ones
src/iconPicture.js     A chosen file redrawn into a link's picture
src/iconPictureStore.js  The pictures of links kept on this computer
src/weather*.js        Weather persistence, service, API client, presentation, shared constants
src/icons.js           The icons, drawn by this project (docs/icons.md)
src/fonts/             The vendored font Onest (four woff2 files) and its license
src/mutationLock.js    Serializes concurrent storage writes
src/storeUtils.js      Shared storage-validation and value-comparison helpers
test/                  node:test suite mirroring src/
docs/                  Architecture and privacy documentation
```

## Third-Party

- **Onest** (the interface font, vendored in `src/fonts/`, never requested from the network): SIL Open Font License, Version 1.1. Copyright 2021 The Onest Project Authors (https://github.com/googlefonts/onest). The license text is `src/fonts/OFL.txt`.
- **Open-Meteo** (the weather data, requested from its public APIs): weather data by [Open-Meteo](https://open-meteo.com/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Quiet Tab changes the data: it shows a selection of the values, works out the highest chance of rain for the rest of the day and the hour it is expected from, rounds the PM2.5 value, and adds level names and tile colors.

## License

Copyright (c) 2026 Kier Klimov. [PolyForm Strict 1.0.0](LICENSE): noncommercial use only, no changes, no
redistribution. One addition: anyone may use the unmodified Chrome Web Store version, at work too. The name
"Quiet Tab" and the icon are not licensed. Third-party parts keep their own licenses:
[THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
