# Link window: Add link and Edit link with a live tile and steps

## Status

`implemented` 2026-12-27 (run №87)

> **Amended by `docs/wide-windows.md`** (run 91): in the wide look the card is wider than 360 px and the stage (decision 13) is the left column, one for all steps; on `Custom color` the pair of light and dark takes its place and its height.
> **Amended by `docs/weather-window.md`** (run 88): AS-LNW-27 ends for `Edit weather`, which is a window of the same kind now; `startWriting` and the label with a reason are shared with it.
> **Amended by `docs/confirmations.md`** (run 89): AS-LNW-27 ends for the confirmations and `Size for all tiles`; the look of a window while it writes (decision 10) serves them too.
> **Amended by `docs/movable-windows.md`** (run 90): `Add link` and `Edit link` can be moved aside; a press outside does nothing while there are unsaved changes (decision 3, AS-LNW-04, accepted exception 4); one more stop of Tab ("Controls").

Run №87 (`link-window`), idea 20. Add link and Edit link get the look and the structure that Kier accepted on 2026-12-26: a stage with the real tile, two fields, three rows that open steps, one button. `Edit weather` is not part of this run.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change: no field, no key, no version. The names in the storage stay too: `iconMode: "custom"` is shown as `Picture`, `backgroundColorSource: "manual"` as `Custom color`.

**Built on** `docs/window-shell.md` (run №85), section "Contract of the shell and the shared parts", read on `main` at `89d2462` together with its code (`src/windowShell.js`, `src/windows.css`). What this window asked of it, and what it builds itself, is listed in "What the shell must give" (P1 to P7).

**Nothing waits for Kier.** His answers of 2026-12-26 are K5 to K7.

Amends, in the look, the place and the order of the controls; the rules of values, storage and errors stay where they are unless a decision below names them:

| Spec | What changes |
|---|---|
| `docs/manual-color.md` | decisions 1, 6, 7 and 8 (place of the error, the band `Light` / `Dark`, the circles and the name of their group); decision 5 only where Chrome has no `EyeDropper`: the field takes the room of the button, not the switch; decision 9: the next Escape goes one level back; Tab order, rulings R1 and R4 |
| `docs/visual-language-foundation.md` | decision 6: the row `Color` with three options and its hint under `Auto`, and the row `Manual color`, are the steps `Color` and `Custom color` |
| `docs/icon-upload.md` | decisions 1 and 2 (the row is a step; a read lives longer than the step; `Choose file…` has no `aria-busy` while a file is read: the shell holds presses on such a button, and another file is accepted then; the state is told by the text `Reading the file…` and the status line), the names `Custom` and `Picture`; decision 3: the error of a file also goes with another error of the window |
| `docs/emoji-icon.md` | decisions 1, 2 and 4 (the rows are a step) |
| `docs/tile-text-options.md`, `docs/tile-text-align.md` | the rows `On tile` and `Alignment` of the link windows (dimmed with a reason) |
| `docs/link-dialog-validation.md`, `docs/small-defects.md` decision 5 | the place of an error, when it goes, which step it opens |
| `docs/modal-overlay-design.md`, `docs/visual-language-font-glow.md` decision 8, `docs/visual-language-controls.md`, `docs/typography-copy.md` | nothing about the link windows remains there: rows, footer with two buttons, scroll to a row |
| `docs/tile-size-followups.md` decision 1 | the switch of sizes of the link windows has words only, no figures |
| `docs/window-shell.md` AS-WSH-23 | it ends for `Add link` and `Edit link`: they are no longer the same pixels as before that run |
| `docs/privacy.md` | a picture by address is loaded for the preview, before the link is saved |

Visual reference: private notes, `superpowers/mockups/2026-12-26-link-window-redesign/` (61 frames in `future/png/`, accepted), `superpowers/mockups/2026-12-26-link-window-questions/` (Q-65, Q-66; `Q-65-tabs-top.png` replaces the order of rows on the accepted frames of `Custom color`), `superpowers/mockups/2026-12-26-link-window-spec/` (the pair of tiles in two themes, on the real styles). Where a picture and this text differ, this text is right.

## Problem

The dialog has up to nine rows of equal weight. Two of them do nothing at 1×1 and do not say so. The tile that is being made is not shown. `Custom` and `Manual` make the card grow by up to 200 px, and the whole form scrolls in a low window.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-26 | Of three structures, A: the tile on a stage, two fields, three rows that open steps. All frames accepted ("Принимаю"). | decisions 1-8 |
| K2 | 2026-12-26 | What the chosen size cannot show is not hidden: it is dimmed and says why. Choosing a size does not change the height of the window. The tile is rebuilt on the stage as in `Size for all…` (420 ms). | decisions 2, 8 |
| K3 | 2026-12-26 | Texts of the interface are decided by the author of the spec. | Texts |
| K4 | 2026-12-21 | A click on the swatch opens Chrome's own colour window (`docs/manual-color.md` K2). The accepted frame of `Custom color` has no swatch; K5 settles it. | decision 7 |
| K5 | 2026-12-26 | Q-65: a square of the chosen colour at the left of the field opens Chrome's colour window. The switch of the formats stands above the row with the field: first the format is chosen, then the value is typed. Confirmed on `Q-65-tabs-top.png`. Not taken: a third button with a palette; no way in at all. | decision 7 |
| K6 | 2026-12-26 | Q-66: with `Picture` and no picture, `Add` opens the step `Icon` with an error and saves nothing. Not taken: a silent save with the letter on the tile. | decision 9 |
| K7 | 2026-12-26 | Q-58, Q-59, Q-60 of run №85: Escape on a step goes one level back; the top edge of the window stays; a step fades in within 120 ms. | decisions 2, 12 |

## Decisions

1. **The window.** Add link and Edit link are one window with the shell of `docs/window-shell.md`; `data-dialog` stays `add-link` and `edit-link`. Five screens:

   | Step (`data-step`) | Title | Opened from |
   |---|---|---|
   | `link` | `Add link` or `Edit link` | the grid |
   | `icon` | `Icon` | the row `Icon` |
   | `color` | `Color` | the row `Color` |
   | `custom-color` | `Custom color` | the row `Custom color` of the step `color` |
   | `size` | `Size and text` | the row `Size and text` |

   The first screen, from top to bottom: the stage, the field `Link`, the field `Name`, the group of three rows, and in the foot the button `Add` or `Save`. There is no `Cancel`: the close button takes its place. A step has no button of its own: Back returns with the choice kept.

   | Row | Value at its end |
   |---|---|
   | `Icon` | `Site`, `Letter`, `Emoji` or `Picture` |
   | `Color` | `None`; `Auto` or `Custom` after a circle of 16 px with the fill of the tile in the theme of the page. `Auto` that has no colour yet (decision 5) stands without a circle |
   | `Size and text` | the size: `1×1`, `1×2`, `2×1` or `2×2` |

