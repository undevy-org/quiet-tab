// src/cityPicker.js: the city picker, one block in the city window, in the settings and in the first run (docs/first-run-city.md decisions 1 to 6 and 11).
// It finds a city and shows one. It stores nothing: `pick` does.
import { BrowserLocationError, getBrowserPosition } from "./browserGeolocation.js";
import { locationErrorMessage, roundCoordinate } from "./cityLocation.js";
import { createIconNode } from "./icons.js";
import { WeatherApiError, reverseGeocodeCoordinates, searchCities, weatherErrorMessage } from "./weatherApi.js";
import { createNode, createWindowField, describeBy } from "./windowShell.js";

const SEARCH_LETTERS = 2;
const SEARCH_DELAY_MS = 250; // after the last key
const SEARCHING_MS = 200; // a quick answer does not flash its text or its ring
const SEARCH_LIMIT_MS = 15000;
const LOOKUP_LIMIT_MS = 8000;
const RING_PX = 8; // the room for the outline, as in the shell

export const cityLabel = ({ name, country }) => [name, country].filter(Boolean).join(", ");

// The two lines of a suggestion and its whole name.
export function suggestionParts({ name, admin1, country }) {
  const second = [admin1 === name || admin1 === country ? "" : admin1, country].filter(Boolean);
  return { name, note: second.join(", "), label: [name, ...second].join(", ") };
}

function fillRow(row, { name, note, end }) {
  const words = createNode("span", "row__words");
  words.append(createNode("span", "row__name", name));
  if (note) words.append(" ", createNode("span", "row__note", note));
  const last = createNode("span", "row__end");
  if (end) last.append(end === "ring" ? createNode("span", "ring") : createIconNode(end, { size: 16 }));
  row.replaceChildren(words, last);
  return row;
}

const fillSuggestion = (option, city, works = false) => fillRow(option, { ...suggestionParts(city), end: works ? "ring" : null });

export function createSuggestion(city, works = false) {
  const option = createNode("button", "row");
  option.type = "button";
  option.setAttribute("role", "option");
  option.setAttribute("tabindex", "-1");
  option.setAttribute("aria-label", suggestionParts(city).label);
  return fillSuggestion(option, city, works);
}

// The line under the block in the settings. `tiles`: a weather tile is on the grid, null when the grid cannot be read.
export function cityNote({ city, tiles, changed = false }) {
  if (tiles === false) return `There are no weather tiles on your grid. ${city ? "Add one to see this city's weather." : "Choose a city and add one to see the weather."}`;
  if (!city) return "Choose a city to see the weather tiles.";
  return changed && tiles ? `Weather tiles now show ${city.name}.` : "Weather tiles show this city on all your devices.";
}

// The second press of a double click lands on what has come to the place of the first one, in the block, under it or, when the window has closed, on the grid.
let pressedAt = 0;
let swappedAt = -1;
let guarded = false;
function guardDoubleClick() {
  if (guarded) return;
  guarded = true;
  const drop = (event) => {
    if (event.type === "mousedown" && event.detail === 1) pressedAt = event.timeStamp;
    if (event.detail < 2 || swappedAt < pressedAt) return;
    event.preventDefault();
    event.stopPropagation();
  };
  for (const type of ["mousedown", "click"]) document.addEventListener(type, drop, true);
}

async function findMyCity(surface, signal) {
  try {
    const { latitude, longitude } = await getBrowserPosition();
    if (signal.aborted) return null;
    return await reverseGeocodeCoordinates(roundCoordinate(latitude), roundCoordinate(longitude), { signal: AbortSignal.any([signal, AbortSignal.timeout(LOOKUP_LIMIT_MS)]) });
  } catch (error) {
    const failure = error instanceof BrowserLocationError ? { source: "position", code: error.code } : { source: "reverse", kind: error.details?.kind };
    throw new Error(locationErrorMessage(surface, failure));
  }
}

