# App theme: System, Light, Dark in the settings window

## Status

`implemented`

> **Amended by `docs/grid-backup.md`** (run 80): a third section, `Backup`, stands between `Appearance` and `About`; Tab has two stops more.

Run №73 (`app-theme`), idea 6, the second of two plans. The first plan, the window itself, is `docs/app-settings.md` (run №70).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One new key; no key that exists changes.

Its base is `main` after runs №70 and №71 (`docs/new-device-onboarding.md`). What it takes from them is named in "Leans on" and was checked against the merged code.

Amends:
- `docs/app-settings.md`: decision 7 (the order of Tab, "the window writes nothing", the look of a section: the rows of `Appearance` have an edge of their own and no list fill), decision 8 (About is the second section), AS-SET-05, AS-SET-07, AS-SET-17, AS-SET-20 and the first non-goal.
- `docs/visual-language-foundation.md`, `docs/visual-language-moments.md` and `docs/design-system.md`: where they say that the dark theme is the system's, it is the system's or the chosen one; the choice row gets its first consumer.

Visual reference: private repo `superpowers/mockups/2026-12-24-app-theme/`. This spec wins on conflict.

Related: `docs/tab-return-refresh.md`, `docs/unreadable-grid-reset.md`, `docs/privacy.md`; code: `src/design-tokens.css`, `src/newtab.css`, `src/controls.css` (`.choice-row`), `src/surfaces.css`, `src/newtab.html`, `src/newtab.js`, `scripts/build-sample-page.mjs`.

> **Amended by `docs/window-shell.md`** (run 85): decisions 1, 2, 4, 5 and 8, "Texts" and "Controls": the theme is chosen by three pictures in the step `Appearance`, and a failed saving is told there by an alert.

## Problem

Quiet Tab takes the theme of the system and nothing else. A person whose system is light all day cannot have a dark new tab, and the other way round.

The page has no theme in its code at all: the dark values are three `@media (prefers-color-scheme: dark)` blocks, one with the tokens in `src/design-tokens.css` and two nested ones in `src/newtab.css`. A chosen theme needs another switch, and it must be known before the first drawing: `chrome.storage` answers later than that, and a dark page that starts white is worse than no choice.

## Kier's decisions

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | The first version of the settings has the theme: System, Light, Dark. | decision 1 |
| K2 | 2026-12-23 | A choice applies at once, without `Save` and `Cancel`. | decision 2 |
| K3 | 2026-12-06 | The choice is shared by the devices (Chrome Sync). A copy in `localStorage` is read before the first drawing, so that the system theme does not flash. | decisions 3, 4 |
| K4 | 2026-12-24 | In the other open tabs of this computer the theme changes at once; on other devices, on return to the tab or in a new tab. | decision 5 |
| K5 | 2026-12-24 | The switch is instant, without a fade. | decision 7 |
| K6 | 2026-12-24 | If the choice could not be saved for the other devices, the theme stays on this computer, a quiet line stands under the rows, and the saving repeats by itself at the next opening of a tab or return to it. | decision 4 |

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. `System` stays pure CSS: with no choice, or with `System` chosen, the root has no attribute and the media query decides. The other way, an attribute that a script always computes, would make the default theme of everybody depend on a script and on the event of a changed system theme. Cost: the dark values are written three times in the tokens file (decision 6); a unit test holds the lists equal.
- R2. The choice is stored with its time, and the later choice wins everywhere (decision 4). Without the time a repeated saving would overwrite a later choice made on another device, or lose this one. Cost: a device whose clock is wrong can win or lose one time against a choice it had not seen; the next choice puts it right, because a new choice is always later than any that the device knows.
- R3. The choice is written half a second after the last change, not at each. A person who tries the themes one after another would otherwise spend a write on each press, and Chrome Sync has a limit (120 writes a minute). Cost: a tab closed within that half second saves at the next opening of a tab, not at once.
- R4. The theme has a key of its own, outside the data of the grid. So it works with a grid that cannot be read or is of a newer version, `Reset grid` does not touch it, and a write of it never waits for the lock of the grid. Cost: one more key of about 40 bytes.
- R5. The first-run wizard has no choice of the theme. Cost: a person who wants it finds it in the settings.
- R6. Under forced colors the palette of the system wins, whatever is chosen; the choice is stored and works again when they are off. Measured in Chromium 153: with forced colors on, the page with a chosen theme is equal, pixel for pixel, to the page without one. The tokens go by the system there too, because Chrome does not recolour a colour field or a selected row and these show the tokens: with those of the chosen theme the focus ring of the colour field had a contrast of 1.1 on the palette of the system (final design review). Cost: the third list of the dark values.
- R7. The name of the group is `Theme`, for screen readers only: the visible heading `Appearance` is that of the section. Cost: one string.
- R8. The theme is an attribute on the root element (decision 6), and its rows are the choice rows of the design system, in a section `Appearance` above `About`. The choice row was made for this (idea 10), and run №70 left the place. Cost: moving a section or changing its rows is a small edit.
- R9. A held arrow key moves the choice by one row and no more: the repeats of the key are ignored. Each step repaints the whole page from light to dark or back, and with the usual repeat of the keyboard that is 4 flashes a second (measured in Chromium with the key repeated every 83 ms; 11 at 30 ms), above the limit of 3 of WCAG 2.3.1. Each press still applies at once (K5). Cost: a person who holds the key has to press it again for the next row; there are three.

