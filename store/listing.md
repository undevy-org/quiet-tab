# Chrome Web Store Listing — Quiet Tab

Texts and assets for the Developer Dashboard. Version 0.3.0.

## Short description (≤132 characters)

A quiet new tab: a grid of your links and local weather tiles, nothing else.

(Same text as `description` in `manifest.json`; the store takes it from the package.)

## Detailed description

Quiet Tab turns your new tab page into a calm, full-window grid of your own links and local weather. No news feed, no search box, no ads, no tracking.

YOUR LINKS, YOUR LAYOUT
• Add any site as a tile. Icons come from the site itself, a letter, an emoji, or your own picture: an image address, or a file from your computer.
• Four tile sizes: 1×1, 2×1, 1×2 and 2×2. Small tiles show just the icon, wide ones add the name, tall and large ones add the name and the address.
• Drag tiles to any free cell. The grid fills the window and stays centered when the window changes.
• Edit mode in one click: tiles jiggle, a − badge removes a link, a tap opens its settings. Tidy up gathers the tiles in the middle; Size for all gives links and weather tiles one size.
• See the tile change while you edit it, and drag the window aside to see your grid.

LOCAL WEATHER AS TILES
• Temperature, chance of rain, air quality and UV index for the city you choose.
• Each weather tile can be resized, moved or hidden, just like a link.
• Type a city or press Use my location. Weather is fetched only while the new tab page is open.

QUIET BY DESIGN
• A short first-run wizard: pick a city, add a few starter links, done.
• Light and dark themes: follow your system, or choose one.
• Open, add and edit links from the keyboard. Tiles and buttons have names for screen readers.
• Your links, city and theme sync between your signed-in Chrome browsers through Chrome's own sync. There is no account and no project-run server.
• Export your grid to a file and import it back: add the missing links or replace the grid.
• Bring links from your browser: export your bookmarks to a file, pick the folders, add them.
• A picture you choose from a file is sent nowhere by the extension. It doesn't sync and leaves your computer only in a grid file you export.

PRIVATE
• No analytics, no tracking, no background activity.
• Weather comes from Open-Meteo; "Use my location" asks OpenStreetMap Nominatim once for the city name.
• The source code is public, anyone can check it: https://github.com/undevy-org/quiet-tab

## Category

Productivity (Tools)

## Language

English

## Privacy policy URL

https://github.com/undevy-org/quiet-tab/blob/main/docs/privacy.md

## Homepage URL

https://github.com/undevy-org/quiet-tab

## Screenshots (1280×800, PNG, no alpha)

1. `store/screenshots/1-grid-light.png`: the grid, light theme.
2. `store/screenshots/2-grid-dark.png`: the grid, dark theme.
3. `store/screenshots/3-edit-link.png`: edit mode with the Edit link dialog.
4. `store/screenshots/4-first-run.png`: the first-run wizard, step 2 (starter links), on the light wallpaper.

`store/screenshots/layout.json` is the tile layout the shots were taken with (displayed cells of a 14-column window:
`[x, y, w, h]`). The site icons and names in the screenshots belong to their owners and are shown only as examples of
links a user might add. Fifteen of the site icons are drawn as clean marks of Simple Icons (CC0) instead of the file
of the site with its square, so they can differ from what Chrome shows for the site (`docs/app-icon.md` decision 4).

## Promo tiles (PNG, no alpha)

1. `store/promo/promo-small-440x280.png`: small promo tile, 440×280.
2. `store/promo/promo-marquee-1400x560.png`: marquee promo tile, 1400×560.

The site icons and names on the marquee tile belong to their owners and are shown only as examples of links a user
might add. The site icons are one-colour marks of Simple Icons (CC0). Both tiles show the icon of the extension, so they
go to the store together with the package that has it.

## Package

`npm run zip` builds `quiet-tab-<version>.zip` (the manifest without `key`, see `docs/architecture.md`, "Extension id").

## Privacy practices tab

Answers are in `store/privacy-disclosure.md`.
