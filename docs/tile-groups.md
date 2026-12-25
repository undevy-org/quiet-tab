# One look for the three groups of tiles

## Status

`implemented`

Run №77 (`tile-groups`), idea 17. Links, weather and system tiles become one family: every tile is a raised card, and a tile with a fill of its own casts a shadow of its own colour.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change: no field, no key, no version.

Amends:
- `docs/visual-language-foundation.md`: decisions of Kier 4 (a toned weather tile had no shadow) and 6 (system tiles quieter than links); decisions 1 (`--color-fill-quiet`), 2, 4, 8, 9 and 13; the look named in AS-VLF-03, 08, 10 and 11; Accepted exception 1 (its numbers).
- `docs/app-settings.md` decision 1: the look of the three system tiles.
- `docs/visual-language-font-glow.md` decision 11, Ruling 10, Accepted exception 8 and AS-VLG-16: the colour of the edge of the hint tile and its margin.
- `docs/visual-language-controls.md` decision 9: "the filled tiles (none)", they have a shadow now.
- `docs/border-contrast.md` AS-CT-04: the token of the dashed edge of the hint tile.
- `docs/design-system.md`: the tables of tokens, principle 2 and every paragraph that names the fill, the edge or the missing shadow of a tile; `docs/design-system-sample.html` is built again with it. Both change in this run.

Related: `docs/design-system.md`, `docs/app-theme.md` (the theme of the page), `docs/size-for-all.md` (the picture in its dialog), `docs/link-dialog-validation.md` (the ring of a new link); code: `src/design-tokens.css`, `src/newtab.css`.

Visual reference, in the private notes: `superpowers/mockups/2026-12-24-tile-groups/`. Kier approved `values.md`, `final.css` and the twenty frames of `final/` on 2026-12-24. The values are carried over without a change, with one departure that Kier chose later: the edge of the hint tile (K5, AS-TG-13). The frames were taken before runs №73, №75 and №76: they are right about colours, surfaces and shadows, and not about where the text of a tile stands or how many buttons the panel of edit mode has.

## Problem

In the light theme a link is a white card with a shadow, a system tile is a grey patch with no shadow that looks pressed in, and a weather tile is a flat strong colour. In the dark theme the system tiles almost merge with the page, and the weather is louder than the links. Side by side they read as three different designs.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-24 | All the recommendations of the sketch session, and in the dark theme both things bothered him: the system tiles merge with the page, and the weather is louder than the links (translated: "everything by the recommendations, in the dark one both"). | decisions 1, 2 |
| K2 | 2026-12-24 | The weather: the softer tones with a shadow of their own colour (variant "2"). | decisions 2, 3 |
| K3 | 2026-12-24 | The system tiles: the same card as a link (translated: "We take С1"). | decision 1 |
| K4 | 2026-12-24 | "Yes" to the final frames, the table of values and `final.css`. | all, AS-TG-13 |
| K5 | 2026-12-25 | Q-34, answered with the picture `hint-edge.png` seen (translated: "Yes, all seven", to the question "Do we take all seven recommendations?"). The dashed edge of the hint tile takes `--tile-edge`, the colour of every other edge of a tile, instead of `--color-border-control`. This departs from `values.md`, which leaves that edge as it was: the approved shadow darkens the page around it, and in the light theme the old colour falls to 2.57:1 against the page, under the 3:1 of this project. With `--tile-edge` it is 3.00 or more, the edge of a white link on hover has the same number. | decision 1, AS-TG-05, AS-TG-13 |
| K6 | 2026-12-25 | Asked with the picture `edge-60-64.png` seen (translated: "Do we make the edge of the tiles a little darker?" "Yes, 64%"). `--tile-edge` is `--color-text` at 64 % instead of 60 %, in both themes and for every edge that uses it. At 60 % the edge fell to 2.83:1 against the page in the light theme (the final design review, finding S3-01), so the 3.00 named in K5 did not hold in wide windows; keeping 60 % as an accepted exception was the other choice. | decision 1, AS-TG-05, AS-TG-06, AS-TG-13 |

