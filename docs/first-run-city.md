# First run and city: one city picker in three places, starter links as tiles

## Status

`draft`

Run №86 (`first-run-city`), idea 19. The first run, the city window and a new section `City` of the settings get the look accepted on 2026-12-26. The city is chosen by one and the same block in all three.

**Answers of Kier are awaited**: Q-63, Q-64 and the line about Chrome Sync in a low window (R8) of this run, and Q-58, Q-59, Q-60 of `docs/window-shell.md`, whose rules this spec follows (Q-62 was the same question as Q-59 and is dropped). The text is written by the recommended answer of each, and every place that depends on one says so; "If the answer is another" lists what changes.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). No storage key, field or meta version is added or changed.

Its base is `main` `8d5f59c`. The code starts after runs №84 (`bookmarks-import`) and №85 (`window-shell`) are merged: it stands on the shell of `docs/window-shell.md`, read here in its full text of 2026-12-26 (`3cb708e`, status `draft`). The spec is compared with `main` again before the first line of code.

Amends:
- `docs/city-suggestion-list.md`: the list no longer pops up over the window and has no docked form (its decision 3); the choice of a suggestion saves in two of the three places. The combobox and the listbox, the arrows and the Tab order (its decisions 1 and 2) stay.
- `docs/onboarding-wizard.md`, `docs/onboarding-starter-rows.md`, `docs/starter-rows-polish.md`, `docs/starter-rows-icon-chip.md`: the look of both steps; rows with checkboxes become tiles. The table of links, the three that are marked at first, `Finish` and its errors stay.
- `docs/use-my-location.md`, `docs/city-modal-focus-copy.md`: the sentence with the link `use your location` becomes the row `Use my location`.
- `docs/modal-overlay-design.md`, `docs/city-modal-low-window.md`, `docs/dialog-threshold-jump.md`, `docs/docked-list-focus-ring.md`, `docs/city-error-ux.md`, `docs/title-group-spacing.md`: what they say about the geometry of the city window and of the first run ends; the shell decides it.
- `docs/new-device-onboarding.md` decision 3: the line about Chrome Sync stands under the block and is not hidden in a low window (R8, waits for Kier).
- `docs/window-shell.md`: decisions 1 and 2, the first screen of the settings gets a fourth section with its step, and `Backup and import` takes the whole width; AS-WSH-23 ends for the city window, the first run and `Edit weather`.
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

**Ruling** (chosen by the author, not said by Kier), with the cost of a mistake:
- R1. Enter in the field takes the first suggestion, but only from a list that belongs to the typed text. Otherwise it searches at once and picks nothing. Cost: a fast typist presses Enter twice.
- R2. Escape clears the typed text together with the list, as one level; the next one leaves. Cost: a few typed letters are lost.
- R3. A found position counts as picked: in the window and in the settings it is saved at once, in the first run it is marked. Cost: a wrong city is saved without a question, and is changed by another pick.
- R4. After a pick in the first run the focus goes to `Continue`. Cost: a person who wants another city goes back with Shift+Tab.
- R5. The row of the chosen city is a line of text, not a button. Cost: a press on it does nothing, and somebody may try.
- R6. A city cannot be removed, only replaced, as today. Cost: a person who wants no weather hides the tiles.
- R7. With the font of the browser enlarged the starter tiles stand three or two in a row instead of four. K2 is kept at the usual font at every width. Cost: a longer window for these people.
- R8 (**waits for Kier**, because it ends a decision of his). The line about Chrome Sync is not hidden in a low window: it scrolls with the content. Kier's decision of 2026-12-24 to hide it was about a window that had no room; now the middle scrolls. Cost: a little more to scroll.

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
   - **the place under the field**, which holds one of these: the row `Use my location` with a pin while the field is empty; the suggestions; or one line of text (`Searching…`, nothing found, no connection);
   - an error of an act (saving, the position), under everything else in the block.

   Nothing opens over the window.

