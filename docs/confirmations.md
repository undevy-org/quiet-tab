# Confirmations, the Add menu and the weather tile with Retry

## Status

`implemented` 2026-12-28 (run №89)

> **Amended by `docs/movable-windows.md`** (run 90): a title of which a word does not fit beside the button goes under it, and the picture leaves by that higher head (decision 2); a press outside never takes the focus (decision 9).

Run №89 (`confirmations`), idea 21. Five confirmations, the Add menu and the weather tile without data get the look that Kier accepted on 2026-12-26. `Edit weather` is not part of this run (run №88).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change: no field, no key, no version.

**Built on** `docs/window-shell.md` (run №85), section "Contract of the shell and the shared parts", read on `main` at `89d2462` together with its code (`src/windowShell.js`, `src/windows.css`), and on `docs/link-window.md` (run №87): the look of a window while it writes (its decision 10) and the copy of a tile on a stage. This run does not change `src/windowShell.js`, and in `src/windows.css` it adds two rules, for a red and for a dark button while it works (R8). Compared again on 2026-12-28 with `main` at `f114755`, where the runs №84, №86 and №87 are.

Amends the look, the controls and the focus at the opening. The rules of storage, of the packing, of `Undo` and of the requests stay where they are.

| Spec | What changes |
|---|---|
| `docs/tidy-up.md` | decision 9: no `Cancel`, the focus on the close button, the picture `Now` and `After`, the look while it writes |
| `docs/size-for-all.md` | decision 3: no `Cancel`, no icons on the button and in the switch, the distances; decision 4: the height of the picture in a low window and at cells of 56 px, the weather tiles as outside edit mode |
| `docs/unreadable-grid-reset.md` | decisions 5, 7 and 9, exceptions 13, 14 and 15: no `Cancel`, the focus on the close button, the wait is visible |
| `docs/weather-tile-retry.md` | decisions 2 and 15: without data the sign stands in the place of the dash, not in the corner; a tile with old data keeps the corner |
| `docs/tile-size-1x2.md`, `docs/tile-text-align.md` | the corner sign of a tile without data |
| `docs/visual-language-moments.md` | decision 3: the ring takes the place of `Retry`, not of the dash |
| `docs/backlog-closeout.md` | decision 11: the confirmations are guarded by the shell; decision 12: retired, there is no second level |
| `docs/wizard-trap-add-dblclick.md` | decision 2: its guard after a tile is brought back stays; what it says of the second level goes |
| `docs/title-group-spacing.md` | decisions 1 and 3: go, no title has a line under it but step 2 of the first run |
| `docs/stale-link-and-host-contrast.md`, `docs/small-defects.md`, `docs/visual-language-controls.md`, `docs/visual-style-fill.md` | the title of `Delete link?` with the name in it and the footers with two equal buttons |
| `docs/window-shell.md` | "Other windows" and AS-WSH-23: the confirmations no longer keep their old look; decision 4 and the contract of the button and AS-WSH-17: a red button that works is dimmed to 0.8, a dark one does not answer the pointer, and the words of both are held to 4.5:1 (R8) |
| `docs/link-window.md` | AS-LNW-27: the confirmations and `Size for all tiles` no longer keep their old look; its look of a window while it writes serves these windows too |

Visual reference: private notes, `superpowers/mockups/2026-12-26-confirmations-redesign/` (frames in `future/png/`, accepted; the hashes are in its `approved.sha256`) and `superpowers/mockups/2026-12-26-confirmations-spec/` (the stand of the section Measured). Where a picture and this text differ, this text is right.

## Problem

- The confirmations are walls of text with two equal buttons. `Delete link?` does not show what is deleted, `Tidy up the grid?` describes in words a change of places.
- While a confirmation writes, nothing is seen: a slow write looks like a press that was lost.
- To bring back a hidden weather tile takes two menus, one in the place of the other, and a guard against the second click of a double click.
- A weather tile without data shows a dash and a sign of 12 px in the corner. That the tile can be pressed is easy to miss.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-26 | Q-68: a confirmation has a picture: the tile itself, in `Tidy up` the grid now and after. In a low window there is no picture. | decisions 2 to 5 |
| K2 | 2026-12-26 | There is no `Cancel`. At the opening the focus is on the close button. `Delete` and `Reset grid` are red. | decisions 1, 3, 7 |
| K3 | 2026-12-26 | Q-69: the Add menu is one list, without a second level. | decision 11 |
| K4 | 2026-12-26 | Q-70: `Retry` stands in the place of the dash; on 1×1 only the sign. | decision 12 |
| K5 | 2026-12-26 | The rest is as on the shared window (`docs/window-shell.md`). | decision 1 |
| K6 | 2026-12-27 | Q-72: `Size for all tiles` opens with the focus on the marked size, not on the close button. | decision 1, AS-CNF-10 |
| K7 | 2026-12-27 | Q-73: the picture is shown while the whole window with it fits, not from a fixed height. | decision 2, AS-CNF-20 |
| K8 | 2026-12-27 | Q-74: in `Tidy up the grid?` both copies have one scale and a tile is not smaller than 4.5 px; what is lower goes under a fade. | decision 5, AS-CNF-08 |

The answers of 2026-12-26 were "Все по рекомендациям" and, to the frames, "Да, всё точно"; the answer of 2026-12-27 was "Все по рекомендациям".

## Terms

