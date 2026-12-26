# Late links: an edit does not erase what Chrome Sync has not brought yet

## Status

`implemented`

> **Amended by `docs/grid-backup.md`** (run 80): decision 1: `Replace my grid` of an import is the one edit that also removes links it has not read.

Run №72 (`late-links`), row 244 of the backlog.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The grid meta gets one optional field, `late` (decision 3). Its version stays 3, no key is added.

Built on `docs/app-settings.md` (run №70) and `docs/new-device-onboarding.md` (run №71). Nothing here names the number of the system tiles.

Amends:
- `docs/architecture.md`, Writes: "the next write drops that id from `order` (and removes its key)" is no longer true (decision 1).
- `docs/new-device-onboarding.md`: the Accepted exception "A grid changed before all of it has come loses the rest" is lifted; decision 6 loses its condition "if the grid has not been changed here before that"; in the Accepted exception "A few milliseconds are not covered" a link that came before the write has read the order is no longer deleted (decision 1).
- `docs/tidy-up.md` decision 10: what `Undo` gives back for a late link that was shown away from its stored cell (decision 7).
- `docs/centered-grid.md`, the placing of stored tiles: a late link is placed after all the others (decision 4).

Related: `docs/tab-return-refresh.md`, `docs/unreadable-grid-reset.md`, `docs/stale-tab-closeout.md`; code: `src/widgetsStore.js`, `src/widgetsService.js`, `src/desktopLayout.js`.

Visual reference: no mockup. Nothing new is drawn.

## Problem

A grid is stored as one list of ids, the **order**, and one key for every tile. Chrome Sync brings the keys in any order and in several portions. When a tab reads a grid of which only a part has come, it shows the part, which is right. But the first change made in that tab writes the order without the tiles that are still on their way. The other devices receive that order, and the links are gone everywhere, although nobody deleted them.

**Confirmed** on 2026-12-24 by a minimal run of the real modules of `main` `65bb154` over the in-memory storage of the unit tests: a grid of links `a`, `b`, `c`, where `b` and `c` are in the order and their keys are not there yet. Renaming `a`, deleting it, moving it, adding a link, hiding a weather tile and `Tidy up` each wrote the order without `b` and `c` and asked the storage to remove their keys. When the two keys came after that, only `a` was shown. A key that is there but damaged was removed from the storage in the same way.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-24 | Links that have not come are kept silently and appear later. The person is told nothing. | decisions 1, 2, 5 |
| K2 | 2026-12-24 | If the place of a late link is already taken, also after `Tidy up`, the person's edit stays, and the link goes to the nearest free cell. | decision 4 |

**Ruling** (chosen by the author, not said by Kier; the cost of a mistake after each):
- R1. "Deleted" is what this edit has seen and dropped; everything else in the order is "not here yet" (decision 1). A mistake costs a link that does not go away and has to be deleted again; the opposite rule costs lost links.
- R2. The ids an edit was made without are remembered in the grid meta, so that every device gives the same answer to "whose place is it" (decision 3). A mistake costs one field of the meta; without the field a late link and a tile moved onto its cell cannot be told apart.
- R3. There is no time limit: an id that never comes waits for ever (decision 6). A mistake costs one of the 200 places for each such id, which takes two devices edited at the same moment or a damaged key. A limit would cost links: no device can know that a key is lost and not merely late, and a date kept with the grid would be old on a new device that receives the grid today.
- R4. A damaged key counts as a key that has not come (decision 2). A mistake costs an invisible key that stays in the storage; the opposite rule erases a tile that a newer version of the extension may have written on another device.
- R5. Links that have not come count towards the limit of 200 (decision 7). A mistake costs a refusal to add with fewer than 200 links on the screen; the opposite rule makes a grid of more than 200, which the extension reads as empty.
- R6. `Undo` after `Tidy up` works while links are on their way, and says "can't be undone" if one came in between (decision 7). A mistake costs one lost `Undo`.
- R7. Item keys that come before their order are not adopted (Accepted exceptions). A mistake costs an edit or two; adopting them would bring deleted links back.
- R8. A late link that was shown away from its own cell can move again each time another late link comes and takes the cell it stands in (decision 4). A mistake costs one jump of a link nobody has touched yet; keeping it in place would need a write on every reading, on every device.

## What Chrome Sync does

Read in the Chromium sources (`main`, December 2026). **Not verified on two devices.**

