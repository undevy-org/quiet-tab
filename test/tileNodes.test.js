// docs/page-services.md: the state that moved into src/tileNodes.js and the questions of decision 5, run with stand-ins for the nodes.
import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { PICTURE_COPY, createTileNodes } from "../src/tileNodes.js";

const importedWithoutDocument = typeof document === "undefined";

function fakeNode(tagName) {
  const listeners = {};
  return {
    tagName,
    listeners,
    dataset: {},
    attributes: {},
    children: [],
    setAttribute(name, value) { this.attributes[name] = value; },
    appendChild(child) { this.children.push(child); return child; },
    addEventListener(type, listener) { listeners[type] = listener; },
    replaceWith(node) { this.replacedWith = node; }
  };
}

const MARK = "abc";
const own = { id: "a", iconMode: "custom", iconUpload: MARK, label: "A", domain: "a.example" };

describe("the tile nodes", () => {
  const known = new Map();
  let page;
  let tiles;

  const build = (faviconBaseUrl = null) =>
    createTileNodes({
      faviconBaseUrl,
      iconSources: { faviconBaseUrl, getPicture: (mark) => known.get(mark) ?? null },
      currentColumns: () => 12,
      editMode: () => page.edit,
      busy: () => false,
      gridState: () => page.state,
      addMenuRoot: () => page.menu,
      hiddenMetrics: () => page.hidden,
      metricLabels: () => ({ uv: "UV index" })
    });

  beforeEach(() => {
    known.clear();
    page = { edit: false, state: null, menu: null, hidden: [] };
    globalThis.document = { createElement: fakeNode };
    tiles = build();
  });
  afterEach(() => {
    delete globalThis.document;
  });

  it("is imported where there is no document (AS-PSV-06) and holds the texts of a picture", () => {
    assert.equal(importedWithoutDocument, true);
    assert.equal(PICTURE_COPY.missingName, "Not on this computer");
  });

  it("says that a picture is missing until this computer has it", () => {
    assert.equal(tiles.isPictureMissing(own), true);
    known.set(MARK, { data: "data:image/webp;base64,AAAA" });
    assert.equal(tiles.isPictureMissing(own), false);
  });

  it("remembers the picture that failed to decode and shows its letter", () => {
    known.set(MARK, { data: "data:image/webp;base64,AAAA" });
    const image = tiles.createFavoriteIconNode({ type: "image", src: "data:x", own: true }, own);
    assert.equal(tiles.pictureFailed(MARK), false);
    image.listeners.error();
    assert.equal(tiles.pictureFailed(MARK), true);
    assert.equal(image.replacedWith.className, "favorite-letter");
  });

  it("keeps one checker of the default favicon, and none without the endpoint", () => {
    assert.equal(tiles.getDefaultFaviconChecker(), null);
    const withEndpoint = build("chrome-extension://x/_favicon/");
    const checker = withEndpoint.getDefaultFaviconChecker();
    assert.ok(checker);
    assert.equal(withEndpoint.getDefaultFaviconChecker(), checker);
  });

  it("reads the state of the page at the moment of use", () => {
    assert.deepEqual(tiles.displayedSize(own), { w: 1, h: 1 });
    page.state = { items: [{ id: "a", type: "favorite", grid: { x: 0, y: 0, w: 2, h: 2 } }] };
    assert.deepEqual(tiles.displayedSize(own), { w: 2, h: 2 });

    const badge = () => tiles.createRemoveBadge({ id: "weather:uv", type: "weather-metric" });
    globalThis.document.createElement = fakeNode;
    assert.equal(badge().attributes["aria-label"], "Hide UV index");

    const add = () => tiles.createChromeTile({ id: "chrome:add", role: "add" });
    assert.equal(add().attributes["aria-haspopup"], undefined);
    page.edit = true;
    page.hidden = ["uv"];
    assert.equal(add().attributes["aria-haspopup"], "menu");
    assert.equal(add().attributes["aria-expanded"], "false");
    page.menu = {};
    assert.equal(add().attributes["aria-expanded"], "true");
  });
});
