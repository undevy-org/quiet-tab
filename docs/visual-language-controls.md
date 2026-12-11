# Visual language, stage 2: capsule controls, the two-tone title, and the defects that ride along

## Status

`draft`

Run №62 (`visual-language-controls`), backlog row 193: stage 2 of the redesign of the visual language after the Dafi references (idea 10 of the private idea list, decisions of Kier 1 to 15 of 2026-12-06, and his four decisions of 2026-12-11). Stage 1 is merged in two runs: №60 (`docs/visual-language-foundation.md`: colour, shape, the tiles) and №61 (`docs/visual-language-font-glow.md`: the font Onest, the page glow and grain, the icon stroke token, the token-only test, the rewritten `docs/design-system.md`). Both specs deferred the same three things to this stage: capsule buttons, the new capsule track of the segmented control, the two-tone title. This run builds them, and it closes the defects that were attached to stage 2: rows 187, 188 and 189 (old, found by earlier design reviews) and rows 201, 202 and 204 (regressions of run №61 that its reviews found and left for a decision, which Kier gave on 2026-12-11: "yes, in stage 2").

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). Nothing stored changes: no key, no field, no schema, no migration. Every new value lives in CSS tokens, in the markup that `src/newtab.js` builds and in one pure function.

Related: `docs/design-system.md` (the document this run updates: components, tokens), `docs/visual-language-foundation.md` and `docs/visual-language-font-glow.md` (stage 1; their Non-goals and Accepted exceptions 7 name this run), `docs/tile-text-options.md` (the `On tile` row that decision 3 changes in form, not in behaviour), `docs/typography-copy.md`, `docs/backlog-closeout.md` and `docs/layers-weather-polish.md` (the width thresholds, the bold-face reserve, the sticky footer, the tooltip scroll window), `docs/layers-low-window.md`, `docs/border-contrast.md` (3:1 for a control's edge), `docs/onboarding-wizard.md` (the wizard steps), `docs/unreadable-grid-reset.md` (the Reset grid dialog), `docs/privacy.md` (unchanged); code: `src/design-tokens.css`, `src/controls.css`, `src/surfaces.css`, `src/newtab.css`, `src/newtab.js`, `src/widgetsLayout.js` (`placeTooltip`), `src/icons.js` (read only).

Visual reference: none drawn at stage 0. The numbers below (hex values, ratios, sizes) were computed by a script from the tokens of `RUN62_BASE`; the look is judged on the live page by the design review, and the sample page of run №63 shows every component afterwards. Where the look is a taste (a ring colour, a shadow strength), the decision names a starting value and a pre-decided alternative.

## Terms

- **`RUN62_BASE`**: `f621d055b03ea271f4c5615ba6d7a162d5fb0602` (`f621d05`), the head of `main` when this spec was written: stage 1 merged, today's controls. **`RUN62_BASE_BUILD`**: a build of that commit for the E2E stand, the base of every comparison with "the controls before stage 2".
- **Capsule**: a box whose corner radius is half its height (`--radius-pill`, 999px). **Track**: the capsule that holds the options of a segmented control. **Thumb**: the capsule inside the track that marks the selected option (Kier's words: "the white runner"). **Chip**: a capsule with a check box and a label that stands alone, used for an independent on/off choice.
- **Lead** and **tail**: the two parts of a two-tone title; the lead is dark and bold, the tail is the grey second line.
- **Busy**: a request is running (a city search, the writing of the first-run wizard, the Reset grid removal); a control that is disabled while busy is "busy-disabled"; a control that is disabled for any other reason (an empty field, nothing changed) is "idle-disabled".
- **Levels** between two colours: the largest absolute difference of their three channels (0 to 255). **Ratio**: WCAG 2.x contrast ratio of two opaque colours; a translucent colour is first composited over what is under it. Every ratio below was computed by a script from hex values; every E2E measures it again on pixels.
- **Large icon**, **page texture**, **glow**: as in `docs/visual-language-font-glow.md` Terms.

## Intake log

| Date | Raw note | Verdict | Reference |
|------|----------|---------|-----------|
| 2026-12-06 | Kier, idea 10, decisions 6, 7, 8, 10, 11, 12, 13: text is always AA, fields and buttons keep a 3:1 edge; the dark theme is warm, the primary button is a light capsule with dark text there; yellow is a rare accent and a choice in forms stays black; buttons, tags and chips are capsules, fields stay about 14 px; every component gets its counterpart in the Dafi language (a segmented control becomes a capsule track with a white runner); a sample page of all components; three stages. | `confirmed`; this run is stage 2 | decisions 1 to 5 |
| 2026-12-06 | Kier on rows 187, 188, 189 (and 190 for stage 3): "Yes, clean them up", bound to stage 2. | `confirmed` | decisions 6 to 8 |
| 2026-12-11 | Kier: regressions 201, 202, 204 of run №61 go into stage 2 ("yes, in stage 2"). | `confirmed` | decisions 9 to 11 |
| 2026-12-11 | Kier, four decisions on this run (K1 to K4 below). | `confirmed` | decisions 3, 5, 6, 9 |

## Decisions of Kier (the chat of the local Claude Code session, no message id)

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-11 | The `On tile` row (`Name`, `Link`; independent check boxes): two separate capsule chips, each with a check mark; an included one is filled, an excluded one has an outline. The track with a runner only where exactly one of several is chosen. | decision 3 |
| K2 | 2026-12-11 | The two-tone title (a black line and a grey second one) is used for the confirmations ("Delete link?" with the link's name in grey, "Hide <metric>?", "Reset grid?") and for the steps of the first-run wizard. The forms (Add link, Edit link, Edit weather, the city window) keep one line. | decision 5 |
| K3 | 2026-12-11 | Row 187: the tile's tooltip becomes hoverable: it stays open while the pointer is on the tile or on the tooltip itself (WCAG 1.4.13). The price is accepted: while open, the tooltip covers a part of the neighbouring tile. | decision 6 |
| K4 | 2026-12-11 | Row 201: the glow does not change; the neutral tiles of the light theme get a slightly more visible soft shadow, so that the edge reads over the glow and over the beige alike. | decision 9 |
| K5 | 2026-12-06 | Text is always AA; the grey second line of a two-tone title counts as large text from 24 px with a 3:1 floor. Fields, switches and buttons keep a 3:1 edge. | decisions 1, 2, 5 |
| K6 | 2026-12-06 | Dark theme by rules: cards lighter than the page (height is shown by lightness, not by shadow); the primary button is a light capsule with dark text. | decisions 1, 2, 9 |
| K7 | 2026-12-06 | Yellow is a rare accent for "active mode and special moment"; a choice in forms stays black. | decisions 2, 3 |
| K8 | 2026-12-06 | Geometry by role: buttons, tags and chips are capsules; fields are about 14 px; dialogs, menus and tiles keep their stage 1 radii. | decisions 1 to 4 |
| K9 | 2026-12-06 | Each of our components gets its counterpart in the Dafi language (a button becomes a capsule, a segmented control a capsule track with a white runner); a component enters the system when it has a consumer. | decisions 1 to 5 |
| K10 | 2026-12-06 | One idea, three stages, each its own run, review and merge; no other feature between them. Stage 2 is dialogs and forms: components, the sample page (run №63), the review lens (run №63). | Status, Non-goals |

Boundaries from Kier (unchanged): we take the language, not the brand; two themes stay; no new dependency and no build step; the module boundaries and the security boundaries of `CLAUDE.md` stay (no remote code, no new host permission, no `innerHTML` for user text); the words are link, tile and grid, and `test/vocabulary.test.js` stays green.

## Live measurement

Taken on `RUN62_BASE` by reading the code and by scripts run in Node on hex values and on the shadow formula. Nothing here was measured in the extension (no E2E was run for this spec); every number an AS asserts is measured again by its E2E, and a number that differs is a finding of the implementation, not of this spec.

**1. The controls today** (`src/controls.css`, `src/surfaces.css`).
- `.button`: `min-height: var(--control-height)` (40px), `border-radius: var(--radius-control)` (14px), border 1px `--border-control`, `:hover:not(:disabled)` sets `border-color: var(--primary)` (so a danger button's edge turns black on hover: `.button--danger` has lower specificity than the hover rule), `:disabled` is `cursor: wait; opacity: 0.62` for every disabled button, busy or not (row 188).
- `.segmented`: a rectangle of 14px radius, 1px `--border-control` edge, `overflow: hidden`, options separated by 1px `--border` dividers; the selected option is the primary fill in the global rule, and inside `.desktop-dialog` the soft fill `--soft-fill-strong` with weight 600 and an inset 1px `--border-control` ring ("direction B", which is the only place the group exists today). The bold-face reserve (`.segmented__label::after`) keeps the width independent of the choice above 451px.
- `.segmented--toggle` (the `On tile` row): the same box with two checkbox options, a 12px check glyph box with a 3px corner (one row of the token-only allowlist), a ring on the group and an own ring inside the focused option, a one-line seam rule for two checked neighbours.
- Titles: `.desktop-dialog__title`, `.city-modal__title`, `.onboarding-wizard__step-title` are `h2` at `--font-size-title` (18px), UA weight 700, line height 1.45 inherited from `body` (26.1px at the default font), `margin: 0 0 12px`.
- The thresholds that depend on the width of text are the ones of `docs/visual-language-font-glow.md` Live measurement 2: `400px or 25rem` (rows stack), `451px` (nowrap block, glyph unit 4px) and its complement (the reserve), `14.4rem` (`padding-inline: 1px`), `600px` (the form goes into a column), `--form-label-width: 100px`, `--surface-modal-max-width: 420px`.

**2. The tooltip today.** `.tooltip` is `position: fixed; pointer-events: none`; `showTooltipFor(trigger)` places it with `placeTooltip` (gap 8px, margin 8px, above the trigger if it fits, else below, clamped to the viewport); `pointerout` of the trigger hides it unless the pointer went into the trigger; focus, scroll, wheel, touch move, resize and Escape hide it. Because it takes no pointer events, moving the pointer from the tile to the tooltip closes it: WCAG 1.4.13 "hoverable" is not met; "dismissable" (Escape) and "persistent" are met (row 187).

**3. The Add menu today.** The item `Add weather tile…` calls `fillAddMenu("restore-weather")`: the same `div[role=menu]` is emptied and refilled with one item per hidden metric, its `aria-label` changes from `Add` to `Add weather tile`, and the focus goes to the first new item. Nothing opens beside the item and the first level is gone: it is a replacement of the content, not a submenu (row 189).

**4. The tile shadow, as a number.** Model of the two layers `--shadow-tile-near` and `--shadow-tile-far` under the middle of a tile's bottom edge, on the page colour `#f3f1ed`, shadow colour `rgb(60 50 30)`: layer coverage at distance d below the edge is `alpha * Phi((offset - d) / (blur / 2))`. Darkening of the page's green channel, in levels:

| d below the bottom edge | now (5 % and 7 %) | starting values (8 % and 10 %) | ceiling (10 % and 12 %) |
|---|---|---|---|
| 1 px | 14.0 | 20.7 | 25.0 |
| 2 px | 10.4 | 15.1 | 18.2 |
| 6 px | 6.7 | 9.6 | 11.5 |
| 24 px | 0.3 | 0.4 | 0.5 |

Row 201 says a neutral tile in the top left corner differs from the glow under it by 12 levels in one channel (22 on the flat page): the fill difference cannot change without changing the glow or the card colour, so the edge is carried by the shadow, which is what Kier chose (K4).

**5. The plus of the Add tile.** `icons.js` draws `plus` as two straight Lucide lines through `12` of a 24 box. Created at 20px (`icon--lg`), the stroke is 1.5 units = 1.25px and the line's centre is at 10px, on the boundary between two pixel rows: at device scale 1 each of the two rows is covered 62.5 % and no pixel is fully dark. The gear (`settings`) is curved and has fully covered pixels. Row 202 measured the darkest rendered stroke pixel at 9.6:1 for Add against 14.76:1 for Settings. Both tile sizes that matter are even (cell 56, 64, 72), so the 20px icon always stands on a whole pixel (offset 18, 22 or 26) and the half-pixel position is the same on every grid.

**6. The description of the city window.** `createCityLocationDescription` builds `span "Search for a city or " + button.city-location-link "use your location" + span "."` (the wizard: `"Enter a city, "`, the link, `", or skip for now."`). The button is an inline-block (an atomic inline box); the paragraph has `overflow-wrap: anywhere`. In a window of 318 to 321px the final `.` stands alone on the next line (row 204); at 316 and from 322px the wrap is normal.

## Decisions

1. **Buttons are capsules.**
   - **Shape.** `.button` takes `border-radius: var(--radius-pill)` (999px). Height, `min-height: var(--control-height)` (40px), the border width, the icon gap, the weight and the 14px side padding do not change, so no dialog row and no footer changes height (Ruling 2). The `.city-location-link` and the text-like controls are not buttons of this component and do not change.
   - **Fills and edges by variant** (tokens exist; the dark theme is the K6 rule):

     | Variant | Rest | Hover | Pressed (`:active`) | Text and edge |
     |---------|------|-------|---------------------|---------------|
     | Primary (`.button--primary`) | fill `--color-primary` (light `#15130f`, dark `#f5f2ec`) | fill and edge `--color-primary-hover` | as hover | text `--color-on-primary` (18.55:1 light, 16.60:1 dark) |
     | Secondary (`.button`) | fill `--color-surface`, edge 1px `--color-border-control` (4.14:1 light, 4.39:1 dark against the card) | fill `--color-fill-soft`, edge as rest | fill `--color-fill-soft-strong` | text `--color-text` (18.55 and 14.18 on the card; 15.31 and 12.59 on the hover fill) |
     | Danger (`.button--danger`) | as secondary with edge and text `--color-danger` (`#b3261e` light, `#ff8f85` dark: 6.54 and 7.18 on the card) | fill `--color-fill-soft`, edge and text stay danger (5.39 light, 6.38 dark) | fill `--color-fill-soft-strong` (4.78 light, 5.44 dark) | the warm red holds 4.5:1 on all three fills in both themes |
   - **Hover keeps the variant's own edge.** Today a hovered danger button gets the primary edge (Live measurement 1). The new hover rule sets the edge per variant, so a hovered danger button stays red-edged. Primary on hover changes fill and edge together.
   - **Focus** is as today: in a dialog, the soft fill and the 2px `--focus-overlay-ring` (a primary button keeps its fill); outside overlays, the 3px `--focus` outline at 2px offset; both follow the capsule's curve (a `box-shadow` and an `outline` follow `border-radius` in Chrome 94 and later).
   - **Disabled** keeps `opacity: var(--control-disabled-opacity)` (0.62); disabled controls are exempt from contrast.
   - **Forced colors:** the system draws the border (ButtonBorder) and text; nothing sets a colour there.
2. **The segmented control becomes a capsule track with a thumb.**
   - **Track.** `.segmented`: `border-radius: var(--radius-pill)`, 1px `--color-border-control` edge (4.14:1 light and 4.39:1 dark against the card), fill `--segment-track` (light `var(--color-fill-soft)` `#ece9e3`; dark `var(--color-fill-quiet)` `#1e1b17`), outer `min-height` 40px as today, `overflow: hidden` stays (it clips the forced-colors fill to the capsule). The dividers between options go: the thumb says where the choice is.
   - **Option.** The box of an option does not change (`flex: 1`, `min-height: calc(var(--control-height) - 2 * var(--control-border-width))`, 38px; the same side padding clamp; the same bold-face reserve; the same label structure), so the whole option stays the hit target. Unselected: text `--color-text-muted` on the track (5.39:1 light, 6.78:1 dark), weight as today; hover: text `--color-text`. Selected: text `--color-text` and weight 600 (`--font-weight-control`).
   - **Thumb.** The selected option draws it with a `::before` inset 3px (`--segment-thumb-inset`, a length written once in `controls.css`), radius `--radius-pill`, fill `--segment-thumb` (light `var(--color-surface)`, white; dark `var(--color-fill-soft-strong)` `#3a362f`, lighter than the track as the dark rule wants), a 1px `border` in `--segment-thumb-edge` (`var(--color-text)`), and `box-shadow: var(--shadow-thumb)` (light `0 1px 3px rgb(60 50 30 / 14%)`, dark `none`). At the default font the thumb is 32px high; when a label wraps the option grows and the thumb with it (the 3px inset stays). The label is above the thumb (`z-index`), so no text is painted under it.
   - **White runner and black choice (K7 and K9, reconciled).** The thumb is white (a lighter card in the dark theme), and what makes it "black" is the text, the ring and nothing else: selected text is `--color-text`, the thumb's edge is `--color-text`, and no yellow appears in a form. The pre-decided alternative (Ruling 4): if the review finds a near-black ring inside a grey ring heavy, the thumb's edge becomes `--color-border-control` (3.41:1 against the track light, 4.76 dark) and the weight and the text colour carry the rest.
   - **State is never colour alone.** The thumb against the track is 1.21:1 in the light theme and 1.43:1 in the dark one, so the fill is not a contrast cue and is not asserted as one. The cues are the ring (15.31:1 and 15.35:1 against the track), the weight 600 and the text colour change; in forced colors the option takes `Highlight` and `HighlightText` with `forced-color-adjust: none` (as today) and the thumb is not drawn there.
   - **No slide** (Ruling 3): the thumb appears on the chosen option at once; no transition, so reduced motion has nothing to switch off.
   - **Focus** is as today: the ring of the whole group, `0 0 0 2px var(--focus-overlay-ring)` plus the transparent outline for forced colors; it follows the capsule. The option's own inner outline stays off in dialogs. Arrow keys move the selection of a radio group as today.
   - **One look.** The group exists only inside dialogs today, so its look is written once in `controls.css`; the "direction B" override block of `surfaces.css` (soft fill, inset ring, forced colors) is replaced by the focus ring and forced-colors rules only (Ruling 15).
   - **The groups that use it:** `Icon`, `Color`, `Size` (with its footprint shape glyphs, which stay `currentColor`), and `City label` of Edit weather. Their names, values, order, accessible names and texts do not change.
3. **The `On tile` row is two chips (K1).**
   - **Structure.** The row keeps its label, `role="group"` named by the label, two checkboxes `showName` and `showLink`, visible `Name` and `Link`, accessible names `Name on tile` and `Link on tile` (they start with the visible text), `readFavoriteFormPayload` as today. The two options are two `label.chip` boxes in one flex group with a gap of `--form-footer-gap` (8px), equal widths (`flex: 1`, `min-width: 0`), each one Tab stop, Space toggles, arrow keys do nothing. The builder `createToggleGroup` stays the one function; it no longer builds a `.segmented`.
   - **Look.** Height `--control-height` (40px, so the row is 60px high and 84.84px stacked, the numbers `lib/onTileRow.mjs` holds), radius `--radius-pill`, 1px border. Included (checked): fill and edge `--color-primary`, text `--color-on-primary` (18.55:1 light, 16.60:1 dark), weight 600, the check mark drawn. Excluded: fill `--color-surface`, edge `--color-border-control` (4.14:1, 4.39:1), text `--color-text`, weight 400, the box glyph without a mark. The glyph box (`--glyph-check`, 12px, 3px corner) is always drawn, so a chip's width does not change with its state, and the bold-face reserve of the label is kept (Ruling 5).
   - **Cues.** The check mark, the fill and the weight: never colour alone. A person who cannot see the fill sees a mark in a box, or an empty box.
   - **Focus.** Each chip draws its own ring, `0 0 0 2px var(--focus-overlay-ring)` plus the transparent outline, around the capsule (the chip is not clipped by a group, so the inner ring and the "own ring inside" of today go). An included chip keeps its fill when focused. The hover of an included chip is `--color-primary-hover`; of an excluded one `--color-fill-soft`.
   - **Forced colors:** an included chip takes `Highlight` and `HighlightText` (`forced-color-adjust: none`), an excluded one the system button colours; the mark follows `currentColor`.
   - **The narrow blocks.** The chip's side padding is `--control-padding-x-button` (14px) and goes to 8px in the `451px` block and to 4px in the `14.4rem` block (the same two thresholds as the segments; Ruling 14). A label never wraps inside a chip below 451px (`white-space: nowrap`), as the segments' do not.
4. **Fields, the icon button and the rows stay as they are.** `.favorite-input`, `.favorite-color-input`, `.city-field` keep 40px, `--radius-control` (14px) and the 3:1 edge (K8). `.icon-button` (the clear control, 36px inside the 40px field) keeps `--radius-control`: a circle inside a 14px field would not be concentric (Ruling 6). The Add menu and suggestion rows keep 40px and 14px. The first-run wizard's rows, check boxes and pills keep their stage 1 forms.
5. **The two-tone title (K2).**
   - **Where.** The three confirm dialogs and the two steps of the first-run wizard. Nowhere else: Add link, Edit link, Edit weather, Set a city and Change city keep one line and their present markup.
   - **Parts.** The `h2` keeps its id, its classes and (the wizard step 1 and the city window) its `tabindex="-1"` and focus ring; it holds `span.two-tone-title__lead`, one text node `" "`, and `span.two-tone-title__tail` (`display: block`). The heading's `textContent` is the lead, a space and the tail, so the accessible name is one sentence and the text is the string the product has today (the table below). Built by one function, `createTwoToneTitle`; strings go through text nodes only.

     | Title | Lead (dark) | Tail (grey, second line) |
     |-------|-------------|--------------------------|
     | Delete confirm | `Delete link?` | the link's name (`item.label`, else `item.domain`), at most two lines, then an ellipsis |
     | Hide confirm, four metrics | `Hide` | the rest of today's string: `temperature?`, `precipitation?`, `air quality?`, `UV index?` |
     | Reset grid confirm (the grid's own dialog and the unreadable-grid screen's) | `Reset` | `grid?` |
     | Wizard step 1 | `Where should we show` | `weather?` |
     | Wizard step 2 | `Add starter` | `links` |
   - **Look.** Both parts are the same size (`--font-size-title`, 18px) and the heading keeps its line height and its 12px bottom margin; the lead is weight `--font-weight-title` (700), the tail is weight `--font-weight-title-tail` (500) in `--color-title-tail` (`var(--color-text-muted)`: 6.53:1 on the light card, 6.26:1 on the dark one). The tail is under 24px, so it holds the full 4.5:1 and not the 3:1 that K5 allows for large text (Ruling 7). A dialog with a two-tone title is exactly one title line taller than today (26.1px at the default font: 18px times the inherited 1.45); nothing else changes in it.
   - **Names.** `aria-labelledby` of the dialogs points at the heading as today. The Delete dialog's name now ends with the link's name; the other names equal today's.
   - **Forced colors:** both parts take the system text colour (the grey is lost), and the second line is still a second line.
6. **The tooltip is hoverable (K3, row 187).**
   - **Rule.** A tooltip opened by the pointer stays open while the pointer is on the trigger, on the tooltip, or on the bridge between them; it closes when the pointer leaves all three, on Escape, on a scroll of the document, a wheel or touch move, a resize, and when keyboard focus leaves the trigger of a tooltip the keyboard opened. It still never shows in edit mode or during a drag.
   - **How.** `.tooltip` takes `pointer-events: auto`. A strip of `--tooltip-gap` (8px, the `gap` that `placeTooltip` uses; a unit test pins that the token and the default are equal) between the tooltip and the trigger is the tooltip's own `::before`, on the side that faces the trigger (the function returns `side`; `showTooltipFor` sets `data-side` on the tooltip). The `pointerout` of the trigger keeps the tooltip when the pointer goes into it; the tooltip's own `pointerout` closes it when the pointer goes anywhere except the trigger or itself. A pointer that returns to the trigger changes nothing (the same trigger). There is no timer (Ruling 8).
   - **A tooltip that the keyboard owns** (opened by `:focus-visible` focus) stays open while the focus stays, whatever the pointer does over it or away from it.
   - **Not hoverable where it would hide the trigger.** When the placement clamp leaves the tooltip overlapping its trigger (a window too low for either side), the tooltip is `pointer-events: none` (`data-passthrough`), as today (Ruling 8).
   - **The tooltip is not a control.** A press on it does nothing: it starts no drag, opens no dialog, takes no focus; its text can be selected. It has no new role.
   - **Price (accepted by K3):** while it is open the tooltip covers a part of the tile above or below the trigger (the gap between tiles is smaller than the tooltip), and the hover edge of the trigger is not drawn while the pointer is on the tooltip.
7. **Row 188: `cursor: wait` only while busy.** `.button:disabled` is `cursor: default`; the busy cursor comes from the busy container: `.city-modal__dialog[aria-busy="true"]` and `.onboarding-wizard [aria-busy="true"]` already show `cursor: wait` and take the pointer events of their disabled controls; the desktop dialog gets the same two rules for `.desktop-dialog[aria-busy="true"]` (the Reset grid removal already sets the attribute; the plan checks every other busy interval of a desktop dialog and sets it there too). The `.city-field:disabled` and `.icon-button:disabled` cursors (`default`) stay. Result: an empty-field Save in the city window, an unchanged Save in Edit weather and a disabled `Use your location` link show the ordinary arrow; during a request the dialog shows `wait`.
8. **Row 189: the Add menu's second level is a replacement, and that is the decision.** `Add weather tile…` does not open a submenu: the same menu is refilled and the focus moves into it. The item therefore gets no `aria-haspopup` and no `aria-expanded` (they would promise a popup that opens beside the item while the item stays, which does not happen; the item is gone after the click). What tells a screen reader user is the item's name with its ellipsis, the menu's changed accessible name (`Add weather tile`) and the focus on the first new item, which is what the code already does. Accepted in words as an exception (Accepted exceptions 8) and written in `docs/design-system.md` under the Add menu and in the grid DOM reference. Not taken: a real submenu (a second popup next to the first, a Back control or arrow-key navigation between levels): a new interaction that nothing in this run asks for. Cost: a person who expects a submenu hears the menu change instead; Escape closes the whole menu, as today.
9. **Row 201: the neutral tile gets a more visible soft shadow in the light theme (K4).** `--shadow-tile-near` goes from `0 1px 2px rgb(60 50 30 / 5%)` to `0 1px 2px rgb(60 50 30 / 8%)`, `--shadow-tile-far` from `0 6px 18px rgb(60 50 30 / 7%)` to `0 6px 18px rgb(60 50 30 / 10%)` (the model of Live measurement 4: 15.1 levels instead of 10.4 at 2px under the bottom edge, 1.45 times; the ceiling the review may use is 10 % and 12 %, 18.2 levels). Nothing else changes: the glow, the tile fill, the dark theme (no shadow), the filled tiles (none), the keyframes (they list the two tokens by name). Acceptance is by pixels (AS-VLC-15).
10. **Row 202: the plus of the Add tile draws on whole pixels.** Pre-decided repair, in this order, stopping at the first that holds the numbers of AS-VLC-16: (a) the icon's `svg` of the Add tile is moved by half a CSS pixel in both axes (`transform: translate(0.5px, 0.5px)`, a rule for the `plus` of a `.chrome-tile` only), so the 1.25px line covers one pixel row fully and its neighbours by 12.5 % (the darkest pixel becomes fully dark, like the gear's); (b) if (a) does not reach the numbers at a device scale of 1.25 or 1.5, the Add icon's stroke is raised by 0.25 steps through a token `--icon-stroke-lg-plus` (1.75, then 2) declared in `design-tokens.css`, its value recorded in this spec's changes. The stroke rule "by creation size" of `docs/visual-language-font-glow.md` Ruling 5 is not changed for any other icon.
11. **Row 204: no punctuation alone on a line in the city window.** The description paragraph (`.city-modal__description` and the wizard's `.onboarding-wizard__step-description`) may not wrap so that the `.` or the `,` that follows the link stands alone. Pre-decided repair, in this order: (a) `text-wrap: pretty` on both paragraphs; (b) if a one-character line still appears at a measured width, the first character after the link is joined to the link by a U+2060 word joiner at the start of the text node that follows it (the character is not rendered and not read; `textContent` gains it, and the pins that read the paragraph's text take it into account). `overflow-wrap: anywhere` stays (a very long word is still broken at 32px fonts).
12. **The thresholds are measured again, not derived.** The capsule track and the chips change the shape of the box, not the width the labels need, but a label near the curved end of a capsule can lose a pixel or two to the curve (at 8px from the vertical centre the curve takes 1.7px of a 20px radius). By the method of run №61 (`docs/visual-language-font-glow.md` decision 2): at the browser font sizes 16, 20, 24 and 32px, every width threshold of Live measurement 1 is measured in 1px steps within 20px on both sides of its position, with the new look; a number stays when its measured value is within 1px, otherwise it is replaced by the measured value (rounded up for a `max-width`), and both measurements go in the report. If the first or the last label of a track is cut by the curve where it was whole on `RUN62_BASE_BUILD`, those two options get `padding-inline` of 3px more in the narrow blocks; no other repair is pre-decided. Not changed by this: the cell, the gap, the control height, the form label column and every text.
13. **New tokens**, all in `src/design-tokens.css` with a row in `docs/design-system.md` (the unit test that lists every custom property finds them):

    | Token | Light | Dark | Use |
    |-------|-------|------|-----|
    | `--segment-track` | `var(--color-fill-soft)` | `var(--color-fill-quiet)` | Fill of the segmented track |
    | `--segment-thumb` | `var(--color-surface)` | `var(--color-fill-soft-strong)` | Fill of the thumb |
    | `--segment-thumb-edge` | `var(--color-text)` | same | The thumb's 1px ring |
    | `--shadow-thumb` | `0 1px 3px rgb(60 50 30 / 14%)` | `none` | The thumb's soft shadow (alone in its property, so `none` is valid) |
    | `--color-title-tail` | `var(--color-text-muted)` | same | The grey second line of a two-tone title (6.53:1 light, 6.26:1 dark on the card) |
    | `--font-weight-title` | `700` | same | Titles and the lead |
    | `--font-weight-title-tail` | `500` | same | The tail |
    | `--tooltip-gap` | `8px` | same | The bridge between a tile and its tooltip; equal to the default `gap` of `placeTooltip` |
    | `--shadow-tile-near`, `--shadow-tile-far` | changed values of decision 9 | `--shadow-tile` is `none` | as before |

    The radius of capsules is `--radius-pill` (no new radius token). The thumb inset and the chip paddings are lengths written once in `controls.css`; the token-only test does not cover them.
14. **Documents.** `docs/design-system.md` is updated in the same change as the code: the Components section (`.button`, `.segmented` and its thumb, the chip group replacing `.segmented--toggle`, the two-tone title, the tooltip's hoverable rule, the Add menu note), the token tables (decision 13), the tile shadow values, the Accepted exceptions, a short "How a new dialog is built from these" list. `agent-config/reference/grid-dom.md` and `weather.md` (private) get the changed contracts (the chip group, the tooltip, the Add menu, the two-tone titles). `CHANGELOG.md` under `[Unreleased]`. `docs/tile-text-options.md` and `docs/tile-size-followups.md` get one line each: the toggle group's look is superseded by this spec (decision 3); their behaviour is not.
15. **The stand.** A new scenario `dg-98-visual-language-controls.mjs` with `lib/controls.mjs` (ratios, geometry reads and a self-test, in the manner of `lib/fontGlow.mjs`). The scenarios that compare a dialog's pixels or widths with an older build (`dg-86`, `dg-92`, `dg-94` and the others the plan lists by `grep`) are re-pinned to `RUN62_BASE_BUILD` where they compare "the controls as they were", with the comparison branch printed; `lib/onTileRow.mjs` takes the selector of the chip group. A pixel comparison sets `--page-texture: 0`, as before.
16. **No new copy.** No string is added or changed except the two-tone split of existing strings and the link's name in the Delete title. `test/vocabulary.test.js` stays green.

## Ruling

- **Ruling 1: the capsule reuses `--radius-pill` and the capsule is the same token everywhere** (buttons, track, thumb, chip, the wizard's progress pills). Why: one place says what a capsule is; the value 999px already exists and is documented. Cost of being wrong: if a later stage wants a different corner for buttons than for pills, one token is split.
- **Ruling 2: button padding stays 14px and the height stays 40px.** Why: the dialogs' rows, footers and every threshold were measured with those numbers, and the footers' 50/50 halves at an enlarged font depend on them. A 14px padding on a 20px curve looks a little tight; the review may raise it to 16px, in which case the halves at 24px in a 320px window are measured again (decision 12). Cost: a slightly tight look at the curve, or one more measurement.
- **Ruling 3: the thumb does not slide.** Why: a slide needs one thumb element that moves between options, which means script that measures the options (and a second path for reduced motion); the product's dialogs have no transitions today and the thumb on the chosen option gives the same state with none of that. Cost: it is a thumb, not yet a runner in motion; stage 3 may add the slide if Kier wants it.
- **Ruling 4: a white thumb with a near-black ring, a grey-ring alternative decided now.** Why: K7 (choice stays black) and K9 (white runner) are both kept: white fill, black text and ring, no yellow. The ring is the strongest non-colour cue; it may look heavy beside the track's own grey edge. Pre-decided alternative: `--segment-thumb-edge: var(--color-border-control)`. Cost: a heavier look than Dafi's, or a lighter cue.
- **Ruling 5: the included chip is the primary fill (black in the light theme).** Why: K1 says an included chip is filled, K7 says a choice in a form is black, and the dark rule makes it the light capsule. It sits near the primary Save button; that is accepted. Pre-decided alternative if the review finds the chips compete with Save: the included fill becomes `--color-fill-soft-strong` with a `--color-text` edge, the same family as the thumb. Cost: two black capsule families in one dialog, or a less filled chip.
- **Ruling 6: the clear icon button keeps the field's radius, not a capsule.** Why: it sits 2px inside a 14px field; a circle would leave an uneven gap at the corners. Cost: the one capsule-like control that is not one.
- **Ruling 7: the grey tail holds the 4.5:1 of small text.** Why: it is 18px (under the 24px that K5 counts as large text), and the muted text colour already passes (6.53, 6.26). The tail is distinguished by position, size parity and weight (500 against 700), not by a paler grey. Cost: the grey is darker than the reference's.
- **Ruling 8: the hoverable tooltip uses a bridge strip and no timer, and it is not hoverable when it would hide its trigger.** Why: a strip makes the path from tile to tooltip one continuous hover target; a grace timer would race the next tile's tooltip and needs a fixed wait in a test. Where the clamp makes the tooltip overlap its trigger (a window under about 254px high, or a tall tile in a low window), a hoverable tooltip would cover the tile it explains and block its click: there it stays pass-through, which is what the product does today, and WCAG 1.4.13 is met by the same exception it already used. Cost: in a very low window the tooltip is still not hoverable; while open it covers part of a neighbour tile (accepted by K3).
- **Ruling 9: `cursor: wait` belongs to the busy container.** Why: the container already carries the busy state and takes the pointer events of its disabled controls, so a disabled button never needs its own busy cursor; the idle-disabled button gets the ordinary arrow. Cost: a busy-disabled button outside a container with `aria-busy` shows the arrow; the plan lists every busy interval and sets the attribute where it was missing.
- **Ruling 10: row 189 is a replacement, accepted in words.** Why: see decision 8. Cost: a screen reader user who expects a submenu learns it from the name and the focus move, not from a state.
- **Ruling 11: the shadow is raised by a third, with a ceiling.** Why: Kier asked for "slightly more visible"; 8 % and 10 % give 1.45 times the present darkening at the edge and stay under a visible halo (the far layer under a tile is still 0.4 levels at 24px). The ceiling is 10 % and 12 % so a review cannot grow it into a dark rim. Cost: the tile is still told from the glow mostly by its edge shadow, not by its fill.
- **Ruling 12: the plus is moved by half a pixel before its stroke is changed.** Why: the cause is the rasterisation of a line that sits on a pixel boundary, not the weight of the token; moving it fixes Add and touches nothing else, while a heavier stroke would make Add heavier than the gear at a device scale of 2, where the line already covers whole pixels. Cost: a one-icon rule in the stylesheet; if the plan finds the half-pixel shift shows at a device scale of 1.25, step (b) applies.
- **Ruling 13: the punctuation fix is a wrapping rule first and a joiner second.** Why: `text-wrap: pretty` is the rule the other messages already use and changes no text; the joiner changes the node's text and is used only if the measurement still finds a lone character. Cost: possibly a pinned string with one invisible character.
- **Ruling 14: the chip padding steps down with the same two thresholds as the segments.** Why: a chip holds a glyph and a short label and has no ellipsis; at an enlarged font in a narrow dialog its content could not fit in 14px side padding, and the thresholds are already measured for the same dialog. Cost: three padding values for one component; the measurement may find that two are enough.
- **Ruling 15: one look for the segmented control, written in `controls.css`.** Why: it only exists in dialogs, so the dialog-only override ("direction B") was a second definition of one component. Cost: the first segmented control outside a dialog (idea 6, the settings window) has this look without a decision; that is the intent.
- **Ruling 16: a large run, so a red spec gate after round 3 is expected and closed by the kickoff's rule.** Why: the lesson of run №59: a spec over several surfaces uses up three rounds. This one touches buttons, the segmented control, a new chip, titles, the tooltip, a menu note, a shadow, an icon, a paragraph and a stand. Cost: the unclosed remainder goes into a "Changes since the spec gate" section and to the checkpoint lenses; no fourth round.
- **Ruling 17: the places run №61 left open for Kier stay as they are, and this run names where its change touches them.** (1) The 2x2 weather type sizes, (2) the proportional digits of the air quality value, (5) the tolerance of the `dg-96` noise check: not touched. (3) The clipping of segmented labels at a browser font of 32px in windows narrower than 366px: the new capsule can move it; it is measured (decision 12, AS-VLC-06), and the result is "no worse than `RUN62_BASE_BUILD`" or an Accepted exception that says by how much. (4) The scroll of the first-run wizard in a 360 by 280 window: the two-tone titles make step 1 and step 2 one title line (26.1px) taller; that is named here, measured in AS-VLC-10, and not decided by this run.
- **Ruling 18: no change to the geometry of the grid, to the Add and Edit dialogs' rows and order, or to any text.** Why: this is a change of form. Cost: none; a row that wraps differently with the new boxes is listed by the plan and accepted if no label is cut.

## Scope

- `src/design-tokens.css`: the tokens of decision 13 (both themes), the shadow values of decision 9, the optional `--icon-stroke-lg-plus`.
- `src/controls.css`: `.button` (capsule, variant states, `cursor`), `.segmented` and `.segmented__option` (track, no dividers, the thumb), the chip group and `.chip` (replacing `.segmented--toggle` rules and the toggle glyph rules), the narrow-block paddings, the `text-wrap` of the city descriptions if the first repair of decision 11 is a rule here.
- `src/surfaces.css`: the "direction B" block replaced (decision 2), the toggle focus and seam rules removed, the forced-colors rules for the thumb and the chips, the two-tone title rules, the desktop dialog's busy cursor, `.city-modal__description` and `.onboarding-wizard__step-description`, the thresholds if measured to move.
- `src/newtab.css`: `.tooltip` (`pointer-events`, `::before` bridge, `data-side`, `data-passthrough`), the half-pixel rule of the Add tile's plus.
- `src/newtab.js`: `createTwoToneTitle` and its five call sites (three dialogs, two wizard steps), `createToggleGroup` building the chips, the tooltip handlers (`pointerout`, `pointerover` on the tooltip, `data-side`, the overlap test), `aria-busy` on a desktop dialog where it is missing.
- `src/widgetsLayout.js`: a pure `tooltipOverlapsTrigger` (or the same logic in the handler) with its unit test; `placeTooltip` is not changed.
- `src/icons.js`: not touched. `src/fonts/`, `manifest.json`, `scripts/build-zip.mjs`, the storage, the weather data: not touched (the package is the same files).
- `test/`: `tokenOnly.test.js` (the allowlist row of the toggle glyph follows its new selector; the pinned count stays 6), `designSystem.test.js` (new tokens, the `--tooltip-gap` equality), `newtabSource.test.js`, `focusTokens.test.js`, `borderContrast.test.js`, `buttonBorderContrast.test.js`, `layersLowWindowSource.test.js`, `vocabulary.test.js` (stays green); pins are replaced, not weakened.
- E2E (private notes repo): new `dg-98-visual-language-controls.mjs` with `lib/controls.mjs` and its self-test; `lib/onTileRow.mjs`; re-pins and rewrites of the scenarios that read buttons, segments, the toggle group, titles, the tooltip or the Add menu (the plan lists them by `grep`).
- Docs: decision 14.

## Acceptance scenarios

Common setup: the E2E harness, windows 1280x800 (cell 72) unless stated, 500x800 (cell 64), 320x600 (cell 56), 1280x600 (the low window) and 360x280; v3 desks seeded with `deskV3`, `favV3` and `metricV3`; both themes through `page.emulateMedia({ colorScheme })`; the browser font sizes 16, 20, 24 and 32px through `profileWithFont`; forced colors through `page.emulateMedia({ forcedColors: "active" })`. A colour that comes from `color-mix()` or a translucent value is not parsed from the computed style: the scenario samples pixels of a screenshot at device scale 1 and prints what it sampled and where. A baseline frame is a settled one (two equal screenshots in a row, `settled()`). Every ratio is computed by `lib/contrast.mjs` from what was read. "The base" is `RUN62_BASE_BUILD`; a comparison with it sets `--page-texture: 0` and says which branch ran.

### AS-VLC-01 Buttons are capsules, with the fills, edges and ratios of decision 1, in both themes
- Given: Add link, Edit link, Edit weather, the three confirm dialogs, the city window and both wizard steps open in turn, in the light and in the dark theme.
- When: the computed style and the pixels of every `.button` are read at rest.
- Then: the radius is 999px (the rendered corner is half the height); the height is 40px (or more only where a label wraps at an enlarged font); primary text is 18.55:1 (light) and 16.60:1 (dark) on its fill; the secondary edge is at least 3:1 against the card (4.14 and 4.39); danger text and edge are at least 4.5:1 on the card (6.54 and 7.18); no button has a corner under the radius of its field neighbours (the fields keep 14px); a dialog's height is within 0.5px of `RUN62_BASE_BUILD` except where AS-VLC-09 and AS-VLC-10 add a title line.
- Verified by: E2E `dg-98` (g1); `test/buttonBorderContrast.test.js`, `test/designSystem.test.js` (tokens).

### AS-VLC-02 Button states keep the variant's own edge
- Given: a dialog with a secondary, a primary and a danger button.
- When: each is hovered, pressed, focused with the keyboard and, in turn, disabled.
- Then: hover keeps the edge of the variant (a danger button's edge stays danger, not primary: the defect of Live measurement 1), the fills are the ones of the decision-1 table, the text holds 4.5:1 on every fill (danger on the pressed fill 4.78 light and 5.44 dark); focus is the soft fill and the 2px ring (a primary button keeps its fill) and the ring follows the capsule; disabled has opacity 0.62.
- Verified by: E2E `dg-98` (g2).

### AS-VLC-03 `cursor: wait` only while busy (row 188)
- Given: the city window with an empty field; Edit weather with nothing changed; the city window while a search runs; the wizard while Finish writes; the Reset grid dialog while it removes.
- When: the computed `cursor` of the disabled Save and of the disabled `Use your location` link is read, and the pointer is moved over each.
- Then: an idle-disabled button (empty field, unchanged Save) has `cursor: default`; during a request the dialog (or its busy container) has `cursor: wait` and the disabled controls take no pointer events; `.city-field:disabled` and `.icon-button:disabled` keep `default`; no disabled button in a non-busy state computes `wait`.
- Verified by: E2E `dg-98` (g3); `test/newtabSource.test.js` (the rules).

### AS-VLC-04 The segmented control is a capsule track with a thumb, and state is not colour alone
- Given: Add link and Edit link (the `Icon`, `Color` and `Size` groups) and Edit weather (`City label` and `Size`), light and dark.
- When: geometry, computed style and pixels are read for each group at 16px.
- Then: the group is 40px high with a radius of 999px and a 1px edge of at least 3:1 against the card (4.14 and 4.39); the track fill is `#ece9e3` (light) or `#1e1b17` (dark) and there are no dividers between options; the selected option draws a thumb inset 3px from the option box (32px high), radius 999px, fill white (light) or `#3a362f` (dark), a 1px ring in `--color-text`, and the soft shadow in the light theme only; selected text is 18.55:1 (light) and 10.75:1 (dark) on the thumb, unselected text 5.39:1 and 6.78:1 on the track; the ring against the track is 15.31:1 and 15.35:1; the selected label is weight 600, an unselected one is not; the thumb moves with the selection at once (no transition); the option boxes are 38px high and the whole box is the hit target (a click on its edge selects it).
- Verified by: E2E `dg-98` (g4); `test/newtabSource.test.js` (rules, no `transition`), `test/designSystem.test.js` (tokens).

### AS-VLC-05 The segmented control keeps its behaviour, names and the forced-colors look
- Given: the same groups; the `Size` group with its footprint glyphs.
- When: the group is used with the mouse and the keyboard (Tab into it, arrows, Space), and forced colors are on.
- Then: Tab enters the group once and the arrows move the choice and wrap as radio buttons do; the ring of the whole group follows the capsule and the focused option has no inner outline; names, values, order and accessible names are exactly those of `RUN62_BASE_BUILD` (`Size` options keep names that start with the visible text); the bold-face reserve still makes the group's width and height independent of the choice above 451px; in forced colors the selected option is `Highlight` with `HighlightText`, clipped to the capsule, the thumb is not drawn, and an unselected option is the system text colour.
- Verified by: E2E `dg-98` (g5); `dg-40-dialog-focus.mjs`, `dg-66-tile-size-followups.mjs` (re-run).

### AS-VLC-06 The thresholds hold with the capsule look
- Given: Add link and Edit link at window widths 280 to 520px in 1px steps around each threshold of Live measurement 1, at the browser font sizes 16, 20, 24 and 32px; the footers of every dialog.
- When: every label of a segmented control and of a chip, and every footer button, is checked for being cut (its text's right edge against its box), and the row stacking, the 451px block, the 14.4rem block and the 600px column are located.
- Then: no label of a track or a chip is cut where it was whole on `RUN62_BASE_BUILD`; the footers' two halves are equal (within 1px) and inside the card at 24px in a 320px window; each threshold is within 1px of the one in `src/` or the report names the measured value and the file is changed to it; at 32px in windows narrower than 366px the cut is no worse than `RUN62_BASE_BUILD`, or the report states by how many pixels and Accepted exception 10 is amended; the first and last label of a track are not cut by the curve (if they are, decision 12's 3px).
- Verified by: E2E `dg-98` (g6) with the method of `dg-89` and `dg-92` (g7, g8).

### AS-VLC-07 The `On tile` row is two chips
- Given: Add link (both included) and Edit link of a link with `showName: false`, light and dark; the row at 1280px and at 320px (stacked).
- When: the row is read, then a chip is clicked, then Space is pressed on the other.
- Then: the row is a `role="group"` named `On tile`, with two `label.chip` boxes (`Name`, `Link`), checkboxes `showName` and `showLink` with accessible names `Name on tile` and `Link on tile`; each chip is 40px high, radius 999px, equal width within 1px, 8px apart; the row is 60.00px high at 1280px and 84.84px at 320px (the numbers of `lib/onTileRow.mjs`); an included chip is `--color-primary` with `--color-on-primary` text (18.55 and 16.60) and a check mark in its box, weight 600; an excluded chip is the card colour with a 1px edge of at least 3:1 (4.14 and 4.39), `--color-text` text (18.55 and 14.18), an empty box and weight 400; a chip's width does not change between the two states (within 0.5px); both may be excluded and both may be included; the payload the form sends is the one of `RUN62_BASE_BUILD` for the same choices (booleans for both).
- Verified by: E2E `dg-98` (g7); `dg-94-tile-text-options.mjs` (re-run, selector updated), `test/favoriteTileText.test.js`.

### AS-VLC-08 Chips: keyboard, focus, forced colors
- Given: the `On tile` row in a dialog.
- When: Tab enters the row, Space toggles, arrow keys are pressed, the dialog is in forced colors.
- Then: each chip is one Tab stop in DOM order (`Name`, then `Link`); Space toggles the focused chip and the arrow keys do nothing; the focused chip draws a 2px `--focus-overlay-ring` around its capsule (a transparent outline that forced colors make visible), an included chip keeps its fill while focused, and there is no ring on a group; in forced colors an included chip is `Highlight` with `HighlightText` and the mark is visible, an excluded chip has a system edge; hover is `--color-primary-hover` on an included chip and `--color-fill-soft` on an excluded one.
- Verified by: E2E `dg-98` (g8); `dg-40-dialog-focus.mjs`.

### AS-VLC-09 The confirm dialogs have a two-tone title
- Given: Delete link? for a link named `GitHub` and for a link with a 90-character name and for a link with no name (label equals domain); Hide for each of the four metrics; Reset grid? from the grid's dialog and from the unreadable-grid screen; light and dark; at 500x800, 320x600 and at a browser font of 24px.
- When: each dialog opens and its heading is read.
- Then: the heading's `textContent` is the lead, a space and the tail of the decision-5 table (`Delete link? GitHub`, `Hide temperature?`, `Hide precipitation?`, `Hide air quality?`, `Hide UV index?`, `Reset grid?`); the lead is dark (`--color-text`) and weight 700, the tail is a block on its own line, grey, weight 500, 18px, 6.53:1 (light) and 6.26:1 (dark) on the card; the Delete tail is the label, else the domain, at most two lines then an ellipsis, and does not widen the card; the dialog is one title line (26.1px at 16px) taller than `RUN62_BASE_BUILD` and nothing else in it moved; `aria-labelledby` names the dialog with the whole heading; the buttons keep their text, icons, order and 50/50 halves; Escape, Cancel, the backdrop and the focus return behave as before.
- Verified by: E2E `dg-98` (g9); `dg-91-unreadable-grid-reset.mjs`, `dg-95-backlog-closeout.mjs` (re-run).

### AS-VLC-10 The first-run wizard has a two-tone title on both steps
- Given: a fresh profile (first run) at 1280x800, 500x800, 360x600 and 360x280, light and dark; the browser font 16 and 24px.
- When: step 1 (city) and step 2 (starter links) are shown and the heading is read; the focus is moved to the title by the busy rescue (step 1 while a search runs).
- Then: step 1's heading reads `Where should we show weather?` with `weather?` as the grey second line; step 2's reads `Add starter links` with `links` on the second line; the colours and ratios are those of AS-VLC-09; the focus ring of the title (`tabindex="-1"`, a 2px `--focus-ring` shadow) is whole around both lines; each step is exactly one title line (26.1px) taller than `RUN62_BASE_BUILD`; in 360x280 the wizard card scrolls as it does on the base and the report prints the card's scroll height with the base's (the open decision of run №61 is not decided here; this scenario only measures that the added line is one title line); the step's description, the field, the rows, the buttons and the progress pills are unchanged.
- Verified by: E2E `dg-98` (g10); `dg-82-onboarding-wizard-polish.mjs`, `dg-60-onboarding-wizard.mjs` (re-run).

### AS-VLC-11 The forms keep a one-line title
- Given: Add link, Edit link, Edit weather, Set a city and Change city.
- When: their headings are read.
- Then: each is one text node in one block (no `two-tone-title` parts), at the height and weight of `RUN62_BASE_BUILD`; their dialogs' heights equal the base within 0.5px.
- Verified by: E2E `dg-98` (g11).

### AS-VLC-12 The tooltip is hoverable (row 187)
- Given: a desk with a weather tile and a link tile with a truncated label, in normal mode, at 1280x800.
- When: the pointer moves onto a tile and waits for its tooltip; then moves in steps of 2px straight onto the tooltip and rests there; then moves off to the page; the whole is repeated with the tooltip below the tile (a tile in the first row); then with Escape pressed while the pointer is on the tooltip; then with keyboard focus (Tab) on the tile.
- Then: at every step of the path from the tile to the tooltip (across the 8px gap) the tooltip stays shown; while the pointer rests on the tooltip it stays shown and its text is selectable; on moving off to the page it is hidden (no timer: it is hidden in the same frame as the `pointerout`); Escape hides it at once; the tooltip opened by keyboard focus stays while the focus stays, also when the pointer passes over it and leaves; the tooltip is not shown in edit mode or during a drag; a press on the tooltip does nothing (no dialog, no drag, no focus change); the tooltip's `::before` strip is 8px (the `--tooltip-gap` equals `placeTooltip`'s default gap, a unit test); the tooltip's box does not overlap its trigger in the cases above.
- Verified by: E2E `dg-98` (g12); `dg-38-tooltip-modes.mjs` (re-run), `test/newtabSource.test.js`, `test/widgetsLayout.test.js`.

### AS-VLC-13 The tooltip's edge cases: neighbours, quick moves, a window too low
- Given: a full grid; a window of 1280x600 and a 1280x200 window with a tall tile.
- When: the pointer is moved quickly across five tiles, then from a tooltip onto the neighbouring tile (the one it covers), then the window is resized, the page scrolled by the wheel, the colour scheme flipped, with a tooltip open; in the 200px-high window the tile's tooltip is opened.
- Then: moving from a tooltip onto the neighbour it covers hides the first and shows the second (a press then goes to the neighbour tile only after the first is hidden); at most one tooltip exists; a wheel, a scroll and a resize hide it; a theme flip leaves it correctly coloured or hidden, never in the other theme's colours; in the 200px window, where the clamp makes the tooltip overlap its trigger, it is `pointer-events: none` (`data-passthrough`) and the tile under it can be hovered and pressed; there is no console error.
- Verified by: E2E `dg-98` (g13).

### AS-VLC-14 The Add menu's second level is a replacement, and says so (row 189)
- Given: edit mode with at least one hidden metric; the Add menu open.
- When: `Add weather tile…` is activated with the mouse and, in another run, with Enter; then Escape.
- Then: the item has no `aria-haspopup` and no `aria-expanded`; after activation the same `div[role=menu]` (same id) is named `Add weather tile` and holds one `menuitem` per hidden metric, the focus is on the first, ArrowDown and ArrowUp wrap, Tab closes the menu and returns focus to the Add tile, Escape closes the menu and returns focus to the Add tile; the Add tile keeps `aria-haspopup="menu"` and `aria-expanded`; `docs/design-system.md` and the grid DOM reference state the decision (a unit test finds the sentence).
- Verified by: E2E `dg-98` (g14); `dg-93-wizard-trap-add-dblclick.mjs` (re-run), `test/newtabSource.test.js`.

### AS-VLC-15 The neutral tile's edge reads over the glow and over the beige (row 201)
- Given: a neutral link tile in the top left corner cell (over the cool glow), one in the centre (over the flat beige) and one in the bottom right (over the warm glow), at 1280x800, light theme; the same in the dark theme.
- When: the page's green channel is sampled (the mean of a 4 by 4 px block) 2px, 6px and 40px below each tile's bottom edge, with the grain left on.
- Then: in the light theme the darkening at 2px below the edge against the sample at 40px is between 13 and 20 levels at all three tiles (the model says 15.1; the old value gave 10.4), at 6px between 8 and 13, and nothing is darker than 28 levels anywhere; the computed `--shadow-tile-near` and `-far` are the values of decision 9; in the dark theme `--shadow-tile` is `none` and no tile has a shadow; a filled tile has no shadow in either theme; the `tile-added` animation still lists the same layers by token (a computed-style read of the first frame); the tile's fill, hover edge and focus ring are unchanged from `RUN62_BASE_BUILD`.
- Verified by: E2E `dg-98` (g15); `dg-96-visual-language-foundation.mjs`, `dg-97-visual-language-font-glow.mjs` (re-run).

### AS-VLC-16 The plus of Add is not lighter than the gear of Settings (row 202)
- Given: the Settings and Add tiles at cell 72, 64 and 56, light and dark, at device scale factors 1, 1.25, 1.5 and 2.
- When: the darkest pixel of each icon's stroke is read, its contrast against the tile fill is computed, and the mean ink of the plus's horizontal line is compared along its length.
- Then: at device scale 1 the contrast of the darkest pixel of Add is at least 0.9 times that of Settings (the base measured 9.6:1 against 14.76:1; the target is 13.3:1 or more), at 1.25 and 1.5 it is at least 0.8 times, at 2 at least 0.9 times; Add's line is one visually uniform stroke (no two grey rows of equal weight at device scale 1); the icon stays centred in its tile within 0.5px; the stroke tokens of every other icon are unchanged; the repair applied (step a or b of decision 10) is named in the report.
- Verified by: E2E `dg-98` (g16).

### AS-VLC-17 No punctuation alone on a line in the city window (row 204)
- Given: the city window (change and set modes) and wizard step 1, at the browser font 16, 24 and 32px.
- When: the window width is set from 280 to 520px in 1px steps (and 316 to 324px at the default font in particular) and the description's lines are read through range rects.
- Then: no rendered line of either paragraph consists of only `.` or `,` and no line starts with one; at 318 to 321px the final `.` stays with `location`; the locating state (the words around the link hidden) and the idle state both hold; the paragraph's text read aloud is unchanged (a joiner, if used, is not read).
- Verified by: E2E `dg-98` (g17); `dg-84-city-modal-focus-copy.mjs` (re-run).

### AS-VLC-18 What stays: fields, the icon button, rows, menus, the wizard rows
- Given: every dialog and the wizard.
- When: geometry and computed style of fields, the colour swatch, `.city-field`, the clear icon button, suggestion rows, Add menu rows and the starter rows are read.
- Then: fields are 40px high with a radius of 14px and a 1px edge of at least 3:1; the swatch 48 by 40px; the clear button 36 by 36px at a 2px inset with a 14px radius; rows are 40px with a 14px radius; the starter rows, their check boxes (20px, 6px corner), the progress pills and their forced-colors rules equal `RUN62_BASE_BUILD`; the dialogs' cards (28px, squircle where supported), the Add menu (20px) and the shadows of surfaces are unchanged.
- Verified by: E2E `dg-98` (g18); `dg-41-control-metrics.mjs`, `dg-85-city-suggestion-list.mjs`, `dg-73-onboarding-starter-rows.mjs` (re-run).

### AS-VLC-19 Narrow, low and enlarged-font windows keep working
- Given: Add link and Edit link at 500x800, 320x600, 1280x600 and 360x280, at the browser font 16 and 24px; a dialog that scrolls.
- When: the dialog opens, `Manual` is chosen, an error is shown, the footer is read.
- Then: the sticky footer of a scrolling dialog still holds two equal capsule buttons; the 1px divider above it is drawn; the `Manual color` row is scrolled whole above the footer (the scroll of run №61 is unchanged); a shown error keeps 5px above the footer; the ring of a focused capsule or chip is not clipped by the card or the scroll port (the `scroll-margin` of 5px still covers it); the stacked rows (label above control) have the chip row and the tracks at the full row width.
- Verified by: E2E `dg-98` (g19); `dg-86-layers-low-window.mjs`, `dg-92-layers-weather-polish.mjs` (re-run).

### AS-VLC-20 Keyboard order, focus and Escape in every dialog
- Given: each dialog and the wizard.
- When: Tab and Shift+Tab are pressed through the dialog, Escape and Enter are used.
- Then: the Tab order is the DOM order of `RUN62_BASE_BUILD` (the tracks are one stop each, the chips two, the buttons last); the trap wraps; Escape closes a form dialog or a confirm and returns the focus as before; in the wizard Escape on step 1 goes to step 2 and on step 2 finishes, as before; Enter in a text field submits.
- Verified by: E2E `dg-98` (g20); `dg-40-dialog-focus.mjs`.

### AS-VLC-21 Quick and repeated actions
- Given: Add link open.
- When: the chips are toggled ten times in quick succession; an arrow key is held on a track for 20 repeats; `Manual`, `Auto` and `None` are clicked in quick succession; a dialog is opened and closed five times; the colour scheme is flipped ten times with a dialog open; the pointer is dragged quickly over a row of tiles and onto a tooltip and off.
- Then: the final state of each control is the last one chosen and is the one the form submits; no thumb or mark stays on a former option; no console error; after a theme flip the track, thumb and chips show the tokens of the current theme; at most one tooltip exists and none stays open after the pointer has left everything.
- Verified by: E2E `dg-98` (g21).

### AS-VLC-22 Forced colors and more contrast
- Given: forced colors on; then `prefers-contrast: more`.
- When: every dialog and the tooltip are read.
- Then: capsule buttons, the track, chips and the tooltip are drawn with system colours and visible edges; the selected segment and an included chip are `Highlight`/`HighlightText`; the two parts of a two-tone title are both the system text colour; `prefers-contrast: more` changes only what it changed before (the page texture is off); no control loses its edge or its mark.
- Verified by: E2E `dg-98` (g22); design review only for the look of the system colours.

### AS-VLC-23 Only tokens
- Given: the sources of the head.
- When: `npm test` runs, and the mutations of the plan are applied one at a time.
- Then: `test/tokenOnly.test.js` is green; the allowlist has 6 rows with the same count and the toggle glyph's row names its new selector; every custom property of `src/design-tokens.css` is in `docs/design-system.md` (the unit test finds each of the eight new tokens and the changed shadows); a raw colour, radius or shadow added to a stylesheet outside the tokens file fails the test; `--tooltip-gap` equals the default `gap` of `placeTooltip`.
- Verified by: `test/tokenOnly.test.js`, `test/designSystem.test.js`; the mutation table of the plan, run by the author and repeated by the verifier.

### AS-VLC-24 Documents, copy and package
- Given: the merged run.
- Then: `docs/design-system.md` carries the components, tokens, shadow values, the Add menu note, the hoverable tooltip rule and the accepted exceptions of this run; `agent-config/reference/grid-dom.md` and `weather.md` carry the changed contracts; `CHANGELOG.md` has the entry under `[Unreleased]`; `docs/tile-text-options.md` and `docs/tile-size-followups.md` have their one-line superseded notes; `test/vocabulary.test.js` is green and no string was added except the Delete title's link name; the package lists the same 44 files as `RUN62_BASE_BUILD` (no new file under `src/`) and grows only by the CSS and JS of this run (a few kilobytes).
- Verified by: unit doc pins; the commands of the plan's documents task; design review.

### AS-VLC-25 The stand compares the right bases
- Given: `dg-86`, `dg-92`, `dg-94` and the other scenarios the plan lists, and the commit `RUN62_BASE_BUILD`.
- When: they run on the head.
- Then: every comparison with "the controls as they were" runs against `RUN62_BASE_BUILD` and prints its branch; every comparison with the base's text widths or heights either runs against that build or has a literal expectation taken from a separate measurement of its parts; a mutation of `controls.css` (the track radius, a chip fill, the button radius) turns the new scenario red; `lib/onTileRow.mjs` selects the chip group, and `ROW_ON_TILE` and `ROW_ON_TILE_STACKED` still hold; all scenarios are green on the head and stay green when `--base` is the head itself.
- Verified by: the scenarios named; the mutation table of the plan.

## Review focus

- Scenarios and states: the tooltip's path from tile to tooltip across the strip and its end on a neighbour (AS-VLC-12, 13); the second level of the Add menu by keyboard (AS-VLC-14); a chip toggled while the footer's Save is focused and at 320x600 at 24px (AS-VLC-06, 19, 21); the two-tone title in the wizard while a request runs and the title holds the focus (AS-VLC-10); the Delete title with a very long name and with no name (AS-VLC-09); a track in a dialog that scrolls (AS-VLC-19).
- Visual and layout: the thumb's near-black ring next to the track's grey edge (Ruling 4); the black included chip next to the black Save (Ruling 5); a capsule with 14px side padding at the curve (Ruling 2); the first and last label of a track near the curve at the narrowest blocks (decision 12); the grey second line against the lead (weight 500 against 700, equal size); the neutral tile's shadow at the glow corners and on the beige (AS-VLC-15: not a dirty halo); the plus beside the gear at device scale 1 (AS-VLC-16); the tooltip covering a neighbour tile.
- Accessibility and texts: ratios of every text and edge of decision 1 to 5 in both themes; the grey tail at 18px (4.5:1); focus rings of capsules and chips following the curve and not clipped; forced colors for the thumb, the chips and the titles; the Add menu without `aria-haspopup` (Accepted exception 8); the hoverable tooltip against WCAG 1.4.13 (the three conditions) and its exception in a very low window; the heading names of the confirm dialogs.

## Accepted exceptions

1. **The thumb's fill is not a contrast cue.** It is 1.21:1 (light) and 1.43:1 (dark) against the track; the ring (15.3:1), the weight and the text colour carry the state (decision 2). Same logic as the 1.25:1 of the base's soft selected segment (`docs/design-system.md`, `.segmented`).
2. **The thumb does not slide** (Ruling 3). A choice appears on the chosen option at once.
3. **A black included chip and a black primary button stand in one dialog** (Ruling 5), with the soft alternative decided in advance.
4. **The grey tail is darker than the reference's** (Ruling 7): it holds the 4.5:1 of small text.
5. **A dialog with a two-tone title is one title line taller** (26.1px at the default font): the three confirm dialogs and both wizard steps. In a 360 by 280 window the wizard's step 1 and step 2 cards scroll as they do on the base, by one line more (Ruling 17, point 4; the decision about that window stays Kier's).
6. **The tooltip is not hoverable in a window too low for it** (Ruling 8): there it is `pointer-events: none`, as today, because a hoverable tooltip would cover the tile it explains.
7. **While a tooltip is open it covers a part of a neighbouring tile and the trigger's hover edge is not drawn while the pointer is on the tooltip** (K3).
8. **`Add weather tile…` has no `aria-haspopup` and no `aria-expanded`** (Ruling 10): the second level replaces the first, it is not a popup beside it. The name, the menu's changed accessible name and the focus carry it.
9. **The clear button is not a capsule** (Ruling 6).
10. **A browser font above 150 % can still cut a segmented label** in the 420px dialog, and at 32px in windows narrower than 366px, as `docs/typography-copy.md` Accepted exception 5 and `docs/visual-language-font-glow.md` Accepted exception 5 say; the head is not worse than `RUN62_BASE_BUILD`, or this exception is amended with the measured amount (AS-VLC-06).
11. **A hovered primary and a hovered danger button differ from the base** (the base's danger hover turned the edge black, a defect of the old rule): intended (decision 1).
12. **The grain and the glow are as in run №61;** the neutral tile's shadow is a little more visible than before and still not a rim (Ruling 11).
13. **A disabled button in a non-busy state shows the arrow cursor** (Ruling 9); a busy-disabled control outside a container with `aria-busy` would too, which the plan prevents by listing every busy interval.

## Non-goals

- Stage 3: the texture in special moments (onboarding, empty states, the waiting indicator), new primitives with no screen yet (counter pill, tag, selection row with a mark, the active icon plate, the action strip), retaking the README, store and promo screenshots, row 190.
- The sample page of components, the review lens "conformity to the system" and the pointers in the rules: run №63 (it starts after both pull requests of this run are merged; it adds nothing under `src/`).
- Rows 191, 192, 174, 194, 198, 199, 200 and 203 of the backlog.
- The five decisions of run №61 that wait for Kier (the typography of the 2x2 weather tile, the digits of the air quality value, the cut of labels at a 32px font, the scroll of the wizard in a 360 by 280 window, the noise tolerance of `dg-96`): not reopened; Ruling 17 names where this run's change touches two of them.
- A real submenu for the Add menu; a sliding thumb; a setting for any of this; a yellow accent in forms; a change of the icon set, the font, the glow, the grain, the radii of fields, tiles, dialogs or menus; a text change; any change to storage, weather data, the grid geometry or the order and names of the dialogs' rows.
- A new host permission, a content security policy, a new file under `src/`, a new dependency, or any network request.
