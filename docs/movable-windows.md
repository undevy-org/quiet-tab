# Movable windows

## Status

`implemented` 2026-12-30 (run №90)

Run №90 (`movable-windows`), idea 7. A person moves a window aside to see the grid behind it. The mechanism lives in the shell of the windows; a window only says that it can be moved.

Nothing is open: Kier answered Q-78 to Q-81 (K6 to K9) and Q-82 (K10) on 2026-12-27.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). Nothing is stored: no field, no key, no version.

**Built on** `docs/window-shell.md` (run №85, "Contract of the shell and the shared parts") and `docs/wide-windows.md` (run №91), read on `main` at `2b4fde3` together with the code: `src/windowShell.js`, `src/windows.css` and the windows that use them. Every number here is measured on that code (see "Measured").

| Spec | What changes |
|---|---|
| `docs/window-shell.md` | the options, the hooks of a step and the methods of the shell; the markup of the head; rule 2 (one more Tab stop); rule 3 (Escape ends a drag and closes the menu first); rule 4 (an exception for the series of presses after an item of the menu, decision 5); rule 6 (when the focused control counts as in view and stays there through a new size or look); rule 7 (a moved window keeps its place through steps and a resize); R3: "no step keeps a draft" is no longer so, a press outside does nothing while there are unsaved changes; its accepted exception of a title that breaks inside a word at 32 px goes; the buttons of the head answer over their whole height (decision 13) |
| `docs/link-window.md` | decision 3, AS-LNW-04 and accepted exception 4: a press outside with changes no longer closes; "Controls": the order of Tab |
| `docs/weather-window.md` | decision 7 and AS-WTW-08: the same; "Controls": the order of Tab |
| `docs/first-run-city.md` | "Controls" and AS-FRC-24: one more stop in the city window and in the step `City` of the settings |
| `docs/bookmarks-import.md` | "Controls": one more stop in the head; a press outside keeps the window while the marks on the folders are changed |
| `docs/confirmations.md` | decision 2: the head whose title went under the buttons (R7) is higher, and the picture leaves by that height (AS-CNF-21 stays true); decision 9: that a press outside leaves the focus where it was holds always, not only while a window writes. AS-CNF-16 stays true |
| `docs/wide-windows.md` | decision 2: a moved window has the narrow look also on a page that holds the wide one, and the section on the right stays open whoever opened it (R11); decision 3: the right head row gets the handle before the close button; decision 10: one more stop in the right head row |
| `docs/icons.md` | five icons more in the table of meanings: `arrowRight`, `arrowUp`, `arrowDown`, `grip`, `center`; the rule of pairs names all four arrows |
| `docs/design-system.md` | the handle and its menu; the menu shares its look with the menu `Add` |

Visual reference: private notes, `superpowers/mockups/2026-12-27-movable-windows-questions/` (`pictures/Q-78-backdrop.png`, `pictures/Q-81-handle.png`, variant A of each; `pictures/Q-81-title-line.png`, the title under the buttons). They are the accepted frames (Kier, 2026-12-27); they show the narrow look and icons that were drawn before `docs/icons.md`. `pictures/wide-head.png`, `pictures/wide-menu.png` and `pictures/wide-moved.png` show the wide look on a prototype; they are the author's and were not shown to Kier. Where a picture and this text differ, this text is right.

## Problem

- A window stands over the middle of the grid, where the tiles are. Who picks a colour or a size for a link cannot see the neighbours it has to go with.
- The only way to see them is to close the window, and with it goes everything that was changed.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | A window is moved only by hand; it never moves aside by itself. | decisions 3 to 5 |
| K2 | 2026-12-06 | The place is not remembered: a window opens in the middle. | decision 7 |
| K3 | 2026-12-06 | The window is always whole inside the page. Where it has no room to move there is no handle. | decision 6 |
| K4 | 2026-12-06 | There is a way without dragging: a handle with a menu, and the arrow keys. | decisions 4 and 5 |
| K5 | 2026-12-26 | There is no live preview on the grid. | non-goals |
| K6 | 2026-12-27, Q-78 | The ground behind a moved window stays as it is, 50 % dark everywhere. | decision 9 |
| K7 | 2026-12-27, Q-79 | A press outside does nothing while the window has unsaved changes, as Kier decided on 2026-12-06 already, before the new windows. The close button and Escape close without a question. The same holds for changed marks in `Import bookmarks`. | decision 8 |
| K8 | 2026-12-27, Q-80 | The settings with all steps, `Add link`, `Edit link`, `Edit weather` and the city window move. The five confirmations and the first run do not. | decision 1 |
| K9 | 2026-12-27, Q-81 | The handle stands at the right, beside the close button. | decision 2 |
| K10 | 2026-12-27, Q-82 | A wide window that is moved aside becomes narrow. | decision 12 |
| K11 | 2026-12-29, Q-84 | The menu also has `Move up` and `Move down` on a page narrower than 752 px. | decision 5 |

## Rulings

What the author decided. Each can be turned back at the cost named.

