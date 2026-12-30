# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Version 0.3.0 (2026-12-30) has everything in this section.

### Movable windows

- Settings, Add link, Edit link, Edit weather and the city window can be moved aside to see the grid behind them: drag
  the window by its head, or use the new handle beside the close button, with the arrow keys (16 px, with Shift 64 px)
  or with its menu: Center always, Move left and Move right where there is room to the sides, and on a page narrower than
  752 px also Move up and Move down where there is room. The confirmations and the first run stay where they are.
- A window opens in the middle every time; the place is not stored. A wide window that is moved becomes narrow, and
  Center gives it its wide look back.
- A press outside a window does nothing while it has unsaved changes: in Add link, Edit link, Edit weather and on the
  marked folders of Import bookmarks. The close button and Escape close it without a question, as before.
- When a press outside does not close a window, the focus stays where it was.
- A title of which a word does not fit beside the buttons of its window goes on a line of its own under them.
- The lowest pixels of the arrow back and the close button answer a press now.
- When a window goes from its wide to its narrow look or back, the row with the focus stays in view, also one that was
  seen only in part.

### Wide windows

- On a page of 768 x 392 px and more Settings, Add link, Edit link, Edit weather and the first run open as a window of
  720 x 440 px in two columns. A smaller page, or a large browser font, keeps the narrow window as it was.
- Settings: the four sections stay on the left, the chosen one is shown on the right; Appearance is open from the start.
- Add link, Edit link and Edit weather: the live tile stays on the left through all steps.
- The first run shows a preview of the grid that Finish makes for the chosen links.
- In the wide window the main button stands at the lower edge, and a failed save is told right above it.
- A new size of the page while a window is open keeps its step, draft, focus and running work.

### Icons

- The icons that were there are redrawn in one soft outline style of Quiet Tab: the same meaning and composition, rounder
  vertices of chevrons, arrows and the check, smooth corners of containers, a fuller eye, drop and gear, a `link` of two full arches. The
  thermometer is wider. Sizes and stroke are unchanged. The five new icons of the handle and its menu are drawn in the
  same style. The rules of the style are in `docs/icons.md`.
- The icons are drawn by this project on a grid of its own, so `THIRD_PARTY_LICENSES.md` lists no icon set.

### License

- Quiet Tab is now source-available under PolyForm Strict 1.0.0 instead of MIT, with a permission for anyone to use
  the Chrome Web Store version. The name and the icon are not licensed. Versions published before this change keep
  the MIT license they came with.
- The package holds `LICENSE` and `THIRD_PARTY_LICENSES.md`.
- `README.md` says what the extension sends, how fast it is and how to check the installed copy against the code.

Version 0.2.0 (2026-12-05), the release before it, made the new tab page a full-window grid: links and weather are tiles in four sizes that you
place yourself. Not everything in this section is in 0.2.0: the parts above and the later changes below are not.

### Release

- Version 0.3.0 in `manifest.json` and `package.json`; the short description is the same. The pictures of the grid for
  the store and the README are taken again, with the present icons (`docs/release-0.3.0.md`).
- Version 0.2.0 in `manifest.json` and `package.json`; the short description reads
  "A quiet new tab: a grid of your links and local weather tiles, nothing else."
- `npm run zip` (`scripts/build-zip.mjs`) builds `quiet-tab-<version>.zip` for the Chrome Web Store: `manifest.json`
  without the pinned `key`, the PNG icons, `rules/` and `src/`. Nothing else is packed.
- New screenshots: `docs/screenshot.png` and `docs/screenshot-dark.png` (README, 2560×1600) and
  `store/screenshots/` (1280×800, for the store listing); `store/listing.md` and `store/privacy-disclosure.md`
  describe the grid instead of the 0.1.0 toolbar.
- `icons/icon.svg` is the drawing of the PNG icons (dark rounded square, white dot); the two promo tiles are in
  `store/promo/`; the listing says which tile sizes show the name and the address; `README.md` and `docs/privacy.md`
  say links and grid.
- A new icon, after the published 0.2.0: a rounded square with a blue, violet, pink and orange gradient and a white dot
  takes the place of the dark rounded square, in all four sizes. The two promo tiles are dark and show it, and the four
  screenshots of the store and the two of the README are taken again: the present look of the tiles, and clean marks
  for fifteen site icons whose file has a square behind the mark (`docs/app-icon.md`).

### Security

- The Nominatim `User-Agent` rule (`rules/nominatim-user-agent.json`) now matches only requests made by Quiet Tab
  itself: the manifest pins the extension id with a `key` (id `dbcdpffdgfbjmdlomgheeijfkkjkhmma`, the one the Chrome Web Store draft gave) and the
  rule has `initiatorDomains` set to that id. Before, a page on any host the extension has permission for (for
  example the Open-Meteo hosts) could make a request to Nominatim carry the Quiet Tab `User-Agent`. The pinned
  `key` must be removed from the zip uploaded to the Web Store (`docs/architecture.md`, "Extension id"). E2E
  `dg-63-nominatim-ua-wire.mjs` reads the header on the wire.

### Changed

- `Edit weather` is a new window (`docs/weather-window.md`). Where an entry below describes its rows or its buttons,
  this is how it looks now.
  - It shows the tile as your grid has it, and the choices under it change the tile at once: the size, `Alignment` and
    `City name` (`Shown` or `Hidden`, was `City label`).
  - What the tile cannot show is dimmed, with the reason next to its name.
  - There is no `Cancel`: close the window or press Escape. `Save` always works, and with nothing changed it only closes
    the window. The line about the city stands under it.
- Escape held down closes the window over the grid and no longer turns edit mode off after it. Enter held down on a button of a window no longer presses
  `Edit grid` when the focus goes there.
- When a change could not be saved in a low window, the button that was pressed stays in view: `Save`, `Add`, and `Finish` of the first run.
- `Delete link?`, `Hide …?`, `Tidy up the grid?`, `Size for all tiles` and `Reset grid?` are new windows (`docs/confirmations.md`).
  Where an entry below describes their buttons, their title or their focus, this is how it looks now.
  - The window shows what it is about: the tile that goes, or for `Tidy up` your grid now and after. In a low window
    there is no picture.
  - One button and no `Cancel`: close the window, press Escape or click outside. The window opens on its close button, so
    Enter alone deletes, hides or resets nothing (`Size for all tiles` opens on the marked size). `Delete` and `Reset grid` are red.
  - While it writes, the button says so (`Deleting…`, `Tidying up…`) and the window stays open until the answer.
  - For 300 ms after `Delete link?` or `Hide …?` has closed a click on the page does nothing, as after the other windows.
  - An Enter that is held down closes a window once: it does not open the window again or press the next tile. Held down on **Add** in edit mode it opens the menu and no longer presses `Add link` in it.
- The menu of `Add` is one list: `Add link`, and under `Weather tiles` every hidden weather tile with its icon. A tile comes
  back in one press; `Add weather tile…` is gone. In a low page the arrows and the wheel scroll the menu, not the page under it.
- A weather tile without data shows `Retry` where its value would stand, instead of a dash and a small sign in the corner.
- A red button that works, `Replace` of the settings too, is dimmed less, so its words can be read, and a main
  button that works no longer changes its color under the pointer.
- `Add link` and `Edit link` are a new window (`docs/link-window.md`). Where an entry below describes their rows, the
  `Manual color` row or their buttons, this is how it looks now.
  - The first screen shows the tile as your grid will have it, the fields `Link` and `Name`, the rows `Icon`, `Color` and
    `Size and text`, each with its value, and one button, `Add` or `Save`. There is no `Cancel`: close the window or press
    Escape. A row opens a step in the same window.
  - What a size cannot show is dimmed, with the reason next to its name. `Custom` is now `Picture`, and `Manual` is
    `Custom color`.
  - `Custom color` shows the tile in the light and the dark theme. The colors of your grid are in the step `Color`, as
    squares under `In your grid`.
  - A picture given by address is loaded for the preview before you save the link.
  - `Add` or `Save` with `Picture` and nothing chosen asks for a file or an address. An error of the icon or the
    color opens the step where it is put right.
  - For 300 ms after this window has closed a click on the page does nothing, as after the settings and the city window: the
    second click of a double click opens nothing under it.
- One way to choose a city, in three places (`docs/first-run-city.md`): the city window of the `Set a city` tile, the new
  section `City` of the settings and step 1 of the first run. You pick a suggestion or press `Use my location`; nothing
  opens over the window. Where an entry below names the city window, the city field or the link `use your location`,
  this is how it looks now.
  - In the city window and in the settings one press saves. You can leave the window while it saves; a message on the grid
    then says how it ended. In the first run a pick only marks the city, and `Continue` saves it.
  - The city is changed in the settings. `Edit weather` names the city in one line and no longer opens the city window.
  - A search that finds nothing or cannot reach the service now says so.
- The first run looks like the other windows: the starter links are tiles that you switch on and off, four in a row, and
  `Continue` and `Finish` are no longer yellow.
