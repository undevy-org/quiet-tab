# Manual color: a clean swatch, a value to paste and copy, a screen picker

## Status

`draft`

Run №81 (`manual-color`), idea 12. The row `Manual color` of Add link and Edit link gets a swatch filled to its edge, a field with the value, a switch HEX / RGB / HSL, a screen picker, a preview of the tile colour in both themes and the manual colours already used in the grid.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change: no field, no key, no version. A link keeps `backgroundColor`, `backgroundColorSource` and the optional `manualColor`, six-digit HEX as now.

**Waiting for Kier.** Three questions are open: Q-46 (the layout and the preview), Q-47 (the colours from the grid), Q-48 (copying, what a paste accepts, the errors; with it every text of "Texts"). The spec is written by the recommendations, variant A in all three; each place that depends on an answer is marked **[Q-46]**, **[Q-47]** or **[Q-48]**.

Amends: `docs/visual-language-foundation.md` decision 6 and AS-VLF-06 (the row `Manual color` is no longer one control), `docs/border-contrast.md` AS-CT-05 (three more rules use `--border-control`), `docs/visual-language-font-glow.md` decision 8 and AS-VLG-17 (the row that scrolls into view is taller), `docs/design-system.md` (`.favorite-color-input`, the new parts, the tokens of the preview); `docs/design-system-sample.html` is built again.

Related: `docs/icon-upload.md` (the pattern of a control of several lines in one row), `docs/app-theme.md`, `docs/tile-groups.md`, `docs/link-dialog-validation.md`; code: `src/newtab.js`, `src/controls.css`, `src/design-tokens.css`, `src/icons.js`, `src/favoriteColor.js`; new: `src/colorValue.js`.

Visual reference: private notes, `superpowers/mockups/2026-12-26-manual-color/`: `question-46-layout.png`, `question-47-grid-colors.png`, `question-48-copy.png` (variant A is the one of this spec), `states.png`, `states-dark.png`, `narrow.png`, `forced.png`. Where a picture and this text differ, this text is right.

## Problem

The colour field draws a small square inside a strongly rounded frame. Its only way in is Chrome's own colour window, so a colour cannot be pasted, copied or taken from the screen without opening it. The tile then looks different from the colour that was chosen, because the theme sets the lightness (`docs/visual-language-foundation.md` decision 4), and nothing shows the result before Save.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-21 | The colour fills the shape of the field, with no square inside a rounded frame. | decision 1 |
| K2 | 2026-12-21 | A comfortable row in the form itself: swatch, text field (copy and paste), switch HEX, RGB, HSL, screen picker. A click on the swatch opens Chrome's own window, as now. No colour panel of our own. | decisions 1-5 |
| K3 | 2026-12-21 | A preview of the tile in the light and in the dark theme (translated: "show it"). | decision 6 |
| K4 | 2026-12-21 | A quick choice from the manual colours of the grid, without repeats. No separate history and no new storage key; the colour of a deleted link goes from the list, and there is no order by time. | decision 7 |

## Decisions

1. **The row and its lines. [Q-46]** The row `Manual color` is in the layout only with `Manual` in the row `Color`, as now. Its control is a column with 8 px between lines:
   1. the swatch (48×40 px, `--radius-control`, the colour to the edge, border `--border-control`) and the value field, which takes the rest of the line;
   2. the switch `HEX`, `RGB`, `HSL` (`.segmented`, the rest of the line) and the picker button (40×40 px, border `--border-control`);
   3. the preview (36 px high, decision 6), or an error in its place (decision 8);
   4. the colours of the grid (circles of 28 px, 6 px between them, decision 7), or nothing.

   The swatch stays the native `input type="color"` named `backgroundColor`: it holds the value that is saved, and everything else in the row follows it. The hint under `Color` stays as it is.