2. **Searching.** As today: from two characters, 250 ms after the last key, six suggestions at most, a late answer is dropped.
   - A suggestion has two lines: the name, and `region, country` under it. A region equal to the name and an empty part are left out.
   - While a new answer is awaited, the old suggestions stay. `Searching…` is shown only when there are none, and only after 200 ms.
   - Nothing found: `City "Qwz" was not found`. No connection, a slow or a broken service: the texts of `src/weatherApi.js`. Today both cases show nothing. The next key takes the line away; Enter searches again.
   - One character starts no search by itself; Enter does (cities named with one sign exist).
   - Clearing the field, by the button or by hand, brings `Use my location` back.

3. **The keyboard and the roles** are those of `docs/city-suggestion-list.md`: a combobox, a listbox `City suggestions`, options that are not Tab stops. Down from the field goes into the list, Up from the first option returns, Enter or Space picks. New:
   - Enter in the field, by R1. Without text it does nothing; in the first run with a marked city it presses `Continue`.
   - Escape, by R2, from the field and from the list; the focus goes to the field. Only after that does Escape do what it does in the window: one level back in the settings (Q-58), closing in the city window, decision 8 in the first run.
   - A held key picks nothing and saves nothing (`event.repeat`).
   - A double click on a suggestion or on `Use my location` is one press. Its second half does nothing on what has come to that place meanwhile: the shell counts every press on a row, so the block drops this one itself.

4. **A position (R3).** The row `Use my location` asks the browser once per press. While it runs, the row says `Finding your location…` with a ring, keeps the focus, and the field waits. Everything that leaves the window or the step works and drops the lookup; `Skip` too.
   - A refusal puts the error under the row, and the focus stays on the row. The texts are those of `src/cityLocation.js`.
   - The found city takes the place of the row as a single suggestion and is picked at once.

5. **Where a pick is saved.**

   | | First run | City window | Settings, `City` |
   |---|---|---|---|
   | A pick | marks the city | saves it | saves it |
   | Saved by | `Continue` | the pick | the pick |
   | Order | the city, then the forecast | the forecast, then the city | the forecast, then the city |
   | After it | step 2 | the window closes, the message `City set to Berlin, Germany` on the grid | the window stays, the city stands in the row, the line under the block says so |
   | A failure | the step stays with the mark | the window stays with the suggestions | the same |

   The orders and the wait of 15 s are today's. The marked city of the first run is written nowhere before `Continue`.

6. **While a picked city is being saved** in the city window and in the settings, the picked suggestion shows a ring, the others are dimmed, the field waits. A second press does nothing. No control loses the focus: nothing in the block is natively `disabled`, the field becomes read-only and the rows `aria-disabled`.
   - **Leaving is allowed (waits for Q-63; written by A).** The cross, the arrow back, Escape and the backdrop work at once, and the saving goes on. Its result is a message on the grid: `City set to Berlin, Germany`, or `Couldn't change the city to Berlin. Check your connection and try again.` After a failure the old city is untouched. The grid shows no message under an open window (`docs/layers-low-window.md` decision 1), so a result that comes while another window or another step is open is shown once it is closed; a success that the open step or the section `City` shows already is not repeated.
   - The block opened again meanwhile shows the stored city, and is ready for a pick. A new pick replaces the one that runs: that one saves nothing and says nothing. If the block is open when the saving ends, its row changes too.
   - Closing the tab drops the saving, as today.
   - A failure with the window open puts the error under the suggestions; they stay, and the same press tries again. A pick of the city that is stored already asks and writes nothing: the window closes; in the settings the field is emptied.

7. **The three places.**
   - **The city window** (K3) opens from the tile `Set a city`, has the title `City` and the cross, and no buttons. The focus is in the field. After a save the focus is on the weather tile that took the place of `Set a city`; after closing without one, on `Set a city`.
   - **Settings.** The first screen has four sections: `Appearance` and `City` side by side, `Backup and import` and `About` as wide as the window. The value of `City` is the name of the city, or `Not chosen`; a long name wraps and the tile grows. Its step has the block and a line under it, which tells what the choice does (see "Texts"). The line is hidden while there is text in the field, while something runs, and next to an error. After a save the focus is in the empty field.
   - **`Edit weather`** loses the row `City` and the way to the city window; that window no longer stands over another one. In place of the row a muted line says `Weather for Berlin. Change the city in Settings.` It follows the city, as the row does now. The rest of `Edit weather` is idea 20.
   - Wherever the city cannot be read or stored, the block behaves as the form does today: it shows no chosen city, and a pick that cannot be written says `Couldn't save your city. Try again in a moment.`