**Ruling** (chosen by the author, not said by Kier; the approved look is the same either way):
- R1. The shadow of a tile's own colour is computed in CSS from the fill (`oklch(from …)`), not written down as values. A link can have any hue, so a list of values would need a computation in JavaScript for links and 22 more tokens for the weather. Cost if wrong: one block of CSS.
- R2. No `minimum_chrome_version`. Relative colours came with Chrome 119; an older one keeps the grey shadow of a white card under a coloured tile, and nothing else is different there. Cost if wrong: one line in the manifest.
- R3. A new token `--color-surface-tile` holds the card of a tile. `--color-surface` stays as it is, because dialogs, menus and fields use it, and in the dark theme only the tile gets lighter.
- R4. `--color-fill-quiet` is removed: after this run nothing uses it.
- R5. In the dark theme the shadow of a coloured tile is there with an opacity of 0. It draws nothing. A `none` would need a second copy of the rule for each of the three dark lists.
- R6. A coloured link that has just been added shows the ring over its resting shadow, as a white one does. Before, a coloured tile had no shadow, so its ring stood alone.
- R7. The component `.tag`, drawn ahead and used by nothing yet, takes three weather tones and gets softer with them.

## Terms

- **Neutral tile**: a link without a colour, a system tile (`Edit grid`, `Add`, `Settings`), a weather tile without a tone or with the tone `neutral` (waiting, an error, nothing to say), and the hint tile `Set a city`.
- **Coloured tile**: a link with a colour (`Auto` or `Manual`), and a weather tile with one of the eleven tones.
- **The card**: the background of a neutral tile.
- **The fill**: the background of a coloured tile.

## Decisions

1. **Every neutral tile is one card.** `--color-surface-tile`: `#ffffff` in the light theme, `#2d2a23` in the dark one. In the light theme it has `--shadow-tile`, in the dark one no shadow. It holds for all four sizes and for all four kinds of a neutral tile.

   | Tile | Light, before → now | Dark, before → now |
   |---|---|---|
   | Link without a colour | `#ffffff` with `--shadow-tile`, no change | `#25221d` → `#2d2a23` |
   | System tile | `#e8e5df`, no shadow → `#ffffff` with `--shadow-tile` | `#1e1b17` → `#2d2a23` |
   | `Edit grid` while edit mode is on | the accent, no shadow → the accent with `--shadow-tile` | the accent, no change |
   | Weather without a tone | `#ffffff` with `--shadow-tile`, no change | `#25221d` → `#2d2a23` |
   | Hint tile | `#e8e5df`, no shadow → `#ffffff` with `--shadow-tile`, a dashed edge in `--tile-edge` | `#1e1b17` → `#2d2a23`, the same edge |

   Dialogs, menus, fields and the chip keep `--color-surface`.

2. **The tones of the weather are softer.**

   | Tone | Light, before → now | Dark, before → now |
   |---|---|---|
   | `green` | `#cfeccd` → `#ddf1da` | `#26402a` → `#22331f` |
   | `yellow` | `#f8e9a6` → `#fbefbc` | `#4a4018` → `#3a331a` |
   | `orange` | `#fbd7b0` → `#fde5c8` | `#4d3218` → `#3c2b1a` |
   | `red` | `#f9c9c4` → `#fbdcd8` | `#522622` → `#3e2522` |
   | `purple` | `#e4d3f5` → `#ede1f9` | `#3b2a52` → `#30263d` |
   | `maroon` | `#e3b4ba` → `#efcacf` | `#5c1f29` → `#45212a` |
   | `rain-1` | `#e3edfc` → `#eef4fe` | `#1b2940` → `#1d2838` |
   | `rain-2` | `#cfe0fa` → `#dfeafc` | `#1f3354` → `#202e47` |
   | `rain-3` | `#bcd3f7` → `#cfe0fa` | `#213a63` → `#223454` |
   | `rain-4` | `#a8c5f4` → `#bfd5f7` | `#264476` → `#253a60` |
   | `rain-5` | `#93b7f0` → `#adc9f5` | `#2a4d85` → `#28406c` |

   Which value gives which tone does not change.

