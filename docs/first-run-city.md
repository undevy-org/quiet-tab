# First run and city: one city picker in three places, starter links as tiles

## Status

`implemented` 2026-12-27 (run №86)

> **Amended by `docs/wide-windows.md`** (run 91): in the wide look the stepper stands in the right head row, and the left column shows a preview of the grid that `Finish` makes.
> **Amended by `docs/weather-window.md`** (run 88): decision 7: the words of the line about the city stay, its place in `Edit weather` is under `Save`, in the middle.
> **Amended by `docs/movable-windows.md`** (run 90): the city window can be moved aside, and the settings with their step `City`: one more stop, `Move window`, before the cross ("Controls", AS-FRC-24). The first run does not move.

Run №86 (`first-run-city`), idea 19. The first run, the city window and a new section `City` of the settings get the look accepted on 2026-12-26. The city is chosen by one and the same block in all three.

No question to Kier is open: Q-63 and Q-64 of this run and Q-58, Q-59, Q-60 of `docs/window-shell.md` were answered on 2026-12-26 (K6 to K9).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or meta version is added or changed.

Its base is `main` `6bdf1b6`, with runs №85 (`window-shell`) and №84 (`bookmarks-import`) in it: the spec stands on the shell of `docs/window-shell.md` and is compared here with that text and with the code, `src/windowShell.js` and `src/windows.css`.

Amends:
- `docs/city-suggestion-list.md`: the list no longer pops up over the window and has no docked form (its decision 3); the choice of a suggestion saves in two of the three places. The combobox and the listbox, the arrows and the Tab order (its decisions 1 and 2) stay.
- `docs/onboarding-wizard.md`, `docs/onboarding-starter-rows.md`, `docs/starter-rows-polish.md`, `docs/starter-rows-icon-chip.md`: the look of both steps; rows with checkboxes become tiles. The table of links, the three that are marked at first, `Finish` and its errors stay.
- `docs/use-my-location.md`, `docs/city-modal-focus-copy.md`: the sentence with the link `use your location` becomes the row `Use my location`.
- `docs/modal-overlay-design.md`, `docs/city-modal-low-window.md`, `docs/dialog-threshold-jump.md`, `docs/docked-list-focus-ring.md`, `docs/city-error-ux.md`, `docs/title-group-spacing.md`: what they say about the geometry of the city window and of the first run ends; the shell decides it.
- `docs/new-device-onboarding.md` decision 3: the line about Chrome Sync stands under the block and is no longer hidden in a low window (K8). That document and `docs/title-group-spacing.md` decision 4 are corrected together with this spec.
- `docs/window-shell.md`: decisions 1 and 2, the first screen of the settings gets a fourth section with its step, and `Backup and import` takes the whole width; AS-WSH-23 ends for the city window, the first run and `Edit weather`.
- `docs/wizard-trap-add-dblclick.md` decision 1 and AS-WTA-01: in the locked state `Back` is disabled, so the circle of Tab is the group of the tiles and `Finish`. The group stays a stop, as there.
- `docs/visual-language-moments.md` decision 4 and M4: the strip of steps, `Continue` and `Finish` are no longer yellow (accepted with the frames, K1).
- `docs/tile-text-options.md`: the row `City` of `Edit weather` becomes a line of text.

Related: `docs/network-error.md`, `docs/weather-reliability.md`, `docs/onboarding-wizard-polish.md`, `docs/post-onboarding-grid.md`; code: `src/newtab.js`, `src/weatherUiState.js`, `src/weatherService.js`, `src/weatherApi.js`, `src/cityLocation.js`, `src/onboardingWizard.js`, `src/onboardingStarters.js`.

Visual reference: private notes, `superpowers/mockups/2026-12-26-onboarding-redesign/` (`future/png`, 48 frames) and `superpowers/mockups/2026-12-26-settings-redesign/design-language.md`. Frame names in this text are those files. `WCity` is obsolete. Where a picture and this text differ, this text is right.

## Problem

The city is chosen in a form that fills a field, opens a list over the window and then waits for `Save`. The first run looks like no other window of the product: yellow buttons, a sentence with a link inside, a list with checkboxes. And the city, which is one for all weather tiles, is changed from the window of a single tile.

## Kier's decisions

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-26 | Reuse what is decided already and bring the windows to the common language (translated). The whole set of frames `future/` is accepted. | everything |
| K2 | 2026-12-26 | Starter links: "B, the grid" (translated): tiles, four in a row, on the picture of a grid; the tiles themselves are the switches. | decision 8 |
| K3 | 2026-12-26 | The city is not changed from `Edit weather` any more, only in the settings. The city window stays at the tile `Set a city`. | decisions 5, 7 |
| K4 | 2026-12-26 | A window without the row `City` in `Edit weather` is not released before `City` is in the settings. | decision 7: both come in this run |
| K5 | 2026-12-26 | The author of a spec decides the texts and does not ask about them. | "Texts" |
| K6 | 2026-12-26 | Q-63: a window closed while a picked city is being saved closes at once, the saving goes on, and its result is a message on the grid. | decision 6 |
| K7 | 2026-12-26 | Q-64: Escape and a press beside the window work as `Continue` when a city is marked. | decision 8 |
| K8 | 2026-12-26 | The line about Chrome Sync is always there and scrolls with the content. This replaces his decision of 2026-12-24 to hide it in a low window. | decision 8 |
| K9 | 2026-12-26 | The rules of the shell (Q-58, Q-59, Q-60): Escape inside a section goes one level back; the top edge of a window stays, and the window moves up only when there is no room below; a step fades in. | decisions 3, 10 |

K6 to K9 are answers to the recommended variants: "everything by the recommendations" (translated).

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. Enter in the field takes the first suggestion, but only from a list that belongs to the typed text. Otherwise it searches at once and picks nothing. Cost: a fast typist presses Enter twice.
- R2. Escape clears the typed text together with the list, as one level; the next one leaves. Cost: a few typed letters are lost.
- R3. A found position counts as picked: in the window and in the settings it is saved at once, in the first run it is marked. Cost: a wrong city is saved without a question, and is changed by another pick.
- R4. After a pick in the first run the focus goes to `Continue`. Cost: a person who wants another city goes back with Shift+Tab.
- R5. The row of the chosen city is a line of text, not a button. Cost: a press on it does nothing, and somebody may try.
- R6. A city cannot be removed, only replaced, as today. Cost: a person who wants no weather hides the tiles.
- R7. With the font of the browser enlarged the starter tiles stand three or two in a row instead of four. K2 is kept at the usual font at every width. Cost: a longer window for these people.

## Terms

- **The block**: the city picker, the same in the three places.
- **The first run**: the window with two steps on a grid that nobody has set up ("the wizard" in the code and in the older specs).
- **The city window**: the window opened by the tile `Set a city`.
- **To mark** a city: to show it as the chosen one without saving. **To pick**: to press a suggestion or find a position.
- **The shell**: the frame of the windows, built by run №85.

## Decisions

