import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import vm from "node:vm";
import { applyTheme, createTheme, parseTheme } from "../src/theme.js";

// docs/app-theme.md decisions 4, 5 and 7; AS-THM-08, 10, 11, 12. The expected strings are written out, not taken from the module.
const KEY = "quietTabTheme";
const T = 1766563200000;
const HOUR = 3600000;

// A page with a clock, a timer, a copy (localStorage) and a synced value (chrome.storage.sync) of its own.
function setup({ copy = null, synced, copyThrows = false } = {}) {
  const page = { copy, sync: synced === undefined ? {} : { [KEY]: synced }, now: T, sets: 0, delays: [], failGet: false, failSet: false, getGate: null, setGate: null, shown: [] };
  let timers = [];
  page.root = { dataset: {}, offsetHeight: 0 };
  const storage = {
    getItem: (key) => { if (copyThrows) throw new Error("off"); return key === KEY ? page.copy : null; },
    setItem: (key, value) => { if (copyThrows) throw new Error("off"); assert.equal(key, KEY); page.copy = value; }
  };
  page.theme = createTheme({
    root: page.root,
    copy: () => storage,
    sync: {
      get: async (key) => { assert.equal(key, KEY); if (page.getGate) await page.getGate; if (page.failGet) throw new Error("get"); return { ...page.sync }; },
      set: async (items) => { page.sets += 1; if (page.setGate) await page.setGate; if (page.failSet) throw new Error("set"); Object.assign(page.sync, items); }
    },
    now: () => page.now,
    wait: (fn, ms) => { const timer = { fn }; timers.push(timer); page.delays.push(ms); return timer; },
    cancel: (timer) => { timers = timers.filter((t) => t !== timer); },
    onChange: (state) => page.shown.push(state)
  });
  page.settle = async () => { for (let i = 0; i < 20; i += 1) await Promise.resolve(); };
  page.tick = async () => { const due = timers; timers = []; for (const t of due) t.fn(); await page.settle(); }; // the 500 ms have passed
  page.timers = () => timers.length;
  page.gate = (name) => { let open; page[name] = new Promise((resolve) => { open = resolve; }); return () => { page[name] = null; open(); }; };
  page.otherTab = (value) => { page.copy = value; page.theme.onStorage({ key: KEY, newValue: value }); };
  return page;
}
const attribute = (page) => page.root.dataset.theme;

describe("the value of the theme (decision 4)", () => {
  it("reads one of three choices and a time of 13 digits", () => {
    assert.deepEqual(parseTheme("dark 1766563200000"), { theme: "dark", at: 1766563200000 });
    assert.deepEqual(parseTheme("light 1766563200000"), { theme: "light", at: 1766563200000 });
    assert.deepEqual(parseTheme("system 1766563200000"), { theme: "system", at: 1766563200000 });
  });

  it("takes every other value for unknown", () => {
    for (const value of ["blue", "dark", "dark 12", "", "sepia 1766563200000", "dark 1766563200000 ", "Dark 1766563200000", "dark 17665632000000", 7, null, undefined, {}, ["dark 1766563200000"]]) {
      assert.equal(parseTheme(value), null, JSON.stringify(value));
    }
  });
});

describe("the attribute (decisions 6, 7)", () => {
  it("is light or dark, absent for system, and changes with the transitions off", () => {
    const seen = [];
    const root = { dataset: {}, get offsetHeight() { seen.push({ ...this.dataset }); return 0; } };
    applyTheme(root, "dark");
    assert.deepEqual(root.dataset, { theme: "dark" });
    applyTheme(root, "light");
    assert.deepEqual(root.dataset, { theme: "light" });
    applyTheme(root, "system");
    assert.deepEqual(root.dataset, {});
    assert.deepEqual(seen, [{ theme: "dark", themeSwitch: "" }, { theme: "light", themeSwitch: "" }, { themeSwitch: "" }], "the new styles are computed while the switch attribute stands");
  });

  it("does nothing when the theme is the one on the page", () => {
    const root = { dataset: { theme: "dark" }, get offsetHeight() { throw new Error("no layout is asked for"); } };
    applyTheme(root, "dark");
    const plain = { dataset: {}, get offsetHeight() { throw new Error("no layout is asked for"); } };
    applyTheme(plain, "system");
    assert.deepEqual([root.dataset, plain.dataset], [{ theme: "dark" }, {}]);
  });
});

