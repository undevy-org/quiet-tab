# Visual style: fill instead of lines, and the component problems

## Status

`implemented`

> **Amended by `docs/confirmations.md`** (run 89): decision 8: `Delete link?` was the last title in two tones, now it has one; the confirmations have one button and no `Cancel`.

Run №68 (`visual-style-fill`).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No stored data changes.

Amends: `docs/visual-language-controls.md` (decision 5, two-tone titles; the chip look of decision 3; the edge of the selected segment in decision 2), `docs/button-border-contrast.md` and `docs/border-contrast.md` (which edges hold 3:1 at rest), `docs/tile-size-followups.md` decision 1 (the size glyph), `docs/city-modal-focus-copy.md` (the `Change` hint), `docs/onboarding-starter-rows.md`, `docs/starter-rows-polish.md`, `docs/starter-rows-icon-chip.md` (row geometry and surface), `docs/modal-overlay-design.md` (the focused field in dialogs), `docs/visual-language-moments.md` decision 4 (the edge of `.button--accent`), `docs/small-defects.md` decision 2 (the `--text` edge of an included chip).

Related: `docs/design-system.md`, `docs/design-system-sample.html`; code: `src/design-tokens.css`, `src/controls.css`, `src/surfaces.css`, `src/newtab.css`, `src/newtab.js`.

Visual reference: mockups in the private notes repo, `design-refs-next/2026-12-23-style-directions/` (`light.png`, `dark.png`, `size2.png`, `chips.png`, `city.png`, `titles.png`, `starters.png`, `focus.png`). They are drawn on the real stylesheets and were not run in the extension. Where a mockup and this text differ, this text wins.

## Problem

Almost every element of a dialog has its own outline: buttons, segmented controls, chips, fields, rows. The outlines compete, and the one place a person types in does not stand out. Several components have their own defects: the size glyph is unreadable, the check box inside an `On tile` chip reads as a second control, `Change` inside the city field reads as part of the value, two-tone titles break short questions in two, four of eight starter links are hidden below a scroll, and the text in buttons sits off centre.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-23 | Direction А «Заливка»: a line stays only on fields one types in; everything else is told apart by fill. The selected segment has no black edge. Segments, chips and the secondary button lose the 3:1 boundary; with `prefers-contrast: more` the lines come back. Tiles do not change. | decisions 1, 2, 3 |
| K2 | 2026-12-23 | Size picker «2а»: one filled shape and the numbers, no 2×2 field, the same segmented control. | decision 4 |
| K3 | 2026-12-23 | `On tile` row, variant 4: the capsule stays, a check mark without a box; an excluded chip has no mark; the width does not change. | decision 5 |
| K4 | 2026-12-23 | City field: a chevron instead of `Change`; the field is filled, without a line. | decision 6 |
| K5 | 2026-12-23 | Titles: two lines and grey only for the link name in Delete; every other title is plain. | decision 8 |
| K6 | 2026-12-23 | Starter links: two columns, 48 px rows, all 8 without scrolling; one column in a very narrow window. | decision 9 |
| K7 | 2026-12-23 | A focused text field shows the ring only, no fill; buttons as they are. | decision 10 |

## Decisions

Technical choices of the author are marked (A). They may change in review without asking Kier.

1. **Fill instead of lines.** At rest, in the default contrast mode, these have a transparent 1 px edge (geometry does not change) and are told apart by fill: the default (secondary) button, `.button--accent`, `.button--danger`, the segmented track, the selected segment, the `On tile` chips, the city field, the starter rows, and `Reload` in the page status line (it stands on the status panel). These do not change: text fields, the colour field, the checkbox of a starter row, dialog cards (the wizard card has no edge already), popovers, the Add menu, tiles, the city suggestions, the `use your location` link, and `Reset grid` on the unreadable-grid screen, which stands alone on the page background and keeps today's line and today's fills (rest, hover and pressed).
2. **Fills and states.** (A, the values are those of the mockups.)