## Terms

- **The choice**: one of `System`, `Light`, `Dark`. Nobody chose yet: the same as `System`.
- **The copy**: the choice kept in `localStorage` of this browser profile.
- **The synced value**: the choice kept in `chrome.storage.sync`.
- **The window**: the dialog `Settings` of `docs/app-settings.md`.

## Decisions

1. **The section `Appearance`.** The first section of the window, 20 px above `About`: the heading in the look of `About`, under it three rows `System`, `Light`, `Dark`, 8 px apart, one below another at every width. A row is the `.choice-row` of `docs/design-system.md` as it is: at least 48 px high, the text, a round mark at the end; the chosen row has a 2 px edge, bold text and a filled mark. There is no list fill under them, no icon and no explanation. The rows are native radio buttons of one group. *(Amended by `docs/window-shell.md`: a step, not a section: three pictures in a row, and under them `System follows your computer.`.)*

2. **Choosing.** A press on a row, or an arrow key in the group, chooses it, and the whole page takes the theme at once: the grid, the window, its backdrop. The window stays open, the focus stays on the chosen row. A press scrolls nothing; a row that takes the focus from the keyboard, by Tab or by an arrow, is brought into view whole if the card scrolls. A press on the chosen row does nothing and saves nothing. *(Amended by `docs/window-shell.md`: the press is on a picture; choosing, the instant switch and the saving stay.)*
   - The group is one stop of Tab, on its chosen row: the ×, the group, `Privacy policy`, `Source code`, `Weather data by Open-Meteo`. The focus at opening stays on the ×.
   - An arrow key that is held moves the choice once; its repeats do nothing, neither to the choice nor to the scroll (R9).
   - The rule of the window about double clicks covers the rows too: for 300 ms after the window opens, and for any click of a series that is not the first, a pointer chooses nothing.

3. **Before the first drawing.** The copy is read by a small script of its own, `src/themeBoot.js`, a classic script in the `<head>` before the style sheets: the content policy of extensions allows no script inside the page. It sets the attribute of decision 6 and does nothing else. If the copy cannot be read, the page starts as with `System`.

