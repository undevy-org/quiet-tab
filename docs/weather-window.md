# Weather window: Edit weather with a live tile

## Status

`implemented` 2026-12-28 (run №88)

> **Amended by `docs/wide-windows.md`** (run 91): in the wide look the card is wider than 360 px and the stage (decision 10) is the left column.

> **Amended by `docs/movable-windows.md`** (run 90): `Edit weather` can be moved aside; a press outside does nothing while there are unsaved changes (decision 7, AS-WTW-08); one more stop of Tab ("Controls").

Run №88 (`weather-window`), idea 20. `Edit weather` gets the look and the structure that Kier accepted on 2026-12-26: a stage with the real tile, three switches under it, one button, and a line that names the city. It is the last window with rows and labels at the side; `Add link` and `Edit link` are run №87.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change: the fields stay `grid.w`, `grid.h`, `textAlign` and `showCity`, with the values of today.

**Built on** three runs that are on `main` (`f114755`), read there together with their code:

- `docs/window-shell.md` (№85): the shell, the stage, the button.
- `docs/first-run-city.md` (№86), decision 7: the city is changed in the settings only, and `Edit weather` has the line about the city in place of the row `City`.
- `docs/link-window.md` (№87), decisions 8, 9 and 10: dimmed controls with a reason, the place of an error of a write, the look while a window writes. This window takes the same parts and the same rules.

Amends, in the look, the place and the names of the controls; the rules of values and storage stay where they are:

| Spec | What changes |
|---|---|
| `docs/tile-text-options.md` | decision 5 and AS-TTO-12, only for the window: the row `City label` is `City name`, dimmed where the tile cannot show it (Ruling 8, the words `City label`, ends with K1); `Save` no longer waits for a change |
| `docs/tile-text-align.md` | decision 3 and K7, only for `Edit weather`: the row at the side is a switch under its label, dimmed at 1×1 and without a city |
| `docs/first-run-city.md` | decision 7: the words of the line stay, its place is under the button, in the middle of the line |
| `docs/window-shell.md`, `docs/link-window.md` | AS-WSH-23 and AS-LNW-27 end for `Edit weather` |
| `docs/link-window.md`, `docs/first-run-city.md` | not the look: after a refused write in a low window `Save`, `Add` and a pressed `Finish` are whole in view at once, as `Save` here; `Finish` started by Escape or the backdrop leaves the focus and the view where they were |
| any other spec that describes this window | its look there ends with this one: rows and labels at the side, the footer with `Cancel`, the shapes of the sizes, the place of the title |
| `docs/modal-overlay-design.md`, `docs/visual-language-controls.md`, `docs/typography-copy.md` | nothing about `Edit weather` remains there: rows, footer with two buttons |

Visual reference: private notes, `superpowers/mockups/2026-12-26-weather-window-redesign/` (27 frames in `future/png/`, accepted) and `superpowers/mockups/2026-12-26-weather-window-spec/` (the same window on the real styles and the real shell, with measurements). Where a picture and this text differ, this text is right.

## Problem

The window is a form: a line about the city and three rows of equal weight, with the labels at the side. The tile that is being changed is not shown. `City label` does nothing on a tile 1 high and `Alignment` nothing at 1×1, and neither says so.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-26 | The window as on the 27 frames: accepted ("Принимаю"). | decisions 1-8 |
| K2 | 2026-12-26 | The city is changed in the settings only. | decision 6 |
| K3 | 2026-12-26 | The tile on the stage is rebuilt with the animation of `Size for all…`. | decision 2 |
| K4 | 2026-12-26 | `City name` is a switch `Shown` / `Hidden` with an eye. Not taken: one wide button with an eye; a checkbox. | decision 5 |
| K5 | 2026-12-26 | What the chosen size cannot show is not hidden: it is dimmed and says why. Choosing a size does not change the height of the window. The same as in `Size and text` of a link. | decision 4 |
| K6 | 2026-12-26 | Texts of the interface are decided by the author of the spec. | Texts |
| K7 | 2026-12-27 | Q-75: without a city `Alignment` is dimmed with `No city yet` at every size over 1×1, because the tile `Set a city` has no alignment; the value is kept. Not taken: the row works, as on the accepted frame `NoCity22`. | decision 4 |
| K8 | 2026-12-27 | Q-76: while the window writes, the stage is dimmed with the switches, as in the link window. Not taken: the stage stays bright, as on the accepted frame `Busy`. | decision 8 |
| K9 | 2026-12-27 | Q-77: in a low window the line about the city stays under the button; it is the only place that says where the city is changed. It takes 31 px from the middle. Not taken: no line, as on the accepted frames `Low` and `LowError`. | decision 10 |

