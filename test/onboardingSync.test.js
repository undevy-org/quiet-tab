import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ARRIVAL_RECHECK_MS, ARRIVAL_WAIT_MS, arrivalDecision, hasLinks, snapshotArea } from "../src/onboardingSync.js";
import { ENSURED_IDS } from "../src/widgetsStore.js";

const KEY = "chrome:add"; // any system tile: the module takes the id as an argument and does not know which one it is
const SYSTEM = [...ENSURED_IDS];
const LINKS = ["a", "b", "c"];

// A whole grid of another device with three links, no marks, first look.
const arrived = {
  metaKind: "valid",
  order: [...SYSTEM, ...LINKS],
  itemIds: [...SYSTEM, ...LINKS],
  keyTileId: KEY,
  ownIds: [],
  syncedMark: false,
  localMark: false,
  sameGrid: false,
  waited: false,
  rechecked: false
};
const decide = (over = {}) => arrivalDecision({ ...arrived, ...over });
const bare = { order: SYSTEM, itemIds: SYSTEM };

describe("hasLinks", () => {
  it("counts every id that is not a system tile", () => {
    assert.equal(hasLinks([...SYSTEM, "a"]), true);
    assert.equal(hasLinks(SYSTEM), false);
    assert.equal(hasLinks([]), false);
    assert.equal(hasLinks(undefined), false);
  });

  it("does not count own links, and counts a foreign one next to them", () => {
    assert.equal(hasLinks([...SYSTEM, "a", "b"], ["a", "b"]), false);
    assert.equal(hasLinks([...SYSTEM, "a", "b"], ["a"]), true);
  });
});

describe("arrivalDecision: the table of decision 5", () => {
  it("a whole grid of another device with links has arrived", () => {
    assert.equal(decide(), "adopt");
    assert.equal(decide({ syncedMark: true }), "adopt");
  });

  it("the synced mark with another grid without links has arrived too", () => {
    assert.equal(decide({ ...bare, syncedMark: true }), "adopt");
  });

  it("a failed read changes nothing, also with the local mark", () => {
    assert.equal(decide({ metaKind: "failed" }), "stay");
    assert.equal(decide({ metaKind: "failed", localMark: true }), "stay");
    assert.equal(decide({ metaKind: "failed", waited: true }), "stay");
  });

  it("no meta: the wizard stays, or closes quietly when another tab has finished", () => {
    assert.equal(decide({ metaKind: "missing", order: [], itemIds: [] }), "stay");
    assert.equal(decide({ metaKind: "missing", order: [], itemIds: [], syncedMark: true }), "stay");
    assert.equal(decide({ metaKind: "missing", order: [], itemIds: [], localMark: true }), "close-quietly");
  });

  it("a newer or unreadable meta reloads the page, before every other line", () => {
    for (const metaKind of ["newer", "invalid"]) {
      assert.equal(decide({ metaKind, order: [], itemIds: [] }), "reload");
      assert.equal(decide({ metaKind, order: [], itemIds: [], localMark: true }), "reload");
    }
  });

  it("the local mark of another tab closes quietly, unless another grid has links or the synced mark", () => {
    assert.equal(decide({ localMark: true, sameGrid: true }), "close-quietly");
    assert.equal(decide({ localMark: true, sameGrid: true, syncedMark: true }), "close-quietly");
    assert.equal(decide({ ...bare, localMark: true }), "close-quietly");
    assert.equal(decide({ localMark: true }), "adopt");
    assert.equal(decide({ ...bare, localMark: true, syncedMark: true }), "adopt");
  });

  it("the local mark comes before the wait for the parts of the same grid", () => {
    assert.equal(decide({ localMark: true, sameGrid: true, itemIds: SYSTEM }), "close-quietly");
  });

  it("no links and no mark: the wizard stays, own links do not count", () => {
    assert.equal(decide(bare), "stay");
    assert.equal(decide({ ...bare, sameGrid: true }), "stay");
    assert.equal(decide({ ownIds: LINKS, sameGrid: true }), "stay");
    assert.equal(decide({ ownIds: ["a", "b"] }), "adopt");
  });

  it("the end of a wait with nothing to show leaves the wizard", () => {
    assert.equal(decide({ ...bare, waited: true }), "stay");
  });

  it("a grid that is not whole is waited for, then taken as it is", () => {
    assert.equal(decide({ itemIds: [...SYSTEM, "a"] }), "wait");
    assert.equal(decide({ itemIds: SYSTEM }), "wait"); // an id without its item is a link that has not come yet
    assert.equal(decide({ itemIds: [...SYSTEM, "a"], waited: true }), "adopt");
  });

  it("without the key tile the end of the wait is a reload", () => {
    const itemIds = arrived.itemIds.filter((id) => id !== KEY);
    assert.equal(decide({ itemIds }), "wait");
    assert.equal(decide({ itemIds, waited: true }), "reload");
    const order = arrived.order.filter((id) => id !== KEY); // not even in the order
    assert.equal(decide({ order, itemIds }), "wait");
    assert.equal(decide({ order, itemIds, waited: true }), "reload");
  });

  it("the mark on the same grid without links waits for the links", () => {
    assert.equal(decide({ ...bare, syncedMark: true, sameGrid: true }), "wait");
    assert.equal(decide({ ...bare, syncedMark: true, sameGrid: true, waited: true }), "adopt");
    assert.equal(decide({ syncedMark: true, sameGrid: true, rechecked: true }), "adopt");
  });

  it("links on the same grid get one more look, then have arrived", () => {
    assert.equal(decide({ sameGrid: true }), "recheck");
    assert.equal(decide({ sameGrid: true, rechecked: true }), "adopt");
    assert.equal(decide({ sameGrid: true, waited: true }), "adopt");
  });

  it("the limits are those of the spec", () => {
    assert.equal(ARRIVAL_RECHECK_MS, 300);
    assert.equal(ARRIVAL_WAIT_MS, 5000);
  });
});

describe("snapshotArea", () => {
  it("answers a string and an array from the values of one moment", async () => {
    const area = snapshotArea({ a: 1, b: 2 });
    assert.deepEqual(await area.get("a"), { a: 1 });
    assert.deepEqual(await area.get(["a", "b", "none"]), { a: 1, b: 2 });
    assert.deepEqual(await area.get("none"), {});
  });
});
