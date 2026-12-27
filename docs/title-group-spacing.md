# Title and subtitle as one group

## Status

`implemented`

> **Amended by `docs/confirmations.md`** (run 89): decisions 1 and 3 end: the title of a confirmation stands in the head of its window, so the rule `h2:has(+ p)` and its token are gone. The one title with a line under it is step 2 of the first run.

> **Amended by `docs/first-run-city.md`** (run 86; owner decision, 2026-12-26): decision 4, R1, AS-TGS-02 and AS-TGS-07: step 1 has no subtitle, and the line about sync is no longer a part of the group of the title: it stands under the block of the city and is shown at every height of the window.

Run №74 (`title-group-spacing`), idea 16.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). The storage is not touched.

Written on `main` at `579915d` and checked again on `2ec0a89`, with runs №72 (`late-links`) and №73 (`app-theme`) merged. №73 put the section `Appearance` first in the settings window, see decision 5.

Amends:
- `docs/design-system.md`: the token table, "Modal titles", the two-tone title, the description of the city window, the settings window, AS-DS-4.
- `docs/new-device-onboarding.md` decision 3: the line of step 1 stays 4px under the subtitle; the distance from it to the city field becomes 20px.
- `docs/modal-overlay-design.md`: the row `--title-margin-bottom` and the row "Title bottom, first content top".
- `docs/visual-language-controls.md`: the bottom margin of the titles; AS-VLC-01 and AS-VLC-09: the confirm dialogs are 8px shorter than their base there.
- `docs/app-settings.md`: the distance from the title of the window to its first section.
- `docs/visual-language-font-glow.md` and `docs/visual-language-moments.md`: the limit of the package, 300 000 bytes instead of 280 000 (Kier, 2026-12-24). It is not about the spacing: this run only carries the change; its own share is at most 600 bytes.

Related: `docs/layers-low-window.md`, `docs/small-defects.md` decision 1, `docs/visual-style-fill.md` decision 13; code: `src/design-tokens.css`, `src/surfaces.css`.

> **Amended by `docs/window-shell.md`** (run 85): decision 5 and AS-TGS-06: the settings window has a head of its own and no section under its title.

## Problem

In every window that has a subtitle, the distance between the title and the subtitle looks as large as the distance from the subtitle to what follows, or larger. The two do not read as one group: the title sticks to what is above it, the subtitle to what is below it.

There are two causes. One token, `--title-margin-bottom` (12px), is used both inside the group (title to subtitle) and outside it (title to form). And the space inside a line adds 6 to 16px to the visible distance, so equal numbers look unequal.

## Decisions of Kier

| # | Date | Decision | Where it lands |
|---|------|----------|----------------|
| K1 | 2026-12-24 | 4px between the title and the subtitle. | decision 1 |
| K2 | 2026-12-24 | 20px from the subtitle to the content. | decision 2 |
| K3 | 2026-12-24 | In the confirm dialogs the distance to the buttons stays 16px. | decision 3 |
| K4 | 2026-12-24 | In the settings window 20px between the title and the first section. | decision 5 |

K1 to K3 were decided by a picture "now and variant" of step 2 and of `Delete link?`, K4 by such a picture of the settings window with two sections.

**Ruling** (chosen by the author, not said by Kier):
- R1. The line about sync on step 1 belongs to the group: 4px above it, 20px below it. (Until run 86, see the note at the top.)

## Terms

- **Subtitle**: a paragraph (`p`) that directly follows the title (`h2`) of a window.
- **Group**: the title, the subtitle and what continues it: the line about sync on step 1 (until run 86), the further paragraphs of `Tidy up the grid?`.
- **Content**: the first visible thing under the group: a field, a list, an error, a row of buttons.
- **Distance**: between the edges of two boxes. **Visible distance**: between the painted pixels of the letters or the edge of a control.

## The rule

The distance between the title and the subtitle is smaller than the distance from the group to the content, by the boxes and by the visible distance.

## Decisions

1. **Title to subtitle: 4px.** The rule is given by structure, not by a list of windows: an `h2` in a window (`.city-modal`, which the wizard also has, or `.desktop-dialog`) that is directly followed by a `p` has a bottom margin of `--title-group-gap` (new token, 4px). It is one CSS rule with `:has(+ p)`; the markup does not change.
   - A title followed by anything else keeps `--title-margin-bottom` (12px): `Add link`, `Edit link`, `Edit weather`, `Settings`.
   - Why not a wrapper around the two: it would change the markup of every window and the code that relies on the paragraph following the title, and a new window would get the distance only if its author remembered the wrapper. With this rule a new window with a paragraph under its title gets the 4px without anyone doing anything. `:has()` is already used in `src/controls.css`.

