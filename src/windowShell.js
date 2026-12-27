// src/windowShell.js: the shell of a window with steps and the parts its screens are made of (docs/window-shell.md, "Contract").
// DOM only: no storage, no state of the app, no text of a feature.
import { createIconNode } from "./icons.js";

const PRESS_GUARD_MS = 300; // the second press of a double click lands on what the first one has just put there
const BUSY_TEXT_MS = 200; // quick work does not flash its text
const EDGE_PX = 16; // --viewport-margin
const RING_PX = 8; // the room a line keeps around itself and around the focused control when it is brought into view
const BODY_MIN_REM = 7.5; // less room than this between the head and the foot: the whole card scrolls (it grows with the font)
const CONTROL = "button, a[href], input, select, textarea";
// for the default focus: enabled, and not in an inert part
const FREE = ':not(:disabled, [aria-disabled="true"], [inert] *)';
const MOVES_VALUE = /^(Arrow|Home|End|Page|.$)/; // keys that change a select or a slider

export function createNode(tagName, className, textContent) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

// The error comes first in the description of a control, and its own description is there again after it.
function describeError(control, errorId, on) {
  const own = (control.getAttribute("aria-describedby") ?? "").split(" ").filter((id) => id && id !== errorId);
  const ids = on ? [errorId, ...own] : own;
  if (ids.length) control.setAttribute("aria-describedby", ids.join(" "));
  else control.removeAttribute("aria-describedby");
}

function createHeadButton(className, name, icon, press) {
  const button = createNode("button", `icon-button ${className}`);
  button.type = "button";
  button.setAttribute("aria-label", name);
  button.append(createIconNode(icon));
  button.addEventListener("click", press);
  return button;
}

