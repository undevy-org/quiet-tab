# Window shell: one window with steps, the new Settings, the shared parts

## Status

`implemented` 2026-12-26 (run №85)

> **Amended by `docs/movable-windows.md`** (run 90): the settings, the link windows, `Edit weather` and the city window can be moved aside: the options `movable` and `isDirty`, the hook `isDirty` of a step, the methods `outside` and `fitTitle`, a handle in the head, rules 2, 3, 4, 6 and 7, R3 (a press outside does nothing while there are unsaved changes), and a title of which a word does not fit beside the buttons goes under them.

> **Amended by `docs/wide-windows.md`** (run 91): on a page of 768 x 392 px and more the settings, the link windows, `Edit weather` and the first run have a wide look of 720 x 440 px in two columns with two head rows: the size and place (rule 6), the order of Tab (rule 2), Escape on a section (rule 3), the section tiles as a column beside the shown section (rule 1), a step change that fades the right column only, and the result of an export and the error of a file over their button (decisions 2 and 4).

> **Amended by `docs/confirmations.md`** (run 89): the confirmations and `Size for all tiles` are windows of this shell, so AS-WSH-23 and "Other windows" end for them; decision 4 and AS-WSH-17: a red button that works is dimmed to 0.8, a dark one does not answer the pointer.

> **Amended by `docs/link-window.md`**: AS-WSH-23 ends for `Add link` and `Edit link`, which are windows of this shell now; rule 6 also keeps a visible error in view after a new size of the page.

> **Amended by `docs/first-run-city.md`** (run 86): decisions 1 and 2: the first screen of the settings has a fourth section, `City`, with its step, and `Backup and import` takes the whole width; AS-WSH-23 ends for the city window, the first run and `Edit weather`.

> **Amended by `docs/weather-window.md`** (run 88): `Edit weather` is a window of this shell now.

Run №85 (`window-shell`), idea 18: the new look and structure of windows. The Settings window becomes a first screen with section tiles and steps inside the same window; the window `Import grid` becomes a step. The shell and the parts it is made of are shared: the import of bookmarks, the first run with the city, and the link windows build on them.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or request is added or changed.

Amends, in the same pull request as the code: `docs/app-settings.md` decisions 7 and 8, `docs/app-theme.md` decisions 1, 2, 4, 5 and 8, "Texts" and "Controls", `docs/grid-backup.md` decisions 1, 3, 4, "Texts" and "Controls", `docs/design-system.md`, `docs/architecture.md`. Each gets a line at the changed place that points here ("Amendments").

> **Amended by `docs/bookmarks-import.md`** (run 84): `Backup and import` has a third row, `Import bookmarks`, with steps of its own; both import steps take a grid file and a bookmarks file; `header.window__head` has `role="presentation"`, so there is no landmark `banner` in the dialog.

Visual reference: private notes, `superpowers/mockups/2026-12-26-settings-redesign/` (the accepted frames, `now/png/`) and `superpowers/mockups/2026-12-26-window-shell/` (`prototype.png`: this spec in the real extension). Where a picture and this text differ, this text is right.

## Problem

Settings is one long column. The theme, the backup, the notes under it, the results and the links of About all stand on the first screen, and every new section makes it longer. Import opens a second window that looks different and does not lead back. Each window of the extension has its own head, rows and buttons, so four coming features would each draw them again.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| D1 | 2026-12-26 | The look of Settings, accepted on mockups: section tiles; the first screen has only the ways in; long explanations stand in a step; `Appearance` by three pictures. | decisions 1, 2, 5 |
| D2 | 2026-12-26 | The visual language of the windows, accepted with it: one ground for a group of rows, capsule buttons, the main button in the text colour, no yellow in these windows, steps with an arrow back. | "The parts" |
| K1 | 2026-12-26 | The step before choosing a file stays: the row opens a step, the errors of the file stand there. | decisions 2, 4 |
| K2 | 2026-12-26 | The height of a window is kept only where a tile size is chosen (the link windows); elsewhere it may change. | rule 7 |
| K4 | 2026-12-26 | No `What's new`; `About` has a row `Version`. | decision 2 |
| K5 | 2026-12-26 | No `Cancel` on the steps of the import: the arrow and the × are enough. | decision 4 |
| K7 | 2026-12-26 | Pairs: this run with the import of bookmarks, then the first run with the city beside the link windows. The shared parts are made here. | "What the other specs do with it" |
| D3 | 2026-12-26 | Escape on an inner step leads one step back, on the first screen it closes the window (Q-58 of the private list, answer A). | rule 3 |
| D4 | 2026-12-26 | The top edge of the window stays, the bottom changes; without room below the window moves up (Q-59, A). | rule 7 |
| D5 | 2026-12-26 | A step changes by a short fade, 120 ms (Q-60, A). | rule 8 |

Source: the README of the mockups and the audit of 2026-12-26, whose numbers K1 to K7 are (private notes, `superpowers/mockups/2026-12-26-redesign-audit.md`; K3 and K6 are about other runs). Accepted there as proposals of the agent, not said by Kier word by word: the steps of the export and the import, the texts, the place of the version. D3 to D5 are his answers to the questions with pictures: all as recommended. Kier leaves the texts of the interface to the agent (2026-12-26).

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:

- R1. The window is 360 px wide, as in the accepted frames; today's dialogs are 420. Windows that this work does not touch keep 420. Cost: for some time two widths live side by side.
- R2. The focus at opening goes to the first control of the step, not to the ×, as today. The × and the arrow stay two Tab stops at the start. Cost: one Shift+Tab more to close by keyboard; Escape closes anyway.
- R3. A click on the backdrop closes the whole window from any step, like the ×. Nothing is lost by it: a miss on `Import grid` means choosing the file again. *(Amended by `docs/movable-windows.md`: the windows of a link and of the weather keep a draft, and `Import bookmarks` keeps changed marks; while there are unsaved changes a press outside does nothing, and the × and Escape close as before.)*
- R4. The step with the choice has the title `Import grid`, as the step before it. Cost: two steps with one title; the text under it names the file.
- R5. The theme pictures always show the two themes as they are, whatever theme the page has. Cost: five fixed colours in the tokens that must follow the palette; a test compares them.
- R6. `.choice-row` goes away with its last two users. Its place is taken by the rows of a choice in one group. Cost: none seen.

## Terms

- **The shell**: the head, the place for the screen and the way between steps. **A step**: one screen of the window. **The first screen**: the step the window was opened with.
- **The card**: the node with `role="dialog"`.
- **A series**: presses of a pointer that the browser counts as one double or triple click.

## Decisions

1. **The first screen of Settings.** Section tiles, in this order: `Appearance` with the name of the chosen theme, `Backup and import` with `Export, import`, and over the whole width `About` with `Version 0.2.0`. A tile is one button. There is nothing else on the screen: no note, no result, no error. The value of `Appearance` follows the theme also when another tab changes it. Without a version in the manifest the second line of `About` is empty.

2. **Steps of Settings.**

   | Step | Opened from | Holds |
   |---|---|---|
   | `Appearance` | its tile | the three pictures, `System follows your computer.`, the error of a failed saving |
   | `Backup and import` | its tile | a group of two rows: `Export grid` / `Save your grid to a file`, `Import grid` / `From a Quiet Tab file` |
   | `Export grid` | its row | the note about personal data, the button `Export grid`, under it the result or the error |
   | `Import grid` | its row | a text, the button `Choose file…`, under it the error |
   | `Import grid`, the choice | a file that was read | what the file holds, two rows to choose from, the text about the chosen one, the result or the error, at the bottom the buttons |
   | `About` | its tile | a group: `Version` with the number, and the three links |

