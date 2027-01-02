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
// The deps handed to the first-run screen: a line with the same words is also in the calls of other screens.
function firstRunDeps(page) {
  const start = page.indexOf("const firstRunScreen = createFirstRunScreen({\n");
  assert.ok(start > -1, "the first run is created");
  return page.slice(start, page.indexOf("\n});", start) + "\n});".length);
}

// src/firstRunScreen.js without the two spaces of the factory (docs/first-run-screen.md).
const firstRun = async () => (await readFile(new URL("../src/firstRunScreen.js", import.meta.url), "utf8")).replace(/^ {2}/gm, "");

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
    const code = await firstRun();
    assert.match(code, /progress\.append\(createNode\("span", "onboarding-wizard__pill"\), createNode\("span", "onboarding-wizard__pill"\)\);/);
    assert.match(code, /const step = String\(wizardShell\.depth \+ 1\);/);
    assert.match(code, /setAttribute\("aria-label", `Step \$\{step\} of 2`\);/);
  });

  it("step 2 entry guard blocks for 300ms: the backdrop and Escape do not press Finish right after the step came", async () => {
    const code = await firstRun();
    const page = await newtab();
    assert.match(await readFile(new URL("../src/windowsScreen.js", import.meta.url), "utf8"), /^export const DIALOG_BACKDROP_GUARD_MS = 300;/m);
    assert.match(page, /import \{ ADD_TILE_SELECTOR, DIALOG_BACKDROP_GUARD_MS, createWindowsScreen \} from "\.\/windowsScreen\.js";/);
    assert.match(firstRunDeps(page), /\n  dialogBackdropGuardMs: \(\) => DIALOG_BACKDROP_GUARD_MS,\n/);
    assert.match(code, /const wizardFresh = \(\) => performance\.now\(\) - wizardStepAt < deps\.dialogBackdropGuardMs\(\);/);
    assert.match(code, /function syncWizardStep\(\) \{\s*wizardStepAt = performance\.now\(\);/);
    assert.match(code, /!wizardFresh\(\) && !wizardWorks\) pressWizard\(\);/);
    assert.match(page, /\(firstRunScreen\.wizardDepth\(\) && wizardFresh\(\)\)\) return;/);
    assert.match(page, /^function wizardFresh\(\) \{ return firstRunScreen\.wizardFresh\(\); \}$/m);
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