## Decisions

1. **The window.** One screen in the shell of `docs/window-shell.md`, without steps and without an arrow. It opens as today: in edit mode, by a press on a weather tile or on `Set a city`. `data-dialog` stays `edit-weather`. The title is the name of the metric: `Temperature`, `Precipitation`, `Air quality` or `UV index`. From top to bottom:

   | Part | Distance from the part above |
   |---|---|
   | the stage | as the contract gives it |
   | the switch of the size | 16 px |
   | `Alignment`: the label, 6 px, the switch | 16 px |
   | `City name`: the label, 6 px, the switch | 16 px |
   | in the foot: the error of a write, when there is one | as in the link window: 12 px over it, 8 px while the middle scrolls, 16 px under it |
   | in the foot: `Save`, over the whole width | 16 px |
   | in the foot: the line about the city, in the middle | 12 px |

   There is no `Cancel`: the close button takes its place.

2. **The stage** shows this tile with the choices of the window, as the grid shows it **outside edit mode**: the same function draws it, with the real cell of the page (72, 64 or 56 px), the value, the tone, the line of the city, the dashed edge of an old forecast and its sign, the waiting ring.
   - Another size: the tile moves to its new shape for 420 ms, as the contract says; with reduced motion at once. Another alignment and the city name change at once.
   - It is a picture: it takes no focus and no press, has no name for a screen reader and no tooltip, brings no `id` into the page twice and asks for no forecast.
   - **It follows the grid.** When this tab learns of a new forecast, a failed attempt, a waiting one, the end of the pause after an attempt or another city while the window is open, the stage, the reasons and the line about the city change with it. The choices made in the window stay.

3. **The size.** Four choices in words only, `1×1`, `1×2`, `2×1`, `2×2`, without a visible label: they stand right under the tile they change. The group is named `Size`, the names of the choices are those of today (`1×2, 1 wide, 2 high`). The marked one at the opening is the size the grid shows the tile at now, also when the stored place is missing or not valid, as today.

4. **What does not apply is dimmed and says why.** Both groups always stand there, so no choice changes the height of the window.

   | State | `Alignment` | `City name` |
   |---|---|---|
   | 1×1 | dimmed, `Not on 1×1` | dimmed, `Only on tiles 2 high` |
   | 2×1 | works | dimmed, `Only on tiles 2 high` |
   | 1×2, 2×2 | works | works |
   | no city, 1×1 | dimmed, `Not on 1×1` | dimmed, `No city yet` |
   | no city, any other size | dimmed, `No city yet` (K7) | dimmed, `No city yet` |

   - A dimmed control is `disabled`, as in the link window: no press, no Tab stop. The switch is dimmed to `--control-disabled-opacity` (R7); the label and the reason are not.
   - It shows and keeps the stored or chosen value. A larger size, or a city, brings it back, and `Save` writes a change that was made before the group was dimmed.
   - The reason stands at the end of the line of the label and describes its group (`describeBy` of the contract). The line keeps the room of its longest reason, so with a large text a label of two lines has two lines at every size.
   - "No city" is what the line of decision 6 says. When the stage shows a weather tile although no city is known (the stored city cannot be read), only `City name` is dimmed: the alignment is visible there.
   - If a group with the focus in it is dimmed from outside (the city went away), the focus goes to the marked size.

5. **`City name`** is the setting `City label` of today under a name that says what is shown: `Shown` with an eye, `Hidden` with a crossed eye, both 16 px and decorative. On a page so narrow, or with a font so large, that the word would be cut with it or the eye of `Hidden` would stand nearer to `Shown` (the inside of the window under `5.5rem + 60px`: 221 px of page with a font of 16 px, 309 px with one of 32 px), the eye is not drawn. `Shown` is marked unless the tile has `showCity: false`.