3. **Both doors.** The tile `Settings` and the address `?settings` open the first screen, never a step, also in edit mode and on the screens without a grid. Every rule of `docs/app-settings.md` about opening, closing, the messages of a failed start, the address and the inert page stays, but for the place of the focus (R2) and the levels of Escape (rule 3).

4. **Export and import.** What is read, written, counted, refused and cancelled stays as `docs/grid-backup.md` says. What changes:
   - The step `Export grid` has the note above its button, not under a list.
   - The error of a file stands in the step `Import grid` under the button; the same button chooses another file.
   - The text of the steps `Export grid` and `Import grid` is the description of their button, for the focus goes to the button and past the text. An error comes before it.
   - A file that was read opens the choice as the next step, not a window. The arrow back leads to `Import grid`, with the focus on `Choose file…`, wherever it was while the file was read; the file is forgotten.
   - A starter grid is replaced at once, as before: the window closes and the message is on the grid. The button says `Reading…` until the write ends. If that write fails, the message stands in the step `Import grid`.
   - The two rows of the choice are a group described by the line about the file and then by the text about the marked row. So a screen reader says what the file holds when the focus comes into the step, before `Replace` can be reached. In `docs/grid-backup.md` that line described the window; here the window is already open when the step comes, and its description would not be read again.
   - `Add missing links` shows one button `Add`; `Replace my grid` shows `Export current grid first` and under it `Replace`. There is no `Cancel`. With nothing to add, `Add` is disabled.
   - After a successful import the window closes, the message is on the grid, the focus on the tile `Settings`.
   - Work that takes longer than 200 ms is told by the button itself: `Exporting…`, `Reading…`, `Adding…`, `Replacing…`. The button is dimmed (a red one less, to 0.8, so that its words can be read) and keeps its icon and its width; the main button (`primary`) does not answer the pointer while it works. Quick work changes nothing, so nothing flashes.
   - The wait cursor stands over the working button; while the grid is written, over the whole window, its rows too. The other controls that do nothing during an export or a reading keep their cursor: the work is told by the text of the button.
   - While a file is made or read, the controls of the step do nothing; the arrow, the ×, Escape and the backdrop work and drop the result: no download, no next step, no message. While the grid is written, they do nothing either.

5. **The theme.** Three pictures in a row, each a small page with six tiles: `System` is half light and half dark, `Light`, `Dark`. Under a picture stands its name, with a check at the chosen one, whose edge is 2 px in the text colour. Choosing by a press or by an arrow, the instant switch, saving, other tabs and devices stay as `docs/app-theme.md` says. The error of a failed saving stands under the line `System follows your computer.` and is the description of the group `Theme`; when it goes stays as decision 4 of `docs/app-theme.md` says. A saving that fails while this step is shown is announced at once. One that fails on another step or without the window is told by nothing there; the message stands on this step when it is opened, however often, and a screen reader says it at the group at the latest (an alert that comes with its step may be told by itself too).

6. **What goes away.** The window kind `import-grid`; the styles `.settings-*`, `.theme-rows`, `[data-dialog="import-grid"]` and `.choice-row` with their rows in `docs/design-system.md` and on the sample page; the heading `Backup`; the `…` after `Import grid`; `Cancel` of the import window.

7. **The sample page** shows, in both themes: the first screen, `Appearance`, `Backup and import`, `Export grid` with a result, `Import grid` with an error, both choices, a working button, the field at rest, with a clear button and with an error, the picture choice with icons, the stage with a tile. So the parts that Settings does not use itself are seen and checked before their first user.

8. **Package.** Two new files (`src/windowShell.js`, `src/windows.css`), 54 in all. At most 9 000 bytes more (7 000 before the code: the review of the spec made the shared parts do more, for the windows that follow). The limit of the build test goes from 340 000 to 400 000 (Kier, 2026-12-26), for the runs that follow; the share of this one does not grow by it.

## Contract of the shell and the shared parts

Names in this section are fixed: other specs rely on them. Rules 3, 7 and 8 are answers of Kier (D3 to D5).

### Files

| File | Holds |
|---|---|
| `src/windowShell.js` | The shell and the builders of the parts. DOM only: no storage, no state of the app, no text of a feature. Imports `icons.js` and nothing else; `createNode` moves here and `newtab.js` imports it |
| `src/windows.css` | The look of `.window` and of every part. Linked after `surfaces.css`, before `newtab.css`; tokens only |
| `src/newtab.js` | The steps themselves (what they show and do), opening and closing of the layer |

A feature adds its steps in `newtab.js` or in a file of its own. It does not change `windowShell.js`; a part it alone needs lives with it.

### The shell

```js
const shell = createWindowShell(root, {
  onClose,               // the close button, and shell.escape() on the first screen
  isBusy: () => false,   // true: close, back and Escape do nothing (a write is running), and a press outside; no drag, arrow key or menu
  isDirty: () => false,  // true: a press outside does nothing (unsaved changes); a step can return a hook of the same name
  movable: false,        // true: a handle in the head, the drag by the head, its arrow keys and its menu; needs close: true
  wide: null,            // "nav", "stage" or "step": the window has a wide look (docs/wide-windows.md)
  close: true,           // false: no close button (the first run)
  above: null            // a node over the title (the stepper of the first run)
});
shell.open(step, { from }); // the first call shows the first screen, each next one goes one level in; `from`: the control that
                         // gets the focus on the way back, by default the focused one. Several in a row are fine
shell.back();            // one level out; false on the first screen or while isBusy() is true
shell.escape();          // back, or onClose on the first screen; nothing while isBusy() is true
shell.outside();         // for a press on the caller's backdrop: onClose, unless isBusy(), isDirty() or the hook of the shown step says no
shell.fitTitle();        // the line of the title is chosen now: for a caller that measures the head before the window is shown
shell.update();          // calls update() of every screen that is kept
shell.dispose();         // the layer is going away: leave() of every screen, the deepest first
shell.step; shell.depth; // the name of the shown step; 0 on the first screen
```

`root` is any card with `role="dialog"`: the desktop dialog, the card of the city window, the card of the first run. The caller owns the
backdrop, the layer (`z-index`), `inert`, the focus trap, the opener and the Escape order; the shell owns everything inside the card. The card needs
no class and no style of its own: `.window` sets its position (fixed, in the middle of the width), its size and scrolling (rule 6), its place
(rule 7), the surface, the edge, the radius and the shadow, also over the classes the card has for its old look. A caller may handle Escape itself
and not call `escape()` (the first run does); a caller that calls it leaves out the repeats of a held key (`event.repeat`), which the shell cannot see.

*(Amended by `docs/movable-windows.md`:)* A caller that keeps a backdrop keeps its own guards, calls `outside()` for a press on it instead of closing, and cancels the default of `mousedown` on it, so the focus stays in the window. While a movable window is dragged or its menu is open the shell hears Escape before the caller and keeps it.