1. **The block (K1).** From top to bottom:
   - the row of the chosen city, if there is one: the name, the country under it, a check at the end. A group of its own, named `Your city`, not a button (R5);
   - the field: a magnifier, the placeholder `Search for a city`, and a clear button while there is text. It is always empty when the block opens: the chosen city stands above it;
   - **the place under the field**, which holds one of these: the row `Use my location` with a pin at its end, where the ring stands during the search, while the field is empty; the suggestions; or one line of text (`Searching…`, nothing found, no connection). From the first letter until there is something to show it is empty and keeps the height of one row, so that what is under it does not jump. A line has its own height, which is lower than a row (the frames `S1Typing` and `S1NotFound`). The suggestions are a part of the window now, not a popover, so they stay when the focus goes elsewhere or something beside them is pressed; a pick, clear, Escape, a text of one character and the answer for another text take them away;
   - an error of an act (saving, the position), under everything else in the block.

   Nothing opens over the window.

2. **Searching.** As today: from two characters, 250 ms after the last key, six suggestions at most, a late answer is dropped.
   - A suggestion has two lines: the name, and `region, country` under it. A region equal to the name and an empty part are left out.
   - While a new answer is awaited, the old suggestions stay. `Searching…` is shown only when there are none, and only after 200 ms.
   - Nothing found: `City "Qwz" was not found`. No connection, a slow or a broken service: the texts of `src/weatherApi.js`. Today both cases show nothing. The next key takes the line away; Enter searches again.
   - A search that has no answer after 15 s, the time a saving has, is ended and counts as a slow service: `The request took too long. Check your connection and try again.` It takes the place of the old suggestions too, and Enter searches again.
   - `Searching…` is muted. Nothing found and no connection have the color of an error, as on the accepted frames (`S1NotFound`, `S1Offline`), but are told politely (decision 11).
   - One character starts no search by itself and takes the old suggestions away; Enter does search (cities named with one sign exist).
   - Clearing the field, by the button or by hand, brings `Use my location` back.

3. **The keyboard and the roles** are those of `docs/city-suggestion-list.md`: a combobox, a listbox `City suggestions`, options that are not Tab stops. Down from the field goes into the list, Up from the first option returns, Enter or Space picks. New:
   - Enter in the field, by R1. Without text it does nothing; in the first run with a marked city it presses `Continue`.
   - Escape, by R2, from anywhere in the window; the focus goes to the field. Only after that does Escape do what it does in the window: one level back in the settings (K9), closing in the city window, decision 8 in the first run. A found position that stands alone under the empty field is a list too: Escape takes it away and `Use my location` is back. While this block saves its own pick or looks up a position, there is no such level (a block opened again during a saving that goes on without it has the level as usual): Escape does at once what it does in the window, whatever is in the field (decision 6), and during `Saving…` of the first run it does nothing.
   - A held key picks nothing and saves nothing (`event.repeat`).
   - A double click on a suggestion or on `Use my location` is one press. Its second half does nothing on what has come to that place meanwhile: the shell counts every press on a row, so the block drops this one itself.

4. **A position (R3).** The row `Use my location` asks the browser once per press. While it runs, the row says `Finding your location…` with a ring, keeps the focus, and the field waits. Everything that leaves the window or the step works and drops the lookup; `Skip` too.
   - A refusal puts the error under the row, and the focus stays on the row. The texts are those of `src/cityLocation.js`.
   - The found city takes the place of the row as a single suggestion and is picked at once. If the row had the focus, the suggestion has it, also while it is saved and after a saving that failed: Enter or a press tries again, Escape brings `Use my location` back and puts the focus into the field. After a success the focus is where the place of the block puts it.
   - The person may take long to answer the browser: the lookup of the city has its own time, counted from the position and not from the press.

5. **Where a pick is saved.**

   | | First run | City window | Settings, `City` |
   |---|---|---|---|
   | A pick | marks the city | saves it | saves it |
   | Saved by | `Continue` | the pick | the pick |
   | Order | the city, then the forecast | the forecast, then the city | the forecast, then the city |
   | After it | step 2 | the window closes, the message `City set to Berlin, Germany` on the grid | the window stays, the city stands in the row, the line under the block says so |
   | A failure | the step stays with the mark | the window stays with the suggestions | the same |

   The orders and the wait of 15 s are today's; what the first run does when the forecast fails or does not come is in decision 8. The marked city of the first run is written nowhere before `Continue`.

6. **While a picked city is being saved** in the city window and in the settings, the picked suggestion shows a ring, the others are dimmed, the field waits. A second press does nothing. No control loses the focus: nothing in the block is natively `disabled`, the field becomes read-only, the rows and the clear button `aria-disabled`; the clear button does nothing. The wait cursor follows the shell (its rule 5): here the saving does not hold the window, so it stands over the row that works, and the other controls keep theirs. The same holds for `Use my location` during a lookup.
   - **Leaving is allowed (K6).** The cross, the arrow back, Escape and the backdrop work at once, and the saving goes on. Its result is a message on the grid: `City set to Berlin, Germany`, or that it failed: `Couldn't change the city to Berlin.` and what to do. `Check your connection and try again.` stands only after a service that was not reached or did not answer in time; after a storage that refuses and any other failure it is `Try again in a moment.` After a failure the old city is untouched. The grid shows no message under an open window (`docs/layers-low-window.md` decision 1), so a result that comes while another window or another step is open is shown once it is closed; a success that the open step or the section `City` shows already is not repeated. A success that is shown late is only seen: it has been told at the moment of the saving (decision 11).
   - **The grid has one line for messages.** The result of a saving never takes the place of a message that stands there (the summary of an import, a reset, the ones with `Reload`). A failure waits until the line is free, and then has its own time; the message of the act that closed the window (an import) stands first, and the failure comes after it; a success is not shown then, it has been told and the tiles show it. A new pick and a grid file with a city that replaces the grid drop a failure that waits. A message that comes after the failure replaces it, as any other today.
   - The block opened again meanwhile shows the stored city, and is ready for a pick. A new pick replaces the one that runs: that one saves nothing and says nothing. If the old saving fails meanwhile, the open block says nothing of it: the message comes on the grid, after the window is closed. If the block is open when the saving ends, its row changes too.
   - `Replace my grid` from a grid file that has a city, done while a saving runs, is the later act: the city of the file stays, and the saving writes nothing and says nothing, whatever ends first. Only a write of the file that succeeded does this: after one that failed the saving ends as usual. A file without a city, `Add missing links` and a file of bookmarks change no city, as today, and the saving goes on.
   - Closing the tab drops the saving, as today.
   - A failure with the window open puts the error under the suggestions; they stay, and the same press tries again.
   - **The city that is stored already** (the same latitude and longitude, as in `docs/city-modal-focus-copy.md` decision 2) is not written again and no forecast is asked for to save it: the window closes; in the settings the field is emptied; the first run goes on. A saving that runs is replaced by this pick too. What is stored is read at the moment of the pick, in the first run at `Continue`, and is not taken from what the tab shows: another tab may have changed the city. If the picked city is the stored one and this tab showed another, the tab takes it: the row, the section and the tiles show it, the end is that of a saved city, with `City set to Berlin, Germany`, and its weather loads as for any stored city. If the picked city is the one this tab showed and another is stored, it is saved as any other pick. A city that cannot be read counts as another one. This reading belongs to the pick: an open window still reads nothing by itself.

