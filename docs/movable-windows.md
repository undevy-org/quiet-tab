# Movable windows

## Status

`draft`

Run №90 (`movable-windows`), idea 7. A person moves a window aside to see the grid behind it. The mechanism lives in the shell of the windows; a window only says that it can be moved.

**Four places are open until Kier answers** (questions of 2026-12-27): the ground behind a moved window (Q-78, decision 9), a press outside with unsaved changes (Q-79, decision 8), which windows move (Q-80, decision 1), the place of the handle (Q-81, decision 2). The text is written by the recommended answer, A, in each of them.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). Nothing is stored: no field, no key, no version.

**Built on** `docs/window-shell.md` (run №85), section "Contract of the shell and the shared parts", read on `main` together with its code (`src/windowShell.js`, `src/windows.css`; both are the same at `89d2462` and `6bdf1b6`). The code of this run starts only when runs №86, №87, №88 and №89 are merged as well; their specs were read at `bddc0de`, `8151e17`, `0dbc073` and `e01cfc0`.

| Spec | What changes |
|---|---|
| `docs/window-shell.md` | the options and methods of the shell; the markup of the head; rule 2 (one more Tab stop); rule 3 (Escape ends a drag and closes the menu first); rule 7 (a moved window keeps its place through steps and a resize) |
| `docs/link-window.md` | decision 3, AS-LNW-04 and accepted exception 4: a press outside with changes no longer closes; "Controls": the order of Tab |
| `docs/weather-window.md` | decision 7 and AS-WTW-08: the same; "Controls": the order of Tab |
| `docs/first-run-city.md` | "Controls" and AS-FRC-24: one more stop in the city window and in the step `City` of the settings |
| `docs/bookmarks-import.md` | "Controls": one more stop in the head |
| `docs/confirmations.md` | decision 9: that a press outside leaves the focus where it was holds always, not only while a window writes. AS-CNF-16 stays true |

Visual reference: private notes, `superpowers/mockups/2026-12-27-movable-windows-questions/` (`pictures/Q-78-backdrop.png`, `pictures/Q-81-handle.png`, variant A of each). They become the accepted frames with Kier's answer. Where a picture and this text differ, this text is right.

## Problem

- A window stands over the middle of the grid, where the tiles are. Who picks a colour or a size for a link cannot see the neighbours it has to go with.
- The only way to see them is to close the window, and with it goes everything that was changed.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | A window is moved only by hand; it never moves aside by itself. | decisions 3 to 5 |
| K2 | 2026-12-06 | The place is not remembered: a window opens in the middle. | decision 7 |
| K3 | 2026-12-06 | The window is always whole inside the page. | decision 6 |
| K4 | 2026-12-06 | There is a way without dragging: a handle with a menu, and the arrow keys. | decisions 4 and 5 |
| K5 | 2026-12-26 | There is no live preview on the grid. | non-goals |
| K6 | open, Q-78 | The ground behind a moved window stays as it is, 50 % dark everywhere. | decision 9 |
| K7 | open, Q-79 | A press outside does nothing while the window has unsaved changes, as Kier decided on 2026-12-06, before the new windows. The close button and Escape close without a question. | decision 8 |
| K8 | open, Q-80 | The settings with all steps, `Add link`, `Edit link`, `Edit weather` and the city window move. The five confirmations and the first run do not. | decision 1 |
| K9 | open, Q-81 | The handle stands at the right, beside the close button. | decision 2 |

## Rulings

What the author decided. Each can be turned back at the cost named.

- R1. `Move up` and `Move down` stand in the menu where `Move left` and `Move right` together leave a strip of the page that is covered both times: on a page narrower than 752 px. Kier's list was `Move left`, `Center`, `Move right`; he was told on 2026-12-27. Cost of leaving them out: at 500 px a person who does not drag cannot see the middle of the grid.
- R2. The place is kept as a distance from the middle of the page, not from an edge, because the grid stands from the middle too: after a resize the window covers the same tiles. Cost: a window moved to the edge does not stay at the edge when the page grows.
- R3. A window can be dragged by its whole head, not only by the handle. Cost: the title cannot be selected as text.
- R4. An arrow moves by 16 px, with Shift by 64 px. From the middle to the edge of a page of 1280 px that is 7 presses with Shift. Cost of a smaller step: more presses.
- R5. In the settings a press outside closes from every step, as `docs/window-shell.md` R3 says: the settings write at once and keep no draft. In `Import bookmarks` the marks on the folders are lost by it, and so is a chosen file in `Import grid`; both are quick to make again. Cost of the other way: a window that sometimes does not answer to a press outside although nothing was typed.
- R6. No message says that the window has moved, neither on the page nor to a screen reader. The focus stays on the handle. Cost: who does not see the page is not told the result, but for them nothing has changed.
- R7. In a page narrower than 337 px `Backup and import` and `Import bookmarks` take two lines, because the handle takes 36 px of the head; the titles are never cut. Cost of the other way, no handle on such a page: at a zoom of 400 % the only way to see what is behind the window would be lost where it is needed most.
- R8. With no room to move the handle is not shown at all, not dimmed. Cost: it comes and goes with the size of the page.