```js
const step = {
  name: "export",        // root.dataset.step
  title: "Export grid",
  back: true,            // false: no arrow in the head of this step (it has a Back of its own)
  build(screen) {        // runs once, when the step is opened
    screen.body.append(...);
    screen.foot.append(...);   // optional: buttons that stay at the bottom edge while the body scrolls
    return {             // every hook is optional
      focus: () => node, // any control of the window, also screen.arrow; null: the focus stays where it is; default: the marked radio button or the first
                         // enabled control of the body, else of the foot
      update() {},       // the screen is shown again after a deeper one, or shell.update() was called
      leave() {},        // the step is taken away (back or close), not when a deeper one opens
      isDirty: () => false // true while this step is shown: it has unsaved changes, a press outside does nothing
    };
  }
};
```

| `screen` | What it does |
|---|---|
| `body`, `foot` | The two places for content |
| `current()` | False once the step was left: asynchronous work drops its result then |
| `say(text, { quiet, control })`, `fail(text, control)`, `clear()` | The one line for a result (`role="status"`, muted) or an error (`role="alert"`, danger); `control` is described by the line while it is shown; a description of its own follows and is there again after it. It comes into view, but only as far as the focused control stays whole in view (where the two fit only without the 8px around that control, the 8px go, in both looks); `quiet: true` leaves the scroll alone, for a text that changes while a person types |
| `arrow` | The arrow of the head, for a step whose `focus` hook wants to start on it |
| `lines` | The node of that line. A step may put it where it wants, for example above buttons in the body; else it stands at the end of the body |
| `busy(button, text, { hold })` | Marks a button of `createWindowButton` as working: `aria-busy`, after 200 ms `text` ("Exporting…") and the dimmed look, 0.62, 0.8 on a red button (a `primary` one does not answer the pointer); the controls of the screen do nothing. `hold: false`: only this button does nothing, the rest of the screen works. Returns the function that ends it. With two works at a time the controls wait for the last one |

**Markup.** `div.window[role=dialog][data-step]` > `header.window__head[role=presentation]` (`button.window__back[aria-label=Back]` on inner levels,
`h2.window__title`, `button.window__close[aria-label=Close]`), `div.window__body[role=group][aria-labelledby]`, `div.window__foot` (absent
when empty). The title has the id that `aria-labelledby` of the card names, so the name of the window is the title of its step.

*(Amended by `docs/movable-windows.md`:)* A movable window has `button.window__move[aria-label="Move window"][aria-haspopup=menu][aria-expanded]` (with `aria-description="Arrow keys move the window"`) before the close button, and while its menu is open `div.add-menu.window__menu[role=menu][aria-label="Move window"]` in the head, with the items `.add-menu__item`. On the card `data-movable="true"` while there is room to move it (else the handle is hidden), `data-moving` during a drag, and `--window-x`, the place from the middle of the page, beside `--window-top`. In every window, also one that cannot be moved, a title of which a word does not fit beside the buttons gets a line of its own under them (`data-below` on the head, narrow look only); only a word wider than that whole line is broken. The buttons of the head lie over the body and answer over their whole height.

**Rules.**

1. **A screen under a deeper one is kept**, not rebuilt: its nodes, typed text, marked choice and scroll position (of the body, or of the card where the card scrolls) are as they were. Only the
   shown screen is in the document.
2. **Focus.** Going in puts it on the default control of the new step; the body is a group named by the title, so a screen reader says the
   step and then the control. Going back returns it to the control that had it when the deeper step opened, also when a finished work opened
   that step and not a press, or to the control named in `from`; if that one is gone or disabled, to the default control. Tab goes round: the arrow, the ×, the controls of the body, of the foot. *(Amended by `docs/movable-windows.md`: `Move window` is one stop before the ×; the items of its menu are none. Neither the opening of a window nor a change of step puts the focus on the handle; a menu that the window closes by itself gives the focus that was in it back to the handle.)*
3. **Escape** goes one level back, and closes on the first screen. A held key does one level only. *(Amended by `docs/movable-windows.md`: during a drag it brings the window back to where the drag began, and with the menu of the handle open it closes the menu; it does nothing else then.)*
4. **Quick presses.** For 300 ms after a step was shown a pointer does nothing on a control and moves no focus. So does the rest of a series
   whose first press changed the step, however slow. On a button of `createWindowButton` and on a link only the first press of a series counts,
   so a double click makes one file and opens one tab. On rows, tiles, radio buttons and checkboxes every press counts. A held Enter presses
   once; a held arrow moves a choice once. *(Amended by `docs/movable-windows.md`: on the handle and on an item of its menu only the first press of a series counts, and after an item the rest of the series presses nothing at all, neither what lay under the menu in the window nor what is on the page, rows and choices included.)*
5. **Work.** While `isBusy()` is true or a button is marked by `busy` (without `hold: false`), the controls of the body and the foot do nothing: no press, no typing,
   no pasting, no arrow of a radio group. The focus stays where it is and Tab goes on; a step needs no `inert` of its own. `isBusy()` also
   holds the arrow, the × and Escape; `busy` does not. A press on a held control does not take the focus either. The caller that writes puts
   `aria-busy="true"` on the card: then the wait cursor stands over the whole window. Whether a write must hold the window is up to the caller. A result that comes after
   its step was left is dropped by `current()`; a caller that wants to keep it (a picture for a draft) keeps it itself.
6. **Size.** `min(360px, 100vw - 32px)` wide, radius 28, padding 20, at most `100vh - 32px` high. When the content is higher, the body
   scrolls between the head and the foot, which stay, each with a 1px line (`data-scrolls="true"`). Where less than 7.5rem (120px at the usual font size) would be left for the
   body, the whole card scrolls instead (`data-low="true"`). A new step opens at its top
   and is then scrolled only as far as the control that gets the focus needs to be whole in view; going back restores the scroll of what
   scrolls, the body or the card. A new size of the page or a new look of the window keeps the focused control in view, also in a list that scrolls by itself in one look only, if it counts as in view. It counts from a focus or a press on it with any part of it in view. A new size first brings it back; it stops counting only when less of it is seen than before (after a scroll, or where a new size leaves less of it even so); seen whole again, it counts again *(Amended by `docs/movable-windows.md`)*. A scroll the person made
   away from it stays theirs. The same holds for an error or a result that the window shows (`.window__error`, else the line of the shell for a result, `.window__lines > .window__note`; a line of the step itself, such as what a file holds, is not followed): one that was in view stays in view, by the
   least scroll that does it, with the focused control still whole if it was in view; one the person scrolled away from is left where it is.
7. **Place.** The window opens in the middle. After that its top edge stays when the height changes, and moves up only as far as the bottom
   needs to keep 16px. Within a step it never comes down again: a text that gets shorter moves no row from under the pointer. The place is worked
   out anew when the step changes, in or back; a resize of the page centres the window again. *(Amended by `docs/movable-windows.md`: a window that a person has moved keeps the place instead: through steps and back its top edge stays and goes up only as far as the next screen needs; after a resize it keeps its distance from the middle of the page, pulled inside where that is not possible. `Center` of its menu, or a new opening, ends that.)*
8. **Step change** is a fade of the body and the foot, 120 ms; the head changes at once. A direct child of the body with `data-still` does not
   fade: the stage has it, so it does not blink between steps that all show it. None with reduced motion.

### The parts

Every builder returns the node and sets no listener on the document. Every part keeps its edge or mark in forced colors and with
`prefers-contrast: more`; state is never told by colour alone.