- **Confirmation**: one of the five windows of decision 1.
- **Picture**: the stage with a tile, or the pair of small grids in `Tidy up the grid?`. A person does nothing with it.
- **The main button**: the only button in the foot of the window.
- **Tile without data**: a weather tile whose request failed and that has no older value (status `error`). A tile that failed but has an older value is **stale**, as today.

## Decisions

1. **The window.** Each confirmation is a window of the shell with one step: the title and the close button in the head, the body, one main button of 44 px in the foot. `data-dialog` stays as it is. There is no `Cancel` and no icon on the main button.

   | `data-dialog` | Title | Body, from top to bottom | Main button |
   |---|---|---|---|
   | `confirm-delete` | `Delete link?` | the tile, the name of the link, one sentence | `Delete`, red |
   | `confirm-hide-weather` | `Hide temperature?` and its three sisters | the tile, one sentence | `Hide`, dark |
   | `confirm-tidy` | `Tidy up the grid?` | the grid now and after, two or three sentences | `Tidy up`, dark |
   | `confirm-size-for-all` | `Size for all tiles` | the picture, the four sizes, the caption | `Change sizes`, dark |
   | `confirm-reset-grid` | `Reset grid?` | one sentence | `Reset grid`, red |

   - **The focus at the opening** is on the close button. `Size for all tiles` is a choice first and opens on the marked size, as today (K6).
   - The name of the window is its title. Its description is every line of text in the body: in `Delete link?` the name of the link and the sentence. The picture is hidden from assistive technology.
   - Distances: 16 px between a picture and what stands under it, 2 px between the name and the sentence, 8 px between two paragraphs, 16 px from the sizes up to the picture and 12 px down to the caption. The shell alone would put 12 px between any two parts, so the windows set 16, 2 and 8 themselves.

2. **The picture and a low window.** The picture is shown while the whole window with it fits between the 16 px margins of the page. Where it does not, the window has no picture and nothing stands in its place. This is decided at the opening and at every change of the size of the page, always by the height the window has with the picture, so it does not flicker at the border (K7). *(Amended by `docs/movable-windows.md`: where a word of the title does not fit beside the close button, the title stands on a line of its own under it, the head is higher, and the picture leaves by that height.)*
   - With the usual text the picture goes below 414 px of height in `Delete link?` (434 with a name of two lines, 454 with three), 412 in `Hide`, 480 in `Tidy up the grid?` (528 in a window of 500 px, 568 in one of 320 px). With larger text it goes earlier by itself.
   - The text and the button do not change when the picture goes. If the rest does not fit either, the body scrolls by the rules of the contract.
   - The change comes before the shell chooses the place of the window, so the window without the picture stands in the middle of the page.
   - `Size for all tiles` does not drop its picture, it makes it lower (decision 6). `Reset grid?` has none.

3. **`Delete link?`** The stage (176 px) shows the tile of this link in its own size, as the grid draws it: colour, icon, name and host. It has no remove button, no jiggle and no dashed edge. Under the stage stands the whole name, or the domain when the link has no name. A long name wraps; it is not cut.
   - The icon is a copy of what the grid has drawn. Opening the window makes no request.

4. **`Hide …?`** The stage shows this weather tile as the grid shows it outside edit mode: its value, the ring, `Retry` when it has no data, the dashed edge and the sign of an old value. The stage of `Edit weather` (run №88) goes by the same rule. Without a city the grid has one `Set a city` tile for all of them; the window opened from it shows that tile, and hides the tile it stands for, as today.

5. **`Tidy up the grid?`** One frame of 176 px in two halves with a thin line between them. At the top of each stands its name, `Now` and `After`, and under it a small copy of the grid.
   - **What is in a copy.** One rounded rectangle for every tile the grid draws, with the fill of that tile: the colour of a link, the tone of the weather, the card for a tile without one, the accent for the pressed `Edit grid`. No names, icons or values. `Now` has the places of the grid as it stands, `After` those that `Tidy up` would give in this window.
   - **Scale.** Both halves have one scale. A step is the largest that lets both copies fit: the width of a half less 10 px on each side for twice the columns from the middle of the grid out to its farthest tile, and 132 px for the rows of the taller copy; at most 20 px. The gap is a tenth of a step, the radius 24% of it.
   - **Place.** The middle of the columns of the grid stands in the middle of its half, so `After` is centered and `Now` shows how far the tiles stray. Rows are counted from the first tile and stand in the middle of the room under the name.
   - **A long grid** (K8). Rows never make a step smaller than 5 px, which is a tile of 4.5 px. A copy that is too high with that begins at its first row and goes under a fade of 32 px at the bottom, as the picture of `Size for all tiles` does; a copy that fits stands whole. The width always fits, and it wins: with tiles at both edges of a very wide page the step is smaller (4.6 px at 30 columns, 3.3 at 42) (R3).
   - Both halves are drawn at the opening and again when the size of the page changes, for the columns and the rows of the new window. They are drawn from the grid this tab shows. The write counts the places anew from what is stored, as today.
   - The third sentence stands there only when the window has fewer than 12 columns, as today.

