# New device: no onboarding for someone who has already done it

## Status

`implemented`

> **Amended by `docs/title-group-spacing.md`** (run 74): the line of step 1 (decision 3) stays 4px under the subtitle; the city field is now 20px under the line.

> **Amended by `docs/first-run-city.md`** (run 86; owner decision, 2026-12-26): decision 3, AS-NDO-07 and AS-NDO-24: the line of step 1 stands under the block of the city and is shown at every height of the window, where it scrolls with the content. The exception of 2026-12-24 for low windows is gone.

Run №71 (`new-device-onboarding`), idea 11.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One new key in `chrome.storage.sync`, `quietTabOnboardingComplete`; no meta version changes.

Built on `docs/visual-style-fill.md` (run №68), `docs/tidy-up.md` (run №69) and `docs/app-settings.md` (run №70), which adds the system tile Edit grid, moves edit mode to it and opens the settings window by the address `?settings` (no wizard in such a tab). So nothing here names the number or the cells of the system tiles.

Amends:
- `docs/onboarding-wizard.md` decision 1 (when the wizard opens), decision 8 (the completion flag has a second copy), decision 9 (a reload does not always bring the wizard back) and the non-goal "New sync fields".
- `docs/tab-return-refresh.md`, non-goal about a storage listener: one exception, only while the wizard is open (decision 4).
- `docs/post-onboarding-grid.md`: Finish does not add links to a grid that already has somebody's links (decision 9).
- `docs/unreadable-grid-reset.md`, Accepted exception 16: when the grid meta turns unreadable under the open wizard, the wizard no longer stays on `Finish` with an error; the page reloads and shows the `Reset grid` screen (decision 5).

Related: `docs/first-run-empty-desk.md`, `docs/onboarding-wizard-polish.md`, `docs/stale-tab-closeout.md`, `docs/use-my-location.md`; code: `src/cityPrompt.js`, `src/onboardingStore.js`, `src/widgetsService.js`, `src/weatherService.js`, `src/newtab.js`, `src/surfaces.css`.

Visual reference: no mockup. The line on step 1 is a small paragraph of an existing type step; the message is the existing status chip in its neutral look.

## Problem

The links, the grid and the city are kept in Chrome Sync, but the mark "the wizard is finished" is kept only on the device. On a second device the person gets the first-run wizard again, although their grid is about to arrive or is already there. The page also does not notice the grid arriving while the wizard is open.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-22 | A listener of storage changes (`chrome.storage.onChanged`, area `sync`) works only while the first-run wizard is open. Everywhere else there is still none. | decision 4 |
| K2 | 2026-12-23 | The wizard is not shown to someone who finished it on any device, nor to someone whose grid already has links. | decisions 1, 2 |
| K3 | 2026-12-23 | The grid arrives while the wizard is open: the wizard closes at once and the grid is shown. A typed city and the checks are lost. | decisions 5, 6, 7 |
| K4 | 2026-12-23 | `Finish` was pressed before the data arrived: the former grid and city stay, what was chosen in the wizard is lost. | decision 9 |
| K5 | 2026-12-23 | On step 1 everybody sees a small line under the subtitle: `Already use Quiet Tab? Your grid will appear when Chrome syncs it.` | decision 3 |
| K6 | 2026-12-23 | When the grid has arrived, a short line at the bottom for 8 seconds: `Your grid is here, synced by Chrome.` | decision 8 |
| K7 | 2026-12-23 | If `Finish` was pressed before the former grid arrived, that line is not shown later: the grid appears silently, at the next return to the tab, reload or change of this page. The line is only for an arrival under the open wizard. | decision 9 |

**Ruling** (chosen by the author, not said by Kier; R7 became K7):
- R1. A city alone is not a sign that the person has finished: the wizard opens on step 1 with that city filled in, as today.
- R2. If the mark cannot be read, the wizard is not shown (as for the local mark today).
- R3. A grid that arrives without links and without the mark does not close the wizard: that person has finished it nowhere.
- R4. If another tab of the same browser finishes the wizard, this tab closes its own too, without the message: nothing came from Chrome Sync.
- R5. A grid that arrives in parts is waited for, 5 seconds at most.
- R6. After an automatic close the focus goes to the grid as a whole, not to the tile that gets it after `Finish`: a person who was typing a city would otherwise press that tile with the next Space or Enter.
- R8. The message is shown when the person can see it: in a hidden tab its 8 seconds start when the tab is shown.

