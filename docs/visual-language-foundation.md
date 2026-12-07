# Visual language, part 1: colour, shape and the tiles of the grid

## Status

`draft`

Revision 1 (2026-12-07, stage 0). Run №60 (`visual-language-foundation`), backlog row 193: the first run of stage 1 of the redesign of the visual language after the Dafi references (idea 10 of the private idea list, decisions of Kier 1 to 15 of 2026-12-06 and his five answers before this spec). Stage 1 is split into two runs by the author of stage 0 (Ruling 1): this run changes colour, shape and the tiles; the next run (№61, its own spec, written after this one is merged) brings the vendored font, the page glow, the icon stroke token, the token-only test over all CSS and the rewrite of `docs/design-system.md`.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage change is a third value of `backgroundColorSource` and one optional field `manualColor`; no migration, no upgrade scenario.

Related: `docs/design-system.md` (tokens, components, AS-DS-11 to 22: superseded in part), `docs/border-contrast.md` (AS-CT-02, 04, 05: superseded in part, decision 9), `docs/button-border-contrast.md`, `docs/placeholder-contrast.md`, `docs/stale-link-and-host-contrast.md` (the host line contrast: superseded in part), `docs/light-letter-fill.md` (the letter fill), `docs/tile-text-options.md` (what a tile draws, the `On tile` row), `docs/tile-size-1x2.md`, `docs/weather-tile-retry.md` (the retry tile), `docs/link-dialog-validation.md` (the 8 KB budget); code: `src/design-tokens.css`, `src/newtab.css`, `src/controls.css`, `src/surfaces.css`, `src/newtab.js` (`createFavoriteTile`, `createFavoriteForm`, `readFavoriteFormPayload`, `refreshAutoAccent`), `src/favoriteColor.js`, `src/widgetsStore.js`, `src/widgetsService.js`, `src/onboardingStarters.js`, `src/onboardingWizard.js`.

Visual reference: the mockup in the private notes repo, `superpowers/mockups/2026-12-06-visual-language-foundation/grid.html` (a static page, not the extension; Kier chose from it on 2026-12-07). Where the mockup and this spec differ, the spec wins: the token values below were tuned by the contrast script after the mockup was drawn. The font and the glow of the mockup belong to run №61.

## Terms

- **`RUN60_BASE`**: `0870fcf`, the head of `main` when the measurements below were taken.
- **Tile**: a cell of the grid. **Link tile** (`.favorite-tile`), **weather tile** (`.weather-tile`), **system tile** (`.chrome-tile`: Settings and Add), **hint tile** (`.city-hint-tile`).
- **Neutral tile**: a link tile with the colour source `none`: the card colour, no fill of its own. **Filled tile**: a link tile with the source `auto` or `manual` (a soft fill made from its colour), a weather tile that shows a tone, or the pressed Settings tile.
- **Resting state**: not hovered, not focused, edit mode off.
- **Edge**: a 1.5 px line inside the border box of a tile, drawn with `outline`. **Focus ring**: the existing 3 px `--focus-ring` outline outside the tile.
- **Page**: the background behind the grid (`--color-bg`). **Card**: `--color-surface`.
- **Icon box**: the 28 px (1×1, 2×1), 32 px (1×2) or 40 px (2×2) square of `.favorite-icon` and `.favorite-letter`.
- **Ratio**: WCAG 2.x contrast ratio of two opaque colours; a translucent colour is first composited over what is under it. Every ratio in this spec was computed by a script from the hex values, not estimated.

## Intake log

| Date | Raw note | Verdict | Reference |
|------|----------|---------|-----------|
| 2026-12-06 | Kier, idea 10: study the Dafi references and replace our whole design system with that language (fonts, colours, sizes, distances, gradients, buttons); keep two themes; change the system itself, so that every new feature is built in it whichever agent builds it. | `confirmed` as three stages (his decision 13); stage 1 is this run and run №61 | Ruling 1 |
| 2026-12-06 | Decisions 1, 6, 7, 8, 10 of idea 10 (neutral tile and optional soft colour; text AA, controls keep a 3:1 edge, tiles have no resting edge; warm dark theme; yellow accent, weather scale as a soft fill; radius by role, squircle corner). | `confirmed` (code and script, § Live measurement) | decisions 1 to 12 |
| 2026-12-06 | Answers before the spec: a soft circle of the domain colour under the letter; Settings and Add quieter than links; `None`, `Auto`, `Manual`; glow in two corners; font candidates. | the first three are in this run; the glow and the font are in run №61 | decisions 5, 6, 8 |
| 2026-12-07 | Kier chose Onest and the Low glow on the mockup and raised nothing else about it. | recorded for run №61; the tile look of the mockup is the reference here | § Status |

## Decisions of Kier (2026-12-06 and 2026-12-07, the chat of the local Claude Code session, no message id)

1. A link tile is a neutral card by default: the card colour on the page, no border, a soft shadow. Colour is optional: a solid soft fill without a border. `Auto` and `Manual` stay, `None` is added and is the default. The manual colour is remembered when the person switches to `Auto` or `None` and comes back with `Manual`. The softening of colours for both themes is explained to the person in words.
2. Text is always AA. Fields, switches and buttons keep a 3:1 edge. Tiles (link, weather, Settings, Add) have no edge in the resting state and a 3:1 edge on hover, on keyboard focus and in edit mode. The departure for tiles is recorded as a deliberate exception.
3. The dark theme is warm and derived by rules: the page is a warm near black, cards are lighter than the page (lightness shows elevation, not shadow), a soft fill becomes a muted dark shade of the same colour.
4. Colours with meaning: the mustard yellow (in the spirit of `#F2CE3C`) is a rare accent for "an active mode": the pressed tile of edit mode. Selection in forms stays black. The weather scales keep their standard hues by range and are drawn as a solid soft fill without a border; in the dark theme, a muted shade. The error red is warm and AA.
5. Under the letter of a link without an icon: a soft circle of the domain colour; the tile itself stays the card colour.
6. Settings and Add are quieter than links: a fill a little darker than the page, no shadow, not a white card.
7. The `Color` row of the link dialog has three options: `None`, `Auto`, `Manual`.
8. Geometry, radius by role: dialogs about 28 to 32 px, menus and tooltips about 20 px, fields about 14 px; every tile of the grid has one radius that follows the cell (about 17 to 19 px), the same for every tile size; the corner is a squircle where Chrome supports `corner-shape`, an ordinary arc elsewhere. Capsule buttons and the new shape of the segmented control belong to stage 2.

