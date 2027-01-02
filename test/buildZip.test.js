import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, isPackedFile, storeManifest } from "../scripts/build-zip.mjs";

const manifest = JSON.parse(fs.readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));

describe("store package", () => {
  it("drops the pinned key and keeps every other manifest field", () => {
    const packed = storeManifest(manifest);
    assert.equal(Object.hasOwn(packed, "key"), false);
    assert.deepEqual({ ...packed, key: manifest.key }, manifest);
    assert.equal(typeof manifest.key, "string");
  });

  it("packs src, rules and the PNG icons only", () => {
    assert.equal(isPackedFile("src/newtab.js"), true);
    assert.equal(isPackedFile("rules/nominatim-user-agent.json"), true);
    assert.equal(isPackedFile("icons/icon128.png"), true);
    assert.equal(isPackedFile("LICENSE"), true);
    assert.equal(isPackedFile("THIRD_PARTY_LICENSES.md"), true);
    assert.equal(isPackedFile("icons/icon.svg"), false);
    assert.equal(isPackedFile("src/.DS_Store"), false);
    assert.equal(isPackedFile("test/buildZip.test.js"), false);
    assert.equal(isPackedFile("docs/privacy.md"), false);
    assert.equal(isPackedFile("_metadata/generated_indexed_rulesets/_ruleset1"), false);
  });

  it("every file the manifest names is packed", () => {
    const named = [...Object.values(manifest.icons), manifest.chrome_url_overrides.newtab,
      ...manifest.declarative_net_request.rule_resources.map((rule) => rule.path)];
    for (const file of named) assert.equal(isPackedFile(file), true, file);
  });

  it("packs the four Onest files and the OFL text, and the package stays within its weight (AS-VLG-01)", () => {
    for (const file of ["onest-latin", "onest-latin-ext", "onest-cyrillic", "onest-cyrillic-ext"]) assert.equal(isPackedFile(`src/fonts/${file}.woff2`), true, file);
    assert.equal(isPackedFile("src/fonts/OFL.txt"), true);
    const bytes = { "onest-latin": 33808, "onest-latin-ext": 28428, "onest-cyrillic": 15828, "onest-cyrillic-ext": 10504 };
    for (const [file, size] of Object.entries(bytes)) assert.equal(fs.statSync(new URL(`../src/fonts/${file}.woff2`, import.meta.url)).size, size, file);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "quiet-tab-zip-test-"));
    try {
      const { zipPath, files } = build(fileURLToPath(new URL("..", import.meta.url)), dir);
      assert.equal(files.length, 71, "39 files before the font, plus five, plus onboardingSync.js, plus theme.js and themeBoot.js, plus sizeForAll.js, plus iconPicture.js and iconPictureStore.js, plus gridFile.js, plus colorValue.js, plus windowShell.js and windows.css, plus bookmarksFile.js, plus cityPicker.js, plus linkDraft.js, plus linkWindow.js, plus confirmWindows.js, plus weatherWindow.js, plus gridPreview.js, plus LICENSE and THIRD_PARTY_LICENSES.md, plus weatherScreen.js, plus firstRunScreen.js, plus settingsScreen.js, plus windowsScreen.js, plus gridActionsScreen.js");
      assert.ok(fs.statSync(zipPath).size <= 400000, `the zip is ${fs.statSync(zipPath).size} bytes`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("manifest and package.json agree on version and description", () => {
    assert.equal(pkg.version, manifest.version);
    assert.equal(pkg.description, manifest.description);
    assert.ok(manifest.description.length <= 132);
  });
});