4. **Storing.** The key is `quietTabTheme` in both places, and its value is one string: the choice in lower case, a space, the time of the choice in milliseconds, 13 digits, for example `dark 1766563200000`: `^(system|light|dark) \d{13}$`. Any other value is **unknown**. Of two values the one with the later time is the later one; with equal times and different choices the synced one counts as the later, so that two devices cannot differ for good. **Amended by `docs/grid-lines.md`** (run 83): the copy of the theme is no longer the only value in `localStorage`: the choice of the grid lines (`quietTabGridLines`, not synced) is kept there too. *(Amended by `docs/window-shell.md`: the error of a failed saving is an alert, not a polite status, and only the step `Appearance` shows and announces it (decision 5 there).)*
   - A choice writes the copy at once, before anything else, with a time later than any the page knows: the clock, or the known time plus one.
   - The synced value is written 500 ms after the last change, one write at a time; if the choice changed during a write, one more write follows it. What is written is always the copy as it is at the moment of the write, not what this tab chose: a choice made in another tab meanwhile is never undone. (Where the copy does not work, the last value the tab knows stands for it, here and below.)
   - **Just before a write of a fresh choice** the synced value is read. If it is later than the copy, one of two things happened. Its time is not later than the clock of this computer: another device chose after the press, while the answer was on its way, and its value is taken, nothing is written. Its time is later than the clock: it comes from a device with a wrong clock, so the choice made here is the later one; it takes that time plus one and is written. If it is the same as the copy, because a reading at a return has already written it, nothing is written.
   - **At a load and at a return to the tab** the synced value is read once and compared with the copy by time. A later synced value is taken: the copy and the page follow it. A later copy is a choice that has not been saved: it is written, unchanged. If the two are the same, nothing is written. A synced value that is missing counts as the earliest; if there is no copy either, nothing is written. An unknown synced value is neither taken nor overwritten until the person chooses another row.
   - A storage that never answers is not a failure: no line is shown, and the next load compares again.
   - So a repeated saving never overwrites a later choice of another device: that one is later, and it is taken here.
   - The comparison is made with the copy as it is when the answer comes, not as it was when it was asked. An answer that comes 12 seconds late cannot undo a choice made meanwhile, and one that never comes changes nothing. A choice made while a reading was on its way is a fresh one, whichever reading answers: the rule about a time later than the clock holds for it.
   - The reading does not hold the grid up, and no dialog, edit mode, drag or write holds the reading up.
   - **A failed saving** (the write, or the reading before the write of a fresh choice, is rejected, or there is no Chrome storage) leaves the theme as chosen. A reading at a load or at a return that is rejected is not one: nothing is known to be unsaved then, and the line stays as it was. Under the rows the line of Texts appears; if the window is open, it is announced once, and the focus does not move. If the window is closed at that moment, nothing is announced; the line stands there when the window is opened, as plain text and as the description of the group, so a screen reader says it on entering the group. It stays in this tab, also when the window is opened again, until it is no longer true: a saving succeeds, a later synced value is taken, a reading finds the synced value equal to the copy (another tab saved it), or another tab makes a new choice, which that tab saves and answers for. Then it goes without a word. The next try is at the next load, return or choice, not on a timer.
   - If the copy cannot be written or read (`localStorage` is off), the choice still works in the tab and is synced; a new tab then starts with `System` and takes the theme when the synced value is read.

5. **The other places.** *(Amended by `docs/window-shell.md`: the settings window has no sections and rows of the theme; see that document.)*
   - The other open tabs of this browser profile learn of the choice from the `storage` event of `localStorage` and take it at once, in every state: with any dialog open, in edit mode, during a drag, behind another tab. If their window of settings is open, the chosen row changes and the focus stays where it was. An event without a readable value is ignored. They write nothing.
   - Other devices take it by decision 4, at a load or at a return to the tab. There is still no listener of `chrome.storage`.
   - Run №71 closes the first-run wizard when the grid of another device arrives. At that moment the theme is read as at a return, so the grid is not shown in one theme and the next tab in another.

6. **What the theme is.** The attribute `data-theme` of `<html>`: `light`, `dark`, or absent for `System`.
   - The dark values work in three cases: the system is dark and `light` is not chosen; `dark` is chosen and forced colors are off; under forced colors the system is dark, also with `light` chosen (R6). The three blocks hold the same list of tokens with the same values and the same strength as `:root`, and stand before the block of `prefers-contrast: more`, so that more contrast changes either theme as it does today.
   - The two nested dark blocks of `src/newtab.css`, both about the ring of a tile just added, become two tokens. After that `src/design-tokens.css` is the only file that knows of themes.
   - A chosen theme also sets `color-scheme` to that one scheme, so the scroll bars, the system colour window and the caret follow the choice and not the system. Under forced colors it sets none: Chrome shades some system colours by the scheme (R6).
   - With `System` every computed value of the page is what it was.

