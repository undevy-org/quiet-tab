// A small reader of the top level of a JavaScript file (docs/newtab-state-map.md decision 5). It is not a parser: it
// knows comments, strings, template literals, regular expressions and the depth of {}, () and [], which is enough to
// say which `let`, `const`, `var` and `class` stand outside every function and class.

const PUNCTUATORS = [
  ">>>=", "...", "===", "!==", ">>>", "**=", "<<=", ">>=", "&&=", "||=", "??=",
  "=>", "==", "!=", "<=", ">=", "&&", "||", "??", "?.", "++", "--", "**", "<<", ">>",
  "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^="
];

// After one of these words a slash starts a regular expression, not a division.
const BEFORE_EXPRESSION = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);
const HEAD_WORDS = new Set(["if", "for", "while", "switch", "catch", "with"]);
const NOT_A_CLASS_STATEMENT_AFTER = new Set(["=", "(", ",", ":", "?", "return", "[", "=>", "new", "||", "&&", "??", "."]);

function fail(message, line) {
  throw new Error(`topLevel reader: ${message} at line ${line}`);
}

const isWordChar = (c) => c !== undefined && /[\p{ID_Continue}$\u200c\u200d]/u.test(c);
const isWordStart = (c) => /[\p{ID_Start}$_#]/u.test(c);

// The value of a token says nothing without its type: a string is held without its quotes, so `"="` has the value of the
// operator. A keyword is asked by `wordOf`, an operator by `is`. A word after `.` or `?.` is a property (type "name").
const wordOf = (token) => (token?.type === "word" ? token.value : undefined);
const textOf = (token) => (token?.type === "word" || token?.type === "punct" ? token.value : undefined);
const is = (token, value) => token?.type === "punct" && token.value === value;

// The tokens of `source`, without comments. A template literal is one token; the tokens of its `${}` are in `inner`.
function tokenize(source) {
  let i = 0;
  let line = 1;

  // Reads tokens to the end of the file, or (inside `${}`) to the brace that closes the substitution.
  function lex(inSubstitution) {
    const tokens = [];
    const open = [];
    let newline = false;
    const push = (type, value, at, extra) => {
      tokens.push({ type, value, line: at, newline, ...extra });
      newline = false;
    };

    function slashStartsRegex() {
      const last = tokens.at(-1);
      if (!last) return true;
      if (last.type === "word") return BEFORE_EXPRESSION.has(last.value);
      if (last.type !== "punct") return false;
      if (last.value === ")") return last.closesHead === true;
      return !["]", "++", "--"].includes(last.value);
    }

    while (i < source.length) {
      const c = source[i];
      const start = line;
      if (c === "\n") {
        line += 1;
        newline = true;
        i += 1;
      } else if (/\s/.test(c)) {
        i += 1;
      } else if (c === "/" && source[i + 1] === "/") {
        while (i < source.length && source[i] !== "\n") i += 1;
      } else if (c === "/" && source[i + 1] === "*") {
        const end = source.indexOf("*/", i + 2);
        if (end === -1) fail("unclosed comment", start);
        const skipped = source.slice(i, end).split("\n").length - 1;
        line += skipped;
        newline ||= skipped > 0;
        i = end + 2;
      } else if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < source.length && source[j] !== c && source[j] !== "\n") {
          if (source[j] === "\\") {
            if (source[j + 1] === "\n") line += 1;
            j += 1;
          }
          j += 1;
        }
        if (source[j] !== c) fail("unclosed string", start);
        push("string", source.slice(i + 1, j), start);
        i = j + 1;
      } else if (c === "`") {
        const from = i + 1;
        const inner = [];
        i += 1;
        while (source[i] !== "`") {
          if (i >= source.length) fail("unclosed template literal", start);
          if (source[i] === "\\") {
            i += 1;
          } else if (source[i] === "$" && source[i + 1] === "{") {
            i += 2;
            inner.push(lex(true));
            continue;
          }
          if (source[i] === "\n") line += 1;
          i += 1;
        }
        push("template", source.slice(from, i), start, { inner });
        i += 1;
      } else if (c === "/" && slashStartsRegex()) {
        let j = i + 1;
        let inClass = false;
        while (j < source.length && source[j] !== "\n" && (inClass || source[j] !== "/")) {
          if (source[j] === "\\") j += 1;
          else if (source[j] === "[") inClass = true;
          else if (source[j] === "]") inClass = false;
          j += 1;
        }
        if (source[j] !== "/") fail("unclosed regular expression", start);
        j += 1;
        while (isWordChar(source[j])) j += 1;
        push("regex", source.slice(i, j), start);
        i = j;
      } else if (/\d/.test(c) || (c === "." && /\d/.test(source[i + 1] ?? ""))) {
        const number = /^(?:\d[\w]*(?:\.[\w]*)?|\.\d[\w]*)(?:(?<=[eE])[+-]\d+)?/.exec(source.slice(i, i + 80))[0];
        push("number", number, start);
        i += number.length;
      } else if (isWordStart(c)) {
        let j = i + 1;
        while (isWordChar(source[j])) j += 1;
        const property = is(tokens.at(-1), ".") || is(tokens.at(-1), "?.");
        push(property ? "name" : "word", source.slice(i, j), start);
        i = j;
      } else {
        const value = PUNCTUATORS.find((p) => source.startsWith(p, i)) ?? c;
        i += value.length;
        if (value === "(") {
          const before = wordOf(tokens.at(-1)) === "await" ? tokens.at(-2) : tokens.at(-1);
          const head = HEAD_WORDS.has(wordOf(before)) ? before.value : null;
          open.push({ value, head });
          push("punct", value, start);
        } else if (value === "[" || value === "{") {
          open.push({ value });
          push("punct", value, start);
        } else if (value === ")" || value === "]" || value === "}") {
          const opener = open.pop();
          if (!opener) {
            if (inSubstitution && value === "}") return tokens;
            fail(`"${value}" closes nothing`, start);
          }
          if ({ "(": ")", "[": "]", "{": "}" }[opener.value] !== value) fail(`"${value}" does not close "${opener.value}"`, start);
          push("punct", value, start, { closesHead: Boolean(opener.head) });
        } else {
          push("punct", value, start);
        }
      }
    }
    if (inSubstitution) fail("unclosed template substitution", line);
    return tokens;
  }

  return lex(false);
}

