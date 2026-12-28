# Emoji icon: a fourth option in the Icon row of a link

## Status

`implemented`

> **Amended by `docs/link-window.md`**: decisions 1, 2 and 4: the `Icon` row and the `Emoji` row are the step `Icon`.

Run №67 (`emoji-icon`). A link tile can show one emoji in place of the site icon, a letter or a custom image.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The meta version stays 3.

Amends: `docs/tile-text-options.md` (the Icon row has four options), `docs/small-defects.md` decision 5 (the rule of the hidden field now covers two fields), `docs/typography-copy.md` decision 3 and `docs/layers-weather-polish.md` decision 12 (their example "From site" is now "Site" and no longer wraps), `docs/visual-language-font-glow.md` decision 2 and `docs/visual-language-controls.md` (the side padding of the Icon group).

Related: `docs/design-system.md`, `docs/visual-language-foundation.md` (the Color row and the soft fill), `docs/link-dialog-validation.md`; code: `src/favoritesShared.js`, `src/favoriteIcon.js`, `src/favoriteColor.js`, `src/widgetsStore.js`, `src/widgetsService.js`, `src/newtab.js`, `src/newtab.css`, `src/controls.css`.

Visual reference: the numbers in decisions 1, 3 and 6. Everything new is built from existing components: the segmented control, a form row, a text field, the hint.

> **Amended by `docs/icon-upload.md`** (run 78): the "pattern of the Custom icon row" is that of the row `Picture`, its new name.

## Problem

The Icon row offers the site icon, a letter taken from the name, and an image by address. A person who wants their own sign on a tile must find and host an image. Every system already has a picker with thousands of signs: emoji.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | One text field, no picker of our own. A hint under the field tells how to open the system emoji picker (Ctrl+Cmd+Space on Mac, Win+. on Windows). Exactly one grapheme. | decisions 2, 3 |
| K2 | 2026-12-06 | An empty field with `Emoji` chosen cannot be saved: the error "Enter an emoji", focus in the field. | decision 4 |
| K3 | 2026-12-06 | `Color: Auto` takes the colour from the emoji itself, drawn on a canvas; if that gives nothing, the colour of the domain. It is computed at save and synced. | decision 7 |
| K4 | 2026-12-06 | The size of a site icon, no backing, almost the whole icon cell (28 px at 1×1 and 2×1, 32 px at 1×2, 40 px at 2×2). The exact font size is settled in design review. | decision 6 |
| K5 | 2026-12-06 | Link tiles only. Weather tiles and their dialog do not change. | non-goals |
| K6 | 2026-12-22 | 🚀 is in the field and 🎧 is picked: «Новый заменяет старый (Recommended)». The option read: «В поле сразу 🎧. Стирать вручную не нужно, двух эмодзи в поле не бывает.» | decision 3 |
| K7 | 2026-12-22 | An ordinary character ("A", "7", "★"): «Только эмодзи (Recommended)». The option read: «На "A" или "★" при сохранении ошибка "Enter an emoji". Для букв уже есть режим Letter.» | decision 4 |
| K8 | 2026-12-22 | Four options do not fit with "From site" on one line: «"Site", равные сегменты (Recommended)». The option read: «Подпись короче, все четыре сегмента одной ширины, как в рядах Color и Size. Помещается во всех окнах от 320 px.» | decision 1 |

**Ruling** (chosen by the author, not said by Kier):
- R1. The order of the options is Site, Letter, Emoji, Custom: Emoji stands next to Letter, and Custom, the only one that needs an address, stays last.
- R2. The hint names only the keys of the user's own system. On a system other than macOS and Windows it says "Type or paste one emoji.", because the keys there differ.
- R3. An emoji that arrives without its emoji variation selector U+FE0F (❤, ☎, ©, 🏳‍🌈, 7⃣) is accepted and completed to the full form, by the rule of decision 4. Some pages and pickers give it that way. "★", "✓", letters, digits, "#" and "*" are refused (K7): they are not in the set with the selector either.
- R4. The last saved emoji of a link is kept when another Icon option is saved, as the custom icon address is. Text typed into the field and then left for another option is not saved.
- R5. The stored value is checked more loosely than the typed one (decision 5), so a newer emoji synced from a newer Chrome never makes a grid unreadable.
- R6. A name that begins with a compound emoji shows the whole emoji in `Letter`, not a fragment (decision 8).
- R7. The sizes of decision 6 are measured on macOS only: the stand has no Windows. K4 leaves the font size to design review; what may differ on Windows is in "Accepted exceptions".

