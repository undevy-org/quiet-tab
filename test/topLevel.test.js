import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { importedPaths, importSpecifiers, topLevelBindings } from "./topLevel.js";

const brief = (source) => topLevelBindings(source).bindings.map(({ name, keyword, kind, inBlock }) => [name, keyword, kind, inBlock]);
const names = (source) => topLevelBindings(source).bindings.map((b) => b.name);

// AS-NSM-02: every one of the seventeen sources is new state (or a class) for the map.
describe("the reader: new state", () => {
  const cases = [
    ["a let at column 0", "let added = 0;", [["added", "let", "state", false]]],
    ["an indented let at the top level", "  let added = 0;", [["added", "let", "state", false]]],
    ["a var", "var added = 0;", [["added", "var", "state", false]]],
    ["a Map", "const added = new Map();", [["added", "const", "binding", false]]],
    ["an array", "const added = [];", [["added", "const", "binding", false]]],
    ["an object", "const added = { n: 0 };", [["added", "const", "binding", false]]],
    ["a node", 'const added = document.createElement("div");', [["added", "const", "binding", false]]],
    ["a called arrow function", "const added = (() => { let n = 0; return () => n++; })();", [["added", "const", "binding", false]]],
    ["two names", "let a = 1, added = 2;", [["a", "let", "state", false], ["added", "let", "state", false]]],
    ["a pattern", "const { added } = someObject;", [["added", "const", "binding", false]]],
    ["a let in an if block", "if (favoritesRoot) {\n  let added = 0;\n}", [["added", "let", "state", true]]],
    ["a let in a bare block", "{\n  let added = 0;\n}", [["added", "let", "state", true]]],
    ["a var in the head of a for", "for (var added = 0; added < 0; added++) {}", [["added", "var", "state", false]]],
    ["a var in the head of a for of", "for (var added of []) {}", [["added", "var", "state", false]]],
    ["a let named of", "let of = 0;", [["of", "let", "state", false]]],
    ["a bare block after a call without a semicolon", "focus()\n{ let added = 0; }", [["added", "let", "state", true]]]
  ];
  for (const [title, source, expected] of cases) {
    it(title, () => assert.deepEqual(brief(source), expected));
  }

  it("an indented let named of, a var and a const with that name", () => {
    assert.deepEqual(names("  let of = 0;\nvar of = 1;"), ["of", "of"]);
    assert.deepEqual(names("const of = new Map();"), ["of"]);
  });

  it("a var in the head of a for in, and in a for inside a block", () => {
    assert.deepEqual(brief("{\n  for (var added in o) {}\n}"), [["added", "var", "state", true]]);
  });

  it("a brace on its own line is still a body for a function and a method", () => {
    const body = "\n{ let inside = 0; }";
    for (const source of [`function f()${body}`, `function* g()${body}`, `x = function ()${body};`, `x = { m()${body} };`, `f({ a: 1, m()${body} });`, `f(class { m()${body} });`, `if (a) x = function named()${body}`]) {
      assert.deepEqual(names(source), [], source);
    }
  });

  it("a brace on its own line after the head of a statement or a call inside a block is a block", () => {
    assert.deepEqual(names("if (a)\n{ let a1; }\nif (b) {\n  c()\n  { let a2; }\n}\nlabel: {\n  c()\n  { let a3; }\n}"), ["a1", "a2", "a3"]);
  });

  it("a class of the top level, with the static field that would be state", () => {
    const read = topLevelBindings("class Added { static items = new Map(); }");
    assert.deepEqual(read.bindings, []);
    assert.deepEqual(read.classes, [{ name: "Added", line: 1, inBlock: false }]);
  });

  it("every name of a pattern", () => {
    assert.deepEqual(names("const { a, b: c, d = 1, ...e, f: { g }, [h]: i } = o; let [j, , k = 2, ...l] = list;"), ["a", "c", "d", "e", "g", "i", "j", "k", "l"]);
  });

  it("a declaration without a semicolon ends at the next line", () => {
    assert.deepEqual(names("let a = 1\nlet b\nconst c = () => {}\nfunction d() {}"), ["a", "b", "c"]);
  });
});