2. **The stage** stands first on every screen, 176 px high, at the same distance from the top of the card, and does not blink when the screen changes (P5). The card itself moves up only when a higher step has no room under it, as the contract says (rule 7, K7); within a step it does not come down again, so a shorter choice of `Icon` moves nothing from under the pointer, and the place is worked out anew when the step changes. It shows the tile of the draft exactly as the grid would draw it: the same function draws it, with the real cell of the window (72, 64 or 56 px). The largest tile is 152 px, so 12 px stay above and below. It is hidden from assistive technology and takes no focus (the contract makes it `inert` and passes over it when it looks for the first control).
   - The name is drawn as it is typed; an empty one is drawn as the host, as it will be stored, and without an address that reads there is no line for it. The address is read 300 ms after the last key and at once on leaving the field: only then do the icon, the host and the `Auto` colour change.
   - While the address is empty or cannot be read, the tile has a globe (a new line icon of the set, `globe`) in the place of the site icon and no host. With `Letter` the first letter of a typed name is shown; without a name, the globe. `Emoji` with an empty field and `Picture` with nothing chosen are drawn by the same rule.
   - A site Chrome has no icon for shows the letter, by the rule of the grid.
   - Another size: 420 ms, as the contract says. Any other change is drawn at once.
   - A picture by address is requested from its host when the address field of the picture is left (or by Enter) and the address reads, not at each key. If it does not load, the letter is shown, as on the grid. Leaving the step, by Back or Escape too, is leaving the field.
   - The stage keeps its icon while what the icon is drawn from (the icon, the address, the emoji, the picture; for a letter the name) is unchanged: a name, a size or a colour asks for nothing and the icon does not blink. While a picture is on its way its cell is empty, as on the grid; `Add` and `Save` do not wait for it.

3. **The draft.** Everything typed or chosen in the window is one draft. Steps change only the draft; `Add` and `Save` write it once; with `Auto` a second write of the colour alone may follow, as today. The close button, Escape on the first screen and a press outside throw it away without a question, as `Cancel` does today; outside also from a step. *(Amended by `docs/movable-windows.md`: a press outside does nothing while there are unsaved changes, that is while `Save` or `Add` would store something else than the window opened with, or would refuse something that was put in, or while a picture file is being read.)*
   The size in the draft of Edit link is the size the grid shows the link at now, as today, also when the stored place is missing or not valid. Add link starts at 1×1.
   What is chosen and then replaced stays in the draft until the window closes: the emoji under another icon, the address of a picture under a file, an own colour under `None`. What is sent to the service does not change: only the fields of the chosen icon and colour, the alignment and the picture only when changed here.

4. **The step `Icon`.** Four choice tiles in a row, one radio group named `Icon`: `Site`, `Letter`, `Emoji`, `Picture`. Under them, for the chosen one:

   | Icon | Under the tiles |
   |---|---|
   | `Site` | a line of text |
   | `Letter` | a line of text |
   | `Emoji` | the field `Emoji` and its hint; the rules of the field are those of `docs/emoji-icon.md` decisions 3 and 4 |
   | `Picture`, nothing chosen | the field `Picture address`, the button `Choose file…`, the place of an error, the rules |
   | `Picture`, a file | the card (thumbnail, name of the file, `Remove picture`) and the sentence about this computer |
   | `Picture`, the file is not on this computer | the card with the letter, the explanation, `Choose file…` |

   Everything `docs/icon-upload.md` says about files stays: the limits, the texts, the latest read wins, the focus after a choice and after `Remove picture`. The sentence about this computer is shown with a file, not before one: the rules are what a person needs to choose. One exception: a link whose stored picture was removed in this window keeps the sentence with its end about other devices (`docs/icon-upload.md` K11), until `Save`. The focus stays on the choice tile; the next Tab goes into the field.
   - **An address of a picture that does not read** shows its error when the field is left; an empty field shows none until `Add`. The error comes between the field and `Choose file…` and moves that button down. So, when the field is left by a press of the pointer, the error waits for the end of that press: the button stays under the pointer and gets its click. If the press took the field away (another icon), no error is shown. A chosen file takes it away; a file window closed without a choice leaves it.
   - **A read is part of the draft, not of the step.** Back during a read does not stop it. Another icon and `Remove picture` do, and with them a waiting `Add` or `Save`. The text `Reading the file…` comes on `Choose file…` 300 ms after the choice, as before (`docs/icon-upload.md` K13); the step opened again during the read shows the button waiting in the same way.
   - A read that ends well after the step was left changes the tile and announces `Picture chosen: <name>`; the focus does not move.
   - A read that fails after the step was left shows its error on the screen that is open then, in the line for a result (the frame is in `Q-66-picture-empty.png`). The picture chosen before stays. `Icon` opened after that shows the error in its own place, under `Choose file…`.

5. **The step `Color`.** One group of rows, `None`, `Auto`, `Custom color`, and under it, when other links have own colours, the label `In your grid` and up to 8 squares in one line. The squares are a group of their own, whose name is that visible label, so a reader says `In your grid` before the value of a square.
   - Exactly one of them is marked: `None`, `Auto`, a square, or `Custom color`. An own colour that gives a tile the same fill as a square marks that square; any other own colour marks the row `Custom color`.
   - The rows and the squares are one choice (radio buttons with one `name`) in two named groups, `Color` and `In your grid`: one Tab stop, arrows move and choose through both. `Custom color` is an option that opens a step (P1): a press or Enter marks it and opens the step, an arrow or Space only marks it. So arrows never open a step. For a screen reader its name ends with `(Enter opens it)`, which the shell adds.
   - The mark is worked out when the step is shown (opened, or after Back), not while a person moves in it: `Custom color` reached by an arrow keeps its mark there even when its colour equals a square.
   - The line under `Auto` says where the colour comes from: `From the site's icon` (`Site`), `From the emoji`, `From the picture` (a file, also one that is not on this computer), `From the site's address` (`Letter`, a picture by address, which is never sampled, `Emoji` whose field holds no emoji, and `Picture` with nothing chosen).
   - The colour of `Auto` is worked out for the draft by the function that does it after a save today, so the stage shows it before the save. A link that opens on `Auto` shows its stored colour, and the colour is worked out again only when the address, the icon, the emoji or the picture changes; a link that opens on `None` or on an own colour has it worked out when `Auto` is chosen. While the draft draws the missing picture (`Picture`, the stored one, no new file, not removed), `Auto` is the stored colour whatever else changes, as it stays stored after the save today (`docs/icon-upload.md` decision 9). With another icon, after `Remove picture` or with a new file it is worked out as for any link. Until the answer the tile has the colour of the domain; only the answer for the latest draft counts. After the save the colour is read again and stored as today.
   - **`Auto` without an address.** With `Site` and with everything that takes its colour from the site's address the colour comes from the site, so while the address is empty or does not read there is none: the tile looks as with `None`, the row on the first screen says `Auto` without a circle, `Auto` stays marked. The colour comes with the address. An emoji and a file give their colour without an address; where they give none, the same holds.
   - A square shows the colour **as a tile gets it** in the theme of the page, not the bright one. The list and its order are those of `docs/manual-color.md` decision 7. Two colours that give the same fill in both themes are one square, the more used one; the same fill means the same hue and saturation, or no saturation in both (greys). Such colours are joined first and the first 8 squares are taken after that. A press on a square, by Space too, takes that colour, also when it is marked already.
   - Nothing here says that a colour is softened: the squares and the tile show it.