6. **`Size for all tiles`.** The choice, the caption, the picture, what is announced and what is written are those of `docs/size-for-all.md`. What changes:
   - The weather tiles of the picture look as outside edit mode, by the rule of decision 4: `Retry` without data, the sign of an old value.
   - The switch has the words `1×1`, `1×2`, `2×1`, `2×2` without the small shapes, as the step `Size and text` of the link window. The group is named `Size`, the names of the sizes are those of today (`1×2, 1 wide, 2 high`).
   - The picture is 248 px high at cells of 72 px (224 at 64, 192 at 56: 4 px less than today, as on the accepted frame). It gives way first: its height is that of the page less 21rem, but not less than one row of cells and 12 px (84, 76, 68).
   - With the usual text the four sizes are in view above the button from 320 px of height, as before (at 320 px the body opens scrolled by 10 px, the room the shell keeps under a control, R10). Below that the window opens scrolled as far as the marked size needs. Where the body scrolls, the shell draws its two lines instead of a fade (R9).
   - When nothing would change, `Change sizes` is disabled and the caption says why, as today. The height of the window does not change with the choice, as today.

7. **`Reset grid?`** One sentence and the red button, no picture: there is no readable grid to show. The write, the reload and the message of a failure are as today.

8. **While it writes.** The look is that of the link window (`docs/link-window.md` decision 10), by the same rule and not by a copy of it: 200 ms after the press the main button says what is going on, a turning ring of 16 px stands before the words, the body is dimmed to 0.62 (`--control-disabled-opacity`), in all five windows, those with a red button too. The title and the close button are not dimmed. A dark button is dimmed to 0.62 as well and keeps its fill of rest under the pointer. A red button, and nothing else, is dimmed less, to 0.8, so that its words can be read. Both are rules of the shell for every dark and every red button, `Replace` in the settings too (R8). The wait cursor stands over the window from the press on. A write that ends within 200 ms changes nothing in the look. With reduced motion the ring stands still.

   | Window | Words |
   |---|---|
   | `Delete link?` | `Deleting…` |
   | `Hide …?` | `Hiding…` |
   | `Tidy up the grid?` | `Tidying up…` |
   | `Size for all tiles` | `Changing…` |
   | `Reset grid?` | `Resetting…` |

   - From the press until the answer the window is held: the close button, Escape, a press outside, the sizes and a second press of the main button do nothing.
   - The window closes with the answer, good or bad. A failure is told on the grid by the message of today, and nothing is lost: the window can be opened again. `Reset grid?` stays held after a good answer until the page reloads.

9. **Presses and keys.**
   - The close button, Escape and a press outside close the window and write nothing.
   - Enter right after the opening presses the close button: nothing is ever deleted, hidden or reset by one key. A key that is held down does nothing more (the contract), also after the window has closed: it does not press what gets the focus, so the window does not open again and no other one opens. In the menu of `Add` too: the Enter that opened it, still held, presses nothing in it.
   - Within 300 ms after the opening, and for the second click of a double click, the window ignores presses (the contract); a press outside is ignored then too. A press outside that is the second click of a slower double click is ignored in all five windows; today only in `Tidy up the grid?` and `Size for all tiles`.
   - For 300 ms after any of the five windows has closed, a click of the pointer does nothing on the page, so the second click on `Delete` or `Hide` does not reach what was under the window. Today `Delete link?` and `Hide …?` do not have this guard; the other three do. Keys are not held back.
   - **A press outside while the window writes** does not take the focus away (defect 331). It holds for every window of `newtab.js` with a backdrop. *(Amended by `docs/movable-windows.md`: a press outside never takes the focus, also while nothing is written.)*
   - Tab goes round: the close button, in `Size for all tiles` the marked size, the main button when it is enabled. A body that scrolls and has no control of its own is one stop more, after the close button, so that it can be scrolled by keys. Shift+Tab goes back.

10. **After the window.** Where the focus goes does not change:

    | Window | Closed without the change, or failed | Done |
    |---|---|---|
    | `Delete link?`, `Hide …?` | the button that opened it | the neighbour of the tile that left, brought into view |
    | `Tidy up the grid?`, `Size for all tiles` | their button in the panel | the same, and the strip with `Undo` |
    | `Reset grid?` | the button `Reset grid` of the page | the page reloads |

    What is announced does not change: `Link deleted`, `Temperature hidden` and its sisters, the strip.

11. **The Add menu.** It opens from the `Add` tile only in edit mode while at least one weather tile is hidden, as today. Otherwise `Add` opens `Add link` at once.
    - One list: `Add link` with a new line icon (`link`), a thin line, the caption `Weather tiles`, and one item for every hidden weather tile with the icon of that tile. The order is always temperature, precipitation, air quality, UV index.
    - A press on a weather item closes the menu and brings the tile back, as today: the tile takes its place and the focus.
    - **Look.** 220 px wide (wider only when a word of a large text does not fit: words are never broken), the padding 6 px and the radius of a popover; an item is at least 44 px high with a radius of 14 px, an icon of 18 px and 10 px to the word. The item in focus has the soft fill and a ring of 2 px. A larger text makes an item higher, never cut.
    - **Place.** Under the tile, or above it when there is no room below, 6 px away, never nearer than 8 px to the side of the page, as today. When there is room neither below nor above, the menu is moved so that it stays 8 px inside the page, and where it is higher than the page it scrolls inside itself. While it is open, the arrows, `Home`, `End` and the wheel at the end of the menu do not move the page, so the menu stays where it opened. A key pressed on `Add` while the tile is wholly out of view, because the page was scrolled, first brings the tile back to the middle of the page, as the focus did before. When the page is scrolled away from the open menu, the next arrow brings the menu back into the page.
    - **Keys.** The focus goes to `Add link`. Up and Down go round all items and pass over the line and the caption, Home and End go to the ends, Escape closes and gives the focus back to `Add`, Tab closes too: as today. Enter and Space press an item.
    - **For assistive technology** the menu is named `Add`; the line is a separator; the weather items are a group named by the caption.
    - **Double click.** The second click of a double click on `Add` does nothing in a menu that has come up under the pointer. The guard after a tile is brought back stays (`docs/wizard-trap-add-dblclick.md` decision 2). The guard of the exchange of the two levels goes with the second level.