- R1. `Move up` and `Move down` stand in the menu where `Move left` and `Move right` together leave a strip of the page that is covered both times: on a page narrower than 752 px. A moved window is 360 px on every page (K10), so this holds for a wide window too: there the menu has three items. The first list was `Move left`, `Center`, `Move right`; Kier took the two more on 2026-12-29 (K11).
- R2. The place is kept as a distance from the middle of the page, not from an edge, because the grid stands from the middle too: after a resize the window covers the same tiles. Cost: a window moved to the edge does not stay at the edge when the page grows.
- R3. A window can be dragged by its whole head, not only by the handle. Cost: the title cannot be selected as text.
- R4. An arrow moves by 16 px, with Shift by 64 px. From the middle to the edge of a page of 1280 px that is 7 presses with Shift. Cost of a smaller step: more presses.
- R5. In the settings a press outside closes from every step but one, as `docs/window-shell.md` R3 says: the settings write at once. The exception is `Import bookmarks` with changed marks (K7). A file that was only chosen, there or in `Import grid`, does not hold the window: it is one press to choose it again. Cost: in one window of the settings a press outside sometimes does nothing.
- R6. No message says that the window has moved, neither on the page nor to a screen reader. The focus stays on the handle. Cost: who does not see the page is not told the result. For a window that was narrow nothing else has changed for them. Wide settings change their name from `Settings` to that of the shown step, the four tiles leave the tree and the arrow back comes; that is not told either (accepted exception 9). A wide window of a link that shows a step takes the name of that step in the same way.
- R7. A word of a title is never broken. Where one does not fit beside the buttons the title gets a line of its own under them; the handle stays, because on a narrow page it is the only way to move without dragging. It is a rule of the shell, for every window with its head, not only for those that move: the picture of a confirmation, which leaves when the window does not fit, counts the higher head. Cost: such a window is one line higher; with the font of the browser at 16 px it happens nowhere.
- R8. Titles whose words fit wrap beside the buttons, as today. The handle takes 36 px, so on a page narrower than 337 px `Backup and import`, and at 320 px `Import bookmarks` too, take two lines at 16 px instead of one. Cost of a line of its own for these too: at 320 px a gap over the title that nobody needs.
- R9. A drag that makes a wide window narrow keeps the pointer on the head: the narrow window stands so that the pointer has the same share of its width as it had of the wide one, and the same distance from the top edge where the limits of decision 6 allow it: a higher narrow window stands at the limit, keeps the share of the width and follows the pointer from there. A window that comes up to the limit has the pointer lower than its head: 38 px lower for `Edit link` at 800 px of height. Cost: the window jumps under the hand at the first 6 px.
- R10. `Center` gives a moved window its wide look back, and so does a new opening. Nothing else does, also not a drag back to the middle: a look that flips at a place would flip under the hand. Cost: a person who dragged the window back keeps the narrow one until `Center`.
- R11. A wide window that is moved shows what stood on the right of it: settings that were only opened and then moved show the step `Appearance` with the arrow back, not the four tiles. It follows from K10 and from `docs/wide-windows.md` decision 4, where the shown section stays open in the narrow look. The one exception of that decision, an `Appearance` that the window opened by itself when the page grew, does not hold for a move: the person looks at the section while they move the window. From then on the section counts as opened by the person, after `Center` too: a page that then gets narrow shows it with its arrow back. A move that is given up is none, and there the exception holds as before (decision 12). Cost: who wants the tiles presses the arrow.
- R12. The change of look has no motion: the narrow window stands at its new place at once, and so does the wide one after `Center`. A glide between two windows of 720 and 360 px would show neither. Cost: one press of the menu jumps where the others glide.
- R13. What the window does by itself is stronger than the hand: a step that changes, a write that begins and a window that closes end a drag where the window stands and close the menu. Cost: the hand has to take the window again.

## Decisions

1. **Which windows** (K8).

   | Moves | Does not move |
   |---|---|
   | the settings: the first screen and every step, also `City`, `Import grid` and `Import bookmarks` | `Delete link?`, `Hide …?`, `Tidy up the grid?`, `Size for all tiles`, `Reset grid?` |
   | `Add link`, `Edit link` with their steps | the first run |
   | `Edit weather` | |
   | the city window (title `City`, opened by the tile `Set a city`) | |

   A window that does not move has no handle, no cursor of a hand, and its head cannot be dragged.

2. **The handle** (K9). A button of 36×36 px with six dots, between the title and the close button. Its right edge touches the left edge of the close button; both are on one line. The arrow back, the title and the close button stand where they stood; the title only has 36 px less room. In the wide look it stands in the right head row, before the close button, also where that row has no name. It looks as the other two buttons of the head: no ground at rest, a ground under the pointer and in focus, a ring in focus. The two buttons touch, so the ring of the one in focus lies over the other and is whole on all four sides. While its menu is open it has the ground of `--soft-fill`.

   **The title** wraps between words beside the buttons, as today. When a word does not fit there, the whole title goes to a line of its own under the buttons, from the left edge of the content to the right one (R7). The buttons stay in the first line, where they are with a title of one line; the arrow back at the left, the handle and the close button at the right. A screen reader meets the title where it did. Only a word that does not fit even in a whole line is broken, so that nothing is cut: at 320 px that begins above a font of 32 px. The line is chosen with the handle in place, also when the handle then has no room and leaves. In the wide look every title fits: the columns grow with the font and the buttons do not.

   **The icons** are drawn by this project by `docs/icons.md`: the handle is `grip`, six dots; the items are `arrowLeft`, `arrowUp`, `center`, `arrowDown`, `arrowRight`. The three new arrows are `arrowLeft` turned; `center` is the four corners of a frame with a dot in the middle.

3. **Dragging.**
   - The window is dragged by its head: by the title, by the empty places and by the handle. In the wide look that is decision 12. The arrow back, the close button, the menu, the body and the foot do not start a drag, so text in fields is selected as before.
   - Only the main button of the mouse, one finger or a pen. A drag starts after 6 px, as with a tile; less is a press.
   - The window follows the pointer at once, without a delay or a glide, and stops at the limits of decision 6. The pointer may leave the page; the window goes on following it.
   - **The focus stays where it was**, also in a field with its cursor. Only a drag by the handle with a mouse or a pen gives the focus to the handle, as a press on any button does; a finger leaves the focus where it was there too.
   - The release ends the drag. It presses nothing: a drag by the handle does not open its menu, and a release over the page does not close the window.
   - Escape during a drag brings the window back to where the drag began. So does a drag that is broken off: the system takes the pointer away (`pointercancel`), the browser loses the focus, or the page gets a new size, which then counts for the window as it was before the drag. The look comes back too, and with it everything that went with it (decision 12), and a window that was in the middle counts as not moved. Escape then does nothing else.
   - A step that changes and a write that begins during a drag end it where the window stands (R13). The pointer does not move the window any more, and its release presses nothing, in the window, on the ground or, when the window has closed, on the grid.
   - During a drag the arrows, Enter and Space on the handle do nothing.
   - The cursor is an open hand over the head and a closed one during a drag.
   - By a finger the head does not scroll the page. In a low window, where the whole card scrolls, a move up or down over the head scrolls the card and a move sideways drags the window.

4. **The arrow keys** on the handle move the window by 16 px, with Shift by 64 px, at once. At a limit they do nothing: a window that was not moved does not count as moved by it. With Ctrl, Alt or Cmd they stay with the browser. A held arrow goes on moving.

