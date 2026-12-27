import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { describe, it } from "node:test";

// Run 61 (docs/visual-language-font-glow.md decision 6, Rulings 12 and 13, AS-VLG-20): the sheets other than design-tokens.css
// set no colour, radius, shadow, font family or icon stroke of their own. Every such value is a token, or one reviewed row of the
// allowlist below. A new sheet is covered by the glob; a pin ties the list of sheets to the <link>s of newtab.html.

const SRC = new URL("../src/", import.meta.url);

// ---------------------------------------------------------------------------------------------------------------------------
// The scanner

// Comments out; every url(...) replaced by url() (its target is kept apart: a data URI holds `;`, `{` and `%23` that are not CSS declarations).
function prepare(css) {
  const targets = [];
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const text = noComments.replace(/url\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^)]*))\s*\)/gi, (_all, dq, sq, bare) => {
    targets.push(String(dq ?? sq ?? bare ?? "").trim());
    return "url()";
  });
  // an @import with its address as a string (the url() form is caught above)
  for (const m of text.matchAll(/@import\s+(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/gi)) targets.push((m[1] ?? m[2]).trim());
  return { text, targets };
}

// Walks blocks and declarations. Returns { declarations: [{ selector, property, value }], atRules: [prelude] }.
// `selector` is the prelude of the innermost block (whitespace collapsed), so a keyframe step reads "0%, 60%".
function parse(text) {
  const declarations = [];
  const atRules = [];
  const stack = [];
  let buffer = "";
  let parens = 0;
  let quote = "";
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const flush = () => {
    const piece = buffer;
    buffer = "";
    const colon = piece.indexOf(":");
    if (stack.length === 0 || colon < 0 || !piece.trim()) return;
    const property = piece.slice(0, colon).trim();
    const value = norm(piece.slice(colon + 1).replace(/!\s*important\s*$/i, ""));
    declarations.push({ selector: stack[stack.length - 1], property: property.startsWith("--") ? property : property.toLowerCase(), value });
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      buffer += ch;
      // a backslash escapes the next character, so `"\""` is one string and does not swallow the rest of the sheet
      if (ch === "\\" && i + 1 < text.length) { i += 1; buffer += text[i]; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; buffer += ch; continue; }
    if (ch === "(") parens += 1;
    if (ch === ")") parens = Math.max(0, parens - 1);
    if (parens === 0 && ch === "{") {
      const prelude = norm(buffer);
      buffer = "";
      if (prelude.startsWith("@")) atRules.push(prelude);
      stack.push(prelude);
    } else if (parens === 0 && ch === "}") {
      flush();
      stack.pop();
    } else if (parens === 0 && ch === ";") {
      flush();
    } else {
      buffer += ch;
    }
  }
  // depth, openQuote and openParens must all be empty at the end of a sheet: a parse that stops inside a string or a block has skipped the rest silently
  return { declarations, atRules, depth: stack.length, openQuote: quote, openParens: parens };
}

// The contents of the balanced parentheses that open at text[open] (the "(" itself), and the index of the closing one.
function balanced(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === "(") depth += 1;
    else if (text[i] === ")") {
      depth -= 1;
      if (depth === 0) return { inner: text.slice(open + 1, i), end: i };
    }
  }
  return { inner: text.slice(open + 1), end: text.length };
}

// Top-level pieces of a value: split on whitespace, or on commas, outside parentheses.
function topLevel(value, separator) {
  const out = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    const isSeparator = depth === 0 && (separator === "," ? ch === "," : /\s/.test(ch));
    if (isSeparator) {
      if (current) out.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current) out.push(current);
  return out.map((s) => s.trim()).filter(Boolean);
}

const blankStrings = (value) => value.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');

// ---- colour ----
const NAMED_COLOURS = new Set(("aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral " +
  "cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon " +
  "darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia " +
  "gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral " +
  "lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime " +
  "limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred " +
  "midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip " +
  "peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray " +
  "slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen").split(" "));
const COLOUR_FUNCTIONS = ["rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color-mix", "color"];
// Named colours are read in EVERY property (tap highlight, stop-color, flood-color, ... as well), except where a word of the value is a name, not a colour.
const NAMED_SKIP = /^(?:font|font-family|animation|animation-name|grid-area|grid-template-areas|view-transition-name|counter-reset|counter-increment|counter-set|will-change|container|container-name)$/;
// Properties and custom properties whose var() fallbacks are read (a colour, a shadow, or anything a custom property can hold).
const COLOUR_PROPERTY = /^(?:--.*|color|background(?:-color|-image)?|border(?:-[a-z]+)*|outline(?:-color)?|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration(?:-color)?|column-rule(?:-color)?|scrollbar-color|text-emphasis(?:-color)?|-webkit-text-fill-color|-webkit-text-stroke(?:-color)?)$/;
const COLOUR_WORD = /^(?:\d+(?:\.\d+)?%|in|transparent|currentcolor|VAR|NESTED|none|from|shorter|longer|increasing|decreasing|hue|srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz|xyz-d50|xyz-d65|lab|lch|oklab|oklch|hsl|hwb|rgb)$/i;