6. **Into `Custom color`.** Marking `Custom color`, with the step or without it, chooses an own colour at once, so the tile and the pair show what is being changed: the last own colour of this link if it has one, else the colour of `Auto` if that is on and there is one (the one on the tile now, also while an answer is awaited), else `#24292f`. Back keeps it. An own colour is the stored one and any that was typed, picked, chosen in Chrome's window or taken from a square here; the colour the window put in by this rule is not one, so passing `Custom color` by arrows leaves nothing behind: marked again, it is worked out again.

7. **The step `Custom color`.** From top to bottom: a pair of stages, the label `Color value`, the switch `HEX` / `RGB` / `HSL`, the row of the value, the line of a hint or an error (K5, `Q-65-tabs-top.png`).
   - **The pair** has the height of the stage and takes its place: the left half is the light theme, the right half the dark one, each with the tile of the draft at its own size, on the page colour of that theme. It is the same in both themes of the page. The two halves replace the band `Light` / `Dark`; they need no words.
   - **The label** `Color value` stands over the switch and names the field under it: it is the `label` of the field (`for`), a press on it puts the focus in the field, and a reader says `Color value` once, at the field. The switch has a name of its own, `Color format`, as today.
   - **The row of the value:** four parts stand side by side, 8 px between them, none inside another: a square of 40×40 px with the colour itself (radius 14, the edge of a field), which is the native `input type="color"` and opens Chrome's window; the field, which takes the rest of the width; Copy; the screen picker, 40×40 px each. Where Chrome has no `EyeDropper` its button is not there and the field is wider.
   - What the field reads, when a value takes effect, the last good colour, Copy, the picker and the dimming of the page during a pick: `docs/manual-color.md` decisions 2-5, except the room of a missing picker (above).
   - **The format** is `HEX` when the window opens and is kept while it is open, also over Back and another own colour. Each time the step opens, the field shows the colour in the chosen format, so the switch and the text never disagree. The only text not rewritten is one that does not read (below).
   - Under the row stands `Softened so the tile reads well in light and dark.` One of three errors takes its place: the value does not read, the pick failed, the copy failed. The rules of decision 8 of `docs/manual-color.md` stay, except where decision 9 speaks of the whole window.
   - **Back with a value that does not read** is allowed. The draft keeps the text; the tile and the row keep the last good colour. The step opened again shows the text with its error. `Add` and `Save` open the step (decision 9). `None`, `Auto` or a square drops the text.
   - **Leaving the step**, by Back, Escape or the way to the first screen of decision 10, ends what is under way there as the closing of the dialog did: an open picker closes, a late answer of the picker or of Copy shows and says nothing, and an error of either does not come back with the step.

8. **The step `Size and text`.** The switch of four sizes, in words only as on the accepted frames (the group is named `Size`, the names of the sizes are those of today); `On tile` with the chips `Name` and `Link`; `Alignment` with `Left`, `Center`, `Right`. All of them always stand there, so no choice changes the height of the window.

   | Size | Dimmed | At the end of the label |
   |---|---|---|
   | 1×1 | `Name`, `Link`, the whole `Alignment` | `Not on 1×1` at both labels |
   | 2×1 with `Name` on | `Link` | `No room for both on 2×1` |
   | 2×1 with `Name` off | nothing: the link stands in the place of the name (`docs/tile-text-options.md` decision 2) | nothing |
   | 1×2, 2×2 | nothing | nothing |

   A dimmed control is `disabled`: no press, no Tab stop. It shows and keeps the stored choice, which returns with a larger size; `Alignment` at 1×1 shows the stored choice too. The reason describes its group (`describeBy` of the contract), so a reader says it when the focus comes into the group; at 1×1 neither group has a stop, and the reason is met when the text of the window is read through.

9. **Errors.** There is one error in the window at a time: a new one takes the earlier one away. If the earlier one was the error of a colour value and it stands on the open screen, the last good colour comes back into the field (`docs/manual-color.md` decision 8). A value that does not read and was left with Back stays in the draft, and no other error touches it (decision 7).
   - `Add` and `Save` check the draft from top to bottom before the write: address, name, icon (emoji, address of the picture, no picture), colour. While a file is read the check is made twice: at once without the icon, so that nobody waits only to learn of a wrong address, and whole after the read. With a file chosen the address of the picture is not checked, as today. The first fault is shown and nothing is written. The messages are those of the service, which checks again.
   - The address of a picture is also checked when its field is left (decision 4). That error does not move the focus.
   - The address and the name: under the field, with the focus in it.
   - The icon and the colour: the window opens the step, for the colour both levels, with the error under the field and the focus in it. Back from there leads the usual way, and the focus goes to the row that leads to the step (P3).
   - **`Picture` with no address, no chosen file and no stored picture** (K6; a stored one that is not on this computer counts as a picture; one removed in this window does not): the step `Icon` opens with `Choose a file or enter a picture address` under the field. The same holds for a link that was stored so earlier.
   - A write that failed, and the limit of 200 links: above the button of the first screen (`screen.lines` stands in the foot), with the focus on the button. It stands 12 px under the rows and 16 px over the button (frames `ErrSave`, `ErrFull`); while the middle scrolls, 8 px under its edge (`LowError`). The window's own styles give both: the shell alone leaves 28 px above and none below.
   - **When an error goes:** the error of a field with the next change of that field, the value of a colour only when it reads again (`docs/manual-color.md` AS-MCL-04); the error of a field that another icon or colour takes away goes with it; the error of a write with any change of the draft; the error of a file with another choice of a file, `Remove picture` or another icon (`docs/icon-upload.md` decision 3), so that a name typed after it does not hide why there is no picture; any of them with the next `Add` or `Save`. So a text never speaks of something that is already changed.
   - An error the service gives for a field after all (another tab, a race) goes the same way as the check before the write.

