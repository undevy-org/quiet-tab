// src/gridPreview.js: the picture of the future grid on the left of the wide first run (docs/wide-windows.md decision 7).
// It reads the island table of onboardingLayout.js and draws no tile by itself: `drawTile` is the page's.
import { islandPlacements } from "./onboardingLayout.js";
import { createNode, createTileStage } from "./windowShell.js";

const CELL = 72; // on every page, then scaled
const GAP = 8;
const EDGE = 12; // the least room around the figure at rest
const MAX_COLUMNS = 5; // of the largest island

const length = (cells) => cells * CELL + (cells - 1) * GAP;

// `marked`: the indexes of the marked starters in the order of the list. Keys: the ids of the system tiles, `starter:<index>`.
export function previewTiles(marked) {
  const linkIds = marked.map((index) => `starter:${index}`);
  const places = [...islandPlacements({ k: marked.length, linkIds, rows: 0, columns: MAX_COLUMNS })];
  const left = Math.min(...places.map(([, cell]) => cell.x));
  const top = Math.min(...places.map(([, cell]) => cell.y));
  const tiles = places.map(([key, { x, y, w, h }]) => ({ key, x: x - left, y: y - top, w, h }));
  return { columns: Math.max(...tiles.map((tile) => tile.x + tile.w)), rows: Math.max(...tiles.map((tile) => tile.y + tile.h)), tiles };
}

// `reserve`: the room of the name of the city under the figure. It is taken from both sides: the figure stands in the middle.
export function previewScale({ columns, rows }, { width, height, reserve = 0 }) {
  return Math.min(1, (width - 2 * EDGE) / length(columns), (height - 2 * Math.max(EDGE, reserve)) / length(rows));
}

export function createGridPreview({ drawTile }) {
  const node = createTileStage(); // its look, and out of reach of the keyboard and of a screen reader
  node.classList.add("grid-preview");
  const figure = createNode("div", "grid-preview__figure"); // a point in the middle: every place is counted from it
  const line = createNode("p", "grid-preview__city");
  node.replaceChildren(figure, line);
  const slots = new Map(); // key -> { slot, size, leaves }
  let shown = null; // the figure of the marked links

  function fit() {
    const { clientWidth: width, clientHeight: height } = node;
    if (!shown || !width || !height) return;
    const reserve = line.hidden ? 0 : height - line.offsetTop + GAP;
    figure.style.scale = String(previewScale(shown, { width, height, reserve }));
  }

  // The size of the preview follows the page: nothing moves then.
  const sizes = new ResizeObserver(() => {
    figure.style.transition = "none";
    fit();
    void getComputedStyle(figure).scale;
    figure.style.transition = "";
  });
  sizes.observe(node);

  function place(slot, { w, h }, x, y) {
    slot.style.width = `${length(w)}px`;
    slot.style.height = `${length(h)}px`;
    slot.style.translate = `${x}px ${y}px`;
  }
  const inMiddle = (slot, size) => place(slot, size, -length(size.w) / 2, -length(size.h) / 2);

  function draw(key, entry, { w, h }) {
    const old = entry.slot.firstElementChild;
    const link = key.startsWith("starter:");
    if (old && !key.startsWith("weather:") && entry.size.w === w && entry.size.h === h) return;
    entry.size = { w, h };
    entry.slot.replaceChildren(drawTile(key, entry.size, link ? old?.firstElementChild : undefined)); // the icon of a link stays the same node
  }

  function remove(key, entry) {
    const leaves = (entry.leaves = {});
    inMiddle(entry.slot, entry.size);
    entry.slot.dataset.away = "";
    Promise.allSettled(entry.slot.getAnimations().map((animation) => animation.finished)).then(() => {
      if (entry.leaves !== leaves) return; // marked again meanwhile
      entry.slot.remove();
      slots.delete(key);
    });
  }

  return {
    node,
    // `city`: the line under the figure of step 1, "" while no city is marked; null: this step has no line.
    show(marked, { city = null } = {}) {
      shown = previewTiles(marked);
      line.hidden = city === null;
      line.textContent = city ?? "";
      const keys = new Set(shown.tiles.map((tile) => tile.key));
      for (const [key, entry] of slots) if (!keys.has(key) && !entry.leaves) remove(key, entry);
      const first = slots.size === 0;
      for (const { key, x, y, w, h } of shown.tiles) {
        let entry = slots.get(key);
        if (!entry) {
          entry = { slot: createNode("div", "grid-preview__slot"), size: null, leaves: null };
          entry.slot.dataset.tile = key;
          slots.set(key, entry);
          draw(key, entry, { w, h });
          figure.prepend(entry.slot); // under the tiles that stay
          if (!first) {
            inMiddle(entry.slot, entry.size);
            entry.slot.dataset.away = "";
            void getComputedStyle(entry.slot).translate; // it starts from there
          }
        }
        entry.leaves = null;
        delete entry.slot.dataset.away;
        draw(key, entry, { w, h });
        place(entry.slot, { w, h }, x * (CELL + GAP) - length(shown.columns) / 2, y * (CELL + GAP) - length(shown.rows) / 2);
      }
      fit();
    },
    // The weather tiles again, each in its place.
    refresh() {
      for (const [key, entry] of slots) draw(key, entry, entry.size);
    },
    dispose: () => sizes.disconnect()
  };
}