## What Chrome Sync does

Read in the documentation and in the Chromium sources (`main`, December 2026). **Not verified on two devices.**

- When sync starts for the extension and there is data of another device, that data wins: its values replace the local ones and keys that exist only here are deleted. The page gets it as one change event.
- What was written before that moment stays on the device only until then. So a grid or a city saved by the wizard before the first sync is replaced by Chrome itself; K4 needs no code for the storage.
- Chrome gives no signal that the first sync is over, no time of arrival, and no origin of a change.
- Later changes come in batches, so a grid that the other device is still sending can be seen in parts.
- With sync turned off, `chrome.storage.sync` is an ordinary local storage.

## Terms

- **System tiles**: the tiles the extension makes itself, by its one list of them in the code (Edit grid, Add, Settings and the four weather tiles). Every other id in the stored order is a **link**, also when the item behind it has not arrived yet.
- **Own links**: the links that this wizard itself has written. They count neither as a link in the check of decision 5 nor in the write of decision 9.
- **The key tile**: the system tile whose absence means a cleared storage to the code: Edit grid (`chrome:edit`).
- **The mark**: "the wizard is finished". Local: `quietTabOnboardingWizardComplete` in `chrome.storage.local`. Synced: `quietTabOnboardingComplete` in `chrome.storage.sync`. Only the value `true` counts.
- **Whole grid**: every id of the stored order can be read, and the key tile is among them.
- **The same grid**: the creation time in the stored meta is the one it had when the wizard opened. A grid made on another device has another one.
- **The chip**: the page status line `#desktop-status`.

## Decisions

1. **Who sees the wizard.** To the conditions of today two are added. The wizard does not open if the stored grid has at least one link, or if the synced mark is set. The local mark and the old dismissed flag work as before. The synced mark is read together with the local ones, inside the same 250 ms limit; a failed or late read means no wizard (R2). The first render waits no longer than today.
   - If only the synced mark stops the wizard and the grid read before it has no links, the grid and the city are read again before the first render: they may have arrived together with the mark.
   - A tab opened by the `?settings` address of run №70 has neither the wizard nor the listener of decision 4.

2. **Finish leaves the mark for other devices.** When `Finish` closes the wizard, the synced mark is written too, also with no links chosen, and also when the local mark failed twice and the wizard closes anyway. It is written after the local one has been tried. This write does not hold the wizard open; its failure is silent. The error about the local mark stays as it is. The mark is written by nothing else and is never removed.

3. **The line on step 1.** `Already use Quiet Tab? Your grid will appear when Chrome syncs it.` It is a paragraph of its own under the block of the city and over the buttons, in the small muted type of the window (until run 86 it stood between the subtitle and the city field; step 1 has no subtitle now). It is plain text: not a control, not announced on its own, read in its place. It is there for everybody, also after `Back`, also while the location is looked up. The city window outside the wizard does not have it. It is there at every height of the window and scrolls with the content (owner decision, 2026-12-26, `docs/first-run-city.md` K8; it replaces the one of 2026-12-24, by which a low window did not show it).

4. **Listening.** The page listens to changes of the `sync` area from the moment the wizard is shown until it is closed, however it is closed. Right after it starts listening it checks the storage once, so that nothing is missed between the first read and the start. A return to the tab with the wizard open makes the same check. Each event starts a check; while one runs, any number of events makes one more after it. If the browser gives no such event, the wizard works as today.

5. **The check.** It reads the marks, the grid and the city, writes nothing, and takes the first line that fits:

   | In the storage | What happens |
   |---|---|
   | a read failed, or there is no grid meta and the local mark is not set | nothing; the next event checks again |
   | the meta is of a newer version or cannot be read | the page reloads and shows the screen it has for that case |
   | the local mark is set, not by this wizard, and there is no grid meta or the storage does not hold another grid (another creation time) with links or the synced mark | another tab of this browser finished: everything of decision 7, but without the message and without writing a mark (R4) |
   | no links and no synced mark | nothing, the wizard stays (R3), also if the city or the system tiles have changed |
   | links or the synced mark, and the grid is not whole | wait (decision 6) |
   | the synced mark, and it is the same grid without links | wait (decision 6): the links may be on their way |
   | links, and it is the same grid | one more check after 300 ms: another tab of this browser may be about to set the local mark. If it gives this line again, the grid is taken as arrived; any other line is followed as usual |
   | anything else | the grid has arrived (decision 7) |

   What the wizard writes itself changes nothing here: a saved city is neither a link nor a mark, own links do not count, and while `Finish` is writing no check runs (decision 9).

