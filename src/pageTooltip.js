// The one tooltip of the page (the screen `tooltip` of docs/newtab-state-map.md, docs/page-services.md): its node, its listeners and who
// owns it. newtab.js hands in the root of the grid and the question whether a tooltip may be shown now.

import { placeTooltip, tooltipPassesThrough } from "./widgetsLayout.js";
import { createNode } from "./windowShell.js";

// The scroll that a tooltip's own focus (or the render that brought it back) causes must not hide it (docs/backlog-closeout.md decision 7).
// The window is the clock (250 ms) or a flag held until the next frame, whichever still covers the event: the scroll event of a scroll caused by a
// focus comes in the next frame's scroll steps, before that frame's animation-frame callbacks, so the flag (cleared by such a callback, it covers
// every scroll event up to then, not one event) covers a frame that a busy thread delayed past the 250 ms. A hidden tab runs no callbacks: the flag then stays until its first frame (accepted, exception 12).
const TOOLTIP_FOCUS_SCROLL_MS = 250;

export function createPageTooltip(deps) {
  const { root: favoritesRoot, mayShow } = deps;

  // One shared tooltip for every trigger, appended to body so no scrolling container clips it.
  const tooltipLayer = createNode("div", "tooltip");
  tooltipLayer.id = "tooltip";
  tooltipLayer.setAttribute("role", "tooltip");
  tooltipLayer.hidden = true;
  document.body.appendChild(tooltipLayer);

  let tooltipTrigger = null;
  // Who opened the tooltip, remembered when it is shown: "keyboard" (focus-visible focus) or "pointer". Never worked out again later (decision 6, Ruling 8).
  let tooltipOwner = null;
  let suppressTooltipOnFocus = false;
  let ignoreScrollUntil = 0;
  let ignoreNextScroll = false;
  let scrollWindowToken = 0;

  function openTooltipScrollWindow() {
    ignoreScrollUntil = performance.now() + TOOLTIP_FOCUS_SCROLL_MS; // the browser may scroll the tile into view
    ignoreNextScroll = true;
    const token = (scrollWindowToken += 1);
    requestAnimationFrame(() => {
      if (token === scrollWindowToken) ignoreNextScroll = false;
    });
  }
  const tooltipScrollWindowOpen = () => ignoreNextScroll || performance.now() < ignoreScrollUntil;

  function hideTooltip() {
    tooltipLayer.hidden = true;
    tooltipTrigger = null;
    tooltipOwner = null;
  }

  function hideTooltipIfVisible() {
    if (tooltipLayer.hidden) return false;
    hideTooltip();
    return true;
  }

  // The boxes of every other tile of the grid (a link, a weather tile, a system tile, the hint tile), for the tooltip that covers one of them.
  function otherTileBoxes(trigger) {
    return [...(favoritesRoot?.querySelectorAll(".desktop-grid > [data-widget-id]") ?? [])]
      .filter((tile) => tile !== trigger)
      .map((tile) => {
        const r = tile.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      });
  }

  function showTooltipFor(trigger, owner) {
    if (!mayShow()) return; // tooltips are for normal mode only
    // the text is the trigger's data-tooltip-label (a tile with no text node: the 1×1 city hint) or the [data-tooltip-text] child of a weather tile
    const text = trigger.dataset.tooltipLabel ?? trigger.querySelector("[data-tooltip-text]")?.textContent;
    if (!text) return;
    tooltipTrigger = trigger;
    tooltipOwner = owner;
    tooltipLayer.textContent = text;
    tooltipLayer.style.visibility = "hidden";
    tooltipLayer.hidden = false;
    const t = trigger.getBoundingClientRect();
    const w = tooltipLayer.getBoundingClientRect();
    const { left, top, side } = placeTooltip({
      trigger: { top: t.top, bottom: t.bottom, left: t.left, width: t.width },
      tooltip: { width: w.width, height: w.height },
      viewport: { width: window.innerWidth, height: window.innerHeight }
    });
    tooltipLayer.style.left = `${left}px`;
    tooltipLayer.style.top = `${top}px`;
    tooltipLayer.dataset.side = side; // the strip of the tooltip's ::before faces the trigger
    // Not hoverable (pass-through, as on the base): a tooltip the keyboard owns, one the clamp left over its trigger, one with less than the gap
    // between it and the trigger (its strip would cover the tile's edge), and one that covers another tile (stage 5; it closes when the pointer
    // leaves the trigger, the pointerout of #favorites). Only a tooltip the pointer opened is hoverable (decision 6, Ruling 8).
    tooltipLayer.toggleAttribute(
      "data-passthrough",
      owner === "keyboard" ||
        tooltipPassesThrough({
          trigger: { top: t.top, bottom: t.bottom, left: t.left, width: t.width },
          tooltip: { left, top, width: w.width, height: w.height },
          others: otherTileBoxes(trigger)
        })
    );
    tooltipLayer.style.visibility = "";
  }

  const tooltipTriggerOf = (event) =>
    event.target instanceof Element ? event.target.closest("[data-tooltip-trigger]") : null;

  favoritesRoot?.addEventListener("pointerover", (event) => {
    const trigger = tooltipTriggerOf(event);
    if (trigger && trigger !== tooltipTrigger) showTooltipFor(trigger, "pointer");
  });
  // A tooltip the keyboard owns stays while the focus stays, whatever the pointer does, and it takes no pointer events (decision 6).
  const keyboardOwnsTooltip = () => tooltipOwner === "keyboard";

  // The trigger keeps the tooltip when the pointer goes onto it (the strip included); the tooltip's own pointerout closes it when the pointer
  // goes anywhere but the trigger or itself. No timer (Ruling 8).
  favoritesRoot?.addEventListener("pointerout", (event) => {
    const trigger = tooltipTriggerOf(event);
    if (!trigger || trigger !== tooltipTrigger || trigger.contains(event.relatedTarget) || keyboardOwnsTooltip()) return;
    if (tooltipLayer.contains(event.relatedTarget)) return;
    hideTooltip();
  });
  tooltipLayer.addEventListener("pointerout", (event) => {
    if (tooltipLayer.contains(event.relatedTarget) || tooltipTrigger?.contains(event.relatedTarget) || keyboardOwnsTooltip()) return;
    hideTooltip();
  });
  favoritesRoot?.addEventListener("focusin", (event) => {
    if (suppressTooltipOnFocus) return;
    const trigger = tooltipTriggerOf(event);
    if (!trigger || !trigger.matches(":focus-visible")) return;
    openTooltipScrollWindow();
    requestAnimationFrame(() => {
      if (document.activeElement === trigger) showTooltipFor(trigger, "keyboard");
    });
  });
  favoritesRoot?.addEventListener("focusout", (event) => {
    if (tooltipTriggerOf(event) === tooltipTrigger) hideTooltip();
  });
  favoritesRoot?.addEventListener(
    "scroll",
    () => {
      if (!tooltipScrollWindowOpen()) hideTooltip();
    },
    true
  );
  favoritesRoot?.addEventListener("wheel", hideTooltip, { passive: true });
  favoritesRoot?.addEventListener("touchmove", hideTooltip, { passive: true });
  window.addEventListener("resize", hideTooltip);
  // The tooltip is outside #favorites, so a wheel turn or a touch move over it needs its own listener
  tooltipLayer.addEventListener("wheel", hideTooltip, { passive: true });
  tooltipLayer.addEventListener("touchmove", hideTooltip, { passive: true });

  // The widget id of the tile whose tooltip is shown for KEYBOARD focus (the tile is the focused element and matches :focus-visible), else null.
  // A tooltip that is open for the pointer is not remembered: the pointer opens it again on the next move (docs/backlog-closeout.md decision 6).
  function keyboardTooltipTileId() {
    const trigger = tooltipTrigger;
    if (!trigger || tooltipLayer.hidden || document.activeElement !== trigger || !trigger.matches(":focus-visible")) return null;
    return trigger.dataset.widgetId ?? null;
  }

  // After the render: when the focused element is that tile's new node (same data-widget-id, still keyboard-focused) show its tooltip again
  // (normal mode, no drag: showTooltipFor returns in the others), and open the scroll window, because the render may have scrolled.
  function restoreKeyboardTooltip(id) {
    if (!id) return;
    const tile = document.activeElement;
    if (!(tile instanceof HTMLElement) || tile.dataset.widgetId !== id || !tile.matches("[data-tooltip-trigger]") || !tile.matches(":focus-visible")) return;
    if (!mayShow()) return;
    // A tile that another tab carried wholly out of the window (the focus does not scroll to it: restoreFocus uses preventScroll) gets no tooltip: it would
    // stand against the window edge with no tile beside it (docs/backlog-closeout.md decision 6, checkpoint L1-01).
    const box = tile.getBoundingClientRect();
    const root = document.documentElement;
    if (box.bottom <= 0 || box.top >= root.clientHeight || box.right <= 0 || box.left >= root.clientWidth) return;
    openTooltipScrollWindow();
    showTooltipFor(tile, "keyboard"); // the owner is the keyboard: the tooltip stays pass-through and closes with the focus only
  }

  return {
    hideTooltip,
    hideTooltipIfVisible,
    showTooltipFor,
    openTooltipScrollWindow,
    tooltipScrollWindowOpen,
    keyboardTooltipTileId,
    restoreKeyboardTooltip,
    suppressOnFocus(suppress) {
      suppressTooltipOnFocus = suppress;
    },
    isShown: () => !tooltipLayer.hidden
  };
}