5. **The menu.** A press on the handle, Enter or Space opens it, a second press closes it.
   - **Items**, from top to bottom: `Move left`, `Center`, `Move right`. `Move left` and `Move right` put the window 16 px from that side and leave its height on the page as it is. `Center` puts it where it would stand if nobody had moved it, on both axes: on a step that is the top edge of the opening, not the middle for the height of this step. From then on it counts as not moved.
   - **On a narrow page** (R1): `Move left`, `Move up`, `Center`, `Move down`, `Move right`. `Move up` and `Move down` put the window 16 px from the top or the bottom and leave it where it is sideways.
   - Less than 16 px of room on an axis counts as none, and its items are not there: on a page up to 407 px wide the menu is `Move up`, `Center`, `Move down`. An item whose place the window has already stays in the menu; pressed, it closes the menu as any other and moves nothing.
   - **After an item** the menu closes, the focus is on the handle and the window glides to its place in 200 ms, with reduced motion at once.
   - **Look:** that of the menu `Add` (`docs/confirmations.md` decision 11), by the same classes: 220 px wide, items at least 44 px high, an icon of 18 px and 10 px to the word, the fill under the pointer, the stronger fill and the ring inside in focus. If the menu `Add` changes, this one changes with it.
   - **Place:** 6 px under the handle, right edge to right edge; above it when there is no room below; with room on neither side 8 px from the top edge of the page, over the handle; never nearer than 8 px to the edge of the page. It lies over the window and is not cut by it, but it belongs to the dialog: in the document it stands inside the `role="dialog"` element, so that `aria-modal` does not hide it. A menu that is higher than the page less 8 px at the top and at the bottom scrolls inside itself.
   - **Keys:** the focus goes to the first item. Up and Down go round, Home and End go to the ends, Enter and Space press, Escape closes only the menu, Tab closes it with the focus on the handle.
   - It also closes, and presses no item, by a press outside it and by a resize. The press that closes it does not close the window; inside the window the press does what it does otherwise.
   - It closes when the window changes by itself: the step changes, a write begins, the handle moves for any reason (a scroll, a list or an error that makes the window grow at its limit) or leaves, or the focus goes out of the menu.
   - **The focus after it:** if it was in the menu and neither a press nor the window puts it somewhere else, it goes to the handle, and to the close button where there is no handle. It is never on the page.
   - Of a quick series of presses only the first counts, on the handle and on an item: a menu that stands over the handle is not pressed by the second click of a double one. After an item the rest of the series presses nothing at all: not what lay under the menu, in the window or on the page, also where rule 4 of the shell counts every press (rows, choices), and the focus stays on the handle. The next single press counts at once.

6. **Limits.** The window is always whole on the page and at least 16 px from every edge, as today. That is where dragging, arrows and menu end. A window that takes the whole height moves only sideways, one that takes the whole width only up and down. With less than 16 px of room on both axes there is no handle and no drag; if the handle had the focus, it goes to the close button. When there is room again, the handle is back. The room is always counted for the window as it is with the handle: a title that needs a second line only because of the handle goes back to one line when it leaves, and the window that is lower then does not bring the handle back.

7. **The place.**
   - A window opens in the middle, every time. Nothing is stored and other tabs do not know of it.
   - A window that was not moved behaves as today, by rule 7 of the shell.
   - A moved window keeps its place through steps and back. Its top edge stays; if the next screen is higher, the window goes up only as far as the bottom needs, and comes back on the way back.
   - When something appears in the window (an error, a list of cities), it grows down from its top edge and goes up only at the limit, as today.
   - Every move of a person that changes the place sets a new one, on both axes, from where the window stands at that moment. A window that a small page or a high step holds away from its place and that is then moved sideways does not go back to the old height.
   - When the page gets a new size, a moved window keeps its distance from the middle of the page (R2), is pulled inside where that is not possible, and is back at its distance when the page grows again.

8. **A press outside** (K7).
   - **Unsaved changes** are there when `Save` or `Add`, pressed now, would store something other than what the window opened with, or would refuse something that was put in. The second is every text that `Save` or `Add` does not take (an address, a name that is too long, an emoji, the address of a picture, a colour), `Emoji` chosen with nothing in its field, and a picture that is still being read. A change in a window that cannot be saved counts too: in `Add link` a name or a size without an address is an unsaved change. What the draft only remembers does not count: the emoji after `Letter` → `Emoji` → `Letter`, the address of a picture under another icon, an own colour under `None`. A change that was changed back is none, and so is what a save evens out by itself: a space around a text, the slash at the end of an address without a path.
   - **By window.** `Edit link`: against the link as the window opened with it, any field or choice on any step; what another tab stored meanwhile does not count. `Add link`: against the empty window as it opened. `Edit weather`: the size, `Alignment` and `City name`, by the comparison of its decision 7. `Import bookmarks`: the marks on the folders against those the step opened with, only while this step is shown; the arrow back leaves them behind as today.
   - With unsaved changes the press does nothing. The close button and Escape close as before and throw the changes away without a question.
   - Without them, on every other screen of the settings (R5) and in the city window, it closes the window, as today.
   - While the menu is open the press only closes the menu.
   - **It never takes the focus**: whatever has it in the window keeps it, in all windows of the grid with a ground behind them, the confirmations too. That includes the press while a window writes (defect 331, `docs/confirmations.md` decision 9).
   - The guards of today stay: 300 ms after the opening and the second click of a double click it does nothing; while a window writes it does nothing.

9. **The ground** (K6) is the same behind a window that stands in the middle and one that was moved: 50 % black over the whole page, both themes. The grid behind it cannot be used. No tile is lit up. The new look of a tile is seen on the stage of its window, the old one on the grid.

10. **While a window writes** (`isBusy`) it is not moved: no drag, no arrows, no menu. The handle keeps its look, as the close button does; the cursor over the head is `wait`, not a hand. A write that begins while the window is dragged or its menu is open ends both (decisions 3 and 5). A work that does not hold the window (reading a file, looking for a city, saving a city) does not stop the moving either.

11. **Quick presses.** For 300 ms after a screen was shown a press on the head starts no drag and opens no menu (rule 4 of the shell). Keys are not held back.

