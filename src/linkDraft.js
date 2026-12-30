// The draft of the Add link and Edit link window (docs/link-window.md): what is typed and chosen, its checks and what is written. Pure: no DOM,
// no storage, no network.
import { GRID_COLORS_MAX } from "./colorValue.js";
import { fallbackColorForDomain, tileFillChannels } from "./favoriteColor.js";
import { LINK_LABEL_MAX_LENGTH, toEmoji } from "./favoritesShared.js";
import { checkedEmoji, normalizeFavoriteUrl, normalizeLabel, normalizeNullableImageUrl } from "./widgetsService.js";

export const COLOR_UNREADABLE = "Can't read this color. Use HEX, RGB or HSL.";
export const NO_PICTURE = "Choose a file or enter a picture address";
const DEFAULT_COLOR = "#24292f";

// `item`: the stored link, or null for Add link; `size`: the size the grid shows it at, 1×1 for Add link.
export function createLinkDraft(item, size) {
  const source = item?.backgroundColorSource ?? "none";
  // An own colour is the stored one, or the last one saved as such; an Auto or None colour is not (decision 6).
  const own = (source === "manual" ? item.backgroundColor : item?.manualColor)?.toLowerCase() ?? null;
  const opened = {
    url: item?.url ?? "",
    iconMode: item?.iconMode ?? "favicon",
    emoji: item?.emoji ?? "",
    iconUrl: item?.customIconUrl ?? "",
    iconUpload: item?.iconUpload ?? null,
    source,
    backgroundColor: item?.backgroundColor ?? null,
    textAlign: item?.textAlign ?? "center"
  };
  return {
    id: item?.id ?? null,
    url: opened.url,
    label: item?.label ?? "",
    iconMode: opened.iconMode,
    emoji: opened.emoji,
    iconUrl: opened.iconUrl,
    picture: undefined, // untouched; null: removed; { data, name, fingerprint }: chosen
    source,
    colorText: null, // only a text that does not read
    colorFormat: "hex",
    color: own ?? DEFAULT_COLOR, // the last good colour of Custom color
    manualColor: own,
    w: size.w,
    h: size.h,
    showName: item?.showName !== false,
    showLink: item?.showLink !== false,
    textAlign: opened.textAlign,
    opened
  };
}

// The mark of the picture the draft has: the chosen file, else the stored one unless removed.
export function draftPictureMark(draft) {
  return draft.picture === undefined ? draft.opened.iconUpload : draft.picture?.fingerprint ?? null;
}

function orNull(read, value) {
  try {
    return read(value);
  } catch {
    return null;
  }
}

// The emoji of the field as it would be stored; the stored one passes unchecked, as in the service (docs/emoji-icon.md decision 4).
function draftEmoji(draft) {
  if (draft.opened.emoji && draft.emoji.trim() === draft.opened.emoji) return draft.opened.emoji;
  return toEmoji(draft.emoji);
}

// Whether the icon comes from the emoji or from a file, which need no address for a colour.
function iconSource(draft) {
  if (draft.iconMode === "favicon") return "site";
  if (draft.iconMode === "emoji" && toEmoji(draft.emoji) !== null) return "emoji";
  if (draft.iconMode === "custom" && draftPictureMark(draft)) return "file";
  return "address";
}

const AUTO_SOURCE_LINES = {
  site: "From the site's icon",
  emoji: "From the emoji",
  file: "From the picture",
  address: "From the site's address"
};

export function autoSource(draft) {
  return AUTO_SOURCE_LINES[iconSource(draft)];
}

// The link for createFavoriteTile. `url` and `iconUrl` are the addresses as last read, which lag behind the typing; `autoColor` is the colour of
// Auto, null or absent while there is none yet. `address`: false when there is no address that reads.
export function draftTile(draft, { autoColor, url = draft.url, iconUrl = draft.iconUrl } = {}) {
  const parsed = orNull(normalizeFavoriteUrl, url);
  const domain = parsed?.domain ?? "";
  const label = draft.label.trim() || domain.slice(0, LINK_LABEL_MAX_LENGTH);
  const source = draft.source === "auto" && !parsed && ["site", "address"].includes(iconSource(draft)) ? "none" : draft.source;
  const tile = {
    id: draft.id,
    address: parsed !== null,
    url: parsed?.url ?? "",
    domain,
    label,
    iconMode: draft.iconMode,
    emoji: draftEmoji(draft),
    customIconUrl: orNull(normalizeNullableImageUrl, iconUrl),
    backgroundColorSource: source,
    backgroundColor: source === "manual" ? draft.color : (source === "auto" && autoColor) || fallbackColorForDomain(domain),
    showName: draft.showName && label !== "",
    showLink: draft.showLink && parsed !== null,
    textAlign: draft.textAlign
  };
  const mark = draftPictureMark(draft);
  if (mark) tile.iconUpload = mark;
  return tile;
}

function caught(check) {
  try {
    check();
    return null;
  } catch (error) {
    return { field: error.field, message: error.message };
  }
}