6. **A grid in parts.** The wizard stays open and usable. The two lines that say wait are one waiting with one limit: passing from one to the other does not start it again. It ends when a check gives a line that does not say wait; for a mark without links that means that a link has appeared or that the grid is no longer the same one. After 5 seconds from its first check it ends in any case, and the grid is taken as it is then: tiles that come later appear at the next return to the tab or reload, also after a change of the grid made here (`docs/late-links.md`). If the key tile is still missing after 5 seconds, the page reloads instead, and the usual start makes up the missing system tiles; the message of decision 8 is not shown then. If the links and the mark disappear again meanwhile, the waiting ends and the wizard stays; the same if the check at the end of the 5 seconds cannot read the storage.
   - **A city chosen on step 1 is not saved over the one that is coming.** When the answer to `Continue` is found, the check of decision 5 is made before the city is saved. While the grid is arriving step 1 stays busy as for the request itself, within its limit of 15 seconds. If the wizard closes or the page reloads, the city is not saved; in every other case, a failed read included, it is saved as today.

7. **The change of screen.** The wizard closes from either step in the way it closes after `Finish`, with the same reveal of the grid. The page shows the stored grid placed for this window as at a load, and the stored city; the weather is loaded for it if a weather tile is shown. If no city is stored, the page has none, whatever was typed or saved here before. If the storage has no grid (another tab finished over a cleared one), the page keeps the tiles and the city it has. Suggestions, an error, a running city or location request go away with the wizard.
   - A city request that is still running writes nothing and shows nothing when an answer comes: neither the city, nor its forecast, nor an error. The same for a location request.
   - The local mark is set, silently, so the wizard does not come back on this device. The synced one is not written.
   - A message of a failed start (`Reload this tab…`) that waited behind the wizard is dropped: the grid is whole now.

8. **The message.** `Your grid is here, synced by Chrome.` in the chip, neutral look, 8 seconds, at the place of every other message. It is announced once. In a hidden tab the time starts when the tab is shown. A later message replaces it as usual.

9. **Finish and the arrival.**
   - `Finish` first makes the check of decision 5. If it closes the wizard (the grid has arrived, or another tab has finished) or reloads the page, nothing is written and what was chosen here is lost. If it waits (decision 6, or the 300 ms), `Finish` stays busy until the waiting ends. If the wizard stays, a failed read included, `Finish` goes on and writes.
   - A narrower question is asked once more under the write lock: if the fresh order has a link that is not an own one, also one whose item has not arrived, nothing is written and the check of decision 5 is made again, still busy. There is no error text for it. If the wizard stays after that check (the links have gone again), the write is tried once more; a second refusal counts as a failed write. A former grid without links that comes at this last moment is not recognised here (Accepted exceptions). If a read fails in this repeated check, nothing is written to the grid, and the rest is as for a failed write today (`docs/post-onboarding-grid.md` decision 9):
     - at least one link is chosen: the wizard stays, `Finish` is free again and `Couldn't add links. Try again.` is shown;
     - no link is chosen: there is no error, `Finish` goes on, sets the marks and closes the wizard.
   - When `Finish` has succeeded, the wizard closes, and the page shows the grid and the city that are stored at that moment, not the ones it remembers. If that grid has links that are not own ones, the message of decision 8 is shown and the focus follows decision 10. If this read fails, the page keeps what it has, and the stored grid appears at the next return to the tab or reload. The same with no link chosen, if the storage has no grid meta or no key tile at that moment (it was cleared under the wizard, or a grid has come in part): the page keeps the tiles and the city it has, as today. With links chosen a cleared storage is made up as today (`docs/stale-tab-closeout.md`). If the meta turns out to be of a newer version or unreadable, the page reloads as in decision 5; it never draws an empty grid for it.
   - When `Finish` has failed (the links or the local mark), its error is shown as today and the check of decision 5 is made once. Own links do not close the wizard, do not remove the error and do not stop a retry.
   - Escape and a press outside the card on step 2 are `Finish`, so all of this holds for them.
   - Data that comes after the wizard has closed: K7.