7. **The three places.**
   - **The city window** (K3) opens from the tile `Set a city`, has the title `City` and the cross, and no buttons. The focus is in the field. After a save the focus is on the weather tile that took the place of `Set a city`, or on `Edit grid` when no tile did (the metric was hidden meanwhile); after closing without one, on `Set a city`. After a close from the keyboard the tooltip of the tile shows once, as before (`docs/typography-copy.md` decision 6).
   - **Settings.** The first screen has four sections: `Appearance` and `City` side by side, `Backup and import` and `About` as wide as the window. The value of `City` is the name of the city, or `Not chosen`; a long name wraps and the tile grows. Where the shell has no room for two tiles side by side (a narrow page, a large font), all four stand one under another. Its step has the block and a line under it, which tells what the choice does (see "Texts"). The line is hidden while there is text in the field, while something runs, and next to an error. After a save the focus is in the empty field.
   - **`Edit weather`** loses the row `City` and the way to the city window; that window no longer stands over another one. In place of the row a muted line says `Weather for Berlin. Change the city in Settings.` It names the city this tab knows, by its name alone, without the country (the row of today adds it), and changes when this tab learns of another one. No new reading of the storage is added for it. A city chosen in another tab comes with a reload, or with a refresh of the forecast that is due (an error, an old forecast, 30 minutes) when the tab is returned to; such a refresh changes the line of an open window too. The rest of `Edit weather` is idea 20.
   - Wherever the city cannot be read or stored, the block behaves as the form does today: it shows no chosen city, and a pick that cannot be written says `Couldn't save your city. Try again in a moment.`

8. **The first run.** A shell without a cross, with a stepper of two marks over the title. The focus is not taken when it opens: the address bar keeps it. Step 2 is a deeper step of the shell: it opens with the focus on the first tile, and `Back` returns it to the control that had it on step 1, or to the field when none had it (step 1 was left by Escape or by the backdrop). For the second case the block opens step 2 with `from: null` when the focus is outside the window (S13).
   - **Step 1**, `Where should we show weather?`: the block, the line about Chrome Sync (at every height of the window, K8), `Skip` and `Continue`. `Continue` is disabled until a city is marked. A stored city is marked from the start, and `Continue` with it goes on without a request.
   - A pick empties the field, shows the city in the row and puts the focus on `Continue` (R4), unless the person has moved it meanwhile.
   - `Continue` says `Saving…` while it works, from 200 ms on, as every working button of the shell, and at the same moment the check in the row of the chosen city becomes a ring (the frame `S1Saving`); from the first moment nothing can be pressed, Escape included, also with text in the field, and the only thing that closes the window is a grid from Chrome Sync, as today. This saving holds the window, so the wait cursor stands over the whole of it, as over `Replacing…` in the settings. `Skip` is told as disabled from the first moment, as `Back` and the tiles are during `Adding…`. A press beside the window meanwhile does not take the focus either. After a failure the mark with its check, `Skip` and `Continue` are back, and the error stands under the block.
   - The city is written before its forecast is asked for, so there are three ends that are not a success, all as today. **The storage refuses:** the step stays, nothing is stored, `Couldn't save your city. Try again in a moment.` **The forecast fails:** the city is stored, step 2 opens, and the weather tiles show the failure later. **Nothing has come after 15 s:** the step stays with `The request took too long. Check your connection and try again.` The city may be stored by then, so the text says nothing about it. `Continue` tries again, or just goes on when the city turns out to be stored (decision 6); `Skip` goes on, and a city that was stored stays.
   - `Skip` goes on and saves nothing. After `Back` the mark and the typed text are still there (rule 1 of the shell); a search or a lookup that was running is dropped, and its line with it.
   - **Escape and the backdrop** (step 1) press `Continue` when a city is marked and `Skip` when none is (K7).
   - **Step 2**, `Add starter links`: the tiles (decision 9), `Back` and `Finish` at the bottom, no arrow in the head. Escape and the backdrop press `Finish`, as today. `Finish` works with no tile marked. It says `Adding…`, in the same way, with the same cursor.
   - The main buttons are dark. Yellow leaves the first run.
   - Everything `docs/new-device-onboarding.md` says about a grid that arrives holds on both steps, also in the middle of a search, a lookup and a save.

9. **The starter tiles (K2)** are native checkboxes, the whole tile being the target. Eight tiles stand on a ground with the look of the stage of the shell, four in a row, 92 px high, with the icon of the site (30 px, the letter when there is none) and the name, 12 px (the frames have 11, which is no size of the system). In the dark theme the icon of a marked tile keeps the quiet ring of `docs/favicon-outline.md`; the others have none.
   - Marked: the white ground of a tile, an edge of 2 px in the text color, a round check on the corner. Not marked: a dashed edge, a muted name. Under the pointer the dashed edge gets the text color.
   - The state is told by the ground, the edge and the check, never by color alone.
   - Quick presses on several tiles all count.
   - In a window up to 360 px wide the names are 10 px; four still stand in a row (K2). With an enlarged font three or two do (R7).
   - **Locked** (the links are written, the mark of the finished first run is not): the tiles are dimmed and natively disabled, so none of them is a stop of Tab. The group `Starter links` is one instead, and the arrows scroll the window from it (`docs/wizard-trap-add-dblclick.md` decision 1). `Back` is disabled, as on the frame `S2Locked`; today it works. The error says `Couldn't save setup. Try again.`, the focus is on `Finish`.

10. **Low windows and the place of the window** are the shell's (its rules 6 and 7). The head and the buttons stay and the middle scrolls; where less than 7.5rem (120 px at the usual font size) would be left for the middle, the whole window scrolls. The top edge stays while the list grows and shrinks (K9), as long as the bottom has 16 px left; else the window moves up by exactly what is missing. A tile, or the field, that an edge of what scrolls cuts is scrolled into view, whole, by the click on its visible part (a tile also by Space), after the act and never while the button is held (`docs/small-defects.md` decision 1). Within a step the window never comes down again: after a shorter list, an emptied field or a mark it stays where it is, and only a list that needs more room moves it further up. The place is worked out anew when the step changes, in or back, and when the page is resized; a control with the focus that was in view before the resize is in view after it. Three things are the block's: when suggestions appear and the first of them is not whole in view, the field is scrolled to the top of what scrolls; when a city is marked or saved and the window stays, its row is scrolled into view, as far as the control with the focus stays whole; an error of an act is scrolled into view, whole. The shell brings its line into view only as far as the control with the focus stays whole; under a long list in a low window that is not enough, and there the block scrolls on, to the error. A line of a search never scrolls anything; where the lower line lets the middle stop scrolling, the shell takes away the line under the head, and the block moves up by 4 px with it.