describe("a choice (decisions 2, 4)", () => {
  it("nothing chosen: system, and a load writes nothing", async () => {
    const page = setup();
    await page.theme.refresh();
    assert.deepEqual(page.theme.state, { theme: "system", failed: false });
    assert.equal(attribute(page), undefined);
    assert.deepEqual([page.sets, page.copy, page.sync], [0, null, {}]);
  });

  it("applies and copies at once, and three choices in a row are one write, 500 ms after the last", async () => {
    const page = setup();
    await page.theme.refresh();
    page.theme.choose("dark");
    assert.equal(attribute(page), "dark");
    assert.equal(page.copy, "dark 1766563200000");
    page.theme.choose("light");
    assert.equal(page.copy, "light 1766563200001", "later than any time the page knows, on the same tick of the clock");
    page.theme.choose("dark");
    assert.equal(page.timers(), 1);
    assert.deepEqual(page.delays, [500, 500, 500]);
    assert.equal(page.sets, 0);
    await page.tick();
    assert.equal(page.sets, 1);
    assert.equal(page.sync[KEY], "dark 1766563200002");
    assert.equal(page.copy, "dark 1766563200002");
  });

  it("the theme already chosen is not chosen again", async () => {
    const page = setup({ copy: "dark 1766563200000", synced: "dark 1766563200000" });
    await page.theme.refresh();
    page.now = T + HOUR;
    page.theme.choose("dark");
    assert.deepEqual([page.timers(), page.copy], [0, "dark 1766563200000"]);
    const fresh = setup();
    await fresh.theme.refresh();
    fresh.theme.choose("system");
    assert.deepEqual([fresh.timers(), fresh.copy], [0, null], "System is what is chosen before any choice");
  });

  it("a choice made during a write is written after it", async () => {
    const page = setup();
    page.theme.choose("dark");
    const open = page.gate("setGate");
    await page.tick();
    page.now = T + 1000;
    page.theme.choose("light");
    await page.tick();
    assert.equal(page.sets, 1, "one write at a time");
    open();
    await page.settle();
    assert.equal(page.timers(), 0, "nothing polls while the write is on its way");
    assert.equal(page.sets, 2, "one more write follows it");
    assert.equal(page.sync[KEY], "light 1766563201000");
    assert.equal(attribute(page), "light");
  });

  it("the same value found just before the write is not written again", async () => {
    const page = setup();
    page.theme.choose("dark");
    page.sync[KEY] = "dark 1766563200000";
    await page.tick();
    assert.equal(page.sets, 0);
  });

  it("a choice made while the reading of a load is on its way waits for its own half second", async () => {
    const page = setup();
    const open = page.gate("getGate");
    const done = page.theme.refresh();
    page.theme.choose("dark");
    open();
    await done;
    assert.equal(page.sets, 0, "the answer of the load writes nothing");
    page.theme.choose("light");
    await page.tick();
    assert.equal(page.sets, 1);
    assert.equal(page.sync[KEY], "light 1766563200001");
  });

  it("a return while a choice waits for its half second does not write ahead of it", async () => {
    const page = setup();
    page.theme.choose("dark");
    await page.theme.refresh();
    assert.equal(page.sets, 0);
    await page.tick();
    assert.equal(page.sets, 1);
  });
});

