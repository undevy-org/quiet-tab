# Window shell: one window with steps, the new Settings, the shared parts

## Status

`draft`. Only the contract below is written (2026-12-26): it is published first, because three other specs build on it
(`docs/bookmarks-import.md`, the first run and the city, the link windows). Decisions, texts, scenarios and measurements follow in the same file.

## Contract of the shell and the shared parts

Names in this section are fixed: another spec may rely on them. What is marked "open" waits for an answer and changes behaviour only, no name.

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
  onClose,               // the close button, and Escape on the first screen
  isBusy: () => false,   // true: close, back and Escape do nothing (a write is running)
  close: true,           // false: no close button (the first run)
  above: null            // a node over the title (the stepper of the first run)
});
shell.open(step);        // the first call shows the first screen, each next one goes one level in
shell.back();            // one level out; false on the first screen or while busy
shell.escape();          // back, or onClose on the first screen; nothing while busy
shell.update();          // calls update() of every screen that is kept
shell.dispose();         // the layer is going away: leave() of every screen, the deepest first
shell.step; shell.depth; // the name of the shown step; 0 on the first screen
```

`root` is any card with `role="dialog"`: the desktop dialog, the card of the city window, the card of the first run. The caller owns the
backdrop, `inert`, the focus trap, the opener and the Escape order; the shell owns everything inside the card.

```js
const step = {
  name: "export",        // root.dataset.step
  title: "Export grid",
  build(screen) {        // runs once, when the step is opened
    screen.body.append(...);
    screen.foot.append(...);   // optional: buttons that stay at the bottom edge of a scrolling window
    return {             // every hook is optional
      focus: () => node, // default: the marked radio button or the first enabled control of the body, else of the foot
      update() {},       // the screen is shown again after a deeper one, or shell.update() was called
      leave() {}         // the step is taken away (back or close), not when a deeper one opens
    };
  }
};
```

| `screen` | What it does |
|---|---|
| `body`, `foot` | The two places for content |
| `current()` | False once the step was left: asynchronous work drops its result then |
| `say(text)`, `fail(text, control)`, `clear()` | The one line for a result (`role="status"`, muted) or an error (`role="alert"`, danger; `control` gets `aria-describedby`). It stands at the end of the body, or above the buttons of the foot, and comes into view |
| `busy(button, text)` | Marks a button as working: `aria-busy`, a ring and `text` ("Exporting…") after 200 ms, presses ignored. Returns the function that ends it |

**Markup.** `div.window[role=dialog][data-step]` > `header.window__head` (`button.window__back[aria-label=Back]` on inner levels,
`h2.window__title`, `button.window__close[aria-label=Close]`), `div.window__body[role=group][aria-labelledby]`, `div.window__foot` (absent
when empty). The title keeps the id that `aria-labelledby` of the card names.

**Rules.**

1. **A screen under a deeper one is kept**, not rebuilt: its nodes, typed text, marked choice and scroll position are as they were. Only the
   shown screen is in the document.
2. **Focus.** Going in puts it on the default control of the new step; the body is a group named by the title, so a screen reader says the
   step and then the control. Going back returns it to the control that opened the step.
3. **Escape** goes one level back, and closes on the first screen (open: Q1). A held key does one level only.
4. **Double clicks.** For 300 ms after each step change a pointer press on a control does nothing, and neither does any click with
   `detail > 1`. A held Enter opens one step.
5. **Leaving during work.** Reading a file or making one is dropped (`current()` is false). A write holds the window through `isBusy`.
6. **Size.** `min(360px, 100vw - 32px)` wide, radius 28, padding 20, at most `100vh - 32px` high. A window that does not fit scrolls whole;
   the head sticks to the top and the foot to the bottom (`data-scrolls`, as the dialogs do now). A new step opens at its top.
7. **Place.** The window opens in the middle. After that its top edge stays when the height changes, and moves up only as far as the bottom
   needs (open: Q2). A resize of the page centres it again.
8. **Step change** is a short fade of the body, 120 ms, none with reduced motion (open: Q3).

### The parts

Every builder returns the node and sets no listener on the document. Every part keeps its edge or mark in forced colors and with
`prefers-contrast: more`; state is never told by colour alone.

| Part | Builder | Look | Used by |
|---|---|---|---|
| Section tile | `createSectionTiles([{ name, value, icon, wide, open }])`; `setValue(name, text)` on the result | Two columns, gap 10; `--soft-fill`, radius 19, padding 14, from 112 high; a 32px square of the surface with the icon, the name, the value 12px muted. `wide`: the whole row, from 64, the icon at the left. One column in a narrow window | Settings |
| Row group | `createRowGroup(rows, { label })` | One `--soft-fill` ground, radius 14; rows from 48 with a 1px divider; a note 12px under the name | Everywhere |
| Row choice | `createRowChoice({ legend, name, options, value, change })`, `options: [{ value, text, note }]` | The same rows over native radio buttons; the marked one has a check at the end | Import grid, `Color` |
| Picture choice | `createPictureChoice({ legend, name, options, value, change, look })`, `options: [{ value, text, picture }]` | `look: "picture"`: 3 in a row, 96 high, radius 14, the name with a check under the picture. `look: "icon"`: 4 in a row, 76 high, the name inside. The marked one has a 2px edge in the text colour | Appearance; the icon of a link |
| Field | `createWindowField({ label, input, icon, clear })` | A 13px / 600 muted label over the field; 40 high, radius 14; the icon at the left, the clear button at the right; `setError(text)` writes under it and marks the field | City, link windows |
| Buttons | `createWindowButton(text, { icon, kind, press })`, `kind`: `primary`, `soft`, `danger` | Capsules from 44 high; `primary` is the text colour with the surface on it, `danger` is filled. In `div.window__actions` they share the row; `data-stack` puts them under each other | Everywhere |
| Text | `createWindowText(text)` | 14px for the explanation at the top of a step, 13px muted (`.window__note`) under what it explains | Everywhere |
| Stage | `createTileStage()`; `show(tile, { w, h })` on the result | 176 high, radius 19, the page colour with `--stage-image`; one tile at its real size in the middle. Another size: 420 ms, `cubic-bezier(0.3, 0.9, 0.3, 1)`, none with reduced motion. `inert` and `aria-hidden` | Link windows, later `Edit weather` |

A row is `{ text, note, value, end, open, href, id }`: `open` makes it a button, `href` a link to a new tab, neither a plain line. `value` is a
text or a node (a colour circle). `end` is a list drawn after the value: `"check"`, `"chevron"`, `"external"`, `"ring"` or an icon name;
by default a chevron for `open` and an outward arrow for `href`. `row.set({ value, end, note })` changes a row in place.

The caller draws the tile of the stage: `windowShell.js` knows nothing of links and weather. The segmented control and the chips of today
(`.segmented`, `.chip`) already have the accepted look inside a window and stay as they are.

### What the other specs do with it

| Spec | Takes | Brings itself |
|---|---|---|
| `docs/bookmarks-import.md` | A row in the step `Backup and import`, a step with the text and `Choose file…`, a step with the folders | The list of steps for a browser, the checkbox rows of the folders, reading the file. A chosen file decides by its content which next step opens, from either import step; `Back` returns to the step where the file was chosen |
| The first run and the city | `createWindowShell` in the city window and in the first run (`close: false`, `above`), row group, field, buttons; the section tile `City` | The stepper, the starter tiles as switches on a stage of their own height, the suggestions list, saving |
| The link windows | Shell with two levels, stage, field, row group with values, both choices, buttons | The draft, the colour squares, the pair of previews, the dimmed controls with a reason |

Windows that are not in this list keep their look: the confirmations, `Edit weather`, `Size for all…`, the Add menu.
