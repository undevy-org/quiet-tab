import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import {
  ONBOARDING_FINISH_ERRORS,
  checkedStarterInputs,
  defaultStarterChecks,
  onboardingFinishErrorForAddFailure,
} from "../src/onboardingWizard.js";
import { MAX_FAVORITE_WIDGETS } from "../src/widgetsShared.js";

const newtab = () => readFile(new URL("../src/newtab.js", import.meta.url), "utf8");

describe("onboardingWizard helpers", () => {
  it("defaults three starter checkboxes", () => {
    const checks = defaultStarterChecks();
    assert.equal(checks.filter(Boolean).length, 3);
    assert.equal(checks.length, 8);
  });

  it("maps checked rows to 2x1 favorite inputs", () => {
    const checks = defaultStarterChecks();
    checks[3] = true;
    const inputs = checkedStarterInputs(checks);
    assert.equal(inputs.length, 4);
    assert.deepEqual(inputs[0], {
      url: "https://chatgpt.com/",
      label: "ChatGPT",
      w: 2,
      h: 1,
      iconMode: "favicon",
      backgroundColorSource: "none"
    });
    assert.equal(inputs[3].label, "GitHub");
    for (const input of inputs) {
      assert.equal(input.backgroundColorSource, "none", input.label);
      assert.equal(Object.hasOwn(input, "backgroundColor"), false, `${input.label} sends no colour`);
      assert.equal(Object.hasOwn(input, "manualColor"), false, `${input.label} sends no manualColor`);
    }
  });

  it("the stepper has two marks and says which step is shown (docs/first-run-city.md decision 11)", async () => {
    const code = await newtab();
    assert.match(code, /progress\.append\(createNode\("span", "onboarding-wizard__pill"\), createNode\("span", "onboarding-wizard__pill"\)\);/);
    assert.match(code, /const step = String\(wizardShell\.depth \+ 1\);/);
    assert.match(code, /setAttribute\("aria-label", `Step \$\{step\} of 2`\);/);
  });

  it("step 2 entry guard blocks for 300ms: the backdrop and Escape do not press Finish right after the step came", async () => {
    const code = await newtab();
    assert.match(code, /const DIALOG_BACKDROP_GUARD_MS = 300;/);
    assert.match(code, /const wizardFresh = \(\) => performance\.now\(\) - wizardStepAt < DIALOG_BACKDROP_GUARD_MS;/);
    assert.match(code, /function syncWizardStep\(\) \{\s*wizardStepAt = performance\.now\(\);/);
    assert.match(code, /!wizardFresh\(\) && !wizardWorks\) pressWizard\(\);/);
    assert.match(code, /\(wizardShell\.depth && wizardFresh\(\)\)\) return;/);
  });

  // run 49 (docs/typography-copy.md decision 4): the add failures the wizard maps now say links, not favorites; the mapping still keys on `up to 200`
  it("maps add failures to batch vs limit copy", () => {
    const syncError =
      "Couldn't save this change to Chrome Sync — it may be full, offline, or temporarily unavailable. Try removing a few links or try again shortly.";
    assert.equal(onboardingFinishErrorForAddFailure(syncError), ONBOARDING_FINISH_ERRORS.batch);
    assert.equal(
      onboardingFinishErrorForAddFailure(`You can save up to ${MAX_FAVORITE_WIDGETS} links`),
      ONBOARDING_FINISH_ERRORS.limit
    );
  });

  it("the wizard's limit mapping matches `up to 200`, which the new wording keeps, and the copy shown is the existing one", () => {
    assert.equal(ONBOARDING_FINISH_ERRORS.limit, "Too many links on your grid. Uncheck some starters.");
    assert.equal(ONBOARDING_FINISH_ERRORS.batch, "Couldn't add links. Try again.");
    assert.equal(onboardingFinishErrorForAddFailure("You can save up to 200 links"), ONBOARDING_FINISH_ERRORS.limit);
    assert.equal(onboardingFinishErrorForAddFailure("Link not found"), ONBOARDING_FINISH_ERRORS.batch);
  });
});
