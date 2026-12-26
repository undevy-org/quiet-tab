# New extension icon, promo tiles and pictures

## Status

`implemented`

Run №79 (`app-icon`), idea 15. The extension gets the new icon that Kier approved, the store gets the promo pair he approved, and the six pictures of the store listing and the README are taken again, once, for everything that changed the look since the last ones (runs №75 to №79).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage does not change. `src/`, `manifest.json` and `rules/` do not change either.

Amends:
- `docs/icon-svg-store-texts.md`: the drawing (a dark rounded square with a white dot) and decision 1 (the PNG files are the source and the SVG repeats them). From now on all five files are one approved set.
- `docs/visual-language-moments.md` decision 6, AS-VLM-16: the promo tiles are no longer on the light wallpaper, and their three alignment numbers (the middle of the grid, one left edge, the cut of the last column) belong to the old composition.

Related: `docs/tile-groups.md` (run №77), `docs/icon-upload.md` (run №78), `docs/tile-text-align.md` (run №75), `docs/size-for-all.md` (run №76), `docs/grid-backup.md` (run №80, the pair of this run); `store/listing.md`, `README.md`.

Visual reference, in the private notes: `superpowers/mockups/2026-12-24-app-icon/` (the approved icon files and the small promo tile) and `superpowers/mockups/2026-12-25-app-icon-promo/` (`marquee-real-549.png`, the approved marquee, and the check that led to it). The look of the clean marks (samples made before `GitHub` was added in the wizard): `2026-12-24-app-icon/screenshots-clean/` and `2026-12-24-app-icon/promo-src/swap-glyphs.mjs`. The approved files are never edited.

## Problem

