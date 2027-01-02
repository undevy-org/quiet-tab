// docs/settings-screen.md: the settings window of the Settings tile with its sections, the theme choice, the export of a grid and the import of a grid or bookmarks file.
import { BOOKMARKS_FILE_MAX_BYTES, chosenLinks, folderRows, readBookmarks } from "./bookmarksFile.js";
import { GRID_FILE_MAX_BYTES, GridFileError, gridFileName, isStarterGrid, readGridFile, writeGridFile } from "./gridFile.js";
import { redrawPicture } from "./iconPicture.js";
import {
  createNode, createPictureChoice, createRowChoice, createRowGroup, createSectionTiles, createWindowActions, createWindowButton, createWindowText,
  describeBy
} from "./windowShell.js";
import { missingLinks } from "./widgetsService.js";
import { ENSURED_IDS, INVALID_WIDGETS_MESSAGE } from "./widgetsStore.js";
import { MAX_FAVORITE_WIDGETS, NEWER_WIDGETS_MESSAGE, SYNC_WRITE_ERROR } from "./widgetsShared.js";

export function createSettingsScreen(deps) {
  const {
    chromeApi, widgetsStore, iconPictures, widgetsService, weatherLocationStore, weatherCacheStore, theme, cityStep,
    gearTileId, layoutResetMessage, busy, runDesktopMutation, renderFavorites, takeStoredDesk,
    showDesktopStatus, shownText, failureChipShown, decodePicture, createBrowserCanvas,
    knownCity, dropShownCity, holdCityFor, storedLocation,
    openDesktopDialog, closeDesktopDialog, desktopShell, desktopDialogRoot
  } = deps;

  // The window of the Settings tile (docs/app-settings.md decisions 7 to 9).
  const ABOUT_LINKS = [
    ["Privacy policy", "https://github.com/undevy-org/quiet-tab/blob/main/docs/privacy.md"],
    ["Source code", "https://github.com/undevy-org/quiet-tab"],
    ["Weather data by Open-Meteo", "https://open-meteo.com/"]
  ];

  function openSettings() {
    openDesktopDialog({ kind: "settings" }, { opener: { id: gearTileId(), badge: false } });
  }

  const THEMES = [["system", "System"], ["light", "Light"], ["dark", "Dark"]];

  const appVersion = () => chromeApi?.runtime?.getManifest?.().version;
  const themeName = () => THEMES.find(([value]) => value === theme.state.theme)[1];

  // The steps of the settings window (docs/window-shell.md).
  const settingsStep = {
    name: "settings",
    title: "Settings",
    build({ body }) {
      const version = appVersion();
      const cityName = () => knownCity()?.name ?? "Not chosen";
      const section = (step, value, icon, wide = false) => (
        { name: step.title, value, icon, wide, open: ({ currentTarget }) => desktopShell().choose(step, { from: currentTarget }) }
      );
      const sections = [appearanceStep, cityStep, backupStep, aboutStep];
      const tiles = createSectionTiles([
        section(appearanceStep, themeName(), "contrast"),
        section(cityStep, cityName(), "mapPin"),
        section(backupStep, "Export, import", "download", true),
        section(aboutStep, version ? `Version ${version}` : "", "info", true)
      ]);
      body.append(tiles);
      return {
        first: () => ({ step: appearanceStep, tile: tiles.firstElementChild }),
        current: (name) => tiles.setCurrent(sections.find((step) => step.name === name)?.title ?? null),
        update() {
          tiles.setValue("Appearance", themeName());
          tiles.setValue("City", cityName());
          if (desktopShell().step === "settings" || desktopShell().look === "wide") dropShownCity(); // the tile City is in view
        }
      };
    }
  };

  function createThemePicture(value) {
    const picture = createNode("span", "theme-picture");
    picture.dataset.look = value;
    for (let i = 0; i < 6; i += 1) picture.append(createNode("i"));
    return picture;
  }

  const appearanceStep = {
    name: "appearance",
    title: "Appearance",
    build(screen) {
      const group = createPictureChoice({
        legend: "Theme",
        name: "theme",
        options: THEMES.map(([value, text]) => ({ value, text, picture: createThemePicture(value) })),
        value: theme.state.theme,
        change: (value) => theme.choose(value)
      });
      screen.body.append(group, createNode("p", "window__note", "System follows your computer."));
      let failed = false;
      const update = () => {
        group.set(theme.state.theme);
        if (failed === Boolean(theme.state.failed)) return;
        failed = !failed;
        if (failed) screen.fail("Couldn't save the theme for your other devices.", group);
        else screen.clear();
      };
      update();
      return { update };
    }
  };

  const backupStep = {
    name: "backup",
    title: "Backup and import",
    build({ body }) {
      body.append(createRowGroup([
        { text: "Export grid", note: "Save your grid to a file", open: () => desktopShell().open(exportStep) },
        { text: "Import grid", note: "From a Quiet Tab file", open: () => desktopShell().open(importStep) },
        { text: "Import bookmarks", note: "From a browser's HTML file", open: () => desktopShell().open(bookmarksStep) }
      ]));
    }
  };

  const aboutStep = {
    name: "about",
    title: "About",
    build({ body }) {
      const version = appVersion();
      body.append(createRowGroup([
        ...(version ? [{ text: "Version", value: version }] : []),
        ...ABOUT_LINKS.map(([text, href]) => ({ text, href }))
      ]));
    }
  };

  // The file of a grid (docs/grid-backup.md).
  const numberOf = (n) => n.toLocaleString("en-US");
  const countOf = (n, one) => `${numberOf(n)} ${one}${n === 1 ? "" : "s"}`;
  const sentences = (...parts) => parts.filter(Boolean).join(" ");
  const unread = (n) => n > 0 && `${countOf(n, "link")} couldn't be read.`;
  const GRID_READ_ERROR = "Couldn't read your grid \u2014 try again.";
  const OWN_MESSAGES = [NEWER_WIDGETS_MESSAGE, INVALID_WIDGETS_MESSAGE, SYNC_WRITE_ERROR];
  // Never a text of Chrome: a message of ours, else the one for the step.
  const ownMessage = (error, other) => (error instanceof GridFileError || OWN_MESSAGES.includes(error.message) ? error.message : other);

  // A text, numbered lines where there are any, and one button, described by them.
  const fileStep = (name, title, text, label, icon, press, lines = []) => ({
    name,
    title,
    build(screen) {
      const about = createWindowText(text);
      const list = createNode("ol", "numbered-lines");
      list.append(...lines.map((line) => createNode("li", null, line)));
      const button = createWindowButton(label, { icon, press: (node) => press(screen, node) });
      describeBy(button, about, ...list.children); // the focus skips the text
      screen.body.append(about, ...(lines.length ? [list] : []));
      screen.act(button);
    }
  });
  const exportStep = fileStep("export", "Export grid", "The file holds your links, their pictures and your city as plain text \u2014 keep it private.", "Export grid", "download", exportGrid);
  const importStep = fileStep("import", "Import grid", "Choose a file made by Export grid. If your grid has links you added or edited, you'll see what the file holds first.", "Choose file\u2026", "upload", (screen, button) => chooseFile(screen, button, false));
  const bookmarksStep = fileStep("bookmarks", "Import bookmarks", "Bookmarks come as an HTML file that a browser exports.", "Choose file\u2026", "upload", (screen, button) => chooseFile(screen, button, true),
    ["Open Bookmark manager in Chrome", "Click the three dots", "Choose Export bookmarks"]);

  async function exportGrid(screen, button) {
    screen.clear();
    const end = screen.busy(button, "Exporting\u2026");
    try {
      await widgetsStore.assertWritable();
      const { items, waiting = [] } = await widgetsStore.getState();
      const links = items.filter((item) => item.type === "favorite").length;
      const late = waiting.filter((id) => !ENSURED_IDS.includes(id)).length;
      if (links === 0) {
        throw new GridFileError(late > 0 ? "Your links are still on the way from Chrome Sync. Try again later." : "There are no links to export yet.");
      }
      const marks = [...new Set(items.map((item) => item.iconUpload).filter(Boolean))];
      const images = await iconPictures.read(marks);
      const city = await weatherLocationStore.getLocation();
      if (!screen.current()) return;
      const now = new Date();
      const link = createNode("a");
      link.href = URL.createObjectURL(new Blob([writeGridFile({ items, city, images, now })], { type: "application/json" }));
      link.download = gridFileName(now);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000); // the download reads the address after the click
      const away = marks.length - images.size;
      screen.say(sentences(
        `${countOf(links, "link")} exported.`,
        late > 0 && `Not in the file, still on the way from Chrome Sync: ${countOf(late, "link")}.`,
        away > 0 && `Not in the file, not on this computer: ${countOf(away, "picture")}.`
      ), { control: button });
    } catch (error) {
      if (screen.current()) screen.fail(ownMessage(error, GRID_READ_ERROR), button);
    } finally {
      end();
    }
  }

  // The input is never put into the page: the dialog of the system opens from it as it is. `bookmarks`: chosen in the step of the bookmarks; each step takes both files.
  function chooseFile(screen, button, bookmarks) {
    screen.clear();
    const input = createNode("input");
    input.type = "file";
    input.accept = ".json,.html,.htm,.zip";
    input.addEventListener("change", () => input.files[0] && void openFile(screen, button, input.files[0], bookmarks));
    input.click();
  }

  // What a file is, its beginning says; one that begins as neither is judged by the step (docs/bookmarks-import.md decision 3).
  async function readFile(file, bookmarks) {
    const textOf = (blob) => blob.text().catch(() => {
      throw new GridFileError("Couldn't read this file \u2014 choose it again.");
    });
    const start = await textOf(file.slice(0, 4096));
    if (start.startsWith("PK\x03\x04")) throw new GridFileError("This is a ZIP archive. Open it and choose the file Bookmarks.html from it.");
    const first = start.trimStart()[0];
    if (first === "<" || (bookmarks && first !== "{")) {
      if (file.size > BOOKMARKS_FILE_MAX_BYTES) throw new GridFileError("This file is too big to be a bookmarks file.");
      return { bookmarks: readBookmarks(await textOf(file)) };
    }
    if (file.size > GRID_FILE_MAX_BYTES) throw new GridFileError("This file is too big to be a Quiet Tab grid file.");
    return { content: readGridFile(await textOf(file)) };
  }

  // A starter grid is replaced at once by a grid file, else the next step asks what to do.
  async function openFile(screen, button, file, fromBookmarks) {
    if (!screen.current() || busy() || button.ariaBusy) return;
    const end = screen.busy(button, "Reading\u2026");
    let next = null;
    try {
      const { bookmarks, content } = await readFile(file, fromBookmarks);
      await widgetsStore.assertWritable();
      const stored = await widgetsStore.getState();
      if (bookmarks) {
        const room = await widgetsStore.getRoom();
        if (screen.current()) next = foldersStep({ name: file.name, content: bookmarks, stored, room });
        return;
      }
      const plan = missingLinks(stored, content.links);
      // of Add: the pictures that links of the grid, or the added ones, need and this computer lacks
      const marks = [...new Set([...stored.items, ...plan.missing].map((item) => item.iconUpload))].filter((mark) => content.images.has(mark));
      const pictures = marks.length - (await iconPictures.read(marks)).size;
      if (!screen.current()) return;
      if (isStarterGrid(stored)) await importGrid(screen, content, true, button);
      else next = importChoiceStep({ name: file.name, content, plan, pictures });
    } catch (error) {
      if (screen.current()) screen.fail(ownMessage(error, GRID_READ_ERROR), button);
    } finally {
      end();
      if (next) desktopShell().open(next, { from: button }); // the focus may have left the button during the reading
    }
  }

  const fullBecause = (sync) => (sync ? "Chrome Sync, where your grid is kept, is full" : `a grid holds up to ${MAX_FAVORITE_WIDGETS} links`);

  // What was added or imported (and, before the press, will be).
  function importSummary(links, pictures, verb, { here = 0, over = 0, full = false, repeated = 0 } = {}, lost = 0) {
    const what = [links > 0 && countOf(links, "link"), pictures > 0 && countOf(pictures, "picture")].filter(Boolean).join(" and ");
    return sentences(
      what ? `${what} ${verb}.` : over + lost === 0 && "Nothing new to add.",
      here > 0 && `Already on your grid: ${countOf(here, "link")}.`,
      repeated > 0 && `Repeated in the file: ${countOf(repeated, "link")}.`,
      over > 0 && `No room for ${numberOf(over)}: ${fullBecause(full)}.`
    );
  }

  async function redrawFilePicture({ name, data }) {
    const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (char) => char.charCodeAt(0));
    const redrawn = await redrawPicture(new Blob([bytes], { type: "image/webp" }), { loadImage: decodePicture, createCanvas: createBrowserCanvas });
    return { name, data: redrawn };
  }

  async function importGrid(screen, content, replace, button) {
    if (busy()) return;
    const root = desktopDialogRoot();
    root.setAttribute("aria-busy", "true");
    let text;
    let ok;
    try {
      ok = await runDesktopMutation(async (columns) => {
        let done;
        try {
          const write = replace ? widgetsService.replaceGrid(content) : widgetsService.addMissing(content, { columns });
          if (replace && content.city) holdCityFor(write); // the later act wins, whichever ends first (docs/first-run-city.md decision 6)
          done = await write;
        } catch (error) {
          throw new Error(ownMessage(error, GRID_READ_ERROR));
        }
        const { state } = done;
        if (done.cityChanged) await weatherCacheStore?.clearCache().catch(() => {});
        const { added, present, lost } = await widgetsService.restorePictures(content.images, redrawFilePicture, state.items);
        if (replace) takeStoredDesk({ metaKind: "valid", itemIds: state.items.map(({ id }) => id), state, city: content.city ?? storedLocation() });
        text = sentences(
          importSummary((replace ? content.links : done.missing).length, replace ? present : added, replace ? "imported" : "added", { ...done, repeated: content.repeated }, lost),
          unread(content.skipped),
          lost > 0 && `${countOf(lost, "picture")} couldn't be saved.`
        );
        return state;
      }, {
        onFailure: (message) => {
          renderFavorites();
          if (!screen.current()) return;
          screen.fail(message, button, { write: true });
          button.scrollIntoView({ block: "nearest" }); // an error above the button pushes it down
        }
      });
    } finally {
      root.removeAttribute("aria-busy");
    }
    if (!ok) return;
    closeDesktopDialog();
    if (replace) window.scrollTo(0, 0);
    // The message of a heal of a cleared storage stays before the result, and the chip with the button Reload stays alone.
    const healed = shownText() === layoutResetMessage() && layoutResetMessage();
    if (!failureChipShown()) showDesktopStatus(sentences(healed, text), { tone: "info" });
  }

  async function runImport(screen, content, replace, button, text) {
    screen.clear();
    const end = screen.busy(button, text);
    try {
      await importGrid(screen, content, replace, button);
    } finally {
      end();
    }
  }

  const createSaveFirst = (screen) => createWindowButton("Export current grid first", { icon: "download", kind: "soft", press: (button) => exportGrid(screen, button) });

  const importChoiceStep = ({ name, content, plan, pictures }) => ({
    name: "import-choice",
    title: "Import grid",
    build(screen) {
      const { links, images, city, skipped } = content;
      const holds = [countOf(links.length, "link"), images.size > 0 && countOf(images.size, "picture"), city && `city ${city.name}`].filter(Boolean).join(", ");
      const file = createWindowText(sentences(`${name}: ${holds}.`, unread(skipped)));
      const about = createNode("p", "window__note");
      about.setAttribute("role", "status");
      const save = createSaveFirst(screen);
      const add = createWindowButton("Add", { icon: "plus", press: (button) => runImport(screen, content, false, button, "Adding\u2026") });
      add.disabled = plan.missing.length + pictures === 0;
      const replace = createWindowButton("Replace", { icon: "refresh", kind: "danger", press: (button) => runImport(screen, content, true, button, "Replacing\u2026") });
      const actions = createWindowActions();
      actions.dataset.stack = "";
      const show = (value) => {
        actions.replaceChildren(...(value === "add" ? [add] : [save, replace]));
        about.textContent = value === "add"
          ? importSummary(plan.missing.length, pictures, "will be added", plan)
          : `Your links${city ? ", weather tiles and city" : " and weather tiles"} are replaced on all your devices, and the pictures on this computer. This can't be undone.`;
      };
      const choice = createRowChoice({
        legend: "What to do with the file",
        name: "import",
        options: [{ value: "add", text: "Add missing links" }, { value: "replace", text: "Replace my grid" }],
        value: "add",
        change(value) {
          show(value);
          screen.say(""); // the empty line under the warning comes into view, and with it the warning; the focused row stays whole
        }
      });
      describeBy(choice, file, about); // what is in the file is heard before Replace
      screen.body.append(file, choice, about);
      screen.foot.append(actions);
      show("add");
    }
  });

  // A row of a folder: a native checkbox over the whole row, the drawn box, the name with the folder it is in, the number.
  function createFolderRow({ name, inside, depth }) {
    const row = createNode("label", "row folder-row");
    row.style.setProperty("--level", Math.min(Math.max(depth, 1), 5) - 1);
    const box = createNode("input", "folder-row__input");
    box.type = "checkbox";
    const words = createNode("span", "row__words", name);
    if (inside) words.append(createNode("span", "sr-only", `, in ${inside}`));
    const count = createNode("span", "row__end");
    row.append(box, createNode("span", "folder-row__box"), words, createNode("span", "sr-only", ", "), count);
    return { row, box, count };
  }

  // The folders of a bookmarks file to mark, and what the marked ones give (docs/bookmarks-import.md decisions 4 and 5).
  const foldersStep = ({ name, content, stored, room }) => ({
    name: "bookmarks-choice",
    title: "Import bookmarks",
    build(screen) {
      const { rows, counts } = folderRows(content);
      const { links, skipped } = content;
      const folders = rows.filter(({ depth, own }) => depth > 0 && own[0] !== 0).length;
      const file = createWindowText(sentences(
        `${name}: ${countOf(links.length, "bookmark")}${folders > 0 ? ` in ${countOf(folders, "folder")}` : ""}.`,
        skipped > 0 && `${countOf(skipped, "bookmark")} can't be added: Quiet Tab doesn't open ${skipped === 1 ? "its address" : "their addresses"}.`
      ));
      const about = createNode("p", "window__note");
      about.setAttribute("role", "status");
      const hasLinksNow = stored.items.some((item) => item.type === "favorite");
      const save = hasLinksNow ? createSaveFirst(screen) : null;
      let chosen;
      const add = createWindowButton("Add", {
        icon: "plus",
        press: (button) => runImport(screen, { ...chosen, images: new Map(), skipped: 0, counted: true }, false, button, "Adding\u2026")
      });
      const marked = new Set(rows[0].own); // everything
      const total = (own) => own.reduce((sum, folder) => sum + counts[folder], 0);
      const list = createNode("div", "row-group folder-list"); // not a fieldset: Chrome's time to add boxes to one grows with the square of their number (50,000: 49 s)
      list.setAttribute("role", "group");
      list.setAttribute("aria-label", "Folders to add");
      const boxes = rows.length < 2 ? [] : rows.map((folder) => {
        const { row, box, count } = createFolderRow(folder);
        box.addEventListener("change", () => {
          for (const id of folder.own) marked[box.checked ? "add" : "delete"](id);
          screen.clear();
          show();
        });
        list.append(row);
        return { box, count, own: folder.own, all: total(folder.own) };
      });
      const fits = (picked) => missingLinks(stored, picked.links, room);
      const pick = (ids) => chosenLinks(content, ids, new Date().toISOString());
      const whole = fits(pick(marked));
      const show = () => {
        for (const { box, count, own, all } of boxes) {
          const taken = total(own.filter((folder) => marked.has(folder)));
          box.checked = taken === all;
          box.indeterminate = taken > 0 && taken < all;
          count.textContent = box.indeterminate ? `${numberOf(taken)} of ${numberOf(all)}` : numberOf(all);
        }
        chosen = pick(marked);
        const plan = fits(chosen);
        add.disabled = plan.missing.length === 0;
        const none = marked.size === 0;
        const { missing, over, full } = none ? whole : plan; // with nothing marked the room is counted for the whole file
        if (over > 0 && missing.length === 0) about.textContent = `There's no room for new links: ${fullBecause(full)}.`;
        else if (none) about.textContent = sentences("Choose what to add.", over > 0 && `There's room for ${countOf(missing.length, "more link")}, not for everything.`);
        else {
          about.textContent = sentences(
            importSummary(missing.length, 0, "will be added", { ...plan, repeated: chosen.repeated }),
            over > 0 && "The first ones in the file are taken.",
            missing.length > 0 && hasLinksNow && "There's no undo."
          );
        }
      };
      show();
      // What is in the file and what will be added is heard with the first control. The arrow is one node for all steps.
      const first = boxes[0]?.box ?? save ?? screen.arrow;
      for (const node of boxes.length ? [list] : [first, add]) describeBy(node, file, about);
      screen.body.append(...[file, boxes.length && list, about, screen.lines].filter(Boolean));
      screen.act(...[save, add].filter(Boolean), { text: about }).dataset.stack = "";
      return {
        focus: () => first, // never Add: everything is marked and there is no undo
        isDirty: () => marked.size < rows[0].own.length, // other marks than those it opened with (docs/movable-windows.md decision 8)
        leave: () => screen.arrow.removeAttribute("aria-describedby")
      };
    }
  });

  return { openSettings, settingsStep };
}