## Decisions

1. **Which windows** (K8).

   | Moves | Does not move |
   |---|---|
   | the settings: the first screen and every step, also `City`, `Import grid` and `Import bookmarks` | `Delete link?`, `Hide …?`, `Tidy up the grid?`, `Size for all tiles`, `Reset grid?` |
   | `Add link`, `Edit link` with their steps | the first run |
   | `Edit weather` | |
   | the city window (title `City`, opened by the tile `Set a city`) | |

   A window that does not move has no handle, no cursor of a hand, and its head cannot be dragged.

2. **The handle** (K9). A button of 36×36 px with six dots, between the title and the close button. Its right edge touches the left edge of the close button; both are on one line. The arrow back, the title and the close button stand where they stood; the title only has 36 px less room and wraps earlier, never cut. It looks as the other two buttons of the head: no ground at rest, a ground under the pointer and in focus, a ring in focus. While its menu is open it has the ground of `--soft-fill`.

3. **Dragging.**
   - The window is dragged by its head: by the title, by the empty places and by the handle. The arrow back, the close button, the menu, the body and the foot do not start a drag, so text in fields is selected as before.
   - Only the main button of the mouse, one finger or a pen. A drag starts after 6 px, as with a tile; less is a press.
   - The window follows the pointer at once, without a delay or a glide, and stops at the limits of decision 6. The pointer may leave the page; the window goes on following it.
   - **The focus stays where it was**, also in a field with its cursor. Only a drag by the handle gives the focus to the handle, as a press on any button does.
   - The release ends the drag. It presses nothing: a drag by the handle does not open its menu, and a release over the page does not close the window.
   - Escape during a drag brings the window back to where the drag began. So does a drag that the system breaks off. Escape then does nothing else.
   - The cursor is an open hand over the head and a closed one during a drag.
   - By a finger the head does not scroll the page. In a low window, where the whole card scrolls, a move up or down over the head scrolls the card and a move sideways drags the window.

4. **The arrow keys** on the handle move the window by 16 px, with Shift by 64 px, at once. At a limit they do nothing. With Ctrl, Alt or Cmd they stay with the browser. A held arrow goes on moving.

5. **The menu.** A press on the handle, Enter or Space opens it, a second press closes it.
   - **Items**, from top to bottom: `Move left`, `Center`, `Move right`. `Move left` and `Move right` put the window 16 px from that side and leave its height on the page as it is. `Center` puts it back where it opened, on both axes; from then on it counts as not moved.
   - **On a narrow page** (R1): `Move left`, `Move up`, `Center`, `Move down`, `Move right`. `Move up` and `Move down` put the window 16 px from the top or the bottom and leave it where it is sideways.
   - Less than 16 px of room on an axis counts as none, and its items are not there: on a page up to 407 px wide the menu is `Move up`, `Center`, `Move down`. An item whose place the window has already stays and does nothing.
   - **After an item** the menu closes, the focus is on the handle and the window glides to its place in 200 ms, with reduced motion at once.
   - **Look:** the menu `Add` of `docs/confirmations.md` decision 11: 220 px wide, 6 px inside, the radius and the shadow of a popover, items at least 44 px high with a radius of 14 px, an icon of 18 px and 10 px to the word; the item in focus has the strong soft fill and a ring of 2 px.
   - **Place:** 6 px under the handle, right edge to right edge; above it when there is no room below; never nearer than 8 px to the edge of the page. It lies over the window and is not cut by it. A menu higher than the page scrolls inside itself.
   - **Keys:** the focus goes to the first item. Up and Down go round, Home and End go to the ends, Enter and Space press, Escape closes only the menu, Tab closes it with the focus on the handle.
   - It also closes, without doing anything else, by a press outside it, by a resize, by a scroll that moves the handle, and when the step changes. The press that closes it does not close the window; inside the window the press does what it does otherwise.
   - The second click of a double click on the handle does nothing.