Boundaries from Kier: we take the language, not the brand (no Dafi logo, mark or images); two themes stay; no new dependency and no build step; the module boundaries and the security boundaries of `CLAUDE.md` stay; wording is link / tile / grid and `test/vocabulary.test.js` stays green.

## Live measurement

Taken on `RUN60_BASE`. The colour numbers come from a Node script that implements the WCAG formula on the hex values of this spec (not committed); the mockup was opened in Chromium (a static page, not the extension). Nothing here was measured in the extension: every number that a scenario asserts is measured again by its E2E.

**1. Today's tokens and tile rules.** `src/design-tokens.css` (137 lines): one `:root` block and one `@media (prefers-color-scheme: dark)` block (lines 115-137); `color-scheme: light dark` (line 2). The page is `#f3f5f7` / `#14171c`, the card `#ffffff` / `#1d2229`, the control border `#838e9a` / `#68727f`. Radii: control 8, popover 12, modal 16, tile 13, drop highlight 14, status chip 10 (lines 82-87). `.favorite-tile` (`src/newtab.css:338-362`): `border: 1px solid rgba(var(--favorite-accent-rgb), 0.78)`, a 135 degree gradient of the accent at 18 % and 6 %, two shadow layers; hover and focus raise the border to 100 % (428-434). `createFavoriteTile` sets `--favorite-accent-rgb` from `normalizeAccentLightness(item.backgroundColor)` (`src/newtab.js:514-517`; the function clamps HSL lightness to 0.45-0.70, `src/favoriteColor.js:172-178`). `.chrome-tile`: `1px solid var(--border-control)` on `var(--panel)`; hover and `[aria-pressed="true"]` set the border to `--primary`. `.weather-tile`: `1px solid var(--border)` on `var(--panel)`; `[data-weather-tone]` sets a tone border at 60 % and a gradient at 18 % and 6 %, rain steps are flat fills at 12 to 60 % (`src/newtab.css:871-895`); a stale tile is `border-style: dashed` (752-754). `.city-hint-tile`: `1px dashed var(--border-control)` on `var(--panel)` (826-840). `.favorite-letter`: a 7 px rounded square, `--letter-fill` (477-483).

**2. Raw values outside the token file today.** `controls.css` and `surfaces.css` hold no colour literal. `newtab.css` holds about 34: the accent and tone `rgba(var(...), a)` layers, eight tone triples (lines 872-879), the white inset highlight. Radius literals outside tokens: 9 (`1.5px`, `3px`, `999px`, `4px`, `6px`, `0`, `50%`, `7px` twice). This run removes the accent and tone literals from `newtab.css`; the test that forbids every raw value is run №61.

**3. The colour source today.** `backgroundColorSource` is `auto` or `manual` (`BACKGROUND_COLOR_SOURCES`, `src/widgetsStore.js:101`), `backgroundColor` is a required hex. The form row is `createSegmentedControl("backgroundColorSource", [["auto","Auto"],["manual","Manual"]])` plus one `input[type=color]` in the same row, dimmed unless Manual is checked (`src/newtab.js:669-686`, `src/controls.css:84`). The payload carries `backgroundColor` only for Manual (`src/newtab.js:769-771`); after a save with Auto, `refreshAutoAccent` samples the favicon and overwrites `backgroundColor`, so the manual colour is lost. A source that is missing from a payload falls back to `auto`, or to `manual` when a colour is given (`deriveBackgroundColorSource`, `src/widgetsService.js:191-195`). The starter links of the wizard carry `auto`, one carries `manual` with `#1a73e8` (`src/onboardingStarters.js:7-21`).

**4. The new tokens against the ratios our tests enforce (script).** Light / dark. Muted text on the page 5.79 / 7.33, on the card 6.53 / 6.26, on `--color-fill-soft` 5.39 / 5.56, on `--color-fill-soft-strong` 4.77 / 4.75 (the bound is 4.5). Control border on the page 3.67 / 5.14, on the card 4.14 / 4.39, on the quiet fill 3.29 / 4.76 (the bound is 3). The soft ring (text at 55 % / 60 %) on the card 4.10 / 5.99, on the soft fill 3.89 / 5.56. Danger on the card 6.54 / 7.18, on the page 5.79 / 8.41. Card against page 1.13 / 1.17, quiet fill against page 1.11 / 1.08 (the deliberate exception of decision 9).

**5. Soft fills (script).** The fill of decision 4 was computed for sixteen colours (the seven accents of `docs/stale-link-and-host-contrast.md`: `#69a8ff`, `#ffffff`, `#ffd400`, `#ff3b30`, `#d32f2f`, `#000000`, `#24292f`; the eight `FALLBACK_COLORS`; `#00ff00`, `#1a73e8`) and for the eleven weather fills of decision 7, in both themes. Worst cases over all of them: name text 9.07 (light, rain step 5) and 7.29 (dark, the fill of `#ffd400`); the host line colour of decision 4 5.32 and 5.00; the edge against the fill under it 3.72 and 3.79; the edge against the page 4.30 and 6.78; the letter on its circle 11.66 and 5.58. A grey or black colour gives a grey fill (`#e0e0e0` light, `#3d3d3d` dark).

**6. The squircle corner.** `CSS.supports("corner-shape", "squircle")` is `true` in the Chromium that drew the mockup. The harness runs Playwright's Chromium 153.0.8010.12 (`browsers.json` of the installed `playwright-core`); support there is read by the scenario, not assumed (AS-VLF-12).

**7. Tests that pin today's look.** Unit: `test/designSystem.test.js` (radius tokens and the banned `13px` / `14px` literals), `test/newtabSource.test.js` (primary and on-primary hex, the accent `rgba` layers, the resting shadow layers of the just-added animation, the tone colour rule, `--icon-backdrop`, `--icon-outline`, `--letter-fill`, the shared radius of the letter and the pending chip, the two colour source pins), `test/borderContrast.test.js` and `test/buttonBorderContrast.test.js` (the decorative border hex, the six selectors that must carry `--border-control`, doc pins), `test/weatherSource.test.js` (the stale dashed border), `test/widgetsService.test.js` and `test/widgetsStore.test.js` (the source enum), `test/vocabulary.test.js` (the allowlisted `--favorite-accent-rgb`). E2E: of 94 scenario files about 30 read a colour, a border, a radius or the `Color` row; none compares a font. The plan lists each file and what replaces its pin; no pin is weakened.