The icon is a black rounded square with a white dot. The product has a design system with a shimmering gradient now, and the icon says nothing of it; on a dark tab strip the square merges with the strip. The promo tiles carry the old icon. The pictures of the listing and of the README show the page as it was before runs №75 to №78, and some site icons in them stand on white squares.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-24 | The five icon files are approved as they are (translated: "I like everything except the trial promo tiles"; "All correct"). | decision 1, AS-ICN-01 |
| K2 | 2026-12-24 | The promo pair is approved as two files (translated: "This pair of promo tiles I approve"). The marquee of this pair is replaced by K7. | decision 3, AS-ICN-05 |
| K3 | 2026-12-24 | The pictures of the store and the README are cleaned too: no site icon on a white square (translated: "All correct, that has to be cleaned as well"). | decision 4, AS-ICN-06 |
| K4 | 2026-12-24 | The approved promo is checked against the tiles after run №75 and after idea 17; a visible difference is a question to him, and without his word the file does not change. | decision 3, AS-ICN-05, K7 |
| K5 | 2026-12-24 | The six pictures are taken once, in this run, for all the runs before it. He looks at them before the merge. | decision 5, AS-ICN-07 |
| K6 | 2026-12-25 | The run goes in a pair with run №80, after runs №77 and №78. | "Checked after №77 and №78" |
| K7 | 2026-12-25 | Q-40: the marquee is rebuilt with the present look of the tiles, and the new file is approved (translated: "Yes, I take B", to the question "Do you approve the new promo file (B)?", with the comparison and the file itself seen). | decision 3, AS-ICN-05 |
| K8 | 2026-12-26 | The six pictures are approved as they are (translated: "Yes, we take them", to the question "Do we take these six pictures for the store and the README?", with the six files, their SHA-256, the author's list of 15 clean marks, the coloured squares that stay and the grey `G` of Gmail in the wizard shown to him). | decisions 4 and 5, AS-ICN-06, AS-ICN-07 |

**Ruling** (chosen by the author, not said by Kier):
- R1. No `<link rel="icon">` on the page. Chrome shows the icon of the manifest on the tab of the extension's own page, and the approved set has no separate tab icon. Checked in the real browser with the extension loaded on 2026-12-26: the icon is on the tab of `chrome://newtab` (dark strip) and of the settings page (light and dark strips) (notes, `superpowers/mockups/2026-12-26-app-icon-tabs/`). Cost if wrong: one file and one line.
- R2. The two promo files are copied, not rendered in this run. A second render of the same composition can differ from the approved file by the smoothing of the letters (on the first marquee 229 of 784 000 pixels, 24 of them by more than 8 of 255), so its hash could not be the approved one. Cost if wrong: none for the user.
- R3. The capture script never writes into `store/promo/`. It builds the pair into a folder of its own, the marquee from a stored copy of the grid that the approved file was made of, and compares it with the files there: more than 200 pixels that differ by more than 8 levels of 255 fail the script (24 was the smoothing of letters on another machine). It also compares the present dark grid of the page with that stored copy; a difference there is a warning, and the question goes to Kier (K4). The three alignment checks of the old light composition go away with it. Cost if wrong: a flag of a private script.

## Decisions

1. **The icon.** Five files replace the five files of the same names in `icons/`, byte for byte: a rounded square with the gradient (blue top left, violet top right, pink bottom left, orange bottom right) and a white dot at the upper right. The 128 px file has transparent margins of 16 px, as the store advises; in the small ones the square fills the file almost to the edge (margins of 2, 1 and 0 px at 48, 32 and 16). The corners outside the rounded square are transparent in all four. `manifest.json` names the same four paths and does not change.

   | File | SHA-256 |
   |---|---|
   | `icons/icon16.png` | `bb4b7b4ab6e371a49ed56996ffa97bc7818bcafbcf4516ca64dbe1d568eb6125` |
   | `icons/icon32.png` | `b967187d303674ba9036faf3d678cade2da0e2e0807ed559748aaecfe07cdef6` |
   | `icons/icon48.png` | `500f93c5cd38d5c25162ca52b426697736dbf8da930dc1a085a4547fd6484b02` |
   | `icons/icon128.png` | `78e8b77e0490eccb8349f3eae606b4e858835d9cb10af792c91c1ec4f727066d` |
   | `icons/icon.svg` | `5165b1eb72ec4c2f6be48b4fb3babd44a61d4b10d911a8542b0107e82037e37f` |

2. **`icons/icon.svg`** is the drawing of the 128 px file. The 16, 32 and 48 px files have drawings of their own (a larger square, no soft shadow of the dot at 16 px), kept in the private notes. It is not packed, as before.
3. **The promo tiles.** Both are dark. The two approved files are copied byte for byte.

   | File | SHA-256 | What it shows |
   |---|---|---|
   | `store/promo/promo-marquee-1400x560.png` | `9f06a670414c02110d23dff006434584e4b7393ce4f17250c19e2a7e0e1e9ca2` | the icon in the grid, in the place of a 2×2 tile, with its own light; the other tiles are grey; the name and "Your links and local weather. Nothing else." at the left |
   | `store/promo/promo-small-440x280.png` | `a2532c4783a304c7b0a5380411419ebbf1323e4af6b0d323f92021d7dfdd6143` | the icon with its own light and the name under it, no other words |

   The marquee is the second approved file (K7). The first one, of 2026-12-24, was made before run №75: the names of `YouTube`, `Linear`, `MDN`, `Duolingo`, `Letterboxd` and `Spotify` stood at the left of their tiles, and the product centers them now. The second one is the same composition with the present grid; the grid and the icon stand 11 px further left, so that the round icon of `Spotify` is whole at the right edge. The small tile has no grid and stays the file of 2026-12-24. All 29 site icons of the grid that the marquee is cut from (18 of them are seen on it) are one-colour marks of the same set (`#f3f1ed`), so that the icon of the extension is the only colour there.
4. **Site icons in the six pictures.** The pictures show the real icons of the sites. Fifteen of them, whose file has a square behind the mark (white, dark or coloured), are drawn as clean marks: `Notion`, `Wikipedia`, `Vercel`, `MDN`, `Substack`, `Linear`, `Claude`, `Airbnb`, `Dropbox`, `Hacker News` and `IMDb` in the grid (11), `ChatGPT`, `X`, `GitHub` and `Amazon` in the first-run wizard (4; `GitHub` of the grid has no square, its address gives another file). The list is closed and chosen by the author, not by Kier: he sees the result in the six pictures (AS-ICN-07). Other icons with a coloured square (`Stripe`, `Trello`, `Duolingo`) stay as the sites give them. `Substack`, `Linear`, `Claude`, `Airbnb` and `Dropbox` are in the colour of the brand; the marks that are black by themselves are `#111111` in the light theme and `#f3f1ed` in the dark one. For `Hacker News` and `IMDb` the square is the mark itself; it stays, with rounded corners. The marks are of Simple Icons (CC0); the trademarks belong to their owners, and `store/listing.md` says so.
5. **The six pictures** replace the files of the same names. They are taken by the script of the private notes from the built extension at the head of this branch, after runs №77 and №78 are in it, with the tiles of `store/screenshots/layout.json` (not changed).

   | File | Size | Scene |
   |---|---|---|
   | `store/screenshots/1-grid-light.png` | 1280×800 | the grid, light theme |
   | `store/screenshots/2-grid-dark.png` | 1280×800 | the grid, dark theme |
   | `store/screenshots/3-edit-link.png` | 1280×800 | edit mode with `Edit link` open on YouTube, `Icon` at `Site` |
   | `store/screenshots/4-first-run.png` | 1280×800 | step 2 of the first-run wizard, on the light wallpaper |
   | `docs/screenshot.png` | 2560×1600 | the grid, light theme |
   | `docs/screenshot-dark.png` | 2560×1600 | the grid, dark theme |

   The scenes do not change. The row `Picture` of run №78 is not on the third picture: it is there only while `Icon` is at `Custom`. The edges of the tiles behind its backdrop are those of edit mode, `--tile-edge` at 64 % (`docs/tile-groups.md` K6).
6. **The package.** The four PNG files grow from 7 715 to 10 733 bytes; the archive grows by 3 256 bytes, with the same number of files: from 298 010 bytes on `main` `01274a5` to 301 266 (51 files). The limit is a guard of this repository against accidental growth (`test/buildZip.test.js`), not a limit of the store. The former guard, 300 000 bytes, had no room for it after run №80, so this run raises it to 340 000 bytes (Kier allowed it on 2026-12-25) in both places: `test/buildZip.test.js` and the limit of the private E2E check of the archive.
7. **Texts.** No text of the page, of the manifest or of the description in the store changes. `store/listing.md`: the note on site icons, of the screenshots and of the marquee, also names the clean marks, and "marquee tile" stays true. `CHANGELOG.md`: a line under `[Unreleased]` that says the new icon takes the place of the dark rounded square, and that it is not in the published 0.2.0 (the head of that section still says that everything in it ships as 0.2.0). The line of the Release section about that square stays: it tells what version 0.2.0 was published with.

## Contrast of the icon

Measured on the approved 32 px file: the edge of the square against the surfaces of Chrome's standard theme, the worst place and the median.

| Surface | Worst | Median |
|---|---|---|
| light tab strip `#d6e2fb` | 2.7 | 2.9 |
| light active tab `#ffffff` | 3.5 | 3.8 |
| dark tab strip `#1f2020` | 4.2 | 4.4 |
| dark active tab `#3c3c3c` | 2.8 | 2.9 |

The old icon had 1.1 on the dark strip and 1.7 on the dark active tab. The white dot against the gradient: 3.6 to 4.0. Kier saw these numbers before he approved the files (Accepted exceptions 1 and 2).

## Checked after №77 and №78

This specification was written on `main` `7afe141` with prototypes of both runs and checked again on 2026-12-26 on `main` `f9605aa`, where both are merged.
1. **The marquee.** The grid taken from the real `main` equals `grid-dark-real.png` of the notes in every pixel, and the marquee built from it equals the approved file in every pixel and in its SHA-256. The marquee has no question left. The edge of a tile, which became 64 % of the text colour after the prototypes (`docs/tile-groups.md` K6), is drawn on hover, in edit mode, on the hint tile and on stale weather; the marquee shows none of these.
2. **The six scenes** hold: eight rows in the wizard, `Edit link` opens with `Icon` at `Site` and without the row `Picture`, 14 columns and 36 tiles (29 links, 4 weather, 3 system). Against the prototypes the pictures differ by the shimmer of the site icons (at most 102 pixels by more than 8 levels of 255, the largest difference 28), and the third one by the stronger edge behind the backdrop (at most 5 levels). No tile of `layout.json` has a picture of its own.
3. **The archive:** 288 753 bytes on `main`, 292 009 with the new icon (plus 3 256), 50 files in both; 7 991 bytes are left under the guard.

Checked once more on 2026-12-26 with `main` `01274a5` (run №80) merged in. The grid of the marquee is the stored one, and the marquee built from it equals the approved file in every pixel. All six pictures were taken again into a folder outside the repository: the four of the store equal the approved files in every pixel; the two of the README differ by 103 (light) and 74 (dark) pixels by more than 8 levels, the largest difference 28, all of them inside four icons that come from the network, and the eye sees no difference. The approved files stay. The archive is 301 266 bytes, 51 files (decision 6).

If `main` moves on before the pictures are taken (run №80 is the pair of this one), the grid of the marquee is compared once more. Any difference that the eye can see on it is a question to Kier, with a picture; without his word the file does not change.

## Acceptance scenarios

The width of the window, the keyboard, an empty grid, errors and repeated actions have no scenario here: no code of the page changes, and AS-ICN-08 holds that.

### AS-ICN-01 The five icon files are the approved files
- Given: the head of the branch.
- When: SHA-256 of the five files in `icons/` is computed.
- Then: each equals its row in decision 1.
- Verified by: `test/storeAssets.test.js` (a unit test, so that it runs on every head; a repeated E2E run may be left out when only a picture changed).

### AS-ICN-02 Chrome gets the new icon in all four sizes
- Given: the extension is loaded.
- When: the page reads `chrome.runtime.getManifest().icons` and loads each file it names.
- Then: there are exactly the sizes 16, 32, 48 and 128; each file is a square of its size, its bytes have the hash of decision 1, and its four corner pixels are transparent.
- Verified by: E2E `dg-114-app-icon.mjs`.

### AS-ICN-03 The tab shows the icon of the extension
- Given: the new tab page, and the settings page that Chrome opens from the details of the extension.
- When: either is open.
- Then: the document has no `<link>` with `icon` in its `rel`, so nothing replaces the icon that Chrome draws on the tab. In the tab strip the square and the dot are told apart at 16 px, light and dark.
- Verified by: E2E `dg-114-app-icon.mjs` (no such link on both pages); design review only for the look (Chrome draws the strip, a page cannot read it), by a picture of the real strip with the extension loaded.

### AS-ICN-04 The package holds the four PNG files and not the drawing
- Given: `npm run zip`.
- When: the archive is listed.
- Then: it has `icons/icon16.png`, `icon32.png`, `icon48.png` and `icon128.png`, no `icons/icon.svg` and no `store/` file; the number of files is that of `main`; the size is at or under the guard of `test/buildZip.test.js`.
- Verified by: `test/buildZip.test.js`; E2E `dg-97-visual-language-font-glow.mjs` g1.

### AS-ICN-05 The promo tiles are the approved files
- Given: the head of the branch.
- When: SHA-256 of the two files in `store/promo/` is computed, and their headers are read.
- Then: each hash equals its row in decision 3; 1400×560 and 440×280, 8-bit RGB with no alpha.
- Verified by: `test/storeAssets.test.js`.

### AS-ICN-06 The six pictures show the page as it is
- Given: the six files of decision 5.
- When: they are looked at next to the page of this branch, seeded with the same tiles.
- Then: sizes as in the table, 8-bit RGB with no alpha; the surfaces, the tones of the weather, the place of the names and the system tiles are those of the page; the 15 icons of decision 4 are clean marks (11 in each picture of the grid, 4 in the wizard), and no site icon stands on a white or dark square of its own; no waiting ring, no letter in place of an icon, no status text, no tooltip; the third picture has `Edit link` open on YouTube, the fourth has eight starter rows.
- Verified by: `test/storeAssets.test.js` (sizes, no alpha); the checks of the capture script (it stops when it did not change exactly 11 or 4 icons); design review for the look.

### AS-ICN-07 Kier has seen the six pictures
- Given: the six files at the head of the branch.
- When: the run is about to be merged.
- Then: Kier's "yes" to these six files is written in the description of the pull request with their SHA-256; a file taken again after his "yes" and visibly different goes to him again. A file taken again with no visible difference (the shimmer of the site icons, "Checked after" 2) keeps his "yes": its new hash replaces the old one in the description, with the number of pixels that differ.
- Verified by: design review only (a person's decision); the independent verifier compares the six SHA-256 of the description with the files of the head.

### AS-ICN-08 Nothing else changes
- Given: the branch and its merge base with `main`.
- When: `git diff --stat <merge base> -- src manifest.json rules scripts store/screenshots/layout.json` is run.
- Then: it is empty. The page, its texts, its behaviour and the permissions are those of `main`.
- Verified by: the command, by the independent verifier.

## Review focus

- Scenarios: that the manifest, the archive and the page all lead to the new files; that no old drawing is left anywhere (`icons/`, `store/`, `docs/`, texts that describe it).
- Visual: the six pictures against the page of the branch, tile by tile, both themes; the clean marks of decision 4 at the size of their neighbours; the marquee against decision 3. The drawing of the icon and the composition of the promo tiles are approved: a remark on them goes to Kier, it is not a fix.
- Accessibility and copy: `store/listing.md`, `README.md` (the alternative text still describes the picture) and `CHANGELOG.md` against what the pictures show.

## Accepted exceptions

1. The contrast of the icon is under 3:1 on the light tab strip (2.7 worst, 2.9 median) and on a dark active tab (2.8 and 2.9). Kier approved the files with these numbers.
2. The white dot is at 3.6 to 4.0 against the gradient; the aim of the idea was 7. Same approval.
3. The six pictures show 15 site icons that differ from what Chrome shows for these sites (decision 4). Kier asked for it.
4. `Gmail` in the wizard has the grey `G` of Google on a light circle: this is what the icon service gives for its address, and the page shows the same. It is not a letter in place of an icon.

## Non-goals

- Another drawing of the icon, a separate tab icon, an icon that follows the theme.
- Any change of the page, the manifest, the version or the permissions.
- New scenes, new words or a new order of the pictures; a picture of the row `Picture` of run №78 or of the window of run №80.
- Uploading to the Chrome Web Store: Kier does it by hand after the run. The package cannot go with the version it has: 0.2.0 is published, and the store does not take the same version twice. The new icon reaches the users with the next release, which raises the version; that is a step of the release, not of this run. The two promo tiles show the new icon, so they go together with that package. The four screenshots show the page after 0.2.0 (runs that are not published yet), so they go with it too.
