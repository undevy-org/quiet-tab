# Icons of our own: one soft outline family

## Status

`implemented` (spec gate passed; the final design review is the gate of the merge)

Run №92. The drawings were accepted by the owner on 2026-12-28; `link` was drawn after it, for run №89.

## Decisions (owner, 2026-12-28)

1. Every icon of `src/icons.js` is drawn by this project on a grid of its own. No icon is copied or vendored.
2. The style: the composition people know, the forms soft and full. The redrawn set is accepted as a whole.
3. `THIRD_PARTY_LICENSES.md` carries no icon notice, because no icon geometry of another project is left in the code.

## What changes

1. All 32 drawings of `ICON_PATHS` are replaced. The names, the meanings, the places, the sizes and the stroke rule
   (`docs/design-system.md`, "Icons") stay. The thermometer is wider; vertices of chevrons, arrows and the check are
   rounded; containers have long smooth corners; the eye, the drop and the gear are fuller.
2. The rules of the family are `docs/icons.md`; the whole set on the grid is `docs/icons-guide.html`
   (`node scripts/build-icon-guide.mjs`). `test/iconStyle.test.js` checks the rules a test can check.
3. The icon line of the README's third-party list and the icon notices of `THIRD_PARTY_LICENSES.md` go. The privacy and
   package tests follow.
4. `link` of run №89 (`docs/confirmations.md`, the sign of `Add link` in the Add menu) is drawn in this family: two full
   arches and a bar. `trash2`, which run №89 stopped using, is gone. This work is merged only after run №89, so no drawing
   of an earlier set comes back.

Data compatibility: not required (no-users policy, `agent-config/CLAUDE.md`). Nothing stored changes.

## Where the icons are seen

The three system tiles (`grid3x3`, `plus`, `settings`, created at 20px) and the hint tile `Set a city`; the weather tiles (`thermometer`, `droplet`,
`wind`, `sun` at 16px, drawn at 24px on a 2×2 tile) with their `refresh` sign and the `mapPin` of the hint tile; the badge
of edit mode (`minus` at 12px); the panel of edit mode (`scaling`, `layoutDashboard` and others); the Add menu (`link`
for `Add link`, the glyphs of the hidden weather tiles); the screen of an unreadable grid; every
window: `Settings` and its sections, `Add link` and `Edit link`, `Edit weather`, the city picker, `Backup and import`,
`About`, the confirmations, the first run.

## Acceptance scenarios

### AS-OI-01 The system tiles
- Given: a grid at cells 72px, both themes, device scale 1 and 2.
- When: the new tab is open.
- Then: `Edit grid`, `Add` and `Settings` show their icons in the middle of the tile (the drawing centred to half a unit),
  as large and as heavy as each other; the plus keeps its half pixel nudge and has whole dark pixels.
- Verified by: design review only (optical size and weight are judged by eye); `test/iconStyle.test.js` checks the field, not
  the centring.

### AS-OI-02 The weather tiles
- Given: a stored city, tiles 1×1, 2×1 and 2×2, a fresh forecast, and then a failed one.
- When: the tiles are shown, then retried.
- Then: the four metric glyphs are told apart without the label (a drop is not a pin), the `refresh` sign at 12 and 14px
  is a circle of two arrows with no blot, and no gap of a glyph closes at 16px.
- Verified by: design review only; the behaviour by the weather scenarios of `.private/e2e`.

### AS-OI-09 The Add menu
- Given: a grid with a weather tile hidden.
- When: the Add menu is open.
- Then: `Add link` has a chain link of two arches and a bar, told apart at its size, centred beside the words, as heavy as
  the glyphs of the weather items below.
- Verified by: design review only; the menu's behaviour by `dg-124` of `.private/e2e`.

### AS-OI-03 Edit mode
- Given: edit mode on, links and weather tiles on the grid.
- When: the panel and the badges are shown.
- Then: the `minus` of the badge reads at 12px; the panel icons stand centred beside their words.
- Verified by: design review only.

### AS-OI-04 The windows
- Given: each window of the list above, in both themes.
- When: it is open.
- Then: every icon is drawn (no empty box), centred beside its text or in its square button; `eye` and `eyeOff` share the
  contour and the pupil, so a switch between them does not move the drawing; the check of a starter link of the first run reads at 12px.
- Verified by: design review only; the windows' behaviour by their scenarios of `.private/e2e`.

### AS-OI-05 First run and an empty grid
- Given: a fresh profile.
- When: the wizard opens and after it is left the grid has the system tiles and the hint tile.
- Then: the icons of the wizard and of the hint tile are drawn as above.
- Verified by: design review only; the wizard by its scenarios of `.private/e2e`.

### AS-OI-06 Narrow and low pages
- Given: widths 320 and 500px, height 600px.
- When: the grid, the Add menu and the windows are open.
- Then: sizes and places of the icons are those of the build before; no page gets a scroll because of them.
- Verified by: the layout scenarios of `.private/e2e` against the base; design review.

### AS-OI-07 Keyboard, screen reader, quick presses
- Given: any control with an icon.
- When: it is focused, named by a screen reader, or pressed twice quickly.
- Then: the wrapper of the icon is `aria-hidden`, the accessible name, the Tab order, the target size and the focus ring
  are unchanged, and the drawing takes no pointer target of its own.
- Verified by: the scenarios of `.private/e2e` that read names and order; `test/icons.test.js`.

### AS-OI-08 The guide and the license files
- Given: the repository and the package.
- When: the guide is built and the license list is read.
- Then: the guide holds every drawing of `src/icons.js`; `THIRD_PARTY_LICENSES.md` and the README list no icon set.
- Verified by: `test/iconStyle.test.js` (the guide); the license list and the README by the independent check of the PR.

There is no new text, state or error: the empty, error and large-data paths are those of the features that show the icons.

## Review focus

1. Recognition at the smallest sizes used: `minus` and the check at 12px, `refresh` at 12px, the weather glyphs at 16px,
   the eyes in the `On tile` chips at 16px.
2. Optical size and weight between neighbours: the three system tiles, the four weather glyphs, the buttons of one window.
3. Pairs that must not jump: `eye` and `eyeOff`, the chevrons, `upload` and `download`.
4. Both themes, device scale 1 and 2, muted and disabled colours.
5. The documents agree with the screen: `docs/design-system.md`, "Icons", the sample page, `docs/icons.md`.

## Accepted exceptions

- A plain cross, plus or bar looks like any other icon of its kind; the owner asked for familiar compositions.
- The plus of the Add tile is moved by half a pixel (`docs/design-system.md`, "Icons"), as before.
- A weather glyph drawn at 24px keeps the stroke 2: the stroke goes by the size the icon is created with.

## Non-goals

- New icons.
- Changes of sizes, stroke tokens, colours, layout or texts.
- The icon of the extension and the icons of sites.