## Decisions

1. **The token values.** `src/design-tokens.css` keeps its two blocks and the names it has; the values change and the tokens of the table are added. The legacy aliases (`--bg`, `--panel`, and the rest) stay and keep pointing at the semantic names.

   | Token | Light | Dark | Role |
   |-------|-------|------|------|
   | `--color-bg` | `#f3f1ed` | `#151310` | the page |
   | `--color-surface` | `#ffffff` | `#25221d` | cards, dialogs, fields |
   | `--color-text` | `#15130f` | `#f5f2ec` | text, the focus ring |
   | `--color-text-muted` | `#625d55` | `#a9a297` | secondary text, placeholders |
   | `--color-border` | `#e2ded6` | `#38342d` | decorative separators |
   | `--color-border-control` | `#827c72` | `#8d867a` | the edge of a control |
   | `--color-primary` | `#15130f` | `#f5f2ec` | the primary fill |
   | `--color-primary-hover` | `#34302a` | `#dcd8d0` | its hover |
   | `--color-on-primary` | `#ffffff` | `#151310` | text on it |
   | `--color-danger` | `#b3261e` | `#ff8f85` | errors, destructive actions |
   | `--color-fill-soft` | `#ece9e3` | `#2f2b25` | hovered rows, a focused field |
   | `--color-fill-soft-strong` | `#e0dcd4` | `#3a362f` | a focused button, the checked segment in a dialog |
   | `--color-fill-quiet` (new) | `#e8e5df` | `#1e1b17` | system tiles, the hint tile |
   | `--color-accent` (new) | `#f2ce3c` | `#f2ce3c` | the pressed tile of edit mode |
   | `--color-on-accent` (new) | `#15130f` | `#15130f` | the icon and the edge on the accent |
   | `--color-text-on-fill` (new) | `color-mix(in srgb, var(--color-text-muted) 50%, var(--color-text))` | the same expression | secondary text on a filled tile |
   | `--tile-edge` (new) | `color-mix(in srgb, var(--color-text) 60%, transparent)` | the same expression | the edge of a tile |
   | `--shadow-tile` (new) | `0 1px 2px rgb(60 50 30 / 5%), 0 6px 18px rgb(60 50 30 / 7%)` | `none` | a neutral link or weather tile |
   | `--focus-ring` | `#15130f` | `#f5f2ec` | the tile focus ring |
   | `--soft-ring` | `rgb(21 19 15 / 55%)` | `rgb(245 242 236 / 60%)` | the overlay focus ring |
   | `--focus` | `rgb(0 0 0 / 24%)` | `rgb(255 255 255 / 28%)` | unchanged |
   | `--icon-backdrop` | `transparent` | `#efece6` | under a starter favicon (dark only) |
   | `--icon-outline` | `transparent` | `#46413a` | the ring of a checked starter favicon (dark only) |
   | `--letter-fill` | `rgb(0 0 0 / 6%)` | `rgb(255 255 255 / 12%)` | unchanged values; the pending chip, the letter on a filled tile |

   The overlay shadows (`--shadow-modal`, `--shadow-popover`, `--shadow-tooltip`, `--shadow-status`) and `--surface-backdrop` keep their values. No other colour token changes; no token is renamed or removed except `--radius-drop-highlight`'s value rule of decision 10.
