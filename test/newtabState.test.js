// The ratchet of docs/newtab-state-map.md: no new shared state in src/newtab.js, no new module-level `let` in src/,
// and nothing imports the page script.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { describe, it } from "node:test";
import { MODULE_STATE, SCREENS, STATE, STATE_LIMIT } from "./newtabStateMap.js";
import { importSpecifiers, topLevelBindings } from "./topLevel.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const MAP = "test/newtabStateMap.js";
const SPEC = "docs/newtab-state-map.md";

const source = await read("src/newtab.js");
const { bindings, classes } = topLevelBindings(source);
const onMap = bindings.filter((binding) => binding.kind === "state" || binding.kind === "binding");
const lines = source.split("\n");

const files = (await readdir(new URL("src/", root), { recursive: true }))
  .filter((name) => name.endsWith(".js"))
  .map((name) => `src/${name.replaceAll("\\", "/")}`)
  .sort();
const sources = new Map(await Promise.all(files.map(async (path) => [path, await read(path)])));

const LIMITS = `the numbers of STATE_LIMIT in ${MAP} only go down`;

describe("the top level of src/newtab.js", () => {
  it("declares no class", () => {
    assert.deepEqual(classes.map((c) => `line ${c.line}: ${c.name}`), [], `a class is not declared at the top of src/newtab.js (its static fields would be state): give it a module of its own (${SPEC})`);
  });

  // The second, independent count: a construct that the reader misreads cannot pass in silence.
  it("is read whole: the declarations outside blocks are the lines that begin with let, const or var", () => {
    const byReader = [...new Set(bindings.filter((b) => !b.inBlock).map((b) => b.line))];
    const byColumn = lines.flatMap((line, i) => (/^(let|const|var) /.test(line) ? [i + 1] : []));
    const show = (numbers) => numbers.map((n) => `line ${n}: ${lines[n - 1]}`);
    const onlyReader = show(byReader.filter((n) => !byColumn.includes(n)));
    const onlyColumn = show(byColumn.filter((n) => !byReader.includes(n)));
    assert.deepEqual(
      { onlyReader, onlyColumn },
      { onlyReader: [], onlyColumn: [] },
      `the reader (test/topLevel.js) and the column count disagree. A top-level declaration begins at column 0 and new state does not go into src/newtab.js at all (see ${MAP}); a line of a comment or a template literal must not begin with let, const or var.\n` +
        `Found by the reader only:\n${onlyReader.join("\n") || "(none)"}\nFound by the column only:\n${onlyColumn.join("\n") || "(none)"}`
    );
  });

  it("has no state that is not on the map", () => {
    const rows = new Set(STATE.map((row) => row.name));
    const added = onMap.filter((b) => !rows.has(b.name)).map((b) => `${b.name} (line ${b.line}, ${b.kind})`);
    assert.deepEqual(added, [], `new shared state in src/newtab.js: ${added.join(", ")}. Do not add it to ${MAP}: put it into the module of its screen, inside the factory it exports (${SPEC}, "Rules of a screen module"); ${LIMITS}`);
  });

  it("declares each name of the map once", () => {
    const seen = new Set();
    const twice = onMap.filter((b) => seen.size === seen.add(b.name).size).map((b) => `${b.name} (line ${b.line})`);
    assert.deepEqual(twice, [], `a second top-level binding hides behind a row of ${MAP}: ${twice.join(", ")}. Put the new state into the module of its screen`);
  });

  it("has a binding of the right kind for every row of the map", () => {
    const kinds = new Map(onMap.map((b) => [b.name, b.kind]));
    const stale = STATE.filter((row) => kinds.get(row.name) !== row.kind).map((row) =>
      kinds.has(row.name) ? `${row.name}: the row says ${row.kind}, the file has ${kinds.get(row.name)}` : `${row.name}: no such ${row.kind} binding in the file`
    );
    assert.deepEqual(stale, [], `stale rows in ${MAP}:\n${stale.join("\n")}\nRemove or correct the row in the same diff as the code, and lower STATE_LIMIT for a removed one`);
  });
});