12. **A wide window that is moved** (K10).
    - A window in the wide look takes the narrow look at the first move: the start of a drag (6 px), an arrow key that moves it, `Move left` or `Move right`. From then on it is a moved window like any other: 360 px wide, with every rule above. The change has no motion (R12).
    - The change of look is that of `docs/wide-windows.md` decision 2: the step, the draft and typed text, the marked choices, a running work, the scroll and the focus are kept. A section of the settings is shown as the step with the arrow back to the tiles, whoever opened it (R11). If the focus was on a section tile, it goes to the default control of the step, as at a narrower page. Nothing is written and no request leaves.
    - **Where it stands.** A drag: by R9. Arrows: its middle moves by the step from where the middle of the wide window was. `Move left` and `Move right`: 16 px from that side. Whether an arrow has somewhere to go is counted with the narrow window, and no arrow moves the window the other way: where the narrow window has no room in that direction, the window stays wide and in its place. The top edge stays, and goes up only as far as the narrow window needs to keep 16 px (rule 7 of the shell).
    - `Center`, a drag given up (decision 3) that began in the wide look, and a new opening give the wide look and its place back. In the settings the section that is shown then stands on the right; from the tiles `Appearance` does.
    - **A move that is given up leaves no trace.** After a drag given up (decision 3), and after an arrow that had nowhere to go, the window is as if nobody had touched it: the section, the focus (also on a section tile, which the narrow look takes away) and what the page does next. Settings whose `Appearance` was opened by a page that grew go back to the four tiles when the page gets narrow, under the terms of `docs/wide-windows.md` decision 4: the focus in the right column, on the handle too, keeps the section.
    - A new size of the page changes nothing about the look of a moved window: it stays narrow on a page that grows. `Center` gives a window that was moved on a small page the look of the page as it is now. A window that was not moved follows the page, as `docs/wide-windows.md` says.
    - The head of a wide window is one strip over both columns: the row of the title on the left with the 20 px over it and beside it, the 12 px between the columns, and the right head row with the name in it. Nothing else drags: not the section tiles, not the stage, not the rest of the left column.
    - A wide window always has its handle, also where the card itself takes the whole page: the narrow window it becomes has room at both sides on every page of 768 px and more. Its menu has three items.

13. **The buttons of the head answer over their whole height** (row 369 of the private list of defects). Today the lower 5 px of the arrow back and of the close button lie under the body of the window: they look like the button, and a press there does nothing. The handle stands in the same strip, so this run puts the buttons of the head over the body, in every window of the shell. Nothing looks different.

## Texts

| Where | Text | Seen |
|---|---|---|
| the handle, name | `Move window` | screen readers |
| the handle, description | `Arrow keys move the window` | screen readers |
| the menu, name | `Move window` | screen readers |
| items | `Move left`, `Move up`, `Center`, `Move down`, `Move right` | in the menu |

There are no new messages, errors or empty states: moving writes nothing, reads nothing and cannot fail.

## Controls

| Control | Name | Size | Focus | Contrast |
|---|---|---|---|---|
| the handle | `Move window`, a button with a menu (`aria-haspopup`, `aria-expanded`) | 36×36 | a ground and the ring of the head's buttons | the dots 3:1 to every ground of the button |
| an item of the menu | its words | the width of the menu, at least 44 px high | a fill and a ring of 2 px inside | text 4.5:1, the ring 3:1 |

**Tab:** the arrow back (on a step), `Move window`, `Close`, then the controls as before. In the wide look the left column comes first, as `docs/wide-windows.md` decision 10 says, then the right head row in this order: the arrow back, `Move window`, `Close`. Shift+Tab goes the same way back. The focus at the opening and after a step does not change: it never goes to the handle by itself. The items of the menu are no stops.

The trap of Tab does not count `textarea` and `select` (defect 329). Nothing here is one, so it is not in the way: the handle is a button and is counted.

In forced colors the handle and the menu have edges of the system; an item has no edge, only an outline when it has the focus.

## Contract of the shell

```js
createWindowShell(root, {
  movable: false,         // true: the handle, the drag, the arrows and the menu
  isDirty: () => false,   // true: a press outside does nothing; a step can return a hook of the same name from `build`
  // onClose, isBusy, close, above, wide: as before
});
shell.fitTitle();         // the line of the title is chosen now: for a caller that measures the head before the window is shown (the confirmations)
shell.outside();          // the caller calls it for a press on its backdrop: nothing for the press that closed the menu, while isBusy(), isDirty() or the hook of the shown step; else onClose
```

- The caller keeps its backdrop, its 300 ms guard and its guard of the second click, and calls `outside()` instead of closing. It cancels the default of `mousedown` on the backdrop.
- The shell hears Escape before the caller while a drag or the menu is there, so a caller with an Escape of its own (the city window) needs nothing new.
- `root.dataset.movable` is `"true"` while there is room; `data-moving` is there during a drag. The place is `--window-x` (from the middle) beside `--window-top`. `data-below` on the head: the title has its own line.
- `movable` needs `close: true`: the focus goes to the close button when the handle leaves.
- The rule of the look stays in one place of the shell: wide when the window has a wide look, the page holds it and the window is not moved. No window asks whether it was moved.
- The change of look is the one of `docs/wide-windows.md`: the same code runs for a new size of the page and for a move.

## Acceptance scenarios

All by E2E `dg-125-movable-windows.mjs`, group = number, unless another way is named. "The windows that move" are: the settings and one step of it, `Add link`, `Edit link` and one step, `Edit weather`, the city window. Page 760×800 unless named: there every window is narrow. AS-MVW-28 to AS-MVW-31 and AS-MVW-33 are about the wide ones, at 1280×800 unless named. Measures ±0.5 px.

### AS-MVW-01 The handle
- When: each window that moves is opened, and a step where there is one, in both themes
- Then: the handle is 36×36, its right edge is the left edge of the close button and their middles are on one line; the arrow back, the title and the close button have the places they have on the base build; the handle has the name, the description and `aria-haspopup="menu"`; the window stands where it stands on the base build
- Verified by: E2E `dg-125`, g1; the look by the final design review against variant A of `Q-81-handle.png`

### AS-MVW-02 Dragging
- Given: `Edit link`, the focus in `Name` with the cursor in the middle of the text
- When: the window is dragged by the title by +150, +40; then by the empty place beside the title by −150, −40; then by the handle by +150, 0
- Then: the window has moved by exactly the way of the pointer, the first two leave the focus and the cursor in `Name`, the third leaves it on the handle; no menu is open; the draft is whole; nothing is written
- And: over the title, the empty places and the handle the cursor is `grab`, during the drag `grabbing`, over the close button and an item of the menu `pointer`
- Verified by: E2E `dg-125`, g2

### AS-MVW-03 What does not drag
- When: the pointer goes 200 px from a field, the stage, the arrow back, the close button, an item of the menu, a button of the foot; from the title with the right button; from the title by 3 px
- Then: the window has not moved; the text in the field is selected; after 3 px on the handle its menu opens, on the title nothing happens
- Verified by: E2E `dg-125`, g3