3. **A coloured tile casts a shadow of its own colour, in the light theme.** Two layers with the offsets and the blur of `--shadow-tile`:

   ```css
   0 1px 2px oklch(from <fill> 0.55 calc(c * 1.6) h / 0.16),
   0 6px 18px oklch(from <fill> 0.6 calc(c * 1.6) h / 0.22)
   ```

   - The fill of a coloured link does not change. A black, white or grey colour gives a grey fill, and so a grey shadow.
   - The shadow follows the fill: when the colour of a link is changed, or an `Auto` colour is read from the icon after the tile is drawn, or the weather gets another tone, both change together.
   - In the dark theme nothing is drawn (R5).
   - In Chrome before 119 the layers are those of `--shadow-tile` (R2). So the coloured layers stand inside `@supports (color: oklch(from red l c h))`, and no `oklch(from …)` is declared outside it. Such a Chrome does not drop a token with a value it does not know: every `box-shadow` that reads the token becomes `none`, and the tile would lose its shadow and a new link its ring.

4. **What does not change:** the radius and its corner, the sizes and the places, the fonts, the icons and their colour, the accent, the focus ring, the edge on hover and in edit mode, the width and the dashes of the edge of the hint tile, the edge of a stale weather tile, the look of a retry tile, every text and every accessible name. Hover does not change a fill or a shadow.

5. **A link that has just been added** keeps its ring of 3px for 2 seconds. The ring is drawn together with the resting shadow of its tile: grey for a white link, of its own colour for a coloured one, none in the dark theme. When the ring has faded, the tile is at rest with no jump. With `prefers-reduced-motion: reduce` the ring stands still for the same 2 seconds, over the same shadow.

6. **The theme.** All of it follows the theme of the page (`docs/app-theme.md`): the one of the system, or the one chosen in the settings against it. A change of the theme changes the open page at once.

7. **Forced colors.** Nothing new: the system paints the tiles and drops the shadows, and the edges are what they were.

8. **The picture in `Size for all…`** (`docs/size-for-all.md` decision 4) shows tiles as they look on the grid, so its links, weather and hint tile get the same cards, fills and shadows with no work of its own. A shadow that reaches the frame is cut by it, as before.

9. **The tokens.** New: `--color-surface-tile`; `--tile-shade`, the strength of the shadow of a coloured tile, `1` in the light theme and `0` in the dark one. Gone: `--color-fill-quiet`. Changed: the eleven `--tone-*`. The layers of decision 3 are declared in `src/design-tokens.css` too, on the tile and not on `:root`, because a token of `:root` cannot read the fill of a tile, and inside `@supports` (decision 3). No other sheet gets a colour or a shadow of its own.

10. **The package.** This run adds no file and is expected to add up to 2000 bytes (AS-TG-16). The limit of the package (300 000) stays while the package fits; if the merged head does not fit, the run raises it to 340 000 (Kier, 2026-12-25) and cuts neither code nor texts for it.

## Texts

None is added or changed.

## Contrast

Computed from the tokens, without the glow and the grain of the page, except where the table says "on the screen".

| What | Light | Dark | Needed |
|---|---|---|---|
| Name, value, icon of a system tile on the card | 18.55 | 12.81 | 4.5 |
| Host and city on the card (`--color-text-muted`) | 6.53 | 5.66 | 4.5 |
| Value, text and glyph on the tones | 11.00 to 16.79 | 9.21 to 13.30 | 4.5 |
| Edge on hover and in edit mode, against the card and the tones | 4.50 or more | 4.82 or more | 3 |
| The same edge against the page, no shadow | 4.94 or more | 7.89 or more | 3 |
| The same edge against the page 1px outside, with the glow, the grain and the shadow, on the screen | 3.28 or more | 5.45 or more | 3 |
| Dashed edge of the hint tile, on the screen, against the card and the page with the shadow, the worst cell | 5.57 and 3.25 | 6.18 and 5.60 | 3 |
| Text on `.tag`, the worst fill | 14.43 | 12.04 | 4.5 |
| The card against the page | 1.13 | 1.30 | an exception, see below |
| The tones against the page | 1.02 to 1.50 | 1.25 to 1.80 | an exception, see below |

## Measured

