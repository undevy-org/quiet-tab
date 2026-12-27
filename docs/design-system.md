# Quiet Tab design system

This document is the public source of truth for the visual language of the new tab page: the principles, every design token of
`src/design-tokens.css` in both themes, the font, the tiles, the focus rules, the page layers, the icons and the components of the
dialogs. Where a number here and the stylesheet disagree, the stylesheet is right and this document is the bug; the unit test
`test/designSystem.test.js` fails when a custom property of the tokens file is not named below.

Every component below is drawn in both themes, with its states, on a generated page: `docs/design-system-sample.html`. Rebuild it with `node scripts/build-sample-page.mjs` after a change of a stylesheet, of `src/icons.js`, `src/windowShell.js` or another `src/` file the generator reads (`test/designSampleSource.test.js` fails on a stale page), and after a change of the markup of a builder in `src/newtab.js`: that markup is copied into the generator, so it is edited there by hand, and no test sees a miss.

**Status:** implemented. Phase 1 (controls and surfaces, merge `ea00c29`), Phase 2 (grid, tiles, page chrome, PR #2), run 60
(`docs/visual-language-foundation.md`: warm colours, soft fills, edges, radii by role) and run 61 (`docs/visual-language-font-glow.md`:
the vendored font Onest, the page glow and grain, the icon stroke token, the token-only test, and this rewrite) and run 62
(`docs/visual-language-controls.md`: capsule buttons, the capsule track with a thumb, the chips of the `On tile` row, the two-tone title, all restyled by `docs/visual-style-fill.md`,
the hoverable tooltip, the softer tile shadow). The scenarios of Phase 1 and Phase 2 keep their numbers as history in
[Archive](#archive-phase-1-and-phase-2).

## The language and its principles

The look is quiet and warm. Surfaces are told apart by fill, not by lines; a tile has no border at rest; text is one family (Onest) at a
few sizes; one weak glow of colour sits in two opposite corners of the page and the centre stays calm.

1. **Tokens only.** A colour, a radius, a shadow, a font family and an icon stroke are written once, in `src/design-tokens.css`.
   Every other stylesheet uses `var(--...)`. `test/tokenOnly.test.js` fails on a raw value (see [Adding new UI](#adding-new-ui)).
2. **Fill before line.** A tile is told from the page by its fill (and, for every tile in the light theme, a soft shadow), and a control by
   its own (`docs/visual-style-fill.md`): a line at rest stays on a few controls, listed here. In the dark theme lightness shows elevation and a tile has
   no shadow. A line is the exception: a text field, the colour field and the two buttons and the circles of the `Manual color` row, the check box of a starter row and of a folder of a bookmarks file, the pictures of the theme choice, `Reset grid`, the standing edge of the hint tile and of a stale weather tile, the edge of a tile on hover and in edit mode.
3. **Two kinds of line.** `--color-border` is the quiet decorative line; `--color-border-control` marks a control whose edge is its main sign (see Two border roles) and holds 3:1. With
   `prefers-contrast: more` it marks the filled controls too.
4. **Radius follows the role,** and for a tile it follows the cell.
5. **One control height in overlays:** every interactive control in a dialog, the city modal, the Add menu and the suggestion list is
   `--control-height` (40px) tall; nested controls (the clear button of a field) may be smaller and are centred in it.
   The [window with steps](#the-window-with-steps-window) is the exception: it has sizes of its own (buttons from 44px, rows from 48px, the rows of folders from 42px, a 36px arrow and close button).
6. **Two focus modes.** A tile on the grid has a solid 3px `--focus-ring` outline; an overlay control has a 2px
   `--focus-overlay-ring` box shadow; a button also takes the soft fill, a text field and the city field keep the fill they have at rest.
   `Tidy up`, `Size for all…` and the switch `Grid lines` in the edit-mode panel and `Undo` in the strip take the 2px `--focus-overlay-ring` too (`.grid-bar :is(.button, .chip):focus-visible`), not the 3px outline.
7. **Text stays readable on the glow.** The glow and the grain are weak by rule (a ceiling on the grain), and every text and edge ratio
   is measured on the glowing page, not on the flat colour (`docs/visual-language-font-glow.md` AS-VLG-12).
8. **Nothing is requested for the look.** The font is in the package, the grain is an inline image, no stylesheet has a remote address.
   No build step: stylesheets are linked from `newtab.html` in dependency order.
9. **Yellow is rare.** Yellow (`--color-accent`, `#f2ce3c`) stands in three places only: the first-run wizard (its two main buttons and the active pills of its strip), the
   pressed Edit grid tile while edit mode is on, and, drawn ahead with no consumer yet, the pressed icon of `.icon-bar` and the `.counter` pill. It is never the main button of
   another dialog, never a form field, a focus ring or a text colour, and never a status (a status is a tone: green, orange, red). The bright wallpaper of a moment is the same
   hues at full colour and stands behind three screens only (see [Page texture](#page-texture)).

## Stylesheet map

| File | Contents |
|------|----------|
| `design-tokens.css` | The `@font-face` rules of Onest and every token (colour, text, spacing, radius, shadow, focus, stroke, page texture); light and dark (the dark list stands three times, see Colour values) |
| `controls.css` | Buttons (capsules), inputs, the segmented track and its thumb, the chip group, icon-button, city-field, colour input, list and menu rows |
| `surfaces.css` | Modal shells, backdrops, popovers (Add menu, suggestions), the first-run wizard, the two-tone title, the busy cursor, the description of the city window, focus rings scoped to `.desktop-dialog` / `.city-modal` |
| `windows.css` | The window with steps (`.window`) and the parts of its screens; linked after `surfaces.css`, before `newtab.css` |
| `newtab.css` | The grid, tiles, weather presentation, the tooltip and its bridge strip, page chrome, the page layers (`html::before`, `html::after`) and the wallpaper layers of a moment (`body::before`, `body::after`), icons |
| `fonts/` | `onest-latin.woff2`, `onest-latin-ext.woff2`, `onest-cyrillic.woff2`, `onest-cyrillic-ext.woff2` and `OFL.txt` |

Load order in `newtab.html`: `themeBoot.js` (it sets a chosen theme before the first drawing), then tokens, controls, surfaces, windows, newtab (the styles are pinned by `test/designSystem.test.js`, the place of `themeBoot.js` by `test/theme.test.js`). The page also preloads
`fonts/onest-latin.woff2` from the package.

## Tokens

### Colour roles

Semantic names are canonical. The legacy aliases (`--bg`, `--panel`, `--text`, `--muted`, `--border`, `--border-control`, `--primary`,
`--primary-hover`, `--primary-contrast`, `--danger`, `--soft-fill`, `--soft-fill-strong`) stay defined in `design-tokens.css` and map to the
semantic names; old rules use them, new rules use the semantic names.

| Token | Role |
|-------|------|
| `--color-bg` | Page background (alias `--bg`) |
| `--color-surface` | Panels, modals, inputs (alias `--panel`) |
| `--color-text` | Primary text (alias `--text`) |
| `--color-text-muted` | Labels, secondary copy, field placeholder (alias `--muted`) |
| `--color-border` | Decorative separators and surface borders (alias `--border`) |
| `--color-border-control` | Boundary of a field one types in (text field, colour field), of the Copy and picker buttons and the circles of the `Manual color` row, of the checkbox of a starter row and of a folder row, of a theme picture that is not chosen, and of the `Reset grid` button on the unreadable-grid screen; with `prefers-contrast: more` also of every filled control (`--control-edge`). Alias `--border-control` |
| `--control-edge` | The 1px edge of a filled control: a secondary button, the segmented track, an excluded chip, the city field, a starter row. `transparent`; with `prefers-contrast: more`, `--color-border-control` (`docs/visual-style-fill.md` decisions 1 and 11) |
| `--control-edge-selected` | The same of the selected segment and of an included chip. `transparent`; with `prefers-contrast: more`, `--color-text` |
| `--color-primary` | Fill of `.button--primary`, the checked box of a first-run starter row, the checked and the partly checked box of a folder row, the edge of a free drop highlight; alias `--primary`. The selected segment of a segmented control is not this: its thumb is `--segment-thumb` |
| `--color-primary-hover` | Primary hover; alias `--primary-hover` |
| `--color-on-primary` | Text on primary; alias `--primary-contrast` |
| `--color-danger` | Destructive actions, errors; alias `--danger` |
| `--danger-hover` | The red button of a window under the pointer: `--color-danger` mixed with `--color-text` (88 % red) |
| `--theme-light-page`, `--theme-light-tile`, `--theme-dark-page`, `--theme-dark-tile`, `--theme-both-tile` | The pictures of the theme choice: the page and the tile of each theme, the same in both themes, and the tile of `System`, which stands on both halves. They repeat values of the two palettes; `test/windowShell.test.js` compares them |
| `--color-fill-soft` | The rest fill of every filled control (secondary and danger button, segmented track, excluded chip, city field, starter row), hover list rows; alias `--soft-fill` |
| `--color-fill-soft-strong` | One step up: the hover fill of the filled controls, an included chip, a focused button (in the window with steps only the arrow, the × and the clear button of a field; `.window-button` and a section tile keep their fill), a pressed danger button, a pressed suggestion row, a focused Add menu item; alias `--soft-fill-strong` |
| `--color-surface-tile` | The card: a tile with no fill of its own (link, weather, system and hint tiles); dialogs, menus, fields and the chip stay on `--color-surface` |
| `--color-accent` | The pressed Edit grid tile while edit mode is on, the active pills of the first-run wizard's strip and the fill of `.button--accent` (Continue and Finish of the wizard); drawn ahead with no consumer yet, the pressed `.icon-bar` button and the `.counter` pill: a rare accent, nowhere else |
| `--color-on-accent` | The icon and the edge on `--color-accent`; the edge and the text of `.button--accent` |
| `--color-accent-hover` | The hover fill of `.button--accent`: `--color-on-accent` holds 10.55:1 on it |
| `--color-accent-pressed` | The pressed fill of `.button--accent`: `--color-on-accent` holds 8.91:1 on it |
| `--color-text-on-fill` | Secondary text (the host line) on a filled link tile: halfway between `--color-text-muted` and `--color-text` (`color-mix`) |
| `--tile-edge` | The solid 1 px edge of a tile (hover, edit mode) and the dashed edge of a stale weather tile and of the hint tile: `--color-text` at 64 % over transparent (`color-mix`; `docs/tile-groups.md` K6), 3:1 or more against every tile fill and the page |
| `--grid-line` | The colour of the grid lines of edit mode: `--color-text` at 16 % over transparent; 40 % with `prefers-contrast: more`; `CanvasText` at 40 % in forced colors, also with more contrast (`docs/grid-lines.md` decision 1) |
| `--grid-line-shape` | The mask of one grid step (a cell and its gap): an inline SVG of a rounded contour of 24 dashes, 3 px inside a cell of 72 or 64 px and 4 px inside one of 56 px, corner 14. Written as `-webkit-mask` and `mask` |
| `--drop-fill` | The opaque fill of a free place under a dragged tile: `--color-text` at 14 % mixed into `--color-bg` |
| `--drop-veil` | The veil of a taken place, under its stripes: `--color-bg` at 70 % (`Canvas` in forced colors), so the stripes read the same on every fill of a tile |
| `--drop-stripe` | The colour of those stripes: `--color-danger` at 80 % (`CanvasText` at 60 % in forced colors) |
| `--drop-stripes` | The stripes: 45 degrees, 3 px wide with 6 px gaps (`repeating-linear-gradient` of `--drop-stripe`) |
| `--wizard-chip-fill` | Fill of the starter letter and of the pending chip in the first-run wizard rows, at rest: `var(--soft-fill-strong)` in both themes, one step from the `--soft-fill` of the row |
| `--wizard-chip-fill-hover` | The same on a hovered row, one step from its `--soft-fill-strong`: `var(--chip-fill-included-hover)` in both themes |
| `--stage-image` | The ground of the picture of `Size for all…` (`docs/size-for-all.md`) and of the stage of the window (`.tile-stage`): two hues of the page glow, the cool one at the top left and the warm one at the bottom right, at the strength of the glow; plain with `prefers-contrast: more` (`--page-texture`), as the page is |
| `--stage-fade` | The fade of the bottom edge of that picture: a gradient from transparent to `--color-bg` |
| `--picture-sample-image` | Only the sign of `Picture` among the four choices of the step `Icon` (`docs/link-window.md`), nothing else takes it: a gradient from blue to violet, the same in both themes. It stays in forced colors (`forced-color-adjust: none`); the name under it carries the meaning |
| `--wait-ring-image` | The waiting ring of the weather tiles: a conic gradient of six hues (`#f2c21a`, `#f58a4b`, `#e86fc0`, `#9a7bf0`, `#5c8dff`, `#35b98f`, back to `#f2c21a`), the same in both themes |
| `--wait-ring-mask` | The mask that cuts the conic image to a ring: transparent to 58 %, solid from 72 % to 88 %, transparent at the rim (`radial-gradient(circle closest-side, …)`). Written as `-webkit-mask-image` and `mask-image` |
| `--action-strip-image` | The brand texture of the strip with an action (`.action-strip`: "Grid tidied." with Undo, `docs/tidy-up.md`): a gradient from the warm hue through peach and violet to the surface at 82 % of the width, the hues mixed into `--color-surface` at 70 % in light and 32 % in dark (the text holds 12.57:1 and 5.97:1 on the worst stop). With `prefers-contrast: more` the strip has no image |
| `--chip-fill-included-hover` | The third step: fill of an included `On tile` chip under the pointer and of a pressed secondary button: one step from `--soft-fill-strong` towards the text colour. Light `#d0ccc4`; dark `#49453e` (`docs/small-defects.md` decision 2) |
| `--icon-backdrop` | Backdrop under a favicon in the starter rows: `transparent` in light, `#efece6` in dark (a dark favicon on the dark panel is unreadable at any opacity) |
| `--letter-fill` | Fill of the letter circle and of the pending favicon chip on a filled link tile: `rgb(0 0 0 / 6%)` in light, `rgb(255 255 255 / 12%)` in dark. On a neutral link tile the circle is the soft colour of the link's domain (`--chip-*`, see Tiles) |
| `--icon-outline` | A quiet 1 px ring around the favicon in the starter rows, checked rows only: `transparent` in light, `#46413a` in dark (decorative, deliberately below 3:1) |
| `--focus-ring` | Solid focus outline on grid tiles (3:1 or more, WCAG 1.4.11) |
| `--focus-overlay-ring` | 2px focus ring in overlays (alias of `--soft-ring`) |
| `--soft-ring` | The soft ring colour that `--focus-overlay-ring` points to |
| `--focus` | 3px focus outline on buttons, inputs and, by a rule in `controls.css`, segmented options (legacy name, no semantic token). A segmented control lives only in dialogs. There its own outline is off and the ring of the group is drawn, so the option outline is never reached |
| `--segment-track` | The track of a segmented control: `--color-fill-soft` in both themes (`docs/visual-style-fill.md` decision 3) |
| `--segment-thumb` | Its selected segment: `--color-surface` in light, `#4b463d` in dark |
| `--color-title-tail` | The second tone of the `Delete link?` title (the link's name): `--color-text-muted` |

### Colour values, both themes

Dark values are listed only where they differ from light; the dark theme is a warm near-black page with cards lighter than the page.

The dark values work in three cases: the system is dark and `Light` is not chosen; `Dark` is chosen and forced colors are off; under forced colors the system is dark, also
with `Light` chosen (`docs/app-theme.md` decision 6 and R6). `<html data-theme="light|dark">` is the choice, no attribute is `System`. So `design-tokens.css` holds the dark list
three times: in the `prefers-color-scheme: dark` query for every choice but `[data-theme="light"]`; under `[data-theme="dark"]`, only with forced colors off; and under
`[data-theme="light"]`, only with forced colors on and a dark system. Under forced colors the tokens therefore go by the system, whatever is chosen. `test/designSystem.test.js`
fails when the three lists differ. A dark value lives only there: no other stylesheet asks for `prefers-color-scheme`. A change of the theme has no fade (`html[data-theme-switch]` in `newtab.css`).

| Token | Light | Dark |
|-------|-------|------|
| `--color-bg` | `#f3f1ed` | `#151310` |
| `--color-surface` | `#ffffff` | `#25221d` |
| `--color-surface-tile` | `#ffffff` | `#2d2a23` |
| `--color-text` | `#15130f` | `#f5f2ec` |
| `--color-text-muted` | `#625d55` | `#a9a297` |
| `--color-border` | `#e2ded6` | `#38342d` |
| `--color-border-control` | `#827c72` | `#8d867a` |
| `--color-primary` / `--color-primary-hover` / `--color-on-primary` | `#15130f` / `#34302a` / `#ffffff` | `#f5f2ec` / `#dcd8d0` / `#151310` |
| `--color-danger` | `#b3261e` | `#ff8f85` |
| `--color-fill-soft` / `--color-fill-soft-strong` | `#ece9e3` / `#e0dcd4` | `#2f2b25` / `#3a362f` |
| `--color-accent` / `--color-on-accent` | `#f2ce3c` / `#15130f` | `#f2ce3c` / `#15130f` (unchanged) |
| `--color-accent-hover` / `--color-accent-pressed` | `#e6c02f` / `#d6b01c` | `#e6c02f` / `#d6b01c` (unchanged) |
| `--color-text-on-fill` | `color-mix(in srgb, var(--color-text-muted) 50%, var(--color-text))` | the same formula |
| `--tile-edge` | `color-mix(in srgb, var(--color-text) 64%, transparent)` | the same formula |
| `--grid-line` | `color-mix(in srgb, var(--color-text) 16%, transparent)` | the same formula |
| `--grid-line-shape` | the SVG contour mask | the same |
| `--drop-fill` | `color-mix(in srgb, var(--color-text) 14%, var(--color-bg))` | the same formula |
| `--drop-veil` / `--drop-stripe` | `--color-bg` at 70 % / `--color-danger` at 80 % (`color-mix` over transparent) | the same formulas |
| `--drop-stripes` | `repeating-linear-gradient(-45deg, var(--drop-stripe) 0 3px, transparent 3px 9px)` | the same |
| `--wizard-chip-fill` / `--wizard-chip-fill-hover` | `var(--soft-fill-strong)` / `var(--chip-fill-included-hover)` | the same aliases |
| `--stage-image` | two `radial-gradient`s of `--page-glow-cool` and `--page-glow-warm` mixed with transparent by `--page-glow-strength` times `--page-texture` | the same formula |
| `--stage-fade` | `linear-gradient(transparent, var(--color-bg))` | the same formula |
| `--picture-sample-image` | `linear-gradient(135deg, #7aa6ff, #c38bff)` | the same |
| `--wait-ring-image` | `conic-gradient(#f2c21a, #f58a4b, #e86fc0, #9a7bf0, #5c8dff, #35b98f, #f2c21a)` | the same |
| `--wait-ring-mask` | `radial-gradient(circle closest-side, transparent 58%, #000 72%, #000 88%, transparent 100%)` | the same |
| `--chip-fill-included-hover` | `#d0ccc4` | `#49453e` |
| `--action-strip-image` | `linear-gradient(90deg, …)` of the warm, peach and violet hues mixed 70 % into `--color-surface`, stops 0, 27 %, 54 %, then the surface at 82 % | the same with a 32 % share |
| `--icon-backdrop` | `transparent` | `#efece6` |
| `--letter-fill` | `rgb(0 0 0 / 6%)` | `rgb(255 255 255 / 12%)` |
| `--icon-outline` | `transparent` | `#46413a` |
| `--focus-ring` | `#15130f` | `#f5f2ec` |
| `--focus` | `rgb(0 0 0 / 24%)` | `rgb(255 255 255 / 28%)` |
| `--soft-ring` | `rgb(21 19 15 / 55%)` | `rgb(245 242 236 / 60%)` |
| `--focus-overlay-ring` | `var(--soft-ring)` | `var(--soft-ring)` |

Weather scale, solid soft fills (a tile with a tone; the value and the tile's description still carry the meaning; in the light theme the tile casts a shadow of the tone's own colour, see [Elevation and backdrop](#elevation-and-backdrop)):

| Token | Light | Dark |
|-------|-------|------|
| `--tone-green` | `#ddf1da` | `#22331f` |
| `--tone-yellow` | `#fbefbc` | `#3a331a` |
| `--tone-orange` | `#fde5c8` | `#3c2b1a` |
| `--tone-red` | `#fbdcd8` | `#3e2522` |
| `--tone-purple` | `#ede1f9` | `#30263d` |
| `--tone-maroon` | `#efcacf` | `#45212a` |
| `--tone-rain-1` | `#eef4fe` | `#1d2838` |
| `--tone-rain-2` | `#dfeafc` | `#202e47` |
| `--tone-rain-3` | `#cfe0fa` | `#223454` |
| `--tone-rain-4` | `#bfd5f7` | `#253a60` |
| `--tone-rain-5` | `#adc9f5` | `#28406c` |

Soft fill of a link tile and of the letter circle. The stored colour supplies only the hue and a share of the saturation (`--tile-hue`,
`--tile-saturation`, set on the tile by `newtab.js`); the theme says how light and how vivid the fill is:

| Token | Light | Dark |
|-------|-------|------|
| `--tile-fill-lightness` / `--tile-fill-saturation` | `88%` / `0.85` | `24%` / `0.45` |
| `--sample-light-lightness` / `--sample-light-saturation` / `--sample-light-text` | `88%` / `0.85` / `#15130f` | the same |
| `--sample-dark-lightness` / `--sample-dark-saturation` / `--sample-dark-text` | `24%` / `0.45` / `#f5f2ec` | the same |
| `--swatch-mark-ink` / `--swatch-mark-paper` | `#15130f` / `#ffffff` | the same |
| `--chip-fill-lightness` / `--chip-fill-saturation` | `86%` / `0.85` | `30%` / `0.4` |

**Two border roles.** `--color-border` is the quiet decorative line: card and popover edges, row dividers. WCAG 1.4.11 does not require it to
reach 3:1. `--color-border-control` marks the boundary of a control whose edge is its main affordance: text fields, the colour field, the check
box of a starter row and of a folder row, a theme picture that is not chosen and one button, `Reset grid` on the unreadable-grid screen. It clears 3:1 against the panel and the page in both themes (`#827c72`
light, `#8d867a` dark). No tile uses it: the dashed edge of the first-run hint tile is `--tile-edge` (`docs/tile-groups.md` K5). A new field uses `--color-border-control`; a separator uses `--color-border`.

**Filled controls.** Secondary and danger buttons, the segmented track and its thumb, the chips, the city field and the starter rows have a 1 px
edge that is transparent at rest (`--control-edge`, `--control-edge-selected`), so their size does not depend on the contrast mode and forced
colors draw a system edge. They are told from the card by `--color-fill-soft` (1.21:1 light, 1.13:1 dark: a deliberate exception to 1.4.11,
their text holds 4.5:1 on every fill and state). With `prefers-contrast: more` the edges come back at 3:1 or more. A new filled control takes
these two tokens, never a colour of its own (`docs/visual-style-fill.md` decisions 1, 2 and 11).

**Tiles have no border at rest.** A link, weather or system tile is told from the page by its fill (and, in the light theme, a soft
shadow, of its own colour on a tile with a fill of its own). Its edge is a 1 px `outline` inside the border box, transparent at rest (so forced
colors draw a system edge), `--tile-edge` while a pointer hovers the tile and on every tile in edit mode; keyboard focus keeps the 3 px ring. Only
the hint tile and a stale weather tile have a standing edge (a dashed 1 px `border` in `--tile-edge`). Deliberate exception: the resting boundary
of a tile is under 3:1 against the page (WCAG 1.4.11; the card is 1.13:1 light and 1.30:1 dark, the tones 1.02 to 1.50 and 1.25 to 1.80); the
content of a tile and its edge on hover, focus and in edit mode are not.

### Text

| Token | Value | Use |
|-------|-------|-----|
| `--font-family` | `"Onest", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | `body`. Onest first; the platform fonts behind it draw only the scripts Onest has no glyphs for (Greek, Arabic, CJK) |
| `--font-numeric` | `tabular-nums` | `font-variant-numeric` of `body`: digits of one width on the whole interface (counts, fields), except the weather values and the colour value |
| `--font-numeric-weather` | `normal` | `font-variant-numeric` of `.weather-tile__values`: the values of all four weather tiles are set with ordinary digits (see Typography) |
| `--font-size-xs` | `0.75rem` (12px) | The `Color` hint, the `Emoji` hint, the sync line of wizard step 1 |
| `--font-size-sm` | `0.8125rem` (13px) | Form row labels, segmented labels, starter labels, tooltip |
| `--font-size-md` | `0.875rem` (14px) | Body (inputs, buttons, descriptions, menu and suggestion rows), status, dialog body, page status line |
| `--font-size-title` | `1.125rem` (18px) | Modal titles |
| `--font-weight-control` | `600` | Buttons, checked segmented |
| `--font-weight-title` | `700` | Dialog titles; the first tone of the `Delete link?` title |
| `--font-weight-title-tail` | `500` | The second tone of the `Delete link?` title |
| `--line-height-control` | `1.2` | Buttons |
| `--line-height-body` | `1.4` | Status text outside a dialog card (`.status`, `.desktop-status`) |
| `--line-height-page` | `1.45` | `body`; not the same as `--line-height-body` |
| `--line-height-whole` | `round(calc(var(--line-height-page) * 1em), 1px)` | Titles, paragraphs (a `.status` there too), the error message, row labels and segment labels of the dialog cards: the page line on a whole pixel, so what stands under them is on one too |

The weather type tokens of the grid are in the Grid tokens table below.

The text of a tile and of a first-run starter row (the Typography section below says only that tile text does not scale) is written as literals in `newtab.css` and `surfaces.css`, not as tokens (a change of one of these numbers is a change of the stylesheet; the token-only test does not look at font size and weight):

| Text | Size | Weight | Where |
|------|------|--------|-------|
| `.favorite-tile__label` (the tile name) | `13px`, `line-height: 1.3` | `600` | `newtab.css` |
| `.favorite-letter` (the letter of a tile) | `15px` | `800` | `newtab.css` |
| `.favorite-emoji` (the emoji of a tile) | `24px` in the 28px cell, `28px` in the 32px cell (1×2), `34px` in the 40px cell (2×2), `line-height: 1` | none | `newtab.css` |
| `.weather-tile__primary` (the value) | `18px` (the cell steps of the Grid tokens table below replace it) | `700` | `newtab.css` |
| `.weather-tile__secondary` (the second line) | `11px` (the same steps) | `500` | `newtab.css` |
| `.city-hint-tile[data-w="1"][data-h="2"]` (the hint text) | `11px`, `line-height: 1.25` | `600` | `newtab.css` |
| `.onboarding-wizard__starter-label` (the label of a starter row) | `--font-size-sm` | `600` (a literal, equal to `--font-weight-control`) | `surfaces.css` |
| `.onboarding-wizard__starter-icon--letter` (the letter of a starter row) | `12px` | `600` | `surfaces.css` |

### Layout and spacing

| Token | Value | Use |
|-------|-------|-----|
| `--control-height` | `40px` | Outer border-box height for overlay controls |
| `--control-border-width` | `1px` | Standard control border |
| `--control-padding-x` | `12px` | Text inputs |
| `--control-padding-x-button` | `14px` | Buttons |
| `--control-gap-icon` | `6px` | Icon and label in `.button` (modal action buttons use `--form-footer-gap`, 8px) |
| `--list-row-padding-y` | `8px` | Vertical padding of suggestion rows (keeps wrapped names off the row edges) |
| `--control-disabled-opacity` | `0.62` | `:disabled` on buttons (including primary) |
| `--form-label-width` | `100px` | Left column in form rows |
| `--form-row-gap` | `12px` | Gap between label and control |
| `--form-row-padding-y` | `10px` | Vertical padding per dialog form row (rows have no `border-top`) |
| `--form-footer-gap` | `8px` | Gap between the two modal action buttons and between a modal action button's icon and label |
| `--modal-actions-margin-top` | `16px` | From the last content, row or error text to the top of the modal actions row: its `margin-top` in the change-city window, the `padding-top` of the row in a dialog and in the first-run wizard (see Modal actions) |
| `--title-margin-bottom` | `12px` | Space below a modal title that has no subtitle |
| `--title-group-gap` | `4px` | Between a modal title and the paragraph right under it, its subtitle (see Modal titles) |
| `--title-group-margin-bottom` | `20px` | From the title and its subtitle to the content of a form window |
| `--surface-modal-padding` | `20px` | Inner padding of dialog cards |
| `--surface-modal-max-width` | `420px` | `min()` with the viewport margin |
| `--window-max-width` | `360px` | The window with steps (`docs/window-shell.md`): `min()` with the viewport margin |
| `--viewport-margin` | `16px` | Modal viewport inset, scroll margins |
| `--surface-popover-padding` | `6px` | Inner padding of the menu and suggestion panel |
| `--surface-popover-gap` | `6px` | Gap between the field and the floating suggestion list |
| `--tooltip-gap` | `8px` | Between a tile and its tooltip, and the height of the tooltip's bridge strip; equal to the default `gap` of `placeTooltip` (a unit test pins the equality) |
| `--space-grid-8` | `8px` | Tile gaps, tooltip vertical padding, remove-badge offset |
| `--space-grid-10` | `10px` | Tile and tooltip horizontal or block padding where it ships as 10px |
| `--space-grid-12` | `12px` | Tile inline padding |

**Runtime grid metrics** (`--cell-size`, `--grid-gap`, `--grid-pad`, `--grid-columns`, `--rows`, and `:root[data-cell]`) are set on `:root`
by `newtab.js` from `gridMetrics()`. They are not declared in `design-tokens.css`.

### Radius

Radius follows the role:

| Token | Value | Use |
|-------|-------|-----|
| `--radius-control` | `14px` | Inputs, icon-button, city-field, list and menu rows, colour input, tooltip (buttons, the segmented control and the chips are capsules, `--radius-pill`) |
| `--radius-popover` | `20px` | Add menu, geocode suggestion panel |
| `--radius-modal` | `28px` | Link dialog and the other dialog cards, city modal card |
| `--radius-section-icon` | `10px` | The square under the icon of a section tile of the window |
| `--radius-tile` | `19px` with no `data-cell`; `15px` at `:root[data-cell="56"]`, `17px` at `"64"`, `19px` at `"72"` | Link, system, weather and hint tiles: one radius that follows the cell, the same for every tile size; the section tiles and the stage of the window take it too |
| `--radius-drop-highlight` | `calc(var(--radius-tile) + 1px)` | Edit-mode drop target highlight |
| `--radius-status-chip` | `20px` | Fixed page status line `.desktop-status` |
| `--radius-pill` | `999px` | A capsule: buttons, the segmented track and its thumb, the chips of the `On tile` row, the progress pills of the first-run wizard. The one token for "half the height" |
| `--radius-wizard-row` | `13px` | Rows of the first-run wizard (the tile radius they had before run 60, at every cell size) |

Tooltip chrome reuses `--radius-control` (14px), not a separate token: a one-line tooltip is about 35.5 px high, so 20px would make it a
capsule. Corners are a squircle where Chrome supports `corner-shape`: one `@supports (corner-shape: squircle)` block in `newtab.css` for
the tiles and the drop highlight, one in `surfaces.css` for dialog cards and popovers. Controls and the first-run wizard rows keep the
ordinary arc, and elsewhere every corner is the ordinary arc of the same radius (no fallback rule).

### Elevation and backdrop

| Token | Value | Use |
|-------|-------|-----|
| `--shadow-tile-near` | `0 1px 2px rgb(60 50 30 / 8%)` | The near layer of a tile's resting shadow; a filled tile sets its own (below) |
| `--shadow-tile-far` | `0 6px 18px rgb(60 50 30 / 10%)` | The far layer; a filled tile sets its own (below) |
| `--shadow-tile` | `var(--shadow-tile-near), var(--shadow-tile-far)` in light, `none` in dark | Every tile at rest (lightness shows elevation in dark); a toned or filled tile sets both layers from its own colour |
| `--shadow-added` | the two layers and `0 0 0 3px var(--focus-ring)` in light, the ring alone in dark | A link just added, with reduced motion; a filled tile redeclares it over its own layers |
| `--tile-shade` | `1` in light, `0` in dark | The strength of the shadow of a toned or filled tile |
| `--added-keyframes` | `tile-added-lifted` in light, `tile-added` in dark | The same with motion: the name of the keyframes |
| `--surface-backdrop` | `rgb(0 0 0 / 50%)` | Modal backdrops |
| `--shadow-modal` | `0 24px 70px rgb(0 0 0 / 32%)` | Dialog cards |
| `--shadow-moment` | `0 24px 70px rgb(60 50 30 / 18%)` (dark: `none`) | The first-run wizard card on the wallpaper |
| `--shadow-popover` | `0 12px 32px rgb(0 0 0 / 18%)` | Menus, suggestions |
| `--shadow-tooltip` | `0 18px 50px rgb(0 0 0 / 10%)` | Hover tooltip |
| `--shadow-thumb` | `0 1px 2px rgb(60 50 30 / 16%), 0 3px 8px rgb(60 50 30 / 10%)` in light, `none` in dark | The thumb of a segmented control (the token is the whole `box-shadow`, so `none` is valid) |
| `--shadow-status` | `var(--shadow-popover)` | Page status chip (same elevation as popovers) |

**The shadow of a filled tile** (`docs/tile-groups.md` decision 3). A link with a colour and a weather tile with a tone cast a shadow of their own fill, with the offsets and the blur of the grey one: `0 1px 2px oklch(from <fill> 0.55 calc(c * 1.6) h / 0.16)` and `0 6px 18px oklch(from <fill> 0.6 calc(c * 1.6) h / 0.22)`, each opacity times `--tile-shade` (in the dark theme the layers are there at 0 and draw nothing). The fill is `--tile-fill`, set on the tile in `newtab.css`; the layers are declared on the tile itself at the end of `design-tokens.css`, because a token of `:root` cannot read it, and inside `@supports (color: oklch(from red l c h))`: a Chrome before 119 keeps the grey layers. A black, white or grey colour gives a grey shadow.

The grey tile shadow was 5 % and 7 % before run 62 and is 8 % and 10 % now (row 201 of the backlog: the neutral tile is told from the glow
under it by its edge shadow, since its fill cannot change without changing the glow or the card colour). The darkening of the page
under the middle of a tile's bottom edge at 2 px is about 1.45 times what it was, and 24 px away it is still under half a level. The
ceiling a review may use for the grey shadow is 10 % and 12 %, so it can never become a dark rim; the shadow of a tile's own colour has its own numbers, above. The dark theme has no shadow.

The two layers of the tile shadow are separate tokens because the keyframes of a new tile and its reduced-motion rule list them before the
focus ring, and a `none` cannot be one layer of a list (`box-shadow: none, 0 0 0 3px red` computes to `none`). In the dark theme the keyframes
of a new tile and the `:root` value of `--shadow-added` list the ring alone; a filled tile there lists its layers at an opacity of 0 under the ring with reduced motion.

The page status chip `.desktop-status` has two looks: the danger look (text and border `--danger`) for every error, and
`.desktop-status--info` (text `--text`, border `--border`) for a neutral notice such as the grid reset message. The failure chip holds a
`.button.desktop-status__reload` below its text. Docked suggestion lists use no shadow (in-flow scroll).

The action panel of edit mode (`#grid-actions`, `docs/tidy-up.md` decision 1) stands in the middle, 16px above the bottom edge of the window: `--panel` with
`--shadow-popover`, `--radius-modal`, a 1px transparent edge that forced colors draw, 5px padding and 8px between buttons. Its buttons are the ordinary
`.button` with an icon and a visible label, never stretched. There are three controls: `Tidy up` (`layoutDashboard`), `Size for all…` (`scaling`) and the switch
`Grid lines` (`docs/grid-lines.md` decision 4); where they do not fit in one line the panel wraps to two or three. The switch is the chip of the `On tile` row as a
`button` with `aria-pressed` (`button.chip`), as high as the other two, with their font: on it has the open eye (`eye`) and the look of an included chip, off the
crossed-out eye (`eyeOff`) on `--color-fill-soft` with muted text of weight 400; under the pointer and while pressed the one that is off takes `--color-fill-soft-strong`
with `--color-text`. Its focus ring is that of the two buttons (`CanvasText` on the pressed one in forced colors, where it is `Highlight` with `HighlightText`). The strip with Undo (`.action-strip`: "Grid tidied." or "Sizes changed.", one strip for both actions) stands 16px above it, at least 20rem wide or
as wide as the window allows, and 16px above the bottom edge outside edit mode; the status chip takes the same place, never together with the strip. The page
has room for whichever of them is shown below the grid (`--action-room`, next to `--status-reserve`), so no tile stays covered. Under an open dialog both are dimmed
with the page: the panel stays under the backdrop, the strip is not painted.

### Icon stroke

| Token | Value | Use |
|-------|-------|-----|
| `--icon-stroke` | `2` | `stroke-width` of every Lucide icon (unitless: the line scales with the icon, in the 24 by 24 user units of its viewBox) |
| `--icon-stroke-lg` | `1.5` | The same for an icon created at 20 px or more (the class `icon--lg`) |

### Page texture

The glow and the grain, see [Page layers](#page-layers). `--page-texture` is the switch.

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| `--page-texture` | `1` | `1` | The switch: `0` draws the plain page. `prefers-contrast: more` sets it to `0` |
| `--page-glow-strength` | `0.35` | `0.147` | Opacity of the glow layer (dark: `0.35 * 0.42`, the same hues, dimmer) |
| `--page-glow-cool` | `#96b4ff` | same | Top left corner |
| `--page-glow-violet` | `#cdb9f5` | same | Top edge, 22 % along |
| `--page-glow-warm` | `#f7d650` | same | Bottom right corner |
| `--page-glow-peach` | `#fabe96` | same | Bottom edge, 76 % along |
| `--page-glow-image` | four radial gradients | same | The glow: the four colours above, each at its own alpha (85, 55, 90 and 50 %) |
| `--page-grain-strength` | `0.035` | `0.05` | Opacity of the grain layer. A ceiling, see below |
| `--page-grain-image` | an inline SVG tile | same | 220 px of fractal noise as one grey with alpha; inline, so nothing is requested |
| `--page-grain-mask` | four radial gradients | same | The same four ellipses as the glow, in black at the same alphas: the grain shows only where the glow is |
| `--page-wallpaper-strength` | `0.95` | `0.4` | Opacity of the wallpaper layer in a moment (times `--page-texture`) |
| `--page-wallpaper-grain-strength` | `0.05` | `0.07` | Opacity of the wallpaper's grain, the same tile as the glow's with no mask (times `--page-texture`) |
| `--page-wallpaper-fade` | `400ms` | same | The crossover between the ordinary page and the wallpaper, on opacity, after the first change of the moment |
| `--page-wallpaper-image` | four radial gradients | same | The wallpaper: the four glow hues at full colour, `80vmax 70vmax at 0% 10%` (cool), `60vmax 50vmax at 30% -10%` (violet), `70vmax 60vmax at 100% 65%` (warm), `70vmax 46vmax at 62% 112%` (peach) |

The wallpaper (docs/visual-language-moments.md decision 1) is the bright look of three moments: the first-run wizard, the unreadable screen and the empty grid
(only the three system tiles). It is drawn by `body::before` and `body::after`, two more fixed, inert layers that are not drawn until `<html>` carries
`data-page-moment` (`wizard`, `unreadable` or `empty`, written by `syncPageMoment` in `src/newtab.js` from what is drawn). With the attribute the glow's two
layers go to 0 and these two take `--page-wallpaper-strength` and `--page-wallpaper-grain-strength`, each times `--page-texture`, so the switch and
`prefers-contrast: more` still give the plain page. The first state of a load is drawn at once; the first later change sets `data-page-fade`, which turns on the
`--page-wallpaper-fade` crossover of all four layers (only with `prefers-reduced-motion: no-preference`). Forced colors do not draw the two layers
(`body::before, body::after { display: none; }`). There is no mask, filter, blend mode or `will-change`, and no image file or request. The wizard card on it has
a transparent edge and `--shadow-moment` (`0 24px 70px rgb(60 50 30 / 18%)` in light, `none` in dark), and its backdrop is transparent; with more contrast both
come back (`--surface-backdrop`, `--border`). `--shadow-moment` is listed with the elevation tokens.

### Grid and tile tokens

| Token | Value | Use in `newtab.css` |
|-------|-------|---------------------|
| `--status-chip-padding-y` | `10px` | `.desktop-status` vertical padding |
| `--status-chip-padding-x` | `14px` | `.desktop-status` horizontal padding |
| `--status-chip-offset-bottom` | `16px` | `.desktop-status` `bottom` inset |
| `--tile-remove-size` | `24px` | `.desktop-grid > .tile-remove` width and height |
| `--tile-remove-offset` | `8px` | Negative inset from the tile corner for the minus badge |
| `--font-size-weather-primary-cell-64` | `16px` | `:root[data-cell="64"]` weather primary (1x1, 2x1, 1x2) |
| `--font-size-weather-secondary-cell-64` | `9px` | `:root[data-cell="64"]` weather secondary |
| `--font-size-weather-primary-cell-56` | `14px` | `:root[data-cell="56"]` weather primary |
| `--font-size-weather-secondary-cell-56` | `9px` | `:root[data-cell="56"]` weather secondary |
| `--font-size-weather-primary-2x2-cell-72` | `28px` | 2x2 weather tile at the 72 cell |
| `--font-size-weather-secondary-2x2-cell-72` | `13px` | 2x2 weather tile at the 72 cell |
| `--font-size-weather-primary-2x2-cell-64` | `28px` | 2x2 weather tile at the 64 cell |
| `--font-size-weather-secondary-2x2-cell-64` | `12px` | 2x2 weather tile at the 64 cell |
| `--font-size-weather-primary-2x2-cell-56` | `26px` | 2x2 weather tile at the 56 cell |
| `--font-size-weather-secondary-2x2-cell-56` | `12px` | 2x2 weather tile at the 56 cell |

The 2x2 values step down in the narrower cells because Onest is wider than the earlier font, and a value the product
writes itself must fit wherever it fitted before.

## Typography

**One family.** Onest, a variable font (weights 100 to 900) vendored in `src/fonts/` under the SIL Open Font License 1.1 (`src/fonts/OFL.txt`).
Four files, one per script subset, declared in `design-tokens.css` in the order Google Fonts serves them (a later rule wins where two
`unicode-range`s overlap): Cyrillic extended, Cyrillic, Latin extended, Latin. `font-display: block`, never `swap`: until a file has loaded,
its characters are invisible instead of drawn in another font and moved afterwards. The font is never requested from a remote address
(`docs/privacy.md`). Other scripts come from the platform fonts behind Onest in `--font-family`.

**Digits.** `body` sets `font-variant-numeric: var(--font-numeric)` (tabular), so counts, fields and the numbers of the dialogs keep one width.
The values of the four weather tiles are the exception: `.weather-tile__values` sets `font-variant-numeric: var(--font-numeric-weather)`
(`normal`), so a `1` is set in its own narrow width and not in the width of a `0` (`docs/small-defects.md` decision 3; no value is wider than
with the tabular digits, so none is cut that was whole). To take that back, set `--font-numeric-weather: tabular-nums`; the air quality value
is then cut again in the narrow cells (`docs/visual-language-font-glow.md`, Changes since the spec gate).
The colour value of the row `Manual color` (`.favorite-input.color-value`) is the second exception, with `normal`: the longest value has to be whole
beside the Copy button (`docs/manual-color.md`, Accepted exceptions 8).

| Where | Rule |
|-------|------|
| `body` | `font-family: var(--font-family)`; `font-variant-numeric: var(--font-numeric)`; `font-size: var(--font-size-md)` (**14px** at the default browser font; Chrome's own default for an extension page is 75 % of the default, which inputs and buttons inherited before); `line-height: var(--line-height-page)` |
| `.status`, `.desktop-status` | `font-size: var(--font-size-md)`; `line-height: var(--line-height-body)`, in a dialog card `var(--line-height-whole)` |
| `.tooltip` | `font-size: var(--font-size-sm)`; `line-height: 1.35` (accepted exception) |
| `.favorite-form__hint` (the `Color` hint) | `--font-size-xs`, `--color-text-muted`, `text-wrap: pretty` so the last line is never one lone word |
| messages and the tooltip | `text-wrap: pretty` |

### Browser font size

The four overlay sizes are in `rem`, so they follow Chrome's "Font size" setting (`html` sets no size, so `rem` is the browser's default
font size, 16px unless changed). What scales: all text in dialogs, the first-run wizard, the city modal, the Add menu and the suggestion
list, and also the shared tooltip, the page status chip and the page-level `.status` texts. What does not: tile text (link label and host,
letter, weather values, hint captions) and the glyph sizes, the cell and grid metrics (`--cell-size`, `--grid-gap`, `--grid-pad`), the
starter icon letter (12px in a fixed 22px box), the emoji of a tile (below), and the control geometry (40px controls, the 100px label column, the 420px dialog, the 36px
icon button): text grows inside it, and where it does not fit the element grows (a segmented option has `min-height`, so a wrapped label
makes its group taller) or the dialog scrolls (the sticky footer of `docs/layers-low-window.md`).

Dialog rows stack (label above its control) in windows up to 400px at the default font size and up to 600px at 150 %
(`@media (max-width: 400px), (max-width: 25rem)`: `rem` in a media query is the browser's default font size). The side padding of a
segmented option is `clamp(4px, calc(16px - 0.5rem), 8px)`: 8px at 16px, 6px at 20px, 4px at 24px and above, because Onest is wider than the
earlier font and the 2x2 label would be cut at 24px in a 420px dialog. The 451px block (padding `0 5px`, no wrapping, shape unit 5px) is
kept, and `@media (max-width: 14.4rem)` takes `padding-inline: 1px` (288px at 20px, 346px at 24px; the number was `14rem` and `4px` before
Onest). A browser font size below the default scales the overlay text down too. At a browser font of 32px the heads of the segmented
labels are cut by more than on the earlier font in windows narrower than 366px (`docs/typography-copy.md` Accepted exception 5,
widened by `docs/visual-language-font-glow.md`). Spec `docs/typography-copy.md`. The `Icon` group has its own side padding (see
`.segmented` below).

## Tiles

At rest a tile is told from the page by its fill and, in the light theme, a shadow; it has no border at rest. The edge is a 1 px `outline`
(`outline: 1px solid transparent; outline-offset: -1px`, a 160 ms colour transition, no other animation) and is `--tile-edge` on hover and
in edit mode; keyboard focus replaces it with the focus ring (no transition on the ring).

| Tile | At rest | Edge on hover and in edit mode |
|------|---------|--------------------------------|
| Link, source `none` (neutral) | `--color-surface-tile`, no border, `--shadow-tile`; name `--color-text`, host `--color-text-muted`; the letter and the pending favicon chip are a circle of the soft colour of the link's domain (`--chip-hue`, `--chip-saturation`, `--chip-fill-lightness`, `--chip-fill-saturation`; not `--chip-fill-included-hover`, which is the hover fill of an `On tile` chip) | `--tile-edge` |
| Link, source `auto` or `manual` (filled, `data-fill="color"`) | A soft fill `hsl(var(--tile-hue) calc(var(--tile-saturation) * var(--tile-fill-saturation) * 100%) var(--tile-fill-lightness))` (the property `--tile-fill`), no border; in the light theme a shadow of the fill's colour, none in dark; host `--color-text-on-fill`; the letter circle is `--letter-fill` | `--tile-edge` |
| Weather, no tone or tone `neutral` | As a neutral link tile; the city and the metric glyph `--color-text-muted`, the values `--color-text` | `--tile-edge` |
| Weather, with a tone | A solid `--tone-*` fill (`--tile-fill`), no border; in the light theme a shadow of the tone's colour, none in dark; every text and the glyph `--color-text` | `--tile-edge` |
| Weather, stale (`data-stale="true"`) | Its fill (the tone or the card) and a dashed 1 px `border` in `--tile-edge` in every state; no outline | none (the dashed border is its edge) |
| Weather, error (a retry tile, not stale) | As a neutral tile | `--tile-edge` in the `ready` phase only; none in `retrying` and `cooldown` (`aria-disabled="true"`) |
| Edit grid (`grid3x3`), Add (`plus`), Settings (`settings`, the gear) | The card: `--color-surface-tile`, `--shadow-tile`, no border, the icon `--color-text` (20 px, so stroke `--icon-stroke-lg`) | `--tile-edge` |
| Edit grid while edit mode is on (`aria-pressed="true"`) | `--color-accent` with `--shadow-tile`, the icon and the edge `--color-on-accent`; no hover edge | its own `--color-on-accent` edge |
| Hint tile (`.city-hint-tile`) | The card with `--shadow-tile` and a dashed 1 px `border` in `--tile-edge` in every state; no outline | none |

The hint tile's edge is `--tile-edge`, the colour of every other edge of a tile (`docs/tile-groups.md` K5): the shadow darkens the page next
to it, and `--color-border-control` fell to 2.57:1 there in the light theme. On the screen, with the glow, the grain and the shadow, the worst
cell is 5.57:1 against the card and 3.25:1 against the page (light), 6.18:1 and 5.60:1 (dark).

Reduced motion keeps the static dashed 2 px outline of edit mode on every tile and replaces the solid edge there; on the pressed Edit grid
tile the dashed outline is drawn inside the tile (`outline-offset: -6px`, `--color-on-accent`), since outside it would sit on the page,
which in the dark theme is the colour of `--color-on-accent`. The tile that was just added keeps its 3 px `--focus-ring` ring as one more
`box-shadow` layer, in two sets of keyframes chosen by the theme: in the light theme every tile lists `--shadow-tile-near` and
`--shadow-tile-far` first (grey on a neutral tile, its own colour on a filled one), then the ring; in the dark theme the ring alone.

**The icon cell of a link** holds the site icon, a custom image, the link's own picture, the letter circle or the emoji: 28px, 32px on a 1×2 tile, 40px on a 2×2
tile. An emoji (`span.favorite-emoji`, `aria-hidden`, a text node) has no circle and no backing and is drawn by the system's colour emoji
font. It is moved down as the letter is (`padding-top` 2px, 3px in the 40px cell) so that it is centred, never wraps, and what is painted
more than 4px outside the cell is cut (`overflow: clip; overflow-clip-margin: 4px`), so a sign the system draws as several never covers the
text of the tile (`docs/emoji-icon.md` decision 6).

**Alignment** (`docs/tile-text-align.md`). The icon and the text of a link tile, and the glyph, the values and the city of a weather tile, stand at one
side together. Centered is the default and has no rule of its own; `data-text-align="left"` or `"right"` is on a tile only when it was chosen and the tile is
larger than 1×1. Only the horizontal place changes. From the chosen edge: a link **12px** at 2×1 and 2×2, **6px** at 1×2 (3px in the 56px cell); weather **10px** at
2×1 and 2×2, **8px** at 1×2. In a tile 2 high the strokes of the metric glyph stand on the line of the text: the empty margin of the drawing (`--glyph-inset`, in units of
its 24: temperature 7, precipitation 4, the others 1) is taken off. The rules read the tile alone, never the grid around it. The last line of a cut
name or city of several lines keeps room for its ellipsis (`text-cut`, on the scroll timeline of an unseen copy of the text, `data-text`, which has a value only while the text does not fit; the copy is 4px higher, so letters that reach under their line at a zoom of 150% do not count) at `Right`, and in a 2×2 link at the center too.

Accepted exception: the pressed Edit grid tile in the dark theme holds 3:1 between its edge and its fill, not between its edge and the page.

The first-run wizard rows have `--radius-wizard-row`; the progress pills have `--radius-pill`.

## Focus

### Grid and tiles

- The link tile's host line (`.favorite-tile__host`) is `--color-text-muted` on a neutral tile and `--color-text-on-fill` on a filled
  one; the label stays `--color-text`.
- Selector family: `.favorite-tile`, `.chrome-tile`, `.weather-tile`, `.city-hint-tile`, `.tile-remove`, edit-mode tiles. Solid `3px`
  `var(--focus-ring)` outline at `2px` offset (the weather and hint pair uses a `2px` outline). These are literals in the stylesheet, not
  custom properties, so `test/focusTokens.test.js` selectors stay stable.
- The grid container (`main.desktop`) takes focus only from the code, for example when a grid arrives under the open first-run wizard
  (`docs/new-device-onboarding.md` decision 10). It draws no ring: there is nothing to press. The next Tab goes to the first tile, with its ring.

### Weather retry tile (`.weather-tile--retry`)

- An error or stale weather tile in normal mode is a native `<button>` with the class `weather-tile--retry` and
  `data-retry="ready|retrying|cooldown"`; the box, border, background and focus rule are the ordinary `.weather-tile` ones.
- The refresh glyph is `span.weather-tile__retry`, a direct child of the tile (never inside the clipping `.weather-tile__values`),
  absolutely placed in the top-right corner: **12px** icon at 4px offset in a 1-high tile and in a 1×2 tile, **14px** at 6px in a 2×2 tile, whatever the
  cell size. At the alignment `Right` in a tile 2 high it is in the top-left corner at the same offsets (the metric glyph is at the right there). Colour `var(--text)`.
- Ready: pointer cursor; an error tile shows the hover edge `--tile-edge`, a stale tile shows no change (its dashed border is its edge).
  Retrying: the glyph is gone. A stale tile shows the waiting ring in the corner instead of the arrows (it keeps its values); an error tile shows the ring in the place of the value, with nothing in the corner (see Waiting ring below; with reduced motion the ring stands still and a stale tile dims its values). Cooldown: glyph at
  `--control-disabled-opacity` (0.62, the value of every disabled control; its stroke keeps 3:1 against the tile on every tone, the ready glyph is at 1), no hover change.

### Waiting ring (`.wait-ring`)

- A weather tile with no value yet (the first load, or an error tile that retries) shows `span.wait-ring` in `.weather-tile__primary` in place of the value: **20px**
  (**32px** on a 2×2 tile), `aria-hidden`, no name and no text. The tile keeps `aria-busy`, its name and its description (`Loading weather…`, `Trying again…`).
  The primary is a flex box one line high (`1lh`) with the ring centred in it, so the tile and its other rows keep the height they have with a value; on a 1×2 tile at the
  cells 64 and 56 the line is 17.6 and 15.4px and the ring stands out of it by 1.2 to 2.3px, centred and not clipped.
- A stale tile that retries keeps its values and shows the ring in the corner, in the box of the refresh glyph it replaces (**12px** at 4px, **14px** at 6px on 2×2; the top-left corner where the glyph is there).
  In edit mode the ring stays in the place of the value and the corner is empty.
- The ring is the token `--wait-ring-image` cut by `--wait-ring-mask`, one turn in 1.6s, linear and endless. Every ring takes its phase from the document clock (a negative `animation-delay` of the clock's remainder of one turn, set when the ring is made, so no style flush), so a render in the middle of a wait does not set it back. Reduced motion: it stands still. More contrast and forced colors: one hue from
  transparent to `currentColor` (`CanvasText`).

### Overlays (desktop dialog, city modal)

- Resting controls: no visible outline (forced colors uses a transparent outline placeholder on the shared `:focus-visible` base).
- Focused control: `box-shadow: 0 0 0 2px var(--focus-overlay-ring)`. A button also takes `--color-fill-soft-strong` (not a `.color-button` of the `Manual color` row: it keeps its fill and line and takes the ring alone); a text field and the city field keep their fill and line, the ring alone marks them (`docs/visual-style-fill.md` decision 10). In the [window with steps](#the-window-with-steps-window) a `.window-button` and a section tile are an exception too: they keep their fill and take the ring alone; the arrow, the × and the clear button of a field take the fill and the ring.
- Primary button focused: keep the primary fill; same ring.
- Segmented: ring on the **whole** `.segmented` capsule when any radio has `:focus-visible`; inner option outline suppressed in overlays.
- Switch `Grid lines` of the action panel: the ring of the buttons beside it (`.grid-bar`), in both states.
- Chip (the `On tile` row): each chip draws its own ring on its own capsule when its check box has `:focus-visible`; the group draws none.
- A starter row of the first-run wizard (`.onboarding-wizard__starter`): an inner 2px `--focus-ring` shadow on the row surface, inside it because the list scrolls and would clip an outer ring; in forced colors a 2px `Highlight` outline at -2px offset.
- The locked list of starter rows (`[data-starters-locked="true"]`, a keyboard stop): a solid 2px `--focus-ring` outline, offset 0, radius `--radius-control`.
- Colour input (the `Manual color` row): the same soft ring as the other fields; it is not dimmed (the row is absent unless Manual is checked).
- Desk reveal after the first-run city modal closes: `desk-reveal`, opacity 0 to 1, 200 ms `ease-out`, once, on the whole grid
  (`#favorites[data-reveal]`); none with reduced motion.

Tests in `test/focusTokens.test.js` guard contrast and overlay replacement rules.

## Grid lines and the drop highlight

`docs/grid-lines.md`. In edit mode, while `#favorites` carries `data-grid-lines`, `.desktop-grid::before` draws the contour of every cell: one static layer under the tiles, masked with
`--grid-line-shape` in steps of a cell and its gap, coloured `--grid-line`. It is as high as the window or the grid (`max(--rows, --window-rows)` steps), starts half a gap above and left of
the first cell and takes no pointer events of its own. There is no motion, and there are no lines outside edit mode.

| Drop highlight | Look | Forced colors |
|----------------|------|---------------|
| Free place | A solid 2px edge in `--color-primary`, the opaque fill `--drop-fill`, under the tiles | edge `Highlight` |
| Taken place | A solid 2px edge in `--color-danger`, `--drop-stripes` over `--drop-veil`, over the tiles that take it, under the dragged tile and the remove buttons | edge and stripes `CanvasText` |

No state of the highlight is dashed.

## Page layers

The page has a weak glow and a grain, drawn by the pseudo-elements of the root element in `src/newtab.css`, so no element is added to the
page. They depend on `html` having no background of its own: the `body` background still reaches the canvas, and the layers sit above it
and below all content.

| Layer | Image | Opacity | Mask |
|-------|-------|---------|------|
| `html::before` (glow) | `--page-glow-image`: four radial gradients, the cool colour at the top left (`60vmax 46vmax at 0% 0%`), the violet at the top (`40vmax 30vmax at 22% 0%`), the warm colour at the bottom right (`62vmax 48vmax at 100% 100%`), the peach at the bottom (`40vmax 30vmax at 76% 100%`) | `calc(var(--page-glow-strength) * var(--page-texture))` | none |
| `html::after` (grain) | `--page-grain-image`, repeated | `calc(var(--page-grain-strength) * var(--page-texture))` | `--page-grain-mask` (`-webkit-mask-image` too, for Chrome before 120) |

Both layers are `position: fixed; inset: 0; z-index: -1; pointer-events: none; content: ""`. They have no animation, no
`will-change`, no blend mode and no filter. Their only transition is the `--page-wallpaper-fade` crossover with the wallpaper layers
(`body::before`, `body::after`, see [Page texture](#page-texture)): it exists only after the first change of the moment (`data-page-fade`) and only with
`prefers-reduced-motion: no-preference`, so with reduced motion the layers change at once. They are inert (no hit
test, nothing announced). The centre of the page stays flat: the four ellipses are in the corners and the grain is masked out elsewhere.

- **The switch.** `--page-texture: 0` draws the plain page: both opacities become 0. It is the whole of the off state; a test or a design
  review sets it on `:root`.
- **More contrast.** `@media (prefers-contrast: more)` in `design-tokens.css` sets `--page-texture: 0`.
- **Forced colors.** `@media (forced-colors: active) { html::before, html::after { display: none; } }` in `newtab.css`: the page is the
  system `Canvas`.
- **A ceiling on the grain.** `--page-grain-strength` is `0.035` in light and `0.05` in dark and may be lowered by design review, never
  raised: the peak alpha of a grain pixel is `0.9 * strength`, and every text and edge ratio of AS-VLG-12 holds on the grained page with
  the starting values. The grain shows only where the glow is.
- **Contrast on the glow.** Text, muted text and danger text keep 4.5:1, the hover edge of a tile, the dashed edge of a stale tile and of
  the hint tile (`--tile-edge`) and the focus ring keep 3:1, measured on the pixels of the glowing page. The smallest margin is
  the light-theme hint edge against the page with its shadow (3.25 at the bottom side in the top left corner, floor 3). Spec `docs/visual-language-font-glow.md` AS-VLG-12 and `docs/tile-groups.md` AS-TG-05.
- **Pixel comparisons.** A test that compares the pixels of a tile or a dialog with another build sets `--page-texture: 0`, or it sees
  glow pixels around the subject.

## Icons

Every icon is a Lucide path in `src/icons.js`, drawn in a 24 by 24 viewBox with `stroke="currentColor"`, round caps and joins, no fill.
`createIconNode(name, { size, className })` creates it. The stroke width is not written in the SVG or in JavaScript: `.icon svg` in
`newtab.css` sets `stroke-width: var(--icon-stroke)` (`2`), and `.icon--lg svg` sets `var(--icon-stroke-lg)` (`1.5`).

**The rule goes by the size the icon is created with** (`LARGE_ICON_MIN = 20`), not by the size CSS draws it at: an icon created at 20 px or
more gets the class `icon--lg` (the Edit grid, Add and Settings tiles, created at 20px). A weather glyph is created at 16px and drawn at 24px on a 2x2
tile by CSS; it keeps stroke 2. The sizes used: 18px by default (also the pin of the hint tile on a 1x2 tile), 16px (weather metric glyph, and the eyes of the `On tile` chips and of the switch `Grid lines`), 12 and 14px (retry glyph,
remove badge), 20px (the system tiles: `grid3x3`, `plus`, `settings`). `src/icons.js` holds no `stroke-width`; `test/tokenOnly.test.js` pins that.
`scaling` is used twice, at 18px: on `Size for all…` in the panel and on `Change sizes` in its dialog.

**The plus of the Add tile is moved by half a pixel.** Created at 20px the plus is two straight lines through the middle of a 24 box with a stroke of 1.25px, so each line's centre falls on the boundary between two pixel rows and, at device scale 1, no pixel is fully dark (the plus measured 9.6:1 against 14.76:1 for the curved gear of Settings). One rule, `.chrome-tile[data-widget-id="chrome:add"] .icon svg { transform: translate(0.5px, 0.5px) }`, puts the line on whole pixels; no other icon is moved and the stroke rule by creation size is unchanged (a heavier stroke token was decided in advance and was not needed).

## Components

All heights are **border-box** (`box-sizing: border-box` globally).

### `.button`

- A capsule: `border-radius: var(--radius-pill)` (**999px**). `min-height: var(--control-height)` (**40px**), padding `0 var(--control-padding-x-button)` (**14px**
  at the sides) and the icon gap `var(--control-gap-icon)` are as before, so no dialog row and no footer changed height. The fields keep `--radius-control`.
- Edge `var(--control-border-width)` solid `var(--control-edge)`: transparent, a line with `prefers-contrast: more` (secondary `var(--color-border-control)`, danger `--color-danger`, accent `--color-on-accent`). `Reset grid` on the unreadable-grid screen keeps a standing `--color-border-control` line and the fills `--color-surface`, `--color-fill-soft`, `--color-fill-soft-strong`: it stands alone on the page
- Variants and states. Hover and pressed change the fill only:

  | Variant | Rest | Hover | Pressed | Text |
  |---------|------|-------|---------|------|
  | Secondary (`.button`) | `--color-fill-soft` | `--color-fill-soft-strong` | `--chip-fill-included-hover` | `--color-text` |
  | Primary (`.button--primary`) | `--color-primary` | fill and edge `--color-primary-hover` | as hover | `--color-on-primary` |
  | Danger (`.button--danger`) | `--color-fill-soft` | `--color-fill-soft-strong` | `--color-fill-soft-strong` (one step darker takes the red text under 4.5:1) | `--color-danger` (4.78:1 or more) |
  | Accent (`.button--accent`) | `--color-accent` | `--color-accent-hover` | `--color-accent-pressed` | `--color-on-accent` (12.08:1, 10.55:1, 8.91:1) |

  In the dark theme the primary button is a light capsule with dark text.

  **Yellow only in the wizard.** `.button--accent` is the yellow button of the first-run wizard: Continue on step 1 and Finish on step 2, and the active pills of its strip
  (`.onboarding-wizard__pill--active`). It is the one place where the main button of a screen is not black or light (`docs/visual-language-moments.md` decision 4); the Save of the
  Change city window, which shares the form with step 1, and the main button of every other dialog stay `.button--primary`. Size, icon, words and behaviour are the primary button's;
  hover and pressed change the fill only, focus keeps the fill and takes the ring of the dialogs, disabled is the shared opacity. Keyboard focus keeps the fill under hover and pressed too. In forced colors the system draws `.button--accent` as it draws any button: hover and
  pressed are the system's, and what differs is the focus and the disabled state (a ruling of `docs/visual-language-moments.md`, not a defect). The pill is 1.54:1 against the light card: it is not a control, and the step is also in the name of the strip.
- Focus in a dialog is the soft fill and the 2px `--focus-overlay-ring` (a primary button keeps its fill); elsewhere the 3px `--focus` outline at 2px offset; both follow the capsule. The exception outside a dialog: the two buttons and the switch `Grid lines` of the edit-mode panel and `Undo` in the strip (`.grid-bar :is(.button, .chip):focus-visible`) take the 2px `--focus-overlay-ring` with a transparent outline.
- Disabled: `opacity: var(--control-disabled-opacity)` (**0.62**) and `cursor: default`. The busy cursor is not the button's: it belongs to the busy container (see **Busy**
  below), so an idle-disabled button (an empty city field, an unchanged Save) shows the ordinary arrow
- Forced colors: the system draws the border and the text; nothing sets a colour there
- Modifiers: `.button--primary`, `.button--danger`, `.button--accent` (the first-run wizard only)

**Busy.** A request that runs (a city search, the first-run wizard writing, the Reset grid removal, the write of Tidy up, of Size for all and of an import, the read of a file that Add or Save waits for) puts `aria-busy="true"` on its container
(`.city-modal__dialog`, `.onboarding-wizard`'s step, `.desktop-dialog`; the window with steps has its own rules, see [its section](#the-window-with-steps-window)). The container shows `cursor: wait` and takes the pointer events of its disabled controls
(`pointer-events: none` on them), so the cursor under the pointer is `wait`. In a `.desktop-dialog` every `button` shows `wait` too, also one that stays enabled (Cancel, `Choose file…`); text fields keep the text cursor, they still work. While the browser's location answer is awaited the dialog is not `aria-busy` (its link must
stay usable), so Save and Cancel have a rule of their own (`:has(.city-location-link[aria-disabled="true"])`, `cursor: wait`). The wizard's starter rows show `wait` on the row
while Finish writes. Add link and Edit link are `aria-busy` only while a press of Add or Save waits for a file that is being read (`docs/icon-upload.md` decision 2); their write, and the write of Edit weather, shows no disabled control and needs no busy state.

### `.favorite-input`

- Text fields in link forms and city search
- `min-height: var(--control-height)` (**40px**) in all contexts (no taller city field)
- Padding `0 var(--control-padding-x)`; radius **14px** (`--radius-control`)
- Border `var(--control-border-width)` solid `var(--color-border-control)`: a standing line, because one types in it
- Placeholder: `var(--color-text-muted)`, `opacity: 1`, >= 4.5:1 on the panel, which is the fill at rest and in focus (one rule in `controls.css`)
- The colour field (`.favorite-color-input`) has the same edge. Chrome leaves a colour input out of forced colors, so there it shows the tokens, which go by the system theme

### `.icon-button`

- Two users with a muted icon and no line at rest: the clear control of the city field and **Remove picture** on the card of the `Picture` row
- Clear control in the city field: **36x36px**, `border-radius: var(--radius-control)` (**14px**)
- Position inside the 40px field: **2px** inset from top and right (centred vertically)
- The slot rule (`docs/visual-style-fill.md` decision 7): an action inside a field is one 36px slot at its right end with a muted icon. A button of its own (this one) has its own hover fill (`--color-fill-soft-strong`) and ring, and its icon turns `--color-text` on hover and focus; a hint for the whole field (the chevron of `.city-field`) has no states of its own

### `.segmented` / `.segmented__option`

- Radiogroup pattern (Icon, Color, Size, Alignment, and the `City label` row of Edit weather): a capsule **track** with a **thumb** that marks the selected option. Not a toggle switch: the one on/off control is the chip group below
- Track: `.segmented` is `border-radius: var(--radius-pill)`, a 1px `var(--control-edge)` edge (transparent at rest, `--color-border-control` with more contrast), fill `--segment-track` (`--color-fill-soft`), outer height **40px** minimum (`min-height`); `overflow: hidden` stays (it clips the forced-colors fill to the capsule). There are no dividers between options: the thumb says where the choice is
- Option: `min-height: calc(var(--control-height) - 2 * var(--control-border-width))` giving **38px** at the default font size; a label that wraps at a larger browser font makes all options of the group (and the group) taller, nothing is cut by the group's `overflow: hidden`. The whole option is the hit target
- Option padding `4px clamp(4px, calc(16px - 0.5rem), 8px)`: the 4px above and below matter only for a wrapped label; the side padding is 8px at the default browser font, 6px at 20px and 4px at 24px and above. In a dialog up to 451px wide it is `0 5px` with `white-space: nowrap`; in a window at most `14.4rem` wide (the browser's default font size times 14.4: 230.4px at 16px, never matching, 288px at 20px, 345.6px at 24px, bound included) `padding-inline: 1px`, for every dialog segment and chip (`docs/visual-language-font-glow.md` decision 2)
- The `Icon` group (`.segmented--icon`: `Site`, `Letter`, `Emoji`, `Custom`, four equal options) has **3px** at the sides instead (the inset
  of the thumb), 1px in windows of `14.4rem` and narrower like every group, and **0** in windows of `12.5rem` and narrower (250px at 20px,
  300px at 24px). Where its labels do not fit beside the row label it goes under it (`flex-wrap` on the row), also in a wide window at a
  browser font of 32px. A label that does not fit a quarter of the group makes its own option wider (`docs/emoji-icon.md` decision 1)
- Font `--font-size-sm` (**13px** at the default font size). Unselected: `--color-text-muted`, hover `--color-text`. Selected: `--color-text` and weight **600** (`--font-weight-control`)
- **Thumb:** the selected option's `::before`, inset `--segment-thumb-inset` (3px, a length written once in `controls.css`), `--radius-pill`, fill `--segment-thumb` (white in the light theme, `#4b463d` in the dark one), `--shadow-thumb` (light only) and a 1px `--control-edge-selected` edge, transparent at rest. When a label wraps the option grows and the thumb with it. The label is above the thumb (`z-index`), so no text is painted under it. `pointer-events: none`: the option stays the hit target
- **State is never colour alone.** The thumb against the track is 1.21:1 in the light theme and 1.50:1 in the dark one (accepted exception, decision K1 of `docs/visual-style-fill.md`). The cues beside it are the weight 600, the text colour and, in the light theme, the shadow; with `prefers-contrast: more` the thumb has a `--color-text` ring. No transition: the thumb appears on the chosen option at once (it does not slide), so reduced motion has nothing to switch off
- Focus: the ring of the whole group, `0 0 0 2px var(--focus-overlay-ring)` plus a transparent outline for forced colors; it follows the capsule. The option's own inner outline is off in dialogs. Arrow keys move the selection of a radio group
- **Size shapes.** Each Size option carries one solid shape in `currentColor` (`.segmented__glyph`, radius 2.5px, no outline, no field behind it), a unit of **7px**: 7x7, 7x14, 14x7, 14x14, centred in a **14x14** slot, so the texts start at one place inside each option. In windows of 451px and narrower the unit is **5px** and the slot 10x10. Above a 24px browser font the slot shrinks, to 8px (6px in the narrow window) at the least, and in windows of 300px and narrower it is always 6px, because the text of the four sizes needs the room. The shape is drawn as a border, so forced colors keep it (`docs/visual-style-fill.md` decisions 4 and 12)
- Forced colors: the selected option takes `Highlight` and `HighlightText` with `forced-color-adjust: none` (the fill and the shadow do not survive; without the opt-out Chromium paints a Canvas backplate under the label), clipped to the capsule by the track, and the thumb is not drawn.
- One look: the group exists only in dialogs today and its look is written once in `controls.css`; `surfaces.css` keeps only the focus ring and the forced-colors rules

### Chip group (the `On tile` row, `.chip-group` / `.chip`)

Replaces `.segmented--toggle` (run 62, `docs/visual-language-controls.md` decision 3). `div.chip-group[role=group]` named by the row label holds two `label.chip`, one checkbox each (`Name`, `Link`; accessible names `Name on tile` and `Link on tile`, which start with the visible text). `createToggleGroup` builds it, using `createSegmentedOption` with the variant `"chip"` (`docs/tile-text-options.md` decision 4 for the behaviour; the look is this section).

- A chip is a capsule: height `--control-height` (40px, so the row is 60px high), `--radius-pill`, 1px border, side padding `--control-padding-x-button` (14px), 8px in windows of 451px and narrower and 4px in windows of `14.4rem` and narrower (the thresholds of the segments). The two chips are equal in width (`flex: 1`, `min-width: 0`) with a gap of `--form-footer-gap` (8px). A label never wraps below 451px
- **Included** (checked): fill `--color-fill-soft-strong`, text `--color-text` (13.57:1 light, 10.75:1 dark), weight 600, the open eye; under the pointer, at rest and while it presses, `--chip-fill-included-hover`; a press by the keyboard keeps the fill, and the eye tells the change. **Excluded**: fill `--color-fill-soft`, text `--color-text-muted` (5.39:1 light, 5.56:1 dark), weight 400, the crossed-out eye; under the pointer `--color-fill-soft-strong` with `--color-text`, on the switch `Grid lines` also while it is pressed by the keyboard. The edge is transparent (`--control-edge`, `--control-edge-selected`). The main button of the dialog is the only capsule filled with `--color-primary`
- Glyph: `.chip__glyph`, a slot of `--glyph-eye` (16px) that stays in both states, so a chip and its text do not move when it is toggled; it holds both icons, `eye` (seen while the chip is included) and `eyeOff` (while it is not), drawn in `currentColor` and hidden from assistive technology (`docs/grid-lines.md` decision 11). There is no box. The bold-face reserve of the label is kept
- State is cued by the eye first, then the weight 600, the text colour and the fill, never by the fill alone (included against excluded is 1.13:1 light and 1.17:1 dark)
- Focus: each chip draws its own ring (`0 0 0 2px var(--focus-overlay-ring)` plus a transparent outline) around its capsule; an included chip keeps its fill. Each checkbox is a Tab stop; Space toggles it; arrow keys do nothing
- Forced colors: an included chip takes `Highlight` and `HighlightText` (`forced-color-adjust: none`), an excluded one the system button colours; the eye follows `currentColor`
- No transition or animation. With `prefers-contrast: more` an excluded chip has a `--color-border-control` edge and an included one a `--color-text` edge

### The two-tone title

Classes `.two-tone-title__lead` and `.two-tone-title__tail`.

The heading of the Delete dialog only: `Delete link?` and the link's name, muted, on lines of its own (`docs/visual-style-fill.md` decision 8). Every other title (Hide <metric>?, Reset grid?, Tidy up the grid?, both steps of the first-run wizard, the forms, the city window) is one text in one colour and weight 700 and wraps only where the card is too narrow.

- Markup: the `h2` keeps its id and its classes and holds `span.two-tone-title__lead`, one text node `" "` and `span.two-tone-title__tail`, so its `textContent` is the lead, a space and the tail: the accessible name is one sentence. `createTwoToneTitle(heading, text, leadWords)` builds it, with the pure `splitTwoToneTitle(text, leadWords)` of `favoritesShared.js` choosing the split by the number of lead words; text goes through text nodes only
- Lead: `--font-weight-title` (700), the heading's own colour. Tail: `--font-weight-title-tail` (500) in `--color-title-tail` (`--color-text-muted`, 4.5:1 or more on the card in both themes: the tail is 18px, under the 24px that counts as large text, so it holds the full ratio), on its own line. Both parts are `--font-size-title` and the heading keeps its line height and the bottom margin of every title with a subtitle (see [Modal titles](#surfaces))
- The tail is a clamped box: `display: -webkit-box`, `-webkit-box-orient: vertical`, `-webkit-line-clamp: 2`, `overflow: hidden`, `overflow-wrap: anywhere` (computed `display` is `flow-root`, measured in Chromium 153). A long link name in the Delete dialog takes two lines at most and ends with an ellipsis, and a very long word never widens the card
- The split: `Delete link?` and the link's name (`item.label`, else `item.domain`)
- The dialog is taller by the one or two lines of the name, and by nothing else
- Forced colors: both parts take the system text colour; the second line is still a second line

### The tooltip (`.tooltip`)

One shared element, `role="tooltip"`, appended to `body`. `showTooltipFor` places it with `placeTooltip` (above the trigger if it fits, else below, clamped to the viewport) and sets `data-side` (`top` or `bottom`).

- **Hoverable** (WCAG 1.4.13). A tooltip the pointer opened is `pointer-events: auto` and stays open while the pointer is on the trigger, on the tooltip or on the bridge between them. The bridge is the tooltip's own `::before`, `--tooltip-gap` (8px, equal to the gap `placeTooltip` leaves) high, on the side that faces the trigger (`data-side`); there is no timer. It closes when the pointer leaves all three, on Escape, on a scroll of the document, a wheel or touch move, and on a resize. It never shows in edit mode or during a drag
- **Owner.** `showTooltipFor(trigger, owner)` stores who opened the tooltip, `keyboard` (`:focus-visible` focus) or `pointer`, when it is shown; it is never worked out again later. A tooltip the keyboard owns stays while the focus stays, whatever the pointer does; it closes when the focus leaves the trigger
- **Pass-through** (`data-passthrough`, `pointer-events: none`, as the tooltip always was): a tooltip the keyboard owns, so a press at its place goes to what is under it (the focused tile's tooltip can lie over another tile); a tooltip the clamp left over its own trigger (`tooltipOverlapsTrigger`, a window too low for either side), where a hoverable tooltip would hide the tile it explains; a tooltip with less than the gap between it and the trigger over the trigger's width (`tooltipPassesThrough`, which includes the overlap test), where the bridge would lie on the trigger's edge and take its presses; and a tooltip whose box covers any other tile of the grid (`tooltipCoversTile`, given the boxes of the other tiles, touching an edge does not count), so a press goes to the tile under it, as on the base; the choice is made when the tooltip is shown and placed, and a pass-through pointer tooltip closes when the pointer leaves its trigger. Only a tooltip the pointer opened, that clears its trigger by the gap and covers no other tile is hoverable
- The three system tiles show their names in this tooltip outside edit mode (`data-tooltip-label`); it repeats the accessible name, so it is not a description
- The tooltip is not a control: a press on it does nothing (no drag, no dialog, no focus), its text can be selected, and it has no new role
- Price (accepted): while a pointer's tooltip is open it covers a part of the tile above or below the trigger, and the trigger's hover edge is not drawn while the pointer is on the tooltip. In the 360 by 600 and 500 by 800 windows the tooltip of the weather tile covers the centre of the Edit grid tile; there the tooltip is pass-through, so a press on Edit grid enters edit mode at once, and the price is that the text of that tooltip cannot be pointed at or selected

### The Add menu (`.add-menu`)

`Add weather tile…` does **not** open a submenu: the same `div[role=menu]` is emptied and refilled with one item per hidden metric, its `aria-label` changes from `Add` to `Add weather tile`, and the focus goes to the first new item. The item therefore has no `aria-haspopup` and no `aria-expanded`: they would promise a popup that opens beside the item while the item stays, which does not happen (the item is gone after the click). What tells a screen reader user is the item's name with its ellipsis, the menu's changed accessible name and the focus move. Escape closes the whole menu. Not taken: a real submenu with a second popup, a Back control or arrow-key navigation between levels. The Add tile itself, which opens the menu, keeps `aria-haspopup="menu"`.

### The description of the city window (`.city-location-group`)

The paragraph under the title of the city window (`.city-modal__description`) and of wizard step 1 (`.onboarding-wizard__step-description`) is built by `createCityLocationDescription`: a words node, `span.city-location-group` and a node for the rest of the sentence (`Search for a city or `, the group, nothing; `Enter a city, `, the group, ` or skip for now.`). The group holds the link `use your location` and the first character after it (`.` or `,`) and is `white-space: nowrap`, so a line never holds that character alone and never starts with it. The link inside keeps `white-space: normal` and `max-width: calc(100% - 0.3em)` (the character is 0.27em wide), so the group never makes the dialog scroll sideways and a long link still wraps inside itself. Both paragraphs also wrap with `text-wrap: pretty` and keep `overflow-wrap: anywhere`. The three words nodes carry `data-city-location-words`: while the position is looked up they are hidden and the link alone is the line (`syncLocationLink`). `textContent` is the string the product always had. The price: in a city window of 318 to 321px at 16px the link starts the second line together with its `.`.

Under this paragraph wizard step 1 has one more line, `p.onboarding-wizard__sync-note` (`Already use Quiet Tab? Your grid will appear when Chrome syncs it.`,
`--font-size-xs`, `--muted`, plain text, not a control), 4px below the subtitle and 20px above the city field: the third line of the group of the title (see [Modal titles](#surfaces)). It is the first child of the form; its first 16px are drawn above the form's top edge, where the pinned button row does not reach;
a window up to `23em` or 288px high (the larger) does not show it. The city window does not have it
(`docs/new-device-onboarding.md` decision 3).

### `.favorite-color-input`

- **48px** wide, **40px** tall, radius `--radius-control` (**14px**), border `var(--color-border-control)`, no padding: the colour reaches the edge on all sides and follows the corners
- The first control of the row `Manual color` (`aria-label` `Manual color`), shown only while the `Color` segmented control has `Manual` checked; there is no dimmed state

### The `Manual color` row (`.color-control`)

`docs/manual-color.md`. A column of lines, **8px** apart; the row label stands level with the first line.

| Line | Parts |
|------|-------|
| 1 | `.favorite-color-input`, the value (`.favorite-input.color-value`: side padding **8px**, ordinary digits, see [Typography](#typography)), Copy (`.color-button.color-copy`), **8px** apart |
| 2 | a `.segmented` of `HEX`, `RGB`, `HSL` and the picker (`.color-button.color-pick`) under Copy; without `EyeDropper` the segmented control has the whole line |
| 3 | `.color-preview`, **36px** high, radius `--radius-control`: two equal halves `Light` and `Dark` with the fill and the text of a tile in each theme (`--sample-light-*`, `--sample-dark-*`), the words at **13px**, weight **600**; the same on a light and a dark page, hidden from assistive technology |
| 3, with an error | `.color-error` (`role="alert"`, `--color-danger`, `--font-size-sm`) in the place of the preview and of its height, so nothing below moves; it reaches **8px** into the side padding of the dialog. The field gets the `--color-danger` edge only when the error is about the value |
| 4 | `.color-swatches`: up to 8 circles of **28px**, **6px** apart, the colours of the other links; no line when there are none |

- **`.color-button`**: `.icon-button` of **40x40px** with a standing `--color-border-control` line; hover `--color-fill-soft`; focus the 2px `--focus-overlay-ring`. Unavailable (`aria-disabled="true"`, still a stop of Tab): the edge is `--color-border` and the icon has `--control-disabled-opacity`, the ring stays whole. A copy shows the icon `check` for 1.5 s.
- **`.color-swatch`**: a radio drawn as a circle with a `--color-border-control` line. The chosen one has a **16px** `check` in `--swatch-mark-ink` or `--swatch-mark-paper`, by the contrast with its colour. Hover: a 2px ring of `--color-fill-soft-strong`; focus: the 2px `--focus-overlay-ring` behind a 2px gap.
- **Forced colors**: the preview and the circles keep their colours; the edges and the rings are `CanvasText`.

### The `Color` row (`.favorite-form__color-controls`)

- `Color`: a `.segmented` radiogroup of three options, `None`, `Auto`, `Manual` (Add link starts on `None`), in a column with the hint line under it
  (`p.favorite-form__hint`, `--font-size-xs`, `--color-text-muted`, `Softened so the tile reads well in light and dark.`, `text-wrap: pretty`), shown while `Auto` or `Manual` is checked; the radiogroup
  carries `aria-describedby` with the hint's id only while the hint is shown. The row aligns its label with the segmented control, not with the column.
- The dialog grows by the hint and by the `Manual color` row when they appear.
- When `Manual` is chosen in a dialog that scrolls, the dialog scrolls, instantly and by the least amount, so that the whole `Manual color`
  row and `DIALOG_SCROLL_MARGIN_PX` (5px) are above the top of the sticky footer. It never scrolls up, never moves focus and reserves no
  space (`scrollDialogRowIntoView` in `newtab.js`; spec `docs/visual-language-font-glow.md` decision 8).

### The `Emoji` row (`.favorite-form__row--emoji`)

- Right under `Icon`, in the layout only while `Emoji` is chosen (the pattern of the `Picture` row): a `.favorite-input` named `emoji`
  (no placeholder, autocomplete and spelling check off) and, 6px below it, `p.favorite-form__emoji-hint` in the style of the `Color` hint. Both
  stand in `.favorite-form__control-column`, and the row aligns its label with the field, as the `Color` row does.
- The hint: `Press Control + Command + Space to pick one.` on macOS, `Press Windows + period to pick one.` on Windows, `Type or paste one emoji.`
  elsewhere. It is the field's description; an error of the field comes before it.
- One emoji stays in the field after every edit. When `Emoji` is chosen in a dialog that scrolls, the dialog scrolls by the least amount to
  show the whole row (`scrollDialogRowIntoView`, the rule of the `Manual color` row). Spec `docs/emoji-icon.md` decisions 2 to 4.

### The `Picture` row (`.favorite-form__row--custom-icon`)

In the layout only while `Custom` is chosen, under `Icon` and `Emoji`; a `.favorite-form__control-column`, 6px apart. The label stands level with the first control. Spec `docs/icon-upload.md` decisions 1, 2, 3 and 7.

| Part | No picture | A picture | The picture is not on this computer |
|---|---|---|---|
| `.favorite-input` named `customIconUrl` | shown | hidden | hidden |
| `.picture-card`, 40px high, 10px between its parts (`.picture-card__thumb`, a 40x40 thumbnail of `--radius-control` on `--color-fill-soft` with the picture at 28x28; `.picture-card__name`, one line with an ellipsis, line `--line-height-whole`, whole in `title` for the file name and for `Not on this computer`; a 36x36 `.icon-button` **Remove picture**, no line at rest) | hidden | the picture and the file name | the letter and `Not on this computer` |
| `.button.picture-choose` (full width, 40px, icon `upload`; `Reading the file…` after 300 ms of a read) | shown | hidden | shown |
| `.picture-error` (`--font-size-sm`, 13px; `--danger`; `role="alert"`; in the page only while there is an error, and then first in the description of the button) | under the button | - | between the button and the explanation |
| `p.picture-rules` | shown | hidden | hidden |
| `p.picture-stays` (with a stored picture it ends with the warning about the other devices) | shown | shown | hidden |
| `p.picture-missing` | hidden | hidden | shown |

The three texts take the look of the `Emoji` hint. Choosing `Custom` in a dialog that scrolls shows the whole row (`scrollDialogRowIntoView`).

### `.city-field`

- The City row control of Edit weather: one `<button type="button">` of a field's size (`min-height: var(--control-height)` **40px**, radius **14px**), filled and without a line,
  because one does not type in it: `--color-fill-soft`, hover and pressed `--color-fill-soft-strong`; edge `--control-edge`
- With a city: the city label (`data-weather-dialog-city`, one line with ellipsis, the full label in `title`) and a chevron, `chevronRight` 18px in a **36x36px** slot
  (`.city-field__chevron`, `--color-text-muted`, `--color-text` while the field is hovered; the field's right padding is 2px). The word `Change` is visually hidden and stays in the accessible name
- With no city: the single muted line `Set a city`, no chevron
- Accessible name through `aria-labelledby` (row label, value, hint)
- Focus in dialogs: the 2px overlay ring alone, the fill stays; `disabled` (no weather service) uses `--control-disabled-opacity`
- Replaces the former `.text-button` and `.desktop-dialog__city` row; `.text-button` no longer exists

### The starter rows (`.onboarding-wizard__starter`)

- A label of **48px** around a check box: icon 22px, label, box. Fill `--color-fill-soft`, hover `--color-fill-soft-strong`, checked or not, edge `--control-edge`; an unchecked row reads
  off by the grey faded icon, the muted label and the empty box, which keeps its 3:1 line. The letter chip and the pending chip are one fill step from the row, at rest and on hover (`--wizard-chip-fill`, `--wizard-chip-fill-hover`)
- The list is a grid with a gap of 8px, in reading order. The number of columns follows the width of the list in its own font (`@container`, 20em and 280px): two in windows of 360px and wider at the default
  browser font, one at 320px or with a 32px font. In two columns the list has no height limit and no scroll of its own; in one it is 4.5 rows high (248px) and scrolls, so the row cut in half shows that there are more
  (`docs/visual-style-fill.md` decision 9)

### The picture of Size for all (`.size-stage`)

The dialog `Size for all tiles` (`docs/size-for-all.md`): the title in one tone, the picture, the size control of the tile forms (as wide as the card, named `Size`, no visible label), one caption and the footer.
The title has 12px under it, the picture 14px, the size control 12px, the caption 16px.

- **Frame.** As wide as the card, `--radius-tile`, a 1px `--color-border` outline inside the box (on `::after`, over the tiles and the fade; forced colors keep it), `--stage-image` over `--color-bg`. It is as high as three rows of cells with their gaps plus 8px above and below: **248px** at 72px cells, **224px** at 64, **196px** at 56. In a low window it gets lower, down to one row plus 12px (**84px** at 72px cells, **68px** at 56), so that the size control stays in view above the footer.
- **Tiles.** Copies of up to 12 tiles of the grid, in rows of four cells, drawn as on the grid at the marked size, without the remove button and the jiggle; a block smaller than the frame stands in its middle. What does not fit is cut at the bottom under a 44px fade, `--stage-fade`.
- **Movement.** Another size moves the tiles to their new places and sizes in **420ms**, `cubic-bezier(0.3, 0.9, 0.3, 1)`; their text changes at once. Nothing moves when the dialog opens. With `prefers-reduced-motion: reduce` the new places are there at once.
- **Only a picture.** `inert` and `aria-hidden`: no focus, press, hover or tooltip; a press on it does nothing and leaves the dialog open. The caption says in words what matters.
- **Caption.** Four paragraphs (`.size-for-all__text`, one for each size) lie in one grid cell of `.size-for-all__texts`; only the one of the marked size is visible, so the card keeps the height of the longest and nothing moves. The size at its start is bold, in `--color-text`.

### Modal actions

- Every dialog and the city modal ends with the same row (`.favorite-form__footer`, `.city-modal__actions`): exactly **two** buttons,
  50/50 (`flex: 1`, `min-width: 0` so that a label that is wider than its half wraps inside the button instead of
  pushing the button out of the card, `docs/backlog-closeout.md` decision 8). That happens at an enlarged font, and for `Change sizes` also at the default font in a narrow window:
  it takes two lines at 16px in windows of 320 and 360px (the button stays 40px high; one line from 400px), at 20px up to 400px (44px beside a `Cancel` of 40px) and at 24px in every window
  (52px beside 40px). `min-height` **40px**, `gap: var(--form-footer-gap)`
  (**8px**) between them and between icon and label, secondary (`x`, Cancel or Not now) on the left, commit on the right
- The gap above the row is **16px** (`--modal-actions-margin-top`) and **20px** (`--surface-modal-padding`) is the inset under the buttons, made in two ways:
  - the change-city window (`.city-modal__actions`, outside the wizard): `margin-top: var(--modal-actions-margin-top)`, no padding, no `border-top`; the card's own padding is the 20px;
  - a dialog (`.desktop-dialog .favorite-form__footer`) and the first-run wizard (`.onboarding-wizard .city-modal__actions`): `margin-top: 0`, `padding-top: var(--modal-actions-margin-top)` (16px), `padding-bottom: var(--surface-modal-padding)` (20px) and `margin-bottom: calc(-1 * var(--surface-modal-padding))`, so the gap and the inset belong to the row and the layout height is the same. While the card scrolls (`data-scrolls="true"`, kept by a `ResizeObserver`) the row is `position: sticky` at the bottom edge, on an opaque `--panel` fill, with a 1px `--border` line above it (a real border, it survives forced colors) and its `padding-top` is 15px; a fitting card is drawn as before
- Commit icons: `check` (Add, Save), `trash2` on `button--danger` (Delete), `eyeOff` on primary (Hide), `refresh` on `button--danger` (Reset grid), `scaling` on primary (Change sizes), `layoutDashboard` on primary (Tidy up)
- Edit link has Cancel and Save only; Delete lives in edit mode (the minus, then Delete link?)
- Error text (`.desktop-dialog__error`, `.city-modal__feedback .status--error`): `margin: 8px 0 0` (**8px** from the control or last row,
  **16px** to the actions); in a dialog row the control sits 10px above the row's bottom, so the visible gap is 18px. The city modal has no
  feedback reserve: the error appears and goes with the dialog height

### `.weather-form__suggestion` / `.add-menu__item`

- `min-height: var(--control-height)` (**40px**)
- Suggestion rows: padding **`8px 12px`** (`--list-row-padding-y`); a one-line row stays at the **40px** `min-height`, a long name that wraps keeps 8px above and below
- Add menu rows: padding **`0 12px`** (single-line labels)
- Content centred vertically (`display: flex; align-items: center`)
- Radius **14px** (`--radius-control`); hover `--color-fill-soft`

### Four components, drawn ahead (three with no consumer yet)

`.icon-bar`, `.action-strip`, `.tag` and `.counter` are made and shown on the sample page (`docs/design-system-sample.html`, the section "Components drawn
ahead") before any screen builds them (`docs/visual-language-moments.md` decision 5). The strip has its consumer now: "Grid tidied." with Undo (`docs/tidy-up.md`, `src/newtab.js`), which also reads "Sizes changed." (`docs/size-for-all.md`).
The other three wait in `controls.css` and `surfaces.css`. No code in `src/` creates them: a screen that needs one writes the markup below. The ideas that will use them are named
here in words: a bar that switches the weather metric a tile shows (the icon bar), the result
of an import written beside each link (the tag) and the number of links used out of the limit (the counter). Every colour, radius and shadow is a token.

| Component | Size and shape | Tokens | Markup contract |
|-----------|----------------|--------|-----------------|
| `.icon-bar` | A group of **40px** square buttons, 6px inside the panel (5px padding and a 1px edge), **4px** gap, `--radius-popover` (20px) on the panel and `--radius-control` (14px) on the buttons, so the corners stay concentric | Panel `--color-surface` with `--shadow-popover`; hover `--color-fill-soft`; pressed `--color-accent` with a 1px `--color-on-accent` edge; focus: the soft ring of the dialogs | `div.icon-bar[role="group"][aria-label]` of `button.icon-bar__button[aria-label][aria-pressed]`; the state is `aria-pressed`, never a class |
| `.action-strip` | `--radius-modal` (28px) panel with `--shadow-popover`, wraps; one **36px** `.button--primary`, never stretched; the text takes the rest and wraps under it at 280px | `--color-surface` with `--action-strip-image` over it (the text holds 12.57:1 light and 5.97:1 dark on the worst stop); plain with `prefers-contrast: more` | `div.action-strip` holding `p.action-strip__text` and one `button.button.button--primary` |
| `.tag` | At least **22px** high, **9px** at the sides, a capsule, **12px**, weight 600, one line | `--color-fill-soft`, or `--tone-green`, `--tone-orange`, `--tone-red` by `data-tone`; the text is `--color-text` (14.43:1 light on the weakest, 12.04:1 dark) | `span.tag`, `data-tone` absent or `green`, `orange`, `red`; the words are the status, a colour never stands alone |
| `.counter` | At least **24px** high, **10px** at the sides, a capsule, **13px**, weight 600, tabular digits, one line | `--color-accent` with `--color-on-accent` (12.08:1 in both themes) | `span.counter` with the whole text, for example "23 of 25" |

Neither the counter nor the tag wraps: a long number makes the pill wider, and at a large browser font it grows with the text instead of cutting it. In forced colors each of the
four has a visible edge in the system colour, the pressed icon takes `Highlight` and its text, and a disabled one is told from a rest one by the system.

### Form chrome (classes unchanged)

- `.favorite-form__row`: label **100px**, `--font-size-sm`, muted colour. A label with a word that is wider (`Alignment` from a browser font of 28px: 106px, 121px at 32) takes the width of the word, and its control is narrower by as much
- `.desktop-dialog .favorite-form`: no outer border (the legacy `.favorite-form` box reset inside dialogs)
- `.city-field`: the City row of Edit weather (see `.city-field`); the row is the first `.favorite-form__row` inside the form

### The window with steps (`.window`)

One window with a head, a body and steps that open inside it (`docs/window-shell.md`, "Contract": the API, the rules and the scenarios). The tile `Settings` opens it; `src/windowShell.js` builds the shell and every part below, `src/windows.css` draws them. The shell and the parts hold no text of a feature, so another window takes them as they are.

**The shell.** `div.window[role="dialog"][data-step]` holds `header.window__head` (`button.window__back` named `Back` on every step but the first, `h2.window__title`, `button.window__close` named `Close`; both buttons `.icon-button`, **36x36px**, no line at rest), `div.window__body` (a group named by the title) and, when a step has buttons that stay, `div.window__foot`.

- **Size:** `--window-max-width` (**360px**) or the window less `--viewport-margin` on each side, at most the height of the window less the same; `--radius-modal`, `--shadow-modal`, padding `--surface-modal-padding`, a 1px `--color-border` edge. No row of buttons is required.
- **Scrolling:** content higher than the window scrolls in the body between the head and the foot, which then take a 1px line (`data-scrolls="true"`). Where less than **7.5rem** would be left for the body, the whole card scrolls instead (`data-low="true"`); the border grows with the browser font. A new size of the page brings the focused control back into view only if it was in view before it; a scroll the person made stays theirs.
- **Place:** the window opens in the middle; within a step its top edge stays or moves up, never down.
- **Step change:** the body and the foot fade in over **120ms**, the head changes at once; a child of the body with `data-still` does not fade; none with reduced motion.

**The parts.**

| Part | Size and shape | Tokens and rules |
|------|----------------|------------------|
| Section tiles (`.section-tiles`, `.section-tile`, `.section-tile__icon`, `.section-tile__words`, `.section-tile__name`, `.section-tile__value`) | Two columns, **10px** apart, a tile from **112px** high; `data-wide` takes the row, from **64px**, the icon at the left. Where the body has less than `18rem` every tile is wide | `--color-fill-soft`, hover `--color-fill-soft-strong`, `--radius-tile`; the icon in a **32px** square of `--color-surface` with `--radius-section-icon`; the second line `--font-size-xs`, muted |
| Row group (`.row-group`, `.row`, `.row__words`, `.row__name`, `.row__note`, `.row__end`, `.row__value`) | One ground, rows from **48px** with a 1px `--color-border` line between; a row opens a step (button), is a link to a new tab or a plain line | `--color-fill-soft`, `--radius-control`; a note `--font-size-xs`, muted. A disabled row has `aria-disabled`, is dimmed (`--control-disabled-opacity`) and keeps the focus. `data-active="true"` gives a row the look it has under the pointer |
| Ring (`.ring`) | **16px**, at the end of a row: something is still being looked for | One turn in **900ms**; still with reduced motion |
| Row choice (`.row-choice`, `.choice`, `.choice__input`) | The rows of a group over native radio buttons; the marked one has a check at its end, an option that opens a step a chevron after it | A `fieldset` with a hidden `legend`: one Tab stop, the arrows choose. The radio covers its row and takes the press, the focus and the scroll |
| Picture choice (`.picture-choice`, `.picture-choice--picture`, `.picture-choice--icon`, `.picture-choice__picture`, `.picture-choice__name`) | By pictures: three in a row, a picture **96px** high, the name with a check under it. By icons: up to four in a row, 8px between them (down to 4px in a large font), **76px** high, the name inside. Fewer in a row when a large font does not let the names fit inside the edge | The chosen one has a **2px** `--color-text` edge; another picture a 2px `--color-border-control` edge. `.theme-picture` shows the two themes as they are (`--theme-*`), whatever theme the page has |
| Field (`.window-field`, `.window-field__label`, `.window-field__box`, `.window-field__start`, `.window-field__end`, `.window-field__clear`) | A label over a `.favorite-input`; an icon and nodes at the left, nodes and a clear button at the right, the text never under them | The label `--font-size-sm`, weight 600, muted (or hidden for the eye). An error: a `--color-danger` edge on the field and the line under it |
| Buttons (`.window-button`, `.window-button__text`, `.window__actions`) | Capsules from **44px**; in a row of actions they share it, with `data-stack` they stand one under another; outside a row a button is as wide as the window. Icons: `download` for both exports, `upload` for `Choose file…`, `plus` for `Add`, `refresh` for `Replace` | `.window-button--primary` is `--color-primary` (the text colour with the surface on it), `.window-button--soft` the soft fill, `.window-button--danger` is filled (`--danger`, hover `--danger-hover`) |
| Text (`.window__text`, `.window__note`, `.window__lines`, `.window__error`) | The explanation at the top of a step (`--font-size-md`), and what it explains (`--font-size-sm`), both muted | A result is a `status`, an error an `alert` in `--color-danger`; an empty line stays in the accessibility tree |
| Folder rows (`.folder-list`, `.row.folder-row`, `.folder-row__input`, `.folder-row__box`), in `src/surfaces.css` | A row group whose rows are labels from **42px** over native check boxes, a level **18px** to the right (five levels at most); a drawn **20px** box, the name, the number. The list scrolls by itself: from three rows and a half to six and a half, as `100vh - 24rem` allows, always one-line rows and a half (from Chrome 125), so a cut row shows that there are more. In a row higher than the list the box and the number stay in view while it has the focus | A `role="group"`, every row a Tab stop. The box is `--panel` with a 1px `--border-control` line, corner 6px; marked and mixed it is `--primary` with a check or a dash in `--primary-contrast`. In forced colors the box has a `CanvasText` edge, marked and mixed it is `Highlight` |
| Numbered lines (`.numbered-lines`), in `src/surfaces.css` | A block with an ordered list of what to do outside the page | `--soft-fill`, `--radius-control`, `--font-size-sm`, a `--control-edge` line |
| Stage (`.tile-stage`, `.tile-stage__tile`) | **176px** high, one tile at its real size in the middle; another size takes **420ms**, none with reduced motion | `--radius-tile`, `--stage-image` over `--color-bg`, a 1px `--color-border` outline inside the box; `inert` and hidden from a screen reader |

**Work.** A working button has `aria-busy="true"` and the wait cursor; after **200ms** its text says what is done and it is dimmed (`data-working`), with its icon and its width kept. While the caller writes it puts `aria-busy="true"` on the window: then the wait cursor stands over the whole of it.

**Focus** is the ring of the dialogs: **2px** `--focus-overlay-ring` with a 2px gap of `--color-surface` around a button, a tile, a picture, the arrow and the close button, and **inside** a row (a gap would be cut by the group). A transparent outline is what forced colors draw.

**More contrast and forced colors.** With `prefers-contrast: more` the arrow, the close button, the tiles, the groups and the soft button take the `--color-border-control` line (`--control-edge`). In forced colors every control and group has an edge in a system colour, the chosen picture has the edge `Highlight` and keeps its check, and the pictures of the themes keep their own colours. A choice by icons has no check: the chosen one takes a second 2px `Highlight` line outside its edge, which moves nothing, the gap there is 8px and the focus ring stands 4px off.

## Surfaces

| Surface | Key rules |
|---------|-----------|
| `.desktop-backdrop` | Fixed full screen, z-index 100, `--surface-backdrop` |
| `.desktop-dialog` | Centred dialog card, z-index 101, modal padding, radius and shadow, max-height `100vh - 32px`, scroll |
| `.city-modal` | Centres its card, padding **16px**, z-index 100 (102 when `.city-modal--stacked`) |
| `.city-modal__dialog` | Same width, padding, radius and shadow as the dialog card |
| `.add-menu` | Popover; `--radius-popover`, `--surface-popover-padding`, `--shadow-popover` |
| `.weather-form__suggestions` | Popover list; docked variant in-flow, no shadow; rows keep `scroll-margin: 5px` so the focus ring is not clipped when focus scrolls the list |

**Whole pixels.** Every card (`.desktop-dialog`, the city window, the wizard) is centred by `top` and `left` of `round(down, 50%, 1px)` and a `translate` rounded the same way, and its titles,
paragraphs, error message, row labels and segment labels have a whole line (`--line-height-whole`). On a fraction of a pixel a text and the icon beside it drift apart by up to a pixel. A new text in a card, if it is not
an `h2` or a `p` and not inside a control of a fixed height (a button, a starter row), takes the same token. Chrome before 125 has no `round()` and keeps the older centring (`docs/visual-style-fill.md` decision 13).

Modal titles: `--font-size-title`, `--font-weight-title`, `margin: 0 0 var(--title-margin-bottom)` (**12px**) when no subtitle follows (next paragraph). The title of the window with steps stands in its own head. Only `Delete link?` uses the [two-tone title](#the-two-tone-title).

**A title and its subtitle are one group** (`docs/title-group-spacing.md`): the distance between them is smaller than the distance from the group to the content. The subtitle is the `p` that directly
follows the `h2` of a window; it stands `--title-group-gap` (**4px**) under the title, by one rule for every window (`h2:has(+ p)`), so a new window needs nothing of its own. What continues the
subtitle belongs to the group: the line about sync on wizard step 1, the further paragraphs of `Tidy up the grid?` (8px apart). Under the group: `--title-group-margin-bottom` (**20px**) to the field or
the list in the city window and the wizard, `--modal-actions-margin-top` (**16px**) to the buttons in the four confirm dialogs.

**The button row of the first-run wizard** (`.onboarding-wizard .city-modal__actions`: `Skip | Continue` on step 1, `Back | Finish` on step 2) takes the recipe of the link dialog's footer
(`docs/small-defects.md` decision 1). A resting card is laid out as before (the row's bottom margin is the card's padding, taken into the row). While the card scrolls
(`city-modal__dialog--scroll` and `data-scrolls="true"` on `.city-modal__dialog`, the second kept by a `ResizeObserver` on the card and both steps; both are needed, because a list over a card that does not scroll makes the second true) the row is `position: sticky` on the padding edge of the card, with an opaque
`--panel` fill and a 1px `--border` line above it: **76px** high, 16px from the top of the line to the buttons, 20px from the buttons to the card's padding edge (21px to its
outer edge). With an error shown above it the row is **70px** (the 6px of room the error needs come out of the 16px, so the error stays 16px above the buttons) and the error ends at least
5px above the line even at the end of the scroll; the card scrolls to a new error by the least amount, and an error taller than the room above the row shows its first line.
The suggestions of step 1 scroll into view when they are drawn (the end of the last suggestion at the row, the list's own 7px of padding and border may stay under it, or the city field 5px below the card's top edge, whichever comes first), and a click that
leaves the focus on the city field, or a starter row that has toggled (by click or Space, measured after the Finish error has left the layout), brings it whole above the row by the least amount (the part its own list shows counts); a control that is already whole moves nothing.
`scroll-padding-bottom` of the card is the row's full box (gap, control, padding), so a control that takes the focus is never left under it. The change-city window
(`#city-modal`) shares the class `.city-modal__actions` but not the rule: its row stays in the flow.

## Examples by screen

| Screen | Controls (all **40px** outer, **14px** radius unless noted; buttons, segmented tracks and chips are capsules) |
|--------|--------------------------------------------------------------|
| Add link | Link, Name inputs; Icon (Site, Letter, Emoji, Custom; the `Emoji` or `Picture` row appears for those two) / Color (None, Auto, Manual; the `Manual color` row appears only for Manual: the swatch, the value, Copy, the format, the picker, the preview, the circles of the grid's colours) / Size segmented (1x1, 1x2, 2x1, 2x2, each with a solid shape and an accessible name that starts with the visible text); `On tile` chip group (Name, Link; included by default); `Alignment` segmented (Left, Center, Right; starts on Center), the last row; Cancel, Add |
| Edit link | Above (Size: 1x1, 1x2, 2x1, 2x2; `On tile` and `Alignment` preselected from the tile); Cancel, Save; colour swatch **40px** tall |
| Delete link? | Two-tone title (the link's name in the grey tail); Cancel, Delete |
| Hide <metric>? | Title in one tone; Cancel, Hide (primary, `eyeOff`) |
| Reset grid? | Title in one tone; Cancel, Reset grid (danger, `refresh`) |
| Tidy up the grid? | Title in one tone; two paragraphs, a third in a window of fewer than 12 columns, 8px apart; Cancel, Tidy up (primary, `layoutDashboard`) |
| Size for all tiles | Title in one tone; the picture; size segmented (1x1, 1x2, 2x1, 2x2) across the card; one caption; Cancel, Change sizes (primary, `scaling`; disabled when nothing would change) |
| Edit mode | The action panel: Tidy up (secondary, `layoutDashboard`), Size for all… (secondary, `scaling`), the switch Grid lines (`button.chip` with `eye` or `eyeOff`) |
| Edit weather | City-field **40px**; `City label` segmented (Shown, Hidden); Size segmented (1x1, 1x2, 2x1, 2x2); `Alignment` segmented (Left, Center, Right), the last row; Cancel, Save (enabled when the size, the city label or the alignment changed) |
| Change city / Set a city | Search input **40px**; clear **36px** inset **2px**; suggestion rows **40px**; Cancel or Not now, Save |
| Add menu | Each menu item **40px** |
| Window with steps (Settings, the import) | Arrow and Close **36x36px**; section tiles from **112px** (wide **64px**); rows from **48px**, rows of folders from **42px**; buttons from **44px**; the pictures of the theme from **76x120px** with their name |

Every row above uses the same overlay control classes (40px outer height; 14px control radius for fields and rows, capsules for buttons, the track and the chips)
except the city-modal-specific rules (clear inset, suggestions) and the window with steps (its own sizes).

## Adding new UI

1. Use existing classes from `controls.css` / `surfaces.css` before adding rules.
2. New overlay controls must use `--control-height` (a window with steps takes its parts and their sizes from `src/windowShell.js`, see [The window with steps](#the-window-with-steps-window)), and `--radius-control` for fields and rows or `--radius-pill` for buttons, tracks and chips.
3. A new colour, radius, shadow layer, font family or icon stroke is a token in `design-tokens.css` with a row in this document, and the
   rule that uses it says `var(--...)`. `test/tokenOnly.test.js` reads every `src/*.css` except `design-tokens.css` (the list is a glob,
   pinned equal to the `<link>`s of `newtab.html` minus the tokens file) and fails on a hex colour, a colour function with only literal
   channels, a named colour, a literal radius (except `0`, `50%`, `inherit` and `calc()` of a token and a length), a shadow layer with a
   blur above 0 outside a token, a `font-family` or `font` of its own, an `@font-face`, a literal `stroke-width`, a `var()` with a
   literal fallback and a remote address. `test/designSystem.test.js` fails when a custom property of the tokens file is missing from this
   document. A new token is a row here in the same change.
   **Allowlist.** A literal that cannot be a token (a colour computed from a stored hue, the corner of a fixed CSS-drawn glyph) is one
   reviewed row of the `ALLOWLIST` in `test/tokenOnly.test.js`: file, selector, property, the part of the value, and a reason of at least
   20 characters. The number of rows is pinned (`PINNED_ROWS`, seven today), so a new exception changes the pin in the same diff and goes
   through review; a row that matches no declaration fails the test.
4. Overlay focus must follow the soft-ring pattern; grid focus uses `--focus-ring`. Controls and rows inside a scrolling overlay (a list with `overflow-y: auto`, a dialog that scrolls in a low window) keep `scroll-margin` at least as large as the ring (outline 2 + offset 2, plus 1 = 5px), or focus scrolling clips the ring.
5. Run `npm test` and `npm run check`; UI behaviour changes need E2E per the project's design-review protocol.
6. Text must stay readable on the glow: a new text or edge colour is measured on the glowing page, and an old pixel comparison sets `--page-texture: 0`.

### How a new dialog is built from these components

1. The card is `.desktop-dialog` (or the city modal's); the heading is an `h2` of `--font-size-title`, one text in one tone. The [two-tone title](#the-two-tone-title) belongs to a title that quotes the user's own text, today only `Delete link?`. A subtitle is a `p` right after the `h2`, with nothing between them: the 4px come by themselves; a field or a list under it stands `--title-group-margin-bottom` (20px) lower, the buttons of a confirm dialog `--modal-actions-margin-top` (16px).
2. Rows are `.favorite-form__row` (label **100px**, stacking above the control up to 400px or `25rem`). Text goes in `.favorite-input` (40px, 14px radius, 3:1 edge); it and the parts of the `Manual color` row (the colour field, Copy, the picker, the circles) are the only lines in a form. Every other control of a form has no line of its own at rest: a secondary or danger button, the segmented track, an excluded chip and the city field are filled with `--color-fill-soft`, an included chip with `--color-fill-soft-strong`, the primary button with `--color-primary`, and the clear button of the city search has no fill of its own. What more contrast adds to each is in its section above.
3. One choice out of several in a form is a `.segmented` capsule track with a thumb; in the window with steps it is a row choice (`.row-choice`) or a picture choice (`.picture-choice`). Independent on/off choices are separate capsule chips in a `.chip-group`. Never a track for two checkboxes, and no yellow in a form (the wizard's two buttons are the one exception to yellow, above): a choice is told by its mark or thumb and the weight 600, never by the fill alone.
4. The footer of a dialog is exactly two capsule `.button`s, 50/50 (the window with steps has no such footer: it is left by the arrow and the × in its head, and its buttons are `.window-button`s): secondary on the left, the commit on the right (`.button--primary`, or `.button--danger` for something destructive; the one exception is `.button--accent`, in the first-run wizard only). A request that runs sets `aria-busy="true"` on the container, so the busy cursor and the blocked presses come from it.
5. Every colour, radius, shadow and length comes from a token (`var(--...)`); a new one is a token with a row in this document. Focus is the 2px overlay ring (with the soft fill on a button, with the fill unchanged on a text field and the city field); a tile's tooltip is the shared one.
6. A new string uses the words link, tile and grid (`test/vocabulary.test.js`).

## Accepted exceptions

| Element | Value | Reason |
|---------|-------|--------|
| `.icon-button` clear in the city field | **36x36px** inside the **40px** input | Keeps a square hit target without stretching the glyph button to full row height |
| `.favorite-color-input` | **48px** wide, **40px** tall | The native colour input needs a wider swatch than text fields |
| `.color-swatch` | **28px**, not 40px | Eight circles fit in one line; 24px is the needed minimum |
| Disabled buttons | `opacity: 0.62` | Existing affordance; primary does not get a separate muted fill |
| `.favorite-tile[data-w="2"][data-h="2"]` `gap` | **6px** | Tighter stack inside 2x2; not one of the three grid spacing tokens |
| `.tooltip` `line-height` | **1.35** | Tighter single-line tooltip; no dedicated token |
| `.favorite-letter` `border-radius` | **50%** | The letter is a circle; inner glyph chrome, not the tile radius |
| `.tile-remove` `border-radius` | **50%** | Circular badge, not `--radius-tile` |
| Tile focus `outline` / `outline-offset` | **3px** / **2px** (weather and hint pair **2px**) | Locked by `focusTokens.test.js`; not custom properties |
| Runtime grid custom properties | set in JS | Documented above; not duplicated in `design-tokens.css` |
| The resting boundary of a tile | under 3:1 against the page | Deliberate: told by fill, the light theme's shadow and content (`docs/visual-language-foundation.md` decision 9, numbers in `docs/tile-groups.md`) |
| The shadow of a filled tile over the focus ring of its neighbour | tints it a little; the ring keeps at least 7:1 against the page | Lifting the focused tile would be one more layer for no visible gain |
| Grain on the page | at most `0.035` light, `0.05` dark | A ceiling by rule, see Page layers |
| The thumb's fill against the track | **1.21:1** light, **1.50:1** dark | The weight 600, the text colour and the light theme's shadow carry the state beside it; more contrast draws a `--color-text` ring |
| The thumb does not slide | appears on the chosen option at once | A slide needs script that measures the options and a second path for reduced motion |
| `.two-tone-title__tail` | grey, 500, 4.5:1 | It is 18px, under the 24px of large text, so it holds the full ratio |
| A filled control against the card | **1.21:1** light, **1.13:1** dark, no line | Decision of the owner (`docs/visual-style-fill.md` K1): a line only where one types; its text holds 4.5:1 and more contrast brings the line back |
| The tooltip in a window too low for it, one the keyboard owns, or one that covers another tile | `pointer-events: none` (`data-passthrough`) | A hoverable tooltip would cover the tile it explains or take the press meant for the tile under it; over another tile its text cannot be pointed at or selected |
| While a pointer's tooltip is open | covers part of a neighbouring tile, as a pass-through layer | The price of a hoverable tooltip; the trigger's hover edge is not drawn while the pointer is on the tooltip |
| `Add weather tile…` | no `aria-haspopup`, no `aria-expanded` | A replacement of the menu, not a submenu (see The Add menu) |
| `.icon-button` clear control | **14px** radius, not a capsule | A circle inside a 14px field would not be concentric |
| A browser font above 150 % | a segmented label can still be cut in the 420px dialog, and at 32px in windows under 366px | As `docs/typography-copy.md` Accepted exception 5; no worse than before run 62 |
| In the `14.4rem` block | the selected label may pass the thumb's edge by up to 2px each side; in the Icon group in windows of 12.5rem and less, by up to 3px | The option's side padding is 1px there (0 in the Icon group at 12.5rem and less, so that no label is cut) and the thumb is inset 3px; the label stays inside the track |
| A disabled button outside a busy container | the arrow cursor | The busy cursor belongs to the container with `aria-busy` |
| Touch and pen on the tooltip | the same events as the mouse | A touch move hides it as before; a tap on it does nothing |
| The active pill of the first-run wizard's strip | **1.54:1** against the light card (10.31:1 against the dark one) | Chosen by the picture (`docs/visual-language-moments.md` decision 4, Accepted exception 1): it is not a control, and the step is also in the name of the strip, the title and the buttons |
| The pressed icon of `.icon-bar` and the `.counter` | yellow outside the wizard | They are drawn ahead with no consumer yet (`docs/visual-language-moments.md` decision 5); with the pressed Edit grid tile the principle "Yellow is rare" counts them as the only places beside the wizard, and a screen that builds them answers to this document |
| The text on the strip's gradient | measured on the worst stop, not on the flat surface | The gradient is the strip's own background; the figures are in `--action-strip-image` |
| A hovered primary and a hovered danger button | differ from the pre-run-62 rules | The old danger hover turned the edge black, a defect of that rule; the new hover is intended (`docs/visual-language-controls.md` Accepted exception 11) |

## Archive: Phase 1 and Phase 2

The scenarios below are history. Where a number differs from today's, the table says what holds now; the current values are in the
sections above. The plans are `docs/plans/2026-10-03-design-system-v1.md` and `docs/plans/2026-10-03-design-system-phase-2.md`.

**Phase 1** (controls and surfaces): one token file, one control stylesheet and one surface stylesheet; heights and radii unified; the
overlay look moved onto tokens. **Phase 2** (grid, tiles, page chrome): the radii, shadows, typography and spacing of `newtab.css` moved
onto tokens without changing the grid engine, drag, repack or the tile focus rules. `body` uses `--line-height-page` (1.45) for the page
rhythm and `--line-height-body` (1.4) applies to `.status` and `.desktop-status` only; a `.status` in a dialog card has the whole line instead.

| Scenario | Subject | Verified by | What holds now |
|----------|---------|-------------|----------------|
| AS-DS-1 | Overlay control height (Add link): every control 40px, the two footer buttons equal with an 8px gap | E2E `dg-41-control-metrics.mjs` | Unchanged |
| AS-DS-2 | Overlay control height (city modal): field, rows, buttons 40px, clear 36px inset 2px | `dg-41` | Unchanged |
| AS-DS-3 | Control corner radius (was 8px, popover 12px, cards 16px) | `dg-41` | 14px, 20px and 28px (Radius table) |
| AS-DS-4 | Modal title spacing: 4px to a subtitle, 12px to a form without one | `dg-41`, `dg-109` | Run 74 |
| AS-DS-5 | Stylesheet load order | `test/designSystem.test.js` | Unchanged |
| AS-DS-6 | Focus and theme tokens unchanged | `test/focusTokens.test.js`, `dg-40-dialog-focus.mjs` | Unchanged |
| AS-DS-7 | Narrow dialogs still fit (segmented 40px outer, option 38px, labels on one line at 320px) | `dg-39-dialog-narrow.mjs` | Unchanged; the option padding formula is in the segmented section |
| AS-DS-8 | Overlay keyboard and focus | `dg-40` | Unchanged |
| AS-DS-9 | Dialog errors and status | review only | Unchanged |
| AS-DS-10 | Token usage in overlay CSS | `test/designSystem.test.js` | Unchanged; the token-only test is stricter |
| AS-DS-11 | Tile outer radius (was 13px) | `dg-42-grid-chrome-metrics.mjs` | 15, 17 or 19px by cell |
| AS-DS-12 | Drop highlight radius (was 14px) | `dg-42` | `calc(var(--radius-tile) + 1px)` |
| AS-DS-13 | Page status chip (radius was 10px) | `dg-42` | 20px; padding, offset and shadow as before |
| AS-DS-14 | Tooltip radius (was 8px) and elevation | `dg-42` | 14px; shadow `--shadow-tooltip` |
| AS-DS-15 | Body and in-grid status typography tokens | `test/designSystem.test.js`, `dg-42` | Unchanged |
| AS-DS-16 | Grid v2 tokens declared | `test/designSystem.test.js` | Unchanged |
| AS-DS-17 | No banned grid chrome literals in `newtab.css` | `test/designSystem.test.js` | Replaced in strength by the token-only test |
| AS-DS-18 | Tile focus rules unchanged | `test/focusTokens.test.js`, `dg-40` | Unchanged |
| AS-DS-19 | Weather cell-scaled type (cell 64: 16px / 10px) | `test/newtabSource.test.js` | Cell 64 secondary is 9px since run 61 |
| AS-DS-20 | Grid interaction and narrow viewport | `dg-03`, `dg-05`, `dg-10` | Unchanged; drop highlight amended by `docs/design-system-followup.md`, `docs/widget-drag-limits.md` and `docs/grid-lines.md` |
| AS-DS-21 | Tooltip modes | `dg-38-tooltip-modes.mjs` | Unchanged |
| AS-DS-22 | Phase 1 overlay metrics unchanged | `dg-41`, `dg-39` | Unchanged |

Phase 2 non-goals that stay true: no change to `gridMetrics()`, the column logic or the `--cell-size` / `--grid-gap` values; no new
stylesheet file for the grid. The `Superseded` notes of run 60 (the tile rows, the radii) and run 61 live in
`docs/visual-language-foundation.md` and `docs/visual-language-font-glow.md`.

**Copy guard.** Phases 1 and 2 changed no string. The visible words are link, tile and grid (never favorite, widget, desktop, bookmark; the bookmarks of a browser and
their file are the one exception, `docs/bookmarks-import.md`);
`test/vocabulary.test.js` fails on a new string that breaks that, and identifiers (`.favorite-tile`, `data-widget-id`) stay on its allowlist.