6. **Limits.** The window is always whole on the page and at least 16 px from every edge, as today. That is where dragging, arrows and menu end. A window that takes the whole height moves only sideways, one that takes the whole width only up and down. With less than 16 px of room on both axes there is no handle and no drag; if the handle had the focus, it goes to the close button. When there is room again, the handle is back.

7. **The place.**
   - A window opens in the middle, every time. Nothing is stored and other tabs do not know of it.
   - A window that was not moved behaves as today, by rule 7 of the shell.
   - A moved window keeps its place through steps and back. Its top edge stays; if the next screen is higher, the window goes up only as far as the bottom needs, and comes back on the way back.
   - When something appears in the window (an error, a list of cities), it grows down from its top edge and goes up only at the limit, as today.
   - When the page gets a new size, a moved window keeps its distance from the middle of the page (R2), is pulled inside where that is not possible, and is back at its distance when the page grows again.

8. **A press outside** (K7).
   - **Unsaved changes** are a difference between the draft and what the window opened with. `Add link` and `Edit link`: any field or choice, on any step, also text that does not read as an address or a colour, and a picture that is still being read. `Edit weather`: the size, `Alignment` and `City name`, by the comparison of its decision 7. A change that was changed back is none.
   - With unsaved changes the press does nothing. The close button and Escape close as before and throw the changes away without a question.
   - Without them, and in the settings (R5) and the city window, it closes the window, as today.
   - While the menu is open the press only closes the menu.
   - **It never takes the focus**: whatever has it in the window keeps it, in all windows of the grid with a ground behind them, the confirmations too. That includes the press while a window writes (defect 331, `docs/confirmations.md` decision 9).
   - The guards of today stay: 300 ms after the opening and the second click of a double click it does nothing; while a window writes it does nothing.

9. **The ground** (K6) is the same behind a window that stands in the middle and one that was moved: 50 % black over the whole page, both themes. The grid behind it cannot be used. No tile is lit up. The new look of a tile is seen on the stage of its window, the old one on the grid.

10. **While a window writes** (`isBusy`) it is not moved: no drag, no arrows, no menu. The handle keeps its look, as the close button does; the cursor over the head is `wait`, not a hand. A work that does not hold the window (reading a file, looking for a city, saving a city) does not stop the moving either.

11. **Quick presses.** For 300 ms after a screen was shown a press on the head starts no drag and opens no menu (rule 4 of the shell). Keys are not held back.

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

**Tab:** the arrow back (on a step), `Move window`, `Close`, then the controls as before. Shift+Tab goes the same way back. The focus at the opening and after a step does not change: it never goes to the handle by itself. The items of the menu are no stops.

The trap of Tab does not count `textarea` and `select` (defect 329). Nothing here is one, so it is not in the way: the handle is a button and is counted.

In forced colors the handle, the menu and the items have edges of the system, the item in focus an outline.

## Contract of the shell

```js
createWindowShell(root, {
  movable: false,         // true: the handle, the drag, the arrows and the menu
  isDirty: () => false,   // true: a press outside does nothing
  // onClose, isBusy, close, above: as before
});
shell.outside();          // the caller calls it for a press on its backdrop: nothing for the press that closed the menu, while isBusy() or isDirty(); else onClose
```

- The caller keeps its backdrop, its 300 ms guard and its guard of the second click, and calls `outside()` instead of closing. It cancels the default of `mousedown` on the backdrop.
- The shell hears Escape before the caller while a drag or the menu is there, so a caller with an Escape of its own (the city window) needs nothing new.
- `root.dataset.movable` is `"true"` while there is room; `data-moving` is there during a drag. The place is `--window-x` (from the middle) beside `--window-top`.
- `movable` needs `close: true`: the focus goes to the close button when the handle leaves.

## Acceptance scenarios

All by E2E `dg-125-movable-windows.mjs`, group = number, unless another way is named. "The windows that move" are: the settings and one step of it, `Add link`, `Edit link` and one step, `Edit weather`, the city window. Page 1280×800 unless named. Measures ±0.5 px.