- Every key travels on its own. No order of arrival is promised, neither between items nor between items and the meta.
- Removing a key that is not on this device sends nothing to the others. So the loss is made by the order: the key stays on the other device, but no order names it any more.
- Writing the same value again sends nothing.
- What arrives is stored without the quota checks that apply to the extension's own writes.
- When two devices write one key, the later write that reaches the server wins as a whole; the values are not merged.

## Terms

- **System tiles**: the tiles the extension makes itself, by its one list of them in the code. Every other id is a **link**.
- **Waiting**: an id of the stored order whose key is absent or cannot be read.
- **Edit**: any write of the grid after the load: add, rename or save in a dialog, delete, move, resize, hide or restore a weather tile, `Tidy up` and its `Undo`, the links of the first-run wizard, and one that is not an action of the person, the late automatic colour of a link.
- **Late link**: a link that has come after at least one edit was made without it, until the next edit made with it. A system tile that was waiting at an edit is placed like a late link too: the edit was made without it, so it moves nothing.

## Decisions

1. **An edit removes only what it has seen.** Every edit reads the stored grid first, under the mutation lock. It may take out of the order only an id whose tile was readable in that read. Any other id that the order has at the moment of the write stays in it, at its place among the others, and its key is neither written nor removed. New links go to the end of the order.
   - This also covers a tile that comes between the read and the write of one edit.
   - A deletion therefore removes one key, that of the deleted link, and nothing else.
   - An edit that has nothing to write (as in `docs/post-onboarding-grid.md` decision 2) writes nothing, as today.
   - If the write fails, the storage is as before and the error is the one of today. The waiting links are still waiting.

2. **What counts as not here.** A key that is absent and a key whose value the extension cannot read are the same case: the id waits, the key is not touched. If the read tiles together do not make a valid grid (today such a grid is shown empty, and the next edit erases it), all its ids wait too.
   - A system tile that is not here is made again at the load with its default state, as today; this run does not change it.

3. **The memory of an edit made without a link.** An edit that leaves ids waiting writes the field `late` into the meta: which places of the order are waiting. The places are stored as numbers, not ids, because one key of Chrome Sync holds 8192 bytes: the largest meta (200 links and all system tiles) takes about 7050 bytes without the field and about 7800 with it, with every id waiting.
   - Waiting is what the edit did not find when it read the grid. A tile whose key came between the read and the write of the edit is in `late` too: the edit was made without it.
   - An edit that leaves nothing waiting writes no `late`.
   - A `late` of a wrong shape is ignored; it never makes the grid unreadable.
   - The self-heal of system tiles at the load keeps the field, and the numbers stay right, because it only adds to the end of the order.

4. **Where a late link stands.** The tiles that were on the grid keep the cells the person sees. After them come the late links:
   - They are taken in one order, in both steps: by rows from the top, in a row from the left, by their own cells; two with the same cell go in the order of the list. A place that is taken in part, or that lies outside the columns of the window, is not free.
   - First every late link whose own cell is free takes it.
   - Then each of the others goes to the nearest free place of its size. Nearest is the least straight distance between the cells; then the nearer row, then the row below, then the column to the right. It never goes above the first row of the grid, that is the top row of everything placed before this step.
   - A tile without a valid cell is placed after them, by the rule of today.
   - No tile that was on the grid at the last edit changes its cell because of a late link. A late link that was shown away from its own cell is not settled until the next edit: another late link that comes can take that cell, as its own or as its nearest free place, and then the first goes to its nearest free place again (R8). On the screen the grid as a whole keeps to `docs/vertical-center.md`: if the late link makes the grid taller or starts it higher, all of it can shift by whole rows, as for any tile that appears today. Every device computes the same place for the same number of columns.
   - The place is stored by the next edit, as for every tile; with it the link stops being late. Reading writes nothing.

5. **What the person sees.** Nothing says that something is on its way or has come: no message, no empty place, no mark on the tile, and the page is not scrolled to it. A late link appears when the grid is read again: the next return to the tab, the next edit in this tab, or a reload (`docs/tab-return-refresh.md`). The focus and an open dialog behave as for any tile that appears this way today.

6. **An id that never comes** waits for ever. It is not shown and does nothing except take one of the 200 places. It goes only if an order that never had it wins, or with `Reset grid`, which is offered only when the grid cannot be read. So in practice no action of the person removes it. There is no time limit (R3).

