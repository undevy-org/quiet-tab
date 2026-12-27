# Visual language, stage 3: bright wallpaper in special moments, the waiting ring, the yellow accent, five components drawn ahead, new store materials

## Status

`implemented`

> **Amended by `docs/confirmations.md`** (run 89): decision 3: on a tile without data the ring takes the place of `Retry`, not of the dash, and the box keeps its size.

> **Amended by `docs/first-run-city.md`** (run 86): decision 4 and M4: the strip of steps, `Continue` and `Finish` are no longer yellow.

> **Amended by `docs/app-icon.md`** (run 79): decision 6, AS-VLM-16: the promo tiles are dark and approved files, no longer on the light wallpaper; their three alignment numbers belong to the old composition. The six pictures are taken again, with clean marks for 15 site icons.

> **Amended by `docs/tile-text-align.md`** (run 75): at `Right` in a 1×2 and a 2×2 tile the small ring of decision 3 stands in the left upper corner, where the refresh sign is.

> **Amended by `docs/app-theme.md`** (run 73): the dark theme is that of the system or the one chosen in the settings; decision 5: `.choice-row` has its first consumer, the theme.
>
> **Amended by `docs/app-settings.md`** (run 70): the pressed yellow tile is `Edit grid`; the empty grid is a grid with the three system tiles only.

Run №65 (`visual-language-moments`), backlog row 193: stage 3, the last stage of the redesign of the visual language after the Dafi references (idea 10 of the private idea list, decisions of Kier 1 to 15 of 2026-12-06 and his answers of 2026-12-21, below), with backlog row 190 (the composition of the marquee promo tile). Stage 1 is runs №60 and №61, stage 2 is runs №62 and №63.

> **Superseded in part (run 68, `docs/visual-style-fill.md` decision 1):** the yellow button of the first-run wizard has its dark edge only with `prefers-contrast: more`; decision M8 (a 3:1 edge) now holds for the fields one types in.
>
> **Amended by `docs/tidy-up.md`** (run 69): decision 5 and Ruling 3: `.action-strip` has its first consumer, "Grid tidied." with Undo; the package limit is 280 000 bytes (300 000 since 2026-12-24).

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). Nothing stored changes: no key, no field, no schema. Everything lives in CSS tokens and rules, in the markup that `src/newtab.js` builds, in one field of the pure weather model, in the sample page and in image files outside the package.