## Decisions

1. **The Icon row.** Four options: `Site`, `Letter`, `Emoji`, `Custom` (values `favicon`, `letter`, `emoji`, `custom`). The first one was "From site"; only its text changes. Add link opens on `Site`, Edit link on the stored option.

   The options of this group have a side padding of 3 px, the inset of the thumb, so the selected label does not pass the edge of its thumb; the 1 px of `docs/visual-language-font-glow.md` decision 2 stays where it applies (windows of 14.4rem and less, where a label passes the thumb by 2 px in every group: `docs/visual-language-controls.md`, accepted exception 14), and in windows of 12.5rem and less (300 px at a font of 24 px) the padding is 0, so that no label is cut by more than with three options (there a label of this group passes the thumb by up to 3 px). With the padding of the other groups `Custom` does not fit a quarter of the group in windows of 401 to 417 px and its option grows to 56.8 px against 52.1 px. Measured with the real dialog in windows from 320 to 1280 px wide: at Chrome's default font size of 16 px the four widths are equal (at 401 px within 0.4 px, elsewhere exactly) and the smallest gap between a label and the edge of its option is 3 px (401 px). At a larger font size a label that does not fit a quarter makes its own option wider: at 20 px in windows of 337 px and less, at 24 px in windows of 385 px and less and of 601 px and more. In every case each label is on one line inside its option, the group is 40 px high and does not overflow.

   Where the labels do not fit beside the row label, the group goes under it, as in a narrow window: with a font of 32 px this happens in windows of 801 px and more. (Changed during the implementation: the first text had 2 px everywhere and measured no font above 24 px; at 24 px the selected label passed its thumb by 1 px, at 32 px `Custom` left the card by 37.5 px.)

2. **The Emoji row.** A form row `Emoji` right under `Icon`, in the layout only while `Emoji` is chosen (the pattern of the Custom icon row). It holds a text field named `emoji` and, 6 px below it, a hint in the style of the Color hint. The field has no placeholder: a pale emoji would look like a value. Autocomplete and spelling check are off. The label `Emoji` stands level with the field, not with the middle of field and hint, as the label `Color` stands level with its segments.
   - macOS: "Press Control + Command + Space to pick one."
   - Windows: "Press Windows + period to pick one."
   - other systems: "Type or paste one emoji."

   The system is read from `navigator.userAgentData?.platform` only: "macOS", "Windows"; any other value, or none, gives the third text.

   The accessible name of the field is "Emoji" and the hint is its description. While the field has an error, its description is the error and then the hint; when the error goes, the hint stays. Choosing `Emoji` leaves the focus on the option; where the dialog scrolls, it scrolls just enough to show the whole row, as it does for Manual color.

3. **One emoji in the field.** After every edit (typing, the system picker, paste, drop), once a composition is over, the page looks for emoji in the field. "Emoji" here is what decision 4 accepts, completed in the same way, so ❤ without its selector also replaces 🚀; one function serves the field, the save and the service; the set is looked up only when it is first needed, so a Chrome that lacks it still loads the page. If there is at least one, the field keeps exactly one: the last emoji that ends at or before the caret, else the first one after it; the caret goes to its end. The caret is the end of the selection: after a drop Chrome leaves the dropped text selected. So a new emoji replaces the old one wherever the caret was, and pasting "Hi 🚀 and 🎧" gives 🎧, and an ordinary character typed next to an emoji goes away. If there is no emoji, the text stays as typed.