8. **The first run.** A shell without a cross, with a stepper of two marks over the title. The focus is not taken when it opens: the address bar keeps it. Step 2 is a deeper step of the shell: it opens with the focus on the first tile, and `Back` returns it to the control that had it on step 1.
   - **Step 1**, `Where should we show weather?`: the block, the line about Chrome Sync, `Skip` and `Continue`. `Continue` is disabled until a city is marked. A stored city is marked from the start, and `Continue` with it goes on without a request.
   - A pick empties the field, shows the city in the row and puts the focus on `Continue` (R4), unless the person has moved it meanwhile.
   - `Continue` says `Saving…` while it works, from 200 ms on, as every working button of the shell; from the first moment nothing can be pressed, and the only thing that closes the window is a grid from Chrome Sync, as today. After a failure the mark, `Skip` and `Continue` are back, and the error stands under the block.
   - `Skip` goes on and saves nothing. After `Back` the mark and the typed text are still there (rule 1 of the shell); a search or a lookup that was running is dropped, and its line with it.
   - **Escape and the backdrop** (step 1) press `Continue` when a city is marked and `Skip` when none is (**waits for Q-64; written by A**).
   - **Step 2**, `Add starter links`: the tiles (decision 9), `Back` and `Finish` at the bottom, no arrow in the head. Escape and the backdrop press `Finish`, as today. `Finish` works with no tile marked. It says `Adding…`, in the same way.
   - The main buttons are dark. Yellow leaves the first run.
   - Everything `docs/new-device-onboarding.md` says about a grid that arrives holds on both steps, also in the middle of a search, a lookup and a save.

9. **The starter tiles (K2)** are native checkboxes, the whole tile being the target. Eight tiles stand on a ground with the look of the stage of the shell, four in a row, 92 px high, with the icon of the site (30 px, the letter when there is none) and the name.
   - Marked: the white ground of a tile, an edge of 2 px in the text color, a round check on the corner. Not marked: a dashed edge, a muted name. Under the pointer the dashed edge gets the text color.
   - The state is told by the ground, the edge and the check, never by color alone.
   - Quick presses on several tiles all count.
   - In a window up to 360 px wide the names are 10 px; four still stand in a row (K2). With an enlarged font three or two do (R7).
   - **Locked** (the links are written, the mark of the finished first run is not): the tiles are dimmed and cannot be changed, `Back` is disabled, the error says `Couldn't save setup. Try again.`, the focus is on `Finish`.

10. **Low windows and the place of the window** are the shell's (its rules 6 and 7). The head and the buttons stay and the middle scrolls; where less than 120 px would be left for the middle, the whole window scrolls. The top edge stays while the list grows and shrinks (Q-59), as long as the bottom has 16 px left; else the window moves up by exactly what is missing. Two things are the block's: when suggestions appear and the first of them is not whole in view, the field is scrolled to the top of what scrolls; an error of an act is scrolled into view. A line of a search never scrolls anything.

11. **What a screen reader hears.** The outcome of a search is polite, because it comes while the person types: `Searching…`, the number of suggestions, nothing found, no connection. An error of an act is an alert. A mark in the first run is told as `Berlin, Germany, chosen`. The step is told by the stepper, `Step 1 of 2`.

12. **What goes away in the code**: the popover of the list and its placement, the description with the link, the stacking of the city window over `Edit weather`, the own scrolling of the wizard, the yellow of its buttons, the rows with checkboxes. `setCity` and `geocodeCity` have no caller left (every city comes from a suggestion or a position) and go with them.

## What this needs from the shell

The mechanics are those of `docs/window-shell.md`; this spec invents none. If its finished text decides one of these in another way, that spec is right, and this one follows before the code begins.