describe("the later choice wins (decision 4)", () => {
  it("a later choice of another device is taken at the load, page and copy, and nothing is written", async () => {
    const page = setup({ copy: "light 1766563200000", synced: "dark 1766563200001" });
    const done = page.theme.refresh();
    assert.equal(attribute(page), "light", "the copy first");
    await done;
    assert.equal(attribute(page), "dark");
    assert.equal(page.copy, "dark 1766563200001");
    assert.equal(page.sets, 0);
  });

  it("a choice not saved here, and a later one elsewhere: that one is taken, the line goes (AS-THM-10 a)", async () => {
    const page = setup();
    page.failSet = true;
    page.theme.choose("dark");
    await page.tick();
    assert.deepEqual(page.theme.state, { theme: "dark", failed: true });
    page.failSet = false;
    page.sync[KEY] = "light 1766563205000";
    await page.theme.refresh();
    assert.deepEqual(page.theme.state, { theme: "light", failed: false });
    assert.equal(page.sets, 1, "only the write that failed");
  });

  it("a choice not saved here, and an earlier one elsewhere: this one is written with its own time (AS-THM-10 b)", async () => {
    const page = setup();
    page.failSet = true;
    page.theme.choose("dark");
    await page.tick();
    page.failSet = false;
    page.sync[KEY] = "light 1766563195000";
    page.now = T + HOUR;
    await page.theme.refresh();
    assert.equal(page.sync[KEY], "dark 1766563200000");
    assert.deepEqual(page.theme.state, { theme: "dark", failed: false });
  });

  it("a synced value from a clock ahead gives way to a fresh choice, which takes that time plus one (AS-THM-10 c)", async () => {
    const page = setup();
    await page.theme.refresh();
    page.sync[KEY] = "light 1766566800000"; // an hour ahead
    page.theme.choose("dark");
    await page.tick();
    assert.equal(page.sync[KEY], "dark 1766566800001");
    assert.equal(page.copy, "dark 1766566800001");
    assert.equal(attribute(page), "dark");
  });

  it("so does a choice made while the reading of the load is on its way", async () => {
    const page = setup({ synced: "dark 1766566800000" });
    const open = page.gate("getGate");
    const done = page.theme.refresh();
    page.theme.choose("light");
    open();
    await done;
    await page.tick();
    assert.equal(page.sync[KEY], "light 1766566800001");
    assert.equal(attribute(page), "light");
  });

  it("a repeated saving is not a fresh choice: the value of the clock ahead is taken", async () => {
    const page = setup();
    page.failGet = true;
    page.theme.choose("dark");
    await page.tick();
    assert.equal(page.theme.state.failed, true);
    page.failGet = false;
    page.sync[KEY] = "light 1766566800000";
    await page.theme.refresh();
    assert.equal(attribute(page), "light");
    assert.equal(page.sets, 0);
  });

  it("equal times and different choices: the synced one is taken, nothing is written (AS-THM-12 e)", async () => {
    const page = setup({ copy: "dark 1766563200000", synced: "light 1766563200000" });
    await page.theme.refresh();
    assert.equal(attribute(page), "light");
    assert.equal(page.copy, "light 1766563200000");
    assert.equal(page.sets, 0);
  });
});

describe("a slow storage (AS-THM-11)", () => {
  it("a late answer does not undo a choice made meanwhile (a)", async () => {
    const page = setup({ synced: "light 1766563190000" });
    const open = page.gate("getGate");
    const done = page.theme.refresh();
    page.theme.choose("dark");
    page.now = T + 12000;
    open();
    await done;
    await page.tick();
    assert.equal(attribute(page), "dark");
    assert.equal(page.sync[KEY], "dark 1766563200000");
  });

  it("nor without localStorage, where the value the page knows stands for the copy", async () => {
    const page = setup({ copyThrows: true, synced: "light 1766563190000" });
    const open = page.gate("getGate");
    const done = page.theme.refresh();
    page.theme.choose("dark");
    await page.tick(); // the half second is over: both readings are on their way
    const told = page.shown.length;
    open();
    await done;
    await page.settle();
    assert.ok(page.shown.slice(told).every((s) => s.theme === "dark"), "not for a moment either");
    assert.equal(attribute(page), "dark");
    assert.equal(page.sync[KEY], "dark 1766563200000");
  });

  it("an answer that never comes: the choice stands, no failure is told (b)", async () => {
    const page = setup({ synced: "light 1766563190000" });
    page.gate("getGate");
    void page.theme.refresh();
    page.theme.choose("dark");
    await page.tick();
    await page.tick();
    assert.deepEqual(page.theme.state, { theme: "dark", failed: false });
    assert.equal(page.copy, "dark 1766563200000");
    assert.equal(page.sets, 0);
  });

  it("another tab chooses while the reading before the write is late: its value is what is kept (d)", async () => {
    const page = setup({ synced: "system 1766563190000" });
    page.theme.choose("dark");
    const open = page.gate("getGate");
    await page.tick();
    page.now = T + 3000;
    page.otherTab("light 1766563203000");
    assert.equal(attribute(page), "light", "at once");
    page.sync[KEY] = "light 1766563203000";
    page.now = T + 12000;
    open();
    await page.settle();
    assert.equal(page.sync[KEY], "light 1766563203000");
    assert.equal(page.sets, 0);
  });

  it("the copy is what is written, also when the event of the other tab has not come yet (d)", async () => {
    const page = setup({ synced: "system 1766563190000" });
    page.theme.choose("dark");
    const open = page.gate("getGate");
    await page.tick();
    page.copy = "light 1766563203000";
    open();
    await page.settle();
    assert.equal(page.sync[KEY], "light 1766563203000");
    assert.equal(attribute(page), "light");
  });

  it("another device chooses while the reading before the write is late: it is taken, with its own time (e)", async () => {
    const page = setup({ synced: "system 1766563190000" });
    page.theme.choose("dark");
    const open = page.gate("getGate");
    await page.tick();
    page.now = T + 12000;
    page.sync[KEY] = "light 1766563203000";
    open();
    await page.settle();
    assert.equal(attribute(page), "light");
    assert.equal(page.copy, "light 1766563203000");
    assert.equal(page.sync[KEY], "light 1766563203000");
    assert.equal(page.sets, 0);
  });
});