2. **Subtitle to content: 20px** in the city window (`Set a city`, `Change city`) and on both steps of the wizard: `--title-group-margin-bottom` (new token, 20px) in place of the literal 12px. The group is 8px tighter and the distance under it 8px larger, so these cards keep their height, and the content, the buttons and the scrolling stay where they were. Only the subtitle moves 8px up, and on step 1 the line about sync with it.

3. **Confirm dialogs.** `Delete link?`, `Hide <metric>?`, `Reset grid?` and `Tidy up the grid?`: 4px, then 16px to the buttons as today. The card is 8px shorter. In `Tidy up the grid?` the paragraphs stay 8px apart. None of the four shows an error of its own: when its action fails, the dialog closes and the page says so.

4. **The line about sync on step 1** (`docs/new-device-onboarding.md` decision 3) stands under the block of the city, by the distances of `docs/window-shell.md` (until run 86: 4px under the subtitle, 20px above the city field). It is shown at every height of the window (owner decision, 2026-12-26, `docs/first-run-city.md` K8).

5. **The settings window.** The first section stands 20px under the title, the same as between two sections. The 8px are added above the first section, not to the head: the pinned head of a window that scrolls keeps its height, and `scroll-padding-top` stays as it is. The card is 8px taller while it does not scroll. *(Amended by `docs/window-shell.md`: the window has the head of the shell, and its first screen has no section under the title.)*

6. **The rule is written down and checked.** `docs/design-system.md` gets the rule, both tokens and one line in "How a new dialog is built". The E2E scenario finds the windows itself: it takes the kinds of dialogs from the code (`DIALOG_KINDS` in `src/desktopUiState.js`) and has to know how to open each of them, so a new kind without an opener fails the scenario. It also fails when the number of places in `src/newtab.js` that make a window title (`h2`) or a `role="dialog"` changes. In every opened window that has a subtitle it checks the rule.

## Measured

A prototype of the CSS in Chromium on `579915d`, 1280×800, light theme, visible distance in px: title to subtitle / subtitle to the next thing.

| Window | Now, font 16 | Prototype, font 16 | Prototype, font 24 |
|---|---|---|---|
| Step 2 | 22 / 13 | 14 / 21 | 20 / 23 |
| Set a city | 18 / 11 | 10 / 19 | 14 / 21 (500×800) |
| Delete link? | 19 / 17 | 11 / 17 | 15 / 19 |
| Hide temperature? | 19 / 21 | 11 / 21 | 15 / 19 |
| Reset grid? | 18 / 21 | 10 / 21 | not measured |
| Tidy up the grid? (to the second paragraph) | 18 / 13 | 10 / 13 | 14 / 17 |

Step 1, font 16: from the title to the subtitle 22 now, 14 in the prototype; from the subtitle to the line about sync 8 in both.

The prototype against `579915d`, both steps of the wizard and the city window, window heights 180 to 460px (font 16, widths 320 and 500) and 180 to 640px (font 24, width 500): the place of the card, the title, the field and the buttons and the scroll height are the same to 0.1px; the subtitle and the line are 8px higher; the line disappears at the same height.

The settings window of `579915d` with a second section added by hand (`Appearance` was not there yet): 20px and 20px; the head is 58px high in both builds, also in windows 300 and 240px high.

## Acceptance scenarios

### AS-TGS-01 Every window with a subtitle
- Given: a grid with links, weather tiles and a city; light and dark theme, 1280×800.
- When: every window of the page is opened in turn: each kind of dialog the code knows, `Set a city`, `Change city`, both steps of the wizard.
- Then: in each window with a subtitle the distance above the subtitle is 4px and smaller than the distance under the group. The windows with a subtitle include these eight: both steps, `Set a city`, `Change city`, `Delete link?`, `Hide <metric>?`, `Reset grid?`, `Tidy up the grid?`. A kind of dialog that the scenario cannot open is a failure.
- Verified by: E2E `dg-109-title-group-spacing.mjs`

### AS-TGS-02 The steps and the city window
- Given: the wizard; the city window with and without a stored city.
- When: step 1, step 2 and the city window are looked at.
- Then: 4px inside; 20px from the group to the city field or to the list of links. On step 1 the line about sync is under the block of the city.
- Verified by: E2E `dg-109-title-group-spacing.mjs`; design review

### AS-TGS-03 Confirm dialogs
- Given: `Delete link?` with a short name and with a name of 90 characters, `Hide <metric>?`, `Reset grid?`, `Tidy up the grid?` in a wide window (two paragraphs) and in a narrow one (three).
- When: they are open.
- Then: 4px inside, 16px from the last paragraph to the buttons, 8px between the paragraphs. The card is 8px shorter than before the change and stands in the middle of the window.
- Verified by: E2E `dg-109-title-group-spacing.mjs`; design review

