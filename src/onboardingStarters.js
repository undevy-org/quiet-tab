// Fixed starter links for onboarding step 2 (docs/onboarding-wizard.md decision 5). Code constants only. Every starter is a neutral tile: source `none`, no colour, no `manualColor` (docs/visual-language-foundation.md Ruling 4).

/** @typedef {{ label: string, domain: string, url: string, defaultChecked: boolean, backgroundColorSource: "none" }} OnboardingStarter */

/** @type {readonly OnboardingStarter[]} */
export const ONBOARDING_STARTER_LINKS = Object.freeze([
  { label: "ChatGPT", domain: "chatgpt.com", url: "https://chatgpt.com/", defaultChecked: true, backgroundColorSource: "none" },
  { label: "YouTube", domain: "youtube.com", url: "https://www.youtube.com/", defaultChecked: true, backgroundColorSource: "none" },
  { label: "X", domain: "x.com", url: "https://x.com/", defaultChecked: true, backgroundColorSource: "none" },
  { label: "GitHub", domain: "github.com", url: "https://github.com/", defaultChecked: false, backgroundColorSource: "none" },
  {
    label: "Gmail",
    domain: "mail.google.com",
    url: "https://mail.google.com/",
    defaultChecked: false,
    backgroundColorSource: "none"
  },
  { label: "Spotify", domain: "open.spotify.com", url: "https://open.spotify.com/", defaultChecked: false, backgroundColorSource: "none" },
  { label: "Reddit", domain: "reddit.com", url: "https://www.reddit.com/", defaultChecked: false, backgroundColorSource: "none" },
  { label: "Amazon", domain: "amazon.com", url: "https://www.amazon.com/", defaultChecked: false, backgroundColorSource: "none" }
]);
