# Chrome Web Store Privacy Disclosure — Quiet Tab

Drafted from `docs/privacy.md` and `manifest.json` as of this repository's
`0.3.0` release. Re-check both files before reusing this draft for a future
version.

## Single purpose

Quiet Tab replaces the new tab page with a grid of the user's own links and
local weather tiles.

## Texts for the fields

A field of the Privacy practices tab takes at most 1000 characters. These are the texts to paste; the sections below are the full answers behind them.

### Single purpose description

```text
Quiet Tab replaces the new tab page with a grid of the user's own links and local weather tiles.
```

### storage

```text
Keeps what the user sets up. chrome.storage.sync: the links and their looks, the layout of the grid, the chosen weather city, the chosen theme and a mark that the first run is finished, so the user's other signed-in browsers show the same grid. chrome.storage.local: a short-lived weather cache, two first-run flags and the pictures the user chose from files for link icons (redrawn at 128x128, with the file name). Pictures are not synced and are not transmitted by the extension. There is no server of this project.
```

### favicon

```text
Shows a site's icon on its link tile, also in the preview while the user adds or edits the link, through Chrome's own _favicon endpoint. When the color of a tile is set to Auto, the same icon is read on the page to choose that color. Icons are asked for the user's own links and for the eight links the first run suggests.
```

### declarativeNetRequestWithHostAccess

```text
Adds an identifying User-Agent header to the extension's own reverse-geocoding requests to nominatim.openstreetmap.org, as that service's usage policy requires. One static rule, limited to that host and to requests made by this extension. It does not block, redirect or read any request. Not used for anything else.
```

### Host permission

```text
api.open-meteo.com and air-quality-api.open-meteo.com: weather and air quality for the city the user chose. geocoding-api.open-meteo.com: finds the city by the name the user types. nominatim.openstreetmap.org: only when the user presses Use my location, one request with coordinates rounded to about 1 km, to get the name of the city. All answers are JSON data. No access to any other site.
```

### Remote code

No, I am not using Remote code.

### Data usage

Marked: Location. Not marked: everything else. All three certifications are marked.

## Permission justification

- `storage`: persists the user's links, the chosen weather city and the chosen
  theme (`quietTabTheme`) (`chrome.storage.sync`) and a short-lived weather forecast cache
  (`chrome.storage.local`); remembers that the first-run wizard is finished
  (`chrome.storage.local`, and the `quietTabOnboardingComplete` mark in
  `chrome.storage.sync`, so another device of the user does not show it again). A copy of the theme is
  kept in the page's `localStorage`, so that a new tab is drawn in it from the
  start. Whether the user has the grid lines of edit mode on or off
  (`quietTabGridLines`) is kept there too, on this device only. A picture the user chooses from a file for a link is read on the device,
  not transmitted by the extension, redrawn at 128×128 pixels and kept with the file name in
  `chrome.storage.local` only; `chrome.storage.sync` holds a short fingerprint
  of the file (16 hexadecimal digits of its SHA-256), not the picture or the name.
  A picture is normally removed by the same save that replaces it, takes it off
  or deletes its link, once no other link uses it; one left unused may stay until
  a later such change. **Reset grid**, offered only when the stored grid can't be
  read, removes all of them, and they go with the extension or its data.
  **Export grid** makes a file on the device, only when the user asks, and hands
  it to Chrome's download (no extra permission): links, weather and system
  tiles, the chosen city and the pictures with their file names, not encrypted.
  **Import grid** reads a file the user chooses, on the device, and
  **Import bookmarks** a bookmarks file the user exported from a browser: the
  addresses and names in the folders the user marks become saved links. The
  extension sends none of these files anywhere and has no access to the
  browser's bookmarks.
- `favicon`: displays the site favicon of each saved link, of a link being added or edited, and of the
  eight links the first run suggests, via the Manifest V3 `_favicon` endpoint.
- `declarativeNetRequestWithHostAccess`: sets one request header, `User-Agent:
  QuietTab (+https://github.com/undevy-org/quiet-tab)`, on requests to
  `nominatim.openstreetmap.org`, which the extension makes when the user taps
  **Use my location**. OpenStreetMap's Nominatim usage policy requires an
  application to identify itself, and Chrome does not allow an extension page
  to set `User-Agent` through `fetch`. It is one static rule
  (`rules/nominatim-user-agent.json`) limited to that host and to requests
  made by this extension itself (`initiatorDomains` is the extension id
  `dbcdpffdgfbjmdlomgheeijfkkjkhmma`; only the `User-Agent` header, only `xmlhttprequest`/`other`
  requests); it cannot block, redirect or read any request or response, and
  it matches no other site and no request from a web page. Suggested wording for the Web
  Store field: "Adds an identifying User-Agent header to the extension's own
  reverse-geocoding requests to nominatim.openstreetmap.org, as that
  service's usage policy requires. Not used for anything else."
- Host permissions (`api.open-meteo.com`, `air-quality-api.open-meteo.com`,
  `geocoding-api.open-meteo.com`, `nominatim.openstreetmap.org`): fetch
  weather, air quality, and city coordinates for the city the user sets, and
  reverse-geocode rounded coordinates when the user taps **Use my location**
  where the user chooses a city. Open-Meteo's endpoints are public and keyless: no API
  key or account. Nominatim is OpenStreetMap's reverse-geocoding service.

## Remote code

No. The extension ships no `eval`/`new Function`/`document.write`, and the
only `<script>` tag in `src/newtab.html` loads a local, packaged file
(`./newtab.js`) — nothing is loaded from a remote host. All host-permission
network requests (`api.open-meteo.com`, `air-quality-api.open-meteo.com`,
`geocoding-api.open-meteo.com`, `nominatim.openstreetmap.org`) fetch JSON data
only, never executable code.
Answer "No, I am not using Remote code" — no justification field needed.

## Data usage disclosure

- **Personally identifiable information:** not collected.
- **Health information:** not collected.
- **Financial and payment information:** not collected.
- **Authentication information:** not collected.
- **Personal communications:** not collected.
- **Location:** when the user types a city, the name goes to Open-Meteo's
  geocoding API; when the user taps **Use my location**, the browser's
  geolocation API runs only for that tap (Chrome's permission prompt), and
  rounded coordinates are sent once to Nominatim to resolve a city name.
  The chosen city (name, country, rounded coordinates) is stored in
  `chrome.storage.sync`, so Chrome's own sync carries it to the user's other
  signed-in browsers. Weather requests use those stored coordinates.
  Declare as: location data used only to show weather for the city the user
  chose, never sold or used for advertising; OpenStreetMap data via Nominatim
  when **Use my location** is used.
- **Web history:** not collected.
- **User activity:** not collected.
- **Website content:** link URLs/labels the user explicitly saves are
  stored (via Chrome's own sync infrastructure, not a project-run server)
  and are never transmitted anywhere except to Chrome's own sync. Pictures the
  user chooses from files, and their file names, are kept in the device's
  extension storage and are never transmitted by the extension. Links, pictures
  and the city also go into the grid file that the user exports and keeps.

## Certifications

- Does not sell or transfer user data to third parties outside approved use
  cases: true.
- Does not use or transfer user data for purposes unrelated to the
  extension's single purpose: true.
- Does not use or transfer user data to determine creditworthiness or for
  lending purposes: true.
