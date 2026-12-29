// Builds quiet-tab-<version>.zip for the Chrome Web Store: manifest.json without the pinned `key`
// (docs/architecture.md, "Extension id"), the PNG icons, rules/, src/ and the two license files. Nothing else is packed.
// Usage: npm run zip   (needs the system `zip`; no third-party dependencies)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PACKED_DIRS = ["icons", "rules", "src"];
// The license of the product and the licenses of the vendored code travel with every copy of it.
export const PACKED_ROOT_FILES = ["LICENSE", "THIRD_PARTY_LICENSES.md"];

// The manifest as it goes into the package: the same object without `key`.
export function storeManifest(manifest) {
  const { key: _key, ...rest } = manifest;
  return rest;
}

// Whether a repository-relative file belongs in the package.
export function isPackedFile(relativePath) {
  if (PACKED_ROOT_FILES.includes(relativePath)) return true;
  const parts = relativePath.split("/");
  if (!PACKED_DIRS.includes(parts[0])) return false;
  if (parts.some((part) => part.startsWith("."))) return false;
  if (parts[0] === "icons") return relativePath.endsWith(".png");
  return true;
}

function listFiles(root, dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const relative = `${dir}/${entry.name}`;
    return entry.isDirectory() ? listFiles(root, relative) : [relative];
  });
}

export function build(root, outDir = root) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const files = [...PACKED_ROOT_FILES, ...PACKED_DIRS.flatMap((dir) => listFiles(root, dir))].filter(isPackedFile).sort();
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "quiet-tab-zip-"));
  try {
    fs.writeFileSync(path.join(stage, "manifest.json"), `${JSON.stringify(storeManifest(manifest), null, 2)}\n`);
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(stage, file)), { recursive: true });
      fs.copyFileSync(path.join(root, file), path.join(stage, file));
    }
    const zipPath = path.resolve(outDir, `quiet-tab-${manifest.version}.zip`);
    fs.rmSync(zipPath, { force: true });
    execFileSync("zip", ["-q", "-X", "-r", zipPath, "manifest.json", ...PACKED_ROOT_FILES, ...PACKED_DIRS], { cwd: stage });
    return { zipPath, files: ["manifest.json", ...files] };
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const { zipPath, files } = build(root);
  console.log(`${path.relative(root, zipPath)}: ${files.length} files, ${fs.statSync(zipPath).size} bytes`);
}