2. **The value field.** A text field named `colorValue`, with the current colour in the chosen format. The first click, or arriving by Tab, selects the whole value; a second click puts the caret. So copying is a click and Cmd+C or Ctrl+C, and a paste replaces the value. There is no Copy button and no Paste button **[Q-48]**. A Paste button would need the permission to read the clipboard (measured: `readText` is refused without it).
3. **What the field reads. [Q-48]** Any case, spaces around, one `;` at the end, at most 64 characters:
   - HEX with or without `#`, of 3, 4, 6 or 8 digits;
   - `rgb(…)`, `rgba(…)`, `hsl(…)`, `hsla(…)` with commas or with spaces, with an opacity after a comma or `/`; the hue 0-360, with or without `deg`; `rgb` as numbers 0-255.

   An opacity is read and dropped: a tile has none. Not read: a value out of range, `rgb` in percent, a colour name, numbers without `rgb`, anything else. The text is read with a pure function and regular expressions, with no `eval` and no CSS parser of the page; it reaches the page only as the value of the field.
4. **When the value takes effect.** A value that reads changes the swatch, the preview and the mark in the colours of the grid at once, while the text stays as typed. On leaving the field the text is written in the chosen format, so a pasted `rgb(…)` with `HEX` chosen becomes HEX; the switch does not move by itself. An untouched value is never read back, so HSL, whose whole numbers can be up to 4 steps of 255 per channel away from the colour, changes nothing until a person edits it. The format is `HEX` each time the dialog opens and is not stored.
5. **The picker.** The button opens Chrome's `EyeDropper`. Before that the dimming of the page is taken off, and it comes back when the picker closes: with the dimming a `#3366cc` on the page was read as `#193365`. A picked colour goes the way of a typed one and is announced; the focus stays on the button. One picker at a time. Closing the dialog closes the picker. Where Chrome has no `EyeDropper`, the button is not in the layout and the switch takes the whole line.
6. **The preview. [Q-46]** One band of two halves, `Light` and `Dark`: each has the fill a tile gets in that theme (`tileFillChannels` and the lightness and saturation of the theme) with the text in the text colour of that theme. Both are the same in either theme of the page. The values live as tokens of their own that do not change with the theme; a unit test keeps them equal to the tokens of the themes. The band is hidden from assistive technology: it says nothing that a name could.
   It does not repeat idea 7 (a live preview on the tile itself, later): that one shows the whole tile in the theme of the page, this one the colour in both themes, with no icon and no name.
7. **Colours of the grid. [Q-47]** The colours of the other links that show a manual colour now (`backgroundColorSource` is `manual`), written in lower case and without repeats; the most used first, equal ones in the reading order of the grid; at most **8**, which is one line. Links on `None` or `Auto` do not count, although they remember a manual colour. The colour of the edited link itself is offered only if another link has it. The list is made when the dialog opens.
   They are one radio group with one Tab stop, and arrows move and choose, as in the other groups. The colour equal to the current one has a check mark, dark or light by the contrast. If no other link has a manual colour, the line is not there and says nothing.
8. **Errors. [Q-48]** Two texts can take the place of the preview, with its height, so that at the usual text size nothing under it moves while a button is pressed:
   - the value does not read: at once after a paste, otherwise on leaving the field and on Save, Add or Enter. The field gets the danger edge and is described by the text; the swatch keeps the last good colour. Save, Add and Enter store nothing and put the focus in the field, for an empty field too. While a person types there is no error;
   - the picker failed for a reason other than being closed.

   An error goes away when a readable value is there: typed, picked, chosen in the grid or in Chrome's window. Choosing another format, or leaving `Manual`, puts back the last good colour. An error of the colour removes the one in the error slot of the dialog, so there is one error text at a time. The element of the error (`role="alert"`) is in the page only while there is an error, as the error of a picture file is. On Save the colour is checked before the service checks the link.
9. **Escape.** While Chrome's picker is open, Escape closes only the picker (Chrome keeps the key; if the key does reach the page, the page only closes the picker). While Chrome's colour window is open, Escape closes that window. The next Escape closes the dialog.
10. **Saving** does not change: `backgroundColor` and `manualColor` in six-digit HEX, only with `Manual`.