const OPENERS = new Set(["(", "[", "{"]);
const CLOSERS = new Set([")", "]", "}"]);

// The index of the bracket that closes the one at `from` (or `from` of the one that it closes, going back).
function matching(tokens, from, step = 1) {
  let depth = 0;
  for (let i = from; i >= 0 && i < tokens.length; i += step) {
    if (tokens[i].type !== "punct") continue;
    if (OPENERS.has(tokens[i].value)) depth += 1;
    else if (CLOSERS.has(tokens[i].value)) depth -= 1;
    if (depth === 0) return i;
  }
  return -1;
}

// Where the initializer that begins at `from` ends (exclusive): a comma, a semicolon, the end of the enclosing
// brackets, or a new line that begins a new statement.
function expressionEnd(tokens, from) {
  let i = from;
  while (i < tokens.length) {
    const token = tokens[i];
    if (is(token, ",") || is(token, ";") || (token.type === "punct" && CLOSERS.has(token.value))) break;
    if (i > from && token.newline && endsExpression(tokens[i - 1]) && beginsStatement(token)) break;
    i = token.type === "punct" && OPENERS.has(token.value) ? matching(tokens, i) + 1 : i + 1;
    if (i === 0) return tokens.length;
  }
  return i;
}

const endsExpression = (token) => (token.type === "punct" ? CLOSERS.has(token.value) || token.value === "++" || token.value === "--" : !(token.type === "word" && BEFORE_EXPRESSION.has(token.value)));
const beginsStatement = (token) => token.type !== "punct" && token.type !== "template" && !["in", "instanceof", "of"].includes(wordOf(token));