### AS-MVW-04 The limits
- When: the window is dragged 3000 px to each of the four corners, also with the pointer outside the page
- Then: it stands 16 px from both edges of that corner, whole; the page does not scroll and has no scrollbar
- Verified by: E2E `dg-125`, g4

### AS-MVW-05 A drag that is given up
- When: Escape is pressed during a drag and the pointer moves on and is released; the same with `pointercancel`
- Then: the window is where the drag began and stays there; it is open; the next Escape does what Escape does; an arrow and Enter during a drag by the handle change nothing and open no menu
- And: the same with a `blur` of the page. When the page goes from 760×800 to 700×800 during the drag, the window stands where one that was not dragged stands at 700×800, and the pointer does not move it
- Verified by: E2E `dg-125`, g5

### AS-MVW-06 The arrow keys
- When: on the handle each arrow is pressed once, then with Shift, then held to the limit; then with Ctrl, Alt and Cmd
- Then: 16 and 64 px in that direction, the limit is not passed, the focus stays on the handle; with the other keys the window does not move. At 320×640 a window that was not moved gets ArrowRight, which has no room, and the page goes to 320×560: the window is in the middle, as without the key, also after a step of another height was opened between the two
- Verified by: E2E `dg-125`, g6

### AS-MVW-07 The menu
- When: the menu is opened by a press, Enter and Space, walked by Up, Down, Home and End, closed by Escape, Tab, Shift+Tab, a second press, a press in the window, a press outside, a resize
- Then: the items, names, sizes and distances are those of decision 5; the focus is on the first item, and after closing on the handle (after a press in the window where that press puts it); the menu stands 6 px under the handle, and where there is no room below, 6 px over it (at 751×800 the step `Appearance` of the settings at the lower limit, five items; the first screen has room below there), both times whole on the page; the window is open every time and has not moved; `aria-expanded` follows; the menu is a descendant of the `role="dialog"` element and is not cut by the card
- Verified by: E2E `dg-125`, g7

### AS-MVW-08 Moving by the menu
- Given: a window that was moved up by the arrows
- When: `Move left`, `Move right`, `Center`
- Then: x is 16, then the width of the page less 16 less the width of the window, both with the height unchanged; then the place of the opening; the focus is on the handle; the glide takes 200 ms, with reduced motion there is none
- And: an item whose place the window has is there and changes nothing. The settings are moved, `Appearance` is opened, `Center` is pressed: the window is at the place of its opening (at 760×800 200, 224, not 200, 280), and Back leaves it there. The same after a resize on the step: it is where a window that was never moved would be
- Verified by: E2E `dg-125`, g8

### AS-MVW-09 Narrow pages
- When: the settings are opened at 752, 751, 500, 336 and 320 px width with 800 px height
- Then: three items at 752, five at 751 and 500 in the order of decision 5, `Move up`, `Center`, `Move down` at 336 and 320; `Move up` and `Move down` go to 16 px; the menu is whole on the page, 8 px from its edge at least, also on the step `Backup and import` at 500×320 with the window at the lower limit, where it fits neither under the handle nor over it; nothing scrolls sideways
- Verified by: E2E `dg-125`, g9

### AS-MVW-10 Steps keep the place
- Given: the settings, moved to the lower limit
- When: a lower step is opened, moved to its limit, left by Back and opened again; the same with `Edit link`
- Then: the top edge stays when a step opens; the higher screen goes up only as far as it needs to be whole; the lower one is where it was left
- And: in `Import grid` a file that is none is chosen in a moved window, with room under it, then at the lower limit: the error makes the window grow down from the same top edge, in the second case it goes up only by what is missing to 16 px from the bottom
- Verified by: E2E `dg-125`, g10

### AS-MVW-11 A new opening
- When: a moved window is closed by the close button and opened again, and after a reload
- Then: it stands in the middle; `chrome.storage` has not been written and has no new key
- Verified by: E2E `dg-125`, g11

### AS-MVW-12 The page gets another size
- Given: the settings moved by +160, +192; another time not moved
- When: the page goes from 760×800 to 700×800, 600×500, 320×300 and back to 760×800
- Then: at each size the moved one is whole and at its distance from the middle or at the limit; at the end it is where it was; the one not moved is in the middle at each size, as on the base build
- And: at 600×500 the moved one gets ArrowLeft and the page goes back to 760×800: its top edge and its middle have the distance from the middle of the page that they had after the key
- Verified by: E2E `dg-125`, g12

### AS-MVW-13 No room
- When: the settings are at 320×300 px, opened there and resized to it with the focus on the handle; then the page grows
- Then: there is no handle and the head does not drag; the focus is on the close button, also when the menu was open and had it; the handle is back and can be used
- And: the steps `Backup and import` and `Import bookmarks` at 320 px width, from 290 to 400 px of height in steps of 1 px, up and down: at each height the handle is there or not, the same both ways and after two more frames, and it leaves once and comes back once
- Verified by: E2E `dg-125`, g13

### AS-MVW-14 Low windows
- Given: 760×600, 760×360, 760×300, 760×230 and 760×150 px; `Edit link` and the settings
- When: the window is dragged sideways and the menu is opened; at 760×230 the card is scrolled with the menu open
- Then: rules 6 and 7 of the shell hold after each move: head and foot in view, or the card scrolls; the menu is whole on the page, at 760×150, where it is higher than the page less those edges, it keeps 8 px from both edges and scrolls inside itself, and End brings the last item into view whole; at 760×360 `Edit link` takes the whole height: ArrowUp and ArrowDown do nothing, ArrowRight moves it, the menu is `Move left`, `Center`, `Move right`; the scroll that takes the handle away closes the menu with the focus on the handle; the scroll of the body is where it was after a drag
- Verified by: E2E `dg-125`, g14

### AS-MVW-15 A press outside with unsaved changes
- Given: `Add link` with one letter in `Link`; `Edit link` with a changed name, with a changed colour on its step, with a colour text that does not read, with a picture still being read, with `abc` as the emoji, with `Emoji` chosen and nothing in its field, with a name of 101 characters; `Add link` with a name only and with another size only; `Edit weather` with each of its three choices changed; `Import bookmarks` with one folder unmarked
- When: the ground is pressed; then the change is changed back and the ground is pressed again; in a second run the close button, in a third Escape
- Then: the first press changes nothing, the focus and the draft included; the second closes; the close button closes at once, Escape goes a level back or closes, both without a question; nothing is written
- And: in `Edit link` of a link with a letter `Letter` → `Emoji`, an emoji, → `Letter`; an own colour, then the stored choice again; in `Add link` a letter typed and deleted; in `Edit link` a space after the name, after the emoji and after the address of the picture, and the slash at the end of that address, one without a path, taken away: the first press on the ground closes the window
- Verified by: E2E `dg-125`, g15