| # | Needed | For | In `docs/window-shell.md`, `3cb708e` |
|---|---|---|---|
| S1 | A shell without a cross, with a node over the title | decision 8 | yes: `close: false`, `above` |
| S2 | An inner step without the arrow; `shell.back()` still works | step 2 | yes: `back: false` |
| S3 | A row that is dimmed and cannot be pressed but keeps the focus | decisions 4, 6 | yes: `row.set({ disabled })`, `aria-disabled` |
| S4 | The classes of the row group and the row, to build a listbox of the same look | decisions 1, 3 | yes: `row-group`, `row`, `row__*`, and `data-active` for the row under the pointer or the arrows |
| S5 | Quick presses on different tiles count | decision 9 | yes: rule 4. It holds for rows too, see decision 3 |
| S6 | Escape and the backdrop of the first run do not go through the shell | decision 8 | yes: a caller may handle Escape itself |
| S7 | A write that does not hold the window | decision 6 | yes: rule 5, `isBusy` is up to the caller |
| S8 | A line that appears while the person types does not scroll the window, an error of an act does | decisions 10, 11 | yes: the error of an act is `fail`, with `lines` placed under the block. The line of a search stands in the place of the list and is the block's own |
| S9 | The top edge stays when the height changes | the field does not move while the list grows | yes: rule 7, waits for Q-59 |
| S10 | A focused control and an error are never under the head or the buttons that stay | decision 10 | yes: AS-WSH-19 |
| S11 | A field with an icon and a clear button and no visible label: the accepted frames have none, and the title says `City` already | decision 1 | yes: `labelHidden`, `clear` |
| S12 | One more section, and `Backup and import` over the whole width | decision 7 | yes: `createSectionTiles`, `wide`, `setValue` |
| S13 | The first screen can open without taking the focus | decision 8 | **no**: a default control is focused always. Asked. Otherwise the first screen is opened before the card is put into the page |
| S14 | The ring in a row that the block builds itself | decision 6 | **not clear**: the class of the ring is not named in the contract. Asked. Otherwise the block draws its own |

None of the open ones changes what a person sees.

The run does not touch `src/windowShell.js` or `src/windows.css`. It brings its own: the stepper, the block with its list, the starter tiles and their ground.

## If the answer is another

| Question | Written by | Otherwise |
|---|---|---|
| Q-58 (№85), Escape inside the settings | one level back | it closes the settings from the step `City`; the typed text still goes first (R2). AS-FRC-07 and 13 |
| Q-59 (№85), the place of the window when its height changes | the top edge stays | always centered: the field moves by up to 110 px when suggestions come. AS-FRC-04 checks that instead |
| Q-60 (№85), the change of a step | a fade of 120 ms | nothing here |
| Q-63, closing while a picked city is being saved | A: the window closes, the saving goes on | B: closing drops the saving in silence, as the code can do now; the two messages about a closed window go. C: nothing closes for up to 15 s; `isBusy` returns true. AS-FRC-13 and 14 change |
| R8, the line about Chrome Sync in a low window | it stays and scrolls with the content | as decided on 2026-12-24: it is hidden in a window up to 288 px high (more with a large font). AS-FRC-27 at 320×256 checks that instead |
| Q-64, Escape and the backdrop with a marked city | A: as `Continue` | B: as `Skip`, the mark is not saved. AS-FRC-19 changes |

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
| the number of suggestions (hidden) | `3 cities found`, `1 city found` |
| a mark in the first run (hidden) | `Berlin, Germany, chosen` |
| the message after a save | `City set to Berlin, Germany` |
| the message after a failure with the window closed | `Couldn't change the city to Berlin. Check your connection and try again.` |
| the same, the first city | `Couldn't set the city to Berlin. Check your connection and try again.` |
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
| the field: a combobox | `City`; described by the line of the search or by the error, when there is one | the field of the shell, 40 px high | as the shell |
| the clear button | `Clear city` | at least 24 × 24 | as the shell |
| a suggestion: an option | `Berlin, Land Berlin, Germany` | the whole row, from 48 px high | an outline of 2 px inside the row |
| `Use my location` | the text; described by the error of the position | a row of the shell | as the shell |
| the row of the chosen city | not a control; the group `Your city` | | none |
| a starter tile: a native checkbox | `Add ChatGPT to your grid` | the whole tile, 92 px high, at least 48 wide | an outline of 2 px, 3 px outside the tile |
| `Skip`, `Continue`, `Back`, `Finish` | the text | buttons of the shell | as the shell |
| the section `City` | `City`, then the value | a tile of the shell | as the shell |

