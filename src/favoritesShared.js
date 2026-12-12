export const ICON_MODES = new Set(["favicon", "letter", "custom"]);
export const BACKGROUND_COLOR_SOURCES = new Set(["none", "auto", "manual"]);
export const LINK_URL_MAX_LENGTH = 2000;
export const LINK_LABEL_MAX_LENGTH = 100;
export const HEX_COLOR_VALIDATION_PATTERN = /^#[0-9a-f]{6}$/i;

export function trimString(value) {
  return typeof value === "string" ? value.trim() : "";
}

// What a link tile draws as text (docs/tile-text-options.md decision 2). `showName` and `showLink` are stored only when false, so
// anything but `false` means "shown" (a missing key, `true`, or a value that is not a boolean). 1x1 has no text box. A 2-wide tile of
// one row has room for one line: the host takes the place of the name, never both. `item` may be undefined.
export function favoriteTileText(item, { w, h }) {
  if (w === 1 && h === 1) {
    return { name: false, host: false };
  }
  const wantName = item?.showName !== false;
  const wantLink = item?.showLink !== false;
  if (h === 1) {
    return { name: wantName, host: !wantName && wantLink };
  }
  return { name: wantName, host: wantLink };
}

// The accessible name of a link tile (docs/tile-text-options.md decision 3): the action and the label. When the host is the only text the
// tile draws (the name is off, the link is on, the tile has a text box), the host follows the label, so that the visible text is part of the
// name (WCAG 2.5.3 Label in Name; the label is not drawn then, and the host is what a person can say to a voice control). Every other tile,
// a 1×1 tile and a tile with no text included, is named as before. A link added with no name has its host as the label: the visible text is
// then already in the name and the host is not said twice (compared after trim and lower case; final design review L1-02, L3-01).
export function favoriteTileName(item, size, editing) {
  const action = editing ? "Edit" : "Open";
  const lines = favoriteTileText(item, size);
  const sameAsHost = String(item.label).trim().toLowerCase() === String(item.domain).trim().toLowerCase();
  return !lines.name && lines.host && !sameAsHost ? `${action} ${item.label}, ${item.domain}` : `${action} ${item.label}`;
}

// The two-tone title (docs/visual-language-controls.md decision 5): a heading's text split into the dark lead (its first `leadWords` words) and the grey tail
// (the rest, kept as written), so that `${lead} ${tail}` is the text. The run of spaces between the two is part of neither. A text with no word after the lead, or a word
// count that is not a whole number of at least 1, is a bug of the caller and is refused.
export function splitTwoToneTitle(text, leadWords) {
  if (typeof text !== "string" || !Number.isInteger(leadWords) || leadWords < 1) {
    throw new RangeError("splitTwoToneTitle needs a text and a whole number of lead words of at least 1");
  }
  const match = new RegExp(`^(\\S+(?:\\s+\\S+){${leadWords - 1}})\\s+(\\S[\\s\\S]*)$`).exec(text);
  if (!match) throw new RangeError(`"${text}" has no tail after ${leadWords} lead word(s)`);
  return { lead: match[1], tail: match[2] };
}