6. **The line about the city** has the words of `docs/first-run-city.md` decision 7: `Weather for Berlin. Change the city in Settings.`, without a city `No city yet. Choose one in Settings.` It is a text, not a link (R3). It names the city by its name alone, as today (on the frame `Long` it has the country too: the text is right). It is never cut: a long name wraps, also inside a word. It describes the window (`aria-describedby` of the card), so a screen reader says it at the opening: it is no Tab stop and stands after the last one.

7. **Saving.**
   - The choices are a draft. `Save` writes it once; the close button, Escape and a press outside throw it away without a question, as `Cancel` does today. *(Amended by `docs/movable-windows.md`: a press outside does nothing while the size, `Alignment` or `City name` differ from what the window opened with, by the comparison of this decision.)*
   - `Save` always works. When nothing differs from what the window opened with, it closes the window and writes nothing. A choice changed and changed back is not a change.
   - Only what was changed here is sent, as today: another tab's change of another field stays.
   - Enter on a choice is `Save`, as in the form of today (R4). A held Enter, also the one that opened the window, saves nothing, and after the window closes it does not press the tile the focus goes to.
   - After the write the window closes, the tile comes into view and takes the focus, as today. Nothing is announced, as today. Without a write the focus goes back and the page does not scroll.
   - When the tile that opened the window is not on the grid any more, the focus goes to `Set a city`, if the city went away, else to `Edit grid`, the last place in the product after `Hide` and `Delete` too. So it is when another tab hid the tile: the choices are written, the tile stays hidden and nothing is said.

8. **While it writes** the rules are those of `docs/link-window.md` decision 10. The whole window is held from the press on: choices, the close button, Escape and a press outside do nothing. From 200 ms on the button says `Saving…` with a turning ring of 16 px before the text, and everything in the middle is dimmed with it: the stage (K8), the three switches, the labels `Alignment` and `City name` and their reasons. The title, the close button and the line about the city are not. The card has `aria-busy="true"` and the wait cursor. With reduced motion the ring stands still. A write that ends within 200 ms changes nothing in the look. A group that was dimmed before the write is not dimmed twice. What changes on the page meanwhile (a forecast, the size of the browser window) does not end the look and leaves no tile of the grid dead. A press outside takes the focus away from the button: that is defect 331, run №89 ends it for all windows, this run does not touch it.

9. **A write that failed** shows the message of today above the button, and the focus is on the button, also when Enter on a choice began the write. The draft is whole. The message goes with the next change of a choice or the next `Save`.
   - A tile that is gone (the storage was cleared in another tab) closes the window, and the message stands on the grid, as today.

10. **Narrow and low windows** follow the contract: the card is up to 360 px wide, the middle scrolls between the head and the foot, and the whole card scrolls when the middle would be lower than 7.5rem. While the middle scrolls, a line divides it from the head and from the foot (R8). The line about the city is a part of the foot there too (K9). The control in focus stays in view, also right after a refused write: the message pushes the button down, and the window scrolls to it. Where the button and the message have no room together, the button wins.

**Ruling** (chosen by the author, not said by Kier; R1, R2 and R6 are K7, K8 and K9 now. R7 and R8 were named to Kier together with the questions of 2026-12-27, no objection came):
- R3. `Settings` in the line is not a link: Kier saw and accepted a text. A link would throw the draft away or need a question. Cost if wrong: one control and one rule for the draft.
- R4. In the link window Enter on a radio button does nothing; here it saves, because this window has nothing else to type or press and has worked so until now. Cost if wrong: one listener.
- R5. A new file, `src/weatherWindow.js`, holds the window, as `src/linkWindow.js` holds the link window.
- R7. On the accepted frames a dimmed switch has an opacity of 0.4; here it is `--control-disabled-opacity`, 0.62, so its words are darker than on the frames. It is the value of every disabled control of the product and of the same groups in the link window. Cost if wrong: one value for this window and the link window together.
- R8. On `Low` and `LowError` the middle fades out at its edges; here the shell draws two lines and no fade. The shell is on `main` since №85, and the windows of №86 and №87 look so too. Cost if wrong: one rule of the shell, for all windows at once.

## Texts

