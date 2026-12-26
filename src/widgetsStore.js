// src/widgetsStore.js
import { createMutationLock } from "./mutationLock.js";
import {
  cloneValue,
  hasOwnFields,
  isNonEmptyString,
  isParseableTimestamp,
  isRecord
} from "./storeUtils.js";
import {
  BACKGROUND_COLOR_SOURCES,
  EMOJI_MAX_UNITS,
  HEX_COLOR_VALIDATION_PATTERN,
  ICON_MODES
} from "./favoritesShared.js";
import {
  MAX_CHROME_WIDGETS,
  MAX_FAVORITE_WIDGETS,
  MAX_WEATHER_METRIC_WIDGETS,
  MAX_WIDGETS,
  NEWER_WIDGETS_MESSAGE,
  SYNC_WRITE_ERROR,
  TEXT_ALIGNS,
  WEATHER_METRIC_IDS,
  WIDGETS_MUTATION_LOCK_NAME,
  WIDGET_TYPES
} from "./widgetsShared.js";
import { CHROME_IDS, isValidGrid, placeMissing } from "./desktopLayout.js";
import { createWeatherLocationStore } from "./weatherStore.js";

export const WIDGETS_META_KEY = "quietTabWidgetsMeta";
// A meta from a newer version or an unreadable meta is never written over.
export const INVALID_WIDGETS_MESSAGE =
  "Your saved grid could not be read, so changes are paused. Reload this tab; if this keeps happening, update Quiet Tab.";

// One lock instance for the whole extension: every widgets mutation AND the layout self-heal
// run through it, so two new-tab pages can never interleave read-modify-write cycles.
export const withWidgetsMutationLock = createMutationLock(WIDGETS_MUTATION_LOCK_NAME);

// Layout version 3: a stored `grid.x` is signed and counts from the center line (docs/centered-grid.md).
// Any other version below it reads as `invalid` (the earlier layouts are no longer supported).
const WIDGETS_VERSION = 3;

export function widgetItemStorageKey(id) {
  return `quietTabWidget:${id}`;
}
// The prefix of every item key, derived from the writer above (resetUnreadableWidgets removes by it).
const WIDGET_ITEM_KEY_PREFIX = widgetItemStorageKey("");

export function createInitialWidgetsState(now = new Date().toISOString()) {
  return { version: WIDGETS_VERSION, items: [], createdAt: now, updatedAt: now };
}

