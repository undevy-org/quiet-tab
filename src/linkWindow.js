// The window of Add link and Edit link (docs/link-window.md): a live tile on a stage, the fields and rows of the first screen, and its steps.
// DOM only. The draft and its checks are linkDraft.js; what belongs to the page (the tile, storage, announcements) comes in as `deps`.
import { tileFillChannels } from "./favoriteColor.js";
import { getFavoriteLetter } from "./favoriteIcon.js";
import { createIconNode } from "./icons.js";
import { createLinkDraft, draftFault, draftPayload, draftTile, sizeLimits } from "./linkDraft.js";
import { createNode, createRowGroup, createTileStage, createWindowButton, createWindowField, createWindowShell, describeBy } from "./windowShell.js";

const ADDRESS_PAUSE_MS = 300; // decision 2: the icon, the host and Auto follow the address after a pause
const FORM_ID = "link-form";
const ICON_NAMES = { favicon: "Site", letter: "Letter", emoji: "Emoji", custom: "Picture" };
const SIZES = [
  ["1x1", "1×1", null, "1×1, 1 wide, 1 high"],
  ["1x2", "1×2", null, "1×2, 1 wide, 2 high"],
  ["2x1", "2×1", null, "2×1, 2 wide, 1 high"],
  ["2x2", "2×2", null, "2×2, 2 wide, 2 high"]
];
const ALIGNMENTS = [["left", "Left"], ["center", "Center"], ["right", "Right"]];