function classify(tokens) {
  const [first, second] = tokens;
  if (tokens.length === 1 && (first.type === "string" || first.type === "number" || (first.type === "template" && first.inner.length === 0))) return "plain";
  if (tokens.length === 2 && is(first, "-") && second.type === "number") return "plain";
  const at = first?.value === "async" && first.type === "word" && !is(second, "=>") ? 1 : 0;
  const head = tokens[at];
  if (head?.type === "word" && head.value === "function") {
    const params = tokens.findIndex((token, i) => i > at && is(token, "("));
    const body = matching(tokens, params) + 1;
    return matching(tokens, body) === tokens.length - 1 ? "function" : "binding";
  }
  if (head?.type === "word" && is(tokens[at + 1], "=>")) return "function";
  if (is(head, "(") && is(tokens[matching(tokens, at) + 1], "=>")) return "function";
  return "binding";
}

// The names of a destructuring pattern that begins at `from` with `{` or `[`.
function patternNames(tokens, from) {
  const names = [];
  const end = matching(tokens, from);
  const isObject = is(tokens[from], "{");
  let i = from + 1;
  while (i < end) {
    if (is(tokens[i], ",") || is(tokens[i], "...")) {
      i += 1;
      continue;
    }
    // `key: target` of an object pattern: the name is in the target.
    if (isObject) {
      const afterKey = is(tokens[i], "[") ? matching(tokens, i) + 1 : i + 1;
      if (is(tokens[afterKey], ":")) i = afterKey + 1;
    }
    if (is(tokens[i], "{") || is(tokens[i], "[")) {
      names.push(...patternNames(tokens, i));
      i = matching(tokens, i) + 1;
    } else {
      names.push(tokens[i].value);
      i += 1;
    }
    if (is(tokens[i], "=")) i = expressionEnd(tokens, i + 1);
  }
  return names;
}

// The declarations of the statement whose keyword is at `from`.
function declarations(tokens, from) {
  const keyword = tokens[from].value;
  const found = [];
  let i = from + 1;
  for (;;) {
    const isPattern = is(tokens[i], "{") || is(tokens[i], "[");
    const names = isPattern ? patternNames(tokens, i) : [tokens[i].value];
    i = isPattern ? matching(tokens, i) + 1 : i + 1;
    let value = null;
    if (is(tokens[i], "=")) {
      const end = expressionEnd(tokens, i + 1);
      value = tokens.slice(i + 1, end);
      i = end;
    }
    let kind = "state";
    if (keyword === "const") kind = isPattern ? "binding" : classify(value ?? []);
    for (const name of names) found.push({ name, keyword, kind });
    if (!is(tokens[i], ",")) return found;
    i += 1;
  }
}

// After one of these a `{` opens an object literal, not a block. A colon does so only inside brackets (a label opens a block).
const BEFORE_OBJECT = new Set(["=", "(", ",", "[", "?", "return", "default", "...", "||", "&&", "??", "||=", "&&=", "??=", "yield", "await"]);

// Whether the parameter list that begins at `paren` follows the word `function`, with or without a name and a star.
const followsFunction = (tokens, paren) => [1, 2, 3].some((back) => wordOf(tokens[paren - back]) === "function" && tokens.slice(paren - back + 1, paren).every((t) => t.type === "word" || is(t, "*")));