### AS-MVW-16 A press outside without them
- When: the ground is pressed with each window that moves untouched, also after a drag, with the settings on a step, with a file chosen in `Import grid` and in `Import bookmarks` and nothing else touched, with a text in the field of the city window
- Then: the window closes; the focus goes where it goes today; edit mode stays as it was
- Verified by: E2E `dg-125`, g16

### AS-MVW-17 The focus after a press outside
- Given: every window with a ground on the grid page, the five confirmations too
- When: the ground is pressed when that does nothing: with the menu open, with changes, within 300 ms, during a write that then fails
- Then: `document.activeElement` is inside the window; Tab goes on from there; AS-CNF-16 of `docs/confirmations.md` passes as it is
- Verified by: E2E `dg-125`, g17, and `dg-124`, g16

### AS-MVW-18 While it writes
- Given: (a) `Edit link` and `Import grid` with a write held by the test; (b) the city window while it searches and while a city is saved, and `Import grid` while a file is read
- When: a drag, the arrows, Enter on the handle, a press on it
- Then: the windows of (a) do not move and open no menu, with the cursor `wait` over the head and the handle, and are free again after a write that fails, with the error in view and the place kept; the windows of (b) move and open the menu as at rest
- Verified by: E2E `dg-125`, g18

### AS-MVW-19 Quick hands
- When: the head is dragged at once after the opening and after a step; the handle is double clicked; the handle is pressed ten times quickly; `Center` and `Move left` are double clicked, on the step `Appearance` at 760×800 over a picture of a theme and on `Backup and import` over its rows; a drag ends over a tile, over the ground and over the close button
- Then: the early drag does nothing; the double click leaves the menu open with the focus on an item and the window where it was, also on the step `Backup and import` at 500×320 at the lower limit, where the menu stands over the handle; after ten presses in one series the menu is open, once, with the focus on an item; the double click on an item does what one press does: the theme, the step and the storage are unchanged, no file is saved, the focus is on the handle, and a single press after it works; the end of a drag presses nothing. The double click on `Move left` is checked with ordinary motion: with reduced motion the second click falls on the ground
- Verified by: E2E `dg-125`, g19

### AS-MVW-20 The full circle of Tab
- When: in each window that moves and on one step of each, Tab goes round from the first and Shift+Tab from the first and the last stop
- Then: `Move window` stands once, between the arrow back (or as the first stop) and `Close`; the others are those of the specs of the windows in their order; the focus at the opening is that of the base build
- Verified by: E2E `dg-125`, g20

### AS-MVW-21 Long titles and large text
- When: every title of the windows that move is shown at 760×800, 337×640, 336×640, 320×640 and 320×300 px with a font of the browser of 16, 20, 24 and 32 px, on a first screen and on a step as it comes
- Then: no word is broken, nothing is cut, no title reaches a button and nothing scrolls sideways; a title is under the buttons exactly when one of its words is wider than the room beside them (the handle counted, also where it leaves), and then the buttons are where they are with the title `About`; elsewhere it wraps beside them. The step `Appearance` is beside at 16 and 20 px everywhere; at 320×640 it is under them at 24 and 32 px, at 336×640 and 337×640 only at 32 px. At 16 px no title is under the buttons, at 760 px every one has one line, at 337 px too; at 336 px only `Backup and import` has two, at 320 px also `Import bookmarks`, both only where the handle is (at 320×300 it is not, and they have one)
- And: the menu shows its words whole; at 320×300 and 32 px the whole card scrolls, title and buttons with it
- Verified by: E2E `dg-125`, g21; the look by the final design review against `Q-81-title-line.png`

### AS-MVW-22 Contrast and forced colors
- When: the handle at rest, under the pointer, in focus and with its menu open, and the items at rest, under the pointer and in focus are measured in both themes; then in forced colors and with more contrast
- Then: the numbers of "Controls"; the ring of the handle and of the close button holds 3:1 on each of the four sides, in both looks; in forced colors the handle and the menu have an edge and the item in focus an outline
- Verified by: E2E `dg-125`, g22

### AS-MVW-23 A finger
- Given: a touch screen, 500×800; and a low window at 760×230
- When: the head is dragged by a finger; the handle and an item are tapped; in the low window the finger goes up over the head, then sideways
- Then: the window moves by the way of the finger, the focus stays where it was, also after a drag by the handle, and the page does not scroll; the taps open the menu and move the window; in the low window the card scrolls, then the window moves
- And: at 1280×400 the wide `Edit link` follows a finger on its title sideways and becomes narrow
- Verified by: E2E `dg-125`, g23

### AS-MVW-24 The other windows stay
- When: the five confirmations and both steps of the first run are compared with the base build, at rest and after an attempt to drag the head
- Then: not one pixel differs; there is no handle
- And: on 1280×800 both steps of the wide first run are not dragged and have no handle
- And: with a font of 32 px no word of their titles is broken (R7): `Hide temperature?` and `Hide precipitation?` have the title under the button at 320 px, `Hide precipitation?` at 336 px too, no other title of theirs at any width from 320 px. This is the one difference to the base build. The picture of a confirmation is there exactly while the window with that head fits (AS-CNF-21 passes as it is)
- Verified by: E2E `dg-125`, g24

### AS-MVW-25 The ground
- When: the page behind each moved window is compared with the same page behind the window in the middle, both themes, outside both places and the shadows round them
- Then: not one pixel differs
- Verified by: E2E `dg-125`, g25; the look by the final design review against variant A of `Q-78-backdrop.png`

### AS-MVW-26 A full grid
- Given: 200 links
- When: `Edit link` is dragged across the page
- Then: the grid is not drawn anew (no node of it is added, removed or changed), nothing is written, no request leaves
- Verified by: E2E `dg-125`, g26