| Part | Builder | Look | Used by |
|---|---|---|---|
| Section tile | `createSectionTiles([{ name, value, icon, wide, open }])`; `setValue(name, text)` on the result | Two columns, gap 10; `--soft-fill`, the radius of a tile of the grid, `--radius-tile` (19; 17 and 15 on pages with a smaller cell), padding 14, from 112 high; a 32px square of the surface with the icon (`contrast`, `download`, `info` in Settings), the name, the value 12px muted. `wide`: the whole row, from 64, the icon at the left. Where the body has less than 18rem for them (a page under 362 px, or a browser font from 18 px on) all tiles look like the wide one, one under another | Settings |
| Row group | `createRowGroup(rows, { label })` | One `--soft-fill` ground, radius 14; rows from 48 with a 1px divider; a note 12px under the name | Everywhere |
| Row choice | `createRowChoice({ legend, name, options, value, change })`, `options: [{ value, text, note, end, open }]`; `set(value)` on the result | The same rows over native radio buttons; the marked one has a check at the end. `value: null` marks none; radio buttons of the caller with the same `name` belong to the same choice. An option with `open` has a chevron after the check, and its name ends with `(Enter opens it)` for screen readers only: a press or Enter marks it (`change`) and then calls `open`, an arrow or Space only marks | Import grid, `Color` |
| Picture choice | `createPictureChoice({ legend, name, options, value, change, look })`, `options: [{ value, text, picture }]` | `look: "picture"`: 3 in a row (fewer when a large font does not let the names fit), 96 high, radius 14, the name with a check under the picture. `look: "icon"`: up to four options in one row, 8 between them and down to 4 in a large font (fewer when a large font does not let the names fit), 76 high, the name inside. The marked one has a 2px edge in the text colour. `set(value)` on the result, as above | Appearance; the icon of a link |
| Field | `createWindowField({ label, labelHidden, input, icon, start, end, clear })`, `clear: { name, press }`; `setError(text)` on the result | A 13px / 600 muted label over the field, or with `labelHidden` a name for screen readers only; 40 high, radius 14. Left: the icon, then `start`; right: `end`, then the clear button; `start` and `end` are a node or a list, 16px and 36px a place; `input` is made by the caller and has an `id`; the part gives it the class of the fields of today. `setError` writes under it and marks the field; as with `fail`, a description of its own follows the error and is there again after `setError("")` | City, link windows |
| Buttons | `createWindowButton(text, { icon, kind, press })`, `kind`: `primary`, `soft`, `danger` | Capsules from 44 high; `primary` is the text colour with the surface on it, `danger` is filled. In `createWindowActions(...buttons)` (`div.window__actions`) they share the row; the icons here: `download` for both exports, `upload` for `Choose file…`, `plus` for `Add`, `refresh` for `Replace`; `data-stack` on it puts them under each other. In the body or in the foot, as the step wants | Everywhere |
| Text | `createWindowText(text)` | 14px for the explanation at the top of a step, 13px muted (`.window__note`) under what it explains | Everywhere |
| Description | `describeBy(node, ...texts)` | No look. The texts, nodes of the step, become the description of a group or a control, in this order: a screen reader says them when the focus comes into it. A text that changes stays described. Gives an id to a text without one | Export grid, Import grid; the folders of bookmarks |
| Stage | `createTileStage()`; `show(tile, { w, h })` on the result | 176 high, radius `--radius-tile` (as the section tiles), the page colour with `--stage-image`; one tile at its real size in the middle. Another size: 420 ms, `cubic-bezier(0.3, 0.9, 0.3, 1)`, none with reduced motion. `inert` and `aria-hidden` | Link windows, `Edit weather` |

A row is `{ text, note, value, end, open, href, id }`: `open` makes it a button, `href` a link to a new tab, neither a plain line. `value` is a
text or a node (a colour circle). `end` is a list drawn after the value: `"check"`, `"chevron"`, `"external"`, `"ring"` or an icon name;
by default a chevron for `open` and an outward arrow for `href`. `row.set({ value, end, note, disabled })` changes a row in place; a disabled
row is dimmed, has `aria-disabled` and does nothing, but keeps the focus.
The classes `row-group`, `row`, `row__words`, `row__name`, `row__note`, `row__end`, `row__value` and `ring` (the ring of `"ring"`, a `span`: something is still being looked for; one turn in 900 ms, still with reduced motion) are part of the contract too: a list that
needs other roles (the suggestions of a city, rows with a checkbox) is built from them by its feature, and
`data-active="true"` gives a row the look it has under the pointer.

The caller draws the tile of the stage: `windowShell.js` knows nothing of links and weather. The segmented control and the chips of today
(`.segmented`, `.chip`) already have the accepted look inside a window and stay as they are.

### What the other specs do with it

| Spec | Takes | Brings itself |
|---|---|---|
| `docs/bookmarks-import.md` | A row in the step `Backup and import`, a step with the text and `Choose file…`, a step with the folders, `lines` above buttons in the body | The list of steps for a browser, the checkbox rows of the folders, reading the file. A chosen file decides by its content which next step opens, from either import step; the arrow returns to the step where the file was chosen |
| The first run and the city | `createWindowShell` in the city window and in the first run (`close: false`, `above`, `back: false`), row group, field, buttons; the section tile `City` | The stepper, the starter tiles as switches on a stage of their own height, the suggestions list, saving |
| The link windows | Shell with two levels, `from`, stage, field with `start` and `end`, row group with values, both choices, an option that opens a step, buttons | The draft, the colour squares, the pair of previews, the dimmed controls with a reason |
| `Edit weather` (`docs/weather-window.md`) | Shell with one level, stage, `Save` and the error over it in the foot | The draft, the three switches, the reasons, the line about the city |
| The confirmations (`docs/confirmations.md`) | Shell with one step, stage, buttons, `describeBy` | The two small grids, the picture that goes in a low window, the look while writing |

Every window of the page is in this list. The Add menu is not a window of the shell; its look is in `docs/confirmations.md` decision 11.

## Texts

*(Amended by `docs/movable-windows.md`: the shell also has `Move window`, `Arrow keys move the window` and the items of the menu; see "Texts" there.)*

Texts of the shell and the steps. A message that `docs/grid-backup.md` "Texts" has and this table does not name stays word for word, with its new place.

| Where | Text | When |
|---|---|---|
| Head, arrow | `Back` | not visible; on every step but the first |
| Head, × | `Close` | not visible; always |
| Titles | `Settings`, `Appearance`, `Backup and import`, `Export grid`, `Import grid`, `About` | the step is shown; `Import grid` for the choice too |
| Tile, second line | `System`, `Light` or `Dark` | the chosen theme |
| Tile, second line | `Export, import` | always |
| Tile, second line | `Version 0.2.0` | the version of the running extension |
| `Appearance`, name of the group | `Theme` | not visible |
| `Appearance`, names | `System`, `Light`, `Dark` | always |
| `Appearance`, line | `System follows your computer.` | always |
| `Appearance`, error | `Couldn't save the theme for your other devices.` | after a failed saving, until one succeeds |
| `Backup and import`, rows | `Export grid`, under it `Save your grid to a file`; `Import grid`, under it `From a Quiet Tab file` | always |
| `Export grid`, text | `The file holds your links, their pictures and your city as plain text — keep it private.` | always |
| `Export grid`, button | `Export grid`; working: `Exporting…` | working: from 200 ms to the end |
| `Import grid`, text | `Choose a file made by Export grid. If your grid has links you added or edited, you'll see what the file holds first.` | always |
| `Import grid`, button | `Choose file…`; working: `Reading…` | the same |
| The choice, buttons | `Add`; `Export current grid first`, `Replace`; working: `Adding…`, `Exporting…`, `Replacing…` | by the chosen row |
| Row of a choice that opens a step | `(Enter opens it)` | not visible, after its text; said by the shell, no such row in Settings |
| `About`, rows | `Version` with the number; `Privacy policy`, `Source code`, `Weather data by Open-Meteo`, each with `(opens in a new tab)`, not visible | always |