### AS-MVW-01 The handle
- When: each window that moves is opened, and a step where there is one, in both themes
- Then: the handle is 36×36, its right edge is the left edge of the close button and their middles are on one line; the arrow back, the title and the close button have the places they have on the base build; the handle has the name, the description and `aria-haspopup="menu"`; the window stands where it stands on the base build
- Verified by: E2E `dg-125`, g1; the look by the final design review against variant A of `Q-81-handle.png`

### AS-MVW-02 Dragging
- Given: `Edit link`, the focus in `Name` with the cursor in the middle of the text
- When: the window is dragged by the title by +300, +40; then by the empty place beside the title; then by the handle
- Then: the window has moved by exactly the way of the pointer, the first two leave the focus and the cursor in `Name`, the third leaves it on the handle; no menu is open; the draft is whole; nothing is written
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
- Then: the window is where the drag began and stays there; it is open; the next Escape does what Escape does
- Verified by: E2E `dg-125`, g5

### AS-MVW-06 The arrow keys
- When: on the handle each arrow is pressed once, then with Shift, then held to the limit; then with Ctrl, Alt and Cmd
- Then: 16 and 64 px in that direction, the limit is not passed, the focus stays on the handle; with the other keys the window does not move
- Verified by: E2E `dg-125`, g6

### AS-MVW-07 The menu
- When: the menu is opened by a press, Enter and Space, walked by Up, Down, Home and End, closed by Escape, Tab, Shift+Tab, a second press, a press in the window, a press outside, a resize
- Then: the items, names, sizes and distances are those of decision 5; the focus is on the first item, and after closing on the handle (after a press in the window where that press puts it); the window is open every time and has not moved; `aria-expanded` follows
- Verified by: E2E `dg-125`, g7

### AS-MVW-08 Moving by the menu
- Given: a window that was moved up by the arrows
- When: `Move left`, `Move right`, `Center`
- Then: x is 16, then the width of the page less 16 less the width of the window, both with the height unchanged; then the place of the opening; the focus is on the handle; the glide takes 200 ms, with reduced motion there is none
- Verified by: E2E `dg-125`, g8

### AS-MVW-09 Narrow pages
- When: the settings are opened at 752, 751, 500, 336 and 320 px width with 800 px height
- Then: three items at 752, five at 751 and 500 in the order of decision 5, `Move up`, `Center`, `Move down` at 336 and 320; `Move up` and `Move down` go to 16 px; the menu is whole on the page, 8 px from its edge at least; nothing scrolls sideways
- Verified by: E2E `dg-125`, g9

### AS-MVW-10 Steps keep the place
- Given: the settings, moved to the lower limit
- When: a lower step is opened, moved to its limit, left by Back and opened again; the same with `Edit link`
- Then: the top edge stays when a step opens; the higher screen goes up only as far as it needs to be whole; the lower one is where it was left
- Verified by: E2E `dg-125`, g10

### AS-MVW-11 A new opening
- When: a moved window is closed by the close button and opened again, and after a reload
- Then: it stands in the middle; `chrome.storage` has not been written and has no new key
- Verified by: E2E `dg-125`, g11

### AS-MVW-12 The page gets another size
- Given: a window moved by +192, +192; another not moved
- When: the page goes from 1280×800 to 1000×800, 700×500, 320×300 and back to 1280×800
- Then: at each size the moved one is whole and at its distance from the middle or at the limit; at the end it is where it was; the one not moved is in the middle at each size, as on the base build
- Verified by: E2E `dg-125`, g12

### AS-MVW-13 No room
- When: the settings are at 320×300 px, opened there and resized to it with the focus on the handle; then the page grows
- Then: there is no handle and the head does not drag; the focus is on the close button; the handle is back and can be used
- Verified by: E2E `dg-125`, g13

### AS-MVW-14 Low windows
- Given: 1280×600, 1280×360, 1280×300 and 1280×230 px; `Edit link` and the settings
- When: the window is dragged sideways and the menu is opened; in the lowest one the card is scrolled with the menu open
- Then: rules 6 and 7 of the shell hold after each move: head and foot in view, or the card scrolls; the menu is whole on the page; the scroll that takes the handle away closes the menu; the scroll of the body is where it was after a drag
- Verified by: E2E `dg-125`, g14

