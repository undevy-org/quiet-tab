import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COLOR_UNREADABLE,
  NO_PICTURE,
  autoSource,
  colorMark,
  createLinkDraft,
  draftFault,
  draftPayload,
  draftPictureMark,
  draftResult,
  draftTile,
  enterCustomColor,
  mergeSquares,
  sizeLimits,
  takeOwnColor
} from "../src/linkDraft.js";
import { fallbackColorForDomain } from "../src/favoriteColor.js";
import { LINK_LABEL_MAX_LENGTH } from "../src/favoritesShared.js";
import { createWidgetsStore } from "../src/widgetsStore.js";
import { createWidgetsService } from "../src/widgetsService.js";
import { createMemoryStorageArea } from "./memoryStorageArea.js";

const stored = (extra = {}) => ({
  id: "fav-1",
  type: "favorite",
  url: "https://example.com/",
  label: "Example",
  domain: "example.com",
  iconMode: "favicon",
  customIconUrl: null,
  backgroundColor: "#0969da",
  backgroundColorSource: "none",
  grid: { x: 0, y: 0, w: 1, h: 1 },
  ...extra
});
const addDraft = (extra = {}) => Object.assign(createLinkDraft(null, { w: 1, h: 1 }), extra);
const editDraft = (item = stored(), extra = {}) => Object.assign(createLinkDraft(item, { w: 1, h: 1 }), extra);
const PICTURE = { data: "data:image/png;base64,AAAA", name: "cat.png", fingerprint: "abc123" };

describe("createLinkDraft", () => {
  it("starts Add link empty, on Site, None and HEX, with the given size", () => {
    const draft = createLinkDraft(null, { w: 1, h: 1 });
    assert.deepEqual(
      { ...draft, opened: undefined },
      {
        id: null, url: "", label: "", iconMode: "favicon", emoji: "", iconUrl: "", picture: undefined,
        source: "none", colorText: null, colorFormat: "hex", color: "#24292f", manualColor: null,
        w: 1, h: 1, showName: true, showLink: true, textAlign: "center", opened: undefined
      }
    );
  });

  it("starts Custom color from the stored colour", () => {
    const draft = editDraft(stored({ backgroundColorSource: "manual", backgroundColor: "#AABBCC" }));
    assert.deepEqual([draft.color, draftPayload(draft).backgroundColor], ["#aabbcc", "#aabbcc"]);
  });

  it("starts Edit link from the stored link and the shown size", () => {
    const item = stored({ iconMode: "custom", customIconUrl: "https://a.example/i.png", iconUpload: "f1", showName: false, textAlign: "left" });
    const draft = createLinkDraft(item, { w: 2, h: 1 });
    assert.equal(draft.id, "fav-1");
    assert.equal(draft.iconUrl, "https://a.example/i.png");
    assert.deepEqual([draft.w, draft.h, draft.showName, draft.showLink, draft.textAlign], [2, 1, false, true, "left"]);
    assert.equal(draft.opened.iconUpload, "f1");
    assert.equal(draft.opened.backgroundColor, "#0969da");
  });

  it("an own colour is the stored manual one or the remembered one, never the Auto or None colour", () => {
    assert.equal(editDraft(stored({ backgroundColorSource: "manual", backgroundColor: "#AABBCC", manualColor: "#111111" })).manualColor, "#aabbcc");
    assert.equal(editDraft(stored({ backgroundColorSource: "auto", manualColor: "#111111" })).manualColor, "#111111");
    assert.equal(editDraft(stored({ backgroundColorSource: "auto" })).manualColor, null);
    assert.equal(editDraft(stored({ backgroundColorSource: "none" })).manualColor, null);
  });
});