12. **The weather tile without data**, outside edit mode. `Retry` with the sign of a repeat stands where the value would stand; the corner is empty. The whole tile is the button, as today, and its name is `Retry Temperature`.

    | Size | What stands there |
    |---|---|
    | 1×1 | the sign, 20 px, under the icon of the tile |
    | 2×1 | `Retry` (14 px, 600) and the sign (16 px), 6 px between, after the icon |
    | 1×2 | the sign (16 px) above `Retry` (12 px, 600), 4 px between, in the middle; the city at the bottom |
    | 2×2 | `Retry` (15 px, 600) and the sign (16 px), 6 px between; the city under them |

    - It follows the `Alignment` of the tile as the value does. The city stands where it stands today.
    - **While it tries again** the ring stands in the same place, as today; nothing else in the tile moves.
    - **The pause of 3 s** after a failure: `Retry` and the sign are dimmed (`--control-disabled-opacity`), a press does nothing, as today.
    - **In edit mode** the tile of the grid shows the dash and no `Retry`, as today: there a press opens `Edit weather`. Its copies on a stage have `Retry` (decision 4); nothing in them can be pressed.
    - A **stale** tile does not change: its values, the dashed edge, the sign in the corner.
    - The tooltip, the description, the rules of repeats and the announcement of `Weather updated` do not change.

13. **What goes away.** The second level of the Add menu and its guard; the title in two tones, which only `Delete link?` had; the footer with `Cancel` in these five windows. The old frame of dialogs itself (footer, `Cancel`, guards, the scroll watcher and their styles) is removed by the later of the runs №88 and №89, when nobody uses it.

14. **The package.** This run adds at most 6000 bytes and one file, `src/confirmWindows.js`, to the `main` last merged into the branch. The limit of 400 000 bytes does not change here.

**Ruling** (chosen by the author, not said by Kier):
- R1 and R2 are now K6 and K7.
- R3. The floor of 4.5 px (K8) holds for the rows, not for the width. A copy cut at the side would hide the very tiles that stray, so on a page of about 28 columns and more, with tiles at both edges, they are drawn smaller. Cost if wrong: one condition.
- R4. `Now` and `After` count columns from the middle out to the farthest tile, not all columns of the window: on a screen of 2560 px the copies would otherwise be half as large with empty sides. A small gathered grid is therefore drawn larger than on the accepted frames, which count every column. Cost if wrong: one argument.
- R5. The dash stays on the grid in edit mode: `Retry` there would name an action that the press does not do. A stage shows how the tile will look after edit mode, as it leaves out the jiggle and the remove button. Cost if wrong: one condition.
- R6. The items of the menu have a fixed order, not that of the storage, so an item does not change its place from one opening to the next.
- R7. The window is not updated by what other tabs do while it is open, as today: the tab reads the grid again when the window closes.
- R8. The red button is dimmed to 0.8 while it writes. At 0.62, the value of the shell, its words have 3.2:1 on the light theme and 4.0:1 on the dark one. 0.8 is the least, in steps of 0.01, that gives 4.5:1 in both. The dark buttons have 5.2:1 and 7.0:1 at 0.62 and stay there, but under the pointer their fill gets lighter on the light theme and the words fall to 4.0:1; so a dark button that works does not answer the pointer. These are two rules in `src/windows.css`, next to the rule of 0.62, and no copy of them in the windows: `.window-button--danger[data-working] { opacity: 0.8; }` and `.window-button--primary[data-working]:hover:not(:disabled) { background: var(--primary); }`. The second does not touch a red button, which has another class and keeps `--danger-hover`: its words pass there too. `Delete`, `Reset grid` and `Replace` of the settings look alike. The 0.8 differs a little from the accepted frame of the busy window. Cost if wrong: two rules.
- R9. In a low window `Size for all tiles` shows the lines of the shell over and under a body that scrolls, not the fade of the accepted frame: all windows of the shell scroll alike. Cost if wrong: one rule.
- R10. (stage 4) At 1280×320 with the usual text `Size for all tiles` opens with its body scrolled by 10 px: the shell keeps 8 px free under the control in focus, and there the body does not fit. The four sizes are whole in view above the button, and that is what the rule is for; so decision 6 no longer says "without scrolling". Cost if wrong: 10 px off the picture at this height.
- R11. (stage 4) A body that scrolls and holds no control is a stop of Tab, by the browser's own rule, so that its text can be read by keys. Decision 9 names it. Cost if wrong: one attribute.
- R12. (stage 4) With a text of 24 px or more in a low window the picture of `Size for all tiles` shows its first row whole and the next one under the fade, where the picture of before was higher and showed both: decision 6 says that it gives way first. The picture is decorative (`aria-hidden`), and the caption has the room. In the table "Measured" `Hide …?` at 24 px is 443 px high, not 413: its sentence takes three lines there.

## Texts

