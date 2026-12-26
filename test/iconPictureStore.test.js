import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createIconPictureStore } from "../src/iconPictureStore.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";

// Keys and the form of `data` are literals from the section "Storage format" of docs/icon-upload.md.
const A = "0123456789abcdef";
const B = "fedcba9876543210";
const C = "00000000000000cc";
const WEBP = "data:image/webp;base64,AAAA";
const picture = (name) => ({ name, data: WEBP });
const marked = (...marks) => marks.map((iconUpload) => ({ iconUpload }));

function spied(initial = {}) {
  const area = createMemoryStorageArea(initial);
  const reads = [];
  const fail = {};
  const guard = (op) => {
    if (fail[op]) throw new Error(`${op} refused`);
  };
  return {
    reads,
    fail,
    area: {
      async get(key) { reads.push(key); guard("get"); return area.get(key); },
      async set(values) { guard("set"); return area.set(values); },
      async remove(key) { guard("remove"); return area.remove(key); }
    },
    all: () => area.get(null)
  };
}

describe("iconPictureStore", () => {
  it("load reads only the marks the page does not know, each once, and get answers from memory", async () => {
    const { area, reads } = spied({ [`quietTabIcon:${A}`]: picture("a.png"), [`quietTabIcon:${B}`]: picture("b.png") });
    const pictures = createIconPictureStore(area);
    assert.equal(pictures.get(A), null, "no load yet: null though local holds it");
    await pictures.load(marked(A, A));
    assert.deepEqual(reads, [[`quietTabIcon:${A}`]]);
    assert.deepEqual(pictures.get(A), { name: "a.png", data: "data:image/webp;base64,AAAA" });
    await pictures.load(marked(A, B));
    assert.deepEqual(reads[1], [`quietTabIcon:${B}`]);
    assert.equal(reads.length, 2);
  });

  it("an empty wish reads nothing", async () => {
    const { area, reads } = spied();
    const pictures = createIconPictureStore(area);
    await pictures.load([]);
    await pictures.load([{ id: "chrome:add" }, { iconUpload: undefined }]);
    assert.deepEqual(reads, []);
  });

  it("a value whose data does not begin as a WebP is no picture, and it does not stop the others (AS-ICU-25)", async () => {
    const damaged = [{ name: "x", data: "data:image/png;base64,AAAA" }, { name: "x", data: 7 }, { name: "x" }, null];
    for (const value of damaged) {
      const { area, all } = spied({ [`quietTabIcon:${A}`]: value, [`quietTabIcon:${B}`]: picture("b.png") });
      const pictures = createIconPictureStore(area);
      await pictures.load(marked(A, B));
      assert.equal(pictures.get(A), null, JSON.stringify(value));
      assert.deepEqual(pictures.get(B), picture("b.png"), JSON.stringify(value));
      assert.deepEqual((await all())[`quietTabIcon:${A}`], value, "a read never writes or removes");
    }
  });

  it("load never fails: what cannot be read is a missing picture, and the next load tries again", async () => {
    const { area, fail } = spied({ [`quietTabIcon:${A}`]: picture("a.png") });
    const pictures = createIconPictureStore(area);
    fail.get = true;
    await pictures.load(marked(A));
    assert.equal(pictures.get(A), null);
    fail.get = false;
    await pictures.load(marked(A));
    assert.deepEqual(pictures.get(A), picture("a.png"));
  });

  it("put writes name and data under the mark, and a refused write has the text of the spec and leaves no memory", async () => {
    const { area, fail, all } = spied();
    const pictures = createIconPictureStore(area);
    await pictures.put({ fingerprint: A, name: "a.png", data: WEBP });
    assert.deepEqual(await all(), { "quietTabIcon:0123456789abcdef": { name: "a.png", data: "data:image/webp;base64,AAAA" } });
    assert.deepEqual(pictures.get(A), picture("a.png"));
    fail.set = true;
    await assert.rejects(pictures.put({ fingerprint: B, name: "b.png", data: WEBP }), { message: "Couldn't keep the picture on this computer. Nothing was saved." });
    assert.equal(pictures.get(B), null);
  });

  it("sweep removes what is not in the set, from local and from memory, and only keys of pictures", async () => {
    const other = { quietTabWeatherCache: 1, "quietTabIconOther": 2 };
    const { area, all } = spied({ ...other, [`quietTabIcon:${A}`]: picture("a"), [`quietTabIcon:${B}`]: picture("b"), [`quietTabIcon:${C}`]: picture("c") });
    const pictures = createIconPictureStore(area);
    await pictures.load(marked(A, B, C));
    await pictures.sweep(new Set([A]));
    assert.deepEqual(await all(), { ...other, [`quietTabIcon:${A}`]: picture("a") });
    assert.deepEqual([pictures.get(A), pictures.get(B), pictures.get(C)], [picture("a"), null, null]);
    await pictures.sweep(new Set());
    assert.deepEqual(await all(), other);
    assert.equal(pictures.get(A), null);
  });

  // `area.get` of a load (an array of keys) answers with what was there when it was asked, only after `release`.
  function held(initial) {
    const area = createMemoryStorageArea(initial);
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    return {
      release,
      area: {
        async get(key) {
          const values = await area.get(key);
          if (Array.isArray(key)) await gate;
          return values;
        },
        set: (values) => area.set(values),
        remove: (key) => area.remove(key)
      }
    };
  }

  it("a sweep during a load keeps the removed picture out of memory, and the used one still arrives", async () => {
    const { area, release } = held({ [`quietTabIcon:${A}`]: picture("a"), [`quietTabIcon:${B}`]: picture("b") });
    const pictures = createIconPictureStore(area);
    const loading = pictures.load(marked(A, B));
    await pictures.sweep(new Set([B]));
    release();
    await loading;
    assert.deepEqual([pictures.get(A), pictures.get(B)], [null, picture("b")]);
  });

  it("a load that starts while a sweep is still removing does not keep the removed picture either", async () => {
    const { area, release } = held({ [`quietTabIcon:${A}`]: picture("a") });
    const pictures = createIconPictureStore(area);
    const sweeping = pictures.sweep(new Set());
    const loading = pictures.load(marked(A));
    await sweeping;
    release();
    await loading;
    assert.equal(pictures.get(A), null);
  });

  it("sweep never fails, and drops from memory also when local cannot be changed", async () => {
    for (const op of ["get", "remove"]) {
      const { area, fail } = spied({ [`quietTabIcon:${A}`]: picture("a") });
      const pictures = createIconPictureStore(area);
      await pictures.load(marked(A));
      fail[op] = true;
      await pictures.sweep(new Set());
      assert.equal(pictures.get(A), null, op);
    }
  });
});

// docs/grid-backup.md decision 7.
describe("iconPictureStore: read(marks)", () => {
  it("gives the pictures that are in the storage now, whatever the page remembers, and only pictures", async () => {
    const damaged = { name: "x", data: "data:image/png;base64,AAAA" };
    const { area } = spied({ [`quietTabIcon:${A}`]: picture("a.png"), [`quietTabIcon:${B}`]: damaged, [`quietTabIcon:${C}`]: picture("c.png") });
    const pictures = createIconPictureStore(area);
    await pictures.load(marked(A));
    await area.remove(`quietTabIcon:${A}`); // another tab's sweep
    assert.deepEqual(pictures.get(A), picture("a.png"));
    assert.deepEqual([...(await pictures.read([A, B, C]))], [[C, { name: "c.png", data: WEBP }]]);
    assert.deepEqual(pictures.get(A), picture("a.png"), "the memory of the page stays");
    assert.equal(pictures.get(C), null);
  });

  it("fails when the storage does", async () => {
    const { area, fail } = spied({ [`quietTabIcon:${A}`]: picture("a.png") });
    const pictures = createIconPictureStore(area);
    await pictures.load(marked(A));
    fail.get = true;
    await assert.rejects(pictures.read([A]), /get refused/);
  });
});
