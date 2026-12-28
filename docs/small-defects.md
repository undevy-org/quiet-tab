# Small defects: the wizard's buttons stay in view, softer chips, ordinary weather digits, and six repairs of state and wording

## Status

`implemented`

> **Amended by `docs/confirmations.md`** (run 89): the title of the delete confirmation is `Delete link?`, the name of the link stands in the body, and the window has one button.

> **Amended by `docs/link-window.md`**: decision 5: in Add link and Edit link, where an error stands, when it goes and which step it opens.
>
> **Amended by `docs/manual-color.md`** (run 81): AS-SD-09: the digits of the colour value are not of one width.
>
> **Amended by `docs/app-settings.md`** (run 70): decision 7: the announcement of edit mode is `Editing grid. Activate Edit grid to finish.`

Run №64 (`small-defects`), backlog rows 185, 194, 200, 205, 206, 207, 208, 209, 210. Row 203 was checked together with them, does not reproduce and is dropped (Kier, 2026-12-18; Live measurement 6). The run goes before run №63 (the sample page of all components), so that the page shows the components as they look after these changes.

> **Superseded in part (run 68, `docs/visual-style-fill.md` decisions 1, 2 and 5):** an included `On tile` chip has no edge at rest and an excluded one is filled, with muted text.

> **Amended by `docs/emoji-icon.md` (run 67, decisions 4 and 7):** the rule of the hidden field (decision 5) covers two fields, `Custom icon` and `Emoji`, each checked, stored and marked only while its own `Icon` option is chosen; the check of the late Auto colour (decision 4) also compares the emoji. The option `From site` is now `Site`.

> **Amended by `docs/icon-upload.md`** (run 78): decision 5: the row `Custom icon` is now `Picture`; its address is also out of the save while a picture is there.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No key, field or schema changes. Two writes become narrower: the late Auto colour write (decision 4) and the icon address of a link whose icon mode is not Custom (decision 5).

Related: `docs/layers-low-window.md` (the sticky footer of `.desktop-dialog`, decisions 5, 6 and 13, the model of decision 1), `docs/onboarding-wizard.md`, `docs/onboarding-wizard-polish.md`, `docs/visual-language-controls.md` (Ruling 5 and Accepted exception 3, replaced by decision 2), `docs/visual-language-font-glow.md` (Ruling 3 and its exception, replaced for the weather by decision 3), `docs/backlog-closeout.md` (decision 3, the silent heal), `docs/tab-return-refresh.md`, `docs/stale-tab-recovery-followups.md`, `docs/link-dialog-validation.md`, `docs/weather-tile-retry.md`, `docs/design-system.md`; code: `src/newtab.js`, `src/widgetsService.js`, `src/surfaces.css`, `src/controls.css`, `src/newtab.css`, `src/design-tokens.css`.

Visual reference: none. The wizard footer repeats the footer that the link dialog already has, and the soft chip uses existing colours and one new hover token.

## Terms

- **`RUN64_BASE`**: `ad8dd3f84ab3e7bedac73118aba6bfd25eab5359`, the head of `main` when this spec was written (run №62 merged).
- **The wizard card**: `#onboarding-wizard .city-modal__dialog`. **The button row**: the `.city-modal__actions` of the step shown (`Skip` and `Continue` on step 1, `Back` and `Finish` on step 2). **The card scrolls** when its content is taller than its box.
- **The city window**: the separate `Change city` / `Choose a city` modal, `#city-modal`. It shares the class `.city-modal__actions` with the wizard.
- **An included chip**: a `.chip` of the `On tile` row whose check box is checked; **an excluded chip**: one whose check box is not.
- **The Reload chip**: the persistent page status `showLayoutRestoreFailure` shows after a failed heal, with the `Reload` button.
- **A healthy re-read**: the re-read on a tab's return finds a state that has the Settings tile. **The loud heal**: a heal that shows the reset message. **The silent heal**: `applySilentHeal`.
- **The pause**: the `cooldown` phase of a weather retry, about 3 seconds, when the tile is `aria-disabled`.

## Intake log

Every row was checked in real Chromium with the unpacked extension on `RUN64_BASE` on 2026-12-18.

