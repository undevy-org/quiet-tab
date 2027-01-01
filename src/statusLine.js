// The status line of the page with its chip, and the live region (the screen `status` of docs/newtab-state-map.md, docs/page-services.md).
// newtab.js hands in the two nodes, the bar of the grid actions and what the line asks of other screens.

const DESKTOP_STATUS_MS = 8000;
const ANNOUNCE_FALLBACK_MS = 50;

export function createStatusLine(deps) {
  const { chip: desktopStatus, live: desktopLive, gridBar, keepHoldAcrossChipRelease, endTidyStrip, scheduleCityMessage, windowLiveLine } = deps;
  let desktopStatusTimer = 0;
  let layoutFailureChipShown = false; // the chip with the Reload button is up: Escape dismisses it (the `status` layer)
  let desktopStatusPersistent = false; // the shown message is a `persist` one (the ensure failure): a retry failure must not displace it

  // docs/layers-low-window.md decision 12: --status-reserve (px) on :root is the distance from the window bottom to the chip's
  // top while the chip exists (border box height + --status-chip-offset-bottom), 0 when it is hidden. The chip is
  // position: fixed, so it takes no room by itself; the CSS uses the property for .desktop padding-bottom and the root
  // scroll-padding-bottom only, never for any layout input (columns, viewportRows) and nothing is written to storage.
  // docs/tidy-up.md decision 3: --action-room (px) is the same distance for the action panel and the strip above it, 0 while neither is shown.
  const rootPx = (name) => Number.parseFloat(document.documentElement.style.getPropertyValue(name)) || 0;
  function writeActionRoom() {
    const { height } = gridBar.getBoundingClientRect();
    document.documentElement.style.setProperty("--action-room", height > 0 ? `${height + Number.parseFloat(getComputedStyle(gridBar).bottom)}px` : "0px");
  }

  function writeStatusReserve(height) {
    const offset = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--status-chip-offset-bottom")) || 0;
    document.documentElement.style.setProperty("--status-reserve", desktopStatus.hidden || height <= 0 ? "0px" : `${height + offset}px`);
  }

  // Page-level status line (role="alert"), text only. It clears after 8 s or at the next action. `persist` skips the
  // 8 s clear (the ensure failure: an Edit grid, Add or Settings tile may be missing, so its explanation stays until the next action).
  // `tone: "info"` is the neutral look (a reset notice); every other call is the danger look, set on each call so it never sticks.
  // `quiet`: the text has been told already, so with it the chip is no alert (docs/first-run-city.md decision 11).
  // docs/layers-weather-polish.md decision 2: a non-empty text writes the reserve at once (a forced layout), so a caller that reveals something right
  // after showing the chip reads the reserve of the chip it shows; the observer below writes the same value one tick later. The hide path writes
  // nothing here: keepHoldAcrossChipRelease runs first and reads the reserve of the shown chip.
  function showDesktopStatus(text, { persist = false, tone = "error", quiet = false } = {}) {
    if (!desktopStatus) return;
    if (text === "" && !desktopStatus.hidden) keepHoldAcrossChipRelease();
    if (text !== "") endTidyStrip(); // the chip and the strip are never shown together (docs/tidy-up.md decision 10)
    clearTimeout(desktopStatusTimer);
    layoutFailureChipShown = false;
    desktopStatus.classList.toggle("desktop-status--info", tone === "info");
    if (quiet) desktopStatus.removeAttribute("role");
    else desktopStatus.setAttribute("role", "alert");
    desktopStatus.textContent = text;
    desktopStatus.hidden = text === ""; // the only place the chip is hidden: keepHoldAcrossChipRelease depends on the call above
    desktopStatusPersistent = persist && text !== "";
    if (text !== "") writeStatusReserve(desktopStatus.getBoundingClientRect().height); // the observer's border-box height, so both writes agree to the pixel (offsetHeight rounds)
    if (text !== "" && !persist) desktopStatusTimer = setTimeout(() => showDesktopStatus(""), DESKTOP_STATUS_MS);
    if (text === "") scheduleCityMessage();
  }

  if (desktopStatus && typeof ResizeObserver === "function") {
    new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      writeStatusReserve(entry.borderBoxSize?.[0]?.blockSize ?? desktopStatus.offsetHeight);
    }).observe(desktopStatus);
  }

  // Polite live region for outcomes that have no visible change at the focused element.
  // The region is cleared at once and the text is set on the next frame (timer fallback for a hidden tab), so an identical
  // string is a fresh mutation and is read again. A later call replaces the pending text; announce("") only clears.
  // `inWindow`: the line of the window that is open when the text is set, because what is outside of a modal window may not be read; without one, the page's.
  let announcePending = null; // { frame, timer } of the text waiting for its frame
  let announceLine = desktopLive;
  function announce(text, { inWindow = false } = {}) {
    if (!desktopLive) return;
    const cancelPending = () => {
      if (!announcePending) return;
      cancelAnimationFrame(announcePending.frame);
      clearTimeout(announcePending.timer);
      announcePending = null;
    };
    cancelPending();
    announceLine.textContent = "";
    if (text === "") return;
    const pending = { frame: 0, timer: 0 };
    const setText = () => {
      if (announcePending !== pending) return;
      cancelPending();
      announceLine = (inWindow && windowLiveLine()) || desktopLive;
      announceLine.textContent = text;
    };
    pending.frame = requestAnimationFrame(setText);
    pending.timer = setTimeout(setText, ANNOUNCE_FALLBACK_MS);
    announcePending = pending;
  }

  return {
    showDesktopStatus,
    announce,
    writeActionRoom,
    rootPx,
    persistentShown: () => desktopStatusPersistent,
    persistentMessageIs: (text) => desktopStatusPersistent && desktopStatus?.textContent === text,
    shownText: () => desktopStatus?.textContent,
    chipHidden: () => desktopStatus.hidden,
    hasChip: () => Boolean(desktopStatus),
    hasFocus: () => Boolean(desktopStatus?.contains(document.activeElement)),
    failureChipShown: () => layoutFailureChipShown,
    addFailureControl(control) {
      desktopStatus.append(control);
      layoutFailureChipShown = true;
    }
  };
}