- The settings window is now one window with steps (`docs/window-shell.md`): the first screen has three section tiles,
  `Appearance`, `Backup and import` and `About`, and each opens inside the same window, with an arrow back and Escape
  leading one step back. The theme is chosen by three pictures; export, import and the choice of what to do with a file are
  steps of this window, without a second dialog and without `Cancel`; a working button says what it does. Where an entry
  below names a section, a row or a window of the settings, this is how it looks now.
- Your grid can be saved to a file and read back (`docs/grid-backup.md`): the settings window has `Backup and import`.
  - `Export grid` saves one file with your links, the weather and system tiles, the city and the pictures you chose from
    files. It is not encrypted: keep it private. It is made on your computer, and the extension sends it nowhere.
  - `Import grid` reads such a file: `Add missing links` adds what your grid lacks, `Replace my grid` replaces your
    links, weather tiles and city on all your devices and the pictures on this computer, and can't be undone. You can
    export the current grid first. A grid without links, or with untouched starter links only, is replaced at once.
  - No new permission.
- Every tile is now one kind of card (`docs/tile-groups.md`): the system tiles and `Set a city` look like links, the weather colours are softer, and in the
  light theme a coloured link or weather tile casts a shadow of its own colour. In the dark theme the cards are a little lighter.
  The thin edge of a tile (hover, edit mode, `Set a city`, old weather) is a little stronger: `--tile-edge` is 64 % of the text colour, not 60 %.
  Where an entry below says that a coloured tile has no shadow or that the system tiles are quieter than links, this is no longer so.
- While `Tidy up`, `Reset grid` or `Size for all` writes, the pointer over any button of its dialog shows the waiting cursor, over `Cancel` too.
- Links of the sizes 2×1 and 2×2 are centered now, the icon together with the text (`docs/tile-text-align.md`). They were at the left. Weather and links of the other sizes look as before.
- A title and the text right under it read as one group (`docs/title-group-spacing.md`).
  - The text stands 4px under the title (it was 12px) in the city window, both steps of the first-run wizard and the four confirm dialogs.
  - The field or the list under the group stands 20px lower than it (it was 12px); the buttons of a confirm dialog stay 16px under the text, so these dialogs are 8px shorter.
  - The first section of the settings window stands 20px under the title, as the sections do from each other.
- The theme can be chosen (`docs/app-theme.md`): the settings window has a first section, `Appearance`, with `System`, `Light` and `Dark`.
  - A choice applies at once, without a fade, in every open tab of this browser. `System` is the default and follows the system as before.
  - Chrome Sync brings the choice to your other devices: a tab there takes it when you return to it, a new tab when it opens. The later choice wins.
  - The page is drawn in the chosen theme from its first frame: a copy of the choice is kept in this browser (`localStorage`).
  - If the choice cannot be saved for the other devices, the theme stays here, a line under the rows says so, and the saving is tried again at the next opening of a tab or return to it.
  - No new permission.
- A new device no longer repeats the first run (`docs/new-device-onboarding.md`).
  - The first-run wizard does not open over a grid that has links, or after it was finished on another device (a new mark in Chrome Sync).
  - When your grid arrives from Chrome Sync while the wizard is open, the wizard closes, the grid is shown and a line says `Your grid is here, synced by Chrome.`
    `Finish` and `Continue` do not write over links or a city that have arrived.
  - Step 1 has a new line: `Already use Quiet Tab? Your grid will appear when Chrome syncs it.`
- Settings window and a third system tile (`docs/app-settings.md`).
  - The system tiles are `Edit grid` (a grid icon, turns edit mode on and off), `Add` (was named `Add link`) and `Settings` (the gear, now
    opens the settings window). All three show their names in tooltips. Where an entry below says the Settings tile turns edit mode on, takes
    the focus or marks a cleared storage, it is now `Edit grid`.
  - The window has a section `About`: the version, the privacy policy, the source code and `Weather data by Open-Meteo`. It is closed by
    the ×, Escape or the backdrop.
  - "Options" in the extension's menu opens a new tab with the window open (`options_ui`, `src/newtab.html?settings`).
  - A new grid has seven tiles in a row of nine cells, and the block of tiles and starter links after the first-run wizard has new shapes.
    The limits are 3 system tiles and 207 tiles. No migration; no new permission.
- Fill instead of lines (`docs/visual-style-fill.md`): in the dialogs, the city window and the first-run wizard a line at rest stays only on the fields you type in.
  - The secondary and danger buttons, the segmented controls, the `On tile` chips, the city field and the starter links are told by a quiet fill. The selected
    segment has no dark ring: a white thumb with a soft shadow (a lighter one in the dark theme) and the bold weight mark it. When the system asks for more
    contrast, the lines come back at 3:1.
  - `Size` shows one solid shape of the tile's proportions beside the numbers.
  - An `On tile` chip has a mark and no box; an excluded one also has quieter text. A chip does not move when it is toggled.
  - The city field of Edit weather ends in a chevron instead of the word `Change`, which stays in its accessible name.
  - Only `Delete link?` keeps a second grey tone, for the link's name. Every other title is one text in one colour.
  - The starter links stand in two columns of 48 px rows, all eight in view without scrolling; a very narrow window or a very large browser font has one column that scrolls.
  - A focused text field shows the ring only and keeps its fill.
  - Dialog cards, the city window and the wizard stand on whole pixels, so a text and an icon beside each other are level.
  - New tokens: `--control-edge`, `--control-edge-selected`; `--segment-thumb-edge` is removed. No stored data and no words change. E2E: `dg-103-visual-style-fill.mjs`.
- The grid is centered vertically too (`docs/vertical-center.md`): a tile's row is counted from the middle of the window. The first set of
  tiles stands in the middle of a window of any height; tiles you moved keep their distance from the middle. In a window too low for that the
  grid is moved back into view, at the top or at the bottom; a grid taller than the window starts at the top and scrolls down. A new link and
  a weather tile shown again stand with the other tiles, not at the top of the window. While a tab is open, adding, moving,
  resizing, hiding or deleting a tile does not move the others; the grid takes its place by the middle again in the next new tab (also after a window resize that changes the number of rows or
  columns, or when a returning tab finds the tiles moved in another one). The stored row `grid.y` is now a signed number counted from the middle
  row; the layout version stays 3 and nothing is migrated, so a grid written by an earlier development build keeps its arrangement and shows
  lower than before. Where the grid is shown is not written. E2E: `dg-101-vertical-center.mjs`.
- Emoji icon (`docs/emoji-icon.md`): the `Icon` row of Add link and Edit link has four options, `Site`, `Letter`, `Emoji` and `Custom`.
  - `Emoji` shows one emoji of your own in the icon cell of the tile, with no backing. It is typed, pasted, dropped or taken from the system's emoji
    picker into one field; a new emoji replaces the old one, and the line under the field names the keys of the picker on macOS and Windows.
    An empty field or a character that is not an emoji gives `Enter an emoji`. With `Color: Auto` the tile takes its colour from the emoji, or from
    the domain when the emoji gives none.
  - The option `From site` is now `Site`, so that the four options fit on one line. The labels stay inside the thumb of the selected option; in very
    narrow windows at a larger browser font they can pass it, as in the other rows.
  - `Letter` takes the first whole character of a name, so a name that begins with a family or a flag emoji shows it whole.
- Small defects (`docs/small-defects.md`): wording, weather digits, chips and the first-run wizard's buttons.
  - In a window too low for the first-run wizard the buttons (`Skip` and `Continue`, `Back` and `Finish`) stay at the bottom edge of the card while it
    scrolls, on an opaque panel with a thin line above them, as in the link dialogs; a card that fits looks as before. A new error of a step scrolls into
    view above the buttons, a change of step starts at the top, and a control that takes the focus is never left under the row. The city suggestions scroll into view when
    they appear, and a click on the part of the city field or of a starter row that shows above the buttons brings it out whole.
  - The included chips of the `On tile` row are soft (a quiet fill, the edge and the text in the text colour, the mark and the bold weight stay) so that the main
    button of the dialog is the only filled one; a chip under the pointer is a little darker.
  - The values of all four weather tiles are set with ordinary digits: a `1` is no longer as wide as a `0` (`11`, `71%`, `1`). The rest of the page keeps equal-width digits.
  - The refresh glyph of a weather tile during the pause between two attempts keeps 3:1 contrast against every tile tone (it was below that on the strongest rain tone in the light theme): it has the opacity of every disabled control.
  - One word, grid: `Editing grid. Activate Edit grid to finish.`, `Grid editing off`, `Your grid was reset in another tab.` and `Couldn't restore your grid. Reload this tab.`
    replace the four strings that said layout.
  - One verb, delete: the badge of a link is `Delete <name>` and the confirmation says `This deletes the link from your grid.`
