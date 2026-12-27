// The window of Edit weather (docs/weather-window.md): the live tile on a stage, three switches, Save and the line about the city.
// DOM only: the tile, the city, storage and the look of a write come in as `deps`; no forecast is kept or asked for here.
import { SMALL_TILE_NOTE } from "./linkDraft.js";
import { ALIGNMENTS, createReasonLabel, SIZES } from "./linkWindow.js";
import { createNode, createTileStage, createWindowButton, createWindowShell, describeBy } from "./windowShell.js";

const CITY_NAME = [["shown", "Shown", "eyeOpen"], ["hidden", "Hidden", "eyeClosed"]];
const NO_CITY_NOTE = "No city yet"; // the longest reason of Alignment: its line keeps the room
const LOW_TILE_NOTE = "Only on tiles 2 high"; // the same of City name

// What cannot be shown says why, "" where it works (decision 4). Alignment goes by the tile on the stage: `Set a city` has none,
// the tile of a city that cannot be read has one.
export function weatherLimits({ w, h, city, hint }) {
  return {
    align: w === 1 && h === 1 ? SMALL_TILE_NOTE : hint ? NO_CITY_NOTE : "",
    name: !city ? NO_CITY_NOTE : h === 1 ? LOW_TILE_NOTE : ""
  };
}

// What the write gets: only what differs from what the window opened with, or null (decision 7).
export function changed(draft, opened) {
  const input = {};
  if (draft.size !== opened.size) [input.w, input.h] = draft.size.split("x").map(Number);
  if (draft.textAlign !== opened.textAlign) input.textAlign = draft.textAlign;
  if (draft.cityLabel !== opened.cityLabel) input.showCity = draft.cityLabel === "shown";
  return Object.keys(input).length ? input : null;
}

export const cityLine = (city) => (city ? `Weather for ${city}. Change the city in Settings.` : "No city yet. Choose one in Settings.");

export function createWeatherWindow({ item, root, deps }) {
  const opened = {
    size: `${deps.size.w}x${deps.size.h}`,
    textAlign: item.textAlign ?? "center",
    cityLabel: item.showCity === false ? "hidden" : "shown"
  };
  const draft = { ...opened };
  let writing = false;
  let sync = () => {}; // until the screen is built
  const shell = createWindowShell(root, { onClose: () => deps.close(), isBusy: () => writing });

  const step = {
    name: "weather",
    title: deps.title,
    build(screen) {
      const stage = createTileStage();
      const sizes = deps.segmented("size", SIZES, draft.size);
      sizes.setAttribute("aria-label", "Size");
      const group = (id, text, name, options, longest) => {
        const label = createReasonLabel(id, text);
        label.why.id = `${id}-why`;
        label.room.dataset.longest = longest;
        const choices = deps.segmented(name, options, draft[name]);
        choices.setAttribute("aria-labelledby", id);
        return { ...label, choices };
      };
      const alignment = group("weather-alignment", "Alignment", "textAlign", ALIGNMENTS, NO_CITY_NOTE);
      const cityName = group("weather-city-name", "City name", "cityLabel", CITY_NAME, LOW_TILE_NOTE);
      const line = createNode("p", "city-line");
      line.id = "weather-city-line";
      line.dataset.weatherDialogCity = "";
      describeBy(root, line);

      function limit({ row, why, choices }, text) {
        // A disabled radio drops the focus to the page: the marked size takes it first.
        if (text && choices.contains(document.activeElement)) sizes.querySelector("input:checked").focus();
        for (const input of choices.querySelectorAll("input")) input.disabled = Boolean(text);
        if (why.textContent !== text) why.textContent = text;
        if (text) describeBy(choices, why);
        else choices.removeAttribute("aria-describedby");
      }

      let drawnSize = "";
      function drawStage(w, h) {
        const tile = deps.drawTile({ w, h, textAlign: draft.textAlign, showCity: draft.cityLabel === "shown" });
        const shown = stage.firstElementChild;
        if (!tile) return shown.replaceChildren();
        // The same picture stays, or its ring would start over at every answer about the forecast.
        if (drawnSize === `${w}x${h}` && shown.firstElementChild?.isEqualNode(tile)) return;
        drawnSize = `${w}x${h}`;
        stage.show(tile, { w, h });
      }

      sync = () => {
        const [w, h] = draft.size.split("x").map(Number);
        const city = deps.city();
        drawStage(w, h);
        const limits = weatherLimits({ w, h, city, hint: deps.hint() });
        limit(alignment, limits.align);
        limit(cityName, limits.name);
        const text = cityLine(city);
        if (line.textContent !== text) line.textContent = text;
      };

      async function save(button) {
        if (writing) return;
        screen.clear();
        const input = changed(draft, opened);
        if (!input) return deps.close();
        writing = true;
        const end = deps.writing(screen, button, "Saving…");
        let result;
        try {
          result = await deps.save(input);
        } finally {
          writing = false;
          end();
        }
        // `ok` and `gone`: the caller closes the window. No message: the page was busy with another write.
        if (result.ok || result.gone || !result.message) return;
        screen.fail(result.message, button);
        button.focus();
      }

      const button = createWindowButton("Save", { press: save });
      screen.body.append(stage, sizes, alignment.row, alignment.choices, cityName.row, cityName.choices);
      screen.foot.append(screen.lines, button, line);
      screen.body.addEventListener("change", ({ target }) => {
        draft[target.name] = target.value;
        screen.clear();
        sync();
      });
      // Enter on a choice is Save (decision 7). The shell has already stopped a held one and one during a write.
      screen.body.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.target.type !== "radio") return;
        event.preventDefault();
        if (!event.repeat) save(button);
      });
      sync();
      return { update: sync };
    }
  };

  return { shell, step, sync: () => sync() };
}