### AS-MVW-28 A wide window becomes narrow
- Given: the settings as they open, `Add link`, `Edit link` on `Color`, `Edit weather`, each opened anew for each way
- When: it is moved by `Move left`, by `Move right`, by ArrowLeft
- Then: it is 360 px wide; before the move the handle stood against the left side of the close button in the right head row and the circle of Tab had it once, between the arrow back (or first of the right head row) and `Close`; by the menu it stands 16 px from that side, by the arrow its middle is 16 px left of the middle of the page; the menu had three items; the step, the draft and the focus are as before the move; the settings show the step `Appearance` with its arrow back, and Back leads to the four tiles in the same place; nothing is written
- And: settings that were opened on the tiles at 700×800 and stand wide at 1280×800 with the focus on the tile `Appearance` show the step `Appearance` too when they are dragged, with the focus on the marked theme
- And: the change has no motion, also without reduced motion: at the first frame after the press the window stands at its place
- Verified by: E2E `dg-125`, g28; the look by the final design review

### AS-MVW-29 A drag from the wide look
- Given: `Edit link` with a changed name, the focus in `Name`
- When: it is dragged by the title of the left column, then, opened anew, by the empty place of the right head row, by 6 px and more
- Then: it is narrow at the first 6 px, the pointer has the same share of the width, and it follows the pointer from there; the same with `Edit weather`, where the distance from the top is kept too (±1 px); `Edit link`, higher than the room under its old top, goes up from 180 to 142 and stands 16 px from the bottom; the draft, the focus and the cursor in the text are kept
- And: 200 px from a section tile of the settings, and in `Edit link` from the stage and from the empty lower part of the left column, each opened anew: the window is wide and where it was
- Verified by: E2E `dg-125`, g29

### AS-MVW-30 The wide look comes back
- Given: `Edit link` moved from the wide look
- When: (a) `Center`; (b) a drag back to the middle; (c) close and open; (d) on a window opened anew, a drag and Escape before the release
- Then: (a), (c), (d): the window is 720 px in the place of its opening, the draft as it was in (a) and (d); (b): it stays narrow
- And: settings opened on the tiles at 700×800 stand wide at 1280×800 with the focus on the tile `Appearance`. They are dragged by the title and given up by Escape, another time by `pointercancel`: the focus is on the tile again, and at 700×800 the four tiles are back. After ArrowLeft, `Center` and the focus on the tile `City` the page of 700×800 shows the step `Appearance` with its arrow back
- Verified by: E2E `dg-125`, g30

### AS-MVW-31 The page and a moved wide window
- Given: a window moved from the wide look at 1280×800
- When: the page goes to 700×800 and back; during a slow work that does not hold the window it is moved
- Then: it is narrow all the time and at its distance from the middle or at the limit; a window that was not moved is wide at 1280 and narrow at 700; the work ends with the same result, message and focus
- Verified by: E2E `dg-125`, g31

### AS-MVW-32 The lower edge of the head's buttons
- When: the arrow back, the handle and the close button are pressed by a mouse at each of their 36 lines, in a narrow and in a wide window, in `Delete link?` and on step 1 of the wide first run (its stepper has no button: nothing changes)
- Then: every press reaches the button, the lowest 5 px too; on the base build they do not; the body under them looks the same
- Verified by: E2E `dg-125`, g32

### AS-MVW-33 Up and down from the wide look
- When: ArrowUp and ArrowDown are pressed on the handle of the settings and of `Edit link` at 1280×800, and of `Edit link` at 768×392, each opened anew
- Then: the settings are narrow, 16 px higher or lower, their middle where it was; `Edit link` goes up to 142 with ArrowUp, and with ArrowDown stays wide where it was, because the narrow window has no room down; at 768×392 neither key does anything. Where the window stayed, the page made 100 px higher shows it wide in the middle, as without the key
- And: settings opened on the tiles at 700×392 stand wide at 1280×392; ArrowUp on the handle does nothing; with the focus on the tile `City` the page of 700×392 shows the four tiles
- Verified by: E2E `dg-125`, g33

### AS-MVW-34 The window changes by itself
- Given: answers that the test holds for more than 200 ms and then lets go: (a) the city window at the lower limit, the list of cities; (b) `Import grid` on a grid that is not the starter one, a grid file that is read; (c) `Edit link` with `Save` pressed while a picture is read, the write once stored and once refused, (b) and (c) with room under the window; (d) the city window, a city that is saved
- When: the answer comes while the menu is open; opened anew, while the window is dragged, and the pointer then goes on and is released, over the ground too. In (c) the answer that meets the menu or the drag is the end of the reading; that of the write is let go after it
- Then: the menu is gone each time, and the focus is where the window puts it, else on the handle; after a drag it is where the window puts it, else where it was; never on `body`; in (a) the window goes up only by what the list needs, and the drag goes on; in (b) and (c) the window stays where the answer met it, whatever the pointer does, and the release presses nothing; after the refused write of (c) the window can be moved again; in (c) stored and (d) the window is closed and nothing on the grid is pressed or moved
- Verified by: E2E `dg-125`, g34

### AS-MVW-27 The package
- When: `npm run zip` is run
- Then: at most 7500 bytes more than the `main` last merged into the branch (335 910 bytes at `2b4fde3`, so 343 410), no file more, under 400 000 bytes in all. It was 6000 until 2026-12-30: the package was 340 887 bytes with the handle and its menu, before the wide look and the unsaved changes, because the rules that came after the prototype (R13, the focus after the menu, a drag given up by `blur` and by a new size) are not in the estimate
- Verified by: `test/buildZip.test.js` and the size written in the report

## Affected earlier scenarios

The list by file and line is in the plan. By kind:
- **The circle of Tab** in the windows that move gets one stop before `Close`: `docs/window-shell.md` AS-WSH-04, `docs/bookmarks-import.md` (its circle), AS-FRC-24, `docs/link-window.md` (its circle), AS-WTW-15, `docs/wide-windows.md` (its circles of the settings, the link windows and `Edit weather`).
- **The title of the head** is 36 px narrower where the handle stands. On a page of 320×600 the handle leaves when a choice makes the window as high as the page, and the title takes its room. A title that had two lines only because of the handle (`Backup and import`, `Import bookmarks`) then has one, and the rows under it stand one line higher; elsewhere no control moves.
- **The list of buttons** of a window, and what a screen reader finds in its head: one more button.
- **A press outside that loses changes:** AS-LNW-04 (the second repeat, and the double click outside after typing) and AS-WTW-08 (the last of three ways) become "nothing happens"; the close button and Escape in them stay.
- **A press outside that a write holds:** AS-CNF-16 and the same case of `Edit weather` press with changed values. They stay, but the changes alone would hold the window now, so the guard of the write gets a case without changes.
- **The head** in comparisons with the base build, pixel by pixel or node by node, of the windows that move.
- AS-WSH-05 stays: it presses the ground on steps without changed marks.

