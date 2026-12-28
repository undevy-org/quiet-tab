// The rules of docs/icons.md that can be checked without a picture.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFile } from "node:fs/promises";
import { ICON_PATHS } from "../src/icons.js";

const FIELD = [2.25, 21.75];
const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

const elements = (markup) => [...markup.matchAll(/<([a-z]+)((?:\s+[a-z-]+="[^"]*")*)\s*\/>/g)].map((m) => ({
  tag: m[1],
  attrs: Object.fromEntries([...m[2].matchAll(/([a-z-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])),
  source: m[0],
}));

// The points a path passes through (not the control points of its curves).
function anchors(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g);
  const points = [];
  let x = 0, y = 0, startX = 0, startY = 0, command = "";
  for (let i = 0; i < tokens.length;) {
    if (/[a-z]/i.test(tokens[i])) command = tokens[i++];
    const lower = command.toLowerCase();
    const relative = command === lower;
    const args = tokens.slice(i, (i += ARGS[lower])).map(Number);
    if (lower === "z") {
      [x, y] = [startX, startY];
      continue;
    }
    if (lower === "h") x = relative ? x + args[0] : args[0];
    else if (lower === "v") y = relative ? y + args[0] : args[0];
    else {
      const [px, py] = args.slice(-2);
      [x, y] = relative ? [x + px, y + py] : [px, py];
    }
    if (lower === "m") {
      [startX, startY] = [x, y];
      command = relative ? "l" : "L";
    }
    points.push([x, y]);
  }
  return points;
}

const inField = (v) => v >= FIELD[0] - 0.001 && v <= FIELD[1] + 0.001;

describe("icon style (docs/icons.md)", () => {
  it("draws every icon with paths and circles only, with no stroke or size of its own", () => {
    for (const [name, markup] of Object.entries(ICON_PATHS)) {
      const found = elements(markup);
      assert.equal(found.map((e) => e.source).join(""), markup, `${name}: only self-closing elements`);
      for (const { tag, attrs } of found) {
        assert.ok(tag === "path" || tag === "circle", `${name}: <${tag}>`);
        const allowed = tag === "path" ? ["d", "fill"] : ["cx", "cy", "r"];
        for (const key of Object.keys(attrs)) assert.ok(allowed.includes(key), `${name}: ${key} on <${tag}>`);
      }
    }
  });

  it("fills nothing but the left half of contrast", () => {
    const filled = Object.keys(ICON_PATHS).filter((name) => ICON_PATHS[name].includes("fill="));
    assert.deepEqual(filled, ["contrast"]);
    assert.match(ICON_PATHS.contrast, /fill="currentColor"/);
  });

  it("writes at most two decimals", () => {
    for (const [name, markup] of Object.entries(ICON_PATHS)) assert.doesNotMatch(markup, /\d*\.\d{3,}/, name);
  });

  it("keeps the centre lines within 2.25..21.75", () => {
    for (const [name, markup] of Object.entries(ICON_PATHS)) {
      for (const { tag, attrs } of elements(markup)) {
        if (tag === "circle") {
          const [cx, cy, r] = ["cx", "cy", "r"].map((k) => Number(attrs[k]));
          assert.ok([cx - r, cx + r, cy - r, cy + r].every(inField), `${name}: circle ${cx} ${cy} ${r}`);
          continue;
        }
        for (const [x, y] of anchors(attrs.d)) assert.ok(inField(x) && inField(y), `${name}: point ${x} ${y}`);
      }
    }
  });

  it("has a current visual guide (rebuild: node scripts/build-icon-guide.mjs)", async () => {
    const html = await readFile(new URL("../docs/icons-guide.html", import.meta.url), "utf8");
    for (const [name, markup] of Object.entries(ICON_PATHS)) assert.ok(html.includes(markup), `the icon ${name}`);
  });
});
