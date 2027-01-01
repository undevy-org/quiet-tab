// The nodes of a link tile and of the system tiles, and the pictures of links (the screen `tiles` of docs/newtab-state-map.md,
// docs/page-services.md). newtab.js hands in where the pictures come from and the questions about the rest of the page.

import { DEFAULT_FAVICON_SENTINEL_PAGE, DEFAULT_FAVICON_TIMEOUT_MS, createDefaultFaviconChecker } from "./defaultFavicon.js";
import { displayLayout } from "./desktopLayout.js";
import { fallbackColorForDomain, tileFillChannels } from "./favoriteColor.js";
import { FAVICON_SIZE, getFaviconUrl, getFavoriteIconModel, getFavoriteLetter } from "./favoriteIcon.js";
import { favoriteTileName, favoriteTileText } from "./favoritesShared.js";
import { createIconNode } from "./icons.js";
import { weatherMetricKey } from "./widgetsShared.js";
import { createNode } from "./windowShell.js";

export const PICTURE_COPY = {
  choose: "Choose file\u2026",
  reading: "Reading the file\u2026",
  rules: "PNG, JPEG, WebP, GIF or SVG, up to 10 MB. A square one looks best, other shapes get empty space around. An animation keeps its first frame.",
  stays: "The file stays on this computer: Quiet Tab has no server, and Chrome sync has no room for pictures. Your other devices show the first letter of the name until you choose the same file there.",
  elsewhere: "Another file, or removing the picture, takes it off your other devices too.",
  missing: "This picture isn't on this computer, so the tile shows the first letter of the name. Quiet Tab has no server, and Chrome sync has no room for pictures. Choose the same file here to see it. Another file, or removing the picture, takes it off your other devices too.",
  missingName: "Not on this computer",
  missingTitle: "Its picture isn't on this computer. Edit the link to choose it here."
};

// The three system tiles (docs/app-settings.md decisions 1 and 5): role -> the name, which is the tooltip too, and the icon.
const CHROME_TILES = { edit: ["Edit grid", "grid3x3"], add: ["Add", "plus"], settings: ["Settings", "settings"] };

