# Manual color: a clean swatch, a value to paste and copy, a screen picker

## Status

`implemented`

> **Amended by `docs/link-window.md`**: decisions 1, 6, 7 and 8: the colour is set in the steps `Color` and `Custom color`; the error of a value stands in the place of the hint, a pair of tiles in both themes replaces the band `Light` / `Dark`, and squares in the step `Color`, a group named `In your grid`, replace the circles. Decision 5 without `EyeDropper`: the field takes the room of the button. Decision 9: the next Escape goes one level back. The Tab order and rulings R1 and R4 end.

Run №81 (`manual-color`), idea 12. The row `Manual color` of Add link and Edit link gets a swatch filled to its edge, a field with the value, a Copy button, a switch HEX / RGB / HSL, a screen picker, a preview of the tile colour in both themes and the manual colours already used in the grid.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change: no field, no key, no version. A link keeps `backgroundColor`, `backgroundColorSource` and the optional `manualColor`, six-digit HEX as now.

Amends: `docs/visual-language-foundation.md` decision 6 and AS-VLF-06 (the row `Manual color` is no longer one control), `docs/border-contrast.md` AS-CT-05 (two more rules use `--border-control`: `.color-button`, the Copy and picker buttons, and `.color-swatch`, the circles), `docs/small-defects.md` AS-SD-09 (the digits of the value field are not of one width), `docs/visual-language-font-glow.md` decision 8 and AS-VLG-17 (the row that scrolls into view is taller), `docs/design-system.md` (`.favorite-color-input`, the new parts, the tokens of the preview); `docs/design-system-sample.html` is built again.

Related: `docs/icon-upload.md` (the pattern of a control of several lines in one row), `docs/app-theme.md`, `docs/tile-groups.md`, `docs/link-dialog-validation.md`; code: `src/newtab.js`, `src/controls.css`, `src/design-tokens.css`, `src/icons.js`, `src/favoriteColor.js`; new: `src/colorValue.js`.

Visual reference: private notes, `superpowers/mockups/2026-12-26-manual-color/`: `question-46-layout.png`, `question-47-grid-colors.png` (variant A is the one of this spec), `question-48-copy.png` (variant B), `states.png`, `states-dark.png`, `narrow.png`, `forced.png`. Where a picture and this text differ, this text is right.

## Problem

The colour field draws a small square inside a strongly rounded frame. Its only way in is Chrome's own colour window, so a colour cannot be pasted, copied or taken from the screen without opening it. The tile then looks different from the colour that was chosen, because the theme sets the lightness (`docs/visual-language-foundation.md` decision 4), and nothing shows the result before Save.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-21 | The colour fills the shape of the field, with no square inside a rounded frame. | decision 1 |
| K2 | 2026-12-21 | A comfortable row in the form itself: swatch, text field (copy and paste), switch HEX, RGB, HSL, screen picker. A click on the swatch opens Chrome's own window, as now. No colour panel of our own. | decisions 1-5 |
| K3 | 2026-12-21 | A preview of the tile in the light and in the dark theme (translated: "show it"). | decision 6 |
| K4 | 2026-12-21 | A quick choice from the manual colours of the grid, without repeats. No separate history and no new storage key; the colour of a deleted link goes from the list, and there is no order by time. | decision 7 |
| K5 | 2026-12-26 | Q-46, variant A: the compact row with the band `Light` and `Dark`. | decisions 1, 6 |
| K6 | 2026-12-26 | Q-47, variant A: up to 8 colours that are shown on other links, the most used first. | decision 7 |
| K7 | 2026-12-26 | Q-48, variant B: a click selects the value, and there is a Copy button beside it too. What a paste reads and the texts are accepted; the error is `Can't read this color. Use HEX, RGB or HSL.` | decisions 2, 3, 8, "Texts" |
| K8 | 2026-12-26 | The three texts of the Copy button are accepted: `Copy color`, `Color copied`, `Couldn't copy the color. Try again.` | "Texts" |

## Decisions

1. **The row and its lines.** The row `Manual color` is in the layout only with `Manual` in the row `Color`, as now. Its control is a column with 8 px between lines:
   1. the swatch (48×40 px, `--radius-control`, the colour to the edge, border `--border-control`), the value field, which takes the rest of the line, and the Copy button (40×40 px, border `--border-control`);
   2. the switch `HEX`, `RGB`, `HSL` (`.segmented`, the rest of the line) and the picker button, of the same size as the Copy button and under it;
   3. the preview (36 px high, decision 6), or an error in its place (decision 8);
   4. the colours of the grid (circles of 28 px, 6 px between them, decision 7), or nothing.

   The swatch stays the native `input type="color"` named `backgroundColor`: it holds the value that is saved, and everything else in the row follows it. The hint under `Color` stays as it is.
