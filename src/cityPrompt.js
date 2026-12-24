// Whether the first-run onboarding wizard may open on this page load. Every input must be
// known and favourable; unknown (a read that failed or has not finished) never shows it.

// Mirrors the former first-run gates except the user may already have a city (decision 1).
export function onboardingWizardPossible(input) {
  const state = input ?? {};
  return (
    state.locationRead === true &&
    state.anyMetricEnabled === true &&
    state.weatherAvailable === true &&
    state.gridLocked === false
  );
}

// A link in the stored grid, or the mark that another device left in Chrome Sync, says that the person has done it already
// (docs/new-device-onboarding.md decision 1); a city alone does not.
export function shouldShowOnboardingWizard(input) {
  const state = input ?? {};
  return (
    onboardingWizardPossible(state) &&
    state.flagRead === true &&
    state.dismissed === false &&
    state.completeRead === true &&
    state.complete === false &&
    state.syncedRead === true &&
    state.synced === false &&
    state.hasLinks === false &&
    state.wizardShownThisLoad === false
  );
}