- Visual language, part 1 (`docs/visual-language-foundation.md`): the colours and shapes of the grid and of the dialogs.
  - Both themes are warm: the light page is a warm off-white, the dark page a warm near black, and in the dark theme a card is lighter than the
    page (lightness shows elevation, there is no shadow). Text stays AA; fields, switches and buttons keep their 3:1 edge.
  - A link tile is a neutral card by default: the card colour, no border, a soft shadow in the light theme. A link with a colour has a soft
    solid fill of that colour instead (no gradient, no border, no shadow): the stored colour picks the hue, the theme picks how light and how
    vivid the fill is, so any colour reads in both themes (black, white and grey give the same grey fill).
  - Tiles have no border at rest. A 1 px edge appears while the pointer is over a tile, and on every tile in edit mode; keyboard focus keeps
    its ring. The first-run hint tile and a stale weather tile keep a dashed 1 px edge in every state. The tile resting against the page
    is told apart by its fill and its content, not by a 3:1 line (a deliberate exception, `docs/visual-language-foundation.md` decision 9).
  - A link without an icon shows its letter on a round, soft circle of the colour of its domain (a neutral circle on a filled tile), and the
    chip shown while the icon is being checked is the same circle.
  - Weather tiles are a solid soft fill by the scale (a muted shade in the dark theme), with no border and no gradient; a tile with no tone is a
    neutral card.
  - The system tiles are quieter than links: a fill a little darker than the page, no shadow. The Edit grid tile while edit mode is on is a
    yellow accent.
  - Radii follow the role: dialogs 28 px, menus and suggestion lists 20 px, fields and buttons 14 px, the status line 20 px; a tile has one
    radius that follows the cell (15, 17 or 19 px) for every tile size. Tiles, dialogs, menus and the drop highlight have a squircle corner
    where Chrome supports `corner-shape`; elsewhere the ordinary arc.
  - Add link starts with the colour `None`. The grid's starter links from the first-run wizard are neutral too. A link tile saved with the
    colour `Auto` or `Manual` is painted by the new soft fill; stored data is not migrated.
  - A link reads its favicon for a colour only while its colour is `Auto`; a link with `None` or `Manual` makes no such read.
- Visual language, part 2 (`docs/visual-language-font-glow.md`): the font, the page and the icon stroke.
  - The interface font is Onest, vendored in the package (`src/fonts/`, SIL Open Font License 1.1); it is never requested from the network, so
    the page makes no request for it. Until a font file has loaded its characters are invisible, not drawn in another font and moved
    afterwards. Digits are tabular (one width), except the air quality value, which keeps proportional digits so it stays as wide as before.
    Greek, Arabic and CJK text still comes from the fonts of the system. Onest is wider than the font it replaces, so the side padding of a
    segmented option follows the browser font size, the narrow-window block starts at `14.4rem`, and the 2×2 weather tile has its own type
    size per cell; the second line of every weather tile is 9 px instead of 10 px at cell 64, and the letter of a link without an icon
    stands 1 px lower in its circle (`docs/design-system.md`, Typography).
  - The page has a weak colour glow in two opposite corners (cool and violet at the top left, warm and peach at the bottom right) and a
    faint grain inside the glow only; the centre stays flat. Both are fixed, static and inert, drawn behind everything, and are off with
    more contrast asked for by the system and under forced colors. Text keeps 4.5:1 and the edge of a control or of the hint tile keeps 3:1
    on the glowing page.
  - The stroke of an icon is a token (`--icon-stroke`, 2; `--icon-stroke-lg`, 1.5 for an icon created at 20 px or more, so the Settings and
    Add tiles are a little lighter).
- Visual language, part 4 (`docs/visual-language-moments.md`): the bright background.
  - The first-run wizard, the unreadable grid and the empty grid (only the system tiles) stand on the full-colour background of the
    four glow hues instead of the weak glow. It fades in and out in 400 ms when the moment changes (not on load, and not with reduced motion),
    and is off with more contrast asked for by the system and under forced colors. The wizard's window has a soft shadow instead of the dark
    veil and its edge; every other dialog keeps its veil. The message of the unreadable grid is written in the text colour, not in red.
    A grid written by a newer version and a failed read keep the ordinary page.
  - The first-run wizard is yellow: the active pills of its strip and its two main buttons, Continue and Finish (a new `.button--accent`,
    `#f2ce3c` with the text and edge `#15130f`; hover `#e6c02f`, pressed `#d6b01c`, in both themes). The size, icon, words and behaviour of
    the buttons are as before. Yellow stays inside the wizard: the Save of the Change city window, which shares the form with step 1, and the
    main button of every other dialog stay the ordinary primary button.
  - A weather tile that waits shows a turning ring in place of the "…" it showed before: 20 px (32 px on a 2x2 tile), a conic image of six hues cut to a
    ring by a mask, one turn in 1.6 s. It is shown on the first load and on an error tile that retries; a stale tile that retries keeps its
    values and shows a small ring (12 px, 14 px on 2x2) in the corner instead of the spinning arrows. Every ring turns in the phase of the
    page clock, so a redraw in the middle of a wait does not set it back. With reduced motion the ring stands still; with more contrast and in
    forced colors it is one hue. The ring is decorative: the tile keeps its name, `aria-busy` and the description. The tile's size and the
    place of its other rows do not change. New tokens `--wait-ring-image` and `--wait-ring-mask`.
  - Five components are made ahead of any screen that uses them; two have one by now, the strip (`Tidy up`) and the choice row (the theme). They are: a choice row (`.choice-row`, a native radio in a labelled row), an icon
    bar (`.icon-bar`), a strip with an action (`.action-strip`), a tag (`.tag`, in three tones) and a counter pill (`.counter`). New token `--action-strip-image`. The sample
    page shows each in every state in both themes, the accent button, the waiting ring in three sizes and the wallpaper frames; `docs/design-system.md` has the principle of
    yellow, the sizes and the markup contract.