Quotes and apostrophes are straight, as in the product. "New" is a text the product does not have when this run starts.

| Where, in which state | Text | New |
|---|---|---|
| Title | `Temperature`, `Precipitation`, `Air quality`, `UV index` | no |
| Size | `1×1`, `1×2`, `2×1`, `2×2`; the name of the group `Size` (announced) | no |
| Label | `Alignment`; `Left`, `Center`, `Right` | no |
| Label | `City name` | yes (was `City label`) |
| Its choices | `Shown`, `Hidden` | no |
| Reason, 1×1 | `Not on 1×1` | no (№87) |
| Reason, a tile 1 high | `Only on tiles 2 high` | yes |
| Reason, no city | `No city yet` | yes |
| Button; while it writes | `Save`; `Saving…` | no (№87) |
| Line, a city | `Weather for <city>. Change the city in Settings.` | no (№86) |
| Line, no city | `No city yet. Choose one in Settings.` | no (№86) |
| A write that failed | the message of the storage, word for word as today | no |

Gone: `City label`, `Cancel` in this window.

## States of failure and emptiness

| State | What a person sees |
|---|---|
| No city | the tile `Set a city` in the chosen size on the stage; both groups dimmed; `No city yet. Choose one in Settings.`; the size can be saved |
| The forecast is loading | the waiting ring in the place of the value; everything works |
| The forecast failed and there is no old one | the tile of an error, as on the grid; everything works |
| The forecast is old | the value with the dashed edge and the sign of the grid |
| The stored city cannot be read | the tile of an error; the line `No city yet. Choose one in Settings.`; `City name` dimmed with `No city yet` |
| The city goes away, or one that could not be read is read, while the window is open | the tile, the reasons and the line change; the choices stay |
| The write failed | the message above `Save`; the window stays with everything in it |
| The tile is gone | the window closes, the message is on the grid |
| Another tab hid the tile | the window works; after `Save` with a change it closes, the tile is not on the grid, the focus is on `Edit grid`. Without a change nothing is written and nothing is read: this tab shows the tile until its next read, and the focus is on it |

First run: not touched. The grid has no weather window before the first run ends.

## Controls

Tab goes: Close, the size, `Alignment`, `City name`, `Save`, and round again; Shift+Tab the same way back. A group is one stop, on its marked choice; a dimmed group is no stop. The focus at the opening is on the marked size. *(Amended by `docs/movable-windows.md`: `Move window` is one stop before `Close`; the focus at the opening is the same.)*

| Control | Name | Target |
|---|---|---|
| Close | `Close` | 36×36 px |
| Size | group `Size`; `1×1, 1 wide, 1 high` and so on | the switch 40 px high, an option in it 38 px and a quarter of the room inside its edge |
| Alignment | group `Alignment`, described by its reason; `Left`, `Center`, `Right` | the same, a third |
| City name | group `City name`, described by its reason; `Shown`, `Hidden` | the same, half |
| Save | `Save` | 44 px high, the whole width |

Needed contrast: labels, reasons, the line and working choices 4.5:1; edges and focus rings 3:1. Measured on the real styles: labels, reasons and the line 6.5:1 in the light theme and 6.3:1 in the dark one. A dimmed choice has no needed contrast (a marked one has 4.6:1 and 5.9:1, the others 2.5:1 and 3.1:1). In forced colors the marked choice is filled with the colour of the system, the stage and the groups have edges.

**Measured size** (in the extension): at 1280×800 the card is 360 px wide and 573 px high at each of the four sizes, with and without a city; at 320 px 592 px with `Weather for Tbilisi…`, which takes two lines there, and 573 px without a city; with a text of 24 px 641 px at 1280 and 669 px at 320. At 1280×600 and 1280×520 the middle scrolls (401 and 321 px of it are seen); at 1280×520 there are 8 px over the error of a write and 16 px under it.

## Acceptance scenarios

All by E2E `dg-123-weather-window.mjs` (group = the number of the scenario). Windows are 1280×800 unless given; the city is Berlin and the forecast is fresh unless given.