10. **Focus and stray presses.** If the focus has been in the wizard at any moment (a pressed `Finish` loses it while it is busy), it goes to the grid container without scrolling and without a visible ring; the next Tab goes to the first tile. Space, Enter or letters pressed there open nothing and change nothing. If the focus was outside the page, as in the address bar, it is not touched. A pointer press meant for a button of the wizard does not reach the tile that appears under it: the 300 ms guard of today covers this close too.

11. **Limits.** This run adds at most 4000 bytes to the package (the limit is 280 000 since run №69) and at most one file in `src/`. No new permission. The privacy page and the store disclosure name the new synced mark.

## Texts

| Where | Text |
|---|---|
| Step 1, under the block of the city | `Already use Quiet Tab? Your grid will appear when Chrome syncs it.` |
| Chip, after the grid has arrived | `Your grid is here, synced by Chrome.` |

No other text changes.

## Acceptance scenarios

Unless said otherwise: 1280×800, a fresh profile where the wizard may open, reduced motion on, weather answers from fixtures. "Another device" is a stand-in: its data is written to `chrome.storage.sync` from another extension page, in one call unless said otherwise, with a meta that has another creation time. "The former grid" is the system tiles and three links with their own places, and a stored city.

### AS-NDO-01 A grid with links, no wizard
- Given: the former grid is in the storage, no mark anywhere.
- When: a tab is opened.
- Then: the grid is shown, no wizard, no message; nothing is written by opening.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-02 Finished elsewhere without links, no wizard
- Given: only system tiles in the storage and the synced mark.
- When: a tab is opened.
- Then: no wizard. With the mark equal to anything but `true` the wizard opens.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; unit tests of the rule

### AS-NDO-03 The first run stays a first run
- Given: an empty storage; in a second profile a stored city and nothing else.
- When: a tab is opened.
- Then: the wizard opens on step 1; in the second profile with the city filled in.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-04 The mark cannot be read
- Given: an empty grid; the read of the synced mark fails, or answers after 250 ms.
- When: a tab is opened.
- Then: no wizard, the grid is shown, no error; the next tab with a working read opens the wizard.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-05 The link that has not arrived
- Given: the stored order names a link whose item is missing.
- When: a tab is opened.
- Then: no wizard.
- Verified by: unit tests of the rule; E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-06 Finish writes the mark
- Given: the wizard on step 2.
- When: `Finish` with three links; in another profile with none.
- Then: the synced mark is `true` and the local one too. When the write of the synced mark fails, the wizard closes the same way and no error is shown. When the local mark fails once with three links chosen, the wizard stays for at least 6 seconds with the error of today, without the message, and the second `Finish` closes it without adding the links again. When it fails twice, the wizard closes and the synced mark is written.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-07 The line on step 1
- Given: the wizard on step 1 in both themes.
- When: it is looked at; then `Skip` and `Back`; then the city window is opened from a grid.
- Then: the line has the text of Texts, stands under the block of the city and over the buttons, is smaller than the title, has a contrast of at least 4.5:1, is not a stop of Tab. It is not on step 2 and is there again after `Back`. The city window does not have it.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; design review

### AS-NDO-08 The grid arrives on step 1
- Given: step 1, `Lis` typed in the city field, suggestions shown.
- When: the former grid and city arrive.
- Then: within 1 second the wizard and the suggestions are gone, the three links and the system tiles stand at their stored places, the weather is of the stored city, the message is in the chip for 8 seconds in the neutral look. The storage is what arrived plus nothing. The next tab opens without the wizard. The text of the chip is set once.
- And: with reduced motion off no frame between the wizard and the grid shows a grid without the three links. If the start of the page could not add a system tile, its message (`Reload this tab…`) does not appear after the grid has arrived.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-09 The grid arrives on step 2
- Given: a city saved on step 1, two checks changed on step 2.
- When: the former grid and another city arrive.
- Then: as in AS-NDO-08; no starter link is added; the city is the arrived one. When what arrives has no city and the saved one is deleted, the page has no city: the hint tile is shown.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-10 A person who finished without links
- Given: the wizard is open.
- When: another device's grid without links and the synced mark arrive.
- Then: the wizard closes, the message is shown.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-11 Nothing to show yet
- Given: step 1 with a typed city; step 2 with changed checks in another profile.
- When: another device's grid without links and without the mark arrives; then only a city; then the whole storage is cleared.
- Then: the wizard stays each time, the typed text, the checks and the focus are as they were, no message.
- And: after the clear, `Finish` with no link chosen closes the wizard, the system tiles stay on the screen, nothing is written to the grid.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-12 A grid in parts
- Given: the wizard is open.
- When: first the meta with three links and one item arrive, a second later the other items.
- Then: the wizard stays until the last item, then closes with all three links and the message. If the items never come, the wizard closes 5 seconds after the first part and shows what is there. If the key tile never comes, the page reloads and shows a grid with all system tiles and no wizard. When the mark alone comes to the same grid and the links a second later, the wizard waits for the links; when they never come, it closes after 5 seconds with the message.
- And: with the first part and the former city in the storage, `Continue` with another city is pressed and its answer comes: the stored city stays the former one, step 1 is busy, and after the last item the wizard closes with the former city. When the first part is taken away instead, the typed city is saved and step 2 opens.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; unit tests of the check