| Where | Text | State |
|---|---|---|
| `Delete link?` | `Delete link?` | the title; new: without the name |
| | `This deletes the link from your grid.` | as today |
| | `Delete`, `Deleting…` | the second is new |
| `Hide …?` | `Hide temperature?`, `Hide precipitation?`, `Hide air quality?`, `Hide UV index?` | as today |
| | `This hides the tile from your grid. You can add it again from Add.` | as today |
| | `Hide`, `Hiding…` | the second is new |
| `Tidy up the grid?` | `Now`, `After` | new, hidden from assistive technology |
| | `All tiles move into one compact, centered block. They keep their order; a small tile may move up to fill a gap.` | as today |
| | `The grid changes on all your devices. You will have about 10 seconds to undo it.` | as today |
| | `This window is narrow, so the block will be narrow on a wide screen too.` | as today, fewer than 12 columns |
| | `Tidy up`, `Tidying up…` | the second is new |
| `Size for all tiles` | the captions of `docs/size-for-all.md` | as today |
| | `Change sizes`, `Changing…` | the second is new |
| `Reset grid?` | `Your links and their pictures will be removed.` | as today |
| | `Reset grid`, `Resetting…` | the second is new |
| Add menu | `Add link`, `Temperature`, `Precipitation`, `Air quality`, `UV index` | as today |
| | `Weather tiles` | new |
| Weather tile | `Retry` | new as visible text; the name `Retry Temperature` is as today |

Gone: `Cancel` in these windows, `Add weather tile…`, `Add weather tile`.

## States of failure and emptiness

| State | What a person sees |
|---|---|
| The write fails | the window closes, the message of today on the grid, the focus by decision 10 |
| The write takes long | decision 8 for as long as it takes; there is no timer |
| The link or the tile is gone in another tab | as today: the window closes; of a link the grid tells it, a tile that is already hidden needs no message |
| The link has no name | the domain under the stage |
| The icon of the link has not come | the letter, as the grid shows it |
| No city | `Set a city` on the stage of `Hide …?`, one such tile in both halves of `Tidy up the grid?` |
| The grid is tidy already | `Tidy up` opens no window, as today |
| No links | `Tidy up the grid?` shows the system tiles; the menu works |
| All weather tiles hidden | four items in the menu |

## Controls

| Control | Name | Target | Focus | Contrast needed |
|---|---|---|---|---|
| Close button | `Close` | 36×36 px, as in every window of the shell | ring and fill of the contract | 3:1 icon and ring |
| Main button | its words; while it writes, the words of decision 8 | the whole width, 44 px high | ring outside | 4.5:1 text on the dark and on the red fill, both themes, also while it writes |
| Size | as today: `1×1, 1 wide, 1 high` and its sisters, in the group `Size` | a quarter of the width, 40 px high | ring of the switch | 4.5:1 text |
| Menu item | its words | 206×44 px | soft fill and a ring of 2 px | 4.5:1 text, 3:1 icon and ring |
| Tile without data | `Retry` and the name of the tile | the whole tile, from 56×56 px | ring of a tile | 4.5:1 word, 3:1 sign; also dimmed |

In forced colors the frame of a picture, the line between its halves, the small tiles, the line of the menu and the item in focus are drawn with system colours; the fills of the small tiles go and their edges stay.

## Measured

On a stand built on `src/windowShell.js` and the styles of `main` at `89d2462`, in Chromium, with text of 16 px where nothing else is said.

| Window, px | `Delete link?` | long name | `Hide …?` | `Tidy up` | `Size for all` | `Reset grid?` |
|---|---|---|---|---|---|---|
| 1280×800 | 382 | 422 | 380 | 448 | 544 | 168 |
| 500×800 | 382 | 422 | 380 | 496 | 560 | 168 |
| 320×640 | 382 | 442 | 380 | 536 | 568 | 188 |
| 1280×420 | 382 | 230, no picture | 380 | 256, no picture | 380, picture 84 | 168 |
| 1280×360 | 190, no picture | 230, no picture | 188, no picture | 256, no picture | 328, scrolls | 168 |
| 320×320 | 190, no picture | 250, no picture | 188, no picture | 288, scrolls | 288, scrolls | 188 |
| 1280×800, text 24 px | 445 | 535 | 443 | 571 | 657 | 221 |

- The heights of decision 2: at each of them the picture is there, with one pixel less it is not. `Tidy up` at 1280 px was also taken from 800 to 360 and back while open: the same border both ways; the window stands in the middle each time.
- `Size for all tiles`: at 1280×320 the sizes end exactly at the edge of the body above the button, at 318 they are 2 px under it.
- The gaps and the heights of the pictures, 76 pairs from 15 accepted frames, are the same on the stand (±0.5 px).
- The step of the small grids: 9.9 px for 12 links at 1280 and at 2560 px, 5 (the smallest) for 60 and for 200 links; without the smallest it would be 4.1 and 1.3.
- The menu: 220 px wide, 144, 232 and 276 px high with one, three and four weather items; at 320 px with text of 24 px 157, 250 and 296.
- The tile without data: nothing is cut in any of the four sizes at cells of 72, 64 and 56 px; the least distance to the edge is 7.5 px (1×1 at 56).
- `Retry` on its tile: 18.6:1 light and 12.8:1 dark; dimmed 5.2:1 and 5.9:1.
- The words of the red button while it writes, at 0.8: 4.57:1 light and 5.81:1 dark, under the pointer 5.05:1 and 6.25:1. At 0.79 the light one has 4.48:1.
- The words of the dark button while it writes, at 0.62: 5.19:1 light and 6.98:1 dark, at rest and, with the second rule of R8, the same under the pointer. Without that rule they have 4.00:1 and 5.73:1 under the pointer.

Not measured: forced colors, the picture with the fills of real tiles.

## Acceptance scenarios