Chromium, 2026-12-25, a prototype of this spec on `main` `7afe141` (runs №73, №75 and №76 in it), against the approved `final.css` put over the same `main`. The prototype is `prototype.patch` in the notes, `superpowers/mockups/2026-12-25-tile-groups-main/`; the pixel comparison was made with the old edge of the hint tile, the only difference since.

- The ten approved views (grid, edit mode, all tones, hover, focus, empty grid, narrow window, stale, error, hint), both themes, at double density: eight are the same to the last pixel (the hint tile with its old edge among them). In the grid and in edit mode only the images of two site icons differ, which come from the network; every card, fill and shadow is the same.
- `Size for all…`, four sizes, both themes: `final.css` was written for the grid and does not reach the picture; the prototype gives the tiles of the picture the look they have on the grid.
- Theme against system: a chosen Dark under a light system gives the very values of the dark system, and a chosen Light under a dark one those of the light system.
- A new link, white and coloured, both themes, with and without motion: the ring is there in all eight cases, with the shadow of decision 5 under it.
- Forced colors, four combinations of theme and system: no shadow, the fill of the system.
- The edge of the hint tile: with `--color-border-control` 2.57 to 2.75 against the page next to it in the light theme (below, where the shadow is strongest); before this run it was 3.05 or more. With `--tile-edge` at 60 % it held in every cell of three windows (1280×800, 500×800, 320×600; 237 cells), 3.00 at the lowest, but not in wider ones, see the next line. A stale or a hovered white tile had the same edge on the same shadow already on `main`.
- The edge at 64 % (K6), measured on the branch on 2026-12-25 beside links of a strong colour, at rest and on hover, scrolled in steps of 8px, in ten windows from 320×600 to 3864×2160 in the light theme and seven of them in the dark one. The worst is the bottom side of a tile at the top left corner, over the blue glow, while the hint `Set a city` is open: 3.25 in the light theme (2.83 with 60 %; 3864×2160, 1×1, scrolled by 40px). The larger sizes of the hint tile hold 3.34 (2×1, 2×2) and 3.33 (1×2), a white link on hover 3.32 and in edit mode 3.28. In the dark theme the worst is at the bottom right corner: 5.60 for the hint tile, 5.63 for a weather tile (`rain-1`) on hover and 5.45 in edit mode, where the tile is tilted and the pixel 1px outside takes in a little of its own smoothed edge. A shadow of the neighbours, the tooltip and a page margin of 16px each lower the number a little, which is why the windows of the first measurement did not show it.
- The focus ring beside a coloured tile: the shadow of the next tile lies over it and tints it by 10 levels of 255 (`#1f1815` for `#15130f`); an upper bound over all hues, both layers at full strength, leaves 7:1 against the page.
- `Edit link` over the grid in the dark theme: the card of the dialog stands clear of the lighter tiles behind the backdrop.
- All 113 E2E scenarios on the prototype (with the old edge of the hint tile): 11 have a red check, listed in "Affected earlier scenarios"; 102 are green as they are.
- The package: 280 218 bytes against 280 074, plus 144.

Not checked: Kier's own Chrome and screen; a Chrome before 119 (read from the code, not run).

## Acceptance scenarios

Unless said otherwise: 1280×800, the default font, a city is stored, both themes. "The shadow of a white card" is the two layers of `--shadow-tile`: `0 1px 2px rgb(60 50 30 / 8%)`, `0 6px 18px rgb(60 50 30 / 10%)`. "No shadow" is met by `none` or by layers that all have an opacity of 0. The expected values are the literals of this spec, not values read from the stylesheet.

**How a coloured shadow is compared.** The fill is the computed `background-color` of the tile. Each layer is computed from it by the formula of decision 3 and compared with the computed `box-shadow` in OKLab: lightness, a and b within 0.005, the opacity within 0.005; the offsets and the blur exactly. The hue is not compared by itself: the browser gives the fill rounded to 8 bits, which moves the hue of a pale colour by a little over 2 degrees and hardly moves a and b, and a grey has no hue.