export function createLinkWindow({ item, root, deps }) {
  const draft = createLinkDraft(item, item ? deps.displayedSize(item) : { w: 1, h: 1 });
  const read = { url: draft.url, iconUrl: draft.iconUrl }; // the addresses as last read, behind the typing
  const autoColor = draft.opened.source === "auto" ? draft.opened.backgroundColor : null;
  let stage = null; // the one of the shown step
  let drawn = null; // { tile, key, link }: what stands on it, so that an icon is not made again while nothing it is made of changed
  let afterDraw = () => {}; // the first screen: its rows follow the tile
  let addressTimer = 0;
  let writing = false;

  const shell = createWindowShell(root, { onClose: () => deps.close(), isBusy: () => writing });
  const currentTile = () => draftTile(draft, { autoColor, ...read });

  function createGlobe() {
    const globe = createNode("span", "link-globe");
    globe.append(createIconNode("globe", { size: 28 }));
    return globe;
  }

  function draw() {
    let link = currentTile();
    // Without an address there is no site to take an icon from; a letter still needs a name (decision 2).
    const ownIcon = (link.iconMode === "emoji" && link.emoji) || (link.iconMode === "custom" && (link.iconUpload || link.customIconUrl));
    const globe = !link.address && (link.iconMode === "favicon" || (!ownIcon && !draft.label.trim()));
    const key = JSON.stringify([link.iconMode, link.url, link.emoji, link.customIconUrl, link.iconUpload ?? null, globe]);
    const same = drawn?.key === key;
    if (same) link = Object.assign(drawn.link, link); // a picture that fails late takes its letter from the link it was made with
    const icon = same ? drawn.tile.firstElementChild : globe ? createGlobe() : undefined;
    if (icon?.classList.contains("favorite-letter")) icon.textContent = getFavoriteLetter(link);
    const size = { w: draft.w, h: draft.h };
    const tile = deps.drawTile(link, size, icon);
    drawn = { tile, key, link };
    stage.show(tile, size);
    afterDraw();
  }

  function show(next) {
    stage = next;
    draw();
  }

  function readAddress() {
    clearTimeout(addressTimer);
    if (read.url === draft.url) return;
    read.url = draft.url;
    draw();
  }

  // Every screen starts with the stage.
  const stepOf = (name, title, build = () => ({})) => ({
    name,
    title,
    build(screen) {
      const own = createTileStage();
      screen.body.append(own);
      const hooks = build(screen);
      show(own);
      return { ...hooks, update: () => { show(own); hooks.update?.(); } };
    }
  });

  const sizeStep = stepOf("size", "Size and text", ({ body }) => {
    const sizes = deps.segmented("size", SIZES, `${draft.w}x${draft.h}`);
    sizes.setAttribute("aria-label", "Size");
    const label = (id, text) => {
      const row = createNode("div", "link-label");
      const name = createNode("span", null, text);
      name.id = id;
      const why = createNode("span", "link-label__why");
      row.append(name, why);
      return { row, name, why };
    };
    const onTile = label("link-on-tile", "On tile");
    const chips = deps.toggles([
      ["showName", "Name", "Name on tile", draft.showName],
      ["showLink", "Link", "Link on tile", draft.showLink]
    ]);
    chips.setAttribute("aria-labelledby", onTile.name.id);
    const alignment = label("link-alignment", "Alignment");
    const align = deps.segmented("textAlign", ALIGNMENTS, draft.textAlign);
    align.setAttribute("aria-labelledby", alignment.name.id);

    // What the size cannot show stays in place, dimmed, keeps its choice and says why (decision 8).
    function limit() {
      const limits = sizeLimits(draft);
      const [name, link] = chips.querySelectorAll("input");
      name.disabled = limits.name;
      link.disabled = limits.link;
      for (const input of align.querySelectorAll("input")) input.disabled = limits.align;
      for (const [group, { why }, text] of [[chips, onTile, limits.tileNote], [align, alignment, limits.alignNote]]) {
        why.textContent = text ?? "";
        if (text) describeBy(group, why);
        else group.removeAttribute("aria-describedby");
      }
    }
    onTile.why.id = "link-on-tile-why";
    alignment.why.id = "link-alignment-why";
    limit();

    body.append(sizes, onTile.row, chips, alignment.row, align);
    body.addEventListener("change", ({ target }) => {
      if (target.name === "size") [draft.w, draft.h] = target.value.split("x").map(Number);
      else if (target.name === "textAlign") draft.textAlign = target.value;
      else draft[target.name] = target.checked;
      limit();
      draw();
    });
    return {};
  });

  const iconStep = stepOf("icon", "Icon");
  const colorStep = stepOf("color", "Color");

  function colorValue({ backgroundColorSource, backgroundColor }) {
    const value = createNode("span", "row__value link-value");
    if (draft.source === "none") value.append("None");
    else {
      // Auto without an address has no colour: no circle, as the tile.
      if (backgroundColorSource !== "none") {
        const dot = createNode("span", "link-dot");
        const { hue, saturation } = tileFillChannels(backgroundColor);
        dot.style.setProperty("--tile-hue", String(hue));
        dot.style.setProperty("--tile-saturation", String(saturation));
        value.append(dot);
      }
      value.append(draft.source === "auto" ? "Auto" : "Custom");
    }
    return value;
  }

  const linkStep = {
    name: "link",
    title: item ? "Edit link" : "Add link",
    build(screen) {
      const own = createTileStage();
      const input = (id, name, value, placeholder) => {
        const node = createNode("input");
        Object.assign(node, { id, name, type: "text", value, placeholder });
        node.setAttribute("form", FORM_ID);
        return node;
      };
      const url = input("link-url", "url", draft.url, "https://example.com");
      Object.assign(url, { inputMode: "url", autocomplete: "url", required: true });
      const name = input("link-label", "label", draft.label, item ? item.domain : "Optional");
      const fields = { url: createWindowField({ label: "Link", input: url }), label: createWindowField({ label: "Name", input: name }) };
      for (const [key, node] of [["url", url], ["label", name]]) {
        node.addEventListener("input", () => {
          draft[key] = node.value;
          fields[key].setError("");
          if (key === "label") return draw();
          clearTimeout(addressTimer);
          addressTimer = setTimeout(readAddress, ADDRESS_PAUSE_MS);
        });
      }
      url.addEventListener("change", readAddress);
      url.addEventListener("blur", readAddress);

      const rows = createRowGroup(
        [
          { text: "Icon", open: (row) => shell.open(iconStep, { from: row }) },
          { text: "Color", open: (row) => shell.open(colorStep, { from: row }) },
          { text: "Size and text", open: (row) => shell.open(sizeStep, { from: row }) }
        ],
        { label: "Tile" }
      );
      const [iconRow, colorRow, sizeRow] = rows.querySelectorAll(".row");
      let shown = "";
      const values = () => {
        const { backgroundColorSource, backgroundColor } = currentTile();
        const next = JSON.stringify([draft.iconMode, draft.source, backgroundColorSource, backgroundColor, draft.w, draft.h]);
        if (next === shown) return; // a press on a row reads the address first: its nodes must stay for the click
        shown = next;
        iconRow.set({ value: ICON_NAMES[draft.iconMode] });
        colorRow.set({ value: colorValue({ backgroundColorSource, backgroundColor }) });
        sizeRow.set({ value: `${draft.w}×${draft.h}` });
      };

      // The fields and the button belong to it by `form`: a wrapper would take them out of the spacing of the window.
      const form = createNode("form", "link-form");
      form.id = FORM_ID;
      form.noValidate = true;
      form.dataset.favoriteForm = item ? "edit" : "add";
      const button = createWindowButton(item ? "Save" : "Add");
      button.type = "submit";
      button.setAttribute("form", FORM_ID);

      function fault({ field, message }) {
        const node = fields[field];
        if (!node) return message ? screen.fail(message) : undefined;
        const control = field === "url" ? url : name;
        node.setError(message);
        node.querySelector(".window__error").scrollIntoView({ block: "nearest" });
        control.focus();
      }

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (writing) return;
        readAddress();
        screen.clear();
        const found = draftFault(draft);
        if (found) return fault(found);
        writing = true;
        const done = screen.busy(button, item ? "Saving…" : "Adding…");
        root.setAttribute("aria-busy", "true");
        let result;
        try {
          result = await deps.save({ ...draftPayload(draft), w: draft.w, h: draft.h });
        } finally {
          writing = false;
          done();
          root.removeAttribute("aria-busy");
        }
        if (result.ok) deps.onSaved(result.id);
        else if (result.gone) deps.onGone();
        else fault(result);
      });

      screen.body.append(own, fields.url, fields.label, rows, form);
      screen.foot.append(screen.lines, button);
      afterDraw = values;
      show(own);
      return { update: () => show(own) };
    }
  };

  return {
    shell,
    focus: () => shell.open(linkStep),
    dispose() {
      clearTimeout(addressTimer);
      shell.dispose();
    }
  };
}
