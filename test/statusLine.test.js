// docs/page-services.md: the state that moved into src/statusLine.js and the questions of decision 5, run with stand-ins for the nodes.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createStatusLine } from "../src/statusLine.js";

const importedWithoutDocument = typeof document === "undefined";

function fakeChip() {
  return {
    hidden: true,
    textContent: "",
    children: [],
    attributes: {},
    classes: new Set(),
    classList: { toggle(name, on) { if (on) this.owner.classes.add(name); else this.owner.classes.delete(name); } },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    getBoundingClientRect: () => ({ height: 40 }),
    contains(node) { return this.children.includes(node); },
    append(node) { this.children.push(node); }
  };
}

function build(over = {}) {
  const chip = fakeChip();
  chip.classList.owner = chip;
  const live = { textContent: "" };
  const deps = {
    chip,
    live,
    gridBar: { getBoundingClientRect: () => ({ height: 0 }) },
    keepHoldAcrossChipRelease: mock.fn(),
    endTidyStrip: mock.fn(),
    scheduleCityMessage: mock.fn(),
    windowLiveLine: () => null,
    ...over
  };
  return { chip, live, deps, line: createStatusLine(deps) };
}

describe("the status line", () => {
  const properties = {};
  const frames = [];

  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
    frames.length = 0;
    globalThis.document = { activeElement: null, documentElement: { style: { setProperty: (name, value) => { properties[name] = value; }, getPropertyValue: (name) => properties[name] ?? "" } } };
    globalThis.getComputedStyle = () => ({ getPropertyValue: () => "16px", bottom: "0px" });
    globalThis.requestAnimationFrame = (callback) => frames.push(callback);
    globalThis.cancelAnimationFrame = () => {};
  });
  afterEach(() => {
    mock.timers.reset();
    for (const name of ["document", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) delete globalThis[name];
  });

  it("is imported where there is no document (AS-PSV-06)", () => {
    assert.equal(importedWithoutDocument, true);
  });

  it("clears a message after 8 s and keeps a persistent one, which it can be asked about", () => {
    const { chip, line, deps } = build();
    line.showDesktopStatus("one");
    assert.equal(line.shownText(), "one");
    assert.equal(line.chipHidden(), false);
    assert.equal(line.persistentShown(), false);
    assert.equal(line.rootPx("--status-reserve"), 56);
    mock.timers.tick(8000);
    assert.equal(chip.hidden, true);
    assert.equal(deps.keepHoldAcrossChipRelease.mock.callCount(), 1);
    assert.equal(deps.scheduleCityMessage.mock.callCount(), 1);

    line.showDesktopStatus("two", { persist: true });
    mock.timers.tick(60000);
    assert.equal(line.persistentShown(), true);
    assert.equal(line.persistentMessageIs("two"), true);
    assert.equal(line.persistentMessageIs("one"), false);
  });

  it("marks the chip with an added control as the failure chip until the next message", () => {
    const { chip, line } = build();
    line.showDesktopStatus("lost", { persist: true });
    const control = {};
    assert.equal(line.failureChipShown(), false);
    line.addFailureControl(control);
    assert.equal(line.failureChipShown(), true);
    assert.deepEqual(chip.children, [control]);
    assert.equal(line.hasFocus(), false);
    globalThis.document.activeElement = control;
    assert.equal(line.hasFocus(), true);
    line.showDesktopStatus("");
    assert.equal(line.failureChipShown(), false);
  });

  it("puts an announcement into the line of the open window only when asked to", () => {
    const inWindow = { textContent: "" };
    const { live, line } = build({ windowLiveLine: () => inWindow });
    line.announce("page");
    frames.shift()();
    assert.equal(live.textContent, "page");
    line.announce("window", { inWindow: true });
    frames.shift()();
    assert.equal(inWindow.textContent, "window");
    assert.equal(live.textContent, "");
  });

  it("does nothing without the two nodes, as the page did", () => {
    const { line } = build({ chip: null, live: null });
    line.showDesktopStatus("x");
    line.announce("x");
    assert.equal(line.hasChip(), false);
    assert.equal(line.hasFocus(), false);
    assert.equal(line.shownText(), undefined);
    assert.equal(frames.length, 0);
  });
});

// AS-PSV-05: nothing of the moved state is reached from newtab.js.
describe("newtab.js and the moved state", () => {
  const read = (name) => readFile(new URL(`../src/${name}`, import.meta.url), "utf8");
  const uncommented = (text) => text.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_match, literal) => literal ?? "");
  const MOVED = [
    "desktopStatusTimer", "layoutFailureChipShown", "desktopStatusPersistent", "announcePending", "announceLine",
    "tooltipTrigger", "tooltipOwner", "suppressTooltipOnFocus", "ignoreScrollUntil", "ignoreNextScroll", "scrollWindowToken",
    "defaultFaviconChecker", "tooltipLayer", "brokenPictures", "desktopStatus", "desktopLive"
  ];
  const asVariable = (name) => new RegExp(`(?<![.\\w$])${name}(?![\\w$])`);

  it("names none of it as a variable", async () => {
    const code = uncommented(await read("newtab.js"));
    for (const name of MOVED) assert.doesNotMatch(code, asVariable(name), name);
    assert.doesNotMatch("button.dataset.tooltipTrigger = 1;", asVariable("tooltipTrigger"), "a property name does not count");
    assert.match("if (tooltipTrigger) x();", asVariable("tooltipTrigger"));
  });

  it("names the two nodes of the status line once each, inside the call of createStatusLine", async () => {
    const code = uncommented(await read("newtab.js"));
    const call = code.match(/createStatusLine\(\{[\s\S]*?\n\}\);/)[0];
    for (const selector of ['"#desktop-status"', '"#desktop-live"']) {
      assert.equal(code.split(selector).length, 2, selector);
      assert.ok(call.includes(selector), selector);
    }
  });

  it("no screen module imports newtab.js or another screen module", async () => {
    for (const name of ["statusLine.js", "pageTooltip.js", "tileNodes.js", "weatherScreen.js", "firstRunScreen.js", "settingsScreen.js", "windowsScreen.js", "gridActionsScreen.js"]) {
      assert.doesNotMatch(uncommented(await read(name)), /["'](?:\.\/)?(?:newtab|statusLine|pageTooltip|tileNodes|weatherScreen|firstRunScreen|settingsScreen|windowsScreen|gridActionsScreen)\.js/, name);
    }
  });
});