11. **What a screen reader hears.** The outcome of a search is polite, because it comes while the person types: `Searching…`, the number of suggestions, nothing found, no connection. An error of an act is an alert. A city saved in the city window or in the settings is told politely and exactly once, as `City set to Berlin, Germany`, by a hidden line at the moment it is saved, whichever window is open or closed by then. The line is inside the open window, because what is outside of a modal window may not be read; with no window open it is the one of the page. So a pick in the city window is told by the page, after the window has closed. The message on the grid with the same text is for the eyes only. The place of these messages is an alert today; with this text it is neither an alert nor a live region, also when the message comes later, after another window is closed. The message of a failure stays an alert, at the moment it is shown. The visible line under the block (`Weather tiles now show Berlin.`) and the section `City` are not live regions. `Finding your location…` is told politely when the lookup starts, and `Saving…` in the city window and in the settings when a saving lasts longer than 200 ms and the block is still open; a quicker one is told by its end only. A mark in the first run is told as `Berlin, Germany, chosen`. The step is told by the stepper, `Step 1 of 2`.

12. **What goes away in the code**: the popover of the list and its placement, the description with the link, the stacking of the city window over `Edit weather`, the own scrolling of the wizard, the yellow of its buttons, the rows with checkboxes. `setCity` and `geocodeCity` have no caller left (every city comes from a suggestion or a position) and go with them.

## What this needs from the shell

The mechanics are those of `docs/window-shell.md`; this spec invents none. Each row is compared with the code of `main` `6bdf1b6`; №84 changed one line of the shell, the role of its head.

| # | Needed | For | In the shell on `main` |
|---|---|---|---|
| S1 | A shell without a cross, with a node over the title | decision 8 | yes: `close: false`, `above`. The shell gives that node no distances: they are this run's own ("Distances") |
| S2 | An inner step without the arrow; `shell.back()` still works | step 2 | yes: `back: false` |
| S3 | A row that is dimmed and cannot be pressed but keeps the focus | decisions 4, 6 | yes: `aria-disabled` on a `row` gives the look and keeps the focus. `row.set` does not change the text of a row, so the block builds `Use my location` itself (S4) |
| S4 | The classes of the row group and the row, to build a listbox of the same look | decisions 1, 3 | yes: `row-group`, `row`, `row__*`, and `data-active` for the row under the pointer or the arrows. A suggestion is a `button` with the role `option`: the shell guards the controls of a window by their tags |
| S5 | Quick presses on different tiles count | decision 9 | yes: rule 4. It holds for rows too, see decision 3 |
| S6 | Escape and the backdrop of the first run do not go through the shell | decision 8 | yes: a caller may handle Escape itself |
| S7 | A write that does not hold the window | decision 6 | yes: rule 5, `isBusy` and `aria-busy` of the card are up to the caller |
| S8 | A line that appears while the person types does not scroll the window, an error of an act does | decisions 10, 11 | yes: the error of an act is `fail`, with `lines` placed under the block. `fail` does not push out the control with the focus; the rest of the way to the error is the block's (decision 10). The line of a search stands in the place of the list and is the block's own |
| S9 | The top edge stays when the height changes | the field does not move while the list grows | yes: rule 7 (K9); a window that has moved up stays there until the step changes or the page is resized |
| S10 | A focused control and an error are never under the head or the buttons that stay | decision 10 | yes: AS-WSH-19. One exception, made by the block and not by the shell: in a low window an error of an act matters more, and the control with the focus may leave the view for it (decision 10) |
| S11 | A field with an icon and a clear button and no visible label: the accepted frames have none, and the title says `City` already | decision 1 | yes: `labelHidden`, `clear` |
| S12 | One more section, and `Backup and import` over the whole width | decision 7 | yes: `createSectionTiles`, `wide`, `setValue` |
| S13 | The first screen can open without taking the focus | decision 8 | yes: the hook `focus` returns `null`, at the first opening only; on the way back it names the field. The shell asks it on the way back only when the control remembered by `open` does not take the focus. By default that is `document.activeElement`: with the focus outside the window it is `body`, the hook is not asked and the focus stays on `body`. So step 2 is opened with `from`: the focused control if it is in the window, else `null` |
| S14 | The ring in a row that the block builds itself | decision 6 | yes: the class `ring` |
| S15 | The field is described by the block's own line, and an error does not take that away | decision 11 | yes: `describeBy`; the error of `fail` comes first, and after it the description is as before |

Everything needed is there. No window of this run has a `textarea` or a `select`, which the trap of Tab does not count today. No row of this run is a choice that opens a step, so `(Enter opens it)` of the shell is said nowhere here.

The run does not touch `src/windowShell.js`. In `src/windows.css` it brings back one rule, the pressed fill of a soft button, which run 85 lost. The rest is its own: the stepper, the block with its list, the starter tiles and their ground.

## Texts

Chosen by the author (K5). `Berlin` and `Qwz` are examples.

| Where | Text |
|---|---|
| the title of the city window, of the section and of its step | `City` |
| the value of the section without a city | `Not chosen` |
| the name of the row of the chosen city (hidden) | `Your city` |
| the field: the placeholder; its name; the clear button | `Search for a city`; `City`; `Clear city` |
| the row; while it works | `Use my location`; `Finding your location…` |
| while a search runs with nothing to show | `Searching…` |
| a saving that lasts, in the city window and in the settings (hidden) | `Saving…` |
| the number of suggestions (hidden) | `3 cities found`, `1 city found` |
| a mark in the first run (hidden) | `Berlin, Germany, chosen` |
| the message after a save | `City set to Berlin, Germany` |
| the message after a failure with the window closed: no connection, no answer in time | `Couldn't change the city to Berlin. Check your connection and try again.` |
| the same: the storage, any other failure | `Couldn't change the city to Berlin. Try again in a moment.` |
| both, when it is the first city | `Couldn't set the city to Berlin.` and the same end |
| a saved city, for a screen reader (hidden) | `City set to Berlin, Germany` |
| the first run, step 1 | `Where should we show weather?`, `Already use Quiet Tab? Your grid will appear when Chrome syncs it.`, `Skip`, `Continue`, `Saving…` |
| step 2 | `Add starter links`, `Keep the ones you want on your grid.`, `Back`, `Finish`, `Adding…` |
| `Edit weather` | `Weather for Berlin. Change the city in Settings.`; without a city `No city yet. Choose one in Settings.` |

The line under the block in the settings:

| When | Text |
|---|---|
| a city, and a weather tile on the grid | `Weather tiles show this city on all your devices.` |
| the city has just been changed here | `Weather tiles now show Berlin.` |
| no city | `Choose a city to see the weather tiles.` |
| no weather tile on the grid (also right after a change) | `There are no weather tiles on your grid. Add one to see this city's weather.` |
| neither | `There are no weather tiles on your grid. Choose a city and add one to see the weather.` |
| the grid cannot be read, or is newer | the first text, or the third without a city |

As they are today: `City "Qwz" was not found`; the texts of `src/weatherApi.js`; the reasons of `src/cityLocation.js` with the end `Enter a city or skip.` in the first run and `Search for a city instead.` in the other two; `Couldn't add links. Try again.`, `Couldn't save setup. Try again.`, `Too many links on your grid. Uncheck some starters.`, `Your grid is here, synced by Chrome.`; the names of the checkboxes, `Add ChatGPT to your grid`.

