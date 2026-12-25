import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FAVICON_SIZE,
  getFaviconUrl,
  getFavoriteIconModel,
  getFavoriteLetter
} from "../src/favoriteIcon.js";

const BASE = "chrome-extension://abc123/_favicon/";

function favorite(overrides = {}) {
  return {
    id: "fav-1",
    url: "https://example.com/",
    label: "Example",
    domain: "example.com",
    iconMode: "favicon",
    customIconUrl: null,
    backgroundColor: "#24292f",
    backgroundColorSource: "auto",
    ...overrides
  };
}

describe("getFaviconUrl", () => {
  it("appends pageUrl and size to the injected base URL", () => {
    assert.equal(
      getFaviconUrl({ baseUrl: BASE, pageUrl: "https://example.com/" }),
      `${BASE}?pageUrl=https%3A%2F%2Fexample.com%2F&size=${FAVICON_SIZE}`
    );
  });

  it("honors an explicit size", () => {
    assert.equal(
      getFaviconUrl({ baseUrl: BASE, pageUrl: "https://example.com/", size: 16 }),
      `${BASE}?pageUrl=https%3A%2F%2Fexample.com%2F&size=16`
    );
  });
});

describe("getFavoriteIconModel", () => {
  it("builds a favicon image URL from the base when in favicon mode", () => {
    const model = getFavoriteIconModel(favorite(), { faviconBaseUrl: BASE });
    assert.equal(model.type, "image");
    assert.equal(
      model.src,
      `${BASE}?pageUrl=https%3A%2F%2Fexample.com%2F&size=${FAVICON_SIZE}`
    );
  });

  it("falls back to a letter when no favicon base URL is available", () => {
    const model = getFavoriteIconModel(favorite(), { faviconBaseUrl: "" });
    assert.equal(model.type, "letter");
    assert.equal(model.letter, "E");
  });

  it("uses the custom image URL in custom mode", () => {
    const model = getFavoriteIconModel(
      favorite({ iconMode: "custom", customIconUrl: "https://x.test/i.png" }),
      { faviconBaseUrl: BASE }
    );
    assert.equal(model.type, "image");
    assert.equal(model.src, "https://x.test/i.png");
  });

  it("returns a letter in letter mode", () => {
    const model = getFavoriteIconModel(favorite({ iconMode: "letter" }), {
      faviconBaseUrl: BASE
    });
    assert.equal(model.type, "letter");
    assert.equal(model.letter, "E");
  });

  it("falls back to a letter in custom mode when the custom URL is null", () => {
    const model = getFavoriteIconModel(
      favorite({ iconMode: "custom", customIconUrl: null }),
      { faviconBaseUrl: BASE }
    );
    assert.equal(model.type, "letter");
    assert.equal(model.letter, "E");
  });

  it("marks favicon-mode images as safe to sample for accent color (same-origin proxy)", () => {
    const model = getFavoriteIconModel(favorite(), { faviconBaseUrl: BASE });
    assert.equal(model.sampleable, true);
  });

  it("marks custom-icon images as unsafe to sample — arbitrary hosts rarely send CORS headers", () => {
    const model = getFavoriteIconModel(
      favorite({ iconMode: "custom", customIconUrl: "https://x.test/i.png" }),
      { faviconBaseUrl: BASE }
    );
    assert.equal(model.sampleable, false);
  });
});

describe("a custom icon link is used as typed, whatever its extension (docs/tile-text-options.md decision 6, AS-TTO-16 and 22, run 58)", () => {
  // The format is the browser's business: the model never looks at the link's extension or the image's bytes, so SVG, PNG, JPEG, WebP, GIF, ICO and a link with no
  // extension all give the same plain image of the typed link, which is never sampled (no canvas read, no CORS request): `sampleable: false`.
  const LINKS = [
    "https://cdn.example.com/icon.svg",
    "https://cdn.example.com/icon.png",
    "https://cdn.example.com/icon.jpg",
    "https://cdn.example.com/icon.jpeg",
    "https://cdn.example.com/icon.webp",
    "https://cdn.example.com/icon.gif",
    "https://cdn.example.com/favicon.ico",
    "https://cdn.example.com/icon",
    "https://cdn.example.com/icon.svg?v=2",
    "http://localhost:8080/a%20b.png"
  ];

  it("gives a plain image of the typed link, never sampled, whatever the format", () => {
    for (const customIconUrl of LINKS) {
      const model = getFavoriteIconModel(favorite({ iconMode: "custom", customIconUrl }), { faviconBaseUrl: BASE });
      assert.deepEqual([model.type, model.src, model.sampleable], ["image", customIconUrl, false], customIconUrl);
    }
  });

  it("does not need the favicon service: a custom icon is an image with no faviconBaseUrl too", () => {
    const model = getFavoriteIconModel(favorite({ iconMode: "custom", customIconUrl: LINKS[0] }), {});
    assert.deepEqual([model.type, model.src, model.sampleable], ["image", LINKS[0], false]);
  });

  it("an empty custom icon link is the letter (nothing to draw)", () => {
    assert.equal(getFavoriteIconModel(favorite({ iconMode: "custom", customIconUrl: "" }), { faviconBaseUrl: BASE }).type, "letter");
  });
});

