// The five confirmations (docs/confirmations.md): a window of the shell with one step, a picture that goes when the page is too low, one main button.
// DOM only: the picture, the texts and the write come from the page.
import { startWriting } from "./linkWindow.js";
import { createWindowButton, createWindowShell, describeBy } from "./windowShell.js";

const PAGE_MARGINS = 32; // 16px over and under the window
const EDGES = 2;

// `picture`: a node or null. `parts`: what stands under it; `texts`: those of them that describe the window.
// `run`: the write; true from it means that the window stays held (the page reloads).
export function createConfirmWindow(root, { title, picture = null, parts, texts = parts, action, words: [word, working], danger = false, run }, { onClose, isBusy }) {
  const listeners = new AbortController();
  let screen = null;

  // The picture is there while the whole window with it fits. Always measured with the picture and without the lines of a body that scrolls,
  // so nothing flickers at the border.
  function fit() {
    if (!picture) return;
    picture.hidden = false;
    root.dataset.scrolls = "false";
    const whole = root.querySelector(".window__head").offsetHeight + screen.body.scrollHeight + screen.foot.offsetHeight + EDGES;
    picture.hidden = whole > window.innerHeight - PAGE_MARGINS;
  }

  // Before the listener of the shell, which puts the window in the middle by the height it finds.
  window.addEventListener("resize", () => screen && fit(), { signal: listeners.signal });
  const shell = createWindowShell(root, { onClose, isBusy });

  async function press(button) {
    if (isBusy()) return;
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
      return { focus: () => root.querySelector(".window__close"), leave: () => listeners.abort() };
    }
  };
  return { shell, step };
}