10. **Writing.** From the press until the answer the button says `Adding…` or `Saving…` (marked as the contract marks a working button, from 200 ms on), and the whole window is held (`isBusy`): fields, rows, the close button, Escape and a press outside do nothing. What a person sees is what is written.
    **The look while it writes** is that of the accepted frames `Busy` and `EditBusy`: together with the button, from 200 ms on, the stage, both fields and the rows are dimmed (`--control-disabled-opacity`, the value of the button), and a turning ring of 16 px stands before the text of the button. The title and the close button are not dimmed. The wait cursor stands over the whole window: the window marks its card with `aria-busy="true"` for the time of the write, and the contract's own rule for that mark covers rows, choice tiles and fields too. With reduced motion the ring stands still. A write that ends within 200 ms changes nothing in the look.
    **Waiting for a file** is not writing: the button says `Reading the file…` (P6), the text is announced, fields and rows work and are not dimmed, only the button is, with the same ring (the frame `EditWait`) and the wait cursor over it alone; the draft as it is at the end of the read is checked and saved. If a step is open at that moment, the window goes back to the first screen first, where the button and an error of the write are. A read that fails cancels the waiting `Add` or `Save` and shows its error; nothing is written. Closing the window cancels both. More presses of the button do nothing.

11. **After the write** nothing changes: `Link added` or `Link saved` is announced, the new tile comes into view, the focus goes where it goes today. A link deleted in another tab closes the window with `This link was deleted in another tab.` on the grid.

12. **Keyboard.**
    - The focus at the opening is in `Link`, in Edit link too, as today.
    - Enter in `Link` or `Name` is `Add` or `Save`. In a field of a step it settles the value and goes one level back, or shows the error of the value and stays; an empty `Emoji` or `Picture address` is no error there (decision 4), it waits for `Add`; an empty `Color value` is one, as today. On a radio button it does nothing, except on `Custom color`, which it opens.
    - Escape on a step goes one level back, on the first screen it closes (K7). An open screen picker or Chrome's colour window takes the first Escape, as today.
    - Going into a step puts the focus on the marked choice of `Icon` and `Color` (on `Custom color` when that is marked), on the field in `Custom color`, on the marked size in `Size and text`. Back puts it on the row that opened the step.

13. **Narrow and low windows.** The contract gives the card: up to 360 px wide, the middle scrolls between the head and the button, and where the middle would be lower than 7.5rem the whole card scrolls (rule 6). Choice tiles stay four in a row at 320 px; with a large text a row has fewer where the names do not fit, as in the picture choice of `Appearance` (P7); squares stay 8 in a line and get smaller (25 px at 320 px). An error is brought into view when it is shown; where it does not fit together with the control in focus, the control stays whole (the rule of the contract for its own line, the same here for the errors under fields). After a change of the size of the page the control in focus stays in view if it was in view before.

**Ruling** (chosen by the author, not said by Kier):
- R1. The checks go from top to bottom; until now the colour was checked first. Cost if wrong: the order of the checks.
- R2. On 2×1 the accepted frame dims `Link` always. That would be untrue with `Name` off, where the link is drawn. For the same reason its text, `Link only on tiles 2 high`, is replaced: with `Name` off the link is there on 2×1. Cost if wrong: one condition and one text.
- R3. `Custom color` is a radio button that opens its step only by a press or Enter: with arrows a person must be able to pass it without falling into a step. Passing it changes the colour of the draft, as passing `None` does. Cost if wrong: one option.
- R4. The pair shows the tile at its own size, as the stage does, not always 1×1 as on the frame. At 2×2 it leaves 4 px at the sides of a half (3 px at 320 px). Cost if wrong: one argument.
- R5. A read outlives its step. The contract leaves this to the caller (rule 5); a cloud file can take many seconds, and waiting for it on the step would make the step a dead end.
- R6. Two new files, `src/linkDraft.js` (the draft, its checks, what is sent; no DOM) and `src/linkWindow.js` (the steps), instead of about 700 lines in `src/newtab.js`: the draft can be tested without a page, and the neighbour run №86 changes `newtab.js` too.

## What the shell must give

Taken as published: `createWindowShell` with two levels, `createTileStage`, `createWindowField`, `createRowGroup`, `createRowChoice`, `createPictureChoice` (`look: "icon"`), `createWindowButton`, `screen.lines`, `screen.fail`, `screen.busy`, `isBusy`. What this window asked for:

| # | Needed | How it is done |
|---|---|---|
| P1 | In the group of `Color`, a row that opens a step and can carry the check mark, and one radio group together with the squares | given: an option of `createRowChoice` with `open`, `value: null`, and squares with the same radio `name` |
| P2 | One label over a switch and a row of a square, a field and two buttons | here: the row and its field are a part of this run, in the look of the shared field, with that one label |
| P3 | After `Add` has opened a step with an error, Back leads to the row, not to `Add` | given: `open(step, { from })`, two in a row for `Custom color` |
| P4 | While the link is written, nothing in the window can be changed | given: rule 5, typing included |
| P5 | The stage does not fade with the rest of a step | given: `data-still` on the stage; the pair of `Custom color` has it too |
| P6 | A button that tells of work while the other controls go on working: the wait for a file | given: `busy(button, text, { hold: false })` |
| P7 | Choice tiles with icons whose names fit with a large text | given: `look: "icon"` puts up to four in a row, fewer when a large font does not let the names fit; the gap is 8 px, down to 4 px with a large text, always 8 px in forced colors. Measured on the code: with the usual text four in a row down to a window of 320 px; with a text of 24 px four in a card of 360 px (in forced colors three and one there, for the gap of 8 px), three and one below in windows of 360 and 320 px; with 32 px three and one in a card of 360 px, two and two in a window of 320 px |

Its own parts of this run: the draft, the squares, the pair, the dimmed controls with a reason, the card of a picture, the look of the window while it writes and the ring in the button (own styles over the contract; tried on its code). `src/windows.css` is not changed; `src/windowShell.js` gets one rule for every window (see "Non-goals").

