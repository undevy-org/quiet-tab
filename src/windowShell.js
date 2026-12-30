// src/windowShell.js: the shell of a window with steps and the parts its screens are made of (docs/window-shell.md, "Contract").
// DOM only: no storage, no state of the app, no text of a feature.
import { createIconNode } from "./icons.js";

const PRESS_GUARD_MS = 300; // the second press of a double click lands on what the first one has just put there
const BUSY_TEXT_MS = 200; // quick work does not flash its text
const EDGE_PX = 16; // --viewport-margin
const RING_PX = 8; // the room a line keeps around itself and around the focused control when it is brought into view
const DRAG_PX = 6; // less than this from where the head was pressed is no drag, as with a tile
const MENU_GAP_PX = 6; // between the handle and its menu
const MENU_EDGE_PX = 8; // the menu comes no nearer to an edge of the page
const GLIDE_MS = 200; // the way of a window that the menu moves
const STEP_PX = 16; // an arrow on the handle (Shift: four of them); with less room than this on both axes a window cannot be moved
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const BODY_MIN_REM = 7.5; // less room than this between the head and the foot: the whole card scrolls (it grows with the font)
// The page holds the wide look (docs/wide-windows.md decision 2). In em: a large font of the browser keeps the narrow window.
export const WIDE = "(min-width: 48em) and (min-height: 24.5em)";
// The list of folders scrolls by itself in the narrow look only (surfaces.css): the other look takes its row, not its number.
const OWN_SCROLL = ".folder-list";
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

// Only a node out of its place moves: a moved one loses its focus and its scroll, and starts its animation again.
function put(parent, node, before = null) {
  if (node.parentNode !== parent || node.nextSibling !== before) parent.insertBefore(node, before);
}

// `nodes` and nothing else, in this order; an empty place is left out.
function fill(parent, ...nodes) {
  const wanted = nodes.filter(Boolean);
  for (const child of [...parent.childNodes]) if (!wanted.includes(child)) child.remove();
  wanted.forEach((node, i) => parent.childNodes[i] !== node && parent.insertBefore(node, parent.childNodes[i] ?? null));
}

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function createHeadButton(className, name, icon, press) {
  const button = createNode("button", `icon-button ${className}`);
  button.type = "button";
  button.setAttribute("aria-label", name);
  button.append(createIconNode(icon));
  button.addEventListener("click", press);
  return button;
}

