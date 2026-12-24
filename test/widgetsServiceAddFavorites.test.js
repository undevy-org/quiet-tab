import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createWidgetsService } from "../src/widgetsService.js";
import { WIDGETS_META_KEY, createWidgetsStore, ensureWidgetsLayout, withWidgetsMutationLock } from "../src/widgetsStore.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";

const NOW = "2026-10-07T10:00:00.000Z";

describe("widgetsService.addFavorites", () => {
  it("adds multiple favorites in one mutate and dedupes existing URLs", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `id-${Math.random()}` });
    await store.setState({
      version: 3,
      items: [
        {
          id: "f1",
          type: "favorite",
          url: "https://chatgpt.com/",
          label: "ChatGPT",
          domain: "chatgpt.com",
          iconMode: "favicon",
          customIconUrl: null,
          backgroundColor: "#24292f",
          backgroundColorSource: "auto",
          grid: { x: 0, y: 0, w: 2, h: 1 },
          createdAt: NOW,
          updatedAt: NOW
        }
      ],
      createdAt: NOW,
      updatedAt: NOW
    });
    const added = await service.addFavorites(
      [
        { url: "https://chatgpt.com/", label: "ChatGPT", w: 2, h: 1 },
        { url: "https://github.com/", label: "GitHub", w: 2, h: 1 }
      ],
      { columns: 12 }
    );
    assert.equal(added.length, 1);
    const state = await service.getState();
    assert.equal(state.items.filter((item) => item.type === "favorite").length, 2);
  });

  // docs/emoji-icon.md decisions 4, 5: the field is written only with emoji mode, completed; a bad value writes nothing.
  it("writes emoji only in emoji mode and refuses a bad value without a write", async () => {
    const storageArea = createMemoryStorageArea();
    const store = createWidgetsStore(storageArea, { now: () => NOW });
    let id = 0;
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `id-${++id}` });
    await assert.rejects(
      service.addFavorites(
        [
          { url: "https://a.com/", iconMode: "emoji", emoji: "\u{1F680}" },
          { url: "https://b.com/", iconMode: "emoji", emoji: "A" }
        ],
        { columns: 12 }
      ),
      { message: "Enter an emoji", field: "emoji" }
    );
    assert.equal((await service.getState()).items.length, 0);

    await service.addFavorites(
      [
        { url: "https://a.com/", iconMode: "emoji", emoji: " \u{2764} " },
        { url: "https://b.com/", iconMode: "letter", emoji: "A" },
        { url: "https://c.com/", emoji: "\u{1F680}" }
      ],
      { columns: 12 }
    );
    const items = (await service.getState()).items;
    assert.equal(items[0].emoji, "\u{2764}\u{FE0F}");
    assert.equal(Object.hasOwn(items[1], "emoji"), false);
    assert.equal(Object.hasOwn(items[2], "emoji"), false);
  });
});