describe("nothing holds a reading up (decision 4)", () => {
  it("a return during a slow write reads, and takes a later choice of another device", async () => {
    const page = setup();
    page.theme.choose("dark");
    const open = page.gate("setGate");
    await page.tick();
    page.now = T + 5000;
    page.sync[KEY] = "light 1766563204000";
    await page.theme.refresh();
    assert.equal(attribute(page), "light");
    open(); // the slow write lands over the later value
    await page.settle();
    assert.equal(attribute(page), "light");
    assert.equal(page.sync[KEY], "light 1766563204000", "and is put right, with the time of the other device");
  });

  it("a reading that never answers does not stop the next return nor the next saving", async () => {
    const page = setup();
    page.gate("getGate");
    void page.theme.refresh();
    page.getGate = null;
    page.sync[KEY] = "light 1766563201000";
    page.now = T + 2000;
    await page.theme.refresh();
    assert.equal(attribute(page), "light");
    page.theme.choose("dark");
    await page.tick();
    assert.equal(page.sync[KEY], "dark 1766563202000");
    assert.equal(page.timers(), 0);
  });

  it("an answer that is older than one already used says nothing", async () => {
    const page = setup({ copy: "light 1766563200000", synced: "system 1766563100000" });
    const open = page.gate("getGate");
    const slow = page.theme.refresh();
    page.getGate = null;
    page.sync[KEY] = "light 1766563200000";
    await page.theme.refresh();
    page.sync[KEY] = "system 1766563100000"; // what the slow reading had seen
    open();
    await slow;
    assert.equal(page.sets, 0, "it does not write over what a newer reading found");
  });
});