### AS-WTW-01 The window
- Given: a grid with the four weather tiles.
- When: each is pressed in edit mode.
- Then: the title is the name of the metric; from top to bottom stage, sizes, `Alignment`, `City name`, `Save`, the line `Weather for Berlin. Change the city in Settings.`, at the distances of decision 1 (±0.5 px); no `Cancel`, no arrow, no row `City`; the marked choices are those of the tile; `Shown` has an eye and `Hidden` a crossed eye, 16 px each and hidden from the accessibility tree; every control has the target of "Controls" (±0.5 px); the focus is on the marked size; the card does not scroll. The card is described by the line. A tile without a valid stored place opens with the size the grid shows it at.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-02 The stage shows the tile of the grid
- Given: the four metrics, the four sizes, `Shown` and `Hidden`, the three alignments; light and dark; cells of 72, 64 and 56 px.
- When: the choices are made and the stage is read; then `Save`, edit mode is left and the grid is read.
- Then: the tile on the stage and the tile on the grid have the same size, fill, value, line of the city, alignment and shadow; its centre is the centre of the stage (±0.5 px); it is not a stop of Tab, is hidden from the accessibility tree and has no tooltip; no `id` is in the page twice.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-03 Another size moves the tile
- Given: a tile 2×1.
- When: 1×1, 2×2, 1×2 and 2×1 are chosen, by mouse and by arrows; again with reduced motion; two sizes within 100 ms.
- Then: the tile takes 420 ms to its new shape and stays in the middle; with reduced motion it is there at once; after two quick choices it ends in the last one; the focus stays on the choice.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-04 Dimmed with a reason, and one height
- Given: a tile 2×2, with a city; without one; with a stored city that cannot be read.
- When: each size is chosen.
- Then: dimmed groups and reasons are those of the table of decision 4; with the city that cannot be read `City name` is dimmed with `No city yet` at every size, and `Alignment` works at every size but 1×1 (`Not on 1×1`); each dimmed group is described by its reason, a working one by nothing; a dimmed switch has the opacity of `--control-disabled-opacity` and the default cursor, its label and its reason are not dimmed; a dimmed group does not answer to a press and is no stop; the height of the card and the place of every control are the same at each size (±0.5 px), also with a text of 24 px at 320 px.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-05 A dimmed choice is kept
- Given: a tile 2×2 with `Left` and `Hidden`.
- When: 1×1 is chosen and saved; the window is opened again; 2×2 is chosen and saved. Again: `Right` is chosen at 2×2, then 1×1, then `Save`.
- Then: at 1×1 `Left` and `Hidden` are marked and dimmed; at 2×2 the tile has them again; the second time `textAlign: "right"` is stored with the size 1×1.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-06 One write, only what was changed
- Given: writes are counted; another tab has changed `showCity` after this one opened the window.
- When: only the size is changed and saved.
- Then: one write; the size is new and the `showCity` of the other tab stays; the window is closed; the tile is in view and has the focus; nothing is announced.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-07 `Save` without a change
- Given: a tile 2×2; writes are counted; the page is scrolled.
- When: `Save` is pressed at once; again after a choice was changed and changed back.
- Then: `Save` is not dimmed; the window closes; nothing is written; the focus is on the tile and the page has not scrolled.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-08 Closing throws the choices away
- Given: a tile 2×2; writes are counted.
- When: all three choices are changed; then the close button, Escape, a press outside.
- Then: the window closes without a question, nothing is written, the tile on the grid is as before; opened again, the window shows the stored values. *(Amended by `docs/movable-windows.md`: with the choices changed the press outside does nothing; the close button and Escape close as here.)*
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-09 No city
- Given: no city; the tile `Set a city` on the grid.
- When: it is pressed in edit mode; each size is chosen; 2×2 is saved.
- Then: the title is the name of the metric whose place the tile has; the stage shows the tile `Set a city` as the grid draws it in that size; the line is `No city yet. Choose one in Settings.`; both groups are dimmed; the size is stored; no window of the city opens and no request is made.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-10 Loading, failed, old
- Given: a tile 2×2 with `Shown`; a forecast held by the test; one that failed with nothing stored; an old one; a stored city whose key cannot be read.
- When: the window is opened in each state; with the old forecast an attempt fails while the window is open, and its pause ends.
- Then: the ring; the tile of an error; the value with the dashed edge and its sign: each as the grid shows it outside edit mode; the sign is pale during the pause and as before after it; all controls work and `Save` writes. With the city that cannot be read: the tile of an error, the line `No city yet. Choose one in Settings.`, `City name` dimmed and `Alignment` working, and a changed alignment is written. The window makes no request.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-11 The window follows the grid
- Given: the window is open with `Right` and 2×2 chosen, the focus on `Hidden`.
- When: a held forecast arrives; the city becomes another one through a refresh that is due at the return to the tab; then the city is removed from the storage, the forecast is due again (30 minutes old) and the tab returns. Again, with a city that could not be read and is read at the return; there the focus is on the marked size from the start, because `City name` is dimmed.
- Then: the stage and the line change each time; the choices stay; when the city goes away both groups are dimmed with `No city yet` and the focus is on the marked size. When the city is read, `City name` works, its reason is gone, the line names the city and the choices stay.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-12 A write that fails
- Given: sync refuses the write.
- When: `Save`; a choice is changed; `Save` with sync working again. Again, the first write begun by Enter on a choice.
- Then: the message stands above the button and is in view, with 12 px over it and 16 px to the button (±0.5 px), and the focus is on the button; the choices are whole; the change of a choice takes the message away; the last press writes once and closes.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-13 The window is held while it writes
- Given: a write held by the test, at 2×2 and at 1×1.
- When: `Save` is pressed twice; a choice, the close button, Escape and a press outside are tried; a forecast arrives and the browser window changes its size; the write is let through after 5 s; again, and it is refused after 5 s.
- Then: nothing changes (where the focus is after the press outside is AS-CNF-16 of run №89); from 200 ms on `Saving…`, a ring that turns, with reduced motion one that stands still, the stage, the switches, the labels and the reasons dimmed as much as the button, a group that was dimmed before with the same opacity as the others; the title, the close button and the line are not dimmed; the card has `aria-busy` and the cursor `wait`; with a write of less than 200 ms nothing is dimmed; one write. Let through, the choices are stored, the window closes, the tile is in view and has the focus. Refused, the look of the write is gone, the message stands and every control works. Let through, a tile of the grid answers to a press as soon as the pause after a close is over (accepted exception 6); refused, it does so once the window has been closed.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-14 The tile is gone
- Given: the window is open; another tab (a) clears the storage, (b) hides this tile; (c) the city goes away as in AS-WTW-11, while the window of the fourth of the four weather tiles is open.
- When: (a), (b) a size is chosen and `Save` is pressed; (c) the window is closed by Escape.
- Then: the window closes and the focus is not on the page: (a) the message of today stands on the grid and the focus is on `Edit grid`; (b) the size is written, the tile stays hidden, no message, the focus is on `Edit grid`; (c) the focus is on `Set a city`.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-15 Keyboard only
- Given: edit mode, a tile 2×2; no mouse.
- When: the window is opened by Enter, the three choices are changed by arrows, saved by Enter on a choice; the full circle of Tab and of Shift+Tab is walked from the first and from the last stop, for every marked size and every marked choice of both groups, with and without a city; Enter is held at the opening; Escape is held.
- Then: the stops are those of "Controls", dimmed groups are left out; every stop has a ring of 3:1; Enter on a choice saves once; the held Enter saves nothing; Escape closes the window and leaves edit mode on.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-16 Narrow, low, large text
- Given: windows 500×800, 320×800, 1280×600, 1280×520, 320×560; a text of 24 px; with and without the error of a write.
- When: the window is opened and Tab goes round it; at 1280 px a choice is changed and the open window is narrowed to 320 px and widened again.
- Then: nothing is cut at the sides and nothing scrolls sideways; the 2×2 tile is whole on the stage; the names of all choices are whole; head and foot stay in view while the middle is at least 7.5rem high, else the card scrolls; over the error of a write there are 12 px, or 8 px where the middle scrolls, and 16 px under it (±0.5 px); where the middle scrolls, a line stands over it and under it; the control in focus is in view after each Tab; the line about the city stands under the button in all of them. The tile on the stage takes the cell of the page at each width, and the choices and the focus stay.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-17 Contrast and forced colors
- Given: both themes; `prefers-contrast: more`; forced colors.
- When: the window is opened at 1×1 and at 2×2, and the focus goes over every stop.
- Then: the pairs of "Controls" reach their numbers in both themes and with `prefers-contrast: more`; in forced colors the marked choices, the edges of the stage and of the groups and the focus rings are there, and a dimmed group can be told from a working one.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-18 A long name
- Given: the city `Llanfairpwllgwyngyllgogerychwyrndrobwll`, at 1280 and at 320 px; a name with `<b>` in it.
- When: the window is opened at 2×2.
- Then: the line wraps, is whole and does not widen the card; on the stage the name is cut as on the grid; the name with `<b>` is shown as text.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-19 Fast hands and a full grid
- Given: a grid of 200 links and the four weather tiles.
- When: a tile is double-clicked in edit mode; `Save` is double-clicked; a size is changed ten times in a second and saved.
- Then: one window opens and its choices are untouched; one write; nothing on the grid is pressed by the second click; the last size is stored and no tile overlaps another.
- Verified by: E2E `dg-123-weather-window.mjs`

