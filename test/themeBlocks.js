import assert from "node:assert/strict";

const SYSTEM = '@media (prefers-color-scheme: dark) {\n  :root:where(:not([data-theme="light"])) {\n';
const CHOSEN = '\n:root:where([data-theme="dark"]) {\n';

// The two themes of src/design-tokens.css (docs/app-theme.md decision 6), as text: `light` is all before the dark query, `dark` the list of the dark system theme,
// `chosen` the list of a chosen Dark, `rest` the file without the two lists: `light` and all that stands after them.
export function themeBlocks(css) {
  const body = (head, close) => {
    const at = css.indexOf(head);
    assert.ok(at > 0 && css.indexOf(head, at + 1) === -1, `design-tokens.css has one block ${head.trim()}`);
    return css.slice(at + head.length, css.indexOf(close, at) + 1);
  };
  const [dark, chosen] = [body(SYSTEM, "\n  }\n}\n"), body(CHOSEN, "\n}\n")];
  return { light: css.slice(0, css.indexOf(SYSTEM)), dark, chosen, rest: css.replace(dark, "").replace(chosen, "") };
}