describe("a failed saving (decision 4, AS-THM-09)", () => {
  it("a rejected reading at a load is not a failure; a rejected write at a load is", async () => {
    const page = setup({ copy: "dark 1766563200000", synced: "dark 1766563200000" });
    page.failGet = true;
    await page.theme.refresh();
    assert.equal(page.theme.state.failed, false);
    page.failGet = false;
    page.failSet = true;
    page.sync = {};
    await page.theme.refresh();
    assert.equal(page.theme.state.failed, true);
    page.failGet = true;
    await page.theme.refresh();
    assert.equal(page.theme.state.failed, true, "a rejected reading says nothing new: the line stays");
  });

  it("the line goes when another tab has saved the same choice, and at once when another tab makes a new one", async () => {
    const saved = setup();
    saved.failSet = true;
    saved.theme.choose("dark");
    await saved.tick();
    saved.sync[KEY] = "dark 1766563200000";
    await saved.theme.refresh();
    assert.equal(saved.theme.state.failed, false);
    const chosen = setup();
    chosen.failSet = true;
    chosen.theme.choose("dark");
    await chosen.tick();
    chosen.otherTab("light 1766563205000");
    assert.deepEqual(chosen.theme.state, { theme: "light", failed: false });
    assert.deepEqual(chosen.shown.at(-1), { theme: "light", failed: false }, "the window is told");
  });

  it("another tab chooses within the half second: that tab saves it and answers for it, this one does nothing", async () => {
    const page = setup();
    page.theme.choose("dark");
    page.failSet = true;
    page.now = T + 100;
    page.otherTab("light 1766563200100");
    await page.tick();
    assert.deepEqual(page.theme.state, { theme: "light", failed: false });
    assert.deepEqual([page.timers(), page.sets], [0, 0]);
  });

  it("an event older than the choice made here does not stop its saving", async () => {
    const page = setup();
    page.now = T + 100;
    page.theme.choose("dark");
    page.theme.onStorage({ key: KEY, newValue: "light 1766563200000" });
    await page.tick();
    assert.equal(page.sync[KEY], "dark 1766563200100");
  });

  it("a write that fails after another tab has chosen is not told here", async () => {
    const page = setup();
    page.theme.choose("dark");
    page.failSet = true;
    const open = page.gate("setGate");
    await page.tick();
    page.otherTab("light 1766563205000");
    open();
    await page.settle();
    assert.deepEqual(page.theme.state, { theme: "light", failed: false });
  });

  it("the choice of another tab, written here once more after a slow write of this one, is not told here when that fails", async () => {
    const page = setup();
    page.theme.choose("dark");
    const first = page.gate("setGate");
    await page.tick();
    page.otherTab("light 1766563205000");
    first();
    const second = page.gate("setGate");
    await page.settle();
    page.failSet = true;
    second();
    await page.settle();
    assert.equal(page.sets, 2);
    assert.deepEqual(page.theme.state, { theme: "light", failed: false });
  });

  it("a slow write of the choice before does not take away the line of the choice after it", async () => {
    const page = setup();
    page.theme.choose("dark");
    const open = page.gate("setGate");
    await page.tick();
    page.theme.choose("light");
    page.failGet = true;
    await page.tick();
    open();
    await page.settle();
    assert.deepEqual(page.theme.state, { theme: "light", failed: true });
    page.failGet = false;
    await page.theme.refresh();
    assert.deepEqual([page.theme.state.failed, page.sync[KEY]], [false, "light 1766563200001"]);
  });

  it("the choice of another tab that nobody has saved is told here when the saving at a return fails", async () => {
    const page = setup();
    page.otherTab("light 1766563205000");
    page.failSet = true;
    await page.theme.refresh();
    assert.deepEqual(page.theme.state, { theme: "light", failed: true });
  });

  it("a choice made during a write is still a fresh one after it: it wins over a clock ahead", async () => {
    const page = setup();
    page.theme.choose("dark");
    const first = page.gate("setGate");
    await page.tick();
    page.theme.choose("light");
    await page.tick();
    const second = page.gate("getGate");
    first();
    await page.settle();
    page.sync[KEY] = "system 1766566800000";
    second();
    await page.settle();
    assert.equal(page.sync[KEY], "light 1766566800001");
  });

  it("a failed write of the choice before does not take away the line of the choice after it", async () => {
    const page = setup();
    const open = page.gate("setGate");
    page.theme.choose("dark");
    await page.tick();
    page.failGet = page.failSet = true;
    page.now = T + 1000;
    page.theme.choose("light");
    await page.tick();
    assert.equal(page.theme.state.failed, true);
    open();
    await page.settle();
    assert.deepEqual([page.theme.state, page.sync], [{ theme: "light", failed: true }, {}]);
  });

  it("a choice made during a write is told as not saved when the reading after that write is rejected", async () => {
    const page = setup();
    const open = page.gate("setGate");
    page.theme.choose("dark");
    await page.tick();
    page.now = T + 1000;
    page.theme.choose("light");
    await page.tick();
    page.failGet = true;
    open();
    await page.settle();
    assert.deepEqual([page.theme.state, page.sync], [{ theme: "light", failed: true }, { [KEY]: `dark ${T}` }]);
  });

  it("after the event of another tab its choice is not a fresh one of this tab: a clock ahead wins over it", async () => {
    const page = setup();
    page.theme.choose("dark");
    page.otherTab(`light ${T + 1000}`);
    page.sync[KEY] = `system ${T + HOUR}`;
    await page.theme.refresh();
    assert.deepEqual([page.theme.state.theme, page.copy, page.sets], ["system", `system ${T + HOUR}`, 0]);
  });

  it("a choice is later than the one of another tab whose event has not come yet", async () => {
    const page = setup();
    await page.theme.refresh();
    page.copy = `light ${T + 5000}`;
    page.theme.choose("dark");
    assert.equal(page.copy, `dark ${T + 5001}`);
  });

  it("the line goes also when a return has read the new choice of the other tab before its event came", async () => {
    const page = setup();
    page.failSet = true;
    page.theme.choose("dark");
    await page.tick();
    page.failGet = true;
    page.copy = "light 1766563205000";
    await page.theme.refresh();
    page.theme.onStorage({ key: KEY, newValue: "light 1766563205000" });
    assert.deepEqual(page.theme.state, { theme: "light", failed: false });
  });

  it("a rejected reading is not a failure when another reading has saved the choice meanwhile", async () => {
    const page = setup();
    page.theme.choose("dark");
    const open = page.gate("getGate");
    await page.tick(); // the reading before the write is on its way
    page.getGate = null;
    await page.theme.refresh(); // a return reads, answers first and saves
    assert.equal(page.sync[KEY], "dark 1766563200000");
    page.failGet = true;
    open();
    await page.settle();
    assert.deepEqual(page.theme.state, { theme: "dark", failed: false });
    assert.equal(page.sets, 1);
  });

  it("no Chrome storage at all: a choice works and is told as not saved; a load tells nothing", async () => {
    const root = { dataset: {}, offsetHeight: 0 };
    let due = null;
    const theme = createTheme({ root, copy: () => ({ getItem: () => null, setItem() {} }), sync: undefined, now: () => T, wait: (fn) => { due = fn; return 1; }, cancel() {}, onChange() {} });
    await theme.refresh();
    assert.deepEqual(theme.state, { theme: "system", failed: false });
    theme.choose("dark");
    due();
    for (let i = 0; i < 9; i += 1) await Promise.resolve();
    assert.deepEqual([theme.state, root.dataset.theme], [{ theme: "dark", failed: true }, "dark"]);
  });

  it("a choice made while a failing write is on its way is still a fresh one", async () => {
    const page = setup({ copy: "dark 1766563200000" });
    page.failSet = true;
    const open = page.gate("setGate");
    const done = page.theme.refresh();
    await page.settle();
    page.theme.choose("light");
    open();
    await done;
    page.failSet = false;
    page.sync[KEY] = "system 1766566800000"; // a clock ahead
    await page.tick();
    assert.equal(page.sync[KEY], "light 1766566800001");
  });
});