Gone: `Set a city` and `Change city` as titles, `Save` and `Cancel` of the city window, `Enter a city name`, both sentences with `use your location`, `Location found: …`.

## Controls

| Control | Name for a screen reader | Size | Focus |
|---|---|---|---|
| the field: a combobox | `City`; described by the error of an act, then by the line of the search, each while it stands | the field of the shell, 40 px high | as the shell |
| the clear button | `Clear city` | at least 24 × 24 | as the shell |
| a suggestion: an option | `Berlin, Land Berlin, Germany` | the whole row, from 48 px high | an outline of 2 px inside the row |
| `Use my location` | the text; described by the error of the position while it stands | a row of the shell | as the shell |
| the row of the chosen city | not a control; the group `Your city` | | none |
| a starter tile: a native checkbox | `Add ChatGPT to your grid` | the whole tile, 92 px high, at least 48 wide | an outline of 2 px, 3 px outside the tile |
| `Skip`, `Continue`, `Back`, `Finish` | the text | buttons of the shell | as the shell |
| the section `City` | `City`, then the value | a tile of the shell | as the shell |

The order of Tab is the order of the screen. City window: the cross, the field, then `Use my location` while the field is empty, or clear while there is text. Settings: the arrow back, the cross, then the same. Step 1: the field, one of these two, `Skip`, `Continue`. Step 2: the eight tiles, `Back`, `Finish`; locked: the group `Starter links`, `Finish`. A list never adds a stop, and nothing of the grid under the window is one. *(Amended by `docs/movable-windows.md`: in the city window and in the step `City` `Move window` is a stop before the cross, so the city window goes: `Move window`, the cross, the field; the settings: the arrow back, `Move window`, the cross.)*

The tiles are a group named `Starter links`. The stepper is an image named `Step 1 of 2`.

## Distances

Read from the accepted frames, in px at the usual font size (±0.5). The shell puts 12 between the parts of a screen, 20 from the title to the content and 16 over the buttons; where a frame has another number, the run's own styles give it.

| Between | px |
|---|---|
| the top of the card and the stepper; the two marks of the stepper; its height | 20; 6; 4 |
| the stepper and the title | 16 |
| the title and the first part of the block, or the stage | 20 |
| the title of step 2 and its line; that line and the ground of the tiles | 4; 20 |
| the parts of the block: the chosen city, the field, the place under it, the error of an act | 12 each |
| the block and the line under it (Chrome Sync; the line in the settings) | 12 |
| the last line, or the ground of the tiles, and the buttons; the ground and an error, the error and the buttons | 16; 12, 16 |
| the ground: its padding, the gap between the tiles | 12, 10; 8, 8 in a window up to 360 px wide |
| in a tile: the icon and the name | 6 |
| the check on the corner of a marked tile: its size, over the outer edge | 20, 4 |

While the middle scrolls (a low window), the first part and the last one keep the distances the shell gives there. A part that is empty takes no room and leaves no gap, but for the place under the field (decision 1).

## Contrast

The starter tiles, measured on the pixels of the finished step 2, the lowest value:

| What | Light | Light, more contrast | Dark | Dark, more contrast | Needed |
|---|---|---|---|---|---|
| the dashed edge of a tile that is not marked | 5.01 | 5.31 | 6.21 | 7.29 | 3 |
| its muted name | 4.98 | 5.79 | 5.74 | 7.33 | 4.5 |
| the edge of a marked tile | 14.15 | 16.45 | 13.00 | 16.60 | 3 |
| the check on its circle | 18.55 | 18.55 | 14.18 | 14.18 | 3 |

Everything else in the block has the colors of the parts of the shell, measured by run №85. Dimmed controls have no required contrast; the picked suggestion with its ring is not dimmed. In forced colors a marked tile has a solid edge and a check in `Highlight`, one that is not marked a dashed edge in `CanvasText`. If the shell changes a token, the numbers are measured again.

## Acceptance scenarios

All by `dg-121-first-run-city.mjs`. The services are answered by the test, never by the network. 1280×800 unless said otherwise. "A grid" has six links, the weather tiles and the city Tbilisi.

### AS-FRC-01 The first run, the main way
- Given: an empty profile
- When: the tab opens; the person types `Ber`, picks Berlin, presses `Continue`, then `Finish`
- Then: step 1 has the stepper, the question, the empty field, `Use my location`, the line about Chrome Sync, `Skip`, a disabled `Continue`, no cross and no list with an arrow; the address bar keeps the focus; after the pick the row says `Berlin`, `Germany`, the field is empty, nothing is stored yet, the focus is on `Continue`; after `Continue` the city is stored and step 2 is open with three tiles marked; at the end the grid has these three links and the weather of Berlin
- Verified by: E2E

### AS-FRC-02 The city window, the main way
- Given: a grid without a city
- When: the person presses `Set a city`, types `Ber`, picks Berlin
- Then: the title is `City`, there is a cross and no other button, the focus is in the field; one press saves: the picked suggestion has a ring, the window closes, the message is `City set to Berlin, Germany`, the focus is on the weather tile in the place of `Set a city`; after a reload the city is Berlin
- Verified by: E2E

### AS-FRC-03 Settings, the main way (K3)
- Given: a grid
- When: the person opens Settings and `City`, picks Berlin, goes back
- Then: the first screen has four sections, `City` says `Tbilisi`; the step has the row `Tbilisi`, `Georgia` and the line about all devices; after the pick the window stays, the row is `Berlin`, `Germany`, the field is empty and has the focus, the line is `Weather tiles now show Berlin.`; the tiles behind show Berlin; the section says `Berlin`; the focus is on it
- Verified by: E2E

### AS-FRC-04 Suggestions stand in the window
- Given: each of the three places
- When: `Ber` is typed, one letter is added, a text with fewer suggestions follows, the text is cleared; in the first run also where the first list makes the window move up, then a city is marked and step 2 is opened and left by `Back`
- Then: the suggestions take the place of `Use my location` and push down what is under them; nothing lies over the window; the field does not move while there are 16 px under the window, else it moves up by exactly what is missing (K9), and it does not come down with a shorter list, after the clearing or after the mark: the top edge stays at its pixel until the step changes, and after `Back` step 1 stands where its own height puts it; while the second answer is awaited the first suggestions stay; after the clearing `Use my location` is back and the focus is in the field
- Verified by: E2E

### AS-FRC-05 Nothing found, no connection
- Given: each of the three places; a service that finds nothing, one that is not reached, one that answers 500, one that does not answer for 15 s
- When: `Qwz` is typed; a letter is changed; Enter is pressed after the connection is back
- Then: `Searching…` only after 200 ms, then the text of the case under the field, in the color of an error; the search without an answer ends after 15 s with `The request took too long. Check your connection and try again.`, also with old suggestions in view; nothing is saved; the next key takes the text away; Enter finds the city. No text of the browser or of the code is shown
- Verified by: E2E

