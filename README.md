# Quiet Tab

A small Manifest V3 extension for Chromium-based browsers that turns the new
tab page into a quiet, full-window grid of your links and local weather
tiles — nothing else.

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
  new links start at 1×1 and can be resized when editing. In edit mode the Add
  tile also restores hidden weather tiles.
- The Settings tile opens a settings window over the grid with Appearance (the
  theme: System, Light or Dark) and About: the version, the privacy policy, the source code and the source of the weather
  data. "Options" in the extension's menu opens a new tab with that window.
- Opens saved links in the current tab.
- Uses site favicons, or a letter, one emoji or a custom image in their place.
- Shows current weather for a city you choose as tiles in the same grid:
  temperature, UV index (with a WHO-scale level label), today's rain
  probability, and air quality. Each weather tile can be resized, hidden, and
  moved together with your links.
- Performs no background polling and has no analytics.

## Install

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome or another Chromium-based browser.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the repository directory.
6. Open a new tab.

The first launch shows the default tiles (weather, Edit grid, Add, Settings) and asks you
to set a city for the weather tiles in a small dialog (you can close it and set
a city later with the "Set a city" tile or from a weather tile's edit dialog).

## Permissions And Privacy

The manifest requests only:

- `storage` to persist your links, your chosen weather city and the theme via
  Chrome Sync, and a short-lived weather cache and one prompt flag locally;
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
  (OpenStreetMap) when you tap **use your location** to fill the city field
  from the browser's position.

Links, the chosen weather city and the theme are stored in `chrome.storage.sync`,
so they follow you to any other Chromium browser signed into the same Google
account with sync enabled and running this same extension — that's Chrome's
own built-in sync, not a project-run service. Links are not Chrome
bookmarks. A short-lived weather cache, a flag noting that you closed the
first-run city prompt and a flag noting that you finished the first-run wizard
are stored in `chrome.storage.local`, on this browser profile only. The last one
has a copy in `chrome.storage.sync`, so your other devices do not show the wizard
again.

There is no remote content feed of any kind — no news, no analytics, no
telemetry. See [Privacy](docs/privacy.md) for details. City names from
**use your location** use [OpenStreetMap](https://www.openstreetmap.org/copyright)
data via Nominatim.

## Development

Requirements: Node.js 20 or newer.

```bash
npm test
npm run check
```

Both must pass before opening a pull request. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Project Layout

```text
manifest.json         Manifest V3 configuration
src/newtab.html        New tab page markup
src/newtab.css         Grid, tile and page chrome styles
src/design-tokens.css  Design tokens; controls.css and surfaces.css style overlays
src/newtab.js          Renders the grid, dialogs, tooltip layer and city modal
src/desktop*.js        Grid engine and pure UI state (edit mode, dialogs, drag)
src/widgets*.js        Widgets persistence, service, shared constants, tooltip placement
src/favorite*.js       Link tile icon/color logic, shared constants
src/weather*.js        Weather persistence, service, API client, presentation, shared constants
src/icons.js           Vendored SVG icon set
src/fonts/             The vendored font Onest (four woff2 files) and its license
src/mutationLock.js    Serializes concurrent storage writes
src/storeUtils.js      Shared storage-validation and value-comparison helpers
test/                  node:test suite mirroring src/
docs/                  Architecture and privacy documentation
```

## Third-Party

- **Onest** (the interface font, vendored in `src/fonts/`, never requested from the network): SIL Open Font License, Version 1.1. Copyright 2021 The Onest Project Authors (https://github.com/googlefonts/onest). The license text is `src/fonts/OFL.txt`.
- **Lucide** (the icon set vendored in `src/icons.js`): ISC License, Copyright (c) Lucide Icons and Contributors.

## License

MIT — see [LICENSE](LICENSE).