// `wide`: what stands on the left of the wide look. "nav": the body of the first step, whose tiles choose the step on the right;
// "stage": the title of the first step and the `side` of the shown one; "step": the title and the `side` of the shown one.
// null: the window has no wide look.
// `movable`: a person can move the window aside, by its head or by the handle beside the close button (docs/movable-windows.md).
export function createWindowShell(root, { onClose, isBusy = () => false, close = true, movable = false, above = null, wide = null, isDirty = () => false }) {
  const stack = []; // { step, body, foot, lines, writeError, tellFault, side, act, hooks, opener, scroll, working }
  let look = "narrow";
  let shown = null; // the entry that stands in the window
  let byItself = false; // the section on the right was opened by the change of the look, not by a person
  let turning = false; // while the look changes
  let changedAt = Date.now();
  let pressedAt = 0; // the first press of the last series of clicks
  let home = null; // the top edge the window was opened at, or the one a person has moved it to
  let rest = null; // the top edge it has without a move of a person: what Center goes back to
  let topEdge = Infinity; // the highest one of the shown step
  let moved = null; // { x }: a person has moved the window; x is counted from the middle of the page
  let pageHeight = window.innerHeight;
  const listeners = new AbortController();
  const { signal } = listeners;
  const captured = { capture: true, signal };
  const jobs = new WeakMap(); // a busy button: how many works run on it, and its own text
  root.classList.add("window");
  const title = createNode("h2", "window__title");
  title.id = root.getAttribute("aria-labelledby");
  const name = createNode("h3", "window__title window__name"); // of the right column
  name.id = `${title.id}-name`;
  const head = createNode("header", "window__head");
  head.setAttribute("role", "presentation"); // else a landmark `banner` inside the dialog
  const backButton = createHeadButton("window__back", "Back", "arrowLeft", () => back());
  const closeButton = close ? createHeadButton("window__close", "Close", "x", () => !isBusy() && onClose()) : null;
  const mover = movable ? createMover() : null;
  fill(head, title, mover?.handle, closeButton);
  const side = createNode("div", "window__side");
  const sideBody = createNode("div", "window__side-body");
  const main = createNode("div", "window__main");
  root.replaceChildren(...[above, head, main].filter(Boolean));

  const top = () => stack.at(-1);
  const sections = () => wide === "nav" && look === "wide"; // the first step stands on the left, the others on the right
  const least = () => (sections() ? 2 : 1); // the levels that stay: the arrow and Escape go no further back
  const held = () => isBusy() || top()?.working > 0;
  const heldAt = (target) => held() && (isBusy() || !(head.contains(target) || side.contains(target))); // `busy` leaves the arrow, the × and the left column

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
    if ((event.key === "Enter" || event.key === " ") && heldAt(event.target) && event.target.closest(CONTROLS)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const arrow = event.key.startsWith("Arrow") && event.target.type === "radio";
    const moves = event.target.matches("select, input[type=range]") && MOVES_VALUE.test(event.key) && !event.metaKey && !event.ctrlKey;
    if ((event.repeat && (event.key === "Enter" || arrow)) || ((arrow || moves) && held())) event.preventDefault();
  }, captured);
  root.addEventListener("beforeinput", (event) => held() && event.preventDefault(), captured); // no typing, pasting or cutting during work

  // What scrolls under a line: the left column by itself; else the body, or with the foot when the body would be too low
  // (the whole card in the narrow look, all under the right head in the wide one).
  const scroller = (line) => {
    if (line && side.contains(line)) return sideBody;
    if (root.dataset.low !== "true") return top().body;
    return look === "wide" ? main : root;
  };

  // A word that does not fit beside the buttons, the handle counted, takes the title under them (docs/movable-windows.md decision 2 and R7).
  // It shows the handle first and leaves it shown until the mover's show() hides it again: the handle is counted while this is found and
  // while the room is counted, also where it is about to leave, so nothing flickers.
  function fitTitle() {
    if (mover) mover.handle.hidden = false;
    head.removeAttribute("data-below");
    head.toggleAttribute("data-below", look === "narrow" && title.scrollWidth > title.clientWidth);
  }

  function place() {
    if (!root.isConnected || !top()) return;
    const { body, foot } = top();
    const scrolled = [body, main, root].map((node) => [node, node.scrollTop]);
    // Measured from the same state each time, or the two attributes would turn each other on and off.
    root.dataset.scrolls = "false";
    if (look === "wide") root.dataset.low = "false";
    fitTitle();
    const free = window.innerHeight - root.offsetHeight;
    rest ??= Math.max(EDGE_PX, Math.floor(free / 2));
    home ??= rest;
    // never down again within a step: the rows stay under the pointer. On a whole pixel; `home` of a moved window can be half of one.
    topEdge = Math.max(EDGE_PX, Math.round(Math.min(home, topEdge, free - EDGE_PX)));
    root.style.setProperty("--window-top", `${topEdge}px`);
    mover?.show(); // before the body is measured: a handle that leaves can give the title its one line back
    // the most the body could get: the wide card has one height, the narrow one grows with its content
    const room = () => (look === "wide"
      ? main.clientHeight - foot.offsetHeight
      : window.innerHeight - 2 * EDGE_PX - (root.offsetHeight - root.clientHeight) - (above?.offsetHeight ?? 0) - head.offsetHeight - foot.offsetHeight);
    const over = body.scrollHeight > (look === "wide" ? body.clientHeight : room());
    root.dataset.scrolls = String(over); // the two lines take room of their own
    const low = over && room() < BODY_MIN_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);
    root.dataset.low = String(low);
    root.dataset.scrolls = String(over && !low);
    for (const [node, at] of scrolled) node.scrollTop = at; // a layout without the lines can clamp them
    mover?.follow();
  }
  // What a change of the look scrolls to waits for the layout: the lines of a scrolled body move its content.
  let afterPlace = null;
  // The place is worked out anew; the focused control and the error stay in view if they were.
  const settle = () => {
    place();
    afterPlace?.();
    afterPlace = null;
    const [line, fault] = [focusedLine(), shownFault()];
    if (line && inView) reveal(line); // the page may have shrunk over it
    if (fault && faultInView) reveal(fault, inView);
    note();
  };
  // The page has a new size. A moved window keeps its distance from the middle of it, as the grid does.
  const center = () => {
    mover?.stop({ undo: true }); // the new size counts for the window as it was before the drag
    syncLook();
    home = moved ? home + (window.innerHeight - pageHeight) / 2 : null;
    rest = null;
    pageHeight = window.innerHeight;
    topEdge = Infinity;
    settle();
  };
  // Whether the focused control is to be kept in view (docs/window-shell.md rule 6): a focus or a press on it with any part of
  // it in view says so, and only a scroll that shows less of it than before takes that back.
  let inView = false;
  let shownPx = 0; // how much of it was seen when last noted
  let faultInView = false; // the error or the result that is shown was whole in view
  const focusedLine = () => {
    const focused = document.activeElement;
    return top() && focused !== root && root.contains(focused) ? (focused.closest(".choice") ?? focused) : null;
  };
  const shownFault = () => [".window__error", ".window__lines > .window__note"].flatMap((line) => [...root.querySelectorAll(`${line}:not(:empty)`)]).find((node) => node.getClientRects().length > 0);
  // How much of a line is seen, in px, through every part that scrolls around it (in the narrow look also the list, inside
  // the body or the card), and whether that is as much of it as fits.
  const seen = (line) => {
    let { top, bottom, height } = (scroller(line).contains(line) ? scroller(line) : root).getBoundingClientRect();
    const list = look === "narrow" && line.closest(OWN_SCROLL)?.getBoundingClientRect();
    // how much of the line fits is told by the lower of the two parts, not by what a scroll has left of them together
    if (list) [top, bottom, height] = [Math.max(top, list.top), Math.min(bottom, list.bottom), Math.min(height, list.height)];
    const box = line.getBoundingClientRect();
    const px = Math.max(0, Math.min(box.bottom, bottom) - Math.max(box.top, top));
    return { px, whole: px >= Math.min(box.height, height - RING_PX) - 1 };
  };
  const noteFault = () => {
    const fault = top() && shownFault();
    faultInView = Boolean(fault) && seen(fault).whole;
  };
  const note = () => {
    const line = focusedLine();
    if (line) {
      const { px, whole } = seen(line);
      inView = whole || (inView && px > shownPx - 1);
      shownPx = px;
    }
    noteFault();
  };
  // The focus comes to a control, or it is pressed (also on its text or icon, also by a key).
  const take = (event) => {
    const line = focusedLine();
    if (turning || !line?.contains(event.target)) return;
    shownPx = seen(line).px;
    if (shownPx || event.type === "focusin") inView = shownPx > 0;
    noteFault();
  };
  for (const type of ["focusin", "pointerdown", "click"]) root.addEventListener(type, take, { signal });
  root.addEventListener("scroll", note, captured); // of the body and of the card: the event does not bubble
  const sizes = new ResizeObserver(() => (look === "wide" && top() ? settle() : place()));
  sizes.observe(root);
  // The narrow card has a new size when its content has one, or its body has at the height limit. The wide card and its body never do:
  // there every part of the body and the foot is watched.
  let watched = [];
  function watch() {
    const { body, foot, lines } = shown;
    const now = look === "wide" ? [body, foot, ...body.children, ...lines.children] : [body];
    const gone = watched.filter((node) => !now.includes(node));
    const come = now.filter((node) => !watched.includes(node));
    for (const node of gone) sizes.unobserve(node);
    for (const node of come) sizes.observe(node);
    watched = now;
    return gone.length + come.length > 0;
  }
  const texts = new MutationObserver(() => {
    if (look === "wide" && shown && watch()) settle(); // nothing is told about the size of a part that has gone
    noteFault(); // an error comes without a scroll and without a focus
  });
  texts.observe(root, { childList: true, characterData: true, subtree: true });
  window.addEventListener("resize", center, { signal });

  // A line comes into view by the least amount, but the focused control stays whole in view (`keep`: unless a person scrolled it away).
  // Where the two fit only without their room, the room goes.
  function reveal(line, keep = true) {
    place();
    const pane = scroller(line);
    if (!pane.contains(line)) return;
    const port = pane.getBoundingClientRect();
    const box = line.getBoundingClientRect();
    const focused = keep && pane.contains(document.activeElement) && document.activeElement !== pane ? document.activeElement.getBoundingClientRect() : null;
    let by = Math.ceil(box.bottom + RING_PX - port.bottom);
    if (by > 0) {
      by = Math.min(by, Math.max(0, Math.floor(box.top - RING_PX - port.top)));
      if (focused) {
        const free = Math.floor(focused.top - port.top);
        const least = Math.ceil(box.bottom - port.bottom);
        by = Math.min(by, Math.max(0, free - RING_PX, least <= free ? least : 0));
      }
    } else {
      by = Math.min(0, Math.floor(box.top - RING_PX - port.top));
      if (focused) by = Math.max(by, Math.min(0, Math.ceil(focused.bottom + RING_PX - port.bottom)));
    }
    pane.scrollTop += by;
  }

  // The parts of a step that have one place in the narrow look and another in the wide one.
  function arrange(entry) {
    const { body, foot, lines, writeError, act } = entry;
    const isWide = look === "wide";
    if (isWide) fill(sideBody, sections() ? stack[0].body : entry.side?.node);
    else if (entry.side?.narrow) put(body, entry.side.node, body.firstChild === entry.side.node ? entry.side.node.nextSibling : body.firstChild);
    else entry.side?.node.remove();
    for (const { node, place } of act ?? []) {
      if (!isWide && place.nextSibling !== node) place.after(node);
      if (isWide && node.parentNode !== foot) foot.append(node);
    }
    const buttons = act?.at(-1).node ?? [...foot.children].find((node) => node !== writeError);
    if (isWide && buttons && !foot.contains(lines)) put(foot, writeError, buttons);
    else writeError.remove();
    entry.tellFault();
    fill(main, body, foot.childElementCount > 0 && foot);
  }

  function layOut(entry) {
    shown = entry;
    const isWide = look === "wide";
    const named = isWide && wide !== "step" && stack.length > 1; // the first screen would repeat the title on the left
    root.dataset.step = entry.step.name;
    setText(title, (isWide && wide !== "step" ? stack[0] : entry).step.title);
    setText(name, named ? entry.step.title : "");
    entry.body.setAttribute("aria-labelledby", (named ? name : title).id);
    if (isWide) {
      fill(side, title, sideBody);
      put(root, side, head);
    } else {
      side.remove();
      if (above) put(root, above, head);
    }
    fill(head, stack.length > least() && entry.step.back !== false && backButton, isWide ? named && name : title, isWide && above, mover?.handle, closeButton);
    for (const node of root.querySelectorAll(":scope > :is(.window__body, .window__foot)")) node.remove(); // a caller has measured them here
    arrange(entry);
    stack[0].hooks.current?.(sections() ? stack[1].step.name : null);
    watch();
  }

  // The move of the window by hand: a drag by the head, and the handle in it with its arrow keys and its menu
  // (docs/movable-windows.md decisions 2 to 7 and 10).
  function createMover() {
    let drag = null; // { id, x, y, start, share, from, on }: the pointer, where it was pressed (share: across the window), the place then and what to go back to
    let menu = null; // the open menu of the handle
    let stood = null; // where the handle was when the menu opened
    // What is left of a press that has closed the menu. Beside it: { click: it was outside the window, focus: it must not move the focus }.
    // On an item: { series }, the rest of a quick series of presses presses nothing.
    let spent = null;
    const spare = () => ({ // how far the window can go from one limit to the other
      x: Math.max(0, document.documentElement.clientWidth - root.offsetWidth - 2 * EDGE_PX),
      y: Math.max(0, window.innerHeight - root.offsetHeight - 2 * EDGE_PX)
    });
    const clamp = (value, low, high) => Math.round(Math.max(low, Math.min(value, high)));
    const across = (x) => clamp(x, -spare().x / 2, spare().x / 2);
    const shownX = () => across(moved?.x ?? 0); // a small page pulls the window in; its own distance stays
    // A wide window takes the narrow look at its first move: at its top edge, or as high as the narrow one needs (decision 12).
    function turn() {
      moved = { x: 0 };
      home = topEdge;
      topEdge = Infinity;
      syncLook();
      settle();
    }
    function go({ x, y }) {
      const turns = look === "wide";
      if (turns) turn();
      const next = { x: across(x), y: clamp(y, EDGE_PX, EDGE_PX + spare().y) };
      if (!turns && next.x === shownX() && next.y === topEdge) return; // at a limit: it has not been moved
      home = next.y;
      moved = { x: next.x };
      topEdge = Infinity;
      place();
    }
    // All that a move which is given up brings back: the place, the look, who opened the section on the right, the focus and the scrolls.
    const snapshot = () => ({
      home, moved, topEdge, look,
      own: byItself ? stack[1] : null,
      focus: root.contains(document.activeElement) ? document.activeElement : null,
      scrolls: [sideBody, shown.body, main, root].map((node) => [node, node.scrollTop])
    });
    function restore(from) {
      moved = from.moved;
      const turned = from.look !== look;
      if (turned) {
        // back to what it was; after a new size of the page the caller goes on from there to what the page holds by now
        syncLook(from.look, from.focus);
        if (from.own === stack[1]) byItself = true;
      }
      ({ home, topEdge } = from);
      settle();
      if (turned) for (const [node, at] of from.scrolls) node.scrollTop = at; // the end is nearer before settle()
    }
    // Ends a drag where the window stands; `undo`: the drag is given up. Says whether the window was being dragged.
    function end({ undo = false } = {}) {
      if (!drag) return false;
      const { on, from } = drag;
      drag = null;
      delete root.dataset.moving;
      if (on && undo) restore(from);
      return on;
    }

    // Back to where the window would be had nobody moved it.
    function recenter() {
      moved = null;
      syncLook(); // the wide look comes back with it
      home = rest;
      topEdge = Infinity;
      settle();
    }
    // What ends everything the hand does: the drag and the menu.
    function stop(how) {
      end(how);
      shut();
    }
    // Closes the menu. The focus that was in it, or that is nowhere, goes to the handle, or to the close button where the handle is hidden.
    // Says whether there was a menu.
    function shut() {
      if (!menu) return false;
      const node = menu;
      menu = null; // first: the removal takes the focus, and its event comes back here
      handle.setAttribute("aria-expanded", "false");
      if (node.contains(document.activeElement) || document.activeElement === document.body) (handle.hidden ? closeButton : handle)?.focus({ preventScroll: true });
      node.remove();
      return true;
    }
    // By an item of the menu. `to`: a place for go(), null for Center.
    function glide(to) {
      const from = root.getBoundingClientRect();
      const before = look;
      if (to) go(to);
      else recenter();
      const { x, y } = root.getBoundingClientRect();
      // the change of the look has no motion (R12)
      if (look !== before || (x === from.x && y === from.y) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      root.animate([{ translate: `${from.x - x}px ${from.y - y}px` }, { translate: "0" }], { duration: GLIDE_MS, easing: "ease-out" });
    }
    function createItem([text, icon, to]) {
      const item = createNode("button", "add-menu__item");
      item.type = "button";
      item.tabIndex = -1;
      item.setAttribute("role", "menuitem");
      item.append(createIconNode(icon), createNode("span", null, text));
      item.addEventListener("click", (event) => {
        if (event.detail > 1) return; // not the second click of a double one: the menu can stand over the handle
        shut();
        if (event.detail) spent = { series: true };
        glide(to);
      });
      return item;
    }
    function unfold() {
      for (const running of root.getAnimations()) running.finish(); // where the handle stands, not where it glides through
      const room = spare();
      // A few pixels are no way to go. A wide window has the two sides.
      const [x, y] = look === "wide" ? [Infinity, 0] : [room.x, room.y].map((way) => (way < STEP_PX ? 0 : way));
      const covered = x < root.offsetWidth; // the two sides leave a strip that the window covers from both: up and down help there
      const here = { x: shownX(), y: topEdge };
      const node = createNode("div", "add-menu window__menu"); // the look of the menu Add
      node.popover = "manual"; // over the edge of the card, which cuts what it holds
      node.setAttribute("role", "menu");
      node.setAttribute("aria-label", "Move window");
      node.append(...[
        x && ["Move left", "arrowLeft", { x: -x, y: here.y }],
        y && covered && ["Move up", "arrowUp", { x: here.x, y: 0 }],
        ["Center", "center", null],
        y && covered && ["Move down", "arrowDown", { x: here.x, y: window.innerHeight }],
        x && ["Move right", "arrowRight", { x, y: here.y }]
      ].filter(Boolean).map(createItem));
      node.addEventListener("mousedown", (event) => event.preventDefault()); // beside an item the focus would go to nowhere
      node.addEventListener("keydown", (event) => {
        const items = [...node.children];
        const at = items.indexOf(document.activeElement);
        const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
        if (to !== undefined) items.at(to % items.length).focus();
        else if (event.key === "Tab") shut();
        else return;
        event.preventDefault();
        event.stopPropagation(); // the trap of Tab is on the document
      });
      // The focus went out of the menu; a window of the browser that is left keeps it where it was.
      node.addEventListener("focusout", () => queueMicrotask(() => menu === node && !node.contains(document.activeElement) && shut()));
      menu = node;
      head.append(node);
      node.showPopover();
      stood = handle.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = node;
      const below = stood.bottom + MENU_GAP_PX;
      node.style.left = `${Math.max(MENU_EDGE_PX, Math.min(stood.right, document.documentElement.clientWidth - MENU_EDGE_PX) - width)}px`;
      node.style.top = `${below + height + MENU_EDGE_PX <= window.innerHeight ? below : Math.max(MENU_EDGE_PX, stood.top - MENU_GAP_PX - height)}px`;
      handle.setAttribute("aria-expanded", "true");
      node.firstChild.focus({ preventScroll: true });
    }
    // The menu does not stay behind a handle that has moved or left, for any reason.
    function follow() {
      if (!menu) return;
      const now = handle.getBoundingClientRect();
      if (handle.hidden || Math.abs(now.left - stood.left) > 1 || Math.abs(now.top - stood.top) > 1) shut();
    }
    const handle = createHeadButton("window__move", "Move window", "grip", (event) => {
      // not the second click of a double one, and no menu during a drag; during a write no press gets here
      if (event.detail > 1 || drag?.on) return;
      if (!shut()) unfold();
    });
    handle.setAttribute("aria-haspopup", "menu");
    handle.setAttribute("aria-expanded", "false");
    handle.setAttribute("aria-description", "Arrow keys move the window");
    handle.addEventListener("keydown", (event) => {
      const by = ARROWS[event.key];
      if (!by || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation(); // the grid behind the window has arrows of its own
      if (drag?.on || isBusy() || root.dataset.movable !== "true") return;
      const step = STEP_PX * (event.shiftKey ? 4 : 1);
      const from = snapshot();
      go({ x: shownX() + by[0] * step, y: topEdge + by[1] * step });
      // No arrow moves the window the other way: where the narrow one has no room in that direction, the wide one stays as it was.
      // Nothing has been painted in between.
      if (from.look === "wide" && shownX() * by[0] + (topEdge - from.topEdge) * by[1] <= 0) restore(from);
    });

    // In the wide look the title stands over the left column, and drags as the head does.
    const onHead = (target) => root.dataset.movable === "true" && (head.contains(target) || title.contains(target)) && !target.closest("button:not(.window__move), .window__menu");
    // The focus stays where it was, also in a field with its cursor; a press on the handle takes it, as on any button, but not from the open menu,
    // in both looks: a press that took it would close the menu before its click, which would open it again.
    root.addEventListener("mousedown", (event) => {
      if (handle.contains(event.target) ? menu : onHead(event.target)) event.preventDefault();
    }, { signal });
    root.addEventListener("scroll", follow, captured); // of the low card
    // A press beside the open menu closes it. One outside the window does nothing else: the window does not close by it.
    window.addEventListener("pointerdown", (event) => {
      if (!spent?.series) spent = null; // a pointer event does not say its place in a series: the mousedown after it does
      if (!menu || menu.contains(event.target) || handle.contains(event.target)) return;
      const outside = !root.contains(event.target);
      spent = { click: outside, focus: outside || !event.target.closest(`${CONTROL}, label`) };
      shut();
    }, captured);
    window.addEventListener("mousedown", (event) => {
      if (spent?.series && event.detail === 1) spent = null; // a new press
      if (spent?.focus || spent?.series) event.preventDefault();
    }, captured);
    window.addEventListener("click", (event) => {
      if (!event.detail || !(spent?.series ? event.detail > 1 : spent?.click)) return;
      if (!spent.series) spent = null;
      event.preventDefault();
      event.stopPropagation();
    }, captured);
    root.addEventListener("pointerdown", (event) => {
      const tooSoon = Date.now() - changedAt < PRESS_GUARD_MS;
      if (event.button || !event.isPrimary || tooSoon || isBusy() || !onHead(event.target)) return;
      end(); // a drag whose release never came
      const card = root.getBoundingClientRect();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, share: (event.clientX - card.left) / card.width, start: { x: shownX(), y: topEdge }, on: false };
    }, { signal });
    window.addEventListener("pointermove", (event) => {
      if (event.pointerId !== drag?.id) return;
      if (!(event.buttons & 1)) return void end(); // the main button is up: with another one held no pointerup says so
      const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
      if (!drag.on) {
        if (Math.hypot(dx, dy) < DRAG_PX) return;
        drag.on = true;
        // the release is the head's, wherever the pointer is then: it presses nothing, also after the drag has ended
        head.setPointerCapture(drag.id);
        root.dataset.moving = "";
        shut(); // first: the snapshot keeps the focus, which leaves the menu, and the head may be laid anew
        drag.from = snapshot();
        if (look === "wide") {
          turn();
          // The narrow window has the pointer at the same share of its width (R9).
          drag.start = { x: drag.x - document.documentElement.clientWidth / 2 + (0.5 - drag.share) * root.offsetWidth, y: topEdge };
        }
      }
      go({ x: drag.start.x + dx, y: drag.start.y + dy });
    }, { signal });
    window.addEventListener("pointerup", (event) => event.pointerId === drag?.id && end(), { signal });
    window.addEventListener("pointercancel", (event) => event.pointerId === drag?.id && end({ undo: true }), { signal });
    window.addEventListener("blur", () => end({ undo: true }), { signal });
    // Before the caller hears the key: Escape gives the drag up, or closes the menu, and does nothing else.
    window.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !(end({ undo: true }) || shut())) return;
      event.preventDefault();
      event.stopPropagation();
    }, captured);
    // A write ends a drag, also one that is over before the pointer moves again, and closes the menu: every write marks the window.
    const writes = new MutationObserver(() => stop());
    writes.observe(root, { attributeFilter: ["aria-busy"] });

    return {
      handle,
      stop,
      follow,
      // The handle stands in the wide look and where the narrow window has room to go.
      show() {
        const room = spare();
        const stuck = look === "narrow" && Math.max(room.x, room.y) < STEP_PX;
        if (stuck && document.activeElement === handle) closeButton?.focus({ preventScroll: true });
        handle.hidden = stuck;
        root.dataset.movable = String(!stuck);
        root.style.setProperty("--window-x", `${shownX()}px`);
      },
      dispose: () => writes.disconnect()
    };
  }

  function show(entry) {
    mover?.stop(); // what the window does by itself is stronger than the hand
    delete root.dataset.turned;
    layOut(entry);
    changedAt = Date.now();
    topEdge = Infinity;
    place();
    entry.body.scrollTop = entry.scroll.body;
    main.scrollTop = entry.scroll.main;
    root.scrollTop = entry.scroll.card;
  }

  // The first step alone is no wide window: the section it names stands beside it. Returns its tile.
  function openFirst() {
    if (!sections() || stack.length > 1) return null;
    const { step, tile } = stack[0].hooks.first();
    stack[0].opener = tile;
    enter(step);
    return tile;
  }

  function keepFirstRow() {
    const list = shown.body.querySelector(OWN_SCROLL);
    if (!list) return () => {};
    const pane = () => (look === "wide" ? scroller() : list);
    const from = pane();
    const { top } = from.getBoundingClientRect();
    // While the line about the file over the list is whole in view it is the first line, and nothing is to be kept.
    const past = list.previousElementSibling.getBoundingClientRect().top < scroller().getBoundingClientRect().top - 1;
    const row = (list.scrollTop || past) && [...list.children].find((node) => node.getBoundingClientRect().top >= top - 1);
    return () => {
      shown.body.scrollTop = list.scrollTop = 0; // no place of an earlier look
      const to = pane();
      if (row) to.scrollTop += row.getBoundingClientRect().top - to.getBoundingClientRect().top;
    };
  }

  // The only rule of the look, and the only place that writes it down.
  const media = wide ? matchMedia(WIDE) : null;
  const wanted = () => (media?.matches && !moved ? "wide" : "narrow"); // a moved window is narrow (decision 12)
  // `next` and `held`: the look and the focus that a move which is given up brings back.
  function syncLook(next = wanted(), held = null) {
    if (root.dataset.look === next) return;
    const focused = held ?? (root.contains(document.activeElement) ? document.activeElement : null);
    const onRight = focused && (head.contains(focused) || main.contains(focused));
    const leaves = sections() && byItself && !moved && stack.length === 2 && !onRight; // a person who moves the window looks at the section (R11)
    const keepRow = top() && keepFirstRow();
    root.dataset.look = look = next;
    rest = null; // it was counted with the height of the other look
    if (!top()) return;
    turning = true;
    root.dataset.turned = ""; // nothing fades in, and the presses are not held back: this is no change of a step
    const at = shown.body.scrollTop;
    if (openFirst()) byItself = true;
    else if (leaves) {
      stack.pop().hooks.leave?.();
      top().hooks.update?.();
    }
    if (look === "narrow") byItself = false;
    const same = shown === top();
    layOut(top());
    if (same) shown.body.scrollTop = at;
    if (focused && document.activeElement !== focused) {
      if (root.contains(focused)) focused.focus({ preventScroll: true });
      if (document.activeElement !== focused) {
        focusDefault(top())?.focus({ preventScroll: true }); // it is not there in this look
        inView = true;
      }
    }
    afterPlace = () => {
      if (same) keepRow();
      if (focused && inView) document.activeElement.scrollIntoView({ block: "nearest" }); // the list of folders scrolls by itself in one look only
    };
    turning = false;
  }
  media?.addEventListener("change", center, { signal }); // a new font size of the browser is no `resize`

  function createScreen(entry) {
    const { body, foot } = entry;
    // Both are in the document from the start, or their first text would not be announced.
    const note = createNode("p", "window__note");
    note.setAttribute("role", "status");
    note.id = `window-note-${entry.step.name}`;
    const error = createNode("p", "window__note window__error");
    error.setAttribute("role", "alert");
    error.id = `window-error-${entry.step.name}`;
    // A write that failed: in the wide look over the buttons of the foot (docs/wide-windows.md decision 3), else in the line of any error.
    const writeError = createNode("p", "window__note window__error");
    writeError.setAttribute("role", "alert");
    writeError.id = `window-write-error-${entry.step.name}`;
    let described = null; // the control that the shown line describes
    let fault = null; // the shown error: { text, control, write }
    // The line it stands in. After a change of the look this may be the other one.
    function tellFault() {
      const line = fault?.write && foot.contains(writeError) ? writeError : error;
      const other = line === error ? writeError : error;
      setText(other, "");
      setText(line, fault?.text ?? "");
      if (!fault?.control) return line;
      describeError(fault.control, other.id, false);
      describeError(fault.control, line.id, true);
      return line;
    }
    const clear = () => {
      note.textContent = "";
      if (described) for (const { id } of [note, error, writeError]) describeError(described, id, false);
      described = null;
      fault = null;
      tellFault();
    };
    const lines = createNode("div", "window__lines");
    lines.append(note, error);
    Object.assign(entry, { lines, writeError, tellFault });
    const current = () => stack.includes(entry) && root.isConnected;
    const show = (node, quiet) => !quiet && current() && top() === entry && reveal(node);
    return {
      body,
      foot,
      lines,
      arrow: backButton,
      current,
      clear,
      scroller: () => scroller(),
      // What stands on the left in the wide look; in the narrow one first in the body, or with `narrow: false` nowhere.
      side(node, { narrow = true } = {}) {
        entry.side = { node, narrow };
        if (shown === entry) layOut(entry);
      },
      // The buttons of a step that stand here in the body, and in the wide look in the foot. The last argument may be { text }:
      // a line that goes with them, over them; it may stand in the body already, and comes back to that place.
      act(...buttons) {
        const { text = null } = buttons.at(-1) instanceof Node ? {} : buttons.pop();
        const row = createWindowActions(...buttons);
        entry.act = [text, row].filter(Boolean).map((node) => {
          const place = document.createComment("");
          if (node.parentNode === body) body.insertBefore(place, node);
          else body.append(place, node);
          return { node, place };
        });
        if (shown === entry) layOut(entry);
        return row;
      },
      say(text, { quiet = false, control = null } = {}) {
        clear();
        note.textContent = text;
        if (control) describeError((described = control), note.id, true);
        show(note, quiet);
      },
      fail(text, control, { write = false } = {}) {
        clear();
        described = control;
        fault = { text, control, write };
        show(tellFault());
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

  function enter(step) {
    const under = top();
    if (under) under.scroll = { body: under.body.scrollTop, main: main.scrollTop, card: root.scrollTop };
    const entry = { step, hooks: {}, body: createNode("div", "window__body"), foot: createNode("div", "window__foot"), scroll: { body: 0, main: 0, card: 0 }, working: 0 };
    entry.body.setAttribute("role", "group");
    entry.body.setAttribute("aria-labelledby", title.id);
    stack.push(entry);
    entry.hooks = step.build(createScreen(entry)) ?? {};
    if (!entry.lines.parentNode) entry.body.append(entry.lines);
  }

  function open(step, { from = document.activeElement } = {}) {
    if (top()) top().opener = from;
    byItself = false;
    enter(step);
    const tile = openFirst();
    show(top());
    const control = tile ?? focusDefault(top());
    control?.focus({ preventScroll: true });
    control?.scrollIntoView({ block: "nearest" }); // the step opens at its top, or as far down as this control needs
  }

  // A press on the tile of a section. In the wide look the section takes the place of the shown one, and the focus stays on the tile.
  function choose(step, { from = document.activeElement } = {}) {
    if (!sections()) {
      open(step, { from });
      return;
    }
    byItself = false;
    const again = stack[1].step.name === step.name;
    if (again && stack.length === 2) return;
    while (stack.length > (again ? 2 : 1)) stack.pop().hooks.leave?.();
    if (again) top().hooks.update?.();
    else {
      top().opener = from;
      enter(step);
    }
    show(top());
    if (root.contains(from)) from.focus({ preventScroll: true });
  }

  function back() {
    if (stack.length <= least() || isBusy()) return false;
    stack.pop().hooks.leave?.();
    const entry = top();
    entry.hooks.update?.();
    show(entry);
    if (root.contains(entry.opener)) entry.opener.focus({ preventScroll: true });
    if (document.activeElement !== entry.opener) focusDefault(entry)?.focus({ preventScroll: true }); // it is gone or disabled now
    return true;
  }

  syncLook(); // before the first step: the first frame already has its look

  return {
    open,
    choose,
    back,
    fitTitle, // for a caller that measures the head before the window is shown
    escape() {
      if (!isBusy() && !back()) onClose();
    },
    // A press on the ground behind the window (docs/movable-windows.md decision 8); the one that closed the menu never gets here.
    outside() {
      if (!isBusy() && !isDirty() && !top().hooks.isDirty?.()) onClose();
    },
    update() {
      for (const entry of stack) entry.hooks.update?.();
    },
    dispose() {
      sizes.disconnect();
      texts.disconnect();
      mover?.dispose();
      listeners.abort();
      while (stack.length) stack.pop().hooks.leave?.();
    },
    get look() {
      return look;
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
  const buttons = new Map();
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
    buttons.set(name, tile);
    grid.append(tile);
  }
  grid.setValue = (name, text) => {
    values.get(name).textContent = text;
  };
  // The tile of the section that stands beside the tiles; null: none does.
  grid.setCurrent = (name) => {
    for (const [own, tile] of buttons) {
      if (own === name) tile.setAttribute("aria-current", "true");
      else tile.removeAttribute("aria-current");
    }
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