// AS-NSM-03: none of these is a row of the map.
describe("the reader: what is not state", () => {
  const plain = (source) => brief(source).map((row) => row[2]);

  it("a function declaration", () => assert.deepEqual(brief("function added() {}"), []));

  for (const source of [
    "const added = () => 1;",
    "const added = async (a, { b = () => {} } = {}) => a;",
    "const added = function () {};",
    "const added = async function () {};",
    "const added = async x => x;"
  ]) {
    it(`a function: ${source}`, () => assert.deepEqual(plain(source), ["function"]));
  }

  for (const source of ["const ADDED_MS = 300;", 'const ADDED = "a { b";', "const ADDED = `a ( b`;", "const ADDED = -1;"]) {
    it(`a plain value: ${source}`, () => assert.deepEqual(plain(source), ["plain"]));
  }

  it("a value that only begins like a function or a plain value is a binding", () => {
    assert.deepEqual(plain("const a = function () {}(); const b = `a ${c}`; const d = \"a\" + \"b\"; const e = f; const g = -h;"), ["binding", "binding", "binding", "binding", "binding"]);
  });

  it("a let inside a function, an arrow function and a method of an object literal", () => {
    assert.deepEqual(names("function f() { let added = 0; }"), []);
    assert.deepEqual(names("f(() => { let added = 0; });"), []);
    assert.deepEqual(names("f({ m() { let added = 0; }, async [n](a = {}) { let added = 0; } });"), []);
  });

  it("a let inside a function that stands inside a block", () => {
    assert.deepEqual(names("if (a) {\n  b.addEventListener(\"click\", function (event) { let added = 0; });\n}"), []);
  });

  it("the head of a for", () => {
    assert.deepEqual(names("for (const node of list) node.remove();\nfor (let of = 0; of < 1; of++) {}\nfor (let i = 0; i < 2; i++) {}\nfor await (const a of b) {}"), []);
  });

  it("the same text in a comment, a string and a template literal of several lines", () => {
    assert.deepEqual(names('// let added = 0;\n/*\n  let added = 0;\n*/\nf("  let added = 0;");\nf(`\n  let added = 0;\n`);'), []);
  });
});

// AS-NSM-08: constructs that could make the reader lose its depth.
describe("the reader is not fooled", () => {
  const cases = [
    ["a brace in a string, a template literal and a regular expression", 'f("}"); f(`}`); f(/[}]/, /\\//); const x = a / b / c;\nlet after = 1;'],
    ["two slashes in a string and in a regular expression", 'f("// {"); f(/\\/\\/ {/);\nlet after = 1;'],
    ["a nested template", 'f(`${ `${"}"}` }`);\nlet after = 1;'],
    ["a block comment with a declaration", "/* let x; { */\nlet after = 1;"],
    ["a class with a field", "f(class { field = { a: 1 }; });\nlet after = 1;"],
    ["an arrow function with an object literal in parentheses", "f(() => ({ a: 1 }));\nlet after = 1;"],
    ["a label and an object literal at the start of a statement", "label: { break label; }\n({ a: 1 });\nlet after = 1;"],
    ["a regular expression after the head of an if", "if (a) /}/.test(b);\nlet after = 1;"]
  ];
  for (const [title, source] of cases) {
    it(title, () => assert.deepEqual(names(source).filter((name) => name !== "x"), ["after"]));
  }

  it("a number or a string with a comment after it is a plain value, also on the next line", () => {
    const source = 'const WAIT_RING_TURN_MS = 900; // the ring\'s turn, `in ms`\nconst ADDED_EDGE_MARGIN_PX = 8; // it\'s `this`\nconst ENSURE_FAILED_MESSAGE =\n  "Couldn\'t save";';
    assert.deepEqual(brief(source), [
      ["WAIT_RING_TURN_MS", "const", "plain", false],
      ["ADDED_EDGE_MARGIN_PX", "const", "plain", false],
      ["ENSURE_FAILED_MESSAGE", "const", "plain", false]
    ]);
  });

  it("the line of a declaration", () => {
    assert.deepEqual(topLevelBindings("/*\n*/\nf(`\n`);\nlet a;").bindings.map((b) => b.line), [5]);
  });

  it("an unclosed brace throws with the line where the depth last was zero", () => {
    assert.throws(() => topLevelBindings("const a = 1;\nfunction f() {\n  let b;\n"), /line 2/);
  });

  it("a brace too many, an unclosed string, template and comment throw", () => {
    assert.throws(() => topLevelBindings("let a;\n}\n"), /line 2/);
    assert.throws(() => topLevelBindings('let a = "b\n'), /line 1/);
    assert.throws(() => topLevelBindings("let a = `b\n"), /line 1/);
    assert.throws(() => topLevelBindings("/* a\n"), /line 1/);
  });
});

