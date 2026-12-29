import { ENSURED_IDS, newSystemItem, withWidgetsMutationLock } from "./widgetsStore.js";
import {
  CHROME_IDS,
  canPlace,
  displayLayout,
  isOnGrid,
  isResizable,
  isTidy,
  isValidGrid,
  placeMissing,
  placeNew,
  placeResized,
  sameGrid,
  shiftRows,
  sizeOf,
  tidyLayout,
  toStored
} from "./desktopLayout.js";
import { FARTHEST_CELL, MAX_FAVORITE_WIDGETS, TEXT_ALIGNS } from "./widgetsShared.js";
import { bytesInSync } from "./storeUtils.js";
import { WEATHER_LOCATION_STORAGE_KEY } from "./weatherStore.js";
import { shortName } from "./iconPicture.js";
import { isFreshDesk, islandPlacements } from "./onboardingLayout.js";
import { hasLinks } from "./onboardingSync.js";
import {
  BACKGROUND_COLOR_SOURCES,
  HEX_COLOR_VALIDATION_PATTERN,
  ICON_MODES,
  LINK_LABEL_MAX_LENGTH,
  LINK_URL_MAX_LENGTH,
  toEmoji,
  trimString
} from "./favoritesShared.js";

const URL_SCHEME_PATTERN = /^([a-z][a-z\d+.-]*):(.*)$/i;

// The text after `scheme:` when the value has a scheme (`localhost:3000` has none: its "scheme" is a host and a port), else null.
function schemeRest(value) {
  const match = value.match(URL_SCHEME_PATTERN);

  if (!match) {
    return null;
  }

  const [, , rest] = match;
  if (rest.startsWith("//")) {
    return rest;
  }

  return isHostPortWithoutScheme(rest) ? null : rest;
}

function hasUrlScheme(value) {
  return schemeRest(value) !== null;
}