| Element | Rest | Hover | Pressed |
|---|---|---|---|
| Secondary button | `--color-fill-soft` | `--color-fill-soft-strong` | the value of `--chip-fill-included-hover` |
| Danger button, text `--danger` | `--color-fill-soft` | `--color-fill-soft-strong` | `--color-fill-soft-strong` (a darker fill puts the red text under 4.5:1) |
| Primary and accent buttons | unchanged | unchanged | unchanged |
| City field | `--color-fill-soft` | `--color-fill-soft-strong` | `--color-fill-soft-strong` |
| Chip, excluded: text `--color-text-muted` | `--color-fill-soft` | `--color-fill-soft-strong`, text `--color-text` | as hover |
| Chip, included: text `--color-text`, weight 600 | `--color-fill-soft-strong` | `--chip-fill-included-hover` | as hover |
| Starter row | `--color-fill-soft` | `--color-fill-soft-strong` | as hover |

   Text on every one of these fills, in both themes and every enabled state, holds 4.5:1. Disabled is `--control-disabled-opacity`, as now.
3. **Segmented control.** Track: `--color-fill-soft` in both themes. Thumb: light, `--color-surface` with the shadow `0 1px 2px rgb(60 50 30 / 16%), 0 3px 8px rgb(60 50 30 / 10%)`; dark, `#4b463d` with no shadow. No edge on either. The selected option is told by fill, shadow (light) and weight 600. Group focus ring, height, paddings and label behaviour are unchanged.
4. **Size glyph.** A solid shape (`currentColor`, radius 2.5 px, no outline) with a unit of 7 px: 1×1 is 7×7, 1×2 is 7×14, 2×1 is 14×7, 2×2 is 14×14, centred in a 14×14 slot, so the text of the four options starts at the same place inside each. In the narrow block (451 px and less) the unit is 5 px and the slot 10×10 (A). Above a 24 px browser font the slot shrinks to 8 px at the least (6 px in the narrow block), and at 300 px and less it is always 6 px: the texts of the four options need the room. The text `1×1` … `2×2` stays.
5. **`On tile` chips.** The 12 px slot of the mark stays in both states, with no box. An included chip draws a check mark in it (about 5×10 px, 2 px strokes, `currentColor`); an excluded chip draws nothing there. A chip and its text do not move when it is toggled. The mark, not the fill alone, tells the state. **Amended by `docs/grid-lines.md`** (run 83): the mark is an eye, open for an included chip and crossed out for an excluded one, in a slot of 16 px, not a check mark in one of 12 px.
6. **City field.** With a city, the field ends in a 36×36 slot with `chevronRight` (18 px, `--color-text-muted`; `--color-text` while the pointer is over the field); the field's right padding is 2 px. The word `Change` is no longer visible but stays in the accessible name, which is as now (`City <city> Change`) (A). With no city there is no chevron and no `Change`, as now.
7. **The slot rule.** An action inside a field is one slot at its right end with a muted icon. A button of its own (the clear × of city search) is 36×36, has its own hover (`--color-fill-soft-strong`) and focus ring, and its icon is `--color-text-muted` at rest and `--color-text` on hover and focus. A hint for the action of the whole field (the chevron) has no states of its own and changes with the field.
8. **Titles.** Two tones remain only on `Delete link? <name>`: the name on its own lines, muted, clamped as now. `Where should we show weather?`, `Add starter links`, `Reset grid?` and `Hide <metric>?` are one text in one colour and weight 700, wrapping only when the card is too narrow. Their words do not change.
9. **Starter links.** Rows of 48 px, gap 8 px, in two equal columns or one, order row by row (Tab order follows it). The number of columns follows the width of the list measured in the list's own font, so it answers both a narrow window and a large browser font (A: a container query in `em` or `auto-fit` columns limited to two; a media query on the window width does not do it). With the default browser font: two columns in windows 360 px wide and wider, one column at 320 px. With a 32 px browser font: one column. In two columns the list has no height limit and no scroll of its own, so in a window 600 px high or more all 8 rows are visible; in one column it is at most 4.5 rows high (4.5 × 48 px and 4 gaps, 248 px) and scrolls, so the row cut in half shows that there are more (A). No label is ever cut; in two columns the paddings and gaps inside a row may shrink for that (A). Every row is filled, checked or not; an unchecked row reads off by the grey faded icon, the muted label and the empty checkbox. The letter chip and the pending chip differ from the row at rest and on hover, in both themes (A: one fill step from the row in both themes: `--color-fill-soft-strong` at rest, the value of `--chip-fill-included-hover` on a hovered row; today's light values equal the new row fills, so they change).
10. **Focused text field.** In a dialog, the city window and the wizard a focused text field keeps its fill and line and draws the 2 px `--focus-overlay-ring`. The city field (a button) does the same: its fill stays, the ring appears. Buttons, segmented controls and chips focus as now.
11. **More contrast.** With `prefers-contrast: more` the edges of today come back: the secondary and accent buttons, the danger button (`--danger`), the segmented track, the thumb (`--color-text`), the chips (`--color-border-control`, included `--color-text`), the city field (`--color-border-control`) and the starter rows (`--color-border-control`; today they have the decorative `--color-border`, which does not hold 3:1). The accent button keeps today's edge, `--color-on-accent`: in the light theme the edge holds 3:1 against the card, in the dark theme the edge is dark on dark and the yellow fill holds it (10.31:1). The check mark, the shapes and the columns stay as in the default mode.
12. **Forced colors** look as today: the same elements have a visible system edge and the same selection colours. The size shapes and the check mark stay visible in every option and chip, selected or not (a shape painted only with a background colour disappears there). **Amended by `docs/grid-lines.md`** (run 83): the chips show an eye, not a check mark.
13. **Centring.** The cause, measured (Chromium 153, device scale 1 and 2): a dialog card stands on a fraction of a pixel, because it is centred by halves and its content height is fractional; text then moves up by 0.5 to 0.85 px while the icon moves down by up to 0.3 px. The font metrics add up to 0.3 px. The result to reach: every dialog card, the city window and the wizard card start on a whole CSS pixel horizontally and vertically at any window size, and every control in them does in the windows of AS-VSF-15 (two equal halves of an odd width may still give half a pixel elsewhere). A control here is a button, a text field, a whole segmented group, a chip, the city field or a starter row, not the options inside a group. There are two ways a card is centred and both need it: `.desktop-dialog` by `top: 50%` and a `translate`, the city window and the wizard by flex free space (the wizard buttons showed the largest offset). Titles, row labels, descriptions and hints need a whole-pixel line height as the body text does, or everything below them lands on a fraction again. A probe reached it for `.desktop-dialog` with `top` and `left` as `round(down, 50%, 1px)`, a `translate` rounded the same way and a 20 px body line height; it did not try the final layout of the city window and the wizard (A: the implementer picks the means; popover placement, scroll and low-window behaviour are kept; `round()` needs Chrome 125 and the manifest sets no minimum, so an older declaration stays before the new one). The shift of the city window and the wizard is a `transform`, and a sticky offset is measured without it: the wizard's button row is therefore sticky only in a card that scrolls itself (`city-modal__dialog--scroll` and `data-scrolls`), not in one that a suggestion list merely reaches out of.