7. **The other actions over the grid.**
   - **Limit of 200 links.** The links on the grid and the waiting links are counted together, for one link and for the links of the wizard. The text stays `You can save up to 200 links`. An edit that would still make the order longer than the largest grid (it can happen when an order comes in the middle of an edit) writes nothing and shows the error of a failed write.
   - **`Tidy up`** packs the tiles that are here. A link that comes later goes by decision 4.
   - **`Undo` of a tidy** works as before while links are waiting, and they go on waiting. If one has come since the tidy, the grid has changed: nothing is written and the message of `docs/tidy-up.md` decision 10 is shown. For a late link that stood away from its stored cell before the tidy, `Undo` gives back the place where it was seen.
   - **Deleting** has no `Undo` today; nothing changes.
   - **`Reset grid`** on the unreadable screen erases the meta and every tile key, waiting ones too, as today. It is the one action that says it erases everything.
   - **A cleared storage** (no meta) has no waiting ids; its healing is unchanged. If a part of a grid comes without the `Edit grid` tile (`docs/app-settings.md`), `Tidy up` does nothing, as today.
   - **A deletion on another device** comes as an order without the id. The id is not in the order, so it does not wait, and an edit here does not bring it back, even if its key is still here.
   - **Writes.** One write per edit, as today, and one removal only when something is deleted.

8. **The wizard.** Nothing in `docs/new-device-onboarding.md` decision 9 changes: under the write lock, after it has read the grid, `Finish` reads the order once more and writes nothing if it has a link that is not its own, also one whose tile has not come. A foreign link that comes even later, before the write reads the order, is kept by decision 1, as in every edit. The checks that the page itself makes in that spec (whether to open the wizard, whether a grid is arriving, whether it is whole) are not changed.

9. **Invariants that stay.** Reading never writes or removes a key. There is no listener of storage changes outside the open wizard.

## Texts

No new or changed text.

## Acceptance scenarios

Unless said otherwise: 1280×800, a saved grid of the system tiles and links `a`, `b`, `c` in one row next to each other. "Not here" means: the id is in the order, its key is absent. "Comes" means: the key is written into the storage from another extension page, the way Chrome Sync would do it, and then the tab is returned to. "Kept" means: the id is at its place in the stored order and its key was not removed.

### AS-LTL-01 Every edit keeps the links that are not here
- Given: `b` and `c` are not here; the system tiles stand in a row above the links with free room in it, so an added or restored tile does not take the cell of `b` or `c`.
- When: in separate profiles: `a` is renamed; `a` is deleted; `a` is moved to a free cell; `a` is made 2×1 away from the others; a link is added; a weather tile is hidden, then restored.
- Then: `b` and `c` are kept after each. No key is removed except that of the deleted `a`. The grid shows what it shows today, no message.
- When: `b` and `c` come.
- Then: both are shown at their own cells, and the edit is still there.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-02 The place is taken
- Given: `b` is not here.
- When: `a` is moved onto the cell of `b`; `b` comes.
- Then: `a` stays where it was put, `b` is at the nearest free cell by decision 4, `c` and the system tiles have not moved. A reload shows the same.
- When: `c` is renamed.
- Then: nothing moves; the stored cell of `b` is the one shown, and the meta has no `late`.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-03 Nearest free cell
- Given: a late link whose cell is taken, in cases that separate the rules: a free cell at the same distance above and below; to the left and to the right; a nearer cell above the first row of the grid; a 2×2 link; two late links wanting one cell; a late link whose own cell is free next to one that is displaced; a cell outside the window; `b` displaced onto the cell of `c`, then `c` comes too.
- When: the layout is computed for 14, 6 and 4 columns.
- Then: the cells are those of decision 4; no two tiles overlap; a late link with a free own cell keeps it, of two with one free cell the first of the list; `c` takes its own cell and `b` the next nearest one; no other tile differs from the layout without the late links.
- Verified by: unit `test/desktopLayout.test.js`

### AS-LTL-04 Tidy up, then the link comes
- Given: a messy grid, `b` is not here.
- When: `Tidy up` is confirmed; `b` comes after the strip is over.
- Then: `b` was kept by the tidy. The tidied tiles stay in their cells; `b` is at its own cell if it is free, else at the nearest free one. No message.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-05 Undo of a tidy
- Given: a messy grid, `b` is not here.
- When: `Tidy up`, then `Undo`.
- Then: every tile has the cell it had before, `b` is kept.
- When: `Tidy up` again, `b` comes in the time of the strip, `Undo`.
- Then: nothing is written, the text of `docs/tidy-up.md` for a changed grid is shown, `b` is on the grid.
- Verified by: E2E `dg-107-late-links.mjs`; the place of a late link that stood away from its stored cell: unit `test/widgetsService.test.js`

