// The five confirmations (docs/confirmations.md): a window of the shell with one step, a picture that goes when the page is too low, one main button.
// The picture, the texts and the write come from the page.
import { displayLayout, tidyLayout, toStored } from "./desktopLayout.js";
import { startWriting } from "./linkWindow.js";
import { createNode, createWindowButton, createWindowShell, describeBy } from "./windowShell.js";

const PAGE_MARGINS = 32; // 16px over and under the window
const EDGES = 2;

// ---- the two small grids of Tidy up (decision 5) ----

// One copy: the drawn cells from the middle line of the grid and from their first row.
function copyOf(layout, drawn) {
  const own = [...layout].filter(([id]) => drawn.has(id));
  const top = Math.min(...own.map(([, { y }]) => y));
  const cells = new Map(own.map(([id, cell]) => [id, { ...cell, y: cell.y - top }]));
  return { cells, rows: Math.max(...[...cells.values()].map(({ y, h }) => y + h)) };
}

// `drawn`: the ids of the tiles the grid draws (without a city one tile stands for all of the weather).
export function gridPair(items, { columns, rows, drawn }) {
  const now = copyOf(new Map([...displayLayout(items, columns)].map(([id, cell]) => [id, toStored(cell, columns)])), drawn);
  const after = copyOf(tidyLayout(items, columns, rows), drawn);
  const reach = Math.max(...[...now.cells.values(), ...after.cells.values()].map(({ x, w }) => Math.max(-x, x + w)));
  return { now, after, reach };
}

// `width`: of both halves. The width of a half always holds the columns; the rows never make a step smaller than 5px.
const PAIR_ROOM = 132;
export const pairStep = ({ width, reach, rows }) => Math.min(20, (width / 2 - 20) / (2 * reach), Math.max(PAIR_ROOM / rows, 5));

const put = (node, values) => { for (const [name, value] of Object.entries(values)) node.style.setProperty(name, String(value)); };

// `read()`: { items, columns, rows, fills }, a fill for every tile the grid draws. `draw()` draws anew; the picture has to stand in the window.
export function createGridPair(read) {
  const picture = createNode("div", "grid-pair");
  picture.inert = true;
  picture.setAttribute("aria-hidden", "true");
  function draw() {
    const { items, columns, rows, fills } = read();
    const { now, after, reach } = gridPair(items, { columns, rows, drawn: fills });
    const step = pairStep({ width: picture.clientWidth, reach, rows: Math.max(now.rows, after.rows) });
    put(picture, { "--step": `${step}px` });
    picture.replaceChildren(...[["Now", now], ["After", after]].map(([name, copy]) => {
      const half = createNode("div", "grid-pair__half");
      const map = createNode("div", "grid-pair__map");
      put(map, { "--columns": 2 * reach, "--rows": copy.rows });
      map.append(...[...copy.cells].map(([id, { x, y, w, h }]) => {
        const tile = createNode("i");
        tile.dataset.of = id;
        put(tile, { "--x": x + reach, "--y": y, "--w": w, "--h": h, "background-color": fills.get(id) });
        return tile;
      }));
      half.append(createNode("span", "grid-pair__name", name), map);
      return half;
    }));
    for (const half of picture.children) half.dataset.cut = String(half.scrollHeight > half.clientHeight + 1);
  }
  return { picture, draw };
}

// ---- the window ----

// `picture`: a node or null. `parts`: what stands under it; `texts`: those of them that describe the window.
// `focus`: the control the window opens on, the close button by default. `sync`: what follows the page (the size, the theme), before anything is measured. `run`: the write; true from it means that the window stays held (the page reloads).
export function createConfirmWindow(root, { title, picture = null, parts, texts = parts, action, words: [word, working], danger = false, focus = () => root.querySelector(".window__close"), sync = () => {}, run }, { onClose, isBusy }) {
  const listeners = new AbortController();
  let screen = null;

  // The picture is there while the whole window with it fits. Always measured with the picture and without the lines of a body that scrolls,
  // so nothing flickers at the border.
  function fit() {
    if (picture) picture.hidden = false;
    sync();
    if (!picture) return;
    root.dataset.scrolls = "false";
    shell.fitTitle(); // its head may take one more line
    const whole = root.querySelector(".window__head").offsetHeight + screen.body.scrollHeight + screen.foot.offsetHeight + EDGES;
    picture.hidden = whole > window.innerHeight - PAGE_MARGINS;
  }

  // Another theme changes the colours of the picture and no size.
  const recolour = () => {
    if (screen && !picture?.hidden) sync();
  };

  // Before the listener of the shell, which puts the window in the middle by the height it finds.
  window.addEventListener("resize", () => screen && fit(), { signal: listeners.signal });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour, { signal: listeners.signal });
  const shell = createWindowShell(root, { onClose, isBusy });

  // The shell lets no second press through while the write goes on.
  async function press(button) {
    const end = startWriting(root, screen, button, working);
    let stays = false;
    try {
      stays = (await run()) === true;
    } finally {
      if (!stays) end();
    }
  }

  const step = {
    name: "confirm",
    title,
    build(built) {
      screen = built;
      const button = createWindowButton(word, { kind: danger ? "danger" : "primary", press });
      button.dataset.dialogAction = action;
      screen.body.append(...[picture, ...parts].filter(Boolean));
      screen.foot.append(button);
      describeBy(root, ...texts);
      // The shell shows the step after this; here it stands in the window only to be measured.
      root.querySelector(".window__title").textContent = title;
      root.append(screen.body, screen.foot);
      fit();
      return { focus, update: recolour, leave: () => listeners.abort() };
    }
  };
  return { shell, step };
}