export function createTileNodes(deps) {
  const { faviconBaseUrl, iconSources, currentColumns, editMode, busy, gridState, addMenuRoot, hiddenMetrics, metricLabels } = deps;

  function createFavoriteLetterNode(item, source) {
    const span = createNode("span", "favorite-letter", getFavoriteLetter(item));
    span.dataset.iconSource = source;
    span.setAttribute("aria-hidden", "true"); // the tile's aria-label already names the link (docs/favicon-letter-pending.md)
    return span;
  }

  // One checker per page load, created on first use (docs/favicon-globe-fallback.md); null without the favicon endpoint.
  let defaultFaviconChecker;
  function getDefaultFaviconChecker() {
    if (defaultFaviconChecker !== undefined) return defaultFaviconChecker;
    defaultFaviconChecker = faviconBaseUrl
      ? createDefaultFaviconChecker({
          sentinelUrl: getFaviconUrl({ baseUrl: faviconBaseUrl, pageUrl: DEFAULT_FAVICON_SENTINEL_PAGE, size: FAVICON_SIZE }),
          loadImage: loadBrowserImage,
          createCanvas: createBrowserCanvas,
          timeoutMs: DEFAULT_FAVICON_TIMEOUT_MS
        })
      : null;
    return defaultFaviconChecker;
  }

  // docs/icon-upload.md decision 7: the link has a picture of its own that is not on this computer.
  const isPictureMissing = (item) => getFavoriteIconModel(item, iconSources).missingPicture === true;

  // Shared by the grid tile and the onboarding row so the rules cannot drift. Call it BEFORE `image.src` is set and
  // before the node is inserted. A known "default" verdict returns the letter node to use instead of the image; a
  // known "real" verdict or a failed checker returns null and leaves the image as it is; an unknown URL shows the
  // neutral chip (`data-icon-check="pending"`, set now, before insertion; no globe pixel) until its first `load` has been classified.
  function attachDefaultFaviconCheck(image, url, makeLetter) {
    const checker = getDefaultFaviconChecker();
    if (!checker || checker.failed) return null;
    const verdict = checker.verdictFor(url);
    if (verdict === "default") return makeLetter();
    if (verdict === "real") return null;
    image.dataset.iconCheck = "pending";
    image.addEventListener(
      "load",
      async () => {
        const result = await checker.check(url, image);
        if (!image.isConnected) return;
        if (result === "default") image.replaceWith(makeLetter());
        else image.dataset.iconCheck = "done";
      },
      { once: true }
    );
    return null;
  }

  // Marks of own pictures that are here but that Chrome could not decode: their letter is final (see pictureHasArrived).
  const brokenPictures = new Set();

  // docs/emoji-icon.md decision 6: the emoji is text in the icon cell; the tile's aria-label already names the link.
  function createFavoriteEmojiNode(emoji) {
    const span = createNode("span", "favorite-emoji", emoji);
    span.setAttribute("aria-hidden", "true");
    return span;
  }

  function createFavoriteIconNode(model, item) {
    if (model.type === "emoji") return createFavoriteEmojiNode(model.emoji);

    if (model.type === "image") {
      const image = createNode("img", "favorite-icon");
      image.alt = "";
      // Its own picture is here already (docs/icon-upload.md decision 8): neither lazy nor decoded late, so the cell is never empty.
      if (!model.own) image.loading = "lazy";
      image.decoding = model.own ? "sync" : "async";
      image.dataset.iconSource = model.own ? "upload" : item.iconMode === "custom" ? "custom" : "favicon";
      image.addEventListener("error", () => {
        image.replaceWith(createFavoriteLetterNode(item, "letter"));
        if (model.own) brokenPictures.add(item.iconUpload);
      });
      if (item.iconMode !== "custom") {
        const letter = attachDefaultFaviconCheck(image, model.src, () => createFavoriteLetterNode(item, "letter"));
        if (letter) return letter;
      }
      image.src = model.src;
      return image;
    }

    return createFavoriteLetterNode(item, "letter");
  }

  // docs/tile-text-align.md decision 1: only left and right are marked, and never on a 1×1 tile (it is always centered and keeps the choice for a larger size).
  function markTextAlign(tile, item, cell) {
    if ((cell.w > 1 || cell.h > 1) && item.textAlign && item.textAlign !== "center") tile.dataset.textAlign = item.textAlign;
  }

  // Spec § Tile content by size: the lines come from favoriteTileText (docs/tile-text-options.md decision 2); text only via text nodes.
  function createFavoriteTile(item, cell, icon = createFavoriteIconNode(getFavoriteIconModel(item, iconSources), item)) {
    const button = createNode("button", "favorite-tile");
    const editing = editMode();

    button.type = "button";
    button.dataset.favoriteAction = editing ? "edit" : "open";
    button.dataset.favoriteId = item.id;
    button.dataset.widgetId = item.id;
    // docs/icon-upload.md decision 7: the second line says why the letter is there; it is the tile's description, not its name.
    button.title = isPictureMissing(item) ? `${item.label}\n${PICTURE_COPY.missingTitle}` : item.label;
    button.setAttribute("aria-label", favoriteTileName(item, cell, editing)); // docs/tile-text-options.md decision 3: the host joins the name when it is the only text
    // The colour of a tile (docs/visual-language-foundation.md decisions 2, 4 and 5): a tile whose source is auto or manual is filled with a soft colour made
    // from its stored colour (the hue and the saturation are variables, the theme tokens in the CSS pick the lightness); a tile whose source is none stays the card
    // colour and carries the soft colour of its domain for the letter circle and the pending chip.
    if (item.backgroundColorSource === "auto" || item.backgroundColorSource === "manual") {
      const { hue, saturation } = tileFillChannels(item.backgroundColor);
      button.dataset.fill = "color";
      button.style.setProperty("--tile-hue", String(hue));
      button.style.setProperty("--tile-saturation", String(saturation));
    } else {
      const { hue, saturation } = tileFillChannels(fallbackColorForDomain(item.domain));
      button.style.setProperty("--chip-hue", String(hue));
      button.style.setProperty("--chip-saturation", String(saturation));
    }
    button.appendChild(icon);
    // Which lines the tile draws is decided by favoriteTileText (docs/tile-text-options.md decision 2): a 1×1 tile none, a 2×1 tile one line
    // (the name, or the host in its place), a 1×2 and a 2×2 tile the name and the host as the switches allow. A size that has a text box
    // and draws no line is marked.
    const lines = favoriteTileText(item, cell);
    if (lines.name || lines.host) {
      const text = createNode("span", "favorite-tile__text");
      if (lines.name) text.appendChild(createNode("span", "favorite-tile__label", item.label)).dataset.text = item.label;
      if (lines.host) text.appendChild(createNode("span", "favorite-tile__host", item.domain));
      button.appendChild(text);
    } else if (cell.w === 2 || cell.h === 2) {
      button.dataset.tileText = "none";
    }
    markTextAlign(button, item, cell);

    button.disabled = busy();
    button.setAttribute("aria-disabled", String(busy()));
    return button;
  }

  function createIconButton(className, text, iconName) {
    const button = createNode("button", className);
    button.append(createIconNode(iconName), document.createTextNode(text));
    return button;
  }

  // The size the tile is shown at: its cell in the displayed layout (an item whose stored grid is missing or malformed
  // is shown unplaced at its fallback size), else 1×1.
  function displayedSize(item) {
    const cell = gridState() ? displayLayout(gridState().items, currentColumns()).get(item.id) : null;
    return cell ? { w: cell.w, h: cell.h } : { w: 1, h: 1 };
  }

  function loadBrowserImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Image failed to load"));
      image.src = src;
    });
  }

  // The image of a chosen file (docs/icon-upload.md decision 3): a data: address, so no CORS mode; it rejects what Chrome cannot decode.
  function decodePicture(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Image failed to load"));
      image.src = src;
    });
  }

  function createBrowserCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function createChromeTile(item) {
    const [label, icon] = CHROME_TILES[item.role];
    const button = createNode("button", "chrome-tile");
    button.type = "button";
    button.dataset.widgetId = item.id;
    button.dataset.chromeRole = item.role;
    button.dataset.tooltipTrigger = "";
    button.dataset.tooltipLabel = label;
    button.setAttribute("aria-label", label);
    if (item.role === "edit") button.setAttribute("aria-pressed", String(editMode()));
    else if (item.role === "add" && editMode() && hiddenMetrics().length > 0) {
      button.setAttribute("aria-haspopup", "menu"); // spec § Add menu: it opens the Add menu instead of the dialog
      button.setAttribute("aria-expanded", String(addMenuRoot() !== null));
      if (addMenuRoot() !== null) button.setAttribute("aria-controls", "add-menu");
    }
    button.appendChild(createIconNode(icon, { size: 20 }));
    return button;
  }

  function createRemoveBadge(item) {
    const hidden = item.type === "weather-metric";
    const label = hidden ? metricLabels()[weatherMetricKey(item.id)] : item.label;
    const badge = createNode("button", "tile-remove");
    badge.type = "button";
    badge.dataset.removeFor = item.id;
    badge.setAttribute("aria-label", hidden ? `Hide ${label}` : `Delete ${label}`);
    badge.appendChild(createIconNode("minus", { size: 12 }));
    return badge;
  }

  return {
    createFavoriteTile,
    createIconButton,
    createChromeTile,
    createRemoveBadge,
    createFavoriteLetterNode,
    createFavoriteIconNode,
    markTextAlign,
    attachDefaultFaviconCheck,
    getDefaultFaviconChecker,
    loadBrowserImage,
    decodePicture,
    createBrowserCanvas,
    displayedSize,
    isPictureMissing,
    pictureFailed: (mark) => brokenPictures.has(mark)
  };
}