// docs/new-device-onboarding.md decision 9: the wizard's Finish passes the ids of its own links; any other link in the fresh order stops the write.
describe("widgetsService.addFavorites with ownIds (the wizard over an arriving grid)", () => {
  const SYSTEM = ["weather:temperature", "weather:precipitation", "weather:airQuality", "weather:uv", "chrome:edit", "chrome:add", "chrome:settings"];
  const link = (id) => ({
    id, type: "favorite", url: `https://${id}.example/`, label: id, domain: `${id}.example`, iconMode: "favicon", customIconUrl: null,
    backgroundColor: "#24292f", backgroundColorSource: "none", grid: { x: 0, y: 3, w: 1, h: 1 }, createdAt: NOW, updatedAt: NOW
  });
  const OPTIONS = { columns: 14, island: { rows: 9 } };
  const input = { url: "https://new.example/", label: "New", w: 2, h: 1 };

  async function harness() {
    const area = createMemoryStorageArea();
    await ensureWidgetsLayout(area, { now: () => NOW, screen: { rows: 9, columns: 14 } });
    const writes = [];
    for (const op of ["set", "remove"]) {
      const original = area[op].bind(area);
      area[op] = async (arg) => { writes.push(op); return original(arg); };
    }
    let n = 0;
    const store = createWidgetsStore(area, { now: () => NOW });
    const service = createWidgetsService({ store, now: () => NOW, createId: () => `own-${++n}`, defaultBackgroundColor: () => "#24292f" });
    const addToOrder = async (item, { withItem = true } = {}) => {
      const { [WIDGETS_META_KEY]: meta } = await area.get(WIDGETS_META_KEY);
      await area.set({ [WIDGETS_META_KEY]: { ...meta, order: [...meta.order, item.id] }, ...(withItem ? { [`quietTabWidget:${item.id}`]: item } : {}) });
      writes.length = 0;
    };
    return { area, store, service, writes, addToOrder };
  }

  it("writes as before when the grid holds system tiles only", async () => {
    const { service, area } = await harness();
    assert.deepEqual(await service.addFavorites([input], { ...OPTIONS, ownIds: [] }), ["own-1"]);
    assert.deepEqual((await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY].order, [...SYSTEM, "own-1"]);
  });

  it("a foreign link in the fresh state: null, nothing written, also with no link chosen", async () => {
    for (const inputs of [[input], []]) {
      const { service, area, writes, addToOrder } = await harness();
      await addToOrder(link("foreign"));
      const before = await area.get(null);
      assert.equal(await service.addFavorites(inputs, { ...OPTIONS, ownIds: [] }), null);
      assert.deepEqual(writes, []);
      assert.deepEqual(await area.get(null), before);
    }
  });

  it("an id whose item has not arrived is a foreign link too", async () => {
    const { service, writes, addToOrder } = await harness();
    await addToOrder(link("late"), { withItem: false });
    assert.equal(await service.addFavorites([input], { ...OPTIONS, ownIds: [] }), null);
    assert.deepEqual(writes, []);
  });

  it("own links do not stop a retry, a foreign one next to them does", async () => {
    const { service, addToOrder } = await harness();
    const own = await service.addFavorites([input], { ...OPTIONS, ownIds: [] });
    const more = { ...input, url: "https://more.example/" };
    assert.deepEqual(await service.addFavorites([more], { ...OPTIONS, ownIds: own }), ["own-2"]);
    await addToOrder(link("foreign"));
    assert.equal(await service.addFavorites([more], { ...OPTIONS, ownIds: ["own-1", "own-2"] }), null);
  });

  it("the question is asked under the write lock: a grid that comes while the lock is waited for is seen", async () => {
    const { service, writes, addToOrder } = await harness();
    let release;
    const held = withWidgetsMutationLock(() => new Promise((resolve) => { release = resolve; }));
    const adding = service.addFavorites([input], { ...OPTIONS, ownIds: [] });
    await new Promise((resolve) => setImmediate(resolve)); // everything that could run before the lock has run
    await addToOrder(link("foreign"));
    release();
    await held;
    assert.equal(await adding, null);
    assert.deepEqual(writes, []);
  });

  it("without ownIds the order is not asked for (an ordinary add next to other links)", async () => {
    const { service, addToOrder, store } = await harness();
    await addToOrder(link("foreign"));
    store.getOrder = () => assert.fail("no read of the order");
    assert.deepEqual(await service.addFavorites([input], { columns: 14 }), ["own-1"]);
  });

  it("a failed read of the order rejects and writes nothing", async () => {
    const { service, writes, store } = await harness();
    store.getOrder = () => Promise.reject(new Error("read failed"));
    await assert.rejects(service.addFavorites([input], { ...OPTIONS, ownIds: [] }), /read failed/);
    assert.deepEqual(writes, []);
  });

  // docs/late-links.md decisions 1, 8 (AS-LTL-14): what comes after the question of Finish, before its write reads the order.
  it("a foreign link that comes after the question stays in the order, and its key is not removed", async () => {
    for (const withItem of [true, false]) {
      const { service, area, store, writes, addToOrder } = await harness();
      const getOrder = store.getOrder.bind(store);
      store.getOrder = async () => {
        const order = await getOrder();
        await addToOrder(link("foreign"), { withItem });
        return order;
      };
      assert.deepEqual(await service.addFavorites([input], { ...OPTIONS, ownIds: [] }), ["own-1"]);
      assert.deepEqual((await area.get(WIDGETS_META_KEY))[WIDGETS_META_KEY].order, [...SYSTEM, "foreign", "own-1"]);
      assert.deepEqual(writes, ["set"]);
      assert.equal(Object.hasOwn(await area.get("quietTabWidget:foreign"), "quietTabWidget:foreign"), withItem);
    }
  });
});