// The expectations are what the form of the link dialog sends for the same fields; the size is not in it.
describe("draftPayload", () => {
  const base = { url: "", label: "", iconMode: "favicon", backgroundColorSource: "none", showName: true, showLink: true };
  const editBase = { url: "https://example.com/", label: "Example", iconMode: "favicon", backgroundColorSource: "none", showName: true, showLink: true };
  const picItem = stored({ iconMode: "custom", iconUpload: "f1", customIconUrl: "https://a.example/i.png" });
  const rows = [
    ["Add link untouched", () => addDraft(), base],
    ["Add link typed", () => addDraft({ url: " example.com ", label: " x " }), { ...base, url: " example.com ", label: " x " }],
    ["Edit link without changes", () => editDraft(), editBase],
    ["url", () => editDraft(stored(), { url: "b.example" }), { ...editBase, url: "b.example" }],
    ["label", () => editDraft(stored(), { label: "" }), { ...editBase, label: "" }],
    ["showName off", () => editDraft(stored(), { showName: false }), { ...editBase, showName: false }],
    ["showLink off", () => editDraft(stored(), { showLink: false }), { ...editBase, showLink: false }],
    ["alignment changed", () => editDraft(stored(), { textAlign: "right" }), { ...editBase, textAlign: "right" }],
    ["alignment on Add link", () => addDraft({ textAlign: "left" }), { ...base, textAlign: "left" }],
    ["stored alignment unchanged", () => editDraft(stored({ textAlign: "left" })), editBase],
    ["stored alignment back to center", () => editDraft(stored({ textAlign: "left" }), { textAlign: "center" }), { ...editBase, textAlign: "center" }],
    ["Letter", () => editDraft(stored(), { iconMode: "letter", emoji: "x", iconUrl: "x" }), { ...editBase, iconMode: "letter" }],
    ["Emoji", () => editDraft(stored(), { iconMode: "emoji", emoji: "🚀", iconUrl: "x" }), { ...editBase, iconMode: "emoji", emoji: "🚀" }],
    ["Picture by address", () => addDraft({ iconMode: "custom", iconUrl: "a.example/i.png" }), { ...base, iconMode: "custom", customIconUrl: "a.example/i.png" }],
    ["Picture with nothing", () => addDraft({ iconMode: "custom" }), { ...base, iconMode: "custom", customIconUrl: "" }],
    ["Picture, new file", () => addDraft({ iconMode: "custom", iconUrl: "a.example/i", picture: PICTURE }), { ...base, iconMode: "custom", picture: PICTURE }],
    ["Picture, stored file untouched", () => editDraft(picItem), { ...editBase, iconMode: "custom" }],
    ["Picture, stored file replaced", () => editDraft(picItem, { picture: PICTURE }), { ...editBase, iconMode: "custom", picture: PICTURE }],
    ["Picture, stored file removed", () => editDraft(picItem, { picture: null }), { ...editBase, iconMode: "custom", picture: null, customIconUrl: "https://a.example/i.png" }],
    ["a file chosen here and taken away", () => addDraft({ iconMode: "custom", picture: null }), { ...base, iconMode: "custom", customIconUrl: "" }],
    ["a file left under another icon", () => addDraft({ iconMode: "letter", picture: PICTURE }), { ...base, iconMode: "letter" }],
    ["Auto", () => editDraft(stored(), { source: "auto", color: "#111111" }), { ...editBase, backgroundColorSource: "auto" }],
    ["Custom color", () => editDraft(stored(), { source: "manual", color: "#111111" }), { ...editBase, backgroundColorSource: "manual", backgroundColor: "#111111" }],
    ["an own colour under None", () => editDraft(stored({ backgroundColorSource: "manual" }), { source: "none" }), editBase]
  ];
  for (const [name, make, expected] of rows) {
    it(name, () => assert.deepStrictEqual(draftPayload(make()), expected));
  }
});

const newService = () => createWidgetsService({
  store: createWidgetsStore(createMemoryStorageArea(), { now: () => "2026-07-07T10:00:00.000Z" }),
  now: () => "2026-07-07T10:00:00.000Z"
});

