# Text alignment in a tile: left, center, right

## Status

`draft`

Run №75 (`tile-text-align`), idea 1. The section "The rule of the stored alignment" is owned by this spec; `docs/size-for-all.md` (run №76) refers to it.

**Data compatibility: not required** (no-users policy, `agent-config/CLAUDE.md`). One optional field is added to a link item and to a weather item; an item without it is valid.

## The rule of the stored alignment

1. **The field.** A link item and a `weather-metric` item may carry `textAlign`: `"left"`, `"center"` or `"right"`. System tiles never carry it. Any other value makes the item malformed, as for every optional field.
2. **No field: the default.** The default is a function of the kind and the shown size of the tile, not a stored value:

   | Kind | 1×1 | 2×1 | 1×2 | 2×2 |
   |------|-----|-----|-----|-----|
   | link | left (no text is drawn) | left | center | left |
   | weather | center | center | center | center |

   A tile without the field follows this table at whatever size it has now. When its size changes, by any path, its text moves to the default of the new size.
3. **A choice is stored as chosen.** When the person chooses an alignment, the field is written with that value, also when it equals the default of the present size. From then on a change of size does not change the alignment.
4. **Not chosen, not written.** A form in which the alignment row was not used saves nothing about the alignment: a missing field stays missing, a stored one stays as it is.
5. **Who writes it.** Only the link form and Edit weather. Every other write (move, resize, Tidy up, Undo, hide and restore of a weather tile, late colour, a change of size of all tiles) carries the field over untouched and never adds, changes or removes it.
6. **One function answers "which alignment does this tile have".** It takes the item and a size and returns the stored value or the default. The tile and the form both ask it.

### The row of the form while the size changes

- The row shows the alignment the tile will have after Save with the size now chosen in the form.
- The tile has no stored alignment and the row was not used: a change of `Size` moves the mark in the row to the default of the new size (a link: `Left` at 1×1, 2×1 and 2×2, `Center` at 1×2).
- The alignment is stored, or the row was used in this form: the mark stays where it is, whatever size is chosen.
- "Used" means any press on an option of the row, by pointer or by keyboard, also on the option that is marked already. So a person who sees `Left` and wants it kept presses it.