All are verified by the E2E scenario `dg-124-confirmations.mjs` where nothing else is said.

### AS-CNF-01 `Delete link?` shows what is deleted
- Given: edit mode, a link 2×1 with a colour, a name and an icon
- When: its remove button is pressed
- Then: the title is `Delete link?`; the stage of 176 px shows the tile 2×1 with the same fill, icon, name and host as on the grid, without a remove button and a dashed edge; the name and the sentence stand under it; there is one button, `Delete`, red, without an icon; no `Cancel`; no request was made

### AS-CNF-02 Every size, no name, long name
- Given: links of 1×1, 1×2, 2×1 and 2×2, one without a name, one with a name of 100 characters without spaces
- When: each is asked to be deleted
- Then: the tile on the stage has the size of the grid and is not cut; without a name the domain stands under it; the long name is whole, wraps and makes no sideways scroll at 320 px

### AS-CNF-03 The focus and one key
- When: each of `Delete link?`, `Hide …?`, `Tidy up the grid?` and `Reset grid?` is opened from the keyboard and Enter is pressed at once
- Then: the focus was on the close button; the window closes, nothing is written, the focus is on what opened it. Enter held down from the press that opened the window neither closes it nor writes. Enter held down on the close button or on the main button closes the window once, and nothing opens after it

### AS-CNF-04 `Hide …?`
- Given: the four weather tiles, one with a value, one stale, one without data, one loading
- When: each is asked to be hidden
- Then: the stage shows the tile as the grid does outside edit mode (`Retry` without data, the dashed edge and the sign when stale, the ring while loading), and nothing in it can be pressed or takes the focus; the title names it; `Hide` is dark; after it the tile is gone, the neighbour has the focus, the announcement is that of today

### AS-CNF-05 `Hide …?` without a city
- Given: no city, the tile `Set a city` on the grid
- When: its remove button is pressed and `Hide` too
- Then: the stage shows `Set a city`; the same tile is hidden as on `main`

### AS-CNF-06 `Tidy up the grid?` shows now and after
- Given: an untidy grid with links of all sizes and colours, weather and system tiles
- When: `Tidy up` is pressed
- Then: `Now` and `After` stand over two copies with one rectangle for each tile of the grid; the fills are those of the tiles; the relative places of `Now` are those of the grid, those of `After` equal the grid after `Tidy up` is pressed in the window; one scale for both; two paragraphs, a third with fewer than 12 columns

### AS-CNF-07 The pair follows the page
- When: with the window open the page goes from 1280 to 500 px and back
- Then: both copies are drawn for the new columns; the third paragraph comes and goes; nothing is written

### AS-CNF-08 Large data
- Given: 200 links in rows of four, and one tile 60 rows below the rest
- When: `Tidy up` is pressed
- Then: the step is not smaller than 5 px, one for both copies; `Now` begins with its first row and ends under a fade, `After` stands whole; nothing goes over the edge of its half

### AS-CNF-09 The first grid
- Given: no links, only weather and system tiles, moved apart
- When: `Tidy up` is pressed
- Then: the copies are at most 20 px for a step and stand in the middle

### AS-CNF-10 `Size for all tiles`
- When: it is opened and each size is chosen with the arrows
- Then: the focus was on the marked size; the switch has words only; the picture is that of `docs/size-for-all.md` (its weather tiles as outside edit mode) and moves in 420 ms, at once with reduced motion; the height of the window and the places of the switch and the button do not change; the caption and the announcement are those of `main`

### AS-CNF-11 Nothing to change
- Given: all tiles 1×1 in a compact block
- When: `Size for all tiles` is opened, then the page is made narrower so that the button changes its state while it has the focus
- Then: `Change sizes` is disabled with the caption of today; Tab passes over it; when it becomes disabled in focus, the marked size takes the focus

### AS-CNF-12 `Reset grid?`
- Given: an unreadable grid
- When: `Reset grid` of the page is pressed, then `Reset grid` of the window
- Then: one sentence, the red button, no picture; the page reloads with the starting grid; the city stays

### AS-CNF-13 A slow write
- Given: a storage that answers when the test tells it to, each of the five windows
- When: the main button is pressed
- Then: when the words of decision 8 come, at least 200 ms have gone since the press (both times are taken in the page) and the look has not changed before; with them the button has a ring, the body is dimmed to 0.62 in each of the five windows, the main button to 0.62 when it is dark and to 0.8 when it is red, the title and the close button are not dimmed; a dark button has the same fill with the pointer over it and without; a write that is answered at once never shows this look; `aria-busy` is on the window from the press to the answer; there is one write

### AS-CNF-14 A held window
- Given: AS-CNF-13, before the answer
- When: the close button, Escape, a press outside, a size and the main button are pressed
- Then: nothing changes, the focus stays in the window

### AS-CNF-15 A write that fails
- Given: a storage that refuses, each of the five windows
- When: the main button is pressed
- Then: the window closes, the message of today is on the grid, the grid is as before, the focus is by decision 10; a second try with a storage that works does it. The same when the size of the page has changed during the write: every tile and button of the grid works again

### AS-CNF-16 A press outside while a window writes (defect 331)
- Given: `Add link`, `Edit weather` (in the frame it has at that time) and `Delete link?` with a slow storage that then refuses
- When: the backdrop is pressed during the write
- Then: `document.activeElement` is inside the window; after the failure in `Add link` Tab goes on from `Add`