7. **An instant switch.** The page is redrawn in one frame. Some edges have a transition of 160 ms today; for the moment of the switch all transitions are off, in every tab, and on again within the same task. Animations that are running, as in edit mode, go on. A change of the system theme under `System` is not touched.

8. **The sample page.** `docs/design-system-sample.html` shows the window with both sections, in both themes. Its builder reads the dark tokens from the new blocks and leaves out the duplicate and the rule of decision 7. The note that the choice row has no consumer goes. *(Amended by `docs/window-shell.md`: the page shows the steps of the window, `Appearance` among them.)*

9. **Privacy.** `docs/privacy.md` and `store/privacy-disclosure.md` name the two new places: the theme in Chrome Sync, its copy in this browser. `store/listing.md` says that the theme follows the system or the choice.

10. **Package.** Two new files, `src/theme.js` and `src/themeBoot.js`; at most 3949 bytes more, under the limit of 280 000 bytes.

## Leans on

| What | Where | If it turns out otherwise |
|---|---|---|
| the window, its sections, × and Tab order | `docs/app-settings.md`, decision 7 | the section goes into the window as built; its order `Appearance`, `About` stays |
| the 300 ms rule and the rule about a series | the same | the rows get the rule in the form that was built |
| the number of files of the package | the same, decision 10, and `docs/new-device-onboarding.md` | base plus two |
| the moment when the grid has arrived under the wizard | `docs/new-device-onboarding.md`, decision 7 | without such a moment the last point of decision 5 is dropped with AS-THM-21 |

## Texts

*Amended by `docs/window-shell.md`: the names stand under pictures in the step `Appearance` and the error is an alert; the texts of the steps are in that document.*

| Where | Text | When |
|---|---|---|
| Section heading | `Appearance` | always |
| Name of the group | `Theme` | not visible |
| Rows | `System`, `Light`, `Dark` | always |
| Line under the rows | `Couldn't save the theme for your other devices.` | after a failed saving (decision 4) |

## Controls

*Amended by `docs/window-shell.md`: three pictures of one radio group `Theme`; sizes and focus are in that document.*

| Control | Name | Size | Contrast and focus |
|---|---|---|---|
| Rows of the theme | group `Theme`; radio buttons `System`, `Light`, `Dark`, chosen or not | the whole width of the card, at least 48 px high | text 4.5:1 or more at rest and on hover; the edge and the mark 3:1 or more; the ring of the dialogs, whole |
| Line under the rows | the text itself, a polite status and the description of the group | 13 px, wraps | 4.5:1 or more |

In forced colors the chosen row is told by the system colours of a selection, as the choice row has it.

## Acceptance scenarios

Unless said otherwise: 1280×800, the default browser font, reduced motion on, the first run is over, a city is stored, the system theme is light, nothing is chosen. "Another device" is a write of the synced value without the copy. "The page is dark" means the background and the text of the page have the dark tokens.