**Ruling** (chosen by the author, not said by Kier):
- R1. The picker stands beside the formats, not beside the value: beside the value the longest HSL text was cut by 4 px in the usual dialog and by 24 px at 320 px. Cost if wrong: one line of markup.
- R2. A name of a circle for assistive technology is its HEX value: there is no honest short name for any colour. Cost if wrong: one string.
- R3. HEX is written in lower case, as it is stored. Cost if wrong: one line.
- R4. The check of the colour runs before the check of the link. Cost if wrong: the order of two lines.

## Texts

All of them wait for "yes" with **[Q-48]**. "New" is a text that the product does not have today.

| Where | Text | Translation | New |
|---|---|---|---|
| Row label, and the name of the swatch | `Manual color` | Ручной цвет | no |
| Hint under `Color` | `Softened so the tile reads well in light and dark.` | Смягчён, чтобы плитка хорошо читалась в светлой и тёмной теме. | no |
| Name of the value field (announced) | `Color value` | Значение цвета | yes |
| Name of the switch (announced) | `Color format` | Формат цвета | yes |
| Options of the switch | `HEX`, `RGB`, `HSL` | the same | yes |
| Picker button: name and tooltip | `Pick a color from the screen` | Взять цвет с экрана | yes |
| Preview | `Light`, `Dark` | Светлая, Тёмная | yes, here |
| Name of the group of circles (announced) | `Colors in your grid` | Цвета в вашей сетке | yes |
| Name of a circle (announced) | its value, for example `#3366cc` | the same | yes |
| Announced after a pick | `Color set to #3366cc` | Выбран цвет #3366cc | yes |
| Error: the value does not read | `Can't read this color. Try #24292f.` | Не получается прочитать этот цвет. Попробуйте #24292f. | yes |
| Error: the picker failed | `Couldn't pick a color. Try again.` | Не удалось взять цвет. Попробуйте ещё раз. | yes |

## States of failure and emptiness

| State | What a person sees |
|---|---|
| A wrong value typed | nothing while typing; on leaving the field or on Save the error, the danger edge, the last good colour in the swatch; Save stores nothing and the focus goes to the field |
| Junk pasted | the same error at once; the junk stays as plain text in the field |
| The field emptied | the same error on leaving and on Save |
| A value with opacity | the colour without the opacity, no message |
| The picker is not in this Chrome | no button, the switch takes the whole line |
| The picker closed with Escape | nothing changes and nothing is said; the dimming is back, the focus is on the button |
| The picker failed | `Couldn't pick a color. Try again.` in the place of the preview |
| No manual colour on other links | no line of circles, no text |
| More than 8 colours | the 8 most used; the others are not mentioned |
| The clipboard is not available | there is nothing of ours to fail: copying and pasting are Chrome's own, in a text field |

## Controls

Tab order with `Manual`: Link, Name, Icon (and its row), Color, swatch, value, format, picker, a circle, Size, Name on tile, Link on tile, Alignment, Cancel, Add or Save. It is the same backwards.

| Control | Name | Focus | Contrast (light / dark) | Target |
|---|---|---|---|---|
| Swatch | "Manual color" | the ring of a dialog field | edge 4.14 / 4.39 | 48×40 px |
| Value field | "Color value"; with an error described by it, `aria-invalid` | the same ring | edge 4.14 / 4.39; error 6.54 / 7.18 | rest of the line × 40 px |
| Format | "Color format" | the ring of `.segmented` | tokens of `.segmented` | 40 px high |
| Picker | "Pick a color from the screen" | the ring of a dialog field: `.icon-button` has none of its own in this dialog, so the rule of `.favorite-color-input` takes the button too | edge 4.14 / 4.39; ring 4.10 / 5.94; icon 15.31 / 12.59 | 40×40 px |
| Circle | its HEX value, in the group "Colors in your grid" | a ring outside with a gap of 2 px | edge 4.14 / 4.39; ring 4.10 / 5.94; check mark 4.14 / 4.14 | 28×28 px, 34 px from centre to centre |

