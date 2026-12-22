import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createWidgetsService } from "../src/widgetsService.js";
import { createWidgetsStore } from "../src/widgetsStore.js";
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