2. **The value field and the Copy button.** A text field named `colorValue`, with the current colour in the chosen format. A click into the field from another place, or arriving by Tab, selects the whole value, so a paste then replaces it; a click in the field that already has the focus puts the caret, and a paste goes in there. There is no Paste button: it would need the permission to read the clipboard (measured: `readText` is refused without it).
   The field has 8 px of padding at the sides and digits of their own width (the rest of the page has digits of one width), so every value in every format is whole beside the button in the usual window.
   **Copy** writes the value to the clipboard in the chosen format, with no permission:
   - a value that was typed in another form is first written in the chosen format, because the press leaves the field, and that is what is copied;
   - it worked: the icon becomes a check mark for 1.5 s, and "Color copied" is announced. The name, the size and the focus of the button do not change;
   - a press during the check mark copies again, announces again and starts the 1.5 s again;
   - the value or the format changes: the check mark goes at once, since it is about the value that was copied;
   - the clipboard refuses, or the page has none: an error in the place of the preview (decision 8). A new press takes the error away first, so a second refusal is announced again;
   - several presses before an answer: only the answer of the last one counts. An answer that comes after a change of the value or the format, or after the dialog has closed, shows and says nothing (the text may be in the clipboard already);
   - no answer yet: nothing shows, however long it takes; the check mark comes with the answer and stands its whole 1.5 s; if the answer never comes, the next press works as the first one;
   - while the text of the field does not read, from the first such key press, the button is unavailable: a press does nothing. It has `aria-disabled`, not `disabled`: it stays in the Tab order and a screen reader says that it is unavailable. Its icon and edge fade, its focus ring does not.
3. **What the field reads.** Any case, spaces around, one `;` at the end, at most 64 characters:
   - HEX with or without `#`, of 3, 4, 6 or 8 digits;
   - `rgb(…)`, `rgba(…)`, `hsl(…)`, `hsla(…)` with commas or with spaces, with an opacity after a comma or `/`; the hue 0-360, with or without `deg`; saturation and lightness 0-100, each with its `%`; `rgb` as numbers 0-255. A number may have a fraction; the colour is rounded to whole steps of 255.

   An opacity is read and dropped: a tile has none. Not read: a value out of range, `rgb` in percent, a colour name, numbers without `rgb`, commas and spaces mixed as separators, anything else. The text is read with a pure function and regular expressions, with no `eval` and no CSS parser of the page; it reaches the page only as the value of the field.
4. **When the value takes effect.** A value that reads changes the swatch, the preview and the mark in the colours of the grid at once, while the text stays as typed. On leaving the field the text is written in the chosen format, so a pasted `rgb(…)` with `HEX` chosen becomes HEX; the switch does not move by itself. An untouched value is never read back, so HSL, whose whole numbers can be up to 4 steps of 255 per channel away from the colour, changes nothing until a person edits it. The format is `HEX` each time the dialog opens and is not stored.
   **The last good colour** is the one a person settled on: the colour at the opening, then a readable value that was pasted or left in the field (Save, Add and Enter leave it too), or a colour from a circle, the picker or Chrome's window. A part of a value that happens to read while it is typed is not one: on the way to `#3366cz` the text `#336` reads and shows at once, and as soon as the text stops reading, the swatch, the preview and the mark go back to the last good colour.
5. **The picker.** The button opens Chrome's `EyeDropper`. Before that the dimming of the page is taken off, and it comes back when the picker closes: with the dimming a `#3366cc` on the page was read as `#193365`. A picked colour goes the way of a typed one and is announced; the focus stays on the button. A press takes away the error of an earlier pick or copy, so a second failure is announced again. A person may take any time to pick: until then the dimming stays off and nothing else changes. One picker at a time. Closing the dialog closes the picker. Where Chrome has no `EyeDropper`, the button is not in the layout and the switch takes the whole line.
6. **The preview.** One band of two halves, `Light` and `Dark`: each has the fill a tile gets in that theme (`tileFillChannels` and the lightness and saturation of the theme) with the text in the text colour of that theme. Both are the same in either theme of the page. The values live as tokens of their own that do not change with the theme; a unit test keeps them equal to the tokens of the themes. The band is hidden from assistive technology: it says nothing that a name could.
   It does not repeat idea 7 (a live preview on the tile itself, later): that one shows the whole tile in the theme of the page, this one the colour in both themes, with no icon and no name.