In forced colours the swatch, the preview and the circles keep their real colours; edges and rings come from the system.

## Contrast

Measured by pixels on the prototype. Conditions, 219 in each theme: windows 1280×800, 320×560 and 1920×1080; 12 colours of the swatch and the circles (white, cream, yellow, four greys, blue, two near-blacks, black, red); the dialog scrolled to the top and to the bottom; at rest, under the pointer, in focus and with an error. The table has the lowest value of all conditions.

| Pair | Needed | Light | Dark |
|---|---|---|---|
| Edge of the swatch and the dialog | 3 | 4.14 | 4.39 |
| Edge of the value field and the dialog | 3 | 4.14 | 4.39 |
| Edge of the picker button and the dialog | 3 | 4.14 | 4.39 |
| Icon of the picker button, at rest and under the pointer | 3 | 15.31 | 12.59 |
| Text `Light` on its half | 4.5 | 12.42 | 12.42 |
| Text `Dark` on its half | 4.5 | 7.24 | 7.24 |
| The two halves with each other | 3 | 7.16 | 7.16 |
| Edge of a circle and the dialog | 3 | 4.14 | 4.39 |
| Check mark and its circle | 3 | 4.14 | 4.14 |
| Ring of a circle and of the picker button, and the dialog | 3 | 4.10 | 5.94 |
| Text of the error | 4.5 | 6.54 | 7.18 |

The page glow does not change anything: the dialog is opaque, and its pixels are the same in five places over the glow. The preview has no edge of its own, so its light half is close to a white dialog and its dark half to a dark one; what it says is in its text and in the colour itself (Accepted exception 4).

## Acceptance scenarios

### AS-MCL-01 The swatch
- Given: Edit link of a link with a manual colour, both themes.
- Then: the swatch is 48×40 px; the colour reaches the border on all sides and follows its corners, with no gap of another colour; a click opens Chrome's colour window (the field gets the click and stays `type="color"`).
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-02 The row
- Given: 1280×800, Add link and Edit link, both themes, a grid with six manual colours.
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
- Then: after a paste at once, after typing on leaving: the text of the error in the place of the preview, the danger edge, `aria-invalid` and the description; the swatch keeps the last good colour; the last text adds no element to the page. Enter, Save and Add store nothing, the dialog stays and the focus is in the field.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `readColor`

### AS-MCL-05 The error goes
- Given: the error of AS-MCL-04.
- When, each from the error: a good value is typed; a circle is chosen; the format is changed; `Auto` and then `Manual` are chosen.
- Then: the preview is back and the field has a good value: the new colour in the first two, the last good one in the others.
- And: with the error shown, there is one error text in the dialog, also after Save with a wrong link; after the colour is right, Save shows the error of the link only.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-06 Nothing moves under a press
- Given: 1280×800, the usual text size, junk typed in the field, the focus still there.
- When: Cancel is pressed with the pointer.
- Then: the error shows, the button does not move, and the press closes the dialog; nothing is stored.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-07 Formats
- When: the format is changed with `#24292f`.
- Then: `#24292f`, `rgb(36, 41, 47)`, `hsl(213, 13%, 16%)`; the swatch does not change; Save after a tour of the formats stores `#24292f`; the dialog opened again starts with `HEX`.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `writeColor` (every colour survives HEX and RGB exactly, HSL within 4 per channel)

### AS-MCL-08 Copy
- When: the field is clicked; clicked again; reached by Tab.
- Then: the whole value is selected; the caret is where the click was; the whole value is selected. The copied text is the value in the chosen format.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-09 The picker
- Given: a stand-in for `EyeDropper` that gives `#3366cc`.
- When: the button is pressed.
- Then: when the picker opens the backdrop is transparent, after it as before; the colour is in the swatch, the field, the preview; "Color set to #3366cc" is announced; the focus is on the button; a second press while it is open opens nothing.
- Verified by: E2E `dg-116-manual-color.mjs`; the real picker by hand (Kier or the executor, on a visible window)

