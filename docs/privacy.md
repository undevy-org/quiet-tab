# Privacy

## Data Sent

The extension sends requests to Open-Meteo's public, keyless APIs to fetch weather
for the city you choose, and may send one reverse-geocoding request per activation
of **Use my location** where you choose a city:

```text
https://api.open-meteo.com/v1/forecast
https://air-quality-api.open-meteo.com/v1/air-quality
https://geocoding-api.open-meteo.com/v1/search
https://nominatim.openstreetmap.org/reverse
```

The city name you type is sent to Open-Meteo's geocoding endpoint to find
matching cities and their coordinates. When you tap **Use my location**, the extension asks the browser
for your position (`navigator.geolocation`, Chrome's own permission prompt). Only
after you allow it, the rounded coordinates (two decimal places, about 1 km) are
sent once to Nominatim (OpenStreetMap) to resolve a city name. Weather requests
then use the stored rounded coordinates, as before. The city found this way is
saved at once in the city window and in the settings; in the first run it is
saved when you press **Continue**. Nominatim and Open-Meteo see
your IP address on those HTTPS requests, like any public API.

For links, the extension may ask Chromium for a site's favicon through
the Manifest V3 `_favicon` endpoint. The first run does the same for the eight links
it suggests, marked or not. Custom image URLs, if configured by the
user, are loaded by the new tab page so they can be displayed as tile icons.
In **Add link** and **Edit link** the tile is shown before it is saved, so the request for
a picture by address is made before the save: when you leave the address field (or press
Enter in it, or leave the step) with an address that can be read, not at each key. With an
address that is already there the request is made at once: when you open **Edit link** of a
link that shows such a picture, when you choose **Picture**, and when you take off a file
that was shown instead of it. Closing the window without saving does not take the request
back. The site icon on that preview comes from
`_favicon`, as on the grid, once you pause while typing the link's address.
A file you choose as the picture of a link is read on this computer and is sent
nowhere: the page redraws it into a small picture and keeps that here. That picture
also goes into the grid file, if you export one yourself (see "The grid file").
The check that replaces Chromium's default grey globe with a letter runs locally
on the page and still requests only `_favicon`. The favicon is also sampled on the
page, through the same `_favicon` endpoint, to choose a tile's colour, and only for a
link whose colour is set to Auto (in **Add link** and **Edit link**, while **Auto** is
chosen there, also before the save); a link whose colour is None or a colour of your own
(**Custom color**) makes no such read.

The interface font (Onest) is part of the extension package and is not requested from
anywhere: the page loads it from the extension itself.

Location data is not sold or used for advertising.

## The grid file

**Export grid**, in Settings under **Backup and import**, saves a file that you keep: the page makes it on
this computer and Chrome downloads it. It holds your links (their addresses, names, looks
and places), the weather and system tiles, the chosen city (name, country and
coordinates) and the pictures you chose from files, with their file names. It does not
hold the theme or the weather cache. The file is not encrypted: everything in it is plain
text or a readable picture, so whoever gets the file gets all of it. The extension sends
it nowhere, and it makes one only when you ask.

**Import grid** reads a file you choose, on this computer; the file is sent nowhere.
What you import is then stored as described below, so links and the city follow Chrome
sync, pictures stay in this profile, and the tiles load their icons and weather as usual:
for example, an icon given by address is loaded from that address, and weather is asked
for the city of the file if you replaced your grid and the file has a city.

**Import bookmarks** reads the bookmarks file that you exported from a browser, also on
this computer; it is sent nowhere either. Only the addresses and names in the folders you
mark become links, stored and synced as your other links. The pictures inside the file are
not read. The extension has no access to the bookmarks of your browser.

## Data Stored

The extension stores the following in `chrome.storage.local`, scoped to this
browser profile only:

- a short-lived weather forecast cache;
- one flag recording that you closed the first-run city prompt on this device
  (it holds no personal data and is not synced);
- one flag recording that the first-run wizard is finished on this device;
- the pictures you chose from files for your links: for each, the picture redrawn at
  128×128 pixels (the file itself is not kept, nor what else it holds, such as the place
  where a photo was taken) and the name of the file.

When you replace a picture, take it off with **Remove picture** or delete its link, it is
removed once no other link uses it. One that is not used any more may stay until your next
save here that changes a picture: for example, when its link was deleted or got another
picture on another device, when some links of the grid have not arrived from sync yet, or
when a removal failed. Choosing another kind of icon for a link keeps its picture.
**Replace my grid** at an import also removes the pictures that no link of the new grid
uses. **Reset grid**, offered only when the stored grid can't be read, removes all of them.
The pictures also go with the extension or its data.

It also keeps two values in the page's own `localStorage`, in this browser profile only: a copy of
the theme you chose in the settings (`quietTabTheme`, see below), so that a new tab is drawn in
that theme from the start, and whether **Grid lines** is on in edit mode (`quietTabGridLines`,
saved when you press it). The second one is not synced.

The extension stores the following in `chrome.storage.sync`:

- the weather city you chose (its name, country, and your rounded coordinates
  from a suggestion you chose, or **Use my location**);
- your links' saved URLs;
- labels;
- domains;
- icon mode, the emoji you chose for a link's icon (kept if you later choose another icon) and optional custom image URLs;
- for a link with a picture from a file, a short fingerprint of that file (16 hexadecimal digits taken from its SHA-256),
  so that choosing the same file on another device is recognised; neither the picture nor the name of the file is synced;
- tile background colors (the colour source None, Auto or a colour of your own, and the last colour of your own) and tile size;
- whether a link tile shows its name or its link, and whether a weather tile shows the city name (each is saved only when you turn it off);
- whether the icon and the text of a tile stand at its left or right (saved only when you choose one of the two);
- each tile's position and size on the grid, and whether a weather tile is shown or hidden;
- creation and update timestamps;
- the theme you chose in the settings (`quietTabTheme`: System, Light or Dark, and the time of the
  choice); nothing is stored until you choose one;
- one mark recording that you have finished the first-run wizard
  (`quietTabOnboardingComplete`, the value `true`; it holds no personal data), so that another
  device of yours does not show the wizard again.

`chrome.storage.sync` is Chrome's own built-in sync feature, not a
project-run service: if the browser is signed into a Google account with
sync enabled, links, the chosen city and the theme follow the user to their other
signed-in Chromium browsers running this same extension. There is no synchronization service,
project backend, telemetry, or analytics endpoint operated by this
extension — sync, when it happens, is entirely Chrome's own infrastructure.
If sync is off or unavailable, links, the chosen city and the theme still work
locally, just without cross-device propagation. The pictures chosen from files are not
part of it: a device that does not have a link's picture shows the first letter of the
name instead, until you choose the same file there or import a grid file that holds it.

## Background Activity

There is no background polling and no scheduled network activity: nothing is
polled or repeated on a timer, and once a tab has loaded, a hidden tab starts
no request (one exception: the first-run wizard is open in that tab, and your
grid and city arrive from another device or from another tab of this browser).
A weather request happens only while at least one weather tile is shown, and
then only in these cases: a new tab opens with a chosen city and no saved
weather for it from the last 30 minutes; you come back to a tab that is already
open and its weather failed to load or is 30 minutes old or more; the browser
reports that the network is back while the tab is visible and its weather is in
that state; a weather tile is shown again and its weather is missing, failed to
load, or is 30 minutes old or more; you press a weather tile to try again; you
explicitly change the city (also by replacing your grid from a file with another one); the first-run wizard is open, and your grid and
city arrive from another device or from another tab of this browser without
fresh saved weather. These requests go to the same Open-Meteo endpoints listed
under Data Sent, for the city you chose, and send nothing new. A Nominatim
request happens only when you activate **Use my location** and the browser
returns a position.

Removing the extension through the browser's extension manager removes its
local extension storage according to the browser's normal
extension-data behavior.

## Open-Meteo

Weather data by [Open-Meteo](https://open-meteo.com/), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Quiet Tab changes the data: it
shows a selection of the values, works out the highest chance of rain for the rest of the
day and the hour it is expected from, rounds the PM2.5 value, and adds level names and tile
colors.

## OpenStreetMap

City names from **Use my location** come from OpenStreetMap data via
[Nominatim](https://nominatim.openstreetmap.org/). © OpenStreetMap contributors.