### AS-TGS-04 By eye
- Given: the windows of AS-TGS-01 at 1280×800, browser font 16 and 24.
- When: the visible distances are read from a screenshot.
- Then: from the title to the subtitle is smaller than from the group to the content.
- Verified by: E2E `dg-109-title-group-spacing.mjs`; design review

### AS-TGS-05 Windows without a subtitle
- Given: `Add link`, `Edit link`, `Edit weather`.
- When: they are open.
- Then: the title is 12px above the form, as before; the cards have the same height as before.
- Verified by: E2E `dg-109-title-group-spacing.mjs`, unit `test/designSystem.test.js`

### AS-TGS-06 The settings window

*Amended by `docs/window-shell.md`: replaced by AS-WSH-01 there.*
- Given: the settings window with all its sections, 1280×800 and 1280×240.
- When: it is opened; in the low window it is scrolled and walked with Tab and Shift+Tab.
- Then: from the title to the first section 20px, the same as between two sections. The pinned head in the low window is exactly as high as before the change (58px at font 16), and no focused row is under it.
- Verified by: E2E `dg-109-title-group-spacing.mjs`

### AS-TGS-07 A low window
- Given: step 1, step 2 and the city window; browser font 16 and 24; the window 500px wide.
- When: the window is 369, 368, 320, 288 and 240px high; at font 24 also 553 and 552px.
- Then: the line about sync is shown at every height and can be reached by scrolling. The buttons are where they were, and the card scrolls where it scrolled.
- Verified by: E2E `dg-109-title-group-spacing.mjs`, and the existing `dg-106`

### AS-TGS-08 A narrow window and a large font
- Given: 500×800 and 320×600; browser font 16 and 24.
- When: the windows of AS-TGS-01 are opened.
- Then: the distances are those of AS-TGS-02 and AS-TGS-03, also where the title or the subtitle takes two lines or more; no text is cut, except a long name in `Delete link?`, which ends with an ellipsis after two lines as before; nothing scrolls sideways.
- Verified by: E2E `dg-109-title-group-spacing.mjs`; design review

### AS-TGS-09 States of the windows
- Given: the city window and step 1.
- When: `use your location` is pressed and the location is looked up; the lookup fails and the error is shown; the error goes away when a city is typed.
- Then: in each state the distance between the title and the subtitle stays 4px, the subtitle does not move against the title, and the city field stays 20px under the group. The error keeps its distances to the field above it and to the buttons.
- Verified by: E2E `dg-109-title-group-spacing.mjs`

### AS-TGS-10 Focus, contrast, forced colors
- Given: a window whose title has the focus and shows its ring: the city window and step 1 (the only titles that take the focus).
- When: the same with `prefers-contrast: more` and in forced colors.
- Then: the ring is whole and does not touch the letters of the subtitle.
- Verified by: E2E `dg-109-title-group-spacing.mjs`; design review

### AS-TGS-11 First run and repeated steps
- Given: a clean profile.
- When: the wizard opens, `Skip`, `Back`, `Skip`, `Finish`; then a confirm dialog is opened, cancelled and opened again.
- Then: the distances are the same each time.
- Verified by: E2E `dg-109-title-group-spacing.mjs`

## Review focus

- Does the title read as one group with the subtitle in all eight windows, and is the group separate from what is above and below it.
- Step 1 (until run 86): title, subtitle and the line about sync as one group of three.
- `Delete link?`: the smallest margin between the inner and the outer distance.
- `Tidy up the grid?`: the first paragraph is closer to the title than to the second paragraph.
- The settings window with two sections, light and dark.

## Accepted exceptions

1. In `Tidy up the grid?` the first paragraph is 4px from the title and 8px from the second paragraph. All of them are one group; the buttons are 16px away.
2. (Until run 86.) On step 1 the visible distance from the subtitle to the line about sync (8px) is smaller than from the title to the subtitle (14px): the line is smaller text. The group is still separated from the field by 20px.
3. The distances are in px and do not grow with the browser font. At font 24 the visible difference between inside and outside is smaller (2px on step 1, and on step 2 where its subtitle wraps, as at 320px; 3 to 10px in the other windows), and the rule still holds. Larger browser fonts were not measured.

## Non-goals

- The distance above the title: from the progress of the wizard (16px) and from the edge of the card.
- The distances inside the forms, between the paragraphs, above the buttons and around an error.
- New texts, sizes, weights or colours.
- The known defects of the same windows, none of them about these distances: what the pinned buttons cover in a window about 250px high, and how the card scrolls after an empty form is sent.