### AS-MCL-10 The picker is closed, fails or is absent
- When: the stand-in rejects with `AbortError`; with `OperationError`; the page has no `EyeDropper`; Escape reaches the page while it is open; the dialog closes while it is open.
- Then: nothing changes; the text of the error is in the place of the preview and the focus is on the button; the button is not in the layout and the switch has the whole line; only the picker closes, and the next Escape closes the dialog; the picker is closed too and a late result changes nothing.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-11 The preview tells the truth
- Given: white, `#fbbc04`, `#3366cc`, `#24292f`, black.
- Then: each half has the fill that the saved tile has in that theme (compared with the real tile in the light and in the dark theme), and the preview is the same in both themes of the page.
- Verified by: E2E `dg-116-manual-color.mjs`; a unit test that the tokens of the preview equal those of the themes

### AS-MCL-12 Colours of the grid
- Given: links with manual colours, some repeated (in two cases of letters), one link on `None` and one on `Auto` that remember a manual colour.
- Then: Edit link shows the colours by decision 7; at most 8; without the two remembered ones; without the colour that only the edited link has. Add link shows those of all links. A click and the arrows choose; the saved link has that colour.
- And: with no manual colour on other links there is no line and no Tab stop. With 200 links and 24 colours there are 8 circles.
- Verified by: E2E `dg-116-manual-color.mjs`, unit tests of `gridColors`

### AS-MCL-13 Storage
- When: a colour is typed, picked and chosen from the grid, each with Save; then changed and Cancel is pressed.
- Then: `backgroundColor` and `manualColor` are the same lower-case HEX of six digits and the source is `manual`; no other field and no key appear; after Cancel the storage is as before.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-14 Keyboard
- When: Tab goes the full circle forward and backward, with circles and without, with an error and without; Enter is pressed in the value field with a good value.
- Then: the stops are those of "Controls", the same both ways, none outside the dialog; each stop has its ring whole and is scrolled into view; Enter saves.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-15 Narrow, low and large text
- Given: 320×700, 280×600, 1280×480 and 1280×800; the text of the browser at 16 and 24 px; the longest HSL value.
- Then: nothing goes out of the dialog sideways; the words of the switch are whole; the circles wrap; the last lines can be reached by scrolling; after `Manual` is chosen the row is scrolled into view by the rule of `docs/visual-language-font-glow.md` decision 8 (a row taller than the room keeps its top in view).
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-16 Contrast and forced colours
- Then: every pair of "Contrast" has at least the needed value in the conditions listed there; in forced colours the circles and the preview show their colours and every control has an edge.
- Verified by: E2E `dg-116-manual-color.mjs`

### AS-MCL-17 Assistive technology
- Then: the names, groups, states and descriptions are those of "Controls"; the preview is not in the accessibility tree; the error is announced once.
- Verified by: E2E `dg-116-manual-color.mjs` (the accessibility tree)

### AS-MCL-18 Pictures that do not change
- Then: `store/screenshots/1-4`, `docs/screenshot.png`, `docs/screenshot-dark.png` and the promo tiles are not in the diff of the run: the dialog of `3-edit-link.png` has `None` chosen, so the row is not on it.
- Verified by: `git diff --name-only` of the run

### Affected earlier scenarios

The prototype was run against the 27 earlier scenarios that use the row, the colour input or `Manual`, and six more that open the same dialogs. Ten need a new expectation, because the row now has more stops and is taller; what each of them guards stays:

| Scenario | What changes in it |
|---|---|
| `dg-40` | the list of controls of Edit link: a group with no chosen circle has one Tab stop |
| `dg-86` (AS-LLW-04, 05, 11) at 320×600 | the Tab order gets the new stops; the check that Cancel and Save do not scroll starts from the bottom of the dialog (from another place the dialog of `main` scrolls there too) |
| `dg-94` g5, `dg-113` g18 | the Tab order with `Manual`: value, format, picker and circles after the swatch |
| `dg-95b` g8 | the reader of the groups meets two groups with no label of a row: `Color format` and `Colors in your grid` |
| `dg-96` g6 | after the swatch Tab goes to the value field, not to `Size` |
| `dg-97` g1 | 52 files in the package instead of 51 |
| `dg-97b` g13 | the height of the row and of what is under it; the start position of "already whole in view", since a row of 188 to 222 px does not fit where one of 60 to 94 px did |
| `dg-98b` g19 | the switch `Color format` shares its line with the picker, so it is not as wide as the row; at 360×280 the row is taller than the room above the footer, and its top is in view |
| `dg-110` g7 | the height of the row `Manual color` |

