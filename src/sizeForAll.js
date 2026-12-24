// One size for all links and weather tiles (docs/size-for-all.md): what the dialog marks, pictures and says. Pure: no DOM, no storage. The packing is
// `tidyLayout` with `size`.
import { displayLayout, isResizable, isTidy, REFERENCE_COLUMNS, tidyLayout } from "./desktopLayout.js";
import { favoriteTileText } from "./favoritesShared.js";

const SMALL_TO_LARGE = ["1x1", "1x2", "2x1", "2x2"];
const keyOf = ({ w, h }) => `${w}x${h}`;

// The tiles on the grid that take the size, in the order of the grid, each with the cell it is shown in.
function shownTiles(items, columns) {
  const layout = displayLayout(items, columns);
  return items
    .filter((item) => layout.has(item.id) && isResizable(item))
    .map((item) => ({ item, cell: layout.get(item.id) }))
    .sort((a, b) => a.cell.y - b.cell.y || a.cell.x - b.cell.x);
}

// The size most of them are shown at, a tie goes to the first of SMALL_TO_LARGE; null when there is no such tile (decision 3).
export function commonSize(items, columns) {
  const tiles = shownTiles(items, columns);
  if (!tiles.length) return null;
  const count = (key) => tiles.filter(({ cell }) => keyOf(cell) === key).length;
  const best = SMALL_TO_LARGE.reduce((most, key) => (count(key) > count(most) ? key : most));
  return { w: Number(best[0]), h: Number(best[2]) };
}

// The tiles of the picture, at most 12: a weather tile at the 2nd, 5th and 9th place while there are both kinds (decision 4). Without a city one
// weather tile stands for all.
export function sampleTiles(items, columns, city) {
  const tiles = shownTiles(items, columns).map(({ item }) => item);
  const links = tiles.filter(({ type }) => type === "favorite");
  const weather = tiles.filter(({ type }) => type !== "favorite").slice(0, city ? undefined : 1);
  return Array.from({ length: 12 }, (_, i) => ([1, 4, 8].includes(i) ? weather.shift() ?? links.shift() : links.shift() ?? weather.shift())).filter(Boolean);
}

const list = (words) => words.join(", ").replace(/, ([^,]*)$/, " and $1");
const are = (words) => (words.length === 1 && words[0] === "the city" ? "is" : "are");

// What one tile shows in a cell of this size (decision 5).
function partsOf(item, cell, city) {
  if (item.type !== "favorite") return city && item.showCity !== false && cell.h === 2 ? ["the city"] : [];
  const { name, host } = favoriteTileText(item, cell);
  return [name && "names", host && "addresses"].filter(Boolean);
}

// The sentence about `size`: a part that some tile loses is hidden, another part that some tile will have is shown (decision 5). Empty when only
// the hint tile of a grid without a city is there.
function seenText(tiles, size, city) {
  const pairs = tiles.map(({ item, cell }) => [partsOf(item, cell, city), partsOf(item, size, city)]);
  const parts = ["names", "addresses", "the city"];
  const hidden = parts.filter((part) => pairs.some(([now, then]) => now.includes(part) && !then.includes(part)));
  const shown = parts.filter((part) => !hidden.includes(part) && pairs.some(([, then]) => then.includes(part)));
  if (shown.length) {
    const text = `${list(shown)} ${are(shown)} shown${hidden.length ? `, ${list(hidden)} ${are(hidden)} hidden` : ""}.`;
    return text[0].toUpperCase() + text.slice(1);
  }
  const links = tiles.some(({ item }) => item.type === "favorite");
  const weather = city && tiles.some(({ item }) => item.type !== "favorite");
  const small = size.w === 1 && size.h === 1;
  const left = [links && "icons", weather && (small ? "the main weather value" : "weather values")].filter(Boolean);
  if (!left.length) return "";
  // At 1×1 the sentence says that only the main value stays, so the city is not named apart.
  const cityHidden = !small && hidden.includes("the city") ? ", the city is hidden" : "";
  if (!small && !links) return `Weather values are shown${cityHidden}.`;
  return `Only ${list(left)} ${small && !links ? "stays" : "stay"} visible${cityHidden}.`;
}

// The caption for `size` in a window of `columns` x `rows` (decision 5). `same`: nothing would change. `name`: the size that stands before `text`.
// `told`: the sentences of `text` that depend on the size, for a screen reader.
export function sizeForAllText(items, size, { columns, rows, city }) {
  const label = `${size.w}×${size.h}`;
  if (isTidy(items, columns, rows, size)) {
    const text = `All links and weather tiles are already ${label}, in one compact block.`;
    return { same: true, name: "", text, told: text };
  }
  const tiles = shownTiles(items, columns);
  const placed = [...tidyLayout(items, columns, rows, size).values()];
  const height = Math.max(...placed.map(({ y, h }) => y + h)) - Math.min(...placed.map(({ y }) => y));
  const told = [
    tiles.every(({ cell }) => keyOf(cell) === keyOf(size)) ? "The size stays, the tiles move into one compact block." : seenText(tiles, size, city),
    height > rows ? "The page will scroll." : ""
  ].filter(Boolean).join(" ");
  const text = [
    told,
    "The order stays, the grid changes on all your devices. You can undo for about 10 seconds.",
    columns < REFERENCE_COLUMNS ? "This window is narrow, so the tiles will stand in a narrow group on a wide screen too." : ""
  ].filter(Boolean).join(" ");
  return { same: false, name: `${label}.`, text, told };
}