### AS-FRC-06 What a suggestion says
- Given: answers with two cities named Springfield in two states; a region equal to the name; no country; a name of 58 letters without a space
- When: the list is open at 1280 and at 320 px
- Then: the two differ in the second line; no part is repeated or empty; the long name wraps inside the row; the name of an option has all the parts
- Verified by: E2E, unit test for the parts

### AS-FRC-07 The keyboard in the block (R1, R2)
- Given: each of the three places
- When: Enter is pressed right after `Berl`, before an answer; again when the list is there; Down, Down, Up, Up; Enter on an option; Enter held; Escape with a list, then again; one sign and Enter
- Then: the first Enter searches at once and picks nothing; the second takes the first suggestion; the arrows go through the options and back to the field; a held Enter picks nothing more and does not press `Continue`; the first Escape empties the field and brings `Use my location` back, the second does what the window does
- Verified by: E2E

### AS-FRC-08 A position
- Given: each of the three places; the browser gives a position
- When: `Use my location` is pressed
- Then: one question to the browser and one lookup, with coordinates of two decimals; meanwhile the row says `Finding your location…` and keeps the focus; the found city is marked in the first run, saved at once in the other two, with the same end as a picked suggestion. While it is saved the focus is on it, not on the page; after a saving that failed Enter tries again, and Escape brings `Use my location` back. A position that comes after 10 s, and its city 7 s later, are taken as usual, without an error. Opening a window asks nothing
- Verified by: E2E

### AS-FRC-09 A position that fails
- Given: a refusal; no answer in time; a place without a city; no connection for the lookup
- When: `Use my location` is pressed, then the person types
- Then: the reason and the end that belongs to the place, under the row, as an alert; the focus is on the row; typing takes it away
- Verified by: E2E, unit test for the texts

### AS-FRC-10 Leaving during a lookup
- Given: a lookup that does not end, in each of the three places
- When: the cross, the arrow back, Escape, the backdrop or `Skip` is used; then the answer comes
- Then: it works at once; the late answer marks nothing, saves nothing, says nothing
- Verified by: E2E

### AS-FRC-11 Saving fails with the window open
- Given: the city window and the settings; a forecast that fails; one that comes after 16 s; a storage that refuses
- When: Berlin is picked, then picked again when all is well
- Then: the error is under the suggestions, as an alert; the stored city, the row and the tiles are the old ones; the late forecast writes and says nothing; the same press saves
- Verified by: E2E

### AS-FRC-12 Quick and repeated presses while saving
- Given: a slow forecast, the city window and the settings
- When: a suggestion is double-clicked; two suggestions are pressed one after the other; the field is typed into; its clear button is pressed
- Then: one attempt, for the first; nothing else is picked, no letter appears, the text and the suggestions stay, the focus stays where it was and never falls to the page; the cursor is `wait` over the pressed row and as before over the others
- Verified by: E2E

### AS-FRC-13 Closing while saving (K6)
- Given: a slow forecast; the city window, the step `City`, the first screen of the settings after the arrow back
- When: the window is closed by the cross or the backdrop, or left by one Escape with the typed text still in the field (in the settings one level back, K9); then the forecast comes, or fails, or does not come for 15 s, or the storage refuses
- Then: the window closes at once and the focus is where closing puts it; later the message on the grid is `City set to Berlin, Germany` and the tiles show it, or the message of the failure with the name of the city (`Couldn't change the city to Berlin.`; without a stored city `Couldn't set the city to Berlin.`) and the end that belongs to it (a refusal of the storage does not speak of the connection), and the old city stays; the focus is not moved, except from a `Set a city` that is gone. With the first screen of the settings still open: the section changes to `Berlin`, a failure is told when the settings are closed. A message that stands on the grid at that moment stays its time, and the failure comes after it
- Verified by: E2E

### AS-FRC-14 A new pick while an old one is being saved (K6)
- Given: Berlin is being saved, its window is closed
- When: the block is opened again and Bern is picked; separately the stored city, Tbilisi, is picked there; separately: the block is open and nothing is picked when Berlin is ready
- Then: only Bern is stored and told, whatever comes first; with Tbilisi nothing is written and nothing is said about Berlin; separately: the row changes to Berlin, and with a saving that fails the row stays, the block shows no error, and the message comes on the grid when the window is closed. With text typed into the block opened again the first Escape empties the field, the second closes the window
- Verified by: E2E

### AS-FRC-15 The city that is stored already
- Given: Tbilisi is stored
- When: Tbilisi is picked in the settings; in the first run `Continue` is pressed with the stored city
- Then: no request and no write; the settings empty the field; the first run goes on
- Verified by: E2E

### AS-FRC-16 The line under the block in the settings
- Given: the six cases of "Texts"
- When: the step is opened; a city is picked without a weather tile on the grid
- Then: the text of the case; a city is saved without a tile too, and the line does not say that tiles show it; the line is not there with text in the field, during an act and next to an error
- Verified by: E2E, unit test for the choice of the text

### AS-FRC-17 `Edit weather` (K3)
- Given: a grid; a grid without a city, in the edit mode
- When: a weather tile is edited; separately, with the window open, another tab changes the city and this one is returned to: with a forecast that is due, and with a fresh one; then the tab is reloaded
- Then: no row `City`, no way to the city window; the line with the name, or the one without a city. With a due forecast the line of the open window changes to the new city; with a fresh one it stays, no request is made, and the new city is there after the reload; the other settings of the tile work and are saved as before
- Verified by: E2E

### AS-FRC-18 `Continue` fails or takes long
- Given: a marked city; separately a storage that refuses, a forecast that fails, a forecast that does not come
- When: `Continue` is pressed; Escape, the backdrop, `Skip` and a suggestion of a list typed after the mark are pressed meanwhile
- Then: `Saving…` and the ring in the row of the city from 200 ms on, with quick answers never; nothing else works from the start, the focus stays on its control, and the cursor is `wait` over the whole window. The storage refuses: the step, the mark with its check and the focus stay, nothing is stored, `Couldn't save your city. Try again in a moment.` The forecast fails: the city is stored and step 2 opens. The forecast does not come: after 15 s step 1 is still there with the mark and `The request took too long. Check your connection and try again.`, the city is stored, and a late answer changes nothing; then `Continue` opens step 2 without a second write, and separately `Skip` opens it and the city is still stored after `Finish`
- Verified by: E2E

### AS-FRC-19 Leaving step 1 (K7)
- Given: step 1 with and without a marked city; with text in the field
- When: Escape, held Escape, the backdrop at once after opening and later, `Skip`
- Then: with a mark Escape and the backdrop save the city and go on, without one they go on; text in the field takes the first Escape; a held key makes one step; the backdrop does nothing for the first 300 ms; `Skip` saves nothing, and after `Back` the mark and the text are still there, with the focus on `Skip`; after Escape or the backdrop with the focus outside the window, `Back` puts it into the field
- Verified by: E2E

### AS-FRC-20 The starter tiles (K2)
- Given: step 2
- When: tiles are pressed one after another at the speed of a double click, by the pointer and by Space; `Back`, then on again
- Then: every press counts; three are marked at first; the marks are kept over `Back`; the grid has the links that were marked, in the order and the place of `docs/post-onboarding-grid.md`. None marked: `Finish` works. All eight: eight links
- Verified by: E2E