**How an edge is measured against the page.** At scale 1, for each of the four sides of a tile: the page is the mean relative luminance of the twelve pixels in the row or column 1px outside the border box, at the middle of the side; the edge is `--tile-edge` composited over the fill of the tile (computed, because a dashed line has gaps); the ratio is rounded to two decimals. Against the fill the same computed colour is used. In edit mode the jiggle is stopped at its start. The pressed `Edit grid` is not measured: its edge is `--color-on-accent`, as before.

### AS-TG-01 Neutral tiles are one card
- Given: links without a colour at 1×1, 2×1, 1×2 and 2×2, the three system tiles, a weather tile that waits for its data and one with an error; then a fresh install with only its default tiles.
- When: the grid is drawn, the pointer is away from it.
- Then: all of them have the background `#ffffff` in the light theme and `#2d2a23` in the dark one; in the light theme all have the shadow of a white card, in the dark one no shadow; no border; the icon of a system tile is `--color-text`.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-02 The weather tones
- Given: weather tiles with each of the eleven tones.
- When: the grid is drawn.
- Then: the background is the value of decision 2 for the theme; in the light theme the shadow has two layers with the offsets and the blur of decision 3, and the colour of each is the one computed from the fill by its formula; in the dark theme no shadow; no gradient, no border.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-03 Coloured links
- Given: links with the colours `#2fa84f`, `#e2b100`, `#f48024`, `#e50914`, `#0a66c2`, `#9146ff`, `#ffffff`, `#000000` and `#24292f`, at 1×1 and 2×2.
- When: the grid is drawn.
- Then: the fill is the same as on the build before this run; in the light theme the shadow is computed from it as in AS-TG-02, and for `#ffffff` and `#000000` it is a grey (a and b are 0); in the dark theme no shadow.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-04 Edit grid while edit mode is on
- Given: the grid of AS-TG-01.
- When: `Edit grid` is pressed, then pressed again.
- Then: in edit mode its background is `#f2ce3c`, its icon `#15130f`, and in the light theme it has the shadow of a white card, in the dark one no shadow; pressed again it is a card as in AS-TG-01; the other two system tiles stay cards all the time.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-05 The hint tile and stale weather
- Given: (a) no city, the hint tile is shown; (b) saved weather two hours old and no network, one tile with a tone and one without.
- When: the grid is drawn; the pointer rests on each; edit mode is turned on.
- Then: (a) the hint tile is a card with its shadow and the dashed 1px edge in `--tile-edge`, 3.00 or more against its card and against the page next to it with the glow, the grain and the shadow, on all four sides, in the top left and the bottom right cell of the window; (b) the toned one keeps its tone and its coloured shadow, the other is a card, and both have the dashed edge in `--tile-edge`. Hover and edit mode add no solid edge to them.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-06 Edges, focus and contrast
- Given: one tile of each kind, and all eleven tones.
- When: the pointer rests on a tile; Tab goes through the grid; edit mode is turned on.
- Then: hover and edit mode show the 1px edge at 3:1 or more against the fill and against the page next to it with the glow, the grain and the shadow, and change neither the fill nor the shadow; the focus ring has the width, the offset and the token of before and is 3:1 or more against the page (the shadow of a coloured tile next to it may lie over it, see Accepted exceptions); every text is 4.5:1 or more and every glyph 3:1 or more against its own fill; the order of the Tab stops is as before this run.
- Verified by: E2E `dg-112-tile-groups.mjs`; unit tests of the contrast of the tokens