2. **A link tile in the resting state.** A neutral tile: `background: var(--color-surface)`, no border, `box-shadow: var(--shadow-tile)` (the two layers in the light theme, none in the dark theme, where the card is lighter than the page). A filled tile: its fill, no border, no shadow in both themes. The gradient, the accent border, the white inset highlight and the accent shadow of today are removed, with `--favorite-accent-rgb`. The text of a tile does not change: the same lines, sizes and weights (`docs/tile-text-options.md`); the name is `--color-text`; the host line is `--color-text-muted` on a neutral tile and `--color-text-on-fill` on a filled tile.
3. **The edge of a tile.** Every tile (link, weather, system, hint) carries `outline: 1.5px solid transparent; outline-offset: -1.5px` in the resting state, so that forced colors draw a system-coloured edge with no extra rule. The outline colour becomes `--tile-edge` (a) while a pointer hovers a tile that is not disabled, (b) on every tile while edit mode is on. Keyboard focus keeps the focus ring of today (`3px solid var(--focus-ring)`, offset 2 px; 2 px for the weather and hint tiles), which replaces the edge while it is shown. The pressed Settings tile draws its edge in `--color-on-accent` (the text colour of the dark theme would be invisible on the yellow). The hint tile keeps a dashed 1 px edge of `--color-border-control` in every state (it is a placeholder for a missing city and its edge is what says so); a stale weather tile keeps a dashed 1 px edge of `--color-border-control` (the cue of `docs/weather-reliability.md`); both are drawn with `border`, as today, and take no hover edge on top. The edge is 3:1 or more against the fill of its tile and against the page, in both themes (§ Live measurement 5). The reduced-motion look of edit mode (a dashed 2 px outline, `src/newtab.css:151-168`) stays and replaces the edge there. The edge has the 160 ms colour transition the border has today; nothing else animates.
4. **The soft fill of a link tile.** One pure function in `src/favoriteColor.js`, `tileFillChannels(hex)`, returns `{ hue, saturation }`: the HSL hue in whole degrees (0 to 359) and the HSL saturation as a number from 0 to 1 with two decimals; a colour whose saturation is under 0.08 returns saturation 0 (a grey stays grey whatever its hue rounds to). `createFavoriteTile` sets `data-fill="color"`, `--tile-hue` and `--tile-saturation` on a tile whose source is `auto` or `manual`, from `item.backgroundColor`; a tile whose source is `none` gets none of the three. The fill is `hsl(var(--tile-hue) calc(var(--tile-saturation) * var(--tile-fill-saturation) * 100%) var(--tile-fill-lightness))` with the theme tokens `--tile-fill-lightness` (`88%` light, `24%` dark) and `--tile-fill-saturation` (`0.85` light, `0.45` dark). So the stored colour picks the hue, and the theme picks how light and how vivid the fill is; a pure white, a pure black and a grey all give the theme's grey fill. `normalizeAccentLightness` loses its only caller and is removed with its tests.
5. **The letter.** `.favorite-letter` becomes a circle (`border-radius: 50%`) of the icon box size. On a neutral tile its background is the soft colour of the link's domain: `--chip-hue` and `--chip-saturation` from `tileFillChannels(fallbackColorForDomain(item.domain))`, drawn as `hsl(var(--chip-hue) calc(var(--chip-saturation) * var(--chip-fill-saturation) * 100%) var(--chip-fill-lightness))` with `--chip-fill-lightness` `86%` light, `30%` dark and `--chip-fill-saturation` `0.85` light, `0.40` dark. On a filled tile the circle is `--letter-fill` (a domain colour on a fill of another hue would clash). The letter itself keeps its size, weight and colour (`--color-text`). The pending favicon chip keeps its 7 px rounded square and `--letter-fill`: it stands in for an image, not for a letter. A letter that replaces a failed icon is drawn by the same rule as the `Letter` mode.
6. **The `Color` row of the link dialog.** Row `Color`: `createSegmentedControl("backgroundColorSource", [["none","None"],["auto","Auto"],["manual","Manual"]], ...)`, a radiogroup named by the row, the full width of the control column. Add link preselects `None`; Edit link preselects the stored source. The colour input leaves this row. A new row `Manual color` follows it and is shown only while `Manual` is checked (the pattern of the `Custom icon` row): it holds the `input[type=color].favorite-color-input` (48 by 40 px, as today), named by the row label. Its value is `item.manualColor`, else `item.backgroundColor` in Edit link, else `#24292f` in Add link. Under the segmented control, in the control column of the `Color` row, a hint line `p.favorite-form__hint` is shown while `Auto` or `Manual` is checked: `Softened so the tile reads well in light and dark.` (text `--font-size-xs`, `--color-text-muted`). With `None` checked the row is the segmented control alone. The dialog grows by the hint line and by the `Manual color` row when they appear and shrinks when they go; rows above do not move relative to the top edge of the dialog. Texts of this decision, all through text nodes: `Color`, `None`, `Auto`, `Manual`, `Manual color`, the hint line.
7. **Stored shape.** `backgroundColorSource` is `none`, `auto` or `manual`. `backgroundColor` stays a required hex: for `manual` it is the chosen colour, for `auto` the sampled or domain colour as today, for `none` whatever it was (the domain colour for a new link); a `none` tile never paints it. A new optional field `manualColor` (a hex of the same pattern) holds the last colour saved with `Manual`: the service writes it when a save carries the source `manual`, and never removes it; a save with `auto` or `none` leaves it as it is. The validator accepts the field when it is absent or a valid hex and rejects any other value; it is not added to the required fields. A payload with no source and no colour now gives `none` (it gave `auto`); a payload with a colour and no source gives `manual`, as today. `refreshAutoAccent` samples only for `auto`, as today, so a `none` link makes no favicon read for colour. The wizard's starter links are stored with `none` and without `manualColor`, the one with `#1a73e8` too (Ruling 4). Budget: `"manualColor":"#rrggbb"` is 24 bytes; the worst-case link of `docs/tile-text-options.md` (6958 bytes) becomes 6982, under 8192; the unit test that computes the worst case includes the field.
8. **Weather tiles.** A tile with no tone, or with the tone `neutral`, is drawn as a neutral link tile (card colour, `--shadow-tile`, no border). A tile with a tone is a filled tile: a solid fill from the tokens below, no border, no shadow, no gradient. Tone never stands alone: the value and the tile's description carry the meaning, as today. On a filled weather tile every text and the glyph are `--color-text` (the rule of today for toned tiles); on a neutral one the city and the secondary value keep `--color-text-muted`. The retry tile (`docs/weather-tile-retry.md`) keeps its glyph and states; its hover cue is the edge of decision 3.

   | Token | Light | Dark |
   |-------|-------|------|
   | `--tone-green` | `#cfeccd` | `#26402a` |
   | `--tone-yellow` | `#f8e9a6` | `#4a4018` |
   | `--tone-orange` | `#fbd7b0` | `#4d3218` |
   | `--tone-red` | `#f9c9c4` | `#522622` |
   | `--tone-purple` | `#e4d3f5` | `#3b2a52` |
   | `--tone-maroon` | `#e3b4ba` | `#5c1f29` |
   | `--tone-rain-1` to `--tone-rain-5` | `#e3edfc`, `#cfe0fa`, `#bcd3f7`, `#a8c5f4`, `#93b7f0` | `#1b2940`, `#1f3354`, `#213a63`, `#264476`, `#2a4d85` |

   The eight tone triples and every `rgba(var(--weather-tone-rgb), a)` layer leave `src/newtab.css`, with `--weather-tone-rgb`.
9. **System tiles and the hint tile; the deliberate exception.** Settings and Add: `background: var(--color-fill-quiet)`, no border, no shadow, the icon in `--color-text`. Hover: the edge of decision 3; the fill does not change. The Settings tile while edit mode is on (`aria-pressed="true"`): `background: var(--color-accent)`, the icon in `--color-on-accent`. The hint tile: `background: var(--color-fill-quiet)`, its dashed edge of decision 3. In the resting state a tile is told from the page by its fill alone (card against page 1.13 light and 1.17 dark, quiet fill 1.11 and 1.08) and, for a neutral tile in the light theme, by its shadow: this is under the 3:1 of WCAG 1.4.11 on purpose (decision 2 of Kier). What keeps a tile findable: its content (an icon, a letter, a value, a glyph, each 3:1 or more against the tile), its place in the grid, and the 3:1 edge on hover, on focus and in edit mode. `docs/border-contrast.md` gets a superseded note on AS-CT-02 and on the two tile rows of AS-CT-05; fields, the segmented control, the colour field and buttons keep `--color-border-control` exactly as that spec says.
10. **Radii.** `--radius-tile` follows the cell: `15px` at the 56 px cell, `17px` at 64, `19px` at 72, set under `:root[data-cell="56"|"64"|"72"]` (the value with no `data-cell` is `19px`); it is the same for every tile size and for the link, weather, system and hint tiles. `--radius-drop-highlight` is `calc(var(--radius-tile) + 1px)`. `--radius-modal` `28px`, `--radius-popover` `20px`, `--radius-control` `14px`, `--radius-status-chip` `20px`. The tooltip keeps `--radius-control`. The components keep their structure and their other metrics (the 40 px control height, paddings, the 420 px dialog); nothing inside a rounder dialog, menu or control may be clipped by its corner or touch it (AS-VLF-13).
11. **The squircle corner.** One block `@supports (corner-shape: squircle)` sets `corner-shape: squircle` on the tiles of the grid (link, weather, system, hint), the drop highlight, the dialog cards (`.desktop-dialog`, the city modal card, the wizard card) and the popovers (the Add menu, the suggestion list). Controls (fields, buttons, the segmented control) keep the ordinary arc in this run. Where the property is not supported, every corner is the ordinary arc of the same radius; no fallback rule is written.
12. **What the overlays get in this run.** Dialogs, the wizard, the city modal, the Add menu, the suggestion list, the tooltip and the status chip take the new colours and radii through the tokens they already use. Their structure, sizes, texts and behaviour do not change, except the `Color` rows of decision 6. Capsule buttons, the new segmented track and the two-tone title are stage 2.
13. **The just-added tile and the drag.** The `tile-added` animation keeps its timing and its 3 px ring of `--focus-ring`; the resting layers it animates back to are the tile's own resting shadow (`--shadow-tile` on a neutral tile, none on a filled tile). The drop highlight, the remove badge, the jiggle of edit mode and the dimmed disabled tile keep their rules and take the new token values.

