import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

function normalize(text) {
  return text.replace(/\s+/g, " ").trim();
}

async function readRepoFile(relativePath) {
  return readFile(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

describe("privacy documentation (AS-UL-22)", () => {
  it("docs/privacy.md describes location lookup and Nominatim", async () => {
    const text = normalize(await readRepoFile("docs/privacy.md"));

    assert.match(text, /browser.*geolocation|geolocation/i);
    assert.match(text, /nominatim\.openstreetmap\.org/i);
    assert.match(text, /openstreetmap/i);
    assert.doesNotMatch(text, /no browser geolocation api is used/i);
    assert.doesNotMatch(text, /sends requests only to open-meteo/i);
    assert.doesNotMatch(text, /no other request is made/i);
  });

  it("docs/privacy.md Background Activity names the shown-tile condition, the return, online and shown-again triggers and still says no polling (runs 50 and 53)", async () => {
    const text = normalize(await readRepoFile("docs/privacy.md"));
    const heading = "## Background Activity";
    const start = text.indexOf(heading);
    assert.ok(start >= 0, "the Background Activity section is there");
    const rest = text.slice(start + heading.length);
    const next = rest.search(/ ## /);
    assert.ok(next >= 0, "another section follows Background Activity (the section has an end)");
    const section = rest.slice(0, next);

    // still no polling, nothing on a timer; a hidden tab that has loaded starts no request
    assert.match(section, /no background polling/i);
    assert.match(section, /nothing is polled or repeated on a timer/i);
    assert.match(section, /once a tab has loaded, a hidden tab starts no request/i);
    // run 53 (docs/layers-weather-polish.md decision 11): a weather request needs a shown weather tile, and every way one then leaves is named:
    // the open, the return (with its 30 minute condition), online (while the tab is visible), a tile shown again, the retry press and the city change
    assert.match(section, /A weather request happens only while at least one weather tile is shown, and then only in these cases:/i);
    assert.doesNotMatch(section, /A weather request happens only in these cases:/i, "the old sentence has no shown-tile condition and is false");
    assert.match(section, /a new tab opens with a chosen city and no saved weather for it from the last 30 minutes/i);
    assert.match(section, /you come back to a tab that is already open and its weather failed to load or is 30 minutes old or more/i);
    assert.match(section, /30 minutes old or more/i);
    assert.match(section, /the browser reports that the network is back while the tab is visible and its weather is in that state/i);
    assert.match(section, /a weather tile is shown again and its weather is missing, failed to load, or is 30 minutes old or more/i);
    assert.match(section, /you press a weather tile to try again/i);
    assert.match(section, /you explicitly change the city/i);
    // the requests go to the endpoints already listed and send nothing new; the Nominatim sentence is kept
    assert.match(section, /Open-Meteo endpoints listed under Data Sent/i);
    assert.match(section, /send nothing new/i);
    assert.match(section, /A Nominatim request happens only when you activate \*\*Use my location\*\*/);
    // the old, now false, sentence and the wording that the code does not keep stay out of the whole file
    assert.doesNotMatch(text, /happens only when a new tab opens with a stale cache and a chosen city, or when you explicitly change the city/i);
    assert.doesNotMatch(text, /nothing is scheduled on a timer/i, "the wording is polled or repeated on a timer (a return and online do schedule a request)");
  });

  it("store/privacy-disclosure.md describes tap-only location and Nominatim", async () => {
    const text = normalize(await readRepoFile("store/privacy-disclosure.md"));

    assert.match(text, /nominatim\.openstreetmap\.org/i);
    assert.match(text, /openstreetmap/i);
    assert.match(text, /geolocation|browser location/i);
    assert.doesNotMatch(text, /no browser geolocation api is used/i);
    assert.doesNotMatch(text, /sends requests only to open-meteo/i);
    assert.doesNotMatch(text, /no other request is made/i);
  });
});

describe("the synced completion mark is documented (run 71)", () => {
  it("docs/privacy.md names quietTabOnboardingComplete among the data in chrome.storage.sync", async () => {
    const text = normalize(await readRepoFile("docs/privacy.md"));
    const synced = text.slice(text.indexOf("in `chrome.storage.sync`:"), text.indexOf("## Background Activity"));
    assert.match(synced, /quietTabOnboardingComplete/);
    assert.match(text, /a hidden tab starts no request \(one exception:/i);
  });

  it("store/privacy-disclosure.md names the mark in the storage justification", async () => {
    const text = normalize(await readRepoFile("store/privacy-disclosure.md"));
    assert.match(text, /quietTabOnboardingComplete.{0,40}chrome\.storage\.sync/);
  });
});

describe("the theme is documented (run 73, AS-THM-20)", () => {
  it("docs/privacy.md names quietTabTheme in both places: the copy in localStorage and the value in chrome.storage.sync", async () => {
    const text = normalize(await readRepoFile("docs/privacy.md"));
    const [local, synced] = [text.indexOf("## Data Stored"), text.indexOf("in `chrome.storage.sync`:")];
    assert.match(text.slice(local, synced), /`localStorage`.{0,120}quietTabTheme/);
    assert.match(text.slice(synced, text.indexOf("## Background Activity")), /quietTabTheme/);
  });

  it("store/privacy-disclosure.md names both places in the storage justification", async () => {
    const text = normalize(await readRepoFile("store/privacy-disclosure.md"));
    assert.match(text, /quietTabTheme.{0,30}chrome\.storage\.sync/);
    assert.match(text, /copy of the theme.{0,40}`localStorage`/);
  });
});

describe("the choice of the grid lines is documented (run 83, docs/grid-lines.md, Texts)", () => {
  it("docs/privacy.md names quietTabGridLines in localStorage, not synced", async () => {
    const text = normalize(await readRepoFile("docs/privacy.md"));
    const local = text.slice(text.indexOf("## Data Stored"), text.indexOf("in `chrome.storage.sync`:"));
    assert.match(local, /It also keeps two values in the page's own `localStorage`/);
    assert.match(local, /\(`quietTabGridLines`, saved when you press it\)\. The second one is not synced\./);
  });

  it("store/privacy-disclosure.md names the key in the storage justification, on this device only", async () => {
    const text = normalize(await readRepoFile("store/privacy-disclosure.md"));
    assert.match(text, /grid lines of edit mode on or off \(`quietTabGridLines`\) is kept there too, on this device only\./);
  });
});

describe("the font is documented (run 61, AS-VLG-01, decision 1)", () => {
  it("docs/privacy.md says the font is part of the package and is requested from nowhere", async () => {
    const text = normalize(await readRepoFile("docs/privacy.md"));
    assert.match(text, /font .{0,60}part of the (extension )?package/i);
    assert.match(text, /not requested from anywhere|never requested/i);
  });

  it("README.md names Onest with its licence and the copyright line of OFL.txt, and Lucide with ISC", async () => {
    const text = normalize(await readRepoFile("README.md"));
    assert.match(text, /Onest/);
    assert.match(text, /SIL Open Font License,? (Version )?1\.1/i);
    assert.match(text, /Copyright 2021 The Onest Project Authors \(https:\/\/github\.com\/googlefonts\/onest\)/);
    assert.match(text, /Lucide.{0,60}ISC/);
    assert.match(text, /src\/fonts\//);
    const ofl = normalize(await readRepoFile("src/fonts/OFL.txt"));
    assert.ok(ofl.startsWith("Copyright 2021 The Onest Project Authors (https://github.com/googlefonts/onest)"), "the README copies the line of OFL.txt");
  });
});

describe("the documents name what the manifest asks for (the trust documents of README.md)", () => {
  it("README.md names every permission, and docs/privacy.md every host", async () => {
    const manifest = JSON.parse(await readRepoFile("manifest.json"));
    const readme = await readRepoFile("README.md");
    const privacy = await readRepoFile("docs/privacy.md");
    for (const permission of manifest.permissions) assert.ok(readme.includes(`- \`${permission}\``), permission);
    for (const host of manifest.host_permissions) assert.ok(privacy.includes(new URL(host.replace("*", "")).origin), host);
  });
});
