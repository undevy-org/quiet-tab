// Pure onboarding wizard helpers (no DOM, no I/O). docs/onboarding-wizard.md

import { ONBOARDING_STARTER_LINKS } from "./onboardingStarters.js";
import { MAX_FAVORITE_WIDGETS } from "./widgetsShared.js";

export const ONBOARDING_FINISH_ERRORS = {
  batch: "Couldn't add links. Try again.",
  flag: "Couldn't save setup. Try again.",
  limit: "Too many links on your grid. Uncheck some starters."
};

/** @returns {boolean[]} default checked state in table order */
export function defaultStarterChecks() {
  return ONBOARDING_STARTER_LINKS.map((row) => row.defaultChecked === true);
}

/** @param {boolean[]} checks */
export function checkedStarterInputs(checks) {
  const selected = [];
  for (let i = 0; i < ONBOARDING_STARTER_LINKS.length; i += 1) {
    if (checks[i] !== true) continue;
    const row = ONBOARDING_STARTER_LINKS[i];
    const input = {
      url: row.url,
      label: row.label,
      w: 2,
      h: 1,
      iconMode: "favicon",
      backgroundColorSource: row.backgroundColorSource ?? "none"
    };
    selected.push(input);
  }
  return selected;
}

/** Maps addFavorites failure to step-2 inline copy (AS-OB-19 vs AS-OB-28). */
export function onboardingFinishErrorForAddFailure(message) {
  const text = typeof message === "string" ? message : String(message);
  if (text.includes(`up to ${MAX_FAVORITE_WIDGETS}`)) {
    return ONBOARDING_FINISH_ERRORS.limit;
  }
  return ONBOARDING_FINISH_ERRORS.batch;
}