**The pair on the real styles** (measured, `superpowers/mockups/2026-12-26-link-window-spec/`): the tokens of a theme live on `:root`, and a token made of others is already computed there, so a half needs its own copy of what a link tile reads. That is 12 tokens for each theme (`--color-bg`, `--color-surface-tile`, `--color-text`, `--color-text-muted`, `--shadow-tile`, `--tile-shade`, `--page-glow-strength`, `--letter-fill`, `--tile-fill-lightness`, `--tile-fill-saturation`, `--chip-fill-lightness`, `--chip-fill-saturation`) and three made of them (`--text`, `--color-text-on-fill`, `--stage-image`). With them the fill, the shadow, the text, the host and the letter circle of the tile equal those of the grid in that theme in all 64 cases tried: windows 1280, 600, 360 and 320 px, both themes of the page, four sizes, with and without a colour. They replace the six `--sample-*` tokens.

## Texts

Quotes and apostrophes are straight, as in the product. "New" is a text the product does not have today. Texts of files, emoji, colour values and of the service that are not listed stay word for word.

| Where | Text | New |
|---|---|---|
| Titles | `Add link`, `Edit link` | no |
| Titles and rows | `Icon`, `Color`, `Size and text`, `Custom color` | the last two |
| Name of the group of rows (announced) | `Tile` | yes |
| Fields | `Link`, `Name`; placeholders `https://example.com`, `Optional`, in Edit link the host | no |
| Values | `Site`, `Letter`, `Emoji`, `None`, `Auto`, the sizes | no |
| Values | `Picture`, `Custom` | as values |
| Under `Site` | `The site's own icon. If it has none, the first letter of the name.` | yes |
| Under `Letter` | `The first letter of the name.` | yes |
| Field of a picture | `Picture address`; placeholder `https://example.com/icon` | the label |
| Under `Auto` | `From the site's icon`, `From the emoji`, `From the picture`, `From the site's address` | yes |
| Squares: visible label, which names their group; name of each | `In your grid`; its HEX value | the label (was `Colors in your grid`, only announced) |
| Hint of the colour | `Softened so the tile reads well in light and dark.` | no |
| Reasons | `Not on 1×1`, `No room for both on 2×1` | yes |
| End of the name of `Custom color` in the step `Color` (announced, from the shell) | `(Enter opens it)` | yes |
| Button | `Add`, `Save`, `Adding…`, `Saving…`, `Reading the file…` | the two with "ing" for writing |
| `Picture` without a picture, an error under the field | `Choose a file or enter a picture address` | yes |
| Name of the square in `Custom color` | `Open the color window` | yes |

Gone from the link windows: `Cancel`, `Custom`, `Manual`, `Manual color`, `Light`, `Dark`.

## States of failure and emptiness

| State | What a person sees |
|---|---|
| Add link just opened | a 1×1 tile with a globe on the stage, the cursor in `Link` |
| Empty or wrong address, `Add` pressed | the message under `Link`, the focus in it; the globe on the stage |
| The site has no icon, or is unknown to Chrome | the letter on the stage; with `Auto` the colour of the domain |
| `Auto` and no address that reads | as with `None`: no colour on the tile, `Auto` without a circle in the row |
| Name too long | the message under `Name` |
| `Emoji` chosen, the field empty | the letter on the stage, the globe while there is neither a name nor an address; `Add` opens `Icon` with `Enter an emoji` |
| `Picture` chosen, nothing given | the letter on the stage, the globe while there is neither a name nor an address; `Add` opens `Icon` with `Choose a file or enter a picture address` |
| The address of a picture is wrong or its host does not answer | wrong: the message under the field on leaving it (after the end of the press that left it) and on `Add`; no answer: the letter, no message, as on the grid |
| A file does not fit | the message under `Choose file…`; after Back, on the open screen |
| A file is read for long | `Reading the file…` on `Choose file…`, and on `Add` once it is pressed |
| The picture is not on this computer | the letter on the stage, the explanation in the step |
| No own colours in the grid | no label and no squares |
| A colour that does not read | the last good colour on the tiles; the error in the step; `Add` opens it |
| Chrome has no `EyeDropper` | the button of the picker is not there, the field is wider |
| A pick or a copy failed | the message under the row of the value; the buttons stay |
| 200 links, or a write that failed | the message above the button; the window stays with everything in it |
| The link was deleted in another tab | the window closes, the message is on the grid |

## Controls

Tab goes through the window in the order of the contract: the head, the body from top to bottom, the foot. First screen: Close, Link, Name, Icon, Color, Size and text, Add or Save. A step: Back, Close, then its controls; a radio group is one stop. In `Custom color`: Back, Close, the switch, the square, the field, Copy, the picker. Shift+Tab goes the same way back, and the ends meet. *(Amended by `docs/movable-windows.md`: `Move window` is one stop before `Close`, on every screen; in the wide look the right head row is the arrow back, `Move window`, `Close`.)*

| Control | Name | Target |
|---|---|---|
| Rows | the text and the value, for example `Color Auto` | the whole row, from 48 px high |
| Row `Custom color` of the step `Color` | `Custom color (Enter opens it)`, a radio button of the group `Color` | the whole row, from 48 px high |
| Choice tiles | `Site`, `Letter`, `Emoji`, `Picture` in the group `Icon` | a quarter of the row × 76 px; 56 px wide at 320 px |
| Square | its HEX value in the group `In your grid` | 34×34 px in a card of 360 px, 25×25 px at 320 px, 6 px between |
| Square of Chrome's window | `Open the color window` | 40×40 px, at the left of the field |
| Copy, picker | `Copy color`, `Pick a color from the screen` | 40×40 px |
| Sizes, alignment, `HEX` / `RGB` / `HSL` | as today | the switch 40 px high, an option in it 38 px |
| Chips | as today | 40 px high |

Focus rings, edges and forced colors of the shared parts are those of the contract: the main button takes only the ring, Back and Close take the ring and a fill, a chosen choice tile has a second line in forced colors. Parts of this run: a square has a 1 px edge (`--border-control`), a 2 px edge in the text colour and a check mark when it is marked, the ring outside with a gap of 2 px; in forced colors squares and halves keep their colours and take edges and rings from the system. Needed contrast: edges, marks and rings 3:1, text 4.5:1. A check mark on a square is measured on the lightest and the darkest fill of both themes.

## Acceptance scenarios

All by E2E `dg-122-link-window.mjs` (group = the number of the scenario) unless the line says otherwise. Windows are 1280×800 unless given.

