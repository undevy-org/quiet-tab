# Quiet Tab design system

This document is the public source of truth for UI tokens, components, and layout
rules on the new tab page. Phase 1 splits overlay styles into
`src/design-tokens.css`, `src/controls.css`, and `src/surfaces.css`; grid and
tile presentation rules live in `src/newtab.css` and use Phase 2 tokens from
`design-tokens.css`.

**Status:** Phase 1 (controls + surfaces v1) **implemented** (merge `ea00c29`).
**Phase 2** (grid / tiles / page chrome) — **implemented** (PR #2).
See [Phase 2](#phase-2-grid--tiles--page-chrome) and
`docs/plans/2026-10-03-design-system-phase-2.md`.

**Run 60** (`docs/visual-language-foundation.md`, the visual language, part 1) changed the colour values, the radii and the
tile rows in place: the token tables, the Radius table, the Tiles table and the component lines below give the values of
that run. The Phase 1 and Phase 2 acceptance scenarios keep their old numbers as history (see the notes before them);
the rewrite of this document is run 61.

## Principles

1. **One control height in overlays** — Every interactive control inside desktop
   dialogs, the city modal, add menu, and suggestion lists uses the same outer
   height (`--control-height`). Nested controls (e.g. clear button in a field) may
   be smaller but are centered inside that height.
2. **Token-first** — Components reference `var(--…)` tokens; avoid new magic
   numbers in component CSS.
3. **Two focus modes** — Tiles on the grid use a solid `--focus-ring` outline;
   overlay controls use a soft fill plus `--focus-overlay-ring` box-shadow (see
   Focus).
4. **No build step** — Stylesheets are linked from `newtab.html` in dependency
   order; no preprocessor.

## Stylesheet map (Phase 1)

| File | Contents |
|------|----------|
| `design-tokens.css` | Color, type, spacing, radius, shadow, focus tokens; light/dark |
| `controls.css` | Buttons, inputs, segmented, icon-button, city-field, color input, list/menu rows |
| `surfaces.css` | Modal shells, backdrops, popovers (add menu, suggestions), focus rings scoped to `.desktop-dialog` / `.city-modal` |
| `newtab.css` | Desktop grid, tiles, weather presentation, tooltip, page chrome |

Load order in `newtab.html`: tokens → controls → surfaces → newtab.

## Color tokens

Semantic names are canonical. During migration, legacy aliases (`--bg`, `--panel`,
`--text`, `--muted`, `--border`, `--primary`, `--primary-hover`,
`--primary-contrast`, `--danger`, `--soft-fill`, `--soft-fill-strong`,
`--soft-ring`, `--focus`, `--border-control`) remain defined in `design-tokens.css` and map to the
new names where applicable.

| Token | Role |
|-------|------|
| `--color-bg` | Page background |
| `--color-surface` | Panels, modals, inputs |
| `--color-text` | Primary text |
| `--color-text-muted` | Labels, secondary copy, field placeholder |
| `--color-border` | Decorative separators and surface borders |
| `--color-border-control` | Boundary of a control (text field, segmented, color field, secondary button) and the standing dashed edge of the first-run hint tile; alias `--border-control` |
| `--color-primary` | Primary fill (outside dialogs, the active segmented segment) |
| `--color-primary-hover` | Primary hover |
| `--color-on-primary` | Text on primary |
| `--color-danger` | Destructive actions, errors |
| `--color-fill-soft` | Hover list rows, focused input background |
| `--color-fill-soft-strong` | Focused button background, the checked segment in a dialog |
| `--color-fill-quiet` | Fill of the system tiles (Settings, Add) and of the first-run hint tile: a little darker than the page in light, darker than the page in dark |
| `--color-accent` | The pressed Settings tile while edit mode is on: a rare accent for an active mode |
| `--color-on-accent` | The icon and the edge on `--color-accent` |
| `--color-text-on-fill` | Secondary text (the host line) on a filled link tile: halfway between `--color-text-muted` and `--color-text` (`color-mix`) |
| `--tile-edge` | The solid 1 px edge of a tile (hover, edit mode) and the dashed edge of a stale weather tile: the text colour at 60 % (`color-mix`), 3:1 or more against every tile fill and the page |
| `--shadow-tile` | Soft shadow of a neutral link or weather tile: two layers in light, `none` in dark (lightness shows elevation there) |
| `--icon-backdrop` | Backdrop under a favicon in the onboarding starter rows: `transparent` in light, `#efece6` in dark (a dark favicon on the dark panel is unreadable at any opacity) |
| `--letter-fill` | Fill of the letter circle and of the pending favicon chip on a filled link tile: `rgb(0 0 0 / 6%)` in light, `rgb(255 255 255 / 12%)` in dark. On a neutral link tile the circle is the soft colour of the link's domain (`--chip-*`, see Tiles) |
| `--icon-outline` | A quiet 1 px ring around the favicon in the onboarding starter rows, checked rows only: `transparent` in light, `#46413a` in dark (decorative, deliberately below 3:1) |
| `--focus-ring` | Solid focus outline on grid tiles (≥ 3:1, WCAG 1.4.11) |
| `--focus-overlay-ring` | 2px focus ring in overlays (`--soft-ring` alias) |
| `--focus` | 3px focus outline on buttons, inputs and segmented options outside overlays (legacy name, no semantic token yet) |

Dark theme overrides mirror the existing `:root` / `prefers-color-scheme: dark`
values. Values of run 60 (warm in both themes; the dark theme is derived by rules: a warm near-black page, cards lighter than the page):

| Token | Light | Dark |
|-------|-------|------|
| `--color-bg` | `#f3f1ed` | `#151310` |
| `--color-surface` | `#ffffff` | `#25221d` |
| `--color-text` | `#15130f` | `#f5f2ec` |
| `--color-text-muted` | `#625d55` | `#a9a297` |
| `--color-border` | `#e2ded6` | `#38342d` |
| `--color-border-control` | `#827c72` | `#8d867a` |
| `--color-primary` / `--color-primary-hover` / `--color-on-primary` | `#15130f` / `#34302a` / `#ffffff` | `#f5f2ec` / `#dcd8d0` / `#151310` |
| `--color-danger` | `#b3261e` | `#ff8f85` |
| `--color-fill-soft` / `--color-fill-soft-strong` / `--color-fill-quiet` | `#ece9e3` / `#e0dcd4` / `#e8e5df` | `#2f2b25` / `#3a362f` / `#1e1b17` |
| `--color-accent` / `--color-on-accent` | `#f2ce3c` / `#15130f` | `#f2ce3c` / `#15130f` |
| `--focus-ring` | `#15130f` | `#f5f2ec` |
| `--soft-ring` | `rgb(21 19 15 / 55%)` | `rgb(245 242 236 / 60%)` |
| `--shadow-tile` | `0 1px 2px rgb(60 50 30 / 5%), 0 6px 18px rgb(60 50 30 / 7%)` | `none` |

Weather scale, solid soft fills (a tile with a tone; the value and the tile's description still carry the meaning):

| Token | Light | Dark |
|-------|-------|------|
| `--tone-green` | `#cfeccd` | `#26402a` |
| `--tone-yellow` | `#f8e9a6` | `#4a4018` |
| `--tone-orange` | `#fbd7b0` | `#4d3218` |
| `--tone-red` | `#f9c9c4` | `#522622` |
| `--tone-purple` | `#e4d3f5` | `#3b2a52` |
| `--tone-maroon` | `#e3b4ba` | `#5c1f29` |
| `--tone-rain-1` to `--tone-rain-5` | `#e3edfc`, `#cfe0fa`, `#bcd3f7`, `#a8c5f4`, `#93b7f0` | `#1b2940`, `#1f3354`, `#213a63`, `#264476`, `#2a4d85` |

Soft fill of a link tile and of the letter circle: `--tile-fill-lightness` / `--tile-fill-saturation` are `88%` / `0.85` in light and `24%` / `0.45` in dark;
`--chip-fill-lightness` / `--chip-fill-saturation` are `86%` / `0.85` in light and `30%` / `0.40` in dark. The stored colour supplies only the hue and
a share of the saturation (`--tile-hue`, `--tile-saturation`, set on the tile by `newtab.js`).

**Two border roles.** `--color-border` is the quiet decorative line: card and
popover edges, row dividers, the dividers between segmented options. WCAG 1.4.11
does not require it to reach 3:1. `--color-border-control` marks the boundary of
a control whose edge is its main affordance (text fields, the color field, the
segmented outer edge and secondary
buttons such as Cancel and Not now) and clears 3:1 against the panel and the page in both themes (`#827c72` light,
`#8d867a` dark). The first-run hint tile keeps its dashed edge in the same token. A new control boundary uses
`--color-border-control`; a separator uses `--color-border`.

**Tiles have no border at rest** (run 60, `docs/visual-language-foundation.md` decisions 2, 3 and 9). A link, weather, Settings or Add tile is told from the page by
its fill (and, for a neutral tile in the light theme, a soft shadow). Its edge is a 1 px `outline` inside the border box, transparent at rest (so forced
colors draw a system edge), `--tile-edge` while a pointer hovers the tile and on every tile in edit mode; keyboard focus keeps the 3 px ring. Only the hint
tile and a stale weather tile have a standing edge (a dashed 1 px `border`, in `--color-border-control` and `--tile-edge`). Deliberate exception: the resting
boundary of a tile is under 3:1 against the page (WCAG 1.4.11), the content of a tile and its edge on hover, focus and in edit mode are not.

## Typography

| Token | Value | Use |
|-------|-------|-----|
| `--font-family` | system UI stack | `body` (declared in Phase 1; `newtab.css` adopts it in Phase 2) |
| `body` | `var(--font-size-md)` | Body text size on the new tab page: **14px** at the default font size. Chrome's own default for an extension page is 75 % of the default font size (12px at 16px), which is what inputs, buttons and descriptions inherited before |
| `--line-height-page` | **1.45** | `body` in `newtab.css` (Phase 2); not the same as `--line-height-body` |
| `--font-size-xs` | **0.75rem** (12px) | City field hint (`Change`) |
| `--font-size-sm` | **0.8125rem** (13px) | Form row labels, segmented labels, starter labels, tooltip |
| `--font-size-md` | **0.875rem** (14px) | Body (inputs, buttons, descriptions, menu and suggestion rows), status, dialog body, page status line |
| `--font-size-title` | **1.125rem** (18px) | Modal titles |
| `--font-weight-control` | **600** | Buttons, checked segmented |
| `--line-height-control` | **1.2** | Buttons |
| `--line-height-body` | **1.4** | Status / error text (declared in Phase 1; `newtab.css` adopts it in Phase 2) |

### Browser font size

The four overlay sizes are in `rem`, so they follow Chrome's "Font size" setting (`html` sets no size, so `rem` is the browser's default font size, 16px unless changed). What scales: all text in dialogs, the first-run wizard, the city modal, the Add menu and the suggestion list, and also the shared tooltip, the page status chip and the page-level `.status` texts (they share the tokens). What does not: tile text (link label and host, letter, weather values, hint captions) and the glyph sizes, the cell and grid metrics (`--cell-size`, `--grid-gap`, `--grid-pad`), the starter icon letter (12px in a fixed 22px box), and the control geometry (40px controls, the 100px label column, the 420px dialog, the 36px icon button): text grows inside it, and where it does not fit the element grows (a segmented option has `min-height`, so a wrapped label such as "From site" makes its group taller) or the dialog scrolls (the sticky footer of `docs/layers-low-window.md`). Dialog rows stack (label above its control) in windows up to 400px at the default font size and up to 600px at 150 % (`@media (max-width: 400px), (max-width: 25rem)`: `rem` in a media query is the browser's default font size), so no segmented label is cut (up to 150 %; above that a label can still be cut in the 420px dialog, `docs/typography-copy.md` Accepted exception 5). The 451px block (narrow option padding, no wrapping, glyph unit 4px) is not touched. A browser font size below the default scales the overlay text down too. Spec `docs/typography-copy.md`.

## Layout and spacing

| Token | Value | Use |
|-------|-------|-----|
| `--control-height` | **40px** | Outer border-box height for overlay controls |
| `--control-border-width` | **1px** | Standard control border |
| `--control-padding-x` | **12px** | Text inputs |
| `--control-padding-x-button` | **14px** | Buttons |
| `--control-gap-icon` | **6px** | Icon + label in `.button` (modal action buttons use `--form-footer-gap`, 8px) |
| `--list-row-padding-y` | **8px** | Vertical padding of suggestion rows (keeps wrapped names off the row edges) |
| `--control-disabled-opacity` | **0.62** | `:disabled` on buttons (including primary) |
| `--form-label-width` | **100px** | Left column in form rows |
| `--form-row-gap` | **12px** | Gap between label and control |
| `--form-row-padding-y` | **10px** | Vertical padding per dialog form row (rows have no `border-top`) |
| `--form-footer-gap` | **8px** | Gap between the two modal action buttons and between a modal action button's icon and label |
| `--modal-actions-margin-top` | **16px** | From the last content, row or error text to the top of the modal actions row (the footer has no padding or `border-top`; `--form-footer-padding-y` is removed) |
| `--title-margin-bottom` | **12px** | Space below modal titles (all modals) |
| `--surface-modal-padding` | **20px** | Inner padding of dialog cards |
| `--surface-modal-max-width` | **420px** | `min()` with viewport margin |
| `--viewport-margin` | **16px** | Modal viewport inset, scroll margins |
| `--surface-popover-padding` | **6px** | Inner padding of menu / suggestion panel |
| `--surface-popover-gap` | **6px** | Gap between field and floating suggestion list |
| `--space-grid-8` | **8px** | Tile gaps, tooltip vertical padding, remove-badge offset (Phase 2) |
| `--space-grid-10` | **10px** | Tile / tooltip horizontal or block padding where shipped as 10px (Phase 2) |
| `--space-grid-12` | **12px** | Tile inline padding (Phase 2) |

**Runtime grid metrics** (`--cell-size`, `--grid-gap`, `--grid-pad`,
`--grid-columns`, `--rows`, and `:root[data-cell]`) are set on `:root` by
`newtab.js` from `gridMetrics()` — **not** declared in `design-tokens.css`
(Phase 2 documents them here only; no change to the metrics algorithm or JS
unless a future phase explicitly requires it).

## Radius

Radius follows the role (run 60, decision 10):

| Token | Value | Use |
|-------|-------|-----|
| `--radius-control` | **14px** | Inputs, buttons, segmented, icon-button, city-field, list/menu rows, color input, tooltip |
| `--radius-popover` | **20px** | Add menu, geocode suggestion panel |
| `--radius-modal` | **28px** | Desktop dialog, city modal card |
| `--radius-tile` | **19px** with no `data-cell`; **15px** at `:root[data-cell="56"]`, **17px** at `"64"`, **19px** at `"72"` | Link, Settings and Add, weather and hint tiles: one radius that follows the cell, the same for every tile size |
| `--radius-drop-highlight` | `calc(var(--radius-tile) + 1px)` | Edit-mode drop target highlight |
| `--radius-status-chip` | **20px** | Fixed page status line `.desktop-status` |
| `--radius-wizard-row` | **13px** | Rows of the first-run wizard (the tile radius they had before run 60, at every cell size) |

Tooltip chrome reuses `--radius-control` (**14px**), not a separate radius token (a one-line tooltip is about 35.5 px high, so 20px would make it a capsule).

Corners are a squircle where Chrome supports `corner-shape` (one `@supports (corner-shape: squircle)` block in `newtab.css` for the tiles and the drop
highlight, one in `surfaces.css` for dialog cards and popovers); controls and the first-run wizard rows keep the ordinary arc, and elsewhere every corner
is the ordinary arc of the same radius (no fallback rule).

## Elevation and backdrop

| Token | Value | Use |
|-------|-------|-----|
| `--surface-backdrop` | `rgb(0 0 0 / 50%)` | Modal backdrops |
| `--shadow-modal` | `0 24px 70px rgb(0 0 0 / 32%)` | Dialog cards |
| `--shadow-popover` | `0 12px 32px rgb(0 0 0 / 18%)` | Menus, suggestions, page status (v2) |
| `--shadow-tooltip` | `0 18px 50px rgb(0 0 0 / 10%)` | Hover tooltip (Phase 2: `.tooltip` in `newtab.css`) |
| `--shadow-status` | `var(--shadow-popover)` | Page status chip (Phase 2; same elevation as popovers) |

The page status chip `.desktop-status` has two looks (run 31): the danger look (text and border `--danger`) for every error, and `.desktop-status--info` (text `--text`, border `--border`) for a neutral notice such as the layout reset message. The failure chip holds a `.button.desktop-status__reload` below its text.

Docked suggestion lists use no shadow (in-flow scroll).

## Tiles

Run 60 (`docs/visual-language-foundation.md`). A tile is told from the page by its fill alone at rest; it has no border at rest. The edge is a 1 px `outline`
(`outline: 1px solid transparent; outline-offset: -1px`, a 160 ms colour transition, no other animation) and is `--tile-edge` on hover and in edit mode;
keyboard focus replaces it with the focus ring (no transition on the ring).

| Tile | At rest | Edge on hover and in edit mode |
|------|---------|--------------------------------|
| Link, source `none` (neutral) | `--color-surface`, no border, `--shadow-tile`; name `--color-text`, host `--color-text-muted`; the letter and the pending favicon chip are a circle of the soft colour of the link's domain (`--chip-hue`, `--chip-saturation`, `--chip-fill-*`) | `--tile-edge` |
| Link, source `auto` or `manual` (filled, `data-fill="color"`) | A soft fill `hsl(var(--tile-hue) calc(var(--tile-saturation) * var(--tile-fill-saturation) * 100%) var(--tile-fill-lightness))`, no border, no shadow; host `--color-text-on-fill`; the letter circle is `--letter-fill` | `--tile-edge` |
| Weather, no tone or tone `neutral` | As a neutral link tile; the city and the metric glyph `--color-text-muted`, the values `--color-text` | `--tile-edge` |
| Weather, with a tone | A solid `--tone-*` fill, no border, no shadow; every text and the glyph `--color-text` | `--tile-edge` |
| Weather, stale (`data-stale="true"`) | Its fill (the tone or the card) and a dashed 1 px `border` in `--tile-edge` in every state; no outline | none (the dashed border is its edge) |
| Weather, error (a retry tile, not stale) | As a neutral tile | `--tile-edge` in the `ready` phase only; none in `retrying` and `cooldown` (`aria-disabled="true"`) |
| Settings, Add | `--color-fill-quiet`, no border, no shadow, the icon `--color-text` | `--tile-edge` |
| Settings while edit mode is on (`aria-pressed="true"`) | `--color-accent`, the icon and the edge `--color-on-accent`; no hover edge | its own `--color-on-accent` edge |
| Hint tile (`.city-hint-tile`) | `--color-fill-quiet` and a dashed 1 px `border` in `--color-border-control` in every state; no outline | none |

Reduced motion keeps the static dashed 2 px outline of edit mode on every tile and replaces the solid edge there; on the pressed Settings tile the dashed
outline is drawn inside the tile (`outline-offset: -6px`, `--color-on-accent`), since outside it would sit on the page, which in the dark theme is the colour
of `--color-on-accent`. The tile that was just added keeps its 3 px `--focus-ring` ring as one more `box-shadow` layer, in two sets of keyframes (a neutral tile
in the light theme lists the two layers of `--shadow-tile` first; a neutral tile in the dark theme and every filled tile list the ring alone).

Accepted exception (decision 3 and Accepted exception 1 of the run 60 spec): the pressed Settings tile in the dark theme holds 3:1 between its edge and its fill,
not between its edge and the page.

## Focus

### Grid / tiles

- The link tile's host line (`.favorite-tile__host`) is `--color-text-muted` on a neutral tile and `--color-text-on-fill` on a filled one (run 60; before it `color-mix(in srgb, var(--muted) 70%, var(--text))`); the label stays `--color-text`.
- Selector family: `.favorite-tile`, `.chrome-tile`, `.weather-tile`,
  `.city-hint-tile`, `.tile-remove`, edit-mode tiles.
- Documented metric names (not CSS custom properties in Phase 2):
  `--focus-tile-width` **3px** solid `var(--focus-ring)`;
  `--focus-tile-offset` **2px** (weather/city-hint pair may use **2px** outline).

### Weather retry tile (`.weather-tile--retry`)

- An error or stale weather tile in normal mode is a native `<button>` with the class
  `weather-tile--retry` and `data-retry="ready|retrying|cooldown"`; the box, border, background
  and focus rule are the ordinary `.weather-tile` ones (the focus rule is not edited).
- The refresh glyph is `span.weather-tile__retry`, a direct child of the tile (never inside the
  clipping `.weather-tile__values`), absolutely placed in the top-right corner: **12px** icon at
  4px offset in a 1-high tile, **14px** at 6px in a 2-high tile, whatever the cell size. Colour
  `var(--text)`.
- Ready: pointer cursor; an error tile shows the hover edge `--tile-edge` (run 60), a stale tile shows no change (its dashed border is its edge).
  Retrying: the glyph spins (1s linear infinite; none with reduced motion, where a
  stale tile dims its values instead). Cooldown: glyph at half opacity, no hover change.
- No new token, colour or radius.

### Overlays (desktop dialog, city modal)

- Resting controls: no visible outline (forced-colors uses transparent outline
  placeholder on the shared `:focus-visible` base).
- Focused control: background `--color-fill-soft` or `--color-fill-soft-strong`
  (buttons), plus `box-shadow: 0 0 0 2px var(--focus-overlay-ring)`.
- Primary button focused: keep primary fill; same ring.
- Segmented: ring on the **whole** `.segmented` group when any radio has
  `:focus-visible`; inner option outline suppressed in overlays.
- Color input (the `Manual color` row): the same soft ring as the other fields; it is not dimmed (the row is absent unless Manual is checked).
- Desk reveal after the first-run city modal closes: `desk-reveal`, opacity 0 to 1, 200 ms
  `ease-out`, once, on the whole desk (`#favorites[data-reveal]`); none with reduced motion.

Tests in `test/focusTokens.test.js` guard contrast and overlay replacement rules.

## Components

All heights are **border-box** (`box-sizing: border-box` globally).

### `.button`

- `min-height: var(--control-height)` (**40px**)
- Padding `0 var(--control-padding-x-button)`; gap `var(--control-gap-icon)`
- Border `var(--control-border-width)` solid `var(--color-border-control)` (the default, secondary button; `.button--primary` and `.button--danger` set their own border color);
  `border-radius: var(--radius-control)` (**14px** since run 60)
- Modifiers: `.button--primary`, `.button--danger`
- Disabled: `opacity: var(--control-disabled-opacity)` (**0.62**), cursor wait when busy

### `.favorite-input`

- Text fields in link forms and city search
- `min-height: var(--control-height)` (**40px**) in all contexts (no taller city field)
- Padding `0 var(--control-padding-x)`; radius **14px** (`--radius-control`)
- Border `var(--control-border-width)` solid `var(--color-border-control)`
- Placeholder: `var(--color-text-muted)`, `opacity: 1`, >= 4.5:1 on the panel and on the focused fill (one rule in `controls.css`)

### `.icon-button`

- Clear control in city field: **36×36px**, `border-radius: var(--radius-control)` (**14px**)
- Position inside 40px field: **2px** inset from top and right (centered vertically)

### `.segmented` / `.segmented__option`

- Radiogroup pattern (Icon, Color, Size, and the `City label` row of Edit weather): not a toggle switch. The one on/off control is the toggle group `.segmented--toggle` below
- In forced colors the selected dialog segment is drawn with `forced-color-adjust: none`, `Highlight` and `HighlightText` (the soft fill and the inset ring do not survive; without the opt-out Chromium paints a Canvas backplate under the label). The Size segments carry a footprint shape glyph in `currentColor` (unit 5 px, unit 4 px up to 451 px windows).
- Container: 1px `var(--color-border-control)` border (dividers between options keep the decorative `--border`), radius **14px**; outer height **40px** minimum (`min-height`)
- Option: `min-height: calc(var(--control-height) - 2 * var(--control-border-width))` → **38px** at the default font size; a label that wraps at a larger browser font makes all options of the group (and the group) taller, nothing is cut by the group's `overflow: hidden`
- Option padding `0 8px` (dialog up to 451 px wide windows: `0 5px`, `white-space: nowrap`; and `padding-inline: 4px` when the window is at most `14rem` wide, the browser's default font size times 14, 224 px at 16 px and 336 px at 24 px, the bound included: at an enlarged font the Icon group of Add link and Edit link would touch its border with a classic scrollbar at `0 5px`; every dialog segment takes it, the `On tile` and `City label` toggles too. `docs/backlog-closeout.md` decision 9)
- Font `--font-size-sm` (**13px** at the default font size); checked segment outside dialogs: primary fill, weight **600**
- **Direction B (inside `.desktop-dialog`):** the checked segment uses the soft fill
  (`--soft-fill-strong`), `--text`, weight **600** and an inset 1px `--border-control`
  ring instead of the primary fill. Soft fill against the panel is 1.25:1 (accepted,
  owner-approved mock); the weight and the ring are the cues, and under forced colors
  the font weight alone. The global primary rule stays as the base for segmented
  groups outside dialogs.

### `.segmented--toggle` (the `On tile` row)

`div.segmented.segmented--toggle[role=group]` of two independent checkboxes (`Name`, `Link`; accessible names `Name on tile` and `Link on tile`, which start with the visible text), built by `createToggleGroup` from the same `createSegmentedOption` as the radio groups (`docs/tile-text-options.md` decision 4, Ruling 7). A checkbox variant of `.segmented`, not a switch: same geometry (40px outer, 1px `--border-control` edge, 8px radius, the options share the width apart from the 1px divider), same label text and the same bold-face reserve.

- Glyph: `.segmented__glyph--check`, a box of `--glyph-check` (12px) with a 3px radius and a `currentColor` border, always drawn so the option keeps its width in both states; the check mark is its `::after` (an L of two 1.5px `currentColor` borders, rotated 45 degrees), drawn only while the option is checked. `--glyph-room` of the label adds the glyph and `--control-gap-icon`.
- State is cued three ways, never by colour alone: the check mark, weight 600, and the dialog's selected fill with the inset 1px ring (direction B above). Two checked neighbours share one seam of 2px in one colour (`--border-control`), the thickness of the seam between a checked and an unchecked option: one line, not wider than 2px, with no lighter pixel between two lines (the first of two checked options draws no stroke on its right, and its divider takes `--border-control`).
- Focus: the ring of the whole group stays, and the focused option also draws its own ring (2px solid `--focus-ring`, `outline-offset: -4px`, inside the option because the group clips), since two independent checkboxes cannot say by the group ring which of them holds the focus. Each checkbox is a Tab stop; Space toggles it; arrow keys do nothing.
- Forced colors: a checked option takes `Highlight` and `HighlightText` like a selected segment; the mark follows `currentColor`, and the own ring of a checked focused option is `HighlightText` (an unchecked one gets `ButtonText` from the system).
- No transition or animation, so reduced motion changes nothing. No new colour, radius or token.

### `.favorite-color-input`

- **40×48px**, padding **2px**, radius `--radius-control` (**14px**), border `var(--color-border-control)`
- Lives in its own row `Manual color` (`aria-label` `Manual color`), shown only while the `Color` segmented control has `Manual` checked; there is no dimmed state

### The `Color` row (`.favorite-form__color-controls`)

- `Color`: a `.segmented` radiogroup of three options, `None`, `Auto`, `Manual` (Add link starts on `None`), in a column with the hint line under it
  (`p.favorite-form__hint`, `--font-size-xs`, `--color-text-muted`, `Softened so the tile reads well in light and dark.`), shown while `Auto` or `Manual` is checked; the radiogroup
  carries `aria-describedby` with the hint's id only while the hint is shown. The row aligns its label with the segmented control, not with the column.
- The dialog grows by the hint and by the `Manual color` row when they appear.

### `.city-field`

- The City row control of Edit weather: one `<button type="button">` that looks like
  `.favorite-input` (`min-height: var(--control-height)` **40px**, 1px
  `--border-control`, radius **14px**, `0 var(--control-padding-x)` padding, panel fill)
- Children: the city label (`data-weather-dialog-city`, one line with ellipsis, the full
  label in `title`) and a 12px muted hint, `Change` or `Set a city` (`No city set` as
  the value when no city is stored); 8px between them. Accessible name through
  `aria-labelledby` (row label, value, hint)
- Focus ring in dialogs like `.favorite-input` (soft fill and 2px overlay ring);
  `disabled` (no weather service) uses `--control-disabled-opacity`
- Replaces the former `.text-button` and `.desktop-dialog__city` row; `.text-button`
  no longer exists

### Modal actions

- Every dialog and the city modal ends with the same row (`.favorite-form__footer`,
  `.city-modal__actions`): exactly **two** buttons, 50/50 (`flex: 1`, `min-width: 0` so that
  a label that is wider than its half wraps inside the button at an enlarged font instead of
  pushing the button out of the card, `docs/backlog-closeout.md` decision 8), `min-height`
  **40px**, `gap: var(--form-footer-gap)` (**8px**) between them and between icon and
  label, secondary (`x`, Cancel or Not now) on the left, commit on the right
- `margin-top: var(--modal-actions-margin-top)` (**16px**); no footer padding or
  `border-top`; **20px** (`--surface-modal-padding`) is the only inset under the buttons
- Commit icons: `check` (Add, Save), `trash2` on `button--danger` (Delete), `eyeOff` on primary (Hide), `refresh` on `button--danger` (Reset grid)
- Edit link has Cancel and Save only; Delete lives in edit mode (− then Delete link?)
- Error text (`.desktop-dialog__error`, `.city-modal__feedback .status--error`):
  `margin: 8px 0 0` (**8px** from the control or last row, **16px** to the actions);
  in a dialog row the control sits 10px above the row's bottom, so the visible gap is
  18px. The city modal has no feedback reserve: the error appears and goes with the
  dialog height

### `.weather-form__suggestion` / `.add-menu__item`

- `min-height: var(--control-height)` (**40px**)
- Suggestion rows: padding **`8px 12px`** (`--list-row-padding-y`); a one-line row
  stays at the **40px** `min-height`, a long name that wraps keeps 8px above and below
- Add menu rows: padding **`0 12px`** (single-line labels)
- Content centered vertically (`display: flex; align-items: center`)
- Radius **14px** (`--radius-control`); hover `--color-fill-soft`

### Form chrome (classes unchanged)

- `.favorite-form__row` — label **100px**, `--font-size-sm`, muted color
- `.desktop-dialog .favorite-form` — no outer border (legacy `.favorite-form` box
  reset inside dialogs)
- `.city-field` — the City row of Edit weather (see `.city-field`); the row is the first `.favorite-form__row` inside the form

## Surfaces

| Surface | Key rules |
|---------|-----------|
| `.desktop-backdrop` | Fixed full screen, z-index 100, `--surface-backdrop` |
| `.desktop-dialog` | Centered card, z-index 101, modal padding/radius/shadow, max-height `100vh - 32px`, scroll |
| `.city-modal` | Flex center, padding **16px**, z-index 100 (102 when `.city-modal--stacked`) |
| `.city-modal__dialog` | Same width/padding/radius/shadow as desktop dialog |
| `.add-menu` | Popover; `--radius-popover`, `--surface-popover-padding`, `--shadow-popover` |
| `.weather-form__suggestions` | Popover list; docked variant in-flow, no shadow; rows keep `scroll-margin: 5px` so the focus ring is not clipped when focus scrolls the list |

Modal titles: `--font-size-title`, `margin: 0 0 var(--title-margin-bottom)` (**12px**).

## Examples by screen

| Screen | Controls (all **40px** outer, **14px** radius unless noted) |
|--------|--------------------------------------------------------------|
| Add link | Link, Name inputs; Icon / Color (None, Auto, Manual; the `Manual color` row with the swatch appears only for Manual) / Size segmented (1×1, 1×2, 2×1, 2×2, each with a footprint shape glyph and an accessible name that starts with the visible text); `On tile` toggle group (Name, Link; checked by default); Cancel, Add |
| Edit link | Above (Size: 1×1, 1×2, 2×1, 2×2; `On tile` preselected from the tile); Cancel, Save; color swatch **40px** tall |
| Delete link? | Cancel, Delete |
| Hide <metric>? | Cancel, Hide (primary, `eyeOff`) |
| Reset grid? | Cancel, Reset grid (danger, `refresh`) |
| Edit weather | City-field **40px**; `City label` segmented (Shown, Hidden); Size segmented (1×1, 1×2, 2×1, 2×2); Cancel, Save (enabled when the size or the city label changed) |
| Change city / Set a city | Search input **40px**; clear **36px** inset **2px**; suggestion rows **40px**; Cancel or Not now, Save |
| Add menu | Each menu item **40px** |

**Metric coverage:** Every row above uses the same overlay control classes as
AS-DS-1 (40px outer height, 14px control radius since run 60) except city-modal-specific
rules in AS-DS-2 (clear inset, suggestions). No separate per-screen AS is required
when those classes apply.

## Migration phases

**Phase 1 (this spec):** Add token and component stylesheets; refactor existing
selectors to use tokens; unify heights and radii per tables above; update
`newtab.html` links; extend tests (`focusTokens`, source assertions on token
usage).

**Phase 2:** Tokenize grid/tile/status/tooltip chrome in `newtab.css` (radii,
shadows, typography adoption, spacing for the status chip) without changing grid
engine behavior, drag/repack, or tile focus rules. Implementation plan:
`docs/plans/2026-10-03-design-system-phase-2.md`.

## Phase 2 (grid / tiles / page chrome)

> **Superseded in part (run 60, `docs/visual-language-foundation.md`):** the values of this phase that run 60 changed are updated in the tables above and
> below (radii, the letter radius); the scenarios AS-DS-11 to AS-DS-14 and AS-DS-17 keep the numbers they were written with (**13px**, **14px**, **10px**,
> **8px**) as history. Today's numbers are in the Radius table and the Tiles table. "Weather tone colors" and "favorite accent gradients" in the Goal and the
> Non-goals no longer exist: weather tones are solid soft fills and a link tile has no gradient. AS-DS-18 (tile focus rules unchanged) still holds.

### Goal

Replace magic numbers in `src/newtab.css` for page chrome and grid presentation
with `var(--…)` from `src/design-tokens.css`, matching the values already
shipped. **CSS/token refactor only** — no changes to `desktopLayout.js`,
`widgetsService.js`, grid algorithms, weather tone colors, copy, or overlay
styles in `controls.css` / `surfaces.css`.

### Assumptions

- Tile focus outlines stay **3px** solid `var(--focus-ring)` with **2px**
  offset on grid tiles (and **2px** outline on weather/city-hint where already
  specified). Phase 2 does **not** replace those literals with
  `--focus-tile-width` / `--focus-tile-offset` custom properties (documented
  names only) so `test/focusTokens.test.js` selectors stay stable.
- `body` uses **`--line-height-page` (1.45)** for page rhythm; **`--line-height-body`
  (1.4)** applies to `.status` and `.desktop-status` only (do not set `body` to
  `var(--line-height-body)`). `.status` is unchanged; `.desktop-status` previously
  inherited **1.45** from `body` and now matches `.status` at **1.4** — the one
  intentional visual change in Phase 2.
- Tooltip `line-height` stays **1.35** (accepted exception; no token).
- No new stylesheet file; grid/tile rules remain in `newtab.css`.

### Grid / tile tokens (Phase 2)

| Token | Value | Use in `newtab.css` |
|-------|-------|---------------------|
| `--radius-tile` | **15 / 17 / 19px** by cell (run 60; was **13px**) | `.favorite-tile`, `.chrome-tile`, `.weather-tile`, `.city-hint-tile` |
| `--radius-drop-highlight` | `calc(var(--radius-tile) + 1px)` (run 60; was **14px**) | `.drop-highlight` |
| `--radius-status-chip` | **20px** (run 60; was **10px**) | `.desktop-status` |
| `--radius-control` | **14px** (run 60; was **8px**) | `.tooltip` `border-radius` |
| `--shadow-popover` | (existing) | alias target for status via `--shadow-status` |
| `--shadow-status` | `var(--shadow-popover)` | `.desktop-status` `box-shadow` |
| `--shadow-tooltip` | (existing) | `.tooltip` `box-shadow` |
| `--status-chip-padding-y` | **10px** | `.desktop-status` vertical padding |
| `--status-chip-padding-x` | **14px** | `.desktop-status` horizontal padding |
| `--status-chip-offset-bottom` | **16px** | `.desktop-status` `bottom` inset |
| `--tile-remove-size` | **24px** | `.desktop-grid > .tile-remove` width/height |
| `--tile-remove-offset` | **8px** (same value as `--space-grid-8`) | Negative inset from tile corner for − badge |
| `--space-grid-8` | **8px** | `.favorite-tile` / weather row `gap`; `.tooltip` padding-block; remove offset |
| `--space-grid-10` | **10px** | 2×2 favorite padding-block; weather / city line horizontal padding; `.tooltip` padding-inline |
| `--space-grid-12` | **12px** | 2-wide favorite horizontal padding; 2×2 favorite padding-inline |
| `--font-size-weather-primary-cell-64` | **16px** | `:root[data-cell="64"]` weather primary |
| `--font-size-weather-secondary-cell-64` | **9px** (run 61; was **10px**) | `:root[data-cell="64"]` weather secondary (1×1, 2×1, 1×2) |
| `--font-size-weather-primary-cell-56` | **14px** | `:root[data-cell="56"]` weather primary |
| `--font-size-weather-secondary-cell-56` | **9px** | `:root[data-cell="56"]` weather secondary |
| `--font-size-weather-primary-2x2-cell-72` / `-secondary-2x2-cell-72` | **28px** / **13px** | 2×2 weather tile at the 72 cell (run 61) |
| `--font-size-weather-primary-2x2-cell-64` / `-secondary-2x2-cell-64` | **28px** / **12px** | 2×2 weather tile at the 64 cell (run 61) |
| `--font-size-weather-primary-2x2-cell-56` / `-secondary-2x2-cell-56` | **26px** / **12px** | 2×2 weather tile at the 56 cell (run 61) |

Typography adoption:

| Location | Phase 2 rule |
|----------|----------------|
| `body` | `font-family: var(--font-family)`; `line-height: var(--line-height-page)` |
| `.status`, `.desktop-status` | `font-size: var(--font-size-md)`; `line-height: var(--line-height-body)` where applicable |
| `.tooltip` | `font-size: var(--font-size-sm)` |

### Non-goals (Phase 2)

- Changing weather tone colors, favorite accent gradients, or tile content layout
  beyond replacing **8 / 10 / 12 px** spacing with `--space-grid-*` (icon sizes,
  **6px** 2×2 tile gap, 2-high weather **28px** primary, etc.).
- Changing `gridMetrics()`, column logic, `--cell-size` / `--grid-gap` values, or
  `newtab.js` custom-property assignment (document runtime vars only).
- New UI flows, dialog/copy changes, or overlay control metrics (Phase 1 scope).
- Altering tile focus selectors, outline widths/offsets, or
  `test/focusTokens.test.js` expectations beyond what is required for unrelated
  CSS moves.
- Splitting `newtab.css` into another file or adding a build step.
- Tokenizing every in-tile literal (e.g. **7px** favorite letter radius, **50%**
  remove badge) — see Accepted exceptions.

### Accepted exceptions (Phase 2)

| Element | Value | Reason |
|---------|-------|--------|
| `.favorite-tile[data-w="2"][data-h="2"]` `gap` | **6px** | Tighter stack inside 2×2; not one of the three grid spacing tokens. |
| `.tooltip` `line-height` | **1.35** | Tighter single-line tooltip; no dedicated token. |
| `.weather-tile[data-w="2"][data-h="2"]` primary/secondary | **28px** / **13px** at the 72 cell (run 61: tokens `--font-size-weather-*-2x2-cell-*`, **28** / **12** at 64, **26** / **12** at 56) | 2×2 tile typography; 1×2 keeps its own rules. |
| `.favorite-letter` `border-radius` | **50%** (run 60; was **7px**) | The letter is a circle; inner glyph chrome, not tile outer radius. |
| `.tile-remove` `border-radius` | **50%** | Circular badge, not `--radius-tile`. |
| Tile focus `outline` / `outline-offset` | **3px** / **2px** (weather pair **2px**) | Locked by `focusTokens.test.js`; not swapped to CSS variables in Phase 2. |
| Runtime grid custom properties | set in JS | Documented only; not duplicated in `design-tokens.css`. |

### Acceptance scenarios (Phase 2)

**Spec gate vs implementation:** Metrics below are the contract. Executable
`Verified by` artifacts are created in
`docs/plans/2026-10-03-design-system-phase-2.md`. Before those tasks, missing
E2E or extended unit assertions are expected.

### AS-DS-11 Tile outer corner radius
- Given: A grid with at least one favorite, chrome (Settings), weather metric,
  and a city-hint tile at **500×800** (seed: no city chosen / harness profile that
  shows `.city-hint-tile`; if the profile has no hint tile, skip only the
  `.city-hint-tile` assertion — other three tile types remain required).
- When: Computed `border-radius` is read on `.favorite-tile`, `.chrome-tile`,
  `.weather-tile`, and `.city-hint-tile` when present.
- Then: Each is **13px** ± **0.5px**.
- Verified by: E2E `.private/e2e/scenarios/dg-42-grid-chrome-metrics.mjs` (plan Task 2)

### AS-DS-12 Drop highlight corner radius
- Given: Edit mode on; user drags a tile so `.drop-highlight` is visible.
- When: Computed `border-radius` on `.drop-highlight`.
- Then: **14px** ± **0.5px**.
- Verified by: E2E `dg-42-grid-chrome-metrics.mjs` (plan Task 2)

### AS-DS-13 Page status chip chrome
- Given: Edit mode on; Chrome Sync `set` is faulted via harness `failStorageInit`
  (sync, `quietTabWidgetsMeta`) and a drag attempt fails to persist — same setup
  as the first block of `dg-37-write-failure.mjs`; `#desktop-status` is visible
  with the sync error text.
- When: Computed styles on `.desktop-status`.
- Then: `border-radius` **10px** ± **0.5px**; `font-size` **14px** ± **0.5px**;
  vertical padding **10px** ± **0.5px** and horizontal padding **14px** ± **0.5px**
  via `var(--status-chip-padding-y)` / `var(--status-chip-padding-x)`; `bottom`
  inset **16px** ± **0.5px** via `var(--status-chip-offset-bottom)`;
  `box-shadow` matches the computed value of `var(--shadow-popover)` on a
  reference element (or token string equality in unit test).
- Verified by: E2E `dg-42-grid-chrome-metrics.mjs` (`failStorageInit` + drag, then
  metrics; plan Task 2)

### AS-DS-14 Tooltip radius and elevation
- Given: Normal mode; weather tooltip visible after hover on a metric tile.
- When: Computed styles on `#tooltip`.
- Then: `border-radius` **8px** ± **0.5px**; `box-shadow` uses the
  `--shadow-tooltip` token value (same as pre-Phase-2 literal).
- Verified by: E2E `dg-42-grid-chrome-metrics.mjs` (plan Task 2)

### AS-DS-15 Body and in-grid status typography tokens
- Given: New tab loaded; a dialog with `.status` visible (e.g. validation error)
  and `.desktop-status` measurable when shown (AS-DS-13 setup or any visible
  status chip).
- When: `getComputedStyle` on `document.body`, `.status`, and `.desktop-status`.
- Then: Body and `.status` use the token names in `newtab.css` source (`--font-family`,
  `--line-height-page`, `--font-size-md`, `--line-height-body`). When
  `#desktop-status` is visible, computed `font-size` is **14px** ± **0.5px**
  (E2E); computed body line-height and dialog `.status` metrics follow the token
  values above (source-verified; optional future computed probes).
- Verified by: `test/designSystem.test.js` source assertions on `newtab.css`
  (Tasks 1–4); E2E `dg-42-grid-chrome-metrics.mjs` for computed
  `#desktop-status` `font-size` when the sync-failure chip is shown.

### AS-DS-16 Grid v2 tokens declared
- Given: Phase 2 token task complete.
- When: `design-tokens.css` is read.
- Then: Declares `--radius-tile`, `--radius-drop-highlight`,
  `--radius-status-chip`, `--shadow-status`, `--line-height-page`,
  `--status-chip-padding-y`, `--status-chip-padding-x`,
  `--status-chip-offset-bottom`, `--tile-remove-size`, `--tile-remove-offset`,
  `--space-grid-8`, `--space-grid-10`, `--space-grid-12`, and the four
  `--font-size-weather-*-cell-*` tokens with values from the table above.
- Verified by: `test/designSystem.test.js` (plan Task 1)

### AS-DS-17 No banned grid chrome literals in `newtab.css`
- Given: Phase 2 migration complete.
- When: `newtab.css` is scanned by unit tests.
- Then: Tokenized selectors use `var(--radius-tile)`, `var(--radius-drop-highlight)`,
  `var(--radius-status-chip)`, `var(--shadow-tooltip)`, `var(--shadow-status)` or
  `var(--shadow-popover)` as specified; tile/tooltip spacing uses
  `var(--space-grid-8|10|12)` where the shipped value was **8**, **10**, or
  **12 px**; `.desktop-status` uses `var(--status-chip-padding-y)`,
  `var(--status-chip-padding-x)`, and `var(--status-chip-offset-bottom)` (no
  literal `padding: 10px 14px` or `bottom: 16px` on that rule); banned patterns
  such as `border-radius: 13px` on tile classes and `border-radius: 14px` on
  `.drop-highlight` are absent.
- Verified by: `test/designSystem.test.js` (plan Task 3)

### AS-DS-18 Tile focus rules unchanged
- Given: Phase 2 CSS edits in `newtab.css` only.
- When: `npm test` runs `focusTokens.test.js` and overlay focus tests.
- Then: Every grid tile type still uses solid `var(--focus-ring)` outlines with
  the same widths/offsets as before Phase 2; overlay focus in `controls.css` /
  `surfaces.css` untouched.
- Verified by: `test/focusTokens.test.js` (plan Task 3); E2E `dg-40-dialog-focus.mjs` (regression, plan Task 6)

### AS-DS-19 Weather cell-scaled type unchanged
- Given: Grid at **500×800** (`data-cell="64"`) and **320×600** (`data-cell="56"`).
- When: Computed font sizes on `.weather-tile__primary` / `__secondary` for a
  1×1 metric tile.
- Then: **64** cell: **16px** / **10px**; **56** cell: **14px** / **9px** (unchanged).
- Verified by: `test/newtabSource.test.js` (existing `data-cell` rules); E2E `dg-10-viewport-320-600.mjs` for column/cell metrics (regression, plan Task 6)

### AS-DS-20 Grid interaction and narrow viewport (unchanged behavior)
- Given: Existing desktop-grid E2E matrix.
- When: Jiggle toggle, drag/drop, repack, and **320×600** / **500×800** layouts run after Phase 2.
- Then: Same pass/fail as pre-Phase-2 baseline; no new horizontal scroll or overlap.
- Verified by: E2E `dg-03-jiggle-toggle.mjs`, `dg-05-drag-widget.mjs`, `dg-10-viewport-320-600.mjs` (plan Task 6)
- Amended by AS-FU-03 (`docs/design-system-followup.md`): no highlight is drawn for a block that does not fit or lies beyond the allowed row; invalid-because-occupied keeps the dashed outline. Amended again by AS-DL (`docs/widget-drag-limits.md`): the highlight is always drawn, on the nearest allowed cell.

### AS-DS-21 Tooltip modes (unchanged behavior)
- Given: Weather tiles with forecast data.
- When: Normal hover shows tooltip; edit mode, keyboard focus, and drag hide it.
- Then: Same behavior as pre-Phase-2; tooltip text and placement unchanged.
- Verified by: E2E `dg-38-tooltip-modes.mjs` (plan Task 6)

### AS-DS-22 Phase 1 overlay metrics (unchanged)
- Given: Phase 2 does not modify overlay stylesheets.
- When: `dg-41-control-metrics.mjs` and `dg-39-dialog-narrow.mjs` run.
- Then: Phase 1 control heights and radii still pass.
- Verified by: E2E `dg-41-control-metrics.mjs`, `dg-39-dialog-narrow.mjs` (plan Task 6)

### Review focus (Phase 2)

- **Visual:** Tile **13px** vs drop highlight **14px** — highlight should still read slightly rounder than tiles; status chip **10px** and popover shadow; tooltip shadow vs modal/popover hierarchy; light/dark parity after token swap (checkpoint/final design review visual lens + `design-tokens.css` dark `@media`, not a separate AS metric).
- **Scenarios:** Drag valid/invalid highlight; status line with long error text; tooltip above/below placement at viewport edges (`placeTooltip`); edit-mode jiggle + remove badge offset (**8px**) unchanged.
- **Accessibility:** No regression on tile keyboard focus rings; status `role="alert"` unchanged; tooltip still `pointer-events: none` and hidden in edit/drag.

## Adding new UI

1. Use existing classes from `controls.css` / `surfaces.css` before adding rules.
2. New overlay controls must use `--control-height` and `--radius-control`.
3. New colors or radii need tokens in `design-tokens.css` and a row in this doc.
4. Overlay focus must follow the soft-ring pattern; grid focus uses `--focus-ring`. Controls and rows inside a
   scrolling overlay (a list with `overflow-y: auto`, a dialog that scrolls in a low window) keep `scroll-margin`
   at least as large as the ring (outline 2 + offset 2, plus 1 = 5px), or focus scrolling clips the ring.
5. Run `npm test` and `npm run check`; UI behavior changes need E2E per project
   design-review protocol.

## Non-goals (phase 1)

- Tokenizing grid/tile/status chrome (phase 2).
- Changing grid metrics, weather tone colors, or dialog copy.
- New components or layout patterns beyond CSS file split and metric unification.
- New keyboard flows, validation rules, or error copy — behavior stays as in
  shipped desktop-grid / weather phases; regression covered by existing E2E
  (`dg-40-dialog-focus.mjs`, dialog scenarios in `dg-39-dialog-narrow.mjs`) and
  unit `test/focusTokens.test.js`, not new acceptance scenarios in this doc.
- First-run onboarding and large favorites grids (140+ tiles) — unchanged; no
  new AS in this phase (still covered by prior phase specs and E2E).

## Accepted exceptions

| Element | Size | Reason |
|---------|------|--------|
| `.icon-button` clear in city field | **36×36px** inside **40px** input | Keeps a square hit target without stretching the glyph button to full row height. |
| `.favorite-color-input` | **48px** wide, **40px** tall | Native color input needs a wider swatch than text fields. |
| Disabled buttons | `opacity: 0.62` | Existing affordance; primary does not get a separate muted fill. |
| `.city-modal__title` margin-bottom | was **8px** before Phase 1 | Unified to **12px** (`--title-margin-bottom`) in Phase 1. |

## User-visible copy (regression guard, unchanged in phase 1)

Phase 1 must not change strings. Key labels (English UI):

| Surface | Strings (representative) |
|---------|--------------------------|
| Add / Edit link | Cancel, Add, Save; row labels Link, Name, Icon, Color, Size |
| Delete confirm | Cancel, Delete; title asks to confirm removal |
| Edit weather | Cancel, Save; City row (city name, `Change` / `Set a city` hint) |
| City modal | Cancel, Not now, Save; search placeholder; geocode error status |
| Add menu | Add link, Add weather, Settings (exact labels per `newtab.js`) |

Regression: existing E2E that open these dialogs; no copy assertions added in
this phase beyond visual/layout checks.

## Acceptance scenarios

> **Superseded in part (run 60):** the radii asserted in AS-DS-3 (**8px**, **12px**, **16px**) are **14px**, **20px** and **28px** now
> (Radius table). Heights, spacing and everything else in these scenarios hold.

**Spec gate vs implementation:** Metrics below are the contract. Executable
`Verified by` artifacts are created in
`docs/plans/2026-10-03-design-system-v1.md` (Tasks 1–2, 5). Before those tasks,
missing files in checkout are expected; spec review judges completeness of the
Given/When/Then text, not file presence.

### AS-DS-1 Overlay control height (Add link)
- Given: A fresh grid; Add link dialog open; custom icon row and manual color visible.
- When: The user inspects visible controls (inputs, segmented groups, footer buttons).
- Then: Each control’s border-box height is **40px** ± **0.5px** (segmented outer box and the city-field included; radio inputs excluded); the two footer buttons are equal width ± **0.5px** with an **8px** gap.
- Verified by: E2E `dg-41-control-metrics.mjs` (plan Task 2)

### AS-DS-2 Overlay control height (city modal)
- Given: Change-city modal open with at least one geocode suggestion visible.
- When: The user inspects the city field, clear button, suggestion rows, and action buttons.
- Then: Field, suggestion rows, and action buttons are **40px** ± **0.5px** tall; clear button is **36px** ± **0.5px** and sits **2px** from the top/right of the field.
- Verified by: E2E `dg-41-control-metrics.mjs` (plan Task 2)

### AS-DS-3 Control corner radius
- Given: Add link dialog open; add menu open on desktop (separate checks).
- When: Computed styles are read for `.favorite-input`, `.button`, `.segmented`,
  `.add-menu__item`, city-modal `.favorite-input` / `.weather-form__suggestion`,
  `.add-menu` (popover shell), and `.desktop-dialog` / `.city-modal__dialog`
  (modal cards).
- Then: `border-radius` is **8px** on those controls; `.add-menu` popover shell
  **12px** ± **0.5px**; desktop dialog and city modal cards **16px** ± **0.5px**.
- Verified by: E2E `dg-41-control-metrics.mjs` (plan Task 2)

### AS-DS-4 Modal title spacing
- Given: Desktop dialog or city modal open.
- When: Title margin-bottom is measured.
- Then: Gap below the title is **12px** ± **1px** in both desktop dialog and city modal.
- Verified by: E2E `dg-41-control-metrics.mjs` (plan Task 2)

### AS-DS-5 Stylesheet load order
- Given: New tab HTML loaded after Phase 1 Task 1.
- When: Stylesheets are listed in document order.
- Then: `design-tokens.css`, `controls.css`, `surfaces.css`, `newtab.css` — in that order.
- Verified by: `test/designSystem.test.js` (plan Task 1)

### AS-DS-6 Focus and theme tokens unchanged
- Given: Existing focus token tests and dialog focus E2E.
- When: `npm test` runs and `dg-40-dialog-focus.mjs` runs after Phase 1 CSS split.
- Then: Overlay soft-ring and tile `--focus-ring` contrast rules still pass; no regression in dialog/city focus selectors.
- Verified by: `test/focusTokens.test.js`; E2E `dg-40-dialog-focus.mjs` (plan Task 4)

### AS-DS-7 Narrow dialogs still fit
- Given: Viewport **320×600** and **500×800** (same matrix as desktop-grid narrow
  dialog E2E `dg-39-dialog-narrow.mjs`).
- When: **Add link** (custom icon + manual color visible) at both widths — outer
  `.segmented` height measured. **Edit link**, **Edit weather**, and **delete
  confirm** at the widths in `dg-39-dialog-narrow.mjs` `otherDialogs` — controls
  inside the dialog content box (including `.segmented__option` rows) audited for
  clip/overflow; segmented uses the same `controls.css` rules as Add link.
- Then: No control clips outside the dialog card; dialog has no horizontal overflow;
  on Add link at **320×600** and **500×800**, each outer `.segmented` group is
  **40px** ± **0.5px** tall and each `.segmented__option` inner height is **38px**
  ± **0.5px** (per Components §
  `calc(var(--control-height) - 2 * var(--control-border-width))`); option labels
  stay on one line at **320px** width on Add link. Edit/weather/delete dialogs:
  same fit rules without a separate outer-height assert (shared segmented CSS).
- Verified by: E2E `dg-39-dialog-narrow.mjs` (Add link segmented heights + `auditBox`
  on edit/weather/delete); `test/designSystem.test.js` asserts `.segmented__option`
  calc `min-height` in `controls.css` (inner **38px** at default tokens; plan Task 3
  extension optional)

### AS-DS-8 Overlay keyboard and focus (unchanged behavior)
- Given: Add link or desktop dialog with segmented control open.
- When: User tabs through interactive controls and presses Escape to close.
- Then: Tab order stays within the overlay; Escape closes the top dialog; focus
  returns to a sensible grid/chrome control; segmented group shows overlay focus ring
  per Focus § Overlays (no change to grid tile `--focus-ring` rules).
- Verified by: E2E `dg-40-dialog-focus.mjs` (existing)

### AS-DS-9 Dialog errors and status (unchanged behavior)
- Given: Invalid link in Add link, or geocode failure in city modal.
- When: User triggers validation or failed geocode.
- Then: Error/status appears in `.desktop-dialog__error` or city modal status slot;
  text unchanged from pre-Phase-1; layout does not clip the message.
- Verified by: design review only (validation logic and copy are Non-goals)

### AS-DS-10 Token usage in overlay CSS
- Given: Phase 1 `controls.css` and `surfaces.css` populated.
- When: `npm test` runs design-system source checks.
- Then: Overlay control heights use `var(--control-height)` (or documented calc);
  banned legacy heights (`34px` menu rows, `44px` city field, `36px` menu
  min-height) are absent from `controls.css`; modal titles use
  `var(--title-margin-bottom)`; the modal actions row uses
  `var(--modal-actions-margin-top)`, `--form-footer-padding-y` and `.text-button` are
  absent.
- Verified by: `test/designSystem.test.js` extensions (plan Task 3)

## Review focus

- **Visual:** Side-by-side before/after screenshots of Add link, Edit weather, and Change city — segmented height alignment with inputs and buttons; **8px** radius consistency; **city modal title margin 8px → 12px** with desktop dialog.
- **Scenarios:** City modal clear inset after field height drops from 44px to 40px; disabled Save on weather edit (opacity only).
- **Accessibility:** Focus rings on segmented groups in dialogs; suggestion list row height as touch/keyboard target **40px**; no focus regression on grid tiles (phase 1 must not change tile focus rules).