### AS-LTL-06 Several edits, several portions
- Given: `b` and `c` are not here.
- When: `a` is renamed twice; `b` comes; `a` is moved; `c` comes; the tab is reloaded.
- Then: after each step the order has all three ids in the first order; at the end all three links are shown, each once.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-07 Only the system tiles have come
- Given: the system tiles are here, none of the links is.
- When: a link is added with `Add`; the three links come.
- Then: the grid shows all four links, the added one where it was placed.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-08 A link that comes in the middle of an edit
- Given: `b` is not here.
- When: `a` is renamed, and `b` comes between the read and the write of this edit.
- Then: `b` is kept with its key and is in `late`, and after a return to the tab it is on the grid.
- Verified by: unit `test/widgetsStore.test.js`

### AS-LTL-09 The write fails
- Given: `b` is not here, the next write is refused.
- When: `a` is renamed; then the write works again and Save is pressed once more; `b` comes.
- Then: the first press shows the error of today and changes nothing in the storage. The second saves the name. `b` is shown.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-10 A damaged key
- Given: the key of `b` has a value that cannot be read.
- When: `a` is renamed.
- Then: the key of `b` has the same value as before, `b` is kept and is not shown.
- When: a good value comes.
- Then: `b` is shown.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-11 A deletion stays a deletion
- Given: all three links are here.
- When: `b` is deleted here; in another profile, an order without `b` comes from another device while the key of `b` is still here; then `a` is renamed.
- Then: `b` is not in the order in either case and does not come back after a reload.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-12 A long wait
- Given: `a` was renamed a year ago on another device while `b` was not there; `b` came to that device later and nothing was edited since. A fresh profile gets this grid with the key of `b` missing.
- When: `a` is renamed here; `b` comes.
- Then: `b` was kept and is shown.
- And: in a profile where `b` never comes, twenty edits in a row leave it at its place in the order, and nothing on the page tells of it.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-13 Two hundred links
- Given: 200 links in the order, 10 of them are not here.
- When: a link is added; then one link is deleted and a link is added; then the ten come.
- Then: the first add is refused with `You can save up to 200 links`. The second works. At the end 200 links are on the grid, no two tiles overlap, the grid can be read.
- And: in a profile where only the system tiles of such a grid are here, hiding a weather tile works, all 200 links are kept, and the stored meta is under 8192 bytes.
- Verified by: E2E `dg-107-late-links.mjs`; the largest meta: unit `test/widgetsStore.test.js`

### AS-LTL-14 The wizard does not write over links that are not here
- Given: the wizard is open on step 2 with checked links, and a foreign order comes after the last check of the page and before the write; none of its links is here.
- When: `Finish` is pressed.
- Then: `Finish` writes nothing, and the arrival goes on as in `docs/new-device-onboarding.md` decision 9. The same with no link checked.
- And: its own links from an earlier attempt do not stop it.
- And: a foreign link that comes after that question, before the write reads the order, stays in the order and its key is not removed.
- Verified by: unit `test/widgetsServiceAddFavorites.test.js`; E2E `dg-106-new-device-onboarding.mjs` stays green

### AS-LTL-15 A new device: an edit before the whole grid is here
- Given: a fresh profile with the wizard open; a grid of another device comes in part, and the wizard gives way after its 5 seconds.
- When: the person adds a link at once; then the rest comes.
- Then: all links of the other device and the added one are on the grid after the return to the tab.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-16 Nothing is said, nothing jumps
- Given: `b` is not here and its cell lies inside the rows of the other tiles; `a` was renamed; the page is scrolled down in a long grid.
- When: `b` comes.
- Then: no status chip, no strip, no announcement; the scroll position is the same; the other tiles are where they were on the screen.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-17 Keyboard
- Given: `b` is not here.
- When: with the keyboard only: edit mode, the delete button of `a`, confirm; then the focus goes to `c`, and `b` comes.
- Then: `b` was kept. The focus is still on `c`. `b` is reached with Tab at its place in the reading order of the grid.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-18 Narrow and low windows
- Given: windows of 500×800, 320×600 and 1280×600; `b` is not here.
- When: `a` is moved onto the cell where `b` would be shown at this width, or, where it cannot be dragged there, a link is added; `b` comes.
- Then: no other tile has changed its cell (compared from the top tile of the grid, `b` not counted; the grid may shift as a whole by decision 4), `b` is on the grid, no two tiles overlap, no horizontal scroll, `b` can be reached by scrolling.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-19 Reading changes nothing
- Given: `b` is not here and `a` was renamed.
- When: the tab is reloaded, returned to, resized; `b` comes and the tab is returned to.
- Then: no write and no removal of a grid key is made by any of these.
- Verified by: E2E `dg-107-late-links.mjs`