### AS-MVW-15 A press outside with unsaved changes
- Given: `Add link` with one letter in `Link`; `Edit link` with a changed name, with a changed colour on its step, with a colour text that does not read, with a picture still being read; `Edit weather` with each of its three choices changed
- When: the ground is pressed; then the change is changed back and the ground is pressed again; in a second run the close button, in a third Escape
- Then: the first press changes nothing, the focus and the draft included; the second closes; the close button closes at once, Escape goes a level back or closes, both without a question; nothing is written
- Verified by: E2E `dg-125`, g15

### AS-MVW-16 A press outside without them
- When: the ground is pressed with each window that moves untouched, also after a drag, with the settings on a step, with a text in the field of the city window
- Then: the window closes; the focus goes where it goes today; edit mode stays as it was
- Verified by: E2E `dg-125`, g16

### AS-MVW-17 The focus after a press outside
- Given: every window with a ground on the grid page, the five confirmations too
- When: the ground is pressed when that does nothing: with the menu open, with changes, within 300 ms, during a write that then fails
- Then: `document.activeElement` is inside the window; Tab goes on from there; AS-CNF-16 of `docs/confirmations.md` passes as it is
- Verified by: E2E `dg-125`, g17, and `dg-124`, g16

### AS-MVW-18 While it writes
- Given: `Edit link` and `Import grid` with a write held by the test; the city window while a city is saved
- When: a drag, the arrows, Enter on the handle, a press on it
- Then: the first two do not move and open no menu, with the cursor `wait` over the head and the handle, and are free again after a write that fails, with the error in view and the place kept; the third moves
- Verified by: E2E `dg-125`, g18

### AS-MVW-19 Quick hands
- When: the head is dragged at once after the opening and after a step; the handle is double clicked; the handle is pressed ten times quickly; a drag ends over a tile, over the ground and over the close button
- Then: the early drag does nothing; the double click leaves the menu open with the focus on an item; after ten presses the menu is closed or open and never there twice; the end of a drag presses nothing
- Verified by: E2E `dg-125`, g19

### AS-MVW-20 The full circle of Tab
- When: in each window that moves and on one step of each, Tab goes round from the first and Shift+Tab from the first and the last stop
- Then: `Move window` stands once, between the arrow back (or as the first stop) and `Close`; the others are those of the specs of the windows in their order; the focus at the opening is that of the base build
- Verified by: E2E `dg-125`, g20

### AS-MVW-21 Long titles and large text
- When: every title of the windows that move is shown at 1280 and at 320 px with a font of 16, 20, 24 and 32 px
- Then: no title is cut and none reaches the handle; at 16 and 20 px at 1280 px every title is one line; at 16 px and 337 px too; at 336 and 320 px only `Backup and import` and `Import bookmarks` have two; the menu shows its words whole
- Verified by: E2E `dg-125`, g21

### AS-MVW-22 Contrast and forced colors
- When: the handle at rest, under the pointer, in focus and with its menu open, and the items at rest, under the pointer and in focus are measured in both themes; then in forced colors and with more contrast
- Then: the numbers of "Controls"; in forced colors the handle and the menu have an edge and the item in focus an outline
- Verified by: E2E `dg-125`, g22

### AS-MVW-23 A finger
- Given: a touch screen, 500×800; and a low window at 1280×230
- When: the head is dragged by a finger; the handle and an item are tapped; in the low window the finger goes up over the head, then sideways
- Then: the window moves by the way of the finger and the page does not scroll; the taps open the menu and move the window; in the low window the card scrolls, then the window moves
- Verified by: E2E `dg-125`, g23

### AS-MVW-24 The other windows stay
- When: the five confirmations and both steps of the first run are compared with the base build, at rest and after an attempt to drag the head
- Then: not one pixel differs; there is no handle
- Verified by: E2E `dg-125`, g24

### AS-MVW-25 The ground
- When: the page behind each moved window is compared with the same page behind the window in the middle, both themes, outside both places
- Then: not one pixel differs
- Verified by: E2E `dg-125`, g25; the look by the final design review against variant A of `Q-78-backdrop.png`

### AS-MVW-26 A full grid
- Given: 200 links
- When: `Edit link` is dragged across the page
- Then: the grid is not drawn anew (no node of it is added, removed or changed), nothing is written, no request leaves
- Verified by: E2E `dg-125`, g26

### AS-MVW-27 The package
- When: `npm run zip` is run
- Then: at most 5000 bytes more than the `main` last merged into the branch, no file more, under 400 000 bytes in all
- Verified by: `test/buildZip.test.js` and the size written in the report