describe("broken values and a missing copy (AS-THM-12)", () => {
  it("(a) a broken copy counts as none", async () => {
    for (const copy of ["blue", "dark", "dark 12", ""]) {
      const page = setup({ copy, synced: "dark 1766563200000" });
      await page.theme.refresh();
      assert.equal(attribute(page), "dark", JSON.stringify(copy));
      const alone = setup({ copy });
      await alone.theme.refresh();
      assert.deepEqual([attribute(alone), alone.sets], [undefined, 0], JSON.stringify(copy));
    }
  });

  it("(b) an unknown synced value is neither taken nor written over until a choice", async () => {
    for (const synced of [7, { theme: "dark" }, "sepia 1766563200000"]) {
      const page = setup({ copy: "light 1766563200000", synced });
      await page.theme.refresh();
      assert.equal(attribute(page), "light");
      assert.deepEqual([page.sets, page.sync[KEY]], [0, synced]);
      page.theme.choose("dark");
      await page.tick();
      assert.equal(page.sync[KEY], "dark 1766563200001");
    }
  });

  it("(b) a choice over an unknown value that could not be saved is saved at the next return, and until then the line stays", async () => {
    const page = setup({ copy: "light 1766563200000", synced: "sepia 1766563200000" });
    await page.theme.refresh();
    page.failSet = true;
    page.theme.choose("dark");
    await page.tick();
    assert.equal(page.theme.state.failed, true);
    page.failSet = false;
    await page.theme.refresh();
    assert.equal(page.sync[KEY], "dark 1766563200001");
    assert.equal(page.theme.state.failed, false);
  });

  it("(b) an unknown value that comes after a load could not save the copy, or after a saved choice, is not written over", async () => {
    const load = setup({ copy: "dark 1766563200000" });
    load.failSet = true;
    await load.theme.refresh();
    load.failSet = false;
    const saved = setup();
    saved.theme.choose("dark");
    await saved.tick();
    assert.equal(saved.sync[KEY], "dark 1766563200000");
    const elsewhere = setup(); // another tab has saved the same choice
    elsewhere.failSet = true;
    elsewhere.theme.choose("dark");
    await elsewhere.tick();
    elsewhere.sync[KEY] = "dark 1766563200000";
    await elsewhere.theme.refresh();
    elsewhere.failSet = false;
    for (const [page, failed] of [[load, true], [saved, false], [elsewhere, false]]) {
      page.sync[KEY] = "sepia 1766563209999";
      await page.theme.refresh();
      assert.equal(page.sync[KEY], "sepia 1766563209999");
      assert.deepEqual(page.theme.state, { theme: "dark", failed }, "the line stays while nothing has shown that it is not true");
    }
  });

  it("(b) a value with the time 0 breaks nothing", async () => {
    const page = setup({ synced: "light 0000000000000" });
    await page.theme.refresh();
    assert.equal(attribute(page), "light");
  });

  it("(c) without localStorage the synced value is taken when it is read, and a choice is synced", async () => {
    const page = setup({ copyThrows: true, synced: "dark 1766563200000" });
    await page.theme.refresh();
    assert.equal(attribute(page), "dark");
    page.now = T + 5;
    page.theme.choose("light");
    await page.tick();
    assert.equal(attribute(page), "light");
    assert.equal(page.sync[KEY], "light 1766563200005");
  });

  it("(c) nor when only the writing of the copy fails", async () => {
    const root = { dataset: {}, offsetHeight: 0 };
    const synced = {};
    let due = null;
    const theme = createTheme({ root, copy: () => ({ getItem: () => "light 1766563100000", setItem() { throw new Error("full"); } }), sync: { get: async () => ({ ...synced }), set: async (items) => { Object.assign(synced, items); } }, now: () => T, wait: (fn) => { due = fn; return 1; }, cancel() {}, onChange() {} });
    theme.choose("dark");
    due();
    for (let i = 0; i < 9; i += 1) await Promise.resolve();
    assert.deepEqual([root.dataset.theme, synced[KEY]], ["dark", "dark 1766563200000"]);
  });

  it("(e) the event of another tab with an equal time and another choice is taken too", async () => {
    const page = setup({ copy: "dark 1766563200000" });
    page.failGet = true;
    await page.theme.refresh();
    page.otherTab("light 1766563200000");
    assert.equal(attribute(page), "light");
  });

  it("(d) a synced value that is gone is written back unchanged; this is also how a tab closed before its write is saved (AS-THM-08)", async () => {
    const page = setup({ copy: "dark 1766563200000" });
    page.now = T + HOUR;
    await page.theme.refresh();
    assert.equal(page.sync[KEY], "dark 1766563200000");
    assert.equal(page.sets, 1);
  });

  it("(f) an event without a readable value, or for another key, changes nothing", async () => {
    const page = setup({ copy: "dark 1766563200000", synced: "dark 1766563200000" });
    await page.theme.refresh();
    const told = page.shown.length;
    page.copy = "light 1766563209000"; // so that a page that looks at the copy all the same is seen
    for (const event of [{ key: KEY, newValue: null }, { key: KEY, newValue: "blue" }, { key: null, newValue: null }, { key: "other", newValue: "light 1766563209000" }]) {
      page.theme.onStorage(event);
      assert.equal(attribute(page), "dark", JSON.stringify(event));
    }
    assert.equal(page.shown.length, told);
    assert.equal(page.sets, 0);
  });
});

