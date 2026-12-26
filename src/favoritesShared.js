export const ICON_MODES = new Set(["favicon", "letter", "emoji", "custom"]);
export const BACKGROUND_COLOR_SOURCES = new Set(["none", "auto", "manual"]);
export const LINK_URL_MAX_LENGTH = 2000;
export const LINK_LABEL_MAX_LENGTH = 100;
// The most UTF-16 units a stored emoji may have (docs/emoji-icon.md decision 5); the longest emoji today has 15.
export const EMOJI_MAX_UNITS = 32;
export const HEX_COLOR_VALIDATION_PATTERN = /^#[0-9a-f]{6}$/i;

export function trimString(value) {
  return typeof value === "string" ? value.trim() : "";
}

const graphemes = new Intl.Segmenter();

// The first grapheme of a text, "" for an empty one (docs/emoji-icon.md decision 8).
export function firstGrapheme(text) {
  return graphemes.segment(text)[Symbol.iterator]().next().value?.segment ?? "";
}

// A title of a page as the name of a link (docs/bookmarks-import.md R3): cut, not refused, and never inside a sign that a person sees as one.
export function cutLabel(text) {
  const start = text.slice(0, 4 * LINK_LABEL_MAX_LENGTH); // more than enough, and short work for a name of 60 MB
  if ([...start].length <= LINK_LABEL_MAX_LENGTH) return start;
  let cut = "";
  let room = LINK_LABEL_MAX_LENGTH - 1;
  for (const { segment } of graphemes.segment(start)) {
    room -= [...segment].length;
    if (room < 0) break;
    cut += segment;
  }
  return `${cut.trimEnd()}…`;
}

// The Unicode set of docs/emoji-icon.md decision 4, built when first needed: the `v` flag as a literal would stop this module from
// parsing in Chrome older than 112. `null` where the constructor throws: there nothing is an emoji.
let emojiPattern;
function emojiSet() {
  if (emojiPattern === undefined) {
    try {
      emojiPattern = new RegExp("^\\p{RGI_Emoji}$", "v");
    } catch {
      emojiPattern = null;
    }
  }
  return emojiPattern;
}

// The full form of one grapheme, or null when it is not an emoji (docs/emoji-icon.md decision 4): a part between joiners that is in the
// set only with U+FE0F gets that selector, at its end or before the closing U+20E3 of a keycap.
function completeEmoji(grapheme) {
  const set = emojiSet();
  if (!set) return null;
  if (set.test(grapheme)) return grapheme;
  const completed = grapheme
    .split("\u200D")
    .map((part) => {
      if (set.test(part)) return part;
      const full = part.endsWith("\u20E3") ? `${part.slice(0, -1)}\uFE0F\u20E3` : `${part}\uFE0F`;
      return set.test(full) ? full : part;
    })
    .join("\u200D");
  return set.test(completed) ? completed : null;
}

// The value of the Emoji field as it is stored, or null when it is not exactly one emoji (docs/emoji-icon.md decision 4).
export function toEmoji(text) {
  if (typeof text !== "string") return null;
  const value = text.trim();
  return value !== "" && firstGrapheme(value) === value ? completeEmoji(value) : null;
}

// The one emoji the field keeps (docs/emoji-icon.md decision 3): the last that ends at or before the caret, else the first one after it.
// Returns { value, caret } with the caret at its end, or null when the text holds no emoji.
export function keepOneEmoji(text, caret) {
  let kept = null;
  for (const { segment, index } of graphemes.segment(text)) {
    const value = completeEmoji(segment);
    if (value === null) continue;
    const before = index + segment.length <= caret;
    if (before || kept === null) kept = value;
    if (!before) break;
  }
  return kept === null ? null : { value: kept, caret: kept.length };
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
