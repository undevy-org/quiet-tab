// The file of `Export grid` and `Import grid…` (docs/grid-backup.md). Pure. A file is untrusted input: only known fields are taken and each one is checked.
import { fallbackColorForDomain } from "./favoriteColor.js";
import { LINK_LABEL_MAX_LENGTH } from "./favoritesShared.js";
import { isValidGrid } from "./desktopLayout.js";
import { ONBOARDING_STARTER_LINKS } from "./onboardingStarters.js";
import { ISLANDS } from "./onboardingLayout.js";
import { hasLinks } from "./onboardingSync.js";
import { isRecord, isSameValue } from "./storeUtils.js";
import { isWeatherLocation } from "./weatherStore.js";
import { normalizeFavoriteUrl, normalizeNullableImageUrl } from "./widgetsService.js";
import { FARTHEST_CELL, MAX_FAVORITE_WIDGETS } from "./widgetsShared.js";
import { isWidgetItem } from "./widgetsStore.js";

export const GRID_FILE_MAX_BYTES = 12 * 1024 * 1024;
export class GridFileError extends Error {} // its message is for the person
const FORMAT = 1;
const LONGEST_VALUE = 8000; // bytes: a key of Chrome Sync holds 8192 with its name
const FIELDS = new Map([
  ["favorite", ["id", "type", "url", "label", "domain", "iconMode", "emoji", "customIconUrl", "iconUpload", "backgroundColor", "backgroundColorSource",
    "manualColor", "showName", "showLink", "textAlign", "createdAt", "updatedAt", "grid"]],
  ["weather-metric", ["id", "type", "enabled", "showCity", "textAlign", "grid"]],
  ["chrome", ["id", "type", "role", "grid"]]
]);
const CITY_FIELDS = ["version", "name", "country", "latitude", "longitude"];
const PICTURE_FIELDS = ["name", "data"];
const LINK_ID = /^[\w-]{1,32}$/; // 200 of them, waiting, still fit the meta key
const MARK = /^[0-9a-f]{16}$/;
const WEBP = /^data:image\/webp;base64,/;

// As Chrome counts it: UTF-8, and `<` and the two line separators take six bytes.
const fits = (value) => new TextEncoder().encode(JSON.stringify(value).replace(/[<\u2028\u2029]/g, "\\u0000")).length <= LONGEST_VALUE;
const pick = (value, fields) => Object.fromEntries(fields.filter((key) => Object.hasOwn(value, key)).map((key) => [key, value[key]]));
const usedPictures = (items, images) => {
  const marks = new Set(items.map((item) => item.iconUpload));
  return new Map([...images].filter(([mark]) => marks.has(mark)).map(([mark, picture]) => [mark, pick(picture, PICTURE_FIELDS)]));
};

export const gridFileName = (now) => `quiet-tab-grid-${now.toLocaleDateString("sv")}.json`; // Swedish dates are year-month-day

// `images`: a Map of mark to { name, data }.
export function writeGridFile({ items, city, images, now }) {
  return JSON.stringify({
    app: "quiet-tab",
    format: FORMAT,
    exportedAt: now,
    items: items.map((item) => pick(item, FIELDS.get(item.type))),
    city: city && pick(city, CITY_FIELDS),
    images: Object.fromEntries(usedPictures(items, images))
  }, null, 1);
}

// null: cannot be read, whatever is in it (a value nested thousands of levels deep makes the checks themselves throw).
// A link whose id has another form gets `id: null`.
function readItem(raw) {
  try {
    const item = pick(raw, FIELDS.get(raw.type));
    if (typeof item.id !== "string") return null; // an array would pass the validator, whose table takes its text for a key
    let newId = false;
    if (item.type === "favorite") {
      newId = !LINK_ID.test(item.id);
      if (newId) item.id = "-"; // for the checks below
      Object.assign(item, normalizeFavoriteUrl(item.url));
      // a value that is not text stays, for the validator to refuse
      if (typeof item.customIconUrl === "string") item.customIconUrl = normalizeNullableImageUrl(item.customIconUrl);
    }
    if (!isWidgetItem(item) || [...(item.label ?? "")].length > LINK_LABEL_MAX_LENGTH) return null;
    const { grid } = item;
    if (isValidGrid(grid) && Math.max(Math.abs(grid.x), Math.abs(grid.y)) <= FARTHEST_CELL && (item.type !== "chrome" || grid.w * grid.h === 1)) {
      item.grid = pick(grid, ["x", "y", "w", "h"]);
    } else delete item.grid; // the tile gets a free place
    if (!fits(item)) return null;
    if (newId) item.id = null;
    return item;
  } catch {
    return null;
  }
}