7. **Colours of the grid.** The colours of the other links that show a manual colour now (`backgroundColorSource` is `manual`), written in lower case and without repeats; the most used first, equal ones in the reading order of the stored places (by row, then by column; a window that shows the tiles elsewhere does not change it), and a link with no stored place after the others, in the order of the list; at most **8**, which is one line. Links on `None` or `Auto` do not count, although they remember a manual colour. The colour of the edited link itself is offered only if another link has it. The list is made when the dialog opens.
   They are one radio group with one Tab stop, and arrows move and choose, as in the other groups. The colour equal to the current one has a check mark, dark or light by the contrast. A press on the circle that has the mark already counts as a choice too: with junk in the field it puts that colour back. Space on it does the same; Enter on any circle saves, as in the other groups: it saves the current colour, the one the swatch and the field show, also when the circle under the focus is not the checked one (Space or an arrow chooses it first). If no other link has a manual colour, the line is not there and says nothing.
8. **Errors.** Three texts can take the place of the preview, with its height, so that at the usual text size nothing under it moves while a button is pressed:
   - the value does not read: at once after a paste, otherwise on leaving the field and on Save, Add or Enter. The field gets the danger edge and is described by the text; the swatch keeps the last good colour. Save, Add and Enter store nothing and put the focus in the field, for an empty field too. While a person types no error appears; one that is there after a paste or after leaving the field stays until the text reads;
   - the picker failed for a reason other than being closed;
   - the clipboard refused the copy.

   The last two are not about the value: the field is not marked, the focus stays on the button that was pressed, and Save works. If the picker fails while the field has junk, the last good colour is put back first, as with another format; Copy cannot fail then, since it is unavailable. At 1280×800 and the usual text size each text is one line. The element of the error reaches 8 px into the side padding of the dialog, so the longest text has 10 px to spare for a font that comes out wider on another system.
   An error goes away when a readable value is there: typed, picked, chosen in the grid (the marked circle too) or in Chrome's window; and with a copy that worked. Choosing another format, or leaving `Manual`, puts back the last good colour.

   There is one error text in the dialog at a time, and the new one removes the old:
   - an error of the colour removes the one in the error slot and the one of a picture file. For an unreadable value that happens as soon as the text of the field stops reading, while the person types and before any press, because those errors take height of their own. Leaving the field scrolls nothing; a paste, Save, Add and Enter scroll the error into view, as other errors of the dialog do, also one that stood there already. The errors of the picker and of the clipboard come after the press and scroll into view too;
   - an error of the slot or of a picture file removes the one of the colour; if that was about the value, the last good colour is put back. A Save with a good value removes an error of the picker or of the clipboard.

   The same error is not said twice: while its text stands, leaving the field after a paste, Save or Enter leaves it where it is, and the focus in the field that it describes tells it again.
   The element of the error (`role="alert"`) is in the page only while there is an error, as the error of a picture file is. On Save the colour is checked before the service checks the link.
9. **Escape.** While Chrome's picker is open, Escape closes only the picker (Chrome keeps the key; if the key does reach the page, the page only closes the picker). While Chrome's colour window is open, Escape closes that window. The next Escape closes the dialog.
10. **Saving** does not change: `backgroundColor` and `manualColor` in six-digit HEX, only with `Manual`.

**Ruling** (chosen by the author, not said by Kier):
- R1. The picker stands beside the formats: the place beside the value is taken by Copy, as on the picture that Kier chose, and with both the value would be cut. Cost if wrong: one line of markup.
- R2. A name of a circle for assistive technology is its HEX value: there is no honest short name for any colour. Cost if wrong: one string.
- R3. HEX is written in lower case, as it is stored. Cost if wrong: one line.
- R4. The check of the colour runs before the check of the link. Cost if wrong: the order of two lines.
- R5. The tooltip of the Copy button and of the picker is the browser's own (`title`, equal to the name): the tooltip layer of the page serves only the grid, outside edit mode, and lies under a dialog. Cost if wrong: two attributes.
- R6. The check mark stays for 1.5 s. Cost if wrong: one number.

## Texts

Accepted by Kier on 2026-12-26. "New" is a text that the product does not have today.

| Where | Text | Translation | New |
|---|---|---|---|
| Row label, and the name of the swatch | `Manual color` | Ручной цвет | no |
| Hint under `Color` | `Softened so the tile reads well in light and dark.` | Смягчён, чтобы плитка хорошо читалась в светлой и тёмной теме. | no |
| Name of the value field (announced) | `Color value` | Значение цвета | yes |
| Name of the switch (announced) | `Color format` | Формат цвета | yes |
| Options of the switch | `HEX`, `RGB`, `HSL` | the same | yes |
| Copy button: name and tooltip | `Copy color` | Скопировать цвет | yes |
| Announced after a copy | `Color copied` | Цвет скопирован | yes |
| Picker button: name and tooltip | `Pick a color from the screen` | Взять цвет с экрана | yes |
| Preview | `Light`, `Dark` | Светлая, Тёмная | yes, here |
| Name of the group of circles (announced) | `Colors in your grid` | Цвета в вашей сетке | yes |
| Name of a circle (announced) | its value, for example `#3366cc` | the same | yes |
| Announced after a pick | `Color set to #3366cc` | Выбран цвет #3366cc | yes |
| Error: the value does not read | `Can't read this color. Use HEX, RGB or HSL.` | Не получается прочитать этот цвет. Введите HEX, RGB или HSL. | yes |
| Error: the picker failed | `Couldn't pick a color. Try again.` | Не удалось взять цвет. Попробуйте ещё раз. | yes |
| Error: the clipboard refused | `Couldn't copy the color. Try again.` | Не удалось скопировать цвет. Попробуйте ещё раз. | yes |