export function createWindowShell(root, { onClose, isBusy = () => false, close = true, above = null }) {
  const stack = []; // { step, screen, body, foot, hooks, opener, scroll, working }
  let changedAt = Date.now();
  let pressedAt = 0; // the first press of the last series of clicks
  let home = null; // the top edge the window was opened at
  let topEdge = Infinity; // the highest one of the shown step
  const listeners = new AbortController();
  const { signal } = listeners;
  const captured = { capture: true, signal };
  const jobs = new WeakMap(); // a busy button: how many works run on it, and its own text
  root.classList.add("window");
  const title = createNode("h2", "window__title");
  title.id = root.getAttribute("aria-labelledby");
  const head = createNode("header", "window__head");
  head.setAttribute("role", "presentation"); // else a landmark `banner` inside the dialog
  const backButton = createHeadButton("window__back", "Back", "arrowLeft", () => back());
  head.append(title);
  if (close) head.append(createHeadButton("window__close", "Close", "x", () => !isBusy() && onClose()));
  root.replaceChildren(...[above, head].filter(Boolean));

  const top = () => stack.at(-1);
  const held = () => isBusy() || top()?.working > 0;
  const heldAt = (target) => held() && (isBusy() || !head.contains(target)); // `busy` leaves the arrow and the ×

  // Presses that must do nothing: right after a step change, and the rest of a series of clicks that changed the step or went on
  // a button that acts or a link. Quick presses on rows, tiles and switches all count.
  const early = (event) => {
    if (event.detail === 1 && event.type === "mousedown") pressedAt = Date.now();
    const repeated = event.detail > 1 && (changedAt >= pressedAt || event.target.closest(".window-button, a[href]"));
    return repeated || (event.detail > 0 && Date.now() - changedAt < PRESS_GUARD_MS);
  };
  // else the press takes the focus off the new step, or off the control that works
  root.addEventListener("mousedown", (event) => (early(event) || heldAt(event.target)) && event.preventDefault(), captured);
  root.addEventListener("click", (event) => {
    const working = heldAt(event.target) || event.target.closest('button[aria-busy="true"]');
    if (working || (early(event) && event.target.closest("button, a[href], label, input"))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, captured);
  // A held Enter presses once, a held arrow moves a choice once; during work no key moves a choice, a select or a slider,
  // and Enter and Space do nothing on a control of the body or the foot (a choice acts on Enter itself, not through a click).
  const CONTROLS = `:is(.window__body, .window__foot) :is(${CONTROL})`;
  root.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && held() && event.target.closest(CONTROLS)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const arrow = event.key.startsWith("Arrow") && event.target.type === "radio";
    const moves = event.target.matches("select, input[type=range]") && MOVES_VALUE.test(event.key) && !event.metaKey && !event.ctrlKey;
    if ((event.repeat && (event.key === "Enter" || arrow)) || ((arrow || moves) && held())) event.preventDefault();
  }, captured);
  root.addEventListener("beforeinput", (event) => held() && event.preventDefault(), captured); // no typing, pasting or cutting during work

  function place() {
    if (!root.isConnected || !top()) return;
    const { body, foot } = top();
    const scrolled = [body.scrollTop, root.scrollTop];
    // Measured from the same state each time, or the two attributes would turn each other on and off.
    root.dataset.scrolls = "false";
    const free = window.innerHeight - root.offsetHeight;
    home ??= Math.max(EDGE_PX, Math.floor(free / 2));
    topEdge = Math.max(EDGE_PX, Math.min(home, topEdge, free - EDGE_PX)); // never down again within a step: the rows stay under the pointer
    root.style.setProperty("--window-top", `${topEdge}px`);
    // the most the body could get
    const room = () => window.innerHeight - 2 * EDGE_PX - (root.offsetHeight - root.clientHeight) - (above?.offsetHeight ?? 0) - head.offsetHeight - foot.offsetHeight;
    const over = body.scrollHeight > room();
    root.dataset.scrolls = String(over); // the two lines take room of their own
    const low = over && room() < BODY_MIN_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
    root.dataset.low = String(low);
    root.dataset.scrolls = String(over && !low);
    [body.scrollTop, root.scrollTop] = scrolled; // a layout without the lines can clamp them
  }
  const center = () => {
    home = null;
    topEdge = Infinity;
    place();
    const [line, fault] = [focusedLine(), shownFault()];
    if (line && inView) reveal(line); // the page may have shrunk over it
    if (fault && faultInView) reveal(fault, inView);
    note();
  };
  // Whether the focused control is in view, as whole as it fits: noted before the page changes its size, because after a
  // person has scrolled it away the scroll is theirs.
  let inView = false;
  let faultInView = false; // the same of the error that is shown
  const focusedLine = () => {
    const focused = document.activeElement;
    return top() && focused !== root && root.contains(focused) ? (focused.closest(".choice") ?? focused) : null;
  };
  const shownFault = () => [...root.querySelectorAll(".window__error:not(:empty)")].find((node) => node.getClientRects().length > 0);
  const seen = (line) => {
    const port = (root.dataset.low !== "true" && top().body.contains(line) ? top().body : root).getBoundingClientRect();
    const box = line.getBoundingClientRect();
    return Math.min(box.bottom, port.bottom) - Math.max(box.top, port.top) >= Math.min(box.height, port.height - RING_PX) - 1;
  };
  const noteFault = () => {
    const fault = top() && shownFault();
    faultInView = Boolean(fault) && seen(fault);
  };
  const note = () => {
    const line = focusedLine();
    if (line) inView = seen(line);
    noteFault();
  };
  root.addEventListener("focusin", note, { signal });
  root.addEventListener("scroll", note, captured); // of the body and of the card: the event does not bubble
  const sizes = new ResizeObserver(place);
  sizes.observe(root);
  const texts = new MutationObserver(noteFault); // an error comes without a scroll and without a focus
  texts.observe(root, { childList: true, characterData: true, subtree: true });
  window.addEventListener("resize", center, { signal });

  // A line comes into view by the least amount, but the focused control stays whole in view (`keep`: unless a person scrolled it away).
  function reveal(line, keep = true) {
    place();
    const scroller = root.dataset.low === "true" ? root : top().body;
    if (!scroller.contains(line)) return;
    const port = scroller.getBoundingClientRect();
    const box = line.getBoundingClientRect();
    const focused = keep && scroller.contains(document.activeElement) && document.activeElement !== scroller ? document.activeElement.getBoundingClientRect() : null;
    let by = Math.ceil(box.bottom + RING_PX - port.bottom);
    if (by > 0) {
      by = Math.min(by, Math.max(0, Math.floor(box.top - RING_PX - port.top)));
      if (focused) by = Math.min(by, Math.max(0, Math.floor(focused.top - RING_PX - port.top)));
    } else {
      by = Math.min(0, Math.floor(box.top - RING_PX - port.top));
      if (focused) by = Math.max(by, Math.min(0, Math.ceil(focused.bottom + RING_PX - port.bottom)));
    }
    scroller.scrollTop += by;
  }

  function show(entry) {
    root.dataset.step = entry.step.name;
    title.textContent = entry.step.title;
    if (stack.length > 1 && entry.step.back !== false) head.prepend(backButton);
    else backButton.remove();
    for (const node of root.querySelectorAll(":scope > :is(.window__body, .window__foot)")) {
      sizes.unobserve(node);
      node.remove();
    }
    root.append(entry.body);
    if (entry.foot.childElementCount) root.append(entry.foot);
    sizes.observe(entry.body); // at the height limit its content changes without a change of the card
    changedAt = Date.now();
    topEdge = Infinity;
    place();
    entry.body.scrollTop = entry.scroll.body;
    root.scrollTop = entry.scroll.card;
  }

  function createScreen(entry) {
    const { body, foot } = entry;
    // Both are in the document from the start, or their first text would not be announced.
    const note = createNode("p", "window__note");
    note.setAttribute("role", "status");
    const error = createNode("p", "window__note window__error");
    error.setAttribute("role", "alert");
    error.id = `window-error-${entry.step.name}`;
    let described = null; // the control of the shown error
    const clear = () => {
      note.textContent = "";
      error.textContent = "";
      if (described) describeError(described, error.id, false);
      described = null;
    };
    const lines = createNode("div", "window__lines");
    lines.append(note, error);
    entry.lines = lines;
    const current = () => stack.includes(entry) && root.isConnected;
    const show = (node, text, quiet) => {
      node.textContent = text;
      if (!quiet && current() && top() === entry) reveal(node);
    };
    return {
      body,
      foot,
      lines,
      arrow: backButton,
      current,
      clear,
      say(text, { quiet = false } = {}) {
        clear();
        show(note, text, quiet);
      },
      fail(text, control) {
        clear();
        described = control ?? null;
        if (described) describeError(described, error.id, true);
        show(error, text, false);
      },
      busy(button, text, { hold = true } = {}) {
        const label = button.querySelector(".window-button__text");
        const job = jobs.get(button) ?? { left: 0, before: label.textContent };
        jobs.set(button, job);
        job.left += 1;
        let done = false;
        if (hold) entry.working += 1;
        button.setAttribute("aria-busy", "true");
        const timer = setTimeout(() => {
          label.textContent = text;
          button.dataset.working = "";
        }, BUSY_TEXT_MS);
        return () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (hold) entry.working -= 1;
          if (--job.left) return; // another work still runs on this button
          jobs.delete(button);
          button.removeAttribute("aria-busy");
          if (button.dataset.working === undefined) return;
          delete button.dataset.working;
          label.textContent = job.before;
        };
      }
    };
  }

  // The control a step starts on: the marked radio button or the first enabled control of the body, else of the foot.
  function focusDefault(entry) {
    const first = (place) => place.querySelector(`input[type=radio]:checked${FREE}`) ?? place.querySelector(`:is(${CONTROL})${FREE}`);
    const asked = entry.hooks.focus?.(); // null: the focus stays where it is
    return asked === null ? null : (asked ?? first(entry.body) ?? first(entry.foot));
  }

  function open(step, { from = document.activeElement } = {}) {
    const under = top();
    if (under) {
      under.scroll = { body: under.body.scrollTop, card: root.scrollTop };
      under.opener = from;
    }
    const entry = { step, hooks: {}, body: createNode("div", "window__body"), foot: createNode("div", "window__foot"), scroll: { body: 0, card: 0 }, working: 0 };
    entry.body.setAttribute("role", "group");
    entry.body.setAttribute("aria-labelledby", title.id);
    stack.push(entry);
    entry.hooks = step.build(createScreen(entry)) ?? {};
    if (!entry.lines.parentNode) entry.body.append(entry.lines);
    show(entry);
    const control = focusDefault(entry);
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ block: "nearest" }); // the step opens at its top, or as far down as this control needs
  }

  function back() {
    if (stack.length < 2 || isBusy()) return false;
    stack.pop().hooks.leave?.();
    const entry = top();
    entry.hooks.update?.();
    show(entry);
    if (root.contains(entry.opener)) entry.opener.focus({ preventScroll: true });
    if (document.activeElement !== entry.opener) focusDefault(entry)?.focus({ preventScroll: true }); // it is gone or disabled now
    return true;
  }

  return {
    open,
    back,
    escape() {
      if (!isBusy() && !back()) onClose();
    },
    update() {
      for (const entry of stack) entry.hooks.update?.();
    },
    dispose() {
      sizes.disconnect();
      texts.disconnect();
      listeners.abort();
      while (stack.length) stack.pop().hooks.leave?.();
    },
    get step() {
      return top()?.step.name;
    },
    get depth() {
      return stack.length - 1;
    }
  };
}