// What the `{` at `index` opens: the body of a function or a class ("boundary"), or a block or an object.
// `around` is the frame of the bracket the `{` stands in.
function opensBoundary(tokens, index, around) {
  const before = tokens[index - 1];
  if (is(before, "=>")) return true;
  if (!is(before, ")")) return false;
  const paren = matching(tokens, index - 1, -1);
  const word = wordOf(tokens[paren - 1]) === "await" ? tokens[paren - 2] : tokens[paren - 1];
  if (HEAD_WORDS.has(wordOf(word))) return false;
  // On a new line the `)` may end a call statement without a semicolon, and the `{` then opens a block. A function body
  // is there only after `function`, or for a method of an object literal or a class.
  if (!tokens[index].newline) return true;
  return Boolean(around?.holdsMethods) || followsFunction(tokens, paren);
}

// Every `let`, `const` and `var` that stands outside every function and class, and the classes declared there.
// `kind` is "state" for `let` and `var`, and "function", "plain" or "binding" for `const`.
export function topLevelBindings(source) {
  const tokens = tokenize(source);
  const bindings = [];
  const classes = [];
  const open = [];
  let boundaries = 0;
  let classAt = null;
  let lastZeroLine = 1;

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const previous = tokens[i - 1];
    const next = tokens[i + 1];
    if (token.type === "punct" && OPENERS.has(token.value)) {
      const frame = { boundary: false, brace: token.value === "{", forHead: false, holdsMethods: false };
      if (token.value === "(") frame.forHead = wordOf(previous) === "for" || (wordOf(previous) === "await" && wordOf(tokens[i - 2]) === "for");
      if (token.value === "{") {
        const classBody = classAt === open.length;
        frame.boundary = classBody || opensBoundary(tokens, i, open.at(-1));
        const inBrackets = open.length > 0 && (!open.at(-1).brace || open.at(-1).holdsMethods);
        frame.holdsMethods = classBody || BEFORE_OBJECT.has(textOf(previous)) || (is(previous, ":") && inBrackets);
        if (classBody) classAt = null;
        if (frame.boundary) boundaries += 1;
      }
      open.push(frame);
    } else if (token.type === "punct" && CLOSERS.has(token.value)) {
      if (open.pop().boundary) boundaries -= 1;
    } else if (token.type === "word") {
      const inBlock = open.some((frame) => frame.brace);
      if (token.value === "class" && !is(next, ":") && !is(next, "(")) {
        classAt = open.length;
        if (boundaries === 0 && !NOT_A_CLASS_STATEMENT_AFTER.has(textOf(previous))) classes.push({ name: next?.value, line: token.line, inBlock });
      } else if (["let", "const", "var"].includes(token.value) && ((next?.type === "word" && next.value !== "in") || is(next, "{") || is(next, "["))) {
        // A `let` or a `const` of a `for` head lives for one turn of the loop; a `var` there belongs to the module.
        if (boundaries === 0 && (token.value === "var" || !open.at(-1)?.forHead)) {
          for (const found of declarations(tokens, i)) bindings.push({ ...found, line: token.line, inBlock });
        }
      }
    }
    if (open.length === 0) lastZeroLine = token.line;
  }
  if (open.length !== 0) fail(`the file ends inside an unclosed bracket; the depth was last zero`, lastZeroLine);
  return { bindings, classes };
}

// The specifiers of every `import` (static, dynamic, `export ... from`) of the source.
export function importSpecifiers(source) {
  const specifiers = [];
  const walk = (tokens) => {
    tokens.forEach((token, i) => {
      if (token.type === "template") token.inner.forEach(walk);
      if (token.type !== "string" && !(token.type === "template" && token.inner.length === 0)) return;
      const previous = wordOf(tokens[i - 1]);
      const dynamic = is(tokens[i - 1], "(") && wordOf(tokens[i - 2]) === "import";
      if (dynamic || previous === "import" || (previous === "from" && token.type === "string")) specifiers.push(token.value);
    });
  };
  walk(tokenize(source));
  return specifiers;
}

// The same specifiers without a query and a fragment: both name the same module.
export function importedPaths(source) {
  return importSpecifiers(source).map((specifier) => specifier.replace(/(?<=.)[?#].*$/s, ""));
}