### AS-WTW-20 The other windows stay
- Given: the same grid here and on the base.
- When: each of these windows is opened.
- Then: `Add link`, `Edit link`, the settings, `Size for all…`, the confirmations and the window of the city have the same pixels as on `main`, except what run №89 changes when it is merged first.
- Verified by: E2E `dg-123-weather-window.mjs` (against the base)

## Affected earlier scenarios

About 40 files of the private E2E set open this window (found by reading; the list is in the plan). Most of them use it only to change a tile: the names and values of the choices (`size`, `textAlign`, `cityLabel`) stay, so they need the new way to the close button and to the error. The checks of what is gone are removed or rewritten: rows and labels at the side, `Save` that waits for a change, `Cancel`, the height of the old card. Rules that stay (what is stored, one write, the message of a failed write) keep their checks.

## Review focus

- **Scenarios and states:** a dimmed group keeps and writes its value; a city that comes or goes while the window is open; `Save` without a change; the stage outside edit mode while the grid is in it.
- **Look and layout:** the same height at every size, with a large text too; the 2×2 tile in the stage; the line of a long name; the error of a write in a low window.
- **Accessibility and texts:** the reason of a dimmed group; the name of the size group, which has no visible label; the line as the description of the window; the focus when a group is dimmed under it.
- **System:** the parts shared with the link window are used, not copied; no request from the stage; old styles that nobody uses any more are gone.