### AS-LTL-20 A spoiled memory
- Given: the field `late` has a wrong shape: a string, an object, numbers outside the order, values that are not numbers.
- When: the grid is read and edited.
- Then: the grid is shown as if the field were not there; the edit works and leaves a right field or none.
- Verified by: unit `test/widgetsStore.test.js`

### Covered by unit tests only
The late automatic colour keeps the waiting links; a late link can itself be renamed and deleted; the self-heal keeps `late`; the flag of a late link is never stored in its key; tiles that do not make a valid grid together are kept by an edit; an order that would be too long is refused before the write; the number of storage calls per edit.

## Affected earlier scenarios

Searched with `git grep` in the E2E repository for scenarios that remove tile keys, write an order without keys or damage a key: `09`, `dg-28`, `dg-57`, `dg-59`, `dg-71`, `dg-81`, `dg-90`, `dg-91`, `dg-92`, `dg-94`, `dg-104`, `dg-105`, `dg-106`. In all of them the tiles are removed together with the order, or are system tiles made again at the load, or no edit follows. **No expectation changes**; they are run again. The search is repeated on the head of the implementation.

In the unit tests one case changes: `test/widgetsStore.test.js`, "removes the per-item key for a deleted favorite", now has to say that the deleted link was seen.

## Review focus

- **Scenarios and states:** no way to lose a link by an edit while it is on its way; no way for a deleted link to come back; the limit; an id that never comes; the end of `Finish`.
- **Visual and layout:** no tile that was on the grid at the last edit changes its cell because of a late link; the place of the link is understandable near the taken cell, also in narrow windows; no jump and no scroll.
- **Accessibility and texts:** silence is right here (K1); the focus stays; the refusal at 200 links with fewer on the screen.

## Accepted exceptions

- **The tile keys come before their order.** Then the order here is an older one, which does not name the new links, and nothing tells them from leftovers of a deletion. An edit made at that moment writes the older order again, and if it reaches the server last, the new links are gone from the grid. Their keys stay in the storage. Taking such keys in would bring deleted links back, so they are left alone (R7).
- **Two devices edited at the same time.** The last written order wins as a whole, as today: a link added on one of them can be missing from it. If the losing order had deleted a link, the winning one can name an id without a key; it waits for ever (decision 6).
- **An id without a key takes a place of the 200**, and near the limit the person sees `You can save up to 200 links` with fewer links on the screen. It takes a grid that is almost full and a conflict of two devices or a damaged key.
- **An id without a key keeps the wizard closed** on a device where the wizard has not been finished: `docs/new-device-onboarding.md` counts any foreign id as a link. That person has a grid of their own, so this is right in all cases but the one where every link was deleted in a conflict.
- **A system tile that is not here at the load** is made with its default state and place, and this is written, as today. A hidden weather tile can come back that way, and the tile can be put into the cell of a link that is on its way; then one of the two moves: both are placed like late links (decision 4), or by the rule of today for two tiles with one cell if no edit was made in between. That write also sends the whole order as this device has it: like an edit on two devices at once, it can win over a newer one, or replace one that comes between its read and its write.
- **A drop on a link that has come but is not shown yet** is refused with the message of today for a taken cell. The refusal does not show the link: it appears later, as in decision 5 (the next successful edit in this tab, the next return to the tab, or a reload; a return that came in edit mode is shown when edit mode ends). The same happens today with any tile from another device.
- **An open tab that still shows a link whose key has gone or is damaged since.** Saving, moving or deleting that link there says `This link was deleted in another tab.` and the link goes from the grid, as today. For a damaged key the words are not exact: the id stays in the order and the link comes back with a good value. No other text is added (K1).
- **The same address twice.** A link added here while a link with the same address is on its way gives two links. Adding with `Add` allows it anyway; the wizard compares only with what is here.
- **A few milliseconds are not covered.** Chrome has no transactions: an order that comes between the last read of an edit and its write is replaced by it, as today.
- **More than Chrome allows.** Links that come later are stored by Chrome without its quota checks, so together with links added here the grid can take more than 100 KB. Then the next edit fails with the message of today until something is deleted.
- **Not verified on two devices.** The behaviour of Chrome Sync is taken from its sources; the scenarios replace the other device by writes into the storage.

## Non-goals

- A message, a counter or an empty place for links that are on their way.
- A listener of storage changes outside the wizard; live updates between tabs.
- Merging the changes of two devices; bringing back links that were lost before this run.
- `Undo` of a deletion.
- A change of how the missing system tiles are made at the load.