## Ruling

- **Ruling 1: stage 1 of the redesign is two runs, not one.** Why: the lesson of run №59 (ten backlog lines, sixteen scenarios and thirteen rulings used up the spec gate in three rounds); this run alone touches about thirty E2E files and eight unit test files. The colour and shape of the grid and the font with the page background do not share code or tests, and the measurements of the font run must be taken on the merged result of this one. Cost of being wrong: one more spec gate and one more merge; Kier's decision 13 (stages in a row, no other feature between them) holds, and the look between the two runs is whole (new colours and shapes with today's font).
- **Ruling 2: the edge is the text colour at 60 % through `color-mix`, not a fixed grey.** Why: one token clears 3:1 against every fill, every weather tone and the page in both themes (worst 3.72), where a fixed grey fails on the darker fills (a grey that is 3.67 on the page is 1.81 on rain step 5). Cost: a slightly stronger line on the white card than a tuned grey would give (4.85 against the card).
- **Ruling 3: the theme, not the stored colour, decides the lightness of a fill.** Why: any colour a person picks stays readable in both themes with no clamp to explain except one sentence in the dialog; black and white become the same grey fill, which the hint line covers. Cost: a person cannot make a strongly saturated or a dark tile; a "strong fill" option would be a later decision.
- **Ruling 4: the starter links of the wizard are neutral, the Google one too.** Why: neutral is the default look of the system (decision 1 of Kier), and one coloured starter among neutral ones would read as a state. Cost: the first grid has colour only in favicons and weather; the person can colour any tile in its dialog.
- **Ruling 5: the manual colour is kept in its own optional field.** Why: `backgroundColor` is overwritten by the auto sampling, so it cannot remember; a separate field costs 24 bytes and leaves every item that never used `Manual` with the shape it has. Cost: two fields describe colour; the rule "paint `backgroundColor`, remember `manualColor`" is one line in the reference.
- **Ruling 6: the colour input moves to its own row `Manual color`.** Why: three options and a 48 px swatch do not fit the 268 px control column without cutting a label (three options would get about 70 px each); the `Custom icon` row is the existing pattern for a row that appears with an option. Cost: the dialog changes height when `Manual` is chosen.
- **Ruling 7: the pressed Settings tile is the yellow accent already in this run.** Why: today that tile is the tile of edit mode, which is the one place Kier named for the accent; after idea 6 the same look moves to the new edit-mode tile. Cost: none visible; one selector changes then.
- **Ruling 8: the hint line reads `Softened so the tile reads well in light and dark.`** Why: it says what happens and why in one line, with the product's words. Cost: a copy change is one string.
- **Ruling 9: controls keep the ordinary arc.** Why: at 14 px on a 40 px control a squircle is close to a capsule, and the shape of buttons and of the segmented control is decided in stage 2. Cost: none; one selector list grows then.

## Scope

- `src/design-tokens.css`: the values and new tokens of decisions 1, 4, 5, 8, 10. `src/newtab.css`: the tile rules of decisions 2, 3, 5, 8, 9, 13, the `@supports` block of decision 11 for the grid. `src/surfaces.css`: the `@supports` block for dialog cards and popovers, the `Manual color` row and the hint line, a narrow-window rule only if a measurement needs it. `src/controls.css`: the rule that dims the colour input (`:has(input[name="backgroundColorSource"][value="manual"]:checked)`, line 84) goes with the row change.
- `src/favoriteColor.js`: `tileFillChannels`; `normalizeAccentLightness` removed. `src/newtab.js`: `createFavoriteTile` (fill, chip), `createFavoriteForm` and `readFavoriteFormPayload` (the two rows, the hint, the payload), the weather tile only where it sets a border class or style. `src/widgetsStore.js`: the third source, `manualColor`. `src/widgetsService.js`: `manualColor`, the `none` fallback. `src/onboardingStarters.js`, `src/onboardingWizard.js`: the starters' source.
- `test/`: `designSystem.test.js`, `newtabSource.test.js`, `borderContrast.test.js`, `buttonBorderContrast.test.js`, `weatherSource.test.js`, `widgetsStore.test.js`, `widgetsService.test.js`, `favoriteColor.test.js`, `onboardingStarters.test.js`, `vocabulary.test.js`, `placeholderContrast.test.js` and `focusTokens.test.js` (their ratios run on the new values); pins are replaced, not weakened.
- `CHANGELOG.md`; `docs/design-system.md` (the token tables and the tile rows, in place: the rewrite is run №61); superseded notes in `docs/border-contrast.md`, `docs/stale-link-and-host-contrast.md`, `docs/light-letter-fill.md`; `docs/architecture.md` and `docs/privacy.md` only where they list stored fields; `agent-config/reference/storage.md`, `grid-dom.md`, `modules.md`.
- E2E: new `dg-96-visual-language-foundation.mjs`; the scenarios that pin today's colours, borders, radii or the `Color` row are rewritten to the values of this spec (the list is in the plan). The README and store screenshots are not retaken in this run (Accepted exception 4).

## Acceptance scenarios

