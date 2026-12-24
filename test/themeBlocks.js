import assert from "node:assert/strict";

const SYSTEM = '@media (prefers-color-scheme: dark) {\n  :root:where(:not([data-theme="light"])) {\n';
const CHOSEN = '@media (forced-colors: none) {\n  :root:where([data-theme="dark"]) {\n';
const FORCED = '@media (forced-colors: active) and (prefers-color-scheme: dark) {\n  :root:where([data-theme="light"]) {\n';

// The two themes of src/design-tokens.css (docs/app-theme.md decision 6), as text: `light` is all before the dark query, `dark` the list of the dark system theme,
// `chosen` the list of a chosen Dark, `forced` the one of a chosen Light under a dark system with forced colors, `rest` the file without the three lists.
export function themeBlocks(css) {
  let rest = css;
  const body = (head) => {
    const at = css.indexOf(head);
    assert.ok(at > 0 && css.indexOf(head, at + 1) === -1, `design-tokens.css has one block ${head.trim()}`);
    const list = css.slice(at + head.length, css.indexOf("\n  }\n}\n", at) + 1);
    rest = rest.replace(head + list, head);
    return list;
  };
  const [dark, chosen, forced] = [SYSTEM, CHOSEN, FORCED].map(body);
  return { light: css.slice(0, css.indexOf(SYSTEM)), dark, chosen, forced, rest };
}