### AS-NDO-13 Arrival between the first read and the listener
- Given: the data arrives after the page has read the storage and before the wizard is on the screen.
- When: the wizard opens.
- Then: it closes by itself as in AS-NDO-08. When the data with the synced mark arrives between the read of the grid and the read of the marks, the wizard does not open and the first thing drawn is the former grid.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-14 Finish after the arrival, before the page knew
- Given: step 2, change events held back by the stand, the former grid is in the storage.
- When: `Finish`; in other profiles Escape and a press outside the card.
- Then: nothing is written to the grid, no starter link is added, the wizard closes, the former grid and the message are shown, no error text.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; unit tests of the write

### AS-NDO-15 The arrival while Finish is writing
- Given: step 2, the write of `Finish` is held.
- When: the former grid replaces the whole storage; then the held write fails; in another profile it is let go and lands on top.
- Then: when it fails, the wizard closes, the former grid and the message are shown, no error. When it lands on top (the gap named in Accepted exceptions), the wizard closes and the page shows exactly the grid the storage has, without the message. In neither case does anything stay busy.
- And: the write is refused because the former grid has come, and every read after that fails until the end of `Finish`. With three links chosen the wizard stays, `Finish` is free and `Couldn't add links. Try again.` is shown. With none chosen there is no error, the wizard closes and both marks are set; the stored grid is untouched in both cases, and after the reads work again a return to the tab shows it.
- And, in a run of its own where every read works and no link is chosen: the write is held, the meta becomes unreadable, the write fails. The page reloads and shows the `Reset grid` screen.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-16 Finish before the arrival
- Given: `Finish` with three links and a city, the wizard is closed.
- When: the former grid and city replace the storage; then the tab is hidden and shown.
- Then: before the return nothing changes on the page; after it the former grid is shown, no message, no wizard. A new tab shows the former grid and city.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-17 Two tabs of one browser
- Given: the wizard is open in two tabs.
- When: in the first one a city is saved and `Finish` pressed with links; in another profile without links.
- Then: the second tab closes its wizard and shows the same grid, the same city and its weather, without the message. When the former grid arrives instead, both close and both show the message, also when the second tab looks only after the first one has set the local mark. When the storage was cleared and the first tab finishes without links, the second one closes too, without the message, and keeps its tiles.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-18 A city or location request is running
- Given: `Continue` was pressed and the answer about the city is held; in other profiles the city is found and saved but its forecast is held, and the location is being looked up.
- When: the former grid and city arrive; then the answer comes.
- Then: the wizard closes at the arrival; the answer changes neither the stored city, nor the saved forecast, nor the page, nor the message.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; unit tests of the weather service