The order of Tab is the order of the screen. City window: the cross, the field, clear, `Use my location`. Settings: the arrow back, the cross, then the same. Step 1: the field, clear, `Use my location`, `Skip`, `Continue`. Step 2: the eight tiles, `Back`, `Finish`. A list never adds a stop.

The tiles are a group named `Starter links`. The stepper is an image named `Step 1 of 2`.

## Contrast

The starter tiles, measured on the tokens of `main` over every point of the ground, the lowest value:

| What | Light | Light, more contrast | Dark | Dark, more contrast | Needed |
|---|---|---|---|---|---|
| the dashed edge of a tile that is not marked | 5.03 | 5.31 | 6.33 | 7.26 | 3 |
| its muted name | 5.03 | 5.79 | 5.87 | 7.33 | 4.5 |
| the edge of a marked tile | 14.30 | 16.45 | 13.29 | 16.60 | 3 |
| the check on its circle | 18.55 | 18.55 | 12.81 | 12.81 | 3 |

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
- When: `Ber` is typed, one letter is added, the text is cleared
- Then: the suggestions take the place of `Use my location` and push down what is under them; nothing lies over the window; the field does not move while there are 16 px under the window, else it moves up by exactly what is missing (Q-59); while the second answer is awaited the first suggestions stay; after the clearing `Use my location` is back and the focus is in the field
- Verified by: E2E

### AS-FRC-05 Nothing found, no connection
- Given: each of the three places; a service that finds nothing, one that is not reached, one that answers 500, one that does not answer
- When: `Qwz` is typed; a letter is changed; Enter is pressed after the connection is back
- Then: `Searching…` only after 200 ms, then the text of the case under the field; nothing is saved; the next key takes the text away; Enter finds the city. No text of the browser or of the code is shown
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
- Then: one question to the browser and one lookup, with coordinates of two decimals; meanwhile the row says `Finding your location…` and keeps the focus; the found city is marked in the first run, saved at once in the other two, with the same end as a picked suggestion. Opening a window asks nothing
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
- Given: the city window and the settings; a forecast that fails; a storage that refuses
- When: Berlin is picked, then picked again when all is well
- Then: the error is under the suggestions, as an alert; the stored city, the row and the tiles are the old ones; the same press saves
- Verified by: E2E

### AS-FRC-12 Quick and repeated presses while saving
- Given: a slow forecast, the city window and the settings
- When: a suggestion is double-clicked; two suggestions are pressed one after the other; the field is typed into
- Then: one attempt, for the first; nothing else is picked, no letter appears, the focus stays where it was and never falls to the page
- Verified by: E2E

### AS-FRC-13 Closing while saving (Q-63)
- Given: a slow forecast; the city window, the step `City`, the first screen of the settings after the arrow back
- When: the window is closed by the cross or the backdrop, or left by Escape (in the settings one level back, Q-58); then the forecast comes, or fails, or does not come for 15 s
- Then: the window closes at once and the focus is where closing puts it; later the message is `City set to Berlin, Germany` and the tiles show it, or the message of the failure with the name of the city, and the old city stays; the focus is not moved, except from a `Set a city` that is gone. With the first screen of the settings still open: the section changes to `Berlin`, a failure is told when the settings are closed
- Verified by: E2E

### AS-FRC-14 A new pick while an old one is being saved (Q-63)
- Given: Berlin is being saved, its window is closed
- When: the block is opened again and Bern is picked; separately: the block is open and nothing is picked when Berlin is ready
- Then: only Bern is stored and told, whatever comes first; separately: the row changes to Berlin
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
- When: a weather tile is edited; the city changes in another tab and this one is returned to
- Then: no row `City`, no way to the city window; the line with the name, or the one without a city; it follows the change; the other settings of the tile work and are saved as before
- Verified by: E2E

### AS-FRC-18 `Continue` fails or takes long
- Given: a marked city; a storage that refuses; a forecast that fails or does not come
- When: `Continue` is pressed; Escape, the backdrop, `Skip` and a tile of the list are pressed meanwhile
- Then: `Saving…` from 200 ms on, and with a quick storage never; nothing else works from the start; a refusal of the storage keeps the step, the mark and the focus and says `Couldn't save your city. Try again in a moment.`; a city that is stored but has no forecast yet goes on to step 2, as today
- Verified by: E2E