The second sentence of `Import grid` promises the contents only where they are shown: an empty or a starter grid is replaced at once (K2 of `docs/grid-backup.md`), and it has no link that the person added or edited.

## Controls

| Control | Name, role | Size | Focus |
|---|---|---|---|
| Arrow, × | `Back`, `Close`, buttons | 36×36 px | the soft ring of the dialogs (`--focus-overlay-ring`, 2 px, 2 px off) |
| Section tile | its two lines, a button | from 112 px high, half the width; `About`, and every tile in a narrow window or with a large font: from 64 px, the whole width | the same |
| Row that opens | its two lines, a button | the whole width, from 48 px | the same ring, inside the row |
| Row that is a link | its text and `(opens in a new tab)`, a link | the same | the same |
| Picture of a theme | `System`, `Light`, `Dark`, radio buttons of the group `Theme` | from 76×120 px with the name (76 on a page of 320 px, 100 in a window of 360 px) | the soft ring around picture and name |
| Row of a choice | its text, a radio button of the group `What to do with the file`; the group is described by the line about the file and the text under the rows. A row that opens a step (none in Settings): its text and `(Enter opens it)` | the whole width, from 48 px | the ring inside the row |
| Buttons | their text; `aria-busy` while working | the whole width, from 44 px | the soft ring |

A soft button that is pressed takes one more step of its fill, `--chip-fill-included-hover`, as `.button` does; a working one does not answer a press. The main and the red button keep the fill they have under the pointer.

With `prefers-contrast: more` the arrow, the ×, the tiles, the groups and the soft button get the edge `--color-border-control`. In forced colors every control and group has an edge in a system colour, the focus is an outline, the chosen picture has the edge `Highlight` and keeps its check, and the pictures of the themes keep their own colours.

## Contrast

Measured in the prototype on 2026-12-26 by drawing the tokens of both colours of a pair on a canvas in the page: both themes, without and with `prefers-contrast: more`. Every pair is a flat colour on a flat colour, so the place in the window and its size change nothing.

| Pair | Needs | Light | Dark |
|---|---|---|---|
| Text on the card; on a tile or row | 4.5 | 18.55; 15.31 | 14.18; 12.59 |
| Muted text on the card; on a tile or row; the same under the pointer | 4.5 | 6.53; 5.39; 4.77 | 6.26; 5.56; 4.75 |
| Error on the card | 4.5 | 6.54 | 7.18 |
| Soft button while it is pressed (`--chip-fill-included-hover`) | 4.5 | 11.59 | 8.53 |
| Main button, at rest; under the pointer | 4.5 | 18.55; 13.11 | 16.60; 13.05 |
| Red button, at rest; under the pointer (`--danger-hover`) | 4.5 | 6.54; 7.60 | 8.41; 9.11 |
| Focus ring on the card; on a row; on a row under the pointer | 3 | 4.10; 3.90; 3.76 | 5.94; 5.52; 4.96 |
| Edge of a chosen picture on the card; of another one | 3 | 18.55; 4.14 | 14.18; 4.39 |

`prefers-contrast: more` changes none of these colours; it adds the edges ("Controls"): 4.14 light, 4.39 dark on the card. The dimmed look of a disabled button and of a working one of another kind is not held to 4.5 (WCAG exempts inactive controls); the words of a red and of a dark button that works are (`docs/confirmations.md`); the text of a working button is repeated by nothing, but its end is always told by a line, a step or the closing of the window.

## Acceptance scenarios

"The grid of 8" is eight links, four weather tiles, three system tiles and the city Tbilisi. The window of the browser is 1280×800 unless said otherwise. "Quick" presses have no wait between them.

### AS-WSH-01 The first screen
- Given: the grid of 8, theme System
- When: the tile `Settings` is pressed
- Then: the window has the title `Settings`, a ×, no arrow, and three tiles in this order with these texts: `Appearance` / `System`, `Backup and import` / `Export, import`, `About` / `Version` and the version of the manifest. The first two stand side by side, equally wide, 10 px apart; the third has the whole width. The window is 360 px wide and in the middle of the page. There is no other text and no heading. The focus is on the tile `Appearance`
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-02 In and back
- Given: the first screen
- When: each section is opened and left by the arrow; then `Backup and import`, `Export grid`, and twice the arrow
- Then: each step shows its title in the head, an arrow named `Back` and the ×; the name of the dialog is that title. The content is that of decision 2. After the arrow the screen is as it was left, with the focus on the control that opened the step. On the first screen there is no arrow. Edit mode, if it was on, is still on after the window is closed
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-03 Focus on every step
- Given: the first screen, opened by Enter on the tile `Settings`
- When: every step is opened by the keyboard
- Then: the focus is on: the tile `Appearance`; the picture of the chosen theme; the row `Export grid`; the button `Export grid`; the button `Choose file…`; the row `Add missing links`; the link `Privacy policy`. The focused control is inside a group named by the title of the step. The buttons `Export grid` and `Choose file…` are described by the text of their step
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-04 The full circle of Tab
- Given: each step; the choice with each of its two rows marked, `Appearance` with each of the three themes chosen
- When: Tab is pressed from the first stop and Shift+Tab from the first and from the last stop, once around
- Then: the order is the arrow (not on the first screen), the ×, the controls of the body, those of the foot, and round again; a radio group is one stop, on its marked option; the disabled `Add` is no stop. The focus never leaves the window, and each focused control is whole in view with its ring *(Amended by `docs/movable-windows.md`: in a window that can be moved `Move window` is a stop between the arrow and the ×.)*
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-05 Escape, ×, backdrop
- Given: the step `Export grid`, two levels in
- When: Escape is pressed three times; separately: Escape is held; the × is pressed; the backdrop is pressed
- Then: Escape shows `Backup and import`, then the first screen, then closes the window. A held Escape goes one level. The × and the backdrop close the window at once. After closing the focus is on the tile `Settings`, the page has not scrolled, and the window opens on the first screen again
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-06 Quick and repeated presses
- Given: the first screen
- When: a double click on `Backup and import`; a double click on `Export grid` (the button); a double click on the arrow; a double click on `Privacy policy`; Enter held on a tile; three quick presses on three pictures of a theme; a double click on the × over a link of the grid
- Then: one step opens and nothing in it is pressed, the focus is on its first control; one file; one level back, the focus on the opener; one new tab; one step; the last pressed theme is chosen; the window closes and the link is not opened. The second press of a slow double click (400 ms) behaves as that of a quick one
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-07 A step keeps its state
- Given: the choice with `Replace my grid` marked and the result of `Export current grid first`; `Backup and import` with the focus on `Import grid`
- When: the arrow is pressed on the choice, and the same file is chosen again
- Then: `Import grid` is shown with the focus on `Choose file…` and without an error; the new choice is fresh: `Add missing links` marked, no result. Going back from `Import grid` puts the focus on the row `Import grid`
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-08 The place of the window
- Given: 1280×800, 1280×600 and 1280×500; the grid of 8 and the file of AS-WSH-15
- When: the steps are walked through, both rows of the choice are marked in turn and the first one again, the error of a file that is not ours appears; then the window of the browser is resized
- Then: the window opens in the middle. The top edge stays at the same pixel on every step where the bottom has 16 px left, else the window moves up by exactly what is missing. At 1280×500 `Replace my grid` moves it up; with `Add missing links` marked again the bottom rises, the top edge and the rows of the choice stay at their pixels. The arrow back to `Import grid` brings the window down to its place. The left edge and the width never change. After a resize the window is in the middle again. No scrollbar of the page appears
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-09 The change of a step
- Given: any step
- When: another one is shown
- Then: the body and the foot fade in within 120 ms, the head and the card do not move or fade. With reduced motion there is no animation, also none of the ring and the stage on the sample page
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-10 The theme by pictures
- Given: `Appearance`, theme System
- When: `Dark` is pressed; then the arrow key to the left; then the arrow back
- Then: the page is dark at once, `Dark` has the edge and the check, the window stays open and the focus on the picture; then `Light` in the same way; the first screen shows `Light` under `Appearance`. The three pictures look the same in both themes. When another tab chooses `Dark` while the window is open, on this step the mark moves and on the first screen the line changes
- Verified by: E2E `dg-120-window-shell.mjs`, `dg-108-app-theme.mjs`