Common setup: the E2E harness, windows 1280×800 (cell 72) unless stated; v3 desks seeded with `deskV3`, `favV3` and `metricV3`; links use `iconMode: "letter"` unless the scenario is about an icon; the weather city seed and a fresh forecast cache where a weather tile is under test. "Both themes" means `page.emulateMedia({ colorScheme })` light and dark. A computed colour that comes from `color-mix()` or from a translucent value is not parsed from the computed style: the scenario composites it, or samples pixels of a screenshot, and prints what it sampled and where (the centre of a 4 by 4 px block, 3 px inside the edge named). A premise that depends on the page (a token value, a rect, `CSS.supports`) is read in the page and printed. Every ratio is computed by the harness helper `lib/contrast.mjs` from the colours read in the page. Rows of a dialog are measured from the top edge of the dialog.

### AS-VLF-01 The token values are the ones of decision 1
- Given: the page in each theme.
- When: the custom properties of `:root` are read.
- Then: every token of the table of decision 1 and of the table of decision 8 has the value given for the theme (an expression token is compared by the colour it paints on a probe element over its documented backdrop); the legacy aliases resolve to the same colours as their semantic names; `--surface-backdrop` and the four overlay shadows equal `RUN60_BASE`.
- Verified by: E2E `dg-96` (g1); `test/designSystem.test.js`.

### AS-VLF-02 Text is AA and control edges are 3:1 in both themes
- Given: a desk with links at four sizes (neutral and filled), weather tiles with each tone, the link dialog, the city modal, the Add menu, the status chip in its two looks, both themes.
- When: each surface is shown.
- Then: `--color-text` and `--color-text-muted` are 4.5:1 or more against the page, the card, `--color-fill-soft` and `--color-fill-soft-strong`; the placeholder of a field 4.5:1 against the field; `--color-danger` 4.5:1 against the card and the page; `--color-border-control` 3:1 or more against the card and the page at the edge of a text field, the segmented control, the colour field and a secondary button; the soft ring 3:1 against the card and the soft fill; the focus ring 3:1 against the page and the card. The measured ratios are printed as a table.
- Verified by: E2E `dg-96` (g2), `dg-46`, `dg-50`, `dg-51` (rewritten to the new values); `test/borderContrast.test.js`, `test/buttonBorderContrast.test.js`, `test/placeholderContrast.test.js`, `test/focusTokens.test.js`.

