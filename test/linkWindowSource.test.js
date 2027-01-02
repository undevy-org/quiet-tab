// Structural facts of the Add link and Edit link window (docs/link-window.md) that no unit of behaviour shows.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { startWriting } from "../src/linkWindow.js";

// The deps handed to the first-run screen: a line with the same words is also in the calls of other screens.
function firstRunDeps(page) {
  const start = page.indexOf("const firstRunScreen = createFirstRunScreen({\n");
  assert.ok(start > -1, "the first run is created");
  return page.slice(start, page.indexOf("\n});", start) + "\n});".length);
}

const read = (path) => fs.readFile(new URL(`../${path}`, import.meta.url), "utf8");
// The windows screen module (docs/windows-grid-actions.md), the two spaces of its factory removed.
const windows = async () => (await read("src/windowsScreen.js")).replace(/^ {2}/gm, "");

describe("the link window source", () => {
  it("imports nothing from newtab.js and writes text only as text", async () => {
    const code = await read("src/linkWindow.js");
    assert.doesNotMatch(code, /newtab\.js/);
    assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|outerHTML/);
    assert.doesNotMatch(code, /chrome\.|localStorage|fetch\(/, "the page is reached through deps only");
  });

  it("is what add-link and edit-link open, with no switch in the address of the page", async () => {
    const code = await windows();
    assert.match(code, /case "add-link":\s*openLinkWindow\(root, null\);\s*break;/);
    assert.match(code, /case "edit-link": \{[^}]*openLinkWindow\(root, item\);\s*break;/);
    for (const name of await fs.readdir(new URL("../src/", import.meta.url))) {
      if (!/\.(js|css|html|json)$/.test(name)) continue;
      assert.doesNotMatch(await read(`src/${name}`), /link-window=|["']link-window["']/, name);
    }
  });

  it("takes addresses as typed: text fields with the url keyboard, so that the service reads them, and examples that name no format", async () => {
    const code = await read("src/linkWindow.js");
    assert.match(code, /Object\.assign\(url, \{ inputMode: "url"[^}]*\}\);/);
    assert.match(code, /Object\.assign\(address, \{ inputMode: "url", placeholder: "https:\/\/example\.com\/icon" \}\);/);
    assert.match(code, /input\("link-url", "url", draft\.url, "https:\/\/example\.com"\)/);
    assert.doesNotMatch(code, /type(?:: | = )"url"/, "no native URL validation");
    assert.doesNotMatch(code, /icon\.(png|svg|jpe?g|gif|webp|ico)/i);
  });

  it("keeps one emoji after every edit, not during a composition, with the end of the selection as the caret (docs/emoji-icon.md decision 3)", async () => {
    const code = await read("src/linkWindow.js");
    assert.match(code, /keepOneEmoji\(emoji\.value, emoji\.selectionEnd\)/);
    assert.match(code, /emoji\.setSelectionRange\(kept\.caret, kept\.caret\);/);
    assert.match(code, /emoji\.addEventListener\("input", \(event\) => typed\(event\.isComposing\)\);\s*emoji\.addEventListener\("compositionend", \(\) => typed\(false\)\);/);
  });

  it("another icon stops a read and takes the errors of both fields along, so that none stands again when the person comes back", async () => {
    const code = await read("src/linkWindow.js");
    assert.match(code, /draft\.iconMode = value;\s*dropRead\(\);[^\n]*\n\s*emojiField\.setError\(""\);\s*addressField\.setError\(""\);/);
  });

  it("has the texts of the picture file (docs/icon-upload.md), takes images only and lets the same file be chosen again", async () => {
    const page = (await read("src/tileNodes.js")).replaceAll("\\u2026", "\u2026"); // the source writes the ellipsis as an escape
    for (const text of [
      "Choose file\u2026",
      "Reading the file\u2026",
      "PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame.",
      "The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.",
      "Another file, or removing the picture, takes it off your other devices too.",
      "This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.",
      "Not on this computer",
      "Its picture isn't on this computer. Edit the link to choose it here."
    ]) assert.ok(page.includes(text), text);
    const code = await read("src/linkWindow.js");
    assert.match(code, /accept: "image\/\*"/);
    assert.match(code, /file\.value = "";/);
  });

  it("hands the field of a rejected write to onFailure, and the window takes it", async () => {
    const code = await read("src/newtab.js");
    assert.match(code, /if \(generation === favoritesGeneration\) onFailure\(message, error\?\.field\);/);
    assert.match(await windows(), /onFailure: \(message, field\) => \{ failure = \{ ok: false, message, field \}; \}/);
  });

  it("dims and spaces its own parts only under its two dialogs", async () => {
    const css = await read("src/newtab.css");
    const start = css.indexOf("the window of Add link and Edit link");
    assert.notEqual(start, -1, "the heading of the section");
    const end = css.indexOf("---- the confirmations (docs/confirmations.md)", start);
    assert.ok(end > start, "the heading of the next section");
    const rules = css.slice(start, end).match(/^[^\n/@}{ ][^{}]*(?=\{)/gm) ?? [];
    assert.ok(rules.length > 0, "the section has rules");
    for (const rule of rules) {
      assert.match(rule, /data-dialog="add-link"|\.link-(globe|value|dot)|\.favorite-tile\[data-/, rule.trim());
    }
  });

  it("nothing that waits for the end of a press runs after the window is closed", async () => {
    const code = await read("src/linkWindow.js");
    assert.match(code, /listeners\.signal\.addEventListener\("abort", \(\) => done\.abort\(\), \{ signal: done\.signal \}\);/);
    assert.match(code, /setTimeout\(\(\) => listeners\.signal\.aborted \|\| run\(\)\);/);
  });

  it("works the colour of the circle of the row Color out once, and takes its reasons from the draft", async () => {
    const code = await read("src/linkWindow.js");
    assert.match(code, /colorRow\.set\(\{ value: colorValue\(dot\) \}\);/);
    assert.doesNotMatch(code, /Not on 1/, "SMALL_TILE_NOTE and NO_ROOM_NOTE of linkDraft.js");
  });

  it("gives the look of a window that writes to other windows: the button at once, the body from 200 ms on, nothing left after the end", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const attributes = new Map();
    const root = { setAttribute: (name, value) => attributes.set(name, value), removeAttribute: (name) => attributes.delete(name) };
    const calls = [];
    const screen = { body: { dataset: {} }, busy: (button, text) => (calls.push([button, text]), () => calls.push("end")) };
    const slow = startWriting(root, screen, "button", "Saving…");
    assert.deepEqual(calls, [["button", "Saving…"]]);
    assert.equal(attributes.get("aria-busy"), "true");
    t.mock.timers.tick(199);
    assert.equal("writing" in screen.body.dataset, false);
    t.mock.timers.tick(1);
    assert.equal("writing" in screen.body.dataset, true);
    slow();
    assert.deepEqual([calls.at(-1), attributes.size, "writing" in screen.body.dataset], ["end", 0, false]);
    startWriting(root, screen, "button", "Saving…")();
    t.mock.timers.tick(1000);
    assert.equal("writing" in screen.body.dataset, false, "a quick write never dims the body");
  });

  it("a copy on a stage is cleaned in one place and can look as outside edit mode", async () => {
    const code = await read("src/newtab.js");
    const host = await windows();
    const panel = (await read("src/gridActionsScreen.js")).replace(/^ {2}/gm, "");
    assert.doesNotMatch(code, /function cleanTileCopy/, "newtab.js has no copy of its own");
    assert.equal(`${code}\n${host}\n${panel}`.match(/cleanTileCopy\(/g).length, 6, "the function, the stage of a link, the stage of a weather tile, the picture of the sizes, and the two lines that hand it to the first run and to the panel");
    assert.match(firstRunDeps(code), /\n  cleanTileCopy: \(tile, size\) => windowsScreen\.cleanTileCopy\(tile, size\),\n/);
    assert.match(code.slice(code.indexOf("const gridActionsScreen = createGridActionsScreen({")), /^[\s\S]*?\n  cleanTileCopy: \(tile, size\) => windowsScreen\.cleanTileCopy\(tile, size\),\n[\s\S]*?\n\}\);/);
    const firstRun = await read("src/firstRunScreen.js");
    assert.equal(firstRun.match(/cleanTileCopy\(/g).length, 2, "a system and a weather tile of the first run's preview");
    assert.doesNotMatch(code, /delete tile\.dataset/, "a copy is cleaned in the windows screen alone");
    assert.ok(host.includes("if (!/^(fill|tileText|textAlign|weatherTone|stale|retry)$/.test(key)) delete tile.dataset[key];"), "the data of the look stays, the rest goes");
    const weather = await read("src/weatherScreen.js");
    assert.match(weather, /function createWeatherMetricTile\(item, cell, view, editing = deps\.editMode\(\)\) \{/);
    assert.match(weather, /function createCityHintTile\(cell, item, editing = deps\.editMode\(\)\) \{/);
    const start = code.indexOf("const weatherScreen = createWeatherScreen({");
    assert.ok(start > -1);
    const handed = code.slice(start, code.indexOf("\n});", start)); // createTileNodes is handed a line of the same text
    assert.match(handed, /\n  editMode: \(\) => desktopUi\.editMode,\n/, "the default is the edit mode of the moment");
    assert.doesNotMatch(weather, /cleanTileCopy/, "a copy is cleaned in the windows screen alone");
    assert.doesNotMatch(firstRun, /delete tile\.dataset|function cleanTileCopy/, "a copy is cleaned in the windows screen alone");
  });
});

// docs/movable-windows.md decision 8 and the contract of the shell.
describe("a press on the ground behind a window", () => {
  it("is decided in one place of the shell: nothing while it writes, has unsaved changes or its shown step has them", async () => {
    const shell = await read("src/windowShell.js");
    assert.match(shell, /wide = null, isDirty = \(\) => false \}\)/);
    assert.match(shell, /outside\(\) \{\s*if \(!isBusy\(\) && !isDirty\(\) && !top\(\)\.hooks\.isDirty\?\.\(\)\) onClose\(\);\s*\},/);
  });

  it("each window with a draft tells the shell of it, the step of the folders by its hook", async () => {
    const link = await read("src/linkWindow.js");
    assert.match(link, /const opened = draftResult\(draft\);/);
    assert.match(link, /isDirty: \(\) => reading !== null \|\| draftResult\(draft\) !== opened,/);
    assert.match(await read("src/weatherWindow.js"), /isDirty: \(\) => changed\(draft, opened\) !== null,/);
    assert.match(await read("src/settingsScreen.js"), /isDirty: \(\) => marked\.size < rows\[0\]\.own\.length,/);
  });
});