### AS-WSH-11 The theme cannot be saved
- Given: Chrome Sync refuses the write
- When: `Dark` is chosen; the person goes back and opens `Appearance` again; then a saving succeeds
- Then: the page is dark, `Couldn't save the theme for your other devices.` stands in red under `System follows your computer.` and is announced; it is the description of the group `Theme`; the first screen shows and announces nothing of it; it is there after coming back; it goes with the first saving that succeeds. At 320×256 the picture that has the focus stays whole in view when the line comes
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-12 Export
- Given: the grid of 8
- When: `Export grid` is pressed on its step
- Then: one file is saved, as `docs/grid-backup.md` says, and `8 links exported.` stands under the button and is announced. A second export replaces the line. Leaving the step and coming back shows no line
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-13 Export cannot be made
- Given: a grid without a link; links still on their way; a grid that cannot be read; a grid of a newer version; an unreadable grid reached through "Options"
- When: `Export grid` is pressed
- Then: no file. The message of `docs/grid-backup.md` for that case stands in red under the button, is announced and comes first in the description of the button, before the text of the step. The button works again; the next press removes the message first
- Verified by: E2E `dg-120-window-shell.mjs`, `dg-115-grid-backup.mjs`

### AS-WSH-14 A file that is not taken
- Given: `Import grid`
- When: a file is chosen that is not ours (a text, or JSON without our mark; not HTML: the import of bookmarks will give it a meaning), too big, of a newer format, without links, unreadable; or the system dialog is closed without a file
- Then: the step stays, the message for that case stands in red under the button and describes it; a good file chosen next opens the choice and leaves no error behind. The press on the button takes the message of the last file away; a dialog closed without a file changes nothing else
- Verified by: E2E `dg-120-window-shell.mjs`, `dg-115-grid-backup.mjs`

### AS-WSH-15 The choice
- Given: the grid of 8 and a file with 11 links, 3 of them new
- When: the file is chosen; `Replace my grid` is marked; `Export current grid first` is pressed; `Add missing links` is marked again and `Add` is pressed
- Then: the step says what the file holds, `Add missing links` is marked, the description of the group `What to do with the file` is the line about the file and then the text about the marked row, with either row marked; the text says `3 links will be added. Already on your grid: 8 links.`, one button `Add`. With `Replace my grid` the text is that of Replace, the buttons are `Export current grid first` and under it the red `Replace`. The export saves a file and its result stands above the buttons; changing the row removes it. `Add` closes the window, the message is on the grid, the focus on the tile `Settings`. With a file that has nothing new `Add` is disabled
- Verified by: E2E `dg-120-window-shell.mjs`, `dg-115-grid-backup.mjs`

### AS-WSH-16 The import cannot be written
- Given: the choice; Chrome Sync refuses the write
- When: `Add` is pressed; separately `Replace`; separately a starter grid with a good file
- Then: nothing on the grid changes, the window stays, the usual message about Chrome Sync stands above the buttons (for the starter grid: under `Choose file…`) and is announced; the next press tries again and, when the write succeeds, closes the window
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-17 Slow work
- Given: a storage that answers after 2 seconds; a storage that answers at once
- When: export, reading a file, add, replace
- Then: from 200 ms on the button says `Exporting…`, `Reading…`, `Adding…`, `Replacing…`, is dimmed (`Replace`, which is red, to 0.8) and as wide as before, and `aria-busy` is `true`; the other controls of the step do nothing. The cursor is `wait` over that button, and during a write over every control of the window. During export and reading the arrow, the ×, Escape and the backdrop work, and afterwards there is no file, no step and no message. During a write they do nothing, and nor does a held or repeated Escape. With the fast storage the text of the button never changes
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-18 About
- Given: `About`
- When: it is read and a link is pressed
- Then: `Version` with the number of the manifest at the end of its row, which is no control; three links as in `docs/app-settings.md` decision 8, each in a new tab without an opener; the window stays. Opening the window and every step makes no request
- Verified by: E2E `dg-120-window-shell.mjs`, `dg-105-app-settings.mjs`

### AS-WSH-19 Narrow, low, large font
- Given: 500 and 320 px wide; 600, 400 and 256 px high; a browser font of 16, 24 and 32 px; a file name of 200 characters without a space
- When: every step is opened and walked through by Tab; at 1280×800 with a font of 24 and 32 px too; at 320×256 and 500×400 a step is scrolled to its end, a control there opens the next one, and the arrow leads back
- Then: the window has 16 px on every side at least, nothing scrolls sideways, no text is cut or lies on another. At 320 px and with a large font the section tiles stand one under another. When the content is higher than the window, the body scrolls, the head and the foot stay and have a line; at 320×256 the choice with `Replace my grid` scrolls as a whole card. A focused control is whole in view, never behind the head or the foot. Marking `Replace my grid` brings its text into view. A step opens at its top, or scrolled only as far as its focused control needs; after the arrow the scroll is where it was
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-20 Both themes, more contrast, forced colors
- Given: every step in light and dark; with `prefers-contrast: more`; in forced colors with a light and a dark system theme
- When: it is looked at, with each control at rest, under the pointer and focused
- Then: the numbers of "Contrast" hold; the edges of "Controls" are there; in forced colors the focus, the chosen picture and the chosen row can be told, and the pictures of the themes keep their colours
- Verified by: E2E `dg-120-window-shell.mjs`; the sample page in design review