### AS-LNW-01 The first screen
- Given: a grid with links.
- When: Add link opens; then Edit link of a link `GitHub`, `Letter`, an own colour, 2×1.
- Then: from top to bottom stage, `Link`, `Name`, the rows `Icon`, `Color`, `Size and text`, one button; no `Cancel`. The values are `Site`, `None`, `1×1`; then `Letter`, a circle and `Custom`, `2×1`. The circle has the fill of the tile. A link without a valid stored place opens with the size the grid shows it at. The focus is in `Link`. The card does not scroll.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-02 The stage shows the tile that will be on the grid
- Given: for each size and each icon, with and without a colour, light and dark, cells of 72, 64 and 56 px.
- When: the draft is set in Add link, the stage is read, then the link is added.
- Then: the tile on the stage and the tile on the grid have the same size, fill, icon box, text lines, alignment and shadow; its centre is the centre of the stage (±0.5 px); the stage is 176 px high on every screen and its distance from the top of the card does not change when a step opens.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-03 The tile follows typing
- Given: Add link, the icon service answers for `a.example` and gives the default globe for `b.example`.
- When: `a.exam` and then `ple` is typed with 100 ms between keys; a name is typed; the address becomes `b.example`; then `my site`; then empty.
- Then: no request for a part of the address typed without a pause; the icon of `a.example` after the pause; the name at once; the letter for `b.example`; the globe for the last two. With the icon of `a.example`, and with a file, the icon on the stage is the same element after a name, a size and a colour. At 2×1 with `a.example` the name is erased: the host stands in its place. No request leaves the extension.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-04 Steps change only the draft
- Given: Edit link of a stored link; writes are counted.
- When: icon, colour, size, chips and alignment are changed in their steps, with Back after each; then the window is closed by the close button; the same again with Escape and with a press outside, once from a step.
- Then: rows and stage show each choice after Back; nothing is written; opened again, the window shows the stored link. After every way of closing the focus is where it is today: on the tile that opened the window, or on `Add`. *(Amended by `docs/movable-windows.md`: the press outside, after these changes, does nothing; the close button and Escape close as here.)*
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-05 One write for everything
- Given: Add link and Edit link.
- When: every step is changed, then `Add`; the same with `Save`.
- Then: one write of the draft (with `Auto` one more may follow, of the colour alone); the stored fields are the ones chosen, `iconMode` and `backgroundColorSource` with the values of today; announced `Link added` / `Link saved`; the focus is where it is today.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-06 Icon: site and letter
- When: the step opens; `Letter`, then `Site` is chosen, by mouse and by arrows.
- Then: four tiles in one row of equal width (±0.5 px), the marked one with an edge of 2 px; the text under them changes; the stage changes; the focus stays on the choice.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-07 Icon: emoji
- When: `Emoji` is chosen, 🚀 is typed, then 🎧; Back; `Letter`; `Emoji` again; Enter in an empty field, then with "A"; `Add` with an empty field; with "A".
- Then: one emoji in the field; the stage shows it; 🎧 is there after the return; Enter goes back from the empty field and shows the error for "A"; both presses of `Add` open the step with `Enter an emoji` under the field, the focus in it, described by the error and the hint; nothing is written.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-08 Icon: a picture by address
- Given: a local server that counts requests for the picture.
- When: the address is typed key by key; the field is left; Back; `Add`. Again with a wrong address, and with one that answers 404.
- Then: no request while typing, one after leaving; the picture is on the stage before the save; the wrong address shows `Enter a valid image URL` under the field, and `Add` opens the step with it; 404 shows the letter and saves. With the wrong address still in the field one press of the mouse on `Choose file…` opens the file window: while the button is down it does not move, after the press the error stands under the field; closing the file window leaves the error, choosing a file takes it away. The same press on `Letter` shows no error. After the 404 a name is typed: no new request.
- And: the server answers after 5 s. A name is typed and the size changed meanwhile: one request from the window, an empty cell, then the picture on the stage. The address left by Escape is requested like one left by Back. `Add` before the answer saves at once.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-09 Icon: a file
- Given: a PNG, a file of 11 MB, a blank SVG; a stored picture; a mark without its picture.
- When: each is chosen; `Remove picture`; Edit link of the two links opens.
- Then: card, thumbnail, texts and focus as in `docs/icon-upload.md`; the stage shows the picture before the save; the wrong ones give their error under the button and keep the earlier picture; the missing one shows the letter, `Not on this computer` and the explanation, and saving without touching it keeps the mark.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-10 A read outlives its step
- Given: a read held by the test.
- When: Back, then the read ends well; again with a bad end, on the first screen and on `Color`; again with `Add` pressed during the read, then with `Letter` chosen during it, then with the window closed.
- Then: the tile changes and `Picture chosen: <name>` is announced, the focus does not move; the error is on the open screen; `Add` says `Reading the file…`, fields work and nothing but the button is dimmed, and the draft at the end of the read is saved once, from a step after a return to the first screen; with a bad end nothing is saved and the button is `Add` again; `Letter` and closing write nothing and say nothing. The step opened again during the read has the button waiting; the error of a read that ended on the first screen stays while a name is typed there, and is under `Choose file…` when `Icon` opens. `Add` during a read with a wrong address shows the error of the address at once, the read goes on, and nothing is saved when it ends.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-11 `Picture` without a picture
- Given: `Picture` chosen, no address, no file; in Add link and after `Remove picture` in Edit link.
- When: `Add` / `Save`.
- Then: the step `Icon` opens with `Choose a file or enter a picture address` under the field and the focus in it; nothing is written. An address or a file takes the error away.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-12 Color: one mark
- Given: a grid with own colours on three other links, two of them giving the same fill; a second grid with ten own colours, among them, within the first eight by the order of `docs/manual-color.md` decision 7, the greys `#808080` and `#808285`.
- When: `None`, `Auto`, a square and `Custom color` with another value are chosen in turn; the value of a square is typed in `Custom color`.
- Then: one mark each time, on the thing chosen; the typed value of a square marks the square; two squares are shown, in the second grid 8, one for both greys; a square has the fill of a tile (exact colour, light and dark); arrows go over `None`, `Auto`, `Custom color` and the squares and open nothing, and `Custom color` keeps the mark while it has the focus; Enter and a press on it open the step; its name ends with `(Enter opens it)`, those of `None` and `Auto` do not; without own colours in the grid there is no label; the group of the rows is named `Color`, that of the squares `In your grid`, and one Tab stop leads into both.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-13 Color: Auto before the save
- Given: icons of one strong colour for `a.example` and another for `b.example`.
- When: `Auto` with `Site`, `Letter`, `Emoji`, a file and a picture by address; the address changes from `a.example` to `b.example` with the first answer held back; Edit link of a stored `Auto` link opens; `Auto` with `Site` and an empty address, then with one that does not read, then with a good one.
- Then: the line under `Auto` is the one of decision 5; the stage has the colour that is stored after the save; the late answer changes nothing; the stored link opens with its stored colour and asks for no icon colour; a stored `Auto` link whose picture is not on this computer keeps its stored colour, and after `Site` has the colour that is stored after the save; without an address that reads the tile has the look of `None` and the row says `Auto` without a circle, the good address brings the colour to both.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-14 Into Custom color and back
- When: the step is opened from `None`, from `Auto`, from `Auto` without an address, from a square and with an earlier own colour; Back at once. In another window, for a link with an address: the step is opened from `None`, Back, `Auto` is chosen, and the step is opened again.
- Then: the colour is the one of decision 6, already on the tiles; after Back the row `Custom color` (or the equal square) is marked and the first screen shows `Custom`. The second time the colour is the one of `Auto`, not `#24292f`.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-15 The pair
- Given: both themes of the page; the four sizes; windows 1280, 360 and 320 px.
- Then: the halves are equal in width; the tile of each has the fill, text and shadow of a tile of the grid in that theme; it is whole, with at least 3 px at its sides; the two halves are the same pixels in both themes of the page.
- Verified by: E2E `dg-122-link-window.mjs`, unit test (the tokens of the halves equal those of the themes)