4. **What can be saved.** With `Emoji` chosen, Add and Save accept a value that, without the spaces around it, is one grapheme and one emoji of the Unicode set for general interchange (`\p{RGI_Emoji}`). A grapheme that is not in the set is completed first: it is split at U+200D, each part that is not in the set but is in it with U+FE0F gets that selector (at its end, or before a closing U+20E3 of a keycap), and the joined string is accepted if it is in the set. The completed form is stored. The value a link already has stored is accepted unchanged even if this Chrome does not know it, so a link with a newer emoji (R5) can be renamed or resized here. Anything else, an empty field too, gives the error "Enter an emoji" in the dialog, the field is marked invalid and takes the focus, and nothing is written. The link is checked first, as now, so one error shows at a time. If the error arrives after another option was chosen, it chooses `Emoji` again, as an error of the address chooses `Custom`.

   With another option chosen the hidden field is neither checked nor stored, and choosing another option clears an error of that field; the typed text stays for a return to `Emoji`. This is the rule of `docs/small-defects.md` decision 5.

5. **Storage.** `iconMode` gets the value `emoji`. A link gets an optional field `emoji`, written only by a save with `Emoji` chosen; a later save with another option keeps it (R4). The validator accepts the field when it is absent or a string of 1 to 32 UTF-16 units; the longest emoji today has 15. A link with `iconMode: "emoji"` and no `emoji` field is valid and draws its letter.

6. **The tile.** The emoji stands in the icon cell of the tile, centred, without a circle or any backing, hidden from assistive technology: the tile's name already names the link. The cell keeps its size, 28, 32 or 40 px, so the text of the tile stands where it stands with a site icon. The font size is 24 px in the 28 px cell, 28 px in the 32 px cell and 34 px in the 40 px cell; design review may move these by up to 4 px (K4). The font is the system's colour emoji font. Plain centring of the text box puts the painted emoji 0.5 to 2.25 px too high on macOS (measured), so the text is moved down as the letter is, until its centre is within 1 px of the centre of the cell. The emoji is text: it is set through a text node.

   The cell never wraps the emoji and cuts off what is painted more than 4 px outside its edge. A sign the system's font does not know as one can be drawn as several (a new compound emoji: 72 to 96 px at a font size of 24 px); it is cut there and does not cover the text of the tile.

7. **Auto colour.** With `Color: Auto` the emoji is drawn on a 32×32 px canvas with a font size of 32 px, its painted box centred on the canvas, and its main colour is chosen by the same function as for a site icon. If the function finds none, or this browser does not know the emoji (a newer one that came by sync, drawn as an empty box), the colour of the domain is used. The result goes through the same soft fill as every tile colour, so a black or white emoji gives a neutral grey tile. That function skips middle greys: an emoji painted in them alone has no main colour and takes the colour of the domain (K3). It is computed after Add and after Save, written under the rule of `docs/small-defects.md` decision 4, which now also compares the emoji, and never recomputed on another device or at load. No network request is made for a link with an emoji.

8. **The letter of a name.** `Letter` takes the first grapheme of the name, not its first code point. A name that begins with 👨‍👩‍👧 or 🇬🇪 shows that emoji whole; so does a letter written with combining marks. A name whose first character is a single code point gives the same letter as now.

## Texts

| Where | Text |
|---|---|
| Icon options | `Site`, `Letter`, `Emoji`, `Custom` |
| Row label | `Emoji` |
| Hint, macOS | `Press Control + Command + Space to pick one.` |
| Hint, Windows | `Press Windows + period to pick one.` |
| Hint, other systems | `Type or paste one emoji.` |
| Error | `Enter an emoji` |

## Controls

| Control | Name | Focus | Contrast | Target |
|---|---|---|---|---|
| Option `Emoji` | "Emoji", in the group "Icon" | the ring of the segmented control | the tokens of the other options | a quarter of the group, 40 px high |
| Field | "Emoji", described by the hint | the ring of a dialog field | border and text tokens of a field | full width of the row, 40 px high |