## Affected earlier scenarios

The list by file is in the plan. By kind:
- **The circle of Tab** in the windows that move gets one stop: `docs/window-shell.md` AS-WSH-04, `docs/bookmarks-import.md` (its circle), AS-FRC-24, `docs/link-window.md` (its circle), AS-WTW-15.
- **A press outside that loses changes:** AS-LNW-04 (the second repeat, and "once from a step") and AS-WTW-08 (the last of three ways) become "nothing happens"; the close button and Escape in them stay.
- **The head** in comparisons with the base build, pixel by pixel or by a list of buttons.
- AS-WSH-05 stays: in the settings the ground closes from every step.

## Measured

On a prototype: the mechanism of this spec put into the real shell and run in Chromium as an extension (private notes, `src/patch.py` beside the pictures). The window of a link in it is a stand-in made of the parts of the shell, because run №87 is not merged.

| What | Result |
|---|---|
| The head at 1280 and 320 px, first screen and step, against `main` | the arrow back, the title and the close button at the same places; handle at x 275 of 360 and 203 of 288, the close button at 311 and 239, all 36×36 |
| Drag, limits, Escape, `pointercancel`, right button, 3 px, field, stage, close button, early drag | as decisions 3, 6 and 11 |
| Arrows | 16 and 64 px; at 1280 px x from 460 to 904 at most, y down to 16 |
| Menu at 1280, 752, 751, 500, 410, 392, 336, 320 px and at 600, 360, 300, 230 px height | the items of decision 5; whole on the page each time; at 230 px it stands over the lower edge of the window |
| Steps and resizes | y 508 → step 544 → back 508 → step 544; 652/454 → 324/208 at 700×500 → no handle at 320×300 → 652/454 |
| Title room | 254 px on a first screen, 218 on a step at 1280; 182 and 146 at 320. `Backup and import` needs 163 px at 16 px, 204 at 20, 244 at 24 |
| Contrast, light / dark | dots at rest 18.6 / 14.2, under the pointer and in focus 13.6 / 10.8, menu open 15.3 / 12.6; text of an item in focus 13.6 / 10.8, its ring 3.8 / 5.0 to the fill and 4.1 / 5.9 to the menu |
| Touch, by events of the browser | decision 3, also the low window |
| Package | +2800 bytes against `main` `6bdf1b6` (324 852 bytes, 55 files), no new file |

**Not measured:** a real finger, a pen, Windows, a live screen reader; the real windows of runs №86 to №89; the speed of a drag over 200 links; how `isDirty` is wired in the link window.

## Review focus

- **Scenarios and states:** the order of drag, menu, step and window for Escape; `isDirty` on the steps of the link window; a write that fails in a moved window; the place after a step that grows by itself.
- **Look and layout:** the handle and the close button side by side must read as two buttons; long titles; the menu over the fields; a window in a corner in both themes.
- **Accessibility and texts:** the arrow keys are told only to screen readers, the menu has to be enough without them; the focus after every way out of the menu; the handle that leaves with the focus on it.
- **System:** nothing stored, nothing drawn anew on the grid; the five confirmations and the first run untouched; one mechanism in the shell and none in a window.

## Accepted exceptions

1. The arrow keys have no visible hint. The menu does the same for those who do not know of them.
2. A press outside with unsaved changes gives no sign that it was heard (K7).
3. The dots of the handle have no edge of their own at rest, as the arrow back and the close button.
4. At 1280×800 the window of a link is about 640 px high and has little room up and down: it is moved sideways.
5. The grid behind the window is dimmed, so its colours are not seen as they are (K6).
6. The window can stand over the tile that is being edited; it does not step aside (K1).

## Non-goals

- A live preview on the grid (K5), a light on the edited tile, use of the grid behind the window.
- Remembering the place, also within one page (K2).
- Changing the size of a window, more than one window at a time.
- Moving the confirmations and the first run.
- A question before unsaved changes are thrown away.

## Documents that change with the code

`docs/window-shell.md` (the contract, the markup, rules 2, 3 and 7), `docs/link-window.md`, `docs/weather-window.md`, `docs/first-run-city.md`, `docs/bookmarks-import.md` and `docs/confirmations.md` by the table in "Status", `docs/design-system.md` with the sample page (the handle, its menu, four icons), `docs/architecture.md`, `CHANGELOG.md`.