### AS-LNW-16 The value of a colour
- When: values are typed, pasted, copied and picked as in `docs/manual-color.md` AS-MCL-03, 04, 07 to 10, 13, 17 and 19, and of AS-MCL-05: a good value is typed, a square is chosen, the marked one is pressed, the format is changed. Where those differ from this spec, this spec holds: without `EyeDropper` the field is wider, not the switch; Escape goes one level back; the close button stands for `Cancel`; names and groups are those of "Controls" here; the pair stands for the preview, the squares of the step `Color` for the circles, their mark is read after Back; `Save` is pressed on the first screen. Then the square at the left of the field is pressed; the words `Color value` are pressed; the format is changed to `HSL`; Back, a square, and the step again; the window is closed and opened again.
- Then: as there; the error stands in the place of the hint and nothing above it moves; the longest value `hsl(220, 100%, 100%)` is whole in a card of 360 px (a window of 392 px and wider); Chrome's window opens from the square; the switch stands between the label and the field; the press on the words puts the focus in the field, whose name is `Color value`, and the group of the switch is `Color format`; the step opened again has `HSL` marked and the colour of the square in HSL in the field; the window opened again starts with `HEX`. Back before the answer of Copy or of the picker: nothing changes, nothing is said, and the step opened again has no error.
- Verified by: E2E `dg-122-link-window.mjs`; Chrome's own window by design review only (it is not a part of the page)

### AS-LNW-17 A colour that does not read
- Given: another link with an own colour.
- When: `blue-ish` is typed; Back; Back; `Add`; Back; the step again; Back; a square; Back; `Add`.
- Then: the tile keeps the last good colour; `Add` opens `Custom color` with the text, the error and the focus in the field; Back leads to `Color` with the focus on `Custom color`, after the last Back the focus is on the row `Color`; the step opened again shows the text with its error; the square takes both away and `Add` saves.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-18 Size and text
- When: each size is chosen, `Name` and `Link` are switched, the alignment is changed.
- Then: dimmed controls and reasons are those of the table in decision 8, also 2×1 with `Name` off; the group `On tile` is described by its reason, at 1×1 `Alignment` too, and by nothing when nothing is dimmed; dimmed ones are not Tab stops and do not answer; the height of the card is the same for every choice (±0.5 px); the tile moves for 420 ms, with reduced motion at once; a choice kept at 1×1 is back at 2×2 and is stored.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-19 Faults in order
- Given: Add link with an empty address, a name of 101 characters, an empty emoji and a colour that does not read.
- When: `Add` is pressed, the shown fault is mended, `Add` again, until it saves.
- Then: address, name, emoji, colour in this order, one error in the window each time; each goes as decision 9 says, the one of the colour when the value reads again; nothing is written before the last press.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-20 A write that fails
- Given: sync refuses the write; then the grid has 200 links.
- Then: the message is above the button and in view, the focus on the button, the draft whole; a change in a field and a change in a step each take it away; the next press writes once.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-21 The window is held while it writes
- Given: a write held by the test.
- When: typing, a press on a row, Close, Escape, a press outside, a second `Add`, a double click on `Add`.
- Then: nothing changes; `Adding…` from 200 ms on, `aria-busy`; from the same moment the stage, the fields and the rows are dimmed as much as the button, which has a ring, and the close button is not dimmed; the cursor is `wait` over every control of the window; before it, and with a write of less than 200 ms, nothing is dimmed; after a failed write everything is as before; with reduced motion the ring stands still; one link is written, with the values of the press.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-22 The link is gone
- Given: Edit link, on the first screen and on a step; the link is deleted in another tab.
- When: `Save` is pressed (from the step: after Back).
- Then: the window closes, the message is on the grid, the focus on a neighbour; nothing is written.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-23 Keyboard only
- When: a link is added with all steps by keyboard; the full circle of Tab and of Shift+Tab is walked on every screen, from the first and from the last stop, for every marked choice of `Icon` and `Color`, for the four sizes with `Name` on and off, for the three alignments and for `HEX`, `RGB` and `HSL`.
- Then: the stops are those of "Controls" and dimmed ones are left out; every stop has a name and a ring of 3:1; those listed in "Controls" have the name and the size given there (±0.5 px; for rows, not less); Enter and Escape do what decision 12 says; the picker takes the first Escape; a held Escape closes one level.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-24 Narrow, low, large text
- Given: windows 500×800, 320×800, 1280×600, 320×560; text of 24 px; every screen, `Picture` with a file as the highest one.
- Then: nothing is cut at the sides and nothing scrolls sideways; head and button stay in view while the middle is at least 7.5rem high; a shown error is in view, or the control in focus is whole where both do not fit; the error of `Custom color` is not under the foot; between the error of a write and the button there are 16 px (±0.5), above it 12 px (±0.5) to the rows when the middle does not scroll and 8 px (±0.5) to the edge of the middle when it does; the names of the choice tiles are whole inside their edges, in as many rows as P7 gives (in forced colors a text of 24 px gives three and one in a card of 360 px too); at 1280×600 the top edge of the card is 16 px from the page on every screen, and a change between `Picture` with a file and `Letter` on the step `Icon` leaves the top edge and the choice tiles at their pixels; in the window of 500 px (a card of 360 px) the colour field shows the longest value whole with the usual text.
- And: the window open at 1280 px is narrowed to 360 px and widened again, on the first screen and on `Custom color`: the tiles have the size of the grid's cell each time, and the draft is as it was.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-25 Contrast and forced colors
- Then: the pairs of "Controls" reach their numbers in both themes and with `prefers-contrast: more`; in forced colors every edge, mark and ring is there and the squares keep their colours.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-26 Large data and fast hands
- Given: 199 links with own colours; an address of 2000 characters and a name of 100.
- When: the window opens; rows are pressed twice fast; Back is pressed twice fast.
- Then: 8 squares; the fields and the tile cut long text as today; one step opens, one level goes back.
- Verified by: E2E `dg-122-link-window.mjs`