// ---- parts ---------------------------------------------------------------------------------------------------------------------------

export const createWindowText = (text) => createNode("p", "window__text", text);

// The texts a screen reader says when the focus comes into `node`, a group or a control, in this order.
let describedCount = 0;
export function describeBy(node, ...texts) {
  for (const text of texts) text.id ||= `window-text-${(describedCount += 1)}`;
  node.setAttribute("aria-describedby", texts.map(({ id }) => id).join(" "));
}

export function createWindowButton(text, { icon, kind = "primary", press } = {}) {
  const button = createNode("button", `window-button window-button--${kind}`);
  button.type = "button";
  if (icon) button.append(createIconNode(icon, { size: 16 }));
  button.append(createNode("span", "window-button__text", text));
  if (press) button.addEventListener("click", () => press(button));
  return button;
}

export function createWindowActions(...buttons) {
  const row = createNode("div", "window__actions");
  row.append(...buttons);
  return row;
}

export function createSectionTiles(tiles) {
  const grid = createNode("div", "section-tiles");
  const values = new Map();
  for (const { name, value, icon, wide = false, open } of tiles) {
    const tile = createNode("button", "section-tile");
    tile.type = "button";
    tile.toggleAttribute("data-wide", wide);
    const square = createNode("span", "section-tile__icon");
    square.append(createIconNode(icon));
    const words = createNode("span", "section-tile__words");
    const second = createNode("span", "section-tile__value", value);
    words.append(createNode("span", "section-tile__name", name), " ", second); // the space keeps the name of the button two words
    tile.append(square, words);
    tile.addEventListener("click", open);
    values.set(name, second);
    grid.append(tile);
  }
  grid.setValue = (name, text) => {
    values.get(name).textContent = text;
  };
  return grid;
}

