// The pure recogniser of an emoji (docs/emoji-icon.md decisions 3, 4, 5, 8). Selectors and joiners are written as escapes so that no
// editor can lose them.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMOJI_MAX_UNITS, ICON_MODES, firstGrapheme, keepOneEmoji, toEmoji } from "../src/favoritesShared.js";

const ROCKET = "\u{1F680}";
const PHONES = "\u{1F3A7}";
const FAMILY = "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}";
const GEORGIA = "\u{1F1EC}\u{1F1EA}";
const THUMB = "\u{1F44D}\u{1F3FD}";
const KEY7 = "7\u{FE0F}\u{20E3}";
const HEART = "\u{2764}\u{FE0F}";

describe("ICON_MODES and the units limit", () => {
  it("has the four options in the order of the Icon row", () => {
    assert.deepEqual([...ICON_MODES], ["favicon", "letter", "emoji", "custom"]);
    assert.equal(EMOJI_MAX_UNITS, 32);
  });
});

describe("firstGrapheme", () => {
  it("takes a compound emoji, a flag and a combining mark whole", () => {
    assert.equal(firstGrapheme(`${FAMILY} Family`), FAMILY);
    assert.equal(firstGrapheme(`${GEORGIA} Georgia`), GEORGIA);
    assert.equal(firstGrapheme("e\u{301}cole"), "e\u{301}");
    assert.equal(firstGrapheme("abc"), "a");
    assert.equal(firstGrapheme(""), "");
  });
});

describe("toEmoji", () => {
  it("accepts one emoji of the set unchanged", () => {
    for (const value of [ROCKET, PHONES, FAMILY, GEORGIA, THUMB, KEY7]) {
      assert.equal(toEmoji(value), value, value);
    }
  });

  it("completes an emoji that lacks its variation selector", () => {
    const cases = [
      ["\u{2764}", HEART],
      ["\u{A9}", "\u{A9}\u{FE0F}"],
      ["\u{260E}", "\u{260E}\u{FE0F}"],
      ["\u{1F3F3}\u{200D}\u{1F308}", "\u{1F3F3}\u{FE0F}\u{200D}\u{1F308}"],
      ["\u{1F937}\u{200D}\u{2642}", "\u{1F937}\u{200D}\u{2642}\u{FE0F}"],
      ["\u{2764}\u{200D}\u{1F525}", "\u{2764}\u{FE0F}\u{200D}\u{1F525}"],
      ["7\u{20E3}", KEY7],
      ["#\u{20E3}", "#\u{FE0F}\u{20E3}"]
    ];
    for (const [typed, full] of cases) {
      assert.equal(toEmoji(typed), full, JSON.stringify(typed));
    }
  });

  it("trims the spaces around the value", () => {
    assert.equal(toEmoji(` ${ROCKET} `), ROCKET);
  });

  it("refuses everything else", () => {
    const refused = ["A", "7", "#", "*", "\u{2605}", "\u{2713}", "ab", `${ROCKET}${PHONES}`, `${ROCKET} ${PHONES}`, "", "   "];
    for (const value of [...refused, undefined, null, 7, {}, [ROCKET]]) {
      assert.equal(toEmoji(value), null, JSON.stringify(value));
    }
  });
});

describe("keepOneEmoji", () => {
  const kept = (value) => ({ value, caret: value.length });

  it("takes the last emoji that ends at or before the caret", () => {
    const text = `${ROCKET}${PHONES}`;
    assert.deepEqual(keepOneEmoji(text, text.length), kept(PHONES), "caret after");
    assert.deepEqual(keepOneEmoji(text, ROCKET.length), kept(ROCKET), "caret between");
    assert.deepEqual(keepOneEmoji(`${PHONES}${ROCKET}`, PHONES.length), kept(PHONES), "a new emoji typed before the old one");
    assert.deepEqual(keepOneEmoji(`Hi ${ROCKET} and ${PHONES}`, `Hi ${ROCKET} and ${PHONES}`.length), kept(PHONES));
    assert.deepEqual(keepOneEmoji(`${ROCKET}${PHONES}`, ROCKET.length + 1), kept(ROCKET), "caret inside the second one: it does not end before the caret");
  });

  it("takes the first emoji after the caret when none ends before it", () => {
    assert.deepEqual(keepOneEmoji(`${ROCKET}${PHONES}`, 0), kept(ROCKET));
    assert.deepEqual(keepOneEmoji(`ab${ROCKET}`, 1), kept(ROCKET));
  });

  it("completes the emoji and drops ordinary characters", () => {
    assert.deepEqual(keepOneEmoji(`${ROCKET}\u{2764}`, ROCKET.length + 1), kept(HEART));
    assert.deepEqual(keepOneEmoji(`${ROCKET}A`, ROCKET.length + 1), kept(ROCKET));
  });

  it("counts the ends in the text as it was, not in the completed form", () => {
    // ❤ is one unit as typed and two completed; the caret right after it is 1
    assert.deepEqual(keepOneEmoji(`\u{2764}${ROCKET}`, 1), kept(HEART));
  });

  it("keeps a compound emoji whole", () => {
    for (const value of [FAMILY, GEORGIA, THUMB, KEY7]) {
      const text = `${ROCKET}${value}`;
      assert.deepEqual(keepOneEmoji(text, text.length), kept(value), value);
    }
  });

  it("returns null when there is no emoji", () => {
    assert.equal(keepOneEmoji("Hi \u{2605} 7", 3), null);
    assert.equal(keepOneEmoji("", 0), null);
  });
});

describe("the set is looked up only when first needed", () => {
  async function withRegExp(replacement, run) {
    const original = globalThis.RegExp;
    globalThis.RegExp = replacement;
    try {
      return await run();
    } finally {
      globalThis.RegExp = original;
    }
  }

  it("loads without building it, builds it once", async () => {
    const built = [];
    const counting = new Proxy(RegExp, {
      construct(target, args) {
        built.push(args);
        return Reflect.construct(target, args);
      }
    });
    await withRegExp(counting, async () => {
      const shared = await import("../src/favoritesShared.js?lazy");
      assert.equal(built.length, 0, "nothing is built at load");
      assert.equal(shared.toEmoji(ROCKET), ROCKET);
      assert.equal(shared.toEmoji(PHONES), PHONES);
      assert.deepEqual(built, [["^\\p{RGI_Emoji}$", "v"]]);
    });
  });

  it("gives no emoji where the constructor throws (Chrome older than 112)", async () => {
    const throwing = function () {
      throw new SyntaxError("Invalid flags supplied to RegExp constructor 'v'");
    };
    await withRegExp(throwing, async () => {
      const shared = await import("../src/favoritesShared.js?old-chrome");
      assert.equal(shared.toEmoji(ROCKET), null);
      assert.equal(shared.keepOneEmoji(ROCKET, ROCKET.length), null);
    });
  });
});