The Tab order of Add link with `Emoji` chosen: Link, Name, Icon, Emoji, Color, Size, the two On tile chips, Cancel, Add. The arrow keys move between the four options.

## Acceptance scenarios

### AS-EMI-01 Add a link with an emoji
- Given: 1280×800, the default grid, Add link is open.
- When: a link is typed, `Emoji` is chosen, 🚀 is put into the field, Add is pressed.
- Then: the dialog closes; the new tile shows 🚀 in its icon cell and no image or letter; the stored link has `iconMode: "emoji"` and `emoji: "🚀"`; the tile is the same after a reload; the name of the tile does not contain the emoji.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-02 The Icon row has four equal options on one line
- Given: Add link and Edit link; Chrome's font size 16, 20 and 24 px; windows 1280, 600, 500, 451, 417, 405, 401, 400 and 320 px wide.
- When: each option is chosen in turn.
- Then: the options read Site, Letter, Emoji, Custom; their widths are equal (within 0.5 px) in every one of these windows at 16 px; every label is on one line and inside its option; the group is 40 px high for every choice; the group does not overflow.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-03 The Emoji row appears and goes
- Given: Add link at 1280×800.
- When: `Emoji` is chosen, then `Letter`, then `Emoji` again.
- Then: the row with the field and the hint is right under Icon only while `Emoji` is chosen; the centre of its label is within 1 px of the centre of the field; the focus stays on the option; text typed before the switch is still there; `Custom` shows its own row and not this one.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-04 The hint fits the system
- Given: `navigator.userAgentData.platform` is "macOS", "Windows" or "Linux", or there is no `userAgentData`.
- When: `Emoji` is chosen.
- Then: the hint is the macOS text, the Windows text, or the third text in the last two cases; it is the field's description.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-05 A new emoji replaces the old one
- Given: 🚀 is in the field.
- When: 🎧 is inserted with the caret after 🚀; again with the caret before it; then "Hi 🚀 and 🎧" is pasted over; then 👨‍👩‍👧, 🇬🇪, 👍🏽 and 7️⃣ are inserted one after another; then ❤ without its selector; then 🚀 through a composition; then 🎧 is dropped on the field; then "A" is typed.
- Then: the field holds 🎧, 🎧, 🎧, then each of the four whole, then ❤️, 🚀 and 🎧, and still 🎧 after "A"; there are never two emoji in the field; the caret is at the end.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-06 An empty field cannot be saved
- Given: Add link with a valid link, `Emoji` chosen.
- When: Add is pressed with the field empty, then with spaces; then 🚀 is entered and Add is pressed.
- Then: twice the error "Enter an emoji" is shown and announced, the field is invalid, has the focus and is described by the error and the hint; storage is unchanged. The last press saves the link.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-07 Only emoji
- Given: as in AS-EMI-06.
- When: the value is "A", "7", "#", "*", "★", "ab", then ❤, ©, 🏳‍🌈 and 7⃣, each without the variation selector.
- Then: the first six give "Enter an emoji" and the text stays in the field; the last four are saved as ❤️, ©️, 🏳️‍🌈 and 7️⃣.
- Verified by: E2E `dg-102-emoji-icon.mjs` and unit tests of the recogniser