## States of failure and emptiness

| State | What a person sees |
|---|---|
| A wrong value typed | nothing while typing; on leaving the field or on Save the error, the danger edge, the last good colour in the swatch, the Copy button unavailable; Save stores nothing and the focus goes to the field |
| Junk pasted | the same error at once; the junk stays as plain text in the field |
| The field emptied | the same error on leaving and on Save |
| A value with opacity | the colour without the opacity, no message |
| The picker is not in this Chrome | no button, the switch takes the whole line |
| The picker closed with Escape | nothing changes and nothing is said; the dimming is back, the focus is on the button |
| The picker failed | `Couldn't pick a color. Try again.` in the place of the preview; junk in the field gives way to the last good colour |
| The picker is open for a long time | the dimming stays off, nothing else; Escape or closing the dialog ends it |
| No manual colour on other links | no line of circles, no text |
| More than 8 colours | the 8 most used; the others are not mentioned |
| The clipboard refuses a copy, or there is none | `Couldn't copy the color. Try again.` in the place of the preview; no check mark; the focus is on the button; the value can still be selected and copied by hand |
| The dialog closes, or the value changes, before the clipboard answers | nothing is shown and nothing is said |
| The clipboard answers late, or never | nothing until the answer; then the check mark for its whole 1.5 s. Without an answer nothing, and the next press works |
| Another error comes (the link, a picture file) | it is the only one; a value that did not read gives way to the last good colour |
| Typing a value that does not read yet while the error of a copy or of the picker is shown | that error goes and the preview is back; the error of the value comes on leaving the field, as usual |

## Controls

Tab order with `Manual`: Link, Name, Icon (and its row), Color, swatch, value, Copy, format, picker, a circle, Size, Name on tile, Link on tile, Alignment, Cancel, Add or Save. It is the same backwards.

| Control | Name | Focus | Contrast (light / dark) | Target |
|---|---|---|---|---|
| Swatch | "Manual color" | the ring of a dialog field | edge 4.14 / 4.39 | 48×40 px |
| Value field | "Color value"; with an error described by it, `aria-invalid` | the same ring | edge 4.14 / 4.39; error 6.54 / 7.18 | rest of the line × 40 px |
| Copy | "Copy color"; unavailable while the value does not read | the ring of a dialog field, whole also while unavailable | edge 4.14 / 4.39; ring 4.10 / 5.94; icon and check mark 15.31 / 12.59 | 40×40 px |
| Format | "Color format" | the ring of `.segmented` | tokens of `.segmented` | 40 px high |
| Picker | "Pick a color from the screen" | the ring of a dialog field: `.icon-button` has none of its own in this dialog, so the rule of `.favorite-color-input` takes both buttons too | edge 4.14 / 4.39; ring 4.10 / 5.94; icon 15.31 / 12.59 | 40×40 px |
| Circle | its HEX value, in the group "Colors in your grid" | a ring outside with a gap of 2 px | edge 4.14 / 4.39; ring 4.10 / 5.94; check mark 4.14 / 4.14 | 28×28 px, 34 px from centre to centre |

In forced colours the swatch, the preview and the circles keep their real colours; edges and rings come from the system, those of the circles too.

## Contrast

Measured by pixels on the prototype. Conditions, 291 in each theme: windows 1280×800, 320×560 and 1920×1080; 12 colours of the swatch and the circles (white, cream, yellow, four greys, blue, two near-blacks, black, red); the dialog scrolled to the top and to the bottom; at rest, under the pointer, in focus, with the check mark of Copy and with an error. The table has the lowest value of all conditions.