### AS-FRC-19 Leaving step 1 (Q-64)
- Given: step 1 with and without a marked city; with text in the field
- When: Escape, held Escape, the backdrop at once after opening and later, `Skip`
- Then: with a mark Escape and the backdrop save the city and go on, without one they go on; text in the field takes the first Escape; a held key makes one step; the backdrop does nothing for the first 300 ms; `Skip` saves nothing, and after `Back` the mark and the text are still there, with the focus on `Skip`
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
- Given: the city window, the step `City`, step 1 with `Continue` disabled and enabled, step 2, step 2 locked; each with an open list where there is one
- When: a full circle of Tab and of Shift+Tab from the first and from the last stop
- Then: the stops are those of "Controls", in this order, both ways; the focus never leaves the window; the outline is whole and not under the head or the buttons
- Verified by: E2E

### AS-FRC-25 Screen reader
- Given: the three places in the states idle, list, marked, saving, error; step 2
- When: the accessibility tree and the live regions are read
- Then: names, roles and descriptions as in "Controls"; the outcome of a search is told once and politely, an error of an act once as an alert; the ring and the icons are hidden; `aria-expanded` is true only with a list
- Verified by: E2E

### AS-FRC-26 Narrow windows
- Given: 500×800, 360×640, 320×640
- When: each state of AS-FRC-25 is open
- Then: nothing is cut and nothing scrolls sideways; the starter tiles are four in a row and every name is on one line; in the settings the sections follow the shell
- Verified by: E2E

### AS-FRC-27 Low windows
- Given: 1280×600, 1280×420, 1280×320, 320×480, 320×256
- When: a list of six appears; the arrows go to the last one; an error of an act appears; step 2 is open
- Then: the head and the buttons stay, or the whole window scrolls where less than 120 px is left for the middle; the field and at least the first suggestion are in view when the list appears; the option with the focus and the error are whole in view; a line of a search moves nothing; the line about Chrome Sync (R8) and every tile can be reached by scrolling
- Verified by: E2E

### AS-FRC-28 A large font
- Given: the font of the browser at 20 and 24 px, at 1280 and at 320 px
- When: the three places and step 2 are open
- Then: nothing is cut; the starter tiles are three in a row at 1280 and two at 320 with 24 px, and no name leaves its tile (R7)
- Verified by: E2E

### AS-FRC-29 Themes, contrast, forced colors, reduced motion
- Given: both themes, `prefers-contrast: more`, forced colors, reduced motion
- When: the states of AS-FRC-25 and the tiles marked, not marked, under the pointer, with the focus, locked
- Then: the numbers of "Contrast"; in forced colors the states differ; no yellow in the first run; the ring does not turn with reduced motion
- Verified by: E2E

### AS-FRC-30 Two tabs
- Given: the city window or the step `City` open in one tab
- When: another tab changes the city, then this one picks; separately: this tab is returned to without a pick
- Then: the last pick is stored; after the return the block does not lose the typed text
- Verified by: E2E

### AS-FRC-31 The package
- Given: the package
- When: it is built
- Then: no new permission, no new host, at most 340,000 bytes; `geocodeCity`, `setCity` and the classes of the old form are not in it
- Verified by: unit tests

## Affected earlier scenarios

Found by a search for the selectors on `main` `8d5f59c`; none was run for this list. Runs №84, №85 and №87 change some of these too, so the search is made again before the first task.

