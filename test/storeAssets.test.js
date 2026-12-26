// Run 79 (docs/app-icon.md, AS-ICN-01, AS-ICN-05, AS-ICN-06): the icon and the promo tiles are the files Kier approved, byte
// for byte, and every picture has the size and the color type that the store asks for. Only the first part is about bytes: the
// six pictures are taken from the running extension, and a person approves them.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url));

const APPROVED = {
  "icons/icon16.png": "bb4b7b4ab6e371a49ed56996ffa97bc7818bcafbcf4516ca64dbe1d568eb6125",
  "icons/icon32.png": "b967187d303674ba9036faf3d678cade2da0e2e0807ed559748aaecfe07cdef6",
  "icons/icon48.png": "500f93c5cd38d5c25162ca52b426697736dbf8da930dc1a085a4547fd6484b02",
  "icons/icon128.png": "78e8b77e0490eccb8349f3eae606b4e858835d9cb10af792c91c1ec4f727066d",
  "icons/icon.svg": "5165b1eb72ec4c2f6be48b4fb3babd44a61d4b10d911a8542b0107e82037e37f",
  "store/promo/promo-marquee-1400x560.png": "9f06a670414c02110d23dff006434584e4b7393ce4f17250c19e2a7e0e1e9ca2",
  "store/promo/promo-small-440x280.png": "a2532c4783a304c7b0a5380411419ebbf1323e4af6b0d323f92021d7dfdd6143"
};

const PICTURES = {
  "store/promo/promo-marquee-1400x560.png": [1400, 560],
  "store/promo/promo-small-440x280.png": [440, 280],
  "store/screenshots/1-grid-light.png": [1280, 800],
  "store/screenshots/2-grid-dark.png": [1280, 800],
  "store/screenshots/3-edit-link.png": [1280, 800],
  "store/screenshots/4-first-run.png": [1280, 800],
  "docs/screenshot.png": [2560, 1600],
  "docs/screenshot-dark.png": [2560, 1600]
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const COLOR_TYPE_RGB = 2;

// Transparency can come from the color type or from a tRNS chunk, so the names of all chunks are read, not only the header.
function pngHeader(bytes, file) {
  assert.ok(bytes.subarray(0, 8).equals(PNG_SIGNATURE), `${file} is a PNG`);
  const chunks = [];
  for (let at = 8; at + 8 <= bytes.length; at += 12 + bytes.readUInt32BE(at)) chunks.push(bytes.toString("latin1", at + 4, at + 8));
  assert.ok(chunks.includes("IDAT") && chunks.at(-1) === "IEND", `${file} is whole`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), depth: bytes[24], colorType: bytes[25], tRNS: chunks.includes("tRNS") };
}

describe("the approved icon and promo tiles", () => {
  for (const [file, hash] of Object.entries(APPROVED)) {
    it(`${file} is the approved file`, async () => {
      assert.equal(crypto.createHash("sha256").update(await read(file)).digest("hex"), hash);
    });
  }
});

describe("the pictures of the store and the README", () => {
  for (const [file, [width, height]] of Object.entries(PICTURES)) {
    it(`${file} is ${width}x${height}, 8-bit RGB with no transparency`, async () => {
      assert.deepEqual(pngHeader(await read(file), file), { width, height, depth: 8, colorType: COLOR_TYPE_RGB, tRNS: false });
    });
  }
});