### AS-TG-07 Nothing has moved
- Given: links and weather tiles of all sizes with names, addresses and the city; windows 1280×800, 500×800 and 320×600.
- When: the grid is drawn by the build before this run and by this one.
- Then: the boxes of all tiles, icons and texts, the radii, the fonts and the text colours are the same, in the resting state and in edit mode.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-08 A link that has just been added
- Given: motion allowed, then reduced; both themes; edit mode off, then on.
- When: a link without a colour is added; then one with `Manual` and `#2fa84f`.
- Then: the new tile has the ring of 3px in `--focus-ring`; in the light theme the two layers of its resting shadow are drawn with the ring from the first frame to the last (grey, and of its own colour), in the dark theme nothing but the ring is seen; after 2 seconds the ring is gone and the shadow is the resting one. In edit mode the tile keeps its jiggle. With reduced motion the ring does not fade, and is gone after the 2 seconds.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-09 The shadow follows the fill
- Given: the light theme; a link without a colour; a weather tile.
- When: (a) the link gets `Manual` and `#e50914` in `Edit link`, then `#0a66c2`, then `None`; (b) a link with `Auto` whose icon answers after the tile is drawn; (c) new weather data brings another tone, then no tone.
- Then: at each step the shadow is the one of the fill that is shown: computed from it, or the shadow of a white card; no step shows a new fill with the shadow of the old one.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-10 The theme chosen against the system
- Given: the grid with one tile of each kind; a light system, then a dark one.
- When: in the settings the other theme is chosen, then `System`; then the page is reloaded with the other theme chosen.
- Then: the cards, the fills and the shadows are those of the chosen theme, equal to the ones under a system of that theme; the change is seen without a reload; after the reload they are there from the first paint.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-11 The picture in `Size for all…`
- Given: links with and without a colour, weather with tones; then no city.
- When: the dialog is open and each of the four sizes is chosen.
- Then: each tile of the picture has the background and the shadow of its tile on the grid; without a city the hint tile of the picture is a card with its dashed edge.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-12 Forced colors
- Given: forced colors, a light and a dark system.
- When: the grid is drawn; edit mode is turned on; a link is added.
- Then: no tile has a shadow; every tile has an edge drawn by the system, a new one the solid outline of before.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-13 The approved files
- Given: the notes repository at the head of the run.
- When: `shasum -a 256 -c` is run on the list below, and the values of decisions 1 to 3 are compared with `values.md`.
- Then: every file is the approved one; every value of `values.md` stands in `src/design-tokens.css`, in the light list and in all three dark lists; the frames of the product agree with `final/` in colours, surfaces and shadows. **One departure, chosen by Kier (K5):** the dashed edge of the hint tile is `--tile-edge`, where `values.md` and `final.css` leave the edge as it was, `--color-border-control`, and the frames `10-hint-*` show it so. **A second one (K6):** the edge itself is 64 % of the text colour, the frames of hover and edit mode show it at 60 %. There is no other.

  ```
  439bee9acceeaac3200e1fe7b93672540ac459ac0c1fa7778c174f7645d71d26  superpowers/mockups/2026-12-24-tile-groups/values.md
  06688e71a2c82288499a638eccd1a5907cdfae52d387f53fe6cb239e3379001e  superpowers/mockups/2026-12-24-tile-groups/final.css
  701cdb40e7190726910157bdf13285b73f9a5e0079fc5fca641e2f7e906376bc  superpowers/mockups/2026-12-24-tile-groups/final/01-grid-dark.png
  9a6b9b3b9532616dc259cd7967744c1e3de5ad788357727ecd10e33368a7a0a9  superpowers/mockups/2026-12-24-tile-groups/final/01-grid-light.png
  81a6905610fb2f210d83b922553063acc1e558ffd232385d199c4227528d6f43  superpowers/mockups/2026-12-24-tile-groups/final/02-edit-dark.png
  eb1a7c747d61d73ba5fa737ecfcd0428f251e9438290e9ac8d55c98628692025  superpowers/mockups/2026-12-24-tile-groups/final/02-edit-light.png
  82a7507cfc864b77852779ea6b82fd6fd3c30b4d073310b3d9a9f91b8c02cd7e  superpowers/mockups/2026-12-24-tile-groups/final/03-tones-dark.png
  4b8140d733201e71ebdbf62507caee1754c598fbab1e4a9c6a66329ebb6e64e1  superpowers/mockups/2026-12-24-tile-groups/final/03-tones-light.png
  becf2cb8ff27542e9c8c55bc2d42bc284b65fb0414031eab2ad27f9fdb008cca  superpowers/mockups/2026-12-24-tile-groups/final/04-hover-dark.png
  e7574b5b5af2de9bdb3c8f7efa43d37d9eb1f105f7aaad86712d62b615be12b1  superpowers/mockups/2026-12-24-tile-groups/final/04-hover-light.png
  e645f4ad1785d74f1a7dc5740466e689ff4157b3986be1b4606ffe9a6348c959  superpowers/mockups/2026-12-24-tile-groups/final/05-focus-dark.png
  30a70aa42b91e2a666eaa9f78301d64fbed5fa529edfa5dec91fc6e09a61e0bd  superpowers/mockups/2026-12-24-tile-groups/final/05-focus-light.png
  0dbe1f7d6467a4b6d1f3ace509d5b18f5a894b4aac9484125d5f5fd83259d7a8  superpowers/mockups/2026-12-24-tile-groups/final/06-empty-dark.png
  a590382eae6bbee3980ded79f9a07002fd4b4c356e2e38bf3aa11a007846755e  superpowers/mockups/2026-12-24-tile-groups/final/06-empty-light.png
  808d6660c5b35200b1b90fec3e673d130e29158080e145bd73c8960278ad9032  superpowers/mockups/2026-12-24-tile-groups/final/07-narrow-dark.png
  ff989b4841fa9bf8b962ec088926abdef8c9a33c9d7011dd90d5bedc82a7d002  superpowers/mockups/2026-12-24-tile-groups/final/07-narrow-light.png
  bdc306452a3f48b5d1d72dc93e8e3f4feae2196926fab9cb87a7f8637c9bc08d  superpowers/mockups/2026-12-24-tile-groups/final/08-stale-dark.png
  bf2dd8d660e8089c89e052b8db705077104183c86616593510ddeedf32cdd09e  superpowers/mockups/2026-12-24-tile-groups/final/08-stale-light.png
  e05673a2fbc19ee3104f61ec6cbe14ea7b969a6f14214bd03b016992bf2ab812  superpowers/mockups/2026-12-24-tile-groups/final/09-error-dark.png
  4a3d125485db60f7a902d9afe9478a765abe2952bac2a28314759d5022354c46  superpowers/mockups/2026-12-24-tile-groups/final/09-error-light.png
  5430b8dfd1f6a4054f6c2ad53a76acceb08edcc00398aa846d28d478c15c5247  superpowers/mockups/2026-12-24-tile-groups/final/10-hint-dark.png
  1f87ee94d2d78a6b060d0790d37bec5f9d3b49c7ffa277b4f28bda290d0e4d69  superpowers/mockups/2026-12-24-tile-groups/final/10-hint-light.png
  ```