describe("the map", () => {
  it("names only the screens of SCREENS", () => {
    const screens = new Set(SCREENS.map((screen) => screen.name));
    const unknown = STATE.filter((row) => !screens.has(row.owner)).map((row) => `${row.name}: ${row.owner}`);
    assert.deepEqual(unknown, [], `rows of ${MAP} with an owner that is not in SCREENS: ${unknown.join(", ")}`);
  });

  it("gives every screen at least one row", () => {
    const owners = new Set(STATE.map((row) => row.owner));
    const empty = SCREENS.map((screen) => screen.name).filter((name) => !owners.has(name));
    assert.deepEqual(empty, [], `screens of ${MAP} without a row: ${empty.join(", ")}. A screen that moved out of src/newtab.js leaves SCREENS and the table of ${SPEC} together with this check`);
  });

  it("lists no name twice", () => {
    const seen = new Set();
    const twice = STATE.filter((row) => seen.size === seen.add(row.name).size).map((row) => row.name);
    assert.deepEqual(twice, [], `rows repeated in ${MAP}: ${twice.join(", ")}`);
  });

  it("has only the kinds state and binding", () => {
    const odd = STATE.filter((row) => row.kind !== "state" && row.kind !== "binding").map((row) => `${row.name}: ${row.kind}`);
    assert.deepEqual(odd, [], `rows of ${MAP} with an unknown kind: ${odd.join(", ")}`);
  });

  it("has the limits that count its rows", () => {
    const counted = { state: STATE.filter((row) => row.kind === "state").length, binding: STATE.filter((row) => row.kind === "binding").length };
    assert.deepEqual(STATE_LIMIT, counted, `STATE_LIMIT in ${MAP} is ${JSON.stringify(STATE_LIMIT)}, the rows are ${JSON.stringify(counted)}. Lower the limit with a removed row; ${LIMITS}`);
  });

  it("names the screens of the table of the spec, and no others", async () => {
    const spec = await read(SPEC);
    const start = spec.indexOf("\n## Decisions\n");
    assert.ok(start >= 0, `${SPEC} has the heading "## Decisions"`);
    const decisions = spec.slice(start, spec.indexOf("\n## ", start + 1));
    const table = [...decisions.matchAll(/^\s*\|\s*`(\w+)`\s*\|/gm)].map((m) => m[1]);
    const screens = SCREENS.map((screen) => screen.name);
    assert.deepEqual(
      { notInTheTable: screens.filter((s) => !table.includes(s)), notInScreens: table.filter((s) => !screens.includes(s)) },
      { notInTheTable: [], notInScreens: [] },
      `SCREENS of ${MAP} and the table of decision 1 of ${SPEC} differ: change both together`
    );
  });
});

describe("the modules of src/", () => {
  it("have no more top-level let or var than MODULE_STATE allows, and no row is higher than its file", () => {
    const counts = new Map(files.map((path) => [path, topLevelBindings(sources.get(path)).bindings.filter((b) => b.keyword !== "const").length]));
    const paths = new Set([...files, ...Object.keys(MODULE_STATE)]);
    const wrong = [...paths]
      .filter((path) => (counts.get(path) ?? 0) !== (MODULE_STATE[path] ?? 0))
      .map((path) => `${path}: ${counts.get(path) ?? 0} top-level let or var, MODULE_STATE allows ${MODULE_STATE[path] ?? 0}`);
    assert.deepEqual(wrong, [], `${wrong.join("\n")}\nDo not add module-level state: keep it inside the factory the module exports (${SPEC}, "Rules of a screen module"). The counts of MODULE_STATE in ${MAP} only go down: lower a row with the code`);
  });

  it("do not import the page script", () => {
    // The 44 files of the base: a check that reads less than the tree proves nothing.
    assert.ok(files.length >= 44 && files.includes("src/newtab.js"), `the walk of src/ read only ${files.length} files`);
    const importers = files.filter((path) => importSpecifiers(sources.get(path)).some((specifier) => specifier.endsWith("/newtab.js")));
    assert.deepEqual(importers, [], `these files import newtab.js: ${importers.join(", ")}. A screen gets what it needs of the page through the deps it is created with (${SPEC}, "Rules of a screen module")`);
  });
});