describe("draftFault", () => {
  const good = { url: "example.com" };
  const cases = [
    ["empty address", {}],
    ["address with a space", { url: "a b" }],
    ["address too long", { url: `example.com/${"a".repeat(2000)}` }],
    ["address of another scheme", { url: "ftp://example.com" }],
    ["address without a site", { url: "127.1" }],
    ["name of 101 characters", { ...good, label: "a".repeat(101) }],
    ["empty emoji", { ...good, iconMode: "emoji" }],
    ["two emoji", { ...good, iconMode: "emoji", emoji: "🚀🚀" }],
    ["picture address with a space", { ...good, iconMode: "custom", iconUrl: "a b" }],
    ["picture address of another scheme", { ...good, iconMode: "custom", iconUrl: "ftp://a.example/i.png" }],
    ["picture address too long", { ...good, iconMode: "custom", iconUrl: `a.example/${"a".repeat(2000)}` }]
  ];
  for (const [name, fields] of cases) {
    it(`${name}: the field and the text of the service`, async () => {
      const draft = addDraft(fields);
      const fault = draftFault(draft);
      const error = await newService().addFavorite(draftPayload(draft), { columns: 12 }).then(() => null, (reason) => reason);
      assert.ok(error, "the service refuses it too");
      assert.deepStrictEqual(fault, { field: error.field, message: error.message });
    });
  }

  it("lets through what the service saves", async () => {
    for (const fields of [{ ...good }, { ...good, iconMode: "emoji", emoji: "🚀" }, { ...good, iconMode: "custom", iconUrl: "a.example/i.png" }, { ...good, source: "manual" }]) {
      const draft = addDraft(fields);
      assert.equal(draftFault(draft), null);
      await newService().addFavorite(draftPayload(draft), { columns: 12 });
    }
  });

  it("checks address, name, icon and colour from top to bottom", () => {
    const draft = addDraft({ label: "a".repeat(101), iconMode: "emoji", source: "manual", colorText: "blue-ish" });
    const fields = [];
    for (const mend of [{ url: "example.com" }, { label: "" }, { emoji: "🚀" }, { colorText: null }, {}]) {
      fields.push(draftFault(draft)?.field ?? null);
      Object.assign(draft, mend);
    }
    assert.deepEqual(fields, ["url", "label", "emoji", "backgroundColor", null]);
    const picture = addDraft({ url: "example.com", iconMode: "custom", iconUrl: "a b", source: "manual", colorText: "blue-ish" });
    assert.equal(draftFault(picture).field, "customIconUrl");
    picture.iconUrl = "";
    assert.equal(draftFault(picture).field, "customIconUrl");
    picture.iconUrl = "a.example/i.png";
    assert.equal(draftFault(picture).field, "backgroundColor");
  });

  it("Picture with nothing: asks for a file or an address", () => {
    const expected = { field: "customIconUrl", message: NO_PICTURE };
    assert.equal(NO_PICTURE, "Choose a file or enter a picture address");
    assert.deepEqual(draftFault(addDraft({ url: "example.com", iconMode: "custom", iconUrl: "  " })), expected);
    assert.deepEqual(draftFault(editDraft(stored({ iconMode: "custom" }))), expected); // stored so earlier
    assert.deepEqual(draftFault(editDraft(stored({ iconMode: "custom", iconUpload: "f1" }), { picture: null })), expected);
  });

  it("a file, stored or chosen, hides the picture address from the check", () => {
    assert.equal(draftFault(editDraft(stored({ iconMode: "custom", iconUpload: "f1" }), { iconUrl: "a b" })), null);
    assert.equal(draftFault(addDraft({ url: "example.com", iconMode: "custom", iconUrl: "a b", picture: PICTURE })), null);
  });

  it("passes the stored emoji that this browser does not know, as the service does", () => {
    const item = stored({ iconMode: "emoji", emoji: "new-emoji" });
    assert.equal(draftFault(editDraft(item)), null);
    assert.equal(draftFault(editDraft(item, { emoji: "other" })).field, "emoji");
  });

  it("an unreadable value counts only under Custom color", () => {
    assert.deepEqual(draftFault(addDraft({ url: "example.com", source: "manual", colorText: "x" })), { field: "backgroundColor", message: COLOR_UNREADABLE });
    assert.equal(COLOR_UNREADABLE, "Can't read this color. Use HEX, RGB or HSL.");
    assert.equal(draftFault(addDraft({ url: "example.com", source: "none", colorText: "x" })), null);
  });

  it("can leave the icon out, while a file is read", () => {
    const draft = addDraft({ url: "example.com", iconMode: "custom", source: "manual", colorText: "x" });
    assert.equal(draftFault(draft, { icon: false }).field, "backgroundColor");
    draft.url = "";
    assert.equal(draftFault(draft, { icon: false }).field, "url");
  });
});