- Verified by: unit test of the token values; the hashes and the frames by the independent check of the run

### AS-TG-14 A Chrome without relative colours
- Given: the stylesheets.
- When: the `@supports` block of decision 3 is left out, as a Chrome before 119 leaves it out.
- Then: a coloured tile has its fill and the shadow of a white card in the light theme, none in the dark one; a new coloured link has its ring. In the sheets no `oklch(from …)` stands outside `@supports (color: oklch(from red l c h))`.
- Verified by: E2E `dg-112-tile-groups.mjs` (the block is removed from the loaded sheet); a unit test of `src/*.css` for the last sentence

### AS-TG-15 A full grid
- Given: 200 coloured links and the four weather tiles.
- When: the page is opened, scrolled to its end, and edit mode is turned on.
- Then: every tile has its own shadow, nothing scrolls sideways, and there is no error in the console.
- Verified by: E2E `dg-112-tile-groups.mjs`

### AS-TG-16 The package
- Given: the merged head.
- When: the package is built.
- Then: it has the same files as that of the `main` last merged into the branch, and it is within the limit of `test/buildZip.test.js`. A growth of up to 2000 bytes is expected; more is reported with its reason and is not a failure.
- Verified by: `test/buildZip.test.js` for the limit; the size against `main` by the independent check

## Affected earlier scenarios

The full suite was run on the prototype, so this is the measured list, not a search. Every other scenario passed as it is. That run still had the old edge of the hint tile; with the edge of K5 every scenario that reads the look of the hint tile was run again (18 files), and the list holds their result.