### AS-FRC-21 `Finish` fails
- Given: a write that fails once; a mark of the finished first run that fails once
- When: `Finish` is pressed, then again
- Then: first `Couldn't add links. Try again.` with the marks kept; separately the locked state of decision 9 with `Couldn't save setup. Try again.`, and the second press closes the window. No link is there twice
- Verified by: E2E

### AS-FRC-22 A grid arrives from Chrome Sync
- Given: the first run on step 1 with a list, during a lookup, during `Saving…`, and on step 2
- When: a grid with links arrives
- Then: the window closes, the message is `Your grid is here, synced by Chrome.`, the city that came with the grid stays, nothing that was running writes
- Verified by: E2E

### AS-FRC-23 Double clicks between the steps
- Given: the first run and the settings
- When: `Skip`, `Continue`, `Back` and the section `City` are double-clicked; a suggestion is double-clicked in each of the three places, with a quick and with a slow forecast
- Then: the second click presses nothing on the next step, nothing on the grid and not the backdrop; after a suggestion it does not press `Use my location`, `Skip` or `Continue`, which have come to its place
- Verified by: E2E

### AS-FRC-24 The full circle of Tab
- Given: the city window, the step `City`, step 1 with `Continue` disabled and enabled, step 2, step 2 locked, also at 320×256; each with an open list where there is one
- When: a full circle of Tab and of Shift+Tab from the first and from the last stop
- Then: the stops are those of "Controls" *(Amended by `docs/movable-windows.md`: with `Move window` in the city window and in the step `City`)*, in this order, both ways; the focus never leaves the window; the outline is whole and not under the head or the buttons; locked, the stops are the group and `Finish`, and the arrows scroll from the group in the low window
- Verified by: E2E

### AS-FRC-25 Screen reader
- Given: the three places in the states idle, list, marked, saving, error; step 2
- When: the accessibility tree and the live regions are read
- Then: names, roles and descriptions as in "Controls"; the outcome of a search is told once and politely, a saved city as in AS-FRC-32, an error of an act once as an alert; the ring and the icons are hidden; `aria-expanded` is true only with a list
- Verified by: E2E

### AS-FRC-26 Narrow windows, distances
- Given: 500×800, 360×640, 320×640
- When: each state of AS-FRC-25 is open; the same states at 1280×800
- Then: at 1280×800, and in the narrow windows where nothing scrolls, the distances are those of "Distances"; nothing is cut and nothing scrolls sideways; the starter tiles are four in a row and every name is on one line; in the settings the four sections stand as at 1280 px at 500, and one under another at 360 and 320
- Verified by: E2E

### AS-FRC-27 Low windows
- Given: 1280×600, 1280×420, 1280×320, 320×480, 320×256, 360×280, 360×368; 360×552 with a font of 24 px
- When: a list of six appears; the arrows go to the last one; an error of an act appears; step 2 is open; the page gets lower while the field has the focus
- Then: the head and the buttons stay, or the whole window scrolls where less than 7.5rem is left for the middle; the field and at least the first suggestion are in view when the list appears; the option with the focus is whole in view while the arrows move; after a pick with which the window stays, the row of the chosen city is whole in view, where it and the control with the focus fit together; the error is whole in view when it appears: where it and the control with the focus fit together, both are whole in view, and where they do not, the error is; the field that was in view stays in view on the lower page; a line of a search scrolls nothing, and the field moves by 4 px at most; the line about Chrome Sync is there at every size (K8), and it and every tile can be reached by scrolling
- Verified by: E2E

### AS-FRC-28 A large font
- Given: the font of the browser at 20 and 24 px, at 1280 and at 320 px
- When: the three places and step 2 are open
- Then: nothing is cut, the placeholder of the field included; the starter tiles are three in a row at 1280 and two at 320 with 24 px, and no name leaves its tile (R7); the four sections of the settings stand one under another
- Verified by: E2E

### AS-FRC-29 Themes, contrast, forced colors, reduced motion
- Given: both themes, `prefers-contrast: more`, forced colors, reduced motion
- When: the states of AS-FRC-25 and the tiles marked, not marked, under the pointer, with the focus, locked
- Then: the numbers of "Contrast"; in forced colors the states differ; no yellow in the first run; the ring does not turn with reduced motion
- Verified by: E2E

### AS-FRC-30 Two tabs
- Given: the city window or the step `City` open in one tab
- When: another tab changes the city, then this one picks (a) a third city, (b) the city it still shows, (c) the city the other tab has stored; the same (b) and (c) by `Continue` in the first run; separately: this tab is returned to without a pick
- Then: the city picked last is stored and shown in every case. (a) and (b) are saved as usual; in (c) nothing is written, the row, the section and the tiles change to that city, and in the city window and the settings `City set to …` is told once. After the return nothing is read for the block, and it does not lose the typed text
- Verified by: E2E

### AS-FRC-31 The package
- Given: the package
- When: it is built
- Then: no new permission, no new host, one file more than `main` before this run, at most 400,000 bytes; `geocodeCity`, `setCity` and the classes of the old form are not in it
- Verified by: unit tests

### AS-FRC-32 A saved city is told once
- Given: a grid with weather tiles, and one without; every text that comes into a live region is recorded
- When: a city is picked in the settings; a found position is saved there; the arrow back is pressed during a slow saving, which then ends on the first screen; the settings are closed during a slow saving; a city is picked in the city window; the city window is closed during a slow saving, `Add link` is open when it ends and is closed after it; the same with a saving that fails; separately, in the first run, a position is looked up and a city is picked
- Then: each time `City set to Berlin, Germany` is told exactly once and politely, by a line that is inside the open window when one is open, also when the settings or `Add link` are closed after it; the message on the grid with this text is no alert and no live region; a failure is told once, as an alert, when its message is shown; a lookup is told as `Finding your location…`, a saving that lasts longer than 200 ms with the block open as `Saving…`, a mark in the first run as `Berlin, Germany, chosen`, each once and politely; the line under the block and the section `City` change without being told
- Verified by: E2E

### AS-FRC-33 A grid that cannot be read or is newer
- Given: the page with an unreadable grid, and the page with a grid of a newer version; `?settings`; no city, and Tbilisi; separately a new profile opened by `?settings`, where bookmarks were imported
- When: the step `City` is opened and Berlin is picked; separately the storage refuses
- Then: the row, the empty field and the line are those of "Texts"; Berlin is stored under the key of the city, and no key of the grid is written or removed; the section says `Berlin`; the page keeps its message about the grid. In the new profile `City` says `Not chosen` also after the import, the pick stores Berlin, and the first run does not open. A refusal says `Couldn't save your city. Try again in a moment.` and the old city stays
- Verified by: E2E

### AS-FRC-34 `Replace my grid` from a file while a city is being saved
- Given: a grid with Tbilisi; Berlin is being saved, its window is closed; a file with the city Bern, and one without a city; a write of the file that fails
- When: the file is imported with `Replace my grid`, and the forecast of Berlin comes before the write of the file, or after it
- Then: with Bern in the file Bern is stored and shown in both orders, and nothing is told about Berlin after the import; without a city in the file Berlin is stored and told once, and the grid shows the summary of the import; if the saving fails, its message comes when the summary has gone. After a write of the file that failed Berlin is stored as usual
- Verified by: E2E