function isHttpUrl(value) {
  if (!isNonEmptyString(value)) {
    return false;
  }

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isCustomIconUrl(value) {
  return value === null || isHttpUrl(value);
}

// An optional boolean field (docs/tile-text-options.md decision 1): absent, `true` or `false`; any other value is not a widget item.
function isOptionalBoolean(value, key) {
  return !Object.hasOwn(value, key) || typeof value[key] === "boolean";
}

// `manualColor` (docs/visual-language-foundation.md decision 7) is the last colour saved with Manual: absent or a hex, never required.
function isOptionalManualColor(value) {
  return (
    !Object.hasOwn(value, "manualColor") ||
    (typeof value.manualColor === "string" && HEX_COLOR_VALIDATION_PATTERN.test(value.manualColor))
  );
}

// `emoji` (docs/emoji-icon.md decision 5) is absent or a short string. It is not checked against the Unicode set, so that a newer emoji
// synced from a newer Chrome never makes a grid unreadable.
function isOptionalEmoji(value) {
  return (
    !Object.hasOwn(value, "emoji") ||
    (typeof value.emoji === "string" && value.emoji.length >= 1 && value.emoji.length <= EMOJI_MAX_UNITS)
  );
}

// `iconUpload` (docs/icon-upload.md, Storage format): the mark of the file behind the link's own picture, which stays on the computer it was chosen on.
function isOptionalIconUpload(value) {
  return !Object.hasOwn(value, "iconUpload") || (typeof value.iconUpload === "string" && /^[0-9a-f]{16}$/.test(value.iconUpload));
}

function isOptionalTextAlign(value) {
  return !Object.hasOwn(value, "textAlign") || TEXT_ALIGNS.has(value.textAlign);
}

function isFavoriteWidgetItem(value) {
  const requiredFields = [
    "id",
    "type",
    "url",
    "label",
    "domain",
    "iconMode",
    "customIconUrl",
    "backgroundColor",
    "backgroundColorSource",
    "createdAt",
    "updatedAt"
  ];

  return (
    isRecord(value) &&
    hasOwnFields(value, requiredFields) &&
    value.type === "favorite" &&
    isNonEmptyString(value.id) &&
    isHttpUrl(value.url) &&
    isNonEmptyString(value.label) &&
    isNonEmptyString(value.domain) &&
    ICON_MODES.has(value.iconMode) &&
    isCustomIconUrl(value.customIconUrl) &&
    typeof value.backgroundColor === "string" &&
    HEX_COLOR_VALIDATION_PATTERN.test(value.backgroundColor) &&
    BACKGROUND_COLOR_SOURCES.has(value.backgroundColorSource) &&
    isOptionalManualColor(value) &&
    isOptionalEmoji(value) &&
    isOptionalIconUpload(value) &&
    isParseableTimestamp(value.createdAt) &&
    isParseableTimestamp(value.updatedAt) &&
    isOptionalBoolean(value, "showName") &&
    isOptionalBoolean(value, "showLink") &&
    isOptionalTextAlign(value)
  );
}

function isWeatherMetricItem(value) {
  return (
    hasOwnFields(value, ["id", "type", "enabled"]) &&
    value.type === "weather-metric" &&
    WEATHER_METRIC_IDS.includes(value.id) &&
    typeof value.enabled === "boolean" &&
    isOptionalBoolean(value, "showCity") &&
    isOptionalTextAlign(value)
  );
}

const CHROME_ROLE_BY_ID = { [CHROME_IDS.edit]: "edit", [CHROME_IDS.add]: "add", [CHROME_IDS.settings]: "settings" };

function isChromeItem(value) {
  return (
    hasOwnFields(value, ["id", "type", "role"]) &&
    value.type === "chrome" &&
    CHROME_ROLE_BY_ID[value.id] === value.role
  );
}

// Field-level validity. The grid is checked separately: reads tolerate a missing/invalid grid (spec § Reading grid).
export function isWidgetItem(value) {
  if (!isRecord(value) || !WIDGET_TYPES.has(value.type)) {
    return false;
  }
  if (value.type === "favorite") return isFavoriteWidgetItem(value);
  if (value.type === "weather-metric") return isWeatherMetricItem(value);
  return isChromeItem(value);
}

// Reads and writes use the signed grid check; a chrome tile is always 1x1.
function hasValidGrid(item) {
  return isValidGrid(item.grid) && (item.type !== "chrome" || (item.grid.w === 1 && item.grid.h === 1));
}

function isStrictWidgetItem(value) {
  return isWidgetItem(value) && hasValidGrid(value);
}

function countOf(items, type) {
  return items.filter((item) => item?.type === type).length;
}

// `lenient` is for reads: items may lack a valid grid. Writes (setState) are strict: every item has one.
function isWidgetsStateWith(value, itemCheck) {
  const requiredFields = ["version", "items", "createdAt", "updatedAt"];

  return (
    isRecord(value) &&
    hasOwnFields(value, requiredFields) &&
    value.version === WIDGETS_VERSION &&
    Array.isArray(value.items) &&
    value.items.length <= MAX_WIDGETS &&
    countOf(value.items, "favorite") <= MAX_FAVORITE_WIDGETS &&
    countOf(value.items, "weather-metric") <= MAX_WEATHER_METRIC_WIDGETS &&
    countOf(value.items, "chrome") <= MAX_CHROME_WIDGETS &&
    new Set(value.items.map((item) => item?.id)).size === value.items.length &&
    value.items.every(itemCheck) &&
    isParseableTimestamp(value.createdAt) &&
    isParseableTimestamp(value.updatedAt)
  );
}

export function isWidgetsState(value) {
  return isWidgetsStateWith(value, isStrictWidgetItem);
}

function isWidgetsMeta(value) {
  const requiredFields = ["version", "order", "createdAt", "updatedAt"];

  return (
    isRecord(value) &&
    hasOwnFields(value, requiredFields) &&
    value.version === WIDGETS_VERSION &&
    Array.isArray(value.order) &&
    value.order.length <= MAX_WIDGETS &&
    value.order.every(isNonEmptyString) &&
    new Set(value.order).size === value.order.length &&
    isParseableTimestamp(value.createdAt) &&
    isParseableTimestamp(value.updatedAt)
  );
}

// `late` (docs/late-links.md decision 3): the places in `order` that waited at the last edit. Numbers, not ids: one key holds 8192 bytes.
function lateIds({ order, late }) {
  return new Set(Array.isArray(late) && late.every((place) => Number.isInteger(place) && Object.hasOwn(order, place)) ? late.map((place) => order[place]) : []);
}

// `result` is what storageArea.get(WIDGETS_META_KEY) returned.
// missing | valid (v3) | newer (version above ours) | invalid (anything else, including a v1 or v2 meta)
export function inspectWidgetsMeta(result) {
  if (!Object.hasOwn(result ?? {}, WIDGETS_META_KEY)) {
    return "missing";
  }
  const raw = result[WIDGETS_META_KEY];
  if (isWidgetsMeta(raw)) {
    return "valid";
  }
  if (isRecord(raw) && Number.isInteger(raw.version) && raw.version > WIDGETS_VERSION) {
    return "newer";
  }
  return "invalid";
}

async function readMeta(storageArea) {
  const result = await storageArea.get(WIDGETS_META_KEY);
  const meta = result?.[WIDGETS_META_KEY];
  return isWidgetsMeta(meta) ? meta : null;
}

async function setOrThrow(storageArea, payload) {
  try {
    await storageArea.set(payload);
  } catch (cause) {
    throw new Error(SYNC_WRITE_ERROR, { cause });
  }
}

// A read keeps an item whose fields are valid but whose grid is missing or malformed: the grid is dropped and
// the item is "unplaced" (displayLayout gives it a cell). An item of another id under the key cannot be read. A read never deletes a key.
function readItem(values, id) {
  const value = values[widgetItemStorageKey(id)];
  if (!isWidgetItem(value) || value.id !== id) return null;
  if (value.grid === undefined || hasValidGrid(value)) return value;
  const { grid: _dropped, ...rest } = value;
  return rest;
}

function withWaiting(state, order) {
  const here = new Set(state.items.map((item) => item.id));
  const waiting = order.filter((id) => !here.has(id));
  return cloneValue(waiting.length > 0 ? { ...state, waiting } : state);
}

export function createWidgetsStore(
  storageArea,
  { now = () => new Date().toISOString() } = {}
) {
  // Only a valid v3 meta or none at all may be written. Anything else reads as an empty state, so a write from it
  // would replace the stored layout with just the affected items and orphan every other widget.
  async function assertWritable() {
    const kind = inspectWidgetsMeta(await storageArea.get(WIDGETS_META_KEY));
    if (kind === "newer") throw new Error(NEWER_WIDGETS_MESSAGE);
    if (kind === "invalid") throw new Error(INVALID_WIDGETS_MESSAGE);
  }

  return {
    assertWritable,

    // Bytes of Chrome Sync that an import may fill: some are left for the edits after it (docs/bookmarks-import.md).
    async getRoom() {
      return 102400 - 3000 - (await storageArea.getBytesInUse(null));
    },

    // Also the ids whose item cannot be read yet (getState leaves those out).
    async getOrder() {
      return (await readMeta(storageArea))?.order ?? [];
    },

    // The city lives in the same area: an import compares it with the one of its file, and writes it through `setState`.
    getCity: () => createWeatherLocationStore(storageArea).getLocation(),

    // The marks of all item keys, the ones outside the order included, from one read of the area. null while the meta is not valid or an item of the
    // order has no key: its mark is not known, so no picture may be removed (docs/icon-upload.md, Storage format).
    async getUploads() {
      const values = await storageArea.get(null);
      if (inspectWidgetsMeta(values) !== "valid") return null;
      if (values[WIDGETS_META_KEY].order.some((id) => !Object.hasOwn(values, widgetItemStorageKey(id)))) return null;
      const itemKeys = Object.keys(values).filter((key) => key.startsWith(WIDGET_ITEM_KEY_PREFIX));
      return new Set(itemKeys.map((key) => values[key]?.iconUpload).filter(Boolean));
    },

    // Items may lack `grid` (unplaced); callers lay them out with displayLayout. Order is `meta.order`.
    // `waiting` (only when there are some): the ids without a readable item, or all of them when the items do not make a valid grid together.
    // An item that the last edit was made without has `late: true`, in memory only (docs/late-links.md decisions 2-4).
    async getState() {
      const meta = await readMeta(storageArea);

      if (!meta) {
        return createInitialWidgetsState(now());
      }

      const itemKeys = meta.order.map(widgetItemStorageKey);
      const itemsResult = itemKeys.length > 0 ? await storageArea.get(itemKeys) : {};
      const late = lateIds(meta);
      const items = meta.order
        .map((id) => readItem(itemsResult, id))
        .filter((item) => item !== null)
        .map((item) => (late.has(item.id) ? { ...item, late: true } : item));

      const state = { version: WIDGETS_VERSION, items, createdAt: meta.createdAt, updatedAt: meta.updatedAt };
      if (!isWidgetsStateWith(state, isWidgetItem)) state.items = [];
      return withWaiting(state, meta.order);
    },

    // `seen`: the ids of the items this edit has read. Only they can be removed; any other id of the stored order that `state` has no item for
    // waits: it keeps its place and its key is not touched (docs/late-links.md decision 1). Returns the written state; what comes during
    // the write is seen by the next read.
    // `extra` is given by a replacement from a file (docs/grid-backup.md decision 6): its keys join the one write, which Chrome takes whole or
    // not at all; a removed item is `null` in it, so its room is free at once; the order is that of `state`; a failed removal is silent.
    async setState(state, seen = [], extra = null) {
      if (!isWidgetsState(state)) {
        throw new Error("Invalid grid state");
      }
      await assertWritable();

      const items = new Map(cloneValue(state.items).map(({ late: _late, ...item }) => [item.id, item]));
      const storedOrder = (await readMeta(storageArea))?.order ?? [];
      const removedIds = storedOrder.filter((id) => seen.includes(id) && !items.has(id));
      const kept = storedOrder.filter((id) => !removedIds.includes(id));
      const order = [...new Set(extra ? [...items.keys(), ...kept] : [...kept, ...items.keys()])];
      if (order.length > MAX_WIDGETS) throw new Error(SYNC_WRITE_ERROR);

      const late = [...order.keys()].filter((place) => !items.has(order[place]));
      const { createdAt, updatedAt } = state;
      const writePayload = {
        [WIDGETS_META_KEY]: { version: WIDGETS_VERSION, order, createdAt, updatedAt, ...(late.length > 0 && { late }) }
      };
      for (const [id, item] of items) {
        writePayload[widgetItemStorageKey(id)] = item;
      }

      const removedKeys = removedIds.map(widgetItemStorageKey);
      if (extra) Object.assign(writePayload, extra, Object.fromEntries(removedKeys.map((key) => [key, null])));

      await setOrThrow(storageArea, writePayload);

      if (removedKeys.length > 0) {
        await storageArea.remove(removedKeys).catch((error) => {
          if (!extra) throw error;
        });
      }

      const written = order.filter((id) => items.has(id)).map((id) => items.get(id));
      return withWaiting({ version: WIDGETS_VERSION, items: written, createdAt, updatedAt }, order);
    },

    async clearState() {
      const meta = await readMeta(storageArea);
      const order = meta?.order ?? [];
      await storageArea.remove([WIDGETS_META_KEY, ...order.map(widgetItemStorageKey)]);
    }
  };
}

// A system tile as a new grid has it; the place comes from `placeMissing`.
export const newSystemItem = (id, grid) =>
  id.startsWith("weather:") ? { id, type: "weather-metric", enabled: true, grid } : { id, type: "chrome", role: CHROME_ROLE_BY_ID[id], grid };

// ---------------------------------------------------------------------------
// ensureWidgetsLayout: fresh-install defaults and self-heal (replaces ensureWeatherMetrics).
// Lays out any missing weather metric and chrome tile as one contiguous block nearest the center of 12 reference columns.
// Writes only for a `valid` (v3) or `missing` meta; `newer` and `invalid` (a v1 or v2 meta included) are left alone.
// Item keys are written before the meta; idempotent.
// Optional `screen` = { rows, columns } (the first screen of this boot, `newtab.js` `firstScreen()`): when ALL seven system items are
// absent (the first appearance), the block takes the first-placement row of it (docs/vertical-center.md, centered, stored from the middle
// row); `placeMissing` validates it. No / an invalid `screen` means stored row 0; a partial self-heal starts at the grid's top row.
// `y` is never recomputed later.
// ---------------------------------------------------------------------------
export const ENSURED_IDS = [...WEATHER_METRIC_IDS, CHROME_IDS.edit, CHROME_IDS.add, CHROME_IDS.settings];

// A state that has an item for each of the seven system ids (docs/backlog-closeout.md decision 3, 154 (4)): what a healthy re-read looks like after
// a failed ensure. It counts the PRESENCE of an item with the id, as `ensureWidgetsLayout` does with `readable(id) === null` (a metric the user hid,
// `enabled: false`, is present), and a repeated id counts once.
export function hasEverySystemTile(items) {
  if (!Array.isArray(items)) return false;
  const present = new Set(items.map((item) => item?.id));
  return ENSURED_IDS.every((id) => present.has(id));
}

export function ensureWidgetsLayout(storageArea, { now = () => new Date().toISOString(), screen } = {}) {
  return withWidgetsMutationLock(async () => {
    const metaResult = await storageArea.get(WIDGETS_META_KEY);
    const kind = inspectWidgetsMeta(metaResult);
    if (kind !== "valid" && kind !== "missing") {
      return { changed: false, meta: kind };
    }

    const timestamp = now();
    const meta =
      kind === "valid"
        ? metaResult[WIDGETS_META_KEY]
        : { version: WIDGETS_VERSION, order: [], createdAt: timestamp, updatedAt: timestamp };

    const keys = [...new Set([...meta.order, ...ENSURED_IDS])].map(widgetItemStorageKey);
    const stored = await storageArea.get(keys);
    const readable = (id) => readItem(stored, id);
    const existing = [...new Set([...meta.order, ...ENSURED_IDS])].map(readable).filter((item) => item !== null);

    const listed = new Set(meta.order);
    const absent = ENSURED_IDS.filter((id) => readable(id) === null);
    const unlisted = ENSURED_IDS.filter((id) => !listed.has(id));
    if (absent.length === 0 && unlisted.length === 0) {
      return { changed: false, meta: kind };
    }

    const spots = placeMissing(absent, existing, screen);
    const itemWrites = {};
    for (const id of absent) {
      itemWrites[widgetItemStorageKey(id)] = newSystemItem(id, spots.get(id));
    }

    if (Object.keys(itemWrites).length > 0) {
      await setOrThrow(storageArea, itemWrites);
    }
    await setOrThrow(storageArea, {
      [WIDGETS_META_KEY]: { ...meta, order: [...meta.order, ...unlisted], updatedAt: timestamp }
    });
    return { changed: true, meta: kind };
  });
}

// ---------------------------------------------------------------------------
// resetUnreadableWidgets: the only path that erases the whole grid (docs/unreadable-grid-reset.md decision 6; `setState` also calls `remove`,
// for the items an edit dropped, and `clearState` is test-only). Runs under the widgets lock and reads the area ONCE: the meta check
// (`inspectWidgetsMeta`) and the key list both come from that one snapshot of `get(null)`, so they cannot disagree. ONLY an `invalid` meta
// is erased: for `valid`, `missing` or `newer` nothing is removed and { reset: false, meta } is returned (another tab already reset or fixed
// the data, or the grid is a newer version's, which is never erased). For `invalid` ONE `remove` takes `quietTabWidgetsMeta` and every key
// of the snapshot that starts with `quietTabWidget:`, the item keys the unreadable meta does not list included (its `order` cannot be
// trusted, and a leftover system item would come back through ensureWidgetsLayout). Every other key stays, the city and the first-run flags
// included. The one window left open is between that `get` and the `remove` (the lock is local to the
// extension's pages): a readable meta that Chrome Sync brings in meanwhile is erased with the rest, and nothing closes it.
// `onReset` runs only after that `remove` has succeeded, under the same hold of the lock: the pictures of this computer go there
// (docs/icon-upload.md decision 6).
// ---------------------------------------------------------------------------
export function resetUnreadableWidgets(storageArea, { onReset = async () => {} } = {}) {
  return withWidgetsMutationLock(async () => {
    const snapshot = await storageArea.get(null);
    const kind = inspectWidgetsMeta(snapshot);
    if (kind !== "invalid") return { reset: false, meta: kind };
    const itemKeys = Object.keys(snapshot).filter((key) => key.startsWith(WIDGET_ITEM_KEY_PREFIX));
    await storageArea.remove([WIDGETS_META_KEY, ...itemKeys]);
    await onReset();
    return { reset: true, meta: "invalid" };
  });
}
