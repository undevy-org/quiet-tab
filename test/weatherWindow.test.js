import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { changed, cityLine, weatherLimits } from "../src/weatherWindow.js";

const SIZE_1 = "Not on 1×1";
const NO_CITY = "No city yet";
const LOW = "Only on tiles 2 high";

describe("weatherLimits (docs/weather-window.md decision 4)", () => {
  // [state, what is known, [w, h, reason of Alignment, reason of City name]]
  const table = [
    ["a city", { city: "Berlin", hint: false }, [[1, 1, SIZE_1, LOW], [2, 1, "", LOW], [1, 2, "", ""], [2, 2, "", ""]]],
    ["no city, the tile Set a city", { city: "", hint: true }, [[1, 1, SIZE_1, NO_CITY], [2, 1, NO_CITY, NO_CITY], [1, 2, NO_CITY, NO_CITY], [2, 2, NO_CITY, NO_CITY]]],
    ["the stored city cannot be read", { city: "", hint: false }, [[1, 1, SIZE_1, NO_CITY], [2, 1, "", NO_CITY], [1, 2, "", NO_CITY], [2, 2, "", NO_CITY]]]
  ];
  for (const [state, known, rows] of table) {
    for (const [w, h, align, name] of rows) {
      it(`${state}, ${w}×${h}`, () => {
        assert.deepEqual(weatherLimits({ w, h, ...known }), { align, name });
      });
    }
  }
});

describe("changed (decision 7: only what was changed is sent)", () => {
  const opened = { size: "2x2", textAlign: "center", cityLabel: "shown" };
  const after = (extra) => changed({ ...opened, ...extra }, opened);

  it("is null when nothing differs", () => {
    assert.equal(after({}), null);
  });

  it("sends each field alone", () => {
    assert.deepEqual(after({ size: "1x2" }), { w: 1, h: 2 });
    assert.deepEqual(after({ textAlign: "left" }), { textAlign: "left" });
    assert.deepEqual(after({ cityLabel: "hidden" }), { showCity: false });
    assert.deepEqual(changed(opened, { ...opened, cityLabel: "hidden" }), { showCity: true });
  });

  it("is null when a choice was changed and changed back", () => {
    const draft = { ...opened };
    for (const [key, other] of [["size", "1x1"], ["textAlign", "right"], ["cityLabel", "hidden"]]) {
      draft[key] = other;
      draft[key] = opened[key];
    }
    assert.equal(changed(draft, opened), null);
  });

  it("sends several at once, the size as w and h together", () => {
    assert.deepEqual(after({ size: "2x1", textAlign: "right", cityLabel: "hidden" }), { w: 2, h: 1, textAlign: "right", showCity: false });
  });
});

describe("cityLine (decision 6)", () => {
  it("names the city, or says that there is none", () => {
    assert.equal(cityLine("Berlin"), "Weather for Berlin. Change the city in Settings.");
    assert.equal(cityLine("<b>"), "Weather for <b>. Change the city in Settings.");
    assert.equal(cityLine(""), "No city yet. Choose one in Settings.");
  });
});
