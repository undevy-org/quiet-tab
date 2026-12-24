import { hasLinks } from "./onboardingSync.js";
import { WEATHER_PROMPT_DISMISSED_KEY } from "./weatherStore.js";
import { WIDGETS_META_KEY } from "./widgetsStore.js";

export const ONBOARDING_WIZARD_COMPLETE_KEY = "quietTabOnboardingWizardComplete";
// For the person's other devices, in chrome.storage.sync (docs/new-device-onboarding.md decision 2). Never removed.
export const ONBOARDING_SYNCED_KEY = "quietTabOnboardingComplete";

const LOCAL_BOOT_KEYS = [WEATHER_PROMPT_DISMISSED_KEY, ONBOARDING_WIZARD_COMPLETE_KEY];

// Per-device "the user finished the onboarding wizard" flag. Only the exact value `true` counts.
export function createOnboardingStore(storageArea) {
  return {
    async isComplete() {
      const result = await storageArea.get(ONBOARDING_WIZARD_COMPLETE_KEY);
      return result?.[ONBOARDING_WIZARD_COMPLETE_KEY] === true;
    },
    async markComplete() {
      await storageArea.set({ [ONBOARDING_WIZARD_COMPLETE_KEY]: true });
    }
  };
}

export async function markOnboardingSynced(syncArea) {
  try {
    await syncArea.set({ [ONBOARDING_SYNCED_KEY]: true });
  } catch {
    // another device may show the wizard once more
  }
}

// One capped read of the first-run flags, of both areas, before the first render (decision 1 of docs/onboarding-wizard.md and
// docs/new-device-onboarding.md). A failed or late read makes all of them unknown. The order in the tick (limit, local, synced) is what the E2E stand looks for.
export async function readOnboardingFlags(localArea, syncArea, capMs = 250) {
  const unknown = { flagRead: false, dismissed: false, completeRead: false, complete: false, syncedRead: false, synced: false, hasLinks: false };
  if (typeof localArea?.get !== "function" || typeof syncArea?.get !== "function") return unknown;

  let timer = 0;
  const cap = new Promise((resolve) => {
    timer = setTimeout(() => resolve(unknown), capMs);
  });
  const read = Promise.all([localArea.get(LOCAL_BOOT_KEYS), syncArea.get([ONBOARDING_SYNCED_KEY, WIDGETS_META_KEY])]).then(
    ([local, synced]) => ({
      flagRead: true,
      dismissed: local?.[WEATHER_PROMPT_DISMISSED_KEY] === true,
      completeRead: true,
      complete: local?.[ONBOARDING_WIZARD_COMPLETE_KEY] === true,
      syncedRead: true,
      synced: synced?.[ONBOARDING_SYNCED_KEY] === true,
      hasLinks: hasLinks(synced?.[WIDGETS_META_KEY]?.order)
    }),
    () => unknown
  );
  try {
    return await Promise.race([read, cap]);
  } finally {
    clearTimeout(timer);
  }
}