## Affected earlier scenarios

Found by a search for the selectors on `main` `6bdf1b6` (74 files), by the names of the helpers of the first run and by the texts (two more: `14-modal-upgrade`, `dg-107`); none was run for this list. Run №87 changes some of these too.

| Scenario | What happens |
|---|---|
| `13-city-modal`, `15-city-modal-layout`, `dg-45`, `dg-47`, `dg-48`, `dg-49`, `dg-52`, `dg-53`, `dg-84`, `dg-85` | they check the geometry of the popover, `Save` and `Cancel`, the stacking over `Edit weather`. What still holds is in AS-FRC-04 to 15, 24 to 28. Retired, after every check has been matched with a new one or named as gone |
| `dg-58` | the groups of the city window and of the first run go, matched in the same way; those of the link windows and of the confirms stay |
| `dg-73`, `dg-75`, `dg-76` | the rows with checkboxes. Retired in the same way: AS-FRC-20, 21, 26 to 29 |
| `dg-60`, `dg-62`, `dg-82` | the behavior of the first run and of a position holds, the look and the selectors change. Rewritten |
| `dg-29` | the row `City` goes: AS-FRC-17. The rest stays |
| `dg-120` (run №85) | AS-WSH-01, 03, 04 and 19: four sections, `Backup and import` over the whole width; AS-WSH-02, 08 and 18 walk through the sections, `City` too. AS-WSH-23: the city window, also over `Edit weather`, both steps of the first run and `Edit weather` leave the comparison with the old look; the premise about the windows with a control under a double click becomes the exact list of their names: `Add link`, `Edit link` (until run №87) and `Size for all` |
| `dg-105`, `dg-111`, `dg-115` | the stops of the settings are the cross and four sections, two of them wide; `dg-105` also opens the city window by its old field |
| `dg-118` | g20: the comparison of `Finish` with `main` goes, the button is new; the rest has new steps and the same expectations |
| `dg-122` (run №87), if it is on `main` first | nothing: its comparison of `Edit weather` with the old look is skipped once the base has run №87 |
| `dg-106` | new steps, the same expectations, but for the line about Chrome Sync: the group that expects it hidden at 360×280, 360×368 and 360×552 with a 24 px font expects it shown and reachable (K8) |
| `dg-109` | AS-TGS-02 and AS-TGS-07: the line about Chrome Sync is under the block and never hidden; the distances of the city window and of the first run are those of the shell. The first screen of the settings has five stops |
| `12-tooltip-placement`, `14-modal-upgrade`, `dg-02`, `dg-14`, `dg-81`, `dg-107`, one check of `dg-119` | they only check that a window is open or not, by the old names: they would stay green and check nothing. The new names |
| `dg-03` | only a comment names the old window: nothing |
| `dg-39`, `dg-104` | the row `City` of `Edit weather` goes, and with it the way to the city window: the check of that row goes, the rest stays |
| `dg-59`, `dg-63`, `dg-64`, `dg-83`, `dg-91`, `dg-102`, `dg-108`, `dg-110`, `dg-56`, `dg-65`, `dg-71`, `dg-88`, `dg-90`, `dg-92`, `dg-93`, `dg-99`, `dg-100`, `dg-103`, `dg-119` | they pass through the first run or the city window: new steps, the same expectations |
| `10-weather-grid-states`, `dg-15`, `dg-21`, `dg-41`, `dg-46`, `dg-50`, `dg-51`, `dg-54`, `dg-74`, `dg-78`, `dg-79`, `dg-86`, `dg-89`, `dg-94`, `dg-95`, `dg-95b`, `dg-96`, `dg-97`, `dg-97b`, `dg-98`, `dg-98b`, `dg-101`, `dg-113` | single checks of the look, the texts or the metrics of the old form: new values or the check goes, one by one |

## Documents

- `docs/privacy.md`: `Use my location` in place of `use your location`; in the city window and in the settings the found city is saved at once, in the first run by `Continue`. The data and the services are the same.
- `README.md`: the weather dialog and the first run; the city is changed in the settings.
- `store/listing.md`: `Use my location`; the sentence about the first run stays true. `store/screenshots/4-first-run.png` shows the old step 2: taken again in this run, published by Kier with the next version.
- `docs/architecture.md`, `docs/design-system.md` with the sample page (also the paragraph about the line on step 1, which says that a low window hides it), `CHANGELOG.md`.
- The private reference files `weather.md`, `grid-dom.md`, `modules.md`.

## Measured

| What | Number |
|---|---|
| the package, `main` `6bdf1b6` | 324,852 bytes, 55 files; the limit is 400,000 (Kier, 2026-12-26) |
| the code and the styles that are rewritten here, compressed | about 22,600 bytes |
| the growth allowed for this run | up to 8,000 bytes: an estimate, not measured |
| the inside of a starter tile at 1280, 500, 361, 360, 320 px | 62, 62, 54, 58, 48 px |
| the widest name, `ChatGPT`, at 12 px and at 10 px | 50.4 and 42 px |
| tiles in a row with a font of 18, 20, 24 px at 1280 px; 24 px at 320 px | 4, 3, 3; 2 |

The tiles were measured in a page of their own with the tokens and the font of the product, not in the extension.

## Review focus

- Scenarios and states: is it clear that a press saves in two places and only marks in the third; what a person sees when they close the window during a save; the first run without a connection; a held or doubled key around `Continue`.
- Look and layout: the block in the three places side by side; the starter tiles next to a real grid; the low window with a list of six; the settings with four sections.
- Accessibility and texts: a saved city in the settings told exactly once; how often the search speaks while the person types; the read-only field during a save; `Your city` as a group that is not a control.

## Accepted exceptions

- After Escape the typed letters are gone (R2).
- In the settings a city is saved without a weather tile on the grid. It makes one request for a forecast that nobody sees; it is the person's own act.
- When a long list comes and there is no room under the window, the field moves up while the person types (K9). It does not come back down on the same step, so the window can stand higher than its height needs. By the heights of the accepted frames, at 1280×800 this is the first run with six suggestions, by about 40 px, and not the other two places: an estimate, measured in the run.
- With a font of 20 px and more the starter tiles are not four in a row (R7).
- The names of the starter tiles are 10 px in a window up to 360 px wide; the icon and the name for a screen reader stay.
- Two cities with the same name, region and country look the same in the list; the service gives nothing else to tell them apart.
- A message with `Reload` stays until the next act. A failure of a saving that waits behind it is lost with a reload; the tiles and the section show the old city.
- The new look of `Edit weather` comes with idea 20: until then the new line stands in the old window.

## Non-goals

- Several cities; a city of one tile; removing the city (R6).
- The rest of `Edit weather`, and a link from its line to the settings (idea 20).
- Another search service; suggestions in other languages than English.
- New starter links, their colors, their size on the grid.
- Waiting less for the forecast in the first run.
