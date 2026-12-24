// What the open first-run wizard does with the grid that Chrome Sync brings (docs/new-device-onboarding.md). Pure.
import { ENSURED_IDS } from "./widgetsStore.js";

export const ARRIVAL_RECHECK_MS = 300;
export const ARRIVAL_WAIT_MS = 5000;

// A link is every id of the order that is not a system tile, also when its item has not arrived; `ownIds`: written by this wizard.
export function hasLinks(order, ownIds = []) {
  return Array.isArray(order) && order.some((id) => !ENSURED_IDS.includes(id) && !ownIds.includes(id));
}

// The table of decision 5. `itemIds`: the ids whose item can be read; `localMark`: another tab of this device has finished; `sameGrid`: the creation time is
// that of the grid the wizard opened over; `waited` and `rechecked`: the 5 s and the 300 ms are over.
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

// A storage area over the answer of one read, for the stores.
export function snapshotArea(values) {
  return {
    async get(keys) {
      return Object.fromEntries([keys].flat().filter((key) => Object.hasOwn(values, key)).map((key) => [key, values[key]]));
    }
  };
}