function isHostPortWithoutScheme(rest) {
  return /^\d+(?:[/?#]|$)/.test(rest);
}

// A validation error that names the dialog field it is about (docs/link-dialog-validation.md decision 3).
function fieldError(message, field) {
  const error = new Error(message);
  error.field = field;
  return error;
}

const LINK_TOO_LONG = "That link is too long (up to 2000 characters)"; // = LINK_URL_MAX_LENGTH
const ICON_LINK_TOO_LONG = "That icon link is too long (up to 2000 characters)"; // = LINK_URL_MAX_LENGTH
const LABEL_TOO_LONG = "That name is too long (up to 100 characters)"; // = LINK_LABEL_MAX_LENGTH
const IPV6_HOST_PATTERN = /^\[[0-9a-f:.]+\]$/i;
const IPV4_HOST_PATTERN = /^\d+\.\d+\.\d+\.\d+$/;
const HOST_LABEL_PATTERN = /^[a-z0-9_-]+$/i;

// The host part of what the person typed, read by URL grammar before the parser normalizes anything (docs/typography-copy.md
// decision 7): drop an optional `scheme:` and the slashes or backslashes after it, cut at the first `/`, `\`, `?` or `#`, take what
// follows the last `@` (credentials and several `@` are not part of the host), drop a trailing `:port`. No percent-decoding, no digit
// folding and no leading-zero removal, so every spelling the parser would normalize differs from the parsed host.
function typedHost(typed) {
  const rest = (schemeRest(typed) ?? typed).replace(/^[\\/]+/, "");
  const end = rest.search(/[\\/?#]/);
  const authority = end === -1 ? rest : rest.slice(0, end);
  return authority.slice(authority.lastIndexOf("@") + 1).replace(/:\d*$/, "");
}

// Can this parsed host name a site? An IPv6 literal in brackets: yes. Four decimal parts: only when the person typed exactly that
// address (`127.1`, `2130706433`, `0x7f.0.0.1` and `192.168.001.1` are the parser's work, far more often a typo than a wish).
// Anything else: one trailing dot is allowed (a rooted name), every other label is 1 or more characters from [a-z0-9_-], does not
// begin or end with `-` and holds a letter or a digit. No length rule: the 2000-character limit stays the only one.
function isRealHost(hostname, typed) {
  if (IPV6_HOST_PATTERN.test(hostname)) return true;
  if (IPV4_HOST_PATTERN.test(hostname)) return typedHost(typed) === hostname;
  const labels = (hostname.endsWith(".") ? hostname.slice(0, -1) : hostname).split(".");
  return labels.every((label) => HOST_LABEL_PATTERN.test(label) && !label.startsWith("-") && !label.endsWith("-") && /[a-z0-9]/i.test(label));
}

function withUrlProtocol(value) {
  return hasUrlScheme(value) ? value : `https://${value}`;
}

// Order: empty, typed length, whitespace and parse, normalized length, protocol, host.
export function normalizeFavoriteUrl(input) {
  const typed = trimString(input);

  if (typed === "") {
    throw fieldError("Enter a URL", "url");
  }
  if (typed.length > LINK_URL_MAX_LENGTH) {
    throw fieldError(LINK_TOO_LONG, "url");
  }
  if (/\s/.test(typed)) {
    throw fieldError("Enter a valid URL", "url");
  }

  let parsed;
  try {
    parsed = new URL(withUrlProtocol(typed));
  } catch {
    throw fieldError("Enter a valid URL", "url");
  }

  if (parsed.href.length > LINK_URL_MAX_LENGTH) {
    throw fieldError(LINK_TOO_LONG, "url");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw fieldError("Only http and https URLs are supported", "url");
  }
  if (!isRealHost(parsed.hostname, typed)) {
    throw fieldError("Enter a valid URL", "url");
  }

  return {
    url: parsed.href,
    domain: parsed.hostname
  };
}

export function normalizeNullableImageUrl(input) {
  const value = trimString(input);

  if (value === "") {
    return null;
  }
  if (value.length > LINK_URL_MAX_LENGTH) {
    throw fieldError(ICON_LINK_TOO_LONG, "customIconUrl");
  }
  // Same rule as the main link (docs/tile-text-options.md decision 7): whitespace is refused before parsing, so a space must be typed as %20.
  if (/\s/.test(value)) {
    throw fieldError("Enter a valid image URL", "customIconUrl");
  }

  let parsed;
  try {
    parsed = new URL(withUrlProtocol(value));
  } catch {
    throw fieldError("Enter a valid image URL", "customIconUrl");
  }

  if (parsed.href.length > LINK_URL_MAX_LENGTH) {
    throw fieldError(ICON_LINK_TOO_LONG, "customIconUrl");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw fieldError("Only http and https image URLs are supported", "customIconUrl");
  }

  return parsed.href;
}

// The typed name is limited; the fallback (the host) is cut instead, so the stored label always fits the Name limit.
export function normalizeLabel(label, domain) {
  const typed = trimString(label);
  // Code points, not UTF-16 units: an emoji is one character (docs/tile-text-options.md decision 8).
  if ([...typed].length > LINK_LABEL_MAX_LENGTH) {
    throw fieldError(LABEL_TOO_LONG, "label");
  }
  return typed || domain.slice(0, LINK_LABEL_MAX_LENGTH);
}

// Lenient key for the wizard's de-duplication: an old stored link is never re-validated (no-users policy, decision 1).
export function dedupKey(url) {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
}

function normalizeIconMode(iconMode) {
  if (!ICON_MODES.has(iconMode)) {
    throw fieldError("Choose a supported icon mode", "iconMode");
  }

  return iconMode;
}

export function checkedEmoji(value) {
  const emoji = toEmoji(value);
  if (emoji === null) {
    throw fieldError("Enter an emoji", "emoji");
  }
  return emoji;
}

// New item: the icon mode, and the emoji only when that mode is chosen; with another one the payload's emoji is not looked at
// (docs/emoji-icon.md decisions 4, 5).
function newIconFields(payload) {
  const iconMode = normalizeIconMode(payload.iconMode ?? "favicon");
  return iconMode === "emoji" ? { iconMode, emoji: checkedEmoji(payload.emoji) } : { iconMode };
}

function normalizeBackgroundColorSource(backgroundColorSource) {
  if (!BACKGROUND_COLOR_SOURCES.has(backgroundColorSource)) {
    throw fieldError("Choose a supported background color source", "backgroundColorSource");
  }

  return backgroundColorSource;
}

function deriveBackgroundColorSource(input, fallbackSource) {
  const source =
    input.backgroundColorSource ??
    (trimString(input.backgroundColor) ? "manual" : fallbackSource);

  return normalizeBackgroundColorSource(source);
}

// The last colour saved with Manual is remembered in its own field (docs/visual-language-foundation.md decision 7): a save that leaves
// the item with the source `manual` copies its `backgroundColor`; a save that leaves `auto` or `none` leaves the field as it is, and
// nothing removes it. `item` is a new or updated item, changed in place.
function rememberManualColor(item) {
  if (item.backgroundColorSource === "manual") {
    item.manualColor = item.backgroundColor;
  }
  return item;
}

function normalizeBackgroundColor(backgroundColor, domain, defaultBackgroundColor) {
  const color =
    trimString(backgroundColor) || trimString(defaultBackgroundColor(domain));

  if (!HEX_COLOR_VALIDATION_PATTERN.test(color)) {
    throw fieldError("Use a hex color like #24292f", "backgroundColor");
  }

  return color.toLowerCase();
}

// The two optional booleans of a link, each with the message of a value that is not a boolean; stored only when false
// (docs/tile-text-options.md decision 1). The weather tile's `showCity` is handled on its own, not through this list.
const LINK_SHOW_FIELDS = [
  ["showName", "Choose whether the tile shows its name"],
  ["showLink", "Choose whether the tile shows its link"]
];

// `field` names the dialog field the error is about (a link's `showName` and `showLink` pass their own key); the weather tile's `showCity`
// has no field of its own and passes none, so it throws a plain Error like `enabled`.
function checkedBoolean(value, message, field) {
  if (typeof value !== "boolean") {
    throw field ? fieldError(message, field) : new Error(message);
  }
  return value;
}

// New item: the keys of the payload that are false (a payload without the key, or with true, writes no key). The "false is stored, true
// writes nothing" rule lives in applyShowField only.
function newShowFields(payload) {
  const fields = {};
  for (const [key, message] of LINK_SHOW_FIELDS) {
    applyShowField(fields, payload, key, message, key);
  }
  return fields;
}

// An item or a fresh fields object: a payload without the key leaves the target as it is, false is stored, true removes the key.
function applyShowField(item, payload, key, message, field) {
  if (!Object.hasOwn(payload, key)) return;
  if (checkedBoolean(payload[key], message, field)) {
    delete item[key];
  } else {
    item[key] = false;
  }
}

// docs/tile-text-align.md: a payload without the key leaves the target as it is; center is the default and is not stored.
function applyTextAlign(item, payload) {
  if (!Object.hasOwn(payload, "textAlign")) return item;
  if (!TEXT_ALIGNS.has(payload.textAlign)) throw new Error("Choose how the text of the tile is aligned");
  if (payload.textAlign === "center") delete item.textAlign;
  else item.textAlign = payload.textAlign;
  return item;
}

function inputObject(input) {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    ? input
    : {};
}

function createDefaultId() {
  return `fav-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeSpan(value, name) {
  if (value !== 1 && value !== 2) {
    throw new Error(`Choose a supported tile ${name}`);
  }
  return value;
}

// The caller passes the current column count (effectiveColumns of the viewport, no upper bound): every explicit mutation
// is computed against the DISPLAYED layout (spec § Writes) and persists the displayed grid of every widget.
function requireColumns(options) {
  const columns = options?.columns;
  if (!Number.isInteger(columns) || columns < 2) {
    throw new Error("The current column count is required");
  }
  return columns;
}

// `viewportRows` (the page's first-screen row count, optional) only widens the drop area: anything but an integer
// 0..MAX_VIEWPORT_ROWS counts as 0, the old rule.
const MAX_VIEWPORT_ROWS = 4096;
// A width no cell of a file is out of: an import keeps the places whatever the window is (docs/grid-backup.md decision 6).
const EVERY_COLUMN = 2 * (FARTHEST_CELL + 2);
const CITY_PLACE = ["name", "country", "latitude", "longitude"];
function sanitizeViewportRows(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_VIEWPORT_ROWS ? value : 0;
}

function placeholderGrid(item) {
  const size = sizeOf(item);
  return { x: 0, y: 0, w: size.w, h: size.h };
}

// Resolve every widget to a valid STORED grid (x counts from the center line, run 15): on-grid ones to their displayed
// cell minus the origin of `columns`, hidden metrics keep (or get) a placeholder, already in the stored frame, that is
// ignored while hidden. Layouts the engine returns are displayed cells; every grid written back goes through toStored.
function rebase(state, columns) {
  const layout = displayLayout(state.items, columns);
  return {
    ...state,
    items: state.items.map((item) => {
      const spot = layout.get(item.id);
      return { ...item, grid: spot ? toStored(spot, columns) : isValidGrid(item.grid) ? item.grid : placeholderGrid(item) };
    })
  };
}

export class PlacementError extends Error {
  constructor(message = "That spot is taken") {
    super(message);
    this.name = "PlacementError";
    this.code = "PLACEMENT_REJECTED";
  }
}

// A stale tab touched a link that another tab deleted (docs/stale-link-and-host-contrast.md): the UI refreshes and says so
// instead of showing a technical form error. Only an id that no item has is "gone"; an id of another kind of item is a bug.
export class LinkGoneError extends Error {
  constructor(id) {
    super("This link was deleted in another tab.");
    this.name = "LinkGoneError";
    this.code = "link-gone";
    this.id = id;
  }
}

// The own picture of a link (docs/icon-upload.md decision 4): `picture` { fingerprint, name, data } puts it on, null takes it off, and a payload
// without the key leaves the mark as it is, so a dialog that did not touch it cannot bring an old one back.
function applyPicture(item, payload) {
  if (payload.picture === undefined) return item;
  if (payload.picture === null) delete item.iconUpload;
  else item.iconUpload = payload.picture.fingerprint;
  return item;
}

// The error for an update/delete of a favorite that is not there: gone (nobody has the id) or a wrong kind of item.
function missingFavoriteError(items, id) {
  return items.some((item) => item.id === id) ? new Error("Link not found") : new LinkGoneError(id);
}

// A cleared storage reads as a state without the Edit grid tile (docs/app-settings.md decision 2).
const isCleared = (items) => !items.some((item) => item.id === CHROME_IDS.edit);

// The links on the grid and the ones that have not come yet (docs/late-links.md decision 7).
const linkCount = ({ items, waiting = [] }) =>
  items.filter((item) => item.type === "favorite").length + waiting.filter((id) => !ENSURED_IDS.includes(id)).length;

// The stored tiles are still the ones the tidy wrote: the same set, cells, sizes and hidden state. Nothing else is compared.
const sameTiles = (items, after) =>
  items.length === after.size &&
  items.every(({ id, grid, enabled }) => after.has(id) && sameGrid(grid, after.get(id).grid) && enabled === after.get(id).enabled);

const ID_BYTES = 104; // of a new link: its id in the value, in the key and in the order, and its place; a byte more or less than they take

// The links of a file that the grid lacks, by address (docs/grid-backup.md decision 5); one that is on its way is known by its id only.
// Links of the file that share an address are all taken. `here`: already on the grid; `over`: no room.
// `bytes`: the room in Chrome Sync, when it is counted (docs/bookmarks-import.md): `full` says that it ended before the 200 links did.
export function missingLinks(state, links, bytes = Infinity) {
  const addresses = new Set(state.items.filter((item) => item.type === "favorite").map((item) => dedupKey(item.url)));
  const waiting = new Set(state.waiting);
  const fresh = links.filter(({ id, url }) => !waiting.has(id) && !addresses.has(dedupKey(url)));
  const missing = fresh.slice(0, Math.max(0, MAX_FAVORITE_WIDGETS - linkCount(state)));
  let left = bytes;
  const end = missing.findIndex((link) => (left -= bytesInSync(link) + ID_BYTES) < 0);
  if (end >= 0) missing.length = end;
  return { missing, here: links.length - fresh.length, over: fresh.length - missing.length, full: end >= 0 };
}

function withGrid(items, id, grid) {
  return items.map((item) => (item.id === id ? { ...item, grid } : item));
}

export function createWidgetsService({
  store,
  now = () => new Date().toISOString(),
  createId = createDefaultId,
  defaultBackgroundColor = () => "#24292f",
  pictures = null
}) {
  // Removes the pictures no stored link uses; nothing while the marks are not known (docs/icon-upload.md decision 6). Never fails.
  async function sweepPictures() {
    if (!pictures) return;
    const used = await store.getUploads().catch(() => null);
    if (used) await pictures.sweep(used);
  }

  // Decision 8: the pictures of a state are read before the page draws it. Never fails.
  async function withPictures(state) {
    await pictures?.load(state.items);
    return state;
  }

  // The order of decision 5, under the caller's lock: the picture goes to this computer first, the links to sync second.
  async function writeState(next, stored, picture) {
    if (picture) {
      try {
        await pictures.put(picture);
      } catch {
        await sweepPictures(); // the storage may be full of unused pictures
        await pictures.put(picture);
      }
    }
    let written;
    try {
      written = await store.setState(next, stored.map((item) => item.id));
    } catch (error) {
      // the new picture goes again, unless a stored link already uses it
      if (picture && !stored.some((item) => item.iconUpload === picture.fingerprint)) await sweepPictures();
      throw error;
    }
    const marks = new Map(written.items.map((item) => [item.id, item.iconUpload]));
    if (picture || stored.some((item) => item.iconUpload && marks.get(item.id) !== item.iconUpload)) await sweepPictures();
    return written;
  }

  async function mutate(options, build, picture = null) {
    return withWidgetsMutationLock(async () => {
      await store.assertWritable();
      const columns = requireColumns(options);
      const stored = await store.getState();
      // after the state: a link that comes between the two reads is seen
      if (options.ownIds && hasLinks(await store.getOrder(), options.ownIds)) return null;
      const base = rebase(stored, columns);
      const updatedAt = now();
      const items = await build({ base, stored: stored.items, columns, updatedAt });
      // A builder that returns null decided there is nothing to write (docs/post-onboarding-grid.md decision 2, no-op rule).
      // `false`: the same, and the answer is the state already read, so nothing after that read can fail (docs/grid-backup.md decision 10).
      if (items === false) return withPictures(stored);
      if (items === null) return withPictures(await store.getState());
      return withPictures(await writeState({ ...base, items, updatedAt }, stored.items, picture));
    });
  }

  // docs/grid-backup.md decision 5: one write; the places of the file are not used, its sizes are.
  async function addMissing({ links, counted }, options) {
    let plan;
    const state = await mutate(options, async ({ base, columns }) => {
      plan = missingLinks(base, links, counted ? await store.getRoom() : Infinity);
      const taken = new Set([...base.items.map((item) => item.id), ...(base.waiting ?? [])]);
      const layout = displayLayout(base.items, columns);
      const added = plan.missing.map((link) => {
        const id = link.id === null || taken.has(link.id) ? createId() : link.id;
        const spot = placeNew(layout, sizeOf(link), columns);
        layout.set(id, spot);
        return { ...link, id, grid: toStored(spot, columns) };
      });
      return added.length === 0 ? false : [...base.items, ...added];
    });
    return { ...plan, state };
  }

  // Decision 6: the tiles, their order, the city and the emptying of the old keys in one write. Every id of the stored order counts as seen,
  // the links on their way too. A read that fails before the write is thrown; nothing after it fails.
  function replaceGrid({ items, city }) {
    return withWidgetsMutationLock(async () => {
      await store.assertWritable();
      const seen = await store.getOrder();
      const createdAt = now();
      const tiles = items.map((item) => (item.id === null ? { ...item, id: createId() } : item));
      const next = rebase({ version: 3, items: tiles, createdAt, updatedAt: createdAt }, EVERY_COLUMN);
      const absent = ENSURED_IDS.filter((id) => !tiles.some((item) => item.id === id));
      const spots = placeMissing(absent, next.items);
      next.items.push(...absent.map((id) => newSystemItem(id, spots.get(id))));
      // a stored city that cannot be read counts as another one
      const cityChanged = Boolean(city) &&
        (await store.getCity().then((old) => CITY_PLACE.some((field) => old?.[field] !== city[field]), () => true));
      const written = await store.setState(next, seen, city ? { [WEATHER_LOCATION_STORAGE_KEY]: city } : {});
      await sweepPictures(); // the room of the old pictures is free before the new ones come
      return { state: await withPictures(written), cityChanged };
    });
  }

  // Decision 7: the pictures of a file, after its links are stored (`items`, as written). Under its own hold of the lock: only for links
  // that are on the stored grid and whose picture is not on this computer. Never fails: what cannot be checked, drawn or stored is `lost`.
  // `added`: written now; `present`: those of the links that are on this computer afterwards.
  async function restorePictures(images, redraw, items) {
    const marksOf = (list) => [...new Set(list.map((item) => item.iconUpload))].filter((mark) => images.has(mark));
    let marks = marksOf(items);
    let here = 0;
    let added = 0;
    let swept = false;
    try {
      await withWidgetsMutationLock(async () => {
        await store.assertWritable();
        marks = marksOf((await store.getState()).items);
        const found = await pictures.read(marks);
        here = found.size;
        for (const mark of marks.filter((wanted) => !found.has(wanted))) {
          try {
            const { name, data } = await redraw(images.get(mark));
            const picture = { fingerprint: mark, name: shortName(name), data };
            await pictures.put(picture).catch(async (error) => {
              if (swept) throw error;
              swept = true; // once for the whole import
              await sweepPictures(); // the storage may be full of unused pictures
              await pictures.put(picture);
            });
            added += 1;
          } catch {
            // counted as lost; the others go on
          }
        }
      });
    } catch {
      // what is missing here could not be found out: none is written
    }
    return { added, present: here + added, lost: marks.length - here - added };
  }

  return {
    addMissing,
    replaceGrid,
    restorePictures,

    async getState() {
      return withPictures(await store.getState());
    },

    // input.w / input.h (1 or 2, default 1×1). The new link takes the free block nearest to the center line.
    // options.island = { rows } (first-screen rows at call time) applies the post-onboarding island on a fresh desk that fits;
    // see src/onboardingLayout.js. One mutate: placeNew per row in order; skip URLs already on the grid (normalized); one MAX_FAVORITE_WIDGETS check.
    // options.ownIds (Finish of the wizard, the ids it has added): with any other link in the stored order nothing is written and the answer is null
    // (docs/new-device-onboarding.md decision 9).
    async addFavorites(inputs, options) {
      const list = Array.isArray(inputs) ? inputs : [];
      const addedIds = [];
      const island = options?.island ?? null;
      const written = await mutate(options, ({ base, columns, updatedAt }) => {
        // decided on the state BEFORE the adds (decision 3); only when the caller asks for the island
        const fresh = island != null && isFreshDesk(base.items);
        const existingUrls = new Set(
          base.items
            .filter((item) => item.type === "favorite")
            .map((item) => dedupKey(item.url))
        );
        const pending = [];
        for (const raw of list) {
          const payload = inputObject(raw);
          const normalizedUrl = normalizeFavoriteUrl(payload.url);
          if (existingUrls.has(normalizedUrl.url)) continue;
          existingUrls.add(normalizedUrl.url);
          pending.push({ payload, normalizedUrl });
        }
        if (linkCount(base) + pending.length > MAX_FAVORITE_WIDGETS) {
          throw new Error(`You can save up to ${MAX_FAVORITE_WIDGETS} links`);
        }
        let items = base.items;
        let layout = displayLayout(items, columns);
        for (const { payload, normalizedUrl } of pending) {
          const size = {
            w: normalizeSpan(payload.w ?? 2, "width"),
            h: normalizeSpan(payload.h ?? 1, "height")
          };
          const id = createId();
          const item = rememberManualColor({
            id,
            type: "favorite",
            url: normalizedUrl.url,
            label: normalizeLabel(payload.label, normalizedUrl.domain),
            domain: normalizedUrl.domain,
            customIconUrl: normalizeNullableImageUrl(payload.customIconUrl),
            ...newIconFields(payload),
            backgroundColor: normalizeBackgroundColor(
              payload.backgroundColor,
              normalizedUrl.domain,
              defaultBackgroundColor
            ),
            backgroundColorSource: deriveBackgroundColorSource(payload, "none"),
            ...applyTextAlign(newShowFields(payload), payload),
            grid: toStored(placeNew(layout, size, columns), columns),
            createdAt: updatedAt,
            updatedAt
          });
          items = [...items, item];
          layout = displayLayout(items, columns);
          addedIds.push(id);
        }
        if (island == null) return items;
        const placements = fresh
          ? islandPlacements({ k: addedIds.length, linkIds: addedIds, rows: island.rows, columns })
          : null;
        if (placements === null) return addedIds.length === 0 ? null : items;
        return items.map((item) => (placements.has(item.id) ? { ...item, grid: placements.get(item.id) } : item));
      });
      return written === null ? null : addedIds;
    },

    addFavorite(input, options) {
      const payload = inputObject(input);
      return mutate(options, ({ base, columns, updatedAt }) => {
        if (linkCount(base) >= MAX_FAVORITE_WIDGETS) {
          throw new Error(`You can save up to ${MAX_FAVORITE_WIDGETS} links`);
        }

        const normalizedUrl = normalizeFavoriteUrl(payload.url);
        const size = { w: normalizeSpan(payload.w ?? 1, "width"), h: normalizeSpan(payload.h ?? 1, "height") };
        const layout = displayLayout(base.items, columns);
        const item = rememberManualColor({
          id: createId(),
          type: "favorite",
          url: normalizedUrl.url,
          label: normalizeLabel(payload.label, normalizedUrl.domain),
          domain: normalizedUrl.domain,
          customIconUrl: normalizeNullableImageUrl(payload.customIconUrl),
          ...newIconFields(payload),
          backgroundColor: normalizeBackgroundColor(
            payload.backgroundColor,
            normalizedUrl.domain,
            defaultBackgroundColor
          ),
          backgroundColorSource: deriveBackgroundColorSource(payload, "none"),
          ...applyTextAlign(newShowFields(payload), payload),
          grid: toStored(placeNew(layout, size, columns), columns),
          createdAt: updatedAt,
          updatedAt
        });
        return [...base.items, applyPicture(item, payload)];
      }, payload.picture);
    },

    updateFavorite(id, input, options) {
      const payload = inputObject(input);
      return mutate(options, ({ base, columns, updatedAt }) => {
        const index = base.items.findIndex((item) => item.type === "favorite" && item.id === id);
        if (index === -1) {
          throw missingFavoriteError(base.items, id);
        }

        const nextItem = { ...base.items[index] };

        if (Object.hasOwn(payload, "url")) {
          const normalizedUrl = normalizeFavoriteUrl(payload.url);
          nextItem.url = normalizedUrl.url;
          nextItem.domain = normalizedUrl.domain;
        }
        if (Object.hasOwn(payload, "label")) {
          nextItem.label = normalizeLabel(payload.label, nextItem.domain);
        }
        if (Object.hasOwn(payload, "customIconUrl")) {
          nextItem.customIconUrl = normalizeNullableImageUrl(payload.customIconUrl);
        }
        if (Object.hasOwn(payload, "iconMode")) {
          nextItem.iconMode = normalizeIconMode(payload.iconMode);
          // Another mode keeps the stored emoji (docs/emoji-icon.md decision 5). The stored value passes unchecked, so that a link
          // with an emoji newer than this Chrome can still be edited (decision 4).
          const storedAgain = typeof payload.emoji === "string" && payload.emoji.trim() === nextItem.emoji;
          if (nextItem.iconMode === "emoji" && !storedAgain) {
            nextItem.emoji = checkedEmoji(payload.emoji);
          }
        }
        if (Object.hasOwn(payload, "backgroundColor")) {
          nextItem.backgroundColor = normalizeBackgroundColor(
            payload.backgroundColor,
            nextItem.domain,
            defaultBackgroundColor
          );
        }
        if (Object.hasOwn(payload, "backgroundColorSource")) {
          nextItem.backgroundColorSource = normalizeBackgroundColorSource(payload.backgroundColorSource);
        } else if (Object.hasOwn(payload, "backgroundColor")) {
          nextItem.backgroundColorSource = deriveBackgroundColorSource(payload, nextItem.backgroundColorSource);
        }
        rememberManualColor(nextItem);
        for (const [key, message] of LINK_SHOW_FIELDS) {
          applyShowField(nextItem, payload, key, message, key);
        }
        applyTextAlign(nextItem, payload);
        applyPicture(nextItem, payload);
        if (Object.hasOwn(payload, "w") || Object.hasOwn(payload, "h")) {
          const size = {
            w: normalizeSpan(payload.w ?? nextItem.grid.w, "width"),
            h: normalizeSpan(payload.h ?? nextItem.grid.h, "height")
          };
          nextItem.grid = toStored(placeResized(displayLayout(base.items, columns), id, size, columns), columns);
        }
        nextItem.updatedAt = updatedAt;
        return base.items.with(index, nextItem);
      }, payload.picture);
    },

    // A late Auto colour (docs/small-defects.md decision 4): the colour sampled from a favicon is written only if, in the state read under the mutation lock, the link
    // still exists, its source is still Auto and its address, icon mode, custom icon address, emoji (docs/emoji-icon.md decision 7) and own picture (docs/icon-upload.md decision 9) are the ones the colour was sampled from (`from`: { url, iconMode,
    // customIconUrl, emoji, iconUpload }, taken before the favicon was waited for). The check never looks at the state of the calling tab.
    // Returns { outcome, state }: "written" (the colour is stored, `state` is the new state), "equal" (the stored colour is already this one: nothing is written) or
    // "changed" (the link is gone or was changed by someone else: nothing is written, no field and no timestamp, and a deleted link is never created again). `state` is the
    // stored state in the last two. A newer or invalid meta rejects, as every mutation does; a colour that is not a hex colour rejects too, but only while the link is still the one the colour was sampled from (a changed or deleted link answers "changed" before the colour is looked at).
    async writeAutoAccent(id, from, color, options) {
      let outcome = "changed";
      const state = await mutate(options, ({ base, updatedAt }) => {
        const index = base.items.findIndex((item) => item.type === "favorite" && item.id === id);
        const item = index === -1 ? null : base.items[index];
        const unchanged =
          item !== null &&
          item.backgroundColorSource === "auto" &&
          item.url === from?.url &&
          item.iconMode === from?.iconMode &&
          (item.customIconUrl ?? null) === (from?.customIconUrl ?? null) &&
          (item.emoji ?? null) === (from?.emoji ?? null) &&
          (item.iconUpload ?? null) === (from?.iconUpload ?? null);
        if (!unchanged) return null;
        const backgroundColor = normalizeBackgroundColor(color, item.domain, defaultBackgroundColor);
        if (backgroundColor === item.backgroundColor) {
          outcome = "equal";
          return null;
        }
        outcome = "written";
        return base.items.with(index, { ...item, backgroundColor, updatedAt });
      });
      return { outcome, state };
    },

    deleteFavorite(id, options) {
      return mutate(options, ({ base }) => {
        if (!base.items.some((item) => item.type === "favorite" && item.id === id)) {
          throw missingFavoriteError(base.items, id);
        }
        return base.items.filter((item) => item.id !== id);
      });
    },

    // payload: { enabled?: boolean, showCity?: boolean, w?: 1|2, h?: 1|2 }. Hiding keeps the placeholder grid; restoring takes the free
    // block nearest to the center for its size.
    updateWeatherMetric(id, input, options) {
      const payload = inputObject(input);
      return mutate(options, ({ base, columns }) => {
        const index = base.items.findIndex((item) => item.type === "weather-metric" && item.id === id);
        if (index === -1) {
          // Nobody has the id: gone elsewhere (the storage was cleared in another tab, docs/stale-tab-recovery-followups.md);
          // an id of another kind of item is a bug.
          throw base.items.some((item) => item.id === id) ? new Error("Weather tile not found") : new LinkGoneError(id);
        }

        const current = base.items[index];
        const next = { ...current };
        let size = { w: current.grid.w, h: current.grid.h };
        if (Object.hasOwn(payload, "w") || Object.hasOwn(payload, "h")) {
          size = {
            w: normalizeSpan(payload.w ?? size.w, "width"),
            h: normalizeSpan(payload.h ?? size.h, "height")
          };
        }

        if (Object.hasOwn(payload, "enabled")) {
          if (typeof payload.enabled !== "boolean") {
            throw new Error("Choose whether the weather tile is shown");
          }
          next.enabled = payload.enabled;
        }
        applyShowField(next, payload, "showCity", "Choose whether the weather tile shows the city");
        applyTextAlign(next, payload);

        const layout = displayLayout(base.items, columns);
        if (next.enabled && !current.enabled) {
          next.grid = toStored(placeNew(layout, size, columns), columns);
        } else if (next.enabled) {
          next.grid = toStored(placeResized(layout, id, size, columns), columns);
        } else {
          next.grid = { ...current.grid, ...size };
        }
        return base.items.with(index, next);
      });
    },

    // Drop at the cell (x, y) the page shows: displayed row = stored row + `options.rowOffset` (required, an integer), and the stored row is
    // written back. PlacementError without the offset or when the block overlaps, overflows, or lies above row 0 or below the allowed row
    // (`options.viewportRows` adds the rows of the first screen, see maxDropRow).
    moveWidget(id, target, options) {
      return mutate(options, ({ base, columns }) => {
        const layout = displayLayout(base.items, columns);
        const current = layout.get(id);
        if (!current) {
          // Gone (no item has the id) is the stale-tab case; an existing item that is off the grid (a hidden metric) keeps the old text.
          throw base.items.some((item) => item.id === id) ? new Error("Tile not found") : new LinkGoneError(id);
        }
        const next = { x: target?.x, y: target?.y, w: current.w, h: current.h };
        const offset = options?.rowOffset;
        if (!Number.isInteger(offset) || !isValidGrid(next) ||
          !canPlace(shiftRows(layout, offset), id, next, columns, sanitizeViewportRows(options?.viewportRows))) {
          throw new PlacementError();
        }
        return withGrid(base.items, id, toStored({ ...next, y: next.y - offset }, columns));
      });
    },

    // docs/tidy-up.md decision 8: packs the grid that is STORED, for `options.columns` and `options.viewportRows`. With `options.size`
    // ({ w, h }) every link and weather tile on the grid takes that size too (docs/size-for-all.md decisions 2, 6, 7). Only `grid` is written.
    // Returns { outcome, state, undo, resized }: "written" with the snapshot for `undoTidy`; "tidy" (it was already), "empty" (a size and no
    // tile that takes it) or "cleared" (no Edit grid tile): nothing is written. `resized`: the write changed the size of at least one tile.
    async tidy(options) {
      const size = options?.size;
      let outcome = "cleared";
      let undo = null;
      let resized = false;
      const state = await mutate(options, ({ base, stored, columns }) => {
        if (isCleared(stored)) return null;
        outcome = "empty";
        if (size && !stored.some((item) => isResizable(item) && isOnGrid(item))) return null;
        outcome = "tidy";
        if (isTidy(stored, columns, options.viewportRows, size)) return null;
        outcome = "written";
        const cells = tidyLayout(stored, columns, options.viewportRows, size);
        const items = base.items.map((item) => ({ ...item, grid: cells.get(item.id) ?? item.grid }));
        resized = items.some(({ grid }, i) => grid.w !== base.items[i].grid.w || grid.h !== base.items[i].grid.h);
        undo = {
          // `base` has the cells converted to these columns, so it only serves a tile without a valid stored cell and a late link, whose stored
          // cell may not be the one it was seen in (docs/late-links.md decision 7)
          before: new Map(stored.map(({ id, grid, late }, i) => [id, isValidGrid(grid) && !late ? grid : base.items[i].grid])),
          after: new Map(items.map(({ id, grid, enabled }) => [id, { grid, enabled }]))
        };
        return items;
      });
      return { outcome, state, undo, resized };
    },

    // Decision 10: puts the grids of `undo` back if the stored tiles are still those the tidy wrote. "written", or "changed" / "cleared": nothing is.
    async undoTidy(undo, options) {
      let outcome = "cleared";
      const state = await mutate(options, ({ base, stored }) => {
        if (isCleared(stored)) return null;
        outcome = "changed";
        if (!sameTiles(stored, undo.after)) return null;
        outcome = "written";
        return base.items.map((item) => ({ ...item, grid: undo.before.get(item.id) }));
      });
      return { outcome, state };
    }
  };
}