// `screen`: of the shell. `surface`: whose texts an error of the position has. `pick(city)`: a city was picked; the caller answers with `mark`, `work` or `take`.
// `enter()`: Enter in the empty field. `change()`: what the caller shows next to the block may be out of date.
export function createCityPicker(screen, { surface, city = null, pick, enter = () => {}, change = () => {} }) {
  guardDoubleClick();
  const node = createNode("div", "city-picker");

  const chosen = createNode("div", "row-group");
  chosen.setAttribute("role", "group");
  chosen.setAttribute("aria-label", "Your city");

  const input = createNode("input");
  Object.assign(input, { id: "city-picker-input", name: "city", type: "text" });
  for (const [name, value] of Object.entries({ placeholder: "Search for a city", autocomplete: "off", role: "combobox", "aria-autocomplete": "list", "aria-haspopup": "listbox", "aria-controls": "city-picker-list" })) input.setAttribute(name, value);
  const field = createWindowField({ label: "City", labelHidden: true, input, icon: "search", clear: { name: "Clear city", press: () => working || empty() } });
  const clear = field.querySelector(".window-field__clear");

  const list = createNode("div", "row-group");
  list.id = "city-picker-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "City suggestions");
  const line = createNode("p", "window__note");
  line.setAttribute("role", "status");
  const told = createNode("p", "sr-only");
  told.setAttribute("role", "status");
  const here = createNode("div", "row-group");
  const locate = createNode("button", "row");
  locate.type = "button";
  here.append(locate);
  const place = createNode("div", "city-picker__place");
  place.append(here, list, line);
  node.append(chosen, field, place, screen.lines, told);
  describeBy(input, line);

  let suggestions = [];
  let listFor = null; // the text the suggestions belong to
  let search = null; // { text, stop } of the one that waits or runs
  let lookup = null;
  let working = null; // the row that works: `locate` or a suggestion
  let saving = false; // the first run saves the marked city
  let savingTimer = 0;
  let appeared = false; // suggestions have just come: they are brought into view once the window has its new height
  let taken = false; // a city has just come into the row: the same
  let workTimer = 0;

  function drawChosen() {
    chosen.hidden = !city;
    chosen.replaceChildren(...(city ? [fillRow(createNode("div", "row"), { name: city.name, note: city.country, end: saving ? "ring" : "check" })] : []));
  }

  function drawState() {
    const typed = input.value.trim() !== "";
    const busy = saving || working !== null;
    node.toggleAttribute("data-busy", busy);
    input.readOnly = busy;
    input.setAttribute("aria-expanded", String(suggestions.length > 0));
    clear.hidden = input.value === "";
    list.hidden = suggestions.length === 0;
    here.hidden = typed || !list.hidden;
    place.toggleAttribute("data-empty", here.hidden && list.hidden && line.textContent === ""); // it keeps the height of a row
    fillRow(locate, working === locate ? { name: "Finding your location\u2026", end: "ring" } : { name: "Use my location", end: "mapPin" });
    for (const control of [clear, locate, ...list.children]) {
      control.ariaDisabled = busy ? "true" : null;
      control.toggleAttribute("data-working", control === working);
    }
    [...list.children].forEach((option, i) => fillSuggestion(option, suggestions[i], option === working));
    change();
  }

  function drawList(cities, text) {
    suggestions = cities;
    listFor = text;
    list.replaceChildren(...cities.map((one) => {
      const option = createSuggestion(one);
      option.addEventListener("click", (event) => take(one, option, event));
      return option;
    }));
  }

  // Never hidden: a line that comes into the tree together with its text is not announced.
  const say = (text, failed = false) => {
    line.className = failed ? "window__note window__error" : "window__note";
    line.textContent = text;
  };

  function stopSearch() {
    search?.stop();
    search = null;
  }

  function startSearch(text, delay) {
    stopSearch();
    const calls = new AbortController();
    const own = { text, waits: delay > 0 };
    const timers = [];
    own.stop = () => {
      timers.forEach(clearTimeout);
      calls.abort();
    };
    search = own;
    const end = (cities, error) => {
      if (search !== own) return;
      stopSearch();
      const before = list.getBoundingClientRect().height;
      drawList(cities, text);
      say(error ? weatherErrorMessage(error) : "", Boolean(error));
      if (!error) told.textContent = `${cities.length} ${cities.length === 1 ? "city" : "cities"} found`;
      drawState();
      appeared = cities.length > 0 && list.getBoundingClientRect().height !== before; // the observer below does not hear of a list of the same height
    };
    const run = () => {
      own.waits = false;
      timers.push(
        setTimeout(() => {
          if (suggestions.length) return;
          say("Searching\u2026");
          drawState();
        }, SEARCHING_MS),
        setTimeout(() => end([], new WeatherApiError("The search took too long", { kind: "timeout" })), SEARCH_LIMIT_MS)
      );
      searchCities(text, { signal: calls.signal }).then((cities) => end(cities), (error) => end([], error));
    };
    if (delay) timers.push(setTimeout(run, delay));
    else run();
  }

  function typed(event) {
    stopSearch();
    screen.clear();
    say("");
    told.textContent = "";
    const text = input.value.trim();
    if (text.length < SEARCH_LETTERS) drawList([], null);
    else if (!event?.isComposing) startSearch(text, SEARCH_DELAY_MS);
    drawState();
  }

  function empty() {
    input.value = "";
    typed();
    input.focus();
  }

  function take(one, option, event) {
    if (working) return;
    if (event?.detail) swappedAt = event.timeStamp;
    stopSearch();
    screen.clear();
    pick(one, option);
  }

  async function useMyLocation(event) {
    if (working) return;
    if (event.detail) swappedAt = event.timeStamp;
    const calls = new AbortController();
    lookup = calls;
    working = locate;
    screen.clear();
    told.textContent = "Finding your location\u2026";
    drawState();
    let found = null;
    let failure = "";
    try {
      found = await findMyCity(surface, calls.signal);
    } catch (error) {
      failure = error.message;
    }
    if (lookup !== calls) return; // left meanwhile
    const focused = document.activeElement === locate;
    lookup = working = null;
    told.textContent = "";
    if (found) drawList([found], null);
    drawState();
    if (!found) {
      fail(failure, locate);
      return;
    }
    if (focused) list.firstChild.focus();
    take(found, list.firstChild);
  }

  // What scrolls: the middle of the window, or the whole card of a very low one.
  function scroller() {
    const card = node.closest(".window");
    return card.dataset.low === "true" ? card : screen.body;
  }

  function endWork() {
    clearTimeout(workTimer);
    working = null;
  }

  function fail(text, control = input) {
    endWork();
    told.textContent = "";
    drawState();
    screen.fail(text, control);
    change();
    if (!screen.current()) return;
    // The shell keeps the control with the focus in view; the error matters more.
    const port = scroller().getBoundingClientRect();
    const box = screen.lines.querySelector(".window__error").getBoundingClientRect();
    const by = Math.min(box.bottom + RING_PX - port.bottom, box.top - RING_PX - port.top);
    if (by > 0) scroller().scrollTop += Math.ceil(by);
  }

  // After the observer of the shell, which is older: the window has its new height and its new place.
  const sizes = new ResizeObserver(() => {
    if (!node.isConnected) return;
    const port = scroller().getBoundingClientRect();
    if (taken) {
      taken = false;
      const over = port.top + RING_PX - chosen.getBoundingClientRect().top;
      const below = scroller().contains(document.activeElement) ? port.bottom - document.activeElement.getBoundingClientRect().bottom : -1;
      const room = below < 0 ? over : below - RING_PX; // a control with the focus that is in view stays in view
      const by = Math.min(over, room);
      if (by > 0) scroller().scrollTop -= Math.ceil(by);
    }
    if (!appeared || list.hidden) return;
    appeared = false;
    const first = list.firstChild.getBoundingClientRect();
    if (first.top < port.top || first.bottom > port.bottom) scroller().scrollTop += Math.floor(field.getBoundingClientRect().top - port.top - RING_PX);
  });
  sizes.observe(list);

  input.addEventListener("input", typed);
  input.addEventListener("compositionend", typed);
  input.addEventListener("click", () => field.scrollIntoView({ block: "nearest" })); // one that an edge of the window cut is whole after its press
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.repeat || working) return;
      const text = input.value.trim();
      if (!text) enter();
      else if (suggestions.length && listFor === text) take(suggestions[0], list.firstChild);
      else if (search?.text !== text || search.waits) startSearch(text, 0);
    } else if (event.key === "ArrowDown" && suggestions.length && !working) {
      event.preventDefault();
      list.firstChild.focus();
    }
  });
  list.addEventListener("focusin", stopSearch); // a late answer does not change the list under the focus or the pointer
  list.addEventListener("mousedown", (event) => {
    event.preventDefault(); // the field keeps the focus
    stopSearch();
  });
  list.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? "nextSibling" : "previousSibling";
    const next = event.target[step] ?? (step === "previousSibling" ? input : null);
    if (!working) next?.focus();
  });
  locate.addEventListener("click", useMyLocation);
  // A press on a control that waits does not take the focus.
  node.addEventListener("mousedown", (event) => event.target.closest("[aria-disabled=true]") && event.preventDefault());

  const setCity = (next) => {
    city = next;
    drawChosen();
  };
  // Drops what runs, with its line; the typed text and the suggestions stay.
  const rest = () => {
    stopSearch();
    lookup?.abort();
    lookup = null;
    endWork();
    say("");
    told.textContent = "";
    drawState();
  };
  drawChosen();
  drawState();

  return {
    node,
    input,
    setCity,
    fail,
    rest,
    get city() {
      return city;
    },
    // Nothing typed, nothing found, nothing running and no error: there is room for a line of the caller.
    get idle() {
      return !working && !search && input.value === "" && list.hidden && screen.lines.querySelector(".window__error").textContent === "";
    },
    // One level of Escape: the typed text with its suggestions. A saving or a lookup does not hold the window.
    escape() {
      if (working || (input.value === "" && suggestions.length === 0)) return false;
      empty();
      return true;
    },
    work(option) {
      working = option;
      workTimer = setTimeout(() => (told.textContent = "Saving\u2026"), SEARCHING_MS); // a quick one is told by its end only
      drawState();
    },
    // The picked city is the chosen one now.
    accept(next, text = "") {
      endWork();
      setCity(next);
      input.value = "";
      typed();
      told.textContent = text;
      taken = true;
      sizes.unobserve(chosen);
      sizes.observe(chosen); // it hears of a row it has just begun to watch, also of one of the same height
    },
    // The first run saves the marked city: its row has the ring and the rest waits, at the moment the button says so. The shell holds the window from the start.
    save(on) {
      clearTimeout(savingTimer);
      const draw = () => {
        saving = on;
        drawChosen();
        drawState();
      };
      if (on) savingTimer = setTimeout(draw, SEARCHING_MS);
      else if (saving) draw();
    },
    destroy() {
      clearTimeout(savingTimer);
      rest();
      sizes.disconnect();
    }
  };
}