| Scenario | Groups | What it holds that this run changes |
|---|---|---|
| `dg-96-visual-language-foundation.mjs` | g1, g3, g5, g8, g9, g10, g11, g15, g17 | values of the tokens, the card, the tones, no shadow on coloured tiles, the quiet fill of system and hint tiles, the ring alone on a coloured new tile, the exact colour of the focus ring |
| | g13 | the corner of a dialog is read against what lies behind it; one pixel of a tile met the colour of the card by chance (red once, green on a repeat) |
| `dg-100-visual-language-moments.mjs` | g5, g7, g14 | the page equal to an old build; g14 reads the glow at the edge of the empty grid (5.04 levels off, 4 allowed; the cause was not looked for) |
| `dg-108-app-theme.mjs` | g1, g7, g8, g9, g10, g11, g12, g18 | the dark colour of a tile, and its shadow with motion |
| `dg-46-control-border-contrast.mjs` | AS-CT-02, AS-CT-04, AS-CT-05 | the quiet fill and no shadow of system tiles; the colour of the edge of the hint tile |
| `dg-94-tile-text-options.mjs` | g1, g10 | the grid equal to an old build, pixel by pixel |
| `dg-110-tile-text-align.mjs` | g1 | the grid equal to the base, pixel by pixel |
| `dg-98b-visual-language-controls.mjs` | g15 | no shadow on a coloured tile, its ring alone, the dark card equal to an old build |
| `dg-89-typography-copy.mjs` | AS-TYP-06 | the hint tile equal to the base, pixel by pixel |
| `dg-103-visual-style-fill.mjs` | g1 | fill and shadow of all tiles equal to an old build |
| `dg-97b-visual-language-font-glow.mjs` | g12 | the hint tile equal to the base, and the colour of its edge in every cell |
| `dg-102-emoji-icon.mjs` | g19 | the weather tiles equal to an old build |

A changed expectation takes the number of this spec and is not weakened. One is made wider on purpose: the pixel of the focus ring beside a coloured tile (Accepted exceptions).

## Review focus

- **Scenarios and states:** the ring of a new coloured link while it fades and in edit mode; an `Auto` colour that comes late; a weather tile that goes from waiting to a tone to an error; the theme changed while the page is open.
- **Visual and layout:** the three groups side by side in both themes; the pale tones (`yellow`, `rain-1`) on the light page and over its yellow glow; coloured shadows where tiles stand close; the pressed `Edit grid` in both themes; the picture in `Size for all…`, with shadows at its frame.
- **Accessibility and texts:** the edge at 3:1 on the new fills; the muted text on the lighter dark card; the hint tile, which must still read as an offer and not as one more link, and whose edge has the smallest margin of the page (3.25 in the top left corner).

## Accepted exceptions

- **A tile has no 3:1 boundary at rest.** The card against the page is 1.13 in the light theme and 1.30 in the dark one, the palest tones (`yellow`, `rain-1`) are 1.02 in the light theme. It is the exception of `docs/visual-language-foundation.md` (Accepted exception 1, decision 2 of Kier) with new numbers, and Kier approved the frames with these tones. In the light theme the shadow draws the tile; the content is 4.5:1; the edge is 3:1 on hover, in focus and in edit mode.
- **The shadow of a coloured tile lies over the focus ring of the tile next to it** and tints it a little. The ring keeps at least 7:1 against the page. The approved frames show it, and lifting the focused tile over its neighbours would be one more layer for no visible gain.
- **The system tiles are no longer quieter than the links** (K3). What tells them apart is a plain icon with no name and their place together.
- **`rain-3` in the light theme is the old `rain-2`.** The scale is moved, and the steps stay in order.
- **The dark theme has no shadows,** also under coloured tiles: there lightness shows height.
- **In Chrome before 119 a coloured tile has a grey shadow** (R2).
- **The pictures of the store, the promo tiles and the pictures of the README show the old look** until run №79.

## Non-goals

- New pictures for the store, new promo tiles and new pictures of the README: run №79 takes them once for this run and the new icon.
- A setting for the look of the system tiles.
- Another fill for coloured links, or another rule for which weather gets which tone.
- The surfaces of dialogs, menus, fields and the chip.
- A shadow in the dark theme; a change of the shadow on hover or while a tile is dragged.
- The first-run wizard and the rows of its starter links.