function readCity(raw) {
  try {
    const city = pick(raw, CITY_FIELDS);
    return isWeatherLocation(city) && Math.abs(city.latitude) <= 90 && Math.abs(city.longitude) <= 180 && fits(city) ? city : null;
  } catch {
    return null;
  }
}

const isPicture = ([mark, picture]) => MARK.test(mark) && typeof picture?.name === "string" && typeof picture.data === "string" && WEBP.test(picture.data);

// Throws a GridFileError. `items`: all tiles in the order of the file; `links`: the links among them; `skipped`: links that cannot be read.
// A link with `id: null` gets a new one.
export function readGridFile(text) {
  let raw = null;
  try {
    raw = JSON.parse(text);
  } catch {
    // not JSON: the message below
  }
  const ours = isRecord(raw) && raw.app === "quiet-tab";
  if (ours && Number.isInteger(raw.format) && raw.format > FORMAT) throw new GridFileError("This file was made by a newer version of Quiet Tab. Update Quiet Tab to import it.");
  if (!ours || raw.format !== FORMAT || !Array.isArray(raw.items)) throw new GridFileError("This isn't a Quiet Tab grid file.");
  const items = [];
  const links = [];
  const ids = new Set();
  let skipped = 0;
  for (const entry of raw.items) {
    const item = readItem(entry);
    if (item?.type === "favorite" && links.length < MAX_FAVORITE_WIDGETS) {
      if (ids.has(item.id)) item.id = null;
      if (item.id !== null) ids.add(item.id);
      links.push(item);
      items.push(item);
    } else if (item && item.type !== "favorite") {
      // a system or weather tile is one of its id: the first counts
      if (!ids.has(item.id)) items.push(item);
      ids.add(item.id);
    } else if (entry?.type !== "weather-metric" && entry?.type !== "chrome") skipped += 1;
  }
  if (links.length === 0) throw new GridFileError("There are no links in this file.");
  const pictures = isRecord(raw.images) ? Object.entries(raw.images).filter(isPicture) : [];
  return { items, links, city: readCity(raw.city), images: usedPictures(links, pictures), skipped };
}

// The links as step 2 of the first-run wizard writes them (checkedStarterInputs), without what differs in each: id, place and time.
const STARTERS = ONBOARDING_STARTER_LINKS.map(({ url, label, backgroundColorSource }) => {
  const address = normalizeFavoriteUrl(url);
  return { type: "favorite", ...address, label, iconMode: "favicon", customIconUrl: null, backgroundColor: fallbackColorForDomain(address.domain), backgroundColorSource };
});

// Nothing of the person's own: no links, or only links that differ from those of the wizard in nothing but their place. Any doubt: false.
export function isStarterGrid({ items, waiting }) {
  const links = items.filter((item) => item.type === "favorite");
  const cells = ISLANDS[links.length]?.cells; // the wizard gives the sizes of its island, or 2x1 where that has no room
  const sized = (cellOf) => links.every(({ grid }, i) => grid && grid.w === cellOf(i)?.w && grid.h === cellOf(i)?.h);
  return !hasLinks(waiting) &&
    links.every(({ id: _id, grid: _grid, createdAt, updatedAt, ...link }) => createdAt === updatedAt && STARTERS.some((starter) => isSameValue(link, starter))) &&
    (sized(() => ({ w: 2, h: 1 })) || sized((i) => cells?.get(String(i + 1))));
}
