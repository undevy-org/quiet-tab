export const WIDGET_TYPES = new Set(["favorite", "weather-metric", "chrome"]);
export const WEATHER_METRIC_IDS = [
  "weather:temperature",
  "weather:precipitation",
  "weather:airQuality",
  "weather:uv"
];
export function weatherMetricKey(id) {
  return id.slice("weather:".length);
}
export const NEWER_WIDGETS_MESSAGE =
  "Your saved grid was written by a newer version of Quiet Tab and can't be edited here. Update Quiet Tab to keep using it.";
export const SYNC_WRITE_ERROR =
  "Couldn't save this change to Chrome Sync — it may be full, offline, or temporarily unavailable. Try removing a few links or try again shortly.";
export const MAX_FAVORITE_WIDGETS = 200;
export const FARTHEST_CELL = 1000; // of an imported grid, from the center
export const MAX_WEATHER_METRIC_WIDGETS = 4;
export const MAX_CHROME_WIDGETS = 3;
// Total cap = favorites + the 4 system weather metrics + the 3 chrome tiles (200 + 4 + 3 = 207).
export const MAX_WIDGETS = MAX_FAVORITE_WIDGETS + MAX_WEATHER_METRIC_WIDGETS + MAX_CHROME_WIDGETS;
export const WIDGETS_MUTATION_LOCK_NAME = "quiet-tab:widgets-mutation";

export const TEXT_ALIGNS = new Set(["left", "center", "right"]); // docs/tile-text-align.md; no field means center