describe("themeBoot.js: the theme before the first drawing (decision 6, AS-THM-02)", () => {
  const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
  const boot = async (localStorage) => {
    const documentElement = { dataset: {} };
    vm.runInNewContext(await read("themeBoot.js"), Object.defineProperty({ document: { documentElement } }, "localStorage", { get: localStorage }));
    return { ...documentElement.dataset };
  };

  it("sets the attribute for the copy of Light or Dark, and for nothing else", async () => {
    const holding = (value) => () => ({ getItem: (key) => (key === KEY ? value : null) });
    assert.deepEqual(await boot(holding("dark 1766563200000")), { theme: "dark" });
    assert.deepEqual(await boot(holding("light 1766563200000")), { theme: "light" });
    for (const value of [null, "", "system 1766563200000", "blue", "dark", "dark 12", "sepia 1766563200000"]) assert.deepEqual(await boot(holding(value)), {}, JSON.stringify(value));
    assert.deepEqual(await boot(() => { throw new Error("off"); }), {});
  });

  it("is a classic script in <head> before every style sheet, neither deferred nor asynchronous", async () => {
    const html = await read("newtab.html");
    const at = html.indexOf('<script src="./themeBoot.js"></script>');
    assert.ok(at > html.indexOf("<head>") && at < html.indexOf('rel="stylesheet"'), "its place");
  });
});
