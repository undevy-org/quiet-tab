// The window of Add link and Edit link (docs/link-window.md): a live tile on a stage, the fields and rows of the first screen, and its steps.
// DOM only. The draft and its checks are linkDraft.js; what belongs to the page (the tile, storage, announcements) comes in as `deps`.
import { gridColors, readColor, writeColor } from "./colorValue.js";
import { tileFillChannels } from "./favoriteColor.js";
import { getFavoriteLetter } from "./favoriteIcon.js";
import { keepOneEmoji } from "./favoritesShared.js";
import { createLatestRead } from "./iconPicture.js";
import { createIconNode } from "./icons.js";
import {
  autoSource, COLOR_UNREADABLE, colorMark, createLinkDraft, draftFault, draftPayload, draftPictureMark, draftResult, draftTile, enterCustomColor, iconFault, mergeSquares, NO_ROOM_NOTE, sizeLimits, SMALL_TILE_NOTE,
  takeOwnColor
} from "./linkDraft.js";
import {
  createNode, createPictureChoice, createRowChoice, createRowGroup, createTileStage, createWindowButton, createWindowField, createWindowShell, describeBy
} from "./windowShell.js";

const ADDRESS_PAUSE_MS = 300; // decision 2: the icon, the host and Auto follow the address after a pause
const WRITING_LOOK_MS = 200; // decision 10: as the shell's text of a working button, so both change at once
const FORM_ID = "link-form";
const ICON_NAMES = { favicon: "Site", letter: "Letter", emoji: "Emoji", custom: "Picture" };
const ICON_LINES = { favicon: "The site's own icon. If it has none, the first letter of the name.", letter: "The first letter of the name." };
export const SIZES = [
  ["1x1", "1×1", null, "1×1, 1 wide, 1 high"],
  ["1x2", "1×2", null, "1×2, 1 wide, 2 high"],
  ["2x1", "2×1", null, "2×1, 2 wide, 1 high"],
  ["2x2", "2×2", null, "2×2, 2 wide, 2 high"]
];
export const ALIGNMENTS = [["left", "Left"], ["center", "Center"], ["right", "Right"]];
const FORMATS = [["hex", "HEX"], ["rgb", "RGB"], ["hsl", "HSL"]];
const COPIED_MS = 1500;
const PICK_FAILED = "Couldn't pick a color. Try again.";
const COPY_FAILED = "Couldn't copy the color. Try again.";

// A label of a group with room for the reason why it is dimmed; `room.dataset.longest` keeps the height of its longest one.
export function createReasonLabel(id, text) {
  const row = createNode("div", "link-label");
  const name = createNode("span", null, text);
  name.id = id;
  const room = createNode("span", "link-label__why");
  const why = createNode("span");
  room.append(why);
  row.append(name, room);
  return { row, name, why, room };
}

// The look of a window from the press of its main button until the answer: the end of it is the function that comes back.
// Own timer for the body: after a wait for a file the button is marked already, and a quick write must not dim the window.
export function startWriting(root, screen, button, text) {
  const done = screen.busy(button, text);
  root.setAttribute("aria-busy", "true");
  const dim = setTimeout(() => { screen.body.dataset.writing = ""; }, WRITING_LOOK_MS);
  return () => {
    clearTimeout(dim);
    delete screen.body.dataset.writing;
    done();
    root.removeAttribute("aria-busy");
  };
}