// The fault of the chosen icon, or null.
export function iconFault(draft) {
  if (draft.iconMode === "emoji") return draftEmoji(draft) === null ? caught(() => checkedEmoji(draft.emoji)) : null;
  // Under a file the address is neither checked nor sent (docs/icon-upload.md decision 4).
  if (draft.iconMode !== "custom" || draftPictureMark(draft)) return null;
  if (draft.iconUrl.trim() === "") return { field: "customIconUrl", message: NO_PICTURE };
  return caught(() => normalizeNullableImageUrl(draft.iconUrl));
}

// The first fault from top to bottom, or null: address, name, icon, colour. `icon: false` leaves the icon out, while a file is being read.
export function draftFault(draft, { icon = true } = {}) {
  let parsed;
  return (
    caught(() => { parsed = normalizeFavoriteUrl(draft.url); }) ??
    caught(() => normalizeLabel(draft.label, parsed.domain)) ??
    (icon ? iconFault(draft) : null) ??
    (draft.source === "manual" && draft.colorText !== null ? { field: "backgroundColor", message: COLOR_UNREADABLE } : null)
  );
}

// What is sent to the service, without the size: only the fields of the chosen icon and colour, the alignment and the picture only when changed.
export function draftPayload(draft) {
  const payload = {
    url: draft.url,
    label: draft.label,
    iconMode: draft.iconMode,
    backgroundColorSource: draft.source,
    showName: draft.showName,
    showLink: draft.showLink
  };
  if (draft.textAlign !== draft.opened.textAlign) payload.textAlign = draft.textAlign; // another tab may have written it
  if (draft.source === "manual") payload.backgroundColor = draft.color;
  if (draft.iconMode === "custom") {
    // Taking away a file that was only chosen here is no change: another tab may have stored one.
    if (draft.picture || (draft.picture === null && draft.opened.iconUpload)) payload.picture = draft.picture;
    if (!draftPictureMark(draft)) payload.customIconUrl = draft.iconUrl;
  }
  if (draft.iconMode === "emoji") payload.emoji = draft.emoji;
  return payload;
}

// What Save or Add would store, as one string: a draft whose result differs from that of the opened window has unsaved changes
// (docs/movable-windows.md decision 8). What the draft only remembers is not in it. A text it would refuse differs from what was there.
export function draftResult(draft) {
  const parsed = orNull(normalizeFavoriteUrl, draft.url);
  const mark = draft.iconMode === "custom" ? draftPictureMark(draft) : null;
  return JSON.stringify([
    parsed?.url ?? draft.url.trim(),
    draft.label.trim() || (parsed?.domain.slice(0, LINK_LABEL_MAX_LENGTH) ?? ""),
    draft.iconMode,
    draft.iconMode === "emoji" ? draftEmoji(draft) : null, // refused: null, which no window opens with
    draft.iconMode === "custom" && !mark ? orNull(normalizeNullableImageUrl, draft.iconUrl) : null,
    mark,
    draft.source,
    draft.source === "manual" ? draft.colorText ?? draft.color : null,
    draft.showName,
    draft.showLink,
    draft.textAlign,
    draft.w,
    draft.h
  ]);
}

// `Custom color` is marked (decision 6): the own colour of the link, else the one Auto has on the tile now, else the default. `tile`: what
// draftTile gave for the stage. The colour put in here is not an own one. Marked already, nothing changes.
export function enterCustomColor(draft, tile) {
  if (draft.source === "manual") return;
  draft.color = draft.manualColor ?? (tile.backgroundColorSource === "auto" ? tile.backgroundColor.toLowerCase() : DEFAULT_COLOR);
  draft.colorText = null;
  draft.source = "manual";
}

// A value the person typed, picked or took from a square.
export function takeOwnColor(draft, hex) {
  draft.color = draft.manualColor = hex.toLowerCase();
  draft.colorText = null;
  draft.source = "manual";
}

// Two colours that give a tile the same fill in both themes: the same hue and saturation, or greys.
function sameFill(a, b) {
  const [first, second] = [tileFillChannels(a), tileFillChannels(b)];
  return first.saturation === second.saturation && (first.saturation === 0 || first.hue === second.hue);
}

// `colors`: the most used first (gridColors with no limit). Equal fills are one square, the first of them; the cut comes after.
export function mergeSquares(colors) {
  return colors.filter((color, i) => colors.findIndex((other) => sameFill(other, color)) === i).slice(0, GRID_COLORS_MAX);
}

export function colorMark(draft, squares) {
  if (draft.source !== "manual") return draft.source;
  return squares.find((square) => sameFill(square, draft.color)) ?? "custom";
}

export const NO_ROOM_NOTE = "No room for both on 2×1"; // the longest reason: the window keeps its room
export const SMALL_TILE_NOTE = "Not on 1×1";

// What the size cannot show (decision 8): the dimmed controls and the reason at each of the two groups.
export function sizeLimits({ w, h, showName }) {
  const small = w === 1 && h === 1;
  const oneLine = w === 2 && h === 1 && showName;
  return {
    name: small,
    link: small || oneLine,
    align: small,
    tileNote: small ? SMALL_TILE_NOTE : oneLine ? NO_ROOM_NOTE : null,
    alignNote: small ? SMALL_TILE_NOTE : null
  };
}
