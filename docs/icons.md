# Icons

The rules of the icon family of Quiet Tab. Read this before you add or change an icon.

- The drawings: `ICON_PATHS` in `src/icons.js`, the only copy. `createIconNode(name, { size, className })` draws them.
- The whole set, the grid and the sizes: [`icons-guide.html`](icons-guide.html), built by `node scripts/build-icon-guide.mjs`.
- What a test can check is in `test/iconStyle.test.js`.
- Sizes and stroke in the product: [`design-system.md`](design-system.md), "Icons".

## Character

**Plain shapes, drawn soft and full.** An icon shows the thing people expect for its meaning, built from few large parts, so
it is known at once. The form is generous and round: vertices without points, long smooth corners, a wide eye, a drop with a
round belly, a link of two full arches. Calm and friendly, never sharp, never decorative. Outline only: no duotone, and no fill except
the left half of `contrast`.

Every icon is drawn here, on the grid below, from its numbers. Do not paste a path of another icon set.

## Grid

- `viewBox="0 0 24 24"`, stroke 2 (CSS sets 1.5 from 20 px), round caps and joins. The markup carries no stroke attribute.
- Centre lines stay within `2.25..21.75`. The drawing is centred on `(12, 12)` to half a unit.

| Shape | Centre lines | Examples |
| --- | --- | --- |
| Square container | `3.25..20.75` | `grid3x3`, `scaling`, `layoutDashboard` |
| Full circle | radius `9.5` | `info`, `contrast`, `globe` |
| Tall object | `y 2.25..21.75` | `droplet`, `mapPin`, `thermometer` |
| Wide object | `x 2.25..21.75` | `eye`, `wind` |
| Slanted object | about `2.5..21.5` on both axes | `pencil`, `pipette` |
| Inner dot (pupil, hub, pin) | radius `3.25` | `eye`, `settings`, `mapPin` |
| Bare marks | `plus` and `minus` `5.25..18.75`, `x` `6.25..17.75`, `check` `4.25..19.75`, chevron `12.5` across and `6.25` deep | `plus`, `x` |

**Fill the field.** An object or a container drawn in a tight box reads as a footnote beside its neighbours. Only bare marks
are smaller: their lines look heavier than a contour.

## Corners

Corners are cubic curves that leave the straight side early and turn gently. No `<rect rx>`.

A container corner: the curve starts `r` before the corner on each side, and each handle stops `h × r` short of the
corner.

| Where | r | h | Example |
| --- | --- | --- | --- |
| Frame, side 17.5 | 6 | 0.25 | `scaling` |
| Frame, side 15 | 5 | 0.28 | `externalLink` |
| Dense frame with lines inside | 3.6 | 0.1 | `grid3x3` |
| Front sheet, side 12.75 | 4.3 | 0.27 | `copy` |
| Panel, side 6.75 to 9 | 3.3 to 3.4, never more than half the side | 0.16 | `layoutDashboard` |
| Panel, side 5 | 2.5 | 0.16 | `layoutDashboard` |
| Elbow of an arrow | 2 | 0.45 | `scaling`, `refresh` |

The bottom of a tray is a full quarter: `c0 4.7 2 6.5 6.75 6.5`.

**U ends and loops** (a link of a chain) are one full arch with no straight piece across. Half width 3.75, going up:
`c0-2.4 1.4-4 3.75-4s3.75 1.6 3.75 4` (an end of `link`, before it is turned). Scale the numbers with the half width; for a slanted U
turn each pair of numbers by the same angle. The straight legs are as long as the field allows.

## Vertices and tips

- **Two arms that meet** (chevron, arrow head, check) have no point. The curve starts `2.1` before the meeting point along
  each arm; its handles stand at `0.6` of the way to that point. A head of 10, as in the tray arrows, starts `1.55` before.
- **The tip of an object** (drop, pin, pencil) is narrow and rounded off, never a cusp.
- A plain straight line has nothing to soften: `plus`, `minus`, `x`.

## Angles, spacing, detail

- Diagonals of marks, arrows, slashes and slanted objects are exactly 45 degrees.
- Two centre lines that do not touch are at least 3.5 apart (a gap of 1.5 at stroke 2). Below that they fuse at 16 px.
- Two parts that touch, touch fully: the end of a line lies on the contour.
- Parts do not cross or thread through each other. Two halves of a chain are two arches with a bar between them. The
  exception is a mark over a drawing: the lines of `globe` and `grid3x3`, the slash of `eyeOff`.