const END_ICONS = { check: "check", chevron: "chevronRight", external: "externalLink" };

function createRowEnd(value, end) {
  const slot = createNode("span", "row__end");
  if (value !== undefined) slot.append(value instanceof Node ? value : createNode("span", "row__value", value));
  for (const mark of end) slot.append(mark === "ring" ? createNode("span", "ring") : createIconNode(END_ICONS[mark] ?? mark, { size: 16 }));
  return slot;
}

function createRowWords(text, note) {
  const words = createNode("span", "row__words");
  words.append(createNode("span", "row__name", text));
  if (note) words.append(" ", createNode("span", "row__note", note));
  return words;
}

function createRow({ text, note, value, end, open, href, id }) {
  const row = createNode(open ? "button" : href ? "a" : "div", "row");
  if (id) row.id = id;
  const ownEnd = open ? ["chevron"] : href ? ["external"] : [];
  const state = { note, value, end };
  const draw = () => {
    const hidden = href ? [createNode("span", "sr-only", " (opens in a new tab)")] : [];
    row.replaceChildren(createRowWords(text, state.note), ...hidden, createRowEnd(state.value, state.end ?? ownEnd));
  };
  draw();
  if (open) {
    row.type = "button";
    row.addEventListener("click", () => row.ariaDisabled !== "true" && open(row));
  } else if (href) {
    Object.assign(row, { href, target: "_blank", rel: "noopener noreferrer" });
    for (const type of ["click", "auxclick"]) row.addEventListener(type, (event) => row.ariaDisabled === "true" && event.preventDefault());
  }
  row.set = ({ disabled, ...change }) => {
    if (disabled !== undefined) row.ariaDisabled = disabled ? "true" : null; // not `disabled`: the row keeps the focus
    Object.assign(state, change);
    draw();
  };
  return row;
}

