import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ONBOARDING_SYNCED_KEY,
  ONBOARDING_WIZARD_COMPLETE_KEY,
  createOnboardingStore,
  markOnboardingSynced,
  readOnboardingFlags
} from "../src/onboardingStore.js";
import { WEATHER_PROMPT_DISMISSED_KEY } from "../src/weatherStore.js";
import { WIDGETS_META_KEY } from "../src/widgetsStore.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";

describe("createOnboardingStore", () => {
  it("treats only exact true as complete", async () => {
    for (const value of [undefined, false, "true", 1]) {
      const area = createMemoryStorageArea(value === undefined ? {} : { [ONBOARDING_WIZARD_COMPLETE_KEY]: value });
      assert.equal(await createOnboardingStore(area).isComplete(), false, String(value));
    }
    const area = createMemoryStorageArea({ [ONBOARDING_WIZARD_COMPLETE_KEY]: true });
    assert.equal(await createOnboardingStore(area).isComplete(), true);
  });

  it("markComplete writes the flag", async () => {
    const area = createMemoryStorageArea({});
    const store = createOnboardingStore(area);
    await store.markComplete();
    assert.equal((await area.get(ONBOARDING_WIZARD_COMPLETE_KEY))[ONBOARDING_WIZARD_COMPLETE_KEY], true);
  });
});

describe("markOnboardingSynced", () => {
  it("writes true under its own key and nothing else", async () => {
    assert.equal(ONBOARDING_SYNCED_KEY, "quietTabOnboardingComplete");
    const area = createMemoryStorageArea({ other: 1 });
    await markOnboardingSynced(area);
    assert.deepEqual(await area.get(null), { other: 1, quietTabOnboardingComplete: true });
  });

  it("is silent when the write fails or there is no area", async () => {
    await markOnboardingSynced({ set: () => Promise.reject(new Error("quota")) });
    await markOnboardingSynced({ set: () => { throw new Error("context lost"); } });
    await markOnboardingSynced(undefined);
  });
});

describe("readOnboardingFlags", () => {
  const unknown = { flagRead: false, dismissed: false, completeRead: false, complete: false, syncedRead: false, synced: false, hasLinks: false };
  const never = { get: () => new Promise(() => {}) };
  const failing = { get: () => Promise.reject(new Error("fail")) };
  const empty = () => createMemoryStorageArea({});

  it("reads the two local flags in one get, the synced mark and the stored order in another", async () => {
    const local = createMemoryStorageArea({ [WEATHER_PROMPT_DISMISSED_KEY]: true, [ONBOARDING_WIZARD_COMPLETE_KEY]: true });
    const sync = createMemoryStorageArea({ [ONBOARDING_SYNCED_KEY]: true, [WIDGETS_META_KEY]: { version: 3, order: ["chrome:settings", "f1"] } });
    const asked = [];
    for (const [name, area] of [["local", local], ["sync", sync]]) {
      const get = area.get.bind(area);
      area.get = (key) => { asked.push([name, key]); return get(key); };
    }
    assert.deepEqual(await readOnboardingFlags(local, sync, 250), { flagRead: true, dismissed: true, completeRead: true, complete: true, syncedRead: true, synced: true, hasLinks: true });
    assert.deepEqual(asked, [["local", [WEATHER_PROMPT_DISMISSED_KEY, ONBOARDING_WIZARD_COMPLETE_KEY]], ["sync", [ONBOARDING_SYNCED_KEY, WIDGETS_META_KEY]]]);
  });

  it("system tiles, a missing and a broken order are no links", async () => {
    for (const meta of [undefined, null, { order: ["chrome:settings", "weather:temperature"] }, { order: "f1" }]) {
      const sync = createMemoryStorageArea(meta === undefined ? {} : { [WIDGETS_META_KEY]: meta });
      assert.equal((await readOnboardingFlags(empty(), sync, 250)).hasLinks, false, JSON.stringify(meta));
    }
  });

  it("only the exact value true counts as the synced mark", async () => {
    for (const value of [undefined, false, null, 1, "true", {}]) {
      const sync = createMemoryStorageArea(value === undefined ? {} : { [ONBOARDING_SYNCED_KEY]: value });
      const flags = await readOnboardingFlags(empty(), sync, 250);
      assert.equal(flags.synced, false, String(value));
      assert.equal(flags.syncedRead, true, String(value));
    }
  });

  it("fails closed when either read is rejected", async () => {
    assert.deepEqual(await readOnboardingFlags(failing, empty(), 50), unknown);
    assert.deepEqual(await readOnboardingFlags(empty(), failing, 50), unknown);
  });

  it("fails closed when either read is later than the one limit", async () => {
    assert.deepEqual(await readOnboardingFlags(never, empty(), 20), unknown);
    assert.deepEqual(await readOnboardingFlags(empty(), never, 20), unknown);
  });

  it("is unknown without one of the areas", async () => {
    assert.deepEqual(await readOnboardingFlags(undefined, empty(), 20), unknown);
    assert.deepEqual(await readOnboardingFlags(empty(), undefined, 20), unknown);
  });

  it("starts the limit first, then the local read, then the synced one, in one tick (the E2E stand stands on this)", async () => {
    const order = [];
    const realSetTimeout = globalThis.setTimeout;
    globalThis.setTimeout = (...args) => { order.push("timer"); return realSetTimeout(...args); };
    try {
      const area = (name) => ({ get: async () => { order.push(name); return {}; } });
      const read = readOnboardingFlags(area("local"), area("sync"), 250);
      assert.deepEqual(order, ["timer", "local", "sync"]);
      await read;
    } finally {
      globalThis.setTimeout = realSetTimeout;
    }
  });
});