### AS-VLF-03 A neutral link tile at rest
- Given: links with the source `none` at 1×1, 2×1, 1×2 and 2×2, both themes, windows 1280×800 and 320×600 (cell 56).
- When: the desk is drawn, the pointer away from the grid.
- Then: each tile has the card colour as its background (a solid colour, no `background-image`), `border-top-width` 0, an outline of 1.5 px whose colour is transparent, the two shadow layers of `--shadow-tile` in the light theme and no shadow in the dark theme; no `--favorite-accent-rgb`, `data-fill`, `--tile-hue` or `--tile-saturation` on the element. The name is `--color-text`, the host line `--color-text-muted`, both 4.5:1 or more against the card. The text nodes, their rects and font sizes equal the same desk on `RUN60_BASE` (the tile lost a 1 px border, so rects are compared relative to the tile's border box with a 1 px allowance).
- Verified by: E2E `dg-96` (g3); `newtabSource` pins (no gradient, no accent variable in `.favorite-tile` rules).

### AS-VLF-04 The edge appears on hover and in edit mode, and is 3:1
- Given: a desk with a neutral link, filled links of the sixteen colours of § Live measurement 5, weather tiles of every tone and with no tone, Settings, Add, the hint tile; both themes.
- When: (a) the pointer rests on each tile in turn; (b) edit mode is turned on; (c) edit mode is turned off and the pointer leaves the grid.
- Then: (a) the hovered tile shows a 1.5 px line just inside its border box and no other tile does; sampled from a screenshot, the line is 3:1 or more against the fill of the tile next to it and against the page outside it; the hint tile and a stale weather tile show their dashed edge and nothing more; a disabled tile shows no edge; (b) every tile shows the edge, the Settings tile in `--color-on-accent`; (c) no tile shows it and a screenshot of the grid equals the one taken before (a). With reduced motion, edit mode shows the dashed outline of today and no solid edge.
- Verified by: E2E `dg-96` (g4).

### AS-VLF-05 Keyboard focus on a tile
- Given: the desk of AS-VLF-04, both themes.
- When: Tab moves through the tiles; then edit mode is turned on and Tab moves again.
- Then: the focused tile shows the focus ring of today (3 px, 2 px offset; 2 px for the weather and hint tiles) in `--focus-ring`, 3:1 or more against the page, compared as screenshots with and without focus; the order of the Tab stops equals `RUN60_BASE`; the ring is not clipped at 1280×800 and 320×600.
- Verified by: E2E `dg-96` (g5); the existing focus scenarios stay green.

### AS-VLF-06 The `Color` row offers `None`, `Auto` and `Manual`
- Given: Add link and Edit link (a link stored with each source), windows 1280×800, 500×800 and 320×600, both themes, the default browser font size and 150 %.
- When: the dialog opens; then each option is chosen in turn with the pointer and with the arrow keys.
- Then: the row `Color` holds one radiogroup named `Color` with three options in the order `None`, `Auto`, `Manual`, each label whole on one line at every window and font size named; Add link opens with `None` checked, Edit link with the stored source; with `None` checked there is no hint line and no `Manual color` row in the layout; with `Auto` checked the hint line `Softened so the tile reads well in light and dark.` is shown under the control and there is no `Manual color` row; with `Manual` checked the hint line and the row `Manual color` with one colour input (48 by 40 px, named `Manual color`, edge 3:1) are shown. The rows above `Color` keep their offsets from the top edge of the dialog when the rows below appear or go; the dialog stays inside the window and its footer stays reachable (the sticky footer of `docs/layers-low-window.md`) at 320×600. Tab order: the checked option, then the colour input when it is shown, then the next row. The hint text is 4.5:1 or more against the card.
- Verified by: E2E `dg-96` (g6); `dg-39`, `dg-40`, `dg-41`, `dg-93` (rewritten where they list the fields of the dialog).

### AS-VLF-07 What the three sources store and paint
- Given: an empty grid; the link dialog.
- When: (a) a link is added with `None`; (b) one with `Auto` (an icon whose colour can be sampled, and one that cannot); (c) one with `Manual` and the colour `#ff3b30`; (d) the link of (c) is saved with `Auto`, then with `None`, then `Manual` is chosen again; (e) a payload without a source is sent to the service, with and without a colour.
- Then: (a) the stored item has the source `none`, a valid `backgroundColor`, no `manualColor`; the tile is neutral; no favicon read for colour is made; (b) the source is `auto`, `backgroundColor` is the sampled colour or the domain colour as on `RUN60_BASE`; the tile is filled; (c) the source is `manual`, `backgroundColor` and `manualColor` are `#ff3b30`; the tile is filled with the fill of decision 4 for that colour; (d) after the save with `Auto` and with `None`, `manualColor` is still `#ff3b30`, and when `Manual` is chosen again the colour input shows `#ff3b30` before any click in it; saving stores the source `manual` and `backgroundColor` `#ff3b30`; (e) no source and no colour gives `none`; a colour and no source gives `manual`. A stored item whose `manualColor` is not a hex, or whose source is another word, is not a widget item.
- Verified by: E2E `dg-96` (g7); `test/widgetsService.test.js`, `test/widgetsStore.test.js`.

### AS-VLF-08 A filled link tile is readable in both themes
- Given: sixteen links with the source `manual` and the colours of § Live measurement 5, at 2×2 (name and host shown), both themes.
- When: the desk is drawn.
- Then: each tile's background is the solid colour `hsl()` of decision 4 for its hue and saturation and the theme's two tokens (compared with the value computed by `tileFillChannels` in the scenario, 1 level per channel allowed); no border, no shadow; the name is 4.5:1 or more against the fill and the host line, in `--color-text-on-fill`, 4.5:1 or more; the tiles of `#ffffff`, `#000000` and `#24292f` have a grey fill (saturation 0 or under 0.08 times the token). A table of colour, theme, fill and the two ratios is printed.
- Verified by: E2E `dg-96` (g8), `dg-67` and `dg-94` (their host contrast groups rewritten to this rule); `test/favoriteColor.test.js` (`tileFillChannels`: the sixteen colours, the grey threshold, a non-hex input throws).

### AS-VLF-09 The letter sits on a circle of the domain colour
- Given: links in `Letter` mode on eight domains that hash to the eight `FALLBACK_COLORS`, neutral, at the four sizes; the same links filled; a link whose icon fails to load; both themes.
- When: the desk is drawn.
- Then: `.favorite-letter` is a circle (the radius is half its box) of 28, 28, 32 and 40 px; on a neutral tile its background is the `hsl()` of decision 5 for the domain's colour, on a filled tile `--letter-fill`; the letter is 4.5:1 or more against its circle composited over the tile; the letter of the failed icon looks the same as a `Letter` link of that domain; the pending chip (`data-icon-check="pending"`) is still a 7 px rounded square of `--letter-fill`.
- Verified by: E2E `dg-96` (g9), `dg-79`, `dg-80` (rewritten to the new backdrop); `newtabSource` pins.

### AS-VLF-10 Weather tiles: a solid fill by the scale
- Given: a city and weather tiles whose values give every tone (`green`, `yellow`, `orange`, `red`, `purple`, `maroon`, rain steps 1 to 5), a tile with the tone `neutral`, a tile with no tone (loading, error), a stale tile, the retry states; sizes 1×1, 2×1, 1×2, 2×2; both themes.
- When: the desk is drawn; the pointer hovers a retry tile.
- Then: a toned tile has the solid token colour of decision 8 as its background (no `background-image`), no border, no shadow; every text of it and the glyph are 4.5:1 or more against the fill (the glyph 3:1 or more); a `neutral` or untoned tile looks like a neutral link tile (card colour, `--shadow-tile` in light), its city and secondary value in `--color-text-muted`; a stale tile has a dashed 1 px edge of `--color-border-control` (3:1 against its background and the page) and no hover edge; the retry tile shows the edge of decision 3 on hover in the ready state and none in cooldown; the texts, glyphs, rects and descriptions equal `RUN60_BASE` (1 px allowance for the lost border).
- Verified by: E2E `dg-96` (g10), `dg-54`, `dg-66`, `10-weather-grid-states` (rewritten); `test/weatherSource.test.js`.

### AS-VLF-11 Settings, Add and the hint tile
- Given: a desk with links, no city (the hint tile is shown); both themes; windows 1280×800 and 320×600.
- When: the desk is drawn; the pointer hovers Settings; Settings is pressed (edit mode on) and pressed again.
- Then: at rest Settings and Add have the background `--color-fill-quiet`, no border, no shadow, the icon 3:1 or more against the fill; the hint tile has the same fill and a dashed 1 px edge of `--color-border-control`, 3:1 against the fill and the page, its text 4.5:1; hover shows the edge and does not change the fill; with edit mode on the Settings tile's background is `--color-accent`, its icon and edge are `--color-on-accent` (the icon 3:1 or more against the accent), `aria-pressed` is `true`; pressed again, the tile returns to the resting look. The accessible names, the Tab order and what a press does equal `RUN60_BASE`.
- Verified by: E2E `dg-96` (g11), `dg-46` (rewritten: the tile groups by this scenario, the control groups unchanged).

### AS-VLF-12 The radius follows the cell and the corner is a squircle where supported
- Given: windows 1280×800 (cell 72), 500×800 (cell 64) and 320×600 (cell 56); a desk with a tile of each kind and size; the link dialog, the city modal, the Add menu, the suggestion list, the tooltip, the status chip.
- When: each is shown; a tile is dragged over a free cell in edit mode.
- Then: every tile of the grid has the computed radius 19, 17 and 15 px by cell, the same for every tile size; the drop highlight 20, 18 and 16 px; the dialog cards 28 px; the Add menu and the suggestion list 20 px; fields, buttons, the segmented control and the tooltip 14 px; the status chip 20 px. When `CSS.supports("corner-shape", "squircle")` is true in the page, the computed `corner-shape` of the tiles, the drop highlight, the dialog cards and the popovers is `squircle` and of the controls `round`; when it is false, the scenario says so and checks the radii only. The scenario prints which branch ran.
- Verified by: E2E `dg-96` (g12), `dg-41`, `dg-42` (rewritten to the new radii); `test/designSystem.test.js`.

### AS-VLF-13 Nothing is clipped by the rounder corners
- Given: the link dialog (Add and Edit, every row shown), the delete confirmation, Edit weather, the city modal with a suggestion list and with an error, the wizard on each step, the Add menu on both levels; windows 1280×800, 500×800, 320×600 and 1280×600; the default browser font size and 150 %; both themes.
- When: each is opened and, where it scrolls, scrolled to both ends.
- Then: every text, control, focus ring and the sticky footer of a dialog lies inside the rounded shape of its card: no pixel of a control or of text is cut by a corner (the corner regions of a screenshot hold only the card colour or the page), the first and last row of a menu keep their hover fill inside the menu's shape, and the title and the footer buttons keep at least the card's padding from the corner arc. The geometry scenarios of `docs/layers-low-window.md`, `docs/modal-overlay-design.md` and `docs/typography-copy.md` stay green with their numbers re-read from the page.
- Verified by: E2E `dg-96` (g13) and the existing dialog geometry scenarios; design review (the corner regions, by eye, at each window).

### AS-VLF-14 The overlays keep their behaviour
- Given: `RUN60_BASE` and this build, the same seeds.
- When: the dialog, menu, wizard, city modal, tooltip and status scenarios run.
- Then: texts, Tab order, focus return, Escape order, validation, the sizes of controls (40 px), the dialog width and every behaviour equal `RUN60_BASE`; the only differences are colours, radii and the two rows of decision 6.
- Verified by: the existing E2E scenarios (functional groups unchanged); `test/vocabulary.test.js`.

### AS-VLF-15 First run and the empty grid
- Given: (a) a fresh install; the wizard finished with every starter link checked; (b) a grid with only Settings and Add.
- When: the desk is drawn, both themes.
- Then: (a) every starter link is stored with the source `none` and no `manualColor`, and is drawn as a neutral tile; the weather tiles follow AS-VLF-10; the island layout equals `RUN60_BASE`; (b) the two system tiles follow AS-VLF-11 and stand where they stand on `RUN60_BASE`.
- Verified by: E2E `dg-96` (g14); `test/onboardingStarters.test.js`.

### AS-VLF-16 A large grid and the geometry of the grid
- Given: 200 links (a mix of sizes, half of them filled), 4 weather tiles, the system tiles; windows 1280×800 and 320×600.
- When: the desk is drawn and scrolled to the end; a tile is dragged; a link is added.
- Then: the cell, gap and padding, the position and size of every tile, the scroll height and the drop target equal `RUN60_BASE` for the same seed; every tile is drawn by the rules above (sampled: the first, the last and ten between); the new link is revealed as on `RUN60_BASE` with the just-added ring in `--focus-ring`, ending on the tile's resting look.
- Verified by: E2E `dg-96` (g15); the existing layout and drag scenarios.

### AS-VLF-17 Forced colors
- Given: `page.emulateMedia({ forcedColors: "active" })`; a desk with a tile of each kind, neutral and filled.
- When: the desk is drawn; a tile is hovered and focused.
- Then: every tile shows a visible edge in a system colour in the resting state (the transparent outline of decision 3), the focus ring is visible, text and icons use system colours; no tile is invisible against the page (a screenshot of each tile differs from the page along its edge).
- Verified by: E2E `dg-96` (g16).

### AS-VLF-18 Quick and repeated actions
- Given: the link dialog; a desk in edit mode.
- When: the three options of `Color` are clicked in quick succession and with held arrow keys; Save is double-clicked; Settings is double-clicked.
- Then: the dialog always shows the rows of the checked option and no other; one item is stored with the last choice; edit mode ends in the state two presses give and the Settings tile's look matches `aria-pressed`.
- Verified by: E2E `dg-96` (g17).

### AS-VLF-19 Documents
- Given: the merged run.
- Then: `docs/design-system.md` gives the token values, the tile rows and the radius table of this spec; `docs/border-contrast.md` carries the superseded note of decision 9 and names this spec; `CHANGELOG.md` has the entry under `[Unreleased]`; the reference files give the stored fields of decision 7 and the tile attributes of decisions 4 and 5; no document says a tile has a border in the resting state.
- Verified by: unit doc pins; design review.

## Review focus

- Scenarios and states: the three sources and the remembered colour (AS-VLF-07), above all `Manual` to `Auto` to `Manual` across a save and the auto sampling that follows it; the rows that appear and go in the dialog at 320×600 and at 150 %; the pressed Settings tile across edit mode on and off; a stale or retry weather tile next to a toned one.
- Visual and layout: the corners (AS-VLF-13) in the low window with the sticky footer, the Add menu's first and last row, the icon button inside a field; a neutral tile on the page in the dark theme (told apart by lightness only); the edge on the darkest and lightest fills; the letter circle at 28 px.
- Accessibility and texts: the deliberate 1.4.11 exception (decision 9) and whether hover, focus and edit mode really give 3:1 by pixels; forced colors; the hint line's wording and contrast; names of the new row and input.

## Accepted exceptions

1. **Tiles have no 3:1 boundary in the resting state** (card against page 1.13 and 1.17, quiet fill 1.11 and 1.08). Kier's decision 2: the reference language has no card borders; the edge is 3:1 on hover, focus and in edit mode, and every tile holds content that is 3:1 or more. WCAG 1.4.11 is knowingly not met for the resting boundary of a tile.
2. **Black, white and grey give the same grey fill; a picked colour is not painted as picked.** Ruling 3; the hint line says so.
3. **Between this run and run №61 the page mixes the new colours and shapes with the system font, and between stage 1 and stage 2 rounder dialogs hold today's controls.** Kier's decision 13 (three stages); no user sees an unreleased state (no-users policy).
4. **The README and store screenshots show the old look until the end of stage 3.** Kier's decision 15.
5. **Adjacent steps of a weather scale differ little in the soft fills** (for example `--tone-red` and `--tone-maroon`). The value and the description carry the meaning; tone is a second cue.
6. **The dialog changes height when `Auto` or `Manual` is chosen** (the hint line, the `Manual color` row). Ruling 6; the `Custom icon` row does the same today.

## Non-goals

- The font, the page glow and grain, the icon stroke token, the test that forbids raw values in all CSS, the rewrite of `docs/design-system.md`, the row in the "read before work" table: run №61.
- Capsule buttons, the new segmented track, the two-tone title, the sample page of components, the review lens: stage 2. The texture in special moments and new primitives, retaking screenshots: stage 3.
- A switch of the theme by the person (idea 6); the dark tokens still follow `prefers-color-scheme`.
- A separate stroke colour for a tile (idea 4, withdrawn), text alignment (idea 1), emoji (idea 2), image upload (idea 3).
- Any change of the grid geometry, of what a tile draws by size, of weather data or tone ranges, of dialog texts other than the `Color` rows.
- Migration of stored colours: an item stored with `auto` or `manual` stays valid and is painted by the new rule.
