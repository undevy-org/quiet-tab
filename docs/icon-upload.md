# Icon upload: a link shows a picture from the user's own file

## Status

`implemented`

> **Amended by `docs/link-window.md`**: decisions 1 and 2: the row is the step `Icon`; a read lives longer than the step; `Choose file…` has no `aria-busy` while a file is read and takes another file, and the text `Reading the file…` with the status line tells the state. The option `Custom` is `Picture`. Decision 3: the error of a file also goes with another error of the window.

> **Amended by `docs/grid-backup.md`** (run 80): the grid file carries the pictures to another computer, so a separate file of icons is not needed; "Storage format": a picture of an import is written after its link, and `read(marks)`.

Run №78 (`icon-upload`), idea 3, part 1. With `Custom` chosen in the Icon row a person can give an address, as now, or choose a file. The picture is kept on this computer only.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The meta version stays 3; a link gets one optional field.

Amends: `docs/tile-text-options.md` decision 6 and `docs/small-defects.md` decision 5 (the row `Custom icon` is now `Picture`; its address is also out of the save while a picture is there), `docs/link-dialog-validation.md` (the row label in the Custom field's place), `docs/unreadable-grid-reset.md` decision 6 (the reset also removes the pictures of this computer; the text of its dialog names them), `docs/emoji-icon.md` (its "pattern of the Custom icon row" is the row `Picture`).

Related: `docs/design-system.md`, `docs/privacy.md`, `docs/late-links.md`, `docs/size-for-all.md`; code: `src/favoriteIcon.js`, `src/widgetsStore.js`, `src/widgetsService.js`, `src/newtab.js`, `src/controls.css`, `src/icons.js`; new: `src/iconPicture.js` (file to picture), `src/iconPictureStore.js` (the pictures of this computer).

Visual reference: private notes, `superpowers/mockups/2026-12-25-icon-upload/`: `a-address-*.png`, `error-light.png`, `chosen-*.png`, `missing-dialog-light.png`, `narrow-320.png`, `tile-here.png`, `missing-a.png`. Everything is built from existing components. Where a picture and this text differ, this text is right.

## Problem

`Custom` takes only the address of a picture on some site. A person whose picture is a file on their computer has to put it on the web first. The page can read a file itself, but a picture does not fit into Chrome sync (8 KB per key, 100 KB in all), so another computer cannot get it. A limit that is not explained looks like a bug.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-06 | The picture is kept on this computer only, in `chrome.storage.local`. The synced link holds a mark: the mode and a short fingerprint of the file. Another device shows the letter with an explanation, not silently. | decisions 4, 5, 7 |
| K2 | 2026-12-06 | The limit is explained in plain words, as a consequence of a private extension that syncs through Google's own means, which have limits. | decision 7, Texts |
| K4 | 2026-12-06 | Inside `Custom`, no fifth segment. The address field and the button "Choose file…". A chosen file is a thumbnail with its name and a remove button, the address field is hidden; removing brings the field back. The row label `Custom icon` is to be reconsidered. | decisions 1, 2 |
| K5 | 2026-12-06 | The whole picture is fitted into 128×128 with transparent space around it, no crop and no editor. The rule is said before the choice; the thumbnail shows the result before saving. | decisions 1, 3 |
| K6 | 2026-12-06 | Every format Chrome draws is redrawn into a still picture; an animation keeps its first frame. An unsupported format or a file that is too large gives an error at the button that says what to do. The rules are written under the button beforehand. | decisions 1, 3 |
| K7 | 2026-12-06 | The person is told about everything that will happen, limits and rules included, not only errors. | Texts |
| K8 | 2026-12-25 | The button "Choose file…" stands under the address field, at full width, not beside it. | decision 1 |
| K9 | 2026-12-25 | On the grid a missing picture is the letter, with the explanation in the tooltip and in Edit link; no badge on the tile. | decision 7 |
| K10 | 2026-12-25 | Saving with `Site`, `Letter` or `Emoji` keeps the picture for a return to `Custom`. | decision 6 |
| K11 | 2026-12-25 | The sentence about this computer says that the other devices show the first letter of the name until the same file is chosen there. Where a change here takes the picture off the other devices, the dialog says so. | decisions 1, 7, Texts |
| K12 | 2026-12-25 | Where the picture is missing, the rules of the formats and of 10 MB are not shown; the text of the error explains a file that does not fit. K6 is about the first choice. | decision 7 |
| K13 | 2026-12-25 | While a file is read for long, the button says "Reading the file…" after 300 ms; after Add or Save there is also the wait cursor and an announcement. | decision 2 |
| K14 | 2026-12-25 | Another Icon option during a read drops the read and a waiting Add or Save; the dialog stays and the next press saves at once. | decision 2 |
| K15 | 2026-12-25 | The error of a file that is too large names both limits: 10 MB and 100 megapixels. | decision 3, Texts |
| K16 | 2026-12-25 | The dialog of Reset grid says "Your links and their pictures will be removed." | decision 6, Texts |

K3 of the idea (a file that carries pictures to another computer) is not in this run, and no text promises it.

**Ruling** (chosen by the author, not said by Kier):
- R1. The row label is `Picture`: the row now holds an address or a file, and "Custom" already stands in the row above.
- R2. The limits are 10 MB and 100,000,000 pixels. The first is said beforehand; the second is met only by very unusual files, so only the error names it (K15).
- R3. A picture with no visible pixel is refused ("This picture looks empty…"): a blank SVG and a file cut off before its first row would otherwise give an empty tile. A file cut off later is accepted: Chrome draws the rows it has, and the thumbnail shows them before the save.
- R4. The fingerprint is of the file, not of the redrawn picture: the same file chosen on another computer gives the same mark, so two computers never overwrite each other's mark in turn.
- R5. The name of the file is kept with the picture, on this computer only, and is not synced: a file name can be private.
- R6. The file dialog offers all images (`image/*`), HEIC too: a person who has only a HEIC file gets an explanation instead of a grey file.

## Decisions

1. **The row `Picture`.** In the layout only while `Custom` is chosen, in the place of the row `Custom icon`, in Add link and Edit link. From top to bottom, 6 px apart: the address field (named `customIconUrl`, as before), the button **Choose file…** (`.button`, the icon `upload`, full width of the column, 40 px high), the place of an error, the rules, the sentence about this computer. In Edit link of a link that has a stored picture the sentence ends with the warning about the other devices ("With a stored picture" in Texts), with a picture on the card and after Remove picture alike. The texts have the style of the Emoji hint and are the description of the button. The label `Picture` stands level with the first control of the row. Choosing `Custom` leaves the focus on the option; where the dialog scrolls, it scrolls just enough to show the row, by the rule of `Manual color`.

2. **A chosen file.** The address field, the button and the rules are replaced by a card, 40 px high: a 40×40 px thumbnail on the soft fill with the picture at 28×28 px, the name of the file on one line (cut with an ellipsis, whole in its tooltip), and a 36 px button **Remove picture** (`x`) without a border at rest. The sentence about this computer stays under it.
   - The focus goes to Remove picture if it is still on Choose file…, on nothing, or on the address field, which the card replaces; a person who has moved to another field meanwhile keeps the focus there. "Picture chosen: <name>" is announced in both cases.
   - Remove picture brings back the field with its address, the button and the rules; the focus goes to Choose file….
   - Nothing is stored before Add or Save. Cancel, Escape and a click on the backdrop leave everything as it was.
   - Closing the system dialog without a choice changes nothing. The same file can be chosen twice in a row.
   - While a file is being read (from a cloud folder it can take many seconds) the button has `aria-busy="true"`, and after 300 ms its text is "Reading the file…" until the read ends. The other fields, Cancel and Escape work as usual.
   - Add or Save pressed during a read waits for it: the dialog has `aria-busy="true"` (the wait cursor, also over its buttons) and "Reading the file…" is announced. The result of the latest choice decides. A good file is saved with the link, with the fields as they are at the end of the read; a bad one shows its error and the dialog stays, and the next press saves without that file. More presses while one is waiting do nothing.
   - Only the latest choice counts: the result of an earlier read, good or bad, is dropped, and a waiting Add or Save waits for the latest file, whichever of the reads ends first.
   - Another Icon option or Remove picture during a read drops the read and also a waiting Add or Save: the dialog stays, nothing is announced, no error is shown, and the next press saves at once.
   - Closing the dialog cancels a waiting Add or Save: nothing is stored, nothing is announced and the focus is not moved again.
   - The row takes part in a save only with `Custom`, as the address does: with another Icon option Add or Save does not wait for a file, and a file chosen or a picture taken off in this dialog is not saved.

3. **From a file to a picture** (`src/iconPicture.js`). The file is read through a `data:` address into an image, drawn on a 128×128 canvas, whole and centred, larger or smaller as needed, and stored as WebP: lossless, or at quality 0.9 when the lossless one is longer than 40,000 characters. Only this redrawn picture is stored. So:
   - what else the file holds (place, camera, scripts of an SVG) is not kept;
   - an SVG is drawn as an image, where Chrome runs no script and loads no outside address; its text never goes into the page;
   - the orientation written in a photo is respected; an SVG without a size is drawn at Chrome's default size;
   - errors: larger than 10 MB or 100,000,000 pixels; not readable by Chrome; nothing visible. The text appears right under the button and comes first in its description while it is there, the focus stays where it is, a picture chosen earlier stays.
   - the element of this error exists only while there is an error: it is put into the page together with its text and `role="alert"`, and the next choice of a file, Remove picture, another Icon option, and Add or Save take it out; it does not come back with `Custom`. When it appears, it takes the place of an error in the dialog's own error slot, which is cleared. So at rest that slot is the only `role="alert"` of the dialog, as AS-MO-01 of `docs/modal-overlay-design.md` says, and there are never two error texts at once.

4. **Storage.** The link in sync gets a mark, `iconUpload`; the picture lies in `chrome.storage.local` under that mark. The exact format is in "Storage format" below.
   - `iconMode` stays `custom`. With a mark the picture is drawn and `customIconUrl` waits: while the picture is there the hidden address is neither checked nor saved, and the stored one stays.
   - A save sends the picture only if the person changed it in this dialog. A dialog that was open while another tab changed the picture does not bring the old one back.

5. **The order of the writes**, all under the lock of the grid:
   - the picture goes to this computer first, the link to sync second;
   - the first write fails: unused pictures are removed by decision 6 and the write is tried once more, since the storage may be full of them; it fails again: nothing is written, the dialog stays with "Couldn't keep the picture on this computer. Nothing was saved.";
   - the second write fails: the usual text about sync; the new picture is removed again, the old one stays (while a link of the order has not arrived yet, the new one stays too, by decision 6, and goes with the next such save);
   - after both: pictures that no link uses are removed.

6. **When a picture goes.** After a save that put a new picture or dropped a mark (replace, Remove picture and Save, delete of the link), every picture whose mark is on no link is removed. Saving with another Icon option keeps the mark and the picture, as the address and the emoji are kept.
   - Links are counted in the stored grid, not in the page. While a link of the order has not arrived yet, nothing is removed (its mark is not known).
   - Reset grid removes all pictures of this computer; its dialog says "Your links and their pictures will be removed."
   - A link deleted on another device leaves its picture here until the next such save; a read never deletes. A failed removal says nothing and is repeated by the next one.
   - Undo of Tidy up and Size for all brings back places and sizes only; a picture changed in between stays. There is no Undo for a deleted link, so its picture goes at once.

7. **The picture is not on this computer** (another device, a new installation, a cleared storage). The tile shows the letter of the name. Its tooltip has a second line: "Its picture isn't on this computer. Edit the link to choose it here." The tooltip is also the description of the tile for assistive technology. In Edit link the row shows the card with the letter, "Not on this computer" (cut as a file name is, whole in its tooltip) and Remove picture, then Choose file… and the explanation; the rules and the address field are not shown (K12). An error stands between the button and the explanation. Saving without touching the row keeps the mark, so the picture on the other computer is not lost. Choosing the same file gives the same mark and changes nothing for the other computers; another file gives a new mark, and the computers that had the old one show the letter; Remove picture and Save takes the picture off everywhere. The explanation says so before the choice.

8. **The tile.** The picture is drawn as the custom image is: 28, 32 or 40 px, no backing, an empty `alt`. Its image is not lazy. The pictures are read each time the grid is read (the first drawing, a return to the tab, links that arrive while the first-run wizard is open, a save), after the links and before the grid is drawn, so a picture that is on this computer never shows as a letter, an empty cell or "Not on this computer". What the page decides from the links it has read (is a dialog open, has the grid changed) it decides after the pictures have come. The picture in the window of Size for all… is the same one.

9. **Auto colour.** With `Color: Auto` the colour is sampled from the picture itself, by the function used for site icons; if it gives none, the colour of the domain. A picture by address is still never sampled. On a computer without the picture the stored colour stays, also after an edit. A colour that is ready late is written only if the link still has the same `iconUpload`, as it already must have the same address, Icon option and emoji.

## Storage format

This section is the contract for any other code that reads or writes these pictures. A change of it changes this section first.

**The mark, in sync.** A link item (`` quietTabWidget:<id> ``, type `favorite`) has the optional field `iconUpload`.

| Property | Value |
|---|---|
| Form | a string of 16 lowercase hexadecimal digits, `/^[0-9a-f]{16}$/`; absent when the link has no picture of its own, never `null` or empty |
| Meaning | the first 8 bytes of the SHA-256 of the file the person chose, as it was, before the redraw |
| Checked | by the validator of a link: a link with a mark of another form is not valid |
| With `iconMode` | drawn only with `custom`; kept with the other modes |
| Size | about 32 of the 8,192 bytes of the item |

The mark cannot be computed from the stored picture, and nothing checks that they belong together. Code that carries a picture from one place to another carries its mark with it, unchanged.

**The picture, in local.** One key per mark: `` quietTabIcon:<mark> ``. There is no list of pictures and no version; the keys themselves are the list.

| Field | Value |
|---|---|
| `name` | the name of the file, a string of at most 255 characters, for the dialog only |
| `data` | the picture: a string that begins with `data:image/webp;base64,`, a still WebP of 128×128 px with transparency |

- Length of `data`: lossless up to 40,000 characters; a picture that would be longer is stored at quality 0.9 instead. So 40,000 is where the quality changes, not an upper limit: the worst picture tried (random noise with random transparency) then has 41,111 characters. 200 of 40,000 take 8.0 MB of the 10 MB of the area.
- A value whose `data` does not begin as above is read as no picture: the tile shows the letter as in decision 7.
- Links with the same mark share the key.
- The area also holds other keys of the extension. Only keys with the prefix `quietTabIcon:` are pictures.

**Reading.** A link with a mark and no such key is a normal state (decision 7), not an error. Reads never write or remove.

**Writing.** Under the lock of the grid, the picture first, the links second (decision 5). A picture written before its link and outside the same hold of the lock is on no link yet and may be removed by a save in another tab. A picture may also be written later than its link, in another hold of the lock, if its mark is on a stored link, checked in that same hold (the import of a grid file, `docs/grid-backup.md` decision 7).

**Removing.** After a write of the links, under the same lock, every key of a picture is removed whose mark is in no stored item; the marks are taken from all `quietTabWidget:` keys of sync, also from an item that is not in the order. Nothing is removed while the meta is not valid or an item of the order has no key yet. It runs after a save that put a new picture or dropped a mark, after a failed sync write that left a new picture behind, before the second try of a failed local write, after a replacement of the grid from a file, and never on a read. Reset grid removes all of them.

**Functions.** `src/iconPicture.js`, with the image loader and the canvas passed in as `{ loadImage, createCanvas }`:

| Function | Gives |
|---|---|
| `redrawPicture(blob, tools)` | a promise of `data`. The `Blob` must have its MIME type (an SVG without `image/svg+xml` does not open). Refuses with a `PictureError` whose `kind` is `large`, `unreadable` or `blank`, by the limits of decision 3 |
| `fingerprintOf(blob)` | a promise of the mark |
| `readPicture(file, tools)` | a promise of `{ fingerprint, name, data }`: the two above and the name |

`src/iconPictureStore.js`, one store per page:

| Function | Does |
|---|---|
| `load(items)` | reads from local into the memory of the page the pictures of these links that are not there yet. Never fails: what cannot be read is a missing picture |
| `get(mark)` | at once, from the memory of the page only: `{ name, data }`, or `null`. Without a `load` of the link before it the answer is `null` even when the picture is in local |
| `read(marks)` | a promise of a `Map` of mark to `{ name, data }`: those of `marks` that are in local now, not in the memory of the page. Fails when the storage does. Writes nothing |
| `put({ fingerprint, name, data })` | writes one picture; fails with the text of the local write |
| `sweep(used)` | removes every picture whose mark is **not** in the set `used`, from local and from the memory of the page. An empty set removes all. Never fails |

`put` and `sweep` are called only under the lock of the grid: by the service, and by Reset grid with an empty set. Code that writes pictures apart from a save of one link (an import) does it through a method of the service (`restorePictures`), by the rule of "Writing": in a hold of the lock in which the mark is on a stored link.

## Texts

| Where | Text |
|---|---|
| Row label | `Picture` |
| Button | `Choose file…` |
| Rules | `PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame.` |
| About this computer | `The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.` |
| With a stored picture (Edit link), after the sentence above | `Another file, or removing the picture, takes it off your other devices too.` |
| Remove button, name | `Remove picture` |
| Announced after a choice | `Picture chosen: <file name>` |
| While a file is read (the button after 300 ms; announced when Add or Save waits) | `Reading the file…` |
| Too large | `This picture is too large. Choose one under 10 MB and 100 megapixels.` |
| Not readable | `Chrome can't open this picture. Choose a PNG, JPEG, WebP, GIF or SVG file.` |
| Nothing visible | `This picture looks empty. Choose another one.` |
| Local write failed (the error slot of the dialog) | `Couldn't keep the picture on this computer. Nothing was saved.` |
| Missing, card | `Not on this computer` |
| Missing, explanation | `This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.` |
| Reset grid, the text of its dialog | `Your links and their pictures will be removed.` |
| Missing, second line of the tooltip | `Its picture isn't on this computer. Edit the link to choose it here.` |

Documents of this repository that change with the code: `docs/privacy.md` ("Data Stored": the redrawn pictures and their file names, on this computer, until the extension or its data is removed; the fingerprint in sync), `store/privacy-disclosure.md` (`storage`), `store/listing.md` ("…or your own image" names the file), `docs/architecture.md` (components, storage, security boundaries), `docs/design-system.md` and the sample page, `CHANGELOG.md`.

## Controls

| Control | Name | Focus | Contrast | Target |
|---|---|---|---|---|
| Address field | "Picture" | the ring of a dialog field | tokens of a field | full width, 40 px |
| Choose file… | "Choose file…", described by the rules and the sentence, or by the explanation | the ring of `.button` | tokens of `.button` | full width, 40 px |
| Remove picture | "Remove picture", described by the sentence, or by the explanation | the ring of `.icon-button` | `--color-text-muted` on the panel; hover `--color-fill-soft-strong` and `--text` | 36×36 px |

The `input type="file"` itself is hidden and not a stop. Tab order in Add link and Edit link: Link, Name, Icon, then the row of the chosen Icon option, then Color, Manual color (only with `Manual`), Size, Name on tile, Link on tile, Alignment, Cancel, Add or Save. The row of the option gives: nothing (`Site`, `Letter`); the Emoji field (`Emoji`); with `Custom`: address, Choose file… (no picture); Remove picture (a picture); Remove picture, Choose file… (missing).

## Acceptance scenarios

### AS-ICU-01 Add a link with a file
- Given: 1280×800, the default grid, Add link with a valid link.
- When: `Custom`, Choose file…, a 400×200 PNG `wide.png`, Add.
- Then: before Add the card shows the thumbnail and "wide.png" and storage is unchanged; after it the tile shows the picture whole, 28×14 px in the middle of the 28 px cell; the stored link has `iconMode: "custom"` and an `iconUpload` of 16 hexadecimal digits equal to the start of the file's SHA-256; there is one local key `quietTabIcon:<iconUpload>` with the name and a 128×128 WebP; the sync area holds neither the picture nor the file name; all is the same after a reload.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-02 The row before a choice
- Given: Add link and Edit link, both themes.
- When: `Custom` is chosen, then `Letter`, then `Custom`.
- Then: in Add link, and in Edit link of a link without a picture, the row `Picture` is right under Icon only while `Custom` is chosen, with the field, the button under it at full width, the rules and the sentence, word for word as in Texts, visible before any choice; the focus stays on the option; the text typed in the field is still there.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-03 Choose, remove, cancel
- Given: Edit link of a link with `Custom` and an address.
- When: a file is chosen; Remove picture is pressed; a file is chosen again; Cancel is pressed.
- Then: after a choice the field, the button and the rules are gone, the focus is on Remove picture and the choice is announced; after the removal the field has its address and the focus is on Choose file…; after Cancel both storage areas are as before.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-04 Formats
- Given: the row is open.
- When: a PNG, JPEG, WebP, GIF, SVG, SVG without a size, an animated GIF, WebP and PNG whose first frame is red and the others not, and a JPEG with orientation 6 are chosen in turn.
- Then: each gives a still 128×128 picture; the animated ones are red; the JPEG stands upright; a small one is enlarged to touch two sides.
- Verified by: E2E `dg-113-icon-upload.mjs` and unit tests of `containBox`

### AS-ICU-05 Files that cannot be used
- Given: the row is open with no picture; in a second run, a computer where the picture is missing.
- When: a HEIC, a text file named `.png`, an empty file, a file over 10 MB, a 20,000×20,000 PNG, a transparent PNG and a PNG cut off before its first row are chosen.
- Then: the texts are "Chrome can't open…" for the first three, "…too large…" for the next two, "…looks empty…" for the last two; the text is right under the button (where the picture is missing: between the button and the explanation, with no rules) and announced; the focus is on the button; nothing is stored; a good file chosen next removes the text.
- And: at rest, before any file and after the good one, the dialog has one `role="alert"`, its own error slot. With a file error shown, Save with the address `ftp://x` in Link leaves one visible error text, the one of the slot; a bad file chosen after that leaves one, the one under the button.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-06 An SVG brings nothing with it
- Given: an SVG with a script, a `foreignObject`, an outside image, an outside font and an `@import`.
- When: it is chosen and saved.
- Then: no request leaves the page, the script does not run, the page has no node from the file, and the stored picture is WebP.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-07 The link comes to a computer without the picture
- Given: a synced link with a mark and no local key.
- When: a new tab is opened; then Edit link; then a new name is saved.
- Then: the tile shows the letter and its tooltip has the second line; the row shows "Not on this computer", Remove picture, Choose file… and the explanation, word for word as in Texts, no rules and no address field; after the save the mark is the same and the colour is the same, also with `Auto`.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-08 The same file on the second computer
- Given: AS-ICU-07.
- When: the same file is chosen and saved; then, in a second run, another file.
- Then: before each choice the warning about the other devices is in the explanation, and after it under the card; after the save the tile shows the picture and the mark has not changed; the other file gives a new mark.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-09 Replace, take off, delete
- Given: links A and B with one and the same file, link C with another.
- When: A gets a new file (the warning about the other devices stands under its card before the choice and after Remove picture); then B is deleted; then C's picture is removed in the dialog and saved.
- Then: after the first step the old picture is still there (B uses it); after the second it is gone; after the third only the picture of A is left and C has no mark.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-10 Another Icon option keeps the picture
- Given: a link with a picture.
- When: `Letter` is saved; then `Custom` is chosen in Edit link and saved.
- Then: the tile shows the letter without the second tooltip line, the local key stays; `Custom` opens on the card with the file name; the tile shows the picture again.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-11 The local write fails
- Given: the write of the picture's key fails.
- When: Save is pressed with a new file; then the fault goes and Save is pressed again.
- Then: "Couldn't keep the picture on this computer. Nothing was saved." in the dialog's error slot, sync unchanged, the card still there; the second press saves.
- And: with the storage full of pictures that no link uses, the same save removes them and goes through at the first press.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-12 The sync write fails
- Given: a link with a picture; the write to sync fails.
- When: another file is saved.
- Then: the usual sync text; the link has its old mark; only the old picture is stored; after a reload the tile shows the old picture.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-13 Two tabs
- Given: tab B has Edit link open on a link; tab A replaces the picture of that link.
- When: B saves a new name.
- Then: the link has the name of B and the picture of A, and B's tile shows the picture of A. After A deletes another link with a picture, B shows it gone at its next return, and no picture is left over.
- And: with no dialog open in B, A gives one link its first picture and replaces the picture of another; at its next return B shows both new pictures, no tile has the second tooltip line, and Edit link in B opens on the card with the file name.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-14 A link that is still on its way
- Given: the order names a link whose key has not come; a local picture is used by no known link.
- When: a picture of another link is replaced.
- Then: no picture is removed. When the link has come and the next such save is made, the unused ones go.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-15 Reset grid
- Given: an unreadable grid and two local pictures.
- When: Reset grid is confirmed.
- Then: the dialog said "Your links and their pictures will be removed."; no key `quietTabIcon:` is left; the weather cache and the marks of the first run are untouched. If the removal from sync fails, the pictures stay.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-16 Undo
- Given: a link with a picture; Size for all… is applied in tab A; within the time of Undo tab B replaces the picture (a save in A itself ends the Undo).
- When: Undo is pressed in A.
- Then: sizes and places come back; the new picture stays, is stored and is what A shows.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-17 Auto colour
- Given: a blue picture, `Color: Auto`.
- When: the link is saved; then the picture is replaced by a red one; then a link with a picture by address is saved with `Auto`.
- Then: the tile gets the soft blue, then the soft red; the address gives the colour of the domain and its image is not read.
- And: if the picture is replaced while the colour of the old one is being sampled, the colour of the old one is not written.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-18 Keyboard, the full circle
- Given: Add link in two states of the row (no picture, a picture) and Edit link in three (also missing), each Icon option chosen in turn, with Color `None` and `Manual`.
- When: Tab and Shift+Tab are pressed through the whole circle, starting at the first and at the last stop.
- Then: the stops are those of Controls, each once, in both directions; Enter and Space on Choose file… open the system dialog; Escape there leaves the link dialog open; Escape in the dialog closes it and returns the focus to the tile.
- Verified by: E2E `dg-113-icon-upload.mjs` (Escape in the system dialog: design review only, E2E cannot drive that dialog)

### AS-ICU-19 Narrow and low windows, large font
- Given: windows 500×800, 320×568, 1280×600 and 640×400; font 16 and 24 px.
- When: the three states and an error are shown.
- Then: nothing goes past the card; Cancel and Save are visible; a focused stop is never under the footer; the name of the file is on one line; an error is scrolled into view.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-20 Quick and repeated actions
- Given: the reading of a file is held by the test and let go after the presses; in (a) more than 10 s later.
- When: (a) Save is pressed at once, twice; (b) the same with a HEIC; (c) Save is pressed and the dialog is closed with Cancel, then the read ends; (d) a second file is chosen while the first is read, and the first read ends last; (e) as (d), with Save pressed between the two choices, once with a good second file and once with a HEIC; (f) `Letter` is chosen, and Save is pressed; (g) Save is pressed, then `Letter` is chosen; (h) the focus is moved to Name and a text is typed; (i) Link holds `ftp://x` and its error is shown, a HEIC is chosen, then `Letter`.
- Then: (a) the button says "Reading the file…", the dialog is busy, then one save, with the picture; (b) the error, the dialog stays open, and the next Save saves without a file; (c) neither storage area changes, the focus stays where the close put it, nothing is announced and no error is thrown; (d) the card shows the second file; (e) one save with the good second file; with the HEIC nothing is saved, its error is shown and the dialog stays; (f) the link is saved at once with `Letter` and without the file; (g) nothing is saved until the next press, which saves at once; (h) the card shows the file, the focus and the text stay in Name; (i) no error of the file, and what the slot of the dialog shows is not changed by the end of the read.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-21 A full grid
- Given: 200 links, each with its own picture of 40,000 characters.
- When: a new tab is opened; then one picture is replaced.
- Then: the first grid put into the page has the image of the picture in every link and no letter; the replacement is saved.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-22 The first run
- Given: a new installation with the first-run wizard; synced links with marks arrive.
- When: the grid is shown.
- Then: the tiles show letters with the second tooltip line; the wizard has no new step and no new text.
- And: a link whose picture is on this computer, arriving while the wizard is open, is drawn with its picture.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-23 The package
- Given: the build.
- When: `npm run zip`.
- Then: two more files than in `main`, and a size within the limit of the build test: 300,000 bytes. If the package does not fit, the run raises the limit to 340,000 (Kier, 2026-12-25) and cuts neither code nor texts for it.
- Verified by: `test/buildZip.test.js`, `dg-97`

### AS-ICU-24 Remove picture where the picture is missing
- Given: AS-ICU-07, the link also has a stored address; Edit link is open.
- When: Remove picture is pressed and then Cancel; then the same with Save.
- Then: after the press the address field with its address, the button, the rules, the sentence and the warning about the other devices are there and the focus is on Choose file…; after Cancel the mark is still in sync; after Save the link has no mark and the tile shows the image of the address.
- Verified by: E2E `dg-113-icon-upload.mjs`

### AS-ICU-25 A damaged local value
- Given: links whose local keys hold: a `data` that begins with `data:image/png`, a `data` that is a number, no `data`, `null`.
- When: a new tab is opened; then Edit link of one of them, the same file, Save.
- Then: the tiles show the letter with the second tooltip line, nothing is requested and no error is thrown; the row shows "Not on this computer"; after the save the tile shows the picture and the mark is the same.
- Verified by: E2E `dg-113-icon-upload.mjs` and unit tests of `iconPictureStore`

### Affected earlier scenarios

The row changes only while `Custom` is chosen. Expectations change in eleven scenarios: `dg-86`, `dg-92`, `dg-94`, `dg-110` (the name, the height or the Tab order of the row), `dg-51` (it takes the first ordinary button of the form for Cancel; Choose file… comes earlier now), `dg-100` (the text of the row on the sample page), `dg-97` (the number of files), `dg-91` (the text of the Reset grid dialog), `dg-98` and `dg-95b` (that text takes one line more in a narrow window and at a font of 24 px, so the card is a line taller), `dg-40` (it took the picture of a control before its focus where the control lay, now under the footer of a dialog that scrolls). The others that use `Custom` stay green, and so do those that look for the error of a dialog by `role="alert"` (`dg-17`, `dg-24`, `dg-25`, `dg-57`, `dg-58`, `dg-101`): none of them is rewritten.

## Measured

The first three on a prototype (private notes, `prototype.patch`), the last two on the finished code; `main` `7afe141`, Chromium of the E2E stand:
- all formats of AS-ICU-04 draw; HEIC, a fake and an empty file fail to load; a 48-megapixel PNG takes 44 ms, a 24-megapixel JPEG 228 ms;
- an SVG with `foreignObject` read through a `blob:` address makes the canvas unreadable, through `data:` it does not;
- 200 pictures of 40,000 characters: 8,015,600 bytes, written in 42 ms, read in 12 ms; Chrome refuses at about 10 MB;
- the finished dialog, Edit link at 1280 px with `Color` `None` (`Auto` adds 23 px): 827 px before a choice, 707 px with a picture chosen now, 724 px with a stored one (the warning adds a line), 844 px after Remove picture of a stored one, 770 px when the picture is missing. At 1280×800 the dialog has 768 px, so it scrolls before a choice and after Remove picture, and by 2 px when the picture is missing;
- the package: 288,753 bytes, 8,469 more than the 280,284 of `main` at `cf48f30`; the two new modules are 3,506 of them compressed, `src/newtab.js` 3,185.

## Review focus

- **Scenarios and states:** the order of the two writes and what is left after a failure of each; the removal of pictures with two tabs and with a link on its way; a dialog open over a change of another tab; Save, Cancel and a second choice during the reading of a file.
- **Look and layout:** the height of the dialog before a choice; the card in both themes; the error between the button and the rules, never two errors at once; 320 px and low windows.
- **Accessibility and texts:** is it clear before the choice that the picture stays on this computer, and on the other computer why there is a letter and what to do; the focus after a choice and after a removal; the full circle of Tab in three states.
- **Safety:** nothing of a file reaches the page except the redrawn picture; the file name goes through `textContent`.

## Accepted exceptions

1. The dialog with `Custom` and no picture is taller than an 800 px window and scrolls: the rules must be read before the choice (K6, K7), and `Custom` is rarely open.
2. A link deleted here and brought back by a late write of another device shows the letter with the explanation: its picture was removed with the delete.
3. A picture whose link was deleted on another device stays on this computer until the next change of a picture here.
4. A photo loses detail: 128×128 is all that is kept. The largest cell is 40 px, 120 px on a 3x screen.
5. The tooltip is the browser's own and is not shown for keyboard focus. The dialog says the same, and assistive technology reads the tooltip as the description.
6. The unit "10 MB" is 10 × 1024 × 1024 bytes.
7. A choice of another file, or a removal, on a computer without the picture removes the old picture from the computer that had it, at its next such save. The dialog says it before the choice on every computer, in the explanation or under the card.
8. While a link of the order never arrives, unused pictures are not removed. They are small. The next save that changes a picture, made when all links are here, removes them.
9. A copy of the file that was saved again is another file, even if it looks the same: the dialog does not say after the choice whether the file is the one of the other computer.
10. The picture goes with the extension, its data or the Chrome profile. The dialog does not say so; `docs/privacy.md` does.
11. In a low window at a large font (640×400 and 320×568 at 24 px) the row `Picture` is taller than the dialog: after `Custom` is chosen the dialog scrolls to the row by the rule of decision 1, and the option, which keeps the focus, is above the visible part. The next Tab goes to the first control of the row (the address field, or Remove picture on a card), which the browser scrolls into view.

## Non-goals

- Carrying pictures to another computer: a file of icons, export, import, Google Drive (K3 of the idea; idea 5 decides). No text here, in the privacy page or in the listing mentions it. (Since run 80 the grid file of `docs/grid-backup.md` carries them.)
- Dropping a file on the dialog or a tile, pasting a picture.
- Cropping, zoom, a choice of the background, a library of pictures.
- Downloading and keeping a picture given by address.
- Pictures on weather and system tiles; pictures in the first-run wizard.
- New screenshots for the store, the promo tiles and the README: run №79 (`app-icon`) makes them.
- A permission: none is added (`unlimitedStorage` is not needed).