## Texts

No new visible or announced strings. `Change` stops being visible (decision 6).

## Controls

No new controls. Changed looks: decisions 1 to 10. Accessible names, roles, keyboard behaviour and target sizes do not change, except that a starter row is 48 px high.

## Acceptance scenarios

Unless said otherwise: 1280×800, the default browser font, both themes, default contrast mode, forced colors off.

### AS-VSF-01 Lines only where one types
- Given: Add link, Edit link, Edit weather, Delete link, Reset grid, the city window, both wizard steps, the unreadable-grid screen and the page status line with `Reload`.
- When: each is opened and nothing is hovered or focused.
- Then: every element of decision 1's first list has a transparent edge and the fill of decisions 2 and 3; every element of the second list looks as before, `Reset grid` on the unreadable-grid screen with its line and its fill; the height of every control is what it was before the change, the starter rows excepted.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-02 States of the filled controls
- Given: each element of decision 2's table.
- When: it is hovered, pressed, focused with the keyboard and, where it can be, disabled.
- Then: the fills are those of the table; disabled is at 0.62 and does not change on hover; the focus ring is visible and as before; text of an enabled control holds 4.5:1 on every fill, the danger button included.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-03 The selected segment without an edge
- Given: the Size, Color, Icon and City label groups.
- When: the selection is moved with the pointer and with the arrow keys.
- Then: the selected option has the thumb of decision 3 and weight 600; no option has a dark edge; the group does not change size; the group ring appears on keyboard focus.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-04 The size shapes read
- Given: the Size group of a link and of a weather tile; windows 1280, 500, 451 and 320 px; browser font 16 and 24 px.
- When: the dialog is opened.
- Then: each option shows a solid shape of decision 4 and its numbers; no option is clipped and the group does not overflow; the slots are equal in all four options.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-05 On tile chips
- Given: Add link and Edit link; windows 1280 and 320 px.
- When: each chip is toggled by click and by Space; both are excluded; both are included.
- Then: an included chip shows the check mark and no box, an excluded chip shows no mark; neither chip nor its text moves by more than 0.5 px; the accessible names and checked states are as before.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-06 The city field
- Given: Edit weather with a city, with a very long city label, with no city, and disabled (a page with no weather service has no weather tile to open the dialog from, so the test disables the field itself, as `dg-58` does).
- When: the dialog is opened; the field is hovered, focused and activated.
- Then: with a city the field ends in the chevron, a long label is cut with an ellipsis before it, the name is `City <city> Change` and no `Change` is visible; with no city the field reads `Set a city` with no chevron; disabled, it is at 0.62; activating it opens the city window and focus returns to the field after closing.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-07 The clear button follows the slot rule
- Given: the city window with text typed.
- When: the × is hovered, focused with Tab and pressed.
- Then: it is 36×36, its icon is muted at rest and full on hover and focus, it shows its own hover fill and ring, and it clears the field and returns focus to it.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-08 Titles
- Given: the wizard step 1 and 2, Hide temperature, Reset grid, Delete link with a short and a 100-character name; windows 1280 and 320 px.
- When: each is opened.
- Then: only Delete link has a second muted tone, with the name on its own lines and clamped as before; every other title is one colour and weight 700 and breaks only where it does not fit; the dialog names are the same words as before.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-09 Starter links at a glance
- Given: the first run, step 2; windows 1280×800, 500×600, 360×600.
- When: the step is shown.
- Then: two columns, 8 rows of 48 px, all visible, the list has no scroll; no label is cut; the letter chip and the pending chip differ from the row fill at rest and on hover, in both themes; Tab goes row by row, left to right; Space toggles; Finish adds exactly the checked links; Back and return keep the checks.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-10 Starter links when there is little room
- Given: step 2 at 320×600; at 1280×600 with browser font 32 px; at 1280×600 with browser font 24 px; at 1280×400.
- When: the step is shown and Tab walks through every row. The one-column list is also looked at in 320×800 and, with the 32 px font, in 1280×900.
- Then: no label is cut; where the list scrolls, the last row in view is cut near its middle (4.5 rows); one column at 320 px and with the 32 px font, two at 1280×400 (with 24 px either, the label rule holds); every row is reachable, a focused row is in view and the Back and Finish row does not cover it.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-11 Busy, locked and failed finish
- Given: step 2 while Finish is writing; with the links written and the list locked; with a failed write.
- When: each state is shown.
- Then: rows are dimmed as before, the locked list can take focus and shows its ring, the error text is visible above the buttons, a second click on Finish adds nothing twice.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-12 Focused text field
- Given: the Link field, the city search field, the emoji field.
- When: each is focused by click and by keyboard.
- Then: the fill equals the rest fill, the line stays, the 2 px ring is drawn and is not clipped, in a scrolling dialog too.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-13 More contrast
- Given: `prefers-contrast: more`, the screens of AS-VSF-01.
- When: each is opened.
- Then: the edges of decision 11 are drawn and hold 3:1 against the card or the panel they stand on; for the accent button in the dark theme its fill holds 3:1 instead of the edge.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-14 Forced colors
- Given: forced colors, light and dark palettes, the screens of AS-VSF-01.
- When: each is opened; an option and a chip are selected.
- Then: every control has a visible edge, the selected segment, the included chip and the checked starter row are told apart as before; the size shape of every option, selected or not, and the check mark of an included chip are visible.
- Verified by: E2E `dg-103-visual-style-fill.mjs`; design review for the look