export function createRowGroup(rows, { label } = {}) {
  const list = createNode("ul", "row-group");
  list.setAttribute("role", "list"); // list-style: none takes the role away in some readers
  if (label) list.setAttribute("aria-label", label);
  for (const row of rows) {
    const item = createNode("li", null);
    item.append(createRow(row));
    list.append(item);
  }
  return list;
}

function createChoice(className, { legend, name, options, value, change }, fill) {
  const group = createNode("fieldset", className);
  group.append(createNode("legend", "sr-only", legend));
  for (const option of options) {
    const label = createNode("label", "choice");
    const input = createNode("input", "choice__input");
    input.type = "radio";
    input.name = name;
    input.value = option.value;
    input.checked = option.value === value;
    label.append(input, ...fill(option));
    if (option.open) {
      // A press or Enter goes on into the step, after `change`; an arrow or Space only marks (their click has no detail).
      input.addEventListener("click", (event) => event.detail > 0 && setTimeout(() => input.isConnected && option.open(input)));
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.repeat) return;
        event.preventDefault(); // else the same Enter presses the control that gets the focus on the new step
        input.click();
        option.open(input);
      });
    }
    group.append(label);
  }
  group.addEventListener("change", (event) => change(event.target.value));
  group.set = (next) => {
    for (const input of group.querySelectorAll("input")) input.checked = input.value === next;
  };
  return group;
}

export const createRowChoice = (choice) =>
  createChoice("row-group row-choice", choice, ({ text, note, end = [], open }) => {
    const words = createRowWords(text, note);
    if (open) words.append(createNode("span", "sr-only", " (Enter opens it)"));
    return [words, createRowEnd(undefined, ["check", ...(open ? ["chevron"] : []), ...end])];
  });

export function createPictureChoice({ look = "picture", ...choice }) {
  return createChoice(`picture-choice picture-choice--${look}`, choice, ({ text, picture }) => {
    const frame = createNode("span", "picture-choice__picture");
    frame.setAttribute("aria-hidden", "true");
    frame.append(picture);
    const name = createNode("span", "picture-choice__name");
    if (look === "picture") name.append(createIconNode("check", { size: 16 }));
    name.append(createNode("span", null, text));
    return [frame, name];
  });
}

export function createWindowField({ label, labelHidden = false, input, icon, start = [], end = [], clear }) {
  const field = createNode("div", "window-field");
  const name = createNode("label", labelHidden ? "sr-only" : "window-field__label", label);
  name.htmlFor = input.id;
  const box = createNode("div", "window-field__box");
  const before = [icon && createIconNode(icon, { size: 16 }), start].flat().filter(Boolean);
  const after = [end, clear && createHeadButton("window-field__clear", clear.name, "x", clear.press)].flat().filter(Boolean);
  const slot = (side, nodes) => {
    box.style.setProperty(`--${side}-places`, nodes.length);
    const place = createNode("span", `window-field__${side}`);
    place.append(...nodes);
    return nodes.length ? [place] : [];
  };
  input.classList.add("favorite-input");
  box.append(...slot("start", before), input, ...slot("end", after));
  const error = createNode("p", "window__note window__error");
  error.id = `${input.id}-error`;
  error.setAttribute("role", "alert");
  field.append(name, box, error);
  field.setError = (text) => {
    error.textContent = text;
    if (text) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    describeError(input, error.id, Boolean(text));
  };
  return field;
}

export function createTileStage() {
  const stage = createNode("div", "tile-stage");
  stage.inert = true;
  stage.dataset.still = "";
  stage.setAttribute("aria-hidden", "true");
  const place = createNode("div", "tile-stage__tile");
  stage.append(place);
  stage.show = (tile, { w, h }) => {
    place.style.setProperty("--w", w);
    place.style.setProperty("--h", h);
    place.replaceChildren(tile);
  };
  return stage;
}