## Accepted exceptions

1. Closing throws the choices away without a question, as today and as in the link window.
2. `Set a city` opens this window in edit mode, and the city cannot be chosen here: the line says where. Outside edit mode the same tile opens the window of the city.
3. On the grid behind the window the tile is in edit mode and shows no sign of an old forecast; the stage shows it.
4. The line about the city changes the height of the window: a long name, or a narrow page, takes more lines. A choice in the window never does.
5. A dimmed choice that is not marked has less than 3:1.
6. For 300 ms after the window closes a press of the pointer on the grid does nothing, as after every window of the shell: it is the second press of a double click.
7. On a page under 293 px with a font of 32 px the first or the last letter of `Size` and `Alignment` touches the round end of the switch by at most 1.2 px; under about 275 px the switches are wider than their room and whole letters are cut there. Both are the same in the link window. Where the choices have no side padding (the inside of the window under 9rem) the bold word of the marked choice passes its thumb by at most 3 px: the exception of the `Icon` group for the same reason (`docs/emoji-icon.md` decision 1). Everywhere else the limit stays 2 px (`docs/visual-language-controls.md`, accepted exception 14).

## Non-goals

- Choosing the city here, and a link from the line to the settings.
- New settings of a weather tile; another look of the tile itself (`Retry` in the place of the value is run №89).
- `Size for all…`, the confirmations and the menu `Add`.
- Changes of `src/windowShell.js` and `src/windows.css`.

## Documents that change with the code

`docs/design-system.md` and the sample page (the window in place of the old form; the field of the city and the rows at the side go when nobody uses them), `docs/architecture.md` (one file), `CHANGELOG.md`, the specs of the table "Amends" where they describe this window as current, the private reference files `grid-dom.md`, `modules.md` and `weather.md`.