| Pair | Needed | Light | Dark |
|---|---|---|---|
| Edge of the swatch and the dialog | 3 | 4.14 | 4.39 |
| Edge of the value field and the dialog | 3 | 4.14 | 4.39 |
| Edge of the picker button and the dialog | 3 | 4.14 | 4.39 |
| Icon of the picker button, at rest and under the pointer | 3 | 15.31 | 12.59 |
| Edge of the Copy button and the dialog | 3 | 4.14 | 4.39 |
| Icon and check mark of the Copy button, at rest and under the pointer | 3 | 15.31 | 12.59 |
| Text `Light` on its half | 4.5 | 12.42 | 12.42 |
| Text `Dark` on its half | 4.5 | 7.24 | 7.24 |
| The two halves with each other | 3 | 7.16 | 7.16 |
| Edge of a circle and the dialog | 3 | 4.14 | 4.39 |
| Check mark and its circle | 3 | 4.14 | 4.14 |
| Ring of a circle, of the picker button and of the Copy button (also unavailable), and the dialog | 3 | 4.10 | 5.94 |
| Text of the error | 4.5 | 6.54 | 7.18 |

An unavailable Copy button has no needed contrast; its icon keeps 5.17 / 6.30, its edge fades to 1.34 / 1.28.

The page glow does not change anything: the dialog is opaque, and its pixels are the same in five places over the glow. The preview has no edge of its own, so its light half is close to a white dialog and its dark half to a dark one; what it says is in its text and in the colour itself (Accepted exception 4).

## Acceptance scenarios

### AS-MCL-01 The swatch
- Given: Edit link of a link with a manual colour, both themes.
- Then: the swatch is 48×40 px; the colour reaches the border on all sides and follows its corners, with no gap of another colour; a click opens Chrome's colour window (the field gets the click and stays `type="color"`).
- When: the window gives another colour (the test sets the value of the swatch and sends `input` and `change`, as Chrome does), with `HSL` chosen: from a good value during the check mark of Copy, and from the error of an unreadable value.
- Then: the field has the new colour as `hsl(…)`, the preview and the mark among the circles follow; the check mark, the error, the danger edge and `aria-invalid` are gone, Copy is available; Save stores that colour.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-02 The row
- Given: 1280×800, Add link and Edit link with the icon `Site`, both themes, a grid with six manual colours.
- When: `Manual`, `Auto`, `Manual` are chosen.
- Then: the row is in the layout only with `Manual`; its lines, sizes and gaps are those of decision 1; the texts are those of "Texts"; Edit link is not taller than the window and does not scroll.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-03 Paste and type
- Given: Edit link with `Manual`, `HEX` chosen.
- When: each form of decision 3 is pasted in turn, then the field is left; then a value is typed key by key.
- Then: the swatch, both halves of the preview and the mark among the circles change as soon as the text reads; on leaving, the text is in HEX; the switch did not move; no error appeared while typing.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `readColor`

### AS-MCL-04 Values that do not read
- When: `blue-ish`, an empty text, `#12`, `rgb(300, 0, 0)`, `rgb(10%, 0%, 0%)`, `36, 41, 47`, `red`, 65 characters and `<img src=x onerror=alert(1)>` are put in the field.
- Then: after a paste at once, after typing on leaving: the text of the error in the place of the preview, the danger edge, `aria-invalid` and the description; the swatch keeps the last good colour; the last text adds no element to the page. Typing on after a paste of junk leaves the error where it is until the text reads. Enter, Save and Add store nothing, the dialog stays and the focus is in the field.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `readColor`

### AS-MCL-05 The error goes
- Given: the error of AS-MCL-04.
- When, each from the error: a good value is typed; another circle is chosen; the circle with the check mark is pressed; the format is changed; `Auto` and then `Manual` are chosen; a picture file that is not read is chosen (`Custom`).
- Then: the preview is back, the Copy button is available and the field has a good value: the new colour in the first two, the last good one in the others. When the junk is `#3366cz` typed key by key, that is the colour the dialog opened with, not `#333366`; Save after it stores that colour. After the last one the error of the file is the only one.
- And: with the error shown, there is one error text in the dialog, also after Save with a wrong link; after the colour is right, Save shows the error of the link only. With an error of the picker or of the clipboard shown, Save with a wrong link shows the error of the link only, and Save with a good one stores.
- And: with the error of a picture file shown, junk in the value field removes that error while it is typed.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-06 Nothing moves under a press
- Given: 1280×800, the usual text size, junk typed in the field, the focus still there.
- When: Cancel is pressed with the pointer.
- Then: the error shows, the button does not move, and the press closes the dialog; nothing is stored. The error is one line of 36 px, the dialog stays as tall as it was and does not scroll.
- And: the same from the error of a wrong link shown in the slot: that error goes with the first key press that leaves the text unreadable, the dialog does not move between the press and the release on Cancel, and the press closes the dialog. In a window of 1280×480, scrolled so that the row and a circle are in view, junk is typed and a circle is pressed: nothing scrolls under the press, and that colour is chosen. In the same window, scrolled so that the switch is in view and the place of the preview is under the footer, junk is typed and `RGB` is pressed: the scroll position is the same at the press and at the release, and `RGB` is chosen. Junk is typed there again and the field is left by Tab: nothing scrolls until the next stop needs it; Enter in the field then brings the whole error above the footer.
- And: with `rgb(1,2,3)` typed, `HEX` chosen and the focus in the field, one press of Copy with the pointer copies `#010203`: the press is not lost.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-07 Formats
- When: the format is changed with `#24292f`.
- Then: `#24292f`, `rgb(36, 41, 47)`, `hsl(213, 13%, 16%)`; the swatch does not change; Save after a tour of the formats stores `#24292f`; the dialog opened again starts with `HEX`.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `writeColor` (every colour survives HEX and RGB exactly, HSL within 4 per channel)