| Scenario | What happens |
|---|---|
| `13-city-modal`, `15-city-modal-layout`, `dg-45`, `dg-47`, `dg-48`, `dg-49`, `dg-52`, `dg-53`, `dg-58`, `dg-84`, `dg-85` | they check the geometry of the popover, `Save` and `Cancel`, the stacking over `Edit weather`. What still holds is in AS-FRC-04 to 15, 24 to 28. Retired, after every check has been matched with a new one or named as gone |
| `dg-73`, `dg-75`, `dg-76` | the rows with checkboxes. Retired in the same way: AS-FRC-20, 21, 26 to 29 |
| `dg-60`, `dg-62`, `dg-82` | the behavior of the first run and of a position holds, the look and the selectors change. Rewritten |
| `dg-29` | the row `City` goes: AS-FRC-17. The rest stays |
| `dg-120` (run №85) | AS-WSH-01, 03, 04 and 19: four sections, `Backup and import` over the whole width. AS-WSH-23: the city window, the first run and `Edit weather` leave the comparison with the old look |
| `dg-111` | the stops of the settings are the cross and four sections |
| `dg-118` | the count of the nodes of the page, if №85 leaves it as a number |
| `dg-106`, `dg-56`, `dg-65`, `dg-71`, `dg-88`, `dg-90`, `dg-92`, `dg-93`, `dg-99`, `dg-100`, `dg-103`, `dg-115` | they pass through the first run or the city window: new steps, the same expectations |
| `10-weather-grid-states`, `dg-15`, `dg-21`, `dg-41`, `dg-46`, `dg-50`, `dg-51`, `dg-54`, `dg-74`, `dg-78`, `dg-79`, `dg-86`, `dg-89`, `dg-94` to `dg-98`, `dg-101`, `dg-105`, `dg-109`, `dg-113` | single checks of the look, the texts or the metrics of the old form: new values or the check goes, one by one |

## Documents

- `docs/privacy.md`: `Use my location` in place of `use your location`; in the city window and in the settings the found city is saved at once, in the first run by `Continue`. The data and the services are the same.
- `README.md`: the weather dialog and the first run; the city is changed in the settings.
- `store/listing.md`: `Use my location`; the sentence about the first run stays true. `store/screenshots/4-first-run.png` shows the old step 2: taken again in this run, published by Kier with the next version.
- `docs/architecture.md`, `docs/design-system.md` with the sample page, `CHANGELOG.md`.
- The private reference files `weather.md`, `grid-dom.md`, `modules.md`.

## Measured

| What | Number |
|---|---|
| the package, `main` `8d5f59c` | 309,717 bytes, 52 files; the limit is 340,000 |
| what the runs before this one may add, by their specs | №85 7,000 bytes and two files, №84 6,000 bytes and one file |
| the code and the styles that are rewritten here, compressed | about 22,600 bytes |
| the growth allowed for this run | up to 8,000 bytes: an estimate, not measured |
| the inside of a starter tile at 1280, 500, 361, 360, 320 px | 62, 62, 54, 58, 48 px |
| the widest name, `ChatGPT`, at 12 px and at 10 px | 50.4 and 42 px |
| tiles in a row with a font of 18, 20, 24 px at 1280 px; 24 px at 320 px | 4, 3, 3; 2 |

The tiles were measured in a page of their own with the tokens and the font of the product, not in the extension.

## Review focus

- Scenarios and states: is it clear that a press saves in two places and only marks in the third; what a person sees when they close the window during a save; the first run without a connection; a held or doubled key around `Continue`.
- Look and layout: the block in the three places side by side; the starter tiles next to a real grid; the low window with a list of six; the settings with four sections.
- Accessibility and texts: how often the search speaks while the person types; the read-only field during a save; `Your city` as a group that is not a control.

## Accepted exceptions

- After Escape the typed letters are gone (R2).
- In the settings a city is saved without a weather tile on the grid. It makes one request for a forecast that nobody sees; it is the person's own act.
- When a long list comes and there is no room under the window, the field moves up while the person types (Q-59). By the heights of the accepted frames, at 1280×800 this is the first run with six suggestions, by about 40 px, and not the other two places: an estimate, measured in the run.
- With a font of 20 px and more the starter tiles are not four in a row (R7).
- The names of the starter tiles are 10 px in a window up to 360 px wide; the icon and the name for a screen reader stay.
- Two cities with the same name, region and country look the same in the list; the service gives nothing else to tell them apart.
- The new look of `Edit weather` comes with idea 20: until then the new line stands in the old window.

## Non-goals

- Several cities; a city of one tile; removing the city (R6).
- The rest of `Edit weather`, and a link from its line to the settings (idea 20).
- Another search service; suggestions in other languages than English.
- New starter links, their colors, their size on the grid.
- Waiting less for the forecast in the first run.
