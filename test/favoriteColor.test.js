import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractImageBackgroundColor,
  fallbackColorForDomain,
  hexToRgbChannels,
  normalizeAccentLightness,
  pickDominantColorFromPixels,
  tileFillChannels
} from "../src/favoriteColor.js";

describe("favoriteColor", () => {
  it("returns stable palette hex colors per domain", () => {
    const exampleColor = fallbackColorForDomain("example.com");
    const otherColor = fallbackColorForDomain("example.org");

    assert.match(exampleColor, /^#[0-9a-f]{6}$/);
    assert.match(otherColor, /^#[0-9a-f]{6}$/);
    assert.equal(fallbackColorForDomain("EXAMPLE.com"), exampleColor);
    assert.notEqual(exampleColor, otherColor);
  });

  it("picks the dominant quantized color while ignoring near-white and transparent pixels", () => {
    const pixels = [
      255, 255, 255, 255,
      36, 41, 47, 255,
      36, 41, 47, 255,
      36, 41, 47, 255,
      9, 105, 218, 40,
      9, 105, 218, 255
    ];

    assert.equal(pickDominantColorFromPixels(pixels), "#24292f");
  });

  it("returns null when pixels are only transparent or near-white", () => {
    const pixels = [
      255, 255, 255, 255,
      244, 245, 246, 255,
      36, 41, 47, 127
    ];

    assert.equal(pickDominantColorFromPixels(pixels), null);
  });

  it("ignores neutral browser fallback gray when a real accent color is present", () => {
    const pixels = [
      95, 99, 104, 255,
      95, 99, 104, 255,
      95, 99, 104, 255,
      9, 105, 218, 255
    ];

    assert.equal(pickDominantColorFromPixels(pixels), "#0969da");
  });

  it("extracts the dominant background color from image pixels", async () => {
    const pixels = new Uint8ClampedArray([
      36, 41, 47, 255,
      36, 41, 47, 255,
      9, 105, 218, 255,
      255, 255, 255, 255
    ]);
    const calls = [];
    const image = { width: 100, height: 50 };
    const context = {
      drawImage(...args) {
        calls.push(args);
      },
      getImageData() {
        return { data: pixels };
      }
    };

    const color = await extractImageBackgroundColor("https://example.com/icon.png", {
      loadImage: async () => image,
      createCanvas(width, height) {
        assert.equal(width, 2);
        assert.equal(height, 2);
        return {
          getContext(type) {
            assert.equal(type, "2d");
            assert.deepEqual(arguments[1], { willReadFrequently: true });
            return context;
          }
        };
      },
      sampleSize: 2
    });

    assert.equal(color, "#24292f");
    assert.deepEqual(calls, [[image, 0, 0, 2, 2]]);
  });

  it("returns null when image color extraction fails", async () => {
    const color = await extractImageBackgroundColor("https://example.com/icon.png", {
      loadImage: async () => {
        throw new Error("load failed");
      },
      createCanvas() {
        throw new Error("should not create canvas");
      }
    });

    assert.equal(color, null);
  });

  it("rejects missing extraction adapters", async () => {
    await assert.rejects(
      () => extractImageBackgroundColor("https://example.com/icon.png", {}),
      /loadImage must be a function/
    );
    await assert.rejects(
      () =>
        extractImageBackgroundColor("https://example.com/icon.png", {
          loadImage: async () => ({})
        }),
      /createCanvas must be a function/
    );
  });
});

describe("hexToRgbChannels", () => {
  it("returns comma-separated channels for a valid hex", () => {
    assert.equal(hexToRgbChannels("#69a8ff"), "105, 168, 255");
  });

  it("is case-insensitive", () => {
    assert.equal(hexToRgbChannels("#69A8FF"), "105, 168, 255");
  });

  it("throws on an invalid hex", () => {
    assert.throws(() => hexToRgbChannels("nope"), /hex color/);
  });
});

describe("normalizeAccentLightness", () => {
  const lightnessOf = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (Math.max(r, g, b) + Math.min(r, g, b)) / 2 / 255;
  };

  it("lightens a too-dark accent into the visible band", () => {
    const result = normalizeAccentLightness("#24292f");
    assert.notEqual(result, "#24292f");
    assert.ok(lightnessOf(result) >= 0.44, `lightness ${lightnessOf(result)}`);
    assert.match(result, /^#[0-9a-f]{6}$/);
  });

  it("darkens a too-light accent into the visible band", () => {
    const result = normalizeAccentLightness("#f3f5f7");
    assert.notEqual(result, "#f3f5f7");
    assert.ok(lightnessOf(result) <= 0.71, `lightness ${lightnessOf(result)}`);
    assert.match(result, /^#[0-9a-f]{6}$/);
  });

  it("leaves a mid-lightness accent unchanged", () => {
    assert.equal(normalizeAccentLightness("#4d9aff"), "#4d9aff");
  });
});

// docs/visual-language-foundation.md decision 4. The expected values are literals computed by a separate script
// (Python colorsys, rounded to a whole degree and two decimals), not by the function under test.
describe("tileFillChannels", () => {
  const SIXTEEN = [
    ["#69a8ff", 215, 1],
    ["#ffffff", 0, 0],
    ["#ffd400", 50, 1],
    ["#ff3b30", 3, 1],
    ["#d32f2f", 0, 0.65],
    ["#000000", 0, 0],
    ["#24292f", 213, 0.13],
    ["#0969da", 212, 0.92],
    ["#1a7f64", 164, 0.66],
    ["#9a6700", 40, 1],
    ["#bc4c00", 24, 1],
    ["#8250df", 261, 0.69],
    ["#bf3989", 324, 0.54],
    ["#cf222e", 356, 0.72],
    ["#00ff00", 120, 1],
    ["#1a73e8", 214, 0.82]
  ];

  for (const [hex, hue, saturation] of SIXTEEN) {
    it(`${hex} gives hue ${hue} and saturation ${saturation}`, () => {
      assert.deepEqual(tileFillChannels(hex), { hue, saturation });
    });
  }

  it("white and black have saturation 0 (the theme's grey fill)", () => {
    assert.equal(tileFillChannels("#ffffff").saturation, 0);
    assert.equal(tileFillChannels("#000000").saturation, 0);
  });

  it("#24292f keeps a faint tint, not grey (saturation 0.13, above the threshold)", () => {
    const { hue, saturation } = tileFillChannels("#24292f");
    assert.equal(hue, 213);
    assert.equal(saturation, 0.13);
  });

  it("a saturation under 0.08 gives 0 and a saturation of 0.08 or more is kept, on both sides of the threshold", () => {
    // (100, 100, 117): 17 / 217 = 0.0783, under. (100, 100, 118): 18 / 218 = 0.0826, over. (23, 23, 27): 4 / 50 = 0.08 exactly.
    assert.equal(tileFillChannels("#646475").saturation, 0);
    assert.deepEqual(tileFillChannels("#646476"), { hue: 240, saturation: 0.08 });
    assert.deepEqual(tileFillChannels("#17171b"), { hue: 240, saturation: 0.08 });
  });

  it("a pure grey has saturation 0", () => {
    assert.equal(tileFillChannels("#808080").saturation, 0);
  });

  it("rounds the hue to the nearest whole degree and a result of 360 is 0", () => {
    assert.equal(tileFillChannels("#ff0001").hue, 0, "359.76 rounds to 360, which is 0");
    assert.equal(tileFillChannels("#ff0003").hue, 359, "359.29 rounds to 359");
    for (const [hex] of SIXTEEN) {
      const { hue } = tileFillChannels(hex);
      assert.equal(Number.isInteger(hue) && hue >= 0 && hue <= 359, true, hex);
    }
  });

  it("rounds the saturation to two decimals", () => {
    for (const [hex] of SIXTEEN) {
      const { saturation } = tileFillChannels(hex);
      assert.equal(saturation, Math.round(saturation * 100) / 100, hex);
    }
  });

  it("is case-insensitive", () => {
    assert.deepEqual(tileFillChannels("#69A8FF"), tileFillChannels("#69a8ff"));
  });

  it("throws on a value that is not a six-digit hex", () => {
    assert.throws(() => tileFillChannels("nope"), /hex color/);
    assert.throws(() => tileFillChannels("#fff"), /hex color/);
    assert.throws(() => tileFillChannels(""), /hex color/);
    assert.throws(() => tileFillChannels(null), /hex color/);
  });
});
