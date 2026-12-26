# Icon source, promo tiles and store texts

## Status

`implemented`. No change to `src/`, `manifest.json`, `rules/` or the PNG icons: the new tab page and the store package
are those of `main`.

> **Amended by `docs/app-icon.md`** (run 79): the drawing of the icon (a gradient square with a white dot) and decision 1: the five files of `icons/` and the two promo tiles are one approved set, held byte for byte by `test/storeAssets.test.js`. The table and the scenarios below describe the icon of 0.2.0.

Data compatibility: not required (no-users policy, `agent-config/CLAUDE.md`).

## What changes

| Where | Before | After |
|-------|--------|-------|
| `icons/icon.svg` | a dark rounded square, a white ring and a white dot | the drawing of `icons/icon128.png`: a dark rounded square (`#111318`, 113 of 128 units, corner radius 25) and a white dot top right (center 90.5, 38.5, radius 15.5); no ring |
| `store/promo/` | absent | `promo-small-440x280.png` and `promo-marquee-1400x560.png`, the promo tiles of the store listing |
| `store/listing.md` | "Small tiles show just the icon, larger ones add the name and the address." | "Small tiles show just the icon, wide ones add the name, tall and large ones add the name and the address."; a section naming the promo tiles, with the same note on third-party icons and names as the screenshots |
| `README.md`, `docs/privacy.md` | "favorites", "desktop grid" in prose; the README names three tile sizes | "links", "grid"; the README names the four sizes |

## Decisions

1. The PNG icons are the source of truth: they are what Chrome and the store show. `icon.svg` is not named by the
   manifest and is not packed (`scripts/build-zip.mjs`), it is the editable source only, so it is redrawn to match
   them, not the other way round.
2. The listing sentence follows `favoriteTileText`: 1×1 no text, 2×1 the name, 1×2 and 2×2 the name and the address.
3. File names in the README's file table (`src/desktop*.js`, `src/favorite*.js`) stay: they are identifiers.

## Acceptance scenarios

### AS-I-1 The SVG icon is the PNG icon
- Given: `icons/icon.svg` rendered at 128×128 and `icons/icon128.png`.
- When: the two are compared.
- Then: both show one dark rounded square from 8 to 121 on each axis with corner radius 25 and one white dot of radius 15.5 centered at
  (90.5, 38.5); the SVG has no other shape; differences are limited to antialiased edge pixels.
- Verified by: design review only (a static file that the extension never loads).

### AS-I-2 The new tab page and the package are unchanged
- Given: any state the E2E scenarios seed.
- When: the page is used as in those scenarios; `npm run zip` is run.
- Then: every check of the full E2E suite passes on this head against `origin/main`;
  `git diff origin/main -- src manifest.json rules icons/*.png scripts` is empty; the archive has no `icon.svg` and no
  `store/` file.
- Verified by: E2E, the whole suite; `test/buildZip.test.js`.

### AS-I-3 The texts say what the page does
- Given: `store/listing.md`, `README.md`, `docs/privacy.md`.
- When: they are read against the page.
- Then: the listing names the text each tile size draws as the page draws it; the prose of the README and of the
  privacy policy says link and grid, not favorite or desktop; no statement about data, permissions or requests changes
  its meaning.
- Verified by: design review only; `test/privacyDocs.test.js` keeps its pins.

### Texts

The listing sentence above. The same sentence replaces the old one in the store draft (the owner pastes it).

## Review focus

- Scenarios: that nothing the extension loads or packs differs from `main`.
- Visual: `icon.svg` against `icon128.png`; the promo tiles show the same icon and no text the page contradicts.
- Accessibility and copy: the listing sentence against `favoriteTileText`; vocabulary of the README and the privacy
  policy; that no privacy statement changed its meaning.

## Accepted exceptions

1. `README.md` keeps one long dash in a sentence this change does not touch.

## Non-goals

- Any change to the page, the manifest, the PNG icons or the package.
- Publishing: the owner submits the store draft by hand.
