// docs/first-run-city.md: the pure parts of the city picker, and what a browser run cannot show about its module.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { cityNote, suggestionParts } from "../src/cityPicker.js";

const code = async () => (await readFile(new URL("../src/cityPicker.js", import.meta.url), "utf8")).replace(/\/\/[^\n]*/g, "");

describe("suggestionParts: the two lines of a suggestion and its name", () => {
  const parts = (name, admin1, country) => suggestionParts({ name, admin1, country });

  it("has the region and the country", () => {
    assert.deepEqual(parts("Berlin", "Land Berlin", "Germany"), { name: "Berlin", note: "Land Berlin, Germany", label: "Berlin, Land Berlin, Germany" });
  });

  it("does not repeat the name or the country as a region", () => {
    assert.deepEqual(parts("Tbilisi", "Tbilisi", "Georgia"), { name: "Tbilisi", note: "Georgia", label: "Tbilisi, Georgia" });
    assert.deepEqual(parts("Monaco Ville", "Monaco", "Monaco"), { name: "Monaco Ville", note: "Monaco", label: "Monaco Ville, Monaco" });
  });

  it("leaves out what the service does not know", () => {
    assert.deepEqual(parts("Atlantis", "", ""), { name: "Atlantis", note: "", label: "Atlantis" });
    assert.deepEqual(parts("Berlin", undefined, "Germany"), { name: "Berlin", note: "Germany", label: "Berlin, Germany" }); // a found position has no region
  });
});

describe("cityNote: the line under the block in the settings", () => {
  const city = { name: "Berlin", country: "Germany" };
  const ON_ALL = "Weather tiles show this city on all your devices.";
  const CASES = [
    ["a city and a weather tile", { city, tiles: true }, ON_ALL],
    ["the city has just been changed here", { city, tiles: true, changed: true }, "Weather tiles now show Berlin."],
    ["no city", { city: null, tiles: true }, "Choose a city to see the weather tiles."],
    ["no weather tile", { city, tiles: false }, "There are no weather tiles on your grid. Add one to see this city's weather."],
    ["no weather tile, right after a change", { city, tiles: false, changed: true }, "There are no weather tiles on your grid. Add one to see this city's weather."],
    ["neither", { city: null, tiles: false }, "There are no weather tiles on your grid. Choose a city and add one to see the weather."],
    ["a grid that cannot be read", { city, tiles: null }, ON_ALL],
    ["a grid that cannot be read, right after a change", { city, tiles: null, changed: true }, ON_ALL],
    ["a grid that cannot be read, no city", { city: null, tiles: null }, "Choose a city to see the weather tiles."]
  ];
  for (const [what, given, text] of CASES) it(what, () => assert.equal(cityNote(given), text));
});

describe("cityPicker.js: it finds a city and stores nothing", () => {
  it("reads and writes no storage, knows no page, inserts no markup", async () => {
    assert.doesNotMatch(await code(), /chrome\b|localStorage|sessionStorage|Store\b|innerHTML|insertAdjacentHTML|outerHTML|newtab/);
  });

  it("disables nothing natively: a disabled control drops the focus on the page", async () => {
    assert.doesNotMatch(await code(), /\.disabled\s*=|"disabled"/);
  });

  it("writes no description by hand: the error of an act takes the place before the line of a search and gives it back", async () => {
    const text = await code();
    assert.doesNotMatch(text, /aria-describedby/);
    assert.equal(text.match(/describeBy\(/g).length, 1);
  });
});