The others stay green, with the sample page built again (`dg-100` g14). The scenarios of the wizard, the page glow and weather do not change.

## Measured

On a prototype over `main` `038fcc9` (private notes, `prototype.patch`), Chromium 153 of the E2E stand on a Mac:
- `EyeDropper` works on the new tab page with no new permission. Without a press it is refused (`NotAllowedError`), a second one at a time too (`InvalidStateError`). A real Escape gives `AbortError`, and the page gets no key;
- the clipboard: writing works with no permission, reading is refused;
- Chrome's colour window on a Mac has its own picker and its own fields RGB, HSL and HEX, one format at a time behind a switch; its first Escape does not reach the page;
- the height of Edit link at 1280×800 (the window allows 768 px): 767 px with one line of circles, 731 px without, 799 px with two lines (it would scroll). Variant B of Q-46: 835 px;
- the longest HSL value is whole at 1280 and 320 px, cut by 16 px at 280 px, and by 26, 46 and 86 px at 1280, 320 and 280 px with a text of 24 px;
- the error takes 36 px as the preview does; 2 px more at 280 px, 20 px more with a text of 24 px, where the dialog scrolls and its footer stands still;
- the package: 306,087 bytes, 4,821 more than the 301,266 of `main`, one new file (52); the limit is 340,000. The finished code will be a little larger (tokens, comments);
- the six pictures of the store and the README, taken by the stand from `main` and from the prototype with the same icons: equal byte for byte. The promo tiles were not taken again: no dialog is on them.

Not checked: the picker on Windows and Linux, a real screen reader, a page on a second display.

## Review focus

- **Scenarios and states:** the error and the last good colour through every way out of it (format, `Auto`, a circle, Chrome's window, Save); a press on a button while the field still has junk; the picker with Escape and with the dialog closing.
- **Look and layout:** does the row read as one control and not as five; the swatch on light and dark colours; the band next to a white and next to a dark dialog; the dialog at 1280×800 without a scroll; 320 px, low windows, 24 px.
- **Accessibility and texts:** the full circle of Tab; the names; is it clear from the error what to type; the check mark and the ring on every colour.
- **Safety:** the text of the field is never markup and never a style; only a value that `readColor` returned reaches a style.

## Accepted exceptions

1. In a very narrow window (280 px) or with large text a long RGB or HSL value is longer than the field: it scrolls inside the field, and a copy takes all of it.
2. With a text of 24 px the error takes two lines and the dialog gets 20 px taller.
3. HSL is written in whole numbers, so a value copied as HSL and pasted back can differ by up to 4 of 255 per channel. HEX and RGB are exact.
4. The preview has no edge: a light half on a white dialog is told by its text and its neighbour, not by a line.
5. White, greys and black give the same grey tile, as before; now the preview shows it.
6. A person sees neither that there are more than 8 colours nor how many links use one.
7. A list of circles made at the opening does not follow another tab while the dialog is open.
8. The circles are 28 px, smaller than the 40 px of the other controls: 24 px is the needed minimum, and eight fit in a line.

## Non-goals

- A colour panel of our own (K2), saved palettes, a history of colours, a new storage key (K4).
- Changing how a colour becomes a tile, or the hint under `Color`.
- A live preview on the tile, movable dialogs (idea 7).
- Colours of weather and system tiles.
- Remembering the format.
- Colour names, `rgb` in percent, `lab`, `oklch`, other notations.
- New screenshots for the store and the README.