### AS-WSH-21 Where there is no grid, and the first run
- Given: `?settings` with an unreadable grid, with a newer one, with a storage that fails, and on the first run
- When: the page opens; the steps are walked through; the window is closed
- Then: the first screen is shown with the focus on `Appearance`; the theme and About work, export and import refuse with their messages; after closing the page is as `docs/app-settings.md` says for that state, the address has no `?settings`, and the wizard does not start in that load
- Verified by: E2E `dg-120-window-shell.mjs`, `dg-105-app-settings.mjs`

### AS-WSH-22 A big grid
- Given: 200 links with 200 pictures and a file with as many
- When: export, then import with `Replace my grid`
- Then: the texts have the real numbers, the button tells the work, the window does not jump while it lasts, and it closes with the message on the grid
- Verified by: E2E `dg-115-grid-backup.mjs`

### AS-WSH-23 The other windows stay
- Given: `Add link`, `Edit link`, `Edit weather`, the window of the city, `Size for all…`, the confirmations, the first run
- When: each is compared with `main` before this run, in both themes
- Then: not one pixel differs, apart from what an older run left random. Their focus, Escape and quick presses are as they were
- Verified by: E2E `dg-120-window-shell.mjs`

### AS-WSH-24 The shared parts on the sample page
- Given: the sample page in both themes
- When: the field, its error, the picture choice with icons, the ring at the end of a row and the stage are looked at
- Then: they look as "The parts" says; the field with an error has a red edge and its message; a stage shows a tile at its real size, and a change of size takes 420 ms, or none with reduced motion
- Verified by: unit test `test/windowShell.test.js` for the source; design review for the look

### AS-WSH-25 The package and the pictures
- Given: the archive of the extension
- When: it is built
- Then: 54 files, at most 9 000 bytes more than `main` before this run, under 400 000. No picture of the store, the README or the promo shows the Settings window, so none changes
- Verified by: `test/buildZip.test.js`

### AS-WSH-26 The parts no window of this run uses
- Given: a window built in the page of the extension from `src/windowShell.js`: a field with one node at the start and two at the end, a field with a hidden label and a clear button, a group with a disabled row, a step with a stage and a choice whose last option opens a step; the picture choice with four icons on a page of 1280 and of 320 px and a font of 16, 24 and 32 px; a step whose `focus` hook gives null; a button marked by `busy` with `hold: false`; a button and a field described by texts through `describeBy`; the card is a bare `section` with `role="dialog"`, `aria-labelledby` and no class or style
- When: two steps are opened in a row with `from`; the choice is walked by the arrow keys, by Enter, by a press and by a double click; a radio button of the same name outside the choice is pressed; the disabled row is pressed; a write runs while a person types, presses and uses Escape
- Then: the card stands in the middle with the width, the height and the surface of rule 6. The arrow leads back twice, each time to the control named in `from`. Arrow keys mark and open nothing; Enter opens the step and does not press the arrow of its head; a press and a double click give one `change` and then one `open`. The outside radio button takes the mark off every row. With a font of 16, 24 and 32 px the four icons stand 4, 4 and 3 in a row in a card of 360 px (a page of 1280 px), and 4, 3 and 2 on a page of 320 px; no name is cut. The stage does not fade. The disabled row keeps the focus and does nothing. During the write the text, the step and the marks stay as they were and the focus does not move. With null the focus stays outside the window. With `hold: false` the marked button does nothing and the row beside it works. The name of the option that opens a step ends with `(Enter opens it)`, that of the others does not. The description of the button is the two texts in their order; with an error of `fail` it is the error and then the texts, after `clear` the texts again; the same for the field with `setError`. The text of a field never lies under the nodes at its ends, and `Tab` reaches those that are buttons
- Verified by: E2E `dg-120-window-shell.mjs`

### Affected earlier scenarios

Found in two ways: a search of `e2e/scenarios/` and `e2e/lib/` for the names of the old window (its classes, `data-dialog`, `Export grid`, `Import grid…`), and a run of all scenarios on the prototype. "Red" is the number of failed checks in that run (120 scenarios, 22 313 of 22 408 checks passed, 2026-12-26); every red check is in this table. The parts of AS-WSH-26 were added to the prototype after that run began; the ways through Settings were checked again after them. The expected value is a literal of this document; a check of the old look that has no successor is retired with its reason, never widened.

| Scenario | Red | What changes |
|---|---|---|
| `dg-105-app-settings` | 21 | The way to every control goes through a section. Sections, heads, sizes, the order of Tab: AS-WSH-01, 03, 04, 10. The doors, the closing, the messages of the grid and `?settings` keep their checks |
| `dg-108-app-theme` | 36 | `lib/appTheme.mjs`: open `Appearance`, then choose; the row is a picture; the failed saving is an alert. Copy, other tabs, other devices, failures and races keep their checks |
| `dg-109-title-group-spacing` | 4 | The kind `import-grid` is gone; `settings` has the head of the shell, not a title group; the opener of `Import grid` goes (g1, g6, g8) |
| `dg-111-size-for-all` | 2 | g4b: the stops of `Settings` are the × and three tiles |
| `dg-112b-tile-groups-behaviour` | 1 | g10 changes the theme: through `Appearance` |
| `dg-115-grid-backup` | 26 | Every group reaches the export and the import by the steps; `Cancel` and the window `Import grid` go. AS-WSH-22 names what must hold |
| `dg-118-grid-lines` | 3 and an error | g14 and g16 reach the theme, the export and the import by the steps. g17 is not about this window: it takes the switch `Grid lines` off its count, but `main` has that switch since run 83 (969 nodes here, 968 on `main`, 15 of them the switch), so it is red on `main` `8d5f59c` too (run on 2026-12-26: the only red check of 785); it compares the elements inside `body` with those of `main`, without taking the switch off, so the result is the same with and without this run in the base: 956 on `main` against itself, on the prototype against `main` and on the prototype against itself, as after the merge. The check that the switch is there stays |
| `dg-100-visual-language-moments` | 1 | g14 is red only because the prototype did not rebuild the sample page. `.choice-row` leaves that page ("Five components" become four): the figure, its checks and the ones in `lib/moments.mjs` |
| `dg-97-visual-language-font-glow` | 1 | g1: 54 files in the archive |
| Scenarios that read the sheets or the sample page: `dg-86`, `dg-92`, `dg-94`, `dg-95b`, `dg-98b`, `dg-99`, `dg-102`, `dg-113`, `dg-114` | 0 | No change expected. The prototype still had the old styles and the old sample page, so the run repeats them after decisions 6 and 7 |
| `dg-106-new-device-onboarding` | 0 | It names `Settings` but not its inside: no change |

Unit tests that were red on the prototype: `buildZip`, `desktopUiState`, `designSystem`, `designSampleSource`, `layersLowWindowSource`, `newtabSource`, `tokenOnly`. Tests that name the old classes without being red, or that need the new texts: `borderContrast`, `focusTokens`, `theme`, `vocabulary`.

## Amendments to other documents