// A decision by the text of a token must also look at its type: a string, a template literal and a property name can
// spell the same characters as an operator or a keyword.
describe("the reader: look-alikes of operators and keywords", () => {
  const nested = "{\n  focus()\n  { let added = 0; }\n}";
  const blocks = [
    ["a property named function", "favoritesRoot.function()\n{ let added = 0; }"],
    ["a property named function behind ?.", "a?.function()\n{ let added = 0; }"],
    ["a string that spells function", '"function"\nfocus()\n{ let added = 0; }'],
    ["a string that spells =", `"="\n${nested}`],
    ["a string that spells (", `"("\n${nested}`],
    ["a template literal that spells =", `x;\n\`=\`\n${nested}`],
    ["a string that spells return", `"return"\n${nested}`],
    ["a property named default", `x.default\n${nested}`],
    ["a property named await", `x.await\n${nested}`]
  ];
  for (const [title, source] of blocks) {
    it(`a block is a block after ${title}`, () => assert.deepEqual(names(source), ["added"]));
  }

  it("a class after a string or a property that spells an operator or a keyword", () => {
    for (const source of ['"="\nclass Added {}', '"("\nclass Added {}', '"new"\nclass Added {}', "x.return\nclass Added {}", "x.new\nclass Added {}"]) {
      assert.deepEqual(topLevelBindings(source).classes.map((c) => c.name), ["Added"], source);
    }
  });

  it("a method whose name is a string that spells a head word keeps its own declarations", () => {
    assert.deepEqual(names('x = { "if"() { let inside; }, "for"(a) { let inside2; } };'), []);
  });

  it("a slash after a keyword that follows a string that spells a dot starts a regular expression", () => {
    assert.deepEqual(names('"."\ntypeof /[{]/;\nlet after = 1;'), ["after"]);
  });

  it("a string that spells in, of or instanceof on a new line begins a new statement", () => {
    for (const word of ["in", "of", "instanceof"]) {
      assert.deepEqual(brief(`const a = 1\n"${word}";`), [["a", "const", "plain", false]], word);
    }
  });

  it("a property named as a keyword declares nothing and opens nothing", () => {
    const source = "x.let\nadded = 1;\nx.const\nb = 1;\nx.var\nc = 1;\nx.class\n{ let d; }\nx.for(e);\nx?.let\nf = 1;\nconst g = x.function\n{ }";
    assert.deepEqual(names(source), ["d", "g"]);
    assert.deepEqual(topLevelBindings(source).classes, []);
  });

  it("no import in a property named import or in two strings in a row", () => {
    assert.deepEqual(importSpecifiers('x.import("./newtab.js");\n"import"\n"./newtab.js";\n"from"\n"./newtab.js";\nx.from\n"./newtab.js";\nf("(", "./newtab.js");'), []);
  });
});

describe("the reader of imports", () => {
  it("static, dynamic and re-export specifiers, not the ones of a comment or a string", () => {
    const source = '// import "./a.js"\nimport "./b.js";\nimport { c } from "./c.js";\nexport * from "./d.js";\nawait import("./e.js");\nf(`${await import(`./g.js`)}`);\nh("import \'./i.js\'");';
    assert.deepEqual(importSpecifiers(source), ["./b.js", "./c.js", "./d.js", "./e.js", "./g.js"]);
  });

  it("the paths of the specifiers have no query and no fragment", () => {
    assert.deepEqual(importedPaths('import "./newtab.js?x";\nawait import("./newtab.js#a");\nimport "../newtab.js?a=1#b";'), ["./newtab.js", "./newtab.js", "../newtab.js"]);
  });
});