### AS-CNF-17 Quick hands
- When: the remove button, `Tidy up`, `Size for all…` and `Reset grid` of the page are double clicked, also where the pointer then stands over the main button, the close button or the backdrop
- Then: the window is open and has written nothing. A double click on the main button of each window writes once, and its second click does nothing to what lies under it: over a tile, the remove button of a tile and the empty page, also when the click comes after the window has closed. When the clock of the page is 300 ms past the closing, a click works again. The second click of a slow double click on the opener, over the backdrop, does not close any of the five windows

### AS-CNF-18 Ways out
- When: each window is closed by the close button, by Escape and by a press outside
- Then: nothing is written; the focus is by decision 10; edit mode stays on

### AS-CNF-19 The keyboard round
- When: Tab and Shift+Tab go once round each window from the first and from the last stop, in `Size for all tiles` with each of the four sizes marked
- Then: the order is that of decision 9; the focus never leaves the window; every stop has a visible ring

### AS-CNF-20 Low windows
- When: each window is opened at 1280×480, 1280×420, 1280×360 and 1280×320, and is resized from 800 to 360 and back while it is open
- Then: the picture is there exactly when the window with it fits (decision 2); without it the window is in the middle; the title, the close button and the main button are always in view; in `Size for all tiles` the picture is lower and the sizes are in view from 320 px; at each height of decision 2 the picture is there and with one pixel less it is not

### AS-CNF-21 Narrow windows and large text
- When: each window and the menu are opened at 500 and 320 px, with text of 16, 24 and 32 px
- Then: no sideways scroll, no word cut, the main button in one piece; the picture goes when it no longer fits

### AS-CNF-22 The menu in one list
- Given: edit mode, precipitation, air quality and UV index hidden
- When: `Add` is pressed
- Then: `Add link`, a line, `Weather tiles`, the three items in this order with their icons; the focus is on `Add link`; the menu is 220 px wide, its items 44 px high

### AS-CNF-23 A tile comes back in one press
- When: `Air quality` is pressed in the menu, by a click and by Enter
- Then: the menu is closed, the tile is on the grid where `main` puts it and has the focus; the second click of a double click does nothing

### AS-CNF-24 The keys of the menu
- When: Down goes from `Add link` to the end and on, Up goes back, then Home, End, Escape, and again Tab
- Then: the line and the caption are passed over, the ends meet; Escape and Tab close it with the focus on `Add`

### AS-CNF-25 When there is no menu
- When: `Add` is pressed outside edit mode, and in edit mode with nothing hidden
- Then: `Add link` opens at once. With all four hidden the menu has four weather items

### AS-CNF-26 The place of the menu
- When: it is opened with `Add` in the last row at 1280×800, at 320×640 and at 1280×320, with text of 16 and 24 px, at 1280×320 also of 32 px
- Then: it stands above the tile when there is no room below, at least 8 px from every side of the page; at 1280×320 it scrolls inside itself if it must, and the item in focus is in view; the arrows, `Home`, `End` and the wheel over the menu leave the menu and the page where they are; the same place holds when `Add` is half or wholly over the top or under the bottom of the page and `Enter` or Space is pressed on it, and an arrow brings back a menu that was scrolled out of view; the second click of a double click on `Add` presses nothing in it

### AS-CNF-27 `Retry` in the place of the dash
- Given: weather that cannot be reached and no older data, tiles of all four sizes at cells of 72, 64 and 56 px
- When: the page is opened
- Then: each tile has what decision 12 says, nothing is cut, the corner is empty, no dash; the name is `Retry` and the name of the tile; the tooltip is that of `main`

### AS-CNF-28 A repeat
- When: one of these tiles is pressed, the request fails, then is pressed again after the pause and works
- Then: one request for all; the ring stands where `Retry` stood and nothing else moves; then `Retry` is dimmed for 3 s and a press does nothing; then the values are there, `Weather updated` is announced, the focus is on the tile

### AS-CNF-29 Edit mode, old data, first load
- When: the tiles without data are seen in edit mode; a stale tile outside it; a page that is still loading
- Then: the dash and no `Retry`; the stale tile equals `main` pixel by pixel; the ring as on `main`

### AS-CNF-30 Alignment
- Given: tiles without data with `Left`, `Center` and `Right`
- Then: `Retry` stands where the value of such a tile stands on 1×2, 2×1 and 2×2; on 1×1 it is centered

### AS-CNF-31 Contrast, forced colors, themes
- When: the five windows, the menu and the tile are drawn in both themes and in forced colors
- Then: the contrast of the table Controls holds, also for the main button while it writes, dark and red, at rest and under the pointer; in forced colors the frame, the halves, the small tiles, the ring of the focus and the item in focus are seen

### AS-CNF-32 The look agreed
- When: the frames of the windows, the menu and the tile are taken at the sizes of the accepted mockups
- Then: they show the same parts in the same order, with the sizes of this text; `shasum -a 256 -c approved.sha256` in the folder of the mockups passes. SHA-256 of `overview.png`: `6fcde9448fbbcb29e5b9ef5d29c3010bd5114e876fa2a0807e21a429df448851`; of `approved.sha256`: `7542ff4e1baecd57c47124c1e02788a8cd2ac7d0b3278d68cdf9d6bf97f838ee`
- Verified by: E2E `dg-124` for the measures, the final design review for the look