describe("draftPictureMark", () => {
  it("is the chosen file, else the stored one unless removed", () => {
    const item = stored({ iconUpload: "f1" });
    assert.equal(draftPictureMark(editDraft(item)), "f1");
    assert.equal(draftPictureMark(editDraft(item, { picture: null })), null);
    assert.equal(draftPictureMark(editDraft(item, { picture: PICTURE })), "abc123");
    assert.equal(draftPictureMark(addDraft()), null);
  });
});

describe("draftTile", () => {
  it("is the link as the grid would draw it", () => {
    const tile = draftTile(editDraft(stored({ showLink: false, textAlign: "left" }), { label: " New ", source: "manual", color: "#111111" }));
    assert.equal(tile.id, "fav-1");
    assert.equal(tile.address, true);
    assert.deepEqual(
      [tile.url, tile.domain, tile.label, tile.iconMode, tile.backgroundColorSource, tile.backgroundColor, tile.showName, tile.showLink, tile.textAlign],
      ["https://example.com/", "example.com", "New", "favicon", "manual", "#111111", true, false, "left"]
    );
  });

  it("draws an empty name as the host, cut as it will be stored", () => {
    assert.equal(draftTile(addDraft({ url: "a.example/x" })).label, "a.example");
    const host = `${"a".repeat(60)}.${"b".repeat(60)}.example`;
    assert.equal(draftTile(addDraft({ url: host })).label, host.slice(0, LINK_LABEL_MAX_LENGTH));
  });

  it("draws no name when it is turned off", () => {
    assert.equal(draftTile(addDraft({ url: "a.example", showName: false })).showName, false);
  });

  it("draws the stored emoji that this browser does not know, white space around it or not", () => {
    const item = stored({ iconMode: "emoji", emoji: "new-emoji" });
    assert.equal(draftTile(editDraft(item, { emoji: " new-emoji " })).emoji, "new-emoji");
    assert.equal(autoSource(editDraft(item)), "From the site's address"); // it gives no colour
  });

  it("without an address that reads has no host line, and no name line without a name", () => {
    for (const url of ["", "a b", "my site"]) {
      const bare = draftTile(addDraft({ url }));
      assert.deepEqual([bare.address, bare.url, bare.domain, bare.label, bare.showName, bare.showLink], [false, "", "", "", false, false]);
    }
    const named = draftTile(addDraft({ label: "Shop" }));
    assert.deepEqual([named.label, named.showName, named.showLink], ["Shop", true, false]);
  });

  it("reads the addresses it is given, not the ones being typed", () => {
    const draft = addDraft({ url: "a.exam", iconMode: "custom", iconUrl: "typing" });
    const tile = draftTile(draft, { url: "a.example", iconUrl: "b.example/i.png" });
    assert.deepEqual([tile.domain, tile.customIconUrl], ["a.example", "https://b.example/i.png"]);
    assert.equal(draftTile(draft, { url: "a.example", iconUrl: "a b" }).customIconUrl, null);
  });

  it("carries the emoji the field holds, or none", () => {
    assert.equal(draftTile(addDraft({ iconMode: "emoji", emoji: "🚀" })).emoji, "🚀");
    assert.equal(draftTile(addDraft({ iconMode: "emoji", emoji: "A" })).emoji, null);
    assert.equal(draftTile(editDraft(stored({ iconMode: "emoji", emoji: "new-emoji" }))).emoji, "new-emoji");
  });

  it("carries the mark of the picture of the draft", () => {
    assert.equal(draftTile(addDraft({ iconMode: "custom", picture: PICTURE })).iconUpload, "abc123");
    assert.equal(draftTile(editDraft(stored({ iconUpload: "f1" }), { picture: null })).iconUpload, undefined);
  });

  it("Auto takes the given colour, else the colour of the domain", () => {
    const draft = addDraft({ url: "a.example", source: "auto" });
    assert.deepEqual([draftTile(draft, { autoColor: "#111111" }).backgroundColorSource, draftTile(draft, { autoColor: "#111111" }).backgroundColor], ["auto", "#111111"]);
    assert.equal(draftTile(draft).backgroundColor, fallbackColorForDomain("a.example"));
  });

  it("Auto from the site has the look of None without an address; an emoji and a file need none", () => {
    const auto = (fields) => draftTile(addDraft({ source: "auto", ...fields }), { autoColor: "#111111" }).backgroundColorSource;
    for (const fields of [{}, { iconMode: "letter" }, { iconMode: "custom", iconUrl: "a.example/i" }, { iconMode: "custom" }, { iconMode: "emoji" }]) {
      assert.equal(auto(fields), "none", JSON.stringify(fields));
    }
    assert.equal(auto({ iconMode: "emoji", emoji: "🚀" }), "auto");
    assert.equal(auto({ iconMode: "custom", picture: PICTURE }), "auto");
  });
});

