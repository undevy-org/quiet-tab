// The value of a manual colour (docs/manual-color.md): reading what a person types or pastes, writing it as HEX, RGB or HSL. Pure.
const HEX = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const CALL = /^(rgb|hsl)a?\(([^()]*)\)$/i;
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
export const COLOR_TEXT_MAX = 64;

const toHex = (channels) => `#${channels.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
const number = (text, max, unit = "") => {
  if (unit && !text.endsWith(unit)) return null;
  const digits = unit ? text.slice(0, -unit.length) : text;
  const value = NUMBER.test(digits) ? Number(digits) : Number.NaN;
  return value >= 0 && value <= max ? value : null;
};

// The stored form, "#rrggbb" in lower case, or null. An opacity is read and dropped: a tile has none.
export function readColor(text) {
  const value = String(text ?? "").trim().replace(/;$/, "").trimEnd();
  if (value.length > COLOR_TEXT_MAX) return null;
  const hex = HEX.exec(value)?.[1].toLowerCase();
  if (hex) return `#${hex.length < 5 ? [...hex.slice(0, 3)].map((digit) => digit + digit).join("") : hex.slice(0, 6)}`;
  const call = CALL.exec(value);
  if (!call) return null;
  const [body, opacity, ...rest] = call[2].split("/").map((part) => part.trim());
  const parts = body.includes(",") ? body.split(",").map((part) => part.trim()) : body.split(/\s+/);
  const alpha = parts.length === 4 && body.includes(",") && opacity === undefined ? parts.pop() : opacity;
  if (rest.length > 0 || parts.length !== 3) return null;
  if (alpha !== undefined && number(alpha, 1) === null && number(alpha, 100, "%") === null) return null;
  if (call[1].toLowerCase() === "rgb") {
    const channels = parts.map((part) => number(part, 255));
    return channels.includes(null) ? null : toHex(channels);
  }
  const hue = number(parts[0].replace(/deg$/i, ""), 360);
  const saturation = number(parts[1], 100, "%");
  const lightness = number(parts[2], 100, "%");
  return [hue, saturation, lightness].includes(null) ? null : toHex(hslToRgb(hue, saturation / 100, lightness / 100));
}

function hslToRgb(hue, saturation, lightness) {
  const reach = saturation * Math.min(lightness, 1 - lightness);
  return [0, 8, 4].map((offset) => {
    const step = (offset + hue / 30) % 12;
    return 255 * (lightness - reach * Math.max(-1, Math.min(step - 3, 9 - step, 1)));
  });
}

export function writeColor(hex, format) {
  if (format === "hex") return hex;
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  if (format === "rgb") return `rgb(${red}, ${green}, ${blue})`;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const spread = max - min;
  const sum = max + min;
  let hue = 0;
  if (spread > 0) hue = max === red ? (green - blue) / spread : max === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
  const saturation = spread === 0 ? 0 : spread / (sum <= 255 ? sum : 510 - sum);
  return `hsl(${Math.round(hue * 60 + 360) % 360}, ${Math.round(saturation * 100)}%, ${Math.round(sum / 5.1)}%)`;
}

// The manual colours of the other links of the grid: no repeats, the most used first, then the reading order of the stored places. A link the store kept
// without a place (its `grid` did not read) comes after the others.
export const GRID_COLORS_MAX = 8;
export function gridColors(items, exceptId, max = GRID_COLORS_MAX) {
  const counts = new Map();
  const links = items.filter((item) => item.type === "favorite" && item.id !== exceptId && item.backgroundColorSource === "manual");
  links.sort((a, b) => !a.grid - !b.grid || (a.grid ? a.grid.y - b.grid.y || a.grid.x - b.grid.x : 0));
  for (const { backgroundColor } of links) {
    const hex = backgroundColor.toLowerCase();
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, max).map(([hex]) => hex);
}

// Whether a mark on this colour is dark: the text colour with the better contrast (WCAG luminance; the two meet at 0.179).
export function isLightColor(hex) {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179;
}