| Row | Raw note | Verdict |
|-----|----------|---------|
| 208 | In a low window the wizard's buttons go under the edge of the card. | Reproduces (Live measurement 1). Decision 1. |
| 209 | The included `On tile` chips are filled like the main button. | Reproduces in both themes (2). Decision 2. |
| 210 | Equal-width digits leave holes around the `1` on weather tiles. | Reproduces (3). Decision 3. |
| 194 | A late Auto colour from a stale tab overwrites `None` or `Manual` chosen in another tab. | Reproduces for both (4). Decision 4. |
| 205 | The error about the hidden `Custom icon` field stays after `From site`, and the next Add switches Icon back to `Custom`. | Reproduces (5). Decision 5. |
| 203 | With `Manual` chosen, a form error may be under the dialog's footer. | Does not reproduce: 14 of 14 cases are clean (6). Dropped by Kier. |
| 185 | The Reload chip stays above a healthy grid; after a loud heal the focus falls to `body`. | Both reproduce (7). Decision 6. |
| 206 | One thing is called `layout` in four strings and `grid` everywhere else. | Reproduces. Decision 7. |
| 207 | One action is called `Remove` on the badge and in the description, `Delete` in the title, on the button and in the result. | Reproduces. Decision 8. |
| 200 | The retry glyph during the pause may be below 3:1. | Reproduces in 2 of 48 measured glyphs, both light theme (8). Decision 9. |

**Decisions of Kier (2026-12-18, chat of the local Claude Code session, no message id):**

| # | Decision | Where it lands |
|---|----------|----------------|
| K1 | Row 208: pin the buttons to the bottom. | decision 1 |
| K2 | Rows behind 209: soften only the chips. The 14px side padding of buttons and the near-black ring of the segment thumb stay. | decision 2 |
| K3 | 209, hover of an included chip: slightly darker. | decision 2 |
| K4 | Row 210: ordinary digits on all four weather tiles. | decision 3 |
| K5 | Row 203: drop it. | Intake log, Non-goals |
| K6 | The ten rows go in one run before run №63; run №63 follows at once, but waits for Kier if a question about the look of the components is left open. | kickoff |

## Live measurement

Chromium of the E2E harness, 2026-12-18, `RUN64_BASE`, 16px browser font unless a line says otherwise.

1. **The wizard (208).** Step 2: at 1280x510 the buttons are whole, 8px above the card's edge; at 1280x480 about 17 of their 40px are visible; at 640x460, 640x360 and 360x280 none. Step 1 fits everywhere measured except 360x280 (buttons 230.8 to 270.8, card bottom 264). A prototype of decision 1 (injected CSS) gave on step 2, as button top and bottom against card bottom: 1280x480 403 and 443 against 464; 640x360 283 and 323 against 344; 360x280 203 and 243 against 264; on step 1 at 360x280 203 and 243 against 264. At 1280x800 every rectangle of step 1 stayed the same. Tabbing through all eight rows, `Back` and `Finish` left no focused row under the button row in seven windows. The prototype also showed a side effect that decision 1 has to cover: the step 2 error line is then hidden by the button row in all six windows where the card scrolls (for example 640x360: error 438.5 to 458.1, button row from 267). At 256x200 the row of step 1 is not in view, because a sticky row cannot leave its own form, which starts lower.
   **The city window** without a suggestion list shows its buttons whole down to 360x240. With a list open they are whole down to 360x320 and hidden at 360x280 and lower.
2. **Chips (209).** An included chip and `Add` are the same colour: `rgb(21,19,15)` light, `rgb(245,242,236)` dark. The soft look: text on `--color-fill-soft-strong` 13.57:1 light and 10.75:1 dark; its edge on the card 18.55 and 14.18; the edge of an excluded chip 4.14 and 4.39. A fill with 8% of the text colour mixed in is `rgb(208,204,196)` light and `rgb(73,69,62)` dark: 1.2 and 1.3 against the resting fill, text on it 11.6:1 and 8.5:1.
3. **Digits (210).** Temperature, precipitation and UV use equal-width digits, air quality ordinary ones. Widths, equal-width to ordinary: `11` 24.3 to 14px; `71%` with `11:00` 77 to 62.2px; `1` 12.1 to 7px. Over all values tried (temperature -55 to 55, precipitation 0 to 100% with three hours, UV 0 to 16 with a maximum, four tile sizes, cells 72, 64 and 56) ordinary digits were never wider, and temperature, precipitation and UV were never cut. Air quality is cut only at cell 56, for 52 of 72 large values in 2x1 and 30 of 72 in 2x2, as on the base. Air quality in 1x1 shows only the index and is whole in all three cells (`500` and `111`, probe of the spec review).
4. **Late Auto (194).** Tab A saves a link with `Auto` and its favicon is slow; tab B chooses `None`: after A's favicon arrives the stored source is `auto`, `#0969da`. The same with `Manual` `#ff3b30`: the stored source is `auto`, `#0969da` (`manualColor` is kept).
5. **Hidden icon address (205).** `Custom`, `ftp://...`, Add: the error. `From site`: the error stays. Add: the same error, Icon is `Custom` again.
6. **Error under the footer (203).** `Manual` chosen, then an address error or an icon error, in 320x600, 320x480, 360x400, 500x600, 1280x500, 320x320 and 1280x360: the error ends about 5px above the footer in 14 of 14 cases. In the other order (the error is shown, then `Manual` is chosen) the dialog scrolls to the colour row and the error goes under the footer.
7. **The Reload chip (185).** A failed heal, then another tab repairs the storage, then a return: the grid is whole, the chip is still there, the focus is where it was (`Reload`, or the grid container). With the focus on `Reload` and a loud heal: the reset message shows and the focus is on `body`.
8. **The retry glyph (200).** Lowest contrast of the drawn stroke against the tile over five weather data sets, by opacity: 0.5 gives 2.89 light and 3.13 dark; 0.55 3.27 and 3.49; 0.6 3.71 and 3.83; 0.7 4.81 and 4.62. 0.62 gives 3.92 and 3.97 (probe of the spec review). The lowest is always the strongest rain tone.