### AS-MCL-08 Copy
- When: the field is clicked; clicked again; reached by Tab.
- Then: the whole value is selected; the caret is where the click was; the whole value is selected, and a click after that puts the caret.
- When: Copy is pressed, by the pointer, Enter and Space, with each format.
- Then: the clipboard has the value in the chosen format (checked with a real paste); the check mark is there and "Color copied" is announced; the name, the size and the focus of the button stay. The check mark goes after 1.5 s, or at once when the value or the format changes. A press during the check mark copies and announces again, and the time starts again.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-09 The picker
- Given: a stand-in for `EyeDropper` that gives `#3366cc` when the test says.
- When: the button is pressed; it is pressed again before the answer; 3 seconds of the clock of the page pass; the stand-in answers.
- Then: from the opening to the answer the backdrop is transparent and the colour, the field and the focus do not change; after it the backdrop is as before; the colour is in the swatch, the field, the preview; "Color set to #3366cc" is announced; the focus is on the button; the second press opened nothing.
- Verified by: E2E `dg-116-manual-color.mjs`; the real picker by hand (Kier or the executor, on a visible window)

### AS-MCL-10 The picker is closed, fails or is absent
- When: the stand-in rejects with `AbortError`; with `OperationError`; the page has no `EyeDropper`; Escape reaches the page while it is open; the dialog closes while it is open.
- Then: nothing changes; the text of the error is in the place of the preview and the focus is on the button; the button is not in the layout and the switch has the whole line; only the picker closes, and the next Escape closes the dialog; the picker is closed too and a late result changes nothing. Two failures in a row are announced twice. In a window of 1280×480 with the place of the preview under the footer, the error of a failed pick is scrolled into view.
- And: with junk in the field, a picker that fails puts back the last good colour, the field is not marked, Copy is available, and Save stores that colour. After a dialog closed over an open picker, the picker of the next dialog opens, and its Escape works, also when the first one never answered.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-11 The preview tells the truth
- Given: white, `#fbbc04`, `#3366cc`, `#24292f`, black.
- Then: each half has the fill that the saved tile has in that theme (compared with the real tile in the light and in the dark theme), and the preview is the same in both themes of the page.
- Verified by: E2E `dg-116-manual-color.mjs`; a unit test that the tokens of the preview equal those of the themes

### AS-MCL-12 Colours of the grid
- Given: links with manual colours, some repeated (in two cases of letters), one link on `None` and one on `Auto` that remember a manual colour.
- Then: Edit link shows the colours by decision 7; at most 8; without the two remembered ones; without the colour that only the edited link has. Add link shows those of all links. A click and the arrows choose; the saved link has that colour.
- And: a link with no stored place counts, after the others, and the dialog opens.
- And: with no manual colour on other links there is no line and no Tab stop. With 200 links and 24 colours there are 8 circles.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `gridColors`

### AS-MCL-13 Storage
- When: a colour is typed, picked and chosen from the grid, each with Save; then changed and Cancel is pressed.
- Then: `backgroundColor` and `manualColor` are the same lower-case HEX of six digits and the source is `manual`; no other field and no key appear; after Cancel the storage is as before.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-14 Keyboard
- When: Tab goes the full circle forward and backward, with circles and without, with a circle that has the mark and with none, with each of `HEX`, `RGB` and `HSL` chosen, with an error (Copy is then unavailable and still a stop) and without, starting from the first stop and from the last; Enter is pressed in the value field with a good value.
- Then: the stops are those of "Controls", the same both ways, none outside the dialog; each stop has its ring whole and is scrolled into view; Enter saves, from a circle too, and Space on the circle with the mark puts its colour back.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-15 Narrow, low and large text
- Given: 320×700, 280×600, 1280×480 and 1280×800; the text of the browser at 16 and 24 px; the longest value of each format.
- Then: at 1280 px and 16 px every value is whole in the field, at 320 px every HEX value is; nothing goes out of the dialog sideways; the words of the switch are whole; the circles wrap; the last lines can be reached by scrolling; after `Manual` is chosen the row is scrolled into view by the rule of `docs/visual-language-font-glow.md` decision 8 (a row taller than the room keeps its top in view).
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-16 Contrast and forced colours
- Then: every pair of "Contrast" has at least the needed value in the conditions listed there; in forced colours the circles and the preview show their colours, every control has an edge, and the edge and the ring of a circle are of a system colour and its check mark is seen on it (3:1 or more).
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-17 Assistive technology
- Then: the names, groups, states and descriptions are those of "Controls"; the preview is not in the accessibility tree; an error, a pick and a copy are each announced once: the element of an error is put in the page once by a paste followed by leaving the field, and once by junk followed by Enter or Save.
- Verified by: E2E `dg-116-manual-color.mjs` (the accessibility tree)