Related: `docs/design-system.md` (updated by this run), `docs/visual-language-foundation.md`, `docs/visual-language-font-glow.md` (the glow, the grain and its ceiling), `docs/visual-language-controls.md` (buttons), `docs/small-defects.md` (the wizard's sticky row), `docs/onboarding-wizard.md`, `docs/first-run-empty-desk.md` (the veil and the reveal), `docs/unreadable-grid-reset.md`, `docs/weather-reliability.md`; code: `src/design-tokens.css`, `src/controls.css`, `src/surfaces.css`, `src/newtab.css`, `src/newtab.js`, `src/weatherTiles.js`, `scripts/build-sample-page.mjs`.

Visual reference: private notes repo, `superpowers/mockups/2026-12-21-visual-language-moments/`: `compare.html` (the variants), `approved.css` with `accent-continue.jpg` (the chosen look of the wizard), `components.png` (column B), `proposed-wallpaper.css` (the mechanism of decision 1), `measure-wallpaper.mjs` with `measure.py` (the numbers of Live measurement 2). The mockups are CSS over the live extension; where a mockup and this text differ, this text wins. One known artefact of the mockup: on the 2x2 and 1x2 tiles the old dots stand beside the ring; in the product they are gone (decision 3).

> **Amended by `docs/window-shell.md`** (run 85): `.choice-row` is gone (status, decision 5, AS-VLM-14): four components stay, and the place of the choice row is taken by the rows of a choice in the window.

## Terms

- **`RUN65_BASE`**: `57c37199e8e1769519f5a11b08b6e017c6a1e918` (`57c3719`), the head of `main` when this spec was written. **`RUN65_BASE_BUILD`**: a build of that commit for the E2E stand.
- **Glow**: the ordinary page texture of run №61 (`html::before`, `html::after`). **Wallpaper**: the bright version of it that this run adds. **Moment**: a state of the page that shows the wallpaper: `wizard`, `unreadable` or `empty`.
- **Empty grid**: a drawn grid in which no link tile, no weather tile and no "Set a city" tile is drawn, so only Settings and Add stand on the page.
- **Waiting**: a weather tile whose data is being requested: the first load, a retry after an error, a retry of a stale tile.
- **Ring**: the coloured spinning circle of decision 3. **Accent**: `--color-accent` (`#f2ce3c`).
- **Ratio**: WCAG 2.x contrast ratio of two opaque colours.

## Intake log

| Date | Raw note | Verdict | Reference |
|------|----------|---------|-----------|
| 2026-12-06 | Kier, idea 10, decision 3: texture only in special places (first run, empty states, waiting for weather), CSS and inline SVG only. | `confirmed` | decisions 1 to 3 |
| 2026-12-06 | Kier, idea 10, decision 11: five components of the reference with no screen yet. | `confirmed`, changed by M5 | decision 5 |
| 2026-12-06 | Kier, idea 10, decision 15: the store and README pictures are taken again at the end; the icon does not change. Row 190: "Yes, clean them up". | `confirmed` | decision 6 |
| 2026-12-21 | Kier, answers M1 to M9 below. | `confirmed` | decisions 1 to 6 |

## Decisions of Kier (the chat of the local Claude Code session, no message id)

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| M1 | 2026-12-21 | First run: "B", the same wallpaper as the page has, but bright, as in the reference. | decision 1 |
| M2 | 2026-12-21 | Empty states: "B, bright wallpaper": the screen of the unreadable grid and the grid with only Settings and Add; the wallpaper fades to the ordinary page with the first tile; the "Set a city" tile is not touched. | decisions 1, 2 |
| M3 | 2026-12-21 | Waiting for weather: "A", a spinning coloured ring instead of the three dots. On a retry it also replaces the arrows in the corner; if the tile has old data, the data stays and the ring stands in the corner. | decision 3 |
| M4 | 2026-12-21 | Accent: the yellow strip of steps and the yellow Finish button together: "We can be bolder with the accent". Continue on step 1 is yellow too. Boundary of this run: the wizard and the new components; Add, Save and the other main buttons of ordinary dialogs stay black. | decisions 4, 5 |
| M5 | 2026-12-21 | Components without a consumer: "B", draw them ahead on the sample page, in the bold look: the counter and the active icon backing are yellow, the strip with an action carries the brand texture; the tag and the choice row have one look, a choice in a form stays black. | decision 5 |
| M6 | 2026-12-21 | Store pictures: "A", four shots (grid light, grid dark, Edit link, the wizard on the wallpaper), the same pair of grids in the README, both promo tiles in the new look. | decision 6 |
| M7 | 2026-12-21 | Marquee: "A", the grid still runs over the right edge, but the cut is clear, about the middle of the tiles, so that it reads as a device. | decision 6 |
| M8 | 2026-12-06 | Text is always AA; fields, switches and buttons keep a 3:1 edge. | all |
| M9 | 2026-12-06 | One idea, three stages; no other feature between them. | Non-goals |

These answers change three decisions of 2026-12-06, on purpose: decision 3 ("one accent strip or button per screen") becomes "the strip and the main button of the first-run wizard"; decision 8 (yellow is rare, the main button is black or light) gets one exception, the wizard; decision 11 ("a component enters the system when it has a consumer") gets one exception, the five components of decision 5.

## Live measurement

**1. The base** (read from the code of `RUN65_BASE`).
- The wizard is `#onboarding-wizard.onboarding-wizard.city-modal`: `.city-modal__backdrop` (black 50 %, so the glow is seen as mud) and `.city-modal__dialog`. The grid under it is veiled (`visibility: hidden`) and `inert`; on close it fades in once (`desk-reveal`, 200 ms).
- `renderDesktop()` has five outcomes: the message of a newer version, the unreadable screen (`.grid-unreadable`), the error of a failed read, nothing yet, the grid. "Empty grid" is a case of the last.
- A waiting tile shows the text `…` (`describeWeatherMetric` returns `primary: "…"`) and `aria-busy="true"`; an error or a stale tile that retries also spins the refresh glyph in the corner (`.weather-tile__retry`, 1 s a turn; still under reduced motion, where a stale tile dims its values to 0.7).
- The progress strip is two 5px pills; the active one is `--border-control`. Continue and Finish are `.button--primary`.
- The accent is drawn in one place only: the pressed Settings tile.
- `html` has no background of its own, so the `body` background covers the canvas; `body::before` and `body::after` are free.

**2. Contrast on the wallpaper** (Chromium, the CSS of `proposed-wallpaper.css`, windows 360x280, 320x600, 500x800, 1280x420, 1280x800, 1920x1080, 2560x1440; the worst pixel of the whole window, and of the 280 by 100 box in its middle where the unreadable message stands).

| Colour on the wallpaper | light, whole window | light, middle | dark, whole window | dark, middle |
|---|---|---|---|---|
| `--color-text` | 9.27 | 11.75 | 5.27 | 6.45 |
| `--color-text-muted` | 3.26 | | 2.33 | |
| `--color-danger` | 3.27 | 4.14 | 2.67 | 3.26 |
| `--color-border-control` | 2.07 | 2.62 | 1.63 | 2.00 |

So only `--color-text` may be written straight on the wallpaper; danger and muted text may not.

**3. The accent.** `#15130f` on `#f2ce3c` is 12.08:1. The accent against the light card is 1.54:1, against the dark card 10.31:1.

**4. The ring.** Against the white tile 119 of its 360 degrees hold 3:1 (the violet and blue arc), against the dark tile all 360. At 20px it fits the 1x1 tile of the smallest cell (56).

**5. The materials.** All seven pictures show the look before stage 1. The marquee: the grid's middle is at y 259, the text column's at 281.5, the visible icon square stands 4 to 6px right of the title, the tile Add is visible for 35 of 58px (row 190).

## Decisions

1. **The wallpaper.**
   - **When.** `<html>` carries `data-page-moment` with one of three values: `wizard` while the first-run wizard is open; `unreadable` while the screen of the unreadable grid is drawn; `empty` while an empty grid is drawn. In that order of precedence; otherwise the attribute is absent. One function decides it from what is drawn, and it is called after every render, on the branches of `renderDesktop()` that return early too, and when the wizard opens and closes. The message of a newer version, the error of a failed read and the moment before the first render keep the ordinary page (Ruling 1).
   - **How.** Two fixed, inert layers behind everything: `body::before` (the gradients) and `body::after` (the grain, the existing `--page-grain-image`, no mask). Without the attribute both have opacity 0, and on a page that has not had a moment yet they have no box at all. With it, the glow's `html::before` and `html::after` go to 0 and the two layers go to `--page-wallpaper-strength` and `--page-wallpaper-grain-strength`, each multiplied by `--page-texture`. No image file, no request, no canvas, no blend mode, no `will-change`.
   - **Tokens.** `--page-wallpaper-strength`: 0.95 light, 0.4 dark. `--page-wallpaper-grain-strength`: 0.05 light, 0.07 dark. `--page-wallpaper-fade`: 400ms. `--page-wallpaper-image`, on the four existing hue tokens:
     ```css
     radial-gradient(80vmax 70vmax at 0% 10%, var(--page-glow-cool), transparent 68%),
     radial-gradient(60vmax 50vmax at 30% -10%, var(--page-glow-violet), transparent 70%),
     radial-gradient(70vmax 60vmax at 100% 65%, var(--page-glow-warm), transparent 68%),
     radial-gradient(70vmax 46vmax at 62% 112%, var(--page-glow-peach), transparent 70%)
     ```
     The ceilings of run №61 (strength 0.35 and 0.147, grain 0.035 and 0.05) stay the contract of the ordinary page and are not raised. The new values are ceilings for the wallpaper: design review may lower them, never raise them.
   - **The fade.** A change of the moment while the page is open crosses over in 400ms by opacity, in both directions, on all four layers together (the glow's two and the wallpaper's two), so that the page never dips between them. The first state of a page load is drawn at once, without a fade: a new tab with an empty grid must not light up on every opening. "The first state" is the first outcome that is drawn after the storage is read (the wizard, the grid, the unreadable screen, a message); until then the page is the ordinary one, as today. With `prefers-reduced-motion: reduce` there is never a fade. Closing the wizard runs the fade and the existing `desk-reveal` side by side.
   - **How the first state stays without a fade.** `transition: opacity var(--page-wallpaper-fade)` is declared only under a second attribute, `html[data-page-fade]`, on selectors that carry it (`html[data-page-fade]::before`, never a bare `html::before`), and only inside `@media (prefers-reduced-motion: no-preference)`. The function of the moment puts `data-page-fade` on `<html>` in the same step as the first CHANGE of the moment after the first state, never with the first state itself, and leaves it there. So a page whose moment never changed has no transition on any layer, and what run №61 fixed about the glow's layers (no transition, no animation) stays true for it without a change of its tests.
   - **Off.** `prefers-contrast: more` sets `--page-texture: 0`, so the page is plain in every moment; forced colors do not draw the two layers (`display: none`), as the glow's; it is a rule of its own, the glow's rule stays as it is.
   - **The wizard.** Its backdrop becomes transparent (only the wizard's; every other dialog keeps black 50 %). Its card has a transparent edge and the shadow `--shadow-moment` (`0 24px 70px rgb(60 50 30 / 18%)` light, `none` dark: there the fill shows the height). With `prefers-contrast: more` the page is plain, so the card is separated the ordinary way: the backdrop is `--surface-backdrop` (black 50 %) again and the card keeps the `--border` edge. In forced colors the transparent edge is drawn as `CanvasText` by the browser. What the backdrop does on a press does not change.
2. **What stands on the wallpaper.**
   - The message "Your grid couldn't be read." is written in `--color-text`, not in danger red (Live measurement 2); its words, `aria-live="assertive"` and place do not change. `Reset grid` keeps its look: its edge is 3:1 against its own fill (against the wallpaper it is less, Accepted exception 8).
   - On the empty grid Settings and Add keep their fills; the focus ring and the dashed edges of edit mode hold 3:1 against the wallpaper under them. Adding the first link, or showing a weather tile, fades the wallpaper out; removing the last tile fades it in. Edit mode does not change the moment.
   - No text is added to the empty grid (Non-goals).
3. **The ring.**
   - **Model.** `describeWeatherMetric` returns `primary: null` instead of `"…"` for the first load and for an error tile that retries; `busy`, `retry`, `stale` and every description stay. `createWeatherMetricTile` draws `span.wait-ring` (`aria-hidden="true"`) inside `span.weather-tile__primary` when `primary` is null.
   - **Place.** First load, any tile: the ring in the place of the value. Error tile that retries: the same, and no glyph in the corner. Stale tile that retries: the values stay and the ring takes the place of the refresh glyph in the corner. A tile that is ready to retry or in the pause keeps the refresh glyph as today. In edit mode the corner is empty, as today: a tile without a value shows the ring in the place of the value, a stale tile that retries shows its values only.
   - **Size and box.** In the place of the value: 20px, 32px on the 2x2 tile, centred in a box of one line of the value (`1lh` high, aligned so that it adds nothing to the line: `vertical-align: top` or a flex box; a baseline box moves the glyph by 2.6 to 5.8px), so that the ring takes the height that the text takes and the tile's content stands where it stands on the base. On the 1x2 tile of the cells 64 and 56 the line is lower than the ring (17.6 and 15.4px), so the ring stands out of its box by the same 1.2 to 2.3px above and below; it is not cut and touches nothing. In the corner: the size and the place of the glyph it replaces, 12px at 4px from the edges, 14px at 6px on the 2x2 tile. The tile's box never changes. The metric glyph stands at the same height as on the base, both while waiting and with the value; what moves it between the two on the base still does (the city line and the second line come with the data, and on the 2x1 tile the pair is centred by its width).
   - **Look.** A conic gradient (`--wait-ring-image`: `#f2c21a`, `#f58a4b`, `#e86fc0`, `#9a7bf0`, `#5c8dff`, `#35b98f`, back to the first), cut to a ring by a radial mask (`--wait-ring-mask`: from the centre transparent to 58 %, solid from 72 to 88 %, transparent at the rim; written both as `-webkit-mask-image` and `mask-image`, as the grain's), one turn in 1.6s, linear, endless. All rings of the page turn in one phase, and a render in the middle of the wait does not set them back: the start of the animation is the document's timeline origin, as for the jiggle.
   - **Reduced motion:** the ring stands still; a stale tile that retries still dims its values to 0.7.
   - **`prefers-contrast: more` and forced colors:** the ring is one colour, from transparent to `currentColor` (`CanvasText` in forced colors), so its whole head end is visible.
   - **Not here.** "Finding your location…" in the city window and in step 1, and the busy state of the dialogs, stay as they are (Ruling 2).
4. **The accent in the wizard.**
   - **The strip.** The active pill of the progress is `--color-accent`. The other pill, the size, `role="img"` and the name "Step 1 of 2" do not change.
   - **The button.** A new variant `.button--accent`: fill `--color-accent`, edge and text `--color-on-accent` (12.08:1); hover `--color-accent-hover` `#e6c02f` (10.55:1), pressed `--color-accent-pressed` `#d6b01c` (8.91:1), the same in both themes; focus keeps the fill and takes the ring of the dialogs; disabled is opacity 0.62. Continue and Finish use it instead of `.button--primary`; Skip and Back stay as they are. Size, icon, words and behaviour do not change.
   - **Nowhere else.** No other screen uses `.button--accent` (M4). The change-city window, which shares the form with step 1, keeps the black Save.
5. **Five components, drawn ahead.** Their rules live in `src/controls.css` and `src/surfaces.css`, on tokens, and their samples on `docs/design-system-sample.html` in both themes and every state; no screen of the product builds them in this run (Ruling 3). The sample words are placeholders; the final words belong to the ideas that use them. *(Amended by `docs/window-shell.md`: `.choice-row` is gone; four components stay drawn ahead.)*

   | Component | Class | Look | Ratio of text |
   |---|---|---|---|
   | Counter pill | `.counter` | at least 24px high (`min-height`, it grows with the browser's font), 10px sides, capsule, fill accent, text `--color-on-accent`, `--font-size-sm`, weight 600, digits of one width; "23 of 25" | 12.08 |
   | Tag | `.tag`, `data-tone` absent, `green`, `orange`, `red` | at least 22px high (`min-height`, as the counter), 9px sides, capsule, fill `--color-fill-soft` or the tone token, text `--color-text`, `--font-size-xs`, weight 600; "Added", "Already there", "Didn't fit" | light 12.53 or more, dark 10.16 or more |
   | Choice row | `.choice-row` with a native radio | at least 48px high, `--radius-control`, 1px `--border-control` edge, a 20px round mark at the end; chosen: a 2px `--color-text` edge with no shift of the content, weight 600, the mark filled with a check; hover: fill `--color-fill-soft`; focus: the ring of the dialogs; disabled: `--control-disabled-opacity`, no hover | on `--panel` 14.18 or more, hovered 12.59 or more (disabled is outside the rule) |
   | Active icon backing | `.icon-bar` with `.icon-bar__button`, `aria-pressed` | a bar of 40px square buttons, 6px inside, on `--panel` with `--shadow-popover`; the pressed button has the accent fill, `--color-on-accent` icon and a 1px `--color-on-accent` edge; hover of a button that is not pressed: fill `--color-fill-soft`; focus: the ring of the dialogs | icon 12.08 |
   | Strip with an action | `.action-strip` with one `.button--primary` 36px high | one line of text and a button on `--panel`, `--radius-modal`, `--shadow-popover`; the gradient `--action-strip-image` runs from the warm hue through peach and violet to the surface at 82 % of the width; wraps in a narrow window; "Grid tidied." and "Undo" | light 12.57, dark 5.97 or more |

   The semantics that the samples show and the consumers keep: the choice rows are native radios of one group in a `fieldset` with a `legend` (one Tab stop, the arrows choose); the icon bar is a `role="group"` with a name, of `button`s with an `aria-label` and `aria-pressed`, each a Tab stop; the counter and the tag are plain text; the strip is text and one `button`.

   The hue share of the strip is 70 % light and 32 % dark. With `prefers-contrast: more` the strip is plain; in forced colors every one of the five has a system edge, and the chosen row, the pressed icon use `Highlight`.
6. **Materials.** Made after the last change of `src/`, from the built extension, by one script kept in the private notes repo, from `store/screenshots/layout.json`.
   - `store/screenshots/1-grid-light.png`, `2-grid-dark.png`, `3-edit-link.png`: the same scenes in the new look; new `4-first-run.png`: step 2 of the wizard with the starter links on the light wallpaper. All 1280x800, no alpha. `store/listing.md` lists four.
   - `docs/screenshot.png` and `docs/screenshot-dark.png`: the same pair of grids, 2560x1600 (the 1280x800 page at device scale 2).
   - `store/promo/promo-small-440x280.png` and `promo-marquee-1400x560.png`: the light wallpaper, the font Onest, the present words, the present icon. The marquee closes row 190: the middle of the grid is on the middle of the text column (within 1px); the left edge of the visible icon square, of the title and of the subtitle are on one line (within 1px); the right edge of the picture cuts the last one-cell column at 40 to 60 % of its width.
   - The icon files, the manifest, the version and the words of the listing outside the list of pictures do not change. Uploading is Kier's own step after the run.

## Ruling

1. **Which screens are moments.** Kier named the first run, the unreadable grid and the grid with only Settings and Add. The message of a newer version and the error of a failed read are not among them and keep the plain page. Cost of a mistake: two rare screens look plainer; one line each to add.
2. **The ring is for weather only.** Decision 3 of 2026-12-06 names weather. Cost: the location search keeps its text; adding the ring there is a separate small change.
3. **The five components live in the product's sheets, not in the sample page's own CSS.** The sample page is built from the real sheets, so a component that lives only there would be a copy that drifts, and the ideas that need it would write it again. Cost: about 3 KB of rules in the package that nothing uses until ideas 3, 5, 6, 8 or 9.
4. **The pressed icon has a 1px dark edge** that the picture Kier saw does not show: the accent is 1.54:1 against the light panel, and a state must not hang on that. The yellow buttons have the same edge. Cost: one line to remove.
5. **The unreadable message loses its red.** Red falls to 2.67:1 on the wallpaper. The alternative, a white card under the message, changes the approved picture more. Cost: the screen reads calmer; the words still say what happened.
6. **The fade is 400ms and is skipped at page load.** Cost: a token and one attribute. After the first change of a moment the layers keep the transition until the page is closed, so a change of the system theme in such a tab crosses over in 400ms too; it is harmless and simpler than a timer that takes the attribute away.
7. **The first picture of the store stays the grid; the wizard is the fourth.** It shows step 2, because step 1 shows one field. Cost: one shot again.

## Scope

- `src/design-tokens.css`: the tokens of decisions 1, 3, 4, 5. `src/newtab.css`: the two layers, the ring, the unreadable message. `src/surfaces.css`: the wizard's backdrop, card and strip, `.icon-bar`, `.action-strip`. `src/controls.css`: `.button--accent`, `.counter`, `.tag`, `.choice-row`.
- `src/newtab.js`: the page moment and the attribute of the fade, the ring in the tile and its phase, the class of two buttons. `src/weatherTiles.js`: `primary: null`.
- `scripts/build-sample-page.mjs`: the generator learns to translate `body::before`, `body::after`, `html[data-page-moment]` and `html[data-page-fade]` to the frame `.sample-screen` (no copy of the rules, Ruling 3); the window units of `--page-wallpaper-image` become units of the frame, as those of the glow do; its own markup of a weather tile and of the wizard follows the product (the ring for `primary: null`, no city line while waiting, `.button--accent` on Continue and Finish); the ring stands still on the page, as the retry glyph did.
- `docs/design-system-sample.html`, `docs/design-system.md` (the principle of yellow, the page texture, the waiting tile, the buttons, the five components, the exceptions), `CHANGELOG.md`, `store/`, `docs/screenshot*.png`; tests in `test/`.
- The package stays under 300 000 bytes (244 980 on `RUN65_BASE`; the limit was 260 000 until `docs/tidy-up.md` decision 11 and 280 000 until 2026-12-24).

## Acceptance scenarios

Common setup: the E2E harness, 1280x800 unless stated, both themes, v3 seeds. Colours of translucent layers are sampled from the pixels of a settled frame at device scale 1, and the scenario prints what it sampled and where. Weather requests are held, failed or answered by the harness. "The base" is `RUN65_BASE_BUILD`.

### AS-VLM-01 First run stands on the bright wallpaper
- Given: a fresh profile, the wizard opens by itself; light and dark; 1280x800, 500x800, 320x600.
- When: step 1 is drawn, then step 2.
- Then: `<html data-page-moment="wizard">`; the backdrop computes a transparent background; the corners of the window show the hues: the mean of a 16 by 16 block at the left edge at 10 % of the height, and of one at the right edge at 65 %, is within 4 levels per channel of the model (the four gradients of decision 1 laid over the page colour at the strength of the theme and the mean of the grain, computed in the scenario from literals of this spec); nothing of the grid is painted; the card has the shadow and the edge of decision 1; the page makes no request for the texture.
- Verified by: E2E `dg-100` (g1); `test/newtabSource.test.js`, `test/designSystem.test.js`.

### AS-VLM-02 Closing the wizard fades to the ordinary page
- Given: the wizard on step 1 and on step 2.
- When: it is closed by Finish without a link, by Finish with links, and by Escape and a press on the backdrop on step 2 (step 2 has no Skip; Skip, Escape and the backdrop on step 1 do what they do on the base).
- Then: the attribute goes away; each of the four layers has a transition of opacity with a duration of exactly 400ms (`getAnimations()`), a frame between shows a value between the ends, the end is 0 for the wallpaper and the token's value for the glow; the grid fades in at the same time; afterwards the pixels of the page equal those of the base for the same grid within the envelope of AS-VLM-07 (the transition and `data-page-fade` stay, decision 1); focus lands where it does on the base.
- Verified by: E2E `dg-100` (g2).

### AS-VLM-03 The unreadable screen
- Given: a grid whose meta cannot be read; 1280x800, 1280x420, 500x800, 320x600, 360x280; both themes.
- When: the page is loaded.
- Then: the moment is `unreadable`, drawn at once: from the first frame in which `<html>` has the attribute the layers are at their end values and no layer has an animation; the message is in `--color-text` and holds at least 4.5:1 against the worst pixel under its box; the button's edge holds 3:1 against its fill and its focus ring 3:1 (the colour of the token against the modelled wallpaper at each point of the ring); the message is still announced; Reset grid opens its dialog over the ordinary dark backdrop, and after the reset the moment follows what is drawn then.
- Verified by: E2E `dg-100` (g3); `dg-91` (re-run).

### AS-VLM-04 The empty grid
- Given: four hidden metrics and no link; then the same with one metric shown and no city; then with one link; 1280x800, 500x800, 320x600, 1280x600.
- When: each is loaded, with opacity and animations of the layers recorded on every frame from the start of the document.
- Then: only the first has `data-page-moment="empty"`, drawn at once: in the records every frame is either the ordinary page (before the attribute) or the full wallpaper (from the first frame with it), none is between, no layer ever has an animation, and Settings and Add are not painted in a frame before the wallpaper; the second shows the "Set a city" tile on the ordinary page, the third its link on the ordinary page; on the empty grid the focus ring of Settings and Add and the dashed edge of edit mode (it is drawn with `prefers-reduced-motion: reduce`, as on the base) hold 3:1, in both themes (the colour of the token against the modelled wallpaper at each point).
- Verified by: E2E `dg-100` (g4).

### AS-VLM-05 The first tile fades the wallpaper out, the last one removed brings it back
- Given: the empty grid; 1280x800, 500x800, 320x600.
- When: a link is added through Add link; it is deleted in edit mode; both are done again quickly (the second change inside the 400ms of the first); a metric is shown and hidden.
- Then: each change runs transitions of opacity of 400ms (a change that turns back inside the fade, a shorter one) and ends in the right state (opacity 0 or the token's value); the recorded opacity never jumps by more than a frame's share and never goes the wrong way; the grid, the reveal of the added link and the focus behave as on the base.
- Verified by: E2E `dg-100` (g5).

### AS-VLM-06 The wallpaper gives way to the user's settings
- Given: each of the three moments.
- When: `prefers-contrast: more`, forced colors, and `prefers-reduced-motion: reduce` are on in turn.
- Then: with more contrast the page is the plain page colour in every pixel outside the content, and the wizard stands on the black 50 % backdrop with the `--border` edge of its card; in forced colors the two layers are not drawn, the page is `Canvas` and the edge of the wizard's card computes to `CanvasText`; with reduced motion the change of a moment is at its end in the first frame and no layer ever has an animation.
- Verified by: E2E `dg-100` (g6).

### AS-VLM-07 The ordinary page did not change
- Given: a grid with links and weather, both themes, the six windows of `docs/visual-language-font-glow.md`; Add link, Change city open.
- When: compared with the base.
- Then: with the texture off in both builds (`--page-texture: 0`, and the scenario first proves that it is off) the page, the tiles and the dialogs are equal; with the texture on they are equal too; "equal" is the envelope of raster noise of the stand, no more than 11 pixels of the window that differ by no more than 1 of 255 (settled frames, no waiting tile). The one exception is the inside of the Change city window: the base differs from itself there by up to 20 000 pixels (at most 4 of 255) between two shots, so the window is compared by its computed values and the page around it by pixels; no layer has a transition or an animation and `<html>` has neither new attribute; the backdrop of every dialog but the wizard is black 50 %; the glow and grain tokens have the values of run №61.
- Verified by: E2E `dg-100` (g7); `dg-97` (re-run; its page of the glow was a grid with only Settings and Add, which is a moment now, so it gets one link and its checks stay as they are; any other old scenario that compares pixels on such a grid is given a link or the texture off, never a wider tolerance).

### AS-VLM-08 The first load shows the ring
- Given: a city, no cached weather, requests held; four metrics in the sizes 1x1, 2x1, 1x2, 2x2; cells 72, 64, 56; both themes.
- When: the page is loaded; then the requests are answered.
- Then: each tile shows one ring and no visible `…` (the hidden description keeps its words); the ring is 20px (32px at 2x2), lies whole inside the tile and does not touch the metric glyph; it turns (two frames 400ms apart differ, one turn is 1.6s); at least 90 degrees of it hold 3:1 against the tile; `aria-busy="true"`, the names and the description "Loading weather…" are those of the base; when the data comes the ring is replaced by the value; the tile's box is the same before and after (0.5px); the height at which the metric glyph stands equals that of the base in the same state, waiting and with the value (0.5px), and with the value its place across does too. The same first load in edit mode: the ring in the place of the value, no mark in the corner.
- Verified by: E2E `dg-100` (g8); `test/weatherTiles.test.js`, `test/weatherSource.test.js`.

### AS-VLM-09 A retry shows the ring in the right place
- Given: error tiles; stale tiles with values; the sizes 1x1, 2x1, 1x2, 2x2 in the cells 72 and 56; the network held after the press.
- When: Retry is pressed with the mouse and with the keyboard; the attempt fails; the pause passes.
- Then: an error tile shows the ring in the place of the value and nothing in the corner; a stale tile keeps its values and shows the ring in the corner instead of the arrows, with the box of the glyph it replaced (12px at 4px, 14px at 6px on 2x2), and this ring does not overlap the metric glyph on any size; edit mode opened during the attempt shows the ring on the error tile only and no mark in the corner; there is never a second spinning thing on a tile; the button keeps the focus, its name and `aria-disabled`; after the failure the refresh glyph returns, dimmed in the pause and full after it, as on the base; quick repeated presses start one attempt.
- Verified by: E2E `dg-100` (g9); `dg-54`, `dg-88` (re-run).

### AS-VLM-10 The ring under reduced motion, more contrast and forced colors
- Given: a waiting tile and a stale tile that retries.
- When: each of the three settings is on.
- Then: with reduced motion two frames 400ms apart are equal, the ring is still drawn and the stale values are at 0.7; with more contrast and in forced colors the ring has one hue (`currentColor`, `CanvasText`) and its darkest arc holds 3:1.
- Verified by: E2E `dg-100` (g10).

### AS-VLM-11 The wizard's yellow
- Given: step 1 with an empty field, with a chosen city and during a request; step 2; both themes; 1280x800, 500x800, 320x600, 1280x600.
- When: Continue and Finish are at rest, hovered, pressed, focused by the keyboard and disabled.
- Then: the fills are `#f2ce3c`, `#e6c02f`, `#d6b01c`; the text is `#15130f` with at least 8.9:1; the edge is `#15130f`; the focus ring is the one of the dialogs and holds 3:1 against the card; disabled is 0.62; one pill is yellow on step 1 and two on step 2, with the name "Step 1 of 2" and "Step 2 of 2"; the card, the rows and the buttons have the boxes of the base (within 0.5px).
- Verified by: E2E `dg-100` (g11); `test/buttonBorderContrast.test.js`.

### AS-VLM-12 Yellow stays in its boundary
- Given: Add link, Edit link, Edit weather, the three confirm dialogs, Set a city, Change city, the unreadable screen.
- When: every button is read.
- Then: none is `.button--accent` and none computes the accent; the pressed Settings tile is as on the base.
- Verified by: E2E `dg-100` (g12).

### AS-VLM-13 The wizard in a low and a narrow window, by keyboard
- Given: 1280x420, 1280x600, 360x280, 320x600; the browser font 16 and 24px.
- When: both steps are walked by Tab, Shift+Tab, Space, Enter, Escape.
- Then: order, focus, scrolling and the sticky row of buttons are those of the base; the sticky row is opaque over the rows it covers; the wallpaper does not scroll and does not add a scrollbar.
- Verified by: E2E `dg-100` (g13); `dg-93`, `dg-99` (re-run).

### AS-VLM-14 The five components on the sample page

*Amended by `docs/window-shell.md`: four components; the choice row is no longer on the page.*
- Given: `docs/design-system-sample.html`, both themes side by side.
- When: its section of components is read.
- Then: each of the five is there in every state of decision 5 (choice row: rest, hover, chosen, focus, disabled; icon bar: rest, hover, pressed, focus; strip: one line and wrapped at 280px; tag: four tones; counter: short and long number); sizes, colours and ratios are those of the table; the semantics are those of decision 5 (a radio group in a `fieldset` with a `legend`, the arrows choose; a named group of buttons with `aria-label` and `aria-pressed`); the targets are at least 40px (icon bar) and 48px (choice row) high; with the browser font at 24px no text is cut in any of the five; with `prefers-contrast: more` the strip is plain, and in forced colors each of the five has a visible edge and the chosen row, the pressed icon and `.button--accent` differ from the ones at rest; `.button--accent` is there in its five states; the ring in three sizes; a frame of the page with the wallpaper in both themes, whose hues fill the frame (the units are the frame's) and whose rules are translated from the sheets; the existing samples of a waiting and a retrying weather tile show the ring, still, and the word `null` is nowhere on the page; the wizard's samples have yellow Continue and Finish; the page is up to date with `src/`.
- Verified by: E2E `dg-100` (g14, opens the file); `test/designSampleSource.test.js`, `test/tokenOnly.test.js`, `test/designSystem.test.js`.

### AS-VLM-15 No screen uses the components yet
- Given: `src/newtab.js`, `src/newtab.html`.
- When: they are searched for the five class names.
- Then: there is none (since run 69 `src/newtab.js` has one, `action-strip`: `docs/tidy-up.md`); the package is under 300 000 bytes.
- Verified by: `test/newtabSource.test.js`, `test/buildZip.test.js`.

### AS-VLM-16 The materials show the new product
- Given: the files of decision 6.
- When: their format is read and they are looked at.
- Then: sizes are 1280x800 four times, 440x280, 1400x560 and 2560x1600 twice; no alpha in `store/`; the scenes are those of `layout.json`; the marquee holds the three numbers of decision 6 (the script measures and prints them); no picture shows the old look, a waiting tile, an error, a debug mark or personal data; `store/listing.md` lists four shots.
- Verified by: the script's own check, printed in the report; design review (lens 2) looks at every file.

### AS-VLM-17 Large data and speed
- Given: 200 links and four metrics; then the empty grid.
- When: the page is loaded and tiles are dragged; the moment is changed.
- Then: no moment is set with links on the grid; the two hidden layers have opacity 0 and no animation; during a drag the attribute never changes; no rule of the layers uses `filter`, `backdrop-filter`, `mix-blend-mode` or `will-change`.
- Verified by: E2E `dg-100` (g15); `test/newtabSource.test.js`.

### AS-VLM-18 A slow answer that comes
- Given: a city and no cached weather; four metrics; the request is answered after 12 seconds, longer than every timer of the screen and shorter than the 15 seconds of the request's own limit.
- When: in the middle of the wait the window is resized so that the number of columns changes, and the page is hidden and shown again; then the answer comes. Then the same with an answer after the limit.
- Then: at every moment of the wait each tile has exactly one ring, and it turns; the angle of a ring drawn by the render in the middle continues that of the ring before it; the rings of all tiles have one phase; when the answer comes each ring is replaced by the value once and none is left; with the late answer the tiles become error tiles with the refresh glyph and without a ring, and the late answer changes nothing.
- Verified by: E2E `dg-100` (g16).

### AS-VLM-19 The moment follows a change made elsewhere
- Given: two tabs with the empty grid; then two tabs with one link; then a tab with the empty grid whose storage is cleared.
- When: a link is added (deleted) in the first tab and the user returns to the second; the user returns to the tab with the cleared storage.
- Then: on return the second tab redraws once and the moment changes with the same 400ms fade, in the right direction, and ends right; the healed grid has the moment of what is drawn; a return without a change starts no fade.
- Verified by: E2E `dg-100` (g17).

### AS-VLM-20 The two screens that are not moments
- Given: a grid written by a newer version; a storage whose read fails; both themes.
- When: each is loaded; then a tab with the empty grid is open while the grid becomes one of a newer version, the user returns to the tab, and then reloads it.
- Then: the message stands on the ordinary page, `<html>` has no `data-page-moment`, the wallpaper's opacity is 0 and the colour of the message is that of the base; on return nothing changes, as on the base (the re-read leaves such a grid alone), so the empty grid keeps its wallpaper; after the reload the message stands on the ordinary page.
- Verified by: E2E `dg-100` (g18).

## Review focus

- Scenarios and states: the attribute after every path that changes what is drawn (AS-VLM-02, 03, 05), quick changes inside the fade; the first paint of a new tab with an empty grid (no flash of the ordinary page into the bright one beyond the time the storage read takes today); a ring that stays after the data came or is doubled by a render in the middle of the wait (AS-VLM-18); a stale tile with a ring and dashed edge.
- Visual and layout: does the wallpaper look dirty in the dark theme at 0.4 and grainy at 0.07; the card without an edge in the dark theme; Settings and Add on the bright corner; yellow strip and yellow button together with the warm corner of the wallpaper; the ring beside the metric glyph in the 56 cell; the five components next to the existing ones; the marquee's cut.
- Accessibility and texts: Live measurement 2 (nothing but `--color-text` straight on the wallpaper); the yellow strip (Accepted exception 1); the ring's contrast and its still form; forced colors for the pressed icon and the chosen row; no new text in the product.

## Accepted exceptions

1. **The yellow pill of the progress is 1.54:1 against the light card.** Kier chose it by the picture (M4). It is not a control; the step is also in the name of the strip, the title and the buttons.
2. **Two thirds of the ring are under 3:1 on a white tile** (119 degrees hold it) and in the corner of a toned tile it may hold less. The ring repeats what `aria-busy`, the description and the tooltip say; with more contrast it is one dark colour.
3. **The fill of Settings and Add may equal the wallpaper under it in some pixels.** The icon on the fill carries the tile, as on the base page.
4. **Five components have no consumer** (M5), and their words are placeholders.
5. **The unreadable message is not red** (Ruling 5).
6. **The wallpaper's grain passes the ceiling of run №61.** That ceiling is the ordinary page's; the wallpaper has its own.
7. **With reduced motion the ring does not move,** so it reads as waiting by its place and its description, as the three dots did.
8. **The edge of Reset grid is 1.63 to 2.62:1 against the wallpaper.** The button is known by its opaque fill, its icon and its words, and the edge holds 3:1 against the fill, as every button of the product.
9. **The strip `scrollbar-gutter` on Windows and Linux** may show a plain column at the right edge of the wallpaper, as it does for the glow. The stand runs on macOS, where the gutter has no width; not checked there.

## Non-goals

- Yellow in ordinary dialogs, a choice in a form in yellow, a setting for the texture, the texture behind tiles or in ordinary dialogs.
- A new text, a hint or a button on the empty grid; the message of a newer version and the error of a failed read; the ring outside weather.
- Building any consumer of the five components (ideas 3, 5, 6, 8, 9), Undo, import, the theme setting.
- A new icon, a new listing text, a release, a version, an upload to the store.
- Rows 191, 192, 174, 198 and 199 of the backlog; any change of storage, weather requests, retry timing, the grid geometry, the order and the words of the wizard.
- A new file under `src/`, a new dependency, a host permission, a network request.

## Changes after the review of the draft

The independent review and the first design gate of this spec asked for changes; what each became:

- I-1, L0-06: the attribute `data-page-fade`, the definition of the first state and the record of frames (decision 1, AS-VLM-03, 04). I-2: all four layers fade, only after a change of the moment (decision 1, AS-VLM-02, 07).
- I-3, SK-01, L0-01: the ring stands in one line of the value and is compared with the base in the same state (decision 3, AS-VLM-08). I-4, L0-02: the corner ring has the box of the glyph it replaces (decision 3, AS-VLM-09). L0-04: edit mode (decision 3, AS-VLM-08, 09).
- I-5, M-4: more contrast and forced colors in the wizard (decision 1, AS-VLM-06). I-6: AS-VLM-18. L0-12: AS-VLM-19. I-7, L0-07: the measures of AS-VLM-01, 02, 03, 04, 05, 07. I-8, L0-11: the sample page (Scope, AS-VLM-14).
- L0-03: Accepted exception 8. L0-05: the ways to close the wizard (AS-VLM-02). L0-09: windows of AS-VLM-04, 05, 11. M-1, M-2: the mask token and the phase (decision 3). M-3: Accepted exception 9.
- The second pass (N-1 to N-3, L0R2-01 to 05): states and semantics of the components, the alignment and the overhang of the ring's box, the names of the selectors and of the mask, the early returns, the page of `dg-97`.
- The third pass: the screens that are not moments (AS-VLM-20), the ratio of a hovered choice row, heights that grow with the font, the checks of semantics and of the system's settings on the sample page (decision 5, AS-VLM-14); on return to a tab a newer grid is left alone, as today (AS-VLM-20).
