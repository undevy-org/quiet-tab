// What the open first-run wizard does with the grid that Chrome Sync brings (docs/new-device-onboarding.md decisions 5 and 6). Pure: no storage, no timers.
import { ENSURED_IDS } from "./widgetsStore.js";

export const ARRIVAL_RECHECK_MS = 300;
export const ARRIVAL_WAIT_MS = 5000;

// A link is every id of the stored order that is not a system tile, also when its item has not arrived; `ownIds` are the links this wizard wrote.
export function hasLinks(order, ownIds = []) {
  return Array.isArray(order) && order.some((id) => !ENSURED_IDS.includes(id) && !ownIds.includes(id));
}

// The table of decision 5, line by line. `metaKind` is inspectWidgetsMeta's answer; `itemIds` are the ids whose item can be read; `localMark` is the mark of
// this device set by another tab; `sameGrid` means the creation time of the grid the wizard opened over; `waited`: the 5 s are over; `rechecked`: the 300 ms are over.
export function arrivalDecision({ metaKind, order, itemIds, keyTileId, ownIds, syncedMark, localMark, sameGrid, waited, rechecked }) {
  if (metaKind === "newer" || metaKind === "invalid") return "reload";
  if (metaKind === "missing") return localMark ? "close-quietly" : "stay";
  if (metaKind !== "valid") return "stay";
  const links = hasLinks(order, ownIds);
  if (localMark && (sameGrid || !(links || syncedMark))) return "close-quietly";
  if (!links && !syncedMark) return "stay";
  const keyTile = itemIds.includes(keyTileId);
  if (!keyTile || !order.every((id) => itemIds.includes(id))) return waited ? (keyTile ? "adopt" : "reload") : "wait";
  if (!links && sameGrid) return waited ? "adopt" : "wait";
  if (sameGrid && !waited && !rechecked) return "recheck";
  return "adopt";
}

// One read of the whole sync area is one moment of it; the stores then read their keys from that moment.
export function snapshotArea(values) {
  return {
    async get(keys) {
      return Object.fromEntries([keys].flat().filter((key) => Object.hasOwn(values, key)).map((key) => [key, values[key]]));
    }
  };
}