// The colour functions of a value, with their arguments and whether the arguments are tokens only.
function colourCalls(text) {
  const calls = [];
  for (const m of text.matchAll(/(?<![\w-])([a-z][a-z-]*)\(/gi)) {
    const name = m[1].toLowerCase();
    if (!COLOUR_FUNCTIONS.includes(name)) continue;
    const open = m.index + m[0].length - 1;
    const { inner, end } = balanced(text, open);
    // var(...) groups collapse to VAR; a nested colour function is read on its own turn of this loop, so it collapses too.
    let flat = inner;
    for (;;) {
      const next = flat.match(/(?<![\w-])(?:var|[a-z][a-z-]*)\(/i);
      if (!next) break;
      const nested = balanced(flat, next.index + next[0].length - 1);
      const nestedName = next[0].slice(0, -1).toLowerCase();
      // any other function (calc, min, ...) is a literal computation, so it stays unreadable
      const word = nestedName === "var" ? "VAR" : COLOUR_FUNCTIONS.includes(nestedName) ? "NESTED" : "CALC";
      flat = flat.slice(0, next.index) + word + flat.slice(nested.end + 1);
    }
    const words = flat.split(/[\s,/]+/).filter(Boolean);
    const hasVar = words.includes("VAR");
    const allowed = words.every((w) => COLOUR_WORD.test(w));
    // A channel function (rgb, hsl, ...) must take at least one channel from a token; color-mix may mix tokens and `transparent` alone.
    const ok = allowed && (name === "color-mix" ? hasVar || words.includes("NESTED") || words.includes("transparent") : hasVar);
    calls.push({ name, inner, start: m.index, end, ok });
  }
  return calls;
}

// Returns the fragments of a value that are a literal colour.
function colourProblems(property, value) {
  const problems = [];
  const text = blankStrings(value);
  for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) problems.push(m[0]);
  for (const call of colourCalls(text)) if (!call.ok) problems.push(`${call.name}(${call.inner})`);
  if (!NAMED_SKIP.test(property)) {
    const plain = text.replace(/(?<![\w-])var\(/gi, "(");
    let rest = plain;
    for (;;) {
      const open = rest.indexOf("(");
      if (open < 0) break;
      // keep the arguments of other functions (a gradient holds colours); only drop var(...) groups, which were turned into bare parentheses above
      const before = rest.slice(0, open);
      const isBare = !/[\w-]$/.test(before);
      if (isBare) {
        const { end } = balanced(rest, open);
        rest = before + " " + rest.slice(end + 1);
      } else {
        rest = before + " " + rest.slice(open + 1);
      }
    }
    for (const word of rest.match(/[a-zA-Z][a-zA-Z-]*/g) ?? []) {
      if (NAMED_COLOURS.has(word.toLowerCase())) problems.push(word);
    }
  }
  return problems;
}

// ---- var() fallbacks ----
// var(--x, red) smuggles a literal behind a token. The fallback of a var() must be a bare var(--...) or a keyword. A var() inside a colour function that is already a violation is left to that violation.
function fallbackProblems(property, value) {
  if (!COLOUR_PROPERTY.test(property) || RADIUS_PROPERTY.test(property)) return []; // a radius with a fallback is a radius violation already
  let text = blankStrings(value);
  for (const call of colourCalls(text).filter((c) => !c.ok)) text = text.slice(0, call.start) + " ".repeat(call.end - call.start + 1) + text.slice(call.end + 1);
  const problems = [];
  for (const m of text.matchAll(/(?<![\w-])var\(/gi)) {
    const { inner } = balanced(text, m.index + m[0].length - 1);
    const comma = topLevel(inner, ",");
    if (comma.length < 2 && !inner.includes(",")) continue;
    const fallback = inner.slice(inner.indexOf(",") + 1).trim();
    if (!/^(?:var\(--[\w-]+\)|currentcolor|transparent|inherit|initial|unset|none)$/i.test(fallback)) problems.push(`var(${inner})`);
  }
  return problems;
}

// ---- radius ----
const RADIUS_PROPERTY = /^(?:border-radius|border-(?:top|bottom)-(?:left|right)-radius|border-(?:start|end)-(?:start|end)-radius|corner-[a-z-]*radius)$/;
function radiusProblems(value) {
  const problems = [];
  for (const piece of value.split("/").flatMap((half) => topLevel(half, " "))) {
    if (/^(?:0|50%|inherit|initial|unset|revert|revert-layer)$/i.test(piece)) continue;
    if (/^var\(--radius-[\w-]+\)$/.test(piece)) continue;
    if (/^calc\(/i.test(piece) && /var\(--radius-[\w-]+\)/.test(piece) && !/[a-z]/i.test(piece.replace(/calc|var\(--radius-[\w-]+\)|\d(?:px|rem|em)/gi, ""))) continue;
    problems.push(piece);
  }
  return problems;
}

// ---- shadow ----
const LENGTH = /^[+-]?(?:\d*\.\d+|\d+)(?:[a-z]+)?$/i;
function shadowProblems(property, value) {
  if (/^(?:none|inherit|initial|unset|revert|revert-layer)$/i.test(value)) return [];
  const problems = [];
  const isLength = (p) => LENGTH.test(p) || /^calc\(/i.test(p);
  for (const layer of topLevel(value, ",")) {
    if (/^var\(--shadow-[\w-]+\)$/.test(layer)) continue;
    const parts = topLevel(layer, " ").filter((p) => p.toLowerCase() !== "inset");
    // the colour is the last part, or the first when the last is a length; a var() that is not the colour is a length slot (x, y, blur, spread)
    if (parts.length && !isLength(parts[parts.length - 1])) parts.pop();
    else if (parts.length && !isLength(parts[0])) parts.shift();
    const blur = parts[2];
    // a blur above 0, a calc() blur (unreadable) or a var() blur that is not a --shadow-* token must come from a token
    if (blur !== undefined && (/^calc\(/i.test(blur) || (/^var\(/i.test(blur) ? !/^var\(--shadow-[\w-]+\)$/.test(blur) : parseFloat(blur) !== 0))) problems.push(layer);
  }
  return problems;
}

// ---- font ----
function fontProblems(property, value) {
  if (property === "font-family") return value === "var(--font-family)" || value === "inherit" ? [] : [value];
  if (property === "font") {
    if (value === "inherit") return [];
    return topLevel(value, " ").filter((p) => !(p === "/" || /^var\(--[\w-]+\)$/.test(p)));
  }
  return [];
}

// ---- icon stroke ----
const strokeProblems = (value) => (value === "var(--icon-stroke)" || value === "var(--icon-stroke-lg)" ? [] : [value]);

// All violations of one sheet: { file, selector, property, value, kind }.
function scan(file, css) {
  const { text, targets } = prepare(css);
  const { declarations, atRules } = parse(text);
  const out = [];
  const add = (selector, property, value, kind) => out.push({ file, selector, property, value, kind });
  for (const rule of atRules) if (/^@font-face\b/i.test(rule)) add(rule, "@font-face", "", "font");
  for (const target of targets) if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(target) || /^https?:/i.test(target)) add("url()", "url", target, "url");
  for (const d of declarations) {
    for (const bad of colourProblems(d.property, d.value)) add(d.selector, d.property, bad, "colour");
    for (const bad of fallbackProblems(d.property, d.value)) add(d.selector, d.property, bad, "fallback");
    // a custom property named like one of the tokens would feed var(--radius-x) and the like through the checks below
    if (/^--(?:radius-|shadow-|font-family|icon-stroke)/.test(d.property)) add(d.selector, d.property, d.value, "token-decl");
    if (RADIUS_PROPERTY.test(d.property)) for (const bad of radiusProblems(d.value)) add(d.selector, d.property, bad, "radius");
    if (d.property === "box-shadow" || d.property === "text-shadow") for (const bad of shadowProblems(d.property, d.value)) add(d.selector, d.property, bad, "shadow");
    if (/^(?:-webkit-)?(?:backdrop-)?filter$/.test(d.property) && /drop-shadow\(/i.test(d.value)) add(d.selector, d.property, d.value, "shadow");
    if (d.property === "font-family" || d.property === "font") for (const bad of fontProblems(d.property, d.value)) add(d.selector, d.property, bad, "font");
    if (d.property === "stroke-width") for (const bad of strokeProblems(d.value)) add(d.selector, d.property, bad, "stroke");
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------
// The allowlist: one reviewed row per exception (Ruling 12). A new row is a change of the pinned count below, in the same diff.

const PINNED_ROWS = 8;
const ALLOWLIST = [
  {
    file: "newtab.css", selector: ".favorite-tile", property: "--letter-circle", valueContains: "hsl(var(--chip-hue",
    reason: "A computed colour: the hue and the shares come from tokens, the product of a stored number and a token has no literal."
  },
  {
    file: "newtab.css", selector: '.favorite-tile[data-fill="color"]', property: "--tile-fill", valueContains: "hsl(var(--tile-hue",
    reason: "A computed colour: the hue and the shares come from tokens, the product of a stored number and a token has no literal."
  },
  {
    file: "newtab.css", selector: ".link-dot", property: "background", valueContains: "hsl(var(--tile-hue",
    reason: "The circle before the colour of a link (docs/link-window.md): the fill of its tile, by the formula of the row above."
  },
  {
    file: "controls.css", selector: ".color-preview__theme", property: "background", valueContains: "hsl(var(--tile-hue",
    reason: "The fill of a tile in one named theme (docs/manual-color.md decision 6): the formula of the row above with the tokens of the band."
  },
  {
    file: "controls.css", selector: ".segmented__glyph", property: "border-radius", valueContains: "2.5px",
    reason: "The corner of a 14 px CSS-drawn glyph of a segmented option, tied to that fixed shape and not to a role; not an icon of the set."
  },
  {
    file: "surfaces.css", selector: ".onboarding-wizard__starter-icon", property: "border-radius", valueContains: "4px",
    reason: "The corner of the fixed 22 px starter icon of the first-run wizard, tied to that size and not to a role."
  },
  {
    file: "surfaces.css", selector: ".onboarding-wizard__starter-check", property: "border-radius", valueContains: "6px",
    reason: "The corner of the fixed 20 px check box of a starter row of the first-run wizard, tied to that size and not to a role."
  },
  {
    file: "surfaces.css", selector: ".folder-row__box", property: "border-radius", valueContains: "6px",
    reason: "The corner of the fixed 20 px check box of a folder of a bookmarks file (docs/bookmarks-import.md): the box of the row above."
  }
];

// ---------------------------------------------------------------------------------------------------------------------------
// The sample table: each form of decision 6, accepted and rejected, for the five properties.

const SAMPLES = [
  // colour: accepted
  ["var() colour", ".a { color: var(--color-text); }", []],
  ["color-mix of tokens and transparent", ".a { background: color-mix(in srgb, var(--primary) 8%, transparent); }", []],
  ["colour function with a token channel", ".a { background: hsl(var(--hue) 40% 50%); }", []],
  ["transparent, currentColor, inherit", ".a { border-color: transparent; outline-color: currentColor; color: inherit; }", []],
  ["a system colour in forced colors", ".a { outline: 2px solid CanvasText; border-color: ButtonBorder; background: Canvas; }", []],
  ["a hex colour inside a comment", "/* .a { color: #fff; } */ .b { color: var(--x); }", []],
  ["a hex colour inside a string", '.a::before { content: "#fff red"; }', []],
  ["a colour inside a url()", '.a { background-image: url("data:image/svg+xml,%3Csvg fill=\'%23fff\'/%3E"); }', []],
  ["an animation named like a colour part", ".a { animation: tile-added 2s linear; }", []],
  // colour: rejected
  ["#rgb", ".a { color: #fff; }", ["colour"]],
  ["#rrggbb", ".a { background: #15130f; }", ["colour"]],
  ["#rrggbbaa", ".a { border-color: #15130fcc; }", ["colour"]],
  ["rgb() with literal channels", ".a { color: rgb(0 0 0); }", ["colour"]],
  ["rgba() with literal channels", ".a { color: rgba(0, 0, 0, 0.5); }", ["colour"]],
  ["hsl() with literal channels", ".a { color: hsl(10 20% 30%); }", ["colour"]],
  ["hsl() with a calc channel", ".a { color: hsl(var(--h) calc(var(--s) * 100%) 50%); }", ["colour"]],
  ["hwb, lab, lch, oklab, oklch, color() literals", ".a { color: hwb(10 0% 0%); border-color: lab(50 10 10); background: lch(50 10 10); fill: oklab(0.5 0.1 0.1); stroke: oklch(0.5 0.1 10); outline-color: color(srgb 1 0 0); }", ["colour", "colour", "colour", "colour", "colour", "colour"]],
  ["a named colour", ".a { color: red; }", ["colour"]],
  ["a named colour in a border", ".a { border: 1px solid navy; }", ["colour"]],
  ["a named colour in a gradient", ".a { background-image: linear-gradient(to right, gold, var(--x)); }", ["colour"]],
  ["color-mix with a named colour", ".a { color: color-mix(in srgb, red 50%, var(--x)); }", ["colour", "colour"]],
  ["a literal colour in a shadow layer", ".a { box-shadow: 0 0 0 2px rgb(0 0 0 / 5%); }", ["colour"]],
  ["a literal colour in a custom property", ".a { --mine: #abc; }", ["colour"]],
  ["a literal colour in a keyframe step", "@keyframes k { 0% { box-shadow: 0 0 0 3px #fff; } }", ["colour"]],
  ["an uppercase hex and a mixed-case function", ".a { color: #FFF; background: RGB(1 2 3); }", ["colour", "colour"]],
  ["a literal colour after !important", ".a { color: #fff !important; }", ["colour"]],
  ["a literal colour in the last declaration without a semicolon", ".a { color: #fff }", ["colour"]],

  // radius: accepted
  ["a radius token", ".a { border-radius: var(--radius-tile); }", []],
  ["0 and 50%", ".a { border-radius: 0; } .b { border-radius: 50%; }", []],
  ["inherit", ".a { border-radius: inherit; }", []],
  ["calc of a radius token and a length", ".a { border-radius: calc(var(--radius-tile) + 1px); }", []],
  ["a corner longhand with a token", ".a { border-top-left-radius: var(--radius-modal); }", []],
  ["a two-value radius of tokens", ".a { border-radius: var(--radius-tile) 0; }", []],
  // radius: rejected
  ["a px radius", ".a { border-radius: 11px; }", ["radius"]],
  ["a pill written out", ".a { border-radius: 999px; }", ["radius"]],
  ["a rem radius", ".a { border-radius: 0.5rem; }", ["radius"]],
  ["a corner longhand with a px", ".a { border-bottom-right-radius: 4px; }", ["radius"]],
  ["a logical corner with a px", ".a { border-start-start-radius: 4px; }", ["radius"]],
  ["a corner-*-radius with a px", ".a { corner-top-left-radius: 4px; }", ["radius"]],
  ["a token with a literal fallback", ".a { border-radius: var(--x, 4px); }", ["radius"]],
  ["a calc of lengths only", ".a { border-radius: calc(4px + 2px); }", ["radius"]],
  ["one literal among tokens", ".a { border-radius: var(--radius-tile) 3px; }", ["radius"]],
  ["a percentage other than 50%", ".a { border-radius: 30%; }", ["radius"]],

  // shadow: accepted
  ["none", ".a { box-shadow: none; }", []],
  ["a shadow token", ".a { box-shadow: var(--shadow-popover); }", []],
  ["a ring with blur 0 and a token colour", ".a { box-shadow: 0 0 0 2px var(--focus-overlay-ring); }", []],
  ["an inset ring and a list of tokens", ".a { box-shadow: inset 0 0 0 1px var(--x), var(--shadow-tile-near), var(--shadow-tile-far), 0 0 0 3px var(--focus-ring); }", []],
  ["a ring with a zero length in px", ".a { text-shadow: 0 0 0px var(--x); }", []],
  ["a drop-shadow in a comment", "/* .a { filter: drop-shadow(0 1px 2px var(--x)); } */ .b { filter: grayscale(1); }", []],
  // shadow: rejected
  ["a blur with a token colour", ".a { box-shadow: 0 4px 12px var(--x); }", ["shadow"]],
  ["a blur with a literal colour (colour and shadow)", ".a { box-shadow: 0 4px 12px rgb(0 0 0 / 5%); }", ["colour", "shadow"]],
  ["a blur in a list of rings", ".a { box-shadow: 0 0 0 2px var(--x), 0 6px 18px var(--y); }", ["shadow"]],
  ["a fractional blur", ".a { box-shadow: 0 0 .5px var(--x); }", ["shadow"]],
  ["a text-shadow with a blur", ".a { text-shadow: 0 1px 2px var(--x); }", ["shadow"]],
  ["a calc blur", ".a { box-shadow: 0 0 calc(1px + 1px) var(--x); }", ["shadow"]],
  ["a drop-shadow filter", ".a { filter: drop-shadow(0 1px 2px var(--x)); }", ["shadow"]],
  ["a backdrop drop-shadow", ".a { backdrop-filter: blur(2px) drop-shadow(0 1px var(--x)); }", ["shadow"]],

  // font: accepted
  ["the family token", ".a { font-family: var(--font-family); }", []],
  ["inherit family", ".a { font-family: inherit; }", []],
  ["the font shorthand inherit", ".a { font: inherit; }", []],
  ["a font shorthand built from tokens", ".a { font: var(--font-weight-control) var(--font-size-md) / var(--line-height-body) var(--font-family); }", []],
  // font: rejected
  ["a second family", ".a { font-family: serif; }", ["font"]],
  ["a family list", '.a { font-family: "Helvetica Neue", Arial, sans-serif; }', ["font"]],
  ["the token with a fallback", ".a { font-family: var(--font-family), serif; }", ["font"]],
  ["a font shorthand with a literal", ".a { font: 600 15px/1.2 var(--font-family); }", ["font", "font"]],
  ["an @font-face in a sheet", "@font-face { font-family: X; src: url(x.woff2); }", ["font", "font"]],
  ["an uppercase property name", ".a { FONT-FAMILY: serif; }", ["font"]],

  // icon stroke: accepted
  ["the stroke token", ".a { stroke-width: var(--icon-stroke); }", []],
  ["the large stroke token", ".a { stroke-width: var(--icon-stroke-lg); }", []],
  // icon stroke: rejected
  ["a literal stroke", ".a { stroke-width: 3; }", ["stroke"]],
  ["a literal stroke with a unit", ".a { stroke-width: 1.5px; }", ["stroke"]],
  ["another token", ".a { stroke-width: var(--x); }", ["stroke"]],

  // review round: holes of the first scanner
  ["an escaped quote does not hide the rest of the sheet", '.a::before { content: "\\""; } .b { color: #fff; }', ["colour"]],
  ["an escaped quote with a clean rest of the sheet", '.a::before { content: "\\""; } .b { color: var(--x); }', []],
  ["a token-named custom property: a radius", ".a { --radius-x: 7px; }", ["token-decl"]],
  ["a token-named custom property: a shadow", ".a { --shadow-x: 0 4px 12px var(--y); }", ["token-decl"]],
  ["a token-named custom property: the family", ".a { --font-family: serif; }", ["token-decl"]],
  ["a token-named custom property: the stroke", ".a { --icon-stroke: 3; }", ["token-decl"]],
  ["a token-named custom property: the large stroke", ".a { --icon-stroke-lg: 3; }", ["token-decl"]],
  ["custom properties of the sheets that are no token of the five", ".a { --glyph-short: 5px; --tile-remove-offset: 6px; --letter-circle: var(--letter-fill); }", []],
  ["a var() with a colour fallback", ".a { color: var(--x, red); }", ["fallback"]],
  ["a var() with a hex fallback (colour and fallback)", ".a { color: var(--x, #fff); }", ["colour", "fallback"]],
  ["a shadow token with a literal fallback", ".a { box-shadow: var(--shadow-x, 0 4px 12px black); }", ["fallback"]],
  ["a var() with a fallback in a color-mix", ".a { color: color-mix(in srgb, var(--x, red) 50%, transparent); }", ["fallback"]],
  ["a var() with a keyword fallback", ".a { outline: 2px dashed var(--edit-outline, currentColor); }", []],
  ["a var() with a var() fallback", ".a { background: var(--letter-circle, var(--letter-fill)); }", []],
  ["a tap highlight colour", ".a { -webkit-tap-highlight-color: red; }", ["colour"]],
  ["a stop colour", ".a { stop-color: red; }", ["colour"]],
  ["a flood colour", ".a { flood-color: red; }", ["colour"]],
  ["a lighting colour", ".a { lighting-color: red; }", ["colour"]],
  ["a named colour as the name of an animation is not a colour", ".a { animation-name: gold; }", []],
  ["property names that hold a colour word are not colours", ".a { transition: outline-color 160ms ease; white-space: nowrap; }", []],
  ["a var() offset shifts no slot: the blur is the third", ".a { box-shadow: 0 var(--y) 12px var(--c); }", ["shadow"]],
  ["a var() blur", ".a { box-shadow: 0 0 var(--b) var(--c); }", ["shadow"]],
  ["a var() width of a ring", ".a { box-shadow: 0 0 0 var(--w) var(--c); }", []],
  ["an inset ring with a var() width", ".a { box-shadow: inset 0 0 0 var(--w) var(--c); }", []],
  ["a colour first and a ring", ".a { box-shadow: var(--c) 0 0 0 2px; }", []],
  ["a blur from a shadow token", ".a { box-shadow: 0 0 var(--shadow-blur) var(--c); }", []],
  ["an @import with a remote address in a string", '@import "https://example.com/a.css"; .a { color: var(--x); }', ["url"]],
  ["an @import with a remote url()", "@import url(https://example.com/a.css);", ["url"]],
  ["an @import of a package file", '@import "./local.css";', []],

  // remote addresses
  ["a package file", ".a { background: url(./x.png); }", []],
  ["an inline image", '.a { mask: url("data:image/svg+xml,%3Csvg/%3E"); }', []],
  ["a remote url", ".a { background: url(https://example.com/f.png); }", ["url"]],
  ["a protocol-relative url", ".a { background: url('//example.com/f.png'); }", ["url"]],
  ["a remote url in a font-face", "@font-face { font-family: var(--font-family); src: url(https://example.com/f.woff2); }", ["font", "url"]]
];

// ---------------------------------------------------------------------------------------------------------------------------

async function sheets() {
  const files = (await readdir(SRC)).filter((name) => name.endsWith(".css") && name !== "design-tokens.css").sort();
  return Promise.all(files.map(async (file) => ({ file, css: await readFile(new URL(file, SRC), "utf8") })));
}

// `valueContains` is read at token boundaries, so the row `3px` excuses `3px` and not `13px` (or `3px` inside `0.3px`).
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const matches = (row, v) => row.file === v.file && row.selector === v.selector && row.property === v.property && new RegExp(`(?<![\\w.-])${escapeRe(row.valueContains)}(?![\\w-])`).test(v.value);

describe("the token-only scanner (decision 6, AS-VLG-20)", () => {
  for (const [name, css, kinds] of SAMPLES) {
    it(`sample: ${name} -> ${kinds.length ? kinds.join(", ") : "accepted"}`, () => {
      assert.deepEqual(scan("sample.css", css).map((v) => v.kind), kinds, JSON.stringify(scan("sample.css", css)));
    });
  }

  it("the sample table has at least one accepted and one rejected form for each of the five properties", () => {
    for (const kind of ["colour", "radius", "shadow", "font", "stroke"]) {
      assert.ok(SAMPLES.some(([, , kinds]) => kinds.includes(kind)), `a rejected ${kind} sample`);
    }
    const accepted = SAMPLES.filter(([, , kinds]) => kinds.length === 0).map(([, css]) => css).join("\n");
    assert.match(accepted, /color: var\(/);
    assert.match(accepted, /border-radius: var\(--radius-/);
    assert.match(accepted, /box-shadow: 0 0 0 2px var\(/);
    assert.match(accepted, /font-family: var\(--font-family\)/);
    assert.match(accepted, /stroke-width: var\(--icon-stroke\)/);
  });

  it("the allowlist matcher reads a value at token boundaries: the row 3px excuses 3px and not 13px, 0.3px or 3px3", () => {
    const row = { file: "f.css", selector: ".g", property: "border-radius", valueContains: "3px" };
    const hit = (value) => matches(row, { file: "f.css", selector: ".g", property: "border-radius", value });
    assert.equal(hit("3px"), true);
    assert.equal(hit("13px"), false);
    assert.equal(hit("0.3px"), false);
    assert.equal(hit("3px3"), false);
    assert.equal(matches(row, { file: "f.css", selector: ".other", property: "border-radius", value: "3px" }), false, "the selector must match as well");
    assert.equal(matches({ ...row, valueContains: "hsl(var(--tile-hue" }, { file: "f.css", selector: ".g", property: "border-radius", value: "hsl(var(--tile-hue) 1% 2%)" }), true);
  });

  it("the parser ends at depth 0 with no open quote, and says so when it does not (an escaped quote, an unclosed block, an unclosed string)", () => {
    const end = (css) => { const r = parse(prepare(css).text); return [r.depth, r.openQuote, r.openParens]; };
    assert.deepEqual(end('.a::before { content: "\\""; } .b { color: var(--x); }'), [0, "", 0]);
    assert.deepEqual(end(".a { color: red;"), [1, "", 0]);
    assert.deepEqual(end('.a { content: "abc; } .b { color: red; }'), [1, '"', 0]);
    assert.deepEqual(end(".a { color: rgb(1 2 3; }"), [1, "", 1]);
  });

  it("reads the keyframe steps, nested at-rules, attribute selectors and a data URI whose target holds a semicolon", () => {
    const css = [
      '[data-widget-id="weather:airQuality"] .v { font-variant-numeric: var(--font-numeric-weather); }',
      "@media (prefers-contrast: more) { .a { border-radius: 9px; } }",
      "@keyframes k { 0%, 60% { box-shadow: 0 0 0 3px var(--focus-ring); } 100% { box-shadow: 0 0 0 3px #fff } }",
      '.m { mask: url("data:image/svg+xml;utf8,<svg fill=\'%23000\'/>"); border-radius: 3px; }'
    ].join("\n");
    assert.deepEqual(scan("s.css", css).map((v) => `${v.selector} | ${v.property} | ${v.value}`), [
      ".a | border-radius | 9px",
      "100% | box-shadow | #fff",
      ".m | border-radius | 3px"
    ]);
  });
});

describe("the sheets are token-only (AS-VLG-20)", () => {
  it("the sheets that are scanned are the ones newtab.html links, apart from design-tokens.css (a new sheet is covered, a sheet nobody links is a failure)", async () => {
    const html = await readFile(new URL("newtab.html", SRC), "utf8");
    const linked = [...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)"/g)].map((m) => m[1]).filter((name) => name !== "design-tokens.css").sort();
    assert.deepEqual((await sheets()).map((s) => s.file), linked);
    assert.deepEqual(linked, ["controls.css", "newtab.css", "surfaces.css", "windows.css"]);
  });

  it("every allowlist row is complete, has a reason of at least 20 characters, and the count is the pinned one (Ruling 12)", () => {
    for (const row of ALLOWLIST) {
      for (const field of ["file", "selector", "property", "valueContains", "reason"]) {
        assert.equal(typeof row[field], "string", `${JSON.stringify(row)} has ${field}`);
        assert.notEqual(row[field].trim(), "", `${row.selector}: ${field} is not empty`);
      }
      assert.ok(row.reason.trim().length >= 20, `${row.selector} ${row.property}: the reason is at least 20 characters`);
    }
    assert.equal(ALLOWLIST.length, PINNED_ROWS, "the allowlist has the pinned number of rows; a new exception changes the pin in the same diff");
    assert.ok(new Set(ALLOWLIST.map((r) => JSON.stringify([r.file, r.selector, r.property, r.valueContains]))).size === ALLOWLIST.length, "no row is listed twice");
  });

  it("no row of the allowlist is stale: each matches a literal that the sheets still hold", async () => {
    const all = (await sheets()).flatMap(({ file, css }) => scan(file, css));
    const stale = ALLOWLIST.filter((row) => !all.some((v) => matches(row, v))).map((r) => `${r.file} ${r.selector} { ${r.property}: ...${r.valueContains}... }`);
    assert.deepEqual(stale, []);
  });

  it("no sheet sets a colour, a radius, a shadow, a font family or a stroke of its own outside the allowlist", async () => {
    const all = (await sheets()).flatMap(({ file, css }) => scan(file, css));
    const loose = all.filter((v) => !ALLOWLIST.some((row) => matches(row, v))).map((v) => `${v.file}: ${v.selector} { ${v.property}: ${v.value} } (${v.kind})`);
    assert.deepEqual(loose, []);
  });

  it("the four components of run 65 (decision 5) are in the sheets and are token-only without a row of the allowlist: the pin is not theirs", async () => {
    const four = /\.(?:counter|tag|icon-bar|action-strip)(?![\w-])/;
    const all = await sheets();
    const found = all.flatMap(({ file, css }) => parse(prepare(css).text).declarations.filter((d) => four.test(d.selector)).map((d) => `${file} ${d.selector}`));
    for (const cls of ["counter", "tag", "icon-bar", "action-strip"]) assert.ok(found.some((f) => new RegExp(`\\.${cls}(?![\\w-])`).test(f)), `.${cls} has declarations`);
    const loose = all.flatMap(({ file, css }) => scan(file, css)).filter((v) => four.test(v.selector));
    assert.deepEqual(loose.map((v) => `${v.file}: ${v.selector} { ${v.property}: ${v.value} } (${v.kind})`), []);
    assert.ok(!ALLOWLIST.some((r) => four.test(r.selector)), "no row of the allowlist names one of the four");
  });

  it("no @font-face and no remote address in a sheet other than the tokens", async () => {
    for (const { file, css } of await sheets()) {
      const { text, targets } = prepare(css);
      assert.doesNotMatch(text, /@font-face/i, file);
      assert.deepEqual(targets.filter((t) => /^(?:https?:)?\/\//i.test(t)), [], file);
    }
  });

  // The number of declarations the scanner reads per sheet must not fall far below what the sheet holds: a parse that skips the rest of a sheet reads fewer.
  // Counts at Task 4 (the floors are chosen from them). When a sheet legitimately shrinks, lower its floor in the same diff and say why;
  // the floors are about 5 % under the counts, so a lost block of a few rules still passes and a lost half of a sheet does not.
  const FLOORS = { "controls.css": 220, "newtab.css": 470, "surfaces.css": 325, "windows.css": 283 };

  it("every sheet parses to the end (depth 0, no open string or parenthesis) and the scanner reads at least the floor of declarations", async () => {
    for (const { file, css } of await sheets()) {
      const r = parse(prepare(css).text);
      assert.deepEqual([file, r.depth, r.openQuote, r.openParens], [file, 0, "", 0]);
      assert.ok(r.declarations.length >= FLOORS[file], `${file}: ${r.declarations.length} declarations read, the floor is ${FLOORS[file]}`);
    }
  });

  it("src/icons.js writes no stroke-width: the stroke is the token of the class (decision 5)", async () => {
    const code = await readFile(new URL("icons.js", SRC), "utf8");
    assert.doesNotMatch(code, /stroke-width/);
  });
});