### AS-NDO-19 Keyboard and focus
- Given: the focus is in the city field; in other profiles on a check of step 2, and in no element of the page.
- When: the former grid arrives, and Space, Enter, `a` and Escape are pressed at once.
- Then: the focus is on the grid container, no ring is drawn around it, the page has not scrolled, no link has opened, edit mode is off. Tab goes to the first tile. In the third profile the focus is not taken.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-20 A press that comes too late
- Given: step 2, the pointer over `Finish`, a link tile will stand under it.
- When: the grid arrives and the press is made within 300 ms.
- Then: no link opens.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-21 A hidden tab
- Given: the wizard is open in a tab that is not shown.
- When: the former grid arrives, and 10 seconds later the tab is shown.
- Then: the grid is there without the wizard, and the message is shown for 8 seconds from that moment.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-22 A newer or unreadable grid
- Given: the wizard is open.
- When: a meta of a newer version arrives; in another profile an unreadable one.
- Then: the page shows the screen it has for that case, once, without the wizard and without the message. Nothing is written.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-23 Many links
- Given: the wizard is open.
- When: a grid with 200 links arrives in one call; in another profile in batches of 25 keys.
- Then: the wizard closes once, with all 200 links; the page can be scrolled to the last one; the message is shown once.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`

### AS-NDO-24 Narrow and low windows
- Given: 500×800, 320×568 and 1280×600, step 1; also 320×568 with a 24 px browser font.
- When: the wizard is open, then the former grid arrives.
- Then: the line wraps inside the card, nothing is cut or overlaps, there is no horizontal scroll; `Skip` and `Continue` are visible without scrolling the page, and where the card scrolls they stay at its bottom edge. The message fits the window with 16 px on each side.
- And (owner decision, 2026-12-26, in place of the one of 2026-12-24): at 360×280 and 360×368, and at 360×552 with a 24 px browser font, the line is shown and read, and can be reached by scrolling: `docs/first-run-city.md` AS-FRC-27.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; design review

### AS-NDO-25 The listener lives as long as the wizard
- Given: a tab where the wizard never opened, and a tab where it was finished.
- When: another device adds a link.
- Then: neither page changes until the tab is hidden and shown. `src/` has one place that starts listening and one that stops. After run №70 the same holds for a tab opened by `?settings`: no wizard and no listener.
- Verified by: E2E `dg-106-new-device-onboarding.mjs`; source test

### AS-NDO-26 The package
- Given: the head of the branch.
- When: the package is built.
- Then: it is within the limit of `test/buildZip.test.js`, at most 4000 bytes larger than the base of the branch.
- Verified by: `test/buildZip.test.js`; the size is written in the PR

### Covered by unit tests only
Every line of the table of decision 5 as a pure function, in the order of the table, own links included; the link rule for each system id; the synced mark with every type of value; the write that refuses a grid with other links and accepts its own ones on a retry.

## Affected earlier scenarios

- **Wizard over a grid with links.** Many scenarios seed one or more links and expect the wizard: `13`, `14`, `dg-15` (`dg-15-city-first-run.mjs`), `56`, `60`, `62`, `63`, `65`, `79`, `82`, `89`, `90`, `97`, `97b`, `98`, `98b`, `103`. Some of them do it through `openWizard` of `controlsPage.mjs` (`dg-98`, `98b`, `103`) or of `fontGlowPage.mjs` (`dg-97`, `97b`). They get a seed without links; in the helpers the seed changes inside `openWizard`, not in `HINT_DESK`, which also seeds grids without the wizard. Those that need links under the wizard on purpose (`dg-56` with 140 links, `dg-65` g4 and g15, `dg-89` with 200 links) test a state that no longer exists and are replaced by AS-NDO-01, 14 and 23.
- **Changes under an open wizard.** `dg-65` g14b, `dg-90` g9 run 6 and `13` AS-23 expected the wizard to stay or to add its links; they are replaced by AS-NDO-14, 08 and 17. `dg-71` (the storage is cleared under the wizard) stays as it is.
- **The wizard comes back after a reload.** `14` AS-8c and `dg-65` g19: not when the synced mark or links are there.
- **No wizard for another reason.** `13` AS-20 and M-1, `14` 8a, 8b, 9b, `dg-56` AS-FE-07: with a link in the seed they would pass for the wrong reason, so they get a seed without links.
- **The text of step 1.** `dg-85` AS-CSL-08 compares the visible text and the accessible names of the wizard with the base build. It allows exactly the new line and nothing else.
- **A grid that no version can use, seeded under an open wizard.** `14` AS-9a, `dg-14`, `dg-81`, `dg-91` g6 (a) and g10 (w) write a newer or an unreadable meta from a tab where the first wizard may still be open. That tab now reloads by itself (decision 5), next to the reload of the scenario. They seed from a page without the wizard; what they expect stays.
- **The height of step 1.** Every pinned height, rectangle and scroll threshold of step 1 grows by the line: `15` (`15-city-modal-layout.mjs`), `dg-48`, `52`, `53`, `58`, `62`, `84`, `89`, `95b`, `96`, `98`, `98b`, `99`, `100`, and `lib/controls.mjs`, `lib/geometry24.mjs`, `lib/smallDefects.mjs`. The scenarios that follow the card through all window heights (`dg-49`, `dg-53`, `dg-58`) check both sides of the height of decision 3 by themselves, with the same limits.
- **Tests:** the three that say there is no `onChanged` in `src/` (`test/newtabSource.test.js`) become "one place, only while the wizard is open"; `test/cityPrompt.test.js`, `test/onboardingStore.test.js`, `test/buildZip.test.js`.

This list comes from a search on `main` after run №68; the search is repeated on the head of the branch. No expectation is weakened: a changed one is replaced by the number of this spec.

## Review focus

- **Scenarios and states:** what counts as the person's grid and what does not; the arrival at every moment of `Finish` and of a city request; parts; the second tab of the same browser; nothing is written over the former grid.
- **Visual and layout:** the line on step 1 in narrow and low windows and with a large font; the change from the wizard to the grid without a flash of an empty or default grid.
- **Accessibility and texts:** where the focus goes and what the next key does; the message is announced once; the line promises nothing that may not happen to a new person.

## Accepted exceptions

- **A few milliseconds are not covered.** Chrome has no transactions: if the data arrives between the last read and the write of `Finish`, a link that has come before the write reads the order is kept (`docs/late-links.md` decision 1); what comes after that is replaced by this write, and so it goes up to the other devices. The places that `Finish` gives the system tiles go over the ones that have arrived. Every other change of the grid has the same gap today. The lock and the second check make it as small as it can be.
- **A former grid without links that comes at the last moment is changed.** The question under the write lock is only about links. A grid with the synced mark and no links that comes after the first check of `Finish` and before its write gets the starter links chosen here; with none chosen, a grid still in its default places gets the starting block. No message is shown. This is an exception to K4: the arrival has to fall into the moment of the write, and nobody's link is lost.
- **Two devices that are both new** and finish the wizard before Chrome connects them: the later arrival replaces the other one (row 44 of the backlog, accepted 2026-10-15). This spec does not change it.
- ~~**A grid changed before all of it has come loses the rest.**~~ Lifted by `docs/late-links.md` (run 72): such a change keeps the links that have not come. Before it: the code reads only the items that are there; the first change of the grid made here (a link added, moved or removed) writes the order without the others and deletes their keys, and this goes to the other devices. Today the same happens after any load in the middle of a sync. After the 5 seconds of decision 6 the page shows such a grid, so a person who changes it at once can lose links. The waiting makes it rare; the run does not remove it and records it as a finding.
- **The mark can be lost.** If the wizard was finished without links before the first sync, and what arrives has neither links nor the mark, the merge deletes the synced mark. This device remembers it locally; a third device may show the wizard.
- **Another tab of this browser can be taken for another device** when its local mark failed, or when it finished with links over a storage that had been cleared (the grid is made again and has a new creation time), or when a link is added in a tab without the wizard (the one that `Options` opens) while the wizard is open here: the wizard closes and the message is shown although nothing came from Chrome Sync.
- **The grid that arrives after `Finish`** appears without a word at the next return (K7). The line on step 1 has said that it will. A return reads the grid and not the city (`docs/tab-return-refresh.md`, Accepted exceptions): until a reload or the next weather refresh that page shows the weather of the city chosen in the wizard, or the hint tile; every new tab shows the former city. The same for a city that comes after the rest of the grid.
- **The reload after 5 seconds without the key tile** lets the usual start write the missing system tiles, and this goes to the other devices: a weather tile hidden there can come back. It needs a grid of which the other device has sent only a part for 5 seconds; every load has the same effect today.
- **A new person** reads one line that is not for them. For a person whose Chrome does not sync, the line promises a grid that will not come; the text is Kier's (K5).
- **One step at the height where the line goes away.** While a window is being resized across 23 lines of the browser font (368 to 369 px at 16 px), the card of step 1 changes its height at once by the line, and in a narrow window an open suggestion list can change between lying over the card and lying in it once more. At every height that does not change the layout is the usual one, and on each side of this height the card and the list behave as `docs/modal-overlay-design.md` says.
- **Not verified on two devices.** The section about Chrome Sync comes from its sources. The person who accepts the run is asked to try it with two profiles of one account.

## Non-goals

- Any storage listener outside the wizard; live updates between open tabs.
- Merging the grid of this device with the one that arrives, or asking which one to keep.
- A "waiting for sync" screen, a spinner, a delay before the wizard.
- Row 44: two new devices.
- Running the wizard again on request (run №70 owns the settings).
