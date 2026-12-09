import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ONBOARDING_STARTER_LINKS } from "../src/onboardingStarters.js";

describe("ONBOARDING_STARTER_LINKS", () => {
  it("lists eight starters in spec order with three default-checked", () => {
    assert.equal(ONBOARDING_STARTER_LINKS.length, 8);
    assert.deepEqual(
      ONBOARDING_STARTER_LINKS.filter((row) => row.defaultChecked).map((row) => row.label),
      ["ChatGPT", "YouTube", "X"]
    );
    assert.equal(ONBOARDING_STARTER_LINKS[4].label, "Gmail");
  });

  // docs/visual-language-foundation.md Ruling 4: every starter is a neutral tile, the Gmail one too (it had `manual` with #1a73e8).
  it("every starter link carries the source none and no colour, so none is stored with manualColor either", () => {
    for (const row of ONBOARDING_STARTER_LINKS) {
      assert.equal(row.backgroundColorSource, "none", row.label);
      assert.equal(Object.hasOwn(row, "backgroundColor"), false, `${row.label} has no colour`);
      assert.equal(Object.hasOwn(row, "manualColor"), false, `${row.label} has no manualColor`);
    }
    assert.equal(ONBOARDING_STARTER_LINKS[4].label, "Gmail");
  });
});