### AS-MCL-18 Pictures that do not change
- Then: `store/screenshots/1-4`, `docs/screenshot.png`, `docs/screenshot-dark.png` and the promo tiles are not in the diff of the run: the dialog of `3-edit-link.png` has `None` chosen, so the row is not on it.
- Verified by: `git diff --name-only` of the run

### AS-MCL-19 Copy is refused, late or unavailable
- Given: a stand-in for the clipboard that refuses, that answers when the test says, or that is not there.
- When: it refuses, and refuses again; then it works, after 3 seconds of the clock of the page; it is not there; it never answers and Copy is pressed again, with an answer this time; two presses wait and the first one is refused, then the second one works; the value changes, or the dialog closes, before the answer; the field has junk and Copy is pressed by the pointer and by Enter.
- Then: `Couldn't copy the color. Try again.` in the place of the preview, announced each time, the field is not marked, the focus is on the button and Save works; the error goes, nothing shows for the 3 seconds, then the check mark comes and stands 1.5 s; the same error; the second press is marked and announced; only the second answer shows; nothing shows and nothing is said, with no error of the page; nothing is written, and the button is unavailable for assistive technology, in the Tab order and with its whole ring.
- And: the storage of the extension does not change by any copy.
- Verified by: E2E `dg-116-manual-color.mjs`

### Affected earlier scenarios

The prototype was run against the 27 earlier scenarios that use the row, the colour input or `Manual`, and four more that open the same dialogs or list the components; `dg-103` was found by reading. Eleven need a new expectation, because the row now has more stops and is taller; what each of them guards stays:

| Scenario | What changes in it |
|---|---|
| `dg-40` | the list of controls of Edit link: a group with no chosen circle has one Tab stop |
| `dg-86` (AS-LLW-04, 05, 11) at 320×600 | the Tab order gets the new stops; the check that Cancel and Save do not scroll starts from the bottom of the dialog (from another place the dialog of `main` scrolls there too) |
| `dg-94` g5, `dg-113` g18 | the Tab order with `Manual`: value, Copy, format, picker and circles after the swatch |
| `dg-95b` g8 | the reader of the groups meets two groups with no label of a row: `Color format` and `Colors in your grid` |
| `dg-96` g6 | after the swatch Tab goes to the value field, not to `Size` |
| `dg-97` g1 | 52 files in the package instead of 51 |
| `dg-97b` g13 | the height of the row and of what is under it; the start position of "already whole in view", since a row of 188 to 222 px does not fit where one of 60 to 94 px did |
| `dg-98b` g18 | Add link with `Custom` and `Manual` has one text field more; the swatch has no fill of its own under the colour |
| `dg-98b` g19 | the switch `Color format` shares its line with the picker, so it is not as wide as the row; at 360×280 the row is taller than the room above the footer, and its top is in view |
| `dg-103` g3 | Add link has a fifth `.segmented` in the page, `Color format`, in a row that is not in the layout: the count and the presses take only the groups in the layout, and their number stays four |
| `dg-110` g7 | the height of the row `Manual color` |

The others stay green, with the sample page built again (`dg-100` g14). The scenarios of the wizard, the page glow and weather do not change.

## Measured