### AS-CNF-33 The rest stays
- When: `Add link`, `Edit link`, `Edit weather`, the settings, the window of the city and the first run are compared with `main`
- Then: not one pixel differs, but for two things, both only from 200 ms of work on. `Replace` in the settings while it says `Replacing…` is dimmed to 0.8 and not to 0.62, its words have at least 4.5:1 in both themes, at rest and under the pointer. A dark button of any of these windows keeps its fill of rest under the pointer while it works; its dimming stays 0.62. At rest and when quick all buttons are as on `main`, under the pointer too. During the first run none of the five windows can be opened, as today

### AS-CNF-34 The package
- When: `npm run zip` is run
- Then: at most 6000 bytes and one file more than the `main` last merged into the branch, under 400 000 bytes in all
- Verified by: `test/buildZip.test.js` and the size written in the report

### AS-CNF-35 What a screen reader is told
- When: each window and the menu with three weather items are read from the accessibility tree
- Then: each window is a dialog with its title as the name and every line of text of its body as the description, in `Delete link?` the name of the link (the domain without one) and the sentence; in `Size for all tiles` the description follows the chosen size. The tile, the pair with `Now` and `After`, and the picture of the sizes are not in the tree. The menu is named `Add`, has a separator and a group named `Weather tiles`, and every item is a menu item with its word as the name; the icons are not in the tree

### AS-CNF-36 `Delete` works
- Given: edit mode, a link with neighbours, and a grid whose only link is deleted
- When: `Delete` is pressed, by a click and by Tab and Enter
- Then: one write; the window is closed; this link is gone from the grid and from the storage and no other is; the focus is on the neighbour by decision 10, in view; `Link deleted` is announced; edit mode stays on

### AS-CNF-37 Gone in another tab
- Given: `Delete link?` is open and another tab deletes the same link; `Hide …?` is open and another tab hides the same tile; `Hide …?` is open and another tab clears the storage
- When: the main button is pressed
- Then: the window closes and nothing else is lost. The link: the message `This link was deleted in another tab.`, the grid of the storage, the focus on the neighbour. The hidden tile: as after a `Hide` that worked. The cleared storage: the starting grid with the message of `main`, the focus on `Edit grid`

## Affected earlier scenarios

Many files of the private E2E set touch these parts (found by reading them; the list by file is in the plan, a run of the whole set on the new code completes it). In most the confirmation is only a way to something else: they press the main button by its `data-dialog-action`, which stays, and so stay as they are. The others:
- **Rewritten for the new look or way:** `dg-06`, `07`, `08`, `30`, `54`, `91`, `104`, `111`, and groups of `39`, `40`, `41`, `51`, `58`, `83`, `86`, `89`, `93`, `95`, `95b`, `96`, `97`, `97b`, `98`, `98b`, `99`, `100`, `101`, `103`, `109`, `110`, `112`, `112b`, `113`, `118`.
- **The way through the second level** (`openAddMenuSecondLevel` and its likes) becomes one press in one helper.
- **Retired:** the checks of the exchange of two levels (`dg-93` g8 and g9, `dg-95` g6Menu), of the title in two tones, of the footer with two equal buttons, of `Cancel`.
- **`dg-120` g23** compares the five windows with the base pixel by pixel. They leave that check.

## Review focus

- **Scenarios and states:** the focus on the close button and a held Enter; the write that fails in each window; the picture that comes and goes with the height of the page; a menu that has no room.
- **Look and layout:** the red button while it writes; the pair on a very small and a very large grid; the picture of `Size for all tiles` at 320 px; `Retry` on 1×1 at 56 px, which must read as a button and not as a second icon.
- **Accessibility and texts:** the description of `Delete link?` with the name; a group inside a menu; `Retry` on 1×1 has no visible word, only the name and the tooltip.
- **System:** no request by opening a window; one write by a double click; `Edit weather` unchanged while it still stands in the old frame.

## Accepted exceptions

1. Enter at the opening closes a confirmation. To confirm by keyboard takes one Tab more than a window with the focus on its action, by K2.
2. On 1×1 `Retry` is only a sign, by K4.
3. The small tiles of `Tidy up the grid?` have less than 3:1 to their ground, as the tiles of the grid. The sentences say what happens.
4. With a grid of 30 rows and more (at the usual text) the copies are cut at the bottom.
5. `After` is counted from the grid this tab shows. If another tab has changed the grid, the result can differ from the picture; the write goes by what is stored, as today.
6. The value of a tile on a stage does not change while the window is open.

## Non-goals

- `Edit weather` (run №88), the link windows (run №87), the first run and the city (run №86).
- `Undo` for `Delete` and `Hide`, a setting that turns confirmations off.
- A search or letters in the menu, new kinds of tiles.
- New rules of repeats of the weather, a new look of a stale tile.
- Changes of `src/windowShell.js`, and of `src/windows.css` beyond the two rules of R8.

## Documents that change with the code

`docs/design-system.md` and the sample page (the confirmations, the menu, the tile; the title in two tones and the footer of two buttons go), `docs/architecture.md`, `CHANGELOG.md` (with the red `Replace` of the settings and the working dark buttons), `docs/window-shell.md` in the text itself: what is said of the dimmed look of a working button in its decision 4 and AS-WSH-17, in the section on contrast ("not held to 4.5" stays for disabled buttons and working ones of the other kinds, not for a red or a dark one that works) and in the row of `busy`: a red button is dimmed to 0.8, a dark one that works does not answer the pointer; the same two facts in the paragraph "Work" of `docs/design-system.md`; a line `Amended by` in every spec of the table in Status, the private reference files `grid-dom.md`, `weather.md` and `modules.md`. The pictures of the store do not show these parts.
