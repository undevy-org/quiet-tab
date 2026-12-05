import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { isPackedFile, storeManifest } from "../scripts/build-zip.mjs";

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

  it("manifest and package.json agree on version and description", () => {
    assert.equal(pkg.version, manifest.version);
    assert.equal(pkg.description, manifest.description);
    assert.ok(manifest.description.length <= 132);
  });
});