### AS-THM-01 A choice
- Given: the window is open on a grid with links and weather.
- When: `Dark` is pressed, then `Light`, then `System`; then `System` again.
- Then: after each of the first three the page, the card and the grid behind have that theme in the next frame, the row is chosen, the window is open, the focus is on the row, the scroll is as it was; within 2 seconds the synced value and the copy are the same string with that choice; the fourth press writes nothing.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-02 The first drawing
- Given: `Dark` is chosen with a light system; apart from it, `Light` with a dark system.
- When: the page is reloaded and a new tab is opened, with a storage that answers at once and with one that answers after 12 seconds.
- Then: the attribute is set before `<body>` exists, the first frame has the chosen theme, and no later frame has the other one.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-03 System
- Given: (a) nothing was ever chosen; (b) `System` is chosen after `Dark`.
- When: the page is loaded, and the system theme changes to dark and back while it is open.
- Then: the page follows the system each time; the root has no `data-theme`; in (a) nothing is written to either place.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-04 The other tabs of this computer
- Given: four tabs: the grid; edit mode; the window of settings; Add link with a typed address.
- When: `Dark` is chosen in a fifth.
- Then: within 1 second and without a return to them all four are dark; the edit mode, the dialog, the typed text and the focus are as they were; in the third the row `Dark` is chosen; none of the four writes.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-05 Another device
- Given: an open tab, hidden, with `Light` chosen; another device chooses `Dark` later.
- When: before the return; at the return; apart from it a new tab is opened instead; apart from it the tab returns in edit mode and with the window open.
- Then: before the return nothing changes; after it the page is dark, in edit mode and with the window open too, and there the row `Dark` is chosen; in the new tab the page is dark as soon as the value is read; the copy is the same string as the synced value; nothing is written to it.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-06 The section
- Given: the window, light and dark.
- When: it is opened with the pointer and with the keyboard; Tab and Shift+Tab go round it.
- Then: the sections are `Appearance` and `About`, 20 px apart; three rows of at least 48 px, 8 px apart, texts of Texts; the group is called `Theme`; the focus at opening is on the ×; the order is the ×, the chosen row, the three links, and round; the ring of a row is whole.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-07 The arrows
- Given: the focus is on `System`.
- When: the arrow down is pressed twice, then once more; then, 2 seconds later, it is held for 3 seconds with the repeats of a keyboard; then, 2 seconds after it is let go, it is pressed ten times, 200 ms apart.
- Then: the choices of the first three are `Light`, `Dark`, `System`, each applied at once; the held key chooses `Light`, the page changes once and stays so, and one write is made; the ten presses are ten choices, one after another, and one write; each time the synced value ends equal to the row that is chosen.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-08 Quick presses
- Given: a grid whose `Settings` tile lies under the place of the row `Dark`.
- When: a double click on `Settings`; then, with the window open more than 300 ms, a double click on `Dark`; then quick single clicks on `Light`, `Dark`, `Light`; then the window is closed within 100 ms after `Dark`; then the tab itself is closed within 100 ms after `Light`, and a new tab is opened.
- Then: the first chooses nothing; the second chooses `Dark` once; the third ends with `Light` on the page and in the synced value; after the fourth the page is dark and the synced value becomes `dark`; after the fifth the new tab is light from its first frame and the synced value becomes `light`, with the time of the choice.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-09 The saving fails and recovers
- Given: writes of the key are rejected; apart from it, the reads.
- When: `Dark` is chosen; the window is closed and opened; the page is reloaded with the fault still there and the window opened; the fault goes and the tab is left and returned to.
- And: with writes rejected in this tab only, `Dark` is chosen here, a second tab is opened and saves it, and this tab is returned to; apart from it, `Light` is chosen in the second tab.
- Then: the page is dark all the time and dark from the first frame after the reload; the line of Texts stands under the rows after the choice and after the reopening, and after the reload too where the write is what fails; it is a polite status, and does not take the focus; while the line stands it is also the description of the group; after the return the synced value is `dark` with the time of the choice and the line is gone. With the second tab the line here is gone too: after the return, and at once after the choice of `Light`.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-10 A later choice elsewhere
- Given: `Dark` could not be saved here. Another device chose `Light` (a) later, (b) earlier. Apart from it, (c): nothing failed, and while this tab is open and in view a synced value `light` comes whose time is one hour ahead of the clock.
- When: the fault goes and the tab is returned to; apart from it, a new tab is opened; in (c) `Dark` is chosen before any reading.
- Then: in (a) the page here becomes light, the synced value is not written, the line is gone; in (b) the page stays dark and the synced value becomes the `dark` of here, with its own time; in (c) the page is dark and the synced value becomes `dark` with that time plus one.
- Verified by: unit test `test/theme.test.js`; E2E `dg-108-app-theme.mjs`