## Decisions

1. **The wizard's button row stays at the bottom of a card that scrolls (208, K1).**
   - While the wizard card scrolls, the button row of the step shown stays at the bottom edge of the card at every scroll position: an opaque `--panel` background, a 1px `--border` line above it, 16px from the top of the line to the buttons and 20px from the buttons to the card's padding edge, which is 21px to its outer edge (the recipe of `.desktop-dialog[data-scrolls="true"] .favorite-form__footer`; the row is 76px high). The content scrolls under it.
   - While the card does not scroll there is no line, no sticky layer, and every rectangle is the one of `RUN64_BASE` (within 0.5px).
   - The state follows every change of height: opening, the change of step, a resize or zoom, the suggestion list joining the flow, an error, the late load of the font.
   - A control or an option that takes the focus or becomes the active suggestion is never left under the button row (`scroll-padding-bottom` of the card equals the row's height).
   - **An error is seen when it appears.** When the step 2 error (`Too many links…`, `Couldn't save setup…` and the others) or the city error of step 1 appears in a card that scrolls, the card scrolls at once, without animation and by the least amount, so that the whole error is at least 5px above the button row. If the error is taller than the room above the row, its first line is shown. The 5px are part of the layout also at the end of the scroll: they come out of the 16px gap above the buttons, as in the link dialog, so the distance from the error to the buttons stays 16px. The focus goes where it goes today. An error that is already in view moves nothing.
   - **When the card scrolls to an error:** every time a press of `Finish` or `Continue` (or another way to submit the step) ends in an error, also when the text is the same as before; when a city error of step 1 appears or changes its text for any other reason (`use your location` that fails); when step 2 opens with the error that locked rows keep; and when a resize or a zoom puts a shown error under the row (the rule the link dialog has). Nothing else scrolls to the error: someone who scrolls away from the error is not pulled back.
   - **A change of step starts at the top:** the card's scroll position becomes 0, then the focus goes where it goes today; if the browser has to scroll for it, the focused control ends whole between the card's top edge and the button row.
   - **The suggestions are seen when they appear.** When the suggestions of step 1 are drawn in a wizard card that scrolls and the first of them is not whole above the button row, the card scrolls down at once, without animation, to whichever comes first: the end of the list (the bottom edge of its last suggestion; the list's own 7px of padding and border may stay under the row, so that the card does not stop at the very end of its scroll, where a window 1px taller would move it) is at the top of the button row, or the city field is 5px below the card's top edge (the inner edge of its border), so that the field and its focus ring stay whole. The field wins over the list: a list that does not fit shows as many suggestions as it can. When the first suggestion is already whole above the row nothing moves, so the next letters do not make the card jump. A resize does not scroll to the list. A city error and the list are never shown together: the error goes when the text changes, before the list is drawn.
   - **The mouse counts as well.** When a click leaves the focus on the city field or on a starter row that is partly under the button row, the wizard card scrolls by the least amount until that control is whole between the card's top edge and the button row. It happens as part of the `click` (for a row in the `change` that the click causes, after the row has toggled), never at the press, so nothing moves under a pressed button and one click toggles a row once. A row is measured after the error of `Finish`, which its change clears, has left the layout. Space on such a row does the same as the click. A control that is already whole moves nothing. The list of starter rows keeps its own scroll untouched: of a row that the edge of that list cuts, the part the list shows is what counts. Locked rows take no focus and are not scrolled to. As after a typed letter, the focus ring may touch the button row; Tab keeps its own 5px.
   - The order in the document, the Tab order, names, sizes and the behaviour of the buttons do not change. The city window does not change (Ruling 1).
2. **An included chip is soft (209, K2, K3).**
   - Included, at rest: fill `--color-fill-soft-strong`, edge and text `--color-text`, weight 600, the check mark as today. **Amended by `docs/grid-lines.md`** (run 83): the mark is an open eye, and a crossed-out one on an excluded chip, not a check mark.
   - Included, hover: fill `--chip-fill-included-hover`, a new token: `#d0ccc4` light, `#49453e` dark (one step towards the text colour in each theme); edge and text as at rest.
   - Excluded chips, sizes, paddings, focus ring, forced colors (`Highlight` / `HighlightText`), names and keys do not change. There is still no transition.
   - `docs/visual-language-controls.md`: Ruling 5 and Accepted exception 3 get a line "superseded by `docs/small-defects.md` decision 2"; the same exception leaves `docs/design-system.md`.
3. **Ordinary digits on all four weather tiles (210, K4).**
   - `.weather-tile__values` sets `font-variant-numeric: var(--font-numeric-weather)`, a token with the value `normal`. It replaces `--font-numeric-air-quality` and the rule for the air quality tile alone.
   - The rest of the interface keeps `--font-numeric` (equal-width digits). Font sizes of the weather tiles do not change.
   - `docs/visual-language-font-glow.md` Ruling 3 gets a "superseded for the weather" line; `docs/design-system.md` is rewritten for it.
4. **A late Auto colour never overwrites a newer choice (194).**
   - The colour sampled from a favicon is written only if, in the state read from storage under the mutation lock, the link still exists, its source is still `auto`, and its address, icon mode and custom icon address are the ones the colour was sampled from. Otherwise nothing is written: no field and no timestamp. This also covers a change made in the same tab while the colour was being read.
   - When the colour is written, the tab shows the result as today.
   - When it is not written because the link is gone or has changed, the tab re-reads its grid exactly as on a return (`docs/tab-return-refresh.md` decisions 5 to 7), so the choice made in the other tab appears: with a layer open (a dialog, the city window, the wizard, the Add menu, edit mode, a drag) it waits until the layer closes and nothing under the person changes; an equal state draws nothing; a storage that another tab cleared is healed with the message of a return. A hidden tab does nothing: its own return does it.
   - The colour itself brings no announcement and no error, as today.
5. **The hidden `Custom icon` address takes no part in saving (205).**
   - With Icon on `From site` or `Letter`, Add and Save neither check nor store the text of the hidden `Custom icon` field. A new link is stored without a custom icon address; an edited link keeps the one it had.
   - Choosing another Icon option clears a shown error when that error belongs to the `Custom icon` field: the text goes, the line is hidden, the field loses `aria-invalid` and `aria-describedby`. Errors about the link or the name, and errors without a field, stay.
   - The text typed into the hidden field stays in the open dialog: going back to `Custom` shows it again, and Add then checks it as today.
   - With `Custom` chosen nothing changes.
6. **The Reload chip leaves with its cause, and the focus is not lost (185).**
   - A healthy re-read hides the Reload chip, also when nothing else on the grid differs. No message replaces it. Only the Reload chip: the message about weather and settings tiles that could not be added keeps its own rule.
   - If the focus was on `Reload`, it goes to the Settings tile, without scrolling the page: after a healthy re-read and after a loud heal alike. Focus anywhere else stays by the existing rules.
   - The loud heal still shows its message. The silent heal does not change. The chip is hidden by the re-read only: while a layer is open the re-read waits, and so does the chip.
7. **One word: grid (206).** The four strings become:

   | Today | New | Where |
   |-------|-----|-------|
   | `Editing layout. Activate Settings to finish.` | `Editing grid. Activate Settings to finish.` | announced when edit mode starts |
   | `Layout editing off` | `Grid editing off` | announced when edit mode ends |
   | `Your layout was reset in another tab.` | `Your grid was reset in another tab.` | page status after a loud heal |
   | `Couldn't restore your layout. Reload this tab.` | `Couldn't restore your grid. Reload this tab.` | the Reload chip |

   `layout` joins the words that `test/vocabulary.test.js` forbids in visible and announced text; module paths go to its allowlist.
8. **One verb: delete (207).** The badge of a link is named `Delete <label>` (was `Remove <label>`). The confirm dialog says `This deletes the link from your grid.` (was `This removes the link from your grid.`). The title `Delete link?` with the name, the buttons `Cancel` and `Delete` and the announcement `Link deleted` stay. Weather tiles keep `Hide`.
9. **The retry glyph in the pause is visible at 3:1 (200).** Its opacity is `--control-disabled-opacity` (0.62), the value every disabled button has, instead of 0.5. The glyph still differs from the ready one (opacity 1). Nothing else of the pause changes.
10. **Documents.** `CHANGELOG.md` under `[Unreleased]`; `docs/design-system.md` (chips, the new tokens, digits, the wizard's footer, the pause); `docs/architecture.md` where it quotes a changed string or describes the re-read; the "superseded" lines of decisions 2 and 3; the private reference files of the areas touched. Tests that pin a replaced string, colour or digit style get the new value in the same change, with the same strictness; none is left red or loosened. Changelog entries and specs of earlier runs that quote an old string as history are not rewritten.

## Rulings

Each is the author's decision, with the alternative not taken and the cost of being wrong.

1. **The city window is left out of decision 1.** Its buttons are hidden only with a suggestion list open in a very low window (whole at 360x320, hidden at 360x280 and lower; heights between were not measured), and there the next step is choosing a city, not Save. Pinning a 76px row would leave about 170px for the field and the list. Cost: in such a window Save needs a scroll while the list is open.
2. **The wizard uses the recipe of the link dialog, not a new one.** Not taken: a scroll hint, or a smaller heading. Cost: at 360x280 the row takes 76 of 248px of the card.
3. **The hover of an included chip is a token, not a colour computed in the rule.** It is a new token with its own values; only the pattern (a hex value per theme) is the one of `--wizard-chip-fill-hover`, which belongs to the starter rows of the wizard and does not change. Cost: two hex values to change if the palette moves.
4. **The weather digits keep a token of their own.** Not taken: a literal `normal` in the rule. Cost: one token with one user.
5. **The late Auto write also checks the address and the icon.** Not asked for by the row, but the same read covers it: a colour of another icon is as wrong as a colour nobody chose. Cost: if the icon changed in another tab, the colour waits for that tab's own sampling.
6. **A valid address in the hidden field is not stored either.** Not taken: store it when it is valid. One rule is easier to foresee than a rule that depends on the text. Cost: someone who types an address under `Custom`, switches to `From site` and saves has to type it again later.
7. **The Reload chip leaves silently.** Not taken: "Your grid is back". The grid is visible and, with the focus on `Reload`, Settings is named by the screen reader as it takes the focus. Cost: a screen reader user whose focus was elsewhere is not told.
8. **`Delete`, not `Remove`, for a link.** The title, the button and the result already say it, and the action cannot be undone. Cost: none known.
9. **0.62 for the glyph, not the smallest passing value.** 0.55 would pass, but the product already has one opacity for "disabled". Cost: the difference from the ready glyph is a little smaller than today.
10. **A colour that was not written ends in the re-read of a return, not in a render of what the write had read.** Not taken: showing that state at once, which would redraw the grid under an open dialog and show a cleared storage as an empty grid. Cost: with a layer open the other tab's choice appears only after it closes.
11. **Step 2 that opens with a kept error scrolls to it.** The rows are locked and the focus is on `Finish`, so the error is the only explanation on the step. Cost: the heading may be scrolled out of view.
12. **The card scrolls to the suggestions, and after the click, not at the press.** Not taken: leave the list under the row and let the person scroll (a mouse user would see a list they cannot read); scroll when the field takes the focus (the target would move under a pressed mouse button and the click would land elsewhere). Cost: in a low window the heading of step 1 leaves the view while the person types.

## Files

`src/surfaces.css` (decision 1), `src/controls.css` (2), `src/newtab.css` (3, 9), `src/design-tokens.css` (2, 3), `src/newtab.js` (1, 4 to 8), `src/widgetsService.js` (4), tests, documents. No new file in `src/`, no dependency, no permission, no network request.

## Acceptance scenarios

Common setup: the E2E harness, the unpacked extension, 1280x800 and a 16px browser font unless stated, the first-run wizard already completed unless the scenario is about it. "Both themes" means light and dark.

### AS-SD-01 The buttons of step 2 are in view in a low window
- Given: a first run, the wizard on step 2, windows 1280x480, 640x460, 640x360, 320x480 and 360x280, both themes.
- When: the step opens, and the card is then scrolled to the middle and to the end.
- Then: `Back` and `Finish` are whole inside the card and the window at every scroll position, 20px above the card's padding edge (21px above its outer edge); the row has an opaque panel background and a 1px line above it, and no row text shows through; at the end of the scroll the last starter row is whole above the line; a click on `Finish` without any scroll finishes the wizard.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-02 A wizard that fits looks as before; step 1 in a low window
- Given: (a) steps 1 and 2 at 1280x800, and step 1 at 640x360; (b) step 1 at 360x280.
- When: the step opens.
- Then: (a) the card does not scroll, there is no line above the buttons, and the rectangles of the card, the texts, the rows and the buttons equal `RUN64_BASE` within 0.5px; (b) `Skip` and `Continue` are whole inside the card without a scroll.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-03 Keyboard in a wizard that scrolls
- Given: step 2 at 640x360 and 360x280; step 1 at 360x280 with five suggestions open.
- When: Tab goes through all the rows, `Back` and `Finish`, then Shift+Tab goes back; on step 1 the arrow keys go through all the suggestions.
- Then: the order is the one of `RUN64_BASE`; the focused row with its ring, and the active suggestion, are never under the button row; Space toggles a row; Escape on step 1 goes to step 2 and on step 2 finishes, as before.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-04 An error in a low wizard is seen
- Given: (a) step 2 at 1280x480, 640x360, 320x480 and 360x280, the write of the links or of the setup flag fails; (b) step 1 at 360x280, the city is not found, an empty field is submitted, and `use your location` is refused; (c) step 2 at 640x360 and 360x280 with the links written and the setup flag failing, so the rows are locked.
- When: `Finish`, `Continue` or `use your location` is pressed, without scrolling further than the press itself needs; in (a) and (b) the card is then scrolled to the top and the button pressed again with the same fault; in (c) `Back` and `Skip` are pressed after the failure.
- Then: the whole error text is in view, its lower edge at least 5px above the button row, after the first and after the second press; in (c) the error is in view again when step 2 opens; after an error the person can scroll to the top and stays there; the focus is where `RUN64_BASE` puts it; with the fault removed the next press succeeds. At 1280x800 nothing scrolls.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-05 The row follows the height
- Given: the wizard on step 2 at 1280x800.
- When: the window goes to 1280x480 and back; a 24px browser font at 640x600; at 1280x800 an error of step 2 is shown and the window goes to 640x360; at 640x360 step 2 is scrolled to the end and `Back` is pressed, then `Skip`; `Back` and `Skip` are pressed five times in quick succession at 640x360.
- Then: the line and the pinned row appear exactly while the card scrolls and go when it does not, without reopening; the error shown before the resize is whole at least 5px above the row after it; after `Back` the card is at scroll position 0, and after `Skip` the first row has the focus and is whole between the card's top edge and the button row; after the presses exactly one row of buttons is shown, the one of the current step; no error in the console.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-06 The city window did not change
- Given: `Change city` at 1280x800, 640x360 and 360x280, with and without a suggestion list.
- When: it opens and a city is typed.
- Then: the rectangles of the card, the field, the list and the buttons equal `RUN64_BASE` within 0.5px, and there is no line above the buttons.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-07 Included chips are soft, the main button stands alone
- Given: Add link (both chips included) and Edit link (one included), both themes, at 1280x800 and at 320x600.
- When: the dialog is read.
- Then: an included chip has the fill `--color-fill-soft-strong` and the edge and text `--color-text` (text 13.57:1 light and 10.75:1 dark, edge on the card 18.55 and 14.18), weight 600 and a check mark; its fill differs from the fill of `Add`; an excluded chip has the fill, edge (4.14:1 and 4.39:1) and weight of `RUN64_BASE`; sizes and positions of both equal `RUN64_BASE` within 0.5px.
- Verified by: E2E `dg-99-small-defects.mjs`; whether the main button now stands out: design review

### AS-SD-08 States of a chip
- Given: the `On tile` row in Add link, both themes, and forced colors.
- When: the pointer goes over an included and an excluded chip; each chip is focused by keyboard; Space is pressed; a chip is clicked ten times quickly.
- Then: an included chip under the pointer has the fill `#d0ccc4` light and `#49453e` dark with text at 11:1 or more and 8:1 or more; an excluded one has `--color-fill-soft`; the focus ring is drawn around the capsule in both states and an included chip keeps its fill; in forced colors an included chip is `Highlight` with `HighlightText`; after the clicks the look and the saved link agree with the last state.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-09 Weather digits are ordinary, the others are not
- Given: four weather tiles with data `11`, `71%` at `11:00`, air quality `111` with `11.1 PM2.5`, UV `1`.
- When: the computed style and the widths of the digits are read.
- Then: the values of all four tiles have `font-variant-numeric: normal`, and `1` is narrower than `0` in them; `body`, an input and a button have `tabular-nums`.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-10 No weather value is cut that was whole
- Given: the worst data (temperature -25, precipitation 100% at 14:00, air quality 500 with 99.9 and with 150.3 PM2.5, UV 11 with a maximum), sizes 1x1, 2x1, 1x2 and 2x2, windows 1280, 500 and 320 wide (cells 72, 64, 56), ready and stale.
- When: the box of the values is compared with its content, on the head and on `RUN64_BASE`.
- Then: temperature, precipitation and UV are whole in every case; air quality is whole wherever it was whole on `RUN64_BASE`; no value is wider than on `RUN64_BASE`.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-11 A late Auto colour respects another tab
- Given: tabs A and B on one grid with a link; in A the link is saved with `Auto` and its favicon is held back.
- When: before the favicon arrives B (a) saves `None`, (b) saves `Manual` `#ff3b30`, (c) deletes the link, (d) changes its address and keeps `Auto`, with the favicon of the new address held back as well; then the favicon arrives in A. (e) As (a), while A has the Edit link dialog of another link open with a typed name, and again while A is in edit mode. (f) One tab: while the favicon is held back the same link is saved with `None`. (g) The storage is cleared from B while A is visible.
- Then: the stored link is exactly what B wrote: (a) `none`; (b) `manual` with `#ff3b30`; (c) it does not exist; (d) it keeps the colour B saved, not the one of the old icon, and when the favicon of the new address arrives in B, B writes the colour of the new icon (A shows it after its next return); in (a) to (d) A shows what B wrote (in (c) the link is gone from its grid); in (e) nothing in A changes while the layer is open, the typed name stays, and B's choice shows after it closes; (f) the link stays `none`; (g) A's grid is healed as on a return, with `Your grid was reset in another tab.`, and the link is not created again; in (a) to (f) no message and no console error in A.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-12 Auto still works
- Given: one tab, the colour `Auto`, a favicon with a clear colour.
- When: a link is added, and another is edited from `None` to `Auto`.
- Then: the sampled colour is stored and shown, as on `RUN64_BASE`; when the colour equals the stored one nothing is written.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-13 A hidden icon address does not stop Add or Save
- Given: Add link with a valid address; `Custom` chosen, `ftp://example.com/a.png` typed, Add pressed (the error shows).
- When: `From site` is chosen, then Add is pressed; the same with `Letter`; the same in Edit link for a link with a stored custom icon, with the address changed to another valid one before `From site` is chosen.
- Then: at the choice the error goes and the field has no `aria-invalid` or `aria-describedby`; Add saves at once, Icon stays as chosen; a new link has no custom icon address, the edited one keeps the stored one; reopening it and choosing `Custom` shows the stored address.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-14 Other errors of the link dialog
- Given: Add link with (a) an invalid address in `Link`, (b) `Custom` with an invalid icon address.
- When: (a) the error shows and Icon is switched; (b) Add is pressed, `From site` and then `Custom` are chosen, Add is pressed again.
- Then: (a) the error about the link stays, with its `aria-invalid`; (b) back on `Custom` the typed text is still there, without an error, and Add shows the error again with the focus on the field.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-15 The Reload chip goes when the grid is healthy
- Given: tab A shows the Reload chip after a failed heal; another tab then repairs the storage.
- When: A is shown again with the focus (a) on `Reload`, (b) on the grid container.
- Then: the grid is shown whole, the chip is gone, no message takes its place; (a) the focus is on Settings with its ring, (b) the focus stays on the grid container; the page does not scroll; A writes nothing. Escape then has no chip to close.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-16 A loud heal keeps the focus
- Given: tab A shows the Reload chip with the focus on `Reload`; the storage is still empty and writable again.
- When: A is shown again.
- Then: the grid is restored, `Your grid was reset in another tab.` shows, and the focus is on Settings. If the heal fails again, the chip is still there, as on `RUN64_BASE`.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-17 The words grid and delete
- Given: a grid with a link `Site 0` and the weather tiles.
- When: edit mode starts and ends; the badge of the link is read and pressed; `Cancel`, then again and `Delete`; the badge of a weather tile is read.
- Then: the announcements are `Editing grid. Activate Settings to finish.` and `Grid editing off`; the badge is named `Delete Site 0`; the dialog has the title `Delete link?` with `Site 0`, the text `This deletes the link from your grid.` and the buttons `Cancel` and `Delete`; after the deletion `Link deleted` is announced and the focus goes where it went; the weather badge is `Hide Temperature`. No visible or announced text contains `layout`.
- Verified by: E2E `dg-99-small-defects.mjs`; the ban: `test/vocabulary.test.js`

### AS-SD-18 The retry glyph in the pause
- Given: stale and failed weather tiles of every tone, both themes, 1x1 and 2x2.
- When: a retry ends without success and the pause runs.
- Then: the drawn stroke of the glyph has at least 3:1 against the tile on every tone; it is visibly weaker than the ready glyph; after the pause it is back to full strength; the tile is `aria-disabled` while it retries and during the pause, and not when it is ready.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-19 Narrow and low windows, large data
- Given: a grid with 200 links; windows 500x800, 320x600 and 1280x600.
- When: Edit link is opened by keyboard, a chip is toggled, Save is pressed; a link is deleted by keyboard.
- Then: nothing new is cut or overlaps; the Tab order, the sticky footer of the link dialog and the return of the focus are those of `RUN64_BASE`.
- Verified by: E2E `dg-99-small-defects.mjs`

### AS-SD-20 The mouse in a low wizard
- Given: (a) step 1 at 360x300, 360x320, 360x340, 360x350, 500x320 and 640x300, the search returns five suggestions, and at 360x300 also one; (b) step 1 at 360x280, where 12px of the city field are in view above the button row; (c) step 2 at 640x360 and 360x280, scrolled so that the button row covers a part of a starter row that the list itself does not cut, with and without the error of `Finish` shown; (d) step 1 at 360x360 and 1280x800 with five suggestions, step 2 at 1280x800.
- When: (a) the city is typed by keys, one more letter is typed, then the first suggestion is clicked with the mouse; (b) the strip of the field in view is clicked; (c) the strip of the row in view is clicked, and in another run Space is pressed on that row; (d) the same actions.
- Then: (a) the first suggestion is whole above the button row and is what the pointer hits at its centre; the scroll position is the smaller of "the end of the list (its last suggestion) at the top of the row" and "the field 5px below the card's top edge", within 1px, both computed from the layout at scroll position 0; the field is whole and keeps the focus; the next letter does not change the scroll position; the click chooses the city; (b) the field has the focus and is whole above the row; (c) the row changes its state exactly once (one `change` event) and is whole above the button row (at the very end of the card's scroll less than 1px may stay under it: `scrollTop` is a whole number), also when the error of `Finish` was shown before the click; the scroll position of the list is unchanged; (d) nothing scrolls.
- Verified by: E2E `dg-99-small-defects.mjs`

## Review focus

- Scenarios and states: an error in a pinned wizard (AS-SD-04) on both steps, after a second failure, and with locked rows; the change of step while the card scrolls; the Reload chip in its three endings (healthy, loud, failed again); the late Auto write against four changes in the other tab.
- Visual and layout: the line and the 16 and 20px around the wizard's buttons, next to a starter row cut by the line; 360x280, where the row takes a third of the card; the soft chip next to the segment thumb above it and to `Add` below it; an included chip under the pointer against an excluded one under the pointer; `71%` and `11:00` side by side.
- Accessibility and texts: focus never under the pinned row; an included chip told apart by edge, mark and weight, not by fill alone; focus after the chip with `Reload` disappears; the four new strings read aloud; the badge name and the dialog saying the same verb.

## Accepted exceptions

1. **In a window lower than 280px step 1 may need a scroll to its buttons.** The row cannot rise above the start of its own form (measured at 256x200).
2. **The city window does not pin its buttons** (Ruling 1).
3. **Air quality from three digits with a long PM2.5 is still cut at cell 56** in some sizes, exactly as on `RUN64_BASE` (Live measurement 3).
4. **The fill of an included chip is only 1.37:1 (light) and 1.32:1 (dark) against the card.** The state is carried by the edge, the mark and the weight.
5. **When an error is shown in a low link dialog and `Manual` is chosen afterwards, the error goes under the footer** (Live measurement 6). The person has already seen it, the field stays marked, and the next Add scrolls back to it. Kier dropped row 203 knowing this.
6. **The 9px secondary text of the weather tiles stays** (Kier, 2026-12-18, an earlier question).
7. **In a window 360px wide and lower than about 308px the city field of step 1 is partly under the button row until it is touched, and below about 262px wholly.** This is the price of pinning the buttons (Kier, K1): before, the field was whole and the buttons were past the edge. Tab, a scroll, or a click on the part in view brings it out. Backlog row 212.

## Non-goals

Row 203. The sample page and the system lens (run №63). The side padding of buttons, the ring of the segment thumb, the tile shadow. The font sizes of weather tiles. The buttons of the city window. New wording beyond the six strings of decisions 7 and 8. The order of the wizard's steps, its texts and starter links. A live listener for storage changes. Migration of stored data.

## Changes since the first review

- Independent review, Important I1: decision 4 (what the tab shows when nothing was written, layers, a cleared storage), AS-SD-11 (c) to (g), Ruling 10.
- Spec gate round 1, L0-02: decision 1 (when the card scrolls to an error, the scroll position after a change of step), AS-SD-04 (c) and the second press, AS-SD-05, Ruling 11.
- M1 and L0-03: 20px to the padding edge, 21px to the outer edge, a 76px row. M2: the 5px in the layout, the first line of a tall error, what counts as "appears". M3: `aria-disabled` in AS-SD-18.
- L0-01: the second favicon in AS-SD-11 (d) and the same-tab case (f). L0-05: Ruling 3. L0-07: decision 10, pinned tests. L0-08: Ruling 1.
- L0-04 and L0-06 were rejected by the skeptic; two clarifications were still added (decision 6, AS-SD-13).
- Re-review (ready for spec gate), N1 to N3, and spec gate round 2, L0-09: a city error that does not come from a submit, the wording about the scroll of a focus, who writes the new colour in AS-SD-11 (d).
- After the final review and the independent verification of the implementation (2026-12-20): decision 1 (the suggestions, the mouse), Ruling 12, AS-SD-20, Accepted exception 7. Found at the checkpoint (a mouse user could not see the suggestions at heights of 300 to about 358px) and at the final review (a click on the visible strip of the field or of a row left it under the buttons).