describe("enterCustomColor (decision 6)", () => {
  const rows = [
    ["the own colour of the link first", editDraft(stored({ manualColor: "#111111", backgroundColorSource: "auto" })), "#222222", "#111111"],
    ["else the colour of Auto", addDraft({ url: "a.example", source: "auto" }), "#ABCDEF", "#abcdef"],
    ["the colour of the address while an answer is awaited", addDraft({ url: "a.example", source: "auto" }), null, fallbackColorForDomain("a.example").toLowerCase()],
    ["Auto with no address, so no colour", addDraft({ source: "auto" }), null, "#24292f"],
    ["from None, Auto's colour is not taken", addDraft(), "#222222", "#24292f"]
  ];
  for (const [name, draft, autoColor, color] of rows) {
    it(name, () => {
      const own = draft.manualColor;
      enterCustomColor(draft, draftTile(draft, { autoColor }));
      assert.deepEqual([draft.source, draft.color, draft.manualColor], ["manual", color, own]);
    });
  }

  it("the colour the window put in is not an own one: marked again it is worked out again", () => {
    const draft = addDraft({ url: "a.example" });
    enterCustomColor(draft, draftTile(draft)); // from None
    draft.source = "auto";
    enterCustomColor(draft, draftTile(draft, { autoColor: "#222222" }));
    assert.equal(draft.color, "#222222");
    assert.equal(draft.manualColor, null);
  });

  it("changes nothing when Custom color is already marked", () => {
    const draft = addDraft({ url: "a.example", source: "auto" });
    enterCustomColor(draft, draftTile(draft, { autoColor: "#222222" }));
    draft.colorText = "blue-ish";
    enterCustomColor(draft, draftTile(draft));
    assert.deepEqual([draft.color, draft.colorText], ["#222222", "blue-ish"]);
  });

  it("after None or Auto the unreadable text is gone", () => {
    const draft = addDraft({ source: "none", colorText: "blue-ish" });
    enterCustomColor(draft, draftTile(draft));
    assert.equal(draft.colorText, null);
  });

  it("a colour taken by the person is an own one and survives the others", () => {
    const draft = addDraft({ colorText: "x" });
    takeOwnColor(draft, "#ABCDEF");
    assert.deepEqual([draft.source, draft.color, draft.manualColor, draft.colorText], ["manual", "#abcdef", "#abcdef", null]);
    draft.source = "auto";
    enterCustomColor(draft, draftTile(draft, { autoColor: "#111111" }));
    assert.equal(draft.color, "#abcdef");
  });
});