## Measured

On a prototype: the mechanism of this spec put into `main` `2b4fde3` with all its windows and run in Chromium as an extension (private notes, `src/measure/patch-wide.py` beside the pictures).

| What | Result |
|---|---|
| The wide head | the handle at x 635 of 720, the close button at 671, both at y 16, 36×36; the name of the section keeps its place |
| The narrow head at 1280 and 320 px, first screen and step | the arrow back, the title and the close button at the places of `main`; the handle at x 275 of 360 and 203 of 288, the close button at 311 and 239 |
| From wide at 1280×800, the window at 280, 180 | `Move left` 16, 180; `Move right` 904, 180; arrows left and right 444 and 476, with Shift 396; `Edit link` goes up to 142, because it is 642 px high |
| ArrowUp and ArrowDown from wide | the settings 164 and 196, with Shift 244; `Edit weather` 164 and 196; `Edit link` 142 with ArrowUp, stays wide with ArrowDown; the same at 1280×700 and 1280×500 |
| The first 6 px of a drag from wide | 5 px: wide; 6 px: 360 px, the share of the pointer 0.06, 0.67 and 0.91 as before; the distance from the top 30 px as before in `Edit weather`, 68 instead of 30 in `Edit link` |
| Escape, `pointercancel` | 280, 180, 720 px wide; the focus and the cursor in the text where they were |
| What drags in the wide look | the title, the 20 px over it and beside it, the strip between the columns, the empty right head row; not the 6 px under the title, the lower padding, the tiles |
| The page and a moved window | 64 px left of the middle at 1280, 700 and back, narrow all the time; at 320×300 no handle; `Center` at 1280 wide again |
| Settings opened, then moved | the step `Appearance` with its arrow; Escape: the four tiles at the same place; `Center`: wide with `Appearance` |
| Menu at 320 to 1280 px and at 600 to 230 px height | the items of decision 5; whole on the page each time; at 1280×400, where the wide card takes the whole height, from 74 to 220 |
| Steps and resizes in the narrow look | the top edge of the opening after `Center` on a step (224 at 800 px of height), also after Back and after a resize to 700 (230) |
| 16 titles at 336×640, 320×640 and 320×300, font 16, 20, 24, 32 px | no broken word, nothing cut, no scroll sideways; under the buttons as in AS-MVW-21, 9.5 px (24 px) and 16 px (32 px) under them. At 40 px and 320 px `Appearance` is wider than a whole line and breaks |
| Wide titles, font 16, 20, 24 | one line, beside the buttons |
| Errors in a moved window (`Import grid`) | top 433 and 160, both kept, the height from 208 to 239 |
| A press outside: 19 cases in `Edit link`, `Add link`, `Edit weather`, `Import bookmarks` | as decision 8 |
| The cursor | `grab` over the head, the title of the left column and the handle, `grabbing` in a drag, `wait` over all of them while the window writes: no drag and no menu then |
| Presses at each of the 36 lines of the head's buttons | all reach the button; on `main` the lowest 5 do not |
| Contrast, light / dark | dots at rest 18.6 / 14.2, under the pointer and in focus 13.6 / 10.8, menu open 15.3 / 12.6 |
| Touch, by events of the browser | decision 3, also the low window and the low wide one |
| Package | 335 910 bytes on `main`, 340 095 (+4 185) with the prototype, 63 files both |

**The whole E2E of the private repository** was run on the prototype (120 scenarios). What it turned red is in the plan, line by line, and is of the kinds above; it also found three faults of the prototype, corrected there, run again and written into this text: the ring of the handle was covered by the close button, the title of the left column counted as cut, the picture of a confirmation stayed when the higher head left no room for it.

**Not measured:** a real finger, a pen, Windows, a live screen reader; the speed of a drag over 200 links; a move while a slow work runs in the window.

## Review focus

- **Scenarios and states:** the change of look under the hand and the way back from it (Escape, `Center`, a new size of the page); the order of drag, menu, step and window for Escape; `isDirty` on the steps of the link window; a write that fails in a moved window; the place after a step that grows by itself; what the window does by itself under the hand and under the open menu (R13).
- **Look and layout:** the handle and the close button side by side must read as two buttons; long titles; the menu over the fields; a window in a corner in both themes.
- **Accessibility and texts:** the arrow keys are told only to screen readers, the menu has to be enough without them; the focus after every way out of the menu; the handle that leaves with the focus on it; a control that has the focus while the look changes stays whole in view.
- **System:** nothing stored, nothing drawn anew on the grid; the five confirmations and the first run untouched; one mechanism in the shell and none in a window.

## Accepted exceptions

1. The arrow keys have no visible hint. The menu does the same for those who do not know of them.
2. A press outside with unsaved changes gives no sign that it was heard (K7).
3. The dots of the handle have no edge of their own at rest, as the arrow back and the close button.
4. At 800 px of page height the narrow window of a link is about 640 px high and has little room up and down: it is moved sideways.
5. The grid behind the window is dimmed, so its colours are not seen as they are (K6).
6. From 752 px on there is no way to move a window up or down with a pointer alone, without dragging (WCAG 2.5.7): the menu has the three items of Kier's list. The arrows on the handle move it up and down, and what it covers comes free by a move to the side.
7. With a font of the browser above 32 px on a page of 320 px a word can be wider than the window and is broken.
8. The window can stand over the tile that is being edited; it does not step aside (K1).
9. A moved wide window loses its two columns: the tile goes over the controls, and what the person looked at changes place (K10). A screen reader is not told of it (R6): in the settings the dialog has another name and the tiles are behind the arrow back.

## Non-goals

- A live preview on the grid (K5), a light on the edited tile, use of the grid behind the window.
- Remembering the place, also within one page (K2).
- Changing the size of a window by hand, more than one window at a time.
- Moving the confirmations and the first run.
- A question before unsaved changes are thrown away.

## Documents that change with the code

`docs/window-shell.md` (the contract, the markup, rules 2, 3, 4 (the exception of decision 5), 6 and 7, R3, the exception of the broken title), `docs/wide-windows.md`, `docs/link-window.md`, `docs/weather-window.md`, `docs/first-run-city.md`, `docs/bookmarks-import.md` and `docs/confirmations.md` by the table in "Status", `docs/icons.md` with its guide, `docs/design-system.md` with the sample page (the handle, its menu, five icons), `docs/architecture.md`, `CHANGELOG.md`.