### AS-EMI-08 The link is checked first
- Given: Add link, `Emoji` chosen, both fields empty.
- When: Add is pressed; a valid link is typed; Add is pressed again.
- Then: first "Enter a URL" with the focus in Link, then "Enter an emoji" with the focus in Emoji.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-09 Another option clears the error and ignores the field
- Given: the error "Enter an emoji" is shown, "A" is in the field.
- When: `Site` is chosen and Add is pressed; the same with `Letter` and with `Custom`.
- Then: the error goes with the choice; the link is saved with the chosen option and without an `emoji` field.
- And: if `Site` is chosen after Add is pressed and before the error arrives, the error chooses `Emoji` again, its row is shown, the field has the focus and nothing is written.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-10 Edit an emoji link
- Given: a link with 🚀.
- When: Edit link opens; the emoji is changed to 🎧 and saved; the link is opened again, `Letter` is chosen and saved; it is opened once more and `Emoji` is chosen, 🌿 is typed, `Letter` is chosen again and saved, and the link is opened a last time with `Emoji`.
- Then: `Emoji` is chosen and 🚀 is in the field at the first opening; the tile shows 🎧, then the letter; at the third and at the last opening 🎧 is in the field.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-11 Four sizes, two themes
- Given: links with 🚀, ❤️, 7️⃣ and 👨‍👩‍👧 at 1×1, 2×1, 1×2 and 2×2; light and dark theme; neutral and filled tiles.
- When: the grid is shown.
- Then: the icon cell is 28, 28, 32 and 40 px and stands exactly where the site icon stands on the same tile; the painted emoji is inside the cell on macOS and its centre is within 1 px of the centre of the cell; there is no backing; the text of the tile has the same rectangles as with a site icon.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-12 The colour comes from the emoji
- Given: `Color: Auto`, a link with 🔥, one with 🌿 and one with 🖤.
- When: they are added; then 🔥 is changed to 🌿 in Edit link.
- Then: the hue of the first tile is orange (20 to 50), of the second green (80 to 140), the third is a neutral grey (saturation 0); after the edit the first tile is green too; the colour is stored; a reload writes nothing; no favicon request is made for these links.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-13 A colour that cannot be read, or arrives late
- Given: `Color: Auto`; (a) the canvas gives no pixels, or only middle greys; (b) the emoji is changed in another tab between the save and the writing of the colour.
- When: the link is saved.
- Then: (a) the tile has the colour of the domain; (b) the late colour is not written and the link of the other tab stays as it is.
- Verified by: E2E `dg-102-emoji-icon.mjs` and unit tests of the service

### AS-EMI-14 A failed write
- Given: storage refuses the write.
- When: Add is pressed with 🚀 in the field; storage works again; Add is pressed again.
- Then: the dialog stays with its error, 🚀 and `Emoji` still chosen; the second press saves one link.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-15 Narrow and low windows
- Given: windows 500×600, 320×600 and 320×480; Add link with a valid link and `Color: None`.
- When: `Emoji` is chosen; Add is pressed with the field empty.
- Then: the whole Emoji row, hint included, is visible above the footer after the choice; after the press the error is visible and the field has the focus; the field is whole where the field and the error fit together (500×600 and 320×600; at 320×480 the error comes first, `docs/layers-low-window.md` decision 6); nothing is cut off and nothing scrolls sideways.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-16 Keyboard only
- Given: Add link at 1280×800, no pointer.
- When: Tab and the arrow keys are used to choose `Emoji`, Tab goes to the field, 🚀 is entered, Enter is pressed; in a second pass Escape is pressed in the field.
- Then: the Tab order is the one named in "Controls"; the focus ring of the option and of the field is whole; Enter saves; Escape closes the dialog, writes nothing and returns the focus as for any dialog.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-17 Quick and repeated actions
- Given: Add link with 🚀 in the field.
- When: Add is pressed twice at once; in another dialog the options are switched ten times in a row while text is typed into the Emoji field.
- Then: one link is saved; the row shown at the end is the row of the last option; the field has at most one emoji; no page error.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-18 Many links and unusual stored values
- Given: 200 links with an emoji of 15 units; a link with `iconMode: "emoji"` and no `emoji`; a link whose stored `emoji` is an unknown sign of 20 units; a link whose stored `emoji` is an empty string or a number.
- When: a new tab opens.
- Then: all 200 tiles are drawn and no key is near 8 KB; the second shows its letter; the third shows the sign as text, nothing of it is painted more than 4 px outside the icon cell and the text of the tile is neither moved nor covered; the third can be renamed in Edit link and keeps its sign; the fourth has no tile, the other tiles stay in their places and its key is not deleted by the load.
- Verified by: E2E `dg-102-emoji-icon.mjs` and unit tests of the validator