describe("getFavoriteLetter", () => {
  it("uppercases the first character of the label", () => {
    assert.equal(getFavoriteLetter(favorite({ label: "notion" })), "N");
  });

  it("falls back to the domain's first letter when the label is blank", () => {
    assert.equal(getFavoriteLetter(favorite({ label: "   ", domain: "example.com" })), "E");
  });

  it("returns \"?\" when both label and domain are empty", () => {
    assert.equal(getFavoriteLetter(favorite({ label: "", domain: "" })), "?");
  });
});

describe("emoji mode (docs/emoji-icon.md decisions 5, 8)", () => {
  it("returns an emoji model for a link with an emoji", () => {
    const model = getFavoriteIconModel(favorite({ iconMode: "emoji", emoji: "\u{1F680}" }), { faviconBaseUrl: BASE });
    assert.deepEqual(model, { type: "emoji", emoji: "\u{1F680}", alt: "Example" });
  });

  it("returns the letter for emoji mode without an emoji", () => {
    for (const emoji of [undefined, ""]) {
      const model = getFavoriteIconModel(favorite({ iconMode: "emoji", emoji }), { faviconBaseUrl: BASE });
      assert.equal(model.type, "letter", JSON.stringify(emoji));
      assert.equal(model.letter, "E");
    }
  });

  it("does not draw a kept emoji in another mode", () => {
    const model = getFavoriteIconModel(favorite({ iconMode: "letter", emoji: "\u{1F680}" }), { faviconBaseUrl: BASE });
    assert.equal(model.type, "letter");
  });

  it("takes the first grapheme of the name as the letter", () => {
    const cases = [
      ["\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467} Family", "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}"],
      ["\u{1F1EC}\u{1F1EA} Georgia", "\u{1F1EC}\u{1F1EA}"],
      ["\u{E9}cole", "\u{C9}"],
      ["\u{43F}\u{440}\u{438}\u{432}\u{435}\u{442}", "\u{41F}"],
      ["e\u{301}cole", "E\u{301}"]
    ];
    for (const [label, letter] of cases) {
      assert.equal(getFavoriteLetter(favorite({ label })), letter, label);
    }
  });
});

// docs/icon-upload.md, decisions 4 and 7: the link's own picture, or its letter on a computer without the file.
describe("getFavoriteIconModel: a link with its own picture", () => {
  const DATA = "data:image/webp;base64,AAAA";
  const link = favorite({ iconMode: "custom", iconUpload: "0123456789abcdef", customIconUrl: "https://icons.example.com/a.png" });
  const here = (mark) => (mark === "0123456789abcdef" ? { name: "a.png", data: DATA } : null);

  it("draws the picture of this computer, not the address, and it may be sampled", () => {
    assert.deepEqual(getFavoriteIconModel(link, { faviconBaseUrl: BASE, getPicture: here }), { type: "image", src: DATA, alt: "Example", sampleable: true, own: true });
  });

  it("draws the letter, marked as missing, without the picture here, also with no getPicture", () => {
    const letter = { type: "letter", letter: "E", alt: "Example", missingPicture: true };
    assert.deepEqual(getFavoriteIconModel(link, { getPicture: () => null }), letter);
    assert.deepEqual(getFavoriteIconModel(link), letter);
  });

  it("keeps the mark unused with another Icon option", () => {
    for (const iconMode of ["favicon", "letter", "emoji"]) {
      const model = getFavoriteIconModel({ ...link, iconMode, emoji: "x" }, { faviconBaseUrl: BASE, getPicture: here });
      assert.equal(model.own, undefined, iconMode);
      assert.equal(model.missingPicture, undefined, iconMode);
    }
  });
});