### AS-THM-11 A slow storage
- Given: the synced value is `light` with an earlier time; its read is answered (a) after 12 seconds, (b) never; apart from it, (c) a write is answered after 12 seconds; (d), (e) the read just before the write is answered after 12 seconds.
- When: `Dark` is chosen before the answer; in (c) `Light` is chosen during the write; in (d) another tab, in (e) another device chooses `Light` 3 seconds after `Dark`, before the answer.
- Then: the page is dark at once and stays dark after the late answer; in (a) the synced value ends as `dark`; in (b) nothing else on the page waits: the grid is drawn, the window works; in (c) the page is light at once, and after the answer one more write makes the synced value `light`; in (d) this page is light at once, in (e) after the answer, and in both the synced value ends as that `light` with its own time. The time is driven by the page's clock.
- Verified by: unit test `test/theme.test.js`; E2E `dg-108-app-theme.mjs`

### AS-THM-12 Broken values and a missing copy
- Given: (a) the copy is `blue`, `dark`, `dark 12` or empty; (b) the synced value is a number, an object or `sepia 1766563200000`, with the copy `light 1766563200000`; (c) `localStorage` throws at every use; (d) the copy is there and the synced value is gone; (e) the copy is `dark` and the synced value `light`, both with the same time; (f) the page is dark by choice and an event of `localStorage` for this key comes with no value, with `blue`, or for another key.
- When: the page is loaded; then `Dark` is chosen.
- Then: no error in the console; at the load (a) follows the synced value or else the system, (b) keeps the copy and writes nothing, (c) takes the synced value once it is read, (d) keeps the copy and writes it back, (e) takes the synced one, page and copy, and writes nothing, (f) changes nothing; after the choice the page is dark and the synced value is good in (a) to (e).
- Verified by: unit test `test/theme.test.js`; E2E `dg-108-app-theme.mjs` for (b), (c), (d); (e) and (f) by the unit test

### AS-THM-13 Every screen
- Given: `Dark` is chosen with a light system, then: a first run with the wizard; a grid of a newer version; an unreadable grid; reads of the grid that all fail; no Chrome storage at all.
- When: the page is loaded, and in all but the first the window is opened by the address `?settings` and `Light` is chosen; the unreadable grid is reset.
- Then: each screen is dark from the first frame, and all but the wizard are light after the choice; without Chrome storage the line of Texts is there; the keys of the grid are not written by the choice; after `Reset grid` the theme is still `Light` and stays so after a reload.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-14 No fade
- Given: motion is allowed; two tabs, one in edit mode with links, weather and system tiles.
- When: the theme is chosen in the other one.
- Then: no transition starts in either tab, the tiles go on jiggling, and a hover right after the switch still fades its edge as today.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-15 What the browser draws, more contrast, forced colors
- Given: the four pairs of a system theme and the other or the same chosen one.
- When: the page is shown as usual, with `prefers-contrast: more` and with forced colors.
- Then: `color-scheme` of the root is the chosen one (under forced colors the one without a choice), and the system colour `Canvas` resolves to that scheme; with more contrast the page has no texture and the control edges of the chosen theme; with forced colors the page, the settings window and the window of a link with its own colour are equal in pixels to those without a choice outside the three rows of the theme, the window of the link also at every Tab stop, and the tokens are those without a choice; the mark and the edge of the rows are checked by their computed styles.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-16 Narrow, low, large font
- Given: 500×800, 320×568, 1280×600 and 1280×240; browser font 16, 24 and 32 px; the line of Texts shown.
- When: the window is open, Tab and the arrows walk through it.
- Then: the card is whole inside the window with its margins, no text is cut, nothing scrolls sideways; where the content is higher than the card it scrolls under the head, the × stays in view, the focused row is whole and not behind the head.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-17 An empty and a full grid
- Given: (a) only the system tiles, with the wallpaper of the empty grid; (b) 200 links, half with a colour of their own, and the seven default tiles.
- When: `Dark` is chosen.
- Then: every tile and the wallpaper have the values of the dark theme, equal to those of the same grid under a dark system; no tile moves.
- Verified by: E2E `dg-108-app-theme.mjs`

### AS-THM-18 One look by two ways
- Given: the grid with every kind of tile, the window, Add link, the city window and the wizard.
- When: each is shown under a dark system with `System`, and under a light system with `Dark`; then the light pair.
- Then: the pictures of each pair are equal in pixels, in the window outside the three rows of the theme (another row is chosen there); the colours of a chosen and of a not chosen row are equal by their computed styles; a tile just added has the same ring and the same name of its animation in both ways of each theme, also with reduced motion.
- Verified by: E2E `dg-108-app-theme.mjs`; unit test that the three lists of dark tokens are equal