### AS-EMI-19 The first run and the weather tiles do not change
- Given: an empty profile with onboarding; a grid with weather tiles.
- When: onboarding is finished; Edit weather tile is opened.
- Then: the links it adds have `Site` icons and no `emoji` field; the weather tiles and their dialog are as before.
- Verified by: E2E `dg-102-emoji-icon.mjs`

### AS-EMI-20 A name that begins with an emoji, in Letter
- Given: links in `Letter` named "👨‍👩‍👧 Family", "🇬🇪 Georgia", "école" and "привет".
- When: the grid is shown.
- Then: the circles hold 👨‍👩‍👧, 🇬🇪, É and П.
- Verified by: unit tests of `getFavoriteLetter` and E2E `dg-102-emoji-icon.mjs`

## Affected earlier scenarios

The text "From site" is named by `dg-83`, `dg-89`, `dg-92`, `dg-99` and `lib/smallDefects.mjs`; `dg-89` and `dg-92` also state that it wraps at a larger font, which it no longer does: the new expectation is one line, at the same measuring points. The number of options and the Tab order of the dialogs are named by scenarios that open Add link or Edit link; the full list is taken by a search on the head of the branch. No expectation is weakened. The store picture of Edit link shows the Icon row, so it is taken again.

Outside the scenarios "From site" is also in `scripts/build-sample-page.mjs` (its output `docs/design-system-sample.html` is built again) and in `docs/design-system.md`. `README.md` lists the kinds of icon and gets the emoji.

## Review focus

- **Scenarios and states:** what ends up in the field after every way of putting text there; the hidden field in every switch of the option; the error together with the hint; a late colour.
- **Visual and layout:** the size and the centre of the emoji next to site icons and letters in one row of tiles; the four options at 320 and 401 px and at 24 px font; the Emoji row in a low window.
- **Accessibility and texts:** the name and description of the field with and without an error; the tile's name without the emoji; the hint's words for each system.

## Accepted exceptions

- **Each system draws its own emoji.** The same link looks different on a Mac and on Windows. The colour of the tile does not differ: it is stored.
- **Some emoji are drawn off centre by the font itself.** The text is moved by one distance for all of them, and the 1 px of decision 6 is measured on the emoji of AS-EMI-11. In a sample of 93 emoji on a 2×2 tile, 16 stand further than 1 px from the centre (👩‍❤️‍💋‍👨 1.5 px too high, 🍕 3.3 px to the left, 🕳️ 8.8 px too low), because the font paints them so; there is no correction for a single emoji.
- **Windows is not measured.** The E2E stand runs on macOS. Windows draws emoji wider than macOS for the same font size, so there the emoji may stand slightly outside its cell; the cell itself does not grow and the text of the tile does not move.
- **A dark emoji on a dark tile is hard to see** (🖤 in the dark theme, 🤍 in the light one). There is no backing by K4; the person can choose another emoji or a colour.
- **A larger browser font.** At 20 and 24 px the four options are not equally wide in the windows named in decision 1; every label stays whole.
- **Undo after a replacement.** The field is rewritten by the page, so Cmd+Z may not bring the previous emoji back.
- **An emoji newer than the system's font** shows on that system as an empty box or as several signs, cut at the edge of the icon cell. When the browser knows the emoji and the font does not, `Color: Auto` reads the box, so the tile is neutral grey.
- **A long chain of combining marks** at the start of a name can stand outside the circle of `Letter`.
- **Chrome older than 112** does not know the set of decision 4, so there no emoji can be saved; the rest of the page works.

## Non-goals

- A picker of our own, search, recent emoji, a skin tone setting.
- Emoji on weather tiles, Settings and Add.
- Uploading an image (idea 3) and new colour controls (idea 12).
- Several emoji or emoji with text.
- Emoji in onboarding.