- Visual language, part 3 (`docs/visual-language-controls.md`): capsule controls, the two-tone title and six backlog defects.
  - Buttons are capsules (the same 40 px height and 14 px side padding, so no dialog row changes height). A hovered or pressed button keeps its
    own edge: a hovered danger button stays red instead of turning black. A disabled button shows the ordinary arrow; the waiting cursor shows
    only while a request runs (the city window, the first-run wizard, the Reset grid dialog, and the wizard's starter rows while Finish writes).
  - A segmented control (Icon, Color, Size, City label) is a capsule track with a white thumb on the chosen option (a lighter card in the dark
    theme) and no dividers between options. The thumb does not slide. The selected state is told by the thumb's ring, the weight and the text
    colour, never by the fill alone.
  - The `On tile` row (Name, Link) is two separate capsule chips, each with a check box: an included chip is filled (black in the light theme), an
    excluded one has an outline. Each chip has its own focus ring. What the row does and its names are unchanged.
  - The confirmations (Delete link?, Hide a weather tile, Reset grid?) and both steps of the first-run wizard have a two-tone title: a dark first
    part and the rest on a second, grey line (the link's name in the Delete title, up to two lines). A dialog with such a title is taller by the
    lines it gains. The forms keep one line. The accessible name of a title is the same sentence as before.
  - The tooltip of a tile is hoverable: it stays open while the pointer is on the tile, on the tooltip or on the 8 px between them, and closes when
    the pointer leaves all three (no timer). A tooltip opened by the keyboard, and one that would cover its own tile in a low window, still takes
    no pointer events, and so does one that covers another tile (a link right under a weather tile, or in a narrow window the Settings tile, lies under the tooltip: a press there
    goes to that tile, as before; the text of such a tooltip cannot be selected). While a tooltip is open it covers a part of the tile above or below
    the trigger.
  - `Add weather tile…` is a replacement of the menu, not a submenu, and says so: it has no `aria-haspopup` or `aria-expanded`; the menu's name
    changes to `Add weather tile` and the focus moves into it.
  - The shadow of a neutral tile in the light theme is a little more visible (8 % and 10 % instead of 5 % and 7 %), so the edge reads over the
    glow and over the beige. The plus of the Add tile is drawn on whole pixels (moved by half a pixel), so it is as dark as the Settings gear.
  - In the city window and in wizard step 1 the full stop or comma after `use your location` no longer stands alone on a line or starts one: the
    link and that character wrap together, and in a city window of 318 to 321 px the link starts the second line with its full stop.
  - New tokens: `--segment-track`, `--segment-thumb`, `--segment-thumb-edge`, `--shadow-thumb`, `--color-title-tail`, `--font-weight-title`,
    `--font-weight-title-tail`, `--tooltip-gap`; the document is `docs/design-system.md`. No stored data and no text changes, and the package lists the same files.
    E2E: `dg-98-visual-language-controls.mjs`.
- Custom icon (`docs/tile-text-options.md` decisions 6 to 8): the hint in the field is `https://example.com/icon` and names no format (the field
  takes any link to an image the browser draws: SVG, PNG, JPEG, WebP, GIF, ICO; a raw `.svg` link served as plain text still shows the letter).
  An icon link with a space or other whitespace in it is refused with `Enter a valid image URL`, as the main link is (write `%20` for a space).
  The name limit counts characters, not UTF-16 units: a name of 100 emoji is now accepted, 101 are refused.
- The first set of tiles (and the starter-links island after the first-run wizard) is centered in a window of any height; a grid written in a
  tall window is still on the first screen when Chrome Sync opens it in a low window of the same width, because its row is counted from the
  middle (`docs/vertical-center.md`, which replaces the row ceiling of `docs/unreadable-grid-reset.md` decision 2).
- The legacy `tileSize` field of a stored tile is ignored: it is no longer validated, no longer sizes a tile that has no cell, and no longer removed by an edit; a tile without a cell is drawn at its default size (`docs/unreadable-grid-reset.md` decision 3).
- Typography: text in inputs, buttons, descriptions, the Add menu and the city suggestions is 14 px (it was 12 px, the browser's default for an
  extension page); the dialogs, the first-run wizard, the city modal, the shared tooltip and the status chip are now sized in `rem` and follow Chrome's
  "Font size" setting, while tile text, the cell and the control geometry stay in px. A segmented option grows with a wrapped label ("From site" at
  150 %) instead of being cut, and dialog rows stack (label above the control) up to 600 px wide at 150 % (400 px at the default size). The city modal and
  the first-run wizard are about 3 px taller at the default size (`docs/typography-copy.md` decisions 1-3, `docs/design-system.md`).
- One vocabulary: a saved site is a link, a square of the grid is a tile and the whole board is the grid. The page landmark is named `Grid`
  (not `Widgets`), and the messages that said "favorites" or "widgets" say links, tiles or the grid: `You can save up to 200 links`,
  `Chrome APIs for the grid are unavailable.`, and the three messages about saved data (a newer version, unreadable data, a failed Sync write).
  The two texts that used a hyphen as a dash use an em dash: the ensure-failure chip (`Couldn't add the weather and settings
  tiles — Chrome Sync may be full or unavailable. …`) and a stale tile (`Couldn't refresh — showing saved data. …`). Stored data and code
  names do not change (`docs/typography-copy.md` decisions 4 and 5).
- The 1×1 "Set a city" tile, which shows only a map pin, now names itself in the shared tooltip (`Set a city`) on hover and on keyboard focus in
  normal mode; its accessible name is unchanged and it has no title. The wider and taller hints already show their words and get no tooltip
  (`docs/typography-copy.md` decision 6).
- Link addresses: a host that cannot name a site is now refused with `Enter a valid URL` in Add link and Edit link: an empty
  label (`a..b`, `.com`), a label that begins or ends with `-` or has no letter or digit (`-a.com`, `_`), and an IPv4 address the browser
  expands from a short form (`1`, `127.1`, `2130706433`, `0x7f.0.0.1`, `192.168.001.1`, `192.168.0.1.`); an address typed in full
  (`192.168.0.1`, also behind credentials, a port or a path) and every real name keep working. A link saved earlier stays on the grid and opens;
  its Edit dialog asks for a valid address before it saves (`docs/typography-copy.md` decision 7, `docs/link-dialog-validation.md`).
- Weather reliability: the first load of a new tab now gives up after 15 s like a city change or a retry, so tiles
  no longer stay on `…` forever and become the retryable error tiles instead; a stale tile's tooltip and screen-reader
  description say how old the data is (`Updated 2 h ago`); a forecast that arrives after the city was changed no longer
  overwrites the saved weather of the new city; a city that could not be saved shows `Couldn't save your city. Try again
  in a moment.`; and after a successful first load the city is known again for the city modal and the weather dialog
  (`docs/weather-reliability.md`).
- Layers and low windows: the status message no longer shows through the backdrop of a dialog, the city modal or the
  wizard, and while it is on screen the page keeps room below the last row so tiles can be scrolled clear of it. A dialog
  taller than the window keeps Cancel and Save at its bottom edge (a divider appears only while it scrolls), keeps a
  focused control's ring and a shown error in view, and closing a dialog no longer scrolls the page by itself. The city
  modal stacked over the weather dialog hides the lower card, and several focus rings (title, starter list, "use your
  location") and the remove badge at the narrowest grid are no longer cut or covered (`docs/layers-low-window.md`).
  E2E: `dg-86-layers-low-window.mjs`.

- City suggestion list (modal and wizard step 1) is an ARIA 1.2 combobox with a listbox of options. Tab skips the
  suggestions (clear, Cancel or Skip, Save); arrow keys enter the list. The focus ring of "use your location" now
  reaches 3 px beyond the link text and no longer covers a neighbouring character (`docs/city-suggestion-list.md`).
- A stale temperature tile's tooltip and screen-reader description say `Last known: 21°.` instead of `Currently 21°.` (a fresh tile keeps
  `Currently`). Tooltips and status messages (the city modal's error, the page status line) no longer end on a lone word
  (`text-wrap: pretty`, `docs/layers-weather-polish.md`).
- The weather is requested only while a weather tile is shown. With all four weather tiles hidden a new tab, a return to the tab and the
  browser's `online` event send nothing to Open-Meteo; a tile shown again (through the Add menu, or by a change from another tab) asks once, when
  its weather is missing, failed to load, or 30 minutes old or more. Choosing or changing the city is not affected. `docs/privacy.md` lists
  the cases (`docs/layers-weather-polish.md`, `docs/tab-return-refresh.md`).
- A segmented group (Icon, Color, Size) keeps its height whatever is chosen at a large browser font: above 451 px every option lays its label out
  in the bold face, so the dialog no longer grows or shrinks with the choice, and a label that wraps has 4 px above and below its text. At the
  default font nothing looks different (`docs/layers-weather-polish.md`).

### Added

- Links from the bookmarks of a browser (`docs/bookmarks-import.md`): `Backup and import` has a third row, `Import bookmarks`.
  - Choose the HTML file that Chrome, Firefox or Safari exports, mark the folders, and the page says before the press how
    many links will be added, how many are on your grid already or repeated in the file, and how many have no room (200 links,
    or the room of Chrome Sync). Nothing that is on the grid changes; the new tiles are 2×1.
  - The file is read on your computer and sent nowhere; the pictures in it are not read, and the extension has no access to
    the bookmarks of the browser.
  - `Import grid` opens a bookmarks file too, and `Import bookmarks` a grid file. A ZIP archive, as Safari makes, gets an
    answer that says what to do.
  - The title of the settings window is no longer announced as a landmark `banner` inside the dialog.

- Grid lines (`docs/grid-lines.md`): in edit mode a faint dashed contour shows every cell that a tile can stand on, so you can see which tiles share a row or a column.
  - The switch `Grid lines`, next to `Tidy up` and `Size for all…`, turns them off and on. They are on by default; the choice stays on this computer and is not synced.
  - While you drag, a free place has a solid edge and a plain fill, and a taken one has red stripes and a red edge over the tiles that take it, so it is seen also
    where a tile covers it.
  - `Name` and `Link` in the `On tile` row of Add link and Edit link show an open eye while the text is on the tile and a crossed-out eye while it is not, in place of the check mark.
- Manual color (`docs/manual-color.md`): the row `Manual color` of Add link and Edit link takes a value and shows what it gives.
  - Paste or type a color as HEX, RGB or HSL; `HEX`, `RGB` and `HSL` switch how it is written, and a button copies it.
  - A button picks a color from anywhere on the screen. No new permission.
  - A preview shows the tile color in the light and in the dark theme at once.
  - The colors that other links use are one press away, up to eight.
  - The color fills its field to the edge.
- A picture from a file for a link (`docs/icon-upload.md`): with `Custom` chosen, the row `Picture` (before: `Custom icon`) takes an address, as before, or a file (`Choose file…`).
  - The whole picture is redrawn at 128×128, without a crop; PNG, JPEG, WebP, GIF and SVG, up to 10 MB; an animation keeps its first frame.
  - The file is read on your computer and sent nowhere. The picture stays on that computer (and goes into the grid file, if you export one); sync carries only a short fingerprint of the file.
  - A device without the picture shows the first letter of the name, and says why in the tooltip and in Edit link.
  - `Color: Auto` takes the colour of the picture. `Reset grid` now removes the pictures too, and its dialog says so.
- Size for all (`docs/size-for-all.md`): the panel of edit mode has a second button, `Size for all…`. It gives every link and weather tile one size
  (1×1, 1×2, 2×1 or 2×2) and arranges the grid in one compact block, keeping the order.
  - A hidden weather tile keeps its size and comes back with it.
  - The dialog shows a picture of your own tiles at the chosen size and says what will stay visible; `Change sizes` is off when nothing would change.
  - `Sizes changed.` with `Undo` stays for about 10 seconds and brings back every size and place. The change is made on all your devices.
- `Alignment` in Add link, Edit link and Edit weather (`docs/tile-text-align.md`): the icon and the text of a tile stand at the left, in the center or at the right.
  - Each tile has its own choice, and it stays when the size changes. A 1×1 tile is always centered.
  - No new permission.
- Tidy up (`docs/tidy-up.md`): in edit mode a panel at the bottom of the window holds the button `Tidy up`. After a confirm all tiles move into
  one compact block in the middle of the window, in their reading order; a small tile may move up to fill a gap. The strip "Grid tidied." with
  `Undo` stays for about 10 seconds (its time stands still while the pointer or the focus is on it) and brings the previous grid back, unless the
  grid was changed meanwhile, in another tab too. While the panel is shown the page has room for it below the grid.
- A unit test that forbids raw values in every stylesheet except the tokens file (`test/tokenOnly.test.js`): no hex or named colour, no
  literal radius, no written-out shadow blur, no font family of its own, no `stroke-width`, no remote address; six reviewed exceptions in an
  allowlist whose size is pinned. `test/designSystem.test.js` fails when a token of `design-tokens.css` is missing from
  `docs/design-system.md`, which is rewritten as a whole (the principles, every token in both themes, the font, the tiles, the page
  layers, the icons). New tokens: `--font-numeric`, `--font-numeric-air-quality`, `--icon-stroke`, `--icon-stroke-lg`,
  `--shadow-tile-near`, `--shadow-tile-far`, `--radius-pill`, `--wizard-chip-fill`, `--wizard-chip-fill-hover` and the `--page-*` tokens.
- The `Color` row of Add link and Edit link has three options, `None`, `Auto` and `Manual` (`None` is the default of a new link), with the hint
  `Softened so the tile reads well in light and dark.` under it while `Auto` or `Manual` is checked. The colour field moves to its own row,
  `Manual color`, which is shown only while `Manual` is checked. The last colour saved with `Manual` is remembered (the optional stored field
  `manualColor`): switching to `Auto` or `None` and back to `Manual` offers it again (`docs/visual-language-foundation.md` decisions 6 and 7).
  The stored colour source has a third value, `none`; the favicon is read for a colour only for `Auto`.
- Tile text options (`docs/tile-text-options.md`): Add link and Edit link have an `On tile` row with two switches, `Name` and `Link`, that choose
  which lines a link tile draws (both on, as before, is the default; the setting is per tile and is kept when the tile is resized, moved or the
  page reloaded). A 2×1 tile with the name off shows the host in its place; a tile with both off shows the icon centered in the tile, and the
  tile keeps its hover title and its accessible name. A tile that draws only the host is named `Open <name>, <host>` (`Edit ...` in edit mode)
  so that the visible text is part of the name (a link with no name, whose label is its host, keeps `Open <host>`: the host is not read twice); every other tile keeps `Open <name>` / `Edit <name>`. Edit weather has a `City label` row (`Shown` or `Hidden`) that hides the city line of a
  tall weather tile; the city itself stays saved and still opens the city window. Nothing is stored for a tile that shows everything (the three
  settings are written only when off), so a grid that never uses them is unchanged.
- A page whose saved grid cannot be read now says so: `Your grid couldn't be read.` with a `Reset grid` button; the button asks first (`Your links will be removed.`), erases the grid's own saved data (the widgets meta and every tile key, in Chrome Sync) and loads the page again as a fresh install. The city and the first-run flags stay; a newer-version grid is still read-only and never erased (`docs/unreadable-grid-reset.md`, E2E `dg-91-unreadable-grid-reset.mjs`).
- Returning to the tab: the weather and the grid catch up. When a tab becomes visible again, a weather tile that failed to load, is stale, or whose data is
  30 minutes old or more is refreshed by itself, and again when the network comes back (nothing is polled or repeated on a timer, once a tab has loaded a
  hidden tab starts nothing, the weather refresh announces nothing); the grid is read again from storage, so links added, moved or removed in another tab appear,
  a cleared storage is restored (with the notice "Your layout was reset in another tab."), and nothing is redrawn when nothing changed. While a dialog, edit mode,
  a drag, the city modal or the first-run wizard is open, the grid waits until it is closed (`docs/tab-return-refresh.md`, `docs/privacy.md`). E2E
  `dg-90-tab-return-refresh.mjs`.
- Size segments show the footprint as a small outline rectangle (width × height) before 1×1 / 1×2 / 2×1 / 2×2, and each Size radio has an accessible name that starts with the visible label (`1×2, 1 wide, 2 high`); the selected dialog segment keeps its mark in forced colors (`forced-color-adjust: none`, `Highlight`). E2E `dg-66-tile-size-followups.mjs` covers the glyphs, the tone contrast table, dark theme, forced colors and two open tabs; unit tests cover 1×2 tiles at the edges of the layout engine (docs/tile-size-followups.md).
- Fourth tile size 1×2 (tall) for links, weather tiles and the city hint: Size control 1×1 / 1×2 / 2×1 / 2×2; a 1×2 link shows icon, label and host; a 1×2 weather tile stacks glyph, value and city (docs/tile-size-1x2.md).
- **Use your location** in the first-run wizard (step 1) and the change-mode city modal: tap the link to
  fill the city field from the browser position (Continue/Save still required). E2E: `dg-62-use-my-location.mjs`.
- Host permission for Nominatim (`nominatim.openstreetmap.org`) for reverse geocoding on that tap only,
  and the `declarativeNetRequestWithHostAccess` permission with one static rule
  (`rules/nominatim-user-agent.json`) that sets the identifying `User-Agent` header on requests to that host
  only (the OpenStreetMap usage policy requires it; Chrome ignores the header when set from `fetch`). Documented
  in the README and the store privacy disclosure.
- Test: a geolocation prompt answered after more than 8 s still ends with the city filled, not "Couldn't look up
  your city" (the 8 s reverse timer starts when the position arrives). E2E `dg-62-use-my-location.mjs` (AS-UL-26)
  and a source assertion in `test/newtabSource.test.js`.
- Add link dialog includes a Size row (default 1×1); 2×2 link tiles center the favicon or letter
  horizontally (their labels are centered too since `docs/tile-text-align.md`, above). E2E: `dg-61-link-tile-polish.mjs`.
- First-run onboarding wizard: two steps (city, then starter links), progress pills, and
  `quietTabOnboardingWizardComplete` in local storage. The change-mode city modal is unchanged.
  E2E: `dg-60-onboarding-wizard.mjs`; existing first-run scenarios adapted.
- The desk starts from the middle of the window. The grid always has an even number of
  columns, a fresh install puts the weather, Settings and Add tiles in the center of
  the row, and widening or narrowing the window keeps the tiles around the center.
  E2E: `dg-57-centered-grid.mjs`.
- First run: while the onboarding wizard is open, the page behind it is empty (no links,
  Settings, Add or hint tile); they appear with a soft fade when the wizard finishes, also
  for users who already have links. The wizard opens before the page is drawn, so no tile
  flashes first. E2E: `dg-56-first-run-empty-desk.mjs`.
- Weather tiles: a tile that could not load, or that shows saved (stale) data, can now be pressed
  to try again, from the tile itself with the mouse, Enter or Space. It repeats once for all
  tiles, shows a small refresh sign in its corner and a spinner while it works, waits a few
  seconds after a failure before the next try, and says why it failed in the status line
  ("Can't reach the weather service..."). When it works, the tiles update and "Weather updated"
  is announced. Fresh tiles have no refresh control. E2E: `dg-54-weather-tile-retry.mjs`.
- Hide weather metric now asks first. Pressing − on a weather tile in edit mode opens
  "Hide temperature?" (or precipitation, air quality, UV index) with Cancel and Hide; the
  tile is hidden only after Hide, and "Temperature hidden" (and so on) is announced. The
  hide button uses an eye-off icon, so it is not mistaken for Delete link. E2E:
  `dg-58-modal-overlay.mjs`.
- Edit weather: the city row is a single field that shows the city with a "Change" hint
  (or "No city set" and "Set a city") and opens the city window; it replaces the
  "Change city" text button.
- Change city: the field is now filled with the current city, with the cursor at the end,
  so Save without editing keeps it and Clear starts a new search.
- `docs/design-system-sample.html`, a generated page of every component of `docs/design-system.md` in the light and the dark theme,
  and `scripts/build-sample-page.mjs`, which builds it. For developers; it is not packed and nothing in the extension changes.

### Removed

- The old city window with its popover list, `Save` and `Cancel`, the city field of `Edit weather` and the rows with check
  boxes of the first run (`docs/first-run-city.md`). A city is no longer looked up by a typed name at the moment of saving.
- The "Current: …" line in the Change city window, the extra space kept under the city
  field for an error, and the Delete button in the Edit link dialog (links are still
  deleted with − in edit mode).
- The migration code (legacy favorites → widgets v1 → v2 → v3) and its upgrade tests.
  Data of earlier versions is ignored: the old favorites keys are neither read nor
  deleted, and a v1 or v2 widgets layout is read as unsupported, like a damaged one
  (the page says `Your grid couldn't be read.` and offers Reset grid; nothing is written until it is pressed). Quiet Tab has no users on those
  versions (`docs/remove-migrations.md`).

### Fixed

- A press outside a window while it saves no longer takes the focus out of it.
- In the first run and in the windows with steps, an error that is in view stays in view when the window becomes smaller.
  One that you scrolled away from stays where it is.
- The city field on step 1 of the first run has the same focus ring as the fields of the other windows
  (`docs/first-run-city.md`).
- Changing the grid right after it appears on another device no longer deletes the links that Chrome Sync has not brought yet: they come later, each to its own
  cell or, if you have put something there, to the nearest free one. Until they come they count towards the limit of 200 links, so a nearly full grid can refuse
  a new link while fewer than 200 are on the screen (`docs/late-links.md`). E2E: `dg-107-late-links.mjs`.
- A colour sampled late from a favicon no longer overwrites a choice made in another tab: if the link was set to `None` or `Manual`, deleted or given another
  address or icon meanwhile, nothing is written and the tab shows what the other tab chose (it waits while a dialog or edit mode is open). E2E: `dg-99` groups g11, g12.
- The text of the hidden `Custom icon` field no longer blocks Add or Save after `From site` or `Letter` is chosen, and its error goes when another Icon option is chosen; a new
  link is stored without a custom icon address and an edited one keeps its own. Going back to `Custom` shows the typed text again and checks it. E2E: `dg-99` groups g13, g14.
- The `Reload` chip leaves when the tab is shown again and finds the grid healthy; the focus that was on `Reload` goes to the Settings tile (also after the reset message),
  instead of being lost to the page. E2E: `dg-99` groups g15, g16.
- Choosing `Manual` in the `Color` row of a link dialog that scrolls (a low or narrow window, or a large browser font) scrolls the dialog,
  by the least amount, so that the `Manual color` row ends above the sticky footer; before, the new row could end under it. Focus stays on
  the `Manual` option and nothing moves when the row is already in view (`docs/visual-language-font-glow.md` decision 8). E2E: `dg-97`.
- The hint under the `Color` row (`Softened so the tile reads well in light and dark.`) no longer ends on a lone word (`text-wrap: pretty`).
- The letter and the pending chip of a starter row in the first-run wizard are visible in the dark theme: they have their own fill tokens
  (`--wizard-chip-fill`, `--wizard-chip-fill-hover`) instead of a fill that was almost the colour of the row.
- A render during a drag (a weather answer, a retry, a tab-return re-read) no longer shifts the page by a row under the held pointer (the pressed tile has the
  focus and its re-focus clamped the page): the new grid keeps the drag grid's height, the outline stays on the cell under the pointer, and the drop lands on it
  (`docs/backlog-closeout.md` decision 1). E2E: `dg-95-backlog-closeout.mjs` group g1.
- The jiggle of edit mode keeps its phase when a render replaces the tiles (a weather answer, Add link): no jump of up to 1.2 degrees, and a tile
  created by the render joins the same phase (decision 5). E2E: `dg-95` group g2.
- The tooltip of a keyboard-focused tile comes back after a render (a retry, a weather answer, a tab-return re-read) instead of staying closed
  (decision 6; a tooltip open for the pointer, one closed by a window resize and one for a tile that another tab carried wholly out of the window are not restored), and any scroll of the document (arrow keys, Page Down, the
  scrollbar) hides the tooltip instead of leaving it where the tile was; the scroll a focus itself causes does not hide it (decision 7). E2E:
  `dg-95` group g3.
- An `online` event that arrives while the weather is loading (the load when the tab opens, or any retry) is no longer lost: it is remembered once and, if
  that load or retry then fails, one more attempt starts at once (the 3 s pause is ignored); nothing starts after a success, after a city change, or while
  the tab is hidden (`docs/backlog-closeout.md` decision 2). E2E: `dg-95` group g4, AS-BC-06.
- Retrying a layout that failed to save at load no longer says `Your layout was reset in another tab.` (nothing was reset elsewhere): the heal that
  completes the six system tiles is silent and also takes down the `Couldn't add the weather and settings tiles` chip and a stale `Reload` chip, with the
  focus that was on `Reload` going to the Settings tile; a healthy return that already finds the six tiles written takes down the chip too; a storage that
  another tab really cleared shows the message as before (decision 3). E2E: `dg-95` g4, AS-BC-07 and AS-BC-08.
- The city row of an open Edit weather dialog follows an automatic or manual weather attempt that changes the city (or finds it removed); a row whose text
  did not change is not touched (decision 4). E2E: `dg-95` g4, AS-BC-09.
- A double click on `Add link` of the Add menu leaves the focus on the `Link` field of the new dialog (it fell to the page): the press that comes in the first
  300 ms after a dialog opens and lands on its backdrop or on a part of it that is not a control no longer moves the focus; the same holds for the other
  dialogs that a double click on their opener opens (`edit-link`, the delete confirm) (`docs/backlog-closeout.md` decision 11). E2E: `dg-95` g6, AS-BC-11.
- A double click on `Add weather tile…` no longer restores a metric without a choice, closes the menu or opens the Edit link dialog of the tile under the
  pointer: the second press (within 300 ms and 4 px of the click that opened the second level) does nothing, the second level stays open. A deliberate
  quick pick of an item within 4 px of that click is lost with it (`docs/backlog-closeout.md` decision 12, Accepted exceptions 1 and 14). E2E: `dg-95` g6, AS-BC-12.
- The city field of the city modal and of the first-run wizard names its error: while a message shows the field is described by it (`aria-describedby`), and
  it is `aria-invalid` for an empty submit and a city that was not found, not for a network or location failure (`docs/backlog-closeout.md` decision 13).
  E2E: `dg-95` g7, AS-BC-13.
- The message of the unreadable-grid screen is spoken once: it stops being an alert when the Reset grid dialog first opens, so closing the dialog no longer
  announces it again (`docs/backlog-closeout.md` decision 10). E2E: `dg-95` g5, AS-BC-10.
- At a 24 px browser font in a 320 px window the two 50/50 footer buttons of the dialogs, the city modal and the first-run wizard are equal halves of the card
  and stay inside it (the delete confirm and wizard step 1 stuck out by 2.7 and 3.4 px: `min-width: 0` on the buttons), and the last label of the Icon group
  of Add link and Edit link is no longer touched by the group's border with a classic scrollbar (`padding` 4 px instead of 5 px on the dialog segments when the
  window is at most 14 rem, 336 px at 24 px; nothing changes at 16 px, and at 20 px only the first-run wizard's step 1 in a window of 340 px or
  less, whose two buttons were uneven, gets equal halves). A two-line `Reset grid` label keeps its 1 px of line box under the border
  (`docs/backlog-closeout.md` decisions 8 and 9, Accepted exception 16). E2E: `dg-95` g8, AS-BC-14 and AS-BC-15.
- Drag and scrolling (`docs/drag-scroll-target.md`): the drop outline now follows every scroll of the page during a drag (wheel,
  keys, scrollbar), not only the pointer, and a release writes to the cell under the pointer.
- A tile dropped on a page scrolled to its bottom lands on its outline: the page keeps the height its scroll position needs until you scroll
  up out of it, instead of the browser shifting everything down by the rows the drop freed. E2E: `dg-87-drag-scroll-target.mjs`.
- City modal (`docs/city-modal-focus-copy.md`): changing the city is saved only after the forecast has loaded. A failed forecast or
  geocoding keeps the modal open with the error, the focused field and the old city, cache and tiles (the first-run wizard keeps saving
  the city first). Save without a change is Cancel: no request, no write. After a successful Save focus goes to the weather tile of the
  hint (or the dialog's City field, else Settings) and the page announces `City set to <city>`; while the request runs focus stays on the
  modal title, also after a press on the backdrop or a disabled control.
- Repeated announcements ("Link deleted", "UV index hidden", "Weather updated") are read again: the live region is cleared and the text is
  set on the next frame.
- Weather edit dialog: with no city the City field is one muted line `Set a city` (accessible name `City Set a city`) instead of
  `No city set` plus a hint.
- Use your location: while the position is looked up the description line is only `Finding your location…` (no more "…or Finding your
  location…."); the link's focus ring has padding and the control radius.
- Onboarding step 2: the locked starter list is a keyboard stop (`tabindex="0"`, name `Starter links`, visible ring) so it can be
  scrolled with the arrow keys; the second press of a double click right after the wizard or the city modal closes no longer moves focus.
- Link dialog (`docs/link-dialog-validation.md`): an address with a space or an invalid host (`not a url !!`, `example.com/a b`) is rejected with
  "Enter a valid URL" in Add and Edit; a link longer than 2000 characters, a name longer than 100 and a custom icon link longer than 2000 get a
  plain message instead of the Chrome Sync text (an empty name falls back to the host cut to 100); the field with an error carries `aria-invalid`
  and `aria-describedby` (nothing visible changes) and the Add tile `aria-controls` while its menu is open; a new link whose tile is off screen
  is scrolled to (smooth, instant with reduced motion) and gets a 2 s ring. E2E: `dg-83-link-dialog-validation.mjs`.
- First-run wizard polish (`docs/onboarding-wizard-polish.md`): a second pointer click right after the wizard or the city modal closes (the second click of a double click on Finish, Cancel, Save) no longer lands on the link under the button (a 300 ms click guard; keyboard activation is not guarded); Finish focuses Settings without scrolling the page (also after Escape or the backdrop on step 2; a re-render no longer re-focuses with a scroll); once the starter links are written and only the completion flag failed, the starter rows are locked (dimmed, not focusable) instead of silently losing a new check; the progress pills have the accessible name "Step 1 of 2" / "Step 2 of 2". E2E `dg-82-onboarding-wizard-polish.mjs`; `dg-65` group 7 and `docs/post-onboarding-grid.md` AS-POG-07 are superseded (no scroll to bring Settings' ring into a short window).
- A link whose site Chrome has no cached icon shows the letter on the colored tile instead of Chrome's grey globe (grid tiles,
  onboarding rows and the automatic tile color); a real icon is kept; if the check cannot run, the icon stays as it is
  (`docs/favicon-globe-fallback.md`).
- After a failed onboarding **Finish** (the add error or the completion-flag error) the focus returns to the Finish button instead of the
  page, so Enter retries (`docs/post-onboarding-followups.md`).
- If this tab cannot read the saved desk back right after the onboarding links were written, Finish closes and the persistent "Couldn't
  restore your layout. Reload this tab." message shows, instead of the add error and a stale desk; a retry no longer adds anything.
- Link tile labels fit one line at the narrowest cell (56 px, windows up to 360 px): on a 1×2 tile the side padding is 3 px and the label 10 px
  ("YouTube", "ChatGPT", "Amazon" no longer break in the middle of the word); the 2×1 label is 12 px ("ChatGPT" no longer overflows by a pixel).
- A focused tile keeps its focus ring inside the window: tiles carry `scroll-margin: 6px`, so focusing a tile at the window edge scrolls enough to show the ring (except Settings after Finish, which is focused without scrolling since run 42).
- The failure message of a stale tab that could not restore its layout now has a **Reload** button and goes away on Escape; the notice `Your layout was reset in another tab.` is shown in a neutral colour (errors stay red). Finishing the first-run wizard on a storage another tab cleared now keeps the starter links and restores Settings and Add. After such a restore the tab drops a weather city it still held in memory (the hint tile stands in the first cell, as after a reload). Low-window and rejected-second-write cases are specified and covered (docs/stale-tab-closeout.md). E2E `dg-71-stale-tab-closeout.mjs`.
- A tab that was open while another tab cleared the extension storage no longer stays broken when it hides or restores a weather tile, saves a weather tile's size or adds a link: those actions now heal the layout like a deleted-link recovery does (Settings and Add come back, an added link is kept) and say `Your layout was reset in another tab.`. If another tab healed the storage in the meantime the tab shows that layout. If the heal fails, the tab shows `Couldn't restore your layout. Reload this tab.` (stays until you reload or act), leaves edit mode and puts focus on the desk instead of `body` (docs/stale-tab-recovery-followups.md). E2E `dg-70-stale-tab-recovery-followups.mjs`.
- A tab that was open while another tab cleared the extension storage no longer ends its recovery from a deleted link with an empty grid: when the re-read finds no Settings tile, the desk is healed like a fresh install (Settings, Add and the weather tiles come back in the cells of the current window) and focus goes to Settings (docs/stale-tab-empty-state.md). If that fails the grid stays empty until a reload. E2E `dg-68-stale-tab-empty-state.mjs`.
- A tab that was open while another tab deleted a link no longer shows `Favorite not found` on Save, on Delete or on a drop of that link: it re-reads storage, closes the dialog, redraws the grid without the link, moves focus to the neighbouring tile and says `This link was deleted in another tab.` (alert status). E2E `dg-67-stale-link-and-host-contrast.mjs` (docs/stale-link-and-host-contrast.md).
- The host line of a link tile is a little closer to the text color (`color-mix(in srgb, var(--muted) 70%, var(--text))`): it was 4.09–4.31:1 on the red, black and dark accents in the light theme, and `dg-67` now asserts at least 4.5:1 for every accent, size and theme.
- City modal: when you move through the city suggestions with the arrow keys or Tab and
  the list (or the dialog, in a short window) scrolls, the focus ring is no longer cut off
  on its top or bottom edge. This also covers the field and the clear button, and the
  stronger outline used in forced-colors mode. E2E: `dg-52-docked-list-focus-ring.mjs`.
- Link forms: the hint text inside the empty fields (Link, Name, Custom icon, in both
  Add link and Edit link) is darker, so it is readable in light and dark themes,
  including when the field is focused. The city field already looked like this; now
  all fields share one rule. E2E: `dg-50-placeholder-contrast.mjs`.
- City modal: in a very short browser window, or at a large zoom, the Save button and
  the Cancel (or Not now) button no longer fall below the edge, so you see them without
  scrolling. E2E: `dg-48-city-modal-low-window.mjs`.
- City modal: the red error message now disappears as soon as you start editing the
  city name (or press the clear button), instead of lingering under the suggestions.
  E2E: `dg-47-city-error-ux.mjs`.
- Network failures in the city flow no longer show the browser's raw "Failed to fetch"
  (or developer text such as a status code). The city modal and the weather tiles
  show a calm, fixed message by kind of failure: can't reach the service, the
  service isn't responding, request took too long, or a generic fallback. Save is
  still the retry; the typed city is kept. E2E: `dg-45-city-network-error.mjs`.
- While no city is set, the 1×1 "Set a city" hint now shows a map pin, so the
  grid has one plus icon (Add) instead of two. The wide hint keeps its text.
- Dragging a tile in edit mode: the drop outline is drawn only at the cell being
  judged and no longer jumps to a neighbouring free cell. A block that does not
  fit at the right edge, or lies below the allowed rows, snaps to the nearest
  allowed cell and the outline is drawn there; only an occupied cell shows the
  error highlight (the drop is rejected and writes nothing).
- Dragging a tile in edit mode now works over the whole window: the columns fill
  the window width (an even count, so one edge column can go to the margins), every row of the first screen is a drop target (below it a
  tile can still go one row below the lowest tile), and a pointer in the side
  margins, above the grid or below the last row targets the nearest allowed cell.
  Only an occupied cell is invalid, and a drop inside the window never makes the
  page scroll. E2E: `dg-55-drag-whole-window.mjs`.
- An error shown in a dialog that scrolls follows a window resize or a zoom: it is scrolled back above the footer instead of staying under it
  (`docs/layers-weather-polish.md`, `docs/layers-low-window.md`).
- After a link that another tab deleted is recovered, the tile that takes focus, and the new tile after an Add link that healed a cleared grid,
  end above the status message instead of under it.
- The focus ring of the locked starter list in the first-run wizard is whole when focus scrolls the card in a low window, where the list fits.
- A saved forecast whose time is in the future (the computer's clock was moved back) is no longer treated as fresh: it is fetched again.
- A refused Reset grid keeps the screen as it is, without rebuilding it, and says so in the status message
  (`docs/unreadable-grid-reset.md`).
- First-run wizard: once the starter links are written and the completion flag could not be saved, the locked starter list is a stop of
  the Tab trap in both directions (the cycle is the list, Back, Finish); before, Tab and Shift+Tab from Back and Finish never reached it
  (`docs/wizard-trap-add-dblclick.md`).
- Add menu in edit mode: a double click on a hidden weather tile's item restores that tile once and edit mode stays on; before, the second
  click fell through to the tile or the grid behind the closed menu, opening that link's Edit link dialog or leaving edit mode. A click on
  the grid or a tile within 300 ms after a pick is ignored, like after the wizard closes (`docs/wizard-trap-add-dblclick.md`).

### Changed

- Light theme: the replacement letter and the pending chip on grid tiles now have a visible quiet fill (new token `--letter-fill`, 6% black in light; the dark theme keeps 12% white). Before, the fill was almost invisible on a pale tile (E2E `dg-80-light-letter-fill.mjs`, `docs/light-letter-fill.md`).
- Favicon check (grid tiles and onboarding step 2): while the default-icon check runs, the icon box shows a quiet neutral chip (the fill and radius of the replacement letter, no glyph, no globe pixel) instead of an empty box, and the replacement letter is hidden from assistive technology (`aria-hidden`; the tile and row names are unchanged). E2E `dg-79-favicon-letter-pending.mjs` (run 37, `docs/favicon-letter-pending.md`, backlog 84 and 86).
- Onboarding step 2: in the dark theme a favicon gets a quiet 1 px outline (`--icon-outline`) in checked rows, so a favicon with its own dark plate keeps its shape against the panel (run 36, `docs/favicon-outline.md`; E2E: new `dg-78-favicon-outline.mjs`).

- Onboarding step 2, dark theme: a favicon now sits on a light backdrop (new token `--icon-backdrop`, `#eef1f5` in the dark theme, transparent in the light one) so a dark icon stays readable on the dark panel; the run 33 row CSS was tidied without changing any computed style (`docs/starter-rows-icon-chip.md`). A white favicon with a transparent background is weaker on the backdrop (accepted). E2E: new `dg-76-starter-rows-icon-chip.mjs`.

- Onboarding step 2 polish (run 33, `docs/starter-rows-polish.md`): an enabled starter row gets a hover fill (`--soft-fill`, the letter chip `--soft-fill-strong`; pointer devices only, no transition); an unchecked row keeps the dialog colour and only its icon turns grey (the dark-theme grey block is gone; a letter icon stays at `opacity` 0.6 so it keeps 3:1 against its chip); the rows are muted (`opacity` 0.62, cursor `wait`) while Finish writes; the progress pills get a border and a `Highlight` fill under forced colors. E2E: new `dg-75-starter-rows-polish.mjs`; `buildFromRef` now copies `rules/`, so `ctx.base` and the `01-upgrade` baseline open a tab.

- Onboarding step 2: each starter link is one full-width row (icon, name, the check on the right) that looks like a grid link tile, and the whole row toggles. An unchecked row turns grey while its name and check keep their contrast; the focus ring is drawn inside the row so the scrolling list does not clip it. E2E: `dg-73-onboarding-starter-rows.mjs`. (the grey surface of an unchecked row is superseded by run 33 above)
- After the first-run wizard's Finish on a fresh desk, the six system tiles and the starter links form one solid island, centered once (horizontally on the center line, vertically in the first screen), instead of a strip with the links scattered by free-spot search. The tile sizes per link count are fixed (1 to 8 links; no links gives a 3×3 island with a tall temperature tile). A desk that is not fresh (links already there, a hidden or resized weather tile) or a window narrower than the island keeps the old 2×1 placement; reload and resize never re-pack. E2E: `dg-65-post-onboarding-grid.mjs`; spec `docs/post-onboarding-grid.md`.
- The city line and the metric glyph of a toned weather tile use the full text color (they were muted: 2.59:1 on a rain-5 tile); the dialog segments (Icon, Color, Size) use `padding: 0 5px` and no wrapping up to 451 px windows (was 6 px up to 400 px), and the Size shape glyph uses unit 4 px there.
- Tiles no longer carry the data-tile-size attribute; layout CSS uses data-w / data-h only.
- The six starting tiles (the four weather tiles, Settings and Add) now appear in the
  middle of the first screen, not at its top. A window of another height opened
  later shows them by its own middle (`docs/vertical-center.md`); nothing is
  rewritten. E2E: `dg-59-vertically-centered-defaults.mjs`.
- Dialogs and the city window share one footer: two buttons of equal width with icons
  (Cancel or Not now on the left, Add, Save, Delete or Hide on the right), 16px under the
  content, with no divider line above. Form rows have no divider lines and 10px padding;
  the selected option of Icon, Color and Size is a soft fill with a ring instead of the
  primary color. An error in the city window now sits 8px under the field and 16px above
  the buttons, so the window grows when it appears (the earlier reserved space and the
  low-window shrinking of it are gone). E2E: `dg-58-modal-overlay.mjs`.
- Borders of text fields, the color field, the segmented control, the Settings and Add
  tiles and the first-run "Set a city" tile are darker so they meet 3:1 contrast
  (WCAG 1.4.11) in light and dark. Card edges and dividers keep their quiet look.
- The outline of Cancel, Not now and the other secondary buttons in dialogs is darker, so
  it meets 3:1 contrast (WCAG 1.4.11) in light and dark, like the fields above them.
  Save, Delete and the hover color look the same; a focused Cancel keeps its focus ring
  and fill, and its outline is darker too. E2E: `dg-51-button-border-contrast.mjs`.
- Design system phase 2: grid and page chrome in `newtab.css` use tokens from
  `design-tokens.css` (tile and drop-highlight radii, status chip padding and
  shadow, tooltip shadow, grid spacing `--space-grid-*`, weather cell font sizes,
  body/status typography; the page status chip now uses line-height 1.4 like dialog
  status text, previously 1.45). Grid engine, tile focus rules, and overlay CSS are
  unchanged. E2E metrics: `dg-42-grid-chrome-metrics.mjs`.

- Design system phase 1: overlay styles split into `design-tokens.css`,
  `controls.css`, and `surfaces.css` (loaded before `newtab.css`). Dialogs, the
  city modal, and the Add menu use a unified 40px control height and 8px control
  radius; city modal title spacing matches desktop dialogs (12px below the title).
  City suggestion rows keep 8px of vertical padding, so a long name that wraps
  does not touch the row edges. The Add menu shadow uses the shared popover
  shadow (18% instead of 20% opacity).

### Fixed

- Delete buttons (Edit link, Delete link?) show their red border and text again;
  the base `.button` rule had been overriding the `.button--danger` modifier.

### Added

- A full-window, macOS-style desktop grid replaces the favorites toolbar: links,
  weather tiles and three fixed tiles (Edit grid, Add and Settings) sit on a 2D grid of
  1×1, 2×1 or 2×2 cells. The number of columns follows the window (2 or more, no upper limit) and a
  narrower window repacks the tiles for display only; widening it restores your
  arrangement.
- Edit mode: the Edit grid tile turns it on (Edit grid again, Escape or a click on
  the background turns it off). The tiles jiggle, a − badge deletes a link (with a
  confirmation) or hides a weather tile, and any tile can be dragged to a free cell
  with a drop highlight (an occupied or out-of-range cell is rejected and the tile
  slides back).
- Dialogs for adding and editing a link (address, name, icon, color, size), a
  weather edit dialog (size, and the city through the city modal), and an Add menu
  in edit mode that restores hidden weather tiles. A new link takes the free
  cell nearest to the center of the first row that has one, from the grid's top row down.
- A page status line reports a change that could not be saved; nothing is
  half-applied.
- Weather tiles in the same grid as your links: temperature, precipitation, air
  quality and UV index can be resized, moved, hidden and shown (live weather data
  stays in its own storage). They are added automatically on the first open after
  updating and are safe to run from several tabs at once.
- A dismissible city modal that opens on a new tab when no city is set and at
  least one weather tile is shown. It opens once: any way of closing it
  (Not now, Escape, or a click outside) stops it from returning on that device.
  It is also opened by the "Set a city" tile (shown while no city is set, unless
  all four weather tiles are hidden) and by the weather edit dialog.
- A live city suggestion dropdown in the city modal: typing two or more
  characters shows matching cities from Open-Meteo's geocoding search;
  selecting one fills the field, and Save then stores it without a second
  geocoding request. Free-text entry and Save still work exactly as before.
- A shared tooltip layer for the weather tiles.
- README badge linking to the [Chrome Web Store listing](https://chromewebstore.google.com/detail/quiet-tab/dbcdpffdgfbjmdlomgheeijfkkjkhmma).

### Changed

- Favorites are stored in a new widgets layout (`quietTabWidgetsMeta` /
  `quietTabWidget:<id>`, layout version 3) where every widget stores its own cell
  (`grid: { x, y, w, h }`, with `x` counted from the center line of the grid). A widget whose cell is missing or broken is kept and
  placed at the free cell nearest to the center instead of being dropped.
- The Settings and Add tiles are restored automatically if they are ever missing
  from the synced layout.
- Tiles take their size from the grid cell (72px, 64px on windows up to 600px
  wide, 56px up to 360px), links and weather tiles alike.
- The standalone weather panel is gone: the weather is shown in the grid's weather
  tiles, and the city is set in the city modal instead of a form.
- In the city modal a failed city search keeps what you typed, the field and
  buttons are disabled while a request runs, and an empty city name shows a
  message instead of doing nothing. Suggestions open as a popover over the dialog
  (the dialog does not move), with full-width Not now/Cancel and Save below the
  field, a clear button and arrow-key selection.
- The grid is labelled "Widgets" for assistive technology.
- Tooltips are edge-aware: one shared layer that stays fully inside the window,
  flips below a tile that is near the top, and is shown in normal mode only (not
  in edit mode or while dragging). Escape hides it before anything else except an
  active drag. After a re-render a tooltip may reappear on the tile under a
  stationary pointer in real Chrome (the tile is new and is the current one under
  the pointer).
- Weather tiles show a loading ("…") and an unavailable ("—") state without moving
  the grid; tiles showing saved data after a failed refresh get a dashed border.
- Widgets written by a newer version of Quiet Tab (for example synced from another
  device) are never overwritten: this build shows a message, keeps the grid
  read-only and writes nothing.
- Add/edit errors (for example the 200-favorites limit) show inside the dialog,
  and keyboard focus returns to the tile that opened a dialog when it closes.
- Keyboard focus is clearly visible on the grid tiles, the − badge, the Add menu
  and the controls of the link, weather and delete dialogs (contrast of at least
  3:1, also in edit mode and with reduced motion).
- The link, weather and delete dialogs fit a 320 px window; in the Edit link
  dialog the buttons wrap onto two rows at 400 px and below so Save is never cut
  off. The colour field has an accessible name.

### Notes

- Update Quiet Tab on every device that shares your Chrome Sync. Version 0.1.0 does
  not read the new layout, so a device still on 0.1.0 shows no links until it is
  updated. The updated version does not read or convert the favorites that 0.1.0
  stored (the migration was removed, see Removed above): it starts from a fresh desk.
- If you update with no city set, the city modal appears once on your next new tab.
  Leaving that tab without closing the modal does not count as closing it, so it
  appears again on the next new tab. The choice to close it is remembered per
  device, not synced.

## [0.1.0] - 2026-09-27

### Added

- Initial public release of Quiet Tab: a favorites toolbar and a local
  weather panel on the new tab page. Forked from a personal news-queue
  extension, with the news feature removed entirely and every remaining
  string translated to English.

[0.1.0]: https://github.com/undevy-org/quiet-tab/releases/tag/v0.1.0