describe("colorMark (decision 5)", () => {
  const squares = ["#3366cc", "#808080"];
  const rows = [
    [{ source: "none", color: "#3366cc" }, "none"],
    [{ source: "auto", color: "#3366cc" }, "auto"],
    [{ source: "manual", color: "#3366cc" }, "#3366cc"],
    [{ source: "manual", color: "#2952a3" }, "#3366cc"], // the same hue and saturation: the same fill
    [{ source: "manual", color: "#808285" }, "#808080"], // greys
    [{ source: "manual", color: "#ff0000" }, "custom"]
  ];
  for (const [fields, mark] of rows) {
    it(`${fields.source} ${fields.color} marks ${mark}`, () => assert.equal(colorMark(addDraft(fields), squares), mark));
  }
});

describe("autoSource (decision 5)", () => {
  const rows = [
    [addDraft(), "From the site's icon"],
    [addDraft({ iconMode: "emoji", emoji: "🚀" }), "From the emoji"],
    [addDraft({ iconMode: "emoji" }), "From the site's address"],
    [addDraft({ iconMode: "custom", picture: PICTURE }), "From the picture"],
    [editDraft(stored({ iconMode: "custom", iconUpload: "f1" })), "From the picture"],
    [editDraft(stored({ iconMode: "custom", iconUpload: "f1" }), { picture: null }), "From the site's address"],
    [addDraft({ iconMode: "custom", iconUrl: "a.example/i" }), "From the site's address"],
    [addDraft({ iconMode: "custom" }), "From the site's address"],
    [addDraft({ iconMode: "letter" }), "From the site's address"]
  ];
  rows.forEach(([draft, line], i) => {
    it(`${i} ${draft.iconMode}: ${line}`, () => assert.equal(autoSource(draft), line));
  });
});

describe("mergeSquares", () => {
  it("keeps the first of the colours with one fill", () => {
    assert.deepEqual(mergeSquares(["#3366cc", "#808080", "#2952a3", "#808285", "#ff0000"]), ["#3366cc", "#808080", "#ff0000"]);
  });

  it("joins first and takes 8 after", () => {
    const hues = ["#ff0000", "#ff8000", "#ffff00", "#80ff00", "#00ff00", "#00ff80", "#00ffff", "#0080ff", "#0000ff"];
    const colors = ["#808080", "#808285", ...hues];
    assert.deepEqual(mergeSquares(colors), ["#808080", ...hues.slice(0, 7)]);
  });
});

describe("sizeLimits (decision 8)", () => {
  const off = { name: false, link: false, align: false, tileNote: null, alignNote: null };
  const rows = [
    [{ w: 1, h: 1, showName: true }, { name: true, link: true, align: true, tileNote: "Not on 1×1", alignNote: "Not on 1×1" }],
    [{ w: 1, h: 1, showName: false }, { name: true, link: true, align: true, tileNote: "Not on 1×1", alignNote: "Not on 1×1" }],
    [{ w: 2, h: 1, showName: true }, { ...off, link: true, tileNote: "No room for both on 2×1" }],
    [{ w: 2, h: 1, showName: false }, off],
    [{ w: 1, h: 2, showName: true }, off],
    [{ w: 2, h: 2, showName: true }, off]
  ];
  for (const [given, expected] of rows) {
    it(`${given.w}x${given.h} name ${given.showName}`, () => assert.deepEqual(sizeLimits(given), expected));
  }
});