### AS-THM-19 The contrast of the section
- Given: light and dark; the usual contrast and `prefers-contrast: more`.
- When: a row is at rest, chosen, hovered, focused; the line of Texts is shown.
- Then: the ratios of Controls hold.
- Verified by: E2E `dg-108-app-theme.mjs`; design review for the look

### AS-THM-20 The sample page, the package, the documents
- Given: the head of this run.
- When: the sample page and the package are built.
- Then: the committed sample page is what the builder makes, and shows both sections of the window in both themes; the package has the files of its base plus `src/theme.js` and `src/themeBoot.js`, at most 3949 bytes more and at most 280 000 in all; the permissions are the same; the privacy documents name both places.
- Verified by: unit tests `test/designSampleSource.test.js`, `test/buildZip.test.js`, `test/privacyDocs.test.js`; the difference by `node scripts/build-zip.mjs` on both heads

### AS-THM-21 A new device
- Given: a new profile with the wizard open; on another device `Dark` is chosen.
- When: the grid and the theme arrive.
- Then: the wizard closes by the rules of run №71 and the grid is dark, without a reload; if the theme arrives later than the grid, the page takes it at the next return.
- Verified by: E2E `dg-108-app-theme.mjs`

## Affected earlier scenarios

- `dg-105-app-settings.mjs` (run №70): the sections, the order of Tab, the height of the window, "nothing is written", which now means "opening the window writes nothing".
- `dg-97-visual-language-font-glow.mjs`: the number of files of the package, two more.
- `dg-100-visual-language-moments.mjs`, the group of the sample page: it compares the committed page with the builder, so its expectation does not change, but the run must show it green.

Not affected, and that is a claim to be proved by running them: the other live scenarios under `e2e/` that set the system theme for the page, 36 of the 37 (they never choose a theme, so `System` is what they test), above all `dg-83`, `dg-96` and `dg-98b`, which read the name of the animation of a tile just added; and the scenarios that count reads and writes of the storage (`dg-67`, `dg-68`, `dg-90`, `dg-95`, `dg-101`), which count by key and see no write at a load without a choice. No expectation is weakened: a changed one is replaced by the number of this spec.

## Review focus

- **Scenarios and states:** the order of the three voices (the copy, the event of another tab, the synced value); the line that goes without a word; a choice made in the half second before the tab is closed.
- **Visual and layout:** rows with an edge above a list with a fill, in one card; the page that changes behind the backdrop while the person looks at the card; the height of the window at 1280×600.
- **Accessibility and texts:** arrows that change the whole page at each press, and a held one that does not; `System` without an explanation; the words of the line for a person who has one device.

## Accepted exceptions

- **A new device draws its first page in the system theme**, until Chrome Sync brings the choice.
- **After a choice on another device a new tab changes its theme once**, right after the first drawing: the copy is of this computer and is older. The next tab starts right.
- **What Chrome shows before the first drawing of the page** (the empty tab, its toolbar) follows Chrome's own theme.
- **The line under the rows makes the card 27 px higher**, and the card is centred, so the rows move up by about 13 px when it appears.
- **With no Chrome Sync at all** (the person is not signed in) nothing fails: `chrome.storage.sync` then keeps the value on this device, and no line is shown.
- **The line is not repeated outside the window.** A person who closed it at once does not learn that the saving failed; the theme works, and the saving repeats.
- **Forced colors hide the choice** (R6); the rows work and are stored.
- **The accent stays yellow in both themes**, as today.

## Non-goals

- A theme by the time of the day, more themes, a choice of the accent or of the wallpaper.
- The choice in the first-run wizard (R5), a shortcut key, a tile that switches the theme.
- A preview of a tile in both themes: idea 12. The attribute of decision 6 makes it easier, nothing here prepares it.
- A listener of `chrome.storage`; a theme that changes on another device while its tab is in view.
- New colours: both themes keep their values.
- New pictures for the store: the default look does not change.