export function createLinkWindow({ item, root, deps }) {
  const draft = createLinkDraft(item, item ? deps.displayedSize(item) : { w: 1, h: 1 });
  const opened = draftResult(draft); // before anything changes the draft
  const read = { url: draft.url, iconUrl: draft.iconUrl }; // the addresses as last read, behind the typing
  // Auto before the save: the colour last worked out, and what it was worked out from.
  const autoKey = (tile) => JSON.stringify([tile.url, tile.iconMode, tile.emoji, tile.customIconUrl, tile.iconUpload ?? null, Boolean(draft.picture)]);
  let auto = draft.opened.source === "auto" ? { key: autoKey(draftTile(draft, read)), color: draft.opened.backgroundColor } : { key: null };
  // A stored picture that is not on this computer has nothing to sample: its colour stays, as the service keeps it.
  // (the tile carries the mark of the picture with any icon)
  const missing = (tile) => tile.iconMode === "custom" && Boolean(tile.iconUpload) && !draft.picture && !deps.storedPicture(tile.iconUpload);
  let stages = []; // those of the shown step: one, or the light and the dark one of Custom color
  let drawn = []; // { tile, key, link } for each: what stands on it, so that an icon is not made again while nothing it is made of changed
  let colorView = null; // of the step Custom color, while it is shown
  let cameBack = false; // from Custom color: the step Color works its mark out again
  let afterDraw = () => {}; // the first screen: its rows follow the tile
  let nameSource = () => {}; // the step Color: the line under Auto follows a file that is read there
  let addressTimer = 0;
  let writing = false;
  // A read of a file is part of the draft, not of the step: it goes on while the person is elsewhere.
  const latest = createLatestRead();
  let slowTimer = 0;
  let reading = null; // null, "started" or "slow"
  let fileError = "";
  let waiting = null; // Add or Save pressed while a file is read: ends the wait of the button
  let send = null; // the press of Add or Save
  let clearFirstScreen = () => {}; // every error that stands on it
  let failedWrite = null; // { screen, draft }: the error of a write goes with any change of the draft
  let errorScreen = null; // the screen whose line holds the error of a file
  let iconView = null; // draws the step Icon, while it is shown
  let openScreen = null; // the screen of the step on top
  let depth = 0; // the steps open over the first screen, as of the last step opened or left: tells Back from a redraw
  // A button of the mouse is down. The events of the mouse, not of the pointer: a tap has its pointerup before the field is left.
  let pressed = false;
  const RELEASES = ["mouseup", "dragend", "contextmenu"];
  const listeners = new AbortController();
  const capture = { capture: true, signal: listeners.signal };
  window.addEventListener("mousedown", () => { pressed = true; }, capture);
  for (const type of RELEASES) window.addEventListener(type, () => { pressed = false; }, capture);

  const shell = createWindowShell(root, { onClose: () => deps.close(), isBusy: () => writing,
    isDirty: () => reading !== null || draftResult(draft) !== opened, movable: true, wide: "stage" });
  // Asked at every draw, which follows a change of the draft; the address of the link is drawn after a pause, so typing it asks too.
  function forgetWriteError() {
    if (!failedWrite || JSON.stringify(draft) === failedWrite.draft) return;
    failedWrite.screen.clear();
    failedWrite = null;
  }

  function currentTile() {
    const tile = draftTile(draft, read);
    if (tile.backgroundColorSource !== "auto") return tile;
    const color = missing(tile) ? draft.opened.backgroundColor : auto.key === autoKey(tile) ? auto.color : null;
    if (color) return draftTile(draft, { ...read, autoColor: color });
    if (!tile.address) tile.backgroundColorSource = "none"; // an emoji or a file that gives no colour, or not yet
    return tile;
  }

  function followAuto() {
    const tile = draftTile(draft, read);
    if (tile.backgroundColorSource !== "auto" || missing(tile)) return;
    const key = autoKey(tile);
    if (auto.key === key) return;
    const mine = (auto = { key });
    deps.autoColor({ ...tile }, draft.picture).then((color) => {
      if (auto !== mine || listeners.signal.aborted || !color) return;
      mine.color = color;
      draw();
    }, () => {});
  }

  // What a press does not move until it has ended: the click of the same press must find its button where it was.
  function afterPress(run) {
    if (!pressed) return run();
    const done = new AbortController();
    listeners.signal.addEventListener("abort", () => done.abort(), { signal: done.signal }); // nothing waits past the window
    const end = () => {
      done.abort();
      setTimeout(() => listeners.signal.aborted || run()); // after the click of the same press
    };
    for (const type of RELEASES) window.addEventListener(type, end, { capture: true, signal: done.signal });
  }

  // The message of a field, brought into view; then the control in focus, which the scroll may have taken away.
  function showFault(field, message) {
    field.setError(message);
    field.querySelector(".window__error").scrollIntoView({ block: "nearest" });
    document.activeElement?.scrollIntoView({ block: "nearest" });
  }

  // The error of a file that was read while the step was left: in the line of the screen that is open. The step itself has a place for it.
  function showFileError(screen) {
    if (!fileError || iconView || errorScreen === screen) return;
    colorView?.quiet(); // one error in the window
    errorScreen?.clear();
    errorScreen = screen;
    clearFirstScreen();
    queueMicrotask(() => errorScreen === screen && screen.fail(fileError)); // the screen is in the page by then
  }

  // Back brings it to the screen that is open now. The page updates every screen too (a change of the theme, a return to the tab): nothing moves then.
  function fileErrorAfterBack(screen) {
    if (shell.depth === depth) return;
    depth = shell.depth;
    showFileError(screen);
  }

  function clearFileError() {
    fileError = "";
    errorScreen?.clear();
    errorScreen = null;
  }

  function endRead() {
    clearTimeout(slowTimer);
    slowTimer = 0;
    reading = null;
  }

  function dropWait() {
    waiting?.();
    waiting = null;
  }

  // The read a press waited for has ended well: the draft as it is now is checked and written, on the first screen.
  function resume() {
    const end = waiting;
    if (!end) return;
    waiting = null;
    while (shell.back());
    send(); // marks the button before the wait ends, so that it never reads Add in between
    end();
  }

  // Another icon, Remove picture and the close of the window: the read, its error and an Add or Save that waits for it go.
  function dropRead() {
    latest.drop();
    endRead();
    dropWait();
    clearFileError();
  }

  function createGlobe() {
    const globe = createNode("span", "link-globe");
    globe.append(createIconNode("globe", { size: 28 }));
    return globe;
  }

  const letterUnder = new WeakMap(); // the globe that stands in the place of a letter -> that letter

  // Without a name and an address there is no letter to take, also when a picture did not load: the globe stands there (decision 2).
  function fitLetter(node, link) {
    const letter = letterUnder.get(node) ?? (node.classList.contains("favorite-letter") ? node : null);
    if (!letter) return node;
    if (link.label) {
      letter.textContent = getFavoriteLetter(link);
      return letter;
    }
    if (node !== letter) return node;
    const globe = createGlobe();
    letterUnder.set(globe, letter);
    return globe;
  }

  function draw() {
    const next = currentTile();
    // Without an address there is no site to take an icon from; a letter still needs a name (decision 2).
    const globe = !next.address && next.iconMode === "favicon"; // a letter without a name: fitLetter
    // `chosen`: the same mark is a letter until the file of it is here
    const key = JSON.stringify([next.iconMode, next.url, next.emoji, next.customIconUrl, next.iconUpload ?? null, Boolean(draft.picture), globe]);
    const size = { w: draft.w, h: draft.h };
    drawn = stages.map((stage, i) => {
      const same = drawn[i]?.key === key;
      const link = same ? Object.assign(drawn[i].link, next) : { ...next }; // a picture that fails late takes its letter from the link it was made with
      const icon = same ? drawn[i].tile.firstElementChild : globe ? createGlobe() : undefined;
      const tile = deps.drawTile(link, size, icon, draft.picture);
      const node = tile.firstElementChild;
      const fit = fitLetter(node, link);
      if (fit !== node) node.replaceWith(fit);
      // A picture that fails becomes a letter (the listener of the tile runs first): the stage looks at it again.
      else if (!same && node.tagName === "IMG") node.addEventListener("error", () => listeners.signal.aborted || draw());
      stage.show(tile, size);
      return { tile, key, link };
    });
    followAuto();
    afterDraw();
    nameSource();
    forgetWriteError();
  }

  function show(next) {
    stages = next;
    draw();
  }

  function readAddress() {
    clearTimeout(addressTimer);
    // Chrome sends change and blur to a field in focus that is being removed: the close of the window reads nothing.
    if (listeners.signal.aborted || read.url === draft.url) return;
    read.url = draft.url;
    draw();
  }

  // One for all steps: in the wide look it stands on the left while they change.
  const stage = createTileStage();
  const oneStage = { node: stage, stages: [stage] };

  // The tile in the light theme and in the dark one, whatever the theme of the page (decision 7).
  const pair = createNode("div", "link-pair");
  pair.dataset.still = "";
  const both = ["light", "dark"].map((theme) => {
    const half = createTileStage();
    half.dataset.sample = theme;
    return half;
  });
  pair.append(...both);
  const themePair = { node: pair, stages: both };

  // Every screen shows the stage, or the pair in its place.
  const stepOf = (name, title, build, own = oneStage) => ({
    name,
    title,
    build(screen) {
      openScreen = screen;
      depth = shell.depth;
      screen.side(own.node);
      const hooks = build(screen);
      show(own.stages);
      return { ...hooks, update: () => { openScreen = screen; show(own.stages); hooks.update?.(); fileErrorAfterBack(screen); } };
    }
  });

  const sizeStep = stepOf("size", "Size and text", ({ body }) => {
    const sizes = deps.segmented("size", SIZES, `${draft.w}x${draft.h}`);
    sizes.setAttribute("aria-label", "Size");
    const onTile = createReasonLabel("link-on-tile", "On tile");
    const chips = deps.toggles([
      ["showName", "Name", "Name on tile", draft.showName],
      ["showLink", "Link", "Link on tile", draft.showLink]
    ]);
    chips.setAttribute("aria-labelledby", onTile.name.id);
    const alignment = createReasonLabel("link-alignment", "Alignment");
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
    // A reason that wraps in a large font takes its lines at every size: the card is as high.
    onTile.room.dataset.longest = NO_ROOM_NOTE;
    alignment.room.dataset.longest = SMALL_TILE_NOTE; // its only reason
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

  const iconStep = stepOf("icon", "Icon", (screen) => {
    const { body } = screen;
    const copy = deps.pictureCopy;
    const current = currentTile();
    const letter = current.label ? getFavoriteLetter(current) : "A";
    const art = (name, text) => createNode("span", `link-art link-art--${name}`, text);
    const choice = createPictureChoice({
      look: "icon",
      legend: "Icon",
      name: "iconMode",
      options: Object.entries(ICON_NAMES).map(([value, text]) => ({
        value,
        text,
        picture: art(value, { favicon: letter, letter, emoji: "🚀", custom: "" }[value])
      })),
      value: draft.iconMode,
      change(value) {
        draft.iconMode = value;
        dropRead(); // another icon stops a read
        emojiField.setError("");
        addressField.setError("");
        read.iconUrl = draft.iconUrl;
        draw();
        paint();
        if (value !== "emoji") return;
        // In a low window the field comes into view with its hint (docs/emoji-icon.md AS-EMI-15).
        emojiHint.scrollIntoView({ block: "nearest" });
        document.activeElement?.scrollIntoView({ block: "nearest" });
      }
    });
    const hint = (name, text = "") => {
      const line = createNode("p", `window__note link-hint link-hint--${name}`, text);
      line.id = `link-hint-${name}`;
      return line;
    };
    const textInput = (id, name, value) => {
      const node = createNode("input");
      Object.assign(node, { id, name, type: "text", value, autocomplete: "off", spellcheck: false });
      return node;
    };

    const note = hint("note");
    const emoji = textInput("link-emoji", "emoji", draft.emoji);
    const emojiField = createWindowField({ label: "Emoji", input: emoji });
    const emojiHint = hint("emoji", deps.emojiHint);
    describeBy(emoji, emojiHint);
    // One emoji stays in the field after every edit, once a composition is over (docs/emoji-icon.md decision 3).
    const typed = (composing) => {
      const kept = composing ? null : keepOneEmoji(emoji.value, emoji.selectionEnd);
      if (kept && kept.value !== emoji.value) {
        emoji.value = kept.value;
        emoji.setSelectionRange(kept.caret, kept.caret);
      }
      draft.emoji = emoji.value;
      emojiField.setError("");
      draw();
    };
    emoji.addEventListener("input", (event) => typed(event.isComposing));
    emoji.addEventListener("compositionend", () => typed(false));

    const address = textInput("link-icon-url", "customIconUrl", draft.iconUrl);
    Object.assign(address, { inputMode: "url", placeholder: "https://example.com/icon" });
    const addressField = createWindowField({ label: "Picture address", input: address });
    // The message of the value of a field, "" for one that reads; an empty field waits for Add.
    const faultOf = (input) => {
      const fault = input.value.trim() === "" ? null : iconFault(draft);
      return fault?.field === input.name ? fault.message : "";
    };
    // The one error of the window: that of a file and those of the first screen go.
    const complain = (field, message) => {
      clearFileError();
      clearFirstScreen();
      paint();
      showFault(field, message);
    };
    address.addEventListener("input", () => {
      draft.iconUrl = address.value;
      addressField.setError("");
    });
    address.addEventListener("change", () => {
      if (!iconView) return; // the step is left: Chrome is removing the field (leave() has read it)
      read.iconUrl = draft.iconUrl;
      draw();
      const left = address.value;
      afterPress(() => {
        if (!address.isConnected || address.value !== left) return; // the press may have taken the field away
        const message = faultOf(address);
        if (message) complain(addressField, message);
      });
    });
    // Enter settles the value and goes one level back, or shows what is wrong with it (decision 12).
    for (const [input, node] of [[emoji, emojiField], [address, addressField]]) {
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        if (event.repeat) return;
        const message = faultOf(input);
        if (!message) return shell.back();
        if (input === address) {
          read.iconUrl = draft.iconUrl;
          draw();
        }
        complain(node, message);
      });
    }

    const thumb = createNode("span", "link-card__thumb");
    const fileName = createNode("span", "link-card__name");
    const remove = createNode("button", "icon-button");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove picture");
    remove.append(createIconNode("x"));
    const card = createNode("div", "link-card");
    card.append(thumb, fileName, remove);
    const missingNote = hint("missing", copy.missing);
    const file = createNode("input");
    Object.assign(file, { type: "file", accept: "image/*", hidden: true });
    const choose = createWindowButton(copy.choose, { icon: "upload", kind: "soft", press: () => file.click() });
    const chooseText = choose.querySelector(".window-button__text");
    const fileNote = createNode("p", "window__note window__error link-file-error");
    fileNote.id = "link-file-error";
    fileNote.setAttribute("role", "alert");
    const rules = hint("rules", copy.rules);
    // A stored mark: what happens here reaches the other computers.
    const stays = hint("stays", draft.opened.iconUpload ? `${copy.stays} ${copy.elsewhere}` : copy.stays);

    function paint() {
      const mode = draft.iconMode;
      const custom = mode === "custom";
      const mark = custom ? draftPictureMark(draft) : null;
      const picture = mark ? (draft.picture ?? deps.storedPicture(mark)) : null;
      const missing = Boolean(mark) && !picture;
      note.textContent = ICON_LINES[mode] ?? "";
      note.hidden = !ICON_LINES[mode];
      emojiField.hidden = emojiHint.hidden = mode !== "emoji";
      addressField.hidden = !custom || Boolean(mark);
      card.hidden = !mark;
      missingNote.hidden = !missing;
      choose.hidden = !custom || Boolean(picture);
      rules.hidden = !custom || Boolean(mark);
      // Shown with a file; and after a stored one was removed, for what it says about the other computers.
      stays.hidden = !custom || !(picture || (draft.picture === null && draft.opened.iconUpload));
      // not `busy` of the shell: the button takes another file while one is read, and the latest wins
      choose.toggleAttribute("data-reading", reading !== null);
      choose.toggleAttribute("data-working", reading === "slow");
      chooseText.textContent = reading === "slow" ? copy.reading : copy.choose;
      const shownError = custom ? fileError : "";
      if (fileNote.textContent !== shownError) fileNote.textContent = shownError; // the same text again would be announced again
      const about = missing ? [missingNote] : [rules, stays].filter((node) => !node.hidden);
      describeBy(choose, ...(shownError ? [fileNote] : []), ...about);
      describeBy(remove, missing ? missingNote : stays);
      if (picture) {
        if (thumb.firstElementChild?.getAttribute("src") !== picture.data) {
          const image = createNode("img");
          image.alt = "";
          image.src = picture.data;
          thumb.replaceChildren(image);
        }
      } else if (missing) {
        const tile = currentTile();
        thumb.replaceChildren(fitLetter(createNode("span", "favorite-letter", getFavoriteLetter(tile)), tile)); // as on the stage
      }
      fileName.textContent = picture ? picture.name : copy.missingName; // a file name is only ever text
      fileName.title = fileName.textContent; // the line is cut with an ellipsis
    }

    file.addEventListener("change", () => {
      const [picked] = file.files;
      file.value = ""; // the same file can be chosen again
      // The window of the system may outlive the step: what is being written, or a closed window, takes no other file.
      if (!picked || writing || listeners.signal.aborted) return;
      clearFileError();
      addressField.setError("");
      reading ??= "started";
      slowTimer ||= setTimeout(() => {
        reading = "slow";
        iconView?.paint();
        deps.announce(copy.reading); // the button has no aria-busy: the shell takes no press on such a button, and another file can be chosen
      }, deps.slowReadMs);
      paint();
      latest.start(deps.readPicture(picked), {
        done(picture) {
          endRead();
          draft.picture = picture;
          draw();
          iconView?.chosen();
          deps.announce(`Picture chosen: ${picture.name}`);
          resume();
        },
        fail(reason) {
          endRead();
          dropWait();
          fileError = reason.message;
          if (iconView) {
            clearFirstScreen(); // one error in the window
            iconView.failed();
          } else showFileError(openScreen);
        }
      });
    });
    remove.addEventListener("click", () => {
      dropRead();
      draft.picture = null;
      draw();
      paint();
      choose.focus();
    });

    body.append(choice, note, emojiField, emojiHint, addressField, card, missingNote, file, choose, fileNote, rules, stays);
    iconView = {
      paint,
      // Add or Save found the fault: the window has opened the step for it.
      complain(name, message) {
        const [input, node] = name === "emoji" ? [emoji, emojiField] : [address, addressField];
        input.focus();
        complain(node, message);
      },
      chosen() {
        // The focus moves only if the person has not gone elsewhere; the address field goes away with the choice.
        const atRest = [choose, address, document.body, null].includes(document.activeElement);
        addressField.setError("");
        paint();
        if (atRest) remove.focus();
      },
      failed() {
        addressField.setError("");
        paint();
        fileNote.scrollIntoView({ block: "nearest" });
      }
    };
    paint();
    return {
      // Leaving the step is leaving its fields.
      leave() {
        iconView = null;
        read.iconUrl = draft.iconUrl;
      }
    };
  });

  const customStep = stepOf("custom-color", "Custom color", ({ body }) => {
    const label = createNode("label", "link-label", "Color value");
    label.htmlFor = "link-color-value";
    const formats = deps.segmented("colorFormat", FORMATS, draft.colorFormat);
    formats.setAttribute("aria-label", "Color format");
    const swatch = createNode("input", "favorite-color-input");
    Object.assign(swatch, { type: "color", name: "backgroundColor", value: draft.color });
    swatch.setAttribute("aria-label", "Open the color window");
    const text = createNode("input", "favorite-input");
    text.classList.add("color-value");
    Object.assign(text, { id: label.htmlFor, name: "colorValue", type: "text", autocomplete: "off", spellcheck: false });
    const copy = deps.colorButton("color-copy", "Copy color", "copy");
    copy.append(createIconNode("check"));
    const pick = deps.colorButton("color-pick", "Pick a color from the screen", "pipette");
    pick.hidden = typeof window.EyeDropper !== "function";
    const row = createNode("div", "link-color-row");
    row.append(swatch, text, copy, pick);
    const hint = createNode("p", "window__note link-hint link-color-hint", "Softened so the tile reads well in light and dark.");
    const error = createNode("p", "window__note window__error link-hint link-color-error"); // in the page only while there is one
    error.id = "link-color-error";
    error.setAttribute("role", "alert");
    const written = () => writeColor(draft.color, draft.colorFormat);
    // The colour a person settled on: what an unreadable text gives way to. A part of a value that happens to read while it is typed is not one.
    let settled;
    const settleOn = () => { settled = { color: draft.color, manualColor: draft.manualColor }; };
    let picking = null;
    let copyRun = 0; // the last press wins; a change of the value or of the format ends the mark and drops a late answer
    let copiedTimer = 0;

    function endCopy() {
      copyRun += 1;
      clearTimeout(copiedTimer);
      copy.removeAttribute("data-copied");
    }
    function clearError() {
      error.remove();
      hint.hidden = false;
      text.removeAttribute("aria-invalid");
      text.removeAttribute("aria-describedby");
    }
    // In the place of the hint. One that stands already is not put in again: it would be said twice.
    function fail(message, { value = false, scroll = true, keepOthers = false } = {}) {
      if (!error.isConnected || error.textContent !== message) {
        clearError();
        if (!keepOthers) {
          clearFileError();
          clearFirstScreen();
        }
        error.textContent = message;
        hint.hidden = true;
        hint.after(error);
        if (value) {
          text.setAttribute("aria-invalid", "true");
          describeBy(text, error);
        }
      }
      if (scroll && error.isConnected) error.scrollIntoView({ block: "nearest" });
    }
    function paint() {
      swatch.value = draft.color;
      endCopy();
      draw();
    }
    // A colour that reads: the text stays as typed.
    function accept(hex) {
      takeOwnColor(draft, hex);
      copy.removeAttribute("aria-disabled");
      clearError();
      paint();
    }
    function take(hex) {
      accept(hex);
      text.value = written();
      settleOn();
    }
    function revert() {
      Object.assign(draft, settled);
      draft.colorText = null;
    }
    function restore() {
      revert();
      copy.removeAttribute("aria-disabled");
      clearError();
      text.value = written();
      paint();
    }
    // Untouched text is not read back: HSL has whole numbers only, and the colour would drift.
    function settle(scroll) {
      if (text.value === written() && draft.colorText === null) {
        settleOn();
        return true;
      }
      const hex = readColor(text.value);
      if (hex) take(hex);
      else fail(COLOR_UNREADABLE, { value: true, scroll });
      return hex !== null;
    }

    text.addEventListener("input", (event) => {
      const hex = readColor(text.value);
      const pasted = ["insertFromPaste", "insertFromDrop"].includes(event.inputType);
      if (hex) {
        accept(hex);
        if (pasted) settleOn();
        return;
      }
      revert();
      draft.colorText = text.value;
      copy.setAttribute("aria-disabled", "true"); // not `disabled`: it stays a stop of Tab and is heard as unavailable
      paint();
      if (pasted) fail(COLOR_UNREADABLE, { value: true });
      else if (!text.hasAttribute("aria-invalid")) clearError(); // that of Copy; the error of a file stays until another takes its place
    });
    // Not for a field that goes with its step: the error of its text would take away that of a file.
    text.addEventListener("change", () => colorView && settle(false));
    text.addEventListener("focusin", () => text.select()); // a press that brings the focus selects too: Chrome keeps the selection
    text.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      if (!event.repeat && settle(true)) shell.back();
    });
    for (const type of ["input", "change"]) swatch.addEventListener(type, () => take(swatch.value));
    formats.addEventListener("change", ({ target }) => {
      draft.colorFormat = target.value;
      restore();
    });
    copy.addEventListener("click", async () => {
      if (copy.getAttribute("aria-disabled") === "true") return;
      clearError(); // an earlier error goes first, so the same one is said again
      endCopy();
      const run = copyRun;
      let copied = true;
      try {
        await navigator.clipboard.writeText(written());
      } catch {
        copied = false;
      }
      if (run !== copyRun || listeners.signal.aborted) return;
      if (!copied) return fail(COPY_FAILED);
      copy.toggleAttribute("data-copied", true); // both icons stay in the button: replacing the one under a press would lose the click
      copiedTimer = setTimeout(() => copy.removeAttribute("data-copied"), COPIED_MS);
      deps.announce("Color copied");
    });
    pick.addEventListener("click", () => {
      const run = deps.pickColor(); // null while another picker is open
      if (!run) return;
      picking = run;
      if (!text.hasAttribute("aria-invalid")) clearError(); // an error of the last try or of a copy
      run.answer.then((hex) => {
        if (picking !== run || !hex) return;
        take(hex);
        deps.announce(`Color set to ${hex}`);
      }, () => {
        if (picking !== run) return;
        if (text.hasAttribute("aria-invalid")) restore();
        fail(PICK_FAILED);
      });
    });

    settleOn();
    body.append(label, formats, row, hint);
    text.value = draft.colorText ?? written();
    if (draft.colorText !== null) {
      copy.setAttribute("aria-disabled", "true");
      fail(COLOR_UNREADABLE, { value: true, scroll: false, keepOthers: true }); // not a new one: that of a file still waits in Icon
    }
    colorView = {
      complain(message) {
        fail(message, { value: true });
        document.activeElement?.scrollIntoView({ block: "nearest" });
      },
      quiet() {
        if (text.hasAttribute("aria-invalid")) restore();
        else clearError();
      }
    };
    return {
      focus: () => text,
      // As the closing of the dialog did: an open picker closes, a late answer says nothing, no error comes back with the step.
      leave() {
        colorView = null;
        cameBack = true;
        picking?.abort();
        picking = null;
        endCopy();
      }
    };
  }, themePair);

  // One choice in two groups: the rows and the colours of the other links (decision 5).
  const colorStep = stepOf("color", "Color", ({ body }) => {
    const squares = mergeSquares(gridColors(deps.items(), draft.id, Infinity));
    const rows = createRowChoice({
      legend: "Color",
      name: "backgroundColorSource",
      options: [
        { value: "none", text: "None" },
        { value: "auto", text: "Auto", note: autoSource(draft) },
        { value: "manual", text: "Custom color", open: (input) => shell.open(customStep, { from: input }) }
      ],
      change(value) {
        if (value === "manual") enterCustomColor(draft, currentTile());
        else {
          draft.source = value;
          draft.colorText = null;
        }
        draw();
      }
    });
    const source = rows.querySelector(".row__note");
    nameSource = () => { source.textContent = autoSource(draft); };
    body.append(rows);
    if (squares.length > 0) {
      const name = createNode("div", "link-label", "In your grid");
      name.id = "link-squares-name";
      const group = createNode("div", "link-squares");
      group.setAttribute("role", "group");
      group.setAttribute("aria-labelledby", name.id);
      for (const hex of squares) {
        const square = createNode("label", "link-square");
        const input = createNode("input");
        Object.assign(input, { type: "radio", name: "backgroundColorSource", value: hex });
        input.setAttribute("aria-label", hex);
        const fill = createNode("span", "link-dot"); // the one formula of the fill
        fill.classList.add("link-square__fill");
        const { hue, saturation } = tileFillChannels(hex);
        fill.style.setProperty("--tile-hue", String(hue));
        fill.style.setProperty("--tile-saturation", String(saturation));
        square.append(input, fill, createIconNode("check", { size: 16 }));
        group.append(square);
      }
      // The marked square sends no `change`, and by Space no `click` either; it takes its colour all the same.
      const choose = (event) => {
        if (event.type === "keydown" && event.key !== " ") return;
        if (!event.target.matches("input")) return;
        takeOwnColor(draft, event.target.value);
        draw();
      };
      for (const type of ["change", "click", "keydown"]) group.addEventListener(type, choose);
      body.append(name, group);
    }
    // Worked out when the step is shown, not while a person moves in it.
    const mark = () => {
      const found = colorMark(draft, squares);
      const value = found === "custom" ? "manual" : found;
      for (const input of body.querySelectorAll('input[name="backgroundColorSource"]')) input.checked = input.value === value;
    };
    mark();
    // Back from Custom color, not a return to the tab.
    return { update: () => { if (cameBack) mark(); cameBack = false; } };
  });

  // `fill`: the channels of the circle, null where there is none. Auto without an address has no colour: no circle, as the tile.
  function colorValue(fill) {
    const value = createNode("span", "row__value link-value");
    if (draft.source === "none") value.append("None");
    else {
      if (fill) {
        const dot = createNode("span", "link-dot");
        dot.style.setProperty("--tile-hue", String(fill.hue));
        dot.style.setProperty("--tile-saturation", String(fill.saturation));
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
      screen.side(stage);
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
          forgetWriteError();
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
      // A press on a row reads the address first, and the colour of Auto may answer during it: the nodes of a row must stay for the click. So
      // they are made anew only when what they show has changed, and never while a button of the mouse is down.
      const values = () => afterPress(() => {
        const { backgroundColorSource, backgroundColor } = currentTile();
        const dot = draft.source !== "none" && backgroundColorSource !== "none" ? tileFillChannels(backgroundColor) : null;
        const next = JSON.stringify([draft.iconMode, draft.source, dot, draft.w, draft.h]);
        if (next === shown) return;
        shown = next;
        iconRow.set({ value: ICON_NAMES[draft.iconMode] });
        colorRow.set({ value: colorValue(dot) });
        sizeRow.set({ value: `${draft.w}×${draft.h}` });
      });

      // The fields and the button belong to it by `form`: a wrapper would take them out of the spacing of the window.
      const form = createNode("form", "link-form");
      form.id = FORM_ID;
      form.noValidate = true;
      form.dataset.favoriteForm = item ? "edit" : "add";
      const button = createWindowButton(item ? "Save" : "Add");
      button.type = "submit";
      button.setAttribute("form", FORM_ID);

      clearFirstScreen = () => {
        for (const node of Object.values(fields)) node.setError("");
        screen.clear();
        failedWrite = null;
      };

      // Under its field. The icon and the colour open their step, the colour both levels, so that Back leads the usual way (decision 9).
      function fault({ field, message }) {
        if (fields[field]) {
          (field === "url" ? url : name).focus();
          showFault(fields[field], message);
        } else if (field === "emoji" || field === "customIconUrl") {
          shell.open(iconStep, { from: iconRow });
          iconView.complain(field, message);
        } else if (field === "backgroundColor") {
          shell.open(colorStep, { from: colorRow });
          shell.open(customStep, { from: root.querySelector('input[name="backgroundColorSource"][value="manual"]') });
          colorView.complain(message);
        } else if (message) { // none: the page was busy with another write
          screen.fail(message, button);
          failedWrite = { screen, draft: JSON.stringify(draft) };
          button.focus();
          button.scrollIntoView({ block: "nearest" }); // it has the focus already, and the message pushed it down
        }
      }

      send = async () => {
        if (writing) return;
        readAddress();
        clearFileError();
        clearFirstScreen();
        // While a file is read the icon cannot be judged yet; the rest is told at once (decision 9).
        const found = draftFault(draft, { icon: !reading });
        if (found) return fault(found);
        if (reading) {
          waiting ??= screen.busy(button, deps.pictureCopy.reading, { hold: false }); // fields and rows work
          if (reading === "slow") deps.announce(deps.pictureCopy.reading); // else the timer of the choice says it
          return;
        }
        writing = true;
        const end = startWriting(root, screen, button, item ? "Saving…" : "Adding…");
        let result;
        try {
          result = await deps.save({ ...draftPayload(draft), w: draft.w, h: draft.h });
        } finally {
          writing = false;
          end();
        }
        if (result.ok) deps.onSaved(result.id);
        else if (result.gone) deps.onGone();
        else fault(result);
      };
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        send();
      });

      screen.body.append(fields.url, fields.label, rows, form);
      screen.foot.append(screen.lines, button);
      afterDraw = values;
      openScreen = screen;
      show(oneStage.stages);
      return { update: () => { openScreen = screen; show(oneStage.stages); fileErrorAfterBack(screen); } };
    }
  };

  return {
    shell,
    focus: () => shell.open(linkStep),
    dispose() {
      clearTimeout(addressTimer);
      listeners.abort();
      dropRead();
      shell.dispose();
    }
  };
}