const LONG_DOMAIN = `${"a".repeat(60)}.${"b".repeat(60)}.com`;
const LONG_URL = `https://${LONG_DOMAIN}/`;

// docs/movable-windows.md decision 8: a draft whose result differs from that of the opened window has unsaved changes.
describe("draftResult", () => {
  const link = (extra) => stored({ iconMode: "letter", ...extra });
  const emoji = () => link({ iconMode: "emoji", emoji: "\u{1F680}" });
  const picture = () => link({ iconMode: "custom", customIconUrl: "https://img.example/" });
  const file = () => link({ iconMode: "custom", iconUpload: "abc123" });
  const changedAfter = (item, ...changes) => {
    const draft = item ? editDraft(item) : addDraft();
    const opened = draftResult(draft);
    for (const change of changes) Object.assign(draft, change);
    return draftResult(draft) !== opened;
  };

  const changed = [
    ["a letter in an empty Add link", null, { url: "a" }],
    ["an address that does not read in an empty Add link", null, { url: "exa mple" }],
    ["a letter too many after a name of 100 characters", link({ label: "x".repeat(100) }), { label: "x".repeat(101) }],
    ["a name in Add link without an address", null, { label: "Name" }],
    ["another size in Add link without an address", null, { w: 2, h: 2 }],
    ["another name", link(), { label: "Other" }],
    ["a name of 101 characters", link(), { label: "x".repeat(101) }],
    ["a name of 101 characters where the domain stands for it", link({ label: "example.com" }), { label: "x".repeat(101) }],
    ["an address that does not read", link(), { url: "exa mple" }],
    ["another address", link(), { url: "https://other.example/" }],
    ["a colour text that does not read", link({ backgroundColorSource: "manual" }), { colorText: "zz" }],
    ["another own colour", link({ backgroundColorSource: "manual" }), { color: "#ff0000" }],
    ["another colour choice", link(), { source: "auto" }],
    ["abc as the emoji", link(), { iconMode: "emoji", emoji: "abc" }],
    ["abc in the place of the stored emoji", emoji(), { emoji: "abc" }],
    ["Emoji with nothing in its field", link(), { iconMode: "emoji" }],
    ["the stored emoji taken out of its field", emoji(), { emoji: "" }],
    ["another icon", link(), { iconMode: "favicon" }],
    ["a picture address that does not read", picture(), { iconUrl: "img exa" }],
    ["the address of the picture taken out", picture(), { iconUrl: "" }],
    ["a chosen file", picture(), { picture: PICTURE }],
    ["the stored file removed", file(), { picture: null }],
    ["another file over a stored one", file(), { picture: { ...PICTURE, fingerprint: "def456" } }],
    ["a text that is no emoji in a link that opens with Emoji and none", link({ iconMode: "emoji" }), { emoji: "abc" }],
    ["a picture address that does not read in a link that opens with neither address nor file", link({ iconMode: "custom", customIconUrl: null }), { iconUrl: "img exa" }],
    ["the full form typed over a stored emoji without its variation selector", link({ iconMode: "emoji", emoji: "\u263a" }), { emoji: "\u263a\ufe0f" }],
    ["a name hidden", link(), { showName: false }],
    ["an address hidden", link(), { showLink: false }],
    ["another alignment", link(), { textAlign: "left" }],
    ["another width", link(), { w: 2 }],
    ["another height", link(), { h: 2 }]
  ];
  for (const [name, item, change] of changed) it(`is another one: ${name}`, () => assert.equal(changedAfter(item, change), true));

  const same = [
    ["an empty Add link", null],
    ["a letter typed and deleted", null, { url: "a" }, { url: "" }],
    ["a space around the name", link(), { label: " Example " }],
    ["spaces in the emoji field of a link that opens with Emoji and none", link({ iconMode: "emoji" }), { emoji: "  " }],
    ["spaces in the address field of a link that opens with neither picture address nor file", link({ iconMode: "custom", customIconUrl: null }), { iconUrl: "  " }],
    ["an erased name equal to the domain", link({ label: "example.com" }), { label: "" }],
    ["a space in an empty Link", null, { url: " " }],
    ["an address left behind under the stored file, taken off and chosen again", file(), { iconUrl: "https://typed.example/", picture: PICTURE }],
    ["an erased name that was the first 100 characters of a long domain", link({ url: LONG_URL, domain: LONG_DOMAIN, label: LONG_DOMAIN.slice(0, LINK_LABEL_MAX_LENGTH) }), { label: "" }],
    ["a space around the address", link(), { url: " https://example.com/ " }],
    ["the slash at the end of the address taken away", link(), { url: "https://example.com" }],
    ["an address without its scheme", link(), { url: "example.com" }],
    ["a space after the emoji", emoji(), { emoji: "\u{1F680} " }],
    ["a space after the address of the picture", picture(), { iconUrl: "https://img.example/ " }],
    ["the slash at the end of the address of the picture taken away", picture(), { iconUrl: "https://img.example" }],
    ["the emoji left behind under Letter", link(), { iconMode: "emoji", emoji: "\u{1F680}" }, { iconMode: "letter" }],
    ["the address of a picture left behind under Letter", link(), { iconMode: "custom", iconUrl: "img exa" }, { iconMode: "letter" }],
    ["a chosen file left behind under Letter", link(), { iconMode: "custom", picture: PICTURE }, { iconMode: "letter" }],
    ["an own colour left behind under None", link(), { source: "manual", color: "#ff0000" }, { source: "none" }],
    ["a colour text left behind under None", link(), { source: "manual", colorText: "zz" }, { source: "none" }],
    ["a size changed back", link(), { w: 2, h: 2 }, { w: 1, h: 1 }],
    ["a file chosen and removed again over an address", picture(), { picture: PICTURE }, { picture: undefined }]
  ];
  for (const [name, item, ...changes] of same) it(`is the same one: ${name}`, () => assert.equal(changedAfter(item, ...changes), false));

  // A field that Save comes to send must be compared too: each key of the payload, changed through the draft, changes the result.
  it("changes with every key that draftPayload can send", () => {
    const changes = {
      url: [link(), { url: "https://other.example/" }],
      label: [link(), { label: "Other" }],
      iconMode: [link(), { iconMode: "favicon" }],
      backgroundColorSource: [link(), { source: "auto" }],
      showName: [link(), { showName: false }],
      showLink: [link(), { showLink: false }],
      textAlign: [link(), { textAlign: "left" }],
      backgroundColor: [link({ backgroundColorSource: "manual" }), { color: "#ff0000" }],
      picture: [picture(), { picture: PICTURE }],
      customIconUrl: [picture(), { iconUrl: "https://other.example/i.png" }],
      emoji: [emoji(), { emoji: "\u{1F319}" }]
    };
    // the keys as the function writes them in its two plain forms, and every key it has sent for these drafts: a new one without a case fails
    const source = draftPayload.toString();
    const written = [...source.matchAll(/^\s+(\w+): draft\.|payload\.(\w+) = /gm)].map((found) => found[1] ?? found[2]);
    const sentKeys = Object.values(changes).flatMap(([item, change]) => {
      const draft = editDraft(item);
      const before = Object.keys(draftPayload(draft));
      return [...before, ...Object.keys(draftPayload(Object.assign(draft, change)))];
    });
    assert.deepEqual([...new Set([...written, ...sentKeys])].sort(), Object.keys(changes).sort());
    for (const [key, [item, change]] of Object.entries(changes)) {
      const draft = editDraft(item);
      const [sent, result] = [draftPayload(draft)[key], draftResult(draft)];
      Object.assign(draft, change);
      assert.notDeepStrictEqual(draftPayload(draft)[key], sent, `premise: ${key} is sent otherwise`);
      assert.notEqual(draftResult(draft), result, key);
    }
  });
});