On a prototype over `main` `038fcc9` (private notes, `prototype.patch`), Chromium 153 of the E2E stand on a Mac. The heights, the widths and the size of the error were measured again on the finished dialog, with the same result; the package is of the finished code:
- `EyeDropper` works on the new tab page with no new permission. Without a press it is refused (`NotAllowedError`), a second one at a time too (`InvalidStateError`). A real Escape gives `AbortError`, and the page gets no key;
- the clipboard: writing works with no permission, reading is refused; a copied value was pasted back from the real clipboard;
- Chrome's colour window on a Mac has its own picker and its own fields RGB, HSL and HEX, one format at a time behind a switch; its first Escape does not reach the page;
- the height of Edit link at 1280×800 (the window allows 768 px): 767 px with one line of circles, 731 px without, 799 px with two lines (it would scroll). Variant B of Q-46: 835 px;
- the width of the values, in px at the usual text size: HEX up to 65, RGB up to 124, HSL up to 138 (`hsl(300, 100%, 100%)`), over 250 thousand colours. The room in the field is 144 at 1280 px, 124 at 320 px and 84 at 280 px: at 1280 px every value is whole with 6 px to spare, at 320 px the longest HSL is cut by 14 px, at 280 px HEX is whole, RGB is cut by up to 40 px and HSL by up to 54 px. With a text of 24 px HEX is whole at 1280 and 320 px; the longest HSL is cut by 63, 83 and 123 px at 1280, 320 and 280 px. With the padding of the other fields and digits of one width the longest HSL would be cut by 13 px at 1280 px;
- the error takes 36 px as the preview does. `Can't read this color. Use HEX, RGB or HSL.` is 264 px wide and has 274 px at 1280 px: one line. At 320 px it takes two lines and 2 px more; with a text of 24 px also two lines, 20 px more: at 1280×800 the dialog scrolls and its footer stands still, at 1280×1000 it does not scroll and grows from 815 to 835 px;
- the package: 307,738 bytes, 6,472 more than the 301,266 of `main`, one new file (52); the limit is 340,000;
- the six pictures of the store and the README, taken by the stand from `main` and from the prototype with the same icons: equal byte for byte. That prototype had no Copy button yet; the row is on none of the pictures. The promo tiles were not taken again: no dialog is on them.

Not checked: the picker on Windows and Linux, a real screen reader, a page on a second display.

## Review focus

- **Scenarios and states:** the error and the last good colour through every way out of it (format, `Auto`, a circle, Chrome's window, Save); a press on a button while the field still has junk; the picker with Escape and with the dialog closing; Copy: a refusal, a late answer, junk in the field.
- **Look and layout:** does the row read as one control and not as five; the swatch on light and dark colours; the band next to a white and next to a dark dialog; the dialog at 1280×800 without a scroll; 320 px, low windows, 24 px.
- **Accessibility and texts:** the full circle of Tab; the names; is it clear from the error what to type; is it clear that a copy worked, by sight and by ear; the check mark and the ring on every colour.
- **Safety:** the text of the field is never markup and never a style; only a value that `readColor` returned reaches a style.

## Accepted exceptions

1. In a narrow window (320 px and less) or with large text a long RGB or HSL value is longer than the field: it scrolls inside the field, and Copy takes all of it. The same between 401 and about 430 px, where the label still stands beside the field: up to 32 px of an HSL and 27 px of an RGB value are cut (backlog 306).
2. At 320 px the longest error takes two lines and what is under it moves by 2 px; with a text of 24 px it moves by 20 px. The footer stands still in a dialog that scrolls; one that fits its window (24 px of text in a window about 850 px high or more) grows by those 20 px, half of them up and half down, so a press within 10 px of the edge of a button can be lost and has to be repeated. In the usual window a font more than 10 px wider than the one measured would do the same.
3. HSL is written in whole numbers, so a value copied as HSL and pasted back can differ by up to 4 of 255 per channel. HEX and RGB are exact.
4. The preview has no edge: a light half on a white dialog is told by its text and its neighbour, not by a line.
5. White, greys and black give the same grey tile, as before; now the preview shows it.
6. A person sees neither that there are more than 8 colours nor how many links use one.
7. A list of circles made at the opening does not follow another tab while the dialog is open.
8. The digits of the value field are not of one width, unlike the other fields: its text is not compared in a column.
9. If the dialog closes before the clipboard answers, a refusal is not told.
10. In a low window an error shown on leaving the field can be under the footer until the dialog is scrolled or Save is pressed: scrolling under a press would lose the press. The danger edge of the field is seen at once.
11. The circles are 28 px, smaller than the 40 px of the other controls: 24 px is the needed minimum, and eight fit in a line.
12. With `Icon` set to `Emoji` the dialog no longer fits 1280×800: it scrolls by 82 px, and `On tile` and `Alignment` are under the footer until then (before this change it was 722 px high and did not scroll). With `Site` and `Letter` it fits (backlog 307).
13. If a save is still waiting for Chrome, junk is typed into the field meanwhile and the save is then refused, two errors are seen at once, the one of the value and the one of the save. It was reached only with a storage answer held back by a test (backlog 308).

## Non-goals

- A colour panel of our own (K2), saved palettes, a history of colours, a new storage key (K4).
- Changing how a colour becomes a tile, or the hint under `Color`.
- A live preview on the tile, movable dialogs (idea 7).
- Colours of weather and system tiles.
- Remembering the format.
- Colour names, `rgb` in percent, `lab`, `oklch`, other notations.
- New screenshots for the store and the README.
- The licence of Open-Meteo in `docs/privacy.md`, `README.md` and `docs/app-settings.md` (idea 14) goes in the same pull request as a commit of its own. It is not a part of this spec and has no scenario.