### AS-VSF-15 Centred text and icons
- Given: both wizard steps, the city window, Add link, Delete link, Edit weather; windows 1280×800, 1280×801, 1281×800, 500×601; device scale 1 and 2.
- When: each is shown, nothing hovered or focused.
- Then: at both scales every card and control (as defined in decision 13) starts on a whole CSS pixel; at scale 2, in every button with an icon the middle of the first capital is within 0.6 px of the button's middle and the middle of the icon within 0.5 px, measured on the pixels where ink is a pixel whose difference from the button fill is at least 50 % of the largest difference in that button.
- Verified by: E2E `dg-103-visual-style-fill.mjs`

### AS-VSF-16 The design system says the same
- Given: the branch of the change.
- When: `docs/design-system.md` and the rebuilt `docs/design-system-sample.html` are read.
- Then: they describe and show decisions 1 to 11 in both themes; no line of the document states a superseded look.
- Verified by: design review only (a document is read, not executed); `npm test` covers the sample page build

## Affected earlier scenarios

Scenarios and source tests that pin a superseded value are updated in the same branch, and only that value: edges at rest (`dg-46`, `dg-51`, `dg-96`, `dg-98`, `dg-98b`, `dg-99`, `dg-100`, `borderContrast`, `buttonBorderContrast`), the box of a chip (`dg-94`), the focused field fill (`focusTokens`, `dg-50`, `dg-52`, `dg-58`), the one-layer shadow of the thumb (`designSystem`), the size glyph (`dg-66`, `newtabSource`), the `Change` hint (`dg-29`, `dg-84`), the starter rows (`dg-73`, `dg-75`, `dg-76`, `dg-78`, `dg-79`, `dg-82`, `dg-86`, `dg-93`, `dg-95`, `dg-97b`, `dg-99`, `dg-100`), two-tone titles and heights of dialogs (`twoToneTitle`, `dg-48`, `dg-86`, `dg-89`, `dg-92`, `dg-94`, `dg-95b`), comparisons with a build from before the change (`dg-83`, `dg-85`, `dg-102`). The list is a starting point: the implementer runs every scenario that opens a dialog or the wizard.

