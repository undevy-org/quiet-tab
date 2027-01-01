// docs/page-services.md: the state that moved into src/pageTooltip.js and the questions of decision 5, run with stand-ins for the nodes.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { createPageTooltip } from "../src/pageTooltip.js";

const importedWithoutDocument = typeof document === "undefined";

function fakeNode() {
  const listeners = {};
  return {
    listeners,
    dataset: {},
    style: {},
    hidden: false,
    textContent: "",
    setAttribute() {},
    toggleAttribute(name, on) { this[name] = on; },
    addEventListener(type, listener) { (listeners[type] ??= []).push(listener); },
    getBoundingClientRect: () => ({ top: 100, bottom: 140, left: 100, right: 140, width: 40, height: 40 }),
    querySelectorAll: () => [],
    querySelector: () => null,
    contains: () => false,
    matches: () => true
  };
}

describe("the page tooltip", () => {
  let body;
  let root;
  let frames;
  let allowed;
  let tooltip;

  const layer = () => body[0];
  const trigger = (id) => Object.assign(fakeNode(), { dataset: { tooltipLabel: "Settings", widgetId: id } });
  const fire = (node, type, target) => node.listeners[type].forEach((listener) => listener({ target }));

  beforeEach(() => {
    body = [];
    frames = [];
    allowed = true;
    root = fakeNode();
    globalThis.Element = class {};
    globalThis.HTMLElement = Object;
    globalThis.window = { innerWidth: 1280, innerHeight: 800, addEventListener: mock.fn() };
    globalThis.document = { activeElement: null, documentElement: { clientWidth: 1280, clientHeight: 800 }, createElement: () => fakeNode(), body: { appendChild: (node) => body.push(node) } };
    globalThis.requestAnimationFrame = (callback) => frames.push(callback);
    tooltip = createPageTooltip({ root, mayShow: () => allowed });
  });
  afterEach(() => {
    for (const name of ["Element", "HTMLElement", "window", "document", "requestAnimationFrame"]) delete globalThis[name];
  });

  it("is imported where there is no document (AS-PSV-06) and makes its node when the factory is called", () => {
    assert.equal(importedWithoutDocument, true);
    assert.equal(body.length, 1);
    assert.equal(layer().id, "tooltip");
    assert.equal(tooltip.isShown(), false);
  });

  it("shows and hides, and asks at every show whether it may", () => {
    tooltip.showTooltipFor(trigger("a"), "pointer");
    assert.equal(tooltip.isShown(), true);
    assert.equal(layer().textContent, "Settings");
    assert.equal(tooltip.hideTooltipIfVisible(), true);
    assert.equal(tooltip.hideTooltipIfVisible(), false);
    allowed = false;
    tooltip.showTooltipFor(trigger("a"), "pointer");
    assert.equal(tooltip.isShown(), false);
  });

  it("remembers the tile of a tooltip the keyboard holds and shows it again", () => {
    const tile = trigger("a");
    globalThis.document.activeElement = tile;
    assert.equal(tooltip.keyboardTooltipTileId(), null);
    tooltip.showTooltipFor(tile, "keyboard");
    assert.equal(tooltip.keyboardTooltipTileId(), "a");
    tooltip.hideTooltip();
    tooltip.restoreKeyboardTooltip("a");
    assert.equal(tooltip.isShown(), true);
    assert.equal(tooltip.tooltipScrollWindowOpen(), true);
  });

  it("stops and allows the tooltip on focus on request", () => {
    const tile = trigger("a");
    tile.closest = () => tile;
    Object.setPrototypeOf(tile, globalThis.Element.prototype);
    tooltip.suppressOnFocus(true);
    fire(root, "focusin", tile);
    assert.equal(frames.length, 0);
    assert.equal(tooltip.tooltipScrollWindowOpen(), false);
    tooltip.suppressOnFocus(false);
    fire(root, "focusin", tile);
    assert.equal(tooltip.tooltipScrollWindowOpen(), true);
    assert.ok(frames.length > 0);
  });

  it("is made without the root of the grid, as the page was", () => {
    assert.doesNotThrow(() => createPageTooltip({ root: null, mayShow: () => true }).restoreKeyboardTooltip(null));
  });
});