| Document | Place | What changes |
|---|---|---|
| `docs/app-settings.md` | decision 7 | Head, sections, the focus at opening, Escape and the order of Tab: this document. The doors, the closing, the messages and the inert page stay |
| `docs/app-settings.md` | decision 8 | The four rows stand in the step `About`; the rows and links are the same |
| `docs/app-theme.md` | decisions 1, 2, 4, 5, 8, "Texts", "Controls" | Three pictures in the step `Appearance` instead of rows in a section; the line `System follows your computer.`. The error of a failed saving is an alert, not a polite status, and only that step shows and announces it (decision 5 here) |
| `docs/visual-language-moments.md` | where `.choice-row` is named (the status, decision 5, its scenario) | `.choice-row` is gone, its place is taken by the rows of a choice |
| `docs/grid-backup.md` | decision 1 | No section `Backup`: two steps |
| `docs/grid-backup.md` | decisions 3, 4, "Texts", "Controls" | The choice is a step, not a window; no `Cancel`; the arrow leads back; the texts of the working buttons; `Import grid` without `…`. The line about the file describes the group of the choice, not the window. The wait cursor stands over the working button only, and over the whole window during a write, instead of over every control that waits. K4 and K8 there (the buttons in the settings window, rows with an icon at the end) give way to D1 and K1 here; K9 there (two choices, one action) stays |
| `docs/design-system.md` | "The settings window", "Five components, drawn ahead", the window `Import grid`, rules 2, 3 and 4 of "Adding new UI", the tokens; every other place that names the rows, the Close, the first section or `Import grid…`: "The language and its principles", `--title-group-margin-bottom`, `.button` (the wait cursor), `.icon-button`, "Modal actions", "Examples by screen" | The shell, the parts and the new tokens replace them; four components stay drawn ahead |
| `docs/title-group-spacing.md` | decision 5, AS-TGS-06 | The settings window has the head of the shell; its first screen has no section under a title |
| `docs/grid-lines.md` | decision 6 and AS-GRL-16 | `Import grid` without `…` |
| `docs/architecture.md` | the list of modules; "Settings window and the second door" | `src/windowShell.js`, `src/windows.css`; the sections are steps, the choice of the import is no dialog of its own |
| `README.md`, `docs/privacy.md`, `store/privacy-disclosure.md` | the settings window; the row `Import grid…` | the sections by their new names, the module; `Import grid` without `…` |
| `CHANGELOG.md` | `[Unreleased]` | one entry |

Nothing else in these files, in `store/listing.md` or in the pictures becomes untrue: checked by search on 2026-12-26; the run repeats it on its own head.

## Measured

On 2026-12-26 in the prototype (`main` `8d5f59c`; private notes, `prototype.patch` next to the pictures), and again on the finished code with the same numbers, except where it is said:

- Heights at 1280×800 and a font of 16 px: `Settings` 276, `Appearance` 240, `About` 285, `Backup and import` 198, `Export grid` 188 (219 with a result), `Import grid` 208 (239 with an error), the choice 329 with Add and 419 with Replace (a file with the name the export gives; a name that needs one line less makes the choice 20 lower). The first screen opens at 262 px from the top, and every step fits under that edge at 800 px.
- 320×256: the first screen, `Appearance` and `About` scroll in the body; Replace scrolls as a whole card. At 320×568 with a font of 32 px nothing scrolls sideways; the tiles, the pictures and the texts stand one under another.
- The place, 18 links: a window opened at 1280×600 and centred again on the choice after the page became 500 high: `Import grid` and the choice with Add at 85 px from the top, with Replace at 65, with Add again at 65, back on `Import grid` at 85 (`place.mjs` next to the pictures).
- The parts of AS-WSH-26, driven in the page of the extension: as it says (E2E `dg-120-window-shell.mjs`).
- The archive: 318 275 bytes, 8 558 more than `main` (the prototype: 7 641 more, with the old styles still in it).
- A double click on a row, on `Export grid` and on the arrow: as AS-WSH-06 says. The circle of Tab and of Shift+Tab on the first screen and on `Appearance`: as AS-WSH-04 says.

Not measured: a live screen reader, Windows, the native forced colors of Windows (only the emulation of Chrome).

## Review focus

- **Scenarios and states.** The rest of a double click after a step change (rule 4): no press and no focus may land on the new step. Work that ends after its step was left. A failed write to a starter grid, whose message has only one place, the step `Import grid`. The theme that changes from another tab on every step. `?settings` on the screens without a grid.
- **Look and layout.** The top edge while a line appears and goes, and at the limit of the window's height. The two ways to scroll at the border between them (7.5rem). The gap between the arrow and the title, and that the arrow and the × show no edge at rest. The focus ring of a row at the round corners of its group.
- **Accessibility and texts.** What a file holds is heard before `Replace` (AS-WSH-15). The name of the dialog changes with the step. The first text in an empty line is announced. `aria-describedby` of a button goes with its error. The chosen picture without colour. The name of a tile reads as two parts, not as one word.
- **Other windows.** `createNode` moves to another file and `.settings-close` shares its rules with the clear button of the city field: AS-WSH-23.

## Accepted exceptions

- The width 360 beside dialogs of 420 (R1), until the runs of the first run and of the link windows.
- With a browser font above 32 px at 320 px a word of a title can be wider than the window and is broken. *(Amended by `docs/movable-windows.md`: a title of which a word does not fit beside the buttons goes under them; until then a browser font of 32 px broke `Appearance` inside the word.)*
- The five colours of the theme pictures do not follow the theme (R5) and are tokens outside the two theme blocks.
- The field, the picture choice with icons, the ring and the stage have no user in the product until the next runs. They are here so that two parallel runs do not build them twice.
- `System follows your computer.` stands there also when another theme is chosen, as in the accepted frame.

## Non-goals

- The import of bookmarks (its own run), `City` in Settings, the look of the first run and of the window of the city, of the link windows, `Edit weather`, `Size for all…`, the confirmations and the Add menu.
- `Language`, `Temperature`, `What's new` and any other new setting.
- A step that opens by its own address, a history of steps in the browser, swipes.
- Undo of an import, a new format of the file, a new permission or request.

## Changes after the review

Review of 2026-12-26 (stage 1, and the check against run №84). Changed: what `.window` gives a card without a class, and the repeats of Escape (I1); the signatures of the field and of the picture choice, the description under `setError` (I2); the scroll of a low card (I3, AS-WSH-19); one column by the room and not by the page (I4, AS-WSH-19); the data of AS-WSH-08, the measured places, the button of a starter grid, AS-WSH-14, the focus after a file, "while busy", two works at a time, the documents to amend, a press during work (M1 to M7); AS-WSH-26 and `dg-118`; the limit of the archive. No name of the contract has changed.

Second pass and the review of the spec by the design lens: a step opens at its top unless its focused control needs more (R1); where a failed saving of the theme is told (L0-01); the smallest picture, two more documents, the icons and the ring, the texts of two steps as descriptions (R2, L0-02 to L0-06). After the gate: a line that comes into view does not push out the focused control (AS-WSH-11), the descriptions of the two buttons are in AS-WSH-03 (L0-07, L0-08).

After the run of AS-WSH-19 (2026-12-26), two clarifications: the border of rule 6 is 7.5rem and no longer 120px, because with a large font the control that has the focus was higher than the room left for the body; the section tiles and the stage take the radius of a tile of the grid, `--radius-tile`.

After the checkpoint of the design review (2026-12-26), three additions: a new size of the page keeps the focused control in view unless the person scrolled away from it (rule 6); the gap of the choice by icons goes down to 4 in a large font, so that no name stands on the edge; in forced colors the chosen icon has a second line, not only another colour.

With `docs/link-window.md` (2026-12-27): rule 6 also keeps a visible error in view after a new size of the page, in every window of the shell, the first run too.