## Review focus

- Do the filled secondary button, the segmented track and the chips still read as controls on a dialog card, in both themes, on a dim screen?
- Is the selected segment clear without the edge, the dark theme first?
- Are included and excluded chips told apart at a glance?
- Do disabled filled controls differ enough from enabled ones?
- Does anything read as a field to type in that is not one (the city field, the starter rows)?
- Centring by eye on a real retina screen.

## Accepted exceptions

- The boundary of the secondary button, the segmented control, the chips, the city field and the starter rows is under 3:1 against the card in the default contrast mode (WCAG 1.4.11). Accepted by Kier (K1, 2026-12-23): the fill, the text and, for the selected state, a second cue carry them; `prefers-contrast: more` restores the lines.
- The accent buttons `Continue` and `Finish` and the danger button lose their edge too and are under 3:1 against the card by their fill (about 1.5:1 and 1.2:1 in light); their label carries them, `prefers-contrast: more` restores the edge (K1).
- The thumb of the segmented control is under 3:1 against its track; weight 600 is the second cue (K1).
- The danger button has no separate pressed fill (decision 2).

## Non-goals

- Tiles, the grid, the page background, the status line, tooltips.
- The components drawn ahead that no screen uses (counter, tag, choice row).
- A new font, new colours of the palette, new radii.
- New words in the interface.