### AS-LNW-27 `Edit weather` and the other dialogs stay
- Then: `Edit weather`, the confirmations and `Size for all…` have the same pixels as before this run.
- Verified by: E2E `dg-122-link-window.mjs` (against a base without this run; skipped once the base has it), the old scenarios of `Edit weather`

First run: the first-run window does not use these steps; not covered here.

## Affected earlier scenarios

At least 52 of 121 files of the private E2E set (listed by reading them, not by a run; the list by file is in the plan): 21 need another way to a control, to the close button or to the error of the window (in one of them, `dg-04`, two expectations of the look change too), 30 check the old look and are rewritten or lose groups, and `dg-120` loses two windows from one group. Rules that stay (files, emoji, values of a colour, validation, one write) keep their checks through a new helper that opens a step. Checks of things that are gone (rows and labels at the side, the footer with two equal buttons, the scroll to a row, the band `Light` / `Dark`, `Cancel` in these two windows) are removed where no other dialog has them. `dg-120` (run №85) compares Add link and Edit link with the base pixel by pixel (AS-WSH-23): these two leave that check.

## Review focus

- **Scenarios and states:** the draft across steps: an unread colour, a read that ends elsewhere, `Add` during a read, an error that opens two levels; the one mark in `Color`.
- **Look and layout:** the stage must not move or blink between screens; 2×2 in the pair at 360 and 320 px; the height of `Size and text` and of `Picture` with a file; the squares: neighbours must differ.
- **Accessibility and texts:** `Custom color` as an option that opens a step, and a mark that moves to a square after Back; reasons of dimmed controls; focus after Back from a step that `Add` opened; what is said when a file fails on another screen.
- **System:** no request leaves the extension before the address of a picture is left; `Edit weather` unchanged.

## Accepted exceptions

1. After `Add` or `Save` with `Auto` the tile on the grid may have the colour of the domain for a moment, then the one the stage showed: the write is as today.
2. A shadow of a 2×2 tile is cut by the edge of its half in the pair.
3. The bright colour of a square is not shown, only its HEX for assistive technology: the tile never has the bright one.
4. Closing throws the draft away without a question, also after many changes and by a press outside the window, as today. *(Amended by `docs/movable-windows.md`: not by a press outside: with unsaved changes it does nothing; the close button and Escape still throw them away without a question.)*
5. Two squares can look alike in one theme if they differ in the other.
6. In a window narrower than about 380 px the longest RGB and HSL values are cut: at 360 px the field `Color value` has about 118 px for its text, `hsl(220, 100%, 100%)` needs 137 px. In a window of 320 px the field `Color value` has about 78 px for its text: every HEX value is whole (up to 65 px), a long RGB or HSL value is cut and scrolls in the field, more than today (the room there is 124 px now); with a text of 24 px a HEX value is whole there too, with one of 32 px it is cut. Copy takes all of it.
7. With a text of 26 px and larger in a window of 320 px, and of 32 px in one of 360 px, the names `Custom color` and `Size and text` take two lines in the head, so the stage of these steps stands lower than on the others (52 px at 32 px). Up to 24 px, the largest size in the list of Chrome, it stands in one place. *(Amended by `docs/movable-windows.md`: the handle takes 36 px of the head, so the names wrap sooner: in a window of 320 px both from 21 px, in one of 360 px `Custom color` from 26 px and `Size and text` from 27 px. At 24 px, the largest size in the list of Chrome, the stage of these steps in a window of 320 px now stands 39 px lower than on the others.)*
8. For 300 ms after the window has closed, in any way, a click on the page does nothing, also a meant one on another control: it may be the second one of a double click on what closed the window (`docs/onboarding-wizard-polish.md` decision 1, as after the first run, the city window and `Settings`). Before this run the page took clicks at once after `Add link` and `Edit link`. The keyboard is not held back, nor is a drag of a tile.

## Non-goals

- `Edit weather` (its own run), the confirmations, `Size for all…`, the Add menu, the city window.
- New fields of a link, a colour panel of our own, a history of colours, an editor of pictures.
- A question before closing; a draft that is kept after closing.
- The write of the `Auto` colour together with the link.
- Changes of `src/windows.css`, and of `src/windowShell.js` beyond one rule for every window: an error that was in sight stays in sight after a resize (`docs/window-shell.md`, rule 6).

## Documents that change with the code

`docs/privacy.md` (the preview of a picture by address), `docs/design-system.md` and the sample page (the parts of this window; the band and the circles go), `docs/architecture.md` (two files), `CHANGELOG.md`, `store/screenshots/3-edit-link.png` (it shows this window), the private reference files `grid-dom.md` and `link-validation.md`.

## Changes after the review of 2026-12-27

Reconciliation with run №84 and the review of stage 1. By finding: I1 (AS-LNW-24), I2 (decision 2, AS-LNW-03 and 08), I3 (decision 5, AS-LNW-13), m1 to m8 (decisions 2, 4, 5, 6 and 9, AS-LNW-10, 12, 16 and 17, "Amends", accepted exception 1); from the reconciliation: AS-LNW-27, the order of joining and cutting the squares, `docs/window-shell.md` in "Amends". From the second review: N1 and N7 (decision 9), N2 to N6 (AS-LNW-03, 10, 12, 16 and 24). From the lens of the spec gate: L0-01 (decision 8, R2), L0-02 (AS-LNW-16, "Amends"), L0-03 to L0-07, L0-09, L0-10 (decisions 2, 5, 6, 7, 8 and 12, "States", AS-LNW-04, 07, 14, 16, 19, 21, 23 and 24). From the second round: N8 to N11, L0-11 and L0-12 (decisions 5 and 6, "Controls", AS-LNW-14, 23 and 24).