- A dot is a path of almost no length with a round cap: `M12 7.5L12.01 7.5`. A dot that stands alone, with no line beside
  it, reads faint at that size: the six of `grip` are each a diamond of side 0.71, filled by its own stroke
  (`M8.5 4.5L9 5L8.5 5.5L8 5Z`). Not a `<circle>` smaller than the stroke: it shows a pin hole.
- Keep the detail that carries the meaning and drop the rest. An icon is read at 16 px.
- At most two decimals.

## Markup

Only `<path d="..."/>` and `<circle cx cy r/>`. The only other attribute is `fill="currentColor"`, on `contrast`.

## Pairs

Icons that are seen together share their parts, so a switch between them does not jump.

- `eye` and `eyeOff`: the same contour and pupil. `eyeOff` cuts them with the slash `3.25,3.25 → 20.75,20.75`; the upper right
  piece stops short of the slash, the lower left piece meets it.
- `upload` and `download`: the same tray.
- `scaling` and `externalLink`: the same corner of the arrow and the same diagonal.
- `droplet` and `mapPin`: a drop has a narrow top and no dot; a pin has a round head with a dot and a narrow end below.
- `chevron*` and `arrow*`: a free arrow is a head of 13.5 and a shaft; an arrow in a tray has a head of 10. `arrowLeft`, `arrowRight`,
  `arrowUp` and `arrowDown` are one arrow turned four ways: they stand together in the menu of a window's handle.

## Do not

Each of these was drawn once and passed a structural check. Only a picture showed it.

- Do not draw smaller than the neighbours (marks at 80% of the field look like another set).
- Do not put a filled-looking dot on a stem: an "i" turns into a pin.
- Do not set panels 1.5 apart: four panels turn into one blot.
- Do not remove the part that carries the meaning (the frame of `scaling`, the bulb of `pipette`).
- Do not turn a glyph into its neighbour: a drop upside down is a map pin.
- Do not give a tooth, a tip or a joint a little horn: after a change of a curve, look at it large.

## What the icons mean

| Icon | Meaning | Icon | Meaning |
| --- | --- | --- | --- |
| `settings` | Settings | `chevron*` | open, go on, fold |
| `arrowLeft` | back | `pencil` | edit |
| `arrowRight`, `arrowUp`, `arrowDown`, `arrowLeft` | move the window that way, in its menu | `center` | put the window back in the middle |
| `grip` | move the window: the handle | | |
| `search` | search | `info` | About |
| `contrast` | appearance | `plus`, `minus` | add, remove |
| `check` | chosen, done | `x` | close, clear |
| `link` | add a link | `thermometer` | temperature |
| `droplet` | precipitation | `wind` | air quality |
| `sun` | UV | `eye`, `eyeOff` | shown, hidden |
| `refresh` | retry, replace, reset | `layoutDashboard` | tidy up |
| `scaling` | change sizes | `grid3x3` | edit the grid |
| `upload` | choose a file | `download` | export |
| `externalLink` | opens outside the page | `pipette` | pick a colour |
| `copy` | copy | `globe` | a site with no icon of its own |
| `mapPin` | city, location | | |

## A new icon

1. Name the meaning in one word and where it stands (size, control, neighbours). Check that no icon of the set already
   means it.
2. Decide the picture: the thing most people expect for that meaning, in as few parts as it can be said in.
3. Start from the nearest icon of this set and reuse its parts: frame, circle, corner, arrow, vertex.
4. Save the inner markup to a file and look at it:
   `node scripts/build-icon-guide.mjs --candidate link.svg`, run from the root of the repository (the file name is the
   name of the candidate), prints the path of a preview page: the candidate large on
   the grid, then beside text and in a square button, then at 12, 16, 18, 20 and 28 px beside the set in both themes. The
   page goes to the system's temporary folder (`TMPDIR` chooses another). Open it in a browser, or take a screenshot of it
   with a headless one (a window of 1200 by 1400 holds it). **Look at it. Reading the path does not count.**
5. Go through the check below. Fix and look again; after three rounds without success show the drawing to the owner.
6. Add it to `ICON_PATHS` and to the table of meanings, then run `npm test`, `node scripts/build-sample-page.mjs` and `node scripts/build-icon-guide.mjs`.

## Check before an icon is taken

- Someone who did not draw it names its meaning at 16 px without a label. If you cannot ask, say so to the reviewer.
- It has the same optical size and weight as its neighbours.
- No gap closes and no detail turns into a blot at the smallest size it is used at.
- It is centred beside text and in a square button.
- Every corner and vertex follows the rules above.
- After it is added: `npm test` is green.
